<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { baseLocale, locales, type Locale } from '#lib/i18n/generated/runtime.js';
	import brazil from '@iconify-icons/circle-flags/br';
	import germany from '@iconify-icons/circle-flags/de';
	import spain from '@iconify-icons/circle-flags/es';
	import france from '@iconify-icons/circle-flags/fr';
	import indonesia from '@iconify-icons/circle-flags/id';
	import japan from '@iconify-icons/circle-flags/jp';
	import unitedStates from '@iconify-icons/circle-flags/us';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';
	import Languages from '@lucide/svelte/icons/languages';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getLanguage, languages } from '#lib/i18n/locale.svelte.js';

	const language = getLanguage();
	const { t } = language;
	let menuOpen = $state(false);
	let menuLocales = $state.raw<readonly Locale[]>(locales);

	function rankLanguages(open: boolean) {
		if (!open) return;

		const preferences = navigator.languages.length ? navigator.languages : [navigator.language];
		for (const preference of preferences) {
			const tag = preference.toLowerCase();
			const primary = tag.split('-')[0];
			const match =
				locales.find((locale) => locale.toLowerCase() === tag) ??
				locales.find((locale) => locale.toLowerCase() === primary) ??
				locales.find((locale) => locale.toLowerCase().split('-')[0] === primary);
			if (!match) continue;
			menuLocales =
				match === baseLocale
					? locales
					: [
							baseLocale,
							match,
							...locales.filter((locale) => locale !== baseLocale && locale !== match)
						];
			return;
		}
		menuLocales = locales;
	}

	const flags = {
		en: unitedStates,
		id: indonesia,
		es: spain,
		'pt-BR': brazil,
		fr: france,
		de: germany,
		ja: japan
	} satisfies Record<Locale, typeof unitedStates>;
</script>

<Tooltip.Root disabled={menuOpen}>
	<DropdownMenu.Root bind:open={menuOpen} onOpenChange={rankLanguages}>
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
				{#each menuLocales as code (code)}
					<DropdownMenu.RadioItem value={code} closeOnSelect>
						<Icon icon={flags[code]} class="size-4 shrink-0" aria-hidden="true" />
						<span lang={code}>{languages[code]}</span>
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	{#if !menuOpen}<Tooltip.Content>{t(m.change_language)}</Tooltip.Content>{/if}
</Tooltip.Root>
