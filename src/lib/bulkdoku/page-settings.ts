import {
	COLOR_ROLES,
	type ColorRole,
	type NumberAppearance,
	type PageDetailAppearance,
	type PageSettings,
	type PuzzleColors
} from './types';
import { normalizeDigitFont } from './glyphs';

export const MAX_PUZZLES_PER_PAGE = 99;
export const MAX_COLUMNS = 99;
export const PUZZLES_PER_PAGE = 35;
export const DEFAULT_DETAIL_GAP_MM = 3;
export const MIN_CLUE_SCALE_PERCENT = 50;
export const MAX_CLUE_SCALE_PERCENT = 140;
export const MM_PER_POINT = 25.4 / 72;
export const DEFAULT_COLORS: PuzzleColors = {
	digits: '#111111',
	border: '#404040',
	dividers: '#404040',
	guides: '#adadad'
};
export const DEFAULT_NUMBER_APPEARANCE: NumberAppearance = {
	edge: 'bottom',
	align: 'center'
};

export const DEFAULT_DIGIT_WEIGHT = 500;
export const DEFAULT_DETAIL_WEIGHT = 500;

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
	puzzlesPerPage: PUZZLES_PER_PAGE,
	placement: 'center',
	boardStyle: 'default',
	clueStyle: 'numbers',
	font: 'sans',
	fontWeight: DEFAULT_DIGIT_WEIGHT,
	detailFont: 'digits',
	detailFontWeight: DEFAULT_DETAIL_WEIGHT,
	colors: DEFAULT_COLORS,
	cellGuides: 'lines',
	puzzleNumbers: false,
	pageNumbers: true,
	pageNumberFormat: 'number',
	showDifficulty: false,
	showDate: false,
	showTitle: false,
	pageTitle: 'Sudoku',
	dateFormat: 'YYYY-MM-DD',
	difficultyAppearance: { position: 'top', align: 'center', fontSize: 9, fontSizeUnit: 'pt' },
	dateAppearance: { position: 'top', align: 'right', fontSize: 9, fontSizeUnit: 'pt' },
	titleAppearance: { position: 'top', align: 'left', fontSize: 9, fontSizeUnit: 'pt' },
	output: 'pages',
	cover: false,
	coverTitle: 'Sudoku',
	bindingMm: 4
};

