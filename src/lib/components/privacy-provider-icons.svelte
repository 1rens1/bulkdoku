<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import sentry from '@iconify-icons/simple-icons/sentry';
	import cloudflare from '@iconify-icons/simple-icons/cloudflare';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';

	let { portalTarget }: { portalTarget?: string } = $props();

	const { t } = getLanguage();
	const providers = [
		{ icon: sentry, message: m.privacy_sentry_tooltip },
		{ icon: cloudflare, message: m.privacy_cloudflare_tooltip }
	];
</script>

<div class="flex items-center">
	{#each providers as { icon, message } (message)}
		{@const label = t(message)}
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
