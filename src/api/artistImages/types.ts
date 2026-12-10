/**
 * An artist photo from Wikimedia Commons with the credit its license
 * requires. Mirrors `ArtistImage` in api/artist-images.ts (the browser
 * bundle does not import server code).
 */
export interface ArtistPhoto {
	/** Thumbnail (~500 px wide) on a Wikimedia host, CORS `*`. */
	url: string;
	width: number;
	height: number;
	/** Commons file page: the source to link to in credits. */
	pageUrl: string;
	file: string;
	author: string | null;
	/** e.g. "CC BY-SA 4.0", "Public domain". */
	license: string;
	licenseUrl: string | null;
}

/** mbid -> photo. Artists without a usable photo are absent. */
export type ArtistPhotos = Readonly<Record<string, ArtistPhoto>>;
