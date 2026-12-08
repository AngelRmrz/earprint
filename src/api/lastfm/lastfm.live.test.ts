/**
 * LIVE test: hits the real Last.fm API with the owner's account.
 * Run with `npm run test:live` (needs LASTFM_API_KEY and LASTFM_TEST_USER in
 * .env.local). Excluded from `npm test`.
 *
 * The global fetch is replaced by a minimal stand-in for our proxy, which adds
 * the API key and forwards to Last.fm. The proxy itself is covered by
 * api/lastfm.live.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createLastfmRequester } from './client';
import { LastfmError } from './errors';
import { createLastfmMethods } from './methods';

const apiKey: string = import.meta.env.LASTFM_API_KEY ?? '';
const user: string = import.meta.env.LASTFM_TEST_USER ?? '';
const realFetch = globalThis.fetch;

const lastfm = createLastfmMethods(createLastfmRequester());

beforeAll(() => {
	if (!apiKey || !user) {
		throw new Error('Set LASTFM_API_KEY and LASTFM_TEST_USER in .env.local');
	}
	vi.stubGlobal('fetch', (input: string | URL, init?: RequestInit) => {
		const url = new URL(String(input), 'http://localhost');
		const upstream = new URL('https://ws.audioscrobbler.com/2.0/');
		upstream.search = url.search;
		upstream.searchParams.set('api_key', apiKey);
		upstream.searchParams.set('format', 'json');
		return realFetch(upstream, {
			...init,
			headers: { 'User-Agent': 'earprint/0.1 (live test)' },
		});
	});
});

afterAll(() => {
	vi.unstubAllGlobals();
});

const isSortedDesc = (values: number[]) =>
	values.every((v, i) => i === 0 || values[i - 1]! >= v);

describe(`Last.fm live (${user})`, () => {
	it('loads the listener profile', () => {
		return lastfm.getUserInfo(user).then((profile) => {
			expect(profile.username.toLowerCase()).toBe(user.toLowerCase());
			// A brand-new account has 0 plays; that is the "no data yet" case.
			expect(profile.playcount).toBeGreaterThanOrEqual(0);
			expect(profile.registeredAt).toBeGreaterThan(Date.UTC(2002, 0, 1));
			expect(profile.registeredAt).toBeLessThan(Date.now());
			console.info('profile', {
				playcount: profile.playcount,
				registered: new Date(profile.registeredAt).toISOString().slice(0, 10),
				hasImage: profile.imageUrl !== null,
			});
		});
	});

	it.each(['7day', '1month', 'overall'] as const)(
		'loads top artists, tracks and albums for %s',
		(period) => {
			const params = { user, period, limit: 10 };
			return Promise.all([
				lastfm.getTopArtists(params),
				lastfm.getTopTracks(params),
				lastfm.getTopAlbums(params),
			]).then(([artists, tracks, albums]) => {
				for (const list of [artists, tracks, albums]) {
					expect(list.items.length).toBeLessThanOrEqual(10);
					expect(list.total).toBeGreaterThanOrEqual(list.items.length);
					expect(list.items.map((i) => i.rank)).toEqual(
						list.items.map((_, i) => i + 1),
					);
					expect(isSortedDesc(list.items.map((i) => i.playcount))).toBe(true);
				}
				const withImage = (items: { imageUrl: string | null }[]) =>
					items.filter((i) => i.imageUrl !== null).length;
				console.info(period, {
					artists: `${artists.items.length}/${artists.total} (img ${withImage(artists.items)})`,
					tracks: `${tracks.items.length}/${tracks.total} (img ${withImage(tracks.items)})`,
					albums: `${albums.items.length}/${albums.total} (img ${withImage(albums.items)})`,
				});
			});
		},
	);

	it('loads a page of plays for the last 30 days', () => {
		const to = Math.floor(Date.now() / 1000);
		const from = to - 30 * 24 * 3600;
		return lastfm
			.getRecentTracksPage({ user, from, to, page: 1 })
			.then((page) => {
				expect(page.page).toBe(1);
				expect(page.events.length).toBeLessThanOrEqual(200);
				for (const e of page.events) {
					expect(e.source).toBe('lastfm');
					expect(e.track).not.toBe('');
					expect(e.artist).not.toBe('');
					expect(e.playedAt).toBeGreaterThanOrEqual(from * 1000);
					expect(e.playedAt).toBeLessThanOrEqual(to * 1000);
				}
				expect(isSortedDesc(page.events.map((e) => e.playedAt))).toBe(true);
				console.info('last 30 days', {
					total: page.total,
					totalPages: page.totalPages,
					firstPage: page.events.length,
					withoutAlbum: page.events.filter((e) => e.album === null).length,
				});
			});
	});

	it('returns empty lists, not errors, when the account has no plays', () => {
		return lastfm.getUserInfo(user).then((profile) => {
			if (profile.playcount > 0) return; // only meaningful for empty accounts
			return Promise.all([
				lastfm.getTopArtists({ user, period: 'overall' }),
				lastfm.getRecentTracksPage({
					user,
					from: 0,
					to: Math.floor(Date.now() / 1000),
					page: 1,
				}),
			]).then(([artists, page]) => {
				expect(artists).toEqual({ items: [], total: 0 });
				expect(page).toEqual({ events: [], page: 1, totalPages: 0, total: 0 });
			});
		});
	});

	it('reports a missing user as user-not-found', () => {
		return lastfm
			.getUserInfo('zz-earprint-no-such-user')
			.then(
				() => {
					throw new Error('expected an error');
				},
				(error: unknown) => error,
			)
			.then((error) => {
				expect(error).toBeInstanceOf(LastfmError);
				expect(error).toMatchObject({ kind: 'user-not-found', code: 6 });
			});
	});
});
