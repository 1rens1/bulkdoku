<script lang="ts">
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import { version } from '$app/env';
	import { page } from '$app/state';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import Seo from '#lib/components/seo/seo.svelte';
	import { site } from '#lib/config/site.js';
	import { webApplicationJsonLd } from '#lib/seo.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const seo = $derived({
		...page.data.seo,
		title: page.data.seo?.title ?? site.title,
		description: page.data.seo?.description ?? site.description,
		path: page.url.pathname
	});
</script>

<svelte:head>
	<meta name="bulkdoku-release" content={version} />
</svelte:head>

<ModeWatcher lightClassNames={['light']} />
<Seo {...seo} jsonLd={webApplicationJsonLd()} />

<Tooltip.Provider>
	{@render children()}
</Tooltip.Provider>
<Toaster richColors position="top-center" />