function record(value: unknown): Record<string, unknown> {
	return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function numberIn(value: unknown, maximum: number, minimum = 0): number | undefined {
	return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum
		? value
		: undefined;
}

export function normalizeHex(value: unknown): string | undefined {
	if (typeof value !== 'string') return;
	const match = /^#?([0-9a-f]{6})$/i.exec(value.trim());
	if (match) return '#' + match[1].toLowerCase();
}

export function isColorRole(value: unknown): value is ColorRole {
	return COLOR_ROLES.some((role) => role === value);
}

export function canLinkColor(colors: PuzzleColors, target: ColorRole, source: ColorRole): boolean {
	const visited = new Set<ColorRole>([target]);
	let current: string = source;
	while (isColorRole(current)) {
		if (visited.has(current)) return false;
		visited.add(current);
		current = colors[current];
	}
	return true;
}

export function resolveColor(colors: PuzzleColors, role: ColorRole): string {
	const visited = new Set<ColorRole>();
	let current: string = role;
	while (isColorRole(current) && !visited.has(current)) {
		visited.add(current);
		current = colors[current];
	}
	return normalizeHex(current) ?? DEFAULT_COLORS[role];
}

function normalizeNumberAppearance(value: unknown): NumberAppearance | undefined {
	if (!value || typeof value !== 'object') return;
	const { color, edge, align } = record(value);
	return {
		color: normalizeHex(color),
		edge: edge === 'top' ? 'top' : 'bottom',
		align: align === 'left' || align === 'right' ? align : 'center'
	};
}

function normalizeDetailAppearance(
	value: unknown,
	fallback: PageDetailAppearance
): PageDetailAppearance {
	const saved = record(value);
	return {
		position: saved.position === 'bottom' ? 'bottom' : 'top',
		align:
			saved.align === 'left' || saved.align === 'right' || saved.align === 'center'
				? saved.align
				: fallback.align,
		fontSize: (() => {
			const fontSize = saved.fontSize;
			if (typeof fontSize !== 'number' || !Number.isFinite(fontSize)) return 9;
			const points = saved.fontSizeUnit === 'pt' ? fontSize : fontSize / MM_PER_POINT;
			return Math.min(36, Math.max(4, points));
		})(),
		fontSizeUnit: 'pt',
		color: normalizeHex(saved.color)
	};
}

export function puzzleFont(style: PageSettings): PageSettings['font'] {
	return style.font;
}

export function normalizePageSettings(value: unknown): PageSettings | undefined {
	if (!value || typeof value !== 'object') return;
	const saved = record(value);
	const legacyStyle =
		saved.boardStyle === undefined && saved.clueStyle === undefined ? saved.puzzleStyle : undefined;
	const legacyMinimal =
		legacyStyle === 'default' || legacyStyle === 'dots' || legacyStyle === 'empty';
	const savedColors = record(saved.colors);
	const colors = { ...DEFAULT_COLORS };
	for (const role of COLOR_ROLES) {
		const color = savedColors[role];
		colors[role] =
			isColorRole(color) && canLinkColor(colors, role, color)
				? color
				: (normalizeHex(color) ?? DEFAULT_COLORS[role]);
	}
	if (legacyMinimal) {
		Object.assign(colors, {
			digits: '#b2b2b2',
			border: '#404040',
			dividers: '#bfbfbf',
			guides: '#cfcfcf'
		});
	}
	const edges = record(saved.edgeMargins);
	const top = numberIn(edges.top, 120);
	const right = numberIn(edges.right, 120);
	const bottom = numberIn(edges.bottom, 120);
	const left = numberIn(edges.left, 120);
	const installedFont = normalizeDigitFont(saved.installedFont);
	const font = legacyStyle === 'default' ? 'comic' : saved.font;
	return {
		printLanguage:
			typeof saved.printLanguage === 'string' &&
			['app', 'en', 'id', 'es', 'pt-BR', 'fr', 'de', 'ja'].includes(saved.printLanguage)
				? (saved.printLanguage as PageSettings['printLanguage'])
				: 'app',
		density:
			saved.density === 'auto' || saved.density === 'large' || saved.density === 'compact'
				? saved.density
				: undefined,
		rows: Number.isInteger(saved.rows) ? numberIn(saved.rows, MAX_PUZZLES_PER_PAGE, 1) : undefined,
		puzzlesPerPage: Math.round(
			numberIn(saved.puzzlesPerPage, MAX_PUZZLES_PER_PAGE, 1) ?? PUZZLES_PER_PAGE
		),
		columns: Number.isInteger(saved.columns) ? numberIn(saved.columns, MAX_COLUMNS, 1) : undefined,
		puzzleWidthMm: numberIn(saved.puzzleWidthMm, 1200, 1),
		marginMm: numberIn(saved.marginMm, 120),
		edgeMargins:
			top !== undefined && right !== undefined && bottom !== undefined && left !== undefined
				? { top, right, bottom, left }
				: undefined,
		horizontalGapMm: numberIn(saved.horizontalGapMm, 120),
		verticalGapMm: numberIn(saved.verticalGapMm, 120),
		headerGapMm: numberIn(saved.headerGapMm, 120),
		footerGapMm: numberIn(saved.footerGapMm, 120),
		detailArrangement: saved.detailArrangement === 'stacked' ? 'stacked' : 'inline',
		clueScalePercent: numberIn(
			saved.clueScalePercent,
			MAX_CLUE_SCALE_PERCENT,
			MIN_CLUE_SCALE_PERCENT
		),
		placement:
			saved.placement === 'top-center' ||
			saved.placement === 'center' ||
			saved.placement === 'left' ||
			saved.placement === 'right' ||
			saved.placement === 'bottom'
				? saved.placement
				: 'center',
		boardStyle: saved.boardStyle === 'minimal' || legacyMinimal ? 'minimal' : 'default',
		clueStyle:
			saved.clueStyle === 'dots' || saved.clueStyle === 'empty'
				? saved.clueStyle
				: legacyStyle === 'dots' || legacyStyle === 'empty'
					? legacyStyle
					: 'numbers',
		font:
			font === 'sans' ||
			font === 'serif' ||
			font === 'mono' ||
			font === 'comic' ||
			(font === 'installed' && installedFont)
				? font
				: DEFAULT_PAGE_SETTINGS.font,
		installedFont,
		detailFont:
			saved.detailFont === 'sans' ||
			saved.detailFont === 'serif' ||
			saved.detailFont === 'mono' ||
			saved.detailFont === 'comic'
				? saved.detailFont
				: 'digits',
		detailFontWeight: [300, 400, 500, 600, 700].includes(saved.detailFontWeight as number)
			? (saved.detailFontWeight as PageSettings['fontWeight'])
			: DEFAULT_DETAIL_WEIGHT,
		fontWeight: [300, 400, 500, 600, 700].includes(saved.fontWeight as number)
			? (saved.fontWeight as PageSettings['fontWeight'])
			: DEFAULT_DIGIT_WEIGHT,
		colors,
		borderPt: legacyMinimal ? undefined : numberIn(saved.borderPt, 5),
		cellGuides:
			saved.cellGuides === 'dots' || saved.cellGuides === 'off' ? saved.cellGuides : 'lines',
		puzzleNumbers: saved.puzzleNumbers === true,
		pageNumbers: saved.pageNumbers !== false,
		showDifficulty: saved.showDifficulty === true,
		showDate: saved.showDate === true,
		showTitle: saved.showTitle === true,
		pageTitle: typeof saved.pageTitle === 'string' ? saved.pageTitle.slice(0, 60) : 'Sudoku',
		dateFormat:
			saved.dateFormat === 'MM/DD/YYYY' || saved.dateFormat === 'DD/MM/YYYY'
				? saved.dateFormat
				: 'YYYY-MM-DD',
		difficultyAppearance: normalizeDetailAppearance(
			saved.difficultyAppearance,
			DEFAULT_PAGE_SETTINGS.difficultyAppearance
		),
		dateAppearance: normalizeDetailAppearance(
			saved.dateAppearance,
			DEFAULT_PAGE_SETTINGS.dateAppearance
		),
		titleAppearance: normalizeDetailAppearance(
			saved.titleAppearance,
			DEFAULT_PAGE_SETTINGS.titleAppearance
		),
		puzzleNumberStyle: normalizeNumberAppearance(saved.puzzleNumberStyle),
		pageNumberFormat: saved.pageNumberFormat === 'number' ? 'number' : undefined,
		pageNumberStyle: normalizeNumberAppearance(saved.pageNumberStyle),
		output: saved.output === 'booklet' ? 'booklet' : 'pages',
		cover: saved.cover === true,
		coverTitle: typeof saved.coverTitle === 'string' ? saved.coverTitle.slice(0, 80) : 'Sudoku',
		bindingMm: numberIn(saved.bindingMm, 20) ?? DEFAULT_PAGE_SETTINGS.bindingMm
	};
}
