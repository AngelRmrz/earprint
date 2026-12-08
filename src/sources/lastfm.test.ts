import { describe, expect, it } from 'vitest';
import {
	recentTracksEmpty,
	recentTracksPage,
	recentTracksSingle,
	topAlbums,
	topArtists,
	topTracks,
	userInfo,
} from './__fixtures__/lastfm';
import {
	pickImage,
	toListenerProfile,
	toPlayPage,
	toTopAlbums,
	toTopArtists,
	toTopTracks,
} from './lastfm';

describe('toPlayPage', () => {
	it('drops the now-playing entry and converts plays', () => {
		const page = toPlayPage(recentTracksPage);
		expect(page).toEqual({
			page: 1,
			totalPages: 3,
			total: 402,
			events: [
				{
					track: 'Paper Satellites',
					artist: 'Glass Harbor',
					album: 'Low Orbit',
					playedAt: 1796758848000,
					source: 'lastfm',
				},
				{
					track: 'Untitled Demo',
					artist: 'Moth Radio',
					album: null,
					playedAt: 1796758600000,
					source: 'lastfm',
				},
			],
		});
	});

	it('handles an empty range', () => {
		expect(toPlayPage(recentTracksEmpty)).toEqual({
			events: [],
			page: 1,
			totalPages: 0,
			total: 0,
		});
	});

	it('accepts a single track object instead of an array', () => {
		const page = toPlayPage(recentTracksSingle);
		expect(page.events).toHaveLength(1);
		expect(page.events[0]?.playedAt).toBe(1700000000000);
	});
});

describe('pickImage', () => {
	it('prefers extralarge, then mega, then smaller sizes', () => {
		expect(toTopAlbums(topAlbums).items[0]?.imageUrl).toMatch(
			/300x300\/ccc333/,
		);
		// Only small, large and mega available: mega wins.
		expect(toTopArtists(topArtists).items[1]?.imageUrl).toMatch(
			/300x300\/bbb222/,
		);
	});

	it('treats the Last.fm placeholder and empty URLs as missing', () => {
		expect(toTopArtists(topArtists).items[0]?.imageUrl).toBeNull();
		expect(pickImage([{ size: 'large', '#text': '' }])).toBeNull();
		expect(pickImage(undefined)).toBeNull();
	});
});

describe('top lists', () => {
	it('converts top artists with ranks and numeric playcounts', () => {
		const list = toTopArtists(topArtists);
		expect(list.total).toBe(2);
		expect(list.items.map((a) => [a.rank, a.name, a.playcount])).toEqual([
			[1, 'Glass Harbor', 321],
			[2, 'Moth Radio', 87],
		]);
	});

	it('converts top tracks, mapping unknown duration to null', () => {
		const list = toTopTracks(topTracks);
		expect(list.total).toBe(1430);
		expect(list.items[0]).toMatchObject({
			name: 'Paper Satellites',
			artist: 'Glass Harbor',
			durationMs: 271_000,
		});
		expect(list.items[1]?.durationMs).toBeNull();
	});

	it('converts top albums', () => {
		expect(toTopAlbums(topAlbums).items[0]).toMatchObject({
			rank: 1,
			name: 'Low Orbit',
			artist: 'Glass Harbor',
			playcount: 423,
		});
	});
});

describe('toListenerProfile', () => {
	it('normalizes blank real name and "None" country to null', () => {
		expect(toListenerProfile(userInfo)).toEqual({
			username: 'sample_user',
			realName: null,
			url: 'https://www.last.fm/user/sample_user',
			imageUrl: expect.stringMatching(/ddd444/),
			country: null,
			playcount: 152254,
			registeredAt: 1037793040000,
		});
	});
});
