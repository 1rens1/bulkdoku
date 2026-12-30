import { describe, expect, it } from 'vitest';
import { SIZE } from '../board';
import { generateAttempt, generatePuzzle, generateSolvedBoard } from '../generator';
import { DIFFICULTIES, DIFFICULTY_LEVELS } from '../presets';
import { rateDifficulty } from '../rating';
import { jobSeed } from '../rng';
import { countSolutions, solvesWithNakedSingles } from '../solver';
import type { GeneratorOptions } from '../types';

const givens = Uint8Array.from(
	'530070000600195000098000060800060003400803001700020006060000280000419005000080079',
	Number
);
const solution = Uint8Array.from(
	'534678912672195348198342567859761423426853791713924856961537284287419635345286179',
	Number
);

const base: GeneratorOptions = {
	count: 12,
	minClues: 28,
	maxClues: 34,
	seed: 321,
	symmetry: 'rotational',
	requireSinglesSolvable: false,
	maxAttemptsPerPuzzle: 200
};

// Independent reference search uses digit comparisons and sets, with no bit masks
// or lookup tables from the production engine.
function referenceSolutions(input: Uint8Array): number[][] {
	const grid = Array.from(input);
	const solutions: number[][] = [];
	function search() {
		let best = -1;
		let choices: number[] = [];
		for (let i = 0; i < 81; i++) {
			if (grid[i]) continue;
			const row = Math.floor(i / 9);
			const col = i % 9;
			const top = row - (row % 3);
			const left = col - (col % 3);
			const seen = new Set<number>();
			for (let j = 0; j < 9; j++) {
				seen.add(grid[row * 9 + j]);
				seen.add(grid[j * 9 + col]);
				seen.add(grid[(top + Math.floor(j / 3)) * 9 + left + (j % 3)]);
			}
			const candidates = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !seen.has(n));
			if (!candidates.length) return;
			if (best < 0 || candidates.length < choices.length) {
				best = i;
				choices = candidates;
				if (choices.length === 1) break;
			}
		}
		if (best < 0) {
			solutions.push(grid.slice());
			return;
		}
		for (const digit of choices) {
			grid[best] = digit;
			search();
			grid[best] = 0;
			if (solutions.length >= 2) return;
		}
	}
	search();
	return solutions;
}

