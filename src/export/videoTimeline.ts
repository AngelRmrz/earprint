/**
 * Pure timeline of the video export: when each poster section appears and
 * which container format to record. No DOM here, so it is unit tested.
 *
 * The still image uses the same drawing code at `t = Infinity` (everything
 * revealed), so the last video frame and the PNG look the same.
 */

import { INTRO_END } from '../scenes/topTimeline';

export const VIDEO_FPS = 30;
/** Intro (~3 s) plus a hold long enough to read the poster. */
export const VIDEO_SECONDS = 8;
export const VIDEO_FRAMES = VIDEO_FPS * VIDEO_SECONDS;
/** The scene starts a moment after the title, so the eye follows it. */
export const SCENE_DELAY = 0.2;

export type PosterSection =
	| 'header'
	| 'title'
	| 'scene'
	| 'album'
	| 'primary'
	| 'secondary'
	| 'tiles'
	| 'footer';

/** Start of each section's reveal, seconds. Content follows the cards' intro. */
const STARTS: Record<PosterSection, number> = {
	header: 0,
	title: 0.15,
	scene: 0,
	album: SCENE_DELAY + INTRO_END * 0.75,
	primary: SCENE_DELAY + INTRO_END * 0.85,
	secondary: SCENE_DELAY + INTRO_END * 0.85 + 0.2,
	tiles: SCENE_DELAY + INTRO_END * 0.85 + 0.4,
	footer: SCENE_DELAY + INTRO_END + 0.3,
};

const REVEAL_SECONDS = 0.6;
/** Pixels a section rises while it fades in. */
const RISE = 28;

const easeOutCubic = (p: number) => 1 - (1 - p) ** 3;

export interface Reveal {
	alpha: number;
	offsetY: number;
}

/** Fade + rise of a section at time `t` (Infinity = fully shown). */
export function sectionReveal(t: number, section: PosterSection): Reveal {
	const p = Math.min(1, Math.max(0, (t - STARTS[section]) / REVEAL_SECONDS));
	const eased = easeOutCubic(p);
	return { alpha: eased, offsetY: (1 - eased) * RISE };
}

/** Scene time for poster time `t`. */
export const sceneTimeAt = (t: number) => Math.max(0, t - SCENE_DELAY);

/** When the whole poster is on screen (last reveal done). */
export const FULLY_SHOWN_AT =
	Math.max(...Object.values(STARTS)) + REVEAL_SECONDS;

export interface VideoType {
	mimeType: string;
	extension: 'mp4' | 'webm';
}

/**
 * MP4 first (what social apps accept everywhere; Safari and recent Chrome
 * record it), then WebM. Level 4.0 H.264 covers 1080x1920 at 30 fps.
 */
const CANDIDATES: readonly VideoType[] = [
	{ mimeType: 'video/mp4;codecs=avc1.640028', extension: 'mp4' },
	{ mimeType: 'video/mp4;codecs=avc1.4d0028', extension: 'mp4' },
	{ mimeType: 'video/mp4;codecs=avc1', extension: 'mp4' },
	{ mimeType: 'video/mp4', extension: 'mp4' },
	{ mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
	{ mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
	{ mimeType: 'video/webm', extension: 'webm' },
];

export function pickVideoType(
	isSupported: (mimeType: string) => boolean,
): VideoType | null {
	return CANDIDATES.find((c) => isSupported(c.mimeType)) ?? null;
}

/**
 * The container this browser can record a canvas into, or null (no video
 * export). Cheap: safe to call from the UI without loading the exporter.
 */
export function supportedVideoType(): VideoType | null {
	if (
		typeof MediaRecorder === 'undefined' ||
		typeof HTMLCanvasElement === 'undefined' ||
		typeof HTMLCanvasElement.prototype.captureStream !== 'function'
	) {
		return null;
	}
	return pickVideoType((type) => MediaRecorder.isTypeSupported(type));
}
