<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';
	import unitedStates from '@iconify-icons/circle-flags/us';

	let {
		label,
		value,
		options,
		disabled = false,
		portal = true,
		onChange
	}: {
		label: string;
		value: string;
		options: readonly {
			value: string;
			label: string;
			disabled?: boolean;
			icon?: typeof unitedStates;
		}[];
		disabled?: boolean;
		portal?: boolean;
		onChange: (value: string) => void;
	} = $props();
	const id = $props.id();
</script>

<Field.Field class="gap-1.5">
	<Field.Label for={id}>{label}</Field.Label>
	<Select.Root type="single" {value} items={[...options]} {disabled} onValueChange={onChange}>
		<Select.Trigger {id} class="w-full data-[size=default]:h-11.5 not-md:data-[size=default]:h-12">
			{@const selected = options.find((option) => option.value === value)}
			{#if selected?.icon}<Icon
					icon={selected.icon}
					class="size-4 shrink-0"
					aria-hidden="true"
				/>{/if}
			<span class="truncate">{selected?.label ?? label}</span>
		</Select.Trigger>
		<Select.Content portalProps={{ disabled: !portal }}>
			{#each options as option (option.value)}
				<Select.Item value={option.value} label={option.label} disabled={option.disabled}>
					{option.label}
				</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>
</Field.Field>
