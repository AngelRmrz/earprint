/**
 * Fixtures mirroring real Last.fm responses (shapes captured from the live
 * API, values invented). Typed against the raw types so shape drift fails
 * the type-check.
 */
import type {
	RawImage,
	RawRecentTracksResponse,
	RawTopAlbumsResponse,
	RawTopArtistsResponse,
	RawTopTracksResponse,
	RawUserInfoResponse,
} from '../../api/lastfm/types';

const CDN = 'https://lastfm.freetls.fastly.net/i/u';
const PLACEHOLDER = '2a96cbd8b46e442fc41c2b86b821562f';

export function images(
	id: string,
	sizes = ['small', 'medium', 'large', 'extralarge'],
): RawImage[] {
	const path: Record<string, string> = {
		small: '34s',
		medium: '64s',
		large: '174s',
		extralarge: '300x300',
		mega: '300x300',
	};
	return sizes.map((size) => ({
		size,
		'#text': `${CDN}/${path[size]}/${id}.png`,
	}));
}

export const placeholderImages = images(PLACEHOLDER, [
	'small',
	'medium',
	'large',
	'extralarge',
	'mega',
]);

export const emptyImages: RawImage[] = [
	{ size: 'small', '#text': '' },
	{ size: 'extralarge', '#text': '' },
];

/** Page 1 of 3, with a "now playing" entry first (as Last.fm sends it). */
export const recentTracksPage: RawRecentTracksResponse = {
	recenttracks: {
		track: [
			{
				name: 'Neon Tide',
				url: 'https://www.last.fm/music/Glass+Harbor/_/Neon+Tide',
				mbid: '',
				artist: { '#text': 'Glass Harbor', mbid: '' },
				album: { '#text': 'Low Orbit', mbid: '' },
				image: images('aaa111'),
				'@attr': { nowplaying: 'true' },
			},
			{
				name: 'Paper Satellites',
				url: 'https://www.last.fm/music/Glass+Harbor/_/Paper+Satellites',
				mbid: 'b1',
				artist: { '#text': 'Glass Harbor', mbid: 'a1' },
				album: { '#text': 'Low Orbit', mbid: 'al1' },
				image: images('aaa111'),
				date: { uts: '1796758848', '#text': '08 Dec 2026, 19:40' },
			},
			{
				name: 'Untitled Demo',
				url: 'https://www.last.fm/music/Moth+Radio/_/Untitled+Demo',
				mbid: '',
				artist: { '#text': 'Moth Radio', mbid: '' },
				album: { '#text': '', mbid: '' },
				image: emptyImages,
				date: { uts: '1796758600', '#text': '08 Dec 2026, 19:36' },
			},
		],
		'@attr': {
			user: 'sample_user',
			page: '1',
			perPage: '200',
			totalPages: '3',
			total: '402',
		},
	},
};

export const recentTracksEmpty: RawRecentTracksResponse = {
	recenttracks: {
		track: [],
		'@attr': {
			user: 'sample_user',
			page: '1',
			perPage: '200',
			totalPages: '0',
			total: '0',
		},
	},
};

/** Legacy shape: a single track object instead of an array. */
export const recentTracksSingle: RawRecentTracksResponse = {
	recenttracks: {
		track: {
			name: 'Solo',
			url: 'https://www.last.fm/music/Moth+Radio/_/Solo',
			mbid: '',
			artist: { '#text': 'Moth Radio', mbid: '' },
			album: { '#text': 'Single', mbid: '' },
			image: emptyImages,
			date: { uts: '1700000000', '#text': '14 Nov 2023, 22:13' },
		},
		'@attr': {
			user: 'sample_user',
			page: '1',
			perPage: '200',
			totalPages: '1',
			total: '1',
		},
	},
};

export const topArtists: RawTopArtistsResponse = {
	topartists: {
		artist: [
			{
				name: 'Glass Harbor',
				mbid: 'a1',
				url: 'https://www.last.fm/music/Glass+Harbor',
				playcount: '321',
				image: placeholderImages,
				'@attr': { rank: '1' },
			},
			{
				name: 'Moth Radio',
				mbid: '',
				url: 'https://www.last.fm/music/Moth+Radio',
				playcount: '87',
				image: images('bbb222', ['small', 'large', 'mega']),
				'@attr': { rank: '2' },
			},
		],
		'@attr': {
			user: 'sample_user',
			page: '1',
			perPage: '50',
			totalPages: '1',
			total: '2',
		},
	},
};

export const topTracks: RawTopTracksResponse = {
	toptracks: {
		track: [
			{
				name: 'Paper Satellites',
				mbid: 'b1',
				url: 'https://www.last.fm/music/Glass+Harbor/_/Paper+Satellites',
				playcount: '106',
				duration: '271',
				image: placeholderImages,
				artist: {
					name: 'Glass Harbor',
					mbid: 'a1',
					url: 'https://www.last.fm/music/Glass+Harbor',
				},
				'@attr': { rank: '1' },
			},
			{
				name: 'Untitled Demo',
				mbid: '',
				url: 'https://www.last.fm/music/Moth+Radio/_/Untitled+Demo',
				playcount: '12',
				duration: '0',
				image: placeholderImages,
				artist: {
					name: 'Moth Radio',
					mbid: '',
					url: 'https://www.last.fm/music/Moth+Radio',
				},
				'@attr': { rank: '2' },
			},
		],
		'@attr': {
			user: 'sample_user',
			page: '1',
			perPage: '50',
			totalPages: '29',
			total: '1430',
		},
	},
};

export const topAlbums: RawTopAlbumsResponse = {
	topalbums: {
		album: [
			{
				name: 'Low Orbit',
				mbid: 'al1',
				url: 'https://www.last.fm/music/Glass+Harbor/Low+Orbit',
				playcount: '423',
				image: images('ccc333'),
				artist: {
					name: 'Glass Harbor',
					mbid: 'a1',
					url: 'https://www.last.fm/music/Glass+Harbor',
				},
				'@attr': { rank: '1' },
			},
		],
		'@attr': {
			user: 'sample_user',
			page: '1',
			perPage: '50',
			totalPages: '1',
			total: '1',
		},
	},
};

export const userInfo: RawUserInfoResponse = {
	user: {
		name: 'sample_user',
		realname: ' ',
		url: 'https://www.last.fm/user/sample_user',
		country: 'None',
		playcount: '152254',
		image: images('ddd444'),
		registered: { unixtime: '1037793040' },
	},
};
