import { describe, expect, it, vi } from 'vitest';
import {
	buildSparql,
	authorName,
	cleanUrl,
	fileNameFromImageUri,
	filesFromSparql,
	handleArtistImagesRequest,
	htmlToText,
	imagesFromCommons,
	isAllowedLicense,
	parseMbids,
	type ArtistImagesResponse,
} from './artist-images.ts';

const A = '28503ab7-8bf2-4666-a7bd-2644bfc7cb1d';
const B = '614e3804-7d34-41ba-857f-811bad7c2b7a';
const C = '822e92ef-72ea-42e0-9af1-b987816b487a';

const sparql = {
	results: {
		bindings: [
			{
				mbid: { value: A },
				image: {
					value:
						'http://commons.wikimedia.org/wiki/Special:FilePath/Band%20live%202005.jpg',
				},
			},
			// B has two photos: the first one is GFDL-only, the second is usable.
			{
				mbid: { value: B },
				image: {
					value:
						'http://commons.wikimedia.org/wiki/Special:FilePath/Gfdl%20only.jpg',
				},
			},
			{
				mbid: { value: B },
				image: {
					value:
						'http://commons.wikimedia.org/wiki/Special:FilePath/Duo%20on%20stage.jpg',
				},
			},
		],
	},
};

const meta = (license: string, short: string, artist: string) => ({
	Artist: { value: artist },
	License: { value: license },
	LicenseShortName: { value: short },
	LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' },
});

const page = (title: string, license: string, short: string) => ({
	title,
	imageinfo: [
		{
			thumburl: `https://thumb.wikimedia.org/x/500px-${title}?utm_source=commons.wikimedia.org&utm_content=thumbnail`,
			thumbwidth: 500,
			thumbheight: 300,
			descriptionurl: `https://commons.wikimedia.org/wiki/${title}`,
			extmetadata: meta(
				license,
				short,
				'<a href="//commons.wikimedia.org/wiki/User:Jo">Jo &amp; Ana</a>',
			),
		},
	],
});

const commons = {
	query: {
		normalized: [
			{ from: 'File:Duo on stage.jpg', to: 'File:Duo On Stage.jpg' },
		],
		pages: [
			page('File:Band live 2005.jpg', 'pd', 'Public domain'),
			page('File:Gfdl only.jpg', 'gfdl', 'GFDL'),
			page('File:Duo On Stage.jpg', 'cc-by-sa-4.0', 'CC BY-SA 4.0'),
		],
	},
};

