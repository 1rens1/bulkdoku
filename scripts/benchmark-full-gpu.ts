import { chromium } from 'playwright-core';
import { cpus, tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

const counts = (process.argv[2] ?? '256,4096').split(',').map(Number);
const trials = Number(process.argv[3] ?? 3);
const modeArg = (process.argv[4] ?? 'walk,bank').split(',');

async function buildBenchWasm() {
	if (process.env.BENCH_WASM) return Array.from(await Bun.file(process.env.BENCH_WASM).bytes());
	const directory = await mkdtemp(join(tmpdir(), 'sudoku-full-'));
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

const wasm = await buildBenchWasm();
const server = Bun.serve({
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
const browser = await chromium.launch({
	args: [
		'--enable-unsafe-webgpu',
		'--enable-features=Vulkan',
		'--use-angle=vulkan',
		'--disable-vulkan-surface',
		'--ignore-gpu-blocklist'
	]
});
try {
	const page = await browser.newPage();
	page.on('console', (msg) => console.log(msg.text()));
	await page.goto(server.url.href);
	console.log(cpus()[0].model, browser.version());
	await page.evaluate(
		async ({ wasm, production, shader, counts, trials, modeArg }) => {
			type Engine = {
				memory: WebAssembly.Memory;
				init: (kind: number, n: number, seed: number, gpu: number) => void;
				prepare: () => void;
				cpu: (n: number) => void;
				boards: () => number;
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
			console.log(
				JSON.stringify({
					vendor: adapter.info.vendor,
					architecture: adapter.info.architecture,
					counts,
					trials
				})
			);

			const module = device.createShaderModule({ code: shader });
			const info = await module.getCompilationInfo();
			for (const msg of info.messages) {
				if (msg.type === 'error') throw Error(`WGSL error line ${msg.lineNum}: ${msg.message}`);
			}

			const { GPUBufferUsage, GPUMapMode } = globalThis as typeof globalThis & {
				GPUBufferUsage: Record<
					'UNIFORM' | 'STORAGE' | 'COPY_DST' | 'COPY_SRC' | 'MAP_READ',
					number
				>;
				GPUMapMode: { READ: number };
			};

			// Prepare 64-entry base bank inside WASM and upload once to GPU.
			e.prepare();
			const maxCount = Math.max(...counts);
			const bankCpuBytes = new Uint8Array(64 * 164);
			e.init(7, 64, 0, 0);
			// Recompute bank with identity permutation (seed 0..63, slot = id % 64, q = 0 -> rank = 0)
			// Actually rank=0 swaps indices; instead use production engine with exact bank seeds 97831+i!
			for (let i = 0; i < 64; i++) {
				if (!prod.generate(97831 + i, 6000, 28, 36, 0, 3)) throw Error('Bank prep failed');
				bankCpuBytes.set(puzzle, i * 164);
				bankCpuBytes.set(solution, i * 164 + 81);
			}

			const paramsBuf = device.createBuffer({
				size: 16,
				usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
			});
			const bankBuf = device.createBuffer({
				size: bankCpuBytes.byteLength,
				usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
			});
			device.queue.writeBuffer(bankBuf, 0, bankCpuBytes);

			const outBytes = maxCount * 42 * 4;
			const outBuf = device.createBuffer({
				size: outBytes,
				usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC
			});
			const readBuf = device.createBuffer({
				size: outBytes,
				usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
			});

			const walkPipeline = await device.createComputePipelineAsync({
				layout: 'auto',
				compute: { module, entryPoint: 'walk_main' }
			});
			const bankPipeline = await device.createComputePipelineAsync({
				layout: 'auto',
				compute: { module, entryPoint: 'bank_from_seed' }
			});
			const walkGroup = device.createBindGroup({
				layout: walkPipeline.getBindGroupLayout(0),
				entries: [
					{ binding: 0, resource: { buffer: paramsBuf } },
					{ binding: 1, resource: { buffer: outBuf } }
				]
			});
			const bankGroup = device.createBindGroup({
				layout: bankPipeline.getBindGroupLayout(0),
				entries: [
					{ binding: 0, resource: { buffer: paramsBuf } },
					{ binding: 1, resource: { buffer: outBuf } },
					{ binding: 2, resource: { buffer: bankBuf } }
				]
			});

			function validateWalkOutput(raw: Uint8Array, count: number) {
				const seen = new Set<string>();
				let failed = 0;
				let failGen = 0;
				for (let i = 0; i < count; i++) {
					const base = i * 168;
					const status = raw[base + 83];
					if (status !== 1) {
						if (failed === 0) {
							const p = Array.from(raw.subarray(base, base + 81));
							const s = Array.from(raw.subarray(base + 84, base + 165));
							console.log(
								JSON.stringify({
									debug: i,
									status,
									pClues: p.filter(Boolean).length,
									pSample: p.slice(0, 18),
									sSample: s.slice(0, 18)
								})
							);
						}
						failed++;
						if (status === 2) failGen++;
						continue;
					}
					const p = raw.subarray(base, base + 81);
					const s = raw.subarray(base + 84, base + 165);
					puzzle.set(p);
					let clues = 0;
					for (let j = 0; j < 81; j++) {
						if (p[j]) {
							clues++;
							if (p[j] !== s[j]) throw Error(`Walk solution mismatch at ${i}`);
						}
					}
					if (clues < 28 || clues > 36 || prod.count_solutions(2) !== 1 || prod.rate(3) !== 3) {
						throw Error(`Invalid Medium walk puzzle ${i} (clues=${clues})`);
					}
					seen.add(String.fromCharCode(...p));
				}
				return { distinct: seen.size, failed, failGen };
			}

			function validateBankOutput(raw: Uint8Array, count: number) {
				// Validate a sample up to 4096 to keep huge batches fast.
				const checkN = Math.min(count, 4096);
				const seen = new Set<string>();
				for (let i = 0; i < checkN; i++) {
					const base = i * 164;
					const p = raw.subarray(base, base + 81);
					const s = raw.subarray(base + 81, base + 162);
					puzzle.set(p);
					let clues = 0;
					for (let j = 0; j < 81; j++) {
						if (p[j]) {
							clues++;
							if (p[j] !== s[j]) throw Error(`Bank solution mismatch at ${i}`);
						}
					}
					if (clues < 28 || clues > 36 || prod.count_solutions(2) !== 1 || prod.rate(3) !== 3) {
						throw Error(`Invalid Medium bank puzzle ${i}`);
					}
					seen.add(String.fromCharCode(...p));
				}
				return seen.size;
			}

			for (const count of counts) {
				const params = new Uint32Array(4);
				for (let trial = 0; trial < trials; trial++) {
					const seed = 321 + trial * count;

					if (modeArg.includes('walk')) {
						// CPU walk (only up to 4096 so benchmark stays snappy)
						if (count <= 4096) {
							const t0 = performance.now();
							e.init(10, count, seed, 0);
							e.cpu(count);
							const cpuMs = performance.now() - t0;
							console.log(
								JSON.stringify({ trial, count, method: 'walk', backend: 'cpu-1t', ms: cpuMs })
							);
						}

						// Single-dispatch full-GPU walk
						params[0] = count;
						params[1] = seed;
						params[2] = 4; // width (matches tuned setting)
						params[3] = 24; // limit
						const bytes = count * 42 * 4;
						const t1 = performance.now();
						device.queue.writeBuffer(paramsBuf, 0, params);
						const enc = device.createCommandEncoder();
						const pass = enc.beginComputePass();
						pass.setPipeline(walkPipeline);
						pass.setBindGroup(0, walkGroup);
						pass.dispatchWorkgroups(Math.ceil(count / 64));
						pass.end();
						enc.copyBufferToBuffer(outBuf, 0, readBuf, 0, bytes);
						device.queue.submit([enc.finish()]);
						await readBuf.mapAsync(GPUMapMode.READ, 0, bytes);
						const copy = new Uint8Array(readBuf.getMappedRange(0, bytes)).slice();
						readBuf.unmap();
						const gpuMs = performance.now() - t1;
						const v = validateWalkOutput(copy, count);
						console.log(
							JSON.stringify({
								trial,
								count,
								method: 'walk',
								backend: 'gpu-full',
								ms: gpuMs,
								distinct: v.distinct,
								failed: v.failed,
								failGen: v.failGen
							})
						);
					}

					if (modeArg.includes('bank')) {
						// CPU bank in Zig/WASM (chunked at 4096 to match benchmark.zig capacity).
						const t0 = performance.now();
						let remaining = count;
						let offset = 0;
						while (remaining > 0) {
							const n = Math.min(4096, remaining);
							e.init(7, n, seed + offset, 0);
							e.cpu(n);
							offset += n;
							remaining -= n;
						}
						const cpuMs = performance.now() - t0;
						console.log(
							JSON.stringify({ trial, count, method: 'bank', backend: 'cpu-wasm-1t', ms: cpuMs })
						);

						// Single-dispatch full-GPU bank_from_seed (zero per-batch upload)
						params[0] = count;
						params[1] = seed;
						params[2] = 0;
						params[3] = 0;
						const bytes = count * 41 * 4;
						const t1 = performance.now();
						device.queue.writeBuffer(paramsBuf, 0, params);
						const enc = device.createCommandEncoder();
						const pass = enc.beginComputePass();
						pass.setPipeline(bankPipeline);
						pass.setBindGroup(0, bankGroup);
						pass.dispatchWorkgroups(Math.ceil(count / 64));
						pass.end();
						enc.copyBufferToBuffer(outBuf, 0, readBuf, 0, bytes);
						device.queue.submit([enc.finish()]);
						await readBuf.mapAsync(GPUMapMode.READ, 0, bytes);
						const copy = new Uint8Array(readBuf.getMappedRange(0, bytes)).slice();
						readBuf.unmap();
						const gpuMs = performance.now() - t1;
						const distinct = validateBankOutput(copy, count);
						console.log(
							JSON.stringify({
								trial,
								count,
								method: 'bank',
								backend: 'gpu-full',
								ms: gpuMs,
								checkedDistinct: distinct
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
			shader: await Bun.file('scripts/sudoku-full.wgsl').text(),
			counts,
			trials,
			modeArg
		}
	);
} finally {
	await browser.close();
	await server.stop(true);
}
