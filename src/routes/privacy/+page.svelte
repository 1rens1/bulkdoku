<script lang="ts">
	import { resolve } from '$app/paths';
	import Logotype from '#lib/components/brand/logotype.svelte';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import { ArrowRight, Bug, ChartNoAxesColumn, Info, Laptop } from '@lucide/svelte';
</script>

<header class="border-b border-border bg-background">
	<div
		class="mx-auto flex min-h-14 max-w-3xl items-center justify-between gap-4 px-5 sm:min-h-18 sm:px-8"
	>
		<a href={resolve('/[[language=locale]]', {})} aria-label="bulkdoku home" class="rounded-sm">
			<Logotype class="h-5 sm:h-7" />
		</a>
		<ThemeToggle />
	</div>
</header>

<main class="mx-auto max-w-3xl px-5 pt-8 pb-16 sm:px-8 sm:pt-12">
	<h1 class="mb-2 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
		Privacy policy
	</h1>
	<p class="mb-8 text-sm text-muted-foreground">
		Last updated <time datetime="2027-01-01">January 1, 2027</time>
	</p>
	<div class="leading-relaxed text-pretty text-muted-foreground">
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-balance text-foreground">
				<Laptop class="size-5 shrink-0 text-muted-foreground" />
				Your puzzles and settings
			</h2>
			<p>
				bulkdoku generates puzzles and prepares exports in your browser. Your documents, imported
				files, and saved profiles are stored locally when applicable.
			</p>
		</section>
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-balance text-foreground">
				<Bug class="size-5 shrink-0 text-muted-foreground" />
				Error reporting
			</h2>
			<p>
				When telemetry is available, error reporting is on by default. The first-run notice lets you
				turn it off, and you can change your choice anytime in <strong
					class="inline-flex items-center gap-1 text-foreground"
				>
					<Info class="size-3.5 shrink-0" aria-hidden="true" />
					About
					<ArrowRight class="size-3.5 shrink-0" aria-hidden="true" />
					Privacy
				</strong>. Your choice is stored in this browser and applies to future activity. All app
				features are available with error reporting off. When it is off, bulkdoku stops sending
				reports and discards reports waiting to be sent.
			</p>
			<h3 class="font-semibold text-balance text-foreground">What error reports include</h3>
			<ul class="list-disc space-y-1 ps-5">
				<li>
					The app build, environment, deployment branch when available, report ID, and report time.
				</li>
				<li>The operation and step that failed, plus a diagnostic code when available.</li>
				<li>The export format when an export fails.</li>
				<li>Up to three locations in bulkdoku’s compiled code for an unexpected error.</li>
			</ul>
			<p>
				We use these reports to improve bulkdoku. Sentry processes them on our behalf and retains
				error events for up to 90 days. bulkdoku does not assign a persistent user ID. Sentry
				receives network information when your browser connects and can attach temporary diagnostic
				identifiers to telemetry. See {@render textLink(
					'https://sentry.io/privacy/',
					'Sentry’s privacy policy'
				)}.
			</p>
		</section>
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-balance text-foreground">
				<ChartNoAxesColumn class="size-5 shrink-0 text-muted-foreground" />
				Website analytics
			</h2>
			<p>
				Cloudflare Web Analytics measures site visits and page performance. It does not record
				feature usage inside the app. See {@render textLink(
					'https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/',
					'Cloudflare’s Web Analytics privacy details'
				)}
				and
				{@render textLink(
					'https://www.cloudflare.com/privacypolicy/',
					'Cloudflare’s privacy policy'
				)}.
			</p>
		</section>
	</div>
	<p class="mt-6 border-t border-border pt-6">
		<span class="text-muted-foreground">Contact: </span>
		{@render textLink('https://github.com/1rens1', '@1rens1 on GitHub')}.
	</p>
</main>

<!-- eslint-disable svelte/no-navigation-without-resolve -- External URLs supplied by caller -->
{#snippet textLink(href: string, label: string)}
	<a
		class="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
		{href}
	>
		{label}
	</a>
{/snippet}
<!-- eslint-enable svelte/no-navigation-without-resolve -->
