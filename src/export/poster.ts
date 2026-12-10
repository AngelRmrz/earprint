import type { ArtistPhoto } from '../api/artistImages';
import { PALETTE, fallbackGradient, initials } from '../scenes/palette';
import type { SceneCover } from '../scenes/TopScene';
import { exportCreditsLine } from '../ui/credits';
import {
	POSTER_LAYOUTS,
	ellipsize,
	fitLine,
	fitParagraph,
	lineHeightFor,
	wrapText,
	type Measure,
	type PosterFormat,
	type PosterLayout,
	type Rect,
} from './posterLayout';
import { renderSceneFrame } from './renderScene';
import { sectionReveal, type PosterSection } from './videoTimeline';

/** Shared by both posters. */
interface PosterBase {
	username: string;
	/** "TU EARPRINT", "TU RESUMEN". */
	eyebrow: string;
	periodLabel: string;
	/** "1M", "∞"... */
	stamp: string;
	sceneCovers: SceneCover[];
	topAlbum: { name: string; artist: string } | null;
}

/** Level 1: top artists and tracks. */
export interface TopPosterData extends PosterBase {
	kind: 'top';
	artists: {
		name: string;
		playcount: number;
		imageUrl: string | null;
		kind: 'photo' | 'cover';
		/** Commons photo to credit, if `imageUrl` is one. */
		photo: ArtistPhoto | null;
	}[];
	tracks: { name: string; artist: string }[];
}

/** Level 2, already formatted by the screen (Spanish copy lives in the UI). */
export interface RecapPosterData extends PosterBase {
	kind: 'recap';
	time: { value: string; unit: string };
	/** e.g. "31 min al día". */
	perDay: string;
	topArtist: { name: string; detail: string } | null;
	/** Plays per local hour, 0..23. */
	byHour: number[];
	peakHour: number | null;
	/** e.g. "09:00–10:00". */
	peakLabel: string;
	tiles: { label: string; value: string; detail: string }[];
}

/** Everything a poster shows, already resolved by the screen. */
export type PosterData = TopPosterData | RecapPosterData;

const FAMILY = "'Inter Variable', system-ui, sans-serif";
const font = (weight: number, size: number) => `${weight} ${size}px ${FAMILY}`;
const count = new Intl.NumberFormat('es');

/** A poster ready to draw: layout, data trimmed to it, images loaded. */
export interface PreparedPoster {
	layout: PosterLayout;
	data: PosterData;
	images: Images;
}

/** Loads fonts and list images for a format (shared by image and video). */
export function preparePoster(
	data: PosterData,
	format: PosterFormat,
): Promise<PreparedPoster> {
	const layout = POSTER_LAYOUTS[format];
	const shown: PosterData =
		data.kind === 'top'
			? { ...data, artists: data.artists.slice(0, layout.list.rows) }
			: data;
	const imageUrls =
		shown.kind === 'top'
			? shown.artists.flatMap((a) => (a.imageUrl ? [a.imageUrl] : []))
			: [];

	return Promise.all([
		loadFonts(),
		Promise.all(
			imageUrls.map((url) => loadImage(url).then((img) => [url, img] as const)),
		),
	]).then(([, images]) => ({ layout, data: shown, images: new Map(images) }));
}

/** A blank canvas the size of the poster. */
export function posterCanvas(layout: PosterLayout) {
	const canvas = document.createElement('canvas');
	canvas.width = layout.width;
	canvas.height = layout.height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('2D canvas unavailable');
	return { canvas, ctx };
}

/** Builds the PNG for a format. Lazy-loaded with three.js. */
export function createPosterImage(
	data: PosterData,
	format: PosterFormat,
): Promise<Blob> {
	const { scene } = POSTER_LAYOUTS[format];
	return Promise.all([
		preparePoster(data, format),
		renderSceneFrame(data.sceneCovers, scene.width, scene.height).catch(
			() => null,
		),
	]).then(([prepared, frame]) => {
		const { canvas, ctx } = posterCanvas(prepared.layout);
		drawPoster(ctx, prepared, frame);
		return toPng(canvas);
	});
}

function loadFonts(): Promise<unknown> {
	if (!('fonts' in document)) return Promise.resolve();
	return Promise.all(
		[200, 400, 500, 600, 700, 800].map((weight) =>
			document.fonts.load(font(weight, 32), 'earprint ÁÉÍÓÚñ'),
		),
	);
}

