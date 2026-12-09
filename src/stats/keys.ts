/**
 * Grouping keys. Sources are inconsistent with casing and Unicode forms
 * ("Björk" vs "björk", composed vs decomposed accents), so names are
 * normalized before grouping. The displayed name is the most frequent
 * original spelling.
 */

// Names repeat a lot (an artist appears in thousands of plays), so cache.
// Capped so memory stays bounded across many recaps.
const MAX_CACHE = 50_000;
const cache = new Map<string, string>();

export function normalizeName(name: string): string {
	let normalized = cache.get(name);
	if (normalized === undefined) {
		normalized = name.normalize('NFC').trim().toLocaleLowerCase('en');
		if (cache.size >= MAX_CACHE) cache.clear();
		cache.set(name, normalized);
	}
	return normalized;
}

export const artistKey = (artist: string) => normalizeName(artist);

export const trackKey = (artist: string, track: string) =>
	`${normalizeName(artist)}\u0000${normalizeName(track)}`;

export const albumKey = (artist: string, album: string) =>
	`${normalizeName(artist)}\u0000${normalizeName(album)}`;
