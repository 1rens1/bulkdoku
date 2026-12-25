<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import sentry from '@iconify-icons/simple-icons/sentry';
	import cloudflare from '@iconify-icons/simple-icons/cloudflare';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { untrack } from 'svelte';
	import X from '@lucide/svelte/icons/x';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Info from '@lucide/svelte/icons/info';
	import type { PrivacyChoices } from '#lib/telemetry.js';

	let { choices, onsave }: { choices: PrivacyChoices; onsave: (value: PrivacyChoices) => void } =
		$props();
	let errors = $state(untrack(() => choices.errors));
	const providers = [
		{ icon: sentry, label: 'Error diagnostics by Sentry' },
		{ icon: cloudflare, label: 'Web analytics by Cloudflare' }
	];
</script>

<section
	aria-labelledby="privacy-title"
	class="fixed right-4 bottom-24 left-4 z-50 max-h-[calc(100dvh-7rem)] overflow-auto rounded-4xl bg-popover p-6 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 sm:left-auto sm:w-md"
>
	<Button
		size="icon-sm"
		variant="ghost"
		class="absolute top-4 right-4"
		aria-label="Close and save privacy choices"
		onclick={() => onsave({ errors })}
	>
		<X />
	</Button>
	<h2 id="privacy-title" class="pr-8 text-lg font-semibold">Help improve bulkdoku</h2>
	<p class="mt-1 text-muted-foreground">
		Any data you choose to share helps us fix and improve bulkdoku. We don’t use it for anything
		else. You can change this anytime in <span class="inline-flex items-center gap-1">
			<Info class="size-3 shrink-0" aria-hidden="true" />
			About
			<ArrowRight class="size-3 shrink-0" aria-hidden="true" />
			Privacy
		</span>.
	</p>
	<div class="mt-4 flex items-center justify-between gap-4 rounded-lg bg-muted px-3 py-3">
		<div>
			<p class="font-medium">Error reports</p>
			<p class="text-xs text-muted-foreground">
				Sends the app build and limited details about what failed.
			</p>
		</div>
		<Switch bind:checked={errors} aria-label="Error reports" />
	</div>
	<div class="mt-3 flex flex-wrap items-center justify-between gap-2">
		<a
			href={resolve('/privacy')}
			target="_blank"
			rel="noopener"
			class="text-muted-foreground underline underline-offset-4 hover:text-foreground"
		>
			Privacy policy
			<ArrowUpRight class="inline size-3.5 align-middle" aria-hidden="true" />
		</a>
		<div class="ml-auto flex flex-wrap items-center justify-end gap-2">
			<div class="flex items-center">
				{#each providers as { icon, label } (label)}
					<Tooltip.Root>
						<Tooltip.Trigger
							type="button"
							aria-label={label}
							class="inline-flex size-6 cursor-default items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
						>
							<Icon {icon} class="size-4" aria-hidden="true" />
						</Tooltip.Trigger>
						<Tooltip.Content sideOffset={6} class="z-60">{label}</Tooltip.Content>
					</Tooltip.Root>
				{/each}
			</div>
			<Button size="sm" variant="outline" onclick={() => onsave({ errors: false })}>
				Disable all
			</Button>
			<Button size="sm" onclick={() => onsave({ errors })}>Okay</Button>
		</div>
	</div>
</section>
