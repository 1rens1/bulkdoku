<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import { DEFAULT_NUMBER_APPEARANCE, normalizeHex } from '#lib/bulkdoku/page-settings.js';
	import type { NumberAppearance } from '#lib/bulkdoku/types.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ColorPicker from '#lib/components/ui/color-picker/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import PageSelect from './page-select.svelte';

	const { t } = getLanguage();

	let {
		label,
		style = DEFAULT_NUMBER_APPEARANCE,
		digitColor,
		onChange
	}: {
		label: string;
		style?: NumberAppearance;
		digitColor: string;
		onChange: (style: NumberAppearance) => void;
	} = $props();
	const positionLabels = {
		top: { left: m.top_left, center: m.top_center, right: m.top_right },
		bottom: { left: m.bottom_left, center: m.bottom_center, right: m.bottom_right }
	};
	const positions = $derived(
		(['top', 'bottom'] as const).flatMap((edge) =>
			(['left', 'center', 'right'] as const).map((align) => ({
				value: edge + '-' + align,
				label: t(positionLabels[edge][align]),
				edge,
				align
			}))
		)
	);
</script>

<Popover.Root>
	<Popover.Trigger
		aria-label={t(m.label_style, { label })}
		title={t(m.label_style, { label })}
		class="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-muted"
	>
		<SlidersHorizontal class="size-4" aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Content
		align="end"
		aria-label={t(m.label_style, { label })}
		class="grid w-60 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
	>
		<PageSelect
			label={t(m.font)}
			value={style.font}
			portal={false}
			options={[
				{ value: 'digits', label: t(m.use_sudoku_font) },
				{ value: 'default', label: t(m.default_option) }
			]}
			onChange={(font: string) => {
				if (font === 'digits' || font === 'default') onChange({ ...style, font });
			}}
		/>
		<PageSelect
			label={t(m.position)}
			value={style.edge + '-' + style.align}
			portal={false}
			options={positions}
			onChange={(value: string) => {
				const position = positions.find((option) => option.value === value);
				if (position) onChange({ ...style, edge: position.edge, align: position.align });
			}}
		/>
		<div class="grid gap-1.5">
			<span class="text-sm font-medium">{t(m.color)}</span>
			<ColorPicker.Root
				class="w-full"
				bind:value={
					() => style.color ?? digitColor,
					(value) => {
						const color = normalizeHex(value);
						if (color) onChange({ ...style, color });
					}
				}
			>
				<ColorPicker.Area
					label={t(m.saturation_and_brightness)}
					saturationLabel={t(m.saturation)}
					brightnessLabel={t(m.brightness)}
					getValueText={(saturation: number, brightness: number) =>
						t(m.saturation_brightness_value, { saturation, brightness })}
				/>
				<ColorPicker.HueSlider thumbLabel={t(m.hue)} />
			</ColorPicker.Root>
			<Button
				class="justify-self-start"
				variant={style.color === undefined ? 'secondary' : 'ghost'}
				aria-pressed={style.color === undefined}
				onclick={() => onChange({ ...style, color: undefined })}
			>
				{t(m.match_digits)}
			</Button>
		</div>
	</Popover.Content>
</Popover.Root>
