<script lang="ts" module>
	// Angular "bulkdoku" wordmark, drawn as eight glyph paths on a 151×24 grid.
	const GLYPHS = [
		'M0 0H6V6H18V24H0V0ZM6 12H12V18H6V12Z',
		'M21 6H27V18H33V6H39V24H21V6Z',
		'M42 0H48V24H42V0Z',
		'M51 0H57V12L63 6H69V9L63 15L69 21V24H63L57 18V24H51V0Z',
		'M83 0H89V24H71V6H83V0ZM77 12H83V18H77V12Z',
		'M92 6H110V24H92V6ZM98 12H104V18H98V12Z',
		'M113 0H119V12L125 6H131V9L125 15L131 21V24H125L119 18V24H113V0Z',
		'M133 6H139V18H145V6H151V24H133V6Z'
	];
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { SVGAttributes } from 'svelte/elements';

	let {
		class: className,
		title,
		...rest
	}: Omit<SVGAttributes<SVGSVGElement>, 'class' | 'children'> & {
		class?: string;
		title?: string;
	} = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 151 24"
	fill="none"
	role={title ? 'img' : undefined}
	aria-hidden={title ? undefined : 'true'}
	class={cn('h-6 w-auto shrink-0', className)}
	{...rest}
>
	{#if title}<title>{title}</title>{/if}
	{#each GLYPHS as d, index (index)}
		<path {d} fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" />
	{/each}
</svg>
