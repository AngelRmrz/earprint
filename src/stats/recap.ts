import type { PlayEvent } from '../sources/types';
import { albumKey, artistKey, trackKey } from './keys';
import {
	listeningTime,
	type DurationLookup,
	type ListeningTime,
} from './listeningTime';
import { listeningPatterns, type ListeningPatterns } from './patterns';
import { listeningStreaks, type Streaks } from './streaks';
import { createLocalTime } from './time';
import {
	topAlbumsFromPlays,
	topArtistsFromPlays,
	topTracksFromPlays,
	type RankedEntry,
} from './tops';

export interface RecapOptions {
	/** IANA time zone of the listener, e.g. "America/Mexico_City". */
	timeZone: string;
	/** "Now", epoch ms. Passed in so results are reproducible. */
	now: number;
	/** Entries per top list. Default 10. */
	topLimit?: number;
	/** Known track durations (e.g. from top tracks) to refine listening time. */
	durations?: DurationLookup;
}

export interface Recap {
	totals: {
		plays: number;
		artists: number;
		tracks: number;
		albums: number;
	};
	/** First and last play, epoch ms; null with no plays. */
	span: { first: number; last: number } | null;
	listeningTime: ListeningTime;
	topArtists: RankedEntry[];
	topTracks: RankedEntry[];
	topAlbums: RankedEntry[];
	patterns: ListeningPatterns;
	streaks: Streaks;
}

/** Level 2: the full recap from individual plays. Pure, no I/O. */
export function computeRecap(
	events: readonly PlayEvent[],
	{ timeZone, now, topLimit = 10, durations }: RecapOptions,
): Recap {
	const localTime = createLocalTime(timeZone);

	const artists = new Set<string>();
	const tracks = new Set<string>();
	const albums = new Set<string>();
	let first = Infinity;
	let last = -Infinity;
	for (const e of events) {
		artists.add(artistKey(e.artist));
		tracks.add(trackKey(e.artist, e.track));
		if (e.album !== null) albums.add(albumKey(e.artist, e.album));
		first = Math.min(first, e.playedAt);
		last = Math.max(last, e.playedAt);
	}

	return {
		totals: {
			plays: events.length,
			artists: artists.size,
			tracks: tracks.size,
			albums: albums.size,
		},
		span: events.length > 0 ? { first, last } : null,
		listeningTime: listeningTime(events, durations),
		topArtists: topArtistsFromPlays(events, topLimit),
		topTracks: topTracksFromPlays(events, topLimit),
		topAlbums: topAlbumsFromPlays(events, topLimit),
		patterns: listeningPatterns(events, localTime),
		streaks: listeningStreaks(events, localTime, now),
	};
}
