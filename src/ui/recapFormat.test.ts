import { describe, expect, it } from 'vitest';
import {
	WEEKDAYS_LONG,
	formatDay,
	formatDayRange,
	formatDayShort,
	formatHour,
	formatHourRange,
	formatRate,
	formatShortDuration,
	plural,
	splitDuration,
} from './recapFormat';

describe('recap formatting', () => {
	it('splits listening time into hours or minutes', () => {
		expect(splitDuration(126.4 * 3_600_000)).toEqual({
			value: '126',
			unit: 'horas',
		});
		expect(splitDuration(3_600_000)).toEqual({ value: '1', unit: 'hora' });
		expect(splitDuration(42 * 60_000)).toEqual({
			value: '42',
			unit: 'minutos',
		});
	});

	it('formats short durations', () => {
		expect(formatShortDuration(85 * 60_000)).toBe('1 h 25 min');
		expect(formatShortDuration(120 * 60_000)).toBe('2 h');
		expect(formatShortDuration(42 * 60_000)).toBe('42 min');
		expect(formatShortDuration(20_000)).toBe('< 1 min');
	});

	it('pluralizes counts', () => {
		expect(plural(1, 'escucha')).toBe('1 escucha');
		expect(plural(3, 'día')).toBe('3 días');
	});

	it('formats hours and wraps at midnight', () => {
		expect(formatHour(7)).toBe('07:00');
		expect(formatHourRange(23)).toBe('23:00–00:00');
	});

	it('names weekdays Monday first', () => {
		expect(WEEKDAYS_LONG[0]).toBe('lunes');
		expect(WEEKDAYS_LONG[6]).toBe('domingo');
	});

	it('formats days, adding the year only when it differs', () => {
		expect(formatDay('2026-11-03', 2026)).toBe('3 de noviembre');
		expect(formatDay('2025-12-31', 2026)).toBe('31 de diciembre de 2025');
	});

	it('formats day ranges', () => {
		expect(formatDayRange('2026-11-03', '2026-11-03')).toBe('3 nov');
		expect(formatDayRange('2026-11-03', '2026-11-09')).toMatch(/^3.+9 nov.?$/);
	});
});

describe('compact formatting', () => {
	it('keeps a decimal for small daily averages', () => {
		expect(formatRate(24 / 90)).toBe('0,3');
		expect(formatRate(27.4)).toBe('27');
	});

	it('formats compact days', () => {
		expect(formatDayShort('2026-12-08', 2026)).toBe('8 dic');
		expect(formatDayShort('2025-12-31', 2026)).toMatch(/^31 dic.* 2025$/);
	});
});
