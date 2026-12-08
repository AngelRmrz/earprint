import { describe, expect, it } from 'vitest';
import { createThrottle } from './throttle';

describe('createThrottle', () => {
	it('spaces consecutive calls by the minimum interval', async () => {
		let clock = 1_000;
		const waits: number[] = [];
		const throttle = createThrottle(
			250,
			() => clock,
			async (ms) => {
				waits.push(ms);
			},
		);

		await Promise.all([throttle(), throttle(), throttle()]);
		expect(waits).toEqual([250, 500]);

		// After enough idle time, the next call goes through immediately.
		clock += 10_000;
		await throttle();
		expect(waits).toEqual([250, 500]);
	});
});
