<script lang="ts">
	import type { Snippet } from 'svelte';
	import { sineInOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';

	let {
		show,
		inline = false,
		swap = false,
		class: contentClass,
		children
	}: {
		show: boolean;
		inline?: boolean;
		swap?: boolean;
		class?: string;
		children: Snippet;
	} = $props();

	function reveal(_node: HTMLElement, { inline, swap }: { inline: boolean; swap: boolean }) {
		if (prefersReducedMotion.current) return { duration: 0 };

		const track = inline ? 'grid-template-columns' : 'grid-template-rows';
		const scaleStart = swap ? 0.93 : 0.9;
		return {
			duration: swap ? 220 : 260,
			css: (progress: number) => {
				// Swapping fields need complementary sizes. A standalone field can make room
				// first so its scale and fade remain visible once the clipping edge has passed.
				const space = swap ? progress : Math.min(1, progress / 0.75);
				const appearance = swap ? progress : Math.max(0, (progress - 0.25) / 0.75);
				const opacity = sineInOut(appearance);
				return `
					${track}: ${sineInOut(space)}fr;
					--settings-overflow: clip;
					opacity: ${opacity};
					scale: ${scaleStart + (1 - scaleStart) * opacity};
				`;
			}
		};
	}
</script>

{#if show}
	<div class={['reveal', { inline }]} transition:reveal={{ inline, swap }}>
		<div class="clip">
			<div class={contentClass}>
				{@render children()}
			</div>
		</div>
	</div>
{/if}

<style>
	.reveal {
		display: grid;
		grid-template-rows: 1fr;
		min-width: 0;
		transform-origin: top center;
	}

	.inline {
		grid-template-columns: 1fr;
		transform-origin: right center;
	}

	.clip {
		/* Let the grid track collapse while keeping the controls at their natural size. */
		min-width: 0;
		min-height: 0;
		overflow: var(--settings-overflow, visible);
	}
</style>
