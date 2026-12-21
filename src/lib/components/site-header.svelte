<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import Logotype from '#lib/components/brand/logotype.svelte';
	import LanguageToggle from './language-toggle.svelte';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import { localePath } from '#lib/i18n/routing.js';

	const language = getLanguage();
	const { t } = language;
</script>

<header class="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-sm">
	<div class="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
		<!-- eslint-disable svelte/no-navigation-without-resolve -- localePath resolves the route. -->
		<a
			href={localePath(language.locale)}
			class="flex items-center rounded-full text-foreground"
			aria-label={t(m.bulkdoku_home)}
		>
			<Logotype class="h-5 w-auto sm:h-6" />
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
		<div class="flex items-center gap-1"><LanguageToggle /><ThemeToggle /></div>
	</div>
</header>
