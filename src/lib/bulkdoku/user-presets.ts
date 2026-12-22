import { DEFAULT_PAGE_SETTINGS, normalizePageSettings } from './page-settings';
import { DIFFICULTY_LEVELS } from '../sudoku/presets';
import type { Difficulty } from '../sudoku/types';
import type { GeneratorSettings, PaperSize, StandardPaperSize } from './types';
import { DEFAULT_SETTINGS, normalizePageCount } from './settings';
import { isCustomPaperSize, PAPER_SIZES } from './paper-sizes';

export interface UserPreset {
	id: string;
	name: string;
	settings: GeneratorSettings;
}

const PRESETS_KEY = 'bulkdoku.presets.v1';
const SELECTED_PRESET_KEY = 'bulkdoku.selected-preset.v1';
const paperSizes = PAPER_SIZES.map(({ value }) => value);

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readPresetSettings(value: unknown): GeneratorSettings | null {
	if (!isRecord(value)) return null;
	const difficulty = value.difficulty;
	const paperSize = value.paperSize;
	const customPaperSize = value.customPaperSize;
	const orientation = value.orientation;
	if (!DIFFICULTY_LEVELS.includes(difficulty as Difficulty)) return null;
	if (paperSize !== 'Custom' && !paperSizes.includes(paperSize as StandardPaperSize)) return null;
	if (paperSize === 'Custom' && !isCustomPaperSize(customPaperSize)) return null;
	if (orientation !== 'portrait' && orientation !== 'landscape') return null;
	return {
		layout: normalizePageSettings(value.layout) ?? DEFAULT_PAGE_SETTINGS,
		unit: value.unit === 'in' || value.unit === 'mm' ? value.unit : undefined,
		pageCount:
			typeof value.pageCount === 'number'
				? normalizePageCount(value.pageCount)
				: DEFAULT_SETTINGS.pageCount,
		difficulty: difficulty as Difficulty,
		paperSize: paperSize as PaperSize,
		customPaperSize: isCustomPaperSize(customPaperSize) ? customPaperSize : undefined,
		orientation
	};
}

export function parseUserPreset(value: unknown): UserPreset | null {
	if (!isRecord(value) || typeof value.name !== 'string') return null;
	const settings = readPresetSettings(value.settings);
	if (!settings) return null;
	return {
		id: typeof value.id === 'string' ? value.id : '',
		name: value.name.trim() || 'Preset',
		settings
	};
}

export function readUserPresets(): UserPreset[] {
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(PRESETS_KEY) ?? '[]');
		if (!Array.isArray(saved)) return [];
		const ids = new Set<string>();
		return saved.flatMap((value): UserPreset[] => {
			const preset = parseUserPreset(value);
			if (!preset?.id || ids.has(preset.id)) return [];
			ids.add(preset.id);
			return [preset];
		});
	} catch {
		return [];
	}
}

export function saveUserPresets(presets: UserPreset[]): void {
	try {
		localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
	} catch {
		// Presets remain available in memory if browser storage is unavailable.
	}
}

export function readSelectedPresetId(): string | null {
	try {
		return localStorage.getItem(SELECTED_PRESET_KEY);
	} catch {
		return null;
	}
}

export function saveSelectedPresetId(id: string | null): void {
	try {
		if (id) localStorage.setItem(SELECTED_PRESET_KEY, id);
		else localStorage.removeItem(SELECTED_PRESET_KEY);
	} catch {
		// The current session still works if browser storage is unavailable.
	}
}
