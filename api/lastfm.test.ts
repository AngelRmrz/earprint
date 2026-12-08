import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	cacheControlFor,
	handleLastfmRequest,
	validateQuery,
} from './lastfm.ts';

const env = { LASTFM_API_KEY: 'test-key', LASTFM_USER_AGENT: 'earprint-test' };
const NOW = 1_800_000_000;

function url(query: string) {
	return new URL(`http://localhost/api/lastfm?${query}`);
}

describe('validateQuery', () => {
	it('accepts whitelisted methods case-insensitively', () => {
		const result = validateQuery(
			url('method=user.getTopArtists&user=sample_user&period=7day')
				.searchParams,
		);
		expect(result).toMatchObject({ ok: true, method: 'user.gettopartists' });
	});

	it.each([
		['method=track.scrobble&user=abc', 'Unsupported method'],
		[
			'method=user.getinfo&user=abc&api_key=evil',
			'Unsupported parameter: api_key',
		],
		['method=user.getinfo&user=abc&sk=session', 'Unsupported parameter: sk'],
		[
			'method=user.gettopartists&user=abc&period=forever',
			'Invalid value for period',
		],
		[
			'method=user.getrecenttracks&user=abc&limit=5000',
			'Invalid value for limit',
		],
		['method=user.getrecenttracks&user=abc&from=-1', 'Invalid value for from'],
		['method=user.getinfo&user=a%20b', 'Invalid value for user'],
		['method=user.getinfo', 'Missing user'],
	])('rejects %s', (query, message) => {
		expect(validateQuery(url(query).searchParams)).toEqual({
			ok: false,
			message,
		});
	});
});

describe('cacheControlFor', () => {
	const p = (q: string) => new URLSearchParams(q);

	it('caches closed recent-track ranges for a day', () => {
		expect(
			cacheControlFor('user.getrecenttracks', p(`to=${NOW - 7200}`), NOW),
		).toContain('s-maxage=86400');
	});

	it('caches open recent-track ranges briefly', () => {
		expect(cacheControlFor('user.getrecenttracks', p(`to=${NOW}`), NOW)).toBe(
			'public, s-maxage=60',
		);
		expect(cacheControlFor('user.getrecenttracks', p(''), NOW)).toBe(
			'public, s-maxage=60',
		);
	});

	it('caches top lists for an hour', () => {
		expect(cacheControlFor('user.gettopartists', p(''), NOW)).toContain(
			's-maxage=3600',
		);
	});
});

/** Replaces the global fetch for one test. */
function stubFetch(fakeFetch: typeof fetch) {
	const mock = vi.fn<typeof fetch>(fakeFetch);
	vi.stubGlobal('fetch', mock);
	return mock;
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('handleLastfmRequest', () => {
	it('adds the API key, format and User-Agent upstream', async () => {
		const fetchMock = stubFetch(() =>
			Promise.resolve(
				new Response(JSON.stringify({ topartists: {} }), { status: 200 }),
			),
		);
		const res = await handleLastfmRequest(
			url('method=user.gettopartists&user=sample_user&period=7day'),
			env,
			NOW,
		);

		expect(res.status).toBe(200);
		expect(res.headers.get('Cache-Control')).toContain('s-maxage=3600');
		const [upstream, init] = fetchMock.mock.calls[0] ?? [];
		const u = new URL(String(upstream));
		expect(u.origin + u.pathname).toBe('https://ws.audioscrobbler.com/2.0/');
		expect(u.searchParams.get('api_key')).toBe('test-key');
		expect(u.searchParams.get('format')).toBe('json');
		expect(u.searchParams.get('user')).toBe('sample_user');
		expect(new Headers(init?.headers).get('User-Agent')).toBe('earprint-test');
	});

	it('passes Last.fm errors through without caching', async () => {
		stubFetch(() =>
			Promise.resolve(
				new Response(JSON.stringify({ error: 6, message: 'User not found' }), {
					status: 404,
				}),
			),
		);
		const res = await handleLastfmRequest(
			url('method=user.getinfo&user=nobody'),
			env,
			NOW,
		);
		expect(res.status).toBe(404);
		expect(res.headers.get('Cache-Control')).toBe('no-store');
		expect(await res.json()).toEqual({ error: 6, message: 'User not found' });
	});

	it('returns 502 when Last.fm is unreachable', async () => {
		stubFetch(() => Promise.reject(new Error('ECONNRESET')));
		const res = await handleLastfmRequest(
			url('method=user.getinfo&user=abc'),
			env,
			NOW,
		);
		expect(res.status).toBe(502);
	});

	it('returns 502 when Last.fm sends something that is not JSON', async () => {
		stubFetch(() =>
			Promise.resolve(new Response('<html>oops</html>', { status: 200 })),
		);
		const res = await handleLastfmRequest(
			url('method=user.getinfo&user=abc'),
			env,
			NOW,
		);
		expect(res.status).toBe(502);
		expect(res.headers.get('Cache-Control')).toBe('no-store');
	});

	it('rejects invalid requests before calling Last.fm', async () => {
		const fetchMock = stubFetch(() => Promise.reject(new Error('unused')));
		const res = await handleLastfmRequest(
			url('method=auth.getSession&token=x'),
			env,
			NOW,
		);
		expect(res.status).toBe(400);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('fails clearly when the API key is not configured', async () => {
		const fetchMock = stubFetch(() => Promise.reject(new Error('unused')));
		const res = await handleLastfmRequest(
			url('method=user.getinfo&user=abc'),
			{},
			NOW,
		);
		expect(res.status).toBe(500);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
