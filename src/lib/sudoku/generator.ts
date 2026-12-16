import { isSolvedBoard, SIZE } from './board';
import { DIFFICULTY_LEVELS } from './presets';
import { UINT32_SIZE } from './rng';
import { GenerationExhaustedError, type GeneratorOptions, type Puzzle } from './types';

import { getEngine } from './wasm-engine';

function positiveInteger(value: number): boolean {
	return Number.isSafeInteger(value) && value > 0;
}

export function validateOptions(options: GeneratorOptions): void {
	if (!positiveInteger(options.count) || options.count >= UINT32_SIZE) {
		throw new RangeError('Count must be a positive 32-bit integer');
	}
	if (!positiveInteger(options.maxAttemptsPerPuzzle)) {
		throw new RangeError('Attempt limit must be a positive integer');
	}
	if (
		!Number.isInteger(options.minClues) ||
		!Number.isInteger(options.maxClues) ||
		options.minClues < 17 ||
		options.maxClues > 81 ||
		options.minClues > options.maxClues
	) {
		throw new RangeError('Clue counts must satisfy 17 ≤ minimum ≤ maximum ≤ 81');
	}
	if (options.symmetry !== 'none' && options.symmetry !== 'rotational') {
		throw new RangeError('Unknown symmetry');
	}
	if (typeof options.requireSinglesSolvable !== 'boolean') {
		throw new TypeError('Singles requirement must be a boolean');
	}
	if (
		options.seed !== undefined &&
		(!Number.isInteger(options.seed) || options.seed < 0 || options.seed >= UINT32_SIZE)
	) {
		throw new RangeError('Seed must be an unsigned 32-bit integer');
	}
	if (options.difficulty !== undefined && !DIFFICULTY_LEVELS.includes(options.difficulty)) {
		throw new RangeError('Unknown difficulty');
	}
	if (options.requireSinglesSolvable && options.difficulty && options.difficulty !== 'Beginner') {
		throw new RangeError('The requested difficulty requires techniques beyond naked singles');
	}
}

export function generateSolvedBoard(seed: number): Uint8Array {
	const { exports, solution } = getEngine();
	exports.solved_board(seed);
	return solution.slice();
}

export function validPuzzle(result: Puzzle, options: GeneratorOptions): boolean {
	const { puzzle, solution, clueCount } = result;
	if (
		!(puzzle instanceof Uint8Array) ||
		puzzle.length !== SIZE ||
		!(solution instanceof Uint8Array) ||
		solution.length !== SIZE ||
		!Number.isInteger(clueCount) ||
		clueCount < options.minClues ||
		clueCount > options.maxClues
	) {
		return false;
	}
	let clues = 0;
	for (let cell = 0; cell < SIZE; cell++) {
		if (!solution[cell]) return false;
		if (puzzle[cell]) {
			if (puzzle[cell] !== solution[cell]) return false;
			clues++;
		}
		if (options.symmetry === 'rotational' && Boolean(puzzle[cell]) !== Boolean(puzzle[80 - cell])) {
			return false;
		}
	}
	return clues === clueCount && isSolvedBoard(solution);
}

function tryGenerate(
	options: GeneratorOptions,
	seed: number,
	attempts: number
): Puzzle | undefined {
	const { exports, puzzle, solution } = getEngine();
	const flags =
		Number(options.symmetry === 'rotational') | (Number(options.requireSinglesSolvable) << 1);
	const difficulty = options.difficulty ? DIFFICULTY_LEVELS.indexOf(options.difficulty) + 1 : 0;
	const clueCount = exports.generate(
		seed,
		attempts,
		options.minClues,
		options.maxClues,
		flags,
		difficulty
	);
	if (!clueCount) return;
	return { clueCount, puzzle: puzzle.slice(), solution: solution.slice() };
}

export function generatePuzzle(options: GeneratorOptions, seed: number): Puzzle {
	const result = tryGenerate(options, seed, options.maxAttemptsPerPuzzle);
	if (!result) throw exhausted(options);
	return result;
}

// Local generation can yield between attempts without changing the RNG stream.
export function generateAttempt(options: GeneratorOptions, seed: number): Puzzle | number {
	return tryGenerate(options, seed, 1) ?? getEngine().exports.rng_state() >>> 0;
}

export function exhausted(options: GeneratorOptions): GenerationExhaustedError {
	return new GenerationExhaustedError(
		`No puzzle matched the settings after ${options.maxAttemptsPerPuzzle} attempts.`
	);
}
