import type { DetailArtwork } from './glyphs';
import type { GeneratorSettings, PuzzleBook } from './types';
import { planPageDetails } from './page-details';
import { getPaperDimensions } from './paper-sizes';
import {
	DEFAULT_PAGE_SETTINGS,
	MM_PER_POINT,
	PUZZLES_PER_PAGE,
	MAX_PUZZLES_PER_PAGE
} from './page-settings';

export function planPage(
	settings: GeneratorSettings,
	difficultyLabel: string = settings.difficulty,
	detailArtwork?: DetailArtwork,
	legacyFolio = false
) {
	const style = settings.layout ?? { ...DEFAULT_PAGE_SETTINGS, placement: 'top' as const };
	const booklet = style.output === 'booklet';
	const paper = getPaperDimensions(settings.paperSize, settings.customPaperSize);
	const landscape = settings.orientation === 'landscape';
	const sheetWidth = booklet
		? Math.max(paper.widthMm, paper.heightMm)
		: landscape
			? paper.heightMm
			: paper.widthMm;
	const sheetHeight = booklet
		? Math.min(paper.widthMm, paper.heightMm)
		: landscape
			? paper.widthMm
			: paper.heightMm;
	const width = booklet ? sheetWidth / 2 : sheetWidth;
	const height = sheetHeight;
	const unit = Math.min(MM_PER_POINT, width / 240, height / 240);
	const density = style.density;
	const explicitColumns = density ? undefined : style.columns;
	const explicitRows = density ? undefined : style.rows;
	const legacy =
		!booklet &&
		!density &&
		!explicitRows &&
		style.puzzlesPerPage === PUZZLES_PER_PAGE &&
		explicitColumns === undefined;
	const margin = style.marginMm ?? (legacy ? 30 * unit : 10);
	const edges = style.edgeMargins ?? { top: margin, right: margin, bottom: margin, left: margin };
	const gapX = style.horizontalGapMm ?? (legacy ? 12 * unit : 5);
	const gapY = style.verticalGapMm ?? (legacy ? 12 * unit : 5);
	const binding = booklet ? style.bindingMm : 0;
	const labelBand = style.puzzleNumbers ? 4 : 0;
	const innerWidth = width - edges.left - edges.right - binding;
	const details = planPageDetails(
		style,
		height,
		edges.top,
		edges.bottom,
		innerWidth,
		difficultyLabel,
		settings.pageCount + Number(booklet && style.cover),
		detailArtwork,
		legacyFolio
	);
	const contentTop = edges.top + details.topBand;
	const innerHeight = height - contentTop - edges.bottom - details.bottomBand;
	const minimumWidth = Math.min(1, width / 35, height / 35);
	const capacity = explicitRows && explicitColumns ? explicitRows * explicitColumns : undefined;
	const count = Math.min(style.puzzlesPerPage, capacity ?? MAX_PUZZLES_PER_PAGE);
	const target = density
		? (style.puzzleWidthMm ?? { auto: 33, large: 70, compact: 24 }[density])
		: undefined;
	const firstColumnCount = explicitColumns ?? (legacy ? (landscape ? 7 : 5) : 1);
	const lastColumnCount =
		explicitColumns ?? (legacy ? firstColumnCount : target ? MAX_PUZZLES_PER_PAGE : count);
	let columns = firstColumnCount;
	let maximum = -Infinity;
	let puzzleCount = target ? 1 : count;
	let rows = explicitRows ?? Math.ceil(puzzleCount / columns);
	for (let candidate = firstColumnCount; candidate <= lastColumnCount; candidate++) {
		const candidateRows = target
			? Math.min(
					Math.floor(MAX_PUZZLES_PER_PAGE / candidate),
					Math.floor((innerHeight + gapY + 1e-7) / (target + gapY + labelBand))
				)
			: (explicitRows ?? Math.ceil(count / candidate));
		if (candidateRows < 1) continue;
		const available = Math.min(
			(innerWidth - gapX * (candidate - 1)) / candidate,
			(innerHeight - gapY * (candidateRows - 1) - labelBand * candidateRows) / candidateRows
		);
		const candidateCount = target ? candidate * candidateRows : count;
		if (target && (available + 1e-7 < target || candidateCount < puzzleCount)) continue;
		if (candidateCount > puzzleCount || available > maximum) {
			maximum = available;
			columns = candidate;
			rows = candidateRows;
			puzzleCount = candidateCount;
		}
	}
	if (target && maximum === -Infinity) {
		maximum = Math.min(innerWidth, innerHeight - labelBand);
	}
	const cell = style.puzzleWidthMm ?? maximum;
	const borderMaximumPt =
		(style.boardStyle === 'minimal' ? (cell * 8) / (9 * 33) : cell / 2) / MM_PER_POINT;
	const problem =
		!capacity && columns > puzzleCount
			? 'columns'
			: maximum < minimumWidth
				? 'space'
				: cell > maximum + 1e-7
					? 'width'
					: details.textWidth > innerWidth + 1e-7
						? 'details'
						: style.borderPt !== undefined && style.borderPt > borderMaximumPt + 1e-7
							? 'border'
							: undefined;
	const occupiedRows = Math.ceil(puzzleCount / columns);
	const spareHeight = innerHeight - occupiedRows * (cell + labelBand) - (occupiedRows - 1) * gapY;
	const startY =
		contentTop +
		(style.placement === 'center'
			? spareHeight / 2
			: style.placement === 'bottom'
				? spareHeight
				: 0);

	return {
		style,
		width,
		height,
		sheetWidth,
		sheetHeight,
		booklet,
		binding,
		edges,
		gapX,
		gapY,
		labelBand,
		innerWidth,
		innerHeight,
		contentTop,
		details: details.rows,
		detailArtwork,
		defaultDetailGap: details.defaultGap,
		borderMaximumPt,
		puzzleCount,
		columns,
		rows,
		cell,
		maximum,
		problem,
		startY
	};
}

