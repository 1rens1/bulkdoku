import { alignedTextStart } from './page-details';
import type { CoverArtwork, DigitFont, PathCommand } from './glyphs';
import { DEFAULT_NUMBER_APPEARANCE, MM_PER_POINT, resolveColor } from './page-settings';
import {
	logicalPages,
	pageFolios,
	puzzlePosition,
	viewDimensions,
	type PagePlan,
	type PageView
} from './puzzle-layout';
import type { BookPuzzle, NumberAppearance } from './types';

const classic: PathCommand[][] = [
	[
		['M', 0, -0.28],
		['C', -0.23, -0.28, -0.23, 0.28, 0, 0.28],
		['C', 0.23, 0.28, 0.23, -0.28, 0, -0.28]
	],
	[
		['M', -0.14, -0.16],
		['L', 0.01, -0.28],
		['L', 0.01, 0.28],
		['M', -0.14, 0.28],
		['L', 0.16, 0.28]
	],
	[
		['M', -0.16, -0.15],
		['C', -0.16, -0.35, 0.23, -0.33, 0.15, -0.11],
		['C', 0.12, -0.02, -0.04, 0.08, -0.16, 0.28],
		['L', 0.17, 0.28]
	],
	[
		['M', -0.16, -0.22],
		['C', 0.15, -0.42, 0.28, -0.05, 0, -0.02],
		['C', 0.29, -0.02, 0.22, 0.41, -0.17, 0.25]
	],
	[
		['M', 0.1, 0.28],
		['L', 0.1, -0.28],
		['L', -0.18, 0.12],
		['L', 0.2, 0.12]
	],
	[
		['M', 0.15, -0.28],
		['L', -0.13, -0.28],
		['L', -0.15, -0.02],
		['C', 0.26, -0.19, 0.28, 0.43, -0.16, 0.24]
	],
	[
		['M', 0.12, -0.28],
		['C', -0.24, -0.28, -0.28, 0.32, 0.04, 0.28],
		['C', 0.24, 0.27, 0.21, -0.11, -0.15, 0.02]
	],
	[
		['M', -0.17, -0.28],
		['L', 0.18, -0.28],
		['L', -0.07, 0.28]
	],
	[
		['M', 0, -0.02],
		['C', -0.25, -0.05, -0.18, -0.3, 0, -0.28],
		['C', 0.18, -0.3, 0.25, -0.05, 0, -0.02],
		['C', -0.28, 0.03, -0.18, 0.33, 0, 0.28],
		['C', 0.18, 0.33, 0.28, 0.03, 0, -0.02]
	],
	[
		['M', -0.12, 0.28],
		['C', 0.24, 0.28, 0.28, -0.32, -0.04, -0.28],
		['C', -0.24, -0.27, -0.21, 0.11, 0.15, -0.02]
	]
];
const slash: PathCommand[] = [
	['M', -0.12, 0.28],
	['L', 0.12, -0.28]
];
const majorLines = [3, 6];
const minorLines = [1, 2, 4, 5, 7, 8];
const round = (value: number) => Number(value.toFixed(4)).toString();

type Paint = { color: string; stroke?: number; lineCap?: 'butt' | 'round' };
type Digit = { value: number; x: number; y: number; scale: number };
type Transform = { x: number; y: number; scale: number };

export interface PagePainter {
	path(commands: PathCommand[], paint: Paint, transform?: Transform): void;
	digits(items: Digit[], color: string): void;
	text(value: string, x: number, y: number, size: number, color: string, width: number): void;
}

function rect(x: number, y: number, width: number, height: number): PathCommand[] {
	return [
		['M', x, y],
		['L', x + width, y],
		['L', x + width, y + height],
		['L', x, y + height],
		['Z']
	];
}

function lines(indices: number[], x: number, y: number, cell: number): PathCommand[] {
	return indices.flatMap((line): PathCommand[] => {
		const offset = (cell * line) / 9;
		return [
			['M', x + offset, y],
			['L', x + offset, y + cell],
			['M', x, y + offset],
			['L', x + cell, y + offset]
		];
	});
}

