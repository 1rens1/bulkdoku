<script lang="ts" module>
	import type { ColorPickerDraftInputBaseProps } from './color-picker-input-props.js';

	export type ColorPickerAlphaInputProps = ColorPickerDraftInputBaseProps;
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useColorPickerAlphaInput } from './color-picker.svelte.ts';
	import ColorPickerDraftInput from './color-picker-draft-input.svelte';
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';

	const { t } = getLanguage();

	let { ref = $bindable(null), class: className, ...rest }: ColorPickerAlphaInputProps = $props();

	const input = useColorPickerAlphaInput();
</script>

<ColorPickerDraftInput
	bind:ref
	{input}
	inputmode="numeric"
	data-slot="color-picker-alpha-input"
	aria-label={t(m.opacity)}
	class={cn('min-w-0 px-2 text-center', className)}
	{...rest}
/>
