<script lang="ts">
	import type { Snippet } from 'svelte';
	import { privacyPolicyPath } from '#lib/i18n/routing.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import PrivacyCard from '#lib/components/privacy-card.svelte';
	import PrivacyProviderIcons from '#lib/components/privacy-provider-icons.svelte';
	import {
		applyPrivacyChoices,
		defaultPrivacyChoices,
		privacyStorageKey,
		readPrivacyChoices,
		reportFailure,
		type FailureStep,
		telemetryAvailable
	} from '#lib/telemetry.js';

	let privacyOpen = $state(false);
	let privacyChoices = $state({ ...defaultPrivacyChoices });

	onMount(() => {
		if (!telemetryAvailable) return;
		function syncPrivacy() {
			const saved = readPrivacyChoices();
			privacyChoices = saved ?? { ...defaultPrivacyChoices };
			applyPrivacyChoices(privacyChoices);
			privacyOpen = !saved;
		}
		syncPrivacy();
		const onStorage = (event: StorageEvent) => {
			if (event.key === privacyStorageKey || event.key === null) syncPrivacy();
		};
		window.addEventListener('storage', onStorage);
		const reportError = (event: ErrorEvent) => reportFailure('window_error', event.error);
		const reportRejection = (event: PromiseRejectionEvent) =>
			reportFailure('unhandled_rejection', event.reason);
		window.addEventListener('error', reportError);
		window.addEventListener('unhandledrejection', reportRejection);
		return () => {
			window.removeEventListener('storage', onStorage);
			window.removeEventListener('error', reportError);
			window.removeEventListener('unhandledrejection', reportRejection);
		};
	});

	function savePrivacy(value: typeof privacyChoices) {
		privacyChoices = value;
		applyPrivacyChoices(value, true);
	}

	function dismissPrivacy() {
		savePrivacy(readPrivacyChoices() ?? privacyChoices);
		privacyOpen = false;
	}

	/* eslint-disable @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
	import { createPuzzleBook, paginatePuzzles, previewPuzzles } from '#lib/bulkdoku/book.js';
	import type { CoverArtwork, DetailArtwork, DigitFont } from '#lib/bulkdoku/glyphs.js';
	import {
		createPagePng,
		createPageSvg,
		createZip,
		type DownloadFormat
	} from '#lib/bulkdoku/image-export.js';
	import { readLatestBook, saveLatestBook, type CompletedBook } from '#lib/bulkdoku/latest-book.js';
	import {
		prepareCoverArtwork,
		prepareDetailArtwork,
		prepareDigitFont
	} from '#lib/bulkdoku/page-fonts.js';
	import {
		DEFAULT_DIGIT_WEIGHT,
		DEFAULT_PAGE_SETTINGS,
		normalizePageSettings,
		puzzleFont
	} from '#lib/bulkdoku/page-settings.js';
	import {
		DEFAULT_CUSTOM_PAPER_SIZE,
		formatDimension,
		isCustomPaperSize,
		PAPER_SIZE_GROUPS,
		paperSizeGroupMessages,
		paperUnit
	} from '#lib/bulkdoku/paper-sizes.js';
	import { createPdf } from '#lib/bulkdoku/pdf.js';
	import {
		pageFolios,
		planBookPage,
		planPage,
		viewDimensions,
		viewPageCount,
		type PagePlan,
		type PageView
	} from '#lib/bulkdoku/puzzle-layout.js';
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
		parseUserPreset,
		readSelectedPresetId,
		readUserPresets,
		saveSelectedPresetId,
		saveUserPresets,
		type UserPreset
	} from '#lib/bulkdoku/user-presets.js';
	import Logotype from '#lib/components/brand/logotype.svelte';
	import CountInput from '#lib/components/count-input.svelte';
	import DebugSettingsDialog from '#lib/components/debug-settings-dialog.svelte';
	import DownloadActions from '#lib/components/download-actions.svelte';
	import GenerationLog from '#lib/components/generation-log.svelte';
	import LanguageToggle from '#lib/components/language-toggle.svelte';
	import LoadingScreen from '#lib/components/loading-screen.svelte';
	import MeasurementUnits from '#lib/components/measurement-units.svelte';
	import MoreActions from '#lib/components/more-actions.svelte';
	import PageLayoutSettings from '#lib/components/page-layout-settings.svelte';
	import PreviewPage from '#lib/components/preview-page.svelte';
	import ProfileReorderPreview, {
		getProfileReorderPreviewStart
	} from '#lib/components/profile-reorder-preview.svelte';
	import StarPrompt from '#lib/components/star-prompt.svelte';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Command from '#lib/components/ui/command/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import VersionWatermark from '#lib/components/version-watermark.svelte';
	import * as Accordion from '#lib/components/ui/accordion/index.js';
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';

	import { DIFFICULTIES, DIFFICULTY_LEVELS } from '#lib/sudoku/presets.js';
	import WorkerSettings from '#lib/components/worker-settings.svelte';
	import { getWorkerLimits } from '#lib/sudoku/worker-limits.js';
	import type { Difficulty } from '#lib/sudoku/types.js';
	import { localePath } from '#lib/i18n/routing.js';
	import github from '@iconify-icons/mdi/github';
	import Icon from '@iconify/svelte/dist/OfflineIcon.svelte';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Bug from '@lucide/svelte/icons/bug';
	import Ban from '@lucide/svelte/icons/ban';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Dice5 from '@lucide/svelte/icons/dice-5';
	import Copy from '@lucide/svelte/icons/copy';
	import ImportIcon from '@lucide/svelte/icons/download';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Info from '@lucide/svelte/icons/info';
	import Minimize2 from '@lucide/svelte/icons/minimize-2';
	import Minus from '@lucide/svelte/icons/minus';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import RectangleHorizontal from '@lucide/svelte/icons/rectangle-horizontal';
	import RectangleVertical from '@lucide/svelte/icons/rectangle-vertical';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Search from '@lucide/svelte/icons/search';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import ExportIcon from '@lucide/svelte/icons/upload';
	import X from '@lucide/svelte/icons/x';
	import ZoomOut from '@lucide/svelte/icons/zoom-out';
	import NumberFlow from '@number-flow/svelte';
	import { flushSync, onDestroy, onMount, tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { fade, fly } from 'svelte/transition';

	function revealIsland(node: HTMLElement) {
		void node;
		return {
			duration: isMobilePreview && !prefersReducedMotion.current ? 320 : 0,
			easing: cubicOut,
			css: (progress: number) => `
				opacity: ${progress};
				transform: translateY(${(1 - progress) * 8}px) scale(${0.88 + progress * 0.12});
			`
		};
	}

	function revealIslandItem(node: HTMLElement) {
		const width = node.firstElementChild
			? parseFloat(getComputedStyle(node.firstElementChild).width)
			: 0;
		return {
			duration: isMobilePreview && !prefersReducedMotion.current ? 300 : 0,
			easing: cubicOut,
			css: (progress: number) => `
				width: ${width * progress}px;
				overflow: clip;
				opacity: ${progress ** 2};
				filter: blur(${(1 - progress) * 3}px);
				transform: scale(${0.9 + progress * 0.1});
			`
		};
	}

	const language = getLanguage();
	const { t } = language;
	const difficultyMessages: Record<Difficulty, typeof m.beginner> = {
		Beginner: m.beginner,
		Easy: m.easy,
		Medium: m.medium,
		Hard: m.hard,
		Expert: m.expert
	};

	const techniqueLabels = {
		Beginner: m.naked_singles,
		Easy: m.hidden_singles,
		Medium: m.locked_candidates_and_pairs,
		Hard: m.triples_and_x_wing,
		Expert: m.xy_wing_and_swordfish
	};
	let settingsReady = $state(false);
	const startupFadeDuration = $derived(prefersReducedMotion.current ? 0 : 200);
	let debugDialogOpen = $state(false);
	let appInfoOpen = $state(false);
	let aboutPrivacyOpen = $state(false);
	let aboutLicensingOpen = $state(false);
	let thirdPartyNoticesOpen = $state(false);
	type ThirdPartyNotices = typeof import('#lib/legal/third-party-notices.js').thirdPartyNotices;
	let thirdPartyNotices = $state.raw<ThirdPartyNotices>();
	let thirdPartyNoticesLoading = $state(false);

	async function openThirdPartyNotices() {
		if (thirdPartyNoticesLoading) return;
		if (!thirdPartyNotices) {
			thirdPartyNoticesLoading = true;
			try {
				({ thirdPartyNotices } = await import('#lib/legal/third-party-notices.js'));
			} catch {
				// The dialog links to the upstream notices if the local chunk fails to load.
			} finally {
				thirdPartyNoticesLoading = false;
			}
		}
		if (appInfoOpen) thirdPartyNoticesOpen = true;
	}

	let clearAppDataOpen = $state(false);
	let workerCount = $state(0);
	let workerLimits = $state(getWorkerLimits(0));
	let liftPageLimit = $state(false);
	let verboseGeneration = $state(false);
	let generationLogMinimized = $state(false);
	let generationLogEntries = $state<string[]>([]);
	let generationLogStartedAt = 0;
	function clearAppData() {
		for (const key of Object.keys(localStorage)) {
			if (key.startsWith('bulkdoku')) localStorage.removeItem(key);
		}
		let request: IDBOpenDBRequest;
		try {
			request = indexedDB.deleteDatabase('bulkdoku');
		} catch {
			location.reload();
			return;
		}
		request.onsuccess = () => location.reload();
		request.onerror = () => location.reload();
		request.onblocked = () => location.reload();
	}

	function logGeneration(message: string) {
		if (!verboseGeneration) return;
		const elapsed = ((performance.now() - generationLogStartedAt) / 1000)
			.toFixed(1)
			.padStart(6, ' ');
		const line = `[+${elapsed}s] ${message}`;
		generationLogEntries = [...generationLogEntries.slice(-199), line];
		console.debug(`[bulkdoku] ${line}`);
	}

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
	let draftFont = $state.raw<{ choice: string; data?: DigitFont }>({
		choice: `sans:${DEFAULT_DIGIT_WEIGHT}`
	});
	let draftCover = $state.raw<{ title: string; data?: CoverArtwork }>();
	let customWidthInput = $state<string | number | undefined>('210');
	let customHeightInput = $state<string | number | undefined>('297');
	let paperSizePickerOpen = $state(false);
	let userPresets = $state<UserPreset[]>([]);
	let selectedPresetId = $state<string | null>(null);
	let reorderPreviewId = $state<string | null>(null);
	let reorderPreviewStart = $state(0);
	let reorderPreviewOpeningMove = $state(false);
	let presetMenuOpen = $state(false);
	let profileDropActive = $state(false);
	let profileFileInput = $state<HTMLInputElement | null>(null);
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
	let presetComboValue = $state('');
	let presetComboList = $state<HTMLElement | null>(null);
	let presetComboReorderId = $state<string | null>(null);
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
	let starPrompt: StarPrompt;
	let promptAfterPrint = false;
	let pageNumber = $state(1);
	let pageInput = $state('1');
	let exportFormat = $state<DownloadFormat>('pdf');
	let exporting = $state(false);
	let exportPageScope = $state<'all' | 'current' | 'custom'>('all');
	let exportCustomPageRange = $state('');
	let zoom = $state(100);
	let previewRenderZoom = $state(100);
	const previewRenderOffset = $derived((100 - previewRenderZoom) / 2);
	let pan = $state({ x: 0, y: 0 });
	let isMobilePreview = $state(false);
	let isCompactHeader = $state(false);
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
	const printLocale = $derived(
		settings.layout?.printLanguage === 'app' || !settings.layout?.printLanguage
			? language.locale
			: settings.layout.printLanguage
	);
	const draftDifficultyLabel = $derived(
		difficultyMessages[settings.difficulty]({}, { locale: printLocale })
	);
	let draftDetailArtwork = $state.raw<DetailArtwork>();
	$effect(() => {
		const style = $state.snapshot(settings.layout ?? DEFAULT_PAGE_SETTINGS);
		const difficulty = draftDifficultyLabel;
		const date = completed?.book.createdAt;
		let current = true;
		draftDetailArtwork = undefined;
		void prepareDetailArtwork(style, difficulty, date ? new Date(date) : new Date()).then(
			(artwork) => {
				if (current) {
					draftDetailArtwork = artwork;
					if (!draftPlan.problem) lastFittingPlan = draftPlan;
				}
			},
			() => {
				if (current) toast.error(t(m.could_not_preview_the_selected_font));
			}
		);
		return () => {
			current = false;
		};
	});
	const draftPlan = $derived(planPage(settings, draftDifficultyLabel, draftDetailArtwork));
	const pageSettings = $derived(draftPlan.style);
	const defaultPlan = planPage(DEFAULT_SETTINGS);
	const completedPlan = $derived(completed ? planBookPage(completed.book) : undefined);
	const pendingDocumentSettings = $derived(
		Boolean(
			completed &&
			(!completed.book.layoutVersion ||
				(settings.layout?.showDifficulty &&
					completed.book.difficultyLabel !== draftDifficultyLabel) ||
				documentKey(settings) !==
					documentKey({ ...completed.book.settings, layout: completedPlan?.style }))
		)
	);
	const previewPlan = $derived(
		completedPlan && !pendingDocumentSettings
			? completedPlan
			: draftPlan.problem
				? (lastFittingPlan ?? defaultPlan)
				: draftPlan
	);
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
	let seedInput = $state('');
	const seedText = $derived(seedInput.trim());
	const seed = $derived(
		/^-?(?:\d+\.?\d*|\.\d+)$/.test(seedText)
			? Math.min(0xffffffff, Math.max(0, Math.round(Number(seedText))))
			: undefined
	);
	const puzzleCount = $derived(settings.pageCount * draftPlan.puzzleCount);
	const canReusePuzzles = $derived(
		pendingDocumentSettings &&
			completed?.book.settings.difficulty === settings.difficulty &&
			completed.book.settings.layout?.clueStyle !== 'empty' &&
			completedPuzzles.length >= puzzleCount
	);
	const bookletSide = $derived(previewPlan.booklet && previewView === 'print');
	const { width: paperWidthMm, height: paperHeightMm } = $derived(
		viewDimensions(previewPlan, previewView)
	);
	const paperRatio = $derived(`${paperWidthMm} / ${paperHeightMm}`);
	const paperRatioValue = $derived(paperWidthMm / paperHeightMm);
	const previewDrawing = $derived.by(() => {
		// Keep the saved page boundaries and artwork until the layout is edited.
		const saved = completed?.book;
		if (saved && completedPlan && !pendingDocumentSettings) {
			return {
				plan: completedPlan,
				puzzlePageCount: saved.pages.length,
				index: Math.min(pageNumber, pageCount) - 1,
				view: previewView,
				puzzles: (index: number) => saved.pages[index].puzzles,
				digitFont: saved.digitFont,
				coverArtwork: saved.coverArtwork,
				createdAt: saved.createdAt,
				guides
			};
		}
		const count = previewPlan.puzzleCount;
		const font = puzzleFont(previewPlan.style);
		const sameDifficulty = completed?.book.settings.difficulty === settings.difficulty;
		const available = sameDifficulty ? completedPuzzles : [];
		return {
			plan: previewPlan,
			puzzlePageCount: previewPageCount,
			index: Math.min(pageNumber, pageCount) - 1,
			view: previewView,
			puzzles: (index: number) => previewPuzzles(count, index * count, available),
			digitFont:
				font === 'installed'
					? previewPlan.style.installedFont
					: draftFont.choice === `${font}:${previewPlan.style.fontWeight ?? DEFAULT_DIGIT_WEIGHT}`
						? draftFont.data
						: undefined,
			coverArtwork:
				draftCover?.title === previewPlan.style.coverTitle ? draftCover?.data : undefined,
			createdAt: completed?.book.createdAt ?? new Date().toISOString(),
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
		settings.paperSize === 'Custom'
			? t(m.custom_dimensions, { dimensions: customPaperDimensionsLabel })
			: settings.paperSize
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
			value.layout?.placement,
			normalizePageSettings(value.layout ?? DEFAULT_PAGE_SETTINGS)
		]);
	}

	let requestedFont: string | undefined;
	let requestedCover: string | undefined;

	function refreshPreview() {
		if (!draftPlan.problem) lastFittingPlan = draftPlan;
		const { output, cover, coverTitle } = previewPlan.style;
		const font = puzzleFont(previewPlan.style);
		const choice = `${font}:${previewPlan.style.fontWeight ?? DEFAULT_DIGIT_WEIGHT}`;
		if (choice !== requestedFont) {
			requestedFont = choice;
			if (font !== 'installed') {
				void prepareDigitFont(previewPlan.style)
					.then((data) => {
						if (requestedFont === choice) draftFont = { choice, data };
					})
					.catch(() => {
						if (requestedFont !== choice) return;
						requestedFont = undefined;
						toast.error(t(m.could_not_preview_the_selected_font));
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
						toast.error(t(m.could_not_preview_the_cover));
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
		style.textContent = `@page { margin: 0; size: ${completedPlan.sheetWidth}mm ${completedPlan.sheetHeight}mm; }`;
	}

	function printBook() {
		if (!completed || printReady) return;
		if (!completed.book.layoutVersion) {
			toast.error(t(m.generate_again_for_new_layout));
			return;
		}
		// Chrome can suspend Trusted Types callbacks during beforeprint.
		setPrintPageStyles();
		flushSync(() => (printReady = true));
		promptAfterPrint = true;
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
		if (
			!isMobilePreview ||
			!viewport ||
			!page ||
			!window.matchMedia('(orientation: portrait)').matches
		) {
			return { x: 0, y: 0 };
		}
		const viewportTop = viewport.getBoundingClientRect().top;
		const pageTop = page.getBoundingClientRect().top;
		const island = document.querySelector<HTMLElement>('[data-preview-island]');
		const fitAreaBottom = Math.max(
			viewport.getBoundingClientRect().bottom,
			island?.getBoundingClientRect().bottom ?? viewportTop + viewport.clientHeight
		);
		const fitAreaHeight = fitAreaBottom - viewportTop;
		const y =
			page.offsetHeight <= fitAreaHeight
				? viewportTop + (fitAreaHeight - page.offsetHeight) / 2 - pageTop
				: viewport.clientWidth * 0.03 - (pageTop - viewportTop);
		return { x: 0, y };
	}

	function alignMobilePreview() {
		if (isMobilePreview && zoom === 100) pan = getFitPan();
	}

	onMount(() => {
		// Expose a small, removable console hook for local debugging.
		const debugWindow = window as Window & { bulkdoku_debug?: () => void };
		debugWindow.bulkdoku_debug = () => {
			debugDialogOpen = true;
			window.dispatchEvent(new Event('bulkdoku-debug-enabled'));
		};
		const handleDebugShortcut = (event: KeyboardEvent) => {
			if (
				event.repeat ||
				!event.ctrlKey ||
				!event.shiftKey ||
				!event.altKey ||
				event.code !== 'Slash'
			)
				return;
			event.preventDefault();
			event.stopPropagation();
			debugDialogOpen = !debugDialogOpen;
			window.dispatchEvent(new Event('bulkdoku-debug-enabled'));
		};
		window.addEventListener('keydown', handleDebugShortcut);
		workerLimits = getWorkerLimits();
		try {
			const savedWorkers = Number(localStorage.getItem('bulkdoku-worker-count'));
			if (
				Number.isInteger(savedWorkers) &&
				savedWorkers >= 1 &&
				savedWorkers <= workerLimits.manual
			) {
				workerCount = savedWorkers;
			}
		} catch {
			// The setting still works when storage is unavailable.
		}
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
		const compactHeaderMedia = window.matchMedia('(width < 28rem)');
		const syncCompactHeader = () => {
			isCompactHeader = compactHeaderMedia.matches;
		};
		syncCompactHeader();
		compactHeaderMedia.addEventListener('change', syncCompactHeader);
		const syncPreviewMode = () => {
			const nextIsMobile = mobileMedia.matches;
			if (nextIsMobile === isMobilePreview) return;
			isMobilePreview = nextIsMobile;
			zoom = 100;
			previewRenderZoom = 100;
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
				if (mounted) {
					console.error(error);
					reportFailure('read_document', error);
					toast.error(t(m.could_not_load_your_last_document));
				}
			})
			.finally(() => {
				if (!mounted) return;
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
			delete debugWindow.bulkdoku_debug;
			window.removeEventListener('keydown', handleDebugShortcut);
			mounted = false;
			compactHeaderMedia.removeEventListener('change', syncCompactHeader);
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
			const parts = { minutes, seconds: String(seconds).padStart(2, '0') };
			return hours > 0
				? t(m.duration_hours_minutes_seconds, { hours, ...parts })
				: t(m.duration_minutes_seconds, parts);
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
		settings.pageCount = normalizeDebugPageCount(settings.pageCount || 1);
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

	function normalizeDebugPageCount(value: number): number {
		return liftPageLimit && Number.isFinite(value)
			? Math.max(1, Math.round(value))
			: normalizePageCount(value);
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
		presetComboReorderId = null;
		if (open) {
			reorderPreviewId = null;
			presetComboValue = selectedPresetId ?? '';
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
		if (event.pointerType === 'mouse') event.stopPropagation();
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

	function handlePresetComboReorder(event: KeyboardEvent) {
		if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
		event.preventDefault();
		event.stopPropagation();
		if (event.isComposing || presetSearch.trim() || userPresets.length < 2) return;

		const presetId = presetComboReorderId ?? presetComboValue;
		const index = userPresets.findIndex((preset) => preset.id === presetId);
		if (index < 0) return;
		presetComboReorderId = presetId;
		const step = event.key === 'ArrowUp' ? -1 : 1;
		const destination = index + step;
		if (destination < 0 || destination >= userPresets.length) return;

		// Reveal the slot just beyond the destination so the next swap is visible.
		const neighbor = userPresets[destination + step] ?? userPresets[destination];
		const list = presetComboList;
		const row = list?.querySelector<HTMLElement>(`[data-preset-id="${CSS.escape(neighbor.id)}"]`);
		if (list && row) {
			const bounds = list.getBoundingClientRect();
			const target = row.getBoundingClientRect();
			if (target.top < bounds.top) list.scrollTop += target.top - bounds.top;
			else if (target.bottom > bounds.bottom) list.scrollTop += target.bottom - bounds.bottom;
		}
		movePresetToIndex(presetId, destination);
		persistUserPresets();
	}

	function clearPresetKeyboardReorder() {
		reorderPreviewId = null;
		presetComboReorderId = null;
	}

	function handleAppShortcut(event: KeyboardEvent) {
		if (event.defaultPrevented || event.repeat || event.isComposing) return;
		const target = event.target;
		if (
			target instanceof HTMLElement &&
			target.closest(
				'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"], [role="listbox"]'
			)
		)
			return;
		const hasPrimaryModifier = event.metaKey || event.ctrlKey;
		if (hasPrimaryModifier && event.key.toLowerCase() === 's' && !event.altKey && !event.shiftKey) {
			const downloadButton = document.querySelector<HTMLButtonElement>('[data-download-primary]');
			if (!downloadButton || downloadButton.disabled) return;
			event.preventDefault();
			downloadButton.click();
			return;
		}
		if (hasPrimaryModifier && event.key === 'Enter' && !event.altKey && !event.shiftKey) {
			if (!settingsReady || isGenerating || Boolean(draftPlan.problem)) return;
			event.preventDefault();
			void generate();
			return;
		}
		if (event.key === 'Escape' && isGenerating && !savingBook) {
			event.preventDefault();
			activeRun?.abort();
		}
	}

	function handleSelectedPresetReorderShortcut(event: KeyboardEvent) {
		handleAppShortcut(event);
		if (event.defaultPrevented) return;
		if (presetMenuOpen && !isMobilePreview) return;
		const presetId = reorderPreviewId ?? selectedPresetId;
		if (
			!presetId ||
			(event.target instanceof HTMLElement &&
				event.target.closest('[aria-keyshortcuts*="Alt+Arrow"]'))
		)
			return;
		handlePresetDragKeydown(event, presetId);
	}

	function handlePresetDragKeydown(event: KeyboardEvent, presetId: string) {
		if (
			userPresets.length < 2 ||
			presetSearch.trim() ||
			!event.altKey ||
			(event.key !== 'ArrowUp' && event.key !== 'ArrowDown')
		)
			return;
		const index = userPresets.findIndex((preset) => preset.id === presetId);
		if (index < 0) return;
		event.preventDefault();
		event.stopPropagation();
		const openingPreview = reorderPreviewId !== presetId;
		if (openingPreview) {
			reorderPreviewStart = getProfileReorderPreviewStart(index, userPresets.length);
			reorderPreviewId = presetId;
			// Mount the original order so FLIP can measure the first move.
			flushSync();
		}
		const nextIndex = index + (event.key === 'ArrowUp' ? -1 : 1);
		if (nextIndex < 0 || nextIndex >= userPresets.length) return;
		reorderPreviewOpeningMove = openingPreview;
		reorderPreviewStart = getProfileReorderPreviewStart(
			nextIndex,
			userPresets.length,
			reorderPreviewStart
		);
		movePresetToIndex(presetId, nextIndex);
		persistUserPresets();
	}

	function nextPresetName() {
		const base = t(m.profile);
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

	function nextPresetCopyName(sourceName: string, existingNames: Set<string>) {
		const copyLabel = t(m.name_copy, { name: '' });
		let suffix = '';
		let number = 2;
		while (true) {
			const name = sourceName.slice(0, 60 - copyLabel.length - suffix.length).trimEnd();
			const candidate = t(m.name_copy, { name }) + suffix;
			if (!existingNames.has(candidate.toLocaleLowerCase())) return candidate;
			suffix = ` ${number++}`;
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
			name: nextPresetCopyName(
				source.name,
				new Set(userPresets.map((preset) => preset.name.trim().toLocaleLowerCase()))
			),
			settings: { ...source.settings }
		};
		const sourceIndex = userPresets.findIndex((preset) => preset.id === source.id);
		userPresets.splice(sourceIndex + 1, 0, copy);
		persistUserPresets();
		presetRowActionsOpenId = null;
		presetActionsOpen = false;
		closePresetItemActions();
		toast.success(t(m.created_name, { name: copy.name }));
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
			if (hasDuplicateName) toast.error(t(m.a_profile_with_that_name_already_exists));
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
		toast.success(t(m.settings_reset_to_defaults));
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
		toast.success(t(m.exported_name, { name: preset.name }));
	}

	async function importProfileFiles(files: File[]) {
		if (profileFileInput) profileFileInput.value = '';
		const imported: UserPreset[] = [];
		const reservedNames = new SvelteSet(
			userPresets.map((preset) => preset.name.toLocaleLowerCase())
		);
		for (const file of files) {
			let value: unknown;
			try {
				value = JSON.parse(await file.text());
			} catch {
				toast.error(t(m.skipped_name_invalid_json, { name: file.name }));
				continue;
			}
			const parsed = parseUserPreset(value);
			if (!parsed) {
				toast.error(t(m.skipped_name_invalid_profile, { name: file.name }));
				continue;
			}
			const name = parsed.name.slice(0, 60);
			const uniqueName = reservedNames.has(name.toLocaleLowerCase())
				? nextPresetCopyName(name, reservedNames)
				: name;
			reservedNames.add(uniqueName.toLocaleLowerCase());
			const preset: UserPreset = {
				...parsed,
				id:
					typeof crypto.randomUUID === 'function'
						? crypto.randomUUID()
						: `preset-${Date.now()}-${Math.random().toString(36).slice(2)}`,
				name: uniqueName
			};
			imported.push(preset);
		}
		if (imported.length === 0) return;
		userPresets = [...imported, ...userPresets];
		persistUserPresets();
		selectPreset(imported[0]);
		toast.success(
			t(imported.length === 1 ? m.imported_count_profile : m.imported_count_profiles, {
				count: imported.length
			})
		);
	}

	function handleWindowDragOver(event: DragEvent) {
		if (!event.dataTransfer?.types.includes('Files')) return;
		event.preventDefault();
		profileDropActive = true;
	}

	function handleWindowDrop(event: DragEvent) {
		if (!event.dataTransfer?.files.length) return;
		event.preventDefault();
		profileDropActive = false;
		void importProfileFiles(Array.from(event.dataTransfer.files));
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
		toast(t(m.deleted_name, { name: deletedPreset.name }), {
			action: {
				label: t(m.undo),
				onClick: () => {
					userPresets = [...userPresets];
					userPresets.splice(deletedIndex, 0, deletedPreset);
					persistUserPresets();
				}
			}
		});
	}

	async function generate() {
		if (isGenerating || draftPlan.problem) return;
		if (customPaperSizeDialogOpen && !customPaperSizeDraftValid) {
			toast.error(t(m.enter_a_valid_custom_width_and_height_before));
			return;
		}
		clearGenerationNotice();
		persistSettings();
		const requested = $state.snapshot(settings);
		const requestedSeed = seed;
		const requestedWorkers = workerCount || undefined;
		const requestedPrintLocale =
			requested.layout?.printLanguage === 'app' || !requested.layout?.printLanguage
				? language.locale
				: requested.layout.printLanguage;
		const difficultyLabel = difficultyMessages[requested.difficulty](
			{},
			{ locale: requestedPrintLocale }
		);
		const { minClues, maxClues } = DIFFICULTIES[requested.difficulty];
		let total = 0;
		const emptyClues = requested.layout?.clueStyle === 'empty';

		const startedAt = performance.now();
		generationLogStartedAt = startedAt;
		generationLogEntries = [];
		generationLogMinimized = false;
		logGeneration('Run started');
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
		let failureStep: FailureStep = 'prepare_artwork';
		try {
			const style = requested.layout ?? DEFAULT_PAGE_SETTINGS;
			logGeneration('Preparing fonts and cover artwork');
			const now = new Date();
			const [digitFont, coverArtwork, detailArtwork] = await Promise.all([
				prepareDigitFont(style),
				prepareCoverArtwork(style),
				prepareDetailArtwork(style, difficultyLabel, now)
			]);
			failureStep = 'plan_layout';
			const plan = planPage(requested, difficultyLabel, detailArtwork);
			if (plan.problem) throw new RangeError('The selected layout does not fit.');
			total = requested.pageCount * plan.puzzleCount;
			latestProgress = { completed: 0, total };
			progress = latestProgress;
			const reusable =
				requestedSeed === undefined &&
				!emptyClues &&
				canReusePuzzles &&
				completedPuzzles.length >= total
					? completedPuzzles.slice(0, total)
					: undefined;
			logGeneration('Artwork preparation complete');
			if (controller.signal.aborted) return;
			let book;
			failureStep = 'build_book';
			if (emptyClues) {
				logGeneration('Skipping Sudoku generation for empty clues');
				book = paginatePuzzles(requested, previewPuzzles(total, 0), difficultyLabel, detailArtwork);
			} else if (reusable) {
				logGeneration(`Reusing ${reusable.length} existing puzzles`);
				book = paginatePuzzles(requested, reusable, difficultyLabel, detailArtwork);
			} else {
				logGeneration('Loading Sudoku generator');
				failureStep = 'load_generator';
				const { generateBulk } = await loadGenerator();
				if (controller.signal.aborted) return;
				stage = 'generating';
				logGeneration('Puzzle generation started');
				let nextLoggedProgress = 0.1;
				failureStep = 'generate_puzzles';
				const puzzles = await generateBulk(
					{
						count: total,
						minClues,
						maxClues,
						symmetry: 'none',
						requireSinglesSolvable: requested.difficulty === 'Beginner',
						difficulty: requested.difficulty,
						seed: requestedSeed,
						maxAttemptsPerPuzzle: 6000
					},
					{
						signal: controller.signal,
						workerCount: requestedWorkers,
						onProgress: (value) => {
							latestProgress = value;
							const fraction = value.completed / value.total;
							if (fraction >= nextLoggedProgress || value.completed === value.total) {
								logGeneration(`Generated ${value.completed} / ${value.total} puzzles`);
								nextLoggedProgress = Math.floor(fraction * 10 + 1) / 10;
							}
						}
					}
				);
				failureStep = 'build_book';
				book = createPuzzleBook(requested, puzzles, difficultyLabel, detailArtwork);
				logGeneration('Puzzle generation complete');
			}
			book.createdAt = now.toISOString();
			book.digitFont = digitFont;
			book.coverArtwork = coverArtwork;
			window.clearInterval(progressInterval);
			progress = { completed: total, total };
			etaSeconds = null;
			pdfProgress = { completed: 0, total: 1 };
			// Keep the completed puzzle count visible if PDF assembly is brief.
			pdfProgressDelay = window.setTimeout(() => (stage = 'pdf'), PROGRESS_STATUS_DELAY_MS);
			await new Promise((resolve) => window.setTimeout(resolve, 0));
			if (controller.signal.aborted) return;
			failureStep = 'assemble_pdf';
			const pdf = await createPdf(book, (completedCount, totalCount) => {
				controller.signal.throwIfAborted();
				pdfProgress = { completed: completedCount, total: totalCount };
			});
			failureStep = 'finish_generation';
			logGeneration('PDF assembly complete');
			window.clearTimeout(pdfProgressDelay);
			if (controller.signal.aborted) return;
			const result = { book, pdf };
			savingBook = true;
			await saveLatestBook(result, performance.timeOrigin + performance.now()).catch(
				(error: unknown) => {
					if (!controller.signal.aborted) {
						console.error(error);
						reportFailure('write_document', error);
						toast.error(t(m.could_not_save_your_last_document));
					}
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
			logGeneration(`Run failed: ${cause instanceof Error ? cause.message : String(cause)}`);
			if (!controller.signal.aborted) {
				console.error(cause);
				reportFailure(failureStep, cause);
				toast.error(t(m.could_not_generate_the_document));
			}
		} finally {
			if (controller.signal.aborted) logGeneration('Run cancelled');
			if (!verboseGeneration) generationLogEntries = [];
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
		if (totalSeconds < 3600)
			return t(m.time_remaining, { time: `${minutes}:${pad(remainingSeconds)}` });
		const hours = Math.floor(minutes / 60);
		return t(m.time_remaining, { time: `${hours}:${pad(minutes % 60)}:${pad(remainingSeconds)}` });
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

	function setZoom(nextZoom: number, { settle = true } = {}) {
		stopWheelZoom();
		zoom = Math.max(100, Math.min(1000, Math.round(nextZoom * 100) / 100));
		if (settle) previewRenderZoom = zoom;
		else updatePreviewRenderZoom();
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
		const targetZoom = wheelZoomTarget;
		stopWheelZoom();
		wheelAnimationTimeConstant = 85;
		wheelZoomTarget = targetZoom;
		wheelPanTarget = constrainPan(x, y, viewport, targetZoom);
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
			const topAlignedPan = getFitPan(viewport).y;
			if (page.offsetHeight <= viewport.clientHeight) return { x: 0, y: topAlignedPan };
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

	// Render ahead of the current scale so the compositor mostly shrinks the SVG.
	function updatePreviewRenderZoom() {
		if (zoom > previewRenderZoom) {
			previewRenderZoom = Math.min(1000, zoom * 1.5);
		}
	}

	function animateWheelZoom(timestamp: number) {
		const elapsed = lastWheelAnimationTime ? timestamp - lastWheelAnimationTime : 16;
		lastWheelAnimationTime = timestamp;
		const progress = 1 - Math.exp(-elapsed / wheelAnimationTimeConstant);
		zoom += (wheelZoomTarget - zoom) * progress;
		updatePreviewRenderZoom();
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
			previewRenderZoom = zoom;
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
		if (!pinchStart) previewRenderZoom = zoom;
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
			setZoom(pinchStart.zoom * (pointerDistance() / Math.max(pinchStart.distance, 1)), {
				settle: false
			});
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
		if (activePointers.size < 2 && pinchStart) {
			pinchStart = undefined;
			previewRenderZoom = zoom;
		}
		if (activePointers.size === 0) {
			dragStart = undefined;
			touchStart = undefined;
			hadMultiTouchGesture = false;
			isPanning = false;
			window.setTimeout(() => (suppressPreviewClick = false), 0);
		}
	}

	function handlePreviewWheel(event: WheelEvent) {
		const isPinch = event.ctrlKey || event.metaKey;
		if (isPinch && wheelZoomTarget <= 100) {
			// Firefox starts a pinch with a tiny negative delta, even when zooming out.
			const isPinchStart =
				event.deltaMode === WheelEvent.DOM_DELTA_PIXEL &&
				event.deltaY >= -0.1 &&
				(window.visualViewport?.scale ?? 1) > 1;
			if (event.deltaY > 0 || isPinchStart) return;
		}
		const viewport = event.currentTarget as HTMLElement;
		const delta =
			event.deltaY *
			(event.deltaMode === WheelEvent.DOM_DELTA_LINE
				? 16
				: event.deltaMode === WheelEvent.DOM_DELTA_PAGE
					? viewport.clientHeight
					: 1);
		const previousZoom = wheelZoomTarget;
		const nextZoom = Math.max(100, Math.min(1000, previousZoom * getWheelZoomFactor(delta)));
		if (isPinch && delta > 0 && nextZoom <= 100) {
			setZoom(100);
			return;
		}
		event.preventDefault();
		wheelAnimationTimeConstant = isPinch ? 16 : 45;
		const nextAnchor = getZoomAnchor(viewport, event.clientX, event.clientY);
		wheelZoomTarget = nextZoom;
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
		if (
			wheelZoomTarget > 100 &&
			['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
		) {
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
		const whole = pages.length === count && pages.every((number, index) => number === index + 1);
		if (!result.book.layoutVersion && (format !== 'pdf' || !whole)) {
			toast.error(t(m.generate_again_for_new_layout));
			return;
		}
		let failureStep: FailureStep = 'prepare_export';
		try {
			let output: Blob;
			let filename: string;
			const unit = completedPlan.booklet ? 'sheet-side' : 'page';
			const pagesLabel = pages.length === 1 ? unit : unit + 's';
			failureStep = 'render_export';
			if (format === 'pdf') {
				output = whole
					? result.pdf
					: await createPdf(
							result.book,
							undefined,
							pages.map((number) => number - 1)
						);
				filename = `bulkdoku-${pages.length}-${pagesLabel}.pdf`;
			} else {
				const render = async (number: number) => {
					failureStep = 'render_export';
					const file = {
						name: `bulkdoku-${unit}-${String(number).padStart(String(count).length, '0')}.${format}`,
						blob:
							format === 'svg'
								? new Blob([createPageSvg(result.book, number - 1)], {
										type: 'image/svg+xml;charset=utf-8'
									})
								: await createPagePng(result.book, number - 1)
					};
					failureStep = 'package_export';
					return file;
				};
				if (pages.length === 1) {
					const file = await render(pages[0]);
					output = file.blob;
					filename = file.name;
				} else {
					failureStep = 'package_export';
					output = await createZip(pages, render);
					filename = `bulkdoku-${pages.length}-${pagesLabel}-${format}.zip`;
				}
			}
			failureStep = 'start_download';
			const blobUrl = URL.createObjectURL(output);
			const link = document.createElement('a');
			link.href = blobUrl;
			link.download = filename;
			link.click();
			window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
			void starPrompt.show();
		} catch (cause) {
			console.error(cause);
			reportFailure(failureStep, cause, format);
			toast.error(t(m.could_not_prepare_the_selected_pages));
		}
	}

	const fieldRowClass =
		'gap-2 not-md:col-span-2 not-md:grid not-md:grid-cols-subgrid not-md:items-center not-md:gap-y-0';
	const orientationItemClass =
		'h-full min-w-0 flex-auto rounded-sm px-1.5 font-normal text-muted-foreground data-[state=on]:bg-muted data-[state=on]:text-foreground';
</script>

<svelte:window
	onkeydown={handleSelectedPresetReorderShortcut}
	onkeyup={(event: KeyboardEvent) => {
		if (event.key === 'Alt' || !event.altKey) clearPresetKeyboardReorder();
	}}
	onblur={clearPresetKeyboardReorder}
	ondragover={handleWindowDragOver}
	ondragleave={(event) => {
		if (event.relatedTarget === null) profileDropActive = false;
	}}
	ondrop={handleWindowDrop}
	onpointerdowncapture={handlePresetDoublePress}
	onpointerup={finishPresetDrag}
	onpointercancel={finishPresetDrag}
	onbeforeprint={() => {
		if (!completed || printReady) return;
		if (!completed.book.layoutVersion) {
			toast.error(t(m.generate_again_for_new_layout));
			return;
		}
		setPrintPageStyles();
		flushSync(() => (printReady = true));
	}}
	onafterprint={() => {
		document.getElementById(printStyleId)?.remove();
		printReady = false;
		if (promptAfterPrint) {
			promptAfterPrint = false;
			setTimeout(() => void starPrompt?.show(), 0);
		}
	}}
/>

{#if reorderPreviewId}
	<ProfileReorderPreview
		profiles={userPresets}
		movingId={reorderPreviewId}
		start={reorderPreviewStart}
		openingMove={reorderPreviewOpeningMove}
	/>
{/if}

<StarPrompt bind:this={starPrompt} />

{#if profileDropActive}
	<div
		class="pointer-events-none fixed inset-3 z-[100] grid place-items-center rounded-2xl border-2 border-dashed border-primary bg-background/90 text-center shadow-xl backdrop-blur-sm"
		aria-live="polite"
	>
		<div>
			<ImportIcon class="mx-auto mb-3 size-10 text-primary" aria-hidden="true" />
			<p class="text-lg font-bold">{t(m.drop_profile_to_import)}</p>
			<p class="mt-1 text-sm text-muted-foreground">{t(m.json_profile_files)}</p>
		</div>
	</div>
{/if}
<input
	bind:this={profileFileInput}
	class="hidden"
	type="file"
	multiple
	onchange={(event) => void importProfileFiles(Array.from(event.currentTarget.files ?? []))}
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
		aria-label={selectedPreset ? t(m.profiles_name, { name: selectedPreset.name }) : t(m.profiles)}
		title={selectedPreset ? t(m.double_click_to_rename) : undefined}
		disabled={isGenerating}
		onpointerdown={(event: PointerEvent) => handlePresetTriggerPointerDown(event, triggerProps)}
		onpointerup={(event: PointerEvent) => handlePresetTriggerPointerUp(event, triggerProps)}
	>
		{#if selectedPreset}
			<span class="min-w-0 truncate">{selectedPreset.name}</span>
		{:else}
			<span class="min-w-0 truncate text-muted-foreground">{t(m.profiles)}</span>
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
		aria-label={t(m.profile_actions)}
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
			{t(m.rename)}
		</Button>
		<Button
			variant="ghost"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => copyPreset(preset.id)}
		>
			<Copy class="size-4" aria-hidden="true" />
			{t(m.duplicate)}
		</Button>
		<Button
			variant="ghost"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => profileFileInput?.click()}
		>
			<ImportIcon class="size-4" aria-hidden="true" />
			{t(m.import_profile_json)}
		</Button>
		<Button
			variant="ghost"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => exportSelectedPreset(preset.id)}
		>
			<ExportIcon class="size-4" aria-hidden="true" />
			{t(m.export_profile_json)}
		</Button>
		<Button
			variant="ghost-destructive"
			class="h-12 w-full justify-start gap-3 px-3 text-left"
			disabled={isGenerating}
			onclick={() => preparePresetConfirmation('delete', preset.id)}
		>
			<Trash2 class="size-4" aria-hidden="true" />
			{t(m.delete)}
		</Button>
	{:else}
		<DropdownMenu.Item disabled={isGenerating} onSelect={() => void beginPresetRename(preset.id)}>
			<Pencil class="size-4" />
			{t(m.rename)}
		</DropdownMenu.Item>
		<DropdownMenu.Item disabled={isGenerating} onSelect={() => copyPreset(preset.id)}>
			<Copy class="size-4" />
			{t(m.duplicate)}
		</DropdownMenu.Item>
		<DropdownMenu.Separator class="my-1" />
		<DropdownMenu.Item disabled={isGenerating} onSelect={() => profileFileInput?.click()}>
			<ImportIcon class="size-4" />
			{t(m.import_profile_json)}
		</DropdownMenu.Item>
		<DropdownMenu.Item disabled={isGenerating} onSelect={() => exportSelectedPreset(preset.id)}>
			<ExportIcon class="size-4" />
			{t(m.export_profile_json)}
		</DropdownMenu.Item>
		<DropdownMenu.Separator class="my-1" />
		<DropdownMenu.Item
			variant="destructive"
			disabled={isGenerating}
			onSelect={() => preparePresetConfirmation('delete', preset.id)}
		>
			<Trash2 class="size-4" />
			{t(m.delete)}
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
					placeholder={t(m.search_profiles)}
					aria-label={t(m.search_profiles)}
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
			? userPresets.length > 0
				? 'min-h-0 flex-1 touch-none overflow-y-auto'
				: 'hidden'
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
									aria-label={t(m.actions_for_name, { name: preset.name })}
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
									draggingPresetId ? 'cursor-grabbing' : 'cursor-pointer',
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
												aria-label={t(m.actions_for_name, { name: preset.name })}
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
			<div class="px-3 py-3 text-sm text-muted-foreground">
				{t(m.no_profiles_match_your_search)}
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
			{t(m.create_new_profile)}
		</button>
	{:else}
		<DropdownMenu.Item onSelect={() => void createPreset()}>
			<Plus class="size-4" aria-hidden="true" />
			{t(m.create_new_profile)}
		</DropdownMenu.Item>
	{/if}
{/snippet}

<div
	data-vaul-drawer-wrapper
	class="relative flex h-svh min-h-135 w-full flex-col overflow-clip bg-background text-foreground antialiased [font-optical-sizing:auto] [font-synthesis:none] [text-rendering:optimizeLegibility] not-md:min-h-0 print:h-auto print:min-h-0 print:w-auto print:overflow-visible print:bg-white"
>
	<header
		class="z-2 flex h-18 flex-none items-center justify-between border-b border-border bg-background px-7.5 not-md:h-14 not-md:px-2.5 print:hidden"
	>
		<div class="flex min-w-0 items-center gap-2">
			<!-- eslint-disable svelte/no-navigation-without-resolve -- localePath resolves the route -->
			<a
				href={localePath(language.locale)}
				class="flex items-center text-foreground no-underline"
				aria-label={t(m.bulkdoku_home)}
			>
				<Logotype class="h-7 w-auto not-md:h-4" title="bulkdoku" />
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<MoreActions
				includeTheme
				triggerClass="not-md:flex hidden h-11 w-11"
				onAbout={() => (appInfoOpen = true)}
			/>
		</div>
		<div class="flex items-center gap-1.5">
			<div class="flex items-center gap-1 not-md:hidden">
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="ghost"
								size="icon-sm"
								aria-label={t(m.about_bulkdoku)}
								onclick={() => (appInfoOpen = true)}
							>
								<Info class="size-4" aria-hidden="true" />
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{t(m.about)}</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								href="https://github.com/1rens1/bulkdoku"
								target="_blank"
								rel="noreferrer"
								variant="ghost"
								size="sm"
								aria-label={t(m.github_repository_new_tab)}
							>
								<Icon icon={github} class="size-4" aria-hidden="true" />
								<ArrowUpRight class="size-4" aria-hidden="true" />
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{t(m.open_github_repository)}</Tooltip.Content>
				</Tooltip.Root>
				<LanguageToggle />
				<ThemeToggle />
			</div>

			{#if isMobilePreview}
				<div class="flex items-center gap-1.5 not-sm:gap-1">
					<DownloadActions
						pageCount={exportPageCount}
						pageNumber={exportPageNumber}
						mobile
						compact={isCompactHeader}
						disabled={!completed}
						booklet={completedPlan?.booklet ?? false}
						bind:selectedFormat={exportFormat}
						bind:downloading={exporting}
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
		class="relative grid min-h-0 flex-1 grid-cols-[320px_minmax(0,1fr)] not-md:grid-cols-1 not-md:grid-rows-1 md:max-[50rem]:grid-cols-[288px_minmax(0,1fr)] print:hidden"
	>
		<aside
			{@attach attachSettingsPanelBoundary}
			class="relative flex min-h-0 flex-col border-r border-border bg-background not-md:absolute not-md:inset-x-0 not-md:bottom-0 not-md:z-20 not-md:h-(--settings-pane-height) not-md:rounded-t-xl not-md:border-t not-md:border-r-0"
			aria-label={t(m.book_settings)}
		>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (keyboard-operable splitter control) -->
			<div
				role="separator"
				aria-label={t(m.resize_preview_and_settings)}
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
					data-settings-scroll
					class="min-h-0 flex-1 [scrollbar-gutter:stable] overflow-y-auto px-6 pb-6 [overflow-anchor:none] not-md:px-4 not-md:pb-3"
				>
					<div class="flex min-w-0 items-center justify-between gap-1 md:pt-6">
						<h1 class="m-0 flex min-w-0 flex-1 items-center text-lg font-bold">
							{#if !presetsReady}
								<div class="grid h-10 w-28 items-center" role="status">
									<div
										class="h-7 w-full rounded-md bg-muted motion-safe:animate-settings-shimmer motion-safe:bg-[linear-gradient(105deg,var(--muted)_30%,var(--background)_50%,var(--muted)_70%)] motion-safe:bg-size-[220%_100%]"
										aria-hidden="true"
									></div>
									<span class="sr-only">{t(m.loading_profiles)}</span>
								</div>
							{:else if selectedPreset && editingPresetId === selectedPreset.id}
								<Input
									bind:ref={presetNameInput}
									bind:value={presetNameDraft}
									aria-label={t(m.profile_name)}
									maxlength={60}
									onblur={commitPresetRename}
									onkeydown={handlePresetNameKeydown}
									class="h-9 max-w-64 font-bold"
								/>
							{:else}
								{#if isMobilePreview}
									<Drawer.Root bind:open={presetMenuOpen} direction="bottom" scrollLockTimeout={0}>
										<Drawer.Trigger>
											{#snippet child({ props })}
												{@render presetSelectorButton(props as PresetTriggerProps)}
											{/snippet}
										</Drawer.Trigger>
										<Drawer.Content
											showHandle={false}
											aria-label={t(m.choose_a_profile)}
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
														showHandle={false}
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
																{t(m.cancel)}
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
											onkeydowncapture={handlePresetComboReorder}
											collisionPadding={16}
											class="w-[var(--bits-popover-content-available-width)] gap-0 overflow-hidden rounded-lg p-px ring-1 ring-foreground/5 ring-inset dark:ring-foreground/10"
										>
											{#if userPresets.length > 0}
												<Command.Root
													bind:value={presetComboValue}
													shouldFilter={false}
													disablePointerSelection={presetComboReorderId !== null}
													class="min-h-0 rounded-lg **:data-[slot=command-item]:rounded-md **:data-[slot=input-group]:rounded-md"
												>
													{#if userPresets.length > 1}
														<Command.Input
															bind:value={presetSearch}
															placeholder={t(m.search_profiles_placeholder)}
															aria-label={t(m.search_profiles)}
														/>
													{/if}
													<Command.List
														id="preset-combobox-options"
														bind:ref={presetComboList}
														class="max-h-[min(24rem,60dvh)] overscroll-contain"
														data-preset-list
													>
														<Command.Viewport>
															{#if userPresets.length > 0}
																<Command.Empty>{t(m.no_profiles_found)}</Command.Empty>
															{/if}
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
																	animate:flip={{
																		duration: prefersReducedMotion.current ? 0 : 140
																	}}
																	oncontextmenu={(event) =>
																		handlePresetRowContextMenu(event, preset.id)}
																>
																	<Command.Item
																		value={preset.id}
																		data-checked={selectedPresetId === preset.id}
																		class={[
																			'group relative min-w-0 flex-1 touch-none focus:bg-transparent',
																			draggingPresetId ? 'cursor-grabbing' : 'cursor-pointer',
																			selectedPresetId === preset.id ? 'pr-3' : 'pr-10'
																		]}
																		aria-current={selectedPresetId === preset.id
																			? 'true'
																			: undefined}
																		aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
																		onpointerdown={(event: PointerEvent) =>
																			beginPresetPointerGesture(event, preset.id)}
																		onpointermove={(event: PointerEvent) => updatePresetDrag(event)}
																		onpointerup={finishPresetDrag}
																		onpointercancel={finishPresetDrag}
																		onSelect={() => {
																			if (suppressPresetSelection || draggingPresetId) return;
																			selectPreset(preset);
																		}}
																	>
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
																							aria-label={t(m.actions_for_name, {
																								name: preset.name
																							})}
																							disabled={isGenerating}
																							onpointerdown={(event: PointerEvent) => {
																								event.stopPropagation();
																								props.onpointerdown?.(event);
																							}}
																							onclick={(event: MouseEvent) =>
																								event.stopPropagation()}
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
														</Command.Viewport>
													</Command.List>
												</Command.Root>
											{/if}
											<div
												class={userPresets.length > 0 ? 'border-t border-border/60 p-1.5' : 'p-1.5'}
											>
												<Button
													variant="ghost"
													class="h-9 w-full justify-start gap-2 px-3"
													disabled={isGenerating}
													onclick={() => void createPreset()}
												>
													<Plus class="size-4" aria-hidden="true" />
													{t(m.create_new_profile)}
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
								<Drawer.Content
									showHandle={false}
									class="gap-1 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
								>
									{#if selectedPreset}
										<Drawer.Header class="px-1 pb-2 text-left">
											<Drawer.Title class="truncate">{selectedPreset.name}</Drawer.Title>
										</Drawer.Header>
										{@render presetActionItems(selectedPreset, true)}
										<Button
											variant="ghost"
											class="h-12 w-full justify-start gap-3 px-3"
											onclick={() => preparePresetConfirmation('reset')}
										>
											<RotateCcw class="size-4" aria-hidden="true" />
											{t(m.restore_default_settings)}
										</Button>
									{:else}
										<Button
											variant="ghost"
											class="h-12 w-full justify-start gap-3 px-3"
											onclick={() => profileFileInput?.click()}
										>
											<ImportIcon class="size-4" aria-hidden="true" />
											{t(m.import_profile_json)}
										</Button>
										<Button
											variant="ghost"
											class="h-12 w-full justify-start gap-3 px-3"
											onclick={() => preparePresetConfirmation('reset')}
										>
											<RotateCcw class="size-4" aria-hidden="true" />
											{t(m.restore_default_settings)}
										</Button>
									{/if}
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
										<DropdownMenu.Separator />
										<DropdownMenu.Item onSelect={() => preparePresetConfirmation('reset')}>
											<RotateCcw class="size-4" aria-hidden="true" />
											{t(m.restore_default_settings)}
										</DropdownMenu.Item>
									{:else}
										<DropdownMenu.Item onSelect={() => profileFileInput?.click()}>
											<ImportIcon class="size-4" aria-hidden="true" />
											{t(m.import_profile_json)}
										</DropdownMenu.Item>
										<DropdownMenu.Separator />
										<DropdownMenu.Item onSelect={() => preparePresetConfirmation('reset')}>
											<RotateCcw class="size-4" aria-hidden="true" />
											{t(m.restore_default_settings)}
										</DropdownMenu.Item>
									{/if}
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						{/if}
					</div>
					{#if settingsReady}
						<Field.Group
							class="mt-5 gap-5 not-md:grid not-md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] not-md:gap-x-4 not-md:gap-y-4.5 max-[480px]:grid-cols-[max-content_minmax(0,1fr)]"
						>
							<Field.Field class={fieldRowClass}>
								<Field.Label for="page-count">{t(m.page_count)}</Field.Label>
								<CountInput
									id="page-count"
									label={t(m.page_count_lowercase)}
									value={settings.pageCount}
									max={liftPageLimit ? Number.MAX_SAFE_INTEGER : MAX_PAGE_COUNT}
									disabled={isGenerating}
									onChange={(count: number) => {
										settings.pageCount = count;
										persistSettings();
									}}
								/>
							</Field.Field>
							<Field.Field class={fieldRowClass}>
								<Field.Label for="difficulty">{t(m.difficulty)}</Field.Label>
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
										{t(difficultyMessages[settings.difficulty])}
									</Select.Trigger>
									<Select.Content>
										{#each DIFFICULTY_LEVELS as level, index (level)}
											{@const preset = DIFFICULTIES[level]}
											<Select.Item
												value={level}
												label={t(difficultyMessages[level])}
												showSelectedCheck={false}
												class="pr-3"
											>
												<span
													class="grid w-full grid-cols-[minmax(0,1fr)_5.25rem] items-center gap-x-3 whitespace-normal"
												>
													<span class="grid min-w-0 gap-1">
														<span class="inline-flex items-center gap-1.5 font-semibold">
															{t(difficultyMessages[level])}
															{#if settings.difficulty === level}
																<Check class="size-3.5 shrink-0" aria-hidden="true" />
															{/if}
														</span>
														<span class="text-xs leading-snug text-muted-foreground">
															{t(techniqueLabels[level])}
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
															{t(m.min_max_clues, {
																min: preset.minClues,
																max: preset.maxClues
															})}
														</span>
													</span>
												</span>
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>
							<Field.Field class={fieldRowClass}>
								<Field.Label for="paper-size">{t(m.paper_size)}</Field.Label>
								<Popover.Root bind:open={paperSizePickerOpen}>
									<Popover.Trigger
										id="paper-size"
										role="combobox"
										aria-label={t(m.paper_size_size, { size: customPaperSizeTriggerLabel })}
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
												placeholder={t(m.search_paper_sizes_placeholder)}
												aria-label={t(m.search_paper_sizes)}
											/>
											<Command.List class="min-h-0 overscroll-contain">
												<Command.Empty>{t(m.no_paper_sizes_found)}</Command.Empty>
												{#each PAPER_SIZE_GROUPS as group (group.label)}
													<Command.Group
														heading={group.label
															? t(paperSizeGroupMessages[group.label])
															: undefined}
														class="p-0"
													>
														{#each group.sizes as size (size.value)}
															<Command.Item
																value={size.value}
																keywords={[
																	size.description,
																	...(size.value === 'Statement' ? [t(m.half_letter)] : []),
																	...(group.label
																		? [group.label, t(paperSizeGroupMessages[group.label])]
																		: [])
																]}
																data-checked={settings.paperSize === size.value}
																onSelect={() => selectPaperSize(size.value)}
															>
																<span class="grid min-w-0 gap-1">
																	<span class="font-semibold">{size.value}</span>
																	<span class="text-xs leading-snug text-muted-foreground">
																		{size.value === 'Statement'
																			? size.description.replace('Half Letter', t(m.half_letter))
																			: size.description}
																	</span>
																</span>
															</Command.Item>
														{/each}
													</Command.Group>
												{/each}
												<Command.Item
													value="Custom"
													keywords={[t(m.custom)]}
													data-checked={settings.paperSize === 'Custom'}
													onSelect={() => selectPaperSize('Custom')}
												>
													<span class="grid min-w-0 gap-1">
														<span class="font-semibold">{t(m.custom)}</span>
														<span class="text-xs leading-snug text-muted-foreground">
															{customPaperDimensionsLabel}
															{t(m.click_to_edit)}
														</span>
													</span>
												</Command.Item>
											</Command.List>
										</Command.Root>
									</Popover.Content>
								</Popover.Root>
							</Field.Field>
							<Field.Field class={fieldRowClass}>
								<Field.Title id="page-orientation-label">{t(m.orientation)}</Field.Title>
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
											{t(m.portrait)}
										</span>
									</ToggleGroup.Item>
									<ToggleGroup.Item value="landscape" class={orientationItemClass}>
										<span class="flex items-center justify-center gap-2">
											<RectangleHorizontal class="size-4" aria-hidden="true" />
											{t(m.landscape)}
										</span>
									</ToggleGroup.Item>
								</ToggleGroup.Root>
							</Field.Field>
						</Field.Group>
						<PageLayoutSettings
							layout={pageSettings}
							plan={draftPlan}
							{guides}
							unit={customUnit}
							disabled={isGenerating}
							onChange={setPageSettings}
							onGuidesChange={(value: boolean) => (guides = value)}
							onUnitChange={setCustomUnit}
						>
							{#snippet advancedSettings()}
								<Field.Field class="gap-2">
									<Field.Label for="puzzle-seed">{t(m.puzzle_seed)}</Field.Label>
									<InputGroup.Root class="h-11.5 rounded-md not-md:h-12">
										<InputGroup.Input
											id="puzzle-seed"
											type="text"
											inputmode="numeric"
											bind:value={seedInput}
											onchange={(event) => {
												const normalized = seed === undefined ? '' : String(seed);
												seedInput = normalized;
												event.currentTarget.value = normalized;
											}}
											placeholder={t(m.puzzle_seed_random)}
											disabled={isGenerating}
											class="tabular-nums"
										/>
										<InputGroup.Addon align="inline-end">
											<Tooltip.Root>
												<Tooltip.Trigger>
													{#snippet child({ props })}
														<InputGroup.Button
															{...props}
															size="icon-sm"
															aria-label={t(m.randomize_puzzle_seed)}
															disabled={isGenerating}
															onclick={() =>
																(seedInput = String(crypto.getRandomValues(new Uint32Array(1))[0]))}
														>
															<Dice5 class="size-4" aria-hidden="true" />
														</InputGroup.Button>
													{/snippet}
												</Tooltip.Trigger>
												<Tooltip.Content>{t(m.randomize_puzzle_seed)}</Tooltip.Content>
											</Tooltip.Root>
										</InputGroup.Addon>
									</InputGroup.Root>
								</Field.Field>
								<WorkerSettings
									value={workerCount}
									limits={workerLimits}
									disabled={isGenerating}
									onChange={(value) => {
										workerCount = value;
										try {
											localStorage.setItem('bulkdoku-worker-count', String(value));
										} catch {
											// The setting still works when storage is unavailable.
										}
									}}
								/>
							{/snippet}
						</PageLayoutSettings>
					{:else}
						<div
							class="mt-5 grid gap-5 not-md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] not-md:gap-x-4 not-md:gap-y-4.5 max-[480px]:grid-cols-[max-content_minmax(0,1fr)]"
							aria-hidden="true"
						>
							{#each [m.page_count, m.difficulty, m.paper_size, m.orientation] as label (label)}
								<div
									class="grid gap-2 not-md:col-span-2 not-md:grid-cols-subgrid not-md:items-center not-md:gap-y-0"
								>
									<span class="text-sm font-medium">{t(label)}</span>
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
									<p class="text-sm" role="status">{t(m.preparing_generator)}</p>
								{:else if stage === 'generating'}
									<div class="grid grid-cols-[1fr_auto] items-baseline gap-x-2">
										<span>
											<NumberFlow
												locales={language.locale}
												value={progress.completed}
												format={{ useGrouping: true }}
											/>
										</span>
										<span class="text-right">{formatEta(etaSeconds)}</span>
										<span class="text-xs text-muted-foreground">
											/ <NumberFlow
												locales={language.locale}
												value={progress.total}
												format={{ useGrouping: true }}
											/>
											{t(m.puzzles)}
										</span>
										<span class="text-right text-xs text-muted-foreground">
											{puzzlesPerSec}{t(m.per_second)}
										</span>
									</div>
									<Progress
										value={progress.completed}
										max={progress.total}
										class="h-2 motion-reduce:**:data-[slot=progress-indicator]:transition-none"
										aria-label={t(m.puzzles_generated)}
									/>
								{:else}
									<p class="text-sm" role="status">{t(m.building_pdf)}</p>
									<Progress
										value={pdfProgress.completed}
										max={pdfProgress.total}
										class="h-2 motion-reduce:**:data-[slot=progress-indicator]:transition-none"
										aria-label={t(m.pdf_built)}
									/>
								{/if}
							</div>
							{#if stage !== 'pdf'}
								<Button
									variant="ghost"
									size="icon-sm"
									class="shrink-0 rounded-full"
									aria-label={t(m.cancel_generation)}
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
										locales={language.locale}
										value={generationNotice.puzzleCount}
										format={{ useGrouping: true }}
									/>
									{t(m.puzzles_generated_count)}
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
									{t(difficultyMessages[generationNotice.difficulty])}
								</span>
								<span
									class="inline-flex h-5.5 items-center rounded-full border border-border bg-transparent px-2 text-muted-foreground"
								>
									{t(generationNotice.pageCount === 1 ? m.count_page : m.count_pages, {
										count: generationNotice.pageCount
									})}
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
								<p class="min-w-0 truncate text-sm font-medium">{t(m.generation_canceled)}</p>
							</div>
						{/if}
					</div>
				{:else}
					<Separator />
				{/if}
				<div class="flex flex-none items-center px-6 py-3 not-md:px-4 md:h-17.5">
					<Button
						size="lg"
						class={[
							'w-full not-md:h-13.5 not-md:text-[15px]',
							{
								'pointer-events-none opacity-50':
									!settingsReady || isGenerating || Boolean(draftPlan.problem)
							}
						]}
						aria-disabled={!settingsReady || isGenerating || Boolean(draftPlan.problem)}
						tabindex={!settingsReady || isGenerating || Boolean(draftPlan.problem) ? -1 : undefined}
						onclick={() => {
							if (settingsReady && !isGenerating && !draftPlan.problem) void generate();
						}}
						disabled={!settingsReady || isGenerating || Boolean(draftPlan.problem)}
					>
						{isGenerating ? t(m.generating) : t(m.generate)}
					</Button>
				</div>
			</div>
		</aside>
		<section
			class="relative grid min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto_auto] not-md:row-start-1 not-md:h-[calc(100%-var(--settings-pane-height)+0.75rem)] not-md:grid-rows-1"
			aria-label={t(m.book_preview)}
		>
			<div class="relative min-h-0 overflow-clip bg-secondary">
				<VersionWatermark />
				{#if !settingsReady}
					<div
						class="absolute inset-0 grid place-items-center"
						transition:fade={{ duration: startupFadeDuration }}
					>
						<LoadingScreen />
					</div>
				{:else}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (custom document canvas has arrow, zoom, pan and gesture controls) -->
					<div
						class={[
							'absolute inset-0 grid touch-pinch-zoom place-items-center outline-none select-none not-md:bottom-[4.5rem] focus-visible:shadow-[inset_0_0_0_2px_var(--ring)] pointer-coarse:touch-none',
							{ 'cursor-grabbing!': isPanning }
						]}
						style:cursor={isPanning ? 'grabbing' : wheelZoomTarget > 100 ? 'grab' : 'zoom-in'}
						transition:fade={{ duration: startupFadeDuration }}
						data-preview-viewport
						tabindex="0"
						role="application"
						aria-label={t(m.document_preview_scroll_to_zoom_around_the_pointer)}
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
									style:width={`${previewRenderZoom}%`}
									style:height={`${previewRenderZoom}%`}
									style:left={`${previewRenderOffset}%`}
									style:top={`${previewRenderOffset}%`}
									style:transform={`translate(${pan.x}px, ${pan.y}px) scale(${zoom / previewRenderZoom})`}
									style:will-change={zoom !== previewRenderZoom ? 'transform' : undefined}
									style:cursor="inherit"
									aria-label={zoom > 100
										? isMobilePreview
											? t(m.fit_width_to_preview)
											: t(m.fit_page_to_preview)
										: t(m.zoom_in_on_page)}
								>
									<PreviewPage drawing={previewDrawing} />
								</button>
							</div>
						</div>
					</div>
					{#if draftPlan.problem}
						<p
							class="pointer-events-none absolute inset-x-2 top-2 z-10 mx-auto w-fit rounded-md bg-background px-2.5 py-1 text-center text-xs text-muted-foreground shadow-sm"
							role="status"
						>
							{t(m.showing_last_layout_that_fits)}
						</p>
					{/if}
				{/if}
			</div>
			<Separator class="not-md:hidden" />
			{#if settingsReady}
				<div
					data-preview-island
					class="not-md:absolute not-md:inset-x-0 not-md:bottom-6 not-md:z-10"
				>
					<div
						transition:revealIsland
						class="grid items-center bg-background not-md:mx-auto not-md:h-12 not-md:w-fit not-md:max-w-[calc(100vw-1rem)] not-md:grid-cols-[minmax(0,1fr)] not-md:overflow-x-auto not-md:rounded-full not-md:border not-md:border-border/60 not-md:bg-background/75 not-md:px-1 not-md:shadow-2xl not-md:backdrop-blur-md md:flex md:h-17.5 md:gap-2 md:px-2 lg:gap-4.5 lg:px-6"
					>
						<div
							class="flex items-center gap-0 tabular-nums not-md:justify-self-center not-md:[grid-area:1/1] lg:gap-3"
						>
							<div class="flex items-center gap-1 not-md:gap-0.5">
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="ghost"
												size="icon-lg"
												class="relative not-md:rounded-full after:absolute after:-inset-1 after:content-[''] md:max-lg:w-9"
												aria-label={bookletSide ? t(m.previous_sheet_side) : t(m.previous_page)}
												onclick={() => goToPage(pageNumber - 1)}
												disabled={pageNumber <= 1}
											>
												<ChevronLeft size={18} />
											</Button>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>
										{bookletSide ? t(m.previous_sheet_side) : t(m.previous_page)}
									</Tooltip.Content>
								</Tooltip.Root>
								<label>
									<span class="sr-only">{t(m.current_page)}</span><Input
										aria-label={bookletSide ? t(m.current_sheet_side) : t(m.current_page)}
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
												size="icon-lg"
												class="relative not-md:rounded-full after:absolute after:-inset-1 after:content-[''] md:max-lg:w-9"
												aria-label={bookletSide ? t(m.next_sheet_side) : t(m.next_page)}
												onclick={() => goToPage(pageNumber + 1)}
												disabled={pageNumber >= pageCount}
											>
												<ChevronRight size={18} />
											</Button>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>
										{bookletSide ? t(m.next_sheet_side) : t(m.next_page)}
									</Tooltip.Content>
								</Tooltip.Root>
							</div>
							<div class="flex items-center gap-0.5">
								{#if previewPlan.booklet}
									<div class="shrink-0" transition:revealIslandItem>
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<Button
														{...props}
														variant={bookletSide ? 'secondary' : 'ghost'}
														size="icon-lg"
														class="not-md:rounded-full"
														aria-label={bookletSide
															? t(m.show_reading_order)
															: t(m.show_imposed_sheets)}
														onclick={switchPreviewView}
													>
														<BookOpen size={16} />
													</Button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content>
												{bookletSide ? t(m.show_reading_order) : t(m.show_imposed_sheets)}
											</Tooltip.Content>
										</Tooltip.Root>
									</div>
									{#if bookletSide}
										<div class="shrink-0" transition:revealIslandItem>
											<span
												class="block w-max px-1 text-xs text-muted-foreground"
												aria-live="polite"
											>
												{pageNumber % 2 ? t(m.front) : t(m.back)}
											</span>
										</div>
									{/if}
								{/if}
								{#if isMobilePreview && wheelZoomTarget > 100}
									<div class="shrink-0" transition:revealIslandItem>
										<Button
											variant="ghost"
											size="icon-lg"
											class="rounded-full"
											aria-label={t(m.fit_width_to_preview)}
											onclick={() => animateToZoom(100)}
										>
											<Minimize2 size={16} />
										</Button>
									</div>
								{/if}
							</div>

							<div class="flex items-center justify-start not-md:hidden">
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="ghost"
												size="icon-sm"
												class="md:max-lg:w-7"
												aria-label={t(m.zoom_out)}
												onclick={() => zoomByWheelStep(-1)}
												disabled={wheelZoomTarget <= 100}
											>
												<Minus size={16} />
											</Button>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>{t(m.zoom_out)}</Tooltip.Content>
								</Tooltip.Root>
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="ghost"
												size="icon-sm"
												class="md:max-lg:w-7"
												aria-label={isMobilePreview
													? t(m.fit_width_to_preview)
													: t(m.fit_page_to_preview)}
												onclick={() => animateToZoom(100)}
												disabled={wheelZoomTarget <= 100}
											>
												<ZoomOut size={16} />
											</Button>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>
										{isMobilePreview ? t(m.fit_width) : t(m.fit_page)}
									</Tooltip.Content>
								</Tooltip.Root>
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="ghost"
												size="icon-sm"
												class="md:max-lg:w-7"
												aria-label={t(m.zoom_in)}
												onclick={() => zoomByWheelStep(1)}
												disabled={wheelZoomTarget >= 1000}
											>
												<Plus size={16} />
											</Button>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>{t(m.zoom_in)}</Tooltip.Content>
								</Tooltip.Root>
							</div>
						</div>

						{#if !isMobilePreview}
							<DownloadActions
								class="not-md:hidden md:ml-auto"
								pageCount={exportPageCount}
								pageNumber={exportPageNumber}
								disabled={!completed}
								booklet={completedPlan?.booklet ?? false}
								bind:selectedFormat={exportFormat}
								bind:downloading={exporting}
								bind:pageScope={exportPageScope}
								bind:customPageRange={exportCustomPageRange}
								onPrint={printBook}
								onDownload={downloadBook}
							/>
						{/if}
					</div>
				</div>
			{:else}
				<div
					data-preview-island
					class="hidden bg-background md:block md:h-17.5"
					aria-hidden="true"
				></div>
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
							coverArtwork: completed.book.coverArtwork,
							createdAt: completed.book.createdAt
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
				<Dialog.Title>{t(m.custom_paper_size)}</Dialog.Title>
				<Dialog.Description>{t(m.enter_the_width_and_height_for_your_paper)}</Dialog.Description>
			</Dialog.Header>
			<div class="grid grid-cols-2 items-end gap-3 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
				<div class="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
					<span class="text-sm font-medium">{t(m.units)}</span>
					<MeasurementUnits value={customUnit} onChange={setCustomUnit} />
				</div>
				<label class="grid min-w-0 gap-1.5 text-sm font-medium" for="custom-width">
					{t(m.width)}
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
							{t(m.width_must_be_between_range, {
								range:
									customUnit === 'mm' ? t(m.millimeter_dimension_range) : t(m.inch_dimension_range)
							})}
						</span>
					{/if}
				</label>
				<label class="grid min-w-0 gap-1.5 text-sm font-medium" for="custom-height">
					{t(m.height)}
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
							{t(m.height_must_be_between_range, {
								range:
									customUnit === 'mm' ? t(m.millimeter_dimension_range) : t(m.inch_dimension_range)
							})}
						</span>
					{/if}
				</label>
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => handleCustomPaperSizeDialogOpenChange(false)}>
					{t(m.cancel)}
				</Button>
				<Button disabled={!customPaperSizeDraftValid} onclick={saveCustomPaperSize}>
					{t(m.use_size)}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
	<Dialog.Root open={renamePresetDialogOpen} onOpenChange={handlePresetRenameDialogOpenChange}>
		<Dialog.Content showCloseButton={false}>
			<Dialog.Header>
				<Dialog.Title>{t(m.rename_profile)}</Dialog.Title>
				<Dialog.Description>
					{t(m.choose_a_new_name_for_name, { name: editingPreset?.name ?? t(m.this_profile) })}
				</Dialog.Description>
			</Dialog.Header>
			<Input
				bind:ref={renamePresetDialogInput}
				bind:value={presetNameDraft}
				aria-label={t(m.profile_name)}
				maxlength={60}
				onkeydown={handlePresetRenameDialogKeydown}
			/>
			<Dialog.Footer>
				<Button variant="outline" onclick={cancelPresetRename}>{t(m.cancel)}</Button>
				<Button disabled={!presetNameDraft.trim()} onclick={commitPresetRename}>
					{t(m.save)}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
	<Dialog.Root open={presetConfirmationOpen} onOpenChange={handlePresetConfirmationOpenChange}>
		<Dialog.Content showCloseButton={false}>
			<Dialog.Header>
				{#if presetConfirmationAction === 'delete'}
					<Dialog.Title>
						{t(m.confirm_delete_profile, {
							name: pendingDeletePresetName ?? t(m.profile_lowercase)
						})}
					</Dialog.Title>
				{:else}
					<Dialog.Title>{t(m.confirm_reset_settings)}</Dialog.Title>
					<Dialog.Description>
						{t(m.reset_settings_description)}
					</Dialog.Description>
				{/if}
			</Dialog.Header>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => handlePresetConfirmationOpenChange(false)}>
					{t(m.cancel)}
				</Button>
				<Button
					variant={presetConfirmationAction === 'delete' ? 'destructive' : 'secondary'}
					onclick={confirmPresetAction}
				>
					{presetConfirmationAction === 'delete' ? t(m.delete) : t(m.reset)}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
	<Dialog.Root bind:open={appInfoOpen}>
		<Dialog.Content id="about-dialog">
			<Dialog.Header>
				<Dialog.Title>{t(m.about)}</Dialog.Title>
				<Dialog.Description>
					{t(m.about_description)}
				</Dialog.Description>
			</Dialog.Header>

			<div>
				<p class="text-muted-foreground">
					{t(m.version_label)}
					<span class="font-medium text-foreground">{__APP_VERSION__}</span>
				</p>
				<p class="text-muted-foreground">
					{t(m.created_by)}
					<a
						class="font-medium text-foreground underline underline-offset-4 hover:text-foreground"
						href="https://rens.vercel.app/"
						target="_blank"
						rel="noreferrer"
					>
						rens <ArrowUpRight class="inline size-3.5" aria-hidden="true" />
					</a>
					<a
						class="font-medium text-foreground hover:text-foreground"
						href="https://github.com/1rens1"
						target="_blank"
						rel="noreferrer"
					>
						(<Icon icon={github} class="inline size-3.5" aria-hidden="true" />
						<span class="underline underline-offset-4">1rens1</span>) <ArrowUpRight
							class="inline size-3.5"
							aria-hidden="true"
						/>
					</a>
				</p>
			</div>

			<div class="grid gap-2">
				{#snippet aboutDisclosure(
					id: string,
					label: string,
					expanded: boolean,
					toggle: () => void,
					content: Snippet
				)}
					<section class="group/disclosure-item text-sm">
						<button
							type="button"
							class="group/disclosure flex w-full cursor-pointer items-center gap-1.5 rounded-sm text-left font-medium"
							aria-expanded={expanded}
							aria-controls={id}
							onclick={toggle}
						>
							{label}
							<ChevronRight
								class="size-4 text-muted-foreground transition-transform group-aria-expanded/disclosure:rotate-90 motion-reduce:transition-none"
								aria-hidden="true"
							/>
						</button>
						<div
							{id}
							inert={!expanded}
							class={[
								'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
								expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
							]}
						>
							<div class="min-h-0 overflow-hidden">
								<div class="space-y-3 pt-2 group-not-last/disclosure-item:pb-4">
									{@render content()}
								</div>
							</div>
						</div>
					</section>
				{/snippet}

				{#snippet privacyContent()}
					<div class="flex items-center justify-between gap-4 rounded-lg bg-muted p-3">
						<div>
							<p id="about-error-reports" class="font-medium">{t(m.error_reports)}</p>
							<p id="about-error-reports-description" class="text-xs text-muted-foreground">
								{t(telemetryAvailable ? m.error_reports_description : m.error_reports_unavailable)}
							</p>
						</div>
						<Switch
							checked={telemetryAvailable && privacyChoices.errors}
							disabled={!telemetryAvailable}
							onCheckedChange={(errors) => savePrivacy({ errors })}
							aria-labelledby="about-error-reports"
							aria-describedby="about-error-reports-description"
						/>
					</div>
					<div class="flex items-center justify-between gap-2">
						<a
							href={privacyPolicyPath()}
							target="_blank"
							rel="noopener"
							class="inline-flex items-center gap-1 text-muted-foreground underline underline-offset-4 hover:text-foreground"
						>
							{t(m.privacy_policy)}
							<ArrowUpRight class="size-3" aria-hidden="true" />
						</a>
						<PrivacyProviderIcons portalTarget="#about-dialog" />
					</div>
				{/snippet}

				{#snippet licensingContent()}
					<p class="text-muted-foreground">{t(m.license_notice)}</p>
					<ul class="space-y-1 text-muted-foreground">
						<li>
							<a
								class="underline underline-offset-4 hover:text-foreground"
								href="https://github.com/1rens1/bulkdoku/blob/main/LICENSE"
								target="_blank"
								rel="noreferrer"
							>
								{t(m.project_license)}
							</a>
						</li>
						<li>
							<a
								href="#third-party-notices"
								aria-busy={thirdPartyNoticesLoading}
								class="underline underline-offset-4 hover:text-foreground"
								onclick={(event) => {
									event.preventDefault();
									void openThirdPartyNotices();
								}}
							>
								{t(m.third_party_notices)}
							</a>
						</li>
					</ul>
				{/snippet}
				{@render aboutDisclosure(
					'about-privacy',
					t(m.privacy),
					aboutPrivacyOpen,
					() => (aboutPrivacyOpen = !aboutPrivacyOpen),
					privacyContent
				)}
				{@render aboutDisclosure(
					'about-licensing',
					t(m.legal_and_attribution),
					aboutLicensingOpen,
					() => (aboutLicensingOpen = !aboutLicensingOpen),
					licensingContent
				)}
			</div>

			<div class="flex flex-wrap items-center gap-x-5 gap-y-1">
				<Button
					href="https://github.com/1rens1/bulkdoku"
					target="_blank"
					rel="noreferrer"
					variant="link"
					class="px-0"
					size="sm"
				>
					<Icon icon={github} class="size-4" aria-hidden="true" />
					{t(m.github_repository)}
					<ArrowUpRight class="size-4" aria-hidden="true" />
				</Button>
				<Button
					href="https://github.com/1rens1/bulkdoku/issues/new/choose"
					target="_blank"
					rel="noreferrer"
					variant="link"
					class="px-0"
					size="sm"
				>
					<Bug class="size-4" aria-hidden="true" />
					{t(m.report_issue)}
					<ArrowUpRight class="size-4" aria-hidden="true" />
				</Button>
			</div>

			<Dialog.Footer>
				<Button
					variant="ghost"
					onclick={() => {
						window.dispatchEvent(
							new KeyboardEvent('keydown', {
								code: 'Slash',
								key: '/',
								metaKey: /Mac/.test(navigator.platform),
								ctrlKey: !/Mac/.test(navigator.platform),
								bubbles: true
							})
						);
					}}
				>
					{t(m.open_keyboard_shortcuts)}
				</Button>
				<Button variant="ghost-destructive" onclick={() => (clearAppDataOpen = true)}>
					{t(m.clear_all_app_data)}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
	<Dialog.Root bind:open={thirdPartyNoticesOpen}>
		<Dialog.Content class="max-h-[min(85dvh,48rem)] overflow-hidden sm:max-w-3xl">
			<Dialog.Header>
				<Dialog.Title>{t(m.third_party_notices)}</Dialog.Title>
			</Dialog.Header>
			{#if thirdPartyNotices}
				<Accordion.Root type="multiple" class="max-h-[min(65dvh,34rem)] overflow-y-auto">
					{#each thirdPartyNotices as notice (notice.name)}
						<Accordion.Item value={notice.name}>
							<Accordion.Trigger class="items-center py-3">
								<span class="min-w-0 flex-1">
									<span class="block truncate font-medium">{notice.name}</span>
									<span class="block text-xs text-muted-foreground">
										{notice.version} · {notice.license}
									</span>
								</span>
							</Accordion.Trigger>
							<Accordion.Content class="space-y-3">
								<p class="text-muted-foreground">{t(m.copyright_label)}: {notice.copyright}</p>
								{#if notice.source}
									<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- External license URL -->
									<a href={notice.source} target="_blank" rel="noreferrer">
										{t(m.upstream_license)}
									</a>
								{/if}
								<pre
									class="max-h-80 overflow-auto rounded-xl border bg-muted/40 p-3 text-xs leading-relaxed whitespace-pre-wrap">{notice.licenseText}</pre>
							</Accordion.Content>
						</Accordion.Item>
					{/each}
				</Accordion.Root>
			{:else}
				<a
					href="https://github.com/1rens1/bulkdoku/tree/main/src/lib/legal"
					target="_blank"
					rel="noreferrer"
				>
					{t(m.third_party_notices)}
				</a>
			{/if}
		</Dialog.Content>
	</Dialog.Root>
	<Dialog.Root bind:open={clearAppDataOpen}>
		<Dialog.Content class="sm:max-w-sm">
			<Dialog.Header>
				<Dialog.Title>{t(m.clear_all_preferences_data)}</Dialog.Title>
				<Dialog.Description>
					{t(m.clear_app_data_description)}
				</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (clearAppDataOpen = false)}>
					{t(m.cancel)}
				</Button>
				<Button variant="destructive" onclick={clearAppData}>{t(m.clear_data)}</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
	<DebugSettingsDialog bind:open={debugDialogOpen} bind:liftPageLimit bind:verboseGeneration />
	{#if verboseGeneration}
		<GenerationLog bind:minimized={generationLogMinimized} entries={generationLogEntries} />
	{/if}
	{#if privacyOpen}
		<PrivacyCard
			choices={privacyChoices}
			fadeDuration={startupFadeDuration}
			onchange={savePrivacy}
			onclose={dismissPrivacy}
		/>
	{/if}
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
