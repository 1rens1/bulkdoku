export const MAX_WORKER_COUNT = 32;

export function getWorkerLimits(reportedCores = globalThis.navigator?.hardwareConcurrency) {
	const cores = reportedCores || 2;
	return {
		reportedCores: reportedCores || undefined,
		auto: Math.min(12, Math.max(1, cores - 1)),
		manual: Math.min(MAX_WORKER_COUNT, cores)
	};
}
