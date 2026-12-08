import { QueryClient } from '@tanstack/react-query';
import { LastfmError, isRetryableError } from './lastfm/errors';

const MAX_RETRIES = 4;
const MAX_DELAY_MS = 30_000;

/**
 * Exponential backoff with jitter. Rate-limit errors (Last.fm 29) start
 * from a longer base delay.
 */
export function retryDelay(attempt: number, error: unknown): number {
	const base =
		error instanceof LastfmError && error.kind === 'rate-limited'
			? 2_000
			: 1_000;
	const delay = Math.min(base * 2 ** attempt, MAX_DELAY_MS);
	return delay / 2 + Math.random() * (delay / 2);
}

export function shouldRetry(failureCount: number, error: unknown): boolean {
	return failureCount < MAX_RETRIES && isRetryableError(error);
}

export function createQueryClient(): QueryClient {
	return new QueryClient({
		defaultOptions: {
			queries: {
				retry: shouldRetry,
				retryDelay,
				refetchOnWindowFocus: false,
			},
		},
	});
}
