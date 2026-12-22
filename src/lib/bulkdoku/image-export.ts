import { zip } from 'fflate';
import { serializePageSvg } from './page-drawing';
import { planPage } from './puzzle-layout';
import type { PuzzleBook } from './types';

export type DownloadFormat = 'pdf' | 'svg' | 'png';

export function createPageSvg(book: PuzzleBook, sideIndex: number): string {
	return serializePageSvg({
		plan: planPage(book.settings, book.difficultyLabel),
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

	const { sheetWidth: widthMm, sheetHeight: heightMm } = planPage(
		book.settings,
		book.difficultyLabel
	);
	const pixelsPerMm = 300 / 25.4;
	const maxCanvasPixels = 16_777_216;
	const scale = Math.min(1, Math.sqrt(maxCanvasPixels / (widthMm * heightMm * pixelsPerMm ** 2)));
	const canvas = document.createElement('canvas');
	canvas.width = Math.floor(widthMm * pixelsPerMm * scale);
	canvas.height = Math.floor(heightMm * pixelsPerMm * scale);
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Could not prepare the PNG canvas.');
	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.drawImage(image, 0, 0, canvas.width, canvas.height);
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			canvas.width = 0;
			canvas.height = 0;
			if (blob) resolve(blob);
			else reject(new Error('Could not encode the PNG image.'));
		}, 'image/png');
	});
}

export async function createZip(files: { name: string; blob: Blob }[]): Promise<Blob> {
	const entries: Record<string, Uint8Array> = {};
	for (const file of files) entries[file.name] = new Uint8Array(await file.blob.arrayBuffer());
	const zipped = await new Promise<Uint8Array>((resolve, reject) => {
		zip(entries, { level: 6 }, (error, data) => {
			if (error) reject(error);
			else resolve(data);
		});
	});
	const buffer = zipped.buffer.slice(
		zipped.byteOffset,
		zipped.byteOffset + zipped.byteLength
	) as ArrayBuffer;
	return new Blob([buffer], { type: 'application/zip' });
}
