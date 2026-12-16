import type { Puzzle } from '../sudoku/types';
import type { GeneratorSettings, PuzzleBook } from './types';

export const PUZZLES_PER_PAGE = 35;

function grid(board: Uint8Array): Uint8Array[] {
	return Array.from({ length: 9 }, (_, row) => board.subarray(row * 9, row * 9 + 9));
}

export function createPuzzleBook(settings: GeneratorSettings, puzzles: Puzzle[]): PuzzleBook {
	if (puzzles.length !== settings.pageCount * PUZZLES_PER_PAGE) {
		throw new RangeError('A book requires one complete batch of puzzles.');
	}
	return {
		settings: { ...settings },
		createdAt: new Date().toISOString(),
		pages: Array.from({ length: settings.pageCount }, (_, pageIndex) => ({
			pageNumber: pageIndex + 1,
			puzzles: Array.from({ length: PUZZLES_PER_PAGE }, (_, puzzleIndex) => {
				const index = pageIndex * PUZZLES_PER_PAGE + puzzleIndex;
				return { index: index + 1, grid: grid(puzzles[index].puzzle) };
			})
		}))
	};
}

const blankGrid = grid(new Uint8Array(81));
export const BLANK_PUZZLES = Array.from({ length: PUZZLES_PER_PAGE }, (_, index) => ({
	index: index + 1,
	grid: blankGrid
}));
