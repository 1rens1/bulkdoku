export const UINT32_SIZE = 0x100000000;

// Use a fixed index for each job and an independent stream for duplicate retries.
export function jobSeed(root: number, index: number, retry = 0): number {
	let value = root ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(retry, 0x85ebca77);
	value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
	value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
	return (value ^ (value >>> 16)) >>> 0;
}
