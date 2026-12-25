import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import type { Page } from 'playwright-core';
import { build } from 'vite';
import type { Difficulty } from '../src/lib/sudoku';
import { launchBrowser, serveStatic } from './browser-sudoku';

function measureBulk(
	page: Page,
	count: number,
	workerCount: number,
	difficulty: Difficulty,
	symmetry: 'none' | 'rotational' = 'none'
) {
	return page.evaluate(
		async ({ count, workerCount, difficulty, symmetry }) => {
			const { sudoku } = globalThis as typeof globalThis & {
				sudoku: typeof import('../src/lib/sudoku');
			};
			const options = {
				...sudoku.DIFFICULTIES[difficulty],
				count,
				seed: 321,
				symmetry,
				requireSinglesSolvable: difficulty === 'Beginner',
				difficulty,
				maxAttemptsPerPuzzle: 6000
			} as const;
			const start = performance.now();
			let firstMs = 0;
			const puzzles = await sudoku.generateBulk(options, {
				workerCount,
				onProgress: () => {
					firstMs ||= performance.now() - start;
				}
			});
			const elapsed = performance.now() - start;
			const bytes = Uint8Array.from(
				puzzles.flatMap(({ puzzle, solution }) => [...puzzle, ...solution])
			);
			const digest = await crypto.subtle.digest('SHA-256', bytes);
			return { elapsed, firstMs, hash: Array.from(new Uint8Array(digest)).join(',') };
		},
		{ count, workerCount, difficulty, symmetry }
	);
}

async function benchmarkConfigurations(page: Page, maxWorkers: number) {
	const trials = 100;
	const puzzles = 35;
	const metrics = [];
	for (const difficulty of ['Beginner', 'Medium'] as const) {
		for (const symmetry of ['none', 'rotational'] as const) {
			const workerCounts = [
				...new Set([1, 2, 4, maxWorkers].filter((count) => count <= maxWorkers))
			];
			const elapsedByWorkers = new Map(workerCounts.map((workers) => [workers, 0]));
			for (let trial = 0; trial < trials; trial++) {
				let expected: string | undefined;
				// Rotate the starting pool so each worker count runs in every position.
				const start = trial % workerCounts.length;
				const order = [...workerCounts.slice(start), ...workerCounts.slice(0, start)];
				for (const workers of order) {
					const result = await measureBulk(page, puzzles, workers, difficulty, symmetry);
					expected ??= result.hash;
					assert.equal(result.hash, expected, 'Seeded runs must match across pool sizes');
					elapsedByWorkers.set(workers, elapsedByWorkers.get(workers)! + result.elapsed);
				}
			}
			for (const [workers, elapsed] of elapsedByWorkers) {
				metrics.push({
					difficulty,
					symmetry,
					puzzles,
					workers,
					trials,
					meanMilliseconds: +(elapsed / trials).toFixed(2)
				});
			}
		}
	}
	console.table(metrics);
}

const directory = await mkdtemp(join(tmpdir(), 'bulkdoku-benchmark-'));
const outDir = join(directory, 'dist');

