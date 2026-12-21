<script lang="ts" module>
	import type { SelectTriggerProps } from 'bits-ui';
	import type { ColorFormat } from './color.ts';

	export type ColorPickerFormatSelectProps = Omit<SelectTriggerProps, 'children' | 'size'> & {
		/** The formats to offer, in order. */
		formats?: ColorFormat[];
	};

	const LABELS: Record<ColorFormat, string> = { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hsb: 'HSB' };
</script>

<script lang="ts">
	import * as SelectPrimitive from '#lib/components/ui/select/index.js';
	import { cn } from '#lib/utils.js';
	import { useColorPickerRootCtx } from './color-picker.svelte.ts';
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';

	const { t } = getLanguage();

	let {
		ref = $bindable(null),
		class: className,
		formats = ['hex', 'rgb', 'hsl', 'hsb'],
		...rest
	}: ColorPickerFormatSelectProps = $props();

	const root = useColorPickerRootCtx();
</script>

<SelectPrimitive.Root
	type="single"
	value={root.format}
	onValueChange={(v) => (root.format = v as ColorFormat)}
	disabled={root.disabled}
>
	<SelectPrimitive.Trigger
		bind:ref
		size="sm"
		data-slot="color-picker-format-select"
		aria-label={t(m.color_format)}
		class={cn('text-xs', className)}
		{...rest}
	>
		{LABELS[root.format]}
	</SelectPrimitive.Trigger>
	<SelectPrimitive.Content class="min-w-0">
		<SelectPrimitive.Group>
			{#each formats as format (format)}
				<SelectPrimitive.Item value={format} label={LABELS[format]} class="text-xs" />
			{/each}
		</SelectPrimitive.Group>
	</SelectPrimitive.Content>
</SelectPrimitive.Root>
