import { LastfmError, errorFromResponse, isErrorBody } from './errors';
import { createThrottle } from './throttle';

/**
 * The only place in the app that performs HTTP requests to Last.fm.
 * Requests go through our own proxy (`/api/lastfm`), which adds the API key
 * server-side and caches responses at the edge. Components never call this
 * directly: they use the TanStack Query hooks in ./queries.
 */

export type LastfmMethod =
	| 'user.getInfo'
	| 'user.getTopArtists'
	| 'user.getTopTracks'
	| 'user.getTopAlbums'
	| 'user.getRecentTracks';

export type LastfmParams = Record<string, string | number | undefined>;

export interface LastfmRequesterOptions {
	/** Proxy endpoint. Defaults to the same-origin serverless function. */
	endpoint?: string;
	/** Minimum spacing between requests, in ms. */
	minIntervalMs?: number;
	/** Injected for tests. */
	transport?: typeof fetch;
}

export type LastfmRequester = <T>(
	method: LastfmMethod,
	params: LastfmParams,
	signal?: AbortSignal,
) => Promise<T>;

export function createLastfmRequester({
	endpoint = '/api/lastfm',
	minIntervalMs = 250,
	transport = (...args) => fetch(...args),
}: LastfmRequesterOptions = {}): LastfmRequester {
	const throttle = createThrottle(minIntervalMs);

	return async function request<T>(
		method: LastfmMethod,
		params: LastfmParams,
		signal?: AbortSignal,
	): Promise<T> {
		const search = new URLSearchParams({ method });
		for (const [key, value] of Object.entries(params)) {
			if (value !== undefined) search.set(key, String(value));
		}

		await throttle();
		signal?.throwIfAborted();

		let response: Response;
		try {
			response = await transport(`${endpoint}?${search}`, {
				signal,
				headers: { Accept: 'application/json' },
			});
		} catch (cause) {
			if (signal?.aborted) throw cause;
			throw new LastfmError('network', 'Could not reach Last.fm', { cause });
		}

		let body: unknown = null;
		try {
			body = await response.json();
		} catch {
			// Non-JSON body (e.g. an HTML error page); handled below.
		}

		// Last.fm sometimes reports errors with HTTP 200, so check the body too.
		if (!response.ok || isErrorBody(body)) {
			throw errorFromResponse(response.status, body);
		}
		if (body === null) {
			throw new LastfmError('unavailable', 'Empty or invalid response', {
				status: response.status,
			});
		}
		return body as T;
	};
}

/** Shared instance: one throttle for the whole app. */
export const requestLastfm = createLastfmRequester();
