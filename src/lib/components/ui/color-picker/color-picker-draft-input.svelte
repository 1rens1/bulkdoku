<script lang="ts" module>
	import type { ColorPickerDraftInputBaseProps } from './color-picker-input-props.js';
	import type { ColorPickerDraftState } from './color-picker.svelte.ts';

	export type ColorPickerDraftInputProps = ColorPickerDraftInputBaseProps & {
		input: ColorPickerDraftState;
	};
</script>

<!--
	Internal: the `Input`, `AlphaInput` and channel inputs render through this,
	so they share the draft handling (apply on Enter or blur, cancel on Escape).
-->
<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';
	import { useColorPickerRootCtx } from './color-picker.svelte.ts';

	let {
		ref = $bindable(null),
		input,
		class: className,
		oninput,
		onblur,
		onkeydown,
		...rest
	}: ColorPickerDraftInputProps = $props();

	const root = useColorPickerRootCtx();
</script>

<Input
	bind:ref
	type="text"
	spellcheck={false}
	autocomplete="off"
	value={input.draft}
	disabled={root.disabled}
	class={cn('h-8 font-mono text-xs', className)}
	{...rest}
	oninput={(e: Event & { currentTarget: HTMLInputElement }) => {
		oninput?.(e);
		input.oninput(e);
	}}
	onblur={(e: FocusEvent & { currentTarget: HTMLInputElement }) => {
		onblur?.(e);
		input.commit();
	}}
	onkeydown={(e: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
		onkeydown?.(e);
		input.onkeydown(e);
	}}
/>
