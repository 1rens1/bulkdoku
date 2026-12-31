import { expect, it } from 'vitest';
import { strFromU8, unzlibSync } from 'fflate';
import { paginatePuzzles } from './book';
import { createPageSvg } from './image-export';
import {
	canLinkColor,
	DEFAULT_PAGE_SETTINGS,
	MM_PER_POINT,
	normalizePageSettings,
	resolveColor
} from './page-settings';
import { formatDimension, PAPER_SIZES, paperUnit } from './paper-sizes';
import { createPdf } from './pdf';
import { pageFolios, planBookPage, planPage, puzzlePosition, viewPageCount } from './puzzle-layout';
import { DEFAULT_SETTINGS } from './settings';

for (const orientation of ['portrait', 'landscape'] as const) {
	it(`keeps the original 35 grids inside every paper size in ${orientation}`, () => {
		const cases = [
			...PAPER_SIZES.map(({ value: paperSize }) => ({ paperSize })),
			...[
				[25, 500],
				[500, 25],
				[25, 25]
			].map(([widthMm, heightMm]) => ({
				paperSize: 'Custom' as const,
				customPaperSize: { widthMm, heightMm }
			}))
		];
		for (const paper of cases) {
			const plan = planPage({ ...DEFAULT_SETTINGS, ...paper, orientation, layout: undefined });
			const { width, height, columns, rows, cell, edges } = plan;
			expect(plan.problem).toBeUndefined();
			expect(columns * rows).toBe(35);
			expect(cell).toBeGreaterThan(0);
			const first = puzzlePosition(plan, 0, 1, 0);
			const last = puzzlePosition(plan, 34, 1, 0);
			expect(first.x).toBeGreaterThanOrEqual(edges.left - 1e-8);
			expect(first.x + last.x + cell).toBeCloseTo(width);
			expect(last.x + cell).toBeLessThanOrEqual(width - edges.right + 1e-8);
			expect(last.y + cell).toBeLessThanOrEqual(height - edges.bottom + 1e-8);
		}
	});
}

it('uses the exact count and centers the partial row between independent margins', () => {
	const settings = {
		...DEFAULT_SETTINGS,
		layout: {
			...DEFAULT_PAGE_SETTINGS,
			puzzlesPerPage: 5,
			columns: 3,
			placement: 'top-center' as const,
			edgeMargins: { top: 12, right: 16, bottom: 20, left: 24 },
			horizontalGapMm: 8,
			verticalGapMm: 10
		}
	};
	const plan = planPage(settings);
	expect(plan.problem).toBeUndefined();
	expect(plan.rows).toBe(2);
	const first = puzzlePosition(plan, 0, 1, 0);
	const fourth = puzzlePosition(plan, 3, 1, 0);
	expect(first.x).toBeCloseTo(24);
	expect(first.y).toBe(12);
	expect(fourth.x - first.x).toBeCloseTo((plan.cell + 8) / 2);
	expect(fourth.y - first.y).toBeCloseTo(plan.cell + 10);
	expect(
		planPage({ ...settings, layout: { ...settings.layout, puzzleWidthMm: plan.cell + 1 } }).problem
	).toBe('width');
	expect(planPage({ ...settings, layout: { ...settings.layout, columns: 6 } }).problem).toBe(
		'columns'
	);
});

it('imposes each folio once and keeps the binding inset next to the fold', () => {
	const plan = planPage({
		...DEFAULT_SETTINGS,
		layout: {
			...DEFAULT_PAGE_SETTINGS,
			puzzlesPerPage: 1,
			output: 'booklet',
			cover: true,
			bindingMm: 7
		}
	});
	expect(plan.sheetWidth).toBe(297);
	expect(plan.width).toBe(148.5);
	expect(viewPageCount(plan, 10)).toBe(6);
	expect(viewPageCount(plan, 10, 'reading')).toBe(11);
	const folios = Array.from({ length: 6 }, (_, index) => pageFolios(plan, 10, index));
	expect(folios).toEqual([
		[12, 1],
		[2, 11],
		[10, 3],
		[4, 9],
		[8, 5],
		[6, 7]
	]);
	expect(puzzlePosition(plan, 0, 3, 0).x - puzzlePosition(plan, 0, 2, 0).x).toBeCloseTo(7);
});

