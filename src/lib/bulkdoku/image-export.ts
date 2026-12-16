import { zip } from 'fflate';
import { getPaperDimensions } from './paper-sizes';
import { pageLayout } from './puzzle-layout';
import type { PuzzleBook, PuzzlePage } from './types';

export type DownloadFormat = 'pdf' | 'svg' | 'png';

function pageDimensions(book: PuzzleBook): [number, number] {
	const { widthMm: width, heightMm: height } = getPaperDimensions(
		book.settings.paperSize,
		book.settings.customPaperSize
	);
	return book.settings.orientation === 'landscape' ? [height, width] : [width, height];
}

function format(value: number): string {
	return Number(value.toFixed(3)).toString();
}

export function createPageSvg(book: PuzzleBook, page: PuzzlePage): string {
	const [width, height] = pageDimensions(book);
	const { columns, rows, cell, gap, startX, margin } = pageLayout(
		width,
		height,
		book.settings.orientation,
		25.4 / 72
	);
	const startY = margin;
	const majorWidth = cell / 150;
	const minorWidth = cell / 325;
	const drawings: string[] = [
		`<rect width="${format(width)}" height="${format(height)}" fill="#fff"/>`
	];

	for (let index = 0; index < page.puzzles.length; index += 1) {
		const column = index % columns;
		const row = Math.floor(index / columns);
		if (row >= rows) break;
		const x = startX + column * (cell + gap);
		const y = startY + row * (cell + gap);
		const square = cell / 9;
		drawings.push(
			`<rect x="${format(x)}" y="${format(y)}" width="${format(cell)}" height="${format(cell)}" fill="none" stroke="#404040" stroke-width="${format(majorWidth)}"/>`
		);
		for (let line = 1; line < 9; line += 1) {
			const offset = (cell * line) / 9;
			const heavy = line % 3 === 0;
			const stroke = heavy ? '#404040' : '#adadad';
			const strokeWidth = format(heavy ? majorWidth : minorWidth);
			drawings.push(
				`<path d="M${format(x + offset)} ${format(y)}V${format(y + cell)} M${format(x)} ${format(y + offset)}H${format(x + cell)}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}"/>`
			);
		}
		const fontSize = square * 0.7;
		const digits: string[] = [];
		for (const [rowIndex, values] of page.puzzles[index].grid.entries()) {
			for (const [columnIndex, value] of values.entries()) {
				if (!value) continue;
				const digitX = x + (columnIndex + 0.5) * square;
				const digitY = y + (rowIndex + 0.5) * square;
				digits.push(`<text x="${format(digitX)}" y="${format(digitY)}">${value}</text>`);
			}
		}
		drawings.push(
			`<g fill="#111" font-family="Arial,sans-serif" font-size="${format(fontSize)}" text-anchor="middle" dominant-baseline="central">${digits.join('')}</g>`
		);
	}

	const footerY = height - 16 * (25.4 / 72);
	drawings.push(
		`<text x="${format(width / 2)}" y="${format(footerY)}" fill="#2e408c" font-family="Arial,sans-serif" font-size="${format(9 * (25.4 / 72))}" text-anchor="middle">${page.pageNumber} / ${book.pages.length}</text>`
	);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${format(width)}mm" height="${format(height)}mm" viewBox="0 0 ${format(width)} ${format(height)}">${drawings.join('')}</svg>`;
}

export async function createPagePng(book: PuzzleBook, page: PuzzlePage): Promise<Blob> {
	const svgBlob = new Blob([createPageSvg(book, page)], { type: 'image/svg+xml;charset=utf-8' });
	const objectUrl = URL.createObjectURL(svgBlob);
	const image = new Image();
	image.src = objectUrl;
	try {
		await image.decode();
	} finally {
		URL.revokeObjectURL(objectUrl);
	}

	const [widthMm, heightMm] = pageDimensions(book);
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
