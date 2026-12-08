import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLastfmRequester } from './client';
import { LastfmError, errorFromResponse, kindFromCode } from './errors';

function jsonResponse(status: number, body: unknown): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});
}

/** Replaces the global fetch with `fakeFetch` and returns a requester. */
function requester(fakeFetch: typeof fetch) {
	vi.stubGlobal('fetch', fakeFetch);
	return createLastfmRequester({ minIntervalMs: 0 });
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('createLastfmRequester', () => {
	it('calls the proxy with method and defined params only', async () => {
		const transport = vi.fn<typeof fetch>(async () =>
			jsonResponse(200, { ok: 1 }),
		);
		const request = requester(transport);

		await expect(
			request('user.getTopArtists', {
				user: 'sample_user',
				period: '7day',
				page: undefined,
			}),
		).resolves.toEqual({ ok: 1 });

		const url = String(transport.mock.calls[0]?.[0]);
		expect(url).toBe(
			'/api/lastfm?method=user.getTopArtists&user=sample_user&period=7day',
		);
	});

	it('maps Last.fm error bodies to typed errors', async () => {
		const request = requester(async () =>
			jsonResponse(404, { error: 6, message: 'User not found' }),
		);
		const error = await request('user.getInfo', { user: 'nobody' }).catch(
			(e: unknown) => e,
		);
		expect(error).toBeInstanceOf(LastfmError);
		expect(error).toMatchObject({
			kind: 'user-not-found',
			code: 6,
			status: 404,
		});
	});

	it('treats an error body with HTTP 200 as an error', async () => {
		const request = requester(async () =>
			jsonResponse(200, { error: 29, message: 'Rate limit exceeded' }),
		);
		await expect(request('user.getInfo', { user: 'x1' })).rejects.toMatchObject(
			{
				kind: 'rate-limited',
				retryable: true,
			},
		);
	});

	it('wraps transport failures as network errors', async () => {
		const request = requester(async () => {
			throw new TypeError('Failed to fetch');
		});
		await expect(request('user.getInfo', { user: 'x1' })).rejects.toMatchObject(
			{
				kind: 'network',
			},
		);
	});

	it('treats a non-JSON 502 as unavailable', async () => {
		const request = requester(
			async () => new Response('<html>Bad gateway</html>', { status: 502 }),
		);
		await expect(request('user.getInfo', { user: 'x1' })).rejects.toMatchObject(
			{
				kind: 'unavailable',
				status: 502,
			},
		);
	});

	it('does not wrap aborts', async () => {
		const controller = new AbortController();
		controller.abort();
		const request = requester(async () => jsonResponse(200, {}));
		await expect(
			request('user.getInfo', { user: 'x1' }, controller.signal),
		).rejects.not.toBeInstanceOf(LastfmError);
	});
});

describe('errors', () => {
	it('maps known codes', () => {
		expect(kindFromCode(6)).toBe('user-not-found');
		expect(kindFromCode(17)).toBe('private');
		expect(kindFromCode(29)).toBe('rate-limited');
		expect(kindFromCode(11)).toBe('unavailable');
		expect(kindFromCode(10)).toBe('invalid-request');
	});

	it('only retries transient errors', () => {
		expect(errorFromResponse(503, null).retryable).toBe(true);
		expect(errorFromResponse(429, null).retryable).toBe(true);
		expect(errorFromResponse(400, { error: 6, message: 'x' }).retryable).toBe(
			false,
		);
		expect(errorFromResponse(403, { error: 17, message: 'x' }).retryable).toBe(
			false,
		);
	});
});
