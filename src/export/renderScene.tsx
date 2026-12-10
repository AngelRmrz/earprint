import { advance, createRoot } from '@react-three/fiber';
import type { Texture } from 'three';
import type { SceneClock } from '../scenes/clock';
import { loadCoverTexture } from '../scenes/coverTexture';
import { TopSceneContents, type SceneCover } from '../scenes/TopScene';
import { INTRO_END, SCENE_CAMERA } from '../scenes/topTimeline';

/** Settled frame: every card has arrived (same as the reduced-motion still). */
export const EXPORT_SCENE_TIME = INTRO_END + 1;

export interface SceneRenderer {
	/**
	 * Renders the scene at time `t` and returns the WebGL canvas holding the
	 * frame (drawing buffer preserved, so it can be copied with drawImage).
	 */
	render(t: number): HTMLCanvasElement;
	/** Unmounts the scene and frees the WebGL context and textures. */
	dispose(): void;
}

const nextFrame = () =>
	new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Mounts the Top scene off screen (same contents as the live view, driven
 * by a clock we set) with every cover texture loaded beforehand, so each
 * frame is complete. Used for the still image (one frame) and the video
 * (one frame per step of `t`).
 */
export function createSceneRenderer(
	covers: SceneCover[],
	width: number,
	height: number,
): Promise<SceneRenderer> {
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
		let time = 0;
		const clock: SceneClock = { getTime: () => time };
		const dispose = () => {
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
						clock={clock}
						textures={textures}
					/>,
				);
				// Let React commit and effects run, then draw once so the
				// camera fits the frame before the first real render.
				return nextFrame()
					.then(nextFrame)
					.then((): SceneRenderer => {
						advance(performance.now(), true, store.getState());
						return {
							render(t) {
								time = t;
								advance(performance.now(), true, store.getState());
								return glCanvas;
							},
							dispose,
						};
					});
			})
			.catch((error: unknown) => {
				dispose();
				throw error;
			});
	});
}

/** One frame at time `t`, copied to a 2D canvas; the renderer is disposed. */
export function renderSceneFrame(
	covers: SceneCover[],
	width: number,
	height: number,
	t = EXPORT_SCENE_TIME,
): Promise<HTMLCanvasElement> {
	return createSceneRenderer(covers, width, height).then((renderer) => {
		try {
			const frame = document.createElement('canvas');
			frame.width = width;
			frame.height = height;
			const ctx = frame.getContext('2d');
			if (!ctx) throw new Error('2D canvas unavailable');
			ctx.drawImage(renderer.render(t), 0, 0, width, height);
			return frame;
		} finally {
			renderer.dispose();
		}
	});
}
