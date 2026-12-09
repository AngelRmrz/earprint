import type { LoaderFunctionArgs } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LastfmError, type LastfmErrorKind } from '../api/lastfm';
import type { TopAlbum } from '../sources/types';
import { createCoverFinder } from './covers';
import { errorMessage } from './errorMessages';
import {
	DEFAULT_PERIOD,
	isValidUsername,
	parseLegacySearch,
	periodFromSlug,
	periodLabel,
	recapPath,
} from './recapParams';
import { homeLoader, topLoader, userLoader } from './routeLoaders';

describe('recap paths', () => {
	it('builds readable paths', () => {
		expect(recapPath({ user: 'addvers1', period: '7day' })).toBe(
			'/u/addvers1/7-dias',
		);
		expect(recapPath({ user: 'RJ', period: 'overall' })).toBe('/u/RJ/siempre');
	});

	it('reads slugs and raw Last.fm periods', () => {
		expect(periodFromSlug('12-meses')).toBe('12month');
		expect(periodFromSlug('12-months')).toBe('12month');
		expect(periodFromSlug('12month')).toBe('12month');
		expect(periodFromSlug('forever')).toBeNull();
		expect(periodFromSlug(undefined)).toBeNull();
	});

	it('parses old ?user= links', () => {
		expect(parseLegacySearch('?user=abc&period=7day')).toEqual({
			user: 'abc',
			period: '7day',
		});
		expect(parseLegacySearch('?user=abc&period=forever')?.period).toBe(
			DEFAULT_PERIOD,
		);
		expect(parseLegacySearch('')).toBeNull();
		expect(parseLegacySearch('?user=%3Cscript%3E')).toBeNull();
	});

	it('validates usernames like the proxy', () => {
		expect(isValidUsername('RJ')).toBe(true);
		expect(isValidUsername('user_name-01')).toBe(true);
		expect(isValidUsername('x')).toBe(false);
		expect(isValidUsername('a'.repeat(33))).toBe(false);
		expect(isValidUsername(undefined)).toBe(false);
	});

	it('labels periods', () => {
		expect(periodLabel('overall')).toBe('Desde siempre');
	});
});

describe('route loaders', () => {
	const args = (url: string, params: Record<string, string> = {}) =>
		({
			request: new Request(`http://localhost${url}`),
			params,
		}) as unknown as LoaderFunctionArgs;

	/** Runs a loader and returns where it redirects (thrown or returned). */
	function redirectOf(run: () => unknown): string | null {
		try {
			const result = run();
			return result instanceof Response ? result.headers.get('Location') : null;
		} catch (thrown) {
			return thrown instanceof Response ? thrown.headers.get('Location') : null;
		}
	}

	it('redirects old home links to the new path', () => {
		expect(redirectOf(() => homeLoader(args('/?user=abc&period=7day')))).toBe(
			'/u/abc/7-dias',
		);
		expect(homeLoader(args('/'))).toBeNull();
	});

	it('sends /u/:user to the default period', () => {
		expect(redirectOf(() => userLoader(args('/u/abc', { user: 'abc' })))).toBe(
			'/u/abc/1-mes',
		);
	});

	it('returns params for a valid recap path', () => {
		expect(
			topLoader(args('/u/abc/7-dias', { user: 'abc', period: '7-dias' })),
		).toEqual({ user: 'abc', period: '7day' });
	});

	it('canonicalizes raw periods and fixes unknown ones', () => {
		const top = (period: string) =>
			redirectOf(() =>
				topLoader(args(`/u/abc/${period}`, { user: 'abc', period })),
			);
		expect(top('7day')).toBe('/u/abc/7-dias');
		expect(top('7-days')).toBe('/u/abc/7-dias');
		expect(top('forever')).toBe('/u/abc/1-mes');
	});

	it('404s on invalid usernames', () => {
		let thrown: unknown;
		try {
			topLoader(args('/u/%3Cx%3E/7-days', { user: '<x>', period: '7-days' }));
		} catch (error) {
			thrown = error;
		}
		expect(thrown).toMatchObject({ init: { status: 404 } });
	});
});

describe('errorMessage', () => {
	const kinds: LastfmErrorKind[] = [
		'user-not-found',
		'private',
		'rate-limited',
		'unavailable',
		'network',
		'invalid-request',
	];

	it('has copy for every error kind', () => {
		for (const kind of kinds) {
			const message = errorMessage(new LastfmError(kind, 'x'), 'someone');
			expect(message.title.length).toBeGreaterThan(0);
			expect(message.body.length).toBeGreaterThan(0);
		}
	});

	it('names the user when not found and offers no retry', () => {
		const message = errorMessage(
			new LastfmError('user-not-found', 'x'),
			'someone',
		);
		expect(message.title).toContain('someone');
		expect(message.canRetry).toBe(false);
	});

	it('offers a retry for transient errors and unknown errors', () => {
		expect(errorMessage(new LastfmError('network', 'x'), 'u').canRetry).toBe(
			true,
		);
		expect(errorMessage(new Error('boom'), 'u').canRetry).toBe(true);
	});
});

describe('createCoverFinder', () => {
	const album = (
		artist: string,
		imageUrl: string | null,
		rank: number,
	): TopAlbum => ({
		rank,
		name: `Album ${rank}`,
		artist,
		playcount: 10 - rank,
		url: '',
		imageUrl,
	});

	it("uses the cover of the artist's highest-ranked album with an image", () => {
		const find = createCoverFinder([
			album('Björk', null, 1),
			album('Björk', 'post.jpg', 2),
			album('Björk', 'homogenic.jpg', 3),
		]);
		expect(find('björk')).toBe('post.jpg');
		expect(find('Nobody')).toBeNull();
	});
});
