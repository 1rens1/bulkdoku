import type { Difficulty } from '../sudoku/types';

export type StandardPaperSize =
	| 'A3'
	| 'A4'
	| 'A5'
	| 'A6'
	| 'B4'
	| 'B5'
	| 'F4'
	| 'Letter'
	| 'Legal'
	| 'Tabloid'
	| 'Executive'
	| 'Statement'
	| 'A0'
	| 'A1'
	| 'A2'
	| 'A7'
	| 'B6'
	| 'JIS B4'
	| 'JIS B5'
	| 'JIS B6'
	| 'Super B'
	| 'F4 (210 mm)'
	| 'Folio'
	| 'Foolscap'
	| 'Oficio 9'
	| 'Mexico-Oficio'
	| '4 × 6 in'
	| '5 × 7 in';
export type PaperSize = StandardPaperSize | 'Custom';
export type PageOrientation = 'portrait' | 'landscape';

export interface CustomPaperSize {
	widthMm: number;
	heightMm: number;
}

export interface GeneratorSettings {
	pageCount: number;
	difficulty: Difficulty;
	paperSize: PaperSize;
	customPaperSize?: CustomPaperSize;
	orientation: PageOrientation;
}

export interface BookPuzzle {
	index: number;
	grid: Uint8Array[];
}

export interface PuzzlePage {
	pageNumber: number;
	puzzles: BookPuzzle[];
}

export interface PuzzleBook {
	settings: GeneratorSettings;
	pages: PuzzlePage[];
	createdAt: string;
}
