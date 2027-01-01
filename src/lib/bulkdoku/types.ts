import type { Difficulty } from '../sudoku/types';
import type { CoverArtwork, DetailArtwork, DigitFont } from './glyphs';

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
export type MeasurementUnit = 'mm' | 'in';

export const COLOR_ROLES = ['digits', 'border', 'dividers', 'guides'] as const;
export type ColorRole = (typeof COLOR_ROLES)[number];
export type PuzzleColors = Record<ColorRole, string>;

export type PageDensity = 'auto' | 'large' | 'compact';

export interface NumberAppearance {
	color?: string;
	edge: 'top' | 'bottom';
	align: 'left' | 'center' | 'right';
}

export interface PageDetailAppearance {
	position: 'top' | 'bottom';
	align: 'left' | 'center' | 'right';
	fontSize: number;
	fontSizeUnit: 'pt';
	color?: string;
}

export interface PageSettings {
	printLanguage?: 'app' | 'en' | 'id' | 'es' | 'pt-BR' | 'fr' | 'de' | 'ja';
	density?: PageDensity;
	rows?: number;
	puzzlesPerPage: number;
	columns?: number;
	puzzleWidthMm?: number;
	marginMm?: number;
	edgeMargins?: { top: number; right: number; bottom: number; left: number };
	horizontalGapMm?: number;
	verticalGapMm?: number;
	headerGapMm?: number;
	footerGapMm?: number;
	detailArrangement?: 'inline' | 'stacked';
	clueScalePercent?: number;
	placement: 'top' | 'top-center' | 'center' | 'left' | 'right' | 'bottom';
	boardStyle?: 'default' | 'minimal';
	clueStyle?: 'numbers' | 'dots' | 'empty';
	font: 'sans' | 'serif' | 'mono' | 'comic' | 'installed';
	fontWeight?: 300 | 400 | 500 | 600 | 700;
	detailFont?: 'digits' | Exclude<PageSettings['font'], 'installed'>;
	detailFontWeight?: PageSettings['fontWeight'];
	installedFont?: DigitFont;
	colors: PuzzleColors;
	borderPt?: number;
	cellGuides: 'lines' | 'dots' | 'off';
	puzzleNumbers: boolean;
	pageNumbers: boolean;
	showDifficulty: boolean;
	showDate: boolean;
	showTitle: boolean;
	pageTitle: string;
	dateFormat: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
	difficultyAppearance: PageDetailAppearance;
	dateAppearance: PageDetailAppearance;
	titleAppearance: PageDetailAppearance;
	puzzleNumberStyle?: NumberAppearance;
	pageNumberFormat?: 'number' | 'fraction';
	pageNumberStyle?: NumberAppearance;
	output: 'pages' | 'booklet';
	cover: boolean;
	coverTitle: string;
	bindingMm: number;
}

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
	unit?: MeasurementUnit;
	layout?: PageSettings;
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
	layoutVersion?: 2 | 3 | 4;
	difficultyLabel?: string;
	settings: GeneratorSettings;
	pages: PuzzlePage[];
	createdAt: string;
	digitFont?: DigitFont;
	detailArtwork?: DetailArtwork;
	coverArtwork?: CoverArtwork;
}
