<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { scale, slide } from 'svelte/transition';

	const { t } = getLanguage();
	let {
		open = $bindable(false),
		liftPageLimit = $bindable(false),
		verboseGeneration = $bindable(false)
	}: {
		open?: boolean;
		liftPageLimit?: boolean;
		verboseGeneration?: boolean;
	} = $props();
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="w-[calc(100%-2rem)] max-w-lg" showCloseButton>
		<Dialog.Header>
			<Dialog.Title>{t(m.debug_menu)}</Dialog.Title>
		</Dialog.Header>
		<div>
			<div class="flex items-center justify-between gap-4">
				<span class="font-medium">{t(m.allow_more_than_1000_pages)}</span>
				<Switch bind:checked={liftPageLimit} aria-label={t(m.allow_more_than_1000_pages)} />
			</div>
			{#if liftPageLimit}
				<div class="mt-2 overflow-hidden" transition:slide={{ duration: 200 }}>
					<div
						class="flex origin-top items-start gap-2 text-xs leading-tight text-amber-700 dark:text-amber-400"
						transition:scale={{ duration: 180, start: 0.96 }}
					>
						<TriangleAlert class="mt-px size-3.5 shrink-0" aria-hidden="true" />
						<p>
							Very large books can use substantial memory, take a long time to generate, and may
							make your browser unresponsive.
						</p>
					</div>
				</div>
			{/if}
			<div class="mt-4 flex items-center justify-between gap-4">
				<span class="font-medium">{t(m.verbose_generation_log)}</span>
				<Switch bind:checked={verboseGeneration} aria-label={t(m.verbose_generation_log)} />
			</div>
			<div class="mt-4 border-t pt-3 text-xs text-muted-foreground">
				<p>{t(m.build_date)}: <span class="font-mono text-foreground">{__BUILD_DATE__}</span></p>
				<p class="mt-1">{t(m.commit_hash)}: <span class="font-mono text-foreground">{__COMMIT_HASH__}</span></p>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
