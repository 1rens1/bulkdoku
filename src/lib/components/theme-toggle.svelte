<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { mode, setMode, userPrefersMode } from 'mode-watcher';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	const { t } = getLanguage();

	type Mode = 'light' | 'dark' | 'system';

	const modes = [
		{ value: 'light', label: m.light, icon: SunIcon },
		{ value: 'dark', label: m.dark, icon: MoonIcon },
		{ value: 'system', label: m.system, icon: MonitorIcon }
	] as const;

	const current = $derived(userPrefersMode.current);
	const activeMode = $derived(
		userPrefersMode.current === 'system' ? mode.current : userPrefersMode.current
	);
</script>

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
							aria-label={t(m.change_theme)}
						>
							{#if activeMode === 'dark'}
								<MoonIcon class="size-4" />
							{:else}
								<SunIcon class="size-4" />
							{/if}
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
			{/snippet}
		</Tooltip.Trigger>
		<DropdownMenu.Content align="center" class="min-w-40">
			<DropdownMenu.RadioGroup value={current} onValueChange={(value) => setMode(value as Mode)}>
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