it('uses the paper default unless the user chooses a different display unit', () => {
	expect(paperUnit('A4')).toBe('mm');
	expect(paperUnit('Letter')).toBe('in');
	expect(paperUnit('4 × 6 in')).toBe('in');
	expect(formatDimension(25.4, 'in')).toBe('1');
});

it('resolves linked colors without accepting cycles or invalid saved values', () => {
	const saved = normalizePageSettings({
		colors: { border: '#A0B1C2', dividers: 'border', digits: 'dividers', guides: '<path>' }
	})!;
	expect(resolveColor(saved.colors, 'digits')).toBe('#a0b1c2');
	expect(canLinkColor(saved.colors, 'border', 'digits')).toBe(false);
	expect(resolveColor(saved.colors, 'guides')).toBe('#adadad');
});

it('exports the same imposed sides in PDF and SVG and preserves a selected side', async () => {
	const settings = {
		...DEFAULT_SETTINGS,
		pageCount: 2,
		layout: {
			...DEFAULT_PAGE_SETTINGS,
			puzzlesPerPage: 1,
			output: 'booklet' as const,
			cover: true,
			colors: { ...DEFAULT_PAGE_SETTINGS.colors, digits: '#234567', border: '#b00030' }
		}
	};
	const grid = Array.from({ length: 9 }, (_, row) =>
		Uint8Array.of(row + 1, 0, 0, 0, 0, 0, 0, 0, 0)
	);
	const book = paginatePuzzles(settings, [
		{ grid, index: 1 },
		{ grid, index: 2 }
	]);
	expect(createPageSvg(book, 0)).not.toContain('data-digits');
	const back = createPageSvg(book, 1);
	expect(back).toContain('width="297mm" height="210mm"');
	expect(back.match(/data-digits/g)).toHaveLength(2);
	expect(back).toContain('stroke="#b00030"');
	const pdf = await createPdf(book, undefined, [1]);
	const bytes = new Uint8Array(await pdf.arrayBuffer());
	const contents = new TextDecoder('latin1').decode(bytes);
	expect(contents).toContain('/Count 1');
	expect(contents).toContain('/MediaBox [0 0 841.8898 595.2756]');
	const streams = [...contents.matchAll(/\/Length (\d+) >>\nstream\n/g)].map((match) => {
		const start = match.index + match[0].length;
		return strFromU8(unzlibSync(bytes.subarray(start, start + Number(match[1]))));
	});
	expect(streams.at(-1)).toContain('0.1373 0.2706 0.4039 rg');
	expect(streams.at(-1)?.match(/\/D[1-9] Do Q/g)).toHaveLength(18);
});

it('adapts presets to the actual sheet and fits a custom grid with unused spaces', () => {
	const a4 = planPage(DEFAULT_SETTINGS);
	const a5 = planPage({ ...DEFAULT_SETTINGS, paperSize: 'A5' });
	expect(a5.puzzleCount).toBeLessThan(a4.puzzleCount);
	expect(a5.cell).toBeGreaterThanOrEqual(33);
	expect(
		planPage({ ...DEFAULT_SETTINGS, layout: { ...DEFAULT_PAGE_SETTINGS, density: 'large' } })
			.puzzleCount
	).toBeLessThan(a4.puzzleCount);
	const custom = planPage({
		...DEFAULT_SETTINGS,
		layout: { ...DEFAULT_PAGE_SETTINGS, rows: 3, columns: 2, puzzlesPerPage: 5, placement: 'right' }
	});
	expect([custom.columns, custom.rows, custom.puzzleCount]).toEqual([2, 3, 5]);
	expect(puzzlePosition(custom, 4, 1, 0).x + custom.cell).toBeCloseTo(
		custom.width - custom.edges.right
	);
});

