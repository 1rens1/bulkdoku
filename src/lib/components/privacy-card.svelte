<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { untrack } from 'svelte';
	import X from '@lucide/svelte/icons/x';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import type { PrivacyChoices } from '#lib/telemetry.js';

	let { choices, onsave }: { choices: PrivacyChoices; onsave: (value: PrivacyChoices) => void } =
		$props();
	let errors = $state(untrack(() => choices.errors));
	function save() {
		onsave({ errors });
	}
</script>

<section
	aria-labelledby="privacy-title"
	class="fixed right-4 bottom-4 left-4 z-50 max-h-[calc(100dvh-2rem)] overflow-auto rounded-4xl bg-popover p-6 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 sm:left-auto sm:w-md"
>
	<Button
		size="icon-sm"
		variant="ghost"
		class="absolute top-4 right-4"
		aria-label="Keep current error reporting choice and close"
		onclick={save}
	>
		<X />
	</Button>
	<h2 id="privacy-title" class="pr-8 text-lg font-semibold">Help improve Bulkdoku</h2>
	<p class="mt-1 text-muted-foreground">
		Error reports are on by default. You can turn them off here or anytime in the ⓘ About menu.
	</p>
	<div class="mt-4 flex items-center justify-between gap-4 rounded-lg bg-muted px-3 py-3">
		<div>
			<p class="font-medium">Error reports</p>
			<p class="text-xs text-muted-foreground">
				When something fails, send a fixed operation label and app build to help us fix bugs. No
				puzzle contents, filenames, or document data.
			</p>
		</div>
		<Switch bind:checked={errors} aria-label="Error reports" />
	</div>
	<p class="my-3 text-xs text-muted-foreground">
		Cloudflare Web Analytics separately measures site visits and page performance. See the
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- Static asset -->
		<a href="/privacy.html" target="_blank" rel="noopener" class="underline underline-offset-4">
			privacy policy <ArrowUpRight class="inline size-3" aria-hidden="true" />
		</a>.
	</p>
	<div class="flex flex-wrap justify-end gap-2">
		<Button size="sm" variant="outline" onclick={() => onsave({ errors: false })}>
			Turn off error reports
		</Button>
		<Button size="sm" onclick={save}>Keep selected choice</Button>
	</div>
</section>
