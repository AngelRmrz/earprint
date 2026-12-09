import type { PlayEvent } from '../../sources/types';

/** Builds a PlayEvent from an ISO UTC timestamp. */
export function play(
	artist: string,
	track: string,
	album: string | null,
	isoUtc: string,
	durationMs?: number,
): PlayEvent {
	const event: PlayEvent = {
		artist,
		track,
		album,
		playedAt: Date.parse(isoUtc),
		source: 'lastfm',
	};
	if (durationMs !== undefined) event.durationMs = durationMs;
	return event;
}

/**
 * A small week of listening (UTC timestamps). In America/Mexico_City (UTC-6)
 * the 2026-12-08T03:xx plays fall on Monday 2026-12-07 at 21:xx.
 */
export const week: PlayEvent[] = [
	play('Glass Harbor', 'Paper Satellites', 'Low Orbit', '2026-12-08T03:10:00Z'),
	play('Glass Harbor', 'Neon Tide', 'Low Orbit', '2026-12-08T03:14:00Z'),
	play('glass harbor', 'paper satellites', 'Low Orbit', '2026-12-08T03:18:00Z'),
	play('Moth Radio', 'Untitled Demo', null, '2026-12-09T15:00:00Z'),
	play('Glass Harbor', 'Paper Satellites', 'Low Orbit', '2026-12-10T15:00:00Z'),
	play('Björk', 'Hyperballad', 'Post', '2026-12-10T16:00:00Z'),
	// Same name, decomposed "ö" (NFD), as some sources send it.
	play('Björk', 'Hyperballad', 'Post', '2026-12-10T16:05:00Z'),
	play('Moth Radio', 'Solo', 'Single', '2026-12-13T20:00:00Z'),
];
