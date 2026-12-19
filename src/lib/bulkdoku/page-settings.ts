import {
	COLOR_ROLES,
	type ColorRole,
	type NumberAppearance,
	type PageSettings,
	type PuzzleColors
} from './types';
import { normalizeDigitFont } from './glyphs';

export const MAX_PUZZLES_PER_PAGE = 99;
export const MAX_COLUMNS = 99;
export const PUZZLES_PER_PAGE = 35;
export const MM_PER_POINT = 25.4 / 72;
export const DEFAULT_COLORS: PuzzleColors = {
	digits: '#111111',
	border: '#404040',
	dividers: '#404040',
	guides: '#adadad'
};
export const DEFAULT_NUMBER_APPEARANCE: NumberAppearance = {
	font: 'digits',
	edge: 'bottom',
	align: 'center'
};

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
	puzzlesPerPage: PUZZLES_PER_PAGE,
	placement: 'center',
	font: 'classic',
	colors: DEFAULT_COLORS,
	cellGuides: 'lines',
	puzzleNumbers: false,
	pageNumbers: true,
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
	const { font, color, edge, align } = record(value);
	return {
		font: font === 'default' ? 'default' : 'digits',
		color: normalizeHex(color),
		edge: edge === 'top' ? 'top' : 'bottom',
		align: align === 'left' || align === 'right' ? align : 'center'
	};
}

export function puzzleFont(style: PageSettings): PageSettings['font'] {
	return style.puzzleStyle === 'default' ? 'comic' : style.font;
}

export function normalizePageSettings(value: unknown): PageSettings | undefined {
	if (!value || typeof value !== 'object') return;
	const saved = record(value);
	const savedColors = record(saved.colors);
	const colors = { ...DEFAULT_COLORS };
	for (const role of COLOR_ROLES) {
		const color = savedColors[role];
		colors[role] =
			isColorRole(color) && canLinkColor(colors, role, color)
				? color
				: (normalizeHex(color) ?? DEFAULT_COLORS[role]);
	}
	const edges = record(saved.edgeMargins);
	const top = numberIn(edges.top, 120);
	const right = numberIn(edges.right, 120);
	const bottom = numberIn(edges.bottom, 120);
	const left = numberIn(edges.left, 120);
	const installedFont = normalizeDigitFont(saved.installedFont);
	const font = saved.font;
	return {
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
		placement:
			saved.placement === 'top-center' ||
			saved.placement === 'center' ||
			saved.placement === 'left' ||
			saved.placement === 'right' ||
			saved.placement === 'bottom'
				? saved.placement
				: 'center',
		puzzleStyle:
			saved.puzzleStyle === 'default' ||
			saved.puzzleStyle === 'dots' ||
			saved.puzzleStyle === 'empty'
				? saved.puzzleStyle
				: undefined,
		font:
			font === 'sans' ||
			font === 'serif' ||
			font === 'mono' ||
			font === 'comic' ||
			(font === 'installed' && installedFont)
				? font
				: 'classic',
		installedFont,
		colors,
		borderPt: numberIn(saved.borderPt, 5),
		cellGuides:
			saved.cellGuides === 'dots' || saved.cellGuides === 'off' ? saved.cellGuides : 'lines',
		puzzleNumbers: saved.puzzleNumbers === true,
		pageNumbers: saved.pageNumbers !== false,
		puzzleNumberStyle: normalizeNumberAppearance(saved.puzzleNumberStyle),
		pageNumberStyle: normalizeNumberAppearance(saved.pageNumberStyle),
		output: saved.output === 'booklet' ? 'booklet' : 'pages',
		cover: saved.cover === true,
		coverTitle: typeof saved.coverTitle === 'string' ? saved.coverTitle.slice(0, 80) : 'Sudoku',
		bindingMm: numberIn(saved.bindingMm, 20) ?? DEFAULT_PAGE_SETTINGS.bindingMm
	};
}