function circle(x: number, y: number, r: number): PathCommand[] {
	const s = r * 0.552285;
	return [
		['M', x + r, y],
		['C', x + r, y + s, x + s, y + r, x, y + r],
		['C', x - s, y + r, x - r, y + s, x - r, y],
		['C', x - r, y - s, x - s, y - r, x, y - r],
		['C', x + s, y - r, x + r, y - s, x + r, y],
		['Z']
	];
}

function dots(x: number, y: number, size: number): PathCommand[] {
	const square = size / 9;
	return minorLines.flatMap((row) =>
		minorLines.flatMap((column) => circle(x + column * square, y + row * square, size / 240))
	);
}

function drawDotGrid(
	painter: PagePainter,
	x: number,
	y: number,
	square: number,
	colors: { border: string; dividers: string; guides: string },
	borderPt?: number
) {
	const unit = square / 33;
	const intersections: PathCommand[] = [];
	for (let row = 0; row <= 9; row++) {
		for (let column = 0; column <= 9; column++) {
			if ((row === 0 || row === 9) && (column === 0 || column === 9)) continue;
			intersections.push(...circle(x + column * square, y + row * square, 2 * unit));
		}
	}
	painter.path(intersections, { color: colors.guides });
	const crosses: PathCommand[][] = [[], [], []];
	const corners: PathCommand[] = [];
	for (const row of [0, 3, 6, 9]) {
		for (const column of [0, 3, 6, 9]) {
			const outer = Number(row === 0 || row === 9) + Number(column === 0 || column === 9);
			const cx = x + column * square;
			const cy = y + row * square;
			const arm = 4 * unit;
			if (outer === 2 && borderPt === undefined) corners.push(...circle(cx, cy, 2 * unit));
			crosses[outer].push(
				['M', cx - arm, cy],
				['L', cx + arm, cy],
				['M', cx, cy - arm],
				['L', cx, cy + arm]
			);
		}
	}
	if (corners.length) painter.path(corners, { color: colors.border });
	painter.path(crosses[0], { color: colors.dividers, stroke: 2 * unit });
	const border = borderPt === undefined ? 2 * unit : borderPt * MM_PER_POINT;
	if (border > 0) {
		// Edge crosses sit between the lighter dividers and darker corner marks.
		const edgeColor = [1, 3, 5].reduce((hex, start) => {
			const corner = Number.parseInt(colors.border.slice(start, start + 2), 16);
			const divider = Number.parseInt(colors.dividers.slice(start, start + 2), 16);
			return (
				hex +
				Math.floor(corner * 0.4 + divider * 0.6)
					.toString(16)
					.padStart(2, '0')
			);
		}, '#');
		painter.path(crosses[1], { color: edgeColor, stroke: border });
		painter.path(crosses[2], { color: colors.border, stroke: border });
	}
}

// Positions in a 3 × 3 field, numbered left to right from the top row.
const pipPatterns = [
	[],
	[4],
	[0, 8],
	[0, 4, 8],
	[0, 2, 6, 8],
	[0, 2, 4, 6, 8],
	[0, 2, 3, 5, 6, 8],
	[0, 2, 3, 4, 5, 6, 8],
	[0, 1, 2, 3, 5, 6, 7, 8],
	[0, 1, 2, 3, 4, 5, 6, 7, 8]
];

function cluePips({ value, x, y, scale }: Digit): PathCommand[] {
	const unit = scale / 33;
	return pipPatterns[value].flatMap((position) =>
		circle(
			x + (((position % 3) - 1) * 7.5 - 1) * unit,
			y + ((Math.floor(position / 3) - 1) * 7.5 - 1) * unit,
			1.6 * unit
		)
	);
}

function clonePath(path: PathCommand[], { x, y, scale }: Transform): PathCommand[] {
	return path.map(
		([action, ...coords]) =>
			[
				action,
				...coords.map((coordinate, index) => coordinate * scale + (index % 2 === 0 ? x : y))
			] as PathCommand
	);
}

function numberAnchor(x: number, width: number, align: NumberAppearance['align']) {
	return x + (align === 'left' ? 0 : align === 'right' ? width : width / 2);
}

