import type { PageOrientation } from './types';

export function getPuzzleLayout(orientation: PageOrientation) {
	return orientation === 'landscape' ? { columns: 7, rows: 5 } : { columns: 5, rows: 7 };
}

// Dimensions are already oriented. Keep the original 30 pt margins and 12 pt
// gutters, scaling them down together on unusually small custom sheets.
export function pageLayout(
	width: number,
	height: number,
	orientation: PageOrientation,
	unitsPerPoint: number
) {
	const { columns, rows } = getPuzzleLayout(orientation);
	const unit = Math.min(unitsPerPoint, width / 240, height / 240);
	const margin = 30 * unit;
	const gap = 12 * unit;
	const cell = Math.min(
		(width - 2 * margin - gap * (columns - 1)) / columns,
		(height - 2 * margin - gap * (rows - 1)) / rows
	);
	const startX = (width - columns * cell - (columns - 1) * gap) / 2;
	return { columns, rows, cell, gap, startX, margin };
}
