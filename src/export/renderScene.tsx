import { advance, createRoot } from '@react-three/fiber';
import type { Texture } from 'three';
import { fixedClock } from '../scenes/clock';
import { loadCoverTexture } from '../scenes/coverTexture';
import { TopSceneContents, type SceneCover } from '../scenes/TopScene';
import { INTRO_END, SCENE_CAMERA } from '../scenes/topTimeline';

/** Settled frame: every card has arrived (same as the reduced-motion still). */
export const EXPORT_SCENE_TIME = INTRO_END + 1;

const nextFrame = () =>
	new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Renders the Top scene off screen at time `t` and returns a 2D canvas copy
 * of the frame. Uses the same scene contents as the live view (driven by a
 * fixed clock), with every cover texture loaded beforehand so the frame is
 * complete. The WebGL context is released before resolving.
 */
export function renderSceneFrame(
	covers: SceneCover[],
	width: number,
	height: number,
	t = EXPORT_SCENE_TIME,
): Promise<HTMLCanvasElement> {
	const urls = [
		...new Set(covers.flatMap((c) => (c.imageUrl ? [c.imageUrl] : []))),
	];

	return Promise.all(
		urls.map((url) =>
			loadCoverTexture(url).then((texture) => [url, texture] as const),
		),
	).then((entries) => {
		const textures = new Map<string, Texture | null>(entries);
		const glCanvas = document.createElement('canvas');
		const root = createRoot(glCanvas);
		const cleanup = () => {
			root.unmount();
			for (const texture of textures.values()) texture?.dispose();
		};

		return Promise.resolve(
			root.configure({
				size: { width, height, top: 0, left: 0 },
				dpr: 1,
				frameloop: 'never',
				camera: SCENE_CAMERA,
				gl: { antialias: true, preserveDrawingBuffer: true },
			}),
		)
			.then(() => {
				const store = root.render(
					<TopSceneContents
						covers={covers}
						clock={fixedClock(t)}
						textures={textures}
					/>,
				);
				// Let React commit and effects run, then draw two frames: the
				// first one fits the camera, the second one is the keeper.
				return nextFrame()
					.then(nextFrame)
					.then(() => {
						const state = store.getState();
						advance(performance.now(), true, state);
						advance(performance.now() + 16, true, state);
						const frame = document.createElement('canvas');
						frame.width = width;
						frame.height = height;
						const ctx = frame.getContext('2d');
						if (!ctx) throw new Error('2D canvas unavailable');
						ctx.drawImage(glCanvas, 0, 0, width, height);
						return frame;
					});
			})
			.finally(cleanup);
	});
}
