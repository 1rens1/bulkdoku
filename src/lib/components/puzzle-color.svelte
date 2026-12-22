<script lang="ts">
	import * as m from '#lib/i18n/generated/messages.js';
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import type { Message } from '#lib/i18n/locale.svelte.js';
	import Copy from '@lucide/svelte/icons/copy';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ColorPicker from '#lib/components/ui/color-picker/index.js';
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

	const { t } = getLanguage();

	const names = {
		digits: m.digit,
		border: m.outer_border,
		dividers: m.grid_dividers,
		guides: m.cell_guides
	} as const;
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
	const presets = [
		{ name: 'Black', value: '#171717' },
		{ name: 'Charcoal', value: '#404040' },
		{ name: 'Gray', value: '#737373' },
		{ name: 'Silver', value: '#A3A3A3' },
		{ name: 'White', value: '#FFFFFF' },
		{ name: 'Navy', value: '#1E3A5F' },
		{ name: 'Blue', value: '#2563EB' },
		{ name: 'Sky', value: '#38BDF8' },
		{ name: 'Teal', value: '#0F766E' },
		{ name: 'Green', value: '#16A34A' },
		{ name: 'Amber', value: '#D97706' },
		{ name: 'Rose', value: '#E11D48' }
	] as const;
	const options = $derived([
		{ value: 'solid', label: t(m.solid_color) },
		...COLOR_ROLES.filter((key) => canLinkColor(colors, role, key)).map((key) => ({
			value: key,
			label: t(m.same_as_role, { role: t(names[key]).toLowerCase() })
		}))
	]);
	let hex = $state('');
	let field = $state<HTMLInputElement | null>(null);
	let feedback = $state<Message>();

	function setSolid(value: string) {
		hex = value;
		feedback = undefined;
		const valid = normalizeHex(value);
		if (valid) onChange(valid);
	}

	async function copyColor() {
		try {
			await navigator.clipboard.writeText(color.toUpperCase());
			feedback = m.copied;
		} catch {
			hex = color.toUpperCase();
			field?.focus();
			field?.select();
			feedback = m.hex_selected;
		}
	}
</script>

<Field.Field class="gap-1.5">
	<Field.Label for={id}>{t(m.role_color, { role: t(names[role]) })}</Field.Label>
	<Popover.Root
		{open}
		onOpenChange={(next: boolean) => {
			onOpenChange(next);
			if (next) {
				hex = color.toUpperCase();
				feedback = undefined;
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
				{isColorRole(source)
					? t(m.same_as_role, { role: t(names[source]).toLowerCase() })
					: color.toUpperCase()}
			</span>
		</Popover.Trigger>
		<Popover.Content
			aria-label={t(m.role_color_settings, { role: t(names[role]) })}
			inert={!open}
			align="start"
			class="z-30 grid w-64 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
		>
			<ColorPicker.Root class="w-full" bind:value={() => color, setSolid}>
				<ColorPicker.Area
					label={t(m.saturation_and_brightness)}
					saturationLabel={t(m.saturation)}
					brightnessLabel={t(m.brightness)}
					getValueText={(saturation: number, brightness: number) =>
						t(m.saturation_brightness_value, { saturation, brightness })}
				/>
				<ColorPicker.HueSlider thumbLabel={t(m.hue)} />
			</ColorPicker.Root>
			<div class="grid grid-cols-6 gap-1.5" aria-label={t(m.preset_colors)}>
				{#each presets as preset (preset.value)}
					<button
						type="button"
						class={[
							'size-7 rounded-md border border-border/80 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
							{ 'ring-2 ring-ring ring-offset-2': color.toUpperCase() === preset.value }
						]}
						style:background-color={preset.value}
						aria-label={preset.name}
						aria-pressed={color.toUpperCase() === preset.value}
						title={`${preset.name} ${preset.value}`}
						onclick={() => setSolid(preset.value)}
					></button>
				{/each}
			</div>
			<div class="flex items-center gap-2">
				<Input
					aria-label={t(m.hex_color)}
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
					aria-label={t(m.copy_hex)}
					title={t(m.copy_hex)}
					onclick={copyColor}
				>
					<Copy class="size-4" />
				</Button>
			</div>
			<PageSelect
				label={t(m.color_source)}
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
			{#if feedback}<p class="text-xs text-muted-foreground" role="status">{t(feedback)}</p>{/if}
		</Popover.Content>
	</Popover.Root>
</Field.Field>
