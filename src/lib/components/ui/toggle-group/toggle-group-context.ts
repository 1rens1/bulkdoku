import { getContext, setContext } from 'svelte';
import type { ToggleVariants } from '../toggle/toggle-variants';

export interface ToggleGroupContext extends ToggleVariants {
	spacing?: number;
	orientation?: 'horizontal' | 'vertical';
}

export function setToggleGroupCtx(props: ToggleGroupContext) {
	setContext('toggleGroup', props);
}

export function getToggleGroupCtx() {
	return getContext<Required<ToggleGroupContext>>('toggleGroup');
}
