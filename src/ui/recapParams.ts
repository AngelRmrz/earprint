import type { TopPeriod } from '../sources/types';

export const PERIODS: readonly { value: TopPeriod; label: string }[] = [
	{ value: '7day', label: 'Last 7 days' },
	{ value: '1month', label: 'Last month' },
	{ value: '3month', label: 'Last 3 months' },
	{ value: '6month', label: 'Last 6 months' },
	{ value: '12month', label: 'Last 12 months' },
	{ value: 'overall', label: 'All time' },
];

export const DEFAULT_PERIOD: TopPeriod = '1month';

export function periodLabel(period: TopPeriod): string {
	return PERIODS.find((p) => p.value === period)?.label ?? period;
}

export function isPeriod(value: string | null): value is TopPeriod {
	return PERIODS.some((p) => p.value === value);
}

/** Same rule as the proxy (api/lastfm.ts); keep both in sync. */
const USERNAME = /^[A-Za-z0-9_-]{2,32}$/;

export function isValidUsername(value: string): boolean {
	return USERNAME.test(value);
}

export interface RecapParams {
	user: string;
	period: TopPeriod;
}

/** Reads `?user=...&period=...`. Invalid or missing user -> null. */
export function parseRecapParams(search: string): RecapParams | null {
	const query = new URLSearchParams(search);
	const user = query.get('user')?.trim() ?? '';
	if (!isValidUsername(user)) return null;
	const period = query.get('period');
	return { user, period: isPeriod(period) ? period : DEFAULT_PERIOD };
}

export function toSearch(params: RecapParams | null): string {
	if (!params) return '';
	return `?${new URLSearchParams({ user: params.user, period: params.period })}`;
}
