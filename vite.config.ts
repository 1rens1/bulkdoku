import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import { execSync } from 'node:child_process';
import packageJson from './package.json' with { type: 'json' };

const buildDate = new Date().toISOString();
let commitHash =
	process.env.CF_PAGES_COMMIT_SHA ||
	process.env.WORKERS_CI_COMMIT_SHA ||
	process.env.GITHUB_SHA ||
	process.env.COMMIT_SHA;
if (!commitHash) {
	try {
		commitHash = execSync('git rev-parse HEAD', {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore']
		}).trim();
	} catch {
		commitHash = 'unknown';
	}
}
const githubRepository =
	process.env.GITHUB_REPOSITORY ||
	(() => {
		try {
			return execSync('git remote get-url origin', {
				encoding: 'utf8',
				stdio: ['ignore', 'pipe', 'ignore']
			}).trim();
		} catch {
			return '';
		}
	})();
const githubSlug = githubRepository
	.trim()
	.replace(/^git@github\.com:/, '')
	.replace(/^ssh:\/\/git@github\.com\//, '')
	.replace(/^https?:\/\/github\.com\//, '')
	.replace(/\.git$/, '')
	.replace(/\/$/, '');
const commitUrl =
	/^[^/]+\/[^/]+$/.test(githubSlug) && commitHash !== 'unknown'
		? `https://github.com/${githubSlug}/commit/${commitHash}`
		: '';
const sentryBuildPlugin =
	process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
		? sentryVitePlugin({
				org: process.env.SENTRY_ORG,
				project: process.env.SENTRY_PROJECT,
				release: {
					name: commitHash,
					inject: false,
					setCommits: { auto: true, ignoreMissing: true, ignoreEmpty: true },
					deploy: false
				},
				sourcemaps: {
					assets: './.svelte-kit/output/client/**',
					delete: true
				}
			})
		: undefined;

export default defineConfig(({ command }) => ({
	define: {
		__APP_VERSION__: JSON.stringify(packageJson.version),
		__BUILD_DATE__: JSON.stringify(buildDate),
		__DEPLOYMENT_BRANCH__: JSON.stringify(process.env.CF_PAGES_BRANCH || ''),
		__COMMIT_HASH__: JSON.stringify(commitHash),
		__COMMIT_URL__: JSON.stringify(commitUrl)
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
			version: { name: `${packageJson.version}-${buildDate}` },
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			serviceWorker: { register: command === 'build' }
		}),
		...(command === 'build' && sentryBuildPlugin ? [sentryBuildPlugin] : [])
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
