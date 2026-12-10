import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchArtistPhotos, normalizeMbids, parsePhotos } from './client';

const A = '28503ab7-8bf2-4666-a7bd-2644bfc7cb1d';
const B = '614e3804-7d34-41ba-857f-811bad7c2b7a';

const photo = {
	url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/500px-X.jpg',
	width: 500,
	height: 300,
	pageUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg',
	file: 'X.jpg',
	author: 'Jo',
	license: 'CC BY-SA 4.0',
	licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
};

afterEach(() => vi.unstubAllGlobals());

describe('normalizeMbids', () => {
	it('sorts, lowercases, dedupes and drops missing ids', () => {
		expect(normalizeMbids([B, null, A.toUpperCase(), A])).toEqual([A, B]);
	});

	it('caps the list at 50', () => {
		const ids = Array.from({ length: 60 }, (_, i) =>
			A.replace(/^.{2}/, String(i).padStart(2, '0')),
		);
		expect(normalizeMbids(ids)).toHaveLength(50);
	});
});

describe('parsePhotos', () => {
	it('keeps well-formed photos', () => {
		expect(parsePhotos({ images: { [A]: photo } })).toEqual({ [A]: photo });
	});

	it('drops photos from unexpected hosts or with missing fields', () => {
		expect(
			parsePhotos({
				images: {
					[A]: { ...photo, url: 'https://evil.example/x.jpg' },
					[B]: { ...photo, license: undefined },
				},
			}),
		).toEqual({});
		expect(parsePhotos(null)).toEqual({});
		expect(parsePhotos({ images: 'nope' })).toEqual({});
	});
});

describe('fetchArtistPhotos', () => {
	it('asks the proxy once for the whole list', () => {
		const fetchMock = vi.fn(() =>
			Promise.resolve(new Response(JSON.stringify({ images: { [A]: photo } }))),
		);
		vi.stubGlobal('fetch', fetchMock);
		return fetchArtistPhotos([A, B]).then((photos) => {
			expect(fetchMock).toHaveBeenCalledTimes(1);
			expect(fetchMock.mock.calls[0]).toEqual([
				`/api/artist-images?mbids=${A},${B}`,
				expect.anything(),
			]);
			expect(photos[A]?.author).toBe('Jo');
		});
	});

	it('skips the request for an empty list', () => {
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);
		return fetchArtistPhotos([]).then((photos) => {
			expect(photos).toEqual({});
			expect(fetchMock).not.toHaveBeenCalled();
		});
	});

	it('rejects on HTTP errors so the query can fall back', () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.resolve(new Response('{}', { status: 502 }))),
		);
		return expect(fetchArtistPhotos([A])).rejects.toThrow('HTTP 502');
	});
});
