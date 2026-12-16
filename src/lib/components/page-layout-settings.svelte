<script lang="ts">
	import { onMount } from 'svelte';
	import { formatDimension } from '#lib/bulkdoku/paper-sizes.js';
	import {
		installedFontQuery,
		loadInstalledDigits,
		type InstalledFontFace
	} from '#lib/bulkdoku/page-fonts.js';
	import { MAX_COLUMNS } from '#lib/bulkdoku/page-settings.js';
	import type { PagePlan } from '#lib/bulkdoku/puzzle-layout.js';
	import {
		COLOR_ROLES,
		type ColorRole,
		type MeasurementUnit,
		type PageSettings
	} from '#lib/bulkdoku/types.js';
	import * as Accordion from '#lib/components/ui/accordion/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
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
	let openSections = $state<string[]>([]);
	let openColor = $state<ColorRole>();
	let canQueryFonts = $state(false);
	let installedFaces = $state<InstalledFontFace[]>([]);
	let loadingFonts = $state(false);
	let fontFeedback = $state('');
	const fontChoices = [
		{ value: 'classic', label: 'Classic' },
		{ value: 'sans', label: 'Nunito Sans' },
		{ value: 'serif', label: 'Source Serif 4' },
		{ value: 'mono', label: 'IBM Plex Mono' }
	];
	const placements = [
		{ value: 'top', label: 'Top center' },
		{ value: 'center', label: 'Centered' },
		{ value: 'left', label: 'Top left' }
	];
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
			? 'Use fewer columns or choose Auto.'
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
	<div class="mb-3 grid min-w-0 gap-3">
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
			<div class="flex items-center justify-between gap-2">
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
	<Accordion.Root type="multiple" bind:value={openSections} class="border-t border-border">
		<Accordion.Item value="spacing" class="data-open:bg-transparent">
			<Accordion.Trigger class="px-0 py-3">Spacing</Accordion.Trigger>
			<Accordion.Content class="px-0 pb-3">
				<div class="mb-3 flex items-center justify-between gap-2">
					<span class="text-sm font-medium">Units</span><MeasurementUnits
						value={unit}
						onChange={onUnitChange}
					/>
				</div>
				<div class="grid min-w-0 gap-3 @min-[30rem]:grid-cols-2">
					<PageNumberField
						label="Columns"
						value={layout.columns}
						fallback={plan.columns}
						min={1}
						max={MAX_COLUMNS}
						automatic
						error={plan.problem === 'columns' ? fitError : undefined}
						onChange={(columns: number | undefined) => update({ columns })}
					/>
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
					{#if layout.edgeMargins}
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
					{:else}
						<PageNumberField
							label="Margins"
							{unit}
							max={120}
							value={layout.marginMm}
							fallback={plan.edges.top}
							onChange={(marginMm: number | undefined) => update({ marginMm })}
						/>
					{/if}
					<div class="flex items-center justify-between gap-2">
						<Field.Label for={coverId + '-edges'}>Set each edge</Field.Label>
						<Switch
							id={coverId + '-edges'}
							checked={Boolean(layout.edgeMargins)}
							onCheckedChange={(separate: boolean) =>
								update({ edgeMargins: separate ? { ...plan.edges } : undefined })}
						/>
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
						value={layout.placement}
						options={placements}
						onChange={(placement: string) => {
							if (placement === 'top' || placement === 'center' || placement === 'left')
								update({ placement });
						}}
					/>
				</div>
			</Accordion.Content>
			{#if fitError && !openSections.includes('spacing')}
				<p class="pb-3 text-xs text-destructive" role="status">{fitError}</p>
			{/if}
		</Accordion.Item>
		<Accordion.Item value="puzzle-style" class="data-open:bg-transparent">
			<Accordion.Trigger class="px-0 py-3">Puzzle style</Accordion.Trigger>
			<Accordion.Content class="px-0 pb-3">
				<div class="grid min-w-0 gap-3 @min-[30rem]:grid-cols-2">
					<PageSelect
						label="Digit font"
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
		<Accordion.Item value="page-details" class="data-open:bg-transparent">
			<Accordion.Trigger class="px-0 py-3">Page details</Accordion.Trigger>
			<Accordion.Content class="grid gap-3 px-0 pb-3">
				<div class="flex items-center justify-between gap-2">
					<Field.Label for={coverId + '-puzzle-numbers'}>Puzzle numbers</Field.Label>
					<Switch
						id={coverId + '-puzzle-numbers'}
						checked={layout.puzzleNumbers}
						onCheckedChange={(puzzleNumbers: boolean) => update({ puzzleNumbers })}
					/>
				</div>
				<div class="flex items-center justify-between gap-2">
					<Field.Label for={coverId + '-page-numbers'}>Page numbers</Field.Label>
					<Switch
						id={coverId + '-page-numbers'}
						checked={layout.pageNumbers}
						onCheckedChange={(pageNumbers: boolean) => update({ pageNumbers })}
					/>
				</div>
			</Accordion.Content>
		</Accordion.Item>
	</Accordion.Root>
</fieldset>
