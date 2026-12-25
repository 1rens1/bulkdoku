<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { scale, slide } from 'svelte/transition';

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
			<Dialog.Title>Debug menu</Dialog.Title>
		</Dialog.Header>
		<div>
			<div class="flex items-center justify-between gap-4">
				<span class="font-medium">Allow more than 1,000 pages</span>
				<Switch bind:checked={liftPageLimit} aria-label="Allow more than 1,000 pages" />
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
				<span class="font-medium">Verbose generation log</span>
				<Switch bind:checked={verboseGeneration} aria-label="Verbose generation log" />
			</div>
			<div class="mt-2 pt-3 text-xs text-muted-foreground">
				<p>Build date: <span class="font-mono text-foreground">{__BUILD_DATE__}</span></p>
				<p class="mt-1">
					Commit:
					{#if __COMMIT_URL__}
						<!-- eslint-disable svelte/no-navigation-without-resolve -- External commit URL -->
						<a
							href={__COMMIT_URL__}
							target="_blank"
							rel="noreferrer"
							title={__COMMIT_HASH__}
							class="font-mono text-foreground"
						>
							<span class="underline underline-offset-2">
								{__COMMIT_HASH__.slice(0, 7)}
							</span><ArrowUpRight class="inline size-3.5" aria-hidden="true" />
						</a>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{:else}
						<span class="font-mono text-foreground" title={__COMMIT_HASH__}>
							{__COMMIT_HASH__.slice(0, 7)}
						</span>
					{/if}
				</p>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
