<script lang="ts">
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import Info from '@lucide/svelte/icons/info';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import github from '@iconify-icons/mdi/github';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import LanguageToggle from './language-toggle.svelte';
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';

	const { t } = getLanguage();

	let {
		includeTheme = false,
		triggerClass,
		onAbout
	}: { includeTheme?: boolean; triggerClass?: string; onAbout?: () => void } = $props();
</script>

<Drawer.Root direction="bottom">
	<Drawer.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				variant="ghost"
				size="icon-sm"
				class={triggerClass}
				aria-label={t(m.more_actions)}
			>
				<EllipsisVertical class="size-4" aria-hidden="true" />
			</Button>
		{/snippet}
	</Drawer.Trigger>
	<Drawer.Content class="gap-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
		<Drawer.Title class="sr-only">{t(m.more_actions)}</Drawer.Title>
		<div class="grid gap-1">
			<div class="border-b border-border pb-3">
				<LanguageToggle drawerRows />
			</div>
			{#if includeTheme}
				<div class="border-b border-border py-3">
					<ThemeToggle drawerRows />
				</div>
			{/if}
			<a
				href="https://github.com/1rens1/bulkdoku"
				target="_blank"
				aria-label={t(m.github_repository_new_tab)}
				rel="noreferrer"
				class="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium hover:bg-accent"
			>
				<Icon icon={github} class="size-4" aria-hidden="true" />
				<span class="flex-1">{t(m.github_repository)}</span>
				<ArrowUpRight class="size-4" aria-hidden="true" />
			</a>
			{#if onAbout}
				<button
					type="button"
					onclick={onAbout}
					class="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium hover:bg-accent"
				>
					<Info class="size-4" aria-hidden="true" />
					<span>{t(m.about)}</span>
				</button>
			{/if}
		</div>
	</Drawer.Content>
</Drawer.Root>
