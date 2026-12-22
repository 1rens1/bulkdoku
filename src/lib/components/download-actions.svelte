<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import { slide } from 'svelte/transition';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Download from '@lucide/svelte/icons/download';
	import Printer from '@lucide/svelte/icons/printer';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import type { DownloadFormat } from '#lib/bulkdoku/image-export.js';

	const { t } = getLanguage();

	type PageScope = 'all' | 'current' | 'custom';

	let {
		class: className,
		pageCount,
		pageNumber,
		mobile = false,
		compact = false,
		booklet = false,
		disabled = false,
		selectedFormat = $bindable<DownloadFormat>('pdf'),
		downloading = $bindable(false),
		pageScope = $bindable<PageScope>('all'),
		customPageRange = $bindable(''),
		onPrint,
		onDownload
	}: {
		class?: string;
		pageCount: number;
		pageNumber: number;
		mobile?: boolean;
		compact?: boolean;
		booklet?: boolean;
		disabled?: boolean;
		selectedFormat?: DownloadFormat;
		downloading?: boolean;
		pageScope?: PageScope;
		customPageRange?: string;
		onPrint: () => void;
		onDownload: (pages: number[], format: DownloadFormat) => Promise<void>;
	} = $props();

	let optionsOpen = $state(false);
	let rangeDraft = $state('');

	let mobilePageScope = $state<PageScope>('all');

	const selectedPages = $derived.by(() => {
		if (pageScope === 'all') return Array.from({ length: pageCount }, (_, index) => index + 1);
		if (pageScope === 'current') return [pageNumber];
		return parsePageRange(customPageRange, pageCount);
	});
	const draftPages = $derived(parsePageRange(rangeDraft, pageCount));
	const mobileSelectedPages = $derived.by(() => {
		if (mobilePageScope === 'all')
			return Array.from({ length: pageCount }, (_, index) => index + 1);
		if (mobilePageScope === 'current') return [pageNumber];
		return draftPages;
	});
	const currentPageLabel = $derived(
		t(booklet ? m.current_sheet_side_number : m.current_page_number, { number: pageNumber })
	);
	const primaryDownloadLabel = $derived(
		selectedFormat === 'pdf'
			? mobile
				? t(m.download_pdf)
				: t(m.download_as_pdf)
			: t(m.download_format_s, { format: selectedFormat.toUpperCase() })
	);

	function selectedDownloadLabel(count: number): string {
		const archiveSuffix = selectedFormat !== 'pdf' && count > 1 ? ' (.zip)' : '';
		const label = booklet
			? count === 1
				? m.download_count_sheet_side
				: m.download_count_sheet_sides
			: count === 1
				? m.download_count_page
				: m.download_count_pages;
		return t(label, { count }) + archiveSuffix;
	}

	function parsePageRange(value: string, maximum: number): number[] | null {
		const input = value.trim();
		if (!input || !/^\d+(?:\s*-\s*\d+)?(?:\s*,\s*\d+(?:\s*-\s*\d+)?)*$/.test(input)) return null;

		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Local to a single parse.
		const pages = new Set<number>();
		for (const part of input.split(',')) {
			const [startText, endText = startText] = part.split('-').map((entry) => entry.trim());
			const start = Number(startText);
			const end = Number(endText);
			if (
				!Number.isInteger(start) ||
				!Number.isInteger(end) ||
				start < 1 ||
				end < start ||
				end > maximum
			)
				return null;
			for (let page = start; page <= end; page += 1) {
				pages.add(page);
			}
		}
		return [...pages].sort((a, b) => a - b);
	}

	function openCustomRange() {
		pageScope = 'custom';
	}

	async function startDownload(pages = selectedPages, format = selectedFormat) {
		if (disabled || downloading || !pages?.length) return;
		downloading = true;
		try {
			await onDownload(pages, format);
			optionsOpen = false;
		} finally {
			downloading = false;
		}
	}

	function handleFormatChange(value: string) {
		if (value === 'pdf' || value === 'svg' || value === 'png') selectedFormat = value;
	}

	function handleOptionsOpenChange(open: boolean) {
		optionsOpen = open;
		if (open) {
			mobilePageScope = pageScope;
			rangeDraft = customPageRange;
		}
	}

	function handleMobilePageScopeChange(value: string) {
		mobilePageScope = value as PageScope;
		if (mobilePageScope === 'custom' && !rangeDraft) rangeDraft = customPageRange;
	}

	async function downloadMobileSelection() {
		if (!mobileSelectedPages?.length) return;
		pageScope = mobilePageScope;
		if (mobilePageScope === 'custom') customPageRange = rangeDraft.trim();
		await startDownload(mobileSelectedPages);
	}
</script>

