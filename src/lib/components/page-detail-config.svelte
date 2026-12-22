<script lang="ts">
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import * as m from '#lib/i18n/generated/messages.js';
	const { t } = getLanguage();
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';

	let { label, children }: { label: string; children: Snippet } = $props();
	let compact = $state(false);
	onMount(() => {
		const query = window.matchMedia('(max-width: 48rem)');
		const update = () => (compact = query.matches);
		update();
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});
</script>

<Popover.Root>
	<Popover.Trigger
		aria-label={t(m.detail_settings, { role: label })}
		class="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-muted"
	>
		<SlidersHorizontal class="size-4" aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Content
		side={compact ? 'bottom' : 'right'}
		sideOffset={compact ? 6 : 8}
		align="start"
		aria-label={t(m.detail_settings, { role: label })}
		class="grid w-60 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
	>
		{@render children()}
	</Popover.Content>
</Popover.Root>
