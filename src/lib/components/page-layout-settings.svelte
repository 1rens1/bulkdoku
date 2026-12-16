<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Grid2X2 from '@lucide/svelte/icons/grid-2x2';
	import Link2 from '@lucide/svelte/icons/link-2';
	import Unlink2 from '@lucide/svelte/icons/unlink-2';
	import { formatDimension } from '#lib/bulkdoku/paper-sizes.js';
	import {
		installedFontQuery,
		loadInstalledDigits,
		type InstalledFontFace
	} from '#lib/bulkdoku/page-fonts.js';
	import { MAX_PUZZLES_PER_PAGE, resolveColor } from '#lib/bulkdoku/page-settings.js';
	import type { PagePlan } from '#lib/bulkdoku/puzzle-layout.js';
	import {
		COLOR_ROLES,
		type ColorRole,
		type NumberAppearance,
		type MeasurementUnit,
		type PageSettings
	} from '#lib/bulkdoku/types.js';
	import * as Accordion from '#lib/components/ui/accordion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import NumberAppearanceControl from './number-appearance.svelte';
	import MeasurementUnits from './measurement-units.svelte';
	import PageNumberField from './page-number-field.svelte';
	import PageSelect from './page-select.svelte';
	import PuzzleColor from './puzzle-color.svelte';

	let {
		layout,
		plan,
		unit,
		disabled,
		onChange,
		onUnitChange
	}: {
		layout: PageSettings;
		plan: PagePlan;
		unit: MeasurementUnit;
		disabled: boolean;
		onChange: (layout: PageSettings) => void;
		onUnitChange: (unit: MeasurementUnit) => void;
	} = $props();

	const coverId = $props.id();
	let gridOpen = $state(false);
	let openSections = $state<string[]>([]);
	let openColor = $state<ColorRole>();
	let canQueryFonts = $state(false);
	let installedFaces = $state<InstalledFontFace[]>([]);
	let loadingFonts = $state(false);
	let fontFeedback = $state('');
	const fontChoices = [
		{ value: 'classic', label: 'Default' },
		{ value: 'sans', label: 'Nunito Sans' },
		{ value: 'serif', label: 'Source Serif 4' },
		{ value: 'mono', label: 'IBM Plex Mono' },
		{ value: 'comic', label: 'Comic Neue' }
	];
	const placements = [
		{ value: 'top-center', label: 'Top center' },
		{ value: 'center', label: 'Centered' },
		{ value: 'left', label: 'Top left' },
		{ value: 'right', label: 'Top right' },
		{ value: 'bottom', label: 'Bottom center' }
	];
	const layouts = [
		{ value: 'auto', label: 'Auto' },
		{ value: 'large', label: 'Large puzzles' },
		{ value: 'compact', label: 'Compact' },
		{ value: 'custom', label: 'Custom grid' }
	];
	const headerClass =
		'h-10 items-center justify-start gap-2 rounded-md bg-muted/25 px-2.5 py-0 font-semibold hover:bg-muted/65 hover:no-underline aria-expanded:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 [&_[data-slot=accordion-trigger-icon]]:hidden';
	const switchRow = 'flex min-h-12 items-center justify-between gap-3';
	const customColumns = $derived(layout.columns ?? plan.columns);
	const customRows = $derived(layout.rows ?? plan.rows);
	const guideChoices = [
		{ value: 'lines', label: 'Solid lines' },
		{ value: 'dots', label: 'Intersection dots' },
		{ value: 'off', label: 'Off' }
	];
	const edges = ['top', 'right', 'bottom', 'left'] as const;
	const maximum = $derived(
		formatDimension(
			Math.floor(plan.maximum * (unit === 'in' ? 10000 / 25.4 : 100)) /
				(unit === 'in' ? 10000 / 25.4 : 100),
			unit
		)
	);
	const fitError = $derived(
		plan.problem === 'columns'
			? 'Adjust the grid size or select a layout preset.'
			: plan.problem === 'space'
				? 'Reduce margins, gaps or puzzles per page.'
				: plan.problem === 'width'
					? 'Maximum width is ' + maximum + ' ' + unit + '. Reduce the width or choose Auto.'
					: undefined
	);

	onMount(() => {
		canQueryFonts = typeof installedFontQuery() === 'function';
	});

	function update(patch: Partial<PageSettings>) {
		onChange({ ...layout, ...patch });
	}

	function chooseLayout(value: string) {
		if (value === 'auto' || value === 'large' || value === 'compact') {
			update({
				density: value,
				columns: layout.density ? layout.columns : customColumns,
				rows: layout.density ? layout.rows : customRows,
				puzzlesPerPage: layout.density ? layout.puzzlesPerPage : plan.puzzleCount,
				puzzleWidthMm: undefined
			});
		} else if (value === 'custom') {
			const hasCustomGrid = layout.columns !== undefined && layout.rows !== undefined;
			update({
				density: undefined,
				columns: layout.columns ?? plan.columns,
				rows: layout.rows ?? plan.rows,
				puzzlesPerPage: hasCustomGrid ? layout.puzzlesPerPage : plan.puzzleCount
			});
		}
	}

	function resizeGrid(columns: number, rows: number) {
		update({ columns, rows, puzzlesPerPage: Math.min(MAX_PUZZLES_PER_PAGE, columns * rows) });
	}

	function setPuzzleCount(puzzlesPerPage: number | undefined) {
		if (puzzlesPerPage === undefined) return;
		update({
			puzzlesPerPage,
			columns: customColumns,
			rows: Math.max(customRows, Math.ceil(puzzlesPerPage / customColumns))
		});
	}

	async function showInstalledFonts() {
		const query = installedFontQuery();
		if (!query) return;
		loadingFonts = true;
		fontFeedback = '';
		try {
			installedFaces = (await query.call(window)).sort((a, b) =>
				a.fullName.localeCompare(b.fullName)
			);
			if (!installedFaces.length) fontFeedback = 'No installed fonts are available.';
		} catch {
			fontFeedback = 'Installed fonts couldn’t be opened. You can still use the built-in fonts.';
		} finally {
			loadingFonts = false;
		}
	}

	async function selectInstalledFont(name: string) {
		const face = installedFaces.find((font) => font.postscriptName === name);
		if (!face) return;
		loadingFonts = true;
		fontFeedback = '';
		try {
			const installedFont = await loadInstalledDigits(face);
			update({ font: 'installed', installedFont });
		} catch {
			fontFeedback = 'This font couldn’t be loaded.';
		} finally {
			loadingFonts = false;
		}
	}
