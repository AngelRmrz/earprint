/**
 * Raw Last.fm JSON shapes (format=json), as observed from the live API.
 * Numbers arrive as strings. Only fields we use are typed.
 * These types must not leak outside src/api and src/sources.
 */

export interface RawImage {
	size: string;
	'#text': string;
}

export interface RawPageAttr {
	user: string;
	page: string;
	perPage: string;
	totalPages: string;
	total: string;
}

/** Some list endpoints historically returned a single object instead of an array. */
export type OneOrMany<T> = T | T[];

export interface RawRecentTrack {
	name: string;
	url: string;
	mbid: string;
	artist: { '#text': string; mbid: string };
	album: { '#text': string; mbid: string };
	image: RawImage[];
	/** Absent on the "now playing" entry. */
	date?: { uts: string; '#text': string };
	'@attr'?: { nowplaying?: string };
}

export interface RawRecentTracksResponse {
	recenttracks: {
		track: OneOrMany<RawRecentTrack>;
		'@attr': RawPageAttr;
	};
}

export interface RawArtistRef {
	name: string;
	mbid: string;
	url: string;
}

export interface RawTopArtist {
	name: string;
	mbid: string;
	url: string;
	playcount: string;
	image: RawImage[];
	'@attr': { rank: string };
}

export interface RawTopTrack {
	name: string;
	mbid: string;
	url: string;
	playcount: string;
	/** Seconds, "0" when unknown. */
	duration: string;
	image: RawImage[];
	artist: RawArtistRef;
	'@attr': { rank: string };
}

export interface RawTopAlbum {
	name: string;
	mbid: string;
	url: string;
	playcount: string;
	image: RawImage[];
	artist: RawArtistRef;
	'@attr': { rank: string };
}

export interface RawTopArtistsResponse {
	topartists: { artist: OneOrMany<RawTopArtist>; '@attr': RawPageAttr };
}

export interface RawTopTracksResponse {
	toptracks: { track: OneOrMany<RawTopTrack>; '@attr': RawPageAttr };
}

export interface RawTopAlbumsResponse {
	topalbums: { album: OneOrMany<RawTopAlbum>; '@attr': RawPageAttr };
}

export interface RawUserInfoResponse {
	user: {
		name: string;
		realname: string;
		url: string;
		country: string;
		playcount: string;
		image: RawImage[];
		registered: { unixtime: string };
	};
}

export interface RawErrorResponse {
	error: number;
	message: string;
}
