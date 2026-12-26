import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_SITE_URL: {
		public: true,
		static: true,
		schema: (value: string | undefined) => value,
		description: 'Canonical HTTP(S) origin for this deployment'
	}
});
