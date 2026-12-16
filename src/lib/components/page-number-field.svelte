<script lang="ts">
	import { formatDimension } from '#lib/bulkdoku/paper-sizes.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';

	let {
		label,
		value,
		fallback,
		unit,
		min = 0,
		max,
		automatic = false,
		required = false,
		error,
		onChange
	}: {
		label: string;
		value?: number;
		fallback: number;
		unit?: 'mm' | 'in' | 'pt';
		min?: number;
		max: number;
		automatic?: boolean;
		required?: boolean;
		error?: string;
		onChange: (value: number | undefined) => void;
	} = $props();
	const id = $props.id();
	let input = $state<HTMLInputElement | null>(null);
	const displayed = $derived(value === undefined ? '' : format(value));

	function format(amount: number): string {
		return unit === 'in' || unit === 'mm' ? formatDimension(amount, unit) : String(amount);
	}

	function commit(element: HTMLInputElement) {
		const raw = element.valueAsNumber;
		const number = unit === 'in' ? raw * 25.4 : raw;
		const next = Number.isFinite(number)
			? Math.min(max, Math.max(min, unit ? number : Math.round(number)))
			: required
				? fallback
				: undefined;
		// Preserve canonical precision if the user leaves the displayed value alone.
		if (element.value !== displayed) onChange(next);
		element.value = next === undefined ? '' : format(next);
	}

	function toggleAutomatic() {
		if (value !== undefined) {
			onChange(undefined);
			return;
		}
		const factor = unit === 'in' ? 10000 / 25.4 : unit === 'mm' ? 100 : 1;
		onChange(Math.max(min, Math.floor((fallback + 1e-8) * factor) / factor));
		input?.focus();
	}
</script>

<Field.Field class="gap-1.5">
	<Field.Label for={id}>{label}</Field.Label>
	<InputGroup.Root class="min-h-10">
		<InputGroup.Input
			bind:ref={input}
			{id}
			type="number"
			inputmode={unit ? 'decimal' : 'numeric'}
			step={unit ? 'any' : 1}
			value={displayed}
			placeholder={format(fallback)}
			onchange={(event: Event & { currentTarget: HTMLInputElement }) => commit(event.currentTarget)}
			aria-invalid={error ? true : undefined}
			aria-describedby={error ? id + '-error' : undefined}
			class="min-w-0 tabular-nums placeholder:text-muted-foreground"
		/>
		{#if unit}
			<InputGroup.Addon align="inline-end" class="px-2 text-xs">{unit}</InputGroup.Addon>
		{/if}
		{#if automatic}
			<InputGroup.Button
				class="mr-1.5 shrink-0 px-2 whitespace-nowrap"
				variant="secondary"
				aria-pressed={value === undefined}
				aria-label={value === undefined
					? 'Set ' + label.toLowerCase() + ' manually'
					: 'Use automatic ' + label.toLowerCase()}
				onclick={toggleAutomatic}
			>
				{value === undefined ? 'Auto' : 'Use Auto'}
			</InputGroup.Button>
		{/if}
	</InputGroup.Root>
	{#if error}<Field.Error id={id + '-error'}>{error}</Field.Error>{/if}
</Field.Field>
