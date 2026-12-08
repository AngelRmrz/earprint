import {
	toListenerProfile,
	toPlayPage,
	toTopAlbums,
	toTopArtists,
	toTopTracks,
} from '../../sources/lastfm';
import type {
	ListenerProfile,
	PlayPage,
	TopAlbum,
	TopArtist,
	TopList,
	TopPeriod,
	TopTrack,
} from '../../sources/types';
import { requestLastfm, type LastfmRequester } from './client';
import type {
	RawRecentTracksResponse,
	RawTopAlbumsResponse,
	RawTopArtistsResponse,
	RawTopTracksResponse,
	RawUserInfoResponse,
} from './types';

/** Last.fm's maximum page size for user.getRecentTracks. */
export const RECENT_TRACKS_PAGE_SIZE = 200;

export interface TopListParams {
	user: string;
	period: TopPeriod;
	limit?: number;
}

export interface RecentTracksParams {
	user: string;
	/** Range start, Unix seconds UTC (inclusive). */
	from: number;
	/**
	 * Range end, Unix seconds UTC. Required so pages stay stable while
	 * paginating: without it, new scrobbles would shift every page.
	 */
	to: number;
	page: number;
}

/**
 * Typed Last.fm methods. Each returns data already converted to the common
 * model. `request` is injectable for tests.
 */
export function createLastfmMethods(request: LastfmRequester = requestLastfm) {
	return {
		getUserInfo(user: string, signal?: AbortSignal): Promise<ListenerProfile> {
			return request<RawUserInfoResponse>(
				'user.getInfo',
				{ user },
				signal,
			).then((raw) => toListenerProfile(raw));
		},

		getTopArtists(
			{ user, period, limit = 50 }: TopListParams,
			signal?: AbortSignal,
		): Promise<TopList<TopArtist>> {
			return request<RawTopArtistsResponse>(
				'user.getTopArtists',
				{ user, period, limit },
				signal,
			).then((raw) => toTopArtists(raw));
		},

		getTopTracks(
			{ user, period, limit = 50 }: TopListParams,
			signal?: AbortSignal,
		): Promise<TopList<TopTrack>> {
			return request<RawTopTracksResponse>(
				'user.getTopTracks',
				{ user, period, limit },
				signal,
			).then((raw) => toTopTracks(raw));
		},

		getTopAlbums(
			{ user, period, limit = 50 }: TopListParams,
			signal?: AbortSignal,
		): Promise<TopList<TopAlbum>> {
			return request<RawTopAlbumsResponse>(
				'user.getTopAlbums',
				{ user, period, limit },
				signal,
			).then((raw) => toTopAlbums(raw));
		},

		getRecentTracksPage(
			{ user, from, to, page }: RecentTracksParams,
			signal?: AbortSignal,
		): Promise<PlayPage> {
			return request<RawRecentTracksResponse>(
				'user.getRecentTracks',
				{ user, from, to, page, limit: RECENT_TRACKS_PAGE_SIZE },
				signal,
			).then((raw) => toPlayPage(raw));
		},
	};
}

export const lastfm = createLastfmMethods();
