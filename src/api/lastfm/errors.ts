/**
 * Typed Last.fm errors. The UI switches on `kind` to show a helpful message;
 * the query client uses `retryable` to decide whether to retry with backoff.
 *
 * Error codes: https://www.last.fm/api/errorcodes
 */

export type LastfmErrorKind =
	/** Error 6 on user.* methods: the username does not exist. */
	| 'user-not-found'
	/**
	 * Error 17 ("login required"). Believed to be what a private listening
	 * history returns; not yet verified against a real private profile.
	 */
	| 'private'
	/** Error 29: rate limit exceeded. */
	| 'rate-limited'
	/** Errors 8, 11, 16 or HTTP 5xx: temporary Last.fm/proxy failure. */
	| 'unavailable'
	/** Request never got a response (offline, DNS, CORS...). */
	| 'network'
	/** Anything else: bad parameters, invalid key, etc. Not retryable. */
	| 'invalid-request';

const RETRYABLE: ReadonlySet<LastfmErrorKind> = new Set([
	'rate-limited',
	'unavailable',
	'network',
]);

export class LastfmError extends Error {
	readonly kind: LastfmErrorKind;
	readonly code: number | null;
	readonly status: number | null;

	constructor(
		kind: LastfmErrorKind,
		message: string,
		options: {
			code?: number | null;
			status?: number | null;
			cause?: unknown;
		} = {},
	) {
		super(message, { cause: options.cause });
		this.name = 'LastfmError';
		this.kind = kind;
		this.code = options.code ?? null;
		this.status = options.status ?? null;
	}

	get retryable(): boolean {
		return RETRYABLE.has(this.kind);
	}
}

export function kindFromCode(code: number): LastfmErrorKind {
	switch (code) {
		case 6:
			return 'user-not-found';
		case 17:
			return 'private';
		case 29:
			return 'rate-limited';
		case 8:
		case 11:
		case 16:
			return 'unavailable';
		default:
			return 'invalid-request';
	}
}

/** Builds an error from an HTTP status and an optional parsed JSON body. */
export function errorFromResponse(status: number, body: unknown): LastfmError {
	if (isErrorBody(body)) {
		return new LastfmError(kindFromCode(body.error), body.message, {
			code: body.error,
			status,
		});
	}
	const kind: LastfmErrorKind =
		status === 429
			? 'rate-limited'
			: status >= 500
				? 'unavailable'
				: 'invalid-request';
	return new LastfmError(kind, `Unexpected response (HTTP ${status})`, {
		status,
	});
}

export function isErrorBody(
	body: unknown,
): body is { error: number; message: string } {
	return (
		typeof body === 'object' &&
		body !== null &&
		typeof (body as { error?: unknown }).error === 'number' &&
		typeof (body as { message?: unknown }).message === 'string'
	);
}

export function isRetryableError(error: unknown): boolean {
	return error instanceof LastfmError && error.retryable;
}
