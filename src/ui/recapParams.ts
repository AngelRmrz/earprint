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

/** URL slug of a period ("7-dias"); also used in file names. */
export function periodSlug(period: TopPeriod): string {
	return PERIODS.find((p) => p.value === period)!.slug;
}

/** Same rule as the proxy (api/lastfm.ts); keep both in sync. */
const USERNAME = /^[A-Za-z0-9_-]{2,32}$/;

export function isValidUsername(value: string | undefined): value is string {
	return value !== undefined && USERNAME.test(value);
}

/**
 * top: Level 1, top lists (cheap, every period).
 * full: Level 2, the full recap from individual plays ("/resumen").
 */
export type RecapView = 'top' | 'full';

/** URL segment of the full recap. */
export const FULL_VIEW_SLUG = 'resumen';

export interface RecapParams {
	user: string;
	period: TopPeriod;
	/** Default "top". */
	view?: RecapView;
}

/** "/u/addvers1/7-dias", "/u/addvers1/7-dias/resumen" */
export function recapPath({ user, period, view = 'top' }: RecapParams): string {
	const base = `/u/${encodeURIComponent(user)}/${periodSlug(period)}`;
	return view === 'full' ? `${base}/${FULL_VIEW_SLUG}` : base;
}

/** Length of each rolling period in days, for the full recap. */
const PERIOD_DAYS: Partial<Record<TopPeriod, number>> = {
	'7day': 7,
	'1month': 30,
	'3month': 90,
	'6month': 180,
	'12month': 365,
};

/**
 * Periods the full recap supports. "Siempre" is left out: it would page
 * through a whole history (hundreds of throttled requests).
 */
export const FULL_RECAP_PERIODS = PERIODS.filter(
	(p) => PERIOD_DAYS[p.value] !== undefined,
);

/** Where an unsupported full-recap period goes instead. */
export const FULL_RECAP_FALLBACK: TopPeriod = '12month';

export function supportsFullRecap(period: TopPeriod): boolean {
	return PERIOD_DAYS[period] !== undefined;
}

/**
 * `to` is rounded down to this step, so the range (and its cache key) stays
 * the same for a while instead of changing on every visit.
 */
const RANGE_STEP_SECONDS = 10 * 60;

/**
 * Rolling window ending "now", in Unix seconds UTC, matching the top lists
 * of the same period. Null for periods without a fixed length ("overall").
 */
export function rollingRange(
	period: TopPeriod,
	nowMs: number,
): { from: number; to: number } | null {
	const days = PERIOD_DAYS[period];
	if (days === undefined) return null;
	const nowSeconds = Math.floor(nowMs / 1000);
	const to = nowSeconds - (nowSeconds % RANGE_STEP_SECONDS);
	return { from: to - days * 86_400, to };
}

/** Reads old links of the form "?user=...&period=...". */
export function parseLegacySearch(search: string): RecapParams | null {
	const query = new URLSearchParams(search);
	const user = query.get('user')?.trim();
	if (!isValidUsername(user)) return null;
	const period = query.get('period');
	return { user, period: isPeriod(period) ? period : DEFAULT_PERIOD };
}

const STAMPS: Record<TopPeriod, string> = {
	'7day': '7D',
	'1month': '1M',
	'3month': '3M',
	'6month': '6M',
	'12month': '12M',
	overall: '∞',
};

/** Poster-style period stamp ("1M", "∞"), shown top right and on exports. */
export const periodStamp = (period: TopPeriod) => STAMPS[period];
