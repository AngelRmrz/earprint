import { describe, expect, it } from 'vitest';
import {
	POSTER_LAYOUTS,
	ellipsize,
	fitLine,
	fitParagraph,
	wrapText,
	type Measure,
	type Rect,
} from './posterLayout';

/** Monospace stand-in: every character is half the font size wide. */
const measure: Measure = (text, size) => [...text].length * size * 0.5;

const bottom = (r: Rect) => r.y + r.height;
const right = (r: Rect) => r.x + r.width;

describe('poster layouts', () => {
	for (const [format, layout] of Object.entries(POSTER_LAYOUTS)) {
		describe(format, () => {
			const inside = (r: Rect) => {
				expect(r.x).toBeGreaterThanOrEqual(layout.pad);
				expect(right(r)).toBeLessThanOrEqual(layout.width - layout.pad);
				expect(bottom(r)).toBeLessThanOrEqual(layout.height);
			};

			it('keeps every block inside the canvas margins', () => {
				inside(layout.scene);
				inside(layout.artists);
				inside(layout.tracks);
			});

			it('stacks blocks top to bottom without overlaps', () => {
				const nameBottom = layout.title.nameY + layout.title.nameMaxSize * 1.2;
				expect(nameBottom).toBeLessThanOrEqual(layout.scene.y);
				expect(bottom(layout.scene)).toBeLessThan(layout.album.y);
				expect(layout.album.y + layout.album.size).toBeLessThan(
					layout.artists.y,
				);
				expect(bottom(layout.artists)).toBeLessThan(layout.footer.brandY);
				expect(layout.footer.brandY + layout.footer.brandSize).toBeLessThan(
					layout.footer.creditsTop,
				);
				expect(layout.footer.creditsBottom).toBeLessThanOrEqual(layout.height);
			});

			it('puts the two list cards side by side', () => {
				expect(right(layout.artists)).toBeLessThan(layout.tracks.x);
				expect(layout.tracks.y).toBe(layout.artists.y);
			});

			it('fits every list row in its card', () => {
				const { rows, rowsTop, rowHeight, padding } = layout.list;
				expect(rowsTop + rows * rowHeight).toBeLessThanOrEqual(
					layout.artists.height - padding / 2,
				);
			});

			it('has room for five long photo credits', () => {
				const credit = `Artist Name: ${'A'.repeat(60)} (CC BY-SA 4.0)`;
				const text = `Fotos vía Wikimedia Commons: ${Array(5).fill(credit).join('; ')}`;
				const { creditsTop, creditsBottom, creditsMaxSize, creditsMinSize } =
					layout.footer;
				expect(
					fitParagraph(
						measure,
						text,
						layout.width - layout.pad * 2,
						creditsBottom - creditsTop,
						creditsMaxSize,
						creditsMinSize,
					),
				).not.toBeNull();
			});
		});
	}
});

describe('text fitting', () => {
	it('ellipsizes only when needed', () => {
		expect(ellipsize(measure, 'short', 100, 10)).toBe('short');
		const cut = ellipsize(measure, 'a very long artist name', 60, 10);
		expect(cut.endsWith('…')).toBe(true);
		expect(measure(cut, 10)).toBeLessThanOrEqual(60);
	});

	it('shrinks a line before ellipsizing it', () => {
		expect(fitLine(measure, 'addvers1', 400, 120, 64)).toEqual({
			text: 'addvers1',
			size: 100,
		});
		const fitted = fitLine(measure, 'x'.repeat(40), 400, 120, 64);
		expect(fitted.size).toBe(64);
		expect(fitted.text.endsWith('…')).toBe(true);
	});

	it('wraps words and splits overlong ones', () => {
		expect(wrapText(measure, 'one two three four', 45, 10)).toEqual([
			'one two',
			'three',
			'four',
		]);
		expect(wrapText(measure, 'abcdefghijkl', 30, 10)).toEqual([
			'abcdef',
			'ghijkl',
		]);
	});

	it('fits a paragraph by shrinking, never by cutting', () => {
		const text = 'word '.repeat(40).trim();
		const fitted = fitParagraph(measure, text, 300, 60, 18, 10);
		expect(fitted).not.toBeNull();
		expect(fitted!.lines.join(' ')).toBe(text);
		expect(fitted!.lines.length * fitted!.lineHeight).toBeLessThanOrEqual(60);
		expect(fitParagraph(measure, text, 300, 10, 18, 10)).toBeNull();
	});
});

describe('recap poster geometry', () => {
	for (const [format, layout] of Object.entries(POSTER_LAYOUTS)) {
		it(`${format}: cards and tiles stay between the album line and the footer`, () => {
			const { time, chart } = layout.recap.cards;
			expect(time.y).toBeGreaterThan(layout.album.y + layout.album.size);
			expect(time.x + time.width).toBeLessThan(chart.x);
			const lowest = layout.recap.tiles ?? time;
			expect(time.y + time.height).toBeLessThanOrEqual(
				lowest.y + lowest.height,
			);
			expect(lowest.y + lowest.height).toBeLessThan(layout.footer.brandY);
			expect(chart.x + chart.width).toBeLessThanOrEqual(
				layout.width - layout.pad,
			);
		});
	}
});
