// bun run build && bun scripts/benchmark-preview.ts [static build directory]
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright-core';
import { serveStatic } from './browser-sudoku';

const server = serveStatic(process.argv[2] ?? 'build');
try {
	for (const engine of [chromium, firefox]) {
		const browser = await engine.launch();
		try {
			for (const [width, height, deviceScaleFactor] of [
				[1366, 900, 1],
				[390, 844, 2]
			]) {
				const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
				await page.addInitScript(() =>
					localStorage.setItem(
						'bulkdoku.settings.v1',
						JSON.stringify({ pageCount: 1, difficulty: 'Beginner', paperSize: 'Letter' })
					)
				);
				await page.goto(server.url.href);
				await page.getByRole('button', { name: 'Generate', exact: true }).click();
				// Support the old cell grid for comparisons against a previous build.
				await page.waitForFunction(
					() =>
						document.querySelector('.paper-wrap [data-digits]') ||
						document.querySelector('.paper-wrap button')?.textContent?.trim()
				);
				await page.waitForTimeout(550);
				const result = await page.evaluate(async () => {
					const viewport = document.querySelector('[data-preview-viewport]')!;
					const paper = viewport.querySelector('button')!;
					const fit = paper.getBoundingClientRect().width;
					const key = (key: string) =>
						viewport.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
					async function measure(frames: number, action: (i: number) => void) {
						const times: number[] = [];
						let last = performance.now();
						for (let i = 0; i < frames; i++) {
							action(i);
							await new Promise(requestAnimationFrame);
							const now = performance.now();
							times.push(now - last);
							last = now;
						}
						return Math.round(times.sort((a, b) => a - b)[Math.ceil(frames * 0.95) - 1] * 10) / 10;
					}
					const zoomP95 = await measure(72, (i) => {
						if (i % 12 === 0) key('+');
					});
					const scaled = paper.getBoundingClientRect().width / fit;
					for (let i = 0; i < 10; i++) key('+');
					await new Promise((resolve) => setTimeout(resolve, 850));
					const before = paper.getBoundingClientRect();
					const panP95 = await measure(48, (i) => key(i < 36 ? 'ArrowLeft' : 'ArrowRight'));
					const after = paper.getBoundingClientRect();
					return {
						nodes: paper.querySelectorAll('*').length,
						zoomP95,
						panP95,
						scaled,
						max: before.width / fit,
						moved: Math.abs(after.x - before.x)
					};
				});
				console.log(engine.name(), width, result);
				assert.ok(result.scaled > 2 && result.max > 9.9 && result.moved > 1);
				await page.setViewportSize({ width: width - 60, height: height - 100 });
				await page.locator('[data-preview-viewport]').press('0');
				await page.waitForFunction(() => {
					const paper = document.querySelector('.paper-wrap')!;
					return (
						Math.abs(
							paper.querySelector('button')!.getBoundingClientRect().width - paper.clientWidth
						) < 1
					);
				});
				await page.close();
			}
		} finally {
			await browser.close();
		}
	}
} finally {
	await server.stop();
}