export function planBookPage(book: PuzzleBook) {
	const settings = book.settings;
	if (book.layoutVersion === 2 && settings.layout) {
		return planPage(
			{
				...settings,
				layout: { ...settings.layout, detailArrangement: 'stacked' }
			},
			book.difficultyLabel,
			undefined,
			true
		);
	}
	// Some pre-release v3 books already stored shaped page-number glyphs.
	const legacyFolio =
		book.layoutVersion === 3 &&
		!settings.layout?.pageNumberFormat &&
		!(book.detailArtwork?.runs['0'] && book.detailArtwork.runs['1']);
	return planPage(settings, book.difficultyLabel, book.detailArtwork, legacyFolio);
}

export type PagePlan = ReturnType<typeof planPage>;
export type PageView = 'print' | 'reading';

export function logicalPages(plan: PagePlan, puzzlePageCount: number): number {
	return puzzlePageCount + Number(plan.booklet && plan.style.cover);
}

export function viewPageCount(
	plan: PagePlan,
	puzzlePageCount: number,
	view: PageView = 'print'
): number {
	const count = logicalPages(plan, puzzlePageCount);
	return plan.booklet && view === 'print' ? Math.ceil(count / 4) * 2 : count;
}

export function viewDimensions(plan: PagePlan, view: PageView = 'print') {
	return {
		width: view === 'print' ? plan.sheetWidth : plan.width,
		height: plan.height
	};
}

export function pageFolios(
	plan: PagePlan,
	puzzlePageCount: number,
	index: number,
	view: PageView = 'print'
): number[] {
	if (!plan.booklet || view === 'reading') return [index + 1];
	const total = viewPageCount(plan, puzzlePageCount) * 2;
	const sheet = Math.floor(index / 2);
	return index % 2 === 0
		? [total - sheet * 2, 1 + sheet * 2]
		: [2 + sheet * 2, total - 1 - sheet * 2];
}

export function puzzlePosition(plan: PagePlan, index: number, folio: number, offset: number) {
	const row = Math.floor(index / plan.columns);
	const column = index % plan.columns;
	const rowCount = Math.min(plan.columns, plan.puzzleCount - row * plan.columns);
	const rowWidth = rowCount * plan.cell + (rowCount - 1) * plan.gapX;
	const inset = plan.booklet && folio % 2 === 1 ? plan.binding : 0;
	const spareWidth = plan.innerWidth - rowWidth;
	const align =
		plan.style.placement === 'left'
			? 0
			: plan.style.placement === 'right'
				? spareWidth
				: spareWidth / 2;
	return {
		x: offset + plan.edges.left + inset + align + column * (plan.cell + plan.gapX),
		y:
			plan.startY +
			row * (plan.cell + plan.gapY + plan.labelBand) +
			(plan.style.puzzleNumberStyle?.edge === 'top' ? plan.labelBand : 0)
	};
}
