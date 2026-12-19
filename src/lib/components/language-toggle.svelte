<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import Languages from '@lucide/svelte/icons/languages';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getLanguage, languages } from '#lib/i18n/locale.svelte.js';

	const language = getLanguage();
	const { t } = language;
	let menuOpen = $state(false);
</script>

<Tooltip.Root disabled={menuOpen}>
	<DropdownMenu.Root bind:open={menuOpen}>
		<Tooltip.Trigger>
			{#snippet child({ props: tooltipProps })}
				<DropdownMenu.Trigger>
					{#snippet child({ props: dropdownProps })}
						<Button
							{...tooltipProps}
							{...dropdownProps}
							variant="ghost"
							size="icon-sm"
							aria-label={t(m.change_language)}
						>
							<Languages class="size-4" aria-hidden="true" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
			{/snippet}
		</Tooltip.Trigger>
		<DropdownMenu.Content align="end" class="min-w-40">
			<DropdownMenu.RadioGroup
				value={language.locale}
				onValueChange={(value) => language.select(value)}
			>
				{#each Object.entries(languages) as [code, name] (code)}
					<DropdownMenu.RadioItem value={code} closeOnSelect>
						<span lang={code}>{name}</span>
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	{#if !menuOpen}<Tooltip.Content>{t(m.change_language)}</Tooltip.Content>{/if}
</Tooltip.Root>
