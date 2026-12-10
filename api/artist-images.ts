/**
 * Vercel serverless function: GET /api/artist-images?mbids=<id>,<id>,...
 *
 * Resolves artist photos for a whole top list in two upstream calls:
 *   1. Wikidata SPARQL: MusicBrainz artist ID (P434) -> image (P18).
 *   2. Commons API: thumbnail URL + author and license (extmetadata),
 *      up to 50 files per request.
 * Only freely licensed files are returned (CC0, public domain, CC BY,
 * CC BY-SA), each with the credit the UI and exports must show.
 * Responses are cached at the edge for a long time. It stores nothing.
 *
 * Also mounted by the Vite dev server (see vite.config.ts).
 */

const SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const DEFAULT_USER_AGENT = 'earprint/0.1';

export const MAX_MBIDS = 50;
/** Commons accepts up to 50 titles per query. */
const COMMONS_BATCH = 50;
/** Thumbnail width requested from Commons, in px. */
export const THUMB_WIDTH = 500;
const UPSTREAM_TIMEOUT_MS = 8_000;
const MAX_AUTHOR_LENGTH = 120;

const MBID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FILE_PATH_PREFIX = '/wiki/Special:FilePath/';

/** One week at the edge, then served stale while it refreshes. */
const CACHE_OK =
	'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000';

export interface ImageEnv {
	WIKIMEDIA_USER_AGENT?: string;
	LASTFM_USER_AGENT?: string;
}

/** What the browser receives for each artist with a usable photo. */
export interface ArtistImage {
	/** Thumbnail (~500 px wide), served with CORS `*`. */
	url: string;
	width: number;
	height: number;
	/** Commons file page (the source to credit and link to). */
	pageUrl: string;
	/** File title without the "File:" prefix. */
	file: string;
	/** Author as plain text, or null if Commons has none. */
	author: string | null;
	/** Short license name, e.g. "CC BY-SA 4.0", "Public domain". */
	license: string;
	licenseUrl: string | null;
}

export interface ArtistImagesResponse {
	images: Record<string, ArtistImage>;
}

type Parsed = { ok: true; mbids: string[] } | { ok: false; message: string };

/** Validates `?mbids=`: lowercase MusicBrainz IDs, deduplicated, at most 50. */
export function parseMbids(query: URLSearchParams): Parsed {
	for (const key of query.keys()) {
		if (key !== 'mbids') {
			return { ok: false, message: `Unsupported parameter: ${key}` };
		}
	}
	const raw = query.get('mbids');
	if (!raw) return { ok: false, message: 'Missing mbids' };
	const mbids = [...new Set(raw.split(','))];
	if (mbids.length > MAX_MBIDS) {
		return { ok: false, message: `At most ${MAX_MBIDS} mbids` };
	}
	if (!mbids.every((id) => MBID.test(id))) {
		return { ok: false, message: 'Invalid mbid' };
	}
	return { ok: true, mbids };
}

/** One query for the whole list. MBIDs are validated, so safe to inline. */
export function buildSparql(mbids: readonly string[]): string {
	const values = mbids.map((id) => `"${id}"`).join(' ');
	return `SELECT ?mbid ?image WHERE { VALUES ?mbid { ${values} } ?item wdt:P434 ?mbid ; wdt:P18 ?image . } ORDER BY ?mbid ?image`;
}

interface SparqlResults {
	results?: {
		bindings?: { mbid?: { value: string }; image?: { value: string } }[];
	};
}

/** mbid -> candidate Commons file names, in a stable order. */
export function filesFromSparql(body: SparqlResults): Map<string, string[]> {
	const files = new Map<string, string[]>();
	for (const row of body.results?.bindings ?? []) {
		const mbid = row.mbid?.value;
		const file = fileNameFromImageUri(row.image?.value);
		if (!mbid || !file) continue;
		const list = files.get(mbid) ?? [];
		list.push(file);
		files.set(mbid, list);
	}
	return files;
}

