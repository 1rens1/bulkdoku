import { dev, version } from '$app/env';
import { immutable } from '$app/manifest';
import { asset } from '$app/paths';
import { self } from '$app/service-worker';
import { baseLocale, locales } from '#lib/i18n/generated/runtime.js';
import { localePath, privacyPolicyPath } from '#lib/i18n/routing.js';

const cachePrefix = 'bulkdoku-release-';
const cacheName = cachePrefix + version;
const home = localePath(baseLocale);
const documents = new Set([...locales.map(localePath), privacyPolicyPath()]);
const immutablePrefix = `${home}_app/immutable/`;
const requiredFiles = [
	...immutable.map(({ path }) => `${home}${path}`),
	asset('site.webmanifest'),
	asset('icon-192.png'),
	asset('icon-512.png'),
	asset('icon-maskable-512.png'),
	asset('apple-touch-icon.png')
];
const files = new Set([...documents, ...requiredFiles]);

async function precache() {
	const releaseMarker = `<meta name="bulkdoku-release" content="${version}"`;
	const pages = await Promise.all(
		[...documents].map(async (path) => {
			const response = await fetch(path, { cache: 'reload' });
			if (!response.ok || !(await response.clone().text()).includes(releaseMarker)) {
				throw new Error('Release HTML does not match the service worker.');
			}
			return { path, response };
		})
	);

	const cache = await caches.open(cacheName);
	try {
		await cache.addAll(requiredFiles.map((url) => new Request(url, { cache: 'reload' })));
		await Promise.all(pages.map(({ path, response }) => cache.put(path, response)));
	} catch (error) {
		await caches.delete(cacheName);
		throw error;
	}
}

self.addEventListener('install', (event) => {
	event.waitUntil(
		dev
			? self.skipWaiting()
			: (async () => {
					await precache();
					await self.skipWaiting();
				})()
	);
});

self.addEventListener('activate', (event) => {
	if (dev) {
		event.waitUntil(self.clients.claim());
		return;
	}

	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(
				keys
					.filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
					.map((key) => caches.delete(key))
			);
			await self.clients.claim();
		})()
	);
});

async function cachedResponse(event: FetchEvent, path: string): Promise<Response | undefined> {
	const current = await caches.match(path, { cacheName });
	if (path.startsWith(immutablePrefix) && !current) {
		// A fresh window can be running the waiting release under this controller.
		for (const key of await caches.keys()) {
			if (key === cacheName || !key.startsWith(cachePrefix)) continue;
			const response = await caches.match(path, { cacheName: key });
			if (response) return response;
		}
	}
	if (documents.has(path) && event.request.mode === 'navigate' && self.registration.waiting) {
		const windows = await self.clients.matchAll({ type: 'window' });
		const otherWindow = windows.some(
			(window) => window.id !== event.clientId && window.id !== event.resultingClientId
		);
		if (!otherWindow) {
			for (const key of (await caches.keys()).reverse()) {
				if (key === cacheName || !key.startsWith(cachePrefix)) continue;
				const response = await caches.match(path, { cacheName: key });
				if (response) return response;
			}
		}
	}
	return current;
}

self.addEventListener('fetch', (event) => {
	// A cached page can outlive the modules served by Vite after an edit.
	if (dev) return;

	const { request } = event;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== self.location.origin) return;
	if (!files.has(url.pathname) && !url.pathname.startsWith(immutablePrefix)) return;

	event.respondWith(
		documents.has(url.pathname) && request.mode === 'navigate'
			? fetch(new Request(request, { cache: 'reload' })).catch(async () => {
					const response = await cachedResponse(event, url.pathname);
					if (response) return response;
					throw new Error('The page is unavailable online and offline.');
				})
			: cachedResponse(event, url.pathname).then((response) => response ?? fetch(request))
	);
});