/** CORS-enabled image, so the canvas stays exportable; null on failure. */
function loadImage(url: string): Promise<HTMLImageElement | null> {
	const img = new Image();
	img.crossOrigin = 'anonymous';
	img.decoding = 'async';
	img.src = url;
	return img.decode().then(
		() => img,
		() => null,
	);
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob ? resolve(blob) : reject(new Error('Could not encode PNG')),
			'image/png',
		),
	);
}

type Images = ReadonlyMap<string, HTMLImageElement | null>;

/** A poster section, or the background under everything. */
export type PosterLayer = PosterSection | 'background';

/** Draws a section with its reveal (fade + rise) at time `t`. */
type SectionDrawer = (name: PosterSection, draw: () => void) => void;

/**
 * Draws the whole poster. `t` is the video time in seconds: sections fade
 * in on the timeline of videoTimeline.ts; the still image uses Infinity
 * (everything shown). `scene` is the scene frame for that same moment.
 */
export function drawPoster(
	ctx: CanvasRenderingContext2D,
	{ layout, data, images }: PreparedPoster,
	scene: CanvasImageSource | null,
	t = Infinity,
	/** Draw only this layer (the video pre-renders each one once). */
	only?: PosterLayer,
) {
	const section: SectionDrawer = (name, draw) => {
		if (only !== undefined && only !== name) return;
		const { alpha, offsetY } = sectionReveal(t, name);
		if (alpha <= 0) return;
		ctx.save();
		ctx.globalAlpha = alpha;
		ctx.translate(0, offsetY);
		draw();
		ctx.restore();
	};
	const { width, height, pad } = layout;
	const inner = width - pad * 2;
	const measureAt =
		(weight: number): Measure =>
		(text, size) => {
			ctx.font = font(weight, size);
			return ctx.measureText(text).width;
		};
	ctx.textBaseline = 'top';

	// Background: near-black with a teal and an amber glow.
	if (only === undefined || only === 'background') {
		ctx.fillStyle = PALETTE.ink;
		ctx.fillRect(0, 0, width, height);
		glow(ctx, 0, 0, width * 0.9, 'rgba(52, 209, 197, 0.12)');
		glow(ctx, width, height, width * 0.9, 'rgba(247, 181, 53, 0.08)');
	}

	// Header: wordmark left, outlined period stamp right.
	const { header, title } = layout;
	section('header', () => {
		text(
			ctx,
			'earprint',
			pad,
			header.y,
			font(800, header.wordmarkSize),
			PALETTE.snow,
		);
		ctx.font = font(200, header.stampSize);
		ctx.textAlign = 'right';
		ctx.lineWidth = 2;
		ctx.strokeStyle = PALETTE.mist;
		ctx.strokeText(data.stamp, width - pad, header.y - header.stampSize * 0.2);
		ctx.textAlign = 'left';
	});

	// Title block.
	section('title', () => {
		tracked(
			ctx,
			`${data.eyebrow} · ${data.periodLabel.toUpperCase()}`,
			pad,
			title.eyebrowY,
			font(600, title.eyebrowSize),
			PALETTE.mist,
			title.eyebrowSize * 0.3,
		);
		text(
			ctx,
			'El earprint de',
			pad,
			title.leadY,
			font(700, title.leadSize),
			PALETTE.mistLight,
		);
		const name = fitLine(
			measureAt(800),
			data.username,
			inner,
			title.nameMaxSize,
			title.nameMinSize,
		);
		ctx.font = font(800, name.size);
		const nameWidth = ctx.measureText(name.text).width;
		const aurora = ctx.createLinearGradient(pad, 0, pad + nameWidth, 0);
		aurora.addColorStop(0, PALETTE.teal);
		aurora.addColorStop(0.55, PALETTE.lilac);
		aurora.addColorStop(1, PALETTE.amber);
		ctx.fillStyle = aurora;
		ctx.fillText(name.text, pad, title.nameY);
	});

	// The 3D scene (or a flat cover row without WebGL).
	section('scene', () => {
		const s = layout.scene;
		ctx.save();
		roundRect(ctx, s, layout.sceneRadius);
		ctx.clip();
		ctx.fillStyle = PALETTE.night;
		ctx.fillRect(s.x, s.y, s.width, s.height);
		if (scene) ctx.drawImage(scene, s.x, s.y, s.width, s.height);
		ctx.restore();
		if (!scene) drawCoverRow(ctx, s, data.sceneCovers, images);
		ctx.lineWidth = 1.5;
		ctx.strokeStyle = 'rgba(44, 69, 70, 0.6)';
		roundRect(ctx, s, layout.sceneRadius);
		ctx.stroke();
	});

	// "Álbum n.º 1 · name · artist", centered under the scene.
	section('album', () => {
		if (data.topAlbum) {
			const { y, size } = layout.album;
			const label = 'ÁLBUM N.º 1  ·  ';
			const labelFont = font(600, Math.round(size * 0.8));
			ctx.font = labelFont;
			ctx.letterSpacing = `${Math.round(size * 0.2)}px`;
			const labelWidth = ctx.measureText(label).width;
			ctx.letterSpacing = '0px';
			const main = ellipsize(
				measureAt(600),
				`${data.topAlbum.name} · ${data.topAlbum.artist}`,
				inner - labelWidth,
				size,
			);
			const mainWidth = measureAt(600)(main, size);
			const x = width / 2 - (labelWidth + mainWidth) / 2;
			tracked(
				ctx,
				label,
				x,
				y + size * 0.12,
				labelFont,
				PALETTE.mist,
				Math.round(size * 0.2),
			);
			text(ctx, main, x + labelWidth, y, font(600, size), PALETTE.snow);
		}
	});

	if (data.kind === 'top') {
		const { artists, tracks } = data;
		section('primary', () =>
			drawArtists(ctx, layout, artists, images, measureAt),
		);
		section('secondary', () => drawTracks(ctx, layout, tracks, measureAt));
	} else {
		drawRecap(ctx, layout, data, measureAt, section);
	}

	// Footer: brand line, then the photo credits in full (never cut).
	section('footer', () => {
		const f = layout.footer;
		text(
			ctx,
			'Hecho con earprint · Datos de escucha de Last.fm',
			pad,
			f.brandY,
			font(500, f.brandSize),
			PALETTE.mistLight,
		);
		const credits = exportCreditsLine(
			(data.kind === 'top' ? data.artists : []).flatMap((a) =>
				a.photo ? [{ artist: a.name, photo: a.photo }] : [],
			),
		);
		const paragraph = fitParagraph(
			measureAt(400),
			credits,
			inner,
			f.creditsBottom - f.creditsTop,
			f.creditsMaxSize,
			f.creditsMinSize,
		) ?? {
			lines: wrapText(measureAt(400), credits, inner, f.creditsMinSize),
			size: f.creditsMinSize,
			lineHeight: lineHeightFor(f.creditsMinSize),
		};
		paragraph.lines.forEach((line, i) =>
			text(
				ctx,
				line,
				pad,
				f.creditsTop + i * paragraph.lineHeight,
				font(400, paragraph.size),
				PALETTE.mist,
			),
		);
	});
}