/** "http://commons.wikimedia.org/wiki/Special:FilePath/A%20B.jpg" -> "A B.jpg" */
export function fileNameFromImageUri(uri: string | undefined): string | null {
	if (!uri) return null;
	try {
		const { hostname, pathname } = new URL(uri);
		if (hostname !== 'commons.wikimedia.org') return null;
		if (!pathname.startsWith(FILE_PATH_PREFIX)) return null;
		return decodeURIComponent(pathname.slice(FILE_PATH_PREFIX.length));
	} catch {
		return null;
	}
}

/**
 * Licenses we can use (owner decision 2026-12-09: CC BY-SA included, also
 * in exports). Matches Commons' machine-readable `License` codes, e.g.
 * "cc0", "pd", "cc-by-2.0", "cc-by-sa-4.0", "cc-by-sa-3.0-de".
 * Everything else (GFDL-only, unknown) is skipped.
 */
export function isAllowedLicense(code: string | undefined): boolean {
	if (!code) return false;
	return /^(cc0|pd|cc-by(-sa)?-\d)/i.test(code.trim());
}

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' ',
};

/** Commons metadata is HTML: reduce it to a short line of plain text. */
export function htmlToText(html: string | undefined): string | null {
	if (!html) return null;
	const text = html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
			if (entity[0] === '#') {
				const hex = entity[1]?.toLowerCase() === 'x';
				const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
				return Number.isFinite(code) ? String.fromCodePoint(code) : match;
			}
			return ENTITIES[entity.toLowerCase()] ?? match;
		})
		.replace(/\s+/g, ' ')
		.trim();
	if (!text) return null;
	return text.length > MAX_AUTHOR_LENGTH
		? `${text.slice(0, MAX_AUTHOR_LENGTH - 1)}…`
		: text;
}

/**
 * Author as a name: plain text without bare URLs (the credit already links
 * to the source page). Null if nothing is left.
 */
export function authorName(html: string | undefined): string | null {
	const text = htmlToText(html)
		?.replace(/https?:\/\/\S+/g, '')
		.replace(/\s+/g, ' ')
		.replace(/^[\s,;:·-]+|[\s,;:·-]+$/g, '');
	return text || null;
}

/** Drops Commons' tracking parameters (utm_*) from a URL. */
export function cleanUrl(url: string): string {
	const parsed = new URL(url);
	for (const key of [...parsed.searchParams.keys()]) {
		if (key.startsWith('utm_')) parsed.searchParams.delete(key);
	}
	return parsed.toString();
}

interface ExtValue {
	value?: string;
}

interface CommonsResponse {
	query?: {
		normalized?: { from: string; to: string }[];
		pages?: {
			title: string;
			missing?: boolean;
			imageinfo?: {
				thumburl?: string;
				thumbwidth?: number;
				thumbheight?: number;
				url?: string;
				width?: number;
				height?: number;
				descriptionurl?: string;
				extmetadata?: {
					Artist?: ExtValue;
					License?: ExtValue;
					LicenseShortName?: ExtValue;
					LicenseUrl?: ExtValue;
				};
			}[];
		}[];
	};
}

/** File name -> image with credits, only for files with an allowed license. */
export function imagesFromCommons(
	body: CommonsResponse,
): Map<string, ArtistImage> {
	const byTitle = new Map<string, ArtistImage>();
	for (const page of body.query?.pages ?? []) {
		const info = page.imageinfo?.[0];
		const meta = info?.extmetadata;
		if (page.missing || !info || !meta) continue;
		if (!isAllowedLicense(meta.License?.value)) continue;
		const src = info.thumburl ?? info.url;
		if (!src || !info.descriptionurl) continue;
		byTitle.set(page.title, {
			url: cleanUrl(src),
			width: info.thumbwidth ?? info.width ?? 0,
			height: info.thumbheight ?? info.height ?? 0,
			pageUrl: cleanUrl(info.descriptionurl),
			file: page.title.replace(/^File:/, ''),
			author: authorName(meta.Artist?.value),
			license:
				htmlToText(meta.LicenseShortName?.value) ??
				(meta.License?.value ?? '').toUpperCase(),
			licenseUrl: meta.LicenseUrl?.value
				? cleanUrl(meta.LicenseUrl.value)
				: null,
		});
	}
	// Map the titles we asked for to the normalized ones Commons answers with.
	const result = new Map<string, ArtistImage>();
	const normalized = new Map(
		(body.query?.normalized ?? []).map((n) => [n.from, n.to]),
	);
	for (const [title, image] of byTitle) result.set(title, image);
	for (const [from, to] of normalized) {
		const image = byTitle.get(to);
		if (image) result.set(from, image);
	}
	return result;
}

