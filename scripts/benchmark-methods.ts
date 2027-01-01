import { chromium } from 'playwright-core';
import { cpus, tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

const buildLocal = !process.argv[2] || process.argv[2] === '--build';
const count = Number(process.argv[3] ?? 512);
const trials = Number(process.argv[4] ?? 3);
if (
	!Number.isInteger(count) ||
	count < 2 ||
	count > 4096 ||
	count % 2 ||
	!Number.isInteger(trials) ||
	trials < 1
)
	throw Error('Expected even count 2–4096 and positive trial count');
async function readBenchmark() {
	if (!buildLocal) return Array.from(await Bun.file(process.argv[2]).bytes());
	const directory = await mkdtemp(join(tmpdir(), 'sudoku-methods-'));
	const binary = join(directory, 'methods.wasm');
	try {
		const build = Bun.spawnSync(
			[
				'zig',
				'build-exe',
				'src/lib/sudoku/wasm/benchmark.zig',
				'-target',
				'wasm32-freestanding',
				'-O',
				'ReleaseFast',
				'-fstrip',
				'-fno-entry',
				'-rdynamic',
				'--stack',
				'262144',
				'-femit-bin=' + binary
			],
			{ stderr: 'inherit' }
		);
		if (build.exitCode) throw Error('Zig build failed');
		return Array.from(await Bun.file(binary).bytes());
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
}
const wasm = await readBenchmark();
function serveBenchmark() {
	return Bun.serve({
		port: 0,
		hostname: '127.0.0.1',
		fetch: () =>
			new Response('ok', {
				headers: {
					'Cross-Origin-Opener-Policy': 'same-origin',
					'Cross-Origin-Embedder-Policy': 'require-corp'
				}
			})
	});
}
const browser = await chromium.launch({
	args: [
		'--enable-unsafe-webgpu',
		'--enable-features=Vulkan',
		'--use-angle=vulkan',
		'--disable-vulkan-surface',
		'--ignore-gpu-blocklist'
	]
});
const server = serveBenchmark();
try {
	const page = await browser.newPage();
	page.on('console', (msg) => console.log(msg.text()));
	await page.goto(server.url.href);
	console.log(cpus()[0].model, browser.version());
	await page.evaluate(
		async ({ wasm, production, shader, count, trials, selected }) => {
			type Engine = {
				memory: WebAssembly.Memory;
				init: (kind: number, n: number, seed: number, gpu: number) => void;
				prepare: () => void;
				cpu: (n: number) => void;
				queue: (n: number) => number;
				receive: (n: number) => void;
				finishTail: (n: number) => void;
				inputs: () => number;
				results: () => number;
				boards: () => number;
				bankInputs: () => number;
				numChecks: () => number;
				numFallbacks: () => number;
				numAttempts: () => number;
			};
			type Production = {
				memory: WebAssembly.Memory;
				input_ptr: () => number;
				solution_ptr: () => number;
				generate: (
					seed: number,
					attempts: number,
					min: number,
					max: number,
					flags: number,
					difficulty: number
				) => number;
				count_solutions: (limit: number) => number;
				rate: (level: number) => number;
			};
			const instantiate = (bytes: number[]) =>
				new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(bytes))).exports;
			const e = instantiate(wasm) as unknown as Engine;
			const prod = instantiate(production) as unknown as Production;
			const puzzle = new Uint8Array(prod.memory.buffer, prod.input_ptr(), 81);
			const solution = new Uint8Array(prod.memory.buffer, prod.solution_ptr(), 81);
			const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
			if (!adapter || adapter.info.isFallbackAdapter) throw Error('Hardware WebGPU unavailable');
			const device = await adapter.requestDevice();
			const { vendor, architecture } = adapter.info;
			console.log(JSON.stringify({ vendor, architecture, count, trials }));
			const module = device.createShaderModule({ code: shader });
			for (const message of (await module.getCompilationInfo()).messages)
				if (message.type === 'error') throw Error(message.message + ' line ' + message.lineNum);
			const { GPUBufferUsage, GPUMapMode } = globalThis as typeof globalThis & {
				GPUBufferUsage: Record<'STORAGE' | 'COPY_DST' | 'COPY_SRC' | 'MAP_READ', number>;
				GPUMapMode: { READ: number };
			};
			const size = count * 172;
			const input = device.createBuffer({
				size,
				usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
			});
			const output = device.createBuffer({
				size,
				usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC
			});
			const read = device.createBuffer({
				size,
				usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
			});
			const methods = [
				'original',
				'reuse',
				'additive',
				'unavoidable',
				'exact',
				'sat',
				'strategy',
				'bank',
				'pattern',
				'repair',
				'walk'
			];
			if (selected.some((name) => !methods.includes(name)))
				throw Error('Unknown method. Choose from ' + methods.join(', '));
			const pipelines = await Promise.all(
				methods.map((_, mode) =>
					device.createComputePipelineAsync({
						layout: 'auto',
						compute: { module, entryPoint: mode === 7 ? 'transform' : 'main', constants: { mode } }
					})
				)
			);
			const memory = new Uint8Array(e.memory.buffer);
			const boards = memory.subarray(e.boards(), e.boards() + count * 162);
			async function dispatch(kind: number, n: number) {
				const bank = kind === 7;
				const pipeline = pipelines[kind];
				const bytes = n * (bank ? 162 : 4);
				device.queue.writeBuffer(
					input,
					0,
					e.memory.buffer,
					bank ? e.bankInputs() : e.inputs(),
					n * (bank ? 172 : 84)
				);
				const group = device.createBindGroup({
					layout: pipeline.getBindGroupLayout(0),
					entries: [
						{ binding: 0, resource: { buffer: input } },
						{ binding: 1, resource: { buffer: output, size: bytes } }
					]
				});
				const encoder = device.createCommandEncoder();
				const pass = encoder.beginComputePass();
				pass.setPipeline(pipeline);
				pass.setBindGroup(0, group);
				pass.dispatchWorkgroups(Math.ceil(bytes / 256));
				pass.end();
				encoder.copyBufferToBuffer(output, 0, read, 0, bytes);
				device.queue.submit([encoder.finish()]);
				await read.mapAsync(GPUMapMode.READ, 0, bytes);
				memory.set(new Uint8Array(read.getMappedRange(0, bytes)), bank ? e.boards() : e.results());
				read.unmap();
			}
			function validate() {
				const seen = new Set<string>();
				for (let i = 0; i < count; i++) {
					const pair = boards.subarray(i * 162, (i + 1) * 162);
					puzzle.set(pair.subarray(0, 81));
					let clues = 0;
					for (let j = 0; j < 81; j++)
						if (puzzle[j]) {
							clues++;
							if (puzzle[j] !== pair[j + 81]) throw Error('Solution mismatch');
						}
					if (clues < 28 || clues > 36 || prod.count_solutions(2) !== 1 || prod.rate(3) !== 3)
						throw Error('Invalid Medium puzzle ' + i);
					seen.add(String.fromCharCode(...puzzle));
					puzzle.set(pair.subarray(81));
					if (puzzle.includes(0) || prod.count_solutions(2) !== 1) throw Error('Invalid solution');
				}
				if (seen.size !== count) throw Error('Duplicate puzzle in batch');
				return seen.size;
			}
			const start = performance.now();
			e.prepare();
			console.log(JSON.stringify({ bankSetupMs: performance.now() - start }));
			for (let trial = 0; trial < trials; trial++) {
				const seed = 321 + trial * count;
				const begin = performance.now();
				for (let i = 0; i < count; i++) {
					if (!prod.generate(seed + i, 6000, 28, 36, 0, 3)) throw Error('Generation failed');
					boards.set(puzzle, i * 162);
					boards.set(solution, i * 162 + 81);
				}
				const elapsed = performance.now() - begin;
				console.log(
					JSON.stringify({
						trial,
						method: 'production',
						gpu: false,
						ms: elapsed,
						distinct: validate()
					})
				);
				// Production uses a logical walk. The counter variants still reproduce
				// the original removal algorithm, including when run individually.
				const counterVariants = ['unavoidable', 'exact', 'sat'];
				let original: Uint8Array | undefined;
				if (
					selected.some((name) => counterVariants.includes(name)) &&
					!selected.includes('original')
				) {
					e.init(methods.indexOf('original'), count, seed, 0);
					e.cpu(count);
					validate();
					original = boards.slice();
				}
				for (const [kind, method] of methods.entries()) {
					if (selected.length && !selected.includes(method)) continue;
					let expected: Uint8Array | undefined;
					for (const gpu of trial % 2 ? [true, false] : [false, true]) {
						let dispatched = 0;
						let rounds = 0;
						const t = performance.now();
						e.init(kind, count, seed, Number(gpu));
						if (!gpu) e.cpu(count);
						else if (kind === 7) await dispatch(kind, count);
						else
							while (true) {
								const active = e.queue(count);
								if (!active) break;
								if (active < Math.min(32, count)) {
									e.finishTail(active);
									e.cpu(count);
									break;
								}
								await dispatch(kind, active);
								dispatched += active;
								rounds++;
								e.receive(active);
							}
						const ms = performance.now() - t;
						if (expected && boards.some((v, i) => v !== expected![i]))
							throw Error(method + ' GPU/CPU mismatch');
						expected = boards.slice();
						if (method === 'original' && !gpu) original = expected;
						if (counterVariants.includes(method) && boards.some((v, i) => v !== original![i]))
							throw Error(method + ' original counter mismatch');
						console.log(
							JSON.stringify({
								trial,
								method,
								gpu,
								ms,
								distinct: validate(),
								checks: e.numChecks(),
								attempts: e.numAttempts(),
								fallbacks: e.numFallbacks(),
								dispatched,
								rounds
							})
						);
					}
				}
			}
			device.destroy();
		},
		{
			wasm,
			production: Array.from(await Bun.file('src/lib/sudoku/wasm/engine.wasm').bytes()),
			selected: process.argv.slice(5),
			shader: await Bun.file('scripts/sudoku-compute.wgsl').text(),
			count,
			trials
		}
	);
} finally {
	await browser.close();
	await server.stop(true);
}
