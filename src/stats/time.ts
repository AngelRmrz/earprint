/**
 * Local-time helpers. Plays are stored as UTC epoch ms; patterns (hour of
 * day, weekday, streaks) must be computed in the listener's time zone.
 *
 * Offsets come from Intl, which is slow per call, so they are cached:
 * - per UTC day, when the offset is the same at the start and the end of the
 *   day (every day except DST transition days);
 * - per 15-minute bucket on transition days. Every UTC offset and every DST
 *   transition in the IANA database falls on a multiple of 15 minutes, so
 *   this is exact.
 */

const BUCKET_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

export interface LocalTime {
	/**
	 * Days since 1970-01-01 for the local calendar day (for streak math).
	 * Use `dayFromNumber` to get "YYYY-MM-DD".
	 */
	dayNumber: number;
	/** 0..23 */
	hour: number;
	/** 0 = Monday .. 6 = Sunday (ISO order). */
	weekday: number;
}

export type LocalTimeFn = (playedAt: number) => LocalTime;

/** Throws a RangeError for an unknown IANA time zone. */
export function createLocalTime(timeZone: string): LocalTimeFn {
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
	});
	/** UTC day number -> offset, or null when it changes during that day. */
	const dayOffsets = new Map<number, number | null>();
	const bucketOffsets = new Map<number, number>();

	function offsetAt(bucketStart: number): number {
		const parts: Record<string, number> = {};
		for (const part of formatter.formatToParts(bucketStart)) {
			if (part.type !== 'literal') parts[part.type] = Number(part.value);
		}
		const localAsUtc = Date.UTC(
			parts.year!,
			parts.month! - 1,
			parts.day!,
			parts.hour!,
			parts.minute!,
		);
		return localAsUtc - bucketStart;
	}

	function offsetFor(playedAt: number): number {
		const utcDay = Math.floor(playedAt / DAY_MS);
		let dayOffset = dayOffsets.get(utcDay);
		if (dayOffset === undefined) {
			const atStart = offsetAt(utcDay * DAY_MS);
			const atEnd = offsetAt((utcDay + 1) * DAY_MS - BUCKET_MS);
			dayOffset = atStart === atEnd ? atStart : null;
			dayOffsets.set(utcDay, dayOffset);
		}
		if (dayOffset !== null) return dayOffset;

		// Transition day: resolve per 15-minute bucket.
		const bucket = Math.floor(playedAt / BUCKET_MS) * BUCKET_MS;
		let offset = bucketOffsets.get(bucket);
		if (offset === undefined) {
			offset = offsetAt(bucket);
			bucketOffsets.set(bucket, offset);
		}
		return offset;
	}

	return function localTime(playedAt: number): LocalTime {
		const offset = offsetFor(playedAt);
		// Plain arithmetic on local epoch ms: no Date objects in the hot path.
		const localMs = playedAt + offset;
		const dayNumber = Math.floor(localMs / DAY_MS);
		return {
			dayNumber,
			hour: Math.floor((localMs - dayNumber * DAY_MS) / HOUR_MS),
			// 1970-01-01 was a Thursday (ISO index 3).
			weekday: (((dayNumber + 3) % 7) + 7) % 7,
		};
	};
}

/** "YYYY-MM-DD" for a day number (inverse of LocalTime.dayNumber). */
export function dayFromNumber(dayNumber: number): string {
	return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
}
