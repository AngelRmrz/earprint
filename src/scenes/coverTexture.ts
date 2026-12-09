import {
	CanvasTexture,
	SRGBColorSpace,
	TextureLoader,
	type Texture,
} from 'three';
import { fallbackGradient, initials } from './palette';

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
		ctx.font = `600 ${SIZE * 0.3}px 'Fredoka Variable', system-ui, sans-serif`;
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
