import { strToU8, zlibSync } from 'fflate';
import type { PathCommand } from './glyphs';
import { digitGlyphs, drawPage } from './page-drawing';
import { MM_PER_POINT } from './page-settings';
import { planPage, viewPageCount } from './puzzle-layout';
import type { PuzzleBook } from './types';

type Stream = { dictionary: string; bytes: Uint8Array };
const fixed = (value: number) => Number(value.toFixed(4)).toString();
const operators = { M: 'm', L: 'l', C: 'c', Z: 'h' };

function pdfPath(path: PathCommand[]): string {
	return path
		.map(([command, ...coords]) => [...coords.map(fixed), operators[command]].join(' '))
		.join('\n');
}

function rgb(color: string): string {
	return [1, 3, 5]
		.map((offset) => fixed(parseInt(color.slice(offset, offset + 2), 16) / 255))
		.join(' ');
}

// WinAnsi supplements Latin-1 with typographic punctuation and a few letters.
const winAnsiSymbols = '€�‚ƒ„…†‡ˆ‰Š‹Œ�Ž��‘’“”•–—˜™š›œ�žŸ';
const winAnsiBytes = new Map(
	Array.from(winAnsiSymbols, (character, index) => [character, 128 + index] as const).filter(
		([character]) => character !== '�'
	)
);

function pdfText(value: string): string {
	return [...value.normalize('NFC')]
		.map((character) => {
			const code = character.codePointAt(0)!;
			const byte =
				(code >= 32 && code <= 126) || (code >= 160 && code <= 255)
					? code
					: (winAnsiBytes.get(character) ?? 63);
			return '\\' + byte.toString(8).padStart(3, '0');
		})
		.join('');
}

function pageDrawing(book: PuzzleBook, plan: ReturnType<typeof planPage>, index: number): string {
	const unit = fixed(1 / MM_PER_POINT);
	const commands = [
		`q ${unit} 0 0 -${unit} 0 ${fixed(plan.sheetHeight / MM_PER_POINT)} cm 1 J 1 j`
	];
	drawPage(
		{
			plan,
			puzzlePageCount: book.pages.length,
			index,
			puzzles: (page) => book.pages[page].puzzles,
			digitFont: book.digitFont,
			coverArtwork: book.coverArtwork,

			createdAt: book.createdAt
		},
		{
			path(path, { color, stroke, lineCap }, transform) {
				if (transform)
					commands.push(
						`q ${fixed(transform.scale)} 0 0 ${fixed(transform.scale)} ${fixed(transform.x)} ${fixed(transform.y)} cm`
					);
				commands.push(
					stroke === undefined
						? `${rgb(color)} rg`
						: `${rgb(color)} RG ${fixed(stroke)} w ${lineCap === 'butt' ? '0' : '1'} J`
				);
				commands.push(pdfPath(path), stroke === undefined ? 'f' : 'S');
				if (transform) commands.push('Q');
			},
			digits(items, color) {
				const components = rgb(color);
				commands.push(`${components} rg ${components} RG`);
				for (const { x, y, scale, value } of items)
					commands.push(
						`q ${fixed(scale)} 0 0 ${fixed(scale)} ${fixed(x)} ${fixed(y)} cm /D${value} Do Q`
					);
			},
			text(value, x, y, size, color) {
				commands.push(
					`${rgb(color)} rg BT /F1 ${fixed(size)} Tf 1 0 0 -1 ${fixed(x)} ${fixed(y)} Tm (${pdfText(value)}) Tj ET`
				);
			}
		}
	);
	commands.push('Q');
	return commands.join('\n');
}

export async function createPdf(
	book: PuzzleBook,
	onProgress?: (completed: number, total: number) => void,
	selectedSides?: number[]
): Promise<Blob> {
	const plan = planPage(book.settings, book.difficultyLabel);
	if (plan.problem) throw new RangeError('The layout does not fit the selected paper.');
	const sides =
		selectedSides ??
		Array.from({ length: viewPageCount(plan, book.pages.length) }, (_, index) => index);
	const objects: (string | Stream)[] = [];
	const pushObject = (body: string | Stream) => objects.push(body);
	const stream = (source: string, dictionary = ''): Stream => ({
		dictionary,
		bytes: zlibSync(strToU8(source), { level: 3 })
	});
	const catalogId = pushObject('');
	const pagesId = pushObject('');
	const glyphs = digitGlyphs(book.digitFont);
	const xObjects = glyphs.paths
		.map((path, index) => {
			const command = glyphs.stroke === undefined ? 'f' : 'S';
			const paint = glyphs.stroke === undefined ? '' : `${glyphs.stroke} w 1 J 1 j\n`;
			const id = pushObject(
				stream(
					paint + pdfPath(path) + '\n' + command,
					'/Type /XObject /Subtype /Form /BBox [-2 -2 2 2] '
				)
			);
			return `/D${index} ${id} 0 R`;
		})
		.join(' ');
	const assetsId = pushObject(
		`<< /XObject << ${xObjects} >> /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> >> >>`
	);
	const totalWork = sides.length * 3 + objects.length + 1;
	const pageIds: number[] = [];
	let completed = 0;
	let batchStartedAt = performance.now();
	async function yieldToMain() {
		await new Promise<void>((resolve) => setTimeout(resolve, 0));
		batchStartedAt = performance.now();
	}
	onProgress?.(completed, totalWork);
	for (const index of sides) {
		const streamId = pushObject(stream(pageDrawing(book, plan, index)));
		pageIds.push(
			pushObject(
				`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${fixed(plan.sheetWidth / MM_PER_POINT)} ${fixed(plan.sheetHeight / MM_PER_POINT)}] /Resources ${assetsId} 0 R /Contents ${streamId} 0 R >>`
			)
		);
		onProgress?.(++completed, totalWork);
		if (performance.now() - batchStartedAt >= 6) await yieldToMain();
	}
	objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
	objects[pagesId - 1] =
		`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

	const parts: BlobPart[] = [];
	let length = 0;
	function append(value: string | Uint8Array) {
		if (typeof value === 'string') {
			parts.push(value);
			length += value.length;
		} else {
			parts.push(value as Uint8Array<ArrayBuffer>);
			length += value.byteLength;
		}
	}
	append('%PDF-1.4\n');
	const offsets: number[] = [];
	for (const [index, object] of objects.entries()) {
		offsets.push(length);
		append(`${index + 1} 0 obj\n`);
		if (typeof object === 'string') append(object);
		else {
			append(
				`<< ${object.dictionary}/Filter /FlateDecode /Length ${object.bytes.length} >>\nstream\n`
			);
			append(object.bytes);
			append('\nendstream');
		}
		append('\nendobj\n');
		onProgress?.(++completed, totalWork);
		if (performance.now() - batchStartedAt >= 6) await yieldToMain();
	}
	const xrefOffset = length;
	append(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
	append(offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join(''));
	append(
		`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
	);
	onProgress?.(totalWork, totalWork);
	return new Blob(parts, { type: 'application/pdf' });
}
