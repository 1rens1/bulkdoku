export interface Puzzle {
	puzzle: Uint8Array;
	solution: Uint8Array;
	clueCount: number;
}

export type Difficulty = 'Beginner' | 'Easy' | 'Medium' | 'Hard' | 'Expert';

export interface GeneratorOptions {
	count: number;
	minClues: number;
	maxClues: number;
	symmetry: 'none' | 'rotational';
	requireSinglesSolvable: boolean;
	seed?: number;
	maxAttemptsPerPuzzle: number;
	difficulty?: Difficulty;
}

export interface GenerationProgress {
	completed: number;
	total: number;
}

export interface GenerationRun {
	signal?: AbortSignal;
	onProgress?: (progress: GenerationProgress) => void;
	workerCount?: number;
}

export class GenerationExhaustedError extends Error {
	override name = 'GenerationExhaustedError';
}

export class WorkerFailureError extends Error {
	override name = 'WorkerFailureError';
}
