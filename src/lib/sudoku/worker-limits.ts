export const MAX_WORKER_COUNT = 32;

export function getWorkerLimits(cores = globalThis.navigator?.hardwareConcurrency || 2) {
	return {
		auto: Math.min(12, Math.max(1, cores - 1)),
		manual: Math.min(MAX_WORKER_COUNT, cores)
	};
}
