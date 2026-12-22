import { afterEach, expect, it, vi } from 'vitest';
import { readUserPresets } from './user-presets';
import { DEFAULT_SETTINGS, readSettings, saveSettings } from './settings';
import { DEFAULT_PAGE_SETTINGS, normalizePageSettings } from './page-settings';

afterEach(() => vi.unstubAllGlobals());

it('keeps the first usable profile when stored ids collide', () => {
	const saved = { id: 'a', name: 'One', settings: DEFAULT_SETTINGS };
	vi.stubGlobal('localStorage', {
		getItem: () =>
			JSON.stringify([
				null,
				{},
				saved,
				{ ...saved, name: 'Two' },
				{ ...saved, id: 'b', name: 'Three' }
			])
	});
	expect(readUserPresets().map((p) => p.name)).toEqual(['One', 'Three']);
});

it('uses defaults when storage is blocked or malformed', () => {
	const blocked = () => {
		throw new Error('blocked');
	};
	vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
	expect(readSettings()).toEqual(DEFAULT_SETTINGS);
	expect(() => saveSettings(DEFAULT_SETTINGS)).not.toThrow();
	vi.stubGlobal('localStorage', { getItem: () => '{broken' });
	expect(readUserPresets()).toEqual([]);
	expect(readSettings()).toEqual(DEFAULT_SETTINGS);
});

it('restores missing title and date positions without overriding an explicit center', () => {
	const layout = normalizePageSettings({ showDate: true, showTitle: true });
	expect(layout?.dateAppearance).toEqual(DEFAULT_PAGE_SETTINGS.dateAppearance);
	expect(layout?.titleAppearance).toEqual(DEFAULT_PAGE_SETTINGS.titleAppearance);
	expect(
		normalizePageSettings({ titleAppearance: { align: 'center' } })?.titleAppearance.align
	).toBe('center');
});
