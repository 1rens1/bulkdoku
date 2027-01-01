<script lang="ts">
	import '@fontsource/source-serif-4/latin-400.css';
	import '@fontsource/ibm-plex-mono/latin-400.css';
	import '@fontsource/comic-neue/latin-400.css';
	import * as m from '#lib/i18n/generated/messages.js';
	import type { Message } from '#lib/i18n/locale.svelte.js';
	import { getLanguage, languages } from '#lib/i18n/locale.svelte.js';
	import { onMount, type Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import brazil from '@iconify-icons/circle-flags/br';
	import germany from '@iconify-icons/circle-flags/de';
	import spain from '@iconify-icons/circle-flags/es';
	import france from '@iconify-icons/circle-flags/fr';
	import indonesia from '@iconify-icons/circle-flags/id';
	import japan from '@iconify-icons/circle-flags/jp';
	import unitedStates from '@iconify-icons/circle-flags/us';
	import Grid2X2 from '@lucide/svelte/icons/grid-2-x-2';
	import GridLines from '@lucide/svelte/icons/grid-lines';
	import Columns3 from '@lucide/svelte/icons/columns-3';
	import Link2 from '@lucide/svelte/icons/link-2';
	import Rows3 from '@lucide/svelte/icons/rows-3';
	import Unlink2 from '@lucide/svelte/icons/unlink-2';
	import { formatDimension } from '#lib/bulkdoku/paper-sizes.js';
	import {
		installedFontQuery,
		loadInstalledDigits,
		type InstalledFontFace
	} from '#lib/bulkdoku/page-fonts.js';
	import {
		DEFAULT_DETAIL_WEIGHT,
		DEFAULT_DIGIT_WEIGHT,
		MAX_CLUE_SCALE_PERCENT,
		MAX_PUZZLES_PER_PAGE,
		MIN_CLUE_SCALE_PERCENT,
		resolveColor
	} from '#lib/bulkdoku/page-settings.js';
	import type { PagePlan } from '#lib/bulkdoku/puzzle-layout.js';
	import {
		COLOR_ROLES,
		type ColorRole,
		type NumberAppearance,
		type MeasurementUnit,
		type PageDetailAppearance,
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
	import PageDetailConfig from './page-detail-config.svelte';
	import PageDetailColor from './page-detail-color.svelte';
	import SettingsReveal from './settings-reveal.svelte';

	const language = getLanguage();
	const { t } = language;
	const flags = {
		en: unitedStates,
		id: indonesia,
		es: spain,
		'pt-BR': brazil,
		fr: france,
		de: germany,
		ja: japan
	};

	let {
		layout,
		plan,
		guides,
		unit,
		disabled,
		onChange,
		onGuidesChange,
		onUnitChange,
		advancedSettings
	}: {
		layout: PageSettings;
		plan: PagePlan;
		guides: boolean;
		unit: MeasurementUnit;
		disabled: boolean;
		onChange: (layout: PageSettings) => void;
		onGuidesChange: (guides: boolean) => void;
		onUnitChange: (unit: MeasurementUnit) => void;
		advancedSettings: Snippet;
	} = $props();

	const coverId = $props.id();
	let gridOpen = $state(false);
	let openSections = $state<string[]>([]);
	let previousOpenSections: string[] = [];
	let openColor = $state<ColorRole>();
	let canQueryFonts = $state(false);
	let installedFaces = $state<InstalledFontFace[]>([]);
	let loadingFonts = $state(false);
	let fontFeedback = $state<Message>();
	const fontChoices = $derived([
		{
			value: 'sans',
			label: 'Nunito Sans',
			fontFamily: 'Nunito Sans Variable',
			weight: layout.fontWeight ?? DEFAULT_DIGIT_WEIGHT,
			showDigits: true
		},
		{ value: 'serif', label: 'Source Serif 4', fontFamily: '"Source Serif 4"', showDigits: true },
		{ value: 'mono', label: 'IBM Plex Mono', fontFamily: 'IBM Plex Mono', showDigits: true },
		{ value: 'comic', label: 'Comic Neue', fontFamily: 'Comic Neue', showDigits: true }
	]);
	const detailDigitChoice = $derived(fontChoices.find((choice) => choice.value === layout.font));
	const weightOptions = [
		[300, 'Light'],
		[400, 'Regular'],
		[500, 'Medium'],
		[600, 'Semibold'],
		[700, 'Bold']
	].map(([weight, label]) => ({
		value: String(weight),
		label: String(label),
		fontFamily: 'Nunito Sans Variable',
		showDigits: true,
		styleLabel: true,
		weight: Number(weight)
	}));
	const placements = $derived([
		{ value: 'top-center', label: t(m.top_center) },
		{ value: 'center', label: t(m.centered) },
		{ value: 'left', label: t(m.top_left) },
		{ value: 'right', label: t(m.top_right) },
		{ value: 'bottom', label: t(m.bottom_center) }
	]);
	const layouts = $derived([
		{ value: 'auto', label: t(m.auto) },
		{ value: 'large', label: t(m.large_puzzles) },
		{ value: 'compact', label: t(m.compact) },
		{ value: 'custom', label: t(m.custom_grid) }
	]);
	const headerClass =
		'h-10 items-center justify-start gap-2 rounded-md bg-muted/25 px-2.5 py-0 font-semibold hover:bg-muted/65 hover:no-underline aria-expanded:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 [&_[data-slot=accordion-trigger-icon]]:hidden';
	const sectionClass =
		'not-last:border-0 data-open:bg-transparent md:data-open:[&>[data-accordion-header]]:sticky md:[&>[data-accordion-header]]:top-2 md:[&>[data-accordion-header]]:z-10 md:[&>[data-accordion-header]]:bg-background ' +
		'md:data-open:[&>[data-accordion-header]]:before:pointer-events-none md:data-open:[&>[data-accordion-header]]:before:absolute md:data-open:[&>[data-accordion-header]]:before:inset-x-0 md:data-open:[&>[data-accordion-header]]:before:bottom-full md:data-open:[&>[data-accordion-header]]:before:h-2 md:data-open:[&>[data-accordion-header]]:before:bg-background ' +
		'md:data-open:[&>[data-accordion-header]]:shadow-[0_1px_0_var(--border)]';
	let accordion = $state<HTMLElement | null>(null);
	let scrollFrame = 0;
	const accordionDuration = 260;
	const scrollDelay = 70;
	const scrollPixelsPerMs = 2.5;
	const scrollDurationMultiplier = 2;

	function easeInOut(progress: number) {
		return progress * progress * (3 - 2 * progress);
	}

	function easeCollapse(panel: HTMLElement, scrollView: HTMLElement) {
		const height = panel.getBoundingClientRect().height;
		const slack = scrollView.scrollHeight - scrollView.clientHeight - scrollView.scrollTop;
		panel.style.removeProperty('--settings-collapse-easing');
		if (slack <= 1 || slack >= height - 1) return;

		// Ease through the point where the shrinking scroll range reaches the viewport.
		const boundary = slack / height;
		const split = Math.max(0.15, boundary * 0.65);
		const stops = Array.from({ length: 25 }, (_, index) => {
			const progress = (index % 12) / 12;
			if (index === 24) return '1';
			if (index < 12) return `${boundary * easeInOut(progress)} ${100 * split * progress}%`;
			return `${boundary + (1 - boundary) * easeInOut(progress)} ${100 * (split + (1 - split) * progress)}%`;
		});
		panel.style.setProperty('--settings-collapse-easing', `linear(${stops.join(', ')})`);
	}

	function changeOpenSections(sections: string[]) {
		const opened = sections.find((section) => !previousOpenSections.includes(section));
		const closed = previousOpenSections.find((section) => !sections.includes(section));
		previousOpenSections = sections;
		openSections = sections;
		cancelAnimationFrame(scrollFrame);
		const scrollView = accordion?.closest<HTMLElement>('[data-settings-scroll]');
		if (!accordion || !scrollView) return;

		const trigger = accordion.querySelector<HTMLElement>(
			`[data-setting-trigger="${opened ?? closed}"]`
		);
		const header = trigger?.parentElement;
		const item = header?.closest('[data-slot=accordion-item]');
		if (!header || !item) return;
		if (!opened) {
			const panel = item.querySelector<HTMLElement>('[data-slot=accordion-content]');
			if (panel && !prefersReducedMotion.current) easeCollapse(panel, scrollView);
			return;
		}

		item
			.querySelector<HTMLElement>('[data-slot=accordion-content]')
			?.style.removeProperty('--settings-collapse-easing');
		const start = scrollView.scrollTop;
		let startedAt: number | undefined;
		let scrollDuration: number | undefined;
		let lastPosition = start;

		function scroll(now: number) {
			if (
				!header?.isConnected ||
				!item?.isConnected ||
				!scrollView ||
				scrollView.scrollTop !== lastPosition
			)
				return;

			const position = scrollView.scrollTop;
			const top =
				position +
				item.getBoundingClientRect().top -
				scrollView.getBoundingClientRect().top -
				scrollView.clientTop -
				(parseFloat(getComputedStyle(header).top) || 0);
			const limit = scrollView.scrollHeight - scrollView.clientHeight;
			startedAt ??= now;
			const elapsed = now - startedAt - scrollDelay;
			const reducedMotion = prefersReducedMotion.current;
			if (!reducedMotion && elapsed <= 0) {
				scrollFrame = requestAnimationFrame(scroll);
				return;
			}

			// If the panel is still limiting the scroll range, allow it time to finish growing.
			const target = Math.min(Math.max(0, top), limit);
			const minimumDuration = top > limit ? accordionDuration - scrollDelay + 20 : 100;
			scrollDuration ??= Math.min(
				360,
				scrollDurationMultiplier *
					Math.max(minimumDuration, Math.abs(target - start) / scrollPixelsPerMs)
			);
			const progress = reducedMotion ? 1 : Math.min(1, elapsed / scrollDuration);
			// Matches cubic-bezier(1/3, 0, 2/3, 1) on the panel animation.
			const easedProgress = easeInOut(progress);
			scrollView.scrollTop = start + (target - start) * easedProgress;
			lastPosition = scrollView.scrollTop;
			if (progress < 1) scrollFrame = requestAnimationFrame(scroll);
		}

		scrollFrame = requestAnimationFrame(scroll);
	}
	const switchRow = 'flex min-h-12 items-center justify-between gap-3';
	const detailPositions = $derived([
		{ value: 'top-left', label: t(m.top_left) },
		{ value: 'top-center', label: t(m.top_center) },
		{ value: 'top-right', label: t(m.top_right) },
		{ value: 'bottom-left', label: t(m.bottom_left) },
		{ value: 'bottom-center', label: t(m.bottom_center) },
		{ value: 'bottom-right', label: t(m.bottom_right) }
	]);
	type DetailAppearanceKey = 'difficultyAppearance' | 'dateAppearance' | 'titleAppearance';
	function setDetailPosition(key: DetailAppearanceKey, value: string) {
		const [position, align] = value.split('-');
		const appearance: PageDetailAppearance = {
			...layout[key],
			position: position === 'bottom' ? 'bottom' : 'top',
			align: align === 'left' || align === 'right' ? align : 'center'
		};
		update({ [key]: appearance });
	}
	function clampDetailSize(value: string) {
		return Math.min(36, Math.max(4, Number(value) || 9));
	}
	function setDetailColor(key: DetailAppearanceKey, color: string | undefined) {
		if (key === 'difficultyAppearance')
			update({ difficultyAppearance: { ...layout.difficultyAppearance, color } });
		else if (key === 'dateAppearance')
			update({ dateAppearance: { ...layout.dateAppearance, color } });
		else update({ titleAppearance: { ...layout.titleAppearance, color } });
	}
	const customColumns = $derived(layout.columns ?? plan.columns);
	const customRows = $derived(layout.rows ?? plan.rows);
	const guideChoices = $derived([
		{ value: 'lines', label: t(m.solid_lines) },
		{ value: 'dots', label: t(m.intersection_dots) },
		{ value: 'off', label: t(m.off) }
	]);
	const margins = {
		top: m.top_margin,
		right: m.right_margin,
		bottom: m.bottom_margin,
		left: m.left_margin
	} as const;
	const edges = Object.keys(margins) as (keyof typeof margins)[];
	const maximum = $derived(
		formatDimension(
			Math.floor(plan.maximum * (unit === 'in' ? 10000 / 25.4 : 100)) /
				(unit === 'in' ? 10000 / 25.4 : 100),
			unit
		)
	);
	const fitError = $derived(
		plan.problem === 'columns'
			? t(m.adjust_the_grid_size_or_select_a_layout)
			: plan.problem === 'space'
				? t(m.reduce_margins_gaps_or_puzzles_per_page)
				: plan.problem === 'width'
					? t(m.maximum_width_is_maximum_unit_reduce_the_width, {
							maximum,
							unit
						})
					: plan.problem === 'details'
						? t(m.page_details_too_wide)
						: plan.problem === 'border'
							? t(m.border_too_thick)
							: undefined
	);

	onMount(() => {
		canQueryFonts = typeof installedFontQuery() === 'function';
		return () => cancelAnimationFrame(scrollFrame);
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
		// Let the page planner choose the best-fitting grid for the requested count.
		update({ puzzlesPerPage, columns: undefined, rows: undefined });
	}

	async function showInstalledFonts() {
		const query = installedFontQuery();
		if (!query) return;
		loadingFonts = true;
		fontFeedback = undefined;
		try {
			installedFaces = (await query.call(window)).sort((a, b) =>
				a.fullName.localeCompare(b.fullName)
			);
			if (!installedFaces.length) fontFeedback = m.no_installed_fonts_are_available;
		} catch {
			fontFeedback = m.installed_fonts_couldnt_be_opened_you_can_still;
		} finally {
			loadingFonts = false;
		}
	}

	async function selectInstalledFont(name: string) {
		const face = installedFaces.find((font) => font.postscriptName === name);
		if (!face) return;
		loadingFonts = true;
		fontFeedback = undefined;
		try {
			const installedFont = await loadInstalledDigits(face);
			update({ font: 'installed', installedFont });
		} catch {
			fontFeedback = m.this_font_couldnt_be_loaded;
		} finally {
			loadingFonts = false;
		}
	}
</script>

{#snippet detailColor(key: DetailAppearanceKey, color: string | undefined)}
	<PageDetailColor
		label={key === 'difficultyAppearance'
			? t(m.print_difficulty)
			: key === 'dateAppearance'
				? t(m.print_date)
				: t(m.page_title)}
		{color}
		fallback={resolveColor(layout.colors, 'digits')}
		onChange={(value: string | undefined) => setDetailColor(key, value)}
	/>
{/snippet}

<fieldset {disabled} class="@container mt-5 min-w-0">
	<div class="mb-5 grid min-w-0">
		<div class="mb-4 grid min-w-0">
			<PageSelect
				label={t(m.puzzle_layout)}
				value={layout.density ?? 'custom'}
				options={layouts}
				onChange={chooseLayout}
			/>
			<SettingsReveal show={Boolean(layout.density)} swap class="pt-3">
				<p class="text-xs text-muted-foreground" aria-live="polite">
					{t(
						plan.puzzleCount === 1
							? m.columns_rows_grid_count_puzzle
							: m.columns_rows_grid_count_puzzles,
						{ columns: plan.columns, rows: plan.rows, count: plan.puzzleCount }
					)}
				</p>
			</SettingsReveal>
			<SettingsReveal show={!layout.density} swap class="pt-3">
				<PageNumberField
					label={t(m.puzzles_per_page)}
					required
					value={plan.puzzleCount}
					fallback={plan.puzzleCount}
					min={1}
					max={MAX_PUZZLES_PER_PAGE}
					debounce={350}
					onChange={setPuzzleCount}
				>
					{#snippet trailing()}
						<Popover.Root bind:open={gridOpen}>
							<Popover.Trigger
								aria-label={t(m.edit_grid)}
								aria-describedby={coverId + '-grid-size'}
								title={t(m.edit_grid)}
								class="flex h-8 items-center justify-center gap-2 rounded-sm px-2 text-sm text-muted-foreground tabular-nums hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-muted"
							>
								{#if plan.columns * plan.rows === plan.puzzleCount}
									<span class="text-xs">{plan.columns}×{plan.rows}</span>
								{/if}
								<span id={coverId + '-grid-size'} class="sr-only">
									{t(m.columns_columns_by_rows_rows, {
										columns: plan.columns,
										rows: plan.rows
									})}
								</span>
								<Grid2X2 class="size-4" aria-hidden="true" />
							</Popover.Trigger>
							<Popover.Content
								align="end"
								aria-label={t(m.custom_grid)}
								class="grid w-60 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
							>
								<div class="grid grid-cols-2 gap-3">
									<PageNumberField
										label={t(m.columns)}
										required
										value={customColumns}
										fallback={customColumns}
										min={1}
										max={Math.max(customColumns, Math.floor(MAX_PUZZLES_PER_PAGE / customRows))}
										onChange={(columns: number | undefined) =>
											resizeGrid(columns ?? customColumns, customRows)}
									>
										{#snippet labelPrefix()}
											<Columns3 class="mr-1 inline size-3.5" aria-hidden="true" />
										{/snippet}
									</PageNumberField>
									<PageNumberField
										label={t(m.rows)}
										required
										value={customRows}
										fallback={customRows}
										min={1}
										max={Math.max(customRows, Math.floor(MAX_PUZZLES_PER_PAGE / customColumns))}
										onChange={(rows: number | undefined) =>
											resizeGrid(customColumns, rows ?? customRows)}
									>
										{#snippet labelPrefix()}
											<Rows3 class="mr-1 inline size-3.5" aria-hidden="true" />
										{/snippet}
									</PageNumberField>
								</div>
							</Popover.Content>
						</Popover.Root>
					{/snippet}
				</PageNumberField>
			</SettingsReveal>
		</div>
		<PageSelect
			label={t(m.output)}
			value={layout.output}
			options={[
				{ value: 'pages', label: t(m.single_pages) },
				{ value: 'booklet', label: t(m.folded_booklet) }
			]}
			onChange={(output: string) => {
				if (output === 'pages' || output === 'booklet') update({ output });
			}}
		/>
		<SettingsReveal show={plan.booklet} class="pt-4">
			<div class={switchRow}>
				<Field.Label for={coverId}>{t(m.include_cover)}</Field.Label>
				<Switch
					id={coverId}
					checked={layout.cover}
					onCheckedChange={(cover: boolean) => update({ cover })}
				/>
			</div>
			<SettingsReveal show={layout.cover} class="pt-4">
				<Field.Field class="gap-1.5">
					<Field.Label for={coverId + '-title'}>{t(m.cover_title)}</Field.Label>
					<Input
						id={coverId + '-title'}
						maxlength={80}
						value={layout.coverTitle}
						oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
							update({ coverTitle: event.currentTarget.value })}
					/>
				</Field.Field>
			</SettingsReveal>
			<div class="grid gap-4 pt-4">
				<PageNumberField
					label={t(m.binding_inset)}
					{unit}
					max={20}
					required
					fallback={4}
					value={layout.bindingMm}
					onChange={(bindingMm: number | undefined) => update({ bindingMm: bindingMm ?? 4 })}
				/>
				<p class="text-xs text-muted-foreground">
					{t(m.use_double_sided_printing_in_the_print_dialog)}
				</p>
			</div>
		</SettingsReveal>
	</div>
	<Accordion.Root
		type="multiple"
		bind:ref={accordion}
		bind:value={openSections}
		onValueChange={changeOpenSections}
		style="--settings-accordion-duration: {accordionDuration}ms"
		class="gap-3 overflow-visible rounded-none border-0 [&_[data-slot=accordion-content]]:px-0 motion-safe:[&_[data-slot=accordion-content]]:[animation-duration:var(--settings-accordion-duration)] motion-safe:[&_[data-slot=accordion-content]]:[animation-timing-function:var(--settings-collapse-easing,cubic-bezier(0.33333,0,0.66667,1))] motion-reduce:[&_[data-slot=accordion-content]]:animate-none"
	>
		<Accordion.Item value="spacing" class={sectionClass}>
			<Accordion.Trigger class={headerClass} data-setting-trigger="spacing">
				<ChevronRight
					class="size-4 shrink-0 text-muted-foreground group-aria-expanded/accordion-trigger:rotate-90 motion-safe:transition-transform"
					aria-hidden="true"
				/>
				{t(m.spacing)}
			</Accordion.Trigger>
			<Accordion.Content class="px-0 pt-4 pb-2">
				<div class="mb-3 flex items-center justify-between gap-2">
					<span class="text-sm font-medium">{t(m.units)}</span><MeasurementUnits
						value={unit}
						onChange={onUnitChange}
					/>
				</div>
				<div class="grid min-w-0 gap-3 @min-[30rem]:grid-cols-2">
					<PageNumberField
						label={t(m.puzzle_width)}
						{unit}
						value={layout.puzzleWidthMm}
						fallback={Math.max(1, plan.cell)}
						min={1}
						max={1200}
						automatic
						error={plan.problem === 'width' || plan.problem === 'space' ? fitError : undefined}
						onChange={(puzzleWidthMm: number | undefined) => update({ puzzleWidthMm })}
					/>
					<div class="grid">
						<div class="mb-2 flex min-h-7 items-center justify-between gap-2">
							<span class="text-sm font-medium">{t(m.margins)}</span>
							<div class="flex items-center gap-1">
								{@render marginGuidesToggle()}
								{@render marginToggle()}
							</div>
						</div>
						<SettingsReveal show={!layout.edgeMargins} swap>
							<PageNumberField
								label={t(m.margins)}
								hideLabel
								{unit}
								max={120}
								value={layout.marginMm}
								fallback={plan.edges.top}
								onChange={(marginMm: number | undefined) => update({ marginMm })}
							/>
						</SettingsReveal>
						<SettingsReveal show={Boolean(layout.edgeMargins)} swap class="grid grid-cols-2 gap-3">
							{#each edges as edge (edge)}
								<PageNumberField
									label={t(margins[edge])}
									{unit}
									max={120}
									required
									value={layout.edgeMargins?.[edge] ?? plan.edges[edge]}
									fallback={plan.edges[edge]}
									onChange={(value: number | undefined) =>
										update({ edgeMargins: { ...plan.edges, [edge]: value ?? plan.edges[edge] } })}
								/>
							{/each}
						</SettingsReveal>
					</div>
					<PageNumberField
						label={t(m.horizontal_gap)}
						{unit}
						max={120}
						value={layout.horizontalGapMm}
						fallback={plan.gapX}
						onChange={(horizontalGapMm: number | undefined) => update({ horizontalGapMm })}
					/>
					<PageNumberField
						label={t(m.vertical_gap)}
						{unit}
						max={120}
						value={layout.verticalGapMm}
						fallback={plan.gapY}
						onChange={(verticalGapMm: number | undefined) => update({ verticalGapMm })}
					/>
					<PageSelect
						label={t(m.placement)}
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
			{#if fitError && (!openSections.includes('spacing') || (plan.problem !== 'space' && plan.problem !== 'width'))}
				<p class="pb-3 text-xs text-destructive" role="status">{fitError}</p>
			{/if}
		</Accordion.Item>
		<Accordion.Item value="puzzle-style" class={sectionClass}>
			<Accordion.Trigger class={headerClass} data-setting-trigger="puzzle-style">
				<ChevronRight
					class="size-4 shrink-0 text-muted-foreground group-aria-expanded/accordion-trigger:rotate-90 motion-safe:transition-transform"
					aria-hidden="true"
				/>
				{t(m.puzzle_style)}
			</Accordion.Trigger>
			<Accordion.Content class="px-0 pt-4 pb-2">
				<div class="grid min-w-0 gap-3 @min-[30rem]:grid-cols-2">
					<PageSelect
						label={t(m.board_style)}
						value={layout.boardStyle ?? 'default'}
						{disabled}
						options={[
							{ value: 'default', label: t(m.default_option) },
							{ value: 'minimal', label: t(m.minimal_board) }
						]}
						onChange={(boardStyle: string) => {
							if (boardStyle === 'default' || boardStyle === 'minimal') update({ boardStyle });
						}}
					/>
					<PageSelect
						label={t(m.clue_style)}
						value={layout.clueStyle ?? 'numbers'}
						{disabled}
						options={[
							{ value: 'numbers', label: t(m.number_clues) },
							{ value: 'dots', label: t(m.dots) },
							{ value: 'empty', label: t(m.empty) }
						]}
						onChange={(clueStyle: string) => {
							if (clueStyle === 'numbers' || clueStyle === 'dots' || clueStyle === 'empty')
								update({ clueStyle });
						}}
					/>
				</div>
				<SettingsReveal show={(layout.clueStyle ?? 'numbers') === 'numbers'} class="pt-3">
					<div class="grid min-w-0 @min-[30rem]:grid-cols-2 @min-[30rem]:gap-x-3">
						<PageSelect
							label={t(m.font)}
							value={layout.font}
							options={[
								...fontChoices,
								...(layout.installedFont
									? [{ value: 'installed', label: layout.installedFont.name }]
									: [])
							]}
							onChange={(font: string) => {
								if (
									font === 'sans' ||
									font === 'serif' ||
									font === 'mono' ||
									font === 'comic' ||
									font === 'installed'
								)
									update({ font });
							}}
						/>
						<SettingsReveal show={layout.font === 'sans'} class="pt-3 @min-[30rem]:pt-0">
							<PageSelect
								label={t(m.font_weight)}
								{disabled}
								value={String(layout.fontWeight ?? DEFAULT_DIGIT_WEIGHT)}
								options={weightOptions}
								onChange={(weight) =>
									update({ fontWeight: Number(weight) as PageSettings['fontWeight'] })}
							/>
						</SettingsReveal>
					</div>
					<SettingsReveal show={installedFaces.length > 0} swap class="pt-3">
						<PageSelect
							label={t(m.installed_fonts)}
							value=""
							disabled={loadingFonts || disabled}
							options={installedFaces.map((font) => ({
								value: font.postscriptName,
								label: font.fullName
							}))}
							onChange={selectInstalledFont}
						/>
					</SettingsReveal>
					<SettingsReveal show={canQueryFonts && installedFaces.length === 0} swap class="pt-3">
						<Button
							variant="ghost"
							size="sm"
							class="w-fit"
							onclick={showInstalledFonts}
							disabled={loadingFonts}
						>
							{t(m.use_installed_fonts)}
						</Button>
					</SettingsReveal>
					{#if fontFeedback}<p class="pt-3 text-xs text-muted-foreground" role="status">
							{t(fontFeedback)}
						</p>{/if}
				</SettingsReveal>
				<SettingsReveal show={layout.clueStyle !== 'empty'} class="pt-3">
					<PageNumberField
						label={t(m.clue_size)}
						unit="%"
						value={layout.clueScalePercent ?? 100}
						fallback={100}
						min={MIN_CLUE_SCALE_PERCENT}
						max={MAX_CLUE_SCALE_PERCENT}
						required
						onChange={(clueScalePercent: number | undefined) => update({ clueScalePercent })}
					/>
				</SettingsReveal>
				<div class="grid min-w-0 gap-3 pt-3 @min-[30rem]:grid-cols-2">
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
						label={t(m.outer_border_width)}
						unit="pt"
						value={layout.borderPt}
						fallback={Math.max(
							0,
							(plan.cell * 72) / ((layout.boardStyle === 'minimal' ? 148.5 : 150) * 25.4)
						)}
						max={5}
						automatic
						onChange={(borderPt: number | undefined) => update({ borderPt })}
					/>
					<SettingsReveal show={layout.boardStyle !== 'minimal'}>
						<PageSelect
							label={t(m.cell_guides)}
							value={layout.cellGuides}
							options={guideChoices}
							onChange={(cellGuides: string) => {
								if (cellGuides === 'lines' || cellGuides === 'dots' || cellGuides === 'off')
									update({ cellGuides });
							}}
						/>
					</SettingsReveal>
				</div>
			</Accordion.Content>
		</Accordion.Item>
		<Accordion.Item value="page-details" class={sectionClass}>
			<Accordion.Trigger class={headerClass} data-setting-trigger="page-details">
				<ChevronRight
					class="size-4 shrink-0 text-muted-foreground group-aria-expanded/accordion-trigger:rotate-90 motion-safe:transition-transform"
					aria-hidden="true"
				/>
				{t(m.page_details)}
			</Accordion.Trigger>
			<Accordion.Content class="grid gap-3 px-0 pt-3 pb-2">
				<div class={switchRow}>
					<Field.Label for={coverId + '-show-title'}>{t(m.page_title)}</Field.Label>
					<div class="flex shrink-0 items-center">
						<SettingsReveal show={layout.showTitle} inline class="pr-2">
							<PageDetailConfig label={t(m.page_title)}>
								<Input
									aria-label={t(m.page_title)}
									maxlength={60}
									value={layout.pageTitle}
									oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
										update({ pageTitle: event.currentTarget.value })}
								/>
								<PageSelect
									label={t(m.position)}
									value={layout.titleAppearance.position + '-' + layout.titleAppearance.align}
									options={detailPositions}
									onChange={(value: string) => setDetailPosition('titleAppearance', value)}
								/>
								<label class="grid gap-1 text-sm">
									{t(m.detail_font_size)}<Input
										type="number"
										min={4}
										max={36}
										step={0.5}
										value={layout.titleAppearance.fontSize}
										oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
											update({
												titleAppearance: {
													...layout.titleAppearance,
													fontSize: clampDetailSize(event.currentTarget.value)
												}
											})}
									/>
								</label>
								{@render detailColor('titleAppearance', layout.titleAppearance.color)}
							</PageDetailConfig>
						</SettingsReveal>
						<Switch
							id={coverId + '-show-title'}
							checked={layout.showTitle}
							onCheckedChange={(showTitle: boolean) => update({ showTitle })}
						/>
					</div>
				</div>

				<div class={switchRow}>
					<Field.Label for={coverId + '-show-difficulty'}>{t(m.print_difficulty)}</Field.Label>
					<div class="flex shrink-0 items-center">
						<SettingsReveal show={layout.showDifficulty} inline class="pr-2">
							<PageDetailConfig label={t(m.print_difficulty)}>
								<PageSelect
									label={t(m.position)}
									value={layout.difficultyAppearance.position +
										'-' +
										layout.difficultyAppearance.align}
									options={detailPositions}
									onChange={(value: string) => setDetailPosition('difficultyAppearance', value)}
								/>
								<label class="grid gap-1 text-sm">
									{t(m.detail_font_size)}<Input
										type="number"
										min={4}
										max={36}
										step={0.5}
										value={layout.difficultyAppearance.fontSize}
										oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
											update({
												difficultyAppearance: {
													...layout.difficultyAppearance,
													fontSize: clampDetailSize(event.currentTarget.value)
												}
											})}
									/>
								</label>
								{@render detailColor('difficultyAppearance', layout.difficultyAppearance.color)}
							</PageDetailConfig>
						</SettingsReveal>
						<Switch
							id={coverId + '-show-difficulty'}
							checked={layout.showDifficulty}
							onCheckedChange={(showDifficulty: boolean) => update({ showDifficulty })}
						/>
					</div>
				</div>

				<div class={switchRow}>
					<Field.Label for={coverId + '-show-date'}>{t(m.print_date)}</Field.Label>
					<div class="flex shrink-0 items-center">
						<SettingsReveal show={layout.showDate} inline class="pr-2">
							<PageDetailConfig label={t(m.print_date)}>
								<PageSelect
									label={t(m.date_format)}
									value={layout.dateFormat}
									options={[
										{ value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
										{ value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
										{ value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' }
									]}
									onChange={(dateFormat: string) =>
										update({
											dateFormat:
												dateFormat === 'MM/DD/YYYY' || dateFormat === 'DD/MM/YYYY'
													? dateFormat
													: 'YYYY-MM-DD'
										})}
								/>
								<PageSelect
									label={t(m.position)}
									value={layout.dateAppearance.position + '-' + layout.dateAppearance.align}
									options={detailPositions}
									onChange={(value: string) => setDetailPosition('dateAppearance', value)}
								/>
								<label class="grid gap-1 text-sm">
									{t(m.detail_font_size)}<Input
										type="number"
										min={4}
										max={36}
										step={0.5}
										value={layout.dateAppearance.fontSize}
										oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
											update({
												dateAppearance: {
													...layout.dateAppearance,
													fontSize: clampDetailSize(event.currentTarget.value)
												}
											})}
									/>
								</label>
								{@render detailColor('dateAppearance', layout.dateAppearance.color)}
							</PageDetailConfig>
						</SettingsReveal>
						<Switch
							id={coverId + '-show-date'}
							checked={layout.showDate}
							onCheckedChange={(showDate: boolean) => update({ showDate })}
						/>
					</div>
				</div>

				<div class={switchRow}>
					<Field.Label for={coverId + '-page-numbers'}>{t(m.page_numbers)}</Field.Label>
					<div class="flex shrink-0 items-center">
						<SettingsReveal show={layout.pageNumbers} inline class="pr-2">
							<NumberAppearanceControl
								label={t(m.page_numbers)}
								style={layout.pageNumberStyle}
								digitColor={resolveColor(layout.colors, 'digits')}
								onChange={(pageNumberStyle: NumberAppearance) => update({ pageNumberStyle })}
							>
								<PageSelect
									label={t(m.page_number_format)}
									value={layout.pageNumberFormat ?? 'fraction'}
									options={[
										{ value: 'number', label: '1' },
										{ value: 'fraction', label: '1/10' }
									]}
									onChange={(value: string) =>
										update({
											pageNumberFormat: value === 'number' ? 'number' : undefined
										})}
								/>
							</NumberAppearanceControl>
						</SettingsReveal>
						<Switch
							id={coverId + '-page-numbers'}
							checked={layout.pageNumbers}
							onCheckedChange={(pageNumbers: boolean) => update({ pageNumbers })}
						/>
					</div>
				</div>

				<div class={switchRow}>
					<Field.Label for={coverId + '-puzzle-numbers'}>{t(m.puzzle_numbers)}</Field.Label>
					<div class="flex shrink-0 items-center">
						<SettingsReveal show={layout.puzzleNumbers} inline class="pr-2">
							<NumberAppearanceControl
								label={t(m.puzzle_numbers)}
								style={layout.puzzleNumberStyle}
								digitColor={resolveColor(layout.colors, 'digits')}
								onChange={(puzzleNumberStyle: NumberAppearance) => update({ puzzleNumberStyle })}
							/>
						</SettingsReveal>
						<Switch
							id={coverId + '-puzzle-numbers'}
							checked={layout.puzzleNumbers}
							onCheckedChange={(puzzleNumbers: boolean) => update({ puzzleNumbers })}
						/>
					</div>
				</div>

				<PageSelect
					label={t(m.print_language)}
					value={layout.printLanguage ?? 'app'}
					triggerLabel={(layout.printLanguage ?? 'app') === 'app'
						? `${t(m.same_as_app)} (${languages[language.locale]})`
						: undefined}
					options={[
						{ value: 'app', label: t(m.same_as_app), icon: flags[language.locale] },
						{ value: 'en', label: 'English', icon: unitedStates },
						{ value: 'id', label: 'Bahasa Indonesia', icon: indonesia },
						{ value: 'es', label: 'Español', icon: spain },
						{ value: 'pt-BR', label: 'Português (Brasil)', icon: brazil },
						{ value: 'fr', label: 'Français', icon: france },
						{ value: 'de', label: 'Deutsch', icon: germany },
						{ value: 'ja', label: '日本語', icon: japan }
					]}
					{disabled}
					onChange={(printLanguage: string) => {
						if (['app', 'en', 'id', 'es', 'pt-BR', 'fr', 'de', 'ja'].includes(printLanguage))
							update({ printLanguage: printLanguage as PageSettings['printLanguage'] });
					}}
				/>
				<div class="grid min-w-0">
					<PageSelect
						label={t(m.font)}
						value={layout.detailFont ?? 'digits'}
						options={[
							{
								value: 'digits',
								label: t(m.use_sudoku_font),
								fontFamily: detailDigitChoice?.fontFamily,
								styleLabel: Boolean(detailDigitChoice),
								weight: layout.font === 'sans' ? (layout.fontWeight ?? DEFAULT_DIGIT_WEIGHT) : 400
							},
							...fontChoices.map(({ value, label, fontFamily }) => ({
								value,
								label,
								fontFamily,
								styleLabel: true,
								weight: value === 'sans' ? (layout.detailFontWeight ?? DEFAULT_DETAIL_WEIGHT) : 400
							}))
						]}
						{disabled}
						onChange={(detailFont: string) => {
							if (
								detailFont === 'digits' ||
								detailFont === 'sans' ||
								detailFont === 'serif' ||
								detailFont === 'mono' ||
								detailFont === 'comic'
							)
								update({ detailFont });
						}}
					/>
					<SettingsReveal show={(layout.detailFont ?? 'digits') === 'sans'} class="pt-3">
						<PageSelect
							label={t(m.font_weight)}
							value={String(layout.detailFontWeight ?? DEFAULT_DETAIL_WEIGHT)}
							options={weightOptions}
							{disabled}
							onChange={(weight) =>
								update({ detailFontWeight: Number(weight) as PageSettings['fontWeight'] })}
						/>
					</SettingsReveal>
				</div>
				<div>
					<PageSelect
						label={t(m.shared_position_layout)}
						value={layout.detailArrangement ?? 'inline'}
						options={[
							{ value: 'inline', label: t(m.details_inline) },
							{ value: 'stacked', label: t(m.details_stacked) }
						]}
						{disabled}
						onChange={(detailArrangement: string) => {
							if (detailArrangement === 'inline' || detailArrangement === 'stacked')
								update({ detailArrangement });
						}}
					/>
					<SettingsReveal
						show={layout.showTitle ||
							layout.showDifficulty ||
							layout.showDate ||
							layout.pageNumbers}
						class="grid min-w-0 grid-cols-2 gap-3 pt-3"
					>
						<PageNumberField
							label={t(m.header_gap)}
							{unit}
							value={layout.headerGapMm}
							fallback={plan.defaultDetailGap}
							max={120}
							onChange={(headerGapMm: number | undefined) => update({ headerGapMm })}
						/>
						<PageNumberField
							label={t(m.footer_gap)}
							{unit}
							value={layout.footerGapMm}
							fallback={plan.defaultDetailGap}
							max={120}
							onChange={(footerGapMm: number | undefined) => update({ footerGapMm })}
						/>
					</SettingsReveal>
				</div>
			</Accordion.Content>
		</Accordion.Item>
		<Accordion.Item value="advanced" class={sectionClass}>
			<Accordion.Trigger class={headerClass} data-setting-trigger="advanced">
				<ChevronRight
					class="size-4 shrink-0 text-muted-foreground group-aria-expanded/accordion-trigger:rotate-90 motion-safe:transition-transform"
					aria-hidden="true"
				/>
				{t(m.advanced_settings)}
			</Accordion.Trigger>
			<Accordion.Content class="px-0 pt-3 pb-2">
				{@render advancedSettings()}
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
					variant={layout.edgeMargins ? 'ghost' : 'secondary'}
					class="size-7"
					aria-label={t(m.edit_margins_independently)}
					aria-pressed={Boolean(layout.edgeMargins)}
					onclick={() =>
						update(
							layout.edgeMargins
								? { marginMm: plan.edges.top, edgeMargins: undefined }
								: { edgeMargins: { ...plan.edges } }
						)}
				>
					{#if layout.edgeMargins}<Unlink2 class="size-4" aria-hidden="true" />{:else}<Link2
							class="size-4"
							aria-hidden="true"
						/>{/if}
				</Button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>
			{layout.edgeMargins ? t(m.link_margins) : t(m.edit_each_side)}
		</Tooltip.Content>
	</Tooltip.Root>
{/snippet}

{#snippet marginGuidesToggle()}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					size="icon-sm"
					variant={guides ? 'secondary' : 'ghost'}
					class="size-7"
					aria-label={t(m.margin_guides)}
					aria-pressed={guides}
					onclick={() => onGuidesChange(!guides)}
				>
					<GridLines class="size-4" aria-hidden="true" />
				</Button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{t(m.margin_guides)}</Tooltip.Content>
	</Tooltip.Root>
{/snippet}
