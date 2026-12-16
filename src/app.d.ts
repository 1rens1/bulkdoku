// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { SeoData } from './lib/seo.js';

declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			/** Metadata returned from a route's `load`; merged over the site defaults. */
			seo?: SeoData;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
