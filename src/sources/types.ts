/**
 * Common data model. Source adapters (Last.fm today, others later) convert raw
 * API shapes into these types; the stats engine and UI only ever see these.
 */

export type SourceId = 'lastfm';

/** A single play (scrobble). Timestamps are Unix epoch milliseconds, UTC. */
export interface PlayEvent {
	track: string;
	artist: string;
	album: string | null;
	playedAt: number;
	durationMs?: number;
	source: SourceId;
}

/** Rolling periods supported by top lists. */
export type TopPeriod =
	'7day' | '1month' | '3month' | '6month' | '12month' | 'overall';

export interface TopArtist {
	rank: number;
	name: string;
	/** MusicBrainz artist ID, used to look up a photo. Null when Last.fm has none. */
	mbid: string | null;
	playcount: number;
	url: string;
	imageUrl: string | null;
}

export interface TopTrack {
	rank: number;
	name: string;
	artist: string;
	playcount: number;
	durationMs: number | null;
	url: string;
	imageUrl: string | null;
}

export interface TopAlbum {
	rank: number;
	name: string;
	artist: string;
	playcount: number;
	url: string;
	imageUrl: string | null;
}

export interface TopList<T> {
	items: T[];
	/** Total number of distinct entries in the period (not just this page). */
	total: number;
}

export interface ListenerProfile {
	username: string;
	realName: string | null;
	url: string;
	imageUrl: string | null;
	country: string | null;
	playcount: number;
	registeredAt: number;
}

/** One page of plays plus the pagination info needed to show progress. */
export interface PlayPage {
	events: PlayEvent[];
	page: number;
	totalPages: number;
	total: number;
}
