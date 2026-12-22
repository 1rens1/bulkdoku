<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import Minimize2 from '@lucide/svelte/icons/minimize-2';
	import Maximize2 from '@lucide/svelte/icons/maximize-2';
	import ChevronsDown from '@lucide/svelte/icons/chevrons-down';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	const { t } = getLanguage();
	let {
		entries,
		minimized = $bindable(false),
		autoScroll = $bindable(true)
	}: {
		entries: string[];
		minimized?: boolean;
		autoScroll?: boolean;
	} = $props();
	type Edge = { north: boolean; east: boolean; south: boolean; west: boolean };
	let position = $state<{ left: number; top: number }>();
	let size = $state<{ width: number; height: number }>();
	let logBody: HTMLDivElement | null = null;
	let dragging = $state(false);
	let resizing = $state(false);
	let edgeCursor = $state('');
	let interaction = $state<
		| {
				kind: 'drag';
				x: number;
				y: number;
				left: number;
				top: number;
				width: number;
				height: number;
		  }
		| { kind: 'resize'; x: number; y: number; rect: DOMRect; edge: Edge }
	>();

	$effect(() => {
		const latestEntry = entries[entries.length - 1];
		void latestEntry;
		if (autoScroll && !minimized && logBody) logBody.scrollTop = logBody.scrollHeight;
	});

	function attachLogBody(node: HTMLDivElement) {
		logBody = node;
		return () => {
			if (logBody === node) logBody = null;
		};
	}

	function edgeAt(event: PointerEvent, rect: DOMRect): Edge {
		const topLeft =
			event.clientX >= rect.left - 7 &&
			event.clientX <= rect.left + 9 &&
			event.clientY >= rect.top &&
			event.clientY <= rect.top + 16;
		const topRight =
			event.clientX >= rect.right - 9 &&
			event.clientX <= rect.right + 7 &&
			event.clientY >= rect.top &&
			event.clientY <= rect.top + 16;
		const bottomLeft =
			event.clientX >= rect.left - 7 &&
			event.clientX <= rect.left + 9 &&
			event.clientY >= rect.bottom - 16 &&
			event.clientY <= rect.bottom + 7;
		const bottomRight =
			event.clientX >= rect.right - 9 &&
			event.clientX <= rect.right + 7 &&
			event.clientY >= rect.bottom - 16 &&
			event.clientY <= rect.bottom + 7;
		const west =
			topLeft || bottomLeft || (event.clientX >= rect.left - 7 && event.clientX <= rect.left + 1);
		const east =
			topRight ||
			bottomRight ||
			(event.clientX >= rect.right - 1 && event.clientX <= rect.right + 7);
		const north =
			topLeft || topRight || (event.clientY >= rect.top && event.clientY <= rect.top + 8);
		const south =
			bottomLeft ||
			bottomRight ||
			(event.clientY >= rect.bottom - 1 && event.clientY <= rect.bottom + 7);
		return {
			north,
			east,
			south,
			west
		};
	}

	function cursorFor(edge: Edge): string {
		if ((edge.north && edge.west) || (edge.south && edge.east)) return 'nwse-resize';
		if ((edge.north && edge.east) || (edge.south && edge.west)) return 'nesw-resize';
		if (edge.north || edge.south) return 'ns-resize';
		if (edge.east || edge.west) return 'ew-resize';
		return '';
	}

	function onPointerDown(event: PointerEvent) {
		if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return;
		const rect = event.currentTarget.getBoundingClientRect();
		const edge = edgeAt(event, rect);
		const target = event.target as Element;
		const onHeader = target.closest('.log-header') && !target.closest('button');
		const onCorner = target.closest('.resize-corner');
		if (onCorner || edge.east || edge.west || (!onHeader && (edge.north || edge.south))) {
			position = { left: rect.left, top: rect.top };
			size = { width: rect.width, height: rect.height };
			interaction = { kind: 'resize', x: event.clientX, y: event.clientY, rect, edge };
			resizing = true;
		} else if (onHeader) {
			position = { left: rect.left, top: rect.top };
			interaction = {
				kind: 'drag',
				x: event.clientX,
				y: event.clientY,
				left: rect.left,
				top: rect.top,
				width: rect.width,
				height: rect.height
			};
			dragging = true;
		} else return;
		event.currentTarget.setPointerCapture(event.pointerId);
		event.preventDefault();
	}

	function onPointerMove(event: PointerEvent) {
		if (!interaction) {
			const rect =
				event.currentTarget instanceof HTMLElement
					? event.currentTarget.getBoundingClientRect()
					: undefined;
			if (rect) edgeCursor = cursorFor(edgeAt(event, rect));
			return;
		}
		const dx = event.clientX - interaction.x;
		const dy = event.clientY - interaction.y;
		if (interaction.kind === 'drag') {
			position = {
				left: Math.max(0, Math.min(window.innerWidth - interaction.width, interaction.left + dx)),
				top: Math.max(0, Math.min(window.innerHeight - interaction.height, interaction.top + dy))
			};
			return;
		}
		const { edge, rect } = interaction;
		const width = Math.min(
			window.innerWidth - 16,
			Math.max(240, rect.width + (edge.east ? dx : edge.west ? -dx : 0))
		);
		const height = Math.min(
			window.innerHeight - 80,
			Math.max(88, rect.height + (edge.south ? dy : edge.north ? -dy : 0))
		);
		size = { width, height };
		position = {
			left: edge.west ? rect.right - width : rect.left,
			top: edge.north ? rect.bottom - height : rect.top
		};
	}

	function onPointerUp() {
		interaction = undefined;
		dragging = false;
		resizing = false;
	}
