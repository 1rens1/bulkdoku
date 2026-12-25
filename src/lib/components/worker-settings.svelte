<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Info from '@lucide/svelte/icons/info';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { Combobox, LinkPreview } from 'bits-ui';
	import { scale, slide } from 'svelte/transition';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import * as m from '#lib/i18n/generated/messages.js';
	import type { getWorkerLimits } from '#lib/sudoku/worker-limits.js';

	let {
		value,
		limits,
		disabled,
		onChange
	}: {
		value: number;
		limits: ReturnType<typeof getWorkerLimits>;
		disabled: boolean;
		onChange: (value: number) => void;
	} = $props();

	const { t } = getLanguage();
	let workerInput = $state<HTMLInputElement | null>(null);
	let draft = $state<string | null>(null);
	let open = $state(false);
	let infoOpen = $state(false);
	let autoLabel = $derived(t(m.generation_workers_auto, { count: limits.auto }));
	let items = $derived([
		{ value: '0', label: autoLabel },
		...Array.from({ length: limits.manual }, (_, index) => ({
			value: String(index + 1),
			label: String(index + 1)
		}))
	]);
	let suggestions = $derived.by(() => {
		const query = draft?.trim().toLowerCase();
		return query ? items.filter(({ label }) => label.toLowerCase().startsWith(query)) : items;
	});
	let aboveAuto = $derived(value > limits.auto);

	function commitInput(input: HTMLInputElement) {
		open = false;
		if (draft === null) return;
		const typed = input.value.trim();
		const next = /^\d+$/.test(typed)
			? Math.min(limits.manual, Number(typed))
			: typed === ''
				? 0
				: value;
		draft = null;
		onChange(next);
		input.value = next === 0 ? '' : String(next);
	}
</script>

<Field.Field class="mt-4 gap-1.5">
	<div class="flex min-h-7 items-center justify-between gap-2">
		<Field.Label for="generation-workers">{t(m.generation_workers)}</Field.Label>
		<LinkPreview.Root bind:open={infoOpen} openDelay={150}>
			<LinkPreview.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon-sm"
						class="size-7"
						aria-label={t(m.generation_workers_info_label)}
						aria-describedby={infoOpen ? 'worker-settings-info' : undefined}
						onclick={() => (infoOpen = true)}
					>
						<Info class="size-4" aria-hidden="true" />
					</Button>
				{/snippet}
			</LinkPreview.Trigger>
			<LinkPreview.Portal>
				<LinkPreview.Content
					id="worker-settings-info"
					align="end"
					sideOffset={4}
					collisionPadding={16}
					class="z-50 grid w-72 max-w-[calc(100vw-2rem)] origin-(--bits-link-preview-content-transform-origin) gap-2 rounded-xl bg-popover p-4 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/5 duration-150 dark:ring-foreground/10 motion-safe:data-open:animate-in motion-safe:data-open:fade-in-0 motion-safe:data-open:zoom-in-95 motion-safe:data-closed:animate-out motion-safe:data-closed:fade-out-0 motion-safe:data-closed:zoom-out-95"
				>
					<p>{t(m.generation_workers_info)}</p>
					<p>{t(m.generation_workers_cores, { count: limits.reportedCores?.toString() ?? '—' })}</p>
					<p>{t(m.generation_workers_auto_info, { count: limits.auto })}</p>
					<p>{t(m.generation_workers_manual_info, { count: limits.manual })}</p>
				</LinkPreview.Content>
			</LinkPreview.Portal>
		</LinkPreview.Root>
	</div>

	<Combobox.Root
		type="single"
		{disabled}
		{items}
		bind:open
		allowDeselect={false}
		value={value === 0 ? '' : String(value)}
		inputValue={draft ?? (value === 0 ? '' : String(value))}
		onValueChange={(selected) => {
			draft = null;
			onChange(Number(selected));
			if (selected === '0') workerInput?.blur();
		}}
	>
		<InputGroup.Root id="generation-workers-field" class="h-11.5 rounded-md not-md:h-12">
			<Combobox.Input
				bind:ref={workerInput}
				id="generation-workers"
				inputmode="numeric"
				placeholder={autoLabel}
				autocomplete="off"
				aria-describedby={aboveAuto ? 'generation-workers-warning' : undefined}
				onfocus={(event) => event.currentTarget.select()}
				oninput={(event) => {
					draft = event.currentTarget.value;
					open = true;
				}}
				onkeydown={(event) => {
					if (event.key === 'Enter' && !event.isComposing && suggestions.length === 0) {
						event.preventDefault();
						commitInput(event.currentTarget);
					}
				}}
				onblur={(event) => commitInput(event.currentTarget)}
			>
				{#snippet child({ props })}
					<InputGroup.Input
						{...props}
						value={draft ?? (value === 0 ? '' : String(value))}
						type="text"
						class="min-w-0 tabular-nums"
					/>
				{/snippet}
			</Combobox.Input>
			<Combobox.Trigger>
				{#snippet child({ props })}
					<InputGroup.Button
						{...props}
						size="icon-sm"
						class="h-auto w-11 self-stretch rounded-none rounded-r-md"
						aria-label={t(m.generation_workers)}
					>
						<ChevronDown class="size-4" aria-hidden="true" />
					</InputGroup.Button>
				{/snippet}
			</Combobox.Trigger>
		</InputGroup.Root>
		{#if suggestions.length}
			<Combobox.Portal>
				<Combobox.Content
					sideOffset={4}
					customAnchor="#generation-workers-field"
					class="z-50 max-h-60 w-(--bits-combobox-anchor-width) min-w-36 overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/5 dark:ring-foreground/10"
				>
					{#each suggestions as item (item.value)}
						<Combobox.Item
							value={item.value}
							label={item.label}
							class="flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
						>
							{#snippet children({ selected })}
								{item.label}
								{#if selected}<Check class="size-4" aria-hidden="true" />{/if}
							{/snippet}
						</Combobox.Item>
					{/each}
				</Combobox.Content>
			</Combobox.Portal>
		{/if}
	</Combobox.Root>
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
