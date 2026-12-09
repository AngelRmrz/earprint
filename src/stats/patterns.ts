import type { PlayEvent } from '../sources/types';
import { dayFromNumber, type LocalTimeFn } from './time';

export interface ListeningPatterns {
	/** Plays per local hour, index 0..23. */
	byHour: number[];
	/** Plays per weekday, index 0 = Monday .. 6 = Sunday. */
	byWeekday: number[];
	/** Plays per local calendar day ("YYYY-MM-DD"), only days with plays. */
	byDay: Record<string, number>;
	/** Hour with most plays (earliest on ties), or null with no plays. */
	peakHour: number | null;
	/** Weekday with most plays (Monday first on ties), or null. */
	peakWeekday: number | null;
	/** Day with most plays (earliest on ties), or null. */
	peakDay: { day: string; plays: number } | null;
	/** Number of distinct local days with at least one play. */
	activeDays: number;
}

function argMax(values: number[]): number | null {
	let best: number | null = null;
	values.forEach((v, i) => {
		if (v > 0 && (best === null || v > values[best]!)) best = i;
	});
	return best;
}

export function listeningPatterns(
	events: readonly PlayEvent[],
	localTime: LocalTimeFn,
): ListeningPatterns {
	const byHour = Array<number>(24).fill(0);
	const byWeekday = Array<number>(7).fill(0);
	const byDayNumber = new Map<number, number>();

	for (const e of events) {
		const t = localTime(e.playedAt);
		byHour[t.hour]!++;
		byWeekday[t.weekday]!++;
		byDayNumber.set(t.dayNumber, (byDayNumber.get(t.dayNumber) ?? 0) + 1);
	}

	const days = [...byDayNumber.entries()].sort((a, b) => a[0] - b[0]);
	let peakDay: ListeningPatterns['peakDay'] = null;
	for (const [dayNumber, plays] of days) {
		if (!peakDay || plays > peakDay.plays) {
			peakDay = { day: dayFromNumber(dayNumber), plays };
		}
	}

	return {
		byHour,
		byWeekday,
		byDay: Object.fromEntries(
			days.map(([dayNumber, plays]) => [dayFromNumber(dayNumber), plays]),
		),
		peakHour: argMax(byHour),
		peakWeekday: argMax(byWeekday),
		peakDay,
		activeDays: days.length,
	};
}
