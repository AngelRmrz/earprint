import type { ArtistPhoto } from '../api/artistImages';
import type { TopAlbum } from '../sources/types';
import { artistKey } from '../stats/keys';

/**
 * Cover of the artist's highest-ranked album in the period, used when an
 * artist has no photo. Returns null when there is none; the UI then shows
 * a generated visual.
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

export interface ArtistVisual {
	imageUrl: string | null;
	kind: 'photo' | 'cover';
	/** Set when the image is a Commons photo that must be credited. */
	photo: ArtistPhoto | null;
}

/**
 * Image for an artist, never empty-handed: Commons photo -> Last.fm artist
 * image (rare) -> cover of their top album -> null (generated visual).
 */
export function artistVisual(
	artist: { name: string; mbid: string | null; imageUrl: string | null },
	photoFor: (mbid: string | null) => ArtistPhoto | null,
	coverFor: (name: string) => string | null,
): ArtistVisual {
	const photo = photoFor(artist.mbid);
	if (photo) return { imageUrl: photo.url, kind: 'photo', photo };
	return {
		imageUrl: artist.imageUrl ?? coverFor(artist.name),
		kind: 'cover',
		photo: null,
	};
}
