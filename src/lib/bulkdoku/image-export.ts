import { DiagnosticError } from '../diagnostic-error';
import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { serializePageSvg } from './page-drawing';
import { planBookPage } from './puzzle-layout';
import type { PuzzleBook } from './types';

export type DownloadFormat = 'pdf' | 'svg' | 'png';

export function createPageSvg(book: PuzzleBook, sideIndex: number): string {
	return serializePageSvg({
		plan: planBookPage(book),
		puzzlePageCount: book.pages.length,
		index: sideIndex,
		puzzles: (page) => book.pages[page].puzzles,
		digitFont: book.digitFont,
		coverArtwork: book.coverArtwork,
		createdAt: book.createdAt
	});
}

export async function createPagePng(book: PuzzleBook, sideIndex: number): Promise<Blob> {
	const svgBlob = new Blob([createPageSvg(book, sideIndex)], {
		type: 'image/svg+xml;charset=utf-8'
	});
	const objectUrl = URL.createObjectURL(svgBlob);
	const image = new Image();
	image.src = objectUrl;
	try {
		await image.decode();
	} finally {
		URL.revokeObjectURL(objectUrl);
	}

	const { sheetWidth: widthMm, sheetHeight: heightMm } = planBookPage(book);
	const pixelsPerMm = 300 / 25.4;
	const maxCanvasPixels = 16_777_216;
	const scale = Math.min(1, Math.sqrt(maxCanvasPixels / (widthMm * heightMm * pixelsPerMm ** 2)));
	const canvas = document.createElement('canvas');
	canvas.width = Math.floor(widthMm * pixelsPerMm * scale);
	canvas.height = Math.floor(heightMm * pixelsPerMm * scale);
	const context = canvas.getContext('2d');
	if (!context)
		throw new DiagnosticError('canvas_unavailable', 'Could not prepare the PNG canvas.');
	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.drawImage(image, 0, 0, canvas.width, canvas.height);
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			canvas.width = 0;
			canvas.height = 0;
			if (blob) resolve(blob);
			else reject(new DiagnosticError('png_encoding_failed', 'Could not encode the PNG image.'));
		}, 'image/png');
	});
}

// Encode one page at a time. Keeping all input blobs and a second set of
// uncompressed buffers can exhaust memory on large books.
export async function createZip(
	pages: number[],
	render: (page: number) => Promise<{ name: string; blob: Blob }>
): Promise<Blob> {
	const chunks: BlobPart[] = [];
	const archive = new Zip((error, chunk) => {
		if (error) throw error;
		chunks.push(chunk);
	});
	let lastYield = performance.now();
	for (const page of pages) {
		const { name, blob } = await render(page);
		// PNG is already compressed. Both encoders finish synchronously on push.
		const entry =
			blob.type === 'image/png' ? new ZipPassThrough(name) : new ZipDeflate(name, { level: 3 });
		archive.add(entry);
		entry.push(new Uint8Array(await blob.arrayBuffer()), true);
		if (performance.now() - lastYield >= 12) {
			await new Promise((resolve) => setTimeout(resolve, 0));
			lastYield = performance.now();
		}
	}
	archive.end();
	return new Blob(chunks, { type: 'application/zip' });
}
