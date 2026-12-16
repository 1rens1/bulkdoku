<script module lang="ts">
	import { pageLayout } from '#lib/bulkdoku/puzzle-layout.js';
	import type { BookPuzzle, PageOrientation } from '#lib/bulkdoku/types.js';

	// Relative pen strokes from each cell centre, in a 20 × 20 cell.
	// One path per board avoids font hinting and per-digit layout at small sizes.
	const strokes = [
		'',
		'm-3 -3 3 -2.5v11m-3 0h6',
		'm-3 -3c0 -3.5 6 -3.5 6 0q0 2 -2 4l-4 4.5h6',
		'm-3 -4c2 -3 6 -1.5 6 1q0 3 -3 3c5 0 4 8 -3 4.5',
		'm2 5.5v-11l-5.5 7.5h7.5',
		'm3 -5.5h-5.5l-.5 5c8 -3 8 9 0 5',
		'm2 -5.5q-5 1 -5 8a3 3.2 0 1 0 0 -.5',
		'm-3.5 -5.5h7l-5 11',
		'm0 0a2.8 2.8 0 1 1 .01 0a3 3 0 1 1 -.01 0',
		'm-2 5.5q5 -1 5 -8a3 3.2 0 1 0 0 .5'
	];
	function digits(grid: BookPuzzle['grid']) {
		const parts: string[] = [];
		for (const [row, values] of grid.entries()) {
			for (const [column, value] of values.entries()) {
				if (value) parts.push(`M${column * 20 + 10} ${row * 20 + 10}${strokes[value]}`);
			}
		}
		return parts.join('');
	}
	function lines(indices: number[]) {
		return indices.map((i) => `M${20 * i} 0v180M0 ${20 * i}h180`).join('');
	}
	const minor = lines([1, 2, 4, 5, 7, 8]);
	const major = 'M0 0H180V180H0Z' + lines([3, 6]);
</script>

<script lang="ts">
	let {
		puzzles,
		widthMm,
		heightMm,
		orientation
	}: { puzzles: BookPuzzle[]; widthMm: number; heightMm: number; orientation: PageOrientation } =
		$props();
	const layout = $derived(pageLayout(widthMm, heightMm, orientation, 25.4 / 72));
</script>

<svg
	viewBox={`0 0 ${widthMm} ${heightMm}`}
	class="pointer-events-none block size-full"
	fill="none"
	aria-hidden="true"
>
	{#each puzzles as puzzle, i (puzzle.index)}
		{@const x = layout.startX + (i % layout.columns) * (layout.cell + layout.gap)}
		{@const y = layout.margin + Math.floor(i / layout.columns) * (layout.cell + layout.gap)}
		{@const path = digits(puzzle.grid)}
		<g transform={`translate(${x} ${y}) scale(${layout.cell / 180})`}>
			<path d={minor} stroke="#adadad" stroke-width={180 / 325} />
			<path d={major} stroke="#404040" stroke-width={180 / 150} />
			{#if path}<path
					data-digits
					d={path}
					stroke="#111"
					stroke-width="1.9"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>{/if}
		</g>
	{/each}
</svg>
