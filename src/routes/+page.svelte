<script lang="ts">
	import PreviewPage from '#lib/components/preview-page.svelte';
	import { createPuzzleBook, paginatePuzzles, previewPuzzles } from '#lib/bulkdoku/book.js';
	import {
		createPagePng,
		createPageSvg,
		createZip,
		type DownloadFormat
	} from '#lib/bulkdoku/image-export.js';
	import { readLatestBook, saveLatestBook, type CompletedBook } from '#lib/bulkdoku/latest-book.js';
	import {
		DEFAULT_CUSTOM_PAPER_SIZE,
		formatDimension,
		paperUnit,
		isCustomPaperSize,
		PAPER_SIZE_GROUPS
	} from '#lib/bulkdoku/paper-sizes.js';
	import {
		pageFolios,
		planPage,
		viewDimensions,
		viewPageCount,
		type PagePlan,
		type PageView
	} from '#lib/bulkdoku/puzzle-layout.js';
	import {
		DEFAULT_PAGE_SETTINGS,
		MAX_PUZZLES_PER_PAGE,
		normalizePageSettings,
		puzzlesPerPage
	} from '#lib/bulkdoku/page-settings.js';
	import { prepareCoverArtwork, prepareDigitFont } from '#lib/bulkdoku/page-fonts.js';
	import type { CoverArtwork, DigitFont } from '#lib/bulkdoku/glyphs.js';
	import { createPdf } from '#lib/bulkdoku/pdf.js';
	import {
		DEFAULT_SETTINGS,
		MAX_PAGE_COUNT,
		normalizePageCount,
		readSettings,
		saveSettings
	} from '#lib/bulkdoku/settings.js';
	import type {
		GeneratorSettings,
		MeasurementUnit,
		PageSettings,
		PaperSize
	} from '#lib/bulkdoku/types.js';
	import {
		readSelectedPresetId,
		readUserPresets,
		saveSelectedPresetId,
		saveUserPresets,
		type UserPreset
	} from '#lib/bulkdoku/user-presets.js';
	import Logotype from '#lib/components/brand/logotype.svelte';
	import DownloadActions from '#lib/components/download-actions.svelte';
	import CountInput from '#lib/components/count-input.svelte';
	import MeasurementUnits from '#lib/components/measurement-units.svelte';
	import PageLayoutSettings from '#lib/components/page-layout-settings.svelte';
	import LoadingScreen from '#lib/components/loading-screen.svelte';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Command from '#lib/components/ui/command/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { DIFFICULTIES, DIFFICULTY_LEVELS } from '#lib/sudoku/presets.js';
	import { resolve } from '$app/paths';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Scan from '@lucide/svelte/icons/scan';
	import Ban from '@lucide/svelte/icons/ban';
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Copy from '@lucide/svelte/icons/copy';
	import Download from '@lucide/svelte/icons/download';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import Minimize2 from '@lucide/svelte/icons/minimize-2';
	import Minus from '@lucide/svelte/icons/minus';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import RectangleHorizontal from '@lucide/svelte/icons/rectangle-horizontal';
	import RectangleVertical from '@lucide/svelte/icons/rectangle-vertical';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Search from '@lucide/svelte/icons/search';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import ZoomOut from '@lucide/svelte/icons/zoom-out';
	import NumberFlow from '@number-flow/svelte';
	import { flushSync, onDestroy, onMount, tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';
	import { SvelteMap } from 'svelte/reactivity';
	import { fade, fly } from 'svelte/transition';

	let settingsReady = $state(false);
	let initialLoadComplete = $state(false);
	let presetsReady = $state(false);
	let settingsPanel = $state<HTMLElement | null>(null);
	let generatorImport: Promise<typeof import('#lib/sudoku/pool.js')> | undefined;
	let settings = $state<GeneratorSettings>({ ...DEFAULT_SETTINGS });
	let customPaperSizeDialogOpen = $state(false);
	const customUnit = $derived(
		settings.unit ?? paperUnit(customPaperSizeDialogOpen ? 'Custom' : settings.paperSize)
	);
	let customWidthMm = $state(210);
	let customHeightMm = $state(297);
	let guides = $state(false);
	let previewView = $state<PageView>('print');
	let lastFittingPlan = $state.raw<PagePlan>();
	let draftFont = $state.raw<{ choice: PageSettings['font']; data?: DigitFont }>({
		choice: 'classic'
	});
	let draftCover = $state.raw<{ title: string; data?: CoverArtwork }>();
	const MAX_PUZZLES_PER_BOOK = 35_000;
	let customWidthInput = $state<string | number | undefined>('210');
	let customHeightInput = $state<string | number | undefined>('297');
	let paperSizePickerOpen = $state(false);
	let userPresets = $state<UserPreset[]>([]);
	let selectedPresetId = $state<string | null>(null);
	let presetMenuOpen = $state(false);
	let presetMenuAlignOffset = $state(0);
	let presetActionsOpen = $state(false);
	let presetItemActionsOpen = $state(false);
	let presetItemActionId = $state<string | null>(null);
	let presetRowActionsOpenId = $state<string | null>(null);
	let presetConfirmationOpen = $state(false);
	let presetConfirmationAction = $state<'delete' | 'reset' | null>(null);
	let pendingDeletePresetId = $state<string | null>(null);
	let pendingDeletePresetName = $state<string | null>(null);
	let renamePresetDialogOpen = $state(false);
	let presetSearch = $state('');
	let draggingPresetId = $state<string | null>(null);
	let presetDragIndex = $state<number | null>(null);
	let presetDragOffsetY = $state(0);
	let presetPointerGesture = $state.raw<{
		id: string;
		pointerId: number;
		startIndex: number;
		positions: Array<{ id: string; center: number; height: number }>;
		x: number;
		y: number;
		lastY: number;
		pointerType: string;
		mode: 'pending' | 'scroll' | 'drag' | 'drawer';
		list: HTMLElement;
		target: HTMLElement;
		holdTimer: number | null;
	} | null>(null);
	let suppressPresetSelection = $state(false);
	let lastPresetTriggerPress: { target: HTMLElement; time: number } | null = null;
	let editingPresetId = $state<string | null>(null);
	let presetNameDraft = $state('');
	let presetNameInput = $state<HTMLInputElement | null>(null);
	let renamePresetDialogInput = $state<HTMLInputElement | null>(null);
	const selectedPreset = $derived(userPresets.find((preset) => preset.id === selectedPresetId));
	const editingPreset = $derived(userPresets.find((preset) => preset.id === editingPresetId));
	const presetItemActionTarget = $derived(
		userPresets.find((preset) => preset.id === presetItemActionId)
	);
	const filteredUserPresets = $derived.by(() => {
		const query = presetSearch.trim().toLocaleLowerCase();
		return query
			? userPresets.filter((preset) => preset.name.toLocaleLowerCase().includes(query))
			: userPresets;
	});
	let completed = $state.raw<CompletedBook>();
	let printReady = $state(false);
	let pageNumber = $state(1);
	let pageInput = $state('1');
	let exportPageScope = $state<'all' | 'current' | 'custom'>('all');
	let exportCustomPageRange = $state('');
	let zoom = $state(100);
	let pan = $state({ x: 0, y: 0 });
	let isMobilePreview = $state(false);
	let isPanning = $state(false);
	let wheelZoomTarget = $state(100);
	let wheelPanTarget = { x: 0, y: 0 };
	let wheelAnchor: { x: number; y: number; pageX: number; pageY: number } | undefined;
	let wheelViewport: HTMLElement | undefined;
	let wheelAnimationFrame: number | undefined;
	let lastWheelAnimationTime = 0;
	let wheelAnimationTimeConstant = 45;
	const activePointers = new SvelteMap<number, { x: number; y: number }>();
	type PresetTriggerProps = Record<string, unknown> & {
		onpointerdown?: (event: PointerEvent) => void;
		onpointerup?: (event: PointerEvent) => void;
	};
	let dragStart: { x: number; y: number; panX: number; panY: number } | undefined;
	let pinchStart:
		| { distance: number; zoom: number; x: number; y: number; panX: number; panY: number }
		| undefined;
	let touchStart: { x: number; y: number; time: number } | undefined;
	let lastTouchTap: { x: number; y: number; time: number; zoom: number } | undefined;
	let hadMultiTouchGesture = false;
	let lastPreviewClick: { x: number; y: number; time: number; zoom: number } | undefined;
	let suppressPreviewClick = false;
	const MIN_VISIBLE_PAGE_PX = 96;
	const MOBILE_FIT_EDGE_GAP_PX = 8;
	const PROGRESS_STATUS_DELAY_MS = 500;
	const TOUCH_TAP_MAX_DURATION_MS = 500;
	const TOUCH_DOUBLE_TAP_DELAY_MS = 350;
	const TOUCH_TAP_MOVEMENT_PX = 8;
	const TOUCH_DOUBLE_TAP_DISTANCE_PX = 36;
	const GENERATION_NOTICE_DURATION_MS = 5000;
	let progress = $state({ completed: 0, total: 0 });
	let puzzlesPerSec = $state(0);
	let etaSeconds = $state<number | null>(null);
	let showProgressStatus = $state(false);
	let stage = $state<'preparing' | 'generating' | 'pdf'>('preparing');
	let pdfProgress = $state({ completed: 0, total: 1 });
	let activeRun = $state.raw<AbortController>();
	let savingBook = $state(false);
	type GenerationNotice =
		| {
				status: 'complete';
				puzzleCount: number;
				pageCount: number;
				difficulty: GeneratorSettings['difficulty'];
				durationMs: number;
		  }
		| { status: 'cancelled' };
	let generationNotice = $state<GenerationNotice | null>(null);
	let generationNoticeTimeout: number | undefined;
	let generationNoticeRemainingMs = 0;
	let generationNoticeDeadline = 0;
	const isGenerating = $derived(activeRun !== undefined);
	const difficultyToneClasses: Record<string, string> = {
		emerald: 'bg-emerald-600',
		lime: 'bg-lime-600',
		amber: 'bg-amber-500',
		orange: 'bg-orange-500',
		red: 'bg-red-500'
	};
	const difficultyBadgeClasses: Record<string, string> = {
		emerald: 'border-emerald-600/25 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300',
		lime: 'border-lime-600/25 bg-lime-600/10 text-lime-800 dark:text-lime-300',
		amber: 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300',
		orange: 'border-orange-600/25 bg-orange-600/10 text-orange-800 dark:text-orange-300',
		red: 'border-red-500/25 bg-red-500/10 text-red-800 dark:text-red-300'
	};
	let settingsPaneSize = $state(50);
	let isResizingSettings = false;
	let resizePointerId: number | undefined;
	let resizeStart: { clientY: number; paneSize: number; workspaceHeight: number } | undefined;
	let pendingResizeClientY: number | undefined;
	let resizeAnimationFrame: number | undefined;
	const pageSettings = $derived(settings.layout ?? DEFAULT_PAGE_SETTINGS);
	const draftPlan = $derived(planPage(settings));
	const defaultPlan = planPage(DEFAULT_SETTINGS);
	const previewPlan = $derived(draftPlan.problem ? (lastFittingPlan ?? defaultPlan) : draftPlan);
	const completedPlan = $derived(completed ? planPage(completed.book.settings) : undefined);
	const completedPuzzles = $derived(completed?.book.pages.flatMap((page) => page.puzzles) ?? []);
	const previewPageCount = $derived(settings.pageCount);
	const pageCount = $derived(viewPageCount(previewPlan, previewPageCount, previewView));
	const exportPageCount = $derived(
		completedPlan && completed ? viewPageCount(completedPlan, completed.book.pages.length) : 0
	);
	const exportPageNumber = $derived.by(() => {
		if (!completed || !completedPlan) return 1;
		if (previewView === 'reading' && completedPlan.booklet && !pendingDocumentSettings) {
			for (let side = 0; side < exportPageCount; side++)
				if (pageFolios(completedPlan, completed.book.pages.length, side).includes(pageNumber))
					return side + 1;
		}
		return Math.max(1, Math.min(pageNumber, exportPageCount));
	});
	const pendingDocumentSettings = $derived(
		Boolean(completed && documentKey(settings) !== documentKey(completed.book.settings))
	);
	const puzzleCount = $derived(settings.pageCount * pageSettings.puzzlesPerPage);
	const batchTooLarge = $derived(puzzleCount > MAX_PUZZLES_PER_BOOK);
	const canApplyLayout = $derived(
		pendingDocumentSettings &&
			completed?.book.settings.difficulty === settings.difficulty &&
			completedPuzzles.length >= puzzleCount
	);
	const bookletSide = $derived(previewPlan.booklet && previewView === 'print');
	const { width: paperWidthMm, height: paperHeightMm } = $derived(
		viewDimensions(previewPlan, previewView)
	);
	const paperRatio = $derived(`${paperWidthMm} / ${paperHeightMm}`);
	const paperRatioValue = $derived(paperWidthMm / paperHeightMm);
	const previewDrawing = $derived.by(() => {
		const count = previewPlan.style.puzzlesPerPage;
		const sameDifficulty = completed?.book.settings.difficulty === settings.difficulty;
		const available = sameDifficulty ? completedPuzzles : [];
		return {
			plan: previewPlan,
			puzzlePageCount: previewPageCount,
			index: Math.min(pageNumber, pageCount) - 1,
			view: previewView,
			puzzles: (index: number) => previewPuzzles(count, index * count, available),
			digitFont:
				previewPlan.style.font === 'installed'
					? previewPlan.style.installedFont
					: draftFont.choice === previewPlan.style.font
						? draftFont.data
						: undefined,
			coverArtwork:
				draftCover?.title === previewPlan.style.coverTitle ? draftCover?.data : undefined,
			guides
		};
	});
	const customPaperDimensionsLabel = $derived.by(() => {
		const { widthMm, heightMm } = settings.customPaperSize ?? DEFAULT_CUSTOM_PAPER_SIZE;
		const { sheetWidth, sheetHeight } = draftPlan;
		const [width, height] =
			settings.paperSize === 'Custom' ? [sheetWidth, sheetHeight] : [widthMm, heightMm];
		return `${formatDimension(width, customUnit)} × ${formatDimension(height, customUnit)} ${customUnit}`;
	});
	const customPaperSizeTriggerLabel = $derived(
		settings.paperSize === 'Custom' ? `Custom (${customPaperDimensionsLabel})` : settings.paperSize
	);
	const customWidthDraftValid = $derived(
		isCustomPaperSize({ widthMm: customWidthMm, heightMm: 210 })
	);
	const customHeightDraftValid = $derived(
		isCustomPaperSize({ widthMm: 210, heightMm: customHeightMm })
	);
	const customPaperSizeDraftValid = $derived(customWidthDraftValid && customHeightDraftValid);

	function documentKey(value: GeneratorSettings) {
		return JSON.stringify([
			value.pageCount,
			value.difficulty,
			value.paperSize,
			value.paperSize === 'Custom' ? value.customPaperSize : undefined,
			value.orientation,
			normalizePageSettings(value.layout ?? DEFAULT_PAGE_SETTINGS)
		]);
	}

	let requestedFont: PageSettings['font'] | undefined;
	let requestedCover: string | undefined;

	function refreshPreview() {
		if (!draftPlan.problem) lastFittingPlan = draftPlan;
		const { font, output, cover, coverTitle } = previewPlan.style;
		if (font !== requestedFont) {
			requestedFont = font;
			if (font !== 'classic' && font !== 'installed') {
				void prepareDigitFont({ ...DEFAULT_PAGE_SETTINGS, font })
					.then((data) => {
						if (requestedFont === font) draftFont = { choice: font, data };
					})
					.catch(() => {
						if (requestedFont !== font) return;
						requestedFont = undefined;
						toast.error('Could not preview the selected font.');
					});
			}
		}
		const title = output === 'booklet' && cover ? coverTitle : undefined;
		if (title !== requestedCover) {
			requestedCover = title;
			if (title !== undefined) {
				void prepareCoverArtwork({ ...DEFAULT_PAGE_SETTINGS, output, cover, coverTitle })
					.then((data) => {
						if (requestedCover === title) draftCover = { title, data };
					})
					.catch(() => {
						if (requestedCover !== title) return;
						requestedCover = undefined;
						toast.error('Could not preview the cover.');
					});
			}
		}
	}

	function setPageSettings(layout: PageSettings) {
		if (layout.output !== pageSettings.output) previewView = 'print';
		settings.layout = layout;
		persistSettings();
	}

	function switchPreviewView() {
		previewView = previewView === 'print' ? 'reading' : 'print';
		goToPage(1);
		void tick().then(alignMobilePreview);
	}

	const printStyleId = 'bulkdoku-print-page-size';

	function syncCustomDimensionInputs() {
		const dimensions = settings.customPaperSize ?? DEFAULT_CUSTOM_PAPER_SIZE;
		[customWidthMm, customHeightMm] =
			settings.orientation === 'landscape'
				? [dimensions.heightMm, dimensions.widthMm]
				: [dimensions.widthMm, dimensions.heightMm];
		customWidthInput = formatDimension(customWidthMm, customUnit);
		customHeightInput = formatDimension(customHeightMm, customUnit);
	}

	function customDimensionToMm(value: number): number {
		return customUnit === 'in' ? value * 25.4 : value;
	}

	function selectPaperSize(value: PaperSize) {
		paperSizePickerOpen = false;
		if (value === 'Custom') {
			openCustomPaperSizeDialog();
		} else {
			settings.paperSize = value;
			persistSettings();
		}
	}

	function openCustomPaperSizeDialog() {
		customPaperSizeDialogOpen = true;
		syncCustomDimensionInputs();
	}

	function handleCustomPaperSizeDialogOpenChange(open: boolean) {
		customPaperSizeDialogOpen = open;
	}

	function saveCustomPaperSize() {
		const dimensions =
			settings.orientation === 'landscape'
				? { widthMm: customHeightMm, heightMm: customWidthMm }
				: { widthMm: customWidthMm, heightMm: customHeightMm };
		if (!isCustomPaperSize(dimensions)) return;
		settings.customPaperSize = dimensions;
		settings.paperSize = 'Custom';
		persistSettings();
		handleCustomPaperSizeDialogOpenChange(false);
	}

	function setCustomUnit(unit: MeasurementUnit) {
		if (unit === customUnit) return;
		settings.unit = unit;
		if (Number.isFinite(customWidthMm)) customWidthInput = formatDimension(customWidthMm, unit);
		if (Number.isFinite(customHeightMm)) customHeightInput = formatDimension(customHeightMm, unit);
		persistSettings();
	}

	function setPrintPageStyles() {
		let style = document.getElementById(printStyleId) as HTMLStyleElement | null;
		if (!style) {
			style = document.createElement('style');
			style.id = printStyleId;
			document.head.append(style);
		}
		if (!completedPlan) return;
		style.textContent = `@page bulkdoku { margin: 0; size: ${completedPlan.sheetWidth}mm ${completedPlan.sheetHeight}mm; }`;
		document.documentElement.style.setProperty('page', 'bulkdoku');
	}

	function printBook() {
		if (!completed) return;
		window.print();
	}

	function loadGenerator() {
		return (generatorImport ??= import('#lib/sudoku/pool.js').catch((error: unknown) => {
			generatorImport = undefined;
			throw error;
		}));
	}

	function getFitPan(viewport?: HTMLElement) {
		viewport ??= document.querySelector<HTMLElement>('[data-preview-viewport]') ?? undefined;
		const page = viewport?.querySelector<HTMLElement>('.paper-wrap');
		const pageContent = page?.querySelector<HTMLElement>('button');
		if (
			!isMobilePreview ||
			!viewport ||
			!page ||
			!pageContent ||
			!window.matchMedia('(orientation: portrait)').matches
		) {
			return { x: 0, y: 0 };
		}
		const topGap = viewport.clientWidth * 0.03;
		const viewportTop = viewport.getBoundingClientRect().top;
		const pageTop = pageContent.getBoundingClientRect().top - viewportTop;
		return { x: 0, y: pan.y + topGap - pageTop };
	}

	function alignMobilePreview() {
		if (isMobilePreview && zoom === 100) pan = getFitPan();
	}

	onMount(() => {
		settings = readSettings();
		syncCustomDimensionInputs();
		refreshPreview();
		userPresets = readUserPresets();
		const savedPresetId = readSelectedPresetId();
		selectedPresetId = userPresets.some((preset) => preset.id === savedPresetId)
			? savedPresetId
			: null;
		if (selectedPresetId !== savedPresetId) saveSelectedPresetId(null);
		presetsReady = true;
		let mounted = true;
		let idlePreload: number | undefined;
		let timedPreload: number | undefined;
		const mobileMedia = window.matchMedia('(width < 48rem)');
		const syncPreviewMode = () => {
			const nextIsMobile = mobileMedia.matches;
			if (nextIsMobile === isMobilePreview) return;
			isMobilePreview = nextIsMobile;
			zoom = 100;
			pan = { x: 0, y: 0 };
			void tick().then(alignMobilePreview);
		};
		syncPreviewMode();
		mobileMedia.addEventListener('change', syncPreviewMode);
		const pauseGenerationNoticeTimer = () => {
			if (generationNoticeTimeout === undefined) return;
			window.clearTimeout(generationNoticeTimeout);
			generationNoticeTimeout = undefined;
			generationNoticeRemainingMs = Math.max(0, generationNoticeDeadline - performance.now());
		};
		const resumeGenerationNoticeTimer = () => {
			if (
				!generationNotice ||
				generationNoticeTimeout !== undefined ||
				document.visibilityState !== 'visible' ||
				!document.hasFocus()
			)
				return;
			if (generationNoticeRemainingMs <= 0) {
				clearGenerationNotice();
				return;
			}
			generationNoticeDeadline = performance.now() + generationNoticeRemainingMs;
			generationNoticeTimeout = window.setTimeout(() => {
				generationNotice = null;
				generationNoticeTimeout = undefined;
				generationNoticeRemainingMs = 0;
			}, generationNoticeRemainingMs);
		};
		const handleVisibilityChange = () => {
			if (document.visibilityState === 'visible') resumeGenerationNoticeTimer();
			else pauseGenerationNoticeTimer();
		};
		window.addEventListener('blur', pauseGenerationNoticeTimer);
		window.addEventListener('focus', resumeGenerationNoticeTimer);
		document.addEventListener('visibilitychange', handleVisibilityChange);

		void readLatestBook()
			.then((saved) => {
				if (!mounted || completed || !saved) return;
				completed = saved;
				goToPage(1);
			})
			.catch((error: unknown) => {
				if (mounted && error instanceof Error) toast.error(error.message || error.name);
			})
			.finally(() => {
				if (!mounted) return;
				initialLoadComplete = true;
				settingsReady = true;
				void tick().then(alignMobilePreview);
			});

		const preloadGenerator = () => void loadGenerator().catch(() => {});
		if (typeof window.requestIdleCallback === 'function') {
			idlePreload = window.requestIdleCallback(preloadGenerator, { timeout: 1500 });
		} else {
			timedPreload = window.setTimeout(preloadGenerator, 250);
		}

		return () => {
			mounted = false;
			mobileMedia.removeEventListener('change', syncPreviewMode);
			window.removeEventListener('blur', pauseGenerationNoticeTimer);
			window.removeEventListener('focus', resumeGenerationNoticeTimer);
			document.removeEventListener('visibilitychange', handleVisibilityChange);
			if (idlePreload !== undefined) window.cancelIdleCallback(idlePreload);
			if (timedPreload !== undefined) window.clearTimeout(timedPreload);
		};
	});

	onDestroy(() => {
		activeRun?.abort();
		if (generationNoticeTimeout !== undefined) window.clearTimeout(generationNoticeTimeout);
		if (wheelAnimationFrame !== undefined) cancelAnimationFrame(wheelAnimationFrame);
		if (resizeAnimationFrame !== undefined) cancelAnimationFrame(resizeAnimationFrame);
	});

	function clearGenerationNotice() {
		if (generationNoticeTimeout !== undefined) {
			window.clearTimeout(generationNoticeTimeout);
			generationNoticeTimeout = undefined;
		}
		generationNoticeRemainingMs = 0;
		generationNotice = null;
	}

	function showCancelledNotice() {
		if (generationNoticeTimeout !== undefined) window.clearTimeout(generationNoticeTimeout);
		generationNotice = { status: 'cancelled' };
		scheduleGenerationNoticeDismissal(3200);
	}

	function showCompletedNotice(notice: Extract<GenerationNotice, { status: 'complete' }>) {
		generationNotice = notice;
		scheduleGenerationNoticeDismissal(GENERATION_NOTICE_DURATION_MS);
	}

	function scheduleGenerationNoticeDismissal(duration: number) {
		if (generationNoticeTimeout !== undefined) window.clearTimeout(generationNoticeTimeout);
		generationNoticeRemainingMs = duration;
		generationNoticeTimeout = undefined;
		if (document.visibilityState !== 'visible' || !document.hasFocus()) return;
		generationNoticeDeadline = performance.now() + duration;
		generationNoticeTimeout = window.setTimeout(clearGenerationNotice, duration);
	}

	function formatDuration(durationMs: number): string {
		const formatCompound = (totalSeconds: number) => {
			const hours = Math.floor(totalSeconds / 3600);
			const minutes = Math.floor((totalSeconds % 3600) / 60);
			const seconds = totalSeconds % 60;
			if (hours > 0) return `${hours}h ${minutes}m ${String(seconds).padStart(2, '0')}s`;
			return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
		};
		if (durationMs < 0.000000001) return '<1ps';
		if (durationMs >= 59_950) return formatCompound(Math.round(durationMs / 1000));

		const unitScalesMs = [1000, 1, 0.001, 0.000001, 0.000000001];
		const units = ['s', 'ms', 'µs', 'ns', 'ps'];
		let unitIndex =
			durationMs >= 1000
				? 0
				: durationMs >= 1
					? 1
					: durationMs >= 0.001
						? 2
						: durationMs >= 0.000001
							? 3
							: 4;
		let value = durationMs / unitScalesMs[unitIndex];
		let rounded = Number(value.toPrecision(3));

		while (rounded >= 1000 && unitIndex > 0) {
			unitIndex -= 1;
			value = durationMs / unitScalesMs[unitIndex];
			rounded = Number(value.toPrecision(3));
		}

		if (unitIndex === 0 && rounded >= 60) return formatCompound(Math.round(durationMs / 1000));
		return `${rounded}${units[unitIndex]}`;
	}

	function persistSettings() {
		settings.pageCount = normalizePageCount(settings.pageCount || 1);
		refreshPreview();
		goToPage(pageNumber);
		if (isMobilePreview) void tick().then(alignMobilePreview);
		saveSettings(settings);
		if (selectedPreset) {
			const presetIndex = userPresets.findIndex((preset) => preset.id === selectedPreset.id);
			if (presetIndex >= 0) {
				userPresets[presetIndex] = {
					...userPresets[presetIndex],
					settings: snapshotSettings()
				};
				persistUserPresets();
			}
		}
	}

	function persistUserPresets() {
		saveUserPresets(userPresets.map((preset) => ({ ...preset, settings: { ...preset.settings } })));
	}

	function snapshotSettings(): GeneratorSettings {
		return $state.snapshot(settings);
	}

	function selectPreset(preset: UserPreset) {
		settings = {
			...preset.settings,
			customPaperSize: preset.settings.customPaperSize ?? settings.customPaperSize
		};
		syncCustomDimensionInputs();
		previewView = 'print';
		selectedPresetId = preset.id;
		saveSelectedPresetId(preset.id);
		persistSettings();
		presetSearch = '';
		presetMenuOpen = false;
	}

	function handlePresetComboOpenChange(open: boolean) {
		presetMenuOpen = open;
		if (open) {
			presetSearch = '';
			const trigger = settingsPanel?.querySelector<HTMLButtonElement>('[role="combobox"]');
			if (settingsPanel && trigger) {
				const panel = settingsPanel.getBoundingClientRect();
				const triggerRect = trigger.getBoundingClientRect();
				presetMenuAlignOffset =
					panel.left + panel.width / 2 - (triggerRect.left + triggerRect.width / 2);
			}
		}
	}

	function movePreset(presetId: string, targetId: string, after: boolean) {
		if (presetId === targetId) return;
		const fromIndex = userPresets.findIndex((preset) => preset.id === presetId);
		const targetIndex = userPresets.findIndex((preset) => preset.id === targetId);
		if (fromIndex < 0 || targetIndex < 0) return;
		const next = [...userPresets];
		const [preset] = next.splice(fromIndex, 1);
		const adjustedTargetIndex = next.findIndex((item) => item.id === targetId);
		next.splice(adjustedTargetIndex + (after ? 1 : 0), 0, preset);
		userPresets = next;
	}

	function movePresetToIndex(presetId: string, targetIndex: number) {
		const fromIndex = userPresets.findIndex((preset) => preset.id === presetId);
		if (fromIndex < 0) return;
		const next = [...userPresets];
		const [preset] = next.splice(fromIndex, 1);
		next.splice(Math.max(0, Math.min(targetIndex, next.length)), 0, preset);
		userPresets = next;
	}

	function presetRowTransform(presetId: string): string | undefined {
		const gesture = presetPointerGesture;
		if (!gesture || draggingPresetId === null || presetDragIndex === null) return;
		if (presetId === gesture.id) return `translateY(${presetDragOffsetY}px)`;

		const rowIndex = gesture.positions.findIndex((position) => position.id === presetId);
		const rowHeight = gesture.positions[gesture.startIndex]?.height ?? 0;
		if (
			presetDragIndex > gesture.startIndex &&
			rowIndex > gesture.startIndex &&
			rowIndex <= presetDragIndex
		)
			return `translateY(-${rowHeight}px)`;
		if (
			presetDragIndex < gesture.startIndex &&
			rowIndex >= presetDragIndex &&
			rowIndex < gesture.startIndex
		)
			return `translateY(${rowHeight}px)`;
		return;
	}

	function updatePresetDragIndex(
		gesture: NonNullable<typeof presetPointerGesture>,
		pointerY: number
	) {
		const activeCenter =
			(gesture.positions[gesture.startIndex]?.center ?? gesture.y) + (pointerY - gesture.y);
		presetDragIndex = gesture.positions
			.filter((position) => position.id !== gesture.id)
			.filter((position) => activeCenter > position.center).length;
	}

	function beginPresetPointerGesture(event: PointerEvent, presetId: string) {
		if (event.pointerType === 'mouse') {
			event.stopPropagation();
			if (!(event.target instanceof Element) || !event.target.closest('[data-preset-drag-handle]'))
				return;
		}
		if (event.button !== 0 || (event.pointerType !== 'touch' && presetSearch.trim())) return;
		const target = event.currentTarget as HTMLElement;
		const row = target.closest<HTMLElement>('[data-preset-id]');
		const list = row?.closest<HTMLElement>('[data-preset-list]');
		if (!row || !list) return;
		const positions = Array.from(list.querySelectorAll<HTMLElement>('[data-preset-id]')).map(
			(item) => {
				const rect = item.getBoundingClientRect();
				return {
					id: item.dataset.presetId ?? '',
					center: rect.top + rect.height / 2,
					height: rect.height
				};
			}
		);
		const startIndex = positions.findIndex((position) => position.id === presetId);
		if (startIndex < 0) return;
		const gesture = {
			id: presetId,
			pointerId: event.pointerId,
			startIndex,
			positions,
			x: event.clientX,
			y: event.clientY,
			lastY: event.clientY,
			pointerType: event.pointerType,
			mode: 'pending' as const,
			list,
			target,
			holdTimer: null as number | null
		};
		presetPointerGesture = gesture;

		if (event.pointerType === 'touch' && !presetSearch.trim()) {
			gesture.holdTimer = window.setTimeout(() => {
				if (presetPointerGesture !== gesture) return;
				gesture.holdTimer = null;
				startPresetDrag(gesture, gesture.y);
			}, 350);
		}
	}

	function startPresetDrag(gesture: NonNullable<typeof presetPointerGesture>, pointerY: number) {
		if (gesture.mode === 'drag') return;
		gesture.mode = 'drag';
		draggingPresetId = gesture.id;
		suppressPresetSelection = true;
		presetDragIndex = gesture.startIndex;
		presetDragOffsetY = pointerY - gesture.y;
		updatePresetDragIndex(gesture, pointerY);
	}

	function updatePresetDrag(event: PointerEvent) {
		const gesture = presetPointerGesture;
		if (!gesture || event.pointerId !== gesture.pointerId) return;
		if (gesture.mode === 'pending') {
			const distance = Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y);
			if (distance < 6) return;

			if (gesture.pointerType === 'touch') {
				if (gesture.holdTimer !== null) window.clearTimeout(gesture.holdTimer);
				gesture.holdTimer = null;
				// Once the list starts scrolling, keep this swipe with the list even at its edge.
				gesture.mode =
					event.clientY > gesture.y && gesture.list.scrollTop <= 0 ? 'drawer' : 'scroll';
				suppressPresetSelection = true;
			} else {
				startPresetDrag(gesture, event.clientY);
				gesture.target.setPointerCapture(event.pointerId);
			}
		}

		if (gesture.mode === 'drawer') return;
		if (gesture.pointerType === 'touch') event.stopPropagation();
		if (gesture.mode === 'scroll') {
			event.preventDefault();
			gesture.list.scrollTop += gesture.lastY - event.clientY;
			gesture.lastY = event.clientY;
			return;
		}
		if (gesture.mode !== 'drag') return;

		event.preventDefault();
		presetDragOffsetY = event.clientY - gesture.y;
		updatePresetDragIndex(gesture, event.clientY);
	}

	function finishPresetDrag() {
		const gesture = presetPointerGesture;
		if (!gesture) return;
		if (gesture.holdTimer !== null) window.clearTimeout(gesture.holdTimer);
		const didDrag = gesture.mode === 'drag';
		const didSwipe = gesture.mode === 'scroll' || gesture.mode === 'drawer';
		if (didDrag && presetDragIndex !== null) movePresetToIndex(gesture.id, presetDragIndex);
		draggingPresetId = null;
		presetDragIndex = null;
		presetDragOffsetY = 0;
		presetPointerGesture = null;
		if (didDrag) {
			persistUserPresets();
		}
		if (didDrag || didSwipe) window.setTimeout(() => (suppressPresetSelection = false), 100);
	}

	function handlePresetRowContextMenu(event: MouseEvent, presetId: string) {
		event.preventDefault();
		event.stopPropagation();
		if (!isMobilePreview) {
			if (!isGenerating) {
				if (presetId === selectedPresetId) presetActionsOpen = true;
				else presetRowActionsOpenId = presetId;
			}
		}
		suppressPresetSelection = true;
		window.setTimeout(() => (suppressPresetSelection = false), 100);
	}

	function handlePresetTriggerPointerDown(event: PointerEvent, triggerProps: PresetTriggerProps) {
		if (event.pointerType === 'touch') event.preventDefault();
		if (event.pointerType === 'mouse' && event.button === 0 && selectedPreset && !presetMenuOpen) {
			lastPresetTriggerPress = {
				target: event.currentTarget as HTMLElement,
				time: event.timeStamp
			};
		}
		triggerProps.onpointerdown?.(event);
	}

	function handlePresetDoublePress(event: PointerEvent) {
		const previous = lastPresetTriggerPress;
		lastPresetTriggerPress = null;
		if (
			!previous ||
			!presetMenuOpen ||
			!selectedPreset ||
			isGenerating ||
			event.pointerType !== 'mouse' ||
			event.button !== 0 ||
			event.timeStamp - previous.time > 500 ||
			!previous.target.isConnected
		)
			return;

		// The open menu can intercept the second press before it reaches the trigger.
		const { left, right, top, bottom } = previous.target.getBoundingClientRect();
		if (
			event.clientX < left ||
			event.clientX > right ||
			event.clientY < top ||
			event.clientY > bottom
		)
			return;
		event.preventDefault();
		event.stopPropagation();
		void beginPresetRename();
	}

	function handlePresetTriggerPointerUp(event: PointerEvent, triggerProps: PresetTriggerProps) {
		if (event.pointerType === 'touch') {
			event.preventDefault();
			presetMenuOpen = !presetMenuOpen;
		} else {
			triggerProps.onpointerup?.(event);
		}
	}

	function handlePresetDragKeydown(event: KeyboardEvent, presetId: string) {
		if (
			!presetSearch.trim() &&
			event.altKey &&
			(event.key === 'ArrowUp' || event.key === 'ArrowDown')
		) {
			event.preventDefault();
			event.stopPropagation();
			const index = userPresets.findIndex((preset) => preset.id === presetId);
			const neighbor = userPresets[index + (event.key === 'ArrowUp' ? -1 : 1)];
			if (neighbor) {
				movePreset(presetId, neighbor.id, event.key === 'ArrowDown');
				persistUserPresets();
			}
		}
	}

	function nextPresetName() {
		const base = 'Profile';
		const existingNames = new Set(
			userPresets.map((preset) => preset.name.trim().toLocaleLowerCase())
		);
		if (!existingNames.has(base.toLocaleLowerCase())) return base;
		let suffix = 2;
		while (existingNames.has(`${base} ${suffix}`.toLocaleLowerCase())) suffix += 1;
		return `${base} ${suffix}`;
	}

	function openPresetItemActions(preset: UserPreset) {
		presetItemActionId = preset.id;
		presetItemActionsOpen = true;
	}

	function closePresetItemActions() {
		presetItemActionsOpen = false;
		presetItemActionId = null;
	}

	async function beginPresetRename(presetId = selectedPreset?.id) {
		const preset = userPresets.find((item) => item.id === presetId);
		if (!preset) return;
		editingPresetId = preset.id;
		presetNameDraft = preset.name;
		presetMenuOpen = false;
		presetRowActionsOpenId = null;
		presetActionsOpen = false;
		closePresetItemActions();
		if (preset.id !== selectedPresetId) {
			renamePresetDialogOpen = true;
			await tick();
			renamePresetDialogInput?.focus();
			renamePresetDialogInput?.select();
			return;
		}
		renamePresetDialogOpen = false;
		await tick();
		presetNameInput?.focus();
		presetNameInput?.select();
	}

	function nextPresetCopyName(sourceName: string) {
		const existingNames = new Set(
			userPresets.map((preset) => preset.name.trim().toLocaleLowerCase())
		);
		let suffix = ' copy';
		let number = 2;
		while (true) {
			const name = `${sourceName.slice(0, 60 - suffix.length).trimEnd()}${suffix}`;
			if (!existingNames.has(name.toLocaleLowerCase())) return name;
			suffix = ` copy ${number++}`;
		}
	}

	function copyPreset(presetId = presetItemActionId) {
		const source = userPresets.find((preset) => preset.id === presetId);
		if (!source) return;
		const copy: UserPreset = {
			id:
				typeof crypto.randomUUID === 'function'
					? crypto.randomUUID()
					: `preset-${Date.now()}-${Math.random().toString(36).slice(2)}`,
			name: nextPresetCopyName(source.name),
			settings: { ...source.settings }
		};
		const sourceIndex = userPresets.findIndex((preset) => preset.id === source.id);
		userPresets.splice(sourceIndex + 1, 0, copy);
		persistUserPresets();
		presetRowActionsOpenId = null;
		presetActionsOpen = false;
		closePresetItemActions();
		toast.success(`Created ${copy.name}`);
	}

	function attachSettingsPanelBoundary(node: HTMLElement) {
		settingsPanel = node;
		return () => {
			if (settingsPanel === node) settingsPanel = null;
		};
	}

	function commitPresetRename() {
		const id = editingPresetId;
		if (!id) return;
		const name = presetNameDraft.trim().slice(0, 60);
		const preset = userPresets.find((item) => item.id === id);
		if (preset && name) {
			const normalizedName = name.toLocaleLowerCase();
			const hasDuplicateName = userPresets.some(
				(item) => item.id !== id && item.name.trim().toLocaleLowerCase() === normalizedName
			);
			if (hasDuplicateName) toast.error('A profile with that name already exists.');
			else {
				preset.name = name.slice(0, 60);
				persistUserPresets();
			}
		}
		editingPresetId = null;
		renamePresetDialogOpen = false;
	}

	function cancelPresetRename() {
		editingPresetId = null;
		renamePresetDialogOpen = false;
	}

	function handlePresetRenameDialogKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			commitPresetRename();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelPresetRename();
		}
	}

	function handlePresetRenameDialogOpenChange(open: boolean) {
		renamePresetDialogOpen = open;
		if (!open && editingPresetId !== selectedPresetId) editingPresetId = null;
	}

	function handlePresetNameKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			(event.currentTarget as HTMLInputElement).blur();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelPresetRename();
		}
	}

	function stopPresetSearchMenuKeys(event: KeyboardEvent) {
		if (event.key !== 'Escape') event.stopPropagation();
	}

	async function createPreset() {
		const preset: UserPreset = {
			id:
				typeof crypto.randomUUID === 'function'
					? crypto.randomUUID()
					: `preset-${Date.now()}-${Math.random().toString(36).slice(2)}`,
			name: nextPresetName(),
			settings: snapshotSettings()
		};
		userPresets = [preset, ...userPresets];
		persistUserPresets();
		selectedPresetId = preset.id;
		saveSelectedPresetId(preset.id);
		presetSearch = '';
		presetMenuOpen = false;
		await beginPresetRename();
	}

	function handlePresetConfirmationOpenChange(open: boolean) {
		presetConfirmationOpen = open;
	}

	function preparePresetConfirmation(action: 'delete' | 'reset', presetId?: string) {
		const preset = userPresets.find((item) => item.id === presetId);
		if (action === 'delete' && !preset) return;
		presetConfirmationAction = action;
		pendingDeletePresetId = action === 'delete' ? (preset?.id ?? null) : null;
		pendingDeletePresetName = action === 'delete' ? (preset?.name ?? null) : null;
		presetMenuOpen = false;
		presetRowActionsOpenId = null;
		presetActionsOpen = false;
		closePresetItemActions();
		presetConfirmationOpen = true;
	}

	function confirmPresetAction() {
		const action = presetConfirmationAction;
		const presetId = pendingDeletePresetId;
		presetConfirmationOpen = false;
		if (action === 'delete' && presetId) deletePreset(presetId);
		else if (action === 'reset') resetSettingsToDefaults();
	}

	function resetSettingsToDefaults() {
		settings = { ...DEFAULT_SETTINGS };
		previewView = 'print';
		selectedPresetId = null;
		saveSelectedPresetId(null);
		persistSettings();
		toast.success('Settings reset to defaults.');
	}

	function exportSelectedPreset(presetId = selectedPreset?.id) {
		const preset = userPresets.find((item) => item.id === presetId);
		if (!preset) return;
		const data = new Blob([JSON.stringify(preset, null, 2)], {
			type: 'application/json'
		});
		const url = URL.createObjectURL(data);
		const link = document.createElement('a');
		const filename = preset.name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '');
		link.href = url;
		link.download = `${filename || 'profile'}.json`;
		link.click();
		window.setTimeout(() => URL.revokeObjectURL(url), 1000);
		presetActionsOpen = false;
		closePresetItemActions();
		toast.success(`Exported ${preset.name}.`);
	}

	function deletePreset(presetId = selectedPreset?.id) {
		const preset = userPresets.find((item) => item.id === presetId);
		if (!preset) return;
		const deletedIndex = userPresets.findIndex((item) => item.id === preset.id);
		const deletedPreset: UserPreset = {
			...preset,
			settings: { ...preset.settings }
		};
		userPresets = userPresets.filter((preset) => preset.id !== deletedPreset.id);
		persistUserPresets();
		if (selectedPresetId === deletedPreset.id) {
			selectedPresetId = null;
			saveSelectedPresetId(null);
		}
		closePresetItemActions();
		toast(`Deleted ${deletedPreset.name}`, {
			action: {
				label: 'Undo',
				onClick: () => {
					userPresets = [...userPresets];
					userPresets.splice(deletedIndex, 0, deletedPreset);
					persistUserPresets();
				}
			}
		});
	}

	async function generate() {
		if (isGenerating || draftPlan.problem || batchTooLarge) return;
		if (customPaperSizeDialogOpen && !customPaperSizeDraftValid) {
			toast.error('Enter a valid custom width and height before generating.');
			return;
		}
		clearGenerationNotice();
		persistSettings();
		const requested = $state.snapshot(settings);
		const { minClues, maxClues } = DIFFICULTIES[requested.difficulty];
		const total = requested.pageCount * puzzlesPerPage(requested);
		const reusable = canApplyLayout ? completedPuzzles.slice(0, total) : undefined;
		const startedAt = performance.now();
		const controller = new AbortController();
		const progressDelay = window.setTimeout(
			() => (showProgressStatus = true),
			PROGRESS_STATUS_DELAY_MS
		);
		let pdfProgressDelay: number | undefined;
		let latestProgress = { completed: 0, total };
		const progressInterval = window.setInterval(() => {
			progress = latestProgress;
			const elapsedSeconds = (performance.now() - startedAt) / 1000;
			const rate = latestProgress.completed / elapsedSeconds;
			puzzlesPerSec = Math.round(rate);
			etaSeconds = rate > 0 ? Math.ceil((total - latestProgress.completed) / rate) : null;
		}, 500);
		activeRun = controller;
		showProgressStatus = false;
		progress = { completed: 0, total };
		puzzlesPerSec = 0;
		etaSeconds = null;
		stage = 'preparing';
		try {
			const style = requested.layout ?? DEFAULT_PAGE_SETTINGS;
			const artwork = await Promise.all([prepareDigitFont(style), prepareCoverArtwork(style)]);
			if (controller.signal.aborted) return;
			let book;
			if (reusable) {
				book = paginatePuzzles(requested, reusable);
			} else {
				const { generateBulk } = await loadGenerator();
				if (controller.signal.aborted) return;
				stage = 'generating';
				const puzzles = await generateBulk(
					{
						count: total,
						minClues,
						maxClues,
						symmetry: 'none',
						requireSinglesSolvable: requested.difficulty === 'Beginner',
						difficulty: requested.difficulty,
						maxAttemptsPerPuzzle: 6000
					},
					{
						signal: controller.signal,
						onProgress: (value) => (latestProgress = value)
					}
				);
				book = createPuzzleBook(requested, puzzles);
			}
			[book.digitFont, book.coverArtwork] = artwork;
			window.clearInterval(progressInterval);
			progress = { completed: total, total };
			etaSeconds = null;
			pdfProgress = { completed: 0, total: 1 };
			// Keep the completed puzzle count visible if PDF assembly is brief.
			pdfProgressDelay = window.setTimeout(() => (stage = 'pdf'), PROGRESS_STATUS_DELAY_MS);
			await new Promise((resolve) => window.setTimeout(resolve, 0));
			if (controller.signal.aborted) return;
			const pdf = await createPdf(book, (completedCount, totalCount) => {
				controller.signal.throwIfAborted();
				pdfProgress = { completed: completedCount, total: totalCount };
			});
			window.clearTimeout(pdfProgressDelay);
			if (controller.signal.aborted) return;
			const result = { book, pdf };
			savingBook = true;
			await saveLatestBook(result, performance.timeOrigin + performance.now()).catch(
				(error: unknown) => {
					if (!controller.signal.aborted && error instanceof Error)
						toast.error(error.message || error.name);
				}
			);
			if (controller.signal.aborted) return;
			completed = result;
			showCompletedNotice({
				status: 'complete',
				puzzleCount: total,
				pageCount: requested.pageCount,
				difficulty: requested.difficulty,
				durationMs: performance.now() - startedAt
			});
			exportPageScope = 'all';
			exportCustomPageRange = '';
			goToPage(1);
		} catch (cause) {
			if (!controller.signal.aborted)
				toast.error(cause instanceof Error ? cause.message : 'Could not generate the document.');
		} finally {
			window.clearTimeout(progressDelay);
			window.clearTimeout(pdfProgressDelay);
			window.clearInterval(progressInterval);
			showProgressStatus = false;
			activeRun = undefined;
			savingBook = false;
			if (controller.signal.aborted) showCancelledNotice();
		}
	}

	function formatEta(seconds: number | null): string {
		if (seconds === null) return '';
		const totalSeconds = Math.max(0, Math.ceil(seconds));
		const pad = (value: number) => value.toString().padStart(2, '0');
		const minutes = Math.floor(totalSeconds / 60);
		const remainingSeconds = totalSeconds % 60;
		if (totalSeconds < 3600) return `${minutes}:${pad(remainingSeconds)} left`;
		const hours = Math.floor(minutes / 60);
		return `${hours}:${pad(minutes % 60)}:${pad(remainingSeconds)} left`;
	}

	function goToPage(nextPage: number) {
		if (Number.isFinite(nextPage)) {
			pageNumber = Math.max(1, Math.min(pageCount, Math.round(nextPage)));
		}
		if (zoom === 100) pan = getFitPan();
		pageInput = String(pageNumber);
	}

	function startSettingsResize(event: PointerEvent) {
		if (window.matchMedia('(min-width: 761px)').matches) return;
		const workspace = (event.currentTarget as HTMLElement).closest('main');
		if (!workspace) return;
		const bounds = workspace.getBoundingClientRect();
		resizeStart = {
			clientY: event.clientY,
			paneSize: settingsPaneSize,
			workspaceHeight: bounds.height
		};
		resizePointerId = event.pointerId;
		isResizingSettings = false;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function applySettingsResize(clientY: number) {
		if (!resizeStart || resizeStart.workspaceHeight <= 0) return;
		const deltaY = clientY - resizeStart.clientY;
		const paneSize = resizeStart.paneSize - (deltaY / resizeStart.workspaceHeight) * 100;
		settingsPaneSize = Math.max(40, Math.min(66, paneSize));
	}

	function scheduleSettingsResize() {
		if (resizeAnimationFrame !== undefined) return;
		resizeAnimationFrame = requestAnimationFrame(() => {
			resizeAnimationFrame = undefined;
			const clientY = pendingResizeClientY;
			pendingResizeClientY = undefined;
			if (resizePointerId === undefined || clientY === undefined) return;
			applySettingsResize(clientY);
		});
	}

	function moveSettingsResize(event: PointerEvent) {
		if (resizePointerId !== event.pointerId || !resizeStart) return;
		if (!isResizingSettings && Math.abs(event.clientY - resizeStart.clientY) < 3) return;
		isResizingSettings = true;
		pendingResizeClientY = event.clientY;
		scheduleSettingsResize();
	}

	function stopSettingsResize(event: PointerEvent) {
		if (resizePointerId !== event.pointerId) return;
		if (isResizingSettings) applySettingsResize(event.clientY);
		finishSettingsResize();
	}

	function finishSettingsResize() {
		resizePointerId = undefined;
		resizeStart = undefined;
		isResizingSettings = false;
		pendingResizeClientY = undefined;
		if (resizeAnimationFrame !== undefined) {
			cancelAnimationFrame(resizeAnimationFrame);
			resizeAnimationFrame = undefined;
		}
	}

	function handleSettingsResizeKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowUp') settingsPaneSize = Math.max(40, settingsPaneSize - 5);
		else if (event.key === 'ArrowDown') settingsPaneSize = Math.min(66, settingsPaneSize + 5);
		else if (event.key === 'Home') settingsPaneSize = 40;
		else if (event.key === 'End') settingsPaneSize = 66;
		else return;
		event.preventDefault();
	}

	function setZoom(nextZoom: number) {
		stopWheelZoom();
		zoom = Math.max(100, Math.min(1000, Math.round(nextZoom * 100) / 100));
		if (zoom === 100) pan = getFitPan();
		else pan = constrainPan(pan.x, pan.y);
		wheelZoomTarget = zoom;
		wheelPanTarget = pan;
	}

	function animateToZoom(nextZoom: number, anchorPoint?: { x: number; y: number }) {
		const targetZoom = Math.max(100, Math.min(1000, Math.round(nextZoom * 100) / 100));
		if (
			wheelAnimationFrame !== undefined &&
			wheelAnchor === undefined &&
			wheelZoomTarget === targetZoom
		) {
			return;
		}
		stopWheelZoom();
		wheelAnimationTimeConstant = 85;
		wheelZoomTarget = targetZoom;
		const viewport = document.querySelector<HTMLElement>('[data-preview-viewport]') ?? undefined;
		if (targetZoom > 100 && viewport) {
			const bounds = viewport.getBoundingClientRect();
			const anchor = anchorPoint ?? {
				x: bounds.left + bounds.width / 2,
				y: bounds.top + bounds.height / 2
			};
			wheelAnchor = getZoomAnchor(viewport, anchor.x, anchor.y);
			wheelViewport = viewport;
			wheelPanTarget = constrainPan(
				wheelAnchor.x - wheelAnchor.pageX * (targetZoom / 100),
				wheelAnchor.y - wheelAnchor.pageY * (targetZoom / 100),
				viewport,
				targetZoom
			);
		} else {
			wheelPanTarget =
				targetZoom === 100 ? getFitPan(viewport) : constrainPan(pan.x, pan.y, viewport, targetZoom);
		}
		wheelAnimationFrame = requestAnimationFrame(animateWheelZoom);
	}

	function animateToPan(x: number, y: number, viewport: HTMLElement) {
		stopWheelZoom();
		wheelAnimationTimeConstant = 85;
		wheelZoomTarget = zoom;
		wheelPanTarget = constrainPan(x, y, viewport, zoom);
		wheelAnimationFrame = requestAnimationFrame(animateWheelZoom);
	}

	function getWheelZoomFactor(delta: number) {
		const sensitivity = 0.001 + 0.01 / (1 + Math.abs(delta) / 10);
		return Math.exp(-delta * sensitivity);
	}

	function zoomByWheelStep(direction: 1 | -1) {
		const wheelDelta = direction > 0 ? -100 : 100;
		animateToZoom(wheelZoomTarget * getWheelZoomFactor(wheelDelta));
	}

	function stopWheelZoom() {
		if (wheelAnimationFrame !== undefined) cancelAnimationFrame(wheelAnimationFrame);
		if (resizeAnimationFrame !== undefined) cancelAnimationFrame(resizeAnimationFrame);
		wheelAnimationFrame = undefined;
		lastWheelAnimationTime = 0;
		wheelAnimationTimeConstant = 45;
		wheelAnchor = undefined;
		wheelViewport = undefined;
		wheelZoomTarget = zoom;
		wheelPanTarget = pan;
	}

	function constrainPan(x: number, y: number, viewport?: HTMLElement, atZoom = zoom) {
		viewport ??= document.querySelector<HTMLElement>('[data-preview-viewport]') ?? undefined;
		const page = viewport?.querySelector<HTMLElement>('.paper-wrap');
		const canPanAtFitWidth = isMobilePreview && atZoom === 100;
		if (!viewport || !page || (atZoom <= 100 && !canPanAtFitWidth)) return { x: 0, y: 0 };
		const scale = atZoom / 100;
		if (canPanAtFitWidth) {
			if (page.offsetHeight <= viewport.clientHeight) return { x: 0, y: 0 };
			const topAlignedPan = getFitPan(viewport).y;
			const island = document.querySelector<HTMLElement>('[data-preview-island]');
			const viewportTop = viewport.getBoundingClientRect().top;
			const islandTop = island
				? island.getBoundingClientRect().top - viewportTop
				: viewport.clientHeight;
			const bottomAlignedPan = islandTop - page.offsetHeight - MOBILE_FIT_EDGE_GAP_PX;
			const minY = Math.min(topAlignedPan, bottomAlignedPan);
			return { x: 0, y: Math.max(minY, Math.min(topAlignedPan, y)) };
		}
		const getPanLimit = (pageSize: number, viewportSize: number) => {
			const scaledPageSize = pageSize * scale;
			const visiblePageSize = Math.min(
				MIN_VISIBLE_PAGE_PX,
				scaledPageSize * 0.25,
				viewportSize * 0.25
			);
			return Math.max(0, (scaledPageSize + viewportSize) / 2 - visiblePageSize);
		};
		const maxX = getPanLimit(page.offsetWidth, viewport.clientWidth);
		const maxY = getPanLimit(page.offsetHeight, viewport.clientHeight);
		const pageCenterOffsetY = Math.max(0, (page.offsetHeight - viewport.clientHeight) / 2);
		return {
			x: canPanAtFitWidth ? 0 : Math.max(-maxX, Math.min(maxX, x)),
			y: Math.max(-maxY - pageCenterOffsetY, Math.min(maxY - pageCenterOffsetY, y))
		};
	}

	function getZoomAnchor(viewport: HTMLElement, clientX: number, clientY: number) {
		const bounds = viewport.getBoundingClientRect();
		const x = clientX - (bounds.left + bounds.width / 2);
		const y = clientY - (bounds.top + bounds.height / 2);
		return { x, y, pageX: (x - pan.x) / (zoom / 100), pageY: (y - pan.y) / (zoom / 100) };
	}

	function animateWheelZoom(timestamp: number) {
		const elapsed = lastWheelAnimationTime ? timestamp - lastWheelAnimationTime : 16;
		lastWheelAnimationTime = timestamp;
		const progress = 1 - Math.exp(-elapsed / wheelAnimationTimeConstant);
		zoom += (wheelZoomTarget - zoom) * progress;
		if (wheelAnchor && wheelViewport && zoom > 100) {
			pan = constrainPan(
				wheelAnchor.x - wheelAnchor.pageX * (zoom / 100),
				wheelAnchor.y - wheelAnchor.pageY * (zoom / 100),
				wheelViewport,
				zoom
			);
		} else {
			pan = {
				x: pan.x + (wheelPanTarget.x - pan.x) * progress,
				y: pan.y + (wheelPanTarget.y - pan.y) * progress
			};
		}

		if (
			Math.abs(wheelZoomTarget - zoom) < 0.02 &&
			Math.abs(wheelPanTarget.x - pan.x) < 0.1 &&
			Math.abs(wheelPanTarget.y - pan.y) < 0.1
		) {
			zoom = wheelZoomTarget;
			pan = wheelPanTarget;
			wheelAnimationFrame = undefined;
			lastWheelAnimationTime = 0;
			wheelAnchor = undefined;
			wheelViewport = undefined;
			return;
		}
		wheelAnimationFrame = requestAnimationFrame(animateWheelZoom);
	}

	function pointerDistance() {
		const [first, second] = [...activePointers.values()];
		return Math.hypot(second.x - first.x, second.y - first.y);
	}

	function pointerCenter(viewport: HTMLElement) {
		const [first, second] = [...activePointers.values()];
		const bounds = viewport.getBoundingClientRect();
		return {
			x: (first.x + second.x) / 2 - (bounds.left + bounds.width / 2),
			y: (first.y + second.y) / 2 - (bounds.top + bounds.height / 2)
		};
	}

	function handlePreviewPointerDown(event: PointerEvent) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		stopWheelZoom();
		activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		const viewport = event.currentTarget as HTMLElement;
		viewport.setPointerCapture(event.pointerId);
		if (activePointers.size === 1) isPanning = false;
		if (event.pointerType === 'touch') {
			touchStart = { x: event.clientX, y: event.clientY, time: performance.now() };
		}
		if (activePointers.size === 2) {
			hadMultiTouchGesture = true;
			const center = pointerCenter(viewport);
			pinchStart = { distance: pointerDistance(), zoom, ...center, panX: pan.x, panY: pan.y };
			dragStart = undefined;
		} else {
			dragStart = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
		}
	}

	function handlePreviewPointerMove(event: PointerEvent) {
		if (!activePointers.has(event.pointerId)) return;
		activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		if (activePointers.size >= 2 && pinchStart) {
			const center = pointerCenter(event.currentTarget as HTMLElement);
			setZoom(pinchStart.zoom * (pointerDistance() / Math.max(pinchStart.distance, 1)));
			const ratio = zoom / pinchStart.zoom;
			pan = constrainPan(
				center.x - (pinchStart.x - pinchStart.panX) * ratio,
				center.y - (pinchStart.y - pinchStart.panY) * ratio,
				event.currentTarget as HTMLElement
			);
			suppressPreviewClick = true;
		} else if (dragStart) {
			const dx = event.clientX - dragStart.x;
			const dy = event.clientY - dragStart.y;
			if (Math.hypot(dx, dy) > 4) {
				suppressPreviewClick = true;
				if ((zoom > 100 || isMobilePreview) && event.pointerType === 'mouse') {
					isPanning = true;
				}
			}
			pan = constrainPan(
				dragStart.panX + dx,
				dragStart.panY + dy,
				event.currentTarget as HTMLElement
			);
		}
	}

	function handlePreviewPointerUp(event: PointerEvent) {
		const start = touchStart;
		const wasSingleTouch =
			event.pointerType === 'touch' && activePointers.size === 1 && !hadMultiTouchGesture;
		activePointers.delete(event.pointerId);
		if (event.type !== 'pointercancel' && wasSingleTouch && start) {
			const dx = event.clientX - start.x;
			const dy = event.clientY - start.y;
			const time = performance.now();
			const tap =
				Math.hypot(dx, dy) <= TOUCH_TAP_MOVEMENT_PX &&
				time - start.time <= TOUCH_TAP_MAX_DURATION_MS;
			if (zoom === 100 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
				goToPage(pageNumber + (dx < 0 ? 1 : -1));
				suppressPreviewClick = true;
			} else if (tap) {
				const isDoubleTap =
					lastTouchTap !== undefined &&
					time - lastTouchTap.time <= TOUCH_DOUBLE_TAP_DELAY_MS &&
					Math.hypot(event.clientX - lastTouchTap.x, event.clientY - lastTouchTap.y) <=
						TOUCH_DOUBLE_TAP_DISTANCE_PX;
				if (isDoubleTap) {
					const targetZoom = lastTouchTap!.zoom > 100 ? 100 : 200;
					lastTouchTap = undefined;
					suppressPreviewClick = true;
					animateToZoom(targetZoom, { x: event.clientX, y: event.clientY });
				} else {
					lastTouchTap = { x: event.clientX, y: event.clientY, time, zoom };
				}
			} else {
				lastTouchTap = undefined;
			}
		} else if (event.pointerType === 'touch') {
			lastTouchTap = undefined;
		}
		if (activePointers.size < 2) pinchStart = undefined;
		if (activePointers.size === 0) {
			dragStart = undefined;
			touchStart = undefined;
			hadMultiTouchGesture = false;
			isPanning = false;
			window.setTimeout(() => (suppressPreviewClick = false), 0);
		}
	}

	function handlePreviewWheel(event: WheelEvent) {
		event.preventDefault();
		wheelAnimationTimeConstant = 45;
		const viewport = event.currentTarget as HTMLElement;
		const delta =
			event.deltaY *
			(event.deltaMode === WheelEvent.DOM_DELTA_LINE
				? 16
				: event.deltaMode === WheelEvent.DOM_DELTA_PAGE
					? viewport.clientHeight
					: 1);
		const previousZoom = wheelZoomTarget;
		const nextAnchor =
			wheelAnchor && wheelViewport === viewport
				? wheelAnchor
				: getZoomAnchor(viewport, event.clientX, event.clientY);
		wheelZoomTarget = Math.max(100, Math.min(1000, previousZoom * getWheelZoomFactor(delta)));
		if (wheelZoomTarget === 100) {
			wheelPanTarget = getFitPan(viewport);
			wheelAnchor = undefined;
			wheelViewport = undefined;
		} else if (wheelZoomTarget !== previousZoom) {
			wheelAnchor = nextAnchor;
			wheelViewport = viewport;
			wheelPanTarget = constrainPan(
				nextAnchor.x - nextAnchor.pageX * (wheelZoomTarget / 100),
				nextAnchor.y - nextAnchor.pageY * (wheelZoomTarget / 100),
				viewport,
				wheelZoomTarget
			);
		}
		if (wheelAnimationFrame === undefined)
			wheelAnimationFrame = requestAnimationFrame(animateWheelZoom);
	}

	function handlePreviewClick(event: MouseEvent) {
		if (suppressPreviewClick || event.detail > 1) return;
		lastPreviewClick = {
			x: event.clientX,
			y: event.clientY,
			time: performance.now(),
			zoom
		};
		if (zoom === 100) animateToZoom(200, { x: event.clientX, y: event.clientY });
	}

	function handlePreviewDoubleClick(event: MouseEvent) {
		const previousClick = lastPreviewClick;
		const isPreviewDoubleClick =
			previousClick !== undefined &&
			performance.now() - previousClick.time <= 500 &&
			Math.hypot(event.clientX - previousClick.x, event.clientY - previousClick.y) <= 36;
		const startingZoom = isPreviewDoubleClick ? previousClick.zoom : zoom;
		lastPreviewClick = undefined;
		animateToZoom(startingZoom > 100 ? 100 : 200, { x: event.clientX, y: event.clientY });
	}

	function handlePreviewKeydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const step = event.shiftKey ? 50 : 24;
		if (zoom > 100 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
			event.preventDefault();
			animateToPan(
				pan.x + (event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0),
				pan.y + (event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0),
				event.currentTarget as HTMLElement
			);
			return;
		}
		if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp')
			goToPage(pageNumber - 1);
		else if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown')
			goToPage(pageNumber + 1);
		else if (event.key === '+' || event.key === '=') zoomByWheelStep(1);
		else if (event.key === '-') zoomByWheelStep(-1);
		else if (event.key === '0') animateToZoom(100);
		else if (event.key === 'Home') goToPage(1);
		else if (event.key === 'End') goToPage(pageCount);
		else return;
		event.preventDefault();
	}

	async function downloadBook(pageNumbers: number[], format: DownloadFormat = 'pdf') {
		const result = completed;
		if (!result || !completedPlan) return;
		const count = viewPageCount(completedPlan, result.book.pages.length);
		const pages = pageNumbers.filter(
			(number) => Number.isInteger(number) && number >= 1 && number <= count
		);
		if (!pages.length) return;
		try {
			let output: Blob;
			let filename: string;
			const unit = completedPlan.booklet ? 'sheet-side' : 'page';
			const pagesLabel = pages.length === 1 ? unit : unit + 's';
			if (format === 'pdf') {
				const whole =
					pages.length === count && pages.every((number, index) => number === index + 1);
				output = whole
					? result.pdf
					: await createPdf(
							result.book,
							undefined,
							pages.map((number) => number - 1)
						);
				filename = `bulkdoku-${pages.length}-${pagesLabel}.pdf`;
			} else {
				const files: { name: string; blob: Blob }[] = [];
				for (const number of pages) {
					const blob =
						format === 'svg'
							? new Blob([createPageSvg(result.book, number - 1)], {
									type: 'image/svg+xml;charset=utf-8'
								})
							: await createPagePng(result.book, number - 1);
					files.push({
						name: `bulkdoku-${unit}-${String(number).padStart(String(count).length, '0')}.${format}`,
						blob
					});
				}
				output = files.length === 1 ? files[0].blob : await createZip(files);
				filename =
					files.length === 1
						? files[0].name
						: `bulkdoku-${files.length}-${pagesLabel}-${format}.zip`;
			}
			const blobUrl = URL.createObjectURL(output);
			const link = document.createElement('a');
			link.href = blobUrl;
			link.download = filename;
			link.click();
			window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
		} catch (cause) {
			toast.error(cause instanceof Error ? cause.message : 'Could not prepare the selected pages.');
		}
	}

	const fieldRowClass =
		'gap-2 not-md:col-span-2 not-md:grid not-md:grid-cols-subgrid not-md:items-center not-md:gap-y-0';
	const orientationItemClass =
		'h-full min-w-0 flex-auto rounded-sm px-1.5 font-normal text-muted-foreground data-[state=on]:bg-muted data-[state=on]:text-foreground';
