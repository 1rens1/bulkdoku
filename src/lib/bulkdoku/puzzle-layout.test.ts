import { expect, it } from 'vitest';
import { PAPER_SIZES } from './paper-sizes';
import { pageLayout } from './puzzle-layout';

for (const orientation of ['portrait', 'landscape'] as const) {
	it(`fits all 35 puzzles in ${orientation} and matches PDF coordinates`, () => {
		for (const { widthMm, heightMm } of [
			...PAPER_SIZES,
			{ widthMm: 25, heightMm: 500 },
			{ widthMm: 500, heightMm: 25 },
			{ widthMm: 25, heightMm: 25 }
		]) {
			const [width, height] =
				orientation === 'portrait' ? [widthMm, heightMm] : [heightMm, widthMm];
			const mm = 25.4 / 72;
			const layout = pageLayout(width, height, orientation, mm);
			const pdf = pageLayout(width / mm, height / mm, orientation, 1);
			const { columns, rows, cell, gap, margin, startX } = layout;
			expect(columns * rows).toBe(35);
			expect(cell).toBeGreaterThan(0);
			expect(startX).toBeGreaterThanOrEqual(margin - 1e-8);
			expect(2 * startX + columns * cell + (columns - 1) * gap).toBeCloseTo(width);
			expect(2 * margin + rows * cell + (rows - 1) * gap).toBeLessThanOrEqual(height + 1e-8);
			for (const key of ['startX', 'margin', 'gap', 'cell'] as const)
				expect(layout[key]).toBeCloseTo(pdf[key] * mm, 8);
		}
	});
}
