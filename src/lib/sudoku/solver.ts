import { SIZE } from './board';
import { rateDifficulty } from './rating';
import { getEngine } from './wasm-engine';

export function countSolutions(board: Uint8Array, limit = 2): number {
	if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('Invalid solution limit');
	if (board.length !== SIZE) return 0;
	const { exports, puzzle } = getEngine();
	puzzle.set(board);
	return exports.count_solutions(limit);
}

export function solvesWithNakedSingles(board: Uint8Array): boolean {
	return rateDifficulty(board, 'Beginner') === 'Beginner';
}
