import { describe, expect, it } from 'vitest';
import { LastfmError, type LastfmErrorKind } from '../api/lastfm';
import type { TopAlbum } from '../sources/types';
import { createCoverFinder } from './covers';
import { errorMessage } from './errorMessages';
import {
	DEFAULT_PERIOD,
	isValidUsername,
	parseRecapParams,
	periodLabel,
	toSearch,
} from './recapParams';

describe('recap params', () => {
	it('round-trips through the URL', () => {
		const params = { user: 'addvers1', period: '7day' as const };
		expect(parseRecapParams(toSearch(params))).toEqual(params);
	});

	it('defaults an invalid or missing period', () => {
		expect(parseRecapParams('?user=abc&period=forever')).toEqual({
			user: 'abc',
			period: DEFAULT_PERIOD,
		});
		expect(parseRecapParams('?user=abc')?.period).toBe(DEFAULT_PERIOD);
	});

	it('rejects missing or invalid usernames', () => {
		expect(parseRecapParams('')).toBeNull();
		expect(parseRecapParams('?user=')).toBeNull();
		expect(parseRecapParams('?user=a%20b')).toBeNull();
		expect(parseRecapParams('?user=%3Cscript%3E')).toBeNull();
	});

	it('validates usernames like the proxy', () => {
		expect(isValidUsername('RJ')).toBe(true);
		expect(isValidUsername('user_name-01')).toBe(true);
		expect(isValidUsername('x')).toBe(false);
		expect(isValidUsername('a'.repeat(33))).toBe(false);
	});

	it('labels periods', () => {
		expect(periodLabel('overall')).toBe('All time');
		expect(toSearch(null)).toBe('');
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
