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
}

export type LastfmRequester = <T>(
	method: LastfmMethod,
	params: LastfmParams,
	signal?: AbortSignal,
) => Promise<T>;

export function createLastfmRequester({
	endpoint = '/api/lastfm',
	minIntervalMs = 250,
}: LastfmRequesterOptions = {}): LastfmRequester {
	const throttle = createThrottle(minIntervalMs);

	return function request<T>(
		method: LastfmMethod,
		params: LastfmParams,
		signal?: AbortSignal,
	): Promise<T> {
		const url = buildUrl(endpoint, method, params);

		return (
			throttle()
				// 1. Wait for our turn, then call the proxy.
				.then(() => {
					signal?.throwIfAborted();
					return fetch(url, {
						signal,
						headers: { Accept: 'application/json' },
					});
				})
				// 2. fetch only rejects when there is no response at all.
				.catch((cause: unknown) => {
					if (signal?.aborted) throw cause;
					throw new LastfmError('network', 'Could not reach Last.fm', {
						cause,
					});
				})
				// 3. Read the body as JSON (null if it is not JSON, e.g. an HTML page).
				.then((response) =>
					response
						.json()
						.catch(() => null)
						.then((body: unknown) => checkResponse<T>(response, body)),
				)
		);
	};
}

function buildUrl(
	endpoint: string,
	method: LastfmMethod,
	params: LastfmParams,
): string {
	const search = new URLSearchParams({ method });
	for (const [key, value] of Object.entries(params)) {
		if (value !== undefined) search.set(key, String(value));
	}
	return `${endpoint}?${search}`;
}

/** Returns the body, or throws a typed LastfmError. */
function checkResponse<T>(response: Response, body: unknown): T {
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
}

/** Shared instance: one throttle for the whole app. */
export const requestLastfm = createLastfmRequester();
