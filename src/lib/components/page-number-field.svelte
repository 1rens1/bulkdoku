<script lang="ts">
	import { formatDimension } from '#lib/bulkdoku/paper-sizes.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import type { Snippet } from 'svelte';

	const { t } = getLanguage();

	let {
		label,
		labelPrefix,
		value,
		fallback,
		unit,
		min = 0,
		max,
		debounce,
		automatic = false,
		required = false,
		error,
		hideLabel = false,
		trailing,
		onChange
	}: {
		label: string;
		labelPrefix?: Snippet;
		value?: number;
		fallback: number;
		unit?: 'mm' | 'in' | 'pt' | '%';
		min?: number;
		max: number;
		debounce?: number;
		automatic?: boolean;
		required?: boolean;
		error?: string;
		hideLabel?: boolean;
		trailing?: Snippet;
		onChange: (value: number | undefined) => void;
	} = $props();
	const id = $props.id();
	let input = $state<HTMLInputElement | null>(null);
	let debounceTimer: ReturnType<typeof setTimeout> | undefined;
	const displayed = $derived(value === undefined ? '' : format(value));

	function format(amount: number): string {
		return unit === 'in' || unit === 'mm'
			? formatDimension(amount, unit)
			: unit === 'pt'
				? String(Number(amount.toFixed(2)))
				: String(amount);
	}

	function commit(element: HTMLInputElement) {
		clearTimeout(debounceTimer);
		debounceTimer = undefined;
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

	function scheduleCommit(element: HTMLInputElement) {
		if (!debounce) return;
		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => commit(element), debounce);
	}

	function toggleAutomatic() {
		if (value !== undefined) {
			onChange(undefined);
			return;
		}
		const factor = unit === 'in' ? 10000 / 25.4 : unit === 'mm' || unit === 'pt' ? 100 : 1;
		const manual =
			unit === 'pt' ? Number(format(fallback)) : Math.floor((fallback + 1e-8) * factor) / factor;
		onChange(Math.min(max, Math.max(min, manual)));
		input?.focus();
	}
</script>

<Field.Field class="gap-1.5">
	{#if !hideLabel}<div class={['flex items-center justify-between gap-2', automatic && 'min-h-7']}>
			<Field.Label for={id} class="gap-0.5">
				{#if labelPrefix}{@render labelPrefix()}{/if}
				{label}
			</Field.Label>
			{#if automatic}
				<Button
					size="sm"
					class="h-7 px-2"
					variant={value === undefined ? 'secondary' : 'ghost'}
					aria-pressed={value === undefined}
					aria-label={t(m.automatic_label, { label: label.toLowerCase() })}
					onclick={toggleAutomatic}
				>
					{t(m.auto)}
				</Button>
			{/if}
		</div>{/if}
	<InputGroup.Root class="h-11.5 rounded-md not-md:h-12">
		<InputGroup.Input
			bind:ref={input}
			{id}
			aria-label={hideLabel ? label : undefined}
			type="number"
			inputmode={unit ? 'decimal' : 'numeric'}
			step={unit ? 'any' : 1}
			value={displayed}
			placeholder={format(fallback)}
			oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
				scheduleCommit(event.currentTarget)}
			onchange={(event: Event & { currentTarget: HTMLInputElement }) => commit(event.currentTarget)}
			aria-invalid={error ? true : undefined}
			aria-describedby={error ? id + '-error' : undefined}
			class="min-w-0 [appearance:textfield] tabular-nums placeholder:text-muted-foreground [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
		/>
		{#if unit}
			<InputGroup.Addon align="inline-end" class="px-2 text-xs">{unit}</InputGroup.Addon>
		{/if}
		{#if trailing}
			<InputGroup.Addon align="inline-end" class="px-2 py-0">{@render trailing()}</InputGroup.Addon>
		{/if}
	</InputGroup.Root>
	{#if error}<Field.Error id={id + '-error'}>{error}</Field.Error>{/if}
</Field.Field>
