/**
 * Pure timeline for the Top scene: where each cover card is at time `t`.
 * No three.js here, so it is unit tested and reusable by the video export.
 *
 * Layout: up to 5 cards on a shallow arc, #1 in the center and in front,
 * then alternating left/right. Cards rise in one by one, then float.
 */

export const MAX_CARDS = 5;
/** Delay between card entrances, seconds. */
export const STAGGER = 0.35;
/** Duration of one card's entrance, seconds. */
export const ARRIVE = 1.1;
/** When the last possible card has fully arrived. */
export const INTRO_END = (MAX_CARDS - 1) * STAGGER + ARRIVE;

const ARC_RADIUS = 5;
const ARC_STEP = 0.36; // radians between slots
/** Rank -> slot on the arc: center, left, right, far left, far right. */
const SLOTS = [0, -1, 1, -2, 2] as const;

export interface CardPose {
	x: number;
	y: number;
	z: number;
	rotationY: number;
	scale: number;
	opacity: number;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Overshoots slightly, then settles: a bouncy, "bubbly" arrival. */
export function easeOutBack(p: number): number {
	const c1 = 1.70158;
	const c3 = c1 + 1;
	return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2;
}

export function cardPose(t: number, rank: number): CardPose {
	const slot = SLOTS[rank] ?? 0;
	const progress = clamp01((t - rank * STAGGER) / ARRIVE);
	const eased = easeOutBack(progress);
	const settled = Math.max(0, t - (rank * STAGGER + ARRIVE));

	// Gentle idle motion once settled, phase-shifted per card.
	const sway = Math.sin(settled * 0.4) * 0.06 * clamp01(settled);
	const bob = Math.sin(settled * 1.3 + rank * 1.7) * 0.07 * clamp01(settled);

	const angle = slot * ARC_STEP + sway;
	const front = rank === 0 ? 0.6 : 0;

	return {
		x: Math.sin(angle) * ARC_RADIUS,
		y: lerp(-3.2, 0, eased) + bob + (rank === 0 ? 0.15 : 0),
		z: Math.cos(angle) * ARC_RADIUS - ARC_RADIUS + front,
		rotationY: -angle * 0.9,
		scale: lerp(0.55, rank === 0 ? 1.25 : 1, eased),
		opacity: clamp01(progress / 0.35),
	};
}

export interface AuraPose {
	/** Uniform scale of the arches. */
	scale: number;
	opacity: number;
}

/**
 * The aura rises with the first card, then "breathes" slowly.
 * Same `t` as the cards, so it is exportable frame by frame.
 */
export function auraPose(t: number): AuraPose {
	const progress = clamp01(t / (ARRIVE * 1.4));
	const settled = Math.max(0, t - ARRIVE * 1.4);
	const breath = Math.sin(settled * 0.6) * 0.025 * clamp01(settled);
	return {
		scale: lerp(0.7, 1, easeOutCubic(progress)) + breath,
		opacity: clamp01(progress * 1.2) * 0.9,
	};
}

export function easeOutCubic(p: number): number {
	return 1 - (1 - p) ** 3;
}

/** Camera of the Top scene, shared by the live canvas and the export. */
export const SCENE_CAMERA = {
	position: [0, 0, 6.2] as [number, number, number],
	fov: 45,
};
