<script lang="ts">
	import Info from '@lucide/svelte/icons/info';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { scale, slide } from 'svelte/transition';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import * as m from '#lib/i18n/generated/messages.js';

	let {
		value,
		limits,
		disabled,
		onChange
	}: {
		value: number;
		limits: { auto: number; manual: number };
		disabled: boolean;
		onChange: (value: number) => void;
	} = $props();

	const { t } = getLanguage();
	let aboveAuto = $derived(value > limits.auto);
</script>

<Field.Field class="mt-4 gap-2">
	<div class="flex items-center gap-1.5">
		<Field.Label for="generation-workers">{t(m.generation_workers)}</Field.Label>
		<Popover.Root>
			<Popover.Trigger
				type="button"
				class="inline-flex size-6 items-center justify-center rounded text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				aria-label={t(m.generation_workers_info_label)}
			>
				<Info class="size-4" aria-hidden="true" />
			</Popover.Trigger>
			<Popover.Content align="start" class="max-w-[calc(100vw-2rem)] text-sm">
				<p>{t(m.generation_workers_info)}</p>
			</Popover.Content>
		</Popover.Root>
	</div>
	<select
		id="generation-workers"
		class="h-11.5 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums not-md:h-12 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
		{disabled}
		{value}
		aria-describedby={aboveAuto ? 'generation-workers-warning' : undefined}
		onchange={(event) => onChange(Number(event.currentTarget.value))}
	>
		<option value={0}>{t(m.generation_workers_auto, { count: limits.auto })}</option>
		{#each Array.from({ length: limits.manual }, (_, index) => index + 1) as count (count)}
			<option value={count}>{count}</option>
		{/each}
	</select>
	<div aria-live="polite" class="-mt-2">
		{#if aboveAuto}
			<div class="mt-2 overflow-hidden" transition:slide={{ duration: 200 }}>
				<div
					id="generation-workers-warning"
					class="flex origin-top items-start gap-2 text-xs leading-tight text-amber-700 dark:text-amber-400"
					transition:scale={{ duration: 180, start: 0.96 }}
				>
					<TriangleAlert class="mt-px size-3.5 shrink-0" aria-hidden="true" />
					<p>{t(m.generation_workers_warning, { count: limits.auto })}</p>
				</div>
			</div>
		{/if}
	</div>
</Field.Field>