function numbers(
	painter: PagePainter,
	text: string,
	x: number,
	y: number,
	scale: number,
	color: string,
	font: DigitFont | undefined,
	align: NumberAppearance['align']
) {
	const step = scale * (font ? 0.68 : 0.48);
	const span = (text.length - 1) * step;
	const start =
		align === 'left' ? x + step / 2 : align === 'right' ? x - span - step / 2 : x - span / 2;
	const letters: PathCommand[] = [];
	const separators: PathCommand[] = [];
	for (const [index, digit] of [...text].entries()) {
		const glyph = digit === '/' ? slash : (font?.glyphs ?? classic)[Number(digit)];
		const path = clonePath(glyph, { x: start + index * step, y, scale });
		if (digit === '/') separators.push(...path);
		else letters.push(...path);
	}
	painter.path(letters, { color, stroke: font ? undefined : scale * 0.063 });
	if (separators.length) painter.path(separators, { color, stroke: scale * 0.063 });
}

export interface Drawing {
	plan: PagePlan;
	puzzlePageCount: number;
	index: number;
	view?: PageView;
	puzzles: (index: number) => BookPuzzle[];
	digitFont?: DigitFont;
	coverArtwork?: CoverArtwork;
	guides?: boolean;
	createdAt?: string;
}

export function drawPage(drawing: Drawing, painter: PagePainter): void {
	const { plan, puzzlePageCount, index, view, puzzles, coverArtwork, guides } = drawing;
	const { style, cell, width, height, edges, binding, innerWidth, innerHeight } = plan;
	const cover = plan.booklet && style.cover;
	const count = logicalPages(plan, puzzlePageCount);
	const puzzleNumber = style.puzzleNumberStyle ?? DEFAULT_NUMBER_APPEARANCE;
	const pageNumber = style.pageNumberStyle ?? DEFAULT_NUMBER_APPEARANCE;
	const clueScale = (style.clueScalePercent ?? 100) / 100;
	const date = drawing.createdAt ? new Date(drawing.createdAt) : new Date();
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	const dateValue =
		style.dateFormat === 'MM/DD/YYYY'
			? `${month}/${day}/${year}`
			: style.dateFormat === 'DD/MM/YYYY'
				? `${day}/${month}/${year}`
				: `${year}-${month}-${day}`;
	const colors = {
		border: resolveColor(style.colors, 'border'),
		dividers: resolveColor(style.colors, 'dividers'),
		guides: resolveColor(style.colors, 'guides'),
		digits: resolveColor(style.colors, 'digits')
	};
	for (const [side, folio] of pageFolios(plan, puzzlePageCount, index, view).entries()) {
		const offset = side * width;
		const contentLeft = offset + edges.left + (plan.booklet && folio % 2 === 1 ? binding : 0);
		if (folio > count) continue;
		if (guides && innerWidth > 0 && innerHeight > 0)
			painter.path(rect(contentLeft, plan.contentTop, innerWidth, innerHeight), {
				color: '#d946ef',
				stroke: 0.35
			});
		if (cover && folio === 1) {
			if (!coverArtwork) continue;
			const scale = Math.min(18, width / 9, innerWidth / coverArtwork.width);
			painter.path(
				coverArtwork.path,
				{ color: colors.digits },
				{
					x: contentLeft + (innerWidth - coverArtwork.width * scale) / 2,
					y: height * 0.37 + (coverArtwork.height * scale) / 2,
					scale
				}
			);
			continue;
		}
		for (const row of plan.details) {
			const anchor = numberAnchor(contentLeft, innerWidth, row.align);
			const color = row.color ?? colors.digits;
			if (row.kind === 'folio') {
				const value = folio + '/' + count;
				numbers(
					painter,
					value,
					anchor,
					row.y,
					Math.min(row.size, innerWidth / (value.length * 0.68)),
					color,
					pageNumber.font === 'digits' ? drawing.digitFont : undefined,
					row.align
				);
			} else {
				const value = row.kind === 'date' ? dateValue : row.value;
				const width = row.width;
				const x = contentLeft + alignedTextStart(row.align, innerWidth, width);
				painter.text(value, x, row.y, row.size, color, width);
			}
		}
		const border = style.borderPt === undefined ? cell / 150 : style.borderPt * MM_PER_POINT;
		for (const [i, puzzle] of puzzles(folio - 1 - Number(cover)).entries()) {
			const { x, y } = puzzlePosition(plan, i, folio, offset);
			const square = cell / 9;
			if (style.boardStyle === 'minimal') {
				drawDotGrid(painter, x, y, square, colors, style.borderPt);
			} else {
				if (style.cellGuides === 'lines')
					painter.path(lines(minorLines, x, y, cell), {
						color: colors.guides,
						stroke: cell / 325,
						lineCap: 'butt'
					});
				else if (style.cellGuides === 'dots')
					painter.path(dots(x, y, cell), { color: colors.guides });
				painter.path(lines(majorLines, x, y, cell), {
					color: colors.dividers,
					stroke: cell / 150,
					lineCap: 'butt'
				});
				if (border > 0) {
					const stroke = border;
					painter.path(rect(x + stroke / 2, y + stroke / 2, cell - stroke, cell - stroke), {
						color: colors.border,
						stroke
					});
				}
			}
			if (style.clueStyle !== 'empty') {
				const digits: Digit[] = [];
				for (const [row, values] of puzzle.grid.entries()) {
					for (const [column, value] of values.entries()) {
						if (value)
							digits.push({
								value,
								x: x + (column + 0.5) * square,
								y: y + (row + 0.5) * square,
								scale: square * clueScale
							});
					}
				}
				if (digits.length) {
					if (style.clueStyle === 'dots') {
						painter.path(digits.flatMap(cluePips), { color: colors.digits });
					} else {
						painter.digits(digits, colors.digits);
					}
				}
			}
			if (style.puzzleNumbers)
				numbers(
					painter,
					String(puzzle.index),
					numberAnchor(x, cell, puzzleNumber.align),
					puzzleNumber.edge === 'top' ? y - plan.labelBand / 2 : y + cell + plan.labelBand / 2,
					Math.min(2.9, cell / Math.max(1, String(puzzle.index).length * 0.68)),
					puzzleNumber.color ?? colors.digits,
					puzzleNumber.font === 'digits' ? drawing.digitFont : undefined,
					puzzleNumber.align
				);
		}
	}
	if (guides && plan.booklet && view !== 'reading')
		painter.path(
			[
				['M', width, 0],
				['L', width, height]
			],
			{ color: '#d946ef', stroke: 0.35 }
		);
}

