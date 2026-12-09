import type { PlayEvent } from '../sources/types';
import { albumKey, artistKey, trackKey } from './keys';

/** One ranked entry computed from individual plays. */
export interface RankedEntry {
	rank: number;
	name: string;
	/** Artist name, for tracks and albums. */
	artist?: string;
	playcount: number;
	/** Share of all plays in the input, 0..1. */
	share: number;
	/** Most recent play, epoch ms (used as a tie-breaker). */
	lastPlayedAt: number;
}

interface Bucket {
	count: number;
	lastPlayedAt: number;
	names: Map<string, number>;
	artists: Map<string, number>;
}

function mostFrequent(counts: Map<string, number>): string {
	let best = '';
	let bestCount = -1;
	for (const [value, count] of counts) {
		if (count > bestCount) {
			best = value;
			bestCount = count;
		}
	}
	return best;
}

function rank(
	events: readonly PlayEvent[],
	keyOf: (e: PlayEvent) => string | null,
	nameOf: (e: PlayEvent) => string,
	withArtist: boolean,
	limit: number,
): RankedEntry[] {
	const buckets = new Map<string, Bucket>();
	for (const e of events) {
		const key = keyOf(e);
		if (key === null) continue;
		let b = buckets.get(key);
		if (!b) {
			b = { count: 0, lastPlayedAt: 0, names: new Map(), artists: new Map() };
			buckets.set(key, b);
		}
		b.count++;
		b.lastPlayedAt = Math.max(b.lastPlayedAt, e.playedAt);
		// Display names in composed form so "Björk" never renders decomposed.
		const name = nameOf(e).normalize('NFC');
		b.names.set(name, (b.names.get(name) ?? 0) + 1);
		if (withArtist) {
			const artist = e.artist.normalize('NFC');
			b.artists.set(artist, (b.artists.get(artist) ?? 0) + 1);
		}
	}

	const total = events.length;
	const entries = [...buckets.values()].map((b) => {
		const entry: Omit<RankedEntry, 'rank'> = {
			name: mostFrequent(b.names),
			playcount: b.count,
			share: total > 0 ? b.count / total : 0,
			lastPlayedAt: b.lastPlayedAt,
		};
		if (withArtist) entry.artist = mostFrequent(b.artists);
		return entry;
	});

	return (
		entries
			// Most plays first; ties: most recently played, then by name.
			.sort(
				(a, b) =>
					b.playcount - a.playcount ||
					b.lastPlayedAt - a.lastPlayedAt ||
					a.name.localeCompare(b.name),
			)
			.slice(0, limit)
			.map((entry, i) => ({ rank: i + 1, ...entry }))
	);
}

export function topArtistsFromPlays(
	events: readonly PlayEvent[],
	limit = 10,
): RankedEntry[] {
	return rank(
		events,
		(e) => artistKey(e.artist),
		(e) => e.artist,
		false,
		limit,
	);
}

export function topTracksFromPlays(
	events: readonly PlayEvent[],
	limit = 10,
): RankedEntry[] {
	return rank(
		events,
		(e) => trackKey(e.artist, e.track),
		(e) => e.track,
		true,
		limit,
	);
}

/** Plays without an album are ignored here (they still count in `share`). */
export function topAlbumsFromPlays(
	events: readonly PlayEvent[],
	limit = 10,
): RankedEntry[] {
	return rank(
		events,
		(e) => (e.album === null ? null : albumKey(e.artist, e.album)),
		(e) => e.album ?? '',
		true,
		limit,
	);
}
