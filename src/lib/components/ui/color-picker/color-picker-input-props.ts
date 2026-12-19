import type { HTMLInputAttributes } from 'svelte/elements';
import type { WithElementRef } from '#lib/utils.js';

/** Props shared by the text inputs of the picker. */
export type ColorPickerDraftInputBaseProps = WithElementRef<
	Omit<HTMLInputAttributes, 'type' | 'value' | 'files' | 'disabled'>,
	HTMLInputElement
>;
