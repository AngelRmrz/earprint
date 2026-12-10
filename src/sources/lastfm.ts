import type {
	OneOrMany,
	RawImage,
	RawPageAttr,
	RawRecentTrack,
	RawRecentTracksResponse,
	RawTopAlbumsResponse,
	RawTopArtistsResponse,
	RawTopTracksResponse,
	RawUserInfoResponse,
} from '../api/lastfm/types';
import type {
	ListenerProfile,
	PlayEvent,
	PlayPage,
	TopAlbum,
	TopArtist,
	TopList,
	TopTrack,
} from './types';

/**
 * Last.fm adapter: raw API shapes -> common model. Pure functions, no I/O.
 */

/** Grey star Last.fm serves when it has no real image (all artist images today). */
const PLACEHOLDER_IMAGE_ID = '2a96cbd8b46e442fc41c2b86b821562f';

const IMAGE_SIZE_PREFERENCE = [
	'extralarge',
	'mega',
	'large',
	'medium',
	'small',
];

export function toArray<T>(value: OneOrMany<T> | undefined): T[] {
	if (value === undefined) return [];
	return Array.isArray(value) ? value : [value];
}

function toInt(value: string | undefined): number {
	const n = Number.parseInt(value ?? '', 10);
	return Number.isFinite(n) ? n : 0;
}

function emptyToNull(value: string | undefined): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

/** Picks the largest real image, or null if only placeholders/empties exist. */
export function pickImage(images: RawImage[] | undefined): string | null {
	if (!images?.length) return null;
	for (const size of IMAGE_SIZE_PREFERENCE) {
		const url = images.find((img) => img.size === size)?.['#text'];
		if (url && !url.includes(PLACEHOLDER_IMAGE_ID)) return url;
	}
	return null;
}

/** Converts one recent track; returns null for the "now playing" entry. */
export function toPlayEvent(raw: RawRecentTrack): PlayEvent | null {
	if (raw['@attr']?.nowplaying === 'true' || !raw.date) return null;
	return {
		track: raw.name,
		artist: raw.artist['#text'],
		album: emptyToNull(raw.album['#text']),
		playedAt: toInt(raw.date.uts) * 1000,
		source: 'lastfm',
	};
}

function pageInfo(attr: RawPageAttr) {
	return {
		page: toInt(attr.page),
		totalPages: toInt(attr.totalPages),
		total: toInt(attr.total),
	};
}

export function toPlayPage(raw: RawRecentTracksResponse): PlayPage {
	const events = toArray(raw.recenttracks.track)
		.map(toPlayEvent)
		.filter((event): event is PlayEvent => event !== null);
	return { events, ...pageInfo(raw.recenttracks['@attr']) };
}

export function toTopArtists(raw: RawTopArtistsResponse): TopList<TopArtist> {
	return {
		total: toInt(raw.topartists['@attr'].total),
		items: toArray(raw.topartists.artist).map((a) => ({
			rank: toInt(a['@attr'].rank),
			name: a.name,
			mbid: a.mbid || null,
			playcount: toInt(a.playcount),
			url: a.url,
			imageUrl: pickImage(a.image),
		})),
	};
}

export function toTopTracks(raw: RawTopTracksResponse): TopList<TopTrack> {
	return {
		total: toInt(raw.toptracks['@attr'].total),
		items: toArray(raw.toptracks.track).map((t) => {
			const seconds = toInt(t.duration);
			return {
				rank: toInt(t['@attr'].rank),
				name: t.name,
				artist: t.artist.name,
				playcount: toInt(t.playcount),
				durationMs: seconds > 0 ? seconds * 1000 : null,
				url: t.url,
				imageUrl: pickImage(t.image),
			};
		}),
	};
}

export function toTopAlbums(raw: RawTopAlbumsResponse): TopList<TopAlbum> {
	return {
		total: toInt(raw.topalbums['@attr'].total),
		items: toArray(raw.topalbums.album).map((a) => ({
			rank: toInt(a['@attr'].rank),
			name: a.name,
			artist: a.artist.name,
			playcount: toInt(a.playcount),
			url: a.url,
			imageUrl: pickImage(a.image),
		})),
	};
}

export function toListenerProfile(raw: RawUserInfoResponse): ListenerProfile {
	const u = raw.user;
	return {
		username: u.name,
		realName: emptyToNull(u.realname),
		url: u.url,
		imageUrl: pickImage(u.image),
		country: u.country && u.country !== 'None' ? u.country : null,
		playcount: toInt(u.playcount),
		registeredAt: toInt(u.registered.unixtime) * 1000,
	};
}
