import { afterEach, describe, expect, it, vi } from 'vitest';
import { generatePuzzle } from '../generator';
import { generateBulk } from '../pool';
import { jobSeed } from '../rng';
import { GenerationExhaustedError, WorkerFailureError, type GeneratorOptions } from '../types';
import type { WorkerRequest, WorkerResponse } from '../worker-protocol';

const options: GeneratorOptions = {
	count: 45,
	seed: 1234,
	minClues: 29,
	maxClues: 35,
	symmetry: 'none',
	requireSinglesSolvable: false,
	maxAttemptsPerPuzzle: 60
};

type Behavior = (worker: FakeWorker, request: WorkerRequest) => void;

class FakeWorker extends EventTarget {
	static instances: FakeWorker[] = [];
	static behavior: Behavior;
	terminated = false;

	constructor() {
		super();
		FakeWorker.instances.push(this);
	}

	postMessage(request: WorkerRequest) {
		FakeWorker.behavior(this, request);
	}

	reply(request: WorkerRequest, seedFor = (seed: number) => seed) {
		this.send({
			type: 'result',
			runId: request.runId,
			results: request.jobs
				.map(({ index, seed }) => ({
					index,
					...generatePuzzle(request.options, seedFor(seed))
				}))
				.reverse()
		});
	}

	send(data: WorkerResponse) {
		if (!this.terminated) this.dispatchEvent(new MessageEvent('message', { data }));
	}

	terminate() {
		this.terminated = true;
	}
}

function mockWorkers(behavior: Behavior) {
	FakeWorker.instances = [];
	FakeWorker.behavior = behavior;
	vi.stubGlobal('Worker', FakeWorker);
}

afterEach(() => vi.unstubAllGlobals());

describe('bulk generation', () => {
	it('preserves engine initialization diagnostics from workers', async () => {
		mockWorkers((worker, { runId }) =>
			worker.send({
				type: 'error',
				runId,
				message: 'Blocked',
				exhausted: false,
				code: 'wasm_init_failed'
			})
		);
		await expect(generateBulk(options)).rejects.toMatchObject({ code: 'wasm_init_failed' });
	});
	it('preserves seeded output across worker counts and scheduling and ignores stale results', async () => {
		mockWorkers((worker, request) => {
			const delay = request.jobs[0].index % 3 === 0 ? 8 : 0;
			setTimeout(() => {
				worker.send({ type: 'error', runId: 'stale', message: 'Stale!', exhausted: false });
				worker.reply(request);
			}, delay);
		});
		const progress: number[] = [];
		const serial = await generateBulk(options, { workerCount: 1 });
		const parallel = await generateBulk(options, {
			workerCount: 4,
			onProgress: ({ completed, total }) => {
				expect(total).toBe(options.count);
				progress.push(completed);
			}
		});
		expect(FakeWorker.instances).toHaveLength(5);
		expect(FakeWorker.instances.every((worker) => worker.terminated)).toBe(true);
		expect(parallel).toEqual(serial);
		expect(new Set(parallel.map(({ puzzle }) => puzzle.join(''))).size).toBe(options.count);
		expect(progress).toEqual([...new Set(progress)].sort((a, b) => a - b));
		expect(progress.at(-1)).toBe(options.count);
		const other = await generateBulk({ ...options, seed: 90 }, { workerCount: 2 });
		expect(
			other.filter(({ puzzle }, i) => puzzle.join('') !== serial[i].puzzle.join('')).length
		).toBeGreaterThan(40);
	});

	it('resolves in-batch duplicates in index order with deterministic retry seeds', async () => {
		const seeds: number[] = [];
		mockWorkers((worker, request) =>
			queueMicrotask(() =>
				worker.reply(request, (seed) => {
					seeds.push(seed);
					return seed === jobSeed(options.seed!, 1) ? jobSeed(options.seed!, 0) : seed;
				})
			)
		);
		const results = await generateBulk({ ...options, count: 3 }, { workerCount: 2 });
		expect(seeds).toContain(jobSeed(options.seed!, 1, 1));
		expect(new Set(results.map(({ puzzle }) => puzzle.join(''))).size).toBe(3);
	});

	it('bounds repeated duplicate retries', async () => {
		mockWorkers((worker, request) => queueMicrotask(() => worker.reply(request, () => 12)));
		await expect(generateBulk({ ...options, count: 2 })).rejects.toThrow(GenerationExhaustedError);
	});

	it('terminates active workers on abort and keeps the next run independent', async () => {
		mockWorkers(() => {});
		const controller = new AbortController();
		const progress = vi.fn();
		const pending = generateBulk(options, {
			signal: controller.signal,
			onProgress: progress,
			workerCount: 3
		});
		controller.abort();
		await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
		expect(progress).not.toHaveBeenCalled();
		expect(FakeWorker.instances.every((worker) => worker.terminated)).toBe(true);
		mockWorkers((worker, request) => queueMicrotask(() => worker.reply(request)));
		await expect(generateBulk({ ...options, count: 2 })).resolves.toHaveLength(2);
	});

	it('distinguishes worker failure from exhaustion and rejects malformed batches', async () => {
		mockWorkers((worker) => queueMicrotask(() => worker.dispatchEvent(new Event('error'))));
		await expect(generateBulk(options)).rejects.toThrow(WorkerFailureError);
		mockWorkers((worker, request) =>
			queueMicrotask(() => worker.send({ type: 'result', runId: request.runId, results: [] }))
		);
		await expect(generateBulk(options)).rejects.toThrow(WorkerFailureError);
		mockWorkers((worker, request) =>
			queueMicrotask(() =>
				worker.send({ type: 'error', runId: request.runId, message: 'No match', exhausted: true })
			)
		);
		await expect(generateBulk(options)).rejects.toThrow(GenerationExhaustedError);
	});

	it('yields and supports cancellation when workers are unavailable', async () => {
		vi.stubGlobal(
			'Worker',
			class {
				constructor() {
					throw new Error('Workers disabled');
				}
			}
		);
		const controller = new AbortController();
		const pending = generateBulk(options, { signal: controller.signal });
		controller.abort();
		await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
		await expect(generateBulk({ ...options, count: 2 })).resolves.toHaveLength(2);
		await expect(
			generateBulk({ ...options, count: 1, minClues: 17, maxClues: 17, maxAttemptsPerPuzzle: 1 })
		).rejects.toThrow(GenerationExhaustedError);
	});

	it.each([
		{ count: 0 },
		{ count: 1.5 },
		{ minClues: 16 },
		{ maxClues: 82 },
		{ minClues: 38 },
		{ symmetry: 'diagonal' },
		{ maxAttemptsPerPuzzle: 0 },
		{ seed: -1 },
		{ requireSinglesSolvable: 'yes' },
		{ difficulty: 'Extreme' }
	])('rejects invalid settings %j', async (invalid) => {
		await expect(generateBulk({ ...options, ...invalid } as GeneratorOptions)).rejects.toThrow();
	});
});
