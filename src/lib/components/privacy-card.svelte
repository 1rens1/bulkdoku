<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import { privacyPolicyPath } from '#lib/i18n/routing.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import PrivacyProviderIcons from './privacy-provider-icons.svelte';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { untrack } from 'svelte';
	import X from '@lucide/svelte/icons/x';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import Info from '@lucide/svelte/icons/info';
	import type { PrivacyChoices } from '#lib/telemetry.js';

	const language = getLanguage();
	const { t } = language;

	let { choices, onsave }: { choices: PrivacyChoices; onsave: (value: PrivacyChoices) => void } =
		$props();
	let errors = $state(untrack(() => choices.errors));
</script>

<section
	aria-labelledby="privacy-title"
	class="fixed right-4 bottom-24 left-4 z-50 max-h-[calc(100dvh-7rem)] overflow-auto rounded-4xl bg-popover p-6 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 sm:left-auto sm:w-md"
>
	<Button
		size="icon-sm"
		variant="ghost"
		class="absolute top-4 right-4"
		aria-label={t(m.privacy_close_save)}
		onclick={() => onsave({ errors })}
	>
		<X />
	</Button>
	<h2 id="privacy-title" class="pr-8 text-lg font-semibold">{t(m.privacy_notice_title)}</h2>
	<p class="mt-1 text-muted-foreground">
		{t(m.privacy_notice_description)}
		{t(m.privacy_change_in)}
		<span class="inline-flex items-center gap-1">
			<span class="hidden items-center gap-1 not-md:inline-flex">
				<EllipsisVertical class="size-3 shrink-0" aria-hidden="true" />
				{t(m.privacy_menu)}
				<ArrowRight class="size-3 shrink-0" aria-hidden="true" />
			</span>
			<Info class="size-3 shrink-0" aria-hidden="true" />
			{t(m.about)}
			<ArrowRight class="size-3 shrink-0" aria-hidden="true" />
			{t(m.privacy)}
		</span>.
	</p>
	<div class="mt-4 flex items-center justify-between gap-4 rounded-lg bg-muted px-3 py-3">
		<div>
			<p class="font-medium">{t(m.error_reports)}</p>
			<p class="text-xs text-muted-foreground">
				{t(m.error_reports_description)}
			</p>
		</div>
		<Switch bind:checked={errors} aria-label={t(m.error_reports)} />
	</div>
	<div class="mt-3 flex flex-wrap items-center justify-between gap-2">
		<a
			href={privacyPolicyPath(language.locale)}
			target="_blank"
			rel="noopener"
			class="text-muted-foreground underline underline-offset-4 hover:text-foreground"
		>
			{t(m.privacy_policy)}
			<ArrowUpRight class="inline size-3.5 align-middle" aria-hidden="true" />
		</a>
		<div class="ml-auto flex flex-wrap items-center justify-end gap-2">
			<PrivacyProviderIcons />
			<Button size="sm" variant="outline" onclick={() => onsave({ errors: false })}>
				{t(m.privacy_disable_all)}
			</Button>
			<Button size="sm" onclick={() => onsave({ errors })}>Okay</Button>
		</div>
	</div>
</section>