try {
	const imports = resolve('src/lib/sudoku');
	const workerEntry = relative(directory, join(imports, 'generator.worker.ts'));
	await writeFile(
		join(directory, 'index.html'),
		'<script type="module" src="./bench.ts"></script>'
	);
	await writeFile(
		join(directory, 'bench.ts'),
		`
		import { generateBulk, DIFFICULTIES } from '${imports}/index.ts';
		import { generateSolvedBoard, generatePuzzle } from '${imports}/generator.ts';
		import { countSolutions } from '${imports}/solver.ts';
		const createWorker = () => new Worker(new URL('${workerEntry}', import.meta.url), { type: 'module' });
		Object.assign(globalThis, { sudoku: { generateBulk, DIFFICULTIES, generateSolvedBoard,
			generatePuzzle, countSolutions, createWorker } });
	`
	);
	await build({ configFile: false, root: directory, logLevel: 'error', build: { outDir } });
	const browser = await launchBrowser();
	const server = serveStatic(outDir);
	try {
		const page = await browser.newPage();
		await page.goto(server.url.href);
		const workers = Math.min(8, cpus().length);
		console.log(`${browser.version()} | ${cpus()[0].model} | Linux desktop | seed 321`);
		const timings = await page.evaluate(async () => {
			const { sudoku: engine } = globalThis as typeof globalThis & {
				sudoku: typeof import('../src/lib/sudoku') &
					typeof import('../src/lib/sudoku/generator') & { createWorker: () => Worker };
			};
			const options = {
				...engine.DIFFICULTIES.Medium,
				difficulty: 'Medium',
				count: 350,
				seed: 321,
				symmetry: 'none',
				requireSinglesSolvable: false,
				maxAttemptsPerPuzzle: 6000
			} as const;
			function measure<T>(compute: () => T) {
				const start = performance.now();
				const result = compute();
				return { result, milliseconds: performance.now() - start };
			}
			const solutions = measure(() =>
				Array.from({ length: options.count }, (_, i) =>
					engine.generateSolvedBoard(options.seed + i)
				)
			);
			const generated = measure(() =>
				solutions.result.map((_, i) => engine.generatePuzzle(options, options.seed + i))
			);
			const uniqueness = measure(() =>
				generated.result.map(({ puzzle }) => engine.countSolutions(puzzle))
			);
			if (uniqueness.result.some((count) => count !== 1))
				throw new Error('Unexpected solution count.');
			const start = performance.now();
			const worker = engine.createWorker();
			function emptyBatch() {
				return new Promise<void>((resolve, reject) => {
					worker.onmessage = ({ data }: MessageEvent<{ type: string }>) => {
						if (data.type === 'result') resolve();
						else reject(new Error('Worker failed the empty-batch benchmark.'));
					};
					worker.onerror = () => reject(new Error('Could not load the benchmark worker.'));
					worker.postMessage({ type: 'generate', runId: 'overhead', jobs: [], options });
				});
			}
			await emptyBatch();
			const workerStartupMs = performance.now() - start;
			const roundTripStart = performance.now();
			for (let trial = 0; trial < 100; trial++) await emptyBatch();
			const emptyBatchMs = (performance.now() - roundTripStart) / 100;
			worker.terminate();
			return {
				workerStartupMs,
				emptyBatchMs,
				boards: options.count,
				solvedBoardMs: solutions.milliseconds,
				fullGenerationMs: generated.milliseconds,
				cappedCountMs: uniqueness.milliseconds
			};
		});
		console.log(timings);

		const workloads: { difficulty: Difficulty; count: number; workerCounts: number[] }[] = [
			...([35, 350, 3500] as const).map((count) => ({
				difficulty: 'Medium' as const,
				count,
				workerCounts: [...new Set([1, 2, 4, workers].filter((count) => count <= workers))]
			})),
			{ difficulty: 'Hard', count: 35, workerCounts: [1] },
			{ difficulty: 'Hard', count: 350, workerCounts: [workers] },
			{ difficulty: 'Expert', count: 350, workerCounts: [workers] }
		];
		const metrics = [];
		for (const { difficulty, count, workerCounts } of workloads) {
			let expected: string | undefined;
			for (const workerCount of workerCounts) {
				const metric = await measureBulk(page, count, workerCount, difficulty);
				expected ??= metric.hash;
				assert.equal(metric.hash, expected, 'Seeded runs must match across pool sizes');
				metrics.push({
					difficulty,
					puzzles: count,
					workers: workerCount,
					seconds: +(metric.elapsed / 1000).toFixed(3),
					puzzlesPerSecond: Math.round((count * 1000) / metric.elapsed),
					firstProgressMs: Math.round(metric.firstMs)
				});
			}
		}
		console.table(metrics);
		if (process.argv.includes('--configurations')) await benchmarkConfigurations(page, workers);
	} finally {
		await browser.close();
		await server.stop(true);
	}
} finally {
	await rm(directory, { recursive: true, force: true });
}
