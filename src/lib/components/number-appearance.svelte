<script lang="ts">
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import { DEFAULT_NUMBER_APPEARANCE, normalizeHex } from '#lib/bulkdoku/page-settings.js';
	import type { NumberAppearance } from '#lib/bulkdoku/types.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import PageSelect from './page-select.svelte';

	let {
		label,
		style = DEFAULT_NUMBER_APPEARANCE,
		digitColor,
		onChange
	}: {
		label: string;
		style?: NumberAppearance;
		digitColor: string;
		onChange: (style: NumberAppearance) => void;
	} = $props();
	const colorId = $props.id();
	const positions = (['top', 'bottom'] as const).flatMap((edge) =>
		(['left', 'center', 'right'] as const).map((align) => ({
			value: edge + '-' + align,
			label: (edge === 'top' ? 'Top ' : 'Bottom ') + align,
			edge,
			align
		}))
	);
</script>

<Popover.Root>
	<Popover.Trigger
		aria-label={'Style ' + label.toLowerCase()}
		title={'Style ' + label.toLowerCase()}
		class="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 aria-expanded:bg-muted"
	>
		<SlidersHorizontal class="size-4" aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Content
		align="end"
		aria-label={label + ' style'}
		class="grid w-60 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
	>
		<PageSelect
			label="Font"
			value={style.font}
			portal={false}
			options={[
				{ value: 'digits', label: 'Use Sudoku font' },
				{ value: 'default', label: 'Default' }
			]}
			onChange={(font: string) => {
				if (font === 'digits' || font === 'default') onChange({ ...style, font });
			}}
		/>
		<PageSelect
			label="Position"
			value={style.edge + '-' + style.align}
			portal={false}
			options={positions}
			onChange={(value: string) => {
				const position = positions.find((option) => option.value === value);
				if (position) onChange({ ...style, edge: position.edge, align: position.align });
			}}
		/>
		<div class="grid gap-1.5">
			<label for={colorId} class="text-sm font-medium">Color</label>
			<div class="flex items-center gap-2">
				<Input
					id={colorId}
					type="color"
					value={style.color ?? digitColor}
					class="size-10 shrink-0 p-1"
					oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
						onChange({ ...style, color: normalizeHex(event.currentTarget.value) });
					}}
				/>
				<Button
					variant={style.color === undefined ? 'secondary' : 'ghost'}
					aria-pressed={style.color === undefined}
					onclick={() => onChange({ ...style, color: undefined })}
				>
					Match digits
				</Button>
			</div>
		</div>
	</Popover.Content>
</Popover.Root>
