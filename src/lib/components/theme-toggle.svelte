<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { slide } from 'svelte/transition';
	import { userPrefersMode } from 'mode-watcher';
	import { setModeWithTransition } from '#lib/mode-transition.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	const { t } = getLanguage();
	let { drawerRows = false, triggerClass }: { drawerRows?: boolean; triggerClass?: string } =
		$props();

	type Mode = 'light' | 'dark' | 'system';

	const modes = [
		{ value: 'light', label: m.light, icon: SunIcon },
		{ value: 'dark', label: m.dark, icon: MoonIcon },
		{ value: 'system', label: m.system, icon: MonitorIcon }
	] as const;

	const current = $derived(userPrefersMode.current);
	const selectedMode = $derived(modes.find((mode) => mode.value === current) ?? modes[0]);
	let drawerExpanded = $state(false);

	function changeMode(mode: Mode) {
		setModeWithTransition(mode);
	}
</script>

{#if drawerRows}
	<div class="grid gap-1">
		<button
			type="button"
			class="flex min-h-11 items-center gap-3 rounded-md px-3 text-left text-sm hover:bg-accent"
			aria-expanded={drawerExpanded}
			aria-controls="drawer-theme-options"
			onclick={() => (drawerExpanded = !drawerExpanded)}
		>
			<selectedMode.icon class="size-4 shrink-0" aria-hidden="true" />
			<span class="flex-1">{t(m.change_theme)}</span>
			{#if !drawerExpanded}<span>{t(selectedMode.label)}</span>{/if}
			<ChevronDown class={['size-4 transition-transform', drawerExpanded && 'rotate-180']} />
		</button>
		{#if drawerExpanded}
			<div transition:slide={{ duration: 180 }}>
				<RadioGroup.Root
					id="drawer-theme-options"
					value={current}
					onValueChange={(value) => changeMode(value as Mode)}
					class="gap-1"
				>
					{#each modes as { value, label, icon: Icon } (value)}
						<Field.Field
							orientation="horizontal"
							class="min-h-11 items-center gap-3 rounded-md px-3 transition-colors hover:bg-accent/50 active:bg-accent"
						>
							<Icon class="size-4 shrink-0" aria-hidden="true" />
							<Field.Label
								for="drawer-theme-{value}"
								class="flex min-h-11 flex-1 items-center font-normal"
							>
								{t(label)}
							</Field.Label>
							<RadioGroup.Item id="drawer-theme-{value}" {value} class="size-5" />
						</Field.Field>
					{/each}
				</RadioGroup.Root>
			</div>
		{/if}
	</div>
{:else}
	<Tooltip.Root>
		<DropdownMenu.Root>
			<Tooltip.Trigger>
				{#snippet child({ props: tooltipProps })}
					<DropdownMenu.Trigger>
						{#snippet child({ props: dropdownProps })}
							<Button
								{...tooltipProps}
								{...dropdownProps}
								variant="ghost"
								size="icon-sm"
								class={triggerClass}
								aria-label={t(m.change_theme)}
							>
								<SunIcon class="size-4 dark:hidden" />
								<MoonIcon class="hidden size-4 dark:block" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
				{/snippet}
			</Tooltip.Trigger>
			<DropdownMenu.Content align="center" class="min-w-40">
				<DropdownMenu.RadioGroup
					value={current}
					onValueChange={(value) => changeMode(value as Mode)}
				>
					{#each modes as { value, label, icon: Icon } (value)}
						<DropdownMenu.RadioItem {value} closeOnSelect>
							<Icon class="size-4" />
							{t(label)}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		<Tooltip.Content>{t(m.change_theme)}</Tooltip.Content>
	</Tooltip.Root>
{/if}
