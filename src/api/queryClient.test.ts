import { describe, expect, it } from 'vitest';
import { LastfmError } from './lastfm/errors';
import { retryDelay, shouldRetry } from './queryClient';

const rateLimited = new LastfmError('rate-limited', 'x', { code: 29 });
const notFound = new LastfmError('user-not-found', 'x', { code: 6 });

describe('retry policy', () => {
	it('retries transient errors up to 4 times', () => {
		expect(shouldRetry(0, rateLimited)).toBe(true);
		expect(shouldRetry(3, rateLimited)).toBe(true);
		expect(shouldRetry(4, rateLimited)).toBe(false);
	});

	it('never retries permanent or unknown errors', () => {
		expect(shouldRetry(0, notFound)).toBe(false);
		expect(shouldRetry(0, new Error('boom'))).toBe(false);
	});

	it('backs off exponentially, longer for rate limits, capped at 30s', () => {
		const unavailable = new LastfmError('unavailable', 'x');
		for (let attempt = 0; attempt < 8; attempt++) {
			const cap = Math.min(1_000 * 2 ** attempt, 30_000);
			const d = retryDelay(attempt, unavailable);
			expect(d).toBeGreaterThanOrEqual(cap / 2);
			expect(d).toBeLessThanOrEqual(cap);
		}
		expect(retryDelay(0, rateLimited)).toBeGreaterThanOrEqual(1_000);
		expect(retryDelay(10, rateLimited)).toBeLessThanOrEqual(30_000);
	});
});
