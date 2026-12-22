import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { execSync } from 'node:child_process';
import packageJson from './package.json' with { type: 'json' };

const buildDate = new Date().toISOString();
let commitHash = process.env.GITHUB_SHA ?? process.env.COMMIT_SHA;
if (!commitHash) {
	try {
		commitHash = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
	} catch {
		commitHash = 'unknown';
	}
}

export default defineConfig(({ command }) => ({
	define: {
		__BUILD_DATE__: JSON.stringify(buildDate),
		__COMMIT_HASH__: JSON.stringify(commitHash)
	},
	plugins: [
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/i18n/generated',
			emitTsDeclarations: true,
			outputStructure: 'locale-modules',
			strategy: ['baseLocale']
		}),
		tailwindcss(),
		sveltekit({
			version: { name: packageJson.version },
			inspector: true,
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			serviceWorker: { register: command === 'build' }
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
}));
