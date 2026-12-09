import { describe, expect, it } from 'vitest';
import {
	recentTracksPage,
	topArtists as rawTopArtists,
	topTracks as rawTopTracks,
} from '../sources/__fixtures__/lastfm';
import { toPlayPage, toTopArtists, toTopTracks } from '../sources/lastfm';
import type { PlayEvent } from '../sources/types';
import { week } from './__fixtures__/plays';
import { durationLookup } from './listeningTime';
import { computeRecap } from './recap';
import { topListInsights } from './topLists';

const options = {
	timeZone: 'America/Mexico_City',
	now: Date.parse('2026-12-14T18:00:00Z'),
};

describe('computeRecap', () => {
	it('summarizes a week of plays', () => {
		const recap = computeRecap(week, options);
		expect(recap.totals).toEqual({
			plays: 8,
			artists: 3,
			tracks: 5,
			albums: 3,
		});
		expect(recap.span).toEqual({
			first: Date.parse('2026-12-08T03:10:00Z'),
			last: Date.parse('2026-12-13T20:00:00Z'),
		});
		expect(recap.topArtists[0]?.name).toBe('Glass Harbor');
		expect(recap.patterns.activeDays).toBe(4);
		// Wed 9th and Thu 10th are consecutive local days.
		expect(recap.streaks.longest).toEqual({
			days: 2,
			start: '2026-12-09',
			end: '2026-12-10',
		});
		// Last play was Sunday the 13th (local); "now" is the 14th, so the
		// streak is still alive.
		expect(recap.streaks.current).toEqual({
			days: 1,
			start: '2026-12-13',
			end: '2026-12-13',
		});
	});

	it('works end to end from a Last.fm page', () => {
		const events = toPlayPage(recentTracksPage).events;
		const durations = durationLookup(toTopTracks(rawTopTracks).items);
		const recap = computeRecap(events, { ...options, durations });
		expect(recap.totals.plays).toBe(2); // now-playing entry excluded
		// "Paper Satellites" has a known duration (271 s) from top tracks.
		expect(recap.listeningTime.totalMs).toBe(271_000 + 210_000);
	});

	it('returns an empty recap for no plays', () => {
		const recap = computeRecap([], options);
		expect(recap.totals).toEqual({
			plays: 0,
			artists: 0,
			tracks: 0,
			albums: 0,
		});
		expect(recap.span).toBeNull();
		expect(recap.topArtists).toEqual([]);
		expect(recap.streaks).toEqual({ longest: null, current: null });
	});

	it('handles a large history quickly', () => {
		const artists = Array.from({ length: 800 }, (_, i) => `Artist ${i}`);
		const start = Date.parse('2024-01-01T00:00:00Z');
		const events: PlayEvent[] = Array.from({ length: 150_000 }, (_, i) => ({
			artist: artists[(i * 7919) % artists.length]!,
			track: `Track ${i % 5000}`,
			album: i % 10 === 0 ? null : `Album ${i % 1200}`,
			playedAt: start + i * 7 * 60 * 1000,
			source: 'lastfm' as const,
		}));
		const t0 = performance.now();
		const recap = computeRecap(events, options);
		const ms = performance.now() - t0;
		expect(recap.totals.plays).toBe(150_000);
		expect(ms).toBeLessThan(5_000); // generous; typically well under 1 s
	});
});

describe('topListInsights', () => {
	it('adds shares relative to the listed plays', () => {
		const insights = topListInsights(toTopArtists(rawTopArtists));
		expect(insights.distinct).toBe(2);
		expect(insights.listedPlays).toBe(321 + 87);
		expect(insights.topShare).toBeCloseTo(321 / 408);
		expect(insights.top5Share).toBe(1);
		expect(insights.items[1]).toMatchObject({
			name: 'Moth Radio',
			share: 87 / 408,
		});
	});

	it('handles an empty list', () => {
		expect(topListInsights({ items: [], total: 0 })).toMatchObject({
			distinct: 0,
			listedPlays: 0,
			topShare: 0,
			top5Share: 0,
		});
	});
});
