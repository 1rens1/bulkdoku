<script lang="ts">
	import Copy from '@lucide/svelte/icons/copy';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import {
		canLinkColor,
		isColorRole,
		normalizeHex,
		resolveColor
	} from '#lib/bulkdoku/page-settings.js';
	import { COLOR_ROLES, type ColorRole, type PuzzleColors } from '#lib/bulkdoku/types.js';
	import PageSelect from './page-select.svelte';

	const names = {
		digits: 'Digit',
		border: 'Outer border',
		dividers: '3×3 dividers',
		guides: 'Cell guides'
	};
	let {
		role,
		colors,
		disabled,
		open,
		onOpenChange,
		onChange
	}: {
		role: ColorRole;
		colors: PuzzleColors;
		disabled: boolean;
		open: boolean;
		onOpenChange: (open: boolean) => void;
		onChange: (value: string) => void;
	} = $props();
	const id = $props.id();
	const color = $derived(resolveColor(colors, role));
	const source = $derived(colors[role]);
	const options = $derived([
		{ value: 'solid', label: 'Solid color' },
		...COLOR_ROLES.filter((key) => canLinkColor(colors, role, key)).map((key) => ({
			value: key,
			label: 'Same as ' + names[key].toLowerCase()
		}))
	]);
	let hex = $state('');
	let field = $state<HTMLInputElement | null>(null);
	let feedback = $state('');

	function setSolid(value: string) {
		hex = value;
		feedback = '';
		const valid = normalizeHex(value);
		if (valid) onChange(valid);
	}

	async function copyColor() {
		try {
			await navigator.clipboard.writeText(color.toUpperCase());
			feedback = 'Copied';
		} catch {
			hex = color.toUpperCase();
			field?.focus();
			field?.select();
			feedback = 'Hex selected';
		}
	}
</script>

<Field.Field class="gap-1.5">
	<Field.Label for={id}>{names[role]} color</Field.Label>
	<Popover.Root
		{open}
		onOpenChange={(next: boolean) => {
			onOpenChange(next);
			if (next) {
				hex = color.toUpperCase();
				feedback = '';
			}
		}}
	>
		<Popover.Trigger
			{id}
			{disabled}
			class="flex h-11.5 min-w-0 items-center gap-2 rounded-md bg-input/50 px-3 text-left text-sm not-md:h-12 hover:bg-muted"
		>
			<span
				class="size-5 shrink-0 rounded-sm border border-border"
				style:background-color={color}
				aria-hidden="true"
			></span>
			<span class="truncate">
				{isColorRole(source) ? 'Same as ' + names[source].toLowerCase() : color.toUpperCase()}
			</span>
		</Popover.Trigger>
		<Popover.Content
			aria-label={names[role] + ' color settings'}
			inert={!open}
			align="start"
			class="z-30 grid w-64 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
		>
			<div class="flex items-center gap-2">
				<Input
					aria-label="Pick color"
					type="color"
					value={color}
					class="size-10 shrink-0 p-1"
					oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
						setSolid(event.currentTarget.value)}
				/>
				<Input
					aria-label="Hex color"
					bind:ref={field}
					value={normalizeHex(hex) ? color.toUpperCase() : hex}
					oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
						setSolid(event.currentTarget.value)}
					aria-invalid={!normalizeHex(hex)}
					maxlength={7}
					spellcheck={false}
					class="min-w-0 flex-1"
				/>
				<Button
					variant="outline"
					size="icon"
					aria-label="Copy hex"
					title="Copy hex"
					onclick={copyColor}
				>
					<Copy class="size-4" />
				</Button>
			</div>
			<PageSelect
				label="Color source"
				portal={false}
				value={isColorRole(source) ? source : 'solid'}
				{options}
				onChange={(choice: string) => {
					if (choice === 'solid') setSolid(color.toUpperCase());
					else if (isColorRole(choice)) {
						onChange(choice);
						hex = resolveColor(colors, choice).toUpperCase();
					}
				}}
			/>
			{#if feedback}<p class="text-xs text-muted-foreground" role="status">{feedback}</p>{/if}
		</Popover.Content>
	</Popover.Root>
</Field.Field>
