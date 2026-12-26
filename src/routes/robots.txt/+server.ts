import { site } from '#lib/config/site.js';

export const prerender = true;

export function GET() {
	const sitemap = new URL('/sitemap.xml', site.url);
	return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}
