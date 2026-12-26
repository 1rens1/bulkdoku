import { dev } from '$app/env';
import { PUBLIC_SITE_URL } from '$app/env/public';

function siteOrigin() {
	const value = PUBLIC_SITE_URL?.trim();
	if (!value && (dev || import.meta.env.MODE === 'test')) return 'http://localhost:5173';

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
	title: 'bulkdoku — bulk Sudoku generator',
	description:
		'Blazingly fast, customizable, browser-only bulk generator for printable Sudoku puzzles.',
	url: siteOrigin(),
	locale: 'en_US',
	ogImage: '/og-image.png'
} as const;
