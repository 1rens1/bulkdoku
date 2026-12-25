import { DiagnosticError } from '../diagnostic-error';
import { generatePuzzle } from './generator';
import { GenerationExhaustedError } from './types';
import type { WorkerRequest, WorkerResponse } from './worker-protocol';

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
	const { runId, options, jobs } = event.data;
	try {
		const results = jobs.map(({ index, seed }) => ({
			index,
			...generatePuzzle(options, seed)
		}));
		const response: WorkerResponse = { type: 'result', runId, results };
		self.postMessage(response, {
			transfer: results.flatMap(({ puzzle, solution }) => [puzzle.buffer, solution.buffer])
		});
	} catch (error) {
		const response: WorkerResponse = {
			type: 'error',
			runId,
			message: error instanceof Error ? error.message : 'Puzzle generation failed',
			exhausted: error instanceof GenerationExhaustedError,
			code:
				error instanceof DiagnosticError && error.code === 'wasm_init_failed'
					? error.code
					: undefined
		};
		self.postMessage(response);
	}
});
