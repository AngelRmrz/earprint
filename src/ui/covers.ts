import type { TopAlbum } from '../sources/types';
import { artistKey } from '../stats/keys';

/**
 * Until artist photos (Wikidata/Commons) are wired in, artists and tracks
 * borrow the cover of the artist's highest-ranked album in the period.
 * Returns null when there is none; the UI then shows a generated visual.
 */
export function createCoverFinder(albums: readonly TopAlbum[]) {
	const byArtist = new Map<string, string>();
	for (const album of albums) {
		const key = artistKey(album.artist);
		if (album.imageUrl && !byArtist.has(key)) byArtist.set(key, album.imageUrl);
	}
	return (artist: string): string | null =>
		byArtist.get(artistKey(artist)) ?? null;
}
