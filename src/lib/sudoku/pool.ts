import { getWorkerLimits, MAX_WORKER_COUNT } from './worker-limits';
import { DiagnosticError } from '../diagnostic-error';
import { exhausted, generateAttempt, validPuzzle, validateOptions } from './generator';
import { jobSeed } from './rng';
import {
	GenerationExhaustedError,
	WorkerFailureError,
	type GeneratorOptions,
	type GenerationRun,
	type Puzzle
} from './types';
import type { IndexedPuzzle, Job, WorkerRequest, WorkerResponse } from './worker-protocol';

const BATCH_SIZE = 4;
const MAX_DUPLICATE_RETRIES = 8;
let nextRunId = 0;

function abortError(): DOMException {
	return new DOMException('Generation cancelled', 'AbortError');
}

function yieldToBrowser(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}

function startWorkers(count: number): Worker[] {
	const workers: Worker[] = [];
	if (typeof Worker === 'undefined') return workers;

	while (workers.length < count) {
		try {
			workers.push(
				new Worker(new URL('./generator.worker.ts', import.meta.url), { type: 'module' })
			);
		} catch {
			break;
		}
	}
	return workers;
}

function requestBatch(
	worker: Worker,
	request: WorkerRequest,
	signal: AbortSignal
): Promise<IndexedPuzzle[]> {
	return new Promise((resolve, reject) => {
		function finish(error: Error | undefined, results?: IndexedPuzzle[]) {
			worker.removeEventListener('message', onMessage);
			worker.removeEventListener('error', onError);
			worker.removeEventListener('messageerror', onError);
			signal.removeEventListener('abort', onAbort);
			if (error) reject(error);
			else resolve(results!);
		}
		function onAbort() {
			finish(abortError());
		}
		function onError(event: Event) {
			event.preventDefault();
			finish(new WorkerFailureError('A Sudoku worker stopped unexpectedly.'));
		}
		function onMessage(event: MessageEvent<WorkerResponse>) {
			const response = event.data;
			if (!response || typeof response.runId !== 'string') {
				finish(new WorkerFailureError('A Sudoku worker returned an invalid message.'));
				return;
			}
			if (response.runId !== request.runId) return;
			if (
				response.type === 'error' &&
				typeof response.message === 'string' &&
				typeof response.exhausted === 'boolean'
			) {
				if (response.code === 'wasm_init_failed') {
					finish(new DiagnosticError(response.code, response.message));
					return;
				}
				finish(
					response.exhausted
						? new GenerationExhaustedError(response.message)
						: new WorkerFailureError(response.message)
				);
				return;
			}
			if (
				response.type !== 'result' ||
				!Array.isArray(response.results) ||
				response.results.length !== request.jobs.length
			) {
				finish(new WorkerFailureError('A Sudoku worker returned an invalid batch.'));
				return;
			}
			const pending = new Set(request.jobs.map(({ index }) => index));
			for (const result of response.results) {
				if (!result || !pending.delete(result.index) || !validPuzzle(result, request.options)) {
					finish(new WorkerFailureError('A Sudoku worker returned an invalid puzzle.'));
					return;
				}
			}
			finish(undefined, response.results);
		}

		if (signal.aborted) return onAbort();
		worker.addEventListener('message', onMessage);
		worker.addEventListener('error', onError);
		worker.addEventListener('messageerror', onError);
		signal.addEventListener('abort', onAbort, { once: true });
		try {
			worker.postMessage(request);
		} catch {
			finish(new WorkerFailureError('Could not send jobs to a Sudoku worker.'));
		}
	});
}

async function generateLocally(
	local: { deadline: number },
	job: Job,
	options: GeneratorOptions,
	signal: AbortSignal
): Promise<IndexedPuzzle> {
	let seed = job.seed;
	for (let attempt = 0; attempt < options.maxAttemptsPerPuzzle; attempt++) {
		if (performance.now() >= local.deadline) {
			await yieldToBrowser();
			local.deadline = performance.now() + 8;
		}
		if (signal.aborted) throw abortError();
		const result = generateAttempt(options, seed);
		if (typeof result === 'number') seed = result;
		else return { index: job.index, ...result };
	}
	throw exhausted(options);
}