function drawArtists(
	ctx: CanvasRenderingContext2D,
	layout: PosterLayout,
	artists: TopPosterData['artists'],
	images: Images,
	measureAt: (weight: number) => Measure,
) {
	const card = layout.artists;
	const l = layout.list;
	glassCard(ctx, card);
	text(
		ctx,
		'Artistas',
		card.x + l.padding,
		card.y + l.padding,
		font(700, l.titleSize),
		PALETTE.snow,
	);

	artists.forEach((artist, i) => {
		const y = card.y + l.rowsTop + i * l.rowHeight;
		const thumb = { x: card.x + l.padding, y, width: l.thumb, height: l.thumb };
		const img = artist.imageUrl ? (images.get(artist.imageUrl) ?? null) : null;
		drawImageOrFallback(
			ctx,
			img,
			artist.name,
			thumb,
			l.thumb * 0.22,
			artist.kind === 'photo' ? 0.25 : 0.5,
		);
		if (i === 0) {
			ctx.lineWidth = 3;
			ctx.strokeStyle = PALETTE.amber;
			roundRect(ctx, thumb, l.thumb * 0.22);
			ctx.stroke();
		}
		const textX = thumb.x + l.thumb + l.padding * 0.6;
		const maxWidth = card.x + card.width - l.padding - textX;
		const top = y + (l.thumb - (l.nameSize + l.detailSize * 1.25)) / 2;
		text(
			ctx,
			ellipsize(measureAt(700), artist.name, maxWidth, l.nameSize),
			textX,
			top,
			font(700, l.nameSize),
			PALETTE.snow,
		);
		text(
			ctx,
			`${count.format(artist.playcount)} escuchas`,
			textX,
			top + l.nameSize * 1.2,
			font(400, l.detailSize),
			i === 0 ? PALETTE.amber : PALETTE.mist,
		);
	});
}

