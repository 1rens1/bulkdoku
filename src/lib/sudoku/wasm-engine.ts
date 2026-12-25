import { DiagnosticError } from '../diagnostic-error';
import { SIZE } from './board';
import binaryUrl from './wasm/engine.wasm?url&inline';

interface EngineExports extends WebAssembly.Exports {
	memory: WebAssembly.Memory;
	input_ptr(): number;
	solution_ptr(): number;
	count_solutions(limit: number): number;
	rate(ceiling: number): number;
	solved_board(seed: number): void;
	rng_state(): number;
	generate(
		seed: number,
		attempts: number,
		minClues: number,
		maxClues: number,
		flags: number,
		difficulty: number
	): number;
}

function initializeEngine() {
	try {
		const binary = atob(binaryUrl.slice(binaryUrl.indexOf(',') + 1));
		const bytes = Uint8Array.from(binary, (symbol) => symbol.charCodeAt(0));
		const instance = new WebAssembly.Instance(new WebAssembly.Module(bytes));
		const exports = instance.exports as EngineExports;
		const { buffer } = exports.memory;
		return {
			exports,
			puzzle: new Uint8Array(buffer, exports.input_ptr(), SIZE),
			solution: new Uint8Array(buffer, exports.solution_ptr(), SIZE)
		};
	} catch (cause) {
		throw new DiagnosticError(
			'wasm_init_failed',
			'Could not initialize the Sudoku engine. Check that WebAssembly is allowed.',
			{
				cause
			}
		);
	}
}

let engine: ReturnType<typeof initializeEngine> | undefined;

// One instance per worker or main thread. The views are scratch space for
// synchronous calls. Callers copy results before issuing the next request.
export function getEngine() {
	return (engine ??= initializeEngine());
}
