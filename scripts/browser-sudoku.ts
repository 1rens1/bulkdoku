import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { strFromU8, unzlibSync } from 'fflate';

export function serveStatic(directory: string) {
	const root = resolve(directory);
	return Bun.serve({
		hostname: '127.0.0.1',
		port: 0,
		fetch(request) {
			const path = resolve(root, '.' + decodeURIComponent(new URL(request.url).pathname));
			const file = Bun.file(
				new URL(request.url).pathname === '/privacy'
					? join(root, 'privacy.html')
					: new URL(request.url).pathname.endsWith('/')
						? join(path, 'index.html')
						: path
			);
			if ((path === root || path.startsWith(root + sep)) && existsSync(file.name!)) {
				return new Response(file);
			}
			return new Response('Missing file', { status: 404 });
		}
	});
}

export async function launchBrowser() {
	return chromium.launch({ headless: true });
}

async function choose(page: Page, label: string, option: string | RegExp) {
	await page.getByRole('combobox', { name: label, exact: true }).click();
	await page.getByRole('option', { name: option, exact: typeof option === 'string' }).click();
}

async function download(
	page: Page,
	filename: string,
	action: string | RegExp = /^(Download PDF|Download as PDF)$/
) {
	const [file] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: action, exact: typeof action === 'string' }).click()
	]);
	assert.equal(file.suggestedFilename(), filename);
	return readFile(await file.path());
}

const localizedPages = [
	{ locale: 'id', preference: 'id-ID', name: 'Bahasa Indonesia' },
	{ locale: 'es', preference: 'es-MX', name: 'Español' },
	{ locale: 'pt-BR', preference: 'pt-PT', name: 'Português (Brasil)' },
	{ locale: 'fr', preference: 'fr-CA', name: 'Français' },
	{ locale: 'de', preference: 'de-AT', name: 'Deutsch' },
	{ locale: 'ja', preference: 'ja-JP', name: '日本語' }
];

async function readGenerateLabel(locale: string) {
	const messages: unknown = await Bun.file(`messages/${locale}.json`).json();
	assert.ok(messages && typeof messages === 'object' && 'generate' in messages);
	assert.ok(typeof messages.generate === 'string');
	return messages.generate;
}

async function checkLanguages(browser: Browser, url: string) {
	for (const { locale, preference } of localizedPages) {
		const generate = await readGenerateLabel(locale);
		const firstVisit = await browser.newContext({ locale: preference, serviceWorkers: 'block' });
		try {
			// Verify both entry points before the app can hydrate.
			await firstVisit.route('**/_app/**', (route) => route.abort());
			const page = await firstVisit.newPage();
			page.setDefaultTimeout(12_000);
			await page.goto(url);
			assert.equal(page.url(), url);
			assert.equal(await page.locator('html').getAttribute('lang'), 'en');
			assert.equal(
				await page.getByRole('button', { name: 'Generate', exact: true }).isVisible(),
				true
			);
			await page.goto(new URL(`${locale}/`, url).href);
			assert.equal(await page.locator('html').getAttribute('lang'), locale);
			assert.equal(
				await page.getByRole('button', { name: generate, exact: true }).isVisible(),
				true
			);
		} finally {
			await firstVisit.close();
		}
	}

	const context = await browser.newContext({
		locale: 'pt-PT',
		viewport: { width: 1024, height: 844 }
	});
	try {
		const page = await context.newPage();
		page.setDefaultTimeout(12_000);
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		await page.goto(url);
		await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
		await page.getByRole('button', { name: 'Change language', exact: true }).press('Enter');
		const languageOptions = page.getByRole('menuitemradio');
		const firstOptions = await languageOptions.locator('span[lang]').allTextContents();
		assert.deepEqual(firstOptions, [
			'English',
			'Português (Brasil)',
			...localizedPages.filter(({ locale }) => locale !== 'pt-BR').map(({ name }) => name)
		]);
		assert.equal(await languageOptions.first().getAttribute('aria-checked'), 'true');
		for (const { name } of localizedPages) {
			await page.getByRole('menuitemradio', { name, exact: true }).waitFor();
		}
		await page.getByRole('menuitemradio', { name: 'Bahasa Indonesia', exact: true }).click();
		await page.waitForURL('**/id/');
		await page.getByRole('button', { name: 'Buat', exact: true }).waitFor();
		assert.equal(await page.locator('html').getAttribute('lang'), 'id');
		assert.equal(await page.evaluate(() => localStorage.getItem('bulkdoku-language')), 'id');

		await context.setOffline(true);
		await page.goto(url);
		await page.waitForURL('**/id/');
		await page.getByRole('button', { name: 'Ganti bahasa', exact: true }).click();
		for (const name of ['English', ...localizedPages.map((locale) => locale.name)]) {
			await page
				.getByRole('menuitemradio', { name, exact: true })
				.locator('svg[aria-hidden="true"]:has(+ span[lang])')
				.waitFor();
		}
		await page.getByRole('menuitemradio', { name: '日本語', exact: true }).click();
		await page.waitForURL('**/ja/');
		await page.waitForFunction(() => document.documentElement.lang === 'ja');
		for (const { locale } of localizedPages) {
			const generate = await readGenerateLabel(locale);
			await page.goto(new URL(`${locale}/`, url).href);
			assert.equal(
				await page.getByRole('button', { name: generate, exact: true }).isVisible(),
				true
			);
		}
		assert.deepEqual(errors, []);
	} finally {
		await context.close();
	}
}

