import { dev } from '$app/env';

const dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN;

export type PrivacyChoices = { errors: boolean };
const storageKey = 'bulkdoku:telemetry:v2';
export const telemetryAvailable = !dev && Boolean(dsn);
export const defaultPrivacyChoices: PrivacyChoices = { errors: true };
let choices: PrivacyChoices = { errors: true };
let loading: Promise<typeof import('@sentry/browser')> | undefined;

export function readPrivacyChoices(): PrivacyChoices | undefined {
	try {
		const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
		if (typeof value?.errors === 'boolean') return { errors: value.errors };
	} catch {
		// Storage can be unavailable in private or restricted contexts.
	}
}

export function applyPrivacyChoices(value: PrivacyChoices, save = false) {
	choices = { ...value };
	if (save) {
		try {
			localStorage.setItem(storageKey, JSON.stringify(choices));
		} catch {
			// The preference still applies for this page.
		}
	}
}

function sdk() {
	return (loading ??= import('@sentry/browser').then((sentry) => {
		sentry.init({
			dsn,
			release: __COMMIT_HASH__,
			defaultIntegrations: false,
			sendClientReports: false,
			beforeSend: (event) =>
				choices.errors
					? {
							event_id: event.event_id,
							timestamp: event.timestamp,
							release: event.release,
							platform: 'javascript',
							message: event.message,
							level: 'error'
						}
					: null,
		});
		return sentry;
	}));
}

export function reportFailure(operation: 'generation' | 'export' | 'restore' | 'save' | 'browser') {
	if (!telemetryAvailable || !choices.errors) return;
	void sdk()
		.then((sentry) => {
			if (choices.errors) sentry.captureMessage(`Bulkdoku failure: ${operation}`, 'error');
		})
		.catch(() => {});
}
