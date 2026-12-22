import { strToU8, zlibSync } from 'fflate';
import type { PathCommand } from './glyphs';
import { digitGlyphs, drawPage } from './page-drawing';
import { MM_PER_POINT } from './page-settings';
import { planBookPage, viewPageCount } from './puzzle-layout';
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

// Standard PDF Helvetica only covers WinAnsi. Use one reusable stencil per
// unsupported label so the browser can shape it with its installed fonts.
function labelStencil(value: string): Stream {
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Could not prepare PDF text.');
	const font = '160px Helvetica, Arial, sans-serif';
	context.font = font;
	const natural = context.measureText(value).width;
	canvas.width = Math.min(4096, Math.max(1, Math.ceil(natural)));
	canvas.height = 240;
	const { width, height } = canvas;
	context.font = font;
	context.fillText(value, 0, 176, width);
	const pixels = context.getImageData(0, 0, width, height).data;
	const stride = Math.ceil(width / 8);
	const bits = new Uint8Array(stride * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (pixels[(y * width + x) * 4 + 3] >= 128) bits[y * stride + (x >> 3)] |= 128 >> (x & 7);
		}
	}
	return {
		dictionary: `/Type /XObject /Subtype /Image /ImageMask true /Decode [1 0] /Width ${width} /Height ${height} /BitsPerComponent 1 `,
		bytes: zlibSync(bits)
	};
}

function pageDrawing(
	book: PuzzleBook,
	plan: ReturnType<typeof planBookPage>,
	index: number,
	labels: Map<string, string>
): string {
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
			text(value, x, y, size, color, width) {
				const label = labels.get(value);
				if (label) {
					// The page transform points down. Flip the stencil around its baseline.
					commands.push(
						`q ${rgb(color)} rg ${fixed(width)} 0 0 ${fixed(-size * 1.5)} ${fixed(x)} ${fixed(y + size * 0.4)} cm /${label} Do Q`
					);
					return;
				}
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
	const plan = planBookPage(book);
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
	const labels = new Map<string, string>();
	const images: string[] = [];
	for (const row of plan.details) {
		if (row.kind === 'folio' || labels.has(row.value)) continue;
		if (
			[...row.value.normalize('NFC')].every((c) => c.codePointAt(0)! <= 255 || winAnsiBytes.has(c))
		)
			continue;
		const name = 'Label' + labels.size;
		labels.set(row.value, name);
		images.push(`/${name} ${pushObject(labelStencil(row.value))} 0 R`);
	}
	const assetsId = pushObject(
		`<< /XObject << ${xObjects} ${images.join(' ')} >> /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> >> >>`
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
		const streamId = pushObject(stream(pageDrawing(book, plan, index, labels)));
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
