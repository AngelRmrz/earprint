import {
	drawPoster,
	posterCanvas,
	preparePoster,
	type PosterData,
	type PosterLayer,
} from './poster';
import type { PosterFormat } from './posterLayout';
import { createSceneRenderer, type SceneRenderer } from './renderScene';
import {
	VIDEO_FPS,
	VIDEO_FRAMES,
	supportedVideoType,
	sceneTimeAt,
	sectionReveal,
	type VideoType,
} from './videoTimeline';

export interface PosterVideo {
	blob: Blob;
	type: VideoType;
}

export interface VideoOptions {
	/** 0..1 while frames are recorded. */
	onProgress?: (ratio: number) => void;
	signal?: AbortSignal;
}

const BITRATE = 10_000_000;

/** Pre-rendered layers, bottom to top; the scene is drawn live. */
const STATIC_LAYERS: PosterLayer[] = [
	'background',
	'header',
	'title',
	'album',
	'primary',
	'secondary',
	'tiles',
	'footer',
];

const abortError = () =>
	new DOMException('Video export cancelled', 'AbortError');

/**
 * Records the poster as a video: the same drawing code as the image, with
 * the scene and the section reveals advanced frame by frame on `t`
 * (MediaRecorder over a canvas stream, one requested frame per step).
 *
 * MediaRecorder stamps frames with wall-clock time, so frames are paced in
 * real time (VIDEO_SECONDS to record). Keep the tab visible while it runs:
 * background tabs throttle timers and the video would stutter.
 */
export function createPosterVideo(
	data: PosterData,
	format: PosterFormat,
	{ onProgress, signal }: VideoOptions = {},
): Promise<PosterVideo> {
	const type = supportedVideoType();
	if (!type) return Promise.reject(new Error('Video recording unsupported'));

	let renderer: SceneRenderer | null = null;

	return preparePoster(data, format)
		.then((prepared) => {
			const { scene } = prepared.layout;
			return (
				createSceneRenderer(data.sceneCovers, scene.width, scene.height)
					// Without WebGL the poster still animates, over the flat cover row.
					.catch(() => null)
					.then((created) => {
						renderer = created;
						if (signal?.aborted) throw abortError();
						return record(prepared, created, type, onProgress, signal);
					})
			);
		})
		.finally(() => renderer?.dispose());
}

function record(
	prepared: Awaited<ReturnType<typeof preparePoster>>,
	renderer: SceneRenderer | null,
	type: VideoType,
	onProgress?: (ratio: number) => void,
	signal?: AbortSignal,
): Promise<PosterVideo> {
	const { canvas, ctx } = posterCanvas(prepared.layout);
	// Everything but the scene is static once revealed: draw each section
	// once into its own layer, then per frame only composite the layers
	// (fade + rise) around the live scene. Redrawing the whole poster every
	// frame took longer than a frame and made the video stutter.
	const layers = STATIC_LAYERS.map((name) => {
		const layer = posterCanvas(prepared.layout);
		drawPoster(layer.ctx, prepared, null, Infinity, name);
		return { name, canvas: layer.canvas };
	});
	const drawFrame = (index: number) => {
		const t = index / VIDEO_FPS;
		const scene = renderer?.render(sceneTimeAt(t)) ?? null;
		for (const { name, canvas: layer } of layers) {
			if (name === 'background') {
				ctx.drawImage(layer, 0, 0);
				// The scene sits right above the background.
				drawPoster(ctx, prepared, scene, t, 'scene');
				continue;
			}
			const { alpha, offsetY } = sectionReveal(t, name);
			if (alpha <= 0) continue;
			ctx.globalAlpha = alpha;
			ctx.drawImage(layer, 0, offsetY);
			ctx.globalAlpha = 1;
		}
	};
	// Warm up (shader compilation, image decoding) before the clock starts.
	for (const t of [0, 1, 2]) drawFrame(t * VIDEO_FPS);

	// A 0 fps stream only emits the frames we request: one per step of t.
	const stream = canvas.captureStream(0);
	const track = stream.getVideoTracks()[0] as
		CanvasCaptureMediaStreamTrack | undefined;
	if (!track) return Promise.reject(new Error('No canvas video track'));
	const recorder = new MediaRecorder(stream, {
		mimeType: type.mimeType,
		videoBitsPerSecond: BITRATE,
	});
	const chunks: Blob[] = [];
	recorder.ondataavailable = (event) => {
		if (event.data.size > 0) chunks.push(event.data);
	};

	return new Promise<PosterVideo>((resolve, reject) => {
		let aborted = false;
		const onAbort = () => {
			aborted = true;
			if (recorder.state !== 'inactive') recorder.stop();
		};
		signal?.addEventListener('abort', onAbort, { once: true });

		recorder.onstop = () => {
			signal?.removeEventListener('abort', onAbort);
			for (const t of stream.getTracks()) t.stop();
			if (aborted) reject(abortError());
			else resolve({ blob: new Blob(chunks, { type: type.mimeType }), type });
		};
		recorder.onerror = () => {
			aborted = true;
			reject(new Error('MediaRecorder failed'));
		};

		const frameMs = 1000 / VIDEO_FPS;
		let start = 0;
		const step = (index: number) => {
			if (aborted) return;
			if (index >= VIDEO_FRAMES) {
				onProgress?.(1);
				// Let the encoder take the last frame before stopping.
				setTimeout(
					() => recorder.state !== 'inactive' && recorder.stop(),
					frameMs,
				);
				return;
			}
			drawFrame(index);
			track.requestFrame();
			onProgress?.(index / VIDEO_FRAMES);
			// Pace on the clock, not on setTimeout drift.
			const next = start + (index + 1) * frameMs;
			setTimeout(() => step(index + 1), Math.max(0, next - performance.now()));
		};

		drawFrame(0);
		recorder.start();
		start = performance.now();
		step(0);
	});
}