async function checkRestrictedStorage(browser: Browser, url: string) {
	const page = await browser.newPage();
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	page.setDefaultTimeout(12000);
	try {
		await page.addInitScript(() => {
			for (const name of ['localStorage', 'indexedDB']) {
				Object.defineProperty(window, name, {
					configurable: true,
					get() {
						throw new DOMException('Blocked', 'SecurityError');
					}
				});
			}
		});
		await page.goto(url);
		await page.getByRole('button', { name: 'Generate', exact: true, disabled: false }).waitFor();
		const count = page.getByRole('spinbutton', { name: 'Page count' });
		await count.fill('1');
		await count.press('Tab');
		await page.getByRole('button', { name: 'Generate', exact: true }).click();
		await page.locator('[data-download-primary]:enabled:visible').waitFor();
		assert.deepEqual(errors, []);
	} finally {
		await page.close();
	}
}

async function checkEmptyBook(browser: Browser, url: string) {
	const page = await browser.newPage();
	page.setDefaultTimeout(12000);
	try {
		await page.addInitScript(() => {
			const key = 'bulkdoku.settings.v1';
			const clueStyle = localStorage.getItem(key) ? 'numbers' : 'empty';
			localStorage.setItem(
				key,
				JSON.stringify({
					pageCount: 1,
					difficulty: 'Beginner',
					paperSize: 'A4',
					layout: { puzzlesPerPage: 2, clueStyle }
				})
			);
		});
		await page.goto(url);
		const generate = page.getByRole('button', { name: 'Generate', exact: true });
		await generate.click();
		await page.locator('[data-download-primary]:enabled:visible').waitFor();
		assert.equal(await page.locator('[data-digits]').count(), 0);
		await page.reload();
		await page.locator('[data-download-primary]:enabled:visible').waitFor();
		await generate.click();
		await page.locator('.paper-wrap [data-digits]').first().waitFor();
		assert.equal(await page.locator('.paper-wrap [data-digits]').count(), 2);
	} finally {
		await page.close();
	}
}

async function checkLocalizedPdf(browser: Browser, url: string) {
	const page = await browser.newPage({
		viewport: { width: 320, height: 568 },
		hasTouch: true,
		isMobile: true,
		reducedMotion: 'reduce'
	});
	page.setDefaultTimeout(12000);
	try {
		await page.addInitScript(() => {
			localStorage.setItem(
				'bulkdoku.settings.v1',
				JSON.stringify({
					pageCount: 2,
					difficulty: 'Beginner',
					paperSize: 'A4',
					layout: {
						puzzlesPerPage: 2,
						showDifficulty: true,
						showTitle: true,
						pageTitle: '試験 <A&B>'
					}
				})
			);
		});
		await page.goto(new URL('ja/', url).href);
		await page
			.getByRole('button', { name: await readGenerateLabel('ja'), exact: true, disabled: false })
			.waitFor();
		await page.keyboard.press('Control+Enter');
		await page.locator('[data-download-primary]:enabled:visible').waitFor();
		const [file] = await Promise.all([
			page.waitForEvent('download'),
			page.keyboard.press('Control+s')
		]);
		const pdf = (await readFile(await file.path())).toString('latin1');
		// Title and difficulty are reused on both pages.
		assert.equal(pdf.match(/\/ImageMask true/g)?.length, 2);
		assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
	} finally {
		await page.close();
	}
}

