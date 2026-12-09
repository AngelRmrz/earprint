/**
 * Scenes never animate on their own: every frame reads the time `t`
 * (seconds) from a clock. Live, the clock follows real time; for video
 * export, a manual clock is stepped frame by frame.
 */
export interface SceneClock {
	getTime(): number;
}

/** Real time since creation. */
export function createLiveClock(
	now: () => number = () => performance.now(),
): SceneClock {
	const start = now();
	return { getTime: () => (now() - start) / 1000 };
}

/** Always returns the same `t` (reduced motion, thumbnails, tests). */
export function fixedClock(t: number): SceneClock {
	return { getTime: () => t };
}
