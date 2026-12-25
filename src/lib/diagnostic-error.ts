export class DiagnosticError extends Error {
	constructor(
		readonly code: 'canvas_unavailable' | 'png_encoding_failed' | 'wasm_init_failed',
		message: string,
		options?: ErrorOptions
	) {
		super(message, options);
	}
}
