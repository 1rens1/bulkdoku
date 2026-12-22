import { mode, setMode, systemPrefersMode } from 'mode-watcher';
import { tick } from 'svelte';

export function startModeViewTransition(update: () => void, nextMode: 'light' | 'dark') {
	if (typeof document !== 'undefined' && 'startViewTransition' in document) {
		return document.startViewTransition(async () => {
			update();
			document.documentElement.classList.toggle('dark', nextMode === 'dark');
			document.documentElement.classList.toggle('light', nextMode === 'light');
			document.documentElement.style.colorScheme = nextMode;
			void mode.current;
			await tick();
		});
	}
	update();
}

export function setModeWithTransition(preferredMode: Parameters<typeof setMode>[0]) {
	const nextMode: 'light' | 'dark' | undefined =
		preferredMode === 'system' ? systemPrefersMode.current : preferredMode;
	const update = () => setMode(preferredMode);

	if (nextMode !== undefined && nextMode !== mode.current) {
		void startModeViewTransition(update, nextMode);
	} else {
		update();
	}
}
