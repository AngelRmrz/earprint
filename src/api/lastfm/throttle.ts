/**
 * Spaces out calls so that at most one starts every `minIntervalMs`.
 * Last.fm asks clients to stay under 5 requests per second on average.
 *
 * Usage: `await throttle()` before each request. Calls are served in order.
 */
export function createThrottle(
	minIntervalMs: number,
	now: () => number = Date.now,
	sleep: (ms: number) => Promise<void> = (ms) =>
		new Promise((resolve) => setTimeout(resolve, ms)),
): () => Promise<void> {
	let nextSlot = 0;

	return async function throttle() {
		const current = now();
		const slot = Math.max(current, nextSlot);
		nextSlot = slot + minIntervalMs;
		if (slot > current) {
			await sleep(slot - current);
		}
	};
}
