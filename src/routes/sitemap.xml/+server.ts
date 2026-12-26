import type { RequestHandler } from './$types';
import { siteOrigin } from '#lib/config/site.js';
import { locales } from '#lib/i18n/generated/runtime.js';
import { localePath, privacyPolicyPath } from '#lib/i18n/routing.js';

export const prerender = true;

export const GET: RequestHandler = ({ url }) => {
	const origin = siteOrigin(url.origin);
	const homepages = locales.map((locale) => ({
		locale,
		url: new URL(localePath(locale), origin).href
	}));
	const alternates = homepages
		.map(
			({ locale, url }) =>
				`    <xhtml:link rel="alternate" hreflang="${locale}" href="${url}" />`
		)
		.join('\n');
	const entries = homepages.map(
		({ url }) => `  <url>\n    <loc>${url}</loc>\n${alternates}\n  </url>`
	);
	entries.push(`  <url>\n    <loc>${new URL(privacyPolicyPath(), origin).href}</loc>\n  </url>`);

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`,
		{ headers: { 'content-type': 'application/xml' } }
	);
};
