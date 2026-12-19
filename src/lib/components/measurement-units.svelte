<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import type { MeasurementUnit } from '#lib/bulkdoku/types.js';

	const { t } = getLanguage();

	let {
		value,
		onChange
	}: {
		value: MeasurementUnit;
		onChange: (unit: MeasurementUnit) => void;
	} = $props();
	const units = ['mm', 'in'] as const;
</script>

<ToggleGroup.Root
	type="single"
	spacing={1}
	aria-label={t(m.measurement_units)}
	class="h-10 w-fit rounded-md bg-input/50 p-1"
	bind:value={
		() => value,
		(unit: string) => {
			if (unit === 'mm' || unit === 'in') onChange(unit);
		}
	}
>
	{#each units as unit (unit)}
		<ToggleGroup.Item
			value={unit}
			aria-label={unit === 'mm' ? t(m.millimeters) : t(m.inches)}
			class="h-full min-w-11 rounded-sm px-2 font-normal text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
		>
			{unit}
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
