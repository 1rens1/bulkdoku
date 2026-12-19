<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';

	const { t } = getLanguage();

	let { message }: { message?: string } = $props();
</script>

<div class="grid justify-items-center gap-4.5 p-6 text-muted-foreground" role="status">
	<div class="loading-board grid grid-cols-3 grid-rows-3 gap-0.75" aria-hidden="true">
		{#each { length: 9 }}
			<span
				class="loading-cell grid size-8.5 place-items-center rounded-sm border-[1.5px] text-[19px] font-semibold"
			></span>
		{/each}
	</div>
	{#if message}
		<span class="text-sm leading-[1.4]">{message}</span>
	{:else}
		<span class="sr-only">{t(m.loading_preview)}</span>
	{/if}
</div>

<style>
	.loading-board {
		animation:
			loading-clock 420s steps(6000, end) infinite,
			solved-hold 1.68s linear infinite;
	}

	.loading-cell:nth-child(1) {
		--cell-order: 4;
	}

	.loading-cell:nth-child(2) {
		--cell-order: 0;
	}

	.loading-cell:nth-child(3) {
		--cell-order: 8;
	}

	.loading-cell:nth-child(4) {
		--cell-order: 3;
	}

	.loading-cell:nth-child(5) {
		--cell-order: 1;
	}

	.loading-cell:nth-child(6) {
		--cell-order: 7;
	}

	.loading-cell:nth-child(7) {
		--cell-order: 2;
	}

	.loading-cell:nth-child(8) {
		--cell-order: 6;
	}

	.loading-cell:nth-child(9) {
		--cell-order: 5;
	}

	.loading-cell {
		contain: style;
		border: 1.5px solid color-mix(in srgb, var(--primary) calc(var(--solid) * 100%), var(--border));
		background: color-mix(in srgb, var(--primary) calc(var(--solid) * 100%), transparent);
		color: color-mix(
			in srgb,
			var(--primary-foreground) calc(var(--solid) * 100%),
			var(--muted-foreground)
		);
		--cycle: round(down, calc(var(--clock) / 24), 1);
		--phase: mod(var(--clock), 24);
		--hash: mod(calc(var(--cycle) * var(--cycle) * 37 + var(--cycle) * 113 + 17 * 19), 997);
		--k: mod(var(--hash), 6);
		--stride: calc(1 + round(down, calc(var(--k) / 2), 1) * 3 + mod(var(--k), 2));
		--rank: mod(calc(var(--cell-order) * var(--stride) + round(down, calc(var(--hash) / 6), 1)), 9);
		--count: calc(2 + mod(round(down, calc(var(--hash) / 54), 1), 4));
		--limit: max(
			min(8, calc(var(--count) + round(down, calc(var(--phase) * (8 - var(--count)) / 17), 1))),
			calc(9 * var(--solved))
		);
		--solid: clamp(0, calc(var(--limit) - var(--rank)), 1);
		--remaining: max(1, calc(9 - var(--limit)));
		--shift: mod(calc(var(--phase) + var(--hash)), var(--remaining));
		--pick: calc(
			var(--limit) + mod(calc(var(--rank) - var(--limit) + var(--shift)), var(--remaining))
		);
		--chosen: calc(var(--solid) * var(--rank) + (1 - var(--solid)) * var(--pick));
		--digit: calc(1 + mod(calc(var(--chosen) * 2 + round(down, calc(var(--hash) / 13), 1)), 9));
		--visible: 1;
		counter-reset: digit var(--digit);
		transition:
			background 50ms,
			border-color 50ms,
			color 50ms;
	}

	.loading-cell::after {
		content: counter(digit);
		opacity: var(--visible);
	}

	@keyframes loading-clock {
		to {
			--clock: 6000;
		}
	}

	@keyframes solved-hold {
		0%,
		76.190476% {
			--solved: 0;
			animation-timing-function: steps(1, end);
		}
		76.190477%,
		100% {
			--solved: 1;
		}
	}

	@property --clock {
		syntax: '<integer>';
		inherits: true;
		initial-value: 0;
	}

	@property --solved {
		syntax: '<integer>';
		inherits: true;
		initial-value: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.loading-board {
			animation: none;
			--clock: 23;
			--solved: 1;
		}

		.loading-cell {
			transition: none;
		}
	}
</style>
