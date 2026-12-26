import { dev } from '$app/env';
import { PUBLIC_SITE_URL } from '$app/env/public';
import type { Locale } from '#lib/i18n/generated/runtime.js';

export function siteOrigin(requestOrigin: string) {
	const value = PUBLIC_SITE_URL?.trim();
	if (!value && dev) return requestOrigin;

	const url = URL.parse(value ?? '');
	if (
		!url ||
		!['http:', 'https:'].includes(url.protocol) ||
		url.href !== `${url.origin}/`
	) {
		throw new Error('Set PUBLIC_SITE_URL to an HTTP(S) origin, such as https://example.com.');
	}

	return url.origin;
}

export const site = {
	name: 'bulkdoku',
	title: 'bulk Sudoku generator',
	description:
		'Blazingly fast, customizable, browser-only bulk generator for printable Sudoku puzzles.',
	ogImage: '/og-image.png'
} as const;

export const openGraphLocales = {
	en: 'en_US',
	id: 'id_ID',
	es: 'es_ES',
	'pt-BR': 'pt_BR',
	fr: 'fr_FR',
	de: 'de_DE',
	ja: 'ja_JP'
} satisfies Record<Locale, string>;
