/**
 * Site-wide metadata used for SEO, Open Graph embeds and the web manifest.
 * Update `url` before deploying so canonical and preview URLs stay absolute.
 */
export const site = {
	name: 'bulkdoku',
	title: 'bulkdoku — bulk Sudoku generator',
	description:
		'Blazingly fast, customizable, browser-only bulk generator for printable Sudoku puzzles.',
	url: 'https://bulkdoku.netlify.app',
	locale: 'en_US',
	ogImage: '/og-image.png'
} as const;