function drawTracks(
	ctx: CanvasRenderingContext2D,
	layout: PosterLayout,
	tracks: TopPosterData['tracks'],
	measureAt: (weight: number) => Measure,
) {
	const card = layout.tracks;
	const l = layout.list;
	glassCard(ctx, card);
	text(
		ctx,
		'Canciones',
		card.x + l.padding,
		card.y + l.padding,
		font(700, l.titleSize),
		PALETTE.snow,
	);

	const dotX = card.x + l.padding + 6;
	const textX = dotX + 26;
	const maxWidth = card.x + card.width - l.padding - textX;
	const rows = tracks.slice(0, l.rows);
	// Timeline hairline behind the dots.
	if (rows.length > 1) {
		ctx.fillStyle = PALETTE.edge;
		const firstY = card.y + l.rowsTop + l.thumb / 2;
		ctx.fillRect(dotX - 0.75, firstY, 1.5, (rows.length - 1) * l.rowHeight);
	}
	rows.forEach((track, i) => {
		const y = card.y + l.rowsTop + i * l.rowHeight;
		const first = i === 0;
		ctx.beginPath();
		ctx.arc(dotX, y + l.thumb / 2, 7, 0, Math.PI * 2);
		ctx.fillStyle = first ? PALETTE.amber : PALETTE.night;
		ctx.fill();
		ctx.lineWidth = 3;
		ctx.strokeStyle = first ? PALETTE.amber : PALETTE.edge;
		ctx.stroke();
		const top = y + (l.thumb - (l.nameSize + l.detailSize * 1.25)) / 2;
		text(
			ctx,
			ellipsize(measureAt(600), track.name, maxWidth, l.nameSize),
			textX,
			top,
			font(600, l.nameSize),
			first ? PALETTE.snow : PALETTE.mistLight,
		);
		text(
			ctx,
			ellipsize(measureAt(400), track.artist, maxWidth, l.detailSize),
			textX,
			top + l.nameSize * 1.2,
			font(400, l.detailSize),
			first ? PALETTE.amber : PALETTE.mist,
		);
	});
}

/** Flat fallback for the scene: up to five covers in a row. */
function drawCoverRow(
	ctx: CanvasRenderingContext2D,
	area: Rect,
	covers: SceneCover[],
	images: Images,
) {
	const shown = covers.slice(0, 5);
	const gap = 20;
	const size = Math.min(area.height * 0.5, (area.width - gap * 6) / 5);
	const total = shown.length * size + (shown.length - 1) * gap;
	shown.forEach((cover, i) => {
		const rect = {
			x: area.x + (area.width - total) / 2 + i * (size + gap),
			y: area.y + (area.height - size) / 2,
			width: size,
			height: size,
		};
		const img = cover.imageUrl ? (images.get(cover.imageUrl) ?? null) : null;
		drawImageOrFallback(ctx, img, cover.name, rect, 16, 0.5);
	});
}

function drawImageOrFallback(
	ctx: CanvasRenderingContext2D,
	img: HTMLImageElement | null,
	name: string,
	rect: Rect,
	radius: number,
	focusY: number,
) {
	ctx.save();
	roundRect(ctx, rect, radius);
	ctx.clip();
	if (img && img.naturalWidth > 0) {
		// object-fit: cover, with a vertical focus point.
		const scale = Math.max(
			rect.width / img.naturalWidth,
			rect.height / img.naturalHeight,
		);
		const sw = rect.width / scale;
		const sh = rect.height / scale;
		const sx = (img.naturalWidth - sw) / 2;
		const sy = (img.naturalHeight - sh) * focusY;
		ctx.drawImage(img, sx, sy, sw, sh, rect.x, rect.y, rect.width, rect.height);
	} else {
		const [from, to] = fallbackGradient(name);
		const gradient = ctx.createLinearGradient(
			rect.x,
			rect.y,
			rect.x + rect.width,
			rect.y + rect.height,
		);
		gradient.addColorStop(0, from);
		gradient.addColorStop(1, to);
		ctx.fillStyle = gradient;
		ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
		ctx.font = font(800, Math.round(rect.height * 0.32));
		ctx.fillStyle = 'rgba(242, 245, 245, 0.9)';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(
			initials(name),
			rect.x + rect.width / 2,
			rect.y + rect.height / 2,
		);
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
	}
	ctx.restore();
}

