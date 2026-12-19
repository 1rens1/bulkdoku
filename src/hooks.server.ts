import { baseLocale } from '#lib/i18n/generated/runtime.js';
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = ({ event, resolve }) => {
	const locale = event.params.language ?? baseLocale;
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', locale)
	});
};
