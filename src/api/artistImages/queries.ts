import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchArtistPhotos, normalizeMbids } from './client';
import type { ArtistPhoto } from './types';

const ONE_DAY = 24 * 60 * 60 * 1000;

export function artistPhotosQuery(mbids: readonly string[]) {
	return queryOptions({
		queryKey: ['artistPhotos', ...mbids] as const,
		queryFn: ({ signal }) => fetchArtistPhotos(mbids, signal),
		// Photos barely change; the proxy caches them for a week.
		staleTime: ONE_DAY,
		gcTime: ONE_DAY,
		// Optional data: one quick retry, then fall back to covers.
		retry: 1,
		enabled: mbids.length > 0,
	});
}

/**
 * Photos for a list of artists (by MusicBrainz ID), resolved in one request.
 * `photoFor` returns null while loading, on error or without a photo, so
 * callers can fall back to an album cover.
 */
export function useArtistPhotos(mbids: Iterable<string | null>) {
	const ids = normalizeMbids(mbids);
	const query = useQuery(artistPhotosQuery(ids));
	const photos = query.data ?? {};
	return {
		...query,
		photoFor: (mbid: string | null): ArtistPhoto | null =>
			mbid ? (photos[mbid.toLowerCase()] ?? null) : null,
	};
}
