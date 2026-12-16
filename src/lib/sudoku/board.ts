export const SIZE = 81;

export function isSolvedBoard(board: Uint8Array): boolean {
	if (board.length !== SIZE) return false;
	const units = new Uint16Array(27);
	for (let index = 0; index < SIZE; index++) {
		const digit = board[index];
		if (digit < 1 || digit > 9) return false;
		const bit = 1 << (digit - 1);
		const row = Math.floor(index / 9);
		const col = index % 9;
		const box = 18 + Math.floor(row / 3) * 3 + Math.floor(col / 3);
		if ((units[row] | units[9 + col] | units[box]) & bit) return false;
		units[row] |= bit;
		units[9 + col] |= bit;
		units[box] |= bit;
	}
	return true;
}
