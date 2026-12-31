<script lang="ts">
	import type { Snippet } from 'svelte';
	import { sineInOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';

	let {
		show,
		inline = false,
		class: contentClass,
		children
	}: { show: boolean; inline?: boolean; class?: string; children: Snippet } = $props();

	function reveal(node: HTMLElement) {
		if (prefersReducedMotion.current) return { duration: 0 };

		const track = node.classList.contains('inline')
			? 'grid-template-columns'
			: 'grid-template-rows';
		return {
			duration: 220,
			easing: sineInOut,
			css: (progress: number) => `
				${track}: ${progress}fr;
				--settings-overflow: clip;
				opacity: ${progress};
				scale: ${0.93 + 0.07 * progress};
			`
		};
	}
</script>

{#if show}
	<div class={['reveal', { inline }]} transition:reveal>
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
