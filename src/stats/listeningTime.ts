import type { PlayEvent } from '../sources/types';
import { trackKey } from './keys';

/** Typical track length, used when a play's duration is unknown. */
export const DEFAULT_TRACK_MS = 210_000;

export interface ListeningTime {
	totalMs: number;
	/** Share of `totalMs` that comes from the fallback estimate, 0..1. */
	estimatedShare: number;
}

/** Known durations keyed by `trackKey(artist, track)`. */
export type DurationLookup = ReadonlyMap<string, number>;

/** Builds a lookup from any list of tracks with known durations. */
export function durationLookup(
	tracks: Iterable<{ artist: string; name: string; durationMs: number | null }>,
): DurationLookup {
	const map = new Map<string, number>();
	for (const t of tracks) {
		if (t.durationMs && t.durationMs > 0) {
			map.set(trackKey(t.artist, t.name), t.durationMs);
		}
	}
	return map;
}

/**
 * Total listening time. Uses the play's own duration, then the lookup, then
 * `fallbackMs`. Last.fm recent tracks carry no duration, so expect an estimate.
 */
export function listeningTime(
	events: readonly PlayEvent[],
	durations: DurationLookup = new Map(),
	fallbackMs = DEFAULT_TRACK_MS,
): ListeningTime {
	let totalMs = 0;
	let estimatedMs = 0;
	for (const e of events) {
		const known = e.durationMs ?? durations.get(trackKey(e.artist, e.track));
		if (known && known > 0) {
			totalMs += known;
		} else {
			totalMs += fallbackMs;
			estimatedMs += fallbackMs;
		}
	}
	return {
		totalMs,
		estimatedShare: totalMs > 0 ? estimatedMs / totalMs : 0,
	};
}