async function openApp(page: Page, url: string) {
	await page.goto(url);
	if (process.env.VITE_SENTRY_DSN)
		await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
}

async function checkPrivacy(browser: Browser, url: string) {
	const context = await browser.newContext({ serviceWorkers: 'block' });
	try {
		const reports: string[] = [];
		await context.route('https://telemetry.invalid/**', async (route) => {
			reports.push(route.request().postData() ?? '');
			await route.fulfill({ json: {} });
		});
		const first = await context.newPage();
		const second = await context.newPage();
		// The opt-out must remain available even if book restoration never resolves.
		await second.addInitScript(() => {
			Object.defineProperty(indexedDB, 'open', { value: () => ({}) });
		});
		for (const page of [first, second]) {
			await page.goto(url);
			await page.locator('#privacy-title').waitFor();
		}
		const trigger = (page: Page) =>
			page.evaluate(() =>
				window.dispatchEvent(new ErrorEvent('error', { error: new Error('private text') }))
			);
		await first.getByRole('switch', { name: 'Error reports' }).click();
		await second.locator('#privacy-title').waitFor({ state: 'detached' });
		await trigger(first);
		await trigger(second);
		await first.getByRole('button', { name: 'Save preferences', exact: true }).click();
		await first.reload();
		await first.getByRole('button', { name: 'Generate', exact: true, disabled: false }).waitFor();
		await trigger(first);
		assert.equal(await first.locator('#privacy-title').count(), 0);
		await first.getByRole('button', { name: 'About bulkdoku' }).click();
		await first.getByRole('button', { name: 'Privacy', exact: true }).click();
		const toggle = first.getByRole('switch', { name: 'Error reports' });
		assert.equal(await toggle.getAttribute('aria-checked'), 'false');
		assert.equal(reports.length, 0);
		await toggle.click();
		const sent = first.waitForRequest('https://telemetry.invalid/**');
		await trigger(first);
		const report = await sent;
		const envelope = report.postData() ?? '';
		const event = JSON.parse(envelope.split('\n')[2]) as {
			environment: string;
			tags: { branch?: string; step: string };
		};
		assert.equal(event.tags.step, 'window_error');
		assert.equal(event.environment, process.env.VITE_SENTRY_ENVIRONMENT?.trim() || 'production');
		assert.equal(event.tags.branch, process.env.CF_PAGES_BRANCH || undefined);
		assert.doesNotMatch(envelope, /private text/);
		assert.equal(report.headers().referer, undefined);
	} finally {
		await context.close();
	}
}

