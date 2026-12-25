<script lang="ts">
	import './layout.css';
	import { baseLocale, isLocale, locales, type Locale } from '#lib/i18n/generated/runtime.js';
	import * as m from '#lib/i18n/generated/messages.js';
	import { localePath } from '#lib/i18n/routing.js';
	import { site } from '#lib/config/site.js';
	import { provideLanguage } from '#lib/i18n/locale.svelte.js';
	import { ModeWatcher } from 'mode-watcher';
	import { version } from '$app/env';
	import { page } from '$app/state';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import Seo from '#lib/components/seo/seo.svelte';
	import { webApplicationJsonLd } from '#lib/seo.js';
	import type { LayoutProps } from './$types';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Kbd from '#lib/components/ui/kbd/index.js';
	import { mode, systemPrefersMode, userPrefersMode } from 'mode-watcher';
	import { onMount } from 'svelte';
	import { setModeWithTransition, startModeViewTransition } from '#lib/mode-transition.js';
	import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Command, Option } from '@lucide/svelte';
	import Search from '@lucide/svelte/icons/search';
	import { Input } from '#lib/components/ui/input/index.js';
	import { restackOverlays } from '#lib/overlay-stack.js';

	let { children }: LayoutProps = $props();

	const isPrivacyPolicy = $derived(page.route.id === '/privacy');
	let policyLocale = $state<Locale>(baseLocale);
	$effect(() => {
		const requested = isPrivacyPolicy ? page.url.searchParams.get('lang') : null;
		policyLocale = isLocale(requested) ? requested : baseLocale;
	});
	const language = provideLanguage(() =>
		isPrivacyPolicy ? policyLocale : (page.params.language ?? baseLocale)
	);
	const { t } = language;
	let isMac = $state(
		typeof document !== 'undefined' && document.documentElement.dataset.platformMac === 'true'
	);
	let shortcutsOpen = $state(false);
	let debugShortcutEnabled = $state(false);
	let shortcutSearch = $state('');
	let shortcutDialog = $state<HTMLElement | null>(null);
	let unfilteredDialogHeight = $state(0);
	const shortcutDialogTop = $derived(
		shortcutSearch.trim() && unfilteredDialogHeight
			? `max(1rem, calc(50dvh - ${unfilteredDialogHeight / 2}px))`
			: null
	);

	const shortcutGroups = [
		{
			id: 'creation',
			category: () => t(m.shortcuts_creation_export),
			shortcuts: [
				{ label: () => t(m.shortcut_generate_book), alternatives: [['primary', 'Enter']] },
				{ label: () => t(m.shortcut_download_output), alternatives: [['primary', 'S']] },
				{ label: () => t(m.shortcut_cancel_generation), alternatives: [['Escape']] }
			]
		},
		{
			id: 'preview',
			category: () => t(m.shortcuts_preview),
			shortcuts: [
				{ label: () => t(m.shortcut_previous_page), alternatives: [['ArrowLeft'], ['Page Up']] },
				{ label: () => t(m.shortcut_next_page), alternatives: [['ArrowRight'], ['Page Down']] },
				{ label: () => t(m.shortcut_first_last_page), alternatives: [['Home'], ['End']] },
				{ label: () => t(m.shortcut_zoom_in_out), alternatives: [['+'], ['='], ['−']] },
				{ label: () => t(m.shortcut_reset_zoom), alternatives: [['0']] },
				{
					label: () => t(m.shortcut_pan_zoomed),
					alternatives: [['Arrow keys']]
				}
			]
		},
		{
			id: 'profiles',
			category: () => t(m.shortcuts_profiles_appearance),
			shortcuts: [
				{
					label: () => t(m.shortcut_reorder_profile),
					alternatives: [
						['Alt', 'ArrowUp'],
						['Alt', 'ArrowDown']
					]
				},
				{ label: () => t(m.shortcut_toggle_theme), alternatives: [['primary', 'Alt', 'M']] }
			]
		},
		{
			id: 'help',
			category: () => t(m.shortcuts_help),
			shortcuts: [{ label: () => t(m.shortcut_show_shortcuts), alternatives: [['primary', '/']] }]
		},
		{
			id: 'developer',
			category: () => t(m.shortcuts_developer),
			shortcuts: [
				{
					label: () => t(m.shortcut_open_debug_menu),
					alternatives: [['Ctrl', 'Shift', 'Alt', '/']],
					debugOnly: true
				}
			]
		}
	];
	const filteredShortcutGroups = $derived(
		shortcutGroups
			.map((group) => ({
				...group,
				shortcuts: group.shortcuts.filter(
					(shortcut) =>
						(!('debugOnly' in shortcut) || debugShortcutEnabled) &&
						`${group.category()} ${shortcut.label()} ${shortcut.alternatives.flat().join(' ')} ${shortcut.alternatives.map((keys) => keys.map(displayShortcutKey).join(' ')).join(' / ')}`
							.toLocaleLowerCase()
							.includes(
								shortcutSearch
									.trim()
									.toLocaleLowerCase()
									.replace(/(?<=\S)\s*\+\s*(?=\S)/g, ' ')
							)
				)
			}))
			.filter((group) => group.shortcuts.length > 0)
	);
	const shortcutColumns = $derived.by(() => {
		const groups = filteredShortcutGroups;
		if (groups.length < 2) return [groups];

		// Place taller categories first so they have room to fill a column on their own.
		const rankedGroups = groups
			.map((group, index) => {
				// The arrow pad renders on two lines.
				const hasArrowPad = group.shortcuts.some((shortcut) =>
					shortcut.alternatives.some((keys) => keys.includes('Arrow keys'))
				);
				return { index, weight: group.shortcuts.length + 1 + (hasArrowPad ? 1 : 0) };
			})
			.sort((a, b) => b.weight - a.weight);
		const columnWeights = [0, 0];
		const assignments: number[] = [];

		for (const { index, weight } of rankedGroups) {
			const column = columnWeights[0] <= columnWeights[1] ? 0 : 1;
			assignments[index] = column;
			columnWeights[column] += weight;
		}

		// Keep the first matching category on the left and retain the order within each column.
		const leftColumn = assignments[0];
		return [
			groups.filter((_, index) => assignments[index] === leftColumn),
			groups.filter((_, index) => assignments[index] !== leftColumn)
		];
	});
	onMount(() => {
		const stackOverlayLayers = (records: MutationRecord[] = []) => {
			const openedIds = records
				.filter(
					(record) =>
						record.type === 'attributes' &&
						record.attributeName === 'data-state' &&
						record.oldValue !== 'open' &&
						(record.target as HTMLElement).dataset.state === 'open' &&
						(record.target as HTMLElement).dataset.slot?.endsWith('content')
				)
				.map((record) => (record.target as HTMLElement).dataset.overlayStackId)
				.filter((id): id is string => Boolean(id));
			restackOverlays(openedIds);
		};
		const overlayLayerObserver = new MutationObserver(stackOverlayLayers);
		overlayLayerObserver.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['data-state'],
			attributeOldValue: true
		});
		stackOverlayLayers();

		const query = window.matchMedia('(prefers-color-scheme: light)');
		const handleSystemModeChange = () => {
			if (userPrefersMode.current !== 'system') return;
			const nextMode = query.matches ? 'light' : 'dark';
			if (nextMode === mode.current) return;
			startModeViewTransition(() => systemPrefersMode.query(), nextMode);
		};
		window.addEventListener('bulkdoku-debug-enabled', handleDebugShortcutEnabled);
		query.addEventListener('change', handleSystemModeChange);
		return () => {
			window.removeEventListener('bulkdoku-debug-enabled', handleDebugShortcutEnabled);
			query.removeEventListener('change', handleSystemModeChange);
			overlayLayerObserver.disconnect();
		};
	});

	function handleDebugShortcutEnabled() {
		debugShortcutEnabled = true;
	}

	function displayShortcutKey(key: string): string {
		if (key === 'primary') return isMac ? 'Command' : 'Ctrl';
		if (key === 'Alt' && isMac) return 'Option';
		if (key === 'Arrow keys') return 'Arrow keys Up arrow Left arrow Down arrow Right arrow';
		if (key.startsWith('Arrow')) return `${key.slice(5)} arrow`;
		return key;
	}

	function shortcutIconHighlight(name: string, group?: string): string {
		const query = shortcutSearch.trim().toLocaleLowerCase();
		const names = [name, group].map((label) => label?.toLocaleLowerCase());
		const matches = query
			.split(/\s*\+\s*/)
			.some((part) => part && names.some((label) => label?.includes(part)));
		return matches ? 'rounded-xs bg-primary/25 text-foreground' : '';
	}

	function commonShortcutPrefix(alternatives: string[][]): string[] {
		const [first = []] = alternatives;
		let prefixLength = 0;
		while (
			prefixLength < first.length &&
			alternatives.every((alternative) => alternative[prefixLength] === first[prefixLength])
		)
			prefixLength++;
		return first.slice(0, prefixLength);
	}

	function handleGlobalKeydown(event: KeyboardEvent) {
		if (event.repeat) return;
		if (
			event.code === 'Slash' &&
			!event.shiftKey &&
			!event.altKey &&
			(isMac ? event.metaKey : event.ctrlKey)
		) {
			event.preventDefault();
			event.stopPropagation();
			shortcutsOpen = !shortcutsOpen;
			if (shortcutsOpen) shortcutSearch = '';
			return;
		}
		if (
			event.target instanceof HTMLElement &&
			event.target.closest('input, textarea, select, [contenteditable="true"]')
		)
			return;
		if (event.code === 'KeyM' && event.altKey && (isMac ? event.metaKey : event.ctrlKey)) {
			event.preventDefault();
			event.stopPropagation();
			setModeWithTransition(mode.current === 'dark' ? 'light' : 'dark');
			return;
		}
	}

	$effect(() => {
		document.documentElement.lang = language.locale;
	});

	const seo = $derived({
		...page.data.seo,
		title: isPrivacyPolicy
			? `${t(m.privacy_policy)} · bulkdoku`
			: (page.data.seo?.title ?? t(m.site_title)),
		description: isPrivacyPolicy
			? t(m.privacy_policy_description)
			: (page.data.seo?.description ?? t(m.site_description)),
		path: page.url.pathname
	});
