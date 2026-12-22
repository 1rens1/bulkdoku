import { site } from '#lib/config/site.js';
import { locales } from '#lib/i18n/generated/runtime.js';
import { localePath } from '#lib/i18n/routing.js';

export const prerender = true;

export function GET() {
	const entries = locales.map(
		(locale) => `  <url><loc>${new URL(localePath(locale), site.url).href}</loc></url>`
	);
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`,
		{ headers: { 'content-type': 'application/xml' } }
	);
}
