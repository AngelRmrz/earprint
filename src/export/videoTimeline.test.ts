import { describe, expect, it } from 'vitest';
import {
	FULLY_SHOWN_AT,
	VIDEO_FRAMES,
	VIDEO_SECONDS,
	pickVideoType,
	sceneTimeAt,
	sectionReveal,
	type PosterSection,
} from './videoTimeline';

const SECTIONS: PosterSection[] = [
	'header',
	'title',
	'scene',
	'album',
	'primary',
	'secondary',
	'tiles',
	'footer',
];

describe('video timeline', () => {
	it('starts hidden (except header and scene) and ends fully shown', () => {
		expect(sectionReveal(0, 'title').alpha).toBe(0);
		expect(sectionReveal(0, 'footer').alpha).toBe(0);
		for (const section of SECTIONS) {
			expect(sectionReveal(Infinity, section)).toEqual({
				alpha: 1,
				offsetY: 0,
			});
			expect(sectionReveal(FULLY_SHOWN_AT, section).alpha).toBe(1);
		}
	});

	it('rises while it fades in', () => {
		const half = sectionReveal(0.3, 'header');
		expect(half.alpha).toBeGreaterThan(0);
		expect(half.alpha).toBeLessThan(1);
		expect(half.offsetY).toBeGreaterThan(0);
	});

	it('reveals content after the cards, credits last', () => {
		const firstVisible = (section: PosterSection) => {
			for (let t = 0; t <= VIDEO_SECONDS; t += 0.05) {
				if (sectionReveal(t, section).alpha > 0) return t;
			}
			return Infinity;
		};
		expect(firstVisible('album')).toBeGreaterThan(firstVisible('title'));
		expect(firstVisible('primary')).toBeGreaterThan(firstVisible('album'));
		expect(firstVisible('footer')).toBeGreaterThan(firstVisible('tiles'));
	});

	it('leaves time to read the finished poster', () => {
		expect(VIDEO_SECONDS - FULLY_SHOWN_AT).toBeGreaterThanOrEqual(3);
		expect(VIDEO_FRAMES).toBe(240);
	});

	it('delays the scene clock but never runs it backwards', () => {
		expect(sceneTimeAt(0)).toBe(0);
		expect(sceneTimeAt(1)).toBeCloseTo(0.8);
	});
});

describe('pickVideoType', () => {
	it('prefers MP4', () => {
		expect(pickVideoType(() => true)).toEqual({
			mimeType: 'video/mp4;codecs=avc1.640028',
			extension: 'mp4',
		});
	});

	it('falls back to WebM, or null when nothing is supported', () => {
		expect(pickVideoType((t) => t.startsWith('video/webm'))?.extension).toBe(
			'webm',
		);
		expect(pickVideoType(() => false)).toBeNull();
	});
});