<div class={['flex items-center gap-2', className]}>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="outline"
					size={compact ? 'sm' : mobile ? 'lg' : 'sm'}
					class={compact
						? 'h-11 w-11 justify-center px-0'
						: mobile
							? 'h-12 w-12 justify-center'
							: 'h-10 gap-1.5 px-4 max-lg:w-11 max-lg:px-0'}
					onclick={onPrint}
					aria-label={t(m.print)}
					{disabled}
				>
					<Printer class="size-4" />
					{#if !mobile}<span class="hidden lg:inline">{t(m.print)}</span>{/if}
				</Button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{t(m.print)}</Tooltip.Content>
	</Tooltip.Root>
	<div class="flex min-w-0">
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="secondary"
						size={mobile ? 'lg' : 'sm'}
						class={compact
							? 'h-11 w-11 justify-center rounded-r-none px-0'
							: mobile
								? 'h-12 gap-2 rounded-r-none px-3 text-[13px]'
								: 'h-10 gap-1.5 rounded-r-none px-4 max-lg:w-11 max-lg:px-0'}
						onclick={() => void startDownload()}
						data-download-primary
						aria-label={downloading ? t(m.preparing_download) : primaryDownloadLabel}
						disabled={disabled || !selectedPages?.length || downloading}
					>
						<Download class={mobile ? (compact ? 'size-4' : 'hidden') : 'size-4 lg:hidden'} />
						<span class={mobile ? (compact ? 'sr-only' : undefined) : 'hidden lg:inline'}>
							{downloading ? t(m.preparing) : primaryDownloadLabel}
						</span>
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>
				{downloading ? t(m.preparing_download) : primaryDownloadLabel}
			</Tooltip.Content>
		</Tooltip.Root>
		{#if mobile}
			<Drawer.Root open={optionsOpen} onOpenChange={handleOptionsOpenChange} direction="bottom">
				<Drawer.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="secondary"
							size={compact ? 'sm' : 'lg'}
							class={compact
								? 'h-11 w-11 rounded-l-none border-l border-l-border/60 px-0'
								: 'h-12 w-10 rounded-l-none border-l border-l-border/60 px-0'}
							aria-label={t(m.download_options)}
							{disabled}
						>
							<ChevronDown class={compact ? 'size-3.5' : 'size-4'} />
						</Button>
					{/snippet}
				</Drawer.Trigger>
				<Drawer.Content
					aria-label={t(m.download_options)}
					class="gap-0 overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]"
				>
					<Field.Set class="gap-3">
						<RadioGroup.Root
							bind:value={mobilePageScope}
							onValueChange={handleMobilePageScopeChange}
							class="gap-2"
						>
							<Field.Field
								orientation="horizontal"
								class="min-h-12 items-center gap-3 rounded-md px-3 transition-colors hover:bg-accent/50 active:bg-accent"
							>
								<Field.Label
									for="download-all-pages"
									class="flex min-h-12 flex-1 cursor-pointer items-center font-normal"
								>
									{t(booklet ? m.all_sheet_sides : m.all_pages)}
								</Field.Label>
								<RadioGroup.Item id="download-all-pages" value="all" class="size-5" />
							</Field.Field>
							<Field.Field
								orientation="horizontal"
								class="min-h-12 items-center gap-3 rounded-md px-3 transition-colors hover:bg-accent/50 active:bg-accent"
							>
								<Field.Label
									for="download-current-page"
									class="flex min-h-12 flex-1 cursor-pointer items-center font-normal"
								>
									{currentPageLabel}
								</Field.Label>
								<RadioGroup.Item
									id="download-current-page"
									value="current"
									class="size-5"
									disabled={pageCount < 2}
								/>
							</Field.Field>
							<Field.Field
								class="gap-0 rounded-md transition-colors hover:bg-accent/50 active:bg-accent"
							>
								<Field.Field orientation="horizontal" class="min-h-12 items-center gap-3 px-3">
									<Field.Label
										for="download-custom-pages"
										class="flex min-h-12 flex-1 cursor-pointer items-center font-normal"
									>
										{t(booklet ? m.choose_sheet_sides : m.choose_pages)}
									</Field.Label>
									<RadioGroup.Item id="download-custom-pages" value="custom" class="size-5" />
								</Field.Field>
								{#if mobilePageScope === 'custom'}
									<div transition:slide={{ duration: 180 }} class="px-3 pb-3">
										<Input
											id="download-custom-range"
											class="h-10"
											bind:value={rangeDraft}
											placeholder={t(m.e_g_1_3_6_9_12)}
											aria-label={booklet ? t(m.sheet_sides_to_include) : t(m.pages_to_include)}
											aria-invalid={!!rangeDraft && !draftPages}
											inputmode="text"
										/>
										{#if rangeDraft && !draftPages}
											<Field.Error>
												{t(
													booklet
														? m.enter_sheet_side_numbers_between_1_and_count
														: m.enter_page_numbers_between_1_and_count,
													{ count: pageCount }
												)}
											</Field.Error>
										{/if}
									</div>
								{/if}
							</Field.Field>
						</RadioGroup.Root>
					</Field.Set>
					<Separator class="my-3" />
					<RadioGroup.Root
						value={selectedFormat}
						onValueChange={handleFormatChange}
						class="mt-2 gap-1"
					>
						<Field.Field
							orientation="horizontal"
							class="min-h-11 items-center gap-3 rounded-md px-3 transition-colors hover:bg-accent/50 active:bg-accent"
						>
							<Field.Label
								for="download-format-pdf"
								class="flex min-h-11 flex-1 cursor-pointer items-center font-normal"
							>
								PDF
							</Field.Label>
							<RadioGroup.Item id="download-format-pdf" value="pdf" class="size-5" />
						</Field.Field>
						<Field.Field
							orientation="horizontal"
							class="min-h-11 items-center gap-3 rounded-md px-3 transition-colors hover:bg-accent/50 active:bg-accent"
						>
							<Field.Label
								for="download-format-svg"
								class="flex min-h-11 flex-1 cursor-pointer items-center font-normal"
							>
								SVG
							</Field.Label>
							<RadioGroup.Item id="download-format-svg" value="svg" class="size-5" />
						</Field.Field>
						<Field.Field
							orientation="horizontal"
							class="min-h-11 items-center gap-3 rounded-md px-3 transition-colors hover:bg-accent/50 active:bg-accent"
						>
							<Field.Label
								for="download-format-png"
								class="flex min-h-11 flex-1 cursor-pointer items-center font-normal"
							>
								PNG
							</Field.Label>
							<RadioGroup.Item id="download-format-png" value="png" class="size-5" />
						</Field.Field>
					</RadioGroup.Root>
					<Drawer.Footer class="p-0 pt-3">
						<Button
							variant="secondary"
							class="h-11 w-full"
							onclick={() => void downloadMobileSelection()}
							disabled={disabled || downloading || !mobileSelectedPages?.length}
						>
							{downloading
								? t(m.preparing)
								: selectedDownloadLabel(mobileSelectedPages?.length ?? 0)}
						</Button>
					</Drawer.Footer>
				</Drawer.Content>
			</Drawer.Root>
		{:else}
			<DropdownMenu.Root bind:open={optionsOpen}>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="secondary"
							size={mobile ? 'sm' : 'lg'}
							class={mobile
								? 'h-9 w-9 rounded-l-none border-l border-l-border/60 px-0'
								: 'h-10 w-10 rounded-l-none border-l border-l-border/60 px-0 max-lg:w-11'}
							aria-label={t(m.download_options)}
							{disabled}
						>
							<ChevronDown class={mobile ? 'size-3.5' : 'size-4'} />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-64">
					<DropdownMenu.RadioGroup
						value={pageScope === 'custom' ? 'custom' : pageScope}
						onValueChange={(value) => {
							if (value === 'custom') openCustomRange();
							else pageScope = value as PageScope;
						}}
					>
						<DropdownMenu.RadioItem value="all" closeOnSelect={false}>
							{t(booklet ? m.all_sheet_sides : m.all_pages)}
						</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="current" closeOnSelect={false} disabled={pageCount < 2}>
							{currentPageLabel}
						</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="custom" closeOnSelect={false} onSelect={openCustomRange}>
							{t(booklet ? m.choose_sheet_sides : m.choose_pages)}
						</DropdownMenu.RadioItem>
					</DropdownMenu.RadioGroup>
					{#if pageScope === 'custom'}
						<div transition:slide={{ duration: 180 }} class="px-2 pb-2">
							<Input
								id="download-custom-range"
								class="h-9"
								bind:value={customPageRange}
								placeholder={t(m.e_g_1_3_6_9_12)}
								aria-label={booklet ? t(m.sheet_sides_to_include) : t(m.pages_to_include)}
								aria-invalid={!!customPageRange && !parsePageRange(customPageRange, pageCount)}
								inputmode="text"
							/>
							{#if customPageRange && !parsePageRange(customPageRange, pageCount)}
								<p class="mt-1 text-xs text-destructive">
									{t(
										booklet
											? m.enter_sheet_side_numbers_between_1_and_count
											: m.enter_page_numbers_between_1_and_count,
										{ count: pageCount }
									)}
								</p>
							{/if}
						</div>
					{/if}
					<DropdownMenu.Separator class="my-1" />
					<DropdownMenu.RadioGroup value={selectedFormat} onValueChange={handleFormatChange}>
						<DropdownMenu.RadioItem value="pdf" closeOnSelect>PDF</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="svg" closeOnSelect>SVG</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="png" closeOnSelect>PNG</DropdownMenu.RadioItem>
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}
	</div>
</div>
