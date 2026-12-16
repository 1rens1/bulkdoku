import type { Difficulty } from './types';

export const DIFFICULTIES = {
	Beginner: { minClues: 40, maxClues: 50, techniques: 'Naked singles', color: 'emerald' },
	Easy: { minClues: 34, maxClues: 42, techniques: 'Hidden singles', color: 'lime' },
	Medium: {
		minClues: 28,
		maxClues: 36,
		techniques: 'Locked candidates and pairs',
		color: 'amber'
	},
	Hard: {
		minClues: 24,
		maxClues: 32,
		techniques: 'Triples and X-Wing',
		color: 'orange'
	},
	Expert: {
		minClues: 22,
		maxClues: 30,
		techniques: 'XY-Wing and Swordfish',
		color: 'red'
	}
} as const satisfies Record<
	Difficulty,
	{ minClues: number; maxClues: number; techniques: string; color: string }
>;

export const DIFFICULTY_LEVELS = Object.keys(DIFFICULTIES) as Difficulty[];
