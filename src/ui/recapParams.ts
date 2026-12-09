import type { TopPeriod } from '../sources/types';

/** Periods with their URL slug (readable links) and label. */
export const PERIODS: readonly {
	value: TopPeriod;
	slug: string;
	label: string;
}[] = [
	{ value: '7day', slug: '7-days', label: 'Last 7 days' },
	{ value: '1month', slug: '1-month', label: 'Last month' },
	{ value: '3month', slug: '3-months', label: 'Last 3 months' },
	{ value: '6month', slug: '6-months', label: 'Last 6 months' },
	{ value: '12month', slug: '12-months', label: 'Last 12 months' },
	{ value: 'overall', slug: 'all-time', label: 'All time' },
];

export const DEFAULT_PERIOD: TopPeriod = '1month';

export function periodLabel(period: TopPeriod): string {
	return PERIODS.find((p) => p.value === period)?.label ?? period;
}

export function isPeriod(value: string | null | undefined): value is TopPeriod {
	return PERIODS.some((p) => p.value === value);
}

/** URL slug -> period. Also accepts raw Last.fm values ("7day"). */
export function periodFromSlug(slug: string | undefined): TopPeriod | null {
	const match = PERIODS.find((p) => p.slug === slug || p.value === slug);
	return match?.value ?? null;
}

function slugFor(period: TopPeriod): string {
	return PERIODS.find((p) => p.value === period)!.slug;
}

/** Same rule as the proxy (api/lastfm.ts); keep both in sync. */
const USERNAME = /^[A-Za-z0-9_-]{2,32}$/;

export function isValidUsername(value: string | undefined): value is string {
	return value !== undefined && USERNAME.test(value);
}

export interface RecapParams {
	user: string;
	period: TopPeriod;
}

/** "/u/addvers1/7-days" */
export function recapPath({ user, period }: RecapParams): string {
	return `/u/${encodeURIComponent(user)}/${slugFor(period)}`;
}

/** Reads old links of the form "?user=...&period=...". */
export function parseLegacySearch(search: string): RecapParams | null {
	const query = new URLSearchParams(search);
	const user = query.get('user')?.trim();
	if (!isValidUsername(user)) return null;
	const period = query.get('period');
	return { user, period: isPeriod(period) ? period : DEFAULT_PERIOD };
}
