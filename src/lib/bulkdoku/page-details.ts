import {
	DEFAULT_DETAIL_GAP_MM,
	DEFAULT_NUMBER_APPEARANCE,
	DEFAULT_PAGE_SETTINGS,
	MM_PER_POINT
} from './page-settings';
import type { DetailArtwork } from './glyphs';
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
		width += base === 183 ? 278 : (helveticaWidths[base - 32] ?? 1000);
	}
	return (width * size) / 1000;
}

export function formatDetailDate(format: PageSettings['dateFormat'], date: Date) {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return format === 'MM/DD/YYYY'
		? `${month}/${day}/${year}`
		: format === 'DD/MM/YYYY'
			? `${day}/${month}/${year}`
			: `${year}-${month}-${day}`;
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
	pageCount: number,
	artwork?: DetailArtwork,
	legacyFolio = false
) {
	const measure = (value: string, size: number) => {
		const run = artwork?.runs[value];
		return run ? run.width * size : pageTextWidth(value, size);
	};
	const numberStyle = style.pageNumberStyle ?? DEFAULT_NUMBER_APPEARANCE;
	const numberScale = Math.min(3.3, height / 60);
	const text = [
		{
			kind: 'title' as const,
			value: style.showTitle ? style.pageTitle.trim() : '',
			appearance: style.titleAppearance ?? DEFAULT_PAGE_SETTINGS.titleAppearance
		},
		{
			kind: 'difficulty' as const,
			value: style.showDifficulty ? difficulty : '',
			appearance: style.difficultyAppearance ?? DEFAULT_PAGE_SETTINGS.difficultyAppearance
		},
		{
			kind: 'date' as const,
			value: style.showDate
				? (artwork?.date ?? (style.dateFormat === 'YYYY-MM-DD' ? '0000-00-00' : '00/00/0000'))
				: '',
			appearance: style.dateAppearance ?? DEFAULT_PAGE_SETTINGS.dateAppearance
		}
	]
		.filter(({ value }) => value)
		.map(({ value, appearance, kind }) => ({
			kind,
			...appearance,
			value,
			size: appearance.fontSize * MM_PER_POINT,
			width: measure(value, appearance.fontSize * MM_PER_POINT)
		}));

	const folio = {
		kind: 'folio' as const,
		legacyFolio,
		position: numberStyle.edge,
		align: numberStyle.align,
		size: numberScale,
		color: numberStyle.color,
		width: Math.min(
			innerWidth,
			legacyFolio
				? (String(pageCount).length * 2 + 1) * 0.68 * numberScale
				: String(pageCount).length *
						Math.max(...Array.from('0123456789', (digit) => measure(digit, numberScale))) +
						(style.pageNumberFormat === 'number'
							? 0
							: measure('/', numberScale) +
								Array.from(String(pageCount), (digit) => measure(digit, numberScale)).reduce(
									(sum, width) => sum + width,
									0
								))
		)
	};
	const rowGap = 1.5;
	const layoutEdge = (position: 'top' | 'bottom', gap: number, edge: number) => {
		const items = [...text, ...(style.pageNumbers ? [folio] : [])].filter(
			(item) => item.position === position
		);
		type Item = (typeof items)[number];
		type Run =
			| Item
			| {
					kind: 'separator';
					position: typeof position;
					align: NumberAppearance['align'];
					value: string;
					size: number;
					width: number;
					color?: undefined;
			  };
		const alignments = [...new Set(items.map(({ align }) => align))];
		const groups = alignments.flatMap((align) => {
			const matching = items.filter((item) => item.align === align);
			const runs: Run[] = [];
			for (const [index, item] of matching.entries()) {
				if (index > 0) {
					const size = Math.min(matching[index - 1].size, item.size);
					const value = ' · ';
					runs.push({
						kind: 'separator',
						position,
						align,
						value,
						size,
						width: measure(value, size)
					});
				}
				runs.push(item);
			}
			const width = runs.reduce((sum, run) => sum + run.width, 0);
			return style.detailArrangement !== 'stacked' && width <= innerWidth
				? [{ align, width, runs, first: matching[0] }]
				: matching.map((item) => ({ align, width: item.width, runs: [item], first: item }));
		});
		const itemOrder = (group: (typeof groups)[number]) => items.indexOf(group.first);
		groups.sort((left, right) => itemOrder(left) - itemOrder(right));
		const rows: (typeof groups)[] = [];
		for (const group of groups) {
			const start = alignedTextStart(group.align, innerWidth, group.width);
			const row = rows.find((row) =>
				row.every((placed) => {
					const left = alignedTextStart(placed.align, innerWidth, placed.width);
					return start >= left + placed.width + rowGap || left >= start + group.width + rowGap;
				})
			);
			if (row) row.push(group);
			else rows.push([group]);
		}
		const sizes = rows.map((row) =>
			Math.max(...row.flatMap(({ runs }) => runs.map(({ size }) => size)))
		);
		const lineHeight = 1.25;
		const height =
			sizes.reduce((sum, size) => sum + size * lineHeight, 0) +
			Math.max(0, rows.length - 1) * rowGap;
		let y = position === 'top' ? edge : edge - height;
		return {
			band: rows.length ? height + gap : 0,
			rows: rows.flatMap((row, index) => {
				const size = sizes[index];
				const items = row.flatMap((group) => {
					let x = alignedTextStart(group.align, innerWidth, group.width);
					return group.runs.map((item) => {
						const placed = {
							...item,
							align:
								item.kind === 'folio' && !legacyFolio && group.runs.length > 1
									? ('left' as const)
									: item.align,
							x,
							y: y + size * (item.kind === 'folio' && legacyFolio ? lineHeight / 2 : 0.95)
						};
						x += item.width;
						return placed;
					});
				});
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
