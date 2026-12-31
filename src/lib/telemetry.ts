import type { ErrorEvent as SentryErrorEvent, StackFrame } from '@sentry/browser';
import { dev } from '$app/env';
import { DiagnosticError } from './diagnostic-error';
import { GenerationExhaustedError, WorkerFailureError } from './sudoku/types';

const dsn = (dev ? import.meta.env.VITE_SENTRY_DEV_DSN : import.meta.env.VITE_SENTRY_DSN)?.trim();
const environment = dev
	? 'development'
	: import.meta.env.VITE_SENTRY_ENVIRONMENT?.trim() || 'production';

export type PrivacyChoices = { errors: boolean };
export const privacyStorageKey = dev
	? 'bulkdoku:telemetry:v2:development'
	: 'bulkdoku:telemetry:v2';
export const telemetryAvailable =
	Boolean(dsn) || (dev && import.meta.env.VITE_PRIVACY_PREVIEW === 'true');
export const defaultPrivacyChoices: PrivacyChoices = { errors: true };
let choices: PrivacyChoices = { errors: true };
let privacyRevision = 0;
let initialized = false;
let loading: Promise<typeof import('@sentry/browser')> | undefined;
const reported = new Set<string>();
const approvedReports = new WeakMap<object, { event: SentryErrorEvent; revision: number }>();
const maxReportsPerPage = 20;

const operations = {
	prepare_artwork: 'generation',
	plan_layout: 'generation',
	load_generator: 'generation',
	generate_puzzles: 'generation',
	build_book: 'generation',
	assemble_pdf: 'generation',
	finish_generation: 'generation',
	prepare_export: 'export',
	render_export: 'export',
	package_export: 'export',
	start_download: 'export',
	read_document: 'restore',
	write_document: 'save',
	window_error: 'browser',
	unhandled_rejection: 'browser'
} as const;

export type FailureStep = keyof typeof operations;
type ExportFormat = 'pdf' | 'svg' | 'png';

export function readPrivacyChoices(): PrivacyChoices | undefined {
	try {
		const value: unknown = JSON.parse(localStorage.getItem(privacyStorageKey) ?? 'null');
		if (
			value &&
			typeof value === 'object' &&
			'errors' in value &&
			typeof value.errors === 'boolean'
		)
			return { errors: value.errors };
	} catch {
		// Storage can be unavailable in private or restricted contexts.
	}
}

export function applyPrivacyChoices(value: PrivacyChoices, save = false) {
	if (choices.errors !== value.errors) privacyRevision++;
	choices = { ...value };
	if (save) {
		try {
			localStorage.setItem(privacyStorageKey, JSON.stringify(choices));
		} catch {
			// The preference still applies for this page.
		}
	}
}

function reasonFor(step: FailureStep, error: unknown) {
	if (error instanceof DiagnosticError) return error.code;
	if (error instanceof GenerationExhaustedError) return 'generation_exhausted';
	if (error instanceof WorkerFailureError) return 'worker_failed';
	if ((step === 'read_document' || step === 'write_document') && error instanceof DOMException) {
		switch (error.name) {
			case 'QuotaExceededError':
				return 'storage_quota_exceeded';
			case 'SecurityError':
				return 'storage_blocked';
			case 'InvalidStateError':
				return 'storage_invalid_state';
		}
	}
	return 'unknown';
}

function appFrames(error: unknown, parseStack: (stack: string) => StackFrame[]) {
	if (dev || !(error instanceof Error) || typeof error.stack !== 'string') return [];
	const frames: StackFrame[] = [];
	for (const { filename, lineno, colno } of parseStack(error.stack).reverse()) {
		if (!filename?.startsWith(location.origin + '/') || !lineno) continue;
		const path = filename.slice(location.origin.length);

		// Keep only loaded files under SvelteKit's generated asset paths.
		const asset =
			/^\/_app\/immutable\/(?:chunks\/[\w-]{8}|nodes\/\d+\.[\w-]{8}|entry\/(?:app|start|payload)\.[\w-]{8})\.js$/.exec(
				path
			);
		if (!asset || !performance.getEntriesByName(filename, 'resource').length) continue;

		frames.unshift({ filename: `app://${asset[0]}`, lineno, colno, in_app: true });
		if (frames.length === 3) break;
	}
	return frames;
}

function init(sentry: typeof import('@sentry/browser')) {
	if (initialized) return;
	const pending = new Map<string, number>();
	sentry.init({
		dsn,
		environment,
		release: __COMMIT_HASH__,
		defaultIntegrations: false,
		dataCollection: { userInfo: false },
		sendClientReports: false,
		transportOptions: { fetchOptions: { referrerPolicy: 'no-referrer', credentials: 'omit' } },
		transport: (options) => {
			const transport = sentry.makeFetchTransport(options);
			return {
				...transport,
				send: (envelope) => {
					const [headers, items] = envelope;
					const id = 'event_id' in headers ? headers.event_id : undefined;
					if (typeof id !== 'string') return Promise.resolve({});
					const revision = pending.get(id);
					pending.delete(id);
					if (
						!choices.errors ||
						readPrivacyChoices()?.errors === false ||
						revision !== privacyRevision ||
						items.length !== 1 ||
						items[0][0].type !== 'event'
					)
						return Promise.resolve({});
					return transport.send(envelope);
				}
			};
		},
		beforeSend: (event, hint) => {
			const approved = approvedReports.get(hint.data as object);
			if (!event.event_id || !choices.errors || approved?.revision !== privacyRevision) return null;
			pending.set(event.event_id, approved.revision);
			return {
				...approved.event,
				event_id: event.event_id,
				timestamp: event.timestamp,
				release: __COMMIT_HASH__,
				environment,
				platform: 'javascript'
			};
		}
	});
	initialized = true;
}

export function reportFailure(step: FailureStep, error: unknown, format?: ExportFormat) {
	if (!import.meta.env.DEV && !import.meta.env.VITE_SENTRY_DSN) return;
	if (!dsn || !choices.errors || reported.size >= maxReportsPerPage) return;
	const revision = privacyRevision;
	loading ??= import('@sentry/browser').catch((error: unknown) => {
		loading = undefined;
		throw error;
	});
	void loading
		.then((sentry) => {
			if (!choices.errors || revision !== privacyRevision || reported.size >= maxReportsPerPage)
				return;
			const operation = operations[step];
			const reason = reasonFor(step, error);
			const frames = reason === 'unknown' ? appFrames(error, sentry.defaultStackParser) : [];
			const location = frames.at(-1);
			const fingerprint = [operation, step, reason];
			if (location)
				fingerprint.push(`${location.filename}:${location.lineno}:${location.colno ?? 0}`);
			const tags = {
				operation,
				step,
				reason,
				...(format ? { format } : {}),
				...(__DEPLOYMENT_BRANCH__ ? { branch: __DEPLOYMENT_BRANCH__ } : {})
			};
			const key = JSON.stringify([fingerprint, format]);
			if (reported.has(key)) return;

			const event: SentryErrorEvent = {
				type: undefined,
				message: `bulkdoku failure: ${step} (${reason})`,
				level: 'error',
				tags,
				fingerprint
			};
			if (frames.length)
				event.exception = {
					values: [{ type: 'bulkdokuError', value: step, stacktrace: { frames } }]
				};

			init(sentry);
			reported.add(key);
			// Use the original allowlisted fields, even if the SDK adds scope data.
			const report = {};
			approvedReports.set(report, { event, revision });
			sentry.captureEvent(event, { data: report });
		})
		.catch(() => {});
}
