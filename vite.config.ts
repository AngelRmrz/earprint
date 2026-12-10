import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import {
	handleArtistImagesRequest,
	type ImageEnv,
} from './api/artist-images.ts';
import { handleLastfmRequest, type ProxyEnv } from './api/lastfm.ts';

type Handler = (url: URL) => Promise<Response>;

/**
 * Headers for every path in vercel.json (CSP and friends), so `vite preview`
 * serves the build with the same policy as production. Not applied to
 * `vite dev`: its React refresh preamble is an inline script.
 */
function productionHeaders(): Record<string, string> {
	const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
		headers: { source: string; headers: { key: string; value: string }[] }[];
	};
	const all = config.headers.find((h) => h.source === '/(.*)');
	return Object.fromEntries(all?.headers.map((h) => [h.key, h.value]) ?? []);
}

/**
 * Serves the Vercel functions in api/ from the Vite dev and preview servers,
 * so the app works with plain `npm run dev` and `npm run preview`. Env vars come from .env.local and stay on
 * the server (no VITE_ prefix, never bundled).
 */
function apiDevProxy(routes: Record<string, Handler>): Plugin {
	return {
		name: 'earprint:api-dev-proxy',
		configureServer: (server) => mount(server.middlewares),
		configurePreviewServer: (server) => mount(server.middlewares),
	};

	function mount(middlewares: Connect.Server) {
		for (const [path, handle] of Object.entries(routes)) {
			middlewares.use(path, (req, res, next) => {
				const url = new URL(
					req.originalUrl ?? req.url ?? '/',
					'http://localhost',
				);
				handle(url)
					.then((response) =>
						response.text().then((text) => {
							res.statusCode = response.status;
							response.headers.forEach((value, key) =>
								res.setHeader(key, value),
							);
							res.end(text);
						}),
					)
					.catch(next);
			});
		}
	}
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env: ProxyEnv & ImageEnv = loadEnv(mode, process.cwd(), [
		'LASTFM_',
		'WIKIMEDIA_',
	]);
	return {
		preview: { headers: productionHeaders() },
		devtools: {
			// Remove this `apply` property to enable devtools for build as well
			apply: 'serve',
		},
		plugins: [
			react(),
			babel({ presets: [reactCompilerPreset()] }),
			tailwindcss(),
			apiDevProxy({
				'/api/lastfm': (url) => handleLastfmRequest(url, env),
				'/api/artist-images': (url) => handleArtistImagesRequest(url, env),
			}),
		],
	};
});
