<script lang="ts">
	import { site } from '#lib/config/site.js';

	let {
		origin,
		openGraphLocale,
		title = site.title,
		description = site.description,
		path = '/',
		image = site.ogImage,
		type = 'website',
		noindex = false,
		jsonLd
	}: {
		origin: string;
		openGraphLocale: string;
		title?: string;
		description?: string;
		/** Root-relative path used for the canonical URL. */
		path?: string;
		/** Root-relative or absolute social image URL. */
		image?: string;
		type?: 'website' | 'article';
		noindex?: boolean;
		/** Optional JSON-LD graph, serialised into the head. */
		jsonLd?: Record<string, unknown>;
	} = $props();

	const brandedTitle = $derived(`${site.name} — ${title}`);
	const canonical = $derived(new URL(path, origin).href);
	const imageUrl = $derived(new URL(image, origin).href);
	const imageAlt = $derived(`${site.name} logo and tagline`);
	const structuredData = $derived(
		jsonLd
			? `<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}<${'/'}script>`
			: null
	);
</script>

<svelte:head>
	<title>{brandedTitle}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	{#if noindex}<meta name="robots" content="noindex, nofollow" />{/if}

	<meta property="og:type" content={type} />
	<meta property="og:site_name" content={site.name} />
	<meta property="og:title" content={brandedTitle} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={imageUrl} />
	<meta property="og:image:alt" content={imageAlt} />
	<meta property="og:locale" content={openGraphLocale} />
	{#if image === site.ogImage}
		<meta property="og:image:type" content="image/png" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
	{/if}

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={brandedTitle} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={imageUrl} />
	<meta name="twitter:image:alt" content={imageAlt} />

	{#if structuredData}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD needs raw script text; JSON.stringify and escaped < prevent markup injection. -->
		{@html structuredData}
	{/if}
</svelte:head>
