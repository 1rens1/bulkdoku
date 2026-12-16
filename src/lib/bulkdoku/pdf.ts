import type { PuzzleBook } from './types';
import { getPaperDimensions } from './paper-sizes';
import { pageLayout } from './puzzle-layout';

const mmToPoints = (mm: number) => (mm * 72) / 25.4;
function pageDimensions(book: PuzzleBook): [number, number] {
	const { widthMm, heightMm } = getPaperDimensions(
		book.settings.paperSize,
		book.settings.customPaperSize
	);
	const width = mmToPoints(widthMm);
	const height = mmToPoints(heightMm);
	return book.settings.orientation === 'landscape' ? [height, width] : [width, height];
}

function pageDrawing(book: PuzzleBook, pageIndex: number): string {
	const [width, height] = pageDimensions(book);
	const { columns, rows, cell, gap, startX, margin } = pageLayout(
		width,
		height,
		book.settings.orientation,
		1
	);
	const majorLineWidth = (cell / 150).toFixed(3);
	const minorLineWidth = (cell / 325).toFixed(3);
	const startY = height - margin - cell;
	const commands: string[] = [];

	const puzzles = book.pages[pageIndex].puzzles;
	for (let index = 0; index < puzzles.length; index += 1) {
		const col = index % columns;
		const row = Math.floor(index / columns);
		if (row >= rows) break;
		const x = startX + col * (cell + gap);
		const y = startY - row * (cell + gap);
		commands.push(`0.25 G ${majorLineWidth} w`);
		commands.push(`${x.toFixed(2)} ${y.toFixed(2)} ${cell.toFixed(2)} ${cell.toFixed(2)} re S`);
		for (let line = 1; line < 9; line += 1) {
			const offset = (cell * line) / 9;
			commands.push(line % 3 === 0 ? `0.25 G ${majorLineWidth} w` : `0.68 G ${minorLineWidth} w`);
			commands.push(
				`${(x + offset).toFixed(2)} ${y.toFixed(2)} m ${(x + offset).toFixed(2)} ${(y + cell).toFixed(2)} l S`
			);
			commands.push(
				`${x.toFixed(2)} ${(y + offset).toFixed(2)} m ${(x + cell).toFixed(2)} ${(y + offset).toFixed(2)} l S`
			);
		}
		const square = cell / 9;
		const fontSize = square * 0.7;
		commands.push(`0 g BT /F1 ${fontSize.toFixed(2)} Tf`);
		for (const [row, digits] of puzzles[index].grid.entries()) {
			for (const [column, value] of digits.entries()) {
				if (!value) continue;
				const textX = x + (column + 0.5) * square - fontSize * 0.278;
				const textY = y + (8.5 - row) * square - fontSize * 0.34;
				commands.push(`1 0 0 1 ${textX.toFixed(2)} ${textY.toFixed(2)} Tm (${value}) Tj`);
			}
		}
		commands.push('ET');
	}
	commands.push('0.18 0.25 0.55 rg');
	commands.push(
		`BT /F1 9 Tf ${(width / 2 - 14).toFixed(2)} 16 Td (${pageIndex + 1} / ${book.pages.length}) Tj ET`
	);
	return commands.join('\n');
}

export async function createPdf(
	book: PuzzleBook,
	onProgress?: (completed: number, total: number) => void
): Promise<Blob> {
	const objects: string[] = [];
	const addObject = (body: string) => {
		objects.push(body);
		return objects.length;
	};
	const totalWork = book.pages.length * 3 + 4;
	let completedWork = 0;
	const frameBudgetMs = 6;
	let batchStartedAt = performance.now();
	async function yieldToMain() {
		await new Promise<void>((resolve) => setTimeout(resolve, 0));
		batchStartedAt = performance.now();
	}
	onProgress?.(completedWork, totalWork);
	const catalogId = addObject('');
	const pagesId = addObject('');
	const fontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
	const pageIds: number[] = [];
	const [width, height] = pageDimensions(book);

	for (let index = 0; index < book.pages.length; index += 1) {
		const content = pageDrawing(book, index);
		const streamId = addObject(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
		pageIds.push(
			addObject(
				`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${streamId} 0 R >>`
			)
		);
		completedWork += 1;
		onProgress?.(completedWork, totalWork);
		if (performance.now() - batchStartedAt >= frameBudgetMs || index === book.pages.length - 1)
			await yieldToMain();
	}
	objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
	objects[pagesId - 1] =
		`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

	let pdf = '%PDF-1.4\n';
	const offsets = [0];
	for (let index = 0; index < objects.length; index += 1) {
		offsets.push(pdf.length);
		pdf += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`;
		completedWork += 1;
		onProgress?.(completedWork, totalWork);
		if (performance.now() - batchStartedAt >= frameBudgetMs || index === objects.length - 1)
			await yieldToMain();
	}
	const xrefOffset = pdf.length;
	pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
	for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
	pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
	completedWork += 1;
	onProgress?.(completedWork, totalWork);
	return new Blob([pdf], { type: 'application/pdf' });
}
