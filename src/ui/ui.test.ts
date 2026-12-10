import type { LoaderFunctionArgs } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LastfmError, type LastfmErrorKind } from '../api/lastfm';
import type { TopAlbum } from '../sources/types';
import type { ArtistPhoto } from '../api/artistImages';
import { artistVisual, createCoverFinder } from './covers';
import { creditLine, exportCreditsLine } from './credits';
import { errorMessage } from './errorMessages';
import {
	DEFAULT_PERIOD,
	FULL_RECAP_PERIODS,
	isValidUsername,
	parseLegacySearch,
	periodFromSlug,
	periodLabel,
	recapPath,
	rollingRange,
	supportsFullRecap,
} from './recapParams';
import {
	fullRecapLoader,
	homeLoader,
	topLoader,
	userLoader,
} from './routeLoaders';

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

describe('full recap', () => {
	const args = (period: string, user = 'abc') =>
		({
			request: new Request(`http://localhost/u/${user}/${period}/resumen`),
			params: { user, period },
		}) as unknown as LoaderFunctionArgs;

	function redirectOf(run: () => unknown): string | null {
		try {
			run();
			return null;
		} catch (thrown) {
			return thrown instanceof Response ? thrown.headers.get('Location') : null;
		}
	}

	it('builds /resumen paths', () => {
		expect(recapPath({ user: 'abc', period: '7day', view: 'full' })).toBe(
			'/u/abc/7-dias/resumen',
		);
	});

	it('returns params for a supported period', () => {
		expect(fullRecapLoader(args('3-meses'))).toEqual({
			user: 'abc',
			period: '3month',
			view: 'full',
		});
	});

	it('canonicalizes slugs and sends "siempre" to 12 months', () => {
		expect(redirectOf(() => fullRecapLoader(args('3month')))).toBe(
			'/u/abc/3-meses/resumen',
		);
		expect(redirectOf(() => fullRecapLoader(args('siempre')))).toBe(
			'/u/abc/12-meses/resumen',
		);
		expect(redirectOf(() => fullRecapLoader(args('forever')))).toBe(
			'/u/abc/12-meses/resumen',
		);
	});

	it('offers every period but "siempre"', () => {
		expect(FULL_RECAP_PERIODS.map((p) => p.value)).not.toContain('overall');
		expect(supportsFullRecap('overall')).toBe(false);
		expect(supportsFullRecap('7day')).toBe(true);
	});

	it('builds a rolling window with a stable end', () => {
		const now = Date.UTC(2026, 11, 9, 18, 37, 12);
		const range = rollingRange('7day', now)!;
		expect(range.to).toBe(Date.UTC(2026, 11, 9, 18, 30) / 1000);
		expect(range.to - range.from).toBe(7 * 86_400);
		// Same key a few minutes later, within the same 10-minute step.
		expect(rollingRange('7day', now + 2 * 60_000)).toEqual(range);
		expect(rollingRange('overall', now)).toBeNull();
	});
});

describe('artist images', () => {
	const photo: ArtistPhoto = {
		url: 'https://thumb.wikimedia.org/x.jpg',
		width: 500,
		height: 300,
		pageUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg',
		file: 'X.jpg',
		author: 'Jo',
		license: 'CC BY-SA 4.0',
		licenseUrl: null,
	};
	const photoFor = (mbid: string | null) =>
		mbid === 'with-photo' ? photo : null;
	const coverFor = (name: string) => (name === 'Björk' ? 'post.jpg' : null);

	it('prefers the photo, then the top album cover, then nothing', () => {
		expect(
			artistVisual(
				{ name: 'A', mbid: 'with-photo', imageUrl: null },
				photoFor,
				coverFor,
			),
		).toEqual({ imageUrl: photo.url, kind: 'photo', photo });
		expect(
			artistVisual(
				{ name: 'Björk', mbid: null, imageUrl: null },
				photoFor,
				coverFor,
			),
		).toEqual({ imageUrl: 'post.jpg', kind: 'cover', photo: null });
		expect(
			artistVisual(
				{ name: 'Nobody', mbid: 'x', imageUrl: null },
				photoFor,
				coverFor,
			).imageUrl,
		).toBeNull();
	});

	it('writes credit lines', () => {
		expect(creditLine(photo)).toBe('Foto: Jo · CC BY-SA 4.0');
		expect(creditLine({ ...photo, author: null })).toBe(
			'Foto: Wikimedia Commons · CC BY-SA 4.0',
		);
		expect(exportCreditsLine([{ artist: 'A', photo }])).toBe(
			'Fotos vía Wikimedia Commons: A: Jo (CC BY-SA 4.0)',
		);
		expect(exportCreditsLine([])).toBe('');
	});
});
