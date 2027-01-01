import type { RequestHandler } from './$types';
import { siteOrigin } from '#lib/config/site.js';

export const prerender = true;

export const GET: RequestHandler = ({ url }) => {
	const origin = siteOrigin(url.origin);
	const sitemap = new URL('/sitemap.xml', origin);
	return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
};
