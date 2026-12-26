import type { Font, PathCommand as FontCommand } from 'fontkit';
import sansUrl from '@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2?url';
import serifUrl from '@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff2?url';
import monoUrl from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2?url';
import comicUrl from '@fontsource/comic-neue/files/comic-neue-latin-400-normal.woff2?url';
import type { CoverArtwork, DetailArtwork, DigitFont, PathCommand } from './glyphs';
import { defaultDigitFont } from './glyphs';
import { DEFAULT_DETAIL_WEIGHT, DEFAULT_DIGIT_WEIGHT, puzzleFont } from './page-settings';
import { formatDetailDate } from './page-details';
import type { PageSettings } from './types';

export interface InstalledFontFace {
	fullName: string;
	postscriptName: string;
	blob: () => Promise<Blob>;
}

export type BuiltinFont = 'sans' | 'serif' | 'mono' | 'comic';

const fonts = { sans: sansUrl, serif: serifUrl, mono: monoUrl, comic: comicUrl };
const loaded = new Map<BuiltinFont, Promise<Font>>();

export function installedFontQuery() {
	return (window as Window & { queryLocalFonts?: () => Promise<InstalledFontFace[]> })
		.queryLocalFonts;
}

async function openFont(buffer: ArrayBuffer, name?: string) {
	const { create } = await import('fontkit');
	// Fontkit's browser build accepts a Uint8Array as well as a Node buffer.
	const font = create(new Uint8Array(buffer), name);
	if (!font || 'fonts' in font) throw new Error('Choose a face from this font collection.');
	return font;
}

function loadFont(key: BuiltinFont): Promise<Font> {
	let font = loaded.get(key);
	if (!font) {
		font = fetch(fonts[key])
			.then((response) => {
				if (!response.ok) throw new Error('Could not load the selected font.');
				return response.arrayBuffer();
			})
			.then((buffer) => openFont(buffer))
			.catch((error: unknown) => {
				loaded.delete(key);
				throw error;
			});
		loaded.set(key, font);
	}
	return font;
}

function outline(
	commands: FontCommand[],
	xOffset: number,
	yOffset: number,
	scale: number
): PathCommand[] {
	let x = 0;
	let y = 0;
	let startX = 0;
	let startY = 0;
	const px = (value: number) => Number(((value + xOffset) * scale).toFixed(5));
	const py = (value: number) => Number((-(value + yOffset) * scale).toFixed(5));
	return commands.map(({ command, args }): PathCommand => {
		switch (command) {
			case 'moveTo':
				[startX, startY] = args;
				[x, y] = args;
				return ['M', px(x), py(y)];
			case 'lineTo':
				[x, y] = args;
				return ['L', px(x), py(y)];
			case 'quadraticCurveTo': {
				const [cx, cy, endX, endY] = args;
				const c1x = x + (2 * (cx - x)) / 3;
				const c1y = y + (2 * (cy - y)) / 3;
				x = endX;
				y = endY;
				return [
					'C',
					px(c1x),
					py(c1y),
					px(x + (2 * (cx - x)) / 3),
					py(y + (2 * (cy - y)) / 3),
					px(x),
					py(y)
				];
			}
			case 'bezierCurveTo': {
				const [cx, cy, dx, dy, endX, endY] = args;
				x = endX;
				y = endY;
				return ['C', px(cx), py(cy), px(dx), py(dy), px(x), py(y)];
			}
			case 'closePath':
				x = startX;
				y = startY;
				return ['Z'];
		}
	});
}

function fontDigits(
	font: Font,
	name = font.fullName ?? font.familyName ?? 'Selected font'
): DigitFont {
	return {
		name,
		glyphs: Array.from({ length: 10 }, (_, digit) => {
			const glyph = font.glyphForCodePoint(48 + digit);
			const { minX, minY, maxX, maxY } = glyph.bbox;
			if (!glyph.id || !glyph.path.commands.length)
				throw new Error('This font has no digit outlines.');
			return outline(
				glyph.path.commands,
				-(minX + maxX) / 2,
				-(minY + maxY) / 2,
				0.64 / Math.max(maxY - minY, maxX - minX)
			);
		})
	};
}

