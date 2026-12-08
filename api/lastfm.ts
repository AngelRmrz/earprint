/**
 * Vercel serverless function: GET /api/lastfm?method=...&user=...
 *
 * Read-only proxy to the Last.fm API. It adds the API key server-side,
 * only allows a whitelist of public read methods and parameters, sets an
 * identifiable User-Agent and edge-cache headers. It stores nothing.
 *
 * The same handler is mounted by the Vite dev server (see vite.config.ts),
 * so `npm run dev` works without the Vercel CLI.
 */

const LASTFM_ENDPOINT = 'https://ws.audioscrobbler.com/2.0/';
const DEFAULT_USER_AGENT = 'earprint/0.1';

const PERIODS = new Set([
	'7day',
	'1month',
	'3month',
	'6month',
	'12month',
	'overall',
]);

/** Allowed parameters per method (keys are lowercase method names). */
const METHODS: Record<string, readonly string[]> = {
	'user.getinfo': ['user'],
	'user.gettopartists': ['user', 'period', 'limit', 'page'],
	'user.gettoptracks': ['user', 'period', 'limit', 'page'],
	'user.gettopalbums': ['user', 'period', 'limit', 'page'],
	'user.getrecenttracks': ['user', 'limit', 'page', 'from', 'to'],
};

const USERNAME = /^[A-Za-z0-9_-]{2,32}$/;
const POSITIVE_INT = /^[1-9]\d{0,9}$/;
const UNIX_SECONDS = /^\d{1,10}$/;

const VALIDATORS: Record<string, (value: string) => boolean> = {
	user: (v) => USERNAME.test(v),
	period: (v) => PERIODS.has(v),
	limit: (v) => POSITIVE_INT.test(v) && Number(v) <= 1000,
	page: (v) => POSITIVE_INT.test(v) && Number(v) <= 1_000_000,
	from: (v) => UNIX_SECONDS.test(v),
	to: (v) => UNIX_SECONDS.test(v),
};

export interface ProxyEnv {
	LASTFM_API_KEY?: string;
	LASTFM_USER_AGENT?: string;
}

type Validated =
	| { ok: true; method: string; params: URLSearchParams }
	| { ok: false; message: string };

/** Validates the incoming query string. Pure; exported for tests. */
export function validateQuery(query: URLSearchParams): Validated {
	const method = query.get('method')?.toLowerCase() ?? '';
	const allowed = METHODS[method];
	if (!allowed) return { ok: false, message: 'Unsupported method' };

	const params = new URLSearchParams({ method });
	for (const [key, value] of query) {
		if (key === 'method') continue;
		if (!allowed.includes(key)) {
			return { ok: false, message: `Unsupported parameter: ${key}` };
		}
		if (!VALIDATORS[key]?.(value)) {
			return { ok: false, message: `Invalid value for ${key}` };
		}
		params.set(key, value);
	}
	if (!params.has('user')) return { ok: false, message: 'Missing user' };
	return { ok: true, method, params };
}

/** Edge cache policy for a successful response. Exported for tests. */
export function cacheControlFor(
	method: string,
	params: URLSearchParams,
	nowSeconds: number,
): string {
	if (method === 'user.getrecenttracks') {
		const to = Number(params.get('to'));
		// A range that ended over an hour ago is effectively immutable.
		if (params.has('to') && to < nowSeconds - 3600) {
			return 'public, s-maxage=86400, stale-while-revalidate=604800';
		}
		return 'public, s-maxage=60';
	}
	if (method === 'user.getinfo') {
		return 'public, s-maxage=300, stale-while-revalidate=3600';
	}
	return 'public, s-maxage=3600, stale-while-revalidate=86400';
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

export function handleLastfmRequest(
	url: URL,
	env: ProxyEnv,
	nowSeconds = Math.floor(Date.now() / 1000),
): Promise<Response> {
	const apiKey = env.LASTFM_API_KEY;
	if (!apiKey) {
		return Promise.resolve(
			json(500, { error: 0, message: 'Server is missing LASTFM_API_KEY' }),
		);
	}

	const validated = validateQuery(url.searchParams);
	if (!validated.ok) {
		return Promise.resolve(json(400, { error: 6, message: validated.message }));
	}

	const upstream = new URL(LASTFM_ENDPOINT);
	upstream.search = validated.params.toString();
	upstream.searchParams.set('api_key', apiKey);
	upstream.searchParams.set('format', 'json');
	const cacheControl = cacheControlFor(
		validated.method,
		validated.params,
		nowSeconds,
	);

	return (
		fetch(upstream, {
			headers: { 'User-Agent': env.LASTFM_USER_AGENT || DEFAULT_USER_AGENT },
		})
			// 1. Read the body as JSON (null if Last.fm sent something else).
			.then((response) =>
				response
					.json()
					.catch(() => null)
					.then((body: unknown) => relay(response, body, cacheControl)),
			)
			// 2. fetch only rejects when Last.fm could not be reached.
			.catch(() =>
				json(502, { error: 16, message: 'Last.fm could not be reached' }),
			)
	);
}

/** Builds the response for the browser from Last.fm's response. */
function relay(
	response: Response,
	body: unknown,
	cacheControl: string,
): Response {
	if (body === null) {
		return json(502, { error: 16, message: 'Invalid response from Last.fm' });
	}
	const hasError = typeof body === 'object' && 'error' in body;
	if (!response.ok || hasError) {
		// Pass Last.fm's error through; never cache failures.
		return json(response.ok ? 400 : response.status, body);
	}
	return json(200, body, cacheControl);
}

/** Vercel entry point (Node.js runtime, Web Request/Response signature). */
export function GET(request: Request): Promise<Response> {
	return handleLastfmRequest(new URL(request.url), process.env);
}
