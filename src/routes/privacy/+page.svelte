<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import { localePath } from '#lib/i18n/routing.js';
	import Logotype from '#lib/components/brand/logotype.svelte';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import { ArrowRight, Bug, ChartNoAxesColumn, Info, Laptop } from '@lucide/svelte';

	const language = getLanguage();
	const { t } = language;
</script>

<header class="border-b border-border bg-background">
	<div
		class="mx-auto flex min-h-14 max-w-3xl items-center justify-between gap-4 px-5 sm:min-h-18 sm:px-8"
	>
		<a href={localePath(language.locale)} aria-label={t(m.bulkdoku_home)} class="rounded-sm">
			<Logotype class="h-5 sm:h-7" />
		</a>
		<ThemeToggle />
	</div>
</header>

<main class="mx-auto max-w-3xl px-5 pt-8 pb-16 sm:px-8 sm:pt-12">
	<h1 class="mb-8 text-4xl font-extrabold tracking-tight sm:text-5xl">{t(m.privacy_policy)}</h1>
	<div class="leading-relaxed text-muted-foreground">
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-foreground">
				<Laptop class="size-5 shrink-0 text-muted-foreground" />
				{t(m.privacy_local_title)}
			</h2>
			<p>
				{t(m.privacy_local_description)}
			</p>
		</section>
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-foreground">
				<Bug class="size-5 shrink-0 text-muted-foreground" />
				{t(m.privacy_reporting)}
			</h2>
			<p>
				{t(m.privacy_reporting_choices)}
				{t(m.privacy_change_in)}
				<strong class="inline-flex items-center gap-1 text-foreground">
					<Info class="size-3.5 shrink-0" aria-hidden="true" />
					{t(m.about)}
					<ArrowRight class="size-3.5 shrink-0" aria-hidden="true" />
					{t(m.privacy)}
				</strong>.
			</p>
			<h3 class="font-semibold text-foreground">{t(m.privacy_report_contents)}</h3>
			<ul class="list-disc space-y-1 ps-5">
				<li>{t(m.privacy_report_build)}</li>
				<li>{t(m.privacy_report_failure)}</li>
				<li>{t(m.privacy_report_export)}</li>
				<li>{t(m.privacy_report_locations)}</li>
			</ul>
			<p>
				{t(m.privacy_sentry_description)}
			</p>
			<p>
				<a
					class="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
					href="https://sentry.io/privacy/"
				>
					{t(m.privacy_sentry_policy)}
				</a>
			</p>
		</section>
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-foreground">
				<ChartNoAxesColumn class="size-5 shrink-0 text-muted-foreground" />
				{t(m.privacy_analytics)}
			</h2>
			<p>
				{t(m.privacy_analytics_description)}
			</p>
			<p>
				<a
					class="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
					href="https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/"
				>
					{t(m.privacy_cloudflare_details)}
				</a>
			</p>
			<p>
				<a
					class="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
					href="https://www.cloudflare.com/privacypolicy/"
				>
					{t(m.privacy_cloudflare_policy)}
				</a>
			</p>
		</section>
	</div>
</main>
