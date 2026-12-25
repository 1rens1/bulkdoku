import type { GeneratorOptions, Puzzle } from './types';

export interface Job {
	index: number;
	seed: number;
}

export interface WorkerRequest {
	type: 'generate';
	runId: string;
	jobs: Job[];
	options: GeneratorOptions;
}

export interface IndexedPuzzle extends Puzzle {
	index: number;
}

export type WorkerResponse =
	| { type: 'result'; runId: string; results: IndexedPuzzle[] }
	| {
			type: 'error';
			runId: string;
			message: string;
			exhausted: boolean;
			code?: 'wasm_init_failed';
	  };
