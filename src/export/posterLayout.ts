/**
 * Poster geometry and text fitting for the image export. Pure: no canvas,
 * text is measured through a callback, so everything here is unit tested.
 */

export type PosterFormat = 'story' | 'post';

export interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface PosterLayout {
	width: number;
	height: number;
	pad: number;
	header: { y: number; wordmarkSize: number; stampSize: number };
	title: {
		eyebrowY: number;
		eyebrowSize: number;
		leadY: number;
		leadSize: number;
		nameY: number;
		nameMaxSize: number;
		nameMinSize: number;
	};
	scene: Rect;
	sceneRadius: number;
	album: { y: number; size: number };
	/** Card with the top artists (left) and top tracks (right). */
	artists: Rect;
	tracks: Rect;
	list: {
		rows: number;
		padding: number;
		titleSize: number;
		/** Offset of the first row from the card top. */
		rowsTop: number;
		rowHeight: number;
		thumb: number;
		nameSize: number;
		detailSize: number;
	};
	/**
	 * Full recap poster: two cards (listening time | when you listen) in the
	 * list area, then a row of stat tiles where there is room (story only).
	 */
	recap: {
		cards: { time: Rect; chart: Rect };
		tiles: Rect | null;
		tileCount: number;
		bigSize: number;
	};
	/** "Hecho con earprint" line, then the photo credits below it. */
	footer: {
		brandY: number;
		brandSize: number;
		creditsTop: number;
		/** Credits must fit between creditsTop and this y. */
		creditsBottom: number;
		creditsMaxSize: number;
		creditsMinSize: number;
	};
}

const CARD_GAP = 24;

function columns(x: number, width: number, y: number, height: number) {
	// Artists get a bit more room: they carry a thumbnail.
	const left = Math.round((width - CARD_GAP) * 0.54);
	return {
		artists: { x, y, width: left, height },
		tracks: {
			x: x + left + CARD_GAP,
			y,
			width: width - left - CARD_GAP,
			height,
		},
	};
}

function recapCards(x: number, width: number, y: number, height: number) {
	const { artists, tracks } = columns(x, width, y, height);
	return { time: artists, chart: tracks };
}

const STORY: PosterLayout = (() => {
	const width = 1080;
	const pad = 72;
	const inner = width - pad * 2;
	return {
		width,
		height: 1920,
		pad,
		header: { y: 72, wordmarkSize: 40, stampSize: 72 },
		title: {
			eyebrowY: 200,
			eyebrowSize: 24,
			leadY: 244,
			leadSize: 44,
			nameY: 300,
			nameMaxSize: 120,
			nameMinSize: 64,
		},
		scene: { x: pad, y: 470, width: inner, height: 680 },
		sceneRadius: 40,
		album: { y: 1182, size: 26 },
		...columns(pad, inner, 1250, 520),
		recap: {
			cards: recapCards(pad, inner, 1250, 310),
			tiles: { x: pad, y: 1584, width: inner, height: 186 },
			tileCount: 4,
			bigSize: 96,
		},
		list: {
			rows: 5,
			padding: 28,
			titleSize: 30,
			rowsTop: 92,
			rowHeight: 80,
			thumb: 64,
			nameSize: 28,
			detailSize: 22,
		},
		footer: {
			brandY: 1796,
			brandSize: 20,
			creditsTop: 1830,
			creditsBottom: 1920 - 24,
			creditsMaxSize: 18,
			creditsMinSize: 11,
		},
	};
})();

