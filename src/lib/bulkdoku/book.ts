import type { DetailArtwork } from './glyphs';
import type { Puzzle } from '../sudoku/types';
import { planPage } from './puzzle-layout';
import type { BookPuzzle, GeneratorSettings, PuzzleBook } from './types';

function grid(board: Uint8Array): Uint8Array[] {
	return Array.from({ length: 9 }, (_, row) => board.subarray(row * 9, row * 9 + 9));
}

export function createPuzzleBook(
	settings: GeneratorSettings,
	puzzles: Puzzle[],
	difficultyLabel?: string,
	detailArtwork?: DetailArtwork
): PuzzleBook {
	return paginatePuzzles(
		settings,
		puzzles.map(({ puzzle }, index) => ({ index: index + 1, grid: grid(puzzle) })),
		difficultyLabel,
		detailArtwork
	);
}

export function paginatePuzzles(
	settings: GeneratorSettings,
	puzzles: BookPuzzle[],
	difficultyLabel?: string,
	detailArtwork?: DetailArtwork
): PuzzleBook {
	const { puzzleCount: count } = planPage(settings, difficultyLabel, detailArtwork);
	if (puzzles.length !== settings.pageCount * count)
		throw new RangeError('A book requires one complete batch of puzzles.');
	return {
		layoutVersion: 3,
		detailArtwork,
		difficultyLabel,
		settings,
		createdAt: new Date().toISOString(),
		pages: Array.from({ length: settings.pageCount }, (_, pageIndex) => ({
			pageNumber: pageIndex + 1,
			puzzles: puzzles.slice(pageIndex * count, (pageIndex + 1) * count)
		}))
	};
}

const blankGrid = grid(new Uint8Array(81));
export function previewPuzzles(
	count: number,
	start: number,
	available: BookPuzzle[] = []
): BookPuzzle[] {
	return Array.from(
		{ length: count },
		(_, index) => available[start + index] ?? { index: start + index + 1, grid: blankGrid }
	);
}