describe('Sudoku engine', () => {
	it('restores the counter between calls and preserves the input', () => {
		const conflict = givens.slice();
		conflict[2] = conflict[0];
		const invalidDigit = givens.slice();
		invalidDigit[0] = 10;
		const unsolvable = givens.slice();
		unsolvable[2] = 1; // Legal in its units but inconsistent with the unique solution.
		for (const [board, count] of [
			[new Uint8Array(SIZE), 2],
			[solution, 1],
			[givens, 1],
			[conflict, 0],
			[invalidDigit, 0],
			[unsolvable, 0],
			[new Uint8Array(80), 0],
			[givens, 1]
		] as const) {
			const copy = board.slice();
			expect(countSolutions(board)).toBe(count);
			expect(board).toEqual(copy);
		}
	});

	it('matches an independent counter on randomized partial boards', () => {
		const cells = Array.from({ length: SIZE }, (_, index) => index);
		for (let seed = 0; seed < 256; seed++) {
			const board = generateSolvedBoard(jobSeed(9, seed));
			const kept = 24 + (jobSeed(2024, seed) % (SIZE - 23));
			const order = cells.toSorted((a, b) => jobSeed(seed, a) - jobSeed(seed, b));
			for (let index = kept; index < SIZE; index++) board[order[index]] = 0;
			expect(countSolutions(board)).toBe(referenceSolutions(board).length);
		}
	});

	it('validates solved grids and returns capped counts without mutating the givens', () => {
		const source = givens.slice();
		const bad = givens.slice();
		bad[2] = 5;
		const invalid = givens.slice();
		invalid[0] = 10;
		expect(countSolutions(bad)).toBe(0);
		expect(countSolutions(invalid)).toBe(0);
		expect(countSolutions(new Uint8Array(80))).toBe(0);
		expect(countSolutions(new Uint8Array(81))).toBe(2);
		expect(countSolutions(new Uint8Array(81), 1)).toBe(1);
		expect(countSolutions(new Uint8Array(81), 3)).toBe(3);
		expect(countSolutions(givens, 2 ** 32)).toBe(1);
		expect(countSolutions(solution)).toBe(1);
		expect(countSolutions(givens)).toBe(1);
		expect(solvesWithNakedSingles(givens)).toBe(true);
		expect(solvesWithNakedSingles(new Uint8Array(81))).toBe(false);
		expect(solvesWithNakedSingles(bad)).toBe(false);
		expect(givens).toEqual(source);

		for (let seed = 0; seed < 64; seed++) {
			const board = generateSolvedBoard(seed);
			expect(countSolutions(board)).toBe(1);
			expect(board.every((value) => value >= 1 && value <= 9)).toBe(true);
		}
	});

	it('matches the independent solver across a corpus of symmetric and singles puzzles', () => {
		for (let index = 0; index < 100; index++) {
			const requireSinglesSolvable = index % 2 === 0;
			const options = { ...base, minClues: 27, maxClues: 36, requireSinglesSolvable };
			const result = generatePuzzle(options, jobSeed(12, index));
			expect(referenceSolutions(result.puzzle)).toEqual([Array.from(result.solution)]);
			expect(result.puzzle.filter(Boolean)).toHaveLength(result.clueCount);
			expect(result.clueCount).toBeGreaterThanOrEqual(options.minClues);
			expect(result.clueCount).toBeLessThanOrEqual(options.maxClues);
			expect(
				result.puzzle.every((value, cell) => Boolean(value) === Boolean(result.puzzle[80 - cell]))
			).toBe(true);
			if (requireSinglesSolvable) {
				// Each step of this independent verifier searches for a single
				// legal digit using ordinary digit comparisons.
				const board = Array.from(result.puzzle);
				let madeMove = true;
				while (madeMove) {
					madeMove = false;
					for (let cell = 0; cell < 81; cell++) {
						if (board[cell]) continue;
						const row = Math.floor(cell / 9);
						const col = cell % 9;
						const allowed = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
						for (let other = 0; other < 81; other++) {
							const otherRow = Math.floor(other / 9);
							const otherCol = other % 9;
							if (
								row === otherRow ||
								col === otherCol ||
								(Math.floor(row / 3) === Math.floor(otherRow / 3) &&
									Math.floor(col / 3) === Math.floor(otherCol / 3))
							)
								allowed.delete(board[other]);
						}
						if (allowed.size === 1) {
							board[cell] = [...allowed][0];
							madeMove = true;
						}
					}
				}
				expect(board).toEqual(Array.from(result.solution));
			}
		}
	});

	it('grades fixed puzzles by solving technique, including equally dense puzzles on different tiers', () => {
		const examples: Record<string, string> = {
			Beginner: '000400700000095423743008600004350071106900004070002000805600007090074060400020530',
			Easy: '001020046800000091045000720004000050050080000682950407519002070073009200200504010',
			Medium: '000065700000084690704001582000008031001400000000002400100000008390000000500040200',
			Hard: '060000000910068000400000070080100000105003700000900018040005007300004009000396082',
			Expert: '900100000000608004800002100087000300301000007200306010720003005008000000039000082'
		};
		for (const [level, puzzle] of Object.entries(examples)) {
			const board = Uint8Array.from(puzzle, Number);
			expect(rateDifficulty(board)).toBe(level);
			expect(referenceSolutions(board)).toHaveLength(1);
		}
		expect(rateDifficulty(new Uint8Array(81))).toBeUndefined();
		expect(rateDifficulty(givens)).toBe('Beginner');
	});

	it('keeps rotational symmetry at adjacent exact clue targets', () => {
		for (const clueCount of [30, 31]) {
			const result = generatePuzzle({ ...base, minClues: clueCount, maxClues: clueCount }, 34);
			expect(result.puzzle.filter(Boolean)).toHaveLength(clueCount);
			expect(Boolean(result.puzzle[40])).toBe(clueCount % 2 === 1);
			expect(
				result.puzzle.every((value, cell) => Boolean(value) === Boolean(result.puzzle[80 - cell]))
			).toBe(true);
		}
	});

	it.each([
		['Beginner', 40],
		['Easy', 34],
		['Medium', 30]
	] as const)('generates repeatable %s puzzles at exact clue counts', (difficulty, even) => {
		for (const symmetry of ['none', 'rotational'] as const) {
			for (const clueCount of [even, even + 1]) {
				const options = {
					...base,
					difficulty,
					symmetry,
					minClues: clueCount,
					maxClues: clueCount,
					maxAttemptsPerPuzzle: 6000
				};
				const result = generatePuzzle(options, 34);
				expect(generatePuzzle(options, 34)).toEqual(result);
				expect(result.puzzle.filter(Boolean)).toHaveLength(clueCount);
				expect(rateDifficulty(result.puzzle)).toBe(difficulty);
				expect(referenceSolutions(result.puzzle)).toEqual([Array.from(result.solution)]);
				if (symmetry === 'rotational') {
					expect(Boolean(result.puzzle[40])).toBe(clueCount % 2 === 1);
					expect(
						result.puzzle.every(
							(value, cell) => Boolean(value) === Boolean(result.puzzle[80 - cell])
						)
					).toBe(true);
				}
			}
		}
	});

	it('preserves the seeded Medium puzzle when narrow-range attempts are split', () => {
		const options = {
			...base,
			difficulty: 'Medium',
			minClues: 24,
			maxClues: 26,
			maxAttemptsPerPuzzle: 6000
		} as const;
		const start = 321;
		const whole = generatePuzzle(options, start);
		expect(whole.clueCount).toBeGreaterThanOrEqual(24);
		expect(whole.clueCount).toBeLessThanOrEqual(26);
		expect(rateDifficulty(whole.puzzle)).toBe('Medium');
		expect(referenceSolutions(whole.puzzle)).toEqual([Array.from(whole.solution)]);
		let result = generateAttempt(options, start);
		expect(typeof result).toBe('number');
		for (
			let attempt = 1;
			typeof result === 'number' && attempt < options.maxAttemptsPerPuzzle;
			attempt++
		) {
			result = generateAttempt(options, result);
		}
		expect(result).toEqual(whole);
	});

	it('preserves the seeded Hard board when attempts are split for local cancellation', () => {
		const options = {
			...base,
			...DIFFICULTIES.Hard,
			difficulty: 'Hard',
			symmetry: 'none',
			maxAttemptsPerPuzzle: 6000
		} as const;
		const start = jobSeed(321, 0);
		const whole = generatePuzzle(options, start);
		expect(whole.puzzle.join('')).toBe(
			'080060020700500034035900600108307005000010700350000001000000000020000908004002000'
		);
		expect(whole.solution.join('')).toBe(
			'481763529769521834235948617148397265692415783357286491873659142526134978914872356'
		);
		let result = generateAttempt(options, start);
		expect(typeof result).toBe('number');
		for (
			let attempt = 1;
			typeof result === 'number' && attempt < options.maxAttemptsPerPuzzle;
			attempt++
		) {
			result = generateAttempt(options, result);
		}
		expect(result).toEqual(whole);
	});

	it('filters generated boards to each requested tier', () => {
		for (const difficulty of DIFFICULTY_LEVELS) {
			for (let seed = 0; seed < 6; seed++) {
				const result = generatePuzzle(
					{
						...base,
						...DIFFICULTIES[difficulty],
						difficulty,
						symmetry: 'none',
						maxAttemptsPerPuzzle: 6000
					},
					jobSeed(321, seed)
				);
				expect(rateDifficulty(result.puzzle)).toBe(difficulty);
				expect(referenceSolutions(result.puzzle)).toEqual([Array.from(result.solution)]);
			}
		}
	});

	it('preserves uniqueness, tier, symmetry, and clue bounds for logical-walk difficulties', () => {
		for (const difficulty of ['Beginner', 'Easy', 'Medium'] as const) {
			for (const symmetry of ['none', 'rotational'] as const) {
				for (let seed = 0; seed < 12; seed++) {
					const options = {
						...base,
						...DIFFICULTIES[difficulty],
						difficulty,
						symmetry,
						requireSinglesSolvable: difficulty === 'Beginner',
						maxAttemptsPerPuzzle: 6000
					};
					const result = generatePuzzle(options, jobSeed(777, seed));
					expect(result.clueCount).toBeGreaterThanOrEqual(options.minClues);
					expect(result.clueCount).toBeLessThanOrEqual(options.maxClues);
					expect(result.puzzle.filter(Boolean)).toHaveLength(result.clueCount);
					if (symmetry === 'rotational') {
						expect(
							result.puzzle.every(
								(value, cell) => Boolean(value) === Boolean(result.puzzle[80 - cell])
							)
						).toBe(true);
					}
					expect(rateDifficulty(result.puzzle)).toBe(difficulty);
					expect(referenceSolutions(result.puzzle)).toEqual([Array.from(result.solution)]);
				}
			}
		}
	});
});
