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
		<a href={resolve('/')} aria-label="Bulkdoku home" class="rounded-sm">
			<Logotype class="h-5 sm:h-7" />
		</a>
		<ThemeToggle />
	</div>
</header>

<main class="mx-auto max-w-3xl px-5 pt-8 pb-16 sm:px-8 sm:pt-12">
	<h1 class="mb-8 text-4xl font-extrabold tracking-tight sm:text-5xl">Privacy policy</h1>
	<div class="leading-relaxed text-muted-foreground">
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-foreground">
				<Laptop class="size-5 shrink-0 text-muted-foreground" />
				Your puzzles and settings
			</h2>
			<p>
				Bulkdoku generates puzzles and prepares exports in your browser. Your documents, imported
				files, and saved profiles are stored locally when applicable.
			</p>
		</section>
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-foreground">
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
				features are available with error reporting off. When it is off, Bulkdoku stops sending
				reports and discards reports waiting to be sent.
			</p>
			<p class="rounded-xl border border-border bg-muted/50 p-4">
				<strong>Error reports.</strong> When a technical failure occurs, Bulkdoku sends the app build,
				environment, report ID and time, and fixed labels describing what failed. A report can include
				a diagnostic code, the export format for an export failure, or a few locations in Bulkdoku’s compiled
				code for an unexpected error. Reports exclude raw error messages and stacks, page URLs, puzzle
				contents, documents, filenames, and interaction history.
			</p>
			<p>
				We use these reports to improve Bulkdoku. Sentry processes them on our behalf. Bulkdoku does
				not assign a persistent user ID. Sentry receives network information when your browser
				connects and can attach temporary diagnostic identifiers to telemetry. See <a
					class="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
					href="https://sentry.io/privacy/"
				>
					Sentry’s privacy policy
				</a>.
			</p>
		</section>
		<section class="grid gap-3 border-t border-border py-6">
			<h2 class="flex items-center gap-2.5 text-xl font-bold text-foreground">
				<ChartNoAxesColumn class="size-5 shrink-0 text-muted-foreground" />
				Website analytics
			</h2>
			<p>
				Cloudflare Web Analytics measures site visits and page performance. It does not record
				feature usage inside the app. See <a
					class="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
					href="https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/"
				>
					Cloudflare’s Web Analytics privacy details
				</a>
				and
				<a
					class="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
					href="https://www.cloudflare.com/privacypolicy/"
				>
					Cloudflare’s privacy policy
				</a>.
			</p>
		</section>
	</div>
</main>
