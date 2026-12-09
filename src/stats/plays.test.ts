import { describe, expect, it } from 'vitest';
import { play, week } from './__fixtures__/plays';
import {
	durationLookup,
	listeningTime,
	DEFAULT_TRACK_MS,
} from './listeningTime';
import { listeningPatterns } from './patterns';
import { listeningStreaks } from './streaks';
import { createLocalTime } from './time';
import {
	topAlbumsFromPlays,
	topArtistsFromPlays,
	topTracksFromPlays,
} from './tops';

const mx = createLocalTime('America/Mexico_City');
const utc = createLocalTime('UTC');

describe('tops from plays', () => {
	it('groups artists ignoring case and Unicode form', () => {
		const top = topArtistsFromPlays(week);
		// Moth Radio and Björk tie at 2; Moth Radio played more recently.
		expect(top.map((a) => [a.rank, a.name, a.playcount])).toEqual([
			[1, 'Glass Harbor', 4],
			[2, 'Moth Radio', 2],
			[3, 'Björk', 2],
		]);
		expect(top[0]?.share).toBe(4 / 8);
		expect(top[0]).not.toHaveProperty('artist');
	});

	it('displays names in composed (NFC) form', () => {
		const bjork = topArtistsFromPlays(week).find((a) =>
			a.name.startsWith('Bj'),
		);
		expect(bjork?.name).toBe('Björk'.normalize('NFC'));
	});

	it('breaks ties by most recent play', () => {
		const tie = topArtistsFromPlays([
			play('A', 't', null, '2026-01-01T00:00:00Z'),
			play('B', 't', null, '2026-01-02T00:00:00Z'),
		]);
		expect(tie.map((a) => a.name)).toEqual(['B', 'A']);
	});

	it('uses the most frequent spelling for display', () => {
		const top = topTracksFromPlays(week, 1);
		expect(top).toEqual([
			{
				rank: 1,
				name: 'Paper Satellites',
				artist: 'Glass Harbor',
				playcount: 3,
				share: 3 / 8,
				lastPlayedAt: Date.parse('2026-12-10T15:00:00Z'),
			},
		]);
	});

	it('ignores plays without an album in album tops', () => {
		const top = topAlbumsFromPlays(week);
		expect(top.map((a) => [a.name, a.artist, a.playcount])).toEqual([
			['Low Orbit', 'Glass Harbor', 4],
			['Post', 'Björk', 2],
			['Single', 'Moth Radio', 1],
		]);
	});

	it('respects the limit and handles no plays', () => {
		expect(topArtistsFromPlays(week, 2)).toHaveLength(2);
		expect(topArtistsFromPlays([])).toEqual([]);
	});
});

describe('listeningPatterns', () => {
	it('counts plays by local hour, weekday and day', () => {
		const p = listeningPatterns(week, mx);
		expect(p.byHour.reduce((a, b) => a + b, 0)).toBe(8);
		expect(p.byHour[21]).toBe(3); // the 03:xx UTC plays
		// Mon 7th: 3, Wed 9th: 1, Thu 10th: 3, Sun 13th: 1
		expect(p.byWeekday).toEqual([3, 0, 1, 3, 0, 0, 1]);
		expect(p.byDay).toEqual({
			'2026-12-07': 3,
			'2026-12-09': 1,
			'2026-12-10': 3,
			'2026-12-13': 1,
		});
		expect(p.peakHour).toBe(21);
		expect(p.peakWeekday).toBe(0); // Monday ties Thursday; earliest wins
		expect(p.peakDay).toEqual({ day: '2026-12-07', plays: 3 }); // earliest tie
		expect(p.activeDays).toBe(4);
	});

	it('returns empty patterns for no plays', () => {
		const p = listeningPatterns([], mx);
		expect(p.peakHour).toBeNull();
		expect(p.peakWeekday).toBeNull();
		expect(p.peakDay).toBeNull();
		expect(p.activeDays).toBe(0);
		expect(p.byHour).toHaveLength(24);
	});
});

describe('listeningStreaks', () => {
	const days = (...isoDays: string[]) =>
		isoDays.map((d) => play('A', 't', null, `${d}T12:00:00Z`));

	it('finds the longest run (earliest on ties)', () => {
		const s = listeningStreaks(
			days(
				'2026-01-01',
				'2026-01-02',
				'2026-01-05',
				'2026-01-06',
				'2026-01-07',
			),
			utc,
			Date.parse('2026-02-01T00:00:00Z'),
		);
		expect(s.longest).toEqual({
			days: 3,
			start: '2026-01-05',
			end: '2026-01-07',
		});
		expect(s.current).toBeNull();

		const tie = listeningStreaks(
			days('2026-01-01', '2026-01-02', '2026-01-04', '2026-01-05'),
			utc,
			Date.parse('2026-02-01T00:00:00Z'),
		);
		expect(tie.longest?.start).toBe('2026-01-01');
	});

	it('keeps the current streak alive through today and yesterday', () => {
		const events = days('2026-01-05', '2026-01-06', '2026-01-07');
		const today = listeningStreaks(
			events,
			utc,
			Date.parse('2026-01-07T20:00:00Z'),
		);
		expect(today.current).toEqual({
			days: 3,
			start: '2026-01-05',
			end: '2026-01-07',
		});
		const tomorrow = listeningStreaks(
			events,
			utc,
			Date.parse('2026-01-08T09:00:00Z'),
		);
		expect(tomorrow.current?.days).toBe(3);
		const later = listeningStreaks(
			events,
			utc,
			Date.parse('2026-01-09T09:00:00Z'),
		);
		expect(later.current).toBeNull();
	});

	it('counts days in the local time zone', () => {
		// 2026-12-08T03:00Z is still the 7th in Mexico City: one local day.
		const events = [
			play('A', 't', null, '2026-12-07T20:00:00Z'),
			play('A', 't', null, '2026-12-08T03:00:00Z'),
		];
		const now = Date.parse('2026-12-08T04:00:00Z');
		expect(listeningStreaks(events, mx, now).longest?.days).toBe(1);
		expect(listeningStreaks(events, utc, now).longest?.days).toBe(2);
	});

	it('handles no plays', () => {
		expect(listeningStreaks([], utc, 0)).toEqual({
			longest: null,
			current: null,
		});
	});
});

describe('listeningTime', () => {
	it('prefers own duration, then the lookup, then the fallback', () => {
		const events = [
			play('A', 'Known', null, '2026-01-01T00:00:00Z', 100_000),
			play('B', 'Looked Up', null, '2026-01-01T00:05:00Z'),
			play('C', 'Unknown', null, '2026-01-01T00:10:00Z'),
		];
		const lookup = durationLookup([
			{ artist: 'b', name: 'looked up', durationMs: 200_000 },
			{ artist: 'C', name: 'Unknown', durationMs: null },
		]);
		const time = listeningTime(events, lookup);
		expect(time.totalMs).toBe(100_000 + 200_000 + DEFAULT_TRACK_MS);
		expect(time.estimatedShare).toBeCloseTo(DEFAULT_TRACK_MS / time.totalMs);
	});

	it('is zero for no plays', () => {
		expect(listeningTime([])).toEqual({ totalMs: 0, estimatedShare: 0 });
	});
});
