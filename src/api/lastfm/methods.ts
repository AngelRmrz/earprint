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
		async getUserInfo(
			user: string,
			signal?: AbortSignal,
		): Promise<ListenerProfile> {
			const raw = await request<RawUserInfoResponse>(
				'user.getInfo',
				{ user },
				signal,
			);
			return toListenerProfile(raw);
		},

		async getTopArtists(
			{ user, period, limit = 50 }: TopListParams,
			signal?: AbortSignal,
		): Promise<TopList<TopArtist>> {
			const raw = await request<RawTopArtistsResponse>(
				'user.getTopArtists',
				{ user, period, limit },
				signal,
			);
			return toTopArtists(raw);
		},

		async getTopTracks(
			{ user, period, limit = 50 }: TopListParams,
			signal?: AbortSignal,
		): Promise<TopList<TopTrack>> {
			const raw = await request<RawTopTracksResponse>(
				'user.getTopTracks',
				{ user, period, limit },
				signal,
			);
			return toTopTracks(raw);
		},

		async getTopAlbums(
			{ user, period, limit = 50 }: TopListParams,
			signal?: AbortSignal,
		): Promise<TopList<TopAlbum>> {
			const raw = await request<RawTopAlbumsResponse>(
				'user.getTopAlbums',
				{ user, period, limit },
				signal,
			);
			return toTopAlbums(raw);
		},

		async getRecentTracksPage(
			{ user, from, to, page }: RecentTracksParams,
			signal?: AbortSignal,
		): Promise<PlayPage> {
			const raw = await request<RawRecentTracksResponse>(
				'user.getRecentTracks',
				{ user, from, to, page, limit: RECENT_TRACKS_PAGE_SIZE },
				signal,
			);
			return toPlayPage(raw);
		},
	};
}

export const lastfm = createLastfmMethods();
