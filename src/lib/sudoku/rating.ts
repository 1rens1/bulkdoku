import { SIZE } from './board';
import { DIFFICULTY_LEVELS } from './presets';
import type { Difficulty } from './types';
import { getEngine } from './wasm-engine';

export function rateDifficulty(
	board: Uint8Array,
	ceiling: Difficulty = 'Expert'
): Difficulty | undefined {
	if (board.length !== SIZE) return;
	const { exports, puzzle } = getEngine();
	puzzle.set(board);
	const level = exports.rate(DIFFICULTY_LEVELS.indexOf(ceiling) + 1);
	return DIFFICULTY_LEVELS[level - 1];
}
