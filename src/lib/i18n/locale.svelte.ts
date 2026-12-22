import { createContext } from 'svelte';
import { SvelteURL } from 'svelte/reactivity';
import { goto } from '$app/navigation';
import { isLocale, type Locale } from './generated/runtime.js';
import { localePath } from './routing.js';

export const languages = {
	en: 'English',
	id: 'Bahasa Indonesia',
	es: 'Español',
	'pt-BR': 'Português (Brasil)',
	fr: 'Français',
	de: 'Deutsch',
	ja: '日本語'
} satisfies Record<Locale, string>;

type MessageOptions = { locale: Locale };
export type Message = (input?: Record<string, never>, options?: MessageOptions) => string;

function createLanguage(getLocale: () => Locale, setLocale: (locale: Locale) => void) {
	return {
		get locale() {
			return getLocale();
		},
		t<Input>(
			this: void,
			message: (input: Input, options: MessageOptions) => string,
			...inputs: undefined extends Input ? [input?: Input] : [input: Input]
		) {
			return message(inputs[0] as Input, { locale: getLocale() });
		},
		async select(value: string) {
			if (!isLocale(value)) return;
			try {
				localStorage.setItem('bulkdoku-language', value);
			} catch {
				// The URL still preserves the language when storage is unavailable.
			}
			if (value === getLocale()) return;
			setLocale(value);
			const url = new SvelteURL(localePath(value), location.href);
			url.search = location.search;
			url.hash = location.hash;
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- localePath resolves the route.
			await goto(url, { shallow: true, reset: false, replace: true });
		}
	};
}

const [getLanguage, setLanguage] = createContext<ReturnType<typeof createLanguage>>();

export { getLanguage };

export function provideLanguage(getLocale: () => Locale) {
	let selectedLocale = $state<Locale | undefined>();
	return setLanguage(
		createLanguage(
			() => selectedLocale ?? getLocale(),
			(locale) => (selectedLocale = locale)
		)
	);
}
