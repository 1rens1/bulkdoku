import { baseLocale, locales } from '#lib/i18n/generated/runtime.js';
import type { EntryGenerator } from './$types';

export const trailingSlash = 'always';
export const entries: EntryGenerator = () =>
	locales.map((locale) => (locale === baseLocale ? {} : { language: locale }));