it('centers adaptive layouts on large and numbered sheets', () => {
	for (const [paperSize, numbered] of [
		['A0', false],
		['A4', true]
	] as const) {
		for (const orientation of ['portrait', 'landscape'] as const) {
			const plan = planPage({
				...DEFAULT_SETTINGS,
				paperSize,
				orientation,
				layout: {
					...DEFAULT_PAGE_SETTINGS,
					density: 'auto',
					puzzleNumbers: numbered,
					pageNumbers: numbered
				}
			});
			const used = plan.rows * (plan.cell + plan.labelBand) + (plan.rows - 1) * plan.gapY;
			expect(plan.problem).toBeUndefined();
			expect(plan.startY - plan.edges.top).toBeCloseTo((plan.innerHeight - used) / 2);
		}
	}
});

it('reserves space for numbers above puzzles and across the top of a page', () => {
	const plan = planPage({
		...DEFAULT_SETTINGS,
		layout: {
			...DEFAULT_PAGE_SETTINGS,
			density: 'auto',
			marginMm: 0,
			puzzleNumbers: true,
			pageNumbers: true,
			puzzleNumberStyle: { edge: 'top', align: 'left' },
			pageNumberStyle: { edge: 'top', align: 'right' }
		}
	});
	expect(plan.details.find((row) => row.kind === 'folio')!.y).toBeLessThan(plan.startY);
	expect(puzzlePosition(plan, 0, 1, 0).y).toBeCloseTo(plan.startY + plan.labelBand);
});

it('centers populated rows when the custom grid has empty rows', () => {
	const plan = planPage({
		...DEFAULT_SETTINGS,
		layout: {
			...DEFAULT_PAGE_SETTINGS,
			columns: 2,
			rows: 4,
			puzzlesPerPage: 2
		}
	});
	expect(plan.rows).toBe(4);
	expect(plan.puzzleCount).toBe(2);
	expect(puzzlePosition(plan, 0, 1, 0).y).toBeCloseTo(
		plan.contentTop + (plan.innerHeight - plan.cell) / 2
	);
});

it('keeps the dotted grid across all three styles and changes only the clues', () => {
	const grid = Array.from({ length: 9 }, (_, row) =>
		Uint8Array.of(row + 1, 0, 0, 0, 0, 0, 0, 0, 0)
	);
	const styles = ['numbers', 'dots', 'empty'] as const;
	const [numbered, dotted, empty] = styles.map((clueStyle) => {
		const layout = normalizePageSettings({
			...DEFAULT_PAGE_SETTINGS,
			boardStyle: 'minimal',
			clueStyle,
			colors: { digits: '#b2b2b2', border: '#404040', dividers: '#bfbfbf', guides: '#cfcfcf' },
			puzzlesPerPage: 1,
			pageNumbers: false
		});
		expect(layout?.clueStyle).toBe(clueStyle);
		const book = paginatePuzzles({ ...DEFAULT_SETTINGS, pageCount: 1, layout }, [
			{ grid, index: 1 }
		]);
		return createPageSvg(book, 0);
	});
	expect(empty).toContain('fill="#cfcfcf"');
	expect(empty).toContain('stroke="#404040"');
	expect(empty).not.toContain('#b2b2b2');
	expect(numbered.replace(/<path data-digits=""[^>]+\/>/, '')).toBe(empty);
	const pips = dotted.match(/<path fill="#b2b2b2" d="([^"]+)"\/>/);
	expect(pips?.[1].match(/M/g)).toHaveLength(45);
	expect(dotted.replace(pips?.[0] ?? '', '')).toBe(empty);
});

