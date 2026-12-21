<script lang="ts">
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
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

	let { includeTheme = false, triggerClass }: { includeTheme?: boolean; triggerClass?: string } =
		$props();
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
			<a
				href="https://github.com/1rens1/bulkdoku"
				target="_blank"
				aria-label={t(m.github_repository_new_tab)}
				rel="noreferrer"
				class="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium hover:bg-accent"
			>
				<Icon icon={github} class="size-4" aria-hidden="true" />
				<span class="flex-1">GitHub</span>
				<ArrowUpRight class="size-4" aria-hidden="true" />
			</a>
			<div class="border-t border-border pt-3">
				<LanguageToggle drawerRows />
			</div>
		</div>
		{#if includeTheme}
			<div class="border-t border-border pt-3">
				<ThemeToggle drawerRows />
			</div>
		{/if}
	</Drawer.Content>
</Drawer.Root>
