/**
 * LIVE test: the real proxy handler against the real Last.fm API.
 * Run with `npm run test:live`. Excluded from `npm test`.
 */
import { describe, expect, it } from 'vitest';
import { handleLastfmRequest } from './lastfm.ts';

const env = {
	LASTFM_API_KEY: process.env.LASTFM_API_KEY,
	LASTFM_USER_AGENT: 'earprint/0.1 (live test)',
};
const user = process.env.LASTFM_TEST_USER ?? '';

const call = (query: string) =>
	handleLastfmRequest(new URL(`http://localhost/api/lastfm?${query}`), env);

describe('proxy live', () => {
	it('serves a top list with edge-cache headers', () => {
		return call(`method=user.getTopArtists&user=${user}&period=1month&limit=3`)
			.then((res) => {
				expect(res.status).toBe(200);
				expect(res.headers.get('Cache-Control')).toContain('s-maxage=3600');
				return res.json();
			})
			.then((body) => {
				expect(body).toHaveProperty('topartists.@attr.user');
			});
	});

	it('passes "user not found" through as 404, uncached', () => {
		return call('method=user.getInfo&user=zz-earprint-no-such-user').then(
			(res) => {
				expect(res.status).toBe(404);
				expect(res.headers.get('Cache-Control')).toBe('no-store');
			},
		);
	});
});