/** Frosted card look without backdrop blur: tint, inner teal glow, hairline. */
function glassCard(ctx: CanvasRenderingContext2D, rect: Rect) {
	const radius = 24;
	ctx.save();
	roundRect(ctx, rect, radius);
	ctx.clip();
	ctx.fillStyle = 'rgba(10, 26, 30, 0.72)';
	ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
	glow(ctx, rect.x, rect.y, rect.width, 'rgba(52, 209, 197, 0.13)');
	glow(
		ctx,
		rect.x + rect.width,
		rect.y + rect.height,
		rect.width * 0.8,
		'rgba(247, 181, 53, 0.07)',
	);
	ctx.restore();
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = 'rgba(44, 69, 70, 0.7)';
	roundRect(ctx, rect, radius);
	ctx.stroke();
}

function glow(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
	color: string,
) {
	const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
	gradient.addColorStop(0, color);
	gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
	ctx.fillStyle = gradient;
	ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function roundRect(ctx: CanvasRenderingContext2D, r: Rect, radius: number) {
	ctx.beginPath();
	ctx.roundRect(r.x, r.y, r.width, r.height, radius);
}

function text(
	ctx: CanvasRenderingContext2D,
	value: string,
	x: number,
	y: number,
	fontValue: string,
	color: string,
) {
	ctx.font = fontValue;
	ctx.fillStyle = color;
	ctx.fillText(value, x, y);
}

/** Uppercase eyebrow with letter spacing (where the browser supports it). */
function tracked(
	ctx: CanvasRenderingContext2D,
	value: string,
	x: number,
	y: number,
	fontValue: string,
	color: string,
	spacing: number,
) {
	ctx.letterSpacing = `${spacing}px`;
	text(ctx, value, x, y, fontValue, color);
	ctx.letterSpacing = '0px';
}

/** Full recap: listening time | when you listen, then stat tiles (story). */
function drawRecap(
	ctx: CanvasRenderingContext2D,
	layout: PosterLayout,
	data: RecapPosterData,
	measureAt: (weight: number) => Measure,
	section: SectionDrawer,
) {
	const l = layout.list;
	const { time: timeCard, chart: chartCard } = layout.recap.cards;
	const big = layout.recap.bigSize;
	const tickSize = Math.round(l.detailSize * 0.75);

	// Listening time card.
	section('primary', () => {
		glassCard(ctx, timeCard);
		const tx = timeCard.x + l.padding;
		const innerWidth = timeCard.width - l.padding * 2;
		tracked(
			ctx,
			'TIEMPO ESCUCHANDO',
			tx,
			timeCard.y + l.padding,
			font(600, l.detailSize),
			PALETTE.amber,
			l.detailSize * 0.25,
		);
		const valueY = timeCard.y + l.padding + l.detailSize * 1.8;
		const value = fitLine(
			measureAt(800),
			data.time.value,
			innerWidth * 0.62,
			big,
			Math.round(big * 0.5),
		);
		ctx.save();
		ctx.shadowColor = 'rgba(247, 181, 53, 0.45)';
		ctx.shadowBlur = 28;
		text(ctx, value.text, tx, valueY, font(800, value.size), PALETTE.snow);
		ctx.restore();
		const valueWidth = measureAt(800)(value.text, value.size);
		text(
			ctx,
			data.time.unit,
			tx + valueWidth + 12,
			valueY + value.size * 0.55,
			font(700, l.titleSize),
			PALETTE.mistLight,
		);
		text(
			ctx,
			data.perDay,
			tx,
			valueY + value.size * 1.05,
			font(400, l.detailSize),
			PALETTE.mistLight,
		);
		if (data.topArtist) {
			const y =
				timeCard.y +
				timeCard.height -
				l.padding -
				l.nameSize -
				l.detailSize * 1.3;
			ctx.fillStyle = 'rgba(44, 69, 70, 0.6)';
			ctx.fillRect(tx, y - l.padding * 0.6, innerWidth, 1.5);
			text(
				ctx,
				ellipsize(measureAt(700), data.topArtist.name, innerWidth, l.nameSize),
				tx,
				y,
				font(700, l.nameSize),
				PALETTE.snow,
			);
			text(
				ctx,
				ellipsize(
					measureAt(400),
					data.topArtist.detail,
					innerWidth,
					l.detailSize,
				),
				tx,
				y + l.nameSize * 1.25,
				font(400, l.detailSize),
				PALETTE.amber,
			);
		}
	});

	// "Cuándo escuchas": 24 hourly bars, the peak in amber.
	section('secondary', () => {
		glassCard(ctx, chartCard);
		const cx = chartCard.x + l.padding;
		const chartWidth = chartCard.width - l.padding * 2;
		text(
			ctx,
			'Cuándo escuchas',
			cx,
			chartCard.y + l.padding,
			font(700, l.titleSize),
			PALETTE.snow,
		);
		const peakY = chartCard.y + l.padding + l.titleSize * 1.5;
		text(
			ctx,
			'Tu hora: ',
			cx,
			peakY,
			font(400, l.detailSize),
			PALETTE.mistLight,
		);
		const labelWidth = measureAt(400)('Tu hora: ', l.detailSize);
		text(
			ctx,
			data.peakLabel,
			cx + labelWidth,
			peakY,
			font(700, l.detailSize),
			PALETTE.snow,
		);

		const baseY = chartCard.y + chartCard.height - l.padding - tickSize * 1.6;
		const top = peakY + l.detailSize * 2;
		const height = baseY - top;
		const max = Math.max(1, ...data.byHour);
		const gap = 2;
		const barWidth = (chartWidth - gap * 23) / 24;
		data.byHour.forEach((plays, hour) => {
			if (plays <= 0) return;
			const h = Math.max(3, (plays / max) * height);
			const x = cx + hour * (barWidth + gap);
			ctx.fillStyle =
				hour === data.peakHour ? PALETTE.amber : 'rgba(52, 209, 197, 0.6)';
			ctx.beginPath();
			ctx.roundRect(x, baseY - h, barWidth, h, [
				Math.min(4, barWidth / 2),
				Math.min(4, barWidth / 2),
				0,
				0,
			]);
			ctx.fill();
		});
		ctx.fillStyle = PALETTE.edge;
		ctx.fillRect(cx, baseY, chartWidth, 1.5);
		for (const hour of [0, 6, 12, 18]) {
			const x = cx + hour * (barWidth + gap);
			text(
				ctx,
				`${String(hour).padStart(2, '0')}:00`,
				x,
				baseY + tickSize * 0.5,
				font(400, tickSize),
				PALETTE.mist,
			);
		}
	});

	// Stat tiles, where the format has room for them.
	const area = layout.recap.tiles;
	if (!area) return;
	section('tiles', () => {
		const tiles = data.tiles.slice(0, layout.recap.tileCount);
		const tileGap = 16;
		const tileWidth =
			(area.width - tileGap * (tiles.length - 1)) / tiles.length;
		tiles.forEach((tile, i) => {
			const rect = {
				x: area.x + i * (tileWidth + tileGap),
				y: area.y,
				width: tileWidth,
				height: area.height,
			};
			glassCard(ctx, rect);
			const px = rect.x + l.padding * 0.8;
			const w = tileWidth - l.padding * 1.6;
			tracked(
				ctx,
				tile.label.toUpperCase(),
				px,
				rect.y + l.padding * 0.8,
				font(600, tickSize),
				PALETTE.mist,
				1,
			);
			const v = fitLine(
				measureAt(800),
				tile.value,
				w,
				Math.round(l.nameSize * 1.5),
				l.detailSize,
			);
			text(
				ctx,
				v.text,
				px,
				rect.y + l.padding * 0.8 + tickSize * 2,
				font(800, v.size),
				PALETTE.snow,
			);
			text(
				ctx,
				ellipsize(measureAt(400), tile.detail, w, l.detailSize),
				px,
				rect.y + rect.height - l.padding * 0.8 - l.detailSize,
				font(400, l.detailSize),
				PALETTE.mistLight,
			);
		});
	});
}