export async function generateBulk(
	options: GeneratorOptions,
	run: GenerationRun = {}
): Promise<Puzzle[]> {
	const settings = { ...options };
	validateOptions(settings);
	const { signal, onProgress, workerCount } = run;
	if (workerCount !== undefined && (!Number.isSafeInteger(workerCount) || workerCount < 1)) {
		throw new RangeError('Worker count must be a positive integer.');
	}
	if (signal?.aborted) throw abortError();
	const root = settings.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
	const runId = String(++nextRunId);
	const controller = new AbortController();
	const abort = () => controller.abort();
	signal?.addEventListener('abort', abort, { once: true });
	const { auto } = getWorkerLimits();
	const workers = startWorkers(Math.min(workerCount ?? auto, MAX_WORKER_COUNT, settings.count));
	const local = workers.length ? undefined : { deadline: 0 };
	const results: Puzzle[] = [];
	const seen = new Set<string>();
	let lastProgress = -Infinity;

	function request(worker: Worker, jobs: Job[]) {
		return requestBatch(
			worker,
			{ type: 'generate', runId, jobs, options: settings },
			controller.signal
		);
	}

	async function accept(candidate: IndexedPuzzle, workersIdle?: Promise<unknown>) {
		let result = candidate;
		for (let retry = 0; ; retry++) {
			if (controller.signal.aborted) throw abortError();
			const key = String.fromCharCode(...result.puzzle);
			if (!seen.has(key)) {
				seen.add(key);
				results.push({
					puzzle: result.puzzle,
					solution: result.solution,
					clueCount: result.clueCount
				});
				const now = performance.now();
				if (results.length < settings.count && now - lastProgress >= 75) {
					lastProgress = now;
					onProgress?.({ completed: results.length, total: settings.count });
				}
				return;
			}
			if (retry === MAX_DUPLICATE_RETRIES) {
				throw new GenerationExhaustedError(
					`Could not generate distinct puzzle ${result.index + 1}.`
				);
			}
			const job = { index: result.index, seed: jobSeed(root, result.index, retry + 1) };
			await workersIdle;
			result = local
				? await generateLocally(local, job, settings, controller.signal)
				: (await request(workers[0], [job]))[0];
		}
	}

	try {
		if (local) {
			for (let index = 0; index < settings.count; index++) {
				await accept(
					await generateLocally(
						local,
						{ index, seed: jobSeed(root, index) },
						settings,
						controller.signal
					)
				);
			}
		} else {
			// Keep the reorder buffer bounded while giving idle workers the next small batch.
			const windowSize = workers.length * BATCH_SIZE * 4;
			for (let start = 0; start < settings.count; start += windowSize) {
				const end = Math.min(start + windowSize, settings.count);
				const batchSize = Math.min(BATCH_SIZE, Math.ceil((end - start) / workers.length));
				const receive: Array<(puzzle: IndexedPuzzle) => void> = [];
				const ordered = Array.from(
					{ length: end - start },
					(_, offset) => new Promise<IndexedPuzzle>((resolve) => (receive[offset] = resolve))
				);
				let next = start;
				const dispatch = Promise.all(
					workers.map(async (worker) => {
						while (next < end) {
							const batchStart = next;
							next = Math.min(end, next + batchSize);
							const jobs = Array.from({ length: next - batchStart }, (_, offset) => {
								const index = batchStart + offset;
								return { index, seed: jobSeed(root, index) };
							});
							for (const puzzle of await request(worker, jobs))
								receive[puzzle.index - start](puzzle);
						}
					})
				);
				const collect = async () => {
					for (const puzzle of ordered) await accept(await puzzle, dispatch);
				};
				await Promise.all([dispatch, collect()]);
			}
		}
		if (controller.signal.aborted) throw abortError();
		onProgress?.({ completed: settings.count, total: settings.count });
		return results;
	} finally {
		controller.abort();
		signal?.removeEventListener('abort', abort);
		for (const worker of workers) worker.terminate();
	}
}
