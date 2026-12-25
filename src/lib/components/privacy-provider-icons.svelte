<script lang="ts">
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import sentry from '@iconify-icons/simple-icons/sentry';
	import cloudflare from '@iconify-icons/simple-icons/cloudflare';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';

	let { portalTarget }: { portalTarget?: string } = $props();

	const providers = [
		{ icon: sentry, label: 'Error diagnostics by Sentry' },
		{ icon: cloudflare, label: 'Web analytics by Cloudflare' }
	];
</script>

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
			<Tooltip.Content sideOffset={6} class="z-60" portalProps={{ to: portalTarget }}>
				{label}
			</Tooltip.Content>
		</Tooltip.Root>
	{/each}
</div>
