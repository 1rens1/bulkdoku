import { site } from '#lib/config/site.js';
import { locales } from '#lib/i18n/generated/runtime.js';
import { localePath, privacyPolicyPath } from '#lib/i18n/routing.js';

export const prerender = true;

export function GET() {
	const urls = [
		{
			path: localePath(locales[0]),
			alternates: locales.map((locale) => localePath(locale))
		},
		{
			path: privacyPolicyPath(),
			alternates: [privacyPolicyPath()]
		}
	];
	const entries = urls.map(({ path, alternates }) => {
		const links = alternates
			.map(
				(alternate, index) =>
					`    <xhtml:link rel="alternate" hreflang="${locales[index]}" href="${new URL(alternate, site.url).href}" />`
			)
			.join('\n');
		return `  <url>\n    <loc>${new URL(path, site.url).href}</loc>\n${links}\n  </url>`;
	});
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`,
		{ headers: { 'content-type': 'application/xml' } }
	);
}