function fakeFetch() {
	return vi.fn((input: URL | string) => {
		const url = new URL(String(input));
		const body = url.hostname === 'query.wikidata.org' ? sparql : commons;
		return Promise.resolve(new Response(JSON.stringify(body)));
	}) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

const request = (mbids: string) =>
	new URL(`http://localhost/api/artist-images?mbids=${mbids}`);

describe('parseMbids', () => {
	it('accepts and deduplicates MusicBrainz ids', () => {
		expect(parseMbids(new URLSearchParams(`mbids=${A},${B},${A}`))).toEqual({
			ok: true,
			mbids: [A, B],
		});
	});

	it.each([
		['', 'Missing mbids'],
		[`mbids=${A}&x=1`, 'Unsupported parameter: x'],
		['mbids=not-an-id', 'Invalid mbid'],
		[`mbids=${A}"}`, 'Invalid mbid'],
		[
			`mbids=${Array.from({ length: 51 }, (_, i) => A.replace(/^.{2}/, String(i).padStart(2, '0'))).join(',')}`,
			'At most 50 mbids',
		],
	])('rejects %s', (query, message) => {
		expect(parseMbids(new URLSearchParams(query))).toEqual({
			ok: false,
			message,
		});
	});
});

describe('helpers', () => {
	it('builds one SPARQL query for every id', () => {
		const query = buildSparql([A, B]);
		expect(query).toContain(`"${A}" "${B}"`);
		expect(query).toContain('wdt:P434');
		expect(query).toContain('wdt:P18');
	});

	it('reads Commons file names from image URIs', () => {
		expect(
			fileNameFromImageUri(
				'http://commons.wikimedia.org/wiki/Special:FilePath/A%20%28b%29.jpg',
			),
		).toBe('A (b).jpg');
		expect(
			fileNameFromImageUri('https://evil.example/wiki/Special:FilePath/x'),
		).toBeNull();
		expect(fileNameFromImageUri(undefined)).toBeNull();
	});

	it('groups candidate files per artist', () => {
		expect(filesFromSparql(sparql).get(B)).toEqual([
			'Gfdl only.jpg',
			'Duo on stage.jpg',
		]);
	});

	it('allows CC0, public domain, CC BY and CC BY-SA only', () => {
		for (const ok of [
			'cc0',
			'pd',
			'cc-by-2.0',
			'cc-by-sa-4.0',
			'cc-by-sa-3.0-de',
		]) {
			expect(isAllowedLicense(ok)).toBe(true);
		}
		for (const no of ['gfdl', 'cc-by-nc-2.0', 'fair use', '', undefined]) {
			expect(isAllowedLicense(no)).toBe(false);
		}
	});

	it('turns HTML credits into short plain text', () => {
		expect(htmlToText('<a href="x">Jo &amp; Ana</a>&#160;<i>(2005)</i>')).toBe(
			'Jo & Ana (2005)',
		);
		expect(htmlToText('<span></span>')).toBeNull();
		expect(htmlToText('a'.repeat(300))?.length).toBe(120);
	});

	it('keeps author names without bare URLs', () => {
		expect(
			authorName('Julio Enriquez https://www.flickr.com/people/julioenriquez/'),
		).toBe('Julio Enriquez');
		expect(authorName('<a href="x">https://example.com</a>')).toBeNull();
	});

	it('strips tracking parameters', () => {
		expect(
			cleanUrl('https://thumb.wikimedia.org/a.jpg?utm_source=x&utm_content=y'),
		).toBe('https://thumb.wikimedia.org/a.jpg');
	});

	it('skips files without an allowed license', () => {
		const images = imagesFromCommons(commons);
		expect(images.has('File:Gfdl only.jpg')).toBe(false);
		// Reachable by the title we asked for, despite Commons normalizing it.
		expect(images.get('File:Duo on stage.jpg')?.license).toBe('CC BY-SA 4.0');
	});
});

describe('handleArtistImagesRequest', () => {
	it('returns one photo with credits per artist that has one', () => {
		const fetcher = fakeFetch();
		return handleArtistImagesRequest(
			request(`${A},${B},${C}`),
			{ WIKIMEDIA_USER_AGENT: 'earprint-test' },
			fetcher,
		).then((response) => {
			expect(response.status).toBe(200);
			expect(response.headers.get('Cache-Control')).toContain(
				's-maxage=604800',
			);
			// One SPARQL query + one Commons batch, whatever the list size.
			expect(fetcher).toHaveBeenCalledTimes(2);
			const init = fetcher.mock.calls[0]![1] as RequestInit;
			expect(init.headers).toMatchObject({ 'User-Agent': 'earprint-test' });
			return (response.json() as Promise<ArtistImagesResponse>).then((body) => {
				expect(Object.keys(body.images).sort()).toEqual([A, B].sort());
				expect(body.images[A]).toMatchObject({
					url: 'https://thumb.wikimedia.org/x/500px-File:Band%20live%202005.jpg',
					license: 'Public domain',
					author: 'Jo & Ana',
					file: 'Band live 2005.jpg',
				});
				expect(body.images[B]?.file).toBe('Duo On Stage.jpg');
			});
		});
	});

	it('rejects bad input without calling upstream', () => {
		const fetcher = fakeFetch();
		return handleArtistImagesRequest(request('nope'), {}, fetcher).then(
			(response) => {
				expect(response.status).toBe(400);
				expect(fetcher).not.toHaveBeenCalled();
			},
		);
	});

	it('answers 502, uncached, when Wikimedia fails', () => {
		const fetcher = vi.fn(() =>
			Promise.resolve(new Response('busy', { status: 503 })),
		) as unknown as typeof fetch;
		return handleArtistImagesRequest(request(A), {}, fetcher).then(
			(response) => {
				expect(response.status).toBe(502);
				expect(response.headers.get('Cache-Control')).toBe('no-store');
			},
		);
	});
});
