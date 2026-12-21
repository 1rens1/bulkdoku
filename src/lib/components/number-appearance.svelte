<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import { DEFAULT_NUMBER_APPEARANCE } from '#lib/bulkdoku/page-settings.js';
	import type { NumberAppearance } from '#lib/bulkdoku/types.js';
	import PageDetailConfig from './page-detail-config.svelte';
	import PageDetailColor from './page-detail-color.svelte';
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

<PageDetailConfig label={t(m.label_style, { label })}>
	<PageSelect
		label={t(m.font)}
		value={style.font}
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
		options={positions}
		onChange={(value: string) => {
			const position = positions.find((option) => option.value === value);
			if (position) onChange({ ...style, edge: position.edge, align: position.align });
		}}
	/>
	<PageDetailColor
		label={t(m.color)}
		color={style.color}
		fallback={digitColor}
		onChange={(color: string | undefined) => onChange({ ...style, color })}
	/>
</PageDetailConfig>
