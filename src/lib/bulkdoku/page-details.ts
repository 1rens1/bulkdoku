import { DEFAULT_DETAIL_GAP_MM, DEFAULT_NUMBER_APPEARANCE, MM_PER_POINT } from './page-settings';
import type { NumberAppearance, PageSettings } from './types';

// Helvetica advance widths for printable ASCII, in thousandths of an em.
const helveticaWidths = [
	278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
	556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667,
	611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
	667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500,
	222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584
];

export function pageTextWidth(value: string, size: number) {
	let width = 0;
	for (const character of value) {
		const base = character.normalize('NFD').codePointAt(0)!;
		width += helveticaWidths[base - 32] ?? 1000;
	}
	return (width * size) / 1000;
}

export function alignedTextStart(
	align: NumberAppearance['align'],
	available: number,
	width: number
) {
	const slack = available - width;
	return align === 'left' ? 0 : align === 'right' ? slack : slack / 2;
}

export function planPageDetails(
	style: PageSettings,
	height: number,
	marginTop: number,
	marginBottom: number,
	innerWidth: number,
	difficulty: string,
	pageCount: number
) {
	const numberStyle = style.pageNumberStyle ?? DEFAULT_NUMBER_APPEARANCE;
	const numberScale = Math.min(3.3, height / 60);
	const text = [
		{
			kind: 'title' as const,
			value: style.showTitle ? style.pageTitle.trim() : '',
			appearance: style.titleAppearance
		},
		{
			kind: 'difficulty' as const,
			value: style.showDifficulty ? difficulty : '',
			appearance: style.difficultyAppearance
		},
		{
			kind: 'date' as const,
			value: style.showDate
				? style.dateFormat === 'YYYY-MM-DD'
					? '0000-00-00'
					: '00/00/0000'
				: '',
			appearance: style.dateAppearance
		}
	]
		.filter(({ value }) => value)
		.map(({ value, appearance, kind }) => ({
			kind,
			...appearance,
			value,
			size: appearance.fontSize * MM_PER_POINT,
			width: pageTextWidth(value, appearance.fontSize * MM_PER_POINT)
		}));

	const folio = {
		kind: 'folio' as const,
		position: numberStyle.edge,
		align: numberStyle.align,
		size: numberScale,
		color: numberStyle.color,
		width: Math.min(innerWidth, (String(pageCount).length * 2 + 1) * 0.68 * numberScale)
	};
	const rowGap = 1.5;
	const layoutEdge = (position: 'top' | 'bottom', gap: number, edge: number) => {
		const items = [...text, ...(style.pageNumbers ? [folio] : [])].filter(
			(item) => item.position === position
		);
		const rows: (typeof items)[] = [];
		for (const item of items) {
			const start = alignedTextStart(item.align, innerWidth, item.width);
			const row = rows.find((row) =>
				row.every((placed) => {
					const left = alignedTextStart(placed.align, innerWidth, placed.width);
					return start >= left + placed.width + rowGap || left >= start + item.width + rowGap;
				})
			);
			if (row) row.push(item);
			else rows.push([item]);
		}
		const sizes = rows.map((row) => Math.max(...row.map((item) => item.size)));
		const lineHeight = 1.25;
		const height =
			sizes.reduce((sum, size) => sum + size * lineHeight, 0) +
			Math.max(0, rows.length - 1) * rowGap;
		let y = position === 'top' ? edge : edge - height;
		return {
			band: rows.length ? height + gap : 0,
			rows: rows.flatMap((row, index) => {
				const size = sizes[index];
				const items = row.map((item) => ({
					...item,
					y: y + size * (item.kind === 'folio' ? lineHeight / 2 : 0.95)
				}));
				y += size * lineHeight + rowGap;
				return items;
			})
		};
	};
	const defaultGap = DEFAULT_DETAIL_GAP_MM;
	const header = layoutEdge('top', style.headerGapMm ?? defaultGap, marginTop);
	const footer = layoutEdge('bottom', style.footerGapMm ?? defaultGap, height - marginBottom);
	return {
		rows: [...header.rows, ...footer.rows],
		topBand: header.band,
		bottomBand: footer.band,
		defaultGap,
		textWidth: Math.max(0, ...text.map(({ width }) => width))
	};
}
