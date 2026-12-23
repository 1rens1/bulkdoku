<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';
	import unitedStates from '@iconify-icons/circle-flags/us';

	let {
		label,
		value,
		options,
		triggerLabel,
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
		triggerLabel?: string;
		disabled?: boolean;
		portal?: boolean;
		onChange: (value: string) => void;
	} = $props();
	const id = $props.id();
</script>

<Field.Field class="max-w-full min-w-0 gap-1.5">
	<Field.Label for={id}>{label}</Field.Label>
	<Select.Root type="single" {value} items={[...options]} {disabled} onValueChange={onChange}>
		<Select.Trigger
			{id}
			class="w-full max-w-full min-w-0 text-left data-[size=default]:h-11.5 not-md:data-[size=default]:h-12"
		>
			{@const selected = options.find((option) => option.value === value)}
			<span class="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
				{#if selected?.icon}<Icon
						icon={selected.icon}
						class="size-4 shrink-0"
						aria-hidden="true"
					/>{/if}
				<span class="min-w-0 flex-1 truncate">{triggerLabel ?? selected?.label ?? label}</span>
			</span>
		</Select.Trigger>
		<Select.Content portalProps={{ disabled: !portal }}>
			{#each options as option (option.value)}
				<Select.Item value={option.value} label={option.label} disabled={option.disabled}>
					{#if option.icon}<Icon
							icon={option.icon}
							class="size-4 shrink-0"
							aria-hidden="true"
						/>{/if}
					{option.label}
				</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>
</Field.Field>
