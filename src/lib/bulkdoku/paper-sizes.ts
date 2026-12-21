import * as m from '#lib/i18n/generated/messages.js';
import type { CustomPaperSize, PaperSize, StandardPaperSize } from './types';

export const MIN_CUSTOM_PAPER_DIMENSION_MM = 25;
export const MAX_CUSTOM_PAPER_DIMENSION_MM = 500;

export const DEFAULT_CUSTOM_PAPER_SIZE: CustomPaperSize = {
	widthMm: 210,
	heightMm: 297
};

type StandardPaperSizeOption = {
	value: StandardPaperSize;
	widthMm: number;
	heightMm: number;
	description: string;
};

type PaperSizeGroupLabel =
	| 'A series'
	| 'ISO B series'
	| 'Japanese B series'
	| 'US sizes'
	| 'Folio & Oficio'
	| 'Photo & cards';

export const paperSizeGroupMessages = {
	'A series': m.a_series,
	'ISO B series': m.iso_b_series,
	'Japanese B series': m.japanese_b_series,
	'US sizes': m.us_sizes,
	'Folio & Oficio': m.folio_oficio,
	'Photo & cards': m.photo_cards
} satisfies Record<PaperSizeGroupLabel, typeof m.a_series>;

export const PAPER_SIZE_GROUPS: {
	label: PaperSizeGroupLabel | null;
	sizes: StandardPaperSizeOption[];
}[] = [
	{
		label: null,
		sizes: [
			{ value: 'A4', widthMm: 210, heightMm: 297, description: '210 × 297 mm (8.27 × 11.69 in)' },
			{
				value: 'Letter',
				widthMm: 215.9,
				heightMm: 279.4,
				description: '8.5 × 11 in (216 × 279 mm)'
			},
			{ value: 'A5', widthMm: 148, heightMm: 210, description: '148 × 210 mm (5.83 × 8.27 in)' }
		]
	},
	{
		label: 'A series',
		sizes: [
			{
				value: 'A0',
				widthMm: 841,
				heightMm: 1189,
				description: '841 × 1189 mm (33.11 × 46.81 in)'
			},
			{ value: 'A1', widthMm: 594, heightMm: 841, description: '594 × 841 mm (23.39 × 33.11 in)' },
			{ value: 'A2', widthMm: 420, heightMm: 594, description: '420 × 594 mm (16.54 × 23.39 in)' },
			{ value: 'A3', widthMm: 297, heightMm: 420, description: '297 × 420 mm (11.69 × 16.54 in)' },
			{ value: 'A6', widthMm: 105, heightMm: 148, description: '105 × 148 mm (4.13 × 5.83 in)' },
			{ value: 'A7', widthMm: 74, heightMm: 105, description: '74 × 105 mm (2.91 × 4.13 in)' }
		]
	},
	{
		label: 'ISO B series',
		sizes: [
			{
				value: 'B4',
				widthMm: 250,
				heightMm: 353,
				description: '250 × 353 mm (9.84 × 13.90 in), ISO'
			},
			{
				value: 'B5',
				widthMm: 176,
				heightMm: 250,
				description: '176 × 250 mm (6.93 × 9.84 in), ISO'
			},
			{ value: 'B6', widthMm: 125, heightMm: 176, description: '125 × 176 mm (4.92 × 6.93 in)' }
		]
	},
	{
		label: 'Japanese B series',
		sizes: [
			{
				value: 'JIS B4',
				widthMm: 257,
				heightMm: 364,
				description: '257 × 364 mm (10.12 × 14.33 in)'
			},
			{
				value: 'JIS B5',
				widthMm: 182,
				heightMm: 257,
				description: '182 × 257 mm (7.17 × 10.12 in)'
			},
			{ value: 'JIS B6', widthMm: 128, heightMm: 182, description: '128 × 182 mm (5.04 × 7.17 in)' }
		]
	},
	{
		label: 'US sizes',
		sizes: [
			{
				value: 'Legal',
				widthMm: 215.9,
				heightMm: 355.6,
				description: '8.5 × 14 in (216 × 356 mm)'
			},
			{
				value: 'Tabloid',
				widthMm: 279.4,
				heightMm: 431.8,
				description: '11 × 17 in (279 × 432 mm)'
			},
			{
				value: 'Executive',
				widthMm: 184.15,
				heightMm: 266.7,
				description: '7.25 × 10.5 in (184 × 267 mm)'
			},
			{
				value: 'Statement',
				widthMm: 139.7,
				heightMm: 215.9,
				description: '5.5 × 8.5 in (140 × 216 mm), Half Letter'
			},
			{
				value: 'Super B',
				widthMm: 330.2,
				heightMm: 482.6,
				description: '13 × 19 in (330 × 483 mm)'
			}
		]
	},
	{
		label: 'Folio & Oficio',
		sizes: [
			{
				value: 'F4',
				widthMm: 215,
				heightMm: 330,
				description: '215 × 330 mm (8.46 × 12.99 in)'
			},
			{
				value: 'F4 (210 mm)',
				widthMm: 210,
				heightMm: 330,
				description: '210 × 330 mm (8.27 × 12.99 in)'
			},
			{
				value: 'Folio',
				widthMm: 215.9,
				heightMm: 330.2,
				description: '8.5 × 13 in (216 × 330 mm)'
			},
			{
				value: 'Foolscap',
				widthMm: 215.9,
				heightMm: 342.9,
				description: '8.5 × 13.5 in (216 × 343 mm)'
			},
			{
				value: 'Oficio 9',
				widthMm: 215,
				heightMm: 315,
				description: '215 × 315 mm (8.46 × 12.40 in)'
			},
			{
				value: 'Mexico-Oficio',
				widthMm: 216,
				heightMm: 340,
				description: '216 × 340 mm (8.50 × 13.39 in)'
			}
		]
	},
	{
		label: 'Photo & cards',
		sizes: [
			{ value: '4 × 6 in', widthMm: 101.6, heightMm: 152.4, description: '102 × 152 mm' },
			{ value: '5 × 7 in', widthMm: 127, heightMm: 177.8, description: '127 × 178 mm' }
		]
	}
];

