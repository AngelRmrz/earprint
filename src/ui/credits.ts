import type { ArtistPhoto } from '../api/artistImages';

export interface PhotoCredit {
	artist: string;
	photo: ArtistPhoto;
}

/** "Foto: Jo · CC BY-SA 4.0": author and license, as attribution asks. */
export function creditLine(photo: ArtistPhoto): string {
	return `Foto: ${photo.author ?? 'Wikimedia Commons'} · ${photo.license}`;
}

/**
 * One compact line for exported images and videos, e.g.
 * "Fotos: Dire Straits: Jo (CC BY-SA 4.0); Metallica: Ana (CC BY 2.0)".
 */
export function exportCreditsLine(credits: readonly PhotoCredit[]): string {
	if (credits.length === 0) return '';
	const parts = credits.map(
		({ artist, photo }) =>
			`${artist}: ${photo.author ?? 'Wikimedia Commons'} (${photo.license})`,
	);
	return `Fotos vía Wikimedia Commons: ${parts.join('; ')}`;
}
