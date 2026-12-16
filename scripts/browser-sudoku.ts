import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

export function serveStatic(directory: string) {
	const root = resolve(directory);
	return Bun.serve({
		hostname: '127.0.0.1',
		port: 0,
		fetch(request) {
			const path = resolve(root, '.' + decodeURIComponent(new URL(request.url).pathname));
			const file = Bun.file(path === root ? join(root, 'index.html') : path);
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

if (import.meta.main) {
	const server = serveStatic('build');
	const browser = await launchBrowser();
	try {
		const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
		const context = page.context();
		const errors: string[] = [];
		let workers = 0;
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('worker', () => workers++);
		await page.addInitScript(() => {
			window.requestIdleCallback = () => 0;
			if (localStorage.getItem('bulkdoku.settings.v1')) return;
			localStorage.setItem(
				'bulkdoku.settings.v1',
				JSON.stringify({
					pageCount: 1,
					difficulty: 'Beginner',
					paperSize: 'Letter'
				})
			);
		});
		await page.goto(server.url.href);
		await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
		await context.setOffline(true);
		const difficulty = page.getByRole('combobox', { name: 'Difficulty' });
		await difficulty.getByText('Beginner').waitFor();
		await difficulty.click();
		await page.getByRole('option', { name: /Expert/ }).waitFor();
		assert.equal(await page.getByRole('option').count(), 5);
		await page.keyboard.press('Escape');
		await page.getByRole('button', { name: 'Generate', exact: true }).click();
		const completion = page.getByRole('button', { name: 'Download' }).and(page.locator(':enabled'));
		const failure = page.getByRole('alert');
		await completion.or(failure).first().waitFor();
		assert.equal(
			await failure.count(),
			0,
			await failure.allTextContents().then((text) => text.join(' '))
		);
		assert.ok(workers > 0, 'The static build used a real Web Worker');
		const first = await page.locator('.paper .mini-grid').first().innerText();
		assert.ok(first.replace(/\D/g, '').length >= 40);

		async function download(pageCount = 1) {
			const [file] = await Promise.all([
				page.waitForEvent('download'),
				page.getByRole('button', { name: 'Download' }).click()
			]);
			const pageWord = pageCount === 1 ? 'page' : 'pages';
			assert.equal(file.suggestedFilename(), `bulkdoku-${pageCount}-${pageWord}.pdf`);
			const path = await file.path();
			return readFile(path);
		}

		const original = await download();
		assert.match(original.toString(), /\/MediaBox \[0 0 612(?:\.0+1)? 792\]/);
		assert.match(original.toString(), /\([1-9]\) Tj/);
		const printed = await page.pdf({ preferCSSPageSize: true });
		assert.match(printed.toString(), /\/MediaBox \[0 0 612(?:\.0+1)? 792\]/);
		assert.match(original.toString(), /\/Count 1\b/);
		assert.match(printed.toString(), /\/Count 1\b/);

		await page.getByRole('tab', { name: 'Settings' }).click();
		await difficulty.click();
		await page.getByRole('option', { name: /Hard/ }).click();
		await difficulty.getByText('Hard').waitFor();
		const pageCount = page.getByRole('spinbutton', { name: 'Page count' });
		await pageCount.fill('1000');
		await pageCount.press('Tab');
		const heartbeat = await page.evaluateHandle(() => {
			let count = 0;
			const timer = setInterval(() => count++, 10);
			return { read: () => count, stop: () => clearInterval(timer) };
		});
		await page.getByRole('button', { name: 'Generate', exact: true }).click();
		const progress = page.getByRole('progressbar', { name: 'Puzzles generated' });
		await progress.waitFor();
		assert.equal(await progress.getAttribute('aria-valuemax'), '35000');
		await page.waitForFunction((timer) => timer.read() >= 10, heartbeat);
		await page.getByRole('button', { name: 'Cancel generation', exact: true }).click();
		await heartbeat.evaluate((timer) => timer.stop());
		await page.getByText('Generation canceled.').waitFor();
		assert.equal(await page.locator('.paper .mini-grid').first().innerText(), first);
		assert.deepEqual(await download(), original);

		await page.reload();
		await page.getByRole('tab', { name: 'Preview' }).click();
		assert.equal(await page.locator('.paper .mini-grid').first().innerText(), first);
		assert.deepEqual(await download(), original);

		await page.setViewportSize({ width: 1280, height: 800 });
		await difficulty.getByText('Hard').waitFor();
		assert.ok(await difficulty.isVisible(), 'Desktop settings stay visible on the Preview tab');
		assert.ok(await page.locator('.paper').isVisible());
		await difficulty.click();
		await page.getByRole('option', { name: /Easy/ }).click();
		await pageCount.fill('2');
		await pageCount.press('Tab');
		await page.getByRole('button', { name: 'Generate', exact: true }).click();
		await page.getByRole('button', { name: 'Next page' }).and(page.locator(':enabled')).waitFor();
		await page.getByRole('button', { name: 'Next page' }).click();
		assert.equal(await page.getByRole('textbox', { name: 'Current page' }).inputValue(), '2');
		assert.ok((await page.locator('.paper .mini-grid').first().innerText()) !== first);
		const replacement = await download(2);
		const printedReplacement = await page.pdf({ preferCSSPageSize: true });
		assert.match(printedReplacement.toString(), /\/Count 2\b/);
		await page.reload();
		assert.deepEqual(await download(2), replacement);
		assert.deepEqual(errors, []);

		const local = await browser.newPage();
		await local.addInitScript(() => {
			Object.defineProperty(globalThis, 'Worker', { value: undefined });
			localStorage.setItem(
				'bulkdoku.settings.v1',
				JSON.stringify({ pageCount: 1, difficulty: 'Easy', paperSize: 'A4' })
			);
		});
		await local.goto(server.url.href);
		await local.getByRole('combobox', { name: 'Difficulty' }).getByText('Easy').waitFor();
		await local.getByRole('button', { name: 'Generate', exact: true }).click();
		await local.getByRole('button', { name: 'Download' }).and(local.locator(':enabled')).waitFor();
		console.log(
			'Static Chromium integration passed for offline generation, book restoration, and the main-thread fallback.'
		);
	} finally {
		await browser.close();
		await server.stop(true);
	}
}