</script>

<fieldset {disabled} class="@container mt-5 min-w-0">
	<div class="mb-5 grid min-w-0 gap-4">
		<div class="grid min-w-0 gap-3">
			<PageSelect
				label="Puzzle layout"
				value={layout.density ?? 'custom'}
				options={layouts}
				onChange={chooseLayout}
			/>
			{#if layout.density}
				<p class="text-xs text-muted-foreground" aria-live="polite">
					{`${plan.columns} × ${plan.rows} grid (${plan.puzzleCount} ${plan.puzzleCount === 1 ? 'puzzle' : 'puzzles'})`}
				</p>
			{:else}
				<PageNumberField
					label="Puzzles per page"
					required
					value={plan.puzzleCount}
					fallback={plan.puzzleCount}
					min={1}
					max={MAX_PUZZLES_PER_PAGE}
					onChange={setPuzzleCount}
				>
					{#snippet trailing()}
						<Popover.Root bind:open={gridOpen}>
							<Popover.Trigger
								aria-label="Edit grid"
								aria-describedby={coverId + '-grid-size'}
								title="Edit grid"
								class="flex h-8 items-center justify-center gap-2 rounded-sm px-2 text-sm text-muted-foreground tabular-nums hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-muted"
							>
								<span aria-hidden="true">{customColumns} × {customRows}</span>
								<span id={coverId + '-grid-size'} class="sr-only">
									{customColumns} columns by {customRows} rows
								</span>
								<Grid2X2 class="size-4" aria-hidden="true" />
							</Popover.Trigger>
							<Popover.Content
								align="end"
								aria-label="Custom grid"
								class="grid w-60 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
							>
								<div class="grid grid-cols-2 gap-3">
									<PageNumberField
										label="Columns"
										required
										value={customColumns}
										fallback={customColumns}
										min={1}
										max={Math.max(customColumns, Math.floor(MAX_PUZZLES_PER_PAGE / customRows))}
										onChange={(columns: number | undefined) =>
											resizeGrid(columns ?? customColumns, customRows)}
									/>
									<PageNumberField
										label="Rows"
										required
										value={customRows}
										fallback={customRows}
										min={1}
										max={Math.max(customRows, Math.floor(MAX_PUZZLES_PER_PAGE / customColumns))}
										onChange={(rows: number | undefined) =>
											resizeGrid(customColumns, rows ?? customRows)}
									/>
								</div>
								<p class="text-xs text-muted-foreground" aria-live="polite">
									{plan.puzzleCount}
									{plan.puzzleCount === 1 ? 'puzzle' : 'puzzles'} per page
								</p>
							</Popover.Content>
						</Popover.Root>
					{/snippet}
				</PageNumberField>
			{/if}
		</div>
		<PageSelect
			label="Output"
			value={layout.output}
			options={[
				{ value: 'pages', label: 'Single pages' },
				{ value: 'booklet', label: 'Folded booklet' }
			]}
			onChange={(output: string) => {
				if (output === 'pages' || output === 'booklet') update({ output });
			}}
		/>
		{#if plan.booklet}
			<div class={switchRow}>
				<Field.Label for={coverId}>Include cover</Field.Label>
				<Switch
					id={coverId}
					checked={layout.cover}
					onCheckedChange={(cover: boolean) => update({ cover })}
				/>
			</div>
			{#if layout.cover}
				<Field.Field class="gap-1.5">
					<Field.Label for={coverId + '-title'}>Cover title</Field.Label>
					<Input
						id={coverId + '-title'}
						maxlength={80}
						value={layout.coverTitle}
						oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
							update({ coverTitle: event.currentTarget.value })}
					/>
				</Field.Field>
			{/if}
			<PageNumberField
				label="Binding inset"
				{unit}
				max={20}
				required
				fallback={4}
				value={layout.bindingMm}
				onChange={(bindingMm: number | undefined) => update({ bindingMm: bindingMm ?? 4 })}
			/>
			<p class="text-xs text-muted-foreground">Use double-sided printing in the print dialog.</p>
		{/if}
	</div>
	<Accordion.Root
		type="multiple"
		bind:value={openSections}
		class="gap-3 overflow-visible rounded-none border-0 [&_[data-slot=accordion-content]]:px-0"
	>
		<Accordion.Item value="spacing" class="not-last:border-0 data-open:bg-transparent">
			<Accordion.Trigger class={headerClass}>
				<ChevronRight
					class="size-4 shrink-0 text-muted-foreground group-aria-expanded/accordion-trigger:rotate-90 motion-safe:transition-transform"
					aria-hidden="true"
				/>
				Spacing
			</Accordion.Trigger>
			<Accordion.Content class="px-0 pt-4 pb-2">
				<div class="mb-3 flex items-center justify-between gap-2">
					<span class="text-sm font-medium">Units</span><MeasurementUnits
						value={unit}
						onChange={onUnitChange}
					/>
				</div>
				<div class="grid min-w-0 gap-3 @min-[30rem]:grid-cols-2">
					<PageNumberField
						label="Puzzle width"
						{unit}
						value={layout.puzzleWidthMm}
						fallback={Math.max(1, plan.cell)}
						min={1}
						max={1200}
						automatic
						error={plan.problem !== 'columns' ? fitError : undefined}
						onChange={(puzzleWidthMm: number | undefined) => update({ puzzleWidthMm })}
					/>
					<div class="grid gap-2">
						<div class="flex min-h-7 items-center justify-between gap-2">
							<span class="text-sm font-medium">Margins</span>
							{@render marginToggle()}
						</div>
						{#if layout.edgeMargins}
							<div
								transition:slide={{ duration: prefersReducedMotion.current ? 0 : 170 }}
								class="grid grid-cols-2 gap-3"
							>
								{#each edges as edge (edge)}
									<PageNumberField
										label={edge.charAt(0).toUpperCase() + edge.slice(1) + ' margin'}
										{unit}
										max={120}
										required
										value={layout.edgeMargins[edge]}
										fallback={plan.edges[edge]}
										onChange={(value: number | undefined) =>
											update({ edgeMargins: { ...plan.edges, [edge]: value ?? plan.edges[edge] } })}
									/>
								{/each}
							</div>
						{:else}
							<PageNumberField
								label="Margins"
								hideLabel
								{unit}
								max={120}
								value={layout.marginMm}
								fallback={plan.edges.top}
								onChange={(marginMm: number | undefined) => update({ marginMm })}
							/>
						{/if}
					</div>
					<PageNumberField
						label="Horizontal gap"
						{unit}
						max={120}
						value={layout.horizontalGapMm}
						fallback={plan.gapX}
						onChange={(horizontalGapMm: number | undefined) => update({ horizontalGapMm })}
					/>
					<PageNumberField
						label="Vertical gap"
						{unit}
						max={120}
						value={layout.verticalGapMm}
						fallback={plan.gapY}
						onChange={(verticalGapMm: number | undefined) => update({ verticalGapMm })}
					/>
					<PageSelect
						label="Placement"
						value={layout.placement === 'top' ? 'top-center' : layout.placement}
						options={placements}
						onChange={(placement: string) => {
							if (
								placement === 'top-center' ||
								placement === 'center' ||
								placement === 'left' ||
								placement === 'right' ||
								placement === 'bottom'
							)
								update({ placement });
						}}
					/>
				</div>
			</Accordion.Content>
			{#if fitError && !openSections.includes('spacing')}
				<p class="pb-3 text-xs text-destructive" role="status">{fitError}</p>
			{/if}
		</Accordion.Item>
		<Accordion.Item value="puzzle-style" class="not-last:border-0 data-open:bg-transparent">
			<Accordion.Trigger class={headerClass}>
				<ChevronRight
					class="size-4 shrink-0 text-muted-foreground group-aria-expanded/accordion-trigger:rotate-90 motion-safe:transition-transform"
					aria-hidden="true"
				/>
				Puzzle style
			</Accordion.Trigger>
			<Accordion.Content class="px-0 pt-4 pb-2">
				<div class="grid min-w-0 gap-3 @min-[30rem]:grid-cols-2">
					<PageSelect
						label="Font"
						value={layout.font}
						options={[
							...fontChoices,
							...(layout.installedFont
								? [{ value: 'installed', label: layout.installedFont.name }]
								: [])
						]}
						onChange={(font: string) => {
							if (
								font === 'classic' ||
								font === 'sans' ||
								font === 'serif' ||
								font === 'mono' ||
								font === 'comic' ||
								font === 'installed'
							)
								update({ font });
						}}
					/>
					{#if installedFaces.length}
						<PageSelect
							label="Installed fonts"
							value=""
							disabled={loadingFonts || disabled}
							options={installedFaces.map((font) => ({
								value: font.postscriptName,
								label: font.fullName
							}))}
							onChange={selectInstalledFont}
						/>
					{:else if canQueryFonts}
						<Button
							variant="ghost"
							size="sm"
							class="w-fit"
							onclick={showInstalledFonts}
							disabled={loadingFonts}
						>
							Use installed fonts
						</Button>
					{/if}
					{#if fontFeedback}<p class="text-xs text-muted-foreground" role="status">
							{fontFeedback}
						</p>{/if}
					{#each COLOR_ROLES as role (role)}
						<PuzzleColor
							{role}
							colors={layout.colors}
							{disabled}
							open={openColor === role}
							onOpenChange={(open: boolean) => {
								if (open) openColor = role;
								else if (openColor === role) openColor = undefined;
							}}
							onChange={(value: string) => update({ colors: { ...layout.colors, [role]: value } })}
						/>
					{/each}
					<PageNumberField
						label="Outer border width"
						unit="pt"
						value={layout.borderPt}
						fallback={Math.max(0, (plan.cell * 72) / (150 * 25.4))}
						max={5}
						automatic
						onChange={(borderPt: number | undefined) => update({ borderPt })}
					/>
					<PageSelect
						label="Cell guides"
						value={layout.cellGuides}
						options={guideChoices}
						onChange={(cellGuides: string) => {
							if (cellGuides === 'lines' || cellGuides === 'dots' || cellGuides === 'off')
								update({ cellGuides });
						}}
					/>
				</div>
			</Accordion.Content>
		</Accordion.Item>
		<Accordion.Item value="page-details" class="not-last:border-0 data-open:bg-transparent">
			<Accordion.Trigger class={headerClass}>
				<ChevronRight
					class="size-4 shrink-0 text-muted-foreground group-aria-expanded/accordion-trigger:rotate-90 motion-safe:transition-transform"
					aria-hidden="true"
				/>
				Page details
			</Accordion.Trigger>
			<Accordion.Content class="grid gap-3 px-0 pt-3 pb-2">
				<div class={switchRow}>
					<Field.Label for={coverId + '-puzzle-numbers'}>Puzzle numbers</Field.Label>
					<div class="flex items-center gap-2">
						{#if layout.puzzleNumbers}
							<NumberAppearanceControl
								label="Puzzle numbers"
								style={layout.puzzleNumberStyle}
								digitColor={resolveColor(layout.colors, 'digits')}
								onChange={(puzzleNumberStyle: NumberAppearance) => update({ puzzleNumberStyle })}
							/>
						{/if}
						<Switch
							id={coverId + '-puzzle-numbers'}
							checked={layout.puzzleNumbers}
							onCheckedChange={(puzzleNumbers: boolean) => update({ puzzleNumbers })}
						/>
					</div>
				</div>
				<div class={switchRow}>
					<Field.Label for={coverId + '-page-numbers'}>Page numbers</Field.Label>
					<div class="flex items-center gap-2">
						{#if layout.pageNumbers}
							<NumberAppearanceControl
								label="Page numbers"
								style={layout.pageNumberStyle}
								digitColor={resolveColor(layout.colors, 'digits')}
								onChange={(pageNumberStyle: NumberAppearance) => update({ pageNumberStyle })}
							/>
						{/if}
						<Switch
							id={coverId + '-page-numbers'}
							checked={layout.pageNumbers}
							onCheckedChange={(pageNumbers: boolean) => update({ pageNumbers })}
						/>
					</div>
				</div>
			</Accordion.Content>
		</Accordion.Item>
	</Accordion.Root>
</fieldset>

{#snippet marginToggle()}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					size="icon-sm"
					variant={layout.edgeMargins ? 'secondary' : 'ghost'}
					class="size-7"
					aria-label="Edit margins independently"
					aria-pressed={Boolean(layout.edgeMargins)}
					onclick={() =>
						update({ edgeMargins: layout.edgeMargins ? undefined : { ...plan.edges } })}
				>
					{#if layout.edgeMargins}<Unlink2 class="size-4" aria-hidden="true" />{:else}<Link2
							class="size-4"
							aria-hidden="true"
						/>{/if}
				</Button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{layout.edgeMargins ? 'Link margins' : 'Edit each edge'}</Tooltip.Content>
	</Tooltip.Root>
{/snippet}