it('keeps explicit detail sizes and colors when margins change or details share a position', async () => {
	const layout = {
		...DEFAULT_PAGE_SETTINGS,
		columns: 1,
		rows: 1,
		puzzlesPerPage: 1,
		puzzleWidthMm: 50,
		pageNumbers: false,
		showTitle: true,
		showDifficulty: true,
		titleAppearance: { ...DEFAULT_PAGE_SETTINGS.titleAppearance, fontSize: 18, color: '#112233' },
		difficultyAppearance: {
			...DEFAULT_PAGE_SETTINGS.difficultyAppearance,
			align: 'left' as const,
			fontSize: 10,
			color: '#445566'
		},
		headerGapMm: 6,
		detailArrangement: 'stacked' as const,
		edgeMargins: { top: 0, bottom: 0, left: 10, right: 10 }
	};
	const settings = { ...DEFAULT_SETTINGS, pageCount: 1, layout };
	const plan = planPage(settings);
	expect(plan.problem).toBeUndefined();
	expect(plan.cell).toBe(50);
	expect(plan.details.map((row) => row.size / MM_PER_POINT)).toEqual([18, 10]);
	expect(plan.details[0].y).toBeLessThan(plan.details[1].y);
	expect(plan.contentTop).toBeCloseTo((18 + 10) * MM_PER_POINT * 1.25 + 1.5 + 6);
	const withMargins = planPage({
		...settings,
		layout: { ...layout, edgeMargins: { ...layout.edgeMargins, bottom: 20, top: 5 } }
	});
	expect(withMargins.details[0].size).toBe(plan.details[0].size);
	expect(withMargins.details[0].y).toBeCloseTo(plan.details[0].y + 5);

	const book = paginatePuzzles(settings, [{ grid: [], index: 1 }]);
	const svg = createPageSvg(book, 0);
	expect(svg).toMatch(/fill="#112233"[^>]+font-size="6\.35"[^>]*>Sudoku<\/text>/);
	expect(svg).toMatch(/fill="#445566"[^>]+font-size="3\.5278"[^>]*>Hard<\/text>/);
	const bytes = new Uint8Array(await (await createPdf(book)).arrayBuffer());
	const pdf = new TextDecoder('latin1').decode(bytes);
	const lastStream = [...pdf.matchAll(/\/Length (\d+) >>\nstream\n/g)].at(-1)!;
	const start = lastStream.index + lastStream[0].length;
	const drawing = strFromU8(unzlibSync(bytes.subarray(start, start + Number(lastStream[1]))));
	expect(drawing).toContain('/F1 6.35 Tf');
	expect(drawing).toContain('/F1 3.5278 Tf');
});

it('changes clue size without changing board geometry or automatic gaps', () => {
	const layout = { ...DEFAULT_PAGE_SETTINGS, puzzleWidthMm: 24 };
	const settings = { ...DEFAULT_SETTINGS, pageCount: 1, layout };
	const larger = {
		...settings,
		layout: { ...layout, clueScalePercent: 130, edgeMargins: planPage(settings).edges }
	};
	const plan = planPage(settings);
	const changed = planPage(larger);
	expect(changed.problem).toBeUndefined();
	expect([changed.cell, changed.gapX, changed.gapY, changed.puzzleCount]).toEqual([
		plan.cell,
		plan.gapX,
		plan.gapY,
		plan.puzzleCount
	]);
	const puzzles = Array.from({ length: plan.puzzleCount }, (_, i) => ({
		index: i + 1,
		grid: [Uint8Array.of(1)]
	}));
	const baseline = createPageSvg(paginatePuzzles(settings, puzzles), 0);
	const adjusted = createPageSvg(paginatePuzzles(larger, puzzles), 0);
	expect(adjusted.replaceAll(/<path data-digits[^>]*>/g, '')).toBe(
		baseline.replaceAll(/<path data-digits[^>]*>/g, '')
	);
	expect(adjusted).not.toBe(baseline);
});

it('reports an oversized detail or explicit border and ignores gaps for empty bands', () => {
	const layout = {
		...DEFAULT_PAGE_SETTINGS,
		columns: 1,
		rows: 1,
		puzzlesPerPage: 1,
		puzzleWidthMm: 20,
		pageNumbers: false
	};
	const settings = { ...DEFAULT_SETTINGS, layout };
	const noDetails = planPage({
		...settings,
		layout: { ...layout, headerGapMm: 50, footerGapMm: 50 }
	});
	expect(noDetails.innerHeight).toBe(planPage(settings).innerHeight);
	expect(
		planPage({
			...settings,
			layout: {
				...layout,
				showTitle: true,
				pageTitle: 'W'.repeat(60),
				titleAppearance: { ...layout.titleAppearance, fontSize: 36 }
			}
		}).problem
	).toBe('details');
	expect(
		planPage({ ...settings, layout: { ...layout, boardStyle: 'minimal', borderPt: 5 } }).problem
	).toBe('border');
});