/** Picks, per artist, the first candidate file that has a usable license. */
export function pickImages(
	files: Map<string, string[]>,
	images: Map<string, ArtistImage>,
): Record<string, ArtistImage> {
	const picked: Record<string, ArtistImage> = {};
	for (const [mbid, candidates] of files) {
		for (const file of candidates) {
			const image = images.get(`File:${file}`);
			if (image) {
				picked[mbid] = image;
				break;
			}
		}
	}
	return picked;
}

function commonsUrl(titles: readonly string[]): URL {
	const url = new URL(COMMONS_API);
	url.search = new URLSearchParams({
		action: 'query',
		format: 'json',
		formatversion: '2',
		prop: 'imageinfo',
		iiprop: 'url|extmetadata',
		iiurlwidth: String(THUMB_WIDTH),
		iiextmetadatafilter: 'Artist|License|LicenseShortName|LicenseUrl',
		titles: titles.join('|'),
	}).toString();
	return url;
}

function json(
	status: number,
	body: unknown,
	cacheControl = 'no-store',
): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': cacheControl,
			'X-Content-Type-Options': 'nosniff',
		},
	});
}

function chunk<T>(items: readonly T[], size: number): T[][] {
	const chunks: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		chunks.push(items.slice(i, i + size));
	}
	return chunks;
}

export function handleArtistImagesRequest(
	url: URL,
	env: ImageEnv,
	fetcher: typeof fetch = fetch,
): Promise<Response> {
	const parsed = parseMbids(url.searchParams);
	if (!parsed.ok) {
		return Promise.resolve(json(400, { message: parsed.message }));
	}

	// Wikimedia asks for an identifiable User-Agent with contact details.
	const headers = {
		'User-Agent':
			env.WIKIMEDIA_USER_AGENT || env.LASTFM_USER_AGENT || DEFAULT_USER_AGENT,
		Accept: 'application/json',
	};
	const getJson = <T>(target: URL, accept?: string): Promise<T> =>
		fetcher(target, {
			headers: accept ? { ...headers, Accept: accept } : headers,
			signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
		}).then((response) => {
			if (!response.ok) throw new Error(`Upstream ${response.status}`);
			return response.json() as Promise<T>;
		});

	const sparqlUrl = new URL(SPARQL_ENDPOINT);
	sparqlUrl.searchParams.set('query', buildSparql(parsed.mbids));

	return (
		getJson<SparqlResults>(sparqlUrl, 'application/sparql-results+json')
			// 1. Wikidata: candidate files per artist.
			.then((sparql) => {
				const files = filesFromSparql(sparql);
				const titles = [
					...new Set([...files.values()].flat().map((f) => `File:${f}`)),
				];
				// 2. Commons: thumbnails and credits, 50 titles per request.
				return Promise.all(
					chunk(titles, COMMONS_BATCH).map((batch) =>
						getJson<CommonsResponse>(commonsUrl(batch)).then(imagesFromCommons),
					),
				).then((maps) => {
					const images = new Map(maps.flatMap((m) => [...m]));
					const body: ArtistImagesResponse = {
						images: pickImages(files, images),
					};
					return json(200, body, CACHE_OK);
				});
			})
			// Photos are optional: the client falls back to covers.
			.catch(() => json(502, { message: 'Wikimedia could not be reached' }))
	);
}

/** Vercel entry point (Node.js runtime, Web Request/Response signature). */
export function GET(request: Request): Promise<Response> {
	return handleArtistImagesRequest(new URL(request.url), process.env);
}
