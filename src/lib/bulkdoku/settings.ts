import { DEFAULT_PAGE_SETTINGS, normalizePageSettings } from './page-settings';
import { DIFFICULTY_LEVELS } from '../sudoku/presets';
import type { Difficulty } from '../sudoku/types';
import type { GeneratorSettings, PaperSize, StandardPaperSize } from './types';
import { DEFAULT_CUSTOM_PAPER_SIZE, isCustomPaperSize, PAPER_SIZES } from './paper-sizes';

export const SETTINGS_KEY = 'bulkdoku.settings.v1';
export const MAX_PAGE_COUNT = 1000;

export function normalizePageCount(value: number): number {
	return Number.isFinite(value) ? Math.min(MAX_PAGE_COUNT, Math.max(1, Math.round(value))) : 1;
}
export const DEFAULT_SETTINGS: GeneratorSettings = {
	pageCount: 10,
	difficulty: 'Hard',
	paperSize: 'A4',
	customPaperSize: { ...DEFAULT_CUSTOM_PAPER_SIZE },
	orientation: 'portrait',
	layout: { ...DEFAULT_PAGE_SETTINGS, density: 'auto' }
};

const paperSizes = PAPER_SIZES.map(({ value }) => value);

export function readSettings(): GeneratorSettings {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
		if (!saved || typeof saved !== 'object') return { ...DEFAULT_SETTINGS };
		const value = saved as Partial<GeneratorSettings>;
		return {
			layout: normalizePageSettings(value.layout) ?? DEFAULT_SETTINGS.layout,
			unit: value.unit === 'in' || value.unit === 'mm' ? value.unit : undefined,
			pageCount:
				typeof value.pageCount === 'number'
					? normalizePageCount(value.pageCount)
					: DEFAULT_SETTINGS.pageCount,
			difficulty: DIFFICULTY_LEVELS.includes(value.difficulty as Difficulty)
				? (value.difficulty as Difficulty)
				: DEFAULT_SETTINGS.difficulty,
			paperSize: isPaperSize(value.paperSize) ? value.paperSize : DEFAULT_SETTINGS.paperSize,
			customPaperSize: isCustomPaperSize(value.customPaperSize)
				? value.customPaperSize
				: { ...DEFAULT_CUSTOM_PAPER_SIZE },
			orientation:
				value.orientation === 'landscape' || value.orientation === 'portrait'
					? value.orientation
					: DEFAULT_SETTINGS.orientation
		};
	} catch {
		return { ...DEFAULT_SETTINGS };
	}
}

function isPaperSize(value: unknown): value is PaperSize {
	return (
		value === 'Custom' ||
		(typeof value === 'string' && paperSizes.includes(value as StandardPaperSize))
	);
}

export function saveSettings(settings: GeneratorSettings): void {
	try {
		localStorage.setItem(
			SETTINGS_KEY,
			JSON.stringify({ ...settings, pageCount: normalizePageCount(settings.pageCount) })
		);
	} catch {
		// Storage can be unavailable while the workspace is still usable.
	}
}