export function digitGlyphs(font?: DigitFont) {
	return font ? { paths: font.glyphs, stroke: undefined } : { paths: classic, stroke: 0.081 };
}

function svgPath(commands: PathCommand[]): string {
	return commands.map(([command, ...coords]) => command + coords.map(round).join(' ')).join('');
}

export function pageSvgBody(drawing: Drawing): string {
	const parts: string[] = [];
	const glyphs = digitGlyphs(drawing.digitFont);
	drawPage(drawing, {
		path(commands, { color, stroke, lineCap }, transform) {
			const paint =
				stroke === undefined
					? `fill="${color}"`
					: `fill="none" stroke="${color}" stroke-width="${round(stroke)}" stroke-linecap="${lineCap ?? 'round'}" stroke-linejoin="round"`;
			parts.push(
				`<path ${paint} d="${svgPath(transform ? clonePath(commands, transform) : commands)}"/>`
			);
		},
		digits(items, color) {
			const paint =
				glyphs.stroke === undefined
					? `fill="${color}"`
					: `fill="none" stroke="${color}" stroke-width="${round(items[0].scale * glyphs.stroke)}" stroke-linecap="round" stroke-linejoin="round"`;
			const commands = items.flatMap((digit) => clonePath(glyphs.paths[digit.value], digit));
			parts.push(`<path data-digits="" ${paint} d="${svgPath(commands)}"/>`);
		},
		text(value, x, y, size, color, width) {
			const escaped = value
				.replaceAll('&', '&amp;')
				.replaceAll('<', '&lt;')
				.replaceAll('>', '&gt;')
				.replaceAll('"', '&quot;');
			parts.push(
				`<text x="${round(x)}" y="${round(y)}" fill="${color}" font-family="Helvetica, Arial, sans-serif" font-size="${round(size)}" textLength="${round(width)}" lengthAdjust="spacingAndGlyphs">${escaped}</text>`
			);
		}
	});
	return parts.join('');
}

export function serializePageSvg(drawing: Drawing): string {
	const { width, height } = viewDimensions(drawing.plan, drawing.view);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}mm" height="${round(height)}mm" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#fff"/>${pageSvgBody(drawing)}</svg>`;
}
