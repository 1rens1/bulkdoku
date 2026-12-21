<script lang="ts">
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import starCat from '#lib/assets/star-cat.webp';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';

	const { t } = getLanguage();
	const storageKey = 'bulkdoku:hide-star-prompt';
	let open = $state(false);
	let shown = false;

	export function show() {
		if (shown) return;
		try {
			if (localStorage.getItem(storageKey) === 'true') return;
		} catch {
			// The prompt can still be dismissed when storage is unavailable.
		}

		shown = true;
		open = true;
	}

	function optOut() {
		try {
			localStorage.setItem(storageKey, 'true');
		} catch {
			// The in-memory flag still prevents repeat prompts on this page.
		}
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		showCloseButton={false}
		class="gap-5 text-center sm:max-w-sm print:hidden"
		onOpenAutoFocus={(event: Event) => {
			event.preventDefault();
			(event.currentTarget as HTMLElement).focus();
		}}
	>
		<Dialog.Header>
			<img src={starCat} alt="" width="112" height="107" class="mx-auto mb-2 h-auto w-28" />
			<Dialog.Title>{t(m.star_prompt_title)}</Dialog.Title>
			<Dialog.Description>{t(m.star_prompt_description)}</Dialog.Description>
		</Dialog.Header>
		<div class="flex flex-wrap items-center justify-center gap-2">
			<Button variant="ghost" onclick={optOut}>{t(m.star_prompt_opt_out)}</Button>
			<Button href="https://github.com/1rens1/bulkdoku" target="_blank" rel="noopener noreferrer">
				{t(m.star_prompt_action)}
				<ArrowUpRight aria-hidden="true" />
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
