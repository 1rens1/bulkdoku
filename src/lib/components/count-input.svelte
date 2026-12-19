<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';

	const { t } = getLanguage();

	let {
		id,
		label,
		value,
		max,
		disabled = false,
		onChange
	}: {
		id: string;
		label: string;
		value: number;
		max: number;
		disabled?: boolean;
		onChange: (value: number) => void;
	} = $props();

	function commit(next: number) {
		const count = Number.isFinite(next) ? Math.min(max, Math.max(1, Math.round(next))) : value;
		onChange(count);
		return count;
	}
</script>

<InputGroup.Root class={['h-11.5 rounded-md not-md:h-12', disabled && 'bg-muted']}>
	<InputGroup.Button
		size="icon-sm"
		class="h-auto w-11 self-stretch rounded-none rounded-l-md"
		aria-label={t(m.decrease_label, { label })}
		onclick={() => commit(value - 1)}
		disabled={disabled || value <= 1}
	>
		<Minus size={16} />
	</InputGroup.Button>
	<InputGroup.Input
		{id}
		type="number"
		min={1}
		{max}
		step={1}
		{value}
		onchange={(event: Event & { currentTarget: HTMLInputElement }) => {
			event.currentTarget.value = String(commit(event.currentTarget.valueAsNumber));
		}}
		{disabled}
		class="[appearance:textfield] px-1 text-center [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
	/>
	<InputGroup.Button
		size="icon-sm"
		class="h-auto w-11 self-stretch rounded-none rounded-r-md"
		aria-label={t(m.increase_label, { label })}
		onclick={() => commit(value + 1)}
		disabled={disabled || value >= max}
	>
		<Plus size={16} />
	</InputGroup.Button>
</InputGroup.Root>