</script>

<svelte:window
	onpointerdowncapture={handlePresetDoublePress}
	onpointerup={finishPresetDrag}
	onpointercancel={finishPresetDrag}
	onbeforeprint={() => {
		if (!completed) return;
		setPrintPageStyles();
		flushSync(() => (printReady = true));
	}}
	onafterprint={() => {
		document.documentElement.style.removeProperty('page');
		document.getElementById(printStyleId)?.remove();
		printReady = false;
	}}
/>

{#snippet presetSelectorButton(triggerProps: PresetTriggerProps)}
	<Button
		{...triggerProps}
		variant="ghost"
		class="h-10 w-fit max-w-full min-w-0 touch-none justify-start gap-1.5 px-1 text-lg font-bold select-none"
		role={isMobilePreview ? undefined : 'combobox'}
		aria-expanded={presetMenuOpen}
		aria-haspopup={isMobilePreview ? 'dialog' : 'listbox'}
		aria-controls={isMobilePreview ? undefined : 'preset-combobox-options'}
		aria-label={selectedPreset ? `Profiles: ${selectedPreset.name}` : 'Profiles'}
		title={selectedPreset ? 'Double-click to rename' : undefined}
		disabled={isGenerating}
		onpointerdown={(event: PointerEvent) => handlePresetTriggerPointerDown(event, triggerProps)}
		onpointerup={(event: PointerEvent) => handlePresetTriggerPointerUp(event, triggerProps)}
	>
		{#if selectedPreset}
			<span class="min-w-0 truncate">{selectedPreset.name}</span>
		{:else}
			<span class="min-w-0 truncate text-muted-foreground">Profiles</span>
		{/if}
		<ChevronDown class="size-4 shrink-0 text-muted-foreground" />
	</Button>
{/snippet}

{#snippet profileActionsTrigger(props: Record<string, unknown>)}
	<Button
		{...props}
		variant="ghost"
		size="icon"
		class="size-10 shrink-0 text-muted-foreground"
		aria-label="Profile actions"
		disabled={!presetsReady || isGenerating}
	>
		<Ellipsis class="size-5" aria-hidden="true" />
	</Button>
{/snippet}

{#snippet presetActionItems(preset: UserPreset, mobile: boolean)}
	{#if mobile}
		<Button
			variant="ghost"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => void beginPresetRename(preset.id)}
		>
			<Pencil class="size-4" aria-hidden="true" />
			Rename
		</Button>
		<Button
			variant="ghost"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => copyPreset(preset.id)}
		>
			<Copy class="size-4" aria-hidden="true" />
			Duplicate
		</Button>
		<Button
			variant="ghost"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => exportSelectedPreset(preset.id)}
		>
			<Download class="size-4" aria-hidden="true" />
			Export profile (.json)
		</Button>
		<Button
			variant="ghost-destructive"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => preparePresetConfirmation('delete', preset.id)}
		>
			<Trash2 class="size-4" aria-hidden="true" />
			Delete
		</Button>
	{:else}
		<DropdownMenu.Item disabled={isGenerating} onSelect={() => void beginPresetRename(preset.id)}>
			<Pencil class="size-4" />
			Rename
		</DropdownMenu.Item>
		<DropdownMenu.Item disabled={isGenerating} onSelect={() => copyPreset(preset.id)}>
			<Copy class="size-4" />
			Duplicate
		</DropdownMenu.Item>
		<DropdownMenu.Item disabled={isGenerating} onSelect={() => exportSelectedPreset(preset.id)}>
			<Download class="size-4" />
			Export profile (.json)
		</DropdownMenu.Item>
		<DropdownMenu.Separator class="my-1" />
		<DropdownMenu.Item
			variant="destructive"
			disabled={isGenerating}
			onSelect={() => preparePresetConfirmation('delete', preset.id)}
		>
			<Trash2 class="size-4" />
			Delete
		</DropdownMenu.Item>
	{/if}
{/snippet}

{#snippet presetOptions()}
	{#if userPresets.length > 1}
		<div class={isMobilePreview ? 'px-0 pt-1.5 pb-1.5' : 'px-1.5 pt-1.5 pb-1.5'} role="search">
			<div class="relative">
				<Search
					class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					type="search"
					bind:value={presetSearch}
					placeholder="Search profiles"
					aria-label="Search profiles"
					class="h-9 pl-8"
				/>
			</div>
		</div>
		{#if isMobilePreview}
			<div class="my-2 border-t border-border" aria-hidden="true"></div>
		{:else}
			<DropdownMenu.Separator class="my-1" />
		{/if}
	{/if}
	<div
		class={isMobilePreview
			? 'min-h-0 flex-1 touch-none overflow-y-auto'
			: 'max-h-48 overflow-y-auto'}
		data-preset-list
	>
		{#if filteredUserPresets.length > 0}
			{#each filteredUserPresets as preset (preset.id)}
				<div
					role="presentation"
					data-preset-id={preset.id}
					class={[
						'group relative flex items-center rounded-md focus-within:bg-accent hover:bg-accent',
						{
							'relative z-10': draggingPresetId === preset.id,
							'bg-accent': draggingPresetId === preset.id,
							'transition-transform duration-150':
								draggingPresetId !== null && draggingPresetId !== preset.id
						}
					]}
					style:transform={presetRowTransform(preset.id)}
					animate:flip={{ duration: 140 }}
					oncontextmenu={(event) => handlePresetRowContextMenu(event, preset.id)}
				>
					{#if isMobilePreview}
						<div class="relative flex min-w-0 flex-1 items-center">
							<button
								type="button"
								class={[
									'group flex min-h-11 min-w-0 flex-1 touch-none items-center gap-2.5 rounded-md py-2 pl-3 text-left text-sm font-medium outline-none select-none hover:bg-accent focus-visible:bg-accent active:bg-accent',
									selectedPresetId === preset.id ? 'pr-3' : 'pr-12'
								]}
								aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
								aria-current={selectedPresetId === preset.id ? 'true' : undefined}
								onpointerdown={(event) => beginPresetPointerGesture(event, preset.id)}
								onpointermove={updatePresetDrag}
								onpointerup={finishPresetDrag}
								onpointercancel={finishPresetDrag}
								onkeydown={(event) => handlePresetDragKeydown(event, preset.id)}
								onclick={() => {
									if (suppressPresetSelection || draggingPresetId) return;
									selectPreset(preset);
								}}
							>
								<span
									data-preset-drag-handle
									class="flex size-4 shrink-0 cursor-grab items-center justify-center text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
									aria-hidden="true"
								>
									<GripVertical class="size-4" />
								</span>
								<span class="min-w-0 flex-1 truncate">{preset.name}</span>
								{#if selectedPresetId === preset.id}
									<Check class="size-4 text-muted-foreground" aria-hidden="true" />
								{/if}
							</button>
							{#if selectedPresetId !== preset.id}
								<Button
									variant="ghost"
									size="icon"
									class="absolute top-1/2 right-1 z-10 size-10 -translate-y-1/2 text-muted-foreground"
									aria-label={`Actions for ${preset.name}`}
									onpointerdown={(event: PointerEvent) => event.stopPropagation()}
									onclick={(event: MouseEvent) => {
										event.stopPropagation();
										openPresetItemActions(preset);
									}}
								>
									<Ellipsis class="size-5" aria-hidden="true" />
								</Button>
							{/if}
						</div>
					{:else}
						<div class="flex min-w-0 flex-1 items-center">
							<DropdownMenu.Item
								class={[
									'min-w-0 flex-1 touch-none focus:bg-transparent',
									selectedPresetId === preset.id ? 'pr-3' : 'pr-10'
								]}
								aria-current={selectedPresetId === preset.id ? 'true' : undefined}
								aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
								onpointerdown={(event: PointerEvent) => beginPresetPointerGesture(event, preset.id)}
								onpointermove={(event: PointerEvent) => updatePresetDrag(event)}
								onpointerup={finishPresetDrag}
								onpointercancel={finishPresetDrag}
								onkeydown={(event: KeyboardEvent) => handlePresetDragKeydown(event, preset.id)}
								onSelect={() => {
									if (suppressPresetSelection || draggingPresetId) return;
									selectPreset(preset);
								}}
							>
								<span
									data-preset-drag-handle
									class="flex size-4 shrink-0 cursor-grab items-center justify-center text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
									aria-hidden="true"
								>
									<GripVertical class="size-4" />
								</span>
								<span class="min-w-0 flex-1 truncate">{preset.name}</span>
								{#if selectedPresetId === preset.id}
									<Check class="size-4 text-muted-foreground" aria-hidden="true" />
								{/if}
							</DropdownMenu.Item>
							{#if selectedPresetId !== preset.id}
								<DropdownMenu.Root
									open={presetRowActionsOpenId === preset.id}
									onOpenChange={(open) => {
										if (open) presetRowActionsOpenId = preset.id;
										else if (presetRowActionsOpenId === preset.id) presetRowActionsOpenId = null;
									}}
								>
									<DropdownMenu.Trigger>
										{#snippet child({ props }: { props: PresetTriggerProps })}
											<Button
												{...props}
												variant="ghost"
												size="icon"
												class="absolute top-1/2 right-1 z-10 size-8 -translate-y-1/2 text-muted-foreground"
												aria-label={`Actions for ${preset.name}`}
												disabled={isGenerating}
												onpointerdown={(event: PointerEvent) => {
													event.stopPropagation();
													props.onpointerdown?.(event);
												}}
											>
												<Ellipsis class="size-4" aria-hidden="true" />
											</Button>
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-48">
										{@render presetActionItems(preset, false)}
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							{/if}
						</div>
					{/if}
				</div>
			{/each}
		{:else if userPresets.length > 0}
			<div class="px-3 py-3 text-sm text-muted-foreground">No profiles match your search.</div>
		{:else}
			<div
				class="grid min-h-full place-items-center px-5 py-6 text-center text-sm text-muted-foreground"
			>
				No profiles yet, create one from your current settings.
			</div>
		{/if}
	</div>
	{#if userPresets.length > 0}
		{#if isMobilePreview}
			<div class="my-2 border-t border-border" aria-hidden="true"></div>
		{:else}
			<DropdownMenu.Separator class="my-1" />
		{/if}
	{/if}
	{#if isMobilePreview}
		<button
			type="button"
			class="flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent focus-visible:bg-accent active:bg-accent"
			onclick={() => void createPreset()}
		>
			<Plus class="size-4" aria-hidden="true" />
			Create new profile
		</button>
	{:else}
		<DropdownMenu.Item onSelect={() => void createPreset()}>
			<Plus class="size-4" aria-hidden="true" />
			Create new profile
		</DropdownMenu.Item>
	{/if}
{/snippet}

<div class="relative h-svh w-full print:h-auto">
	<div
		data-vaul-drawer-wrapper
		class="flex h-svh min-h-135 w-full flex-col overflow-hidden bg-background text-foreground antialiased [font-optical-sizing:auto] [font-synthesis:none] [text-rendering:optimizeLegibility] not-md:min-h-0 print:h-auto print:min-h-0 print:w-auto print:overflow-visible print:bg-white"
	>
		<header
			class="z-2 flex h-18 flex-none items-center justify-between border-b border-border bg-background px-7.5 not-md:h-14 not-md:px-2.5 print:hidden"
		>
			<div class="flex min-w-0 items-center gap-2">
				<a
					href={resolve('/')}
					class="flex items-center text-foreground no-underline"
					aria-label="bulkdoku home"
				>
					<Logotype class="h-7 w-auto not-md:h-4" title="bulkdoku" />
				</a>
				<div class="hidden not-md:block"><ThemeToggle /></div>
			</div>
			<div class="flex items-center gap-1.5">
				<div class="not-md:hidden"><ThemeToggle /></div>

				{#if isMobilePreview}
					<div class="flex items-center gap-1.5 not-sm:gap-1">
						<DownloadActions
							pageCount={exportPageCount}
							pageNumber={exportPageNumber}
							mobile
							compact
							disabled={!completed}
							booklet={completedPlan?.booklet ?? false}
							bind:pageScope={exportPageScope}
							bind:customPageRange={exportCustomPageRange}
							onPrint={printBook}
							onDownload={downloadBook}
						/>
					</div>
				{/if}
			</div>
		</header>
		<main
			style={`--settings-pane-height: ${settingsPaneSize}%`}
			class="relative grid min-h-0 flex-1 grid-cols-[320px_minmax(0,1fr)] not-md:grid-cols-1 not-md:grid-rows-1 print:hidden"
		>
			<aside
				{@attach attachSettingsPanelBoundary}
				class="relative flex min-h-0 flex-col border-r border-border bg-background not-md:absolute not-md:inset-x-0 not-md:bottom-0 not-md:z-20 not-md:h-(--settings-pane-height) not-md:rounded-t-xl not-md:border-t not-md:border-r-0"
				aria-label="Book settings"
			>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (keyboard-operable splitter control) -->
				<div
					role="separator"
					aria-label="Resize preview and settings"
					aria-orientation="horizontal"
					aria-valuemin="40"
					aria-valuemax="66"
					aria-valuenow={settingsPaneSize}
					tabindex="0"
					class="group mx-auto hidden h-8 w-25 flex-none cursor-row-resize touch-none place-items-center rounded-md pt-3 not-md:grid"
					onpointerdown={startSettingsResize}
					onpointermove={moveSettingsResize}
					onpointerup={stopSettingsResize}
					onpointercancel={stopSettingsResize}
					onkeydown={handleSettingsResizeKeydown}
				>
					<span
						class="h-1.5 w-full rounded-full bg-muted-foreground/30 group-active:bg-muted-foreground/55"
					></span>
				</div>
				<div class="flex min-h-0 flex-1 flex-col">
					<div
						class="min-h-0 flex-1 overflow-y-auto px-6 pt-6 pb-6 not-md:px-4 not-md:pt-0 not-md:pb-3"
					>
						<div class="flex min-w-0 items-center justify-between gap-1">
							<h1 class="m-0 min-w-0 flex-1 text-lg font-bold">
								{#if !presetsReady}
									<div
										class="h-7 w-28 rounded-md bg-muted motion-safe:animate-settings-shimmer motion-safe:bg-[linear-gradient(105deg,var(--muted)_30%,var(--background)_50%,var(--muted)_70%)] motion-safe:bg-size-[220%_100%]"
										role="status"
									>
										<span class="sr-only">Loading profiles…</span>
									</div>
								{:else if selectedPreset && editingPresetId === selectedPreset.id}
									<Input
										bind:ref={presetNameInput}
										bind:value={presetNameDraft}
										aria-label="Profile name"
										maxlength={60}
										onblur={commitPresetRename}
										onkeydown={handlePresetNameKeydown}
										class="h-9 max-w-64 font-bold"
									/>
								{:else}
									{#if isMobilePreview}
										<Drawer.Root
											bind:open={presetMenuOpen}
											direction="bottom"
											scrollLockTimeout={0}
										>
											<Drawer.Trigger>
												{#snippet child({ props })}
													{@render presetSelectorButton(props as PresetTriggerProps)}
												{/snippet}
											</Drawer.Trigger>
											<Drawer.Content
												aria-label="Choose a profile"
												class="h-[70dvh] max-h-[80dvh] gap-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
												onkeydown={(event: KeyboardEvent) => {
													if (event.target instanceof HTMLInputElement)
														stopPresetSearchMenuKeys(event);
												}}
											>
												<div class="flex h-full min-h-0 flex-1 flex-col">
													{@render presetOptions()}
													<Drawer.NestedRoot bind:open={presetItemActionsOpen} direction="bottom">
														<Drawer.Content
															class="gap-1 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
														>
															{#if presetItemActionTarget}
																<Drawer.Header class="px-1 pb-2 text-left">
																	<Drawer.Title class="truncate">
																		{presetItemActionTarget.name}
																	</Drawer.Title>
																</Drawer.Header>
																{@render presetActionItems(presetItemActionTarget, true)}
																<Button
																	variant="outline"
																	class="mt-1 h-11 w-full"
																	onclick={closePresetItemActions}
																>
																	Cancel
																</Button>
															{/if}
														</Drawer.Content>
													</Drawer.NestedRoot>
												</div>
											</Drawer.Content>
										</Drawer.Root>
									{:else}
										<Popover.Root open={presetMenuOpen} onOpenChange={handlePresetComboOpenChange}>
											<Popover.Trigger>
												{#snippet child({ props })}
													{@render presetSelectorButton(props as PresetTriggerProps)}
												{/snippet}
											</Popover.Trigger>
											<Popover.Content
												align="center"
												alignOffset={presetMenuAlignOffset}
												collisionBoundary={settingsPanel}
												collisionPadding={16}
												class="w-[min(17rem,calc(100vw-2rem))] gap-0 overflow-hidden rounded-lg p-px ring-1 ring-foreground/5 ring-inset dark:ring-foreground/10"
											>
												<Command.Root
													class="min-h-0 rounded-lg **:data-[slot=command-item]:rounded-md **:data-[slot=input-group]:rounded-md"
												>
													<Command.Input
														bind:value={presetSearch}
														placeholder="Search profiles…"
														aria-label="Search profiles"
													/>
													<Command.List
														id="preset-combobox-options"
														class="max-h-[min(24rem,60dvh)] overscroll-contain"
														data-preset-list
													>
														<Command.Empty>No profiles found.</Command.Empty>
														{#each filteredUserPresets as preset (preset.id)}
															<div
																role="presentation"
																data-preset-id={preset.id}
																class={[
																	'group relative flex items-center rounded-md focus-within:bg-accent hover:bg-accent',
																	{
																		'relative z-10': draggingPresetId === preset.id,
																		'bg-accent': draggingPresetId === preset.id,
																		'transition-transform duration-150':
																			draggingPresetId !== null && draggingPresetId !== preset.id
																	}
																]}
																style:transform={presetRowTransform(preset.id)}
																animate:flip={{ duration: 140 }}
																oncontextmenu={(event) =>
																	handlePresetRowContextMenu(event, preset.id)}
															>
																<Command.Item
																	value={preset.name}
																	data-checked={selectedPresetId === preset.id}
																	class={[
																		'group relative min-w-0 flex-1 touch-none focus:bg-transparent',
																		selectedPresetId === preset.id ? 'pr-3' : 'pr-10'
																	]}
																	aria-current={selectedPresetId === preset.id ? 'true' : undefined}
																	aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
																	onpointerdown={(event: PointerEvent) =>
																		beginPresetPointerGesture(event, preset.id)}
																	onpointermove={(event: PointerEvent) => updatePresetDrag(event)}
																	onpointerup={finishPresetDrag}
																	onpointercancel={finishPresetDrag}
																	onkeydown={(event: KeyboardEvent) =>
																		handlePresetDragKeydown(event, preset.id)}
																	onSelect={() => {
																		if (suppressPresetSelection || draggingPresetId) return;
																		selectPreset(preset);
																	}}
																>
																	<span
																		data-preset-drag-handle
																		class="flex size-4 shrink-0 cursor-grab items-center justify-center text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
																		aria-hidden="true"
																	>
																		<GripVertical class="size-4" />
																	</span>
																	<span class="min-w-0 flex-1 truncate">{preset.name}</span>
																	{#if selectedPresetId !== preset.id}
																		<DropdownMenu.Root
																			open={presetRowActionsOpenId === preset.id}
																			onOpenChange={(open) => {
																				if (open) presetRowActionsOpenId = preset.id;
																				else if (presetRowActionsOpenId === preset.id)
																					presetRowActionsOpenId = null;
																			}}
																		>
																			<DropdownMenu.Trigger>
																				{#snippet child({ props }: { props: PresetTriggerProps })}
																					<Button
																						{...props}
																						variant="ghost"
																						size="icon"
																						class="absolute top-1/2 right-1 z-10 size-8 -translate-y-1/2 text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
																						aria-label={`Actions for ${preset.name}`}
																						disabled={isGenerating}
																						onpointerdown={(event: PointerEvent) => {
																							event.stopPropagation();
																							props.onpointerdown?.(event);
																						}}
																						onclick={(event: MouseEvent) => event.stopPropagation()}
																					>
																						<Ellipsis class="size-4" aria-hidden="true" />
																					</Button>
																				{/snippet}
																			</DropdownMenu.Trigger>
																			<DropdownMenu.Content align="end" class="w-48">
																				{@render presetActionItems(preset, false)}
																			</DropdownMenu.Content>
																		</DropdownMenu.Root>
																	{/if}
																</Command.Item>
															</div>
														{/each}
													</Command.List>
												</Command.Root>
												<div class="border-t border-border/60 p-1.5">
													<Button
														variant="ghost"
														class="h-9 w-full justify-start gap-2 px-3"
														disabled={isGenerating}
														onclick={() => void createPreset()}
													>
														<Plus class="size-4" aria-hidden="true" />
														Create new profile
													</Button>
												</div>
											</Popover.Content>
										</Popover.Root>
									{/if}
								{/if}
							</h1>
							{#if isMobilePreview}
								<Drawer.Root bind:open={presetActionsOpen} direction="bottom">
									<Drawer.Trigger>
										{#snippet child({ props })}
											{@render profileActionsTrigger(props as PresetTriggerProps)}
										{/snippet}
									</Drawer.Trigger>
									<Drawer.Content class="gap-1 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
										<Drawer.Header class="px-1 pb-2 text-left">
											<Drawer.Title class="truncate">
												{selectedPreset?.name ?? 'Profile actions'}
											</Drawer.Title>
										</Drawer.Header>
										{#if selectedPreset}{@render presetActionItems(selectedPreset, true)}{/if}
										<Button
											variant="ghost"
											class="h-12 w-full justify-start gap-3 px-3"
											onclick={() => preparePresetConfirmation('reset')}
										>
											<RotateCcw class="size-4" aria-hidden="true" />
											Restore default settings
										</Button>
									</Drawer.Content>
								</Drawer.Root>
							{:else}
								<DropdownMenu.Root bind:open={presetActionsOpen}>
									<DropdownMenu.Trigger>
										{#snippet child({ props })}
											{@render profileActionsTrigger(props as PresetTriggerProps)}
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-56">
										{#if selectedPreset}
											{@render presetActionItems(selectedPreset, false)}
										{/if}
										<DropdownMenu.Separator />
										<DropdownMenu.Item onSelect={() => preparePresetConfirmation('reset')}>
											<RotateCcw class="size-4" aria-hidden="true" />
											Restore default settings
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							{/if}
						</div>
						{#if settingsReady}
							<Field.Group
								class="mt-5 gap-5 not-md:grid not-md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] not-md:gap-x-4 not-md:gap-y-4.5 max-[480px]:grid-cols-[max-content_minmax(0,1fr)]"
							>
								<Field.Field class={fieldRowClass}>
									<Field.Label for="page-count">Page count</Field.Label>
									<CountInput
										id="page-count"
										label="page count"
										value={settings.pageCount}
										max={MAX_PAGE_COUNT}
										disabled={isGenerating}
										onChange={(count: number) => {
											settings.pageCount = count;
											persistSettings();
										}}
									/>
								</Field.Field>
								<Field.Field class={fieldRowClass}>
									<Field.Label for="puzzle-count">Puzzles per page</Field.Label>
									<CountInput
										id="puzzle-count"
										label="puzzles per page"
										value={pageSettings.puzzlesPerPage}
										max={MAX_PUZZLES_PER_PAGE}
										disabled={isGenerating}
										onChange={(puzzlesPerPage: number) =>
											setPageSettings({ ...pageSettings, puzzlesPerPage })}
									/>
								</Field.Field>
								<Field.Field class={fieldRowClass}>
									<Field.Label for="difficulty">Difficulty</Field.Label>
									<Select.Root
										type="single"
										bind:value={settings.difficulty}
										onValueChange={persistSettings}
										disabled={isGenerating}
									>
										<Select.Trigger
											id="difficulty"
											class="w-full data-[size=default]:h-11.5 not-md:data-[size=default]:h-12"
										>
											<Select.Value />
										</Select.Trigger>
										<Select.Content>
											{#each DIFFICULTY_LEVELS as level, index (level)}
												{@const preset = DIFFICULTIES[level]}
												<Select.Item
													value={level}
													label={level}
													showSelectedCheck={false}
													class="pr-3"
												>
													<span
														class="grid w-full grid-cols-[minmax(0,1fr)_5.25rem] items-center gap-x-3 whitespace-normal"
													>
														<span class="grid min-w-0 gap-1">
															<span class="inline-flex items-center gap-1.5 font-semibold">
																{level}
																{#if settings.difficulty === level}
																	<Check class="size-3.5 shrink-0" aria-hidden="true" />
																{/if}
															</span>
															<span class="text-xs leading-snug text-muted-foreground">
																{preset.techniques}
															</span>
														</span>
														<span class="flex flex-col items-end gap-1.5">
															<span class="flex gap-1" aria-hidden="true">
																{#each DIFFICULTY_LEVELS as step, position (step)}
																	<span
																		class="h-1.5 w-3.5 rounded-full {position <= index
																			? difficultyToneClasses[preset.color]
																			: 'bg-muted-foreground/20'}"
																	></span>
																{/each}
															</span>
															<span class="text-right text-xs text-muted-foreground tabular-nums">
																{preset.minClues}–{preset.maxClues} clues
															</span>
														</span>
													</span>
												</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
								</Field.Field>
								<Field.Field class={fieldRowClass}>
									<Field.Label for="paper-size">Page size</Field.Label>
									<Popover.Root bind:open={paperSizePickerOpen}>
										<Popover.Trigger
											id="paper-size"
											role="combobox"
											aria-label={`Page size: ${customPaperSizeTriggerLabel}`}
											disabled={isGenerating}
											class="flex h-11.5 w-full min-w-0 items-center justify-between gap-1.5 rounded-md border border-transparent bg-input/50 px-3 py-2 text-sm whitespace-nowrap transition-[color,box-shadow,background-color] outline-none not-md:h-12 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
										>
											<span class="truncate">{customPaperSizeTriggerLabel}</span>
											<ChevronDown
												class="pointer-events-none size-4 shrink-0 text-muted-foreground"
											/>
										</Popover.Trigger>
										<Popover.Content
											class="max-h-(--bits-popover-content-available-height) w-(--bits-popover-anchor-width) gap-0 overflow-hidden rounded-lg p-px ring-1 ring-foreground/5 ring-inset dark:ring-foreground/10"
											onCloseAutoFocus={(event: Event) => {
												if (customPaperSizeDialogOpen) event.preventDefault();
											}}
										>
											<Command.Root
												class="min-h-0 rounded-none **:data-[slot=command-item]:rounded-md **:data-[slot=input-group]:rounded-md"
											>
												<Command.Input
													placeholder="Search page sizes…"
													aria-label="Search page sizes"
												/>
												<Command.List class="min-h-0 overscroll-contain">
													<Command.Empty>No page sizes found.</Command.Empty>
													{#each PAPER_SIZE_GROUPS as group (group.label)}
														<Command.Group heading={group.label ?? undefined} class="p-0">
															{#each group.sizes as size (size.value)}
																<Command.Item
																	value={size.value}
																	keywords={[
																		size.description,
																		...(group.label ? [group.label] : [])
																	]}
																	data-checked={settings.paperSize === size.value}
																	onSelect={() => selectPaperSize(size.value)}
																>
																	<span class="grid min-w-0 gap-1">
																		<span class="font-semibold">{size.value}</span>
																		<span class="text-xs leading-snug text-muted-foreground">
																			{size.description}
																		</span>
																	</span>
																</Command.Item>
															{/each}
														</Command.Group>
													{/each}
													<Command.Item
														value="Custom"
														data-checked={settings.paperSize === 'Custom'}
														onSelect={() => selectPaperSize('Custom')}
													>
														<span class="grid min-w-0 gap-1">
															<span class="font-semibold">Custom</span>
															<span class="text-xs leading-snug text-muted-foreground">
																{customPaperDimensionsLabel} · Click to edit
															</span>
														</span>
													</Command.Item>
												</Command.List>
											</Command.Root>
										</Popover.Content>
									</Popover.Root>
								</Field.Field>
								<Field.Field class={fieldRowClass}>
									<Field.Title id="page-orientation-label">Orientation</Field.Title>
									<ToggleGroup.Root
										type="single"
										bind:value={
											() => (draftPlan.booklet ? 'landscape' : settings.orientation),
											(value) => {
												if (value !== 'portrait' && value !== 'landscape') return;
												settings.orientation = value;
												persistSettings();
											}
										}
										disabled={isGenerating || draftPlan.booklet}
										aria-labelledby="page-orientation-label"
										spacing={1}
										class="h-11.5 w-full gap-1 rounded-md border border-transparent bg-input/50 p-1 not-md:h-12 data-disabled:bg-muted"
									>
										<ToggleGroup.Item value="portrait" class={orientationItemClass}>
											<span class="flex items-center justify-center gap-2">
												<RectangleVertical class="size-4" aria-hidden="true" />
												Portrait
											</span>
										</ToggleGroup.Item>
										<ToggleGroup.Item value="landscape" class={orientationItemClass}>
											<span class="flex items-center justify-center gap-2">
												<RectangleHorizontal class="size-4" aria-hidden="true" />
												Landscape
											</span>
										</ToggleGroup.Item>
									</ToggleGroup.Root>
								</Field.Field>
							</Field.Group>
							<PageLayoutSettings
								layout={pageSettings}
								plan={draftPlan}
								unit={customUnit}
								disabled={isGenerating}
								onChange={setPageSettings}
								onUnitChange={setCustomUnit}
							/>
							{#if pendingDocumentSettings}
								<p class="mt-2 text-xs text-muted-foreground">
									Downloads use the last generated book.
								</p>
							{/if}
							{#if batchTooLarge}
								<p class="mt-2 text-sm text-destructive" role="status">
									A book can contain up to {MAX_PUZZLES_PER_BOOK.toLocaleString()} puzzles.
								</p>
							{/if}
						{:else}
							<div
								class="mt-5 grid gap-5 not-md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] not-md:gap-x-4 not-md:gap-y-4.5 max-[480px]:grid-cols-[max-content_minmax(0,1fr)]"
								aria-hidden="true"
							>
								{#each ['Page count', 'Difficulty', 'Paper size', 'Orientation'] as label (label)}
									<div
										class="grid gap-2 not-md:col-span-2 not-md:grid-cols-subgrid not-md:items-center not-md:gap-y-0"
									>
										<span class="text-sm font-medium">{label}</span>
										<div
											class="h-11.5 rounded-md bg-muted not-md:h-12 motion-safe:animate-settings-shimmer motion-safe:bg-[linear-gradient(105deg,var(--muted)_30%,var(--background)_50%,var(--muted)_70%)] motion-safe:bg-size-[220%_100%]"
										></div>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					{#if isGenerating && showProgressStatus}
						<div
							class="grid min-w-0 gap-1.5 border-b border-border px-6 py-3 tabular-nums not-md:px-4"
						>
							<div class="flex min-w-0 items-center gap-2">
								<div class="grid min-w-0 flex-1 gap-1.5">
									{#if stage === 'preparing'}
										<p class="text-sm" role="status">Preparing generator…</p>
									{:else if stage === 'generating'}
										<div class="grid grid-cols-[1fr_auto] items-baseline gap-x-2">
											<span>
												<NumberFlow value={progress.completed} format={{ useGrouping: true }} />
											</span>
											<span class="text-right">{formatEta(etaSeconds)}</span>
											<span class="text-xs text-muted-foreground">
												/ <NumberFlow value={progress.total} format={{ useGrouping: true }} /> puzzles
											</span>
											<span class="text-right text-xs text-muted-foreground">
												{puzzlesPerSec}/sec
											</span>
										</div>
										<Progress
											value={progress.completed}
											max={progress.total}
											class="h-2 motion-reduce:**:data-[slot=progress-indicator]:transition-none"
											aria-label="Puzzles generated"
										/>
									{:else}
										<p class="text-sm" role="status">Building PDF…</p>
										<Progress
											value={pdfProgress.completed}
											max={pdfProgress.total}
											class="h-2 motion-reduce:**:data-[slot=progress-indicator]:transition-none"
											aria-label="PDF built"
										/>
									{/if}
								</div>
								{#if stage !== 'pdf'}
									<Button
										variant="ghost"
										size="icon-sm"
										class="shrink-0 rounded-full"
										aria-label="Cancel generation"
										disabled={savingBook}
										onclick={() => activeRun?.abort()}
									>
										<X size={16} />
									</Button>
								{/if}
							</div>
						</div>
					{:else if generationNotice}
						<div
							role="status"
							aria-live="polite"
							transition:fly={{ y: 8, duration: prefersReducedMotion.current ? 0 : 180 }}
							class="grid min-w-0 gap-1.5 border-b border-border px-6 py-3 tabular-nums not-md:flex not-md:flex-wrap not-md:items-center not-md:gap-x-2 not-md:gap-y-1 not-md:px-4"
						>
							{#if generationNotice.status === 'complete'}
								{@const difficultyColor = DIFFICULTIES[generationNotice.difficulty].color}
								<div class="flex min-w-0 items-center gap-2 not-md:shrink-0">
									<span
										class="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-300"
										aria-hidden="true"
									>
										<Check size={13} />
									</span>
									<p class="min-w-0 truncate text-sm font-medium">
										<NumberFlow
											value={generationNotice.puzzleCount}
											format={{ useGrouping: true }}
										/> puzzles generated
									</p>
								</div>
								<div
									class="ml-7 flex min-w-0 flex-wrap gap-1.5 text-xs not-md:ml-auto not-md:w-max not-md:shrink-0 not-md:flex-nowrap"
								>
									<span
										class="inline-flex h-5.5 items-center rounded-full border px-2 font-medium {difficultyBadgeClasses[
											difficultyColor
										]}"
									>
										{generationNotice.difficulty}
									</span>
									<span
										class="inline-flex h-5.5 items-center rounded-full border border-border bg-transparent px-2 text-muted-foreground"
									>
										{generationNotice.pageCount}
										{generationNotice.pageCount === 1 ? 'page' : 'pages'}
									</span>
									<span
										class="inline-flex h-5.5 items-center rounded-full border border-border bg-transparent px-2 text-muted-foreground"
									>
										{formatDuration(generationNotice.durationMs)}
									</span>
								</div>
							{:else}
								<div class="flex min-w-0 items-center gap-2">
									<span
										class="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
										aria-hidden="true"
									>
										<Ban size={13} />
									</span>
									<p class="min-w-0 truncate text-sm font-medium">Generation canceled</p>
								</div>
							{/if}
						</div>
					{:else}
						<Separator />
					{/if}
					<div class="flex flex-none items-center px-6 py-3 not-md:px-4 md:h-17.5">
						<Button
							size="lg"
							class="w-full not-md:h-13.5 not-md:text-[15px]"
							onclick={generate}
							disabled={!settingsReady ||
								!initialLoadComplete ||
								isGenerating ||
								Boolean(draftPlan.problem) ||
								batchTooLarge}
						>
							{isGenerating ? 'Generating…' : canApplyLayout ? 'Apply layout' : 'Generate'}
						</Button>
					</div>
				</div>
			</aside>
			<section
				class="relative grid min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto_auto] not-md:row-start-1 not-md:h-[calc(100%-var(--settings-pane-height)+0.75rem)] not-md:grid-rows-1"
				aria-label="Book preview"
			>
				<div class="relative min-h-0 overflow-hidden bg-secondary">
					{#if !settingsReady}
						<div
							class="absolute inset-0 grid place-items-center"
							transition:fade={{ duration: prefersReducedMotion.current ? 0 : 200 }}
						>
							<LoadingScreen />
						</div>
					{:else}
						<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (custom document canvas has arrow, zoom, pan and gesture controls) -->
						<div
							class={[
								'absolute inset-0 grid touch-none place-items-center outline-none select-none not-md:bottom-[4.5rem] focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]',
								{ 'cursor-grabbing!': isPanning }
							]}
							style:cursor={isPanning ? 'grabbing' : wheelZoomTarget > 100 ? 'grab' : 'zoom-in'}
							transition:fade={{ duration: prefersReducedMotion.current ? 0 : 200 }}
							data-preview-viewport
							tabindex="0"
							role="application"
							aria-label="Document preview. Scroll to zoom around the pointer. Drag or pinch to pan or zoom. Double-click or double-tap toggles zoom. Arrow keys change pages when fit and pan when zoomed; Page Up and Page Down change pages; plus and minus zoom; zero resets the preview fit."
							onpointerdown={handlePreviewPointerDown}
							onpointermove={handlePreviewPointerMove}
							onpointerup={handlePreviewPointerUp}
							onpointercancel={handlePreviewPointerUp}
							onwheel={handlePreviewWheel}
							ondblclick={handlePreviewDoubleClick}
							onclick={handlePreviewClick}
							onkeydown={handlePreviewKeydown}
						>
							<div class="@container-size absolute inset-0 grid place-items-center">
								<div
									class="paper-wrap relative aspect-(--paper-ratio) w-[min(94%,calc((100svh-180px)*var(--paper-ratio-value)))] supports-[width:1cqh]:w-[min(94cqw,calc(94cqh*var(--paper-ratio-value)))]"
									style={`--paper-ratio: ${paperRatio}; --paper-ratio-value: ${paperRatioValue}`}
									data-mobile-fit-width={isMobilePreview}
								>
									<button
										class="absolute rounded-none bg-white shadow-md"
										style:width={`${zoom}%`}
										style:height={`${zoom}%`}
										style:left={`calc(${(100 - zoom) / 2}% + ${pan.x}px)`}
										style:top={`calc(${(100 - zoom) / 2}% + ${pan.y}px)`}
										style:cursor="inherit"
										aria-label={zoom > 100
											? isMobilePreview
												? 'Fit width to preview'
												: 'Fit page to preview'
											: 'Zoom in on page'}
									>
										<PreviewPage drawing={previewDrawing} />
									</button>
								</div>
							</div>
						</div>
					{/if}
				</div>
				<Separator class="not-md:hidden" />
				{#if settingsReady}
					<div
						data-preview-island
						class="not-md:absolute not-md:inset-x-0 not-md:bottom-6 not-md:z-10"
					>
						<div
							class="grid grid-cols-[minmax(0,1fr)_auto] items-center bg-background not-md:mx-auto not-md:h-12 not-md:w-fit not-md:max-w-[calc(100vw-1rem)] not-md:grid-cols-[minmax(0,1fr)] not-md:overflow-hidden not-md:rounded-full not-md:border not-md:border-border/60 not-md:bg-background/75 not-md:px-1 not-md:shadow-2xl not-md:backdrop-blur-md md:h-17.5 md:gap-2 md:px-3 lg:gap-4.5 lg:px-6"
						>
							<div
								class="flex items-center gap-1 tabular-nums not-md:justify-self-center not-md:[grid-area:1/1] lg:gap-3"
							>
								<div class="flex items-center gap-1 not-md:gap-0.5">
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant="ghost"
													size="icon-sm"
													class="relative not-md:size-9 not-md:rounded-full after:absolute after:-inset-1 after:content-['']"
													aria-label={bookletSide ? 'Previous sheet side' : 'Previous page'}
													onclick={() => goToPage(pageNumber - 1)}
													disabled={pageNumber <= 1}
												>
													<ChevronLeft size={18} />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>
											{bookletSide ? 'Previous sheet side' : 'Previous page'}
										</Tooltip.Content>
									</Tooltip.Root>
									<label>
										<span class="sr-only">Current page</span><Input
											aria-label={bookletSide ? 'Current sheet side' : 'Current page'}
											class="h-8.5 w-12 px-1 text-center not-md:w-10"
											type="text"
											inputmode="numeric"
											pattern="[0-9]*"
											bind:value={pageInput}
											onchange={() => goToPage(Number(pageInput))}
										/>
									</label>
									<span class="text-xs whitespace-nowrap text-muted-foreground">
										/ {pageCount}
									</span>
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant="ghost"
													size="icon-sm"
													class="relative not-md:size-9 not-md:rounded-full after:absolute after:-inset-1 after:content-['']"
													aria-label={bookletSide ? 'Next sheet side' : 'Next page'}
													onclick={() => goToPage(pageNumber + 1)}
													disabled={pageNumber >= pageCount}
												>
													<ChevronRight size={18} />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>
											{bookletSide ? 'Next sheet side' : 'Next page'}
										</Tooltip.Content>
									</Tooltip.Root>
								</div>
								<div class="flex items-center gap-0.5">
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant={guides ? 'secondary' : 'ghost'}
													size="icon-sm"
													class="not-md:size-9 not-md:rounded-full"
													aria-label="Margin guides"
													aria-pressed={guides}
													onclick={() => (guides = !guides)}
												>
													<Scan size={16} />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Margin guides</Tooltip.Content>
									</Tooltip.Root>
									{#if previewPlan.booklet}
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<Button
														{...props}
														variant={bookletSide ? 'secondary' : 'ghost'}
														size="icon-sm"
														class="not-md:size-9 not-md:rounded-full"
														aria-label={bookletSide ? 'Show reading order' : 'Show imposed sheets'}
														onclick={switchPreviewView}
													>
														<BookOpen size={16} />
													</Button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content>
												{bookletSide ? 'Show reading order' : 'Show imposed sheets'}
											</Tooltip.Content>
										</Tooltip.Root>
										{#if bookletSide}
											<span class="px-1 text-xs text-muted-foreground" aria-live="polite">
												{pageNumber % 2 ? 'Front' : 'Back'}
											</span>
										{/if}
									{/if}
									{#if isMobilePreview && wheelZoomTarget > 100}
										<Button
											variant="ghost"
											size="icon-sm"
											class="size-9 rounded-full"
											aria-label="Fit width to preview"
											onclick={() => animateToZoom(100)}
										>
											<Minimize2 size={16} />
										</Button>
									{/if}
								</div>

								<div class="hidden items-center justify-start min-[64rem]:flex">
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant="ghost"
													size="icon-sm"
													aria-label="Zoom out"
													onclick={() => zoomByWheelStep(-1)}
													disabled={zoom <= 100}
												>
													<Minus size={16} />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Zoom out</Tooltip.Content>
									</Tooltip.Root>
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant="ghost"
													size="icon-sm"
													aria-label={isMobilePreview
														? 'Fit width to preview'
														: 'Fit page to preview'}
													onclick={() => animateToZoom(100)}
													disabled={zoom <= 100}
												>
													<ZoomOut size={16} />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>{isMobilePreview ? 'Fit width' : 'Fit page'}</Tooltip.Content>
									</Tooltip.Root>
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant="ghost"
													size="icon-sm"
													aria-label="Zoom in"
													onclick={() => zoomByWheelStep(1)}
													disabled={zoom >= 1000}
												>
													<Plus size={16} />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Zoom in</Tooltip.Content>
									</Tooltip.Root>
								</div>
							</div>

							<div class="flex items-center gap-2 justify-self-end not-md:hidden">
								<DownloadActions
									pageCount={exportPageCount}
									pageNumber={exportPageNumber}
									disabled={!completed}
									booklet={completedPlan?.booklet ?? false}
									bind:pageScope={exportPageScope}
									bind:customPageRange={exportCustomPageRange}
									onPrint={printBook}
									onDownload={downloadBook}
								/>
							</div>
						</div>
					</div>
				{/if}
			</section>
		</main>
		{#if completed && completedPlan && printReady}
			<div class="hidden print:block" aria-hidden="true">
				{#each Array.from({ length: exportPageCount }, (_, index) => index) as side (side)}
					<article
						class="break-after-page overflow-hidden bg-white print:last:break-after-auto"
						style:width={completedPlan.sheetWidth + 'mm'}
						style:height={completedPlan.sheetHeight + 'mm'}
					>
						<PreviewPage
							drawing={{
								plan: completedPlan,
								puzzlePageCount: completed.book.pages.length,
								index: side,
								puzzles: (page: number) => completed?.book.pages[page].puzzles ?? [],
								digitFont: completed.book.digitFont,
								coverArtwork: completed.book.coverArtwork
							}}
						/>
					</article>
				{/each}
			</div>
		{/if}
		<Dialog.Root
			open={customPaperSizeDialogOpen}
			onOpenChange={handleCustomPaperSizeDialogOpenChange}
		>
			<Dialog.Content showCloseButton={false}>
				<Dialog.Header>
					<Dialog.Title>Custom page size</Dialog.Title>
					<Dialog.Description>Enter the width and height for your page.</Dialog.Description>
				</Dialog.Header>
				<div
					class="grid grid-cols-2 items-end gap-3 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]"
				>
					<div class="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
						<span class="text-sm font-medium">Units</span>
						<MeasurementUnits value={customUnit} onChange={setCustomUnit} />
					</div>
					<label class="grid min-w-0 gap-1.5 text-sm font-medium" for="custom-width">
						Width
						<span class="relative block">
							<Input
								id="custom-width"
								type="number"
								step="any"
								bind:value={customWidthInput}
								oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
									(customWidthMm = customDimensionToMm(event.currentTarget.valueAsNumber))}
								aria-invalid={!customWidthDraftValid}
								aria-describedby={!customWidthDraftValid ? 'custom-width-error' : undefined}
								class="custom-dimension-input h-10 pr-10"
							/>
							<span
								class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground"
								aria-hidden="true"
							>
								{customUnit}
							</span>
						</span>
						{#if !customWidthDraftValid}
							<span id="custom-width-error" class="text-xs font-normal text-destructive">
								Width must be between {customUnit === 'mm'
									? '25 and 500 mm'
									: '0.9843 and 19.685 in'}.
							</span>
						{/if}
					</label>
					<label class="grid min-w-0 gap-1.5 text-sm font-medium" for="custom-height">
						Height
						<span class="relative block">
							<Input
								id="custom-height"
								type="number"
								step="any"
								bind:value={customHeightInput}
								oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
									(customHeightMm = customDimensionToMm(event.currentTarget.valueAsNumber))}
								aria-invalid={!customHeightDraftValid}
								aria-describedby={!customHeightDraftValid ? 'custom-height-error' : undefined}
								class="custom-dimension-input h-10 pr-10"
							/>
							<span
								class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground"
								aria-hidden="true"
							>
								{customUnit}
							</span>
						</span>
						{#if !customHeightDraftValid}
							<span id="custom-height-error" class="text-xs font-normal text-destructive">
								Height must be between {customUnit === 'mm'
									? '25 and 500 mm'
									: '0.9843 and 19.685 in'}.
							</span>
						{/if}
					</label>
				</div>
				<Dialog.Footer>
					<Button variant="outline" onclick={() => handleCustomPaperSizeDialogOpenChange(false)}>
						Cancel
					</Button>
					<Button disabled={!customPaperSizeDraftValid} onclick={saveCustomPaperSize}>
						Use size
					</Button>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>
		<Dialog.Root open={renamePresetDialogOpen} onOpenChange={handlePresetRenameDialogOpenChange}>
			<Dialog.Content showCloseButton={false}>
				<Dialog.Header>
					<Dialog.Title>Rename profile</Dialog.Title>
					<Dialog.Description>
						Choose a new name for {editingPreset?.name ?? 'this profile'}.
					</Dialog.Description>
				</Dialog.Header>
				<Input
					bind:ref={renamePresetDialogInput}
					bind:value={presetNameDraft}
					aria-label="Profile name"
					maxlength={60}
					onkeydown={handlePresetRenameDialogKeydown}
				/>
				<Dialog.Footer>
					<Button variant="outline" onclick={cancelPresetRename}>Cancel</Button>
					<Button disabled={!presetNameDraft.trim()} onclick={commitPresetRename}>Save</Button>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>
		<Dialog.Root open={presetConfirmationOpen} onOpenChange={handlePresetConfirmationOpenChange}>
			<Dialog.Content showCloseButton={false}>
				<Dialog.Header>
					{#if presetConfirmationAction === 'delete'}
						<Dialog.Title>Delete {pendingDeletePresetName ?? 'profile'}?</Dialog.Title>
					{:else}
						<Dialog.Title>Reset settings to defaults?</Dialog.Title>
						<Dialog.Description>
							This restores 10 pages, Hard difficulty, A4 paper, and portrait orientation, and
							clears the active profile.
						</Dialog.Description>
					{/if}
				</Dialog.Header>
				<Dialog.Footer>
					<Button variant="outline" onclick={() => handlePresetConfirmationOpenChange(false)}>
						Cancel
					</Button>
					<Button
						variant={presetConfirmationAction === 'delete' ? 'destructive' : 'secondary'}
						onclick={confirmPresetAction}
					>
						{presetConfirmationAction === 'delete' ? 'Delete' : 'Reset'}
					</Button>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>
	</div>
</div>

<style>
	:global(.custom-dimension-input) {
		appearance: textfield;
		-moz-appearance: textfield;
	}

	:global(.custom-dimension-input::-webkit-inner-spin-button),
	:global(.custom-dimension-input::-webkit-outer-spin-button) {
		appearance: none;
		-webkit-appearance: none;
		margin: 0;
	}

	@media (width < 48rem) {
		.paper-wrap[data-mobile-fit-width='true'] {
			width: 94% !important;
		}

		@supports (width: 1cqw) {
			.paper-wrap[data-mobile-fit-width='true'] {
				width: 94cqw !important;
			}
		}
	}
</style>
