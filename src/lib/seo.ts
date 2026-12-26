import { site } from '#lib/config/site.js';

/** Per-page metadata a route can return from `load` as `{ seo: { ... } }`. */
export type SeoData = {
	title?: string;
	description?: string;
	image?: string;
	type?: 'website' | 'article';
	noindex?: boolean;
};

export function webApplicationJsonLd(
	origin: string,
	description: string = site.description
): Record<string, unknown> {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: site.name,
		url: new URL('/', origin).href,
		description,
		image: new URL(site.ogImage, origin).href,
		applicationCategory: 'GameApplication',
		operatingSystem: 'Any',
		browserRequirements: 'Requires JavaScript',
		offers: {
			'@type': 'Offer',
			price: '0',
			priceCurrency: 'USD'
		}
	};
}
