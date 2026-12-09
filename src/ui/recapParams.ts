import type { TopPeriod } from '../sources/types';

/**
 * Periods with their URL slug (readable, Spanish like the UI) and label.
 * `aliases` are older English slugs, still accepted and redirected.
 */
export const PERIODS: readonly {
	value: TopPeriod;
	slug: string;
	aliases: readonly string[];
	label: string;
	/** Compact label for the segmented bar. */
	short: string;
}[] = [
	{
		value: '7day',
		slug: '7-dias',
		aliases: ['7-days'],
		label: 'Últimos 7 días',
		short: '7 días',
	},
	{
		value: '1month',
		slug: '1-mes',
		aliases: ['1-month'],
		label: 'Último mes',
		short: '1 mes',
	},
	{
		value: '3month',
		slug: '3-meses',
		aliases: ['3-months'],
		label: 'Últimos 3 meses',
		short: '3 meses',
	},
	{
		value: '6month',
		slug: '6-meses',
		aliases: ['6-months'],
		label: 'Últimos 6 meses',
		short: '6 meses',
	},
	{
		value: '12month',
		slug: '12-meses',
		aliases: ['12-months'],
		label: 'Últimos 12 meses',
		short: '12 meses',
	},
	{
		value: 'overall',
		slug: 'siempre',
		aliases: ['all-time'],
		label: 'Desde siempre',
		short: 'Siempre',
	},
];

export const DEFAULT_PERIOD: TopPeriod = '1month';

export function periodLabel(period: TopPeriod): string {
	return PERIODS.find((p) => p.value === period)?.label ?? period;
}

export function isPeriod(value: string | null | undefined): value is TopPeriod {
	return PERIODS.some((p) => p.value === value);
}

/** URL slug -> period. Also accepts aliases and raw Last.fm values ("7day"). */
export function periodFromSlug(slug: string | undefined): TopPeriod | null {
	if (slug === undefined) return null;
	const match = PERIODS.find(
		(p) => p.slug === slug || p.value === slug || p.aliases.includes(slug),
	);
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

/** "/u/addvers1/7-dias" */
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
