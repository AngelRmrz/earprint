import type { PlayEvent } from '../sources/types';
import { dayFromNumber, type LocalTimeFn } from './time';

export interface Streak {
	/** Consecutive local days with at least one play. */
	days: number;
	/** First and last day, "YYYY-MM-DD". */
	start: string;
	end: string;
}

export interface Streaks {
	/** Longest run of consecutive listening days (earliest on ties). */
	longest: Streak | null;
	/**
	 * Run that is still alive at `now`: it ends today or yesterday (today may
	 * not have plays yet). Null if the last play is older than that.
	 */
	current: Streak | null;
}

export function listeningStreaks(
	events: readonly PlayEvent[],
	localTime: LocalTimeFn,
	now: number,
): Streaks {
	const dayNumbers = [
		...new Set(events.map((e) => localTime(e.playedAt).dayNumber)),
	].sort((a, b) => a - b);
	if (dayNumbers.length === 0) return { longest: null, current: null };

	const toStreak = (first: number, last: number): Streak => ({
		days: last - first + 1,
		start: dayFromNumber(first),
		end: dayFromNumber(last),
	});

	let longest = toStreak(dayNumbers[0]!, dayNumbers[0]!);
	let runStart = dayNumbers[0]!;
	for (let i = 1; i <= dayNumbers.length; i++) {
		const day = dayNumbers[i];
		const previous = dayNumbers[i - 1]!;
		if (day === previous + 1) continue;
		// Run [runStart, previous] ended.
		if (previous - runStart + 1 > longest.days) {
			longest = toStreak(runStart, previous);
		}
		if (day !== undefined) runStart = day;
	}

	const lastDay = dayNumbers[dayNumbers.length - 1]!;
	const today = localTime(now).dayNumber;
	const current = today - lastDay <= 1 ? toStreak(runStart, lastDay) : null;

	return { longest, current };
}
