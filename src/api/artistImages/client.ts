import type { ArtistPhoto, ArtistPhotos } from './types';

/**
 * The only HTTP call for artist photos. It talks to our proxy
 * (`/api/artist-images`), which queries Wikidata and Commons and caches the
 * answer at the edge. Components use `useArtistPhotos` instead.
 */

const ENDPOINT = '/api/artist-images';
/** Same limit as the proxy. */
export const MAX_MBIDS = 50;

/** Hosts photos may come from; anything else is dropped (and blocked by CSP). */
const PHOTO_HOSTS = new Set(['thumb.wikimedia.org', 'upload.wikimedia.org']);
const PAGE_HOST = 'commons.wikimedia.org';

export class ArtistPhotosError extends Error {
	override name = 'ArtistPhotosError';
}

/** Sorted, deduplicated, capped: the same list always gives the same URL (and edge cache hit). */
export function normalizeMbids(mbids: Iterable<string | null>): string[] {
	const unique = new Set<string>();
	for (const id of mbids) if (id) unique.add(id.toLowerCase());
	return [...unique].sort().slice(0, MAX_MBIDS);
}

export function fetchArtistPhotos(
	mbids: readonly string[],
	signal?: AbortSignal,
): Promise<ArtistPhotos> {
	if (mbids.length === 0) return Promise.resolve({});
	const url = `${ENDPOINT}?mbids=${mbids.join(',')}`;
	return fetch(url, { signal, headers: { Accept: 'application/json' } })
		.then((response) => {
			if (!response.ok) {
				throw new ArtistPhotosError(`Artist photos: HTTP ${response.status}`);
			}
			return response.json() as Promise<unknown>;
		})
		.then(parsePhotos);
}

const isHttpsOn = (value: unknown, hosts: (host: string) => boolean) => {
	if (typeof value !== 'string') return false;
	try {
		const url = new URL(value);
		return url.protocol === 'https:' && hosts(url.hostname);
	} catch {
		return false;
	}
};

/** Keeps only well-formed entries; never trusts the shape blindly. */
export function parsePhotos(body: unknown): ArtistPhotos {
	const images =
		typeof body === 'object' && body !== null && 'images' in body
			? (body as { images: unknown }).images
			: null;
	if (typeof images !== 'object' || images === null) return {};

	const photos: Record<string, ArtistPhoto> = {};
	for (const [mbid, value] of Object.entries(images)) {
		const p = value as Partial<ArtistPhoto> | null;
		if (
			!p ||
			!isHttpsOn(p.url, (h) => PHOTO_HOSTS.has(h)) ||
			!isHttpsOn(p.pageUrl, (h) => h === PAGE_HOST) ||
			typeof p.license !== 'string' ||
			typeof p.file !== 'string'
		) {
			continue;
		}
		photos[mbid] = {
			url: p.url!,
			width: typeof p.width === 'number' ? p.width : 0,
			height: typeof p.height === 'number' ? p.height : 0,
			pageUrl: p.pageUrl!,
			file: p.file,
			author: typeof p.author === 'string' ? p.author : null,
			license: p.license,
			licenseUrl: isHttpsOn(p.licenseUrl, () => true) ? p.licenseUrl! : null,
		};
	}
	return photos;
}
