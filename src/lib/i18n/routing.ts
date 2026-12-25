import { resolve } from '$app/paths';
import { baseLocale, type Locale } from './generated/runtime.js';

export function localePath(locale: Locale) {
	return locale === baseLocale
		? resolve('/[[language=locale]]', {})
		: `${resolve('/[[language=locale]]', { language: locale })}/`;
}

export function privacyPolicyPath(locale: Locale) {
	const path = resolve('/privacy');
	return locale === baseLocale ? path : `${path}?lang=${encodeURIComponent(locale)}`;
}
