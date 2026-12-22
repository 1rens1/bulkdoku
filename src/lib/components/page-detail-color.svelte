<script lang="ts">
	import { getLanguage } from '#lib/i18n/locale.svelte.js';
	import * as m from '#lib/i18n/generated/messages.js';
	import { normalizeHex } from '#lib/bulkdoku/page-settings.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ColorPicker from '#lib/components/ui/color-picker/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';

	const { t } = getLanguage();
	let {
		label,
		color,
		fallback,
		onChange
	}: {
		label: string;
		color?: string;
		fallback: string;
		onChange: (value: string | undefined) => void;
	} = $props();
	let open = $state(false);
	let draft = $state('');
	const presets = [
		'#171717',
		'#404040',
		'#737373',
		'#A3A3A3',
		'#FFFFFF',
		'#2563EB',
		'#16A34A',
		'#E11D48'
	];
	const current = $derived(color ?? fallback);

	function setColor(value: string) {
		draft = value;
		const normalized = normalizeHex(value);
		if (normalized) onChange(normalized);
	}
</script>

<Field.Field class="gap-1.5">
	<Field.Label>{label}</Field.Label>
	<Popover.Root
		{open}
		onOpenChange={(next: boolean) => {
			open = next;
			if (next) draft = current.toUpperCase();
		}}
	>
		<Popover.Trigger
			class="flex h-10 min-w-0 items-center gap-2 rounded-md bg-input/50 px-3 text-left text-sm hover:bg-muted"
		>
			<span
				class="size-5 shrink-0 rounded-sm border border-border"
				style:background-color={current}
				aria-hidden="true"
			></span>
			<span class="truncate">{current.toUpperCase()}</span>
		</Popover.Trigger>
		<Popover.Content
			align="start"
			class="grid w-64 max-w-[calc(100vw-1.5rem)] gap-3 p-3"
			aria-label={t(m.role_color, { role: label })}
		>
			<ColorPicker.Root
				class="w-full"
				bind:value={() => current, (value: string) => setColor(value)}
			>
				<ColorPicker.Area
					label={t(m.saturation_and_brightness)}
					saturationLabel={t(m.saturation)}
					brightnessLabel={t(m.brightness)}
					getValueText={(saturation: number, brightness: number) =>
						t(m.saturation_brightness_value, { saturation, brightness })}
				/>
				<ColorPicker.HueSlider thumbLabel={t(m.hue)} />
			</ColorPicker.Root>
			<div class="grid grid-cols-8 gap-1.5" aria-label={t(m.preset_colors)}>
				{#each presets as preset (preset)}
					<button
						type="button"
						class="size-6 rounded-md border border-border/80"
						style:background-color={preset}
						aria-label={preset}
						aria-pressed={current.toUpperCase() === preset}
						onclick={() => setColor(preset)}
					></button>
				{/each}
			</div>
			<div class="flex items-center gap-2">
				<Input
					aria-label={t(m.hex_color)}
					value={draft || current.toUpperCase()}
					oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
						setColor(event.currentTarget.value)}
					aria-invalid={!normalizeHex(draft || current)}
					maxlength={7}
					spellcheck={false}
				/>
				<Button
					variant="outline"
					onclick={() => {
						draft = fallback.toUpperCase();
						onChange(undefined);
					}}
				>
					{t(m.match_digits)}
				</Button>
			</div>
		</Popover.Content>
	</Popover.Root>
</Field.Field>
