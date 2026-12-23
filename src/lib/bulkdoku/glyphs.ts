import nunitoSansDigits from './nunito-sans-digits.json';

export type PathCommand =
	['M' | 'L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];

export interface DigitFont {
	name: string;
	glyphs: PathCommand[][];
}

export interface DetailArtwork {
	date: string;
	runs: Record<string, { width: number; path: PathCommand[] }>;
	digits?: DigitFont;
}

export interface CoverArtwork {
	width: number;
	height: number;
	path: PathCommand[];
}

export function normalizeDigitFont(value: unknown): DigitFont | undefined {
	if (!value || typeof value !== 'object') return;
	const font = value as Partial<DigitFont>;
	if (typeof font.name !== 'string' || !Array.isArray(font.glyphs) || font.glyphs.length !== 10)
		return;
	const lengths = { M: 3, L: 3, C: 7, Z: 1 };
	if (
		!font.glyphs.every(
			(glyph) =>
				Array.isArray(glyph) &&
				glyph.length > 0 &&
				glyph.length <= 500 &&
				glyph.every(
					(command) =>
						Array.isArray(command) &&
						(command[0] === 'M' ||
							command[0] === 'L' ||
							command[0] === 'C' ||
							command[0] === 'Z') &&
						command.length === lengths[command[0]] &&
						command
							.slice(1)
							.every((value) => Number.isFinite(value) && Math.abs(value as number) < 5)
				)
		)
	)
		return;
	return { name: font.name.slice(0, 200), glyphs: font.glyphs };
}

// Medium (500) outlines extracted from the bundled Fontsource Nunito Sans variable font.
export const defaultDigitFont = nunitoSansDigits as DigitFont;