export async function loadInstalledDigits(face: InstalledFontFace): Promise<DigitFont> {
	const blob = await face.blob();
	return fontDigits(await openFont(await blob.arrayBuffer(), face.postscriptName), face.fullName);
}

const digitFonts = new Map<string, DigitFont>();
export async function prepareDigitFont(style: PageSettings): Promise<DigitFont | undefined> {
	const key = puzzleFont(style);
	const weight = key === 'sans' ? (style.fontWeight ?? DEFAULT_DIGIT_WEIGHT) : 400;
	if (key === 'sans' && weight === DEFAULT_DIGIT_WEIGHT) return defaultDigitFont;
	if (key === 'installed') return style.installedFont;
	const cacheKey = `${key}:${weight}`;
	const cached = digitFonts.get(cacheKey);
	if (cached) return cached;
	const font = await loadFont(key);
	const result = fontDigits(key === 'sans' ? font.getVariation({ wght: weight }) : font);
	digitFonts.set(cacheKey, result);
	return result;
}

function shapeText(font: Font, value: string, requireCoverage = true) {
	const shaped = font.layout(value);
	if (requireCoverage && shaped.glyphs.some((glyph) => !glyph.id)) return;
	const scale = 1 / font.unitsPerEm;
	const path: PathCommand[] = [];
	let x = 0;
	let y = 0;
	for (const [index, glyph] of shaped.glyphs.entries()) {
		const position = shaped.positions[index];
		path.push(...outline(glyph.path.commands, x + position.xOffset, y + position.yOffset, scale));
		x += position.xAdvance;
		y += position.yAdvance;
	}
	return {
		width: Math.max(0.1, shaped.advanceWidth * scale),
		height: font.capHeight * scale,
		path
	};
}

export async function prepareCoverArtwork(style: PageSettings): Promise<CoverArtwork | undefined> {
	if (style.output !== 'booklet' || !style.cover) return;
	return shapeText(await loadFont('sans'), style.coverTitle.trim() || 'Sudoku', false);
}

function detailFontSpec(style: PageSettings) {
	const selected = style.detailFont ?? 'digits';
	if (selected === 'digits') {
		const family = puzzleFont(style);
		const textFamily = family === 'installed' ? 'sans' : family;
		return {
			matchesDigits: true,
			family: textFamily,
			weight: textFamily === 'sans' ? (style.fontWeight ?? DEFAULT_DIGIT_WEIGHT) : 400
		};
	}
	return {
		matchesDigits: false,
		family: selected,
		weight: selected === 'sans' ? (style.detailFontWeight ?? DEFAULT_DETAIL_WEIGHT) : 400
	};
}

export async function prepareDetailArtwork(
	style: PageSettings,
	difficulty: string,
	now = new Date()
): Promise<DetailArtwork | undefined> {
	const date = formatDetailDate(style.dateFormat, now);
	const values = [
		style.showTitle ? style.pageTitle.trim() : '',
		style.showDifficulty ? difficulty : '',
		style.showDate ? date : ''
	].filter(Boolean);
	const needsNumbers = style.puzzleNumbers;
	const spec = detailFontSpec(style);
	if (!values.length && !style.pageNumbers && (!needsNumbers || spec.matchesDigits)) return;
	const font = await loadFont(spec.family);
	const face =
		spec.family === 'sans' && spec.weight !== 400 ? font.getVariation({ wght: spec.weight }) : font;
	const runs = Object.fromEntries(
		[...new Set([...values, ' · ', ...(style.pageNumbers ? '0123456789/' : '')])].flatMap(
			(value) => {
				const run = shapeText(face, value);
				return run ? [[value, run] as const] : [];
			}
		)
	);
	let digits: DigitFont | undefined;
	if (needsNumbers && !spec.matchesDigits) {
		if (spec.family === 'sans' && spec.weight === DEFAULT_DIGIT_WEIGHT) {
			digits = defaultDigitFont;
		} else {
			const cacheKey = `${spec.family}:${spec.weight}`;
			digits = digitFonts.get(cacheKey);
			if (!digits) {
				digits = fontDigits(face);
				digitFonts.set(cacheKey, digits);
			}
		}
	}
	return { date, runs, digits };
}