export const PAPER_SIZES = PAPER_SIZE_GROUPS.flatMap(({ sizes }) => sizes);

export function isCustomPaperSize(value: unknown): value is CustomPaperSize {
	if (!value || typeof value !== 'object') return false;
	const dimensions = value as Partial<CustomPaperSize>;
	return (
		typeof dimensions.widthMm === 'number' &&
		Number.isFinite(dimensions.widthMm) &&
		dimensions.widthMm >= MIN_CUSTOM_PAPER_DIMENSION_MM &&
		dimensions.widthMm <= MAX_CUSTOM_PAPER_DIMENSION_MM &&
		typeof dimensions.heightMm === 'number' &&
		Number.isFinite(dimensions.heightMm) &&
		dimensions.heightMm >= MIN_CUSTOM_PAPER_DIMENSION_MM &&
		dimensions.heightMm <= MAX_CUSTOM_PAPER_DIMENSION_MM
	);
}

export function getPaperDimensions(
	paperSize: PaperSize,
	customPaperSize?: CustomPaperSize
): CustomPaperSize {
	if (paperSize === 'Custom')
		return isCustomPaperSize(customPaperSize) ? customPaperSize : { ...DEFAULT_CUSTOM_PAPER_SIZE };

	const standardSize = PAPER_SIZES.find((size) => size.value === paperSize);
	return standardSize
		? { widthMm: standardSize.widthMm, heightMm: standardSize.heightMm }
		: { ...DEFAULT_CUSTOM_PAPER_SIZE };
}

const imperialSizes = new Set<PaperSize>([
	'Letter',
	'Legal',
	'Tabloid',
	'Executive',
	'Statement',
	'Super B',
	'Folio',
	'Foolscap',
	'4 × 6 in',
	'5 × 7 in'
]);

export function paperUnit(size: PaperSize): 'in' | 'mm' {
	return imperialSizes.has(size) ? 'in' : 'mm';
}

export function formatDimension(mm: number, unit: 'mm' | 'in'): string {
	return Number((unit === 'mm' ? mm : mm / 25.4).toFixed(unit === 'mm' ? 2 : 4)).toString();
}
