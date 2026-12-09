import { describe, expect, it } from 'vitest';
import { createLiveClock, fixedClock } from './clock';
import { fallbackGradient, hashString, initials } from './palette';
import {
	ARRIVE,
	INTRO_END,
	MAX_CARDS,
	STAGGER,
	cardPose,
	easeOutBack,
	auraPose,
} from './topTimeline';

describe('cardPose', () => {
	it('starts below and invisible, ends settled and visible', () => {
		const start = cardPose(0, 0);
		expect(start.opacity).toBe(0);
		expect(start.y).toBeLessThan(-3);

		const end = cardPose(ARRIVE, 0);
		expect(end.opacity).toBe(1);
		expect(end.y).toBeCloseTo(0.15); // #1 sits slightly higher
		expect(end.scale).toBeCloseTo(1.25); // and bigger
	});

	it('staggers entrances by rank', () => {
		// At the moment card 2 starts, card 1 is already on its way.
		const t = 2 * STAGGER;
		expect(cardPose(t, 2).opacity).toBe(0);
		expect(cardPose(t, 1).opacity).toBeGreaterThan(0);
	});

	it('puts #1 in the center and front, then alternates sides', () => {
		const t = INTRO_END;
		const poses = Array.from({ length: MAX_CARDS }, (_, rank) =>
			cardPose(t, rank),
		);
		// The whole arc sways a little, so #1 is near (not exactly at) center.
		expect(Math.abs(poses[0]!.x)).toBeLessThan(Math.abs(poses[1]!.x) / 4);
		expect(poses[1]!.x).toBeLessThan(0);
		expect(poses[2]!.x).toBeGreaterThan(0);
		expect(poses[3]!.x).toBeLessThan(poses[1]!.x);
		expect(poses[4]!.x).toBeGreaterThan(poses[2]!.x);
		for (const p of poses.slice(1)) expect(poses[0]!.z).toBeGreaterThan(p.z);
	});

	it('is a pure function of t (same input, same pose)', () => {
		expect(cardPose(3.21, 2)).toEqual(cardPose(3.21, 2));
	});

	it('keeps moving gently after the intro (idle float)', () => {
		const a = cardPose(INTRO_END + 1, 1);
		const b = cardPose(INTRO_END + 2, 1);
		expect(a.y).not.toBeCloseTo(b.y, 5);
		expect(Math.abs(a.y - b.y)).toBeLessThan(0.2);
	});

	it('easeOutBack overshoots and lands on 1', () => {
		expect(easeOutBack(0)).toBeCloseTo(0);
		expect(easeOutBack(1)).toBeCloseTo(1);
		expect(Math.max(...[0.6, 0.7, 0.8].map(easeOutBack))).toBeGreaterThan(1);
	});
});

describe('clocks', () => {
	it('live clock reports seconds since creation', () => {
		let now = 1_000;
		const clock = createLiveClock(() => now);
		now += 2_500;
		expect(clock.getTime()).toBe(2.5);
	});

	it('fixed clock never moves', () => {
		expect(fixedClock(4).getTime()).toBe(4);
	});
});

describe('fallback visuals', () => {
	it('gives the same gradient to the same name, case-insensitively', () => {
		expect(fallbackGradient('Daft Punk')).toEqual(
			fallbackGradient('daft punk'),
		);
		expect(hashString('a')).not.toBe(hashString('b'));
	});

	it('builds initials from up to two words', () => {
		expect(initials('Daft Punk')).toBe('DP');
		expect(initials('björk')).toBe('B');
		expect(initials('The Velvet Underground')).toBe('TV');
		expect(initials('!!!')).toBe('♪');
		expect(initials('  ')).toBe('♪');
		expect(initials('2Pac')).toBe('2');
	});
});

describe('auraPose', () => {
	it('rises from hidden to full size, then breathes gently', () => {
		const start = auraPose(0);
		expect(start.opacity).toBe(0);
		expect(start.scale).toBeCloseTo(0.7);
		const settled = auraPose(INTRO_END);
		expect(settled.opacity).toBeCloseTo(0.9);
		for (let t = INTRO_END; t < INTRO_END + 20; t += 0.5) {
			expect(Math.abs(auraPose(t).scale - 1)).toBeLessThanOrEqual(0.025);
		}
	});

	it('is deterministic for the same t (frame-by-frame export)', () => {
		expect(auraPose(3.21)).toEqual(auraPose(3.21));
	});
});
