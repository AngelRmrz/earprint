import {
	CanvasTexture,
	SRGBColorSpace,
	TextureLoader,
	type Texture,
} from 'three';
import { AURA, fallbackGradient, initials } from './palette';

const SIZE = 512;

/** Generated cover: name-based gradient with initials. */
export function createFallbackTexture(name: string): Texture {
	const canvas = document.createElement('canvas');
	canvas.width = SIZE;
	canvas.height = SIZE;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		const [from, to] = fallbackGradient(name);
		const gradient = ctx.createLinearGradient(0, 0, SIZE, SIZE);
		gradient.addColorStop(0, from);
		gradient.addColorStop(1, to);
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, SIZE, SIZE);
		ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
		ctx.font = `800 ${SIZE * 0.3}px 'Inter Variable', system-ui, sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(initials(name), SIZE / 2, SIZE / 2);
	}
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	return texture;
}

/**
 * Loads an image as a texture with CORS enabled, so the canvas stays
 * exportable. Resolves to null on any error (the caller keeps its fallback).
 */
export function loadCoverTexture(url: string): Promise<Texture | null> {
	const loader = new TextureLoader();
	loader.setCrossOrigin('anonymous');
	return loader
		.loadAsync(url)
		.then((texture) => {
			texture.colorSpace = SRGBColorSpace;
			return texture;
		})
		.catch(() => null);
}

/**
 * The aura: concentric arches (inner rose -> outer amber) rising from the
 * bottom edge, blurred and fading out downwards. Drawn once; the scene
 * animates the plane that shows it.
 */
export function createAuraTexture(): Texture {
	const width = 1024;
	const height = 640;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.filter = 'blur(18px)';
		const cx = width / 2;
		const baseY = height * 0.98;
		const radii = [0.34, 0.5, 0.66, 0.82].map((r) => r * height);
		// Outer arches first so inner ones sit on top.
		for (let i = AURA.length - 1; i >= 0; i--) {
			ctx.globalAlpha = 0.85 - i * 0.12;
			ctx.fillStyle = AURA[i]!;
			ctx.beginPath();
			ctx.arc(cx, baseY, radii[i]!, Math.PI, 0);
			ctx.closePath();
			ctx.fill();
		}
		// Fade the bottom into the background.
		ctx.filter = 'none';
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = 'destination-out';
		const fade = ctx.createLinearGradient(0, height * 0.45, 0, height);
		fade.addColorStop(0, 'rgba(0,0,0,0)');
		fade.addColorStop(1, 'rgba(0,0,0,0.95)');
		ctx.fillStyle = fade;
		ctx.fillRect(0, 0, width, height);
	}
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	return texture;
}
