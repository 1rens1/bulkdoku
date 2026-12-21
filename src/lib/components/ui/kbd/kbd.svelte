<script lang="ts">
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> & { variant?: 'default' | '3d' } = $props();
</script>

<kbd
	bind:this={ref}
	data-slot="kbd"
	class={cn(
		"pointer-events-none inline-flex h-5.5 w-fit min-w-5.5 items-center justify-center gap-1 rounded-md bg-muted px-1.5 font-sans text-xs font-medium text-muted-foreground select-none in-data-[slot=input-group]:bg-input in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&_svg:not([class*='size-'])]:size-3",
		variant === '3d' &&
			'-translate-y-px border border-border/50 shadow-[0_1px_0_color-mix(in_oklab,var(--border)_75%,transparent),0_2px_0_color-mix(in_oklab,var(--border)_55%,transparent),0_4px_5px_-3px_color-mix(in_oklab,black_24%,transparent)]',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</kbd>
