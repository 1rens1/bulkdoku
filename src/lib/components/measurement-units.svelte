<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import type { MeasurementUnit } from '#lib/bulkdoku/types.js';

	let {
		value,
		onChange
	}: {
		value: MeasurementUnit;
		onChange: (unit: MeasurementUnit) => void;
	} = $props();
	const units = ['mm', 'in'] as const;
</script>

<div
	class="flex h-10 w-fit gap-0.5 rounded-md bg-muted p-0.5"
	role="group"
	aria-label="Measurement units"
>
	{#each units as unit (unit)}
		<Button
			type="button"
			variant={value === unit ? 'secondary' : 'ghost'}
			size="sm"
			aria-label={unit === 'mm' ? 'Millimeters' : 'Inches'}
			aria-pressed={value === unit}
			class="h-full min-w-12 px-3"
			onclick={() => onChange(unit)}
		>
			{unit}
		</Button>
	{/each}
</div>
