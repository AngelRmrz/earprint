/**
 * Spanish formatting for the full recap. Pure: no "now", no locale lookups
 * beyond Intl in "es", so tests are deterministic.
 */

const LOCALE = 'es';
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

export const formatCount = (n: number) =>
	new Intl.NumberFormat(LOCALE).format(n);

/** Pluralized count: `plural(1, 'escucha')` -> "1 escucha". */
export function plural(n: number, one: string, many = `${one}s`): string {
	return `${formatCount(n)} ${n === 1 ? one : many}`;
}

/** Listening time as a big number plus its unit: hours, or minutes under one hour. */
export function splitDuration(ms: number): { value: string; unit: string } {
	if (ms >= HOUR_MS) {
		const hours = Math.round(ms / HOUR_MS);
		return { value: formatCount(hours), unit: hours === 1 ? 'hora' : 'horas' };
	}
	const minutes = Math.round(ms / MINUTE_MS);
	return {
		value: formatCount(minutes),
		unit: minutes === 1 ? 'minuto' : 'minutos',
	};
}

/** "1 h 25 min", "42 min" */
export function formatShortDuration(ms: number): string {
	const totalMinutes = Math.round(ms / MINUTE_MS);
	const hours = Math.floor(totalMinutes / 60);
	const minutes = totalMinutes % 60;
	if (totalMinutes === 0) return ms > 0 ? '< 1 min' : '0 min';
	if (hours === 0) return `${minutes} min`;
	return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/** 0..23 -> "07:00" */
export const formatHour = (hour: number) =>
	`${String(hour).padStart(2, '0')}:00`;

/** 22 -> "22:00–23:00", 23 -> "23:00–00:00" */
export const formatHourRange = (hour: number) =>
	`${formatHour(hour)}–${formatHour((hour + 1) % 24)}`;

// 2024-01-01 was a Monday: index 0 = Monday, like the stats engine.
const weekdayName = (index: number, weekday: 'long' | 'narrow') =>
	new Intl.DateTimeFormat(LOCALE, { weekday, timeZone: 'UTC' }).format(
		Date.UTC(2024, 0, 1 + index),
	);

/** Monday-first weekday names: "lunes"..."domingo". */
export const WEEKDAYS_LONG = Array.from({ length: 7 }, (_, i) =>
	weekdayName(i, 'long'),
);

/**
 * Monday-first one-letter labels. Intl gives "M" for both martes and
 * miércoles; Spanish calendars use "X" for miércoles.
 */
export const WEEKDAYS_NARROW = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** "YYYY-MM-DD" -> "3 de noviembre", with the year when it differs from `refYear`. */
export function formatDay(day: string, refYear?: number): string {
	const [year, month, date] = day.split('-').map(Number) as [
		number,
		number,
		number,
	];
	return new Intl.DateTimeFormat(LOCALE, {
		day: 'numeric',
		month: 'long',
		year: refYear !== undefined && refYear !== year ? 'numeric' : undefined,
		timeZone: 'UTC',
	}).format(Date.UTC(year, month - 1, date));
}

/** Compact range for tiles: "3–9 nov", "27 sept – 10 oct" (Intl formatRange). */
export function formatDayRange(start: string, end: string): string {
	const toUtc = (day: string) => {
		const [y, m, d] = day.split('-').map(Number) as [number, number, number];
		return Date.UTC(y, m - 1, d);
	};
	if (start === end) return formatDayShort(start);
	return new Intl.DateTimeFormat(LOCALE, {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC',
	}).formatRange(toUtc(start), toUtc(end));
}

/** Average per day: one decimal under 10 ("0,3", "4,5"), whole above ("27"). */
export function formatRate(n: number): string {
	return new Intl.NumberFormat(LOCALE, {
		maximumFractionDigits: n < 10 ? 1 : 0,
	}).format(n);
}

/** Compact day for tight tiles: "8 dic", "31 dic 2025". */
export function formatDayShort(day: string, refYear?: number): string {
	const [year, month, date] = day.split('-').map(Number) as [
		number,
		number,
		number,
	];
	return new Intl.DateTimeFormat(LOCALE, {
		day: 'numeric',
		month: 'short',
		year: refYear !== undefined && refYear !== year ? 'numeric' : undefined,
		timeZone: 'UTC',
	})
		.format(Date.UTC(year, month - 1, date))
		.replace(/\.$/, '');
}