</script>

<svelte:head>
	<meta name="bulkdoku-release" content={version} />
	{#each locales as locale (locale)}
		<link rel="alternate" hreflang={locale} href={new URL(localePath(locale), site.url).href} />
	{/each}
</svelte:head>

<ModeWatcher lightClassNames={['light']} />
<Seo {...seo} jsonLd={webApplicationJsonLd(seo.description)} />

<Tooltip.Provider>
	{@render children()}
</Tooltip.Provider>
<svelte:window onkeydown={handleGlobalKeydown} />
{#snippet shortcutKey(key: string)}
	{#if key === 'Arrow keys'}
		<Kbd.Group class="grid grid-cols-3 grid-rows-2 gap-0" aria-label="Arrow keys">
			<Kbd.Root variant="3d" class="col-start-2 row-start-1" aria-label="Up arrow">
				<ArrowUp size={12} class={shortcutIconHighlight('Up arrow', 'Arrow keys')} />
			</Kbd.Root>
			<Kbd.Root variant="3d" class="col-start-1 row-start-2" aria-label="Left arrow">
				<ArrowLeft size={12} class={shortcutIconHighlight('Left arrow', 'Arrow keys')} />
			</Kbd.Root>
			<Kbd.Root variant="3d" class="col-start-2 row-start-2" aria-label="Down arrow">
				<ArrowDown size={12} class={shortcutIconHighlight('Down arrow', 'Arrow keys')} />
			</Kbd.Root>
			<Kbd.Root variant="3d" class="col-start-3 row-start-2" aria-label="Right arrow">
				<ArrowRight size={12} class={shortcutIconHighlight('Right arrow', 'Arrow keys')} />
			</Kbd.Root>
		</Kbd.Group>
	{:else}
		<Kbd.Root variant="3d">
			{#if key === 'primary' && isMac}<Command
					size={12}
					aria-label="Command"
					class={shortcutIconHighlight(displayShortcutKey(key), key)}
				/>
			{:else if key === 'Alt' && isMac}<Option
					size={12}
					aria-label="Option"
					class={shortcutIconHighlight(displayShortcutKey(key), key)}
				/>
			{:else if key === 'ArrowLeft'}<ArrowLeft
					size={12}
					aria-label="Left arrow"
					class={shortcutIconHighlight(displayShortcutKey(key), key)}
				/>
			{:else if key === 'ArrowRight'}<ArrowRight
					size={12}
					aria-label="Right arrow"
					class={shortcutIconHighlight(displayShortcutKey(key), key)}
				/>
			{:else if key === 'ArrowUp'}<ArrowUp
					size={12}
					aria-label="Up arrow"
					class={shortcutIconHighlight(displayShortcutKey(key), key)}
				/>
			{:else if key === 'ArrowDown'}<ArrowDown
					size={12}
					aria-label="Down arrow"
					class={shortcutIconHighlight(displayShortcutKey(key), key)}
				/>
			{:else}<span>{@render highlightedShortcutText(displayShortcutKey(key))}</span>{/if}
		</Kbd.Root>
	{/if}
{/snippet}
{#snippet highlightedShortcutText(label: string)}
	{@const query = shortcutSearch.trim()}
	{#if query}
		{@const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}
		{@const parts = label.split(new RegExp(`(${escapedQuery})`, 'iu'))}
		{#each parts as part, index (index)}
			{#if index % 2 === 1}
				<mark class="rounded-sm bg-primary/20 text-foreground">{part}</mark>
			{:else}{part}{/if}
		{/each}
	{:else}
		{label}
	{/if}
{/snippet}
{#snippet shortcutColumn(groups: typeof filteredShortcutGroups)}
	{#each groups as group (group.id)}
		{@const splitRows = filteredShortcutGroups.length === 1 && group.shortcuts.length >= 4}
		<section
			class={['grid content-start gap-2', splitRows && 'md:grid-cols-2 md:gap-x-8']}
			aria-label={group.category()}
		>
			<h2
				class={[
					'text-xs font-semibold tracking-wide text-muted-foreground',
					splitRows && 'md:col-span-2'
				]}
			>
				{@render highlightedShortcutText(group.category())}
			</h2>
			{#each group.shortcuts as shortcut (shortcut.label())}
				<div
					class="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1 text-sm"
				>
					<span class="whitespace-nowrap">{@render highlightedShortcutText(shortcut.label())}</span>
					<Kbd.Group class="flex-wrap justify-start gap-0.5">
						{@const sharedKeys = commonShortcutPrefix(shortcut.alternatives)}
						{#each sharedKeys as key, keyIndex (`shared-${keyIndex}`)}
							{#if keyIndex > 0}<span class="text-muted-foreground" aria-hidden="true">+</span>{/if}
							{@render shortcutKey(key)}
						{/each}
						{#each shortcut.alternatives as keys, alternativeIndex (alternativeIndex)}
							{#if alternativeIndex > 0}<span class="text-muted-foreground" aria-hidden="true">
									/
								</span>{/if}
							{#each keys.slice(sharedKeys.length) as key, keyIndex (`${alternativeIndex}-${keyIndex}`)}
								{#if (sharedKeys.length > 0 && alternativeIndex === 0) || keyIndex > 0}<span
										class="text-muted-foreground"
										aria-hidden="true"
									>
										+
									</span>{/if}
								{@render shortcutKey(key)}
							{/each}
						{/each}
					</Kbd.Group>
				</div>
			{/each}
		</section>
	{/each}
{/snippet}
<Dialog.Root bind:open={shortcutsOpen}>
	<Dialog.Content
		bind:ref={shortcutDialog}
		class={[
			'flex w-[calc(100%-2rem)] max-w-lg flex-col transition-none md:max-w-3xl',
			shortcutDialogTop && 'translate-y-0'
		]}
		style={shortcutDialogTop
			? `top: ${shortcutDialogTop}; max-height: calc(100dvh - ${shortcutDialogTop} - 1rem)`
			: 'max-height: calc(100dvh - 2rem)'}
		showCloseButton
	>
		<Dialog.Header>
			<Dialog.Title>{t(m.keyboard_shortcuts)}</Dialog.Title>
		</Dialog.Header>
		<div class="flex min-h-0 flex-col gap-4">
			<div class="relative shrink-0">
				<Search class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
				<Input
					value={shortcutSearch}
					oninput={(event: Event) => {
						if (!shortcutSearch.trim() && shortcutDialog) {
							unfilteredDialogHeight = shortcutDialog.offsetHeight;
						}
						shortcutSearch = (event.currentTarget as HTMLInputElement).value;
					}}
					placeholder={t(m.search_shortcuts)}
					aria-label={t(m.search_shortcuts)}
					class="pl-9"
				/>
			</div>
			<div
				class="grid min-h-0 grid-cols-1 gap-x-8 gap-y-5 overflow-y-auto {shortcutColumns.length ===
				2
					? 'md:grid-cols-2'
					: ''}"
			>
				{#if filteredShortcutGroups.length === 0}
					<p class="py-6 text-center text-sm text-muted-foreground">
						{t(m.no_shortcuts_found)}
					</p>
				{:else}
					{#each shortcutColumns as groups, index (index)}
						<div class="grid content-start gap-5">
							{@render shortcutColumn(groups)}
						</div>
					{/each}
				{/if}
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
<Toaster
	containerAriaLabel={t(m.notifications)}
	closeButtonAriaLabel={t(m.close)}
	richColors
	position="top-center"
/>