if (import.meta.main) {
	const server = serveStatic('build');
	const browser = await launchBrowser();
	try {
		if (process.env.VITE_SENTRY_DSN) {
			assert.equal(new URL(process.env.VITE_SENTRY_DSN).hostname, 'telemetry.invalid');
			await checkPrivacy(browser, server.url.href);
		}
		await checkLanguages(browser, server.url.href);
		await checkLocalizedPdf(browser, server.url.href);
		await checkEmptyBook(browser, server.url.href);
		await checkRestrictedStorage(browser, server.url.href);
		console.log('Prerendered languages, switching, and offline reload passed.');
		const context = await browser.newContext({
			viewport: { width: 390, height: 844 },
			locale: 'en-US'
		});
		const page = await context.newPage();
		page.setDefaultTimeout(12_000);
		const errors: string[] = [];
		let workers = 0;
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('worker', () => workers++);
		await page.addInitScript(() => {
			window.requestIdleCallback = () => 0;
			localStorage.setItem('bulkdoku:hide-star-prompt', 'true');
			if (localStorage.getItem('bulkdoku.settings.v1')) return;
			localStorage.setItem(
				'bulkdoku.settings.v1',
				JSON.stringify({
					pageCount: 1,
					difficulty: 'Beginner',
					paperSize: 'Letter',
					layout: { density: 'auto', titleAppearance: { color: '#ff00aa' } }
				})
			);
		});
		await openApp(page, server.url.href);
		await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
		await context.setOffline(true);
		const policy = await context.newPage();
		await policy.goto(new URL('privacy', server.url).href);
		await policy.getByRole('heading', { name: 'Privacy policy' }).waitFor();
		await policy.close();
		const generate = page.getByRole('button', { name: 'Generate', exact: true });
		const spacing = page.getByRole('button', { name: 'Spacing', exact: true });
		await spacing.click();
		assert.equal(
			await page.getByRole('radio', { name: 'Inches' }).getAttribute('aria-checked'),
			'true'
		);
		await page.getByRole('radio', { name: 'Millimeters' }).click();
		assert.equal(
			await page.getByRole('radio', { name: 'Millimeters' }).getAttribute('aria-checked'),
			'true'
		);
		await spacing.click();

		await generate.click();
		const digits = page.locator('.paper-wrap [data-digits]');
		await digits.first().waitFor();
		// Letter with the default Auto layout fits five columns and six rows.
		assert.equal(await digits.count(), 30);
		assert.ok(workers > 0, 'The static build used a real Web Worker');
		const first = await digits.first().getAttribute('d');
		const original = await download(page, 'bulkdoku-1-page.pdf');
		assert.match(original.toString(), /\/MediaBox \[0 0 612 792\]/);
		assert.match(original.toString(), /\/Count 1\b/);
		const printed = await page.pdf({ preferCSSPageSize: true });
		assert.match(printed.toString(), /\/MediaBox \[0 0 612(?:\.0+1)? 792\]/);
		assert.match(printed.toString(), /\/Count 1\b/);
		const printCalled = await page.evaluateHandle(() => {
			const result = { prepared: false };
			const originalPrint = window.print.bind(window);
			window.print = () => {
				window.print = originalPrint;
				result.prepared = Boolean(
					document.querySelector('article.break-after-page [data-digits]') &&
					document
						.getElementById('bulkdoku-print-page-size')
						?.textContent?.includes('@page { margin: 0; size:')
				);
				window.dispatchEvent(new Event('afterprint'));
			};
			return result;
		});
		await page
			.getByRole('button', { name: 'Print', exact: true })
			.filter({ visible: true })
			.click();
		assert.equal((await printCalled.jsonValue()).prepared, true);
		await printCalled.dispose();

		await choose(page, 'Difficulty', /Hard/);
		await page.locator('#paper-size').click();
		await page.getByRole('option', { name: /^A0\b/ }).click();
		const pageCount = page.getByRole('spinbutton', { name: 'Page count' });
		await pageCount.fill('1000');
		await pageCount.press('Tab');
		const heartbeat = await page.evaluateHandle(() => {
			let count = 0;
			const timer = setInterval(() => count++, 10);
			return { read: () => count, stop: () => clearInterval(timer) };
		});
		await generate.click();
		const progress = page.getByRole('progressbar', { name: 'Puzzles generated' });
		await progress.waitFor();
		assert.equal(await progress.getAttribute('aria-valuemax'), '99000');
		await page.waitForFunction((timer) => timer.read() >= 10, heartbeat);
		await page.getByRole('button', { name: 'Cancel generation', exact: true }).click();
		await heartbeat.evaluate((timer) => timer.stop());
		await page.getByText('Generation canceled', { exact: true }).waitFor();
		assert.deepEqual(await download(page, 'bulkdoku-1-page.pdf'), original);

		await choose(page, 'Difficulty', /Beginner/);
		await page.locator('#paper-size').click();
		await page.getByRole('option', { name: /^Letter\b/ }).click();
		await pageCount.fill('1');
		await pageCount.press('Tab');
		await page.reload();
		await digits.first().waitFor();
		assert.equal(await digits.first().getAttribute('d'), first);
		assert.deepEqual(await download(page, 'bulkdoku-1-page.pdf'), original);

		await page.setViewportSize({ width: 820, height: 850 });
		await choose(page, 'Puzzle layout', 'Large puzzles');
		await page.getByText('2 × 3 grid (6 puzzles)', { exact: true }).waitFor();
		await choose(page, 'Puzzle layout', 'Custom grid');
		const editGrid = page.getByRole('button', { name: 'Edit grid' });
		await editGrid.click();
		const columns = page.getByRole('spinbutton', { name: 'Columns' });
		await columns.fill('2');
		await columns.press('Tab');
		const rows = page.getByRole('spinbutton', { name: 'Rows' });
		await rows.fill('3');
		await rows.press('Tab');
		await page.keyboard.press('Escape');
		const customCount = page.getByRole('spinbutton', { name: 'Puzzles per page' });
		assert.equal(await customCount.inputValue(), '6');
		assert.match(await editGrid.innerText(), /2 columns by 3 rows/);
		await customCount.fill('7');
		await customCount.press('Tab');
		assert.match(await editGrid.innerText(), /3 columns by 3 rows/);
		await editGrid.click();
		await columns.fill('2');
		await columns.press('Tab');
		await page.keyboard.press('Escape');
		await customCount.fill('5');
		await customCount.press('Tab');
		assert.equal(await customCount.inputValue(), '5');
		assert.equal(await editGrid.innerText(), '2 columns by 3 rows');
		await choose(page, 'Puzzle layout', 'Auto');
		await choose(page, 'Puzzle layout', 'Custom grid');
		assert.equal(await customCount.inputValue(), '5');
		await spacing.click();
		await page.getByRole('button', { name: 'Margin guides' }).waitFor();
		const spacingContent = page.locator('[data-slot="accordion-content"][data-state="open"]');
		assert.equal(
			await spacingContent.evaluate((element) => getComputedStyle(element).paddingInlineStart),
			'0px'
		);
		const width = page.getByRole('spinbutton', { name: 'Puzzle width' });
		await width.fill('300');
		await width.press('Tab');
		await page.getByText(/Maximum width is/).waitFor();
		await page.getByRole('button', { name: 'Automatic puzzle width' }).click();
		assert.equal(await width.inputValue(), '');
		const marginEdges = page.getByRole('button', { name: 'Edit margins independently' });
		await marginEdges.click();
		await page.getByRole('spinbutton', { name: 'Top margin' }).waitFor();
		await marginEdges.click();
		await page.getByRole('spinbutton', { name: 'Margins', exact: true }).waitFor();
		await spacing.click();
		await page.getByRole('button', { name: 'Puzzle style' }).click();
		const previewClue = page.locator('.paper-wrap [data-digits]').first();
		await page.getByRole('combobox', { name: 'Font', exact: true }).click();
		for (const family of ['Nunito Sans', 'Source Serif 4', 'IBM Plex Mono', 'Comic Neue']) {
			const sample = page.getByRole('option', { name: family, exact: true }).getByText('123456789');
			await sample.waitFor();
			assert.ok(
				await sample.evaluate(async (element, family) => {
					const style = getComputedStyle(element);
					const expected = family === 'Nunito Sans' ? 'Nunito Sans Variable' : family;
					const faces = await document.fonts.load(
						`${style.fontWeight} 14px "${expected}"`,
						'123456789'
					);
					return style.fontFamily.replaceAll('"', '') === expected && faces.length > 0;
				}, family)
			);
		}
		await page.keyboard.press('Escape');
		const medium = await previewClue.getAttribute('d');
		await page.getByRole('combobox', { name: 'Font Weight' }).click();
		for (const [name, weight] of [
			['Light', '300'],
			['Regular', '400'],
			['Medium', '500'],
			['Semibold', '600'],
			['Bold', '700']
		]) {
			const label = page
				.getByRole('option', { name, exact: true })
				.getByText(name, { exact: true });
			assert.equal(await label.evaluate((element) => getComputedStyle(element).fontWeight), weight);
			const sample = page.getByRole('option', { name, exact: true }).getByText('123456789');
			assert.deepEqual(
				await sample.evaluate((element) => {
					const style = getComputedStyle(element);
					return [style.fontWeight, style.fontVariantNumeric];
				}),
				[weight, 'tabular-nums']
			);
		}
		await page.getByRole('option', { name: 'Bold', exact: true }).click();
		await page.waitForFunction((medium) => {
			const path = document.querySelector('.paper-wrap [data-digits]')?.getAttribute('d');
			return Boolean(path && path !== medium);
		}, medium);
		await choose(page, 'Font Weight', 'Medium');
		await page.waitForFunction(
			(medium) => document.querySelector('.paper-wrap [data-digits]')?.getAttribute('d') === medium,
			medium
		);
		const fontPaths = new Set([await previewClue.getAttribute('d')]);
		for (const font of ['Source Serif 4', 'IBM Plex Mono', 'Comic Neue']) {
			await choose(page, 'Font', font);
			await page.waitForFunction(
				(seen) => {
					const path = document.querySelector('.paper-wrap [data-digits]')?.getAttribute('d');
					return Boolean(path && !seen.includes(path));
				},
				[...fontPaths]
			);
			fontPaths.add(await previewClue.getAttribute('d'));
		}
		await page.getByRole('button', { name: 'Outer border color' }).click();
		const color = page.getByRole('textbox', { name: 'Hex color' });
		await color.fill('#A02335');
		await page.keyboard.press('Escape');
		await page.getByRole('button', { name: 'Digit color' }).click();
		await page
			.getByRole('dialog', { name: 'Digit color settings' })
			.getByRole('combobox', { name: 'Color source' })
			.click();
		await page.getByRole('option', { name: 'Same as outer border', exact: true }).click();
		await page.keyboard.press('Escape');
		await page.locator('.paper-wrap [data-digits][fill="#a02335"]').first().waitFor();

		await page.getByRole('button', { name: 'Page details' }).click();
		await page.getByRole('switch', { name: 'Title', exact: true }).click();
		const detail = page.locator('.paper-wrap path[fill="#ff00aa"]');
		await detail.waitFor();
		const detailFont = page
			.locator('[data-accordion-content]')
			.filter({ has: page.getByRole('switch', { name: 'Title', exact: true }) })
			.getByRole('combobox', { name: 'Font', exact: true });
		assert.match(await detailFont.innerText(), /Use Sudoku font/);
		const inheritedDetail = await detail.getAttribute('d');
		await detailFont.click();
		await page.getByRole('option', { name: 'Nunito Sans', exact: true }).click();
		await page.waitForFunction((previous) => {
			const current = document.querySelector('.paper-wrap path[fill="#ff00aa"]')?.getAttribute('d');
			return Boolean(current && current !== previous);
		}, inheritedDetail);
		const regularDetail = await detail.getAttribute('d');
		await choose(page, 'Font Weight', 'Bold');
		await page.waitForFunction((regular) => {
			const current = document.querySelector('.paper-wrap path[fill="#ff00aa"]')?.getAttribute('d');
			return Boolean(current && current !== regular);
		}, regularDetail);
		const boldDetail = await detail.getAttribute('d');
		await detailFont.click();
		await page.getByRole('option', { name: 'Use Sudoku font', exact: true }).click();
		await page
			.getByRole('combobox', { name: 'Font Weight', exact: true })
			.waitFor({ state: 'detached' });
		await page.waitForFunction(
			(previous) =>
				document.querySelector('.paper-wrap path[fill="#ff00aa"]')?.getAttribute('d') === previous,
			inheritedDetail
		);
		await detailFont.click();
		await page.getByRole('option', { name: 'IBM Plex Mono', exact: true }).click();
		await page.waitForFunction(
			([bold, inherited]) => {
				const current = document
					.querySelector('.paper-wrap path[fill="#ff00aa"]')
					?.getAttribute('d');
				return Boolean(current && current !== bold && current !== inherited);
			},
			[boldDetail, inheritedDetail]
		);
		await page.getByRole('button', { name: 'Page numbers style' }).click();
		const numberStyle = page.getByRole('dialog', { name: 'Page numbers style' });
		assert.equal(await numberStyle.getByRole('combobox', { name: 'Font' }).count(), 0);
		await numberStyle.getByRole('combobox', { name: 'Position' }).click();
		await page.getByRole('option', { name: 'Top right', exact: true }).click();
		await page.keyboard.press('Escape');

		await choose(page, 'Output', 'Folded booklet');
		await page.getByRole('switch', { name: 'Include cover' }).click();
		await page.getByRole('button', { name: 'Show reading order' }).click();
		await page.getByRole('button', { name: 'Show imposed sheets' }).click();
		await generate.click();
		await generate.and(page.locator(':enabled')).waitFor();
		const booklet = await download(page, 'bulkdoku-2-sheet-sides.pdf');
		assert.match(booklet.toString(), /\/MediaBox \[0 0 792 612\]/);
		assert.match(booklet.toString(), /\/Count 2\b/);
		const contents = booklet.toString('latin1');
		const streams = [...contents.matchAll(/\/Length (\d+) >>\nstream\n/g)].map((match) => {
			const offset = match.index + match[0].length;
			return strFromU8(unzlibSync(booklet.subarray(offset, offset + Number(match[1]))));
		});
		assert.ok(streams.some((stream) => /1 0 0\.6667 rg\n[\s\S]+?\nf\nQ/.test(stream)));
		const bookletPrint = await page.pdf({ preferCSSPageSize: true });
		assert.match(bookletPrint.toString(), /\/Count 2\b/);
		await page.reload();
		assert.deepEqual(await download(page, 'bulkdoku-2-sheet-sides.pdf'), booklet);
		assert.equal(await customCount.inputValue(), '5');
		const toolbar = page.locator('[data-preview-island]');
		for (const width of [320, 390, 768, 820, 1280]) {
			await page.setViewportSize({ width, height: 850 });
			const readingOrder = toolbar.getByRole('button', { name: 'Show reading order' });
			await readingOrder.waitFor();
			assert.equal(await page.locator('[data-download-primary]').count(), 1);
			const nav = await readingOrder.boundingBox();
			assert.ok(nav && nav.x >= 0 && nav.x + nav.width <= width);
			if (width >= 768) {
				const print = await toolbar
					.getByRole('button', { name: 'Print', exact: true })
					.boundingBox();
				const zoom = await toolbar
					.getByRole('button', { name: 'Zoom in', exact: true })
					.boundingBox();
				const downloadOptions = await toolbar
					.getByRole('button', { name: 'Download options' })
					.boundingBox();
				assert.ok(
					print &&
						zoom &&
						downloadOptions &&
						zoom.x + zoom.width <= print.x &&
						Math.abs(zoom.y + zoom.height / 2 - print.y - print.height / 2) < 1 &&
						downloadOptions.x + downloadOptions.width <= width,
					`Preview and print controls overlap at ${width}px`
				);
			}
		}
		const zoomControls = await toolbar.evaluate(async (island) => {
			const plus = island.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]')!;
			const minus = island.querySelector<HTMLButtonElement>('[aria-label="Zoom out"]')!;
			const fit = island.querySelector<HTMLButtonElement>('[aria-label="Fit page to preview"]')!;
			const requestFrame = window.requestAnimationFrame.bind(window);
			const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
			// Keep the viewport at its initial scale while the toolbar updates.
			window.requestAnimationFrame = () => 0;
			try {
				for (let step = 0; step < 20; step++) plus.click();
				await flush();
				const atMaximum = plus.disabled && !minus.disabled && !fit.disabled;
				fit.click();
				await flush();
				return { atMaximum, atFit: !plus.disabled && minus.disabled && fit.disabled };
			} finally {
				window.requestAnimationFrame = requestFrame;
			}
		});
		assert.deepEqual(zoomControls, { atMaximum: true, atFit: true });
		const viewport = page.locator('[data-preview-viewport]');
		await viewport.locator('.paper-wrap > button').dblclick();
		await viewport.getByRole('button', { name: 'Fit page to preview', exact: true }).waitFor();
		await viewport.evaluate((element) => {
			element.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
			element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		});
		await toolbar.getByRole('button', { name: 'Download options' }).click();
		await page.getByRole('menuitemradio', { name: 'Current sheet side (2)', exact: true }).click();
		await page.getByRole('menuitemradio', { name: 'SVG', exact: true }).click();
		const svg = await download(page, 'bulkdoku-sheet-side-2.svg', 'Download SVGs');
		assert.match(svg.toString(), /viewBox="0 0 279.4 215.9"/);
		assert.match(svg.toString(), /data-digits="" fill="#a02335"/);
		await detail.waitFor();
		assert.equal(
			svg.toString().match(/<path fill="#ff00aa" d="([^"]+)"/)?.[1],
			await detail.getAttribute('d')
		);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.locator('header [data-download-primary]').waitFor();
		assert.match(
			(await page.locator('header [data-download-primary]').getAttribute('aria-label')) ?? '',
			/SVG/
		);
		await page.setViewportSize({ width: 1280, height: 850 });
		await toolbar.getByRole('button', { name: 'Download options' }).click();
		await page.getByRole('menuitemradio', { name: 'PNG', exact: true }).click();
		const png = await download(page, 'bulkdoku-sheet-side-2.png', 'Download PNGs');
		assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
		assert.ok(png.readUInt32BE(16) > png.readUInt32BE(20));
		assert.deepEqual(errors, []);

		const profiles = await browser.newPage({ viewport: { width: 1100, height: 800 } });
		profiles.setDefaultTimeout(12_000);
		await profiles.addInitScript(() => {
			if (localStorage.getItem('bulkdoku.presets.v1')) return;
			localStorage.setItem(
				'bulkdoku.presets.v1',
				JSON.stringify(
					['First', 'Second', 'Third'].map((name) => ({
						id: name,
						name,
						settings: { pageCount: 1, difficulty: 'Easy', paperSize: 'A4', orientation: 'portrait' }
					}))
				)
			);
		});
		await openApp(profiles, server.url.href);
		const profileMenu = profiles.getByRole('combobox', { name: 'Profiles', exact: true });
		await profileMenu.click();
		const firstRow = profiles.locator('[data-preset-id=First] [data-slot=command-item]');
		await firstRow.hover();
		assert.equal(await firstRow.evaluate((row) => getComputedStyle(row).cursor), 'pointer');
		const firstBox = await firstRow.boundingBox();
		const thirdBox = await profiles
			.locator('[data-preset-id=Third] [data-slot=command-item]')
			.boundingBox();
		assert.ok(firstBox && thirdBox);
		await profiles.mouse.move(firstBox.x + 35, firstBox.y + firstBox.height / 2);
		await profiles.mouse.down();
		await profiles.mouse.move(firstBox.x + 35, thirdBox.y + thirdBox.height / 2 + 4, { steps: 12 });
		assert.equal(await firstRow.evaluate((row) => getComputedStyle(row).cursor), 'grabbing');
		await profiles.mouse.up();
		assert.equal(await firstRow.evaluate((row) => getComputedStyle(row).cursor), 'pointer');
		await profiles.waitForFunction(() => {
			const saved = JSON.parse(localStorage.getItem('bulkdoku.presets.v1') ?? '[]') as {
				id: string;
			}[];
			return saved.at(-1)?.id === 'First';
		});
		await profiles.keyboard.press('Escape');
		await profiles.setViewportSize({ width: 390, height: 800 });
		await profiles.getByRole('button', { name: 'Profiles', exact: true }).click();
		await profiles.getByRole('button', { name: 'First', exact: true }).waitFor();
		assert.equal(
			await profiles.locator('[data-slot=drawer-content] [data-slot=drawer-handle]').count(),
			0
		);

		const local = await browser.newPage();
		await local.addInitScript(() => {
			Object.defineProperty(globalThis, 'Worker', { value: undefined });
			localStorage.setItem(
				'bulkdoku.settings.v1',
				JSON.stringify({
					pageCount: 1,
					difficulty: 'Easy',
					paperSize: 'A4',
					layout: { puzzlesPerPage: 2 }
				})
			);
		});
		await openApp(local, server.url.href);
		const localSpacing = local.getByRole('button', { name: 'Spacing', exact: true });
		await localSpacing.click();
		assert.equal(
			await local.getByRole('radio', { name: 'Millimeters' }).getAttribute('aria-checked'),
			'true'
		);
		await local.locator('#paper-size').click();
		await local.getByRole('option', { name: /^Letter\b/ }).click();
		assert.equal(
			await local.getByRole('radio', { name: 'Inches' }).getAttribute('aria-checked'),
			'true'
		);
		await local.locator('#paper-size').click();
		await local.getByRole('option', { name: /Custom/ }).click();
		const custom = local.getByRole('dialog', { name: 'Custom paper size' });
		await custom.getByRole('radio', { name: 'Inches' }).click();
		assert.equal(await custom.getByRole('spinbutton', { name: 'Width' }).inputValue(), '8.2677');
		await custom.getByRole('radio', { name: 'Millimeters' }).click();
		assert.equal(await custom.getByRole('spinbutton', { name: 'Width' }).inputValue(), '210');
		await custom.getByRole('button', { name: 'Use size', exact: true }).click();
		await local.getByRole('button', { name: 'Generate', exact: true }).click();
		await local.locator('.paper-wrap [data-digits]').first().waitFor();
		assert.equal(await local.locator('.paper-wrap [data-digits]').count(), 2);
		console.log(
			'Static Chromium integration passed for offline generation, page settings, booklet export, printing, restoration and main-thread generation.'
		);
	} finally {
		await browser.close();
		await server.stop(true);
	}
}
