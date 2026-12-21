<script lang="ts" module>
	import type { ColorChannel } from './color.ts';

	export type ColorPickerChannelInputsProps = {
		/** Classes for each input. */
		class?: string;
		/** Accessible label for each channel input. Override it to translate. */
		getLabel?: (channel: ColorChannel) => string;
	};
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { CHANNELS } from './color.ts';
	import { useColorPickerRootCtx } from './color-picker.svelte.ts';
	import ColorPickerInput from './color-picker-input.svelte';
	import ColorPickerChannelInput from './color-picker-channel-input.svelte';
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';

	const { t } = getLanguage();

	let { class: className, getLabel }: ColorPickerChannelInputsProps = $props();

	const channelMessages = {
		red: m.red,
		green: m.green,
		blue: m.blue,
		hue: m.hue,
		saturation: m.saturation,
		lightness: m.lightness,
		brightness: m.brightness
	} satisfies Record<ColorChannel, typeof m.red>;

	const root = useColorPickerRootCtx();
</script>

<!-- no wrapper, so the inputs join up as direct children of a ButtonGroup -->
{#if root.format === 'hex'}
	<!-- in a grid, hex takes the width of the three channel inputs it replaces -->
	<ColorPickerInput class={cn('col-span-3', className)} />
{:else}
	{@const format = root.format}
	{#each CHANNELS[format] as channel, index (`${format}-${channel.name}`)}
		<ColorPickerChannelInput
			{format}
			{index}
			aria-label={getLabel?.(channel.name) ?? t(channelMessages[channel.name])}
			class={className}
		/>
	{/each}
{/if}
