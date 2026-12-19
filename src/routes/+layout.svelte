<script lang="ts">
	import './layout.css';
	import { baseLocale, locales } from '#lib/i18n/generated/runtime.js';
	import * as m from '#lib/i18n/generated/messages.js';
	import { localePath } from '#lib/i18n/routing.js';
	import { provideLanguage } from '#lib/i18n/locale.svelte.js';
	import { ModeWatcher } from 'mode-watcher';
	import { version } from '$app/env';
	import { page } from '$app/state';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import Seo from '#lib/components/seo/seo.svelte';
	import { webApplicationJsonLd } from '#lib/seo.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const language = provideLanguage(() => page.params.language ?? baseLocale);
	const { t } = language;

	$effect(() => {
		document.documentElement.lang = language.locale;
	});

	const seo = $derived({
		...page.data.seo,
		title: page.data.seo?.title ?? t(m.site_title),
		description: page.data.seo?.description ?? t(m.site_description),
		path: page.url.pathname
	});
</script>

<svelte:head>
	<meta name="bulkdoku-release" content={version} />
	{#each locales as locale (locale)}
		<link rel="alternate" hreflang={locale} href={localePath(locale)} />
	{/each}
</svelte:head>

<ModeWatcher lightClassNames={['light']} />
<Seo {...seo} jsonLd={webApplicationJsonLd()} />

<Tooltip.Provider>
	{@render children()}
</Tooltip.Provider>
<Toaster richColors position="top-center" />
