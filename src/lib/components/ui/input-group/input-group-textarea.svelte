<script lang="ts">
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { cn } from '#lib/utils.js';
	import type { WithElementRef } from '#lib/utils.js';
	import type { HTMLTextareaAttributes } from 'svelte/elements';

	type TextareaProps = WithElementRef<
		Omit<HTMLTextareaAttributes, 'value'> & {
			value?: string | number | string[] | null;
		}
	>;

	let {
		ref = $bindable(null),
		value = $bindable<string | number | string[] | null | undefined>(),
		class: className,
		...props
	}: TextareaProps = $props();
</script>

<Textarea
	bind:ref
	data-slot="input-group-control"
	class={cn(
		'flex-1 resize-none rounded-none border-0 bg-transparent py-2.5 shadow-none ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent',
		className
	)}
	bind:value
	{...props}
/>