const POST: PosterLayout = (() => {
	const width = 1080;
	const pad = 64;
	const inner = width - pad * 2;
	return {
		width,
		height: 1350,
		pad,
		header: { y: 60, wordmarkSize: 36, stampSize: 60 },
		title: {
			eyebrowY: 166,
			eyebrowSize: 22,
			leadY: 204,
			leadSize: 38,
			nameY: 252,
			nameMaxSize: 100,
			nameMinSize: 56,
		},
		scene: { x: pad, y: 390, width: inner, height: 430 },
		sceneRadius: 32,
		album: { y: 846, size: 24 },
		...columns(pad, inner, 900, 300),
		recap: {
			cards: recapCards(pad, inner, 900, 300),
			tiles: null,
			tileCount: 0,
			bigSize: 88,
		},
		list: {
			rows: 3,
			padding: 24,
			titleSize: 26,
			rowsTop: 76,
			rowHeight: 68,
			thumb: 48,
			nameSize: 24,
			detailSize: 19,
		},
		footer: {
			brandY: 1224,
			brandSize: 18,
			creditsTop: 1254,
			creditsBottom: 1350 - 18,
			creditsMaxSize: 16,
			creditsMinSize: 10,
		},
	};
})();

export const POSTER_LAYOUTS: Record<PosterFormat, PosterLayout> = {
	story: STORY,
	post: POST,
};

/** Measures `text` at `size` px (the font family/weight is the caller's). */
export type Measure = (text: string, size: number) => number;

const ELLIPSIS = '…';

/** Shortens `text` with an ellipsis until it fits `maxWidth` at `size`. */
export function ellipsize(
	measure: Measure,
	text: string,
	maxWidth: number,
	size: number,
): string {
	if (measure(text, size) <= maxWidth) return text;
	const chars = [...text];
	let low = 0;
	let high = chars.length;
	// Largest prefix that fits with the ellipsis.
	while (low < high) {
		const mid = Math.ceil((low + high) / 2);
		const candidate = chars.slice(0, mid).join('').trimEnd() + ELLIPSIS;
		if (measure(candidate, size) <= maxWidth) low = mid;
		else high = mid - 1;
	}
	return chars.slice(0, low).join('').trimEnd() + ELLIPSIS;
}

/**
 * Largest font size in [min, max] (step 2) at which `text` fits on one
 * line; at `min` it is ellipsized instead.
 */
export function fitLine(
	measure: Measure,
	text: string,
	maxWidth: number,
	max: number,
	min: number,
): { text: string; size: number } {
	for (let size = max; size >= min; size -= 2) {
		if (measure(text, size) <= maxWidth) return { text, size };
	}
	return { text: ellipsize(measure, text, maxWidth, min), size: min };
}

/** Word wrap; words longer than a line are split by characters. */
export function wrapText(
	measure: Measure,
	text: string,
	maxWidth: number,
	size: number,
): string[] {
	const lines: string[] = [];
	let line = '';
	for (const word of text.split(/\s+/).filter(Boolean)) {
		const candidate = line ? `${line} ${word}` : word;
		if (measure(candidate, size) <= maxWidth) {
			line = candidate;
			continue;
		}
		if (line) lines.push(line);
		if (measure(word, size) <= maxWidth) {
			line = word;
			continue;
		}
		// Break an overlong word (e.g. a URL-like file name).
		let piece = '';
		for (const char of word) {
			if (measure(piece + char, size) > maxWidth && piece) {
				lines.push(piece);
				piece = char;
			} else {
				piece += char;
			}
		}
		line = piece;
	}
	if (line) lines.push(line);
	return lines;
}

export const lineHeightFor = (size: number) => Math.round(size * 1.3);

/**
 * Credits are required in full, never cut: picks the largest size whose
 * wrapped lines fit the available height. Returns null if even the minimum
 * size does not fit (the caller must make room).
 */
export function fitParagraph(
	measure: Measure,
	text: string,
	maxWidth: number,
	maxHeight: number,
	max: number,
	min: number,
): { lines: string[]; size: number; lineHeight: number } | null {
	if (!text) return { lines: [], size: max, lineHeight: lineHeightFor(max) };
	for (let size = max; size >= min; size--) {
		const lines = wrapText(measure, text, maxWidth, size);
		const lineHeight = lineHeightFor(size);
		if (lines.length * lineHeight <= maxHeight) {
			return { lines, size, lineHeight };
		}
	}
	return null;
}
