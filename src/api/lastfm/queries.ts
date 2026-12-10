import {
	infiniteQueryOptions,
	queryOptions,
	useInfiniteQuery,
	useQuery,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import type { PlayEvent, TopPeriod } from '../../sources/types';
import { lastfm, type TopListParams } from './methods';

/**
 * TanStack Query bindings for Last.fm. This is the API the UI uses.
 * Usernames are case-insensitive on Last.fm, so keys use the lowercased name.
 */

const TEN_MINUTES = 10 * 60 * 1000;

const userKey = (user: string) => user.trim().toLowerCase();

export const lastfmKeys = {
	all: ['lastfm'] as const,
	user: (user: string) => [...lastfmKeys.all, 'user', userKey(user)] as const,
	top: (kind: 'artists' | 'tracks' | 'albums', p: TopListParams) =>
		[...lastfmKeys.user(p.user), 'top', kind, p.period, p.limit ?? 50] as const,
	recent: (r: RecentRange) =>
		[...lastfmKeys.user(r.user), 'recent', r.from, r.to] as const,
};

export function listenerProfileQuery(user: string) {
	return queryOptions({
		queryKey: [...lastfmKeys.user(user), 'info'],
		queryFn: ({ signal }) => lastfm.getUserInfo(user.trim(), signal),
		staleTime: TEN_MINUTES,
		enabled: user.trim().length > 0,
	});
}

export function topArtistsQuery(params: TopListParams) {
	return queryOptions({
		queryKey: lastfmKeys.top('artists', params),
		queryFn: ({ signal }) => lastfm.getTopArtists(params, signal),
		staleTime: TEN_MINUTES,
		enabled: params.user.trim().length > 0,
	});
}

export function topTracksQuery(params: TopListParams) {
	return queryOptions({
		queryKey: lastfmKeys.top('tracks', params),
		queryFn: ({ signal }) => lastfm.getTopTracks(params, signal),
		staleTime: TEN_MINUTES,
		enabled: params.user.trim().length > 0,
	});
}

export function topAlbumsQuery(params: TopListParams) {
	return queryOptions({
		queryKey: lastfmKeys.top('albums', params),
		queryFn: ({ signal }) => lastfm.getTopAlbums(params, signal),
		staleTime: TEN_MINUTES,
		enabled: params.user.trim().length > 0,
	});
}

export interface RecentRange {
	user: string;
	/** Unix seconds UTC, inclusive. */
	from: number;
	/** Unix seconds UTC. */
	to: number;
}

export function recentPlaysQuery(range: RecentRange) {
	const closedRange = range.to * 1000 < Date.now() - 60 * 60 * 1000;
	return infiniteQueryOptions({
		queryKey: lastfmKeys.recent(range),
		queryFn: ({ pageParam, signal }) =>
			lastfm.getRecentTracksPage(
				{ ...range, user: range.user.trim(), page: pageParam },
				signal,
			),
		initialPageParam: 1,
		getNextPageParam: (last) =>
			last.page < last.totalPages ? last.page + 1 : undefined,
		// A range that ended over an hour ago will not change; keep it. An open
		// one is reloaded at most every ten minutes: it can be hundreds of pages.
		staleTime: closedRange ? Infinity : TEN_MINUTES,
		enabled: range.user.trim().length > 0 && range.from < range.to,
	});
}

export const useListenerProfile = (user: string) =>
	useQuery(listenerProfileQuery(user));

export const useTopArtists = (params: TopListParams) =>
	useQuery(topArtistsQuery(params));

export const useTopTracks = (params: TopListParams) =>
	useQuery(topTracksQuery(params));

export const useTopAlbums = (params: TopListParams) =>
	useQuery(topAlbumsQuery(params));

export interface RecentPlaysProgress {
	loadedPages: number;
	totalPages: number;
	/** Plays loaded so far, and in the whole range (0 until the first page). */
	loadedPlays: number;
	totalPlays: number;
	/** 0..1, for progress bars. */
	ratio: number;
	done: boolean;
}

/**
 * Loads every play in a range, fetching page after page automatically
 * (throttled by the client) and exposing progress for large histories.
 * Fetching stops on error; `refetch` or `fetchNextPage` resumes it.
 */
export function useRecentPlays(range: RecentRange) {
	const query = useInfiniteQuery(recentPlaysQuery(range));
	const { hasNextPage, isFetchingNextPage, isError, fetchNextPage } = query;

	useEffect(() => {
		if (hasNextPage && !isFetchingNextPage && !isError) {
			void fetchNextPage();
		}
	}, [hasNextPage, isFetchingNextPage, isError, fetchNextPage]);

	const pages = query.data?.pages ?? [];
	const events: PlayEvent[] = pages.flatMap((page) => page.events);
	const totalPages = pages[0]?.totalPages ?? 0;
	const done = query.isSuccess && !hasNextPage;
	const progress: RecentPlaysProgress = {
		loadedPages: pages.length,
		totalPages,
		loadedPlays: events.length,
		totalPlays: pages[0]?.total ?? 0,
		ratio: done ? 1 : totalPages > 0 ? pages.length / totalPages : 0,
		done,
	};

	return { ...query, events, progress };
}

export type { TopPeriod };
