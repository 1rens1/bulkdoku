<script lang="ts">
	import { pageSvgBody, type Drawing } from '#lib/bulkdoku/page-drawing.js';
	import { viewDimensions } from '#lib/bulkdoku/puzzle-layout.js';

	let { drawing }: { drawing: Drawing } = $props();
	const dimensions = $derived(viewDimensions(drawing.plan, drawing.view));
	const markup = $derived(pageSvgBody(drawing));
</script>

<svg
	viewBox="0 0 {dimensions.width} {dimensions.height}"
	class="pointer-events-none block size-full"
	fill="none"
	aria-hidden="true"
>
	<!-- The renderer only serializes numeric path commands and normalized hex colors. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html markup}
</svg>