</script>

<svelte:window
	onpointermove={onPointerMove}
	onpointerup={onPointerUp}
	onpointercancel={onPointerUp}
/>

<aside
	class={[
		'generation-log fixed z-50 grid grid-rows-[2.5rem_minmax(0,1fr)] overflow-visible rounded-lg border font-mono text-xs text-white',
		{ minimized, dragging, resizing }
	]}
	style:left={position ? `${position.left}px` : null}
	style:top={position ? `${position.top}px` : null}
	style:width={!minimized && size ? `${size.width}px` : null}
	style:height={!minimized && size ? `${size.height}px` : null}
	style:cursor={interaction
		? interaction.kind === 'drag'
			? 'grabbing'
			: cursorFor(interaction.edge)
		: edgeCursor}
	aria-label={t(m.verbose_generation_log)}
	onpointerdown={onPointerDown}
	onpointermove={onPointerMove}
>
	<span class="resize-corner top-left" aria-hidden="true"></span>
	<span class="resize-corner top-right" aria-hidden="true"></span>
	<span class="resize-corner bottom-left" aria-hidden="true"></span>
	<span class="resize-corner bottom-right" aria-hidden="true"></span>
	<span class="resize-edge left" aria-hidden="true"></span>
	<span class="resize-edge right" aria-hidden="true"></span>
	<span class="resize-edge bottom" aria-hidden="true"></span>
	<div class="log-header flex h-10 touch-none items-center justify-between px-3">
		<span class="text-[11px] text-white/60">{t(m.output_log)}</span>
		<div class="flex items-center gap-1">
			{#if !minimized}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<button
								{...props}
								type="button"
								class="grid size-7 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
								aria-label={t(autoScroll ? m.disable_log_auto_scroll : m.enable_log_auto_scroll)}
								aria-pressed={autoScroll}
								onclick={() => (autoScroll = !autoScroll)}
							>
								{#if autoScroll}<ChevronsDown class="size-3.5" />{:else}<ChevronsUpDown
										class="size-3.5"
									/>{/if}
							</button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content side="bottom">
						{t(autoScroll ? m.disable_log_auto_scroll : m.enable_log_auto_scroll)}
					</Tooltip.Content>
				</Tooltip.Root>
			{/if}
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<button
							{...props}
							type="button"
							class="grid size-7 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
							aria-label={t(minimized ? m.expand_log : m.minimize_log)}
							onclick={() => (minimized = !minimized)}
						>
							{#if minimized}<Maximize2 class="size-3.5" />{:else}<Minimize2
									class="size-3.5"
								/>{/if}
						</button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content side="bottom">
					{t(minimized ? m.expand_log : m.minimize_log)}
				</Tooltip.Content>
			</Tooltip.Root>
		</div>
	</div>
	<div class="log-body min-h-0 overflow-hidden" aria-hidden={minimized}>
		<div {@attach attachLogBody} class="h-full overflow-y-auto px-3 py-2.5" aria-live="polite">
			{#each entries as entry, index (`${index}-${entry}`)}
				<div class="py-0.5 break-all text-white/85">{entry}</div>
			{/each}
		</div>
	</div>
</aside>

<style>
	.generation-log {
		left: calc(320px + 1rem);
		top: 5.5rem;
		width: min(32rem, calc(100vw - 340px));
		height: 17rem;
		min-width: 16rem;
		min-height: 7rem;
		max-width: calc(100vw - 1rem);
		max-height: calc(100dvh - 5rem);
		resize: none !important;
		background: rgb(0 0 0 / 62%);
		border-color: rgb(255 255 255 / 12%);
		box-shadow: 0 12px 30px rgb(0 0 0 / 18%);
		backdrop-filter: blur(2px);
		transition:
			width 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
			height 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.resize-corner {
		position: absolute;
		z-index: 2;
		width: 16px;
		height: 16px;
		pointer-events: auto;
	}

	.resize-edge {
		position: absolute;
		z-index: 2;
		pointer-events: auto;
	}

	.resize-edge.left,
	.resize-edge.right {
		top: 16px;
		bottom: 16px;
		width: 8px;
	}

	.resize-edge.left {
		left: -7px;
	}

	.resize-edge.right {
		right: -7px;
	}

	.resize-edge.bottom {
		right: 16px;
		bottom: -7px;
		left: 16px;
		height: 8px;
	}

	.resize-corner.top-left {
		top: 0;
		left: -7px;
	}

	.resize-corner.top-right {
		top: 0;
		right: -7px;
	}

	.resize-corner.bottom-left {
		bottom: -7px;
		left: -7px;
	}

	.resize-corner.bottom-right {
		right: -7px;
		bottom: -7px;
	}

	.generation-log::-moz-resizer {
		display: none;
	}

	.generation-log.minimized {
		width: 13rem;
		height: 2.5rem;
		min-width: 13rem;
		min-height: 2.5rem;
	}

	.log-header {
		cursor: grab;
	}

	.log-body {
		transition:
			opacity 160ms ease,
			transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
		transform-origin: top;
	}

	.minimized .log-body {
		opacity: 0;
		transform: scaleY(0.82);
		pointer-events: none;
	}

	.dragging,
	.resizing {
		transition: none;
		user-select: none;
	}

	@media (width < 48rem) {
		.generation-log {
			left: 0.5rem;
			top: 4.5rem;
			width: calc(100vw - 1rem);
			height: 12rem;
			min-width: 0;
		}
	}
</style>
