import { describe, expect, it } from 'vitest';
import { createLocalTime, dayFromNumber, type LocalTimeFn } from './time';

const at = (iso: string) => Date.parse(iso);

/** Local day as "YYYY-MM-DD", plus hour and weekday, for readable asserts. */
function local(fn: LocalTimeFn, iso: string) {
	const t = fn(at(iso));
	return { day: dayFromNumber(t.dayNumber), hour: t.hour, weekday: t.weekday };
}

describe('createLocalTime', () => {
	it('converts UTC to the local day, hour and ISO weekday', () => {
		const mx = createLocalTime('America/Mexico_City'); // UTC-6, no DST
		expect(local(mx, '2026-12-08T03:30:00Z')).toMatchObject({
			day: '2026-12-07',
			hour: 21,
			weekday: 0, // Monday
		});
		const utc = createLocalTime('UTC');
		expect(local(utc, '2026-12-13T12:00:00Z')).toMatchObject({
			day: '2026-12-13',
			weekday: 6, // Sunday
		});
	});

	it('follows DST transitions', () => {
		const ny = createLocalTime('America/New_York'); // springs forward 2026-03-08
		expect(ny(at('2026-03-08T06:59:00Z')).hour).toBe(1); // 01:59 EST
		expect(ny(at('2026-03-08T07:00:00Z')).hour).toBe(3); // 03:00 EDT
		expect(ny(at('2026-07-01T16:00:00Z')).hour).toBe(12); // EDT, UTC-4
		// Falls back 2026-11-01: 01:xx happens twice.
		expect(ny(at('2026-11-01T05:59:00Z')).hour).toBe(1); // 01:59 EDT
		expect(ny(at('2026-11-01T06:00:00Z')).hour).toBe(1); // 01:00 EST
		expect(ny(at('2026-11-01T07:00:00Z')).hour).toBe(2); // 02:00 EST
	});

	it('handles 45-minute offsets', () => {
		const ktm = createLocalTime('Asia/Kathmandu'); // UTC+5:45
		expect(local(ktm, '2026-01-01T18:14:00Z')).toMatchObject({
			day: '2026-01-01',
			hour: 23,
		});
		expect(local(ktm, '2026-01-01T18:15:00Z')).toMatchObject({
			day: '2026-01-02',
			hour: 0,
		});
	});

	it('gives consecutive day numbers for consecutive local days', () => {
		const mx = createLocalTime('America/Mexico_City');
		const a = mx(at('2026-12-08T05:59:00Z')); // 23:59 on the 7th
		const b = mx(at('2026-12-08T06:00:00Z')); // 00:00 on the 8th
		expect(b.dayNumber - a.dayNumber).toBe(1);
		expect(dayFromNumber(b.dayNumber)).toBe('2026-12-08');
	});

	it('rejects unknown time zones', () => {
		expect(() => createLocalTime('Mars/Olympus_Mons')).toThrow(RangeError);
	});
});
