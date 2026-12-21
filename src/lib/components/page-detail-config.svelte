<script lang="ts">
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import type { Snippet } from 'svelte';

	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<Popover.Root>
	<Popover.Trigger
		aria-label={`${label} settings`}
		class="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-muted"
	>
		<SlidersHorizontal class="size-4" aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Content
		side="right"
		sideOffset={8}
		align="end"
		aria-label={`${label} settings`}
		class="grid w-60 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
	>
		{@render children()}
	</Popover.Content>
</Popover.Root>
