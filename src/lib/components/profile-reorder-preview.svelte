<script module lang="ts">
	const rowLimit = 5;

	export function getProfileReorderPreviewStart(
		index: number,
		count: number,
		currentStart = index - 2
	) {
		// Keep one neighboring row visible on either side while the list allows it.
		const start = Math.min(index - 1, Math.max(currentStart, index - (rowLimit - 2)));
		return Math.max(0, Math.min(start, count - rowLimit));
	}
</script>

<script lang="ts">
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';
	import { scale } from 'svelte/transition';
	import type { UserPreset } from '#lib/bulkdoku/user-presets.js';

	let {
		profiles,
		movingId,
		start,
		openingMove
	}: { profiles: UserPreset[]; movingId: string; start: number; openingMove: boolean } = $props();

	const index = $derived(profiles.findIndex((profile) => profile.id === movingId));
	const visibleProfiles = $derived(profiles.slice(start, start + rowLimit));
</script>

{#if profiles.length > 1 && index >= 0}
	<div
		data-profile-reorder-preview
		class="pointer-events-none fixed inset-x-3 top-[max(3.75rem,env(safe-area-inset-top))] z-[60] mx-auto w-[calc(100%-1.5rem)] max-w-xs origin-top overflow-hidden rounded-lg bg-popover p-1.5 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/5 ring-inset dark:ring-foreground/10 print:hidden"
		transition:scale|global={{ start: 0.95, duration: prefersReducedMotion.current ? 0 : 100 }}
	>
		<ol>
			{#each visibleProfiles as profile (profile.id)}
				<li
					animate:flip={{
						delay: openingMove && !prefersReducedMotion.current ? 70 : 0,
						duration: prefersReducedMotion.current ? 0 : 140
					}}
					aria-current={profile.id === movingId ? 'true' : undefined}
					class={[
						'flex h-8 items-center rounded-md px-2.5',
						profile.id === movingId && 'relative z-10 bg-accent font-medium text-accent-foreground'
					]}
				>
					<span class="min-w-0 flex-1 truncate">{profile.name}</span>
				</li>
			{/each}
		</ol>
	</div>
{/if}
