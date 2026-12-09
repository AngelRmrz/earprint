import type { TopList } from '../sources/types';

/**
 * Level 1 insights from a source top list (e.g. Last.fm top artists for a
 * period). Top lists only include the requested page, so shares are relative
 * to the plays of the listed items, not to every play in the period.
 */
export interface TopListInsights<T> {
	items: (T & { share: number })[];
	/** Distinct entries in the whole period (artists, tracks or albums). */
	distinct: number;
	/** Plays of the listed items. */
	listedPlays: number;
	/** Share of listed plays held by the first entry and the top 5, 0..1. */
	topShare: number;
	top5Share: number;
}

export function topListInsights<T extends { playcount: number }>(
	list: TopList<T>,
): TopListInsights<T> {
	const listedPlays = list.items.reduce((sum, i) => sum + i.playcount, 0);
	const share = (plays: number) => (listedPlays > 0 ? plays / listedPlays : 0);
	const top5 = list.items.slice(0, 5).reduce((sum, i) => sum + i.playcount, 0);

	return {
		items: list.items.map((item) => ({
			...item,
			share: share(item.playcount),
		})),
		distinct: list.total,
		listedPlays,
		topShare: share(list.items[0]?.playcount ?? 0),
		top5Share: share(top5),
	};
}