it('shares rows between aligned details when there is room and stacks them when there is not', () => {
	const layout = {
		...DEFAULT_PAGE_SETTINGS,
		showTitle: true,
		showDifficulty: true,
		pageTitle: 'W'.repeat(10),
		titleAppearance: { ...DEFAULT_PAGE_SETTINGS.titleAppearance, fontSize: 24 },
		difficultyAppearance: {
			...DEFAULT_PAGE_SETTINGS.difficultyAppearance,
			align: 'right' as const,
			fontSize: 24
		}
	};
	const settings = { ...DEFAULT_SETTINGS, layout };
	const wide = planPage(settings);
	const narrow = planPage({ ...settings, paperSize: 'A6' });
	expect(wide.problem).toBeUndefined();
	expect(narrow.problem).toBeUndefined();
	expect(wide.details[0].y).toBe(wide.details[1].y);
	expect(narrow.details[0].y).toBeLessThan(narrow.details[1].y);
});

it('centers a shared position inline by default and stacks it when it cannot fit', () => {
	const layout = {
		...DEFAULT_PAGE_SETTINGS,
		pageNumbers: false,
		showTitle: true,
		showDifficulty: true,
		pageTitle: 'W'.repeat(10),
		titleAppearance: {
			...DEFAULT_PAGE_SETTINGS.titleAppearance,
			align: 'center' as const,
			fontSize: 24,
			color: '#112233'
		},
		difficultyAppearance: {
			...DEFAULT_PAGE_SETTINGS.difficultyAppearance,
			fontSize: 20,
			color: '#445566'
		}
	};
	const settings = { ...DEFAULT_SETTINGS, pageCount: 1, layout };
	const inline = planPage(settings);
	const [title, separator, difficulty] = inline.details;
	expect(inline.details.map(({ kind }) => kind)).toEqual(['title', 'separator', 'difficulty']);
	expect(title.y).toBe(difficulty.y);
	expect(title.color).toBe('#112233');
	expect(difficulty.color).toBe('#445566');
	expect(title.x + title.width).toBeCloseTo(separator.x);
	expect(separator.x + separator.width).toBeCloseTo(difficulty.x);
	expect(title.x + difficulty.x + difficulty.width).toBeCloseTo(inline.innerWidth);
	const book = paginatePuzzles(
		settings,
		Array.from({ length: inline.puzzleCount }, (_, index) => ({ index: index + 1, grid: [] }))
	);
	expect(createPageSvg(book, 0)).toContain('> · </text>');
	const stacked = planPage({ ...settings, layout: { ...layout, detailArrangement: 'stacked' } });
	const narrow = planPage({ ...settings, paperSize: 'A6' });
	const legacyBook = { ...book, layoutVersion: 2 as const };
	expect(planBookPage(legacyBook).details).toEqual(stacked.details);
	expect(createPageSvg(legacyBook, 0)).not.toContain('> · </text>');
	for (const plan of [stacked, narrow]) {
		expect(plan.problem).toBeUndefined();
		expect(plan.details.map(({ kind }) => kind)).toEqual(['title', 'difficulty']);
		expect(plan.details[0].y).toBeLessThan(plan.details[1].y);
	}
});

it('keeps the original page breaks for saved books with fixed-width page numbers', () => {
	const settings = {
		...DEFAULT_SETTINGS,
		layout: {
			...DEFAULT_PAGE_SETTINGS,
			pageNumberFormat: undefined,
			density: 'auto' as const,
			showTitle: true,
			pageTitle: 'Worksheet',
			titleAppearance: { ...DEFAULT_PAGE_SETTINGS.titleAppearance, fontSize: 21 },
			pageNumberStyle: { edge: 'top' as const, align: 'left' as const }
		}
	};
	// The original counter needs a second line. A shaped counter fits beside the title.
	const artwork = { date: '', runs: { Worksheet: { width: 178 / (21 * MM_PER_POINT), path: [] } } };
	const book = {
		settings,
		createdAt: '',
		pages: [],
		layoutVersion: 3 as const,
		detailArtwork: artwork
	};
	const restored = planBookPage(book);
	expect(restored.puzzleCount).toBe(30);
	expect(restored.details.map((row) => row.kind)).toEqual(['title', 'folio']);
	expect(planBookPage({ ...book, layoutVersion: 4 }).puzzleCount).toBe(35);
});
