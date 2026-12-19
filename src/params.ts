import { defineParams } from '@sveltejs/kit/params';
import { baseLocale, isLocale } from '#lib/i18n/generated/runtime.js';

export const params = defineParams({
	locale: (value) => (isLocale(value) && value !== baseLocale ? value : undefined)
});
