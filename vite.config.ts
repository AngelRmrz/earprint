import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import {
	handleArtistImagesRequest,
	type ImageEnv,
} from './api/artist-images.ts';
import { handleLastfmRequest, type ProxyEnv } from './api/lastfm.ts';

type Handler = (url: URL) => Promise<Response>;

/**
 * Serves the Vercel functions in api/ from the Vite dev server, so the app
 * works with plain `npm run dev`. Env vars come from .env.local and stay on
 * the server (no VITE_ prefix, never bundled).
 */
function apiDevProxy(routes: Record<string, Handler>): Plugin {
	return {
		name: 'earprint:api-dev-proxy',
		apply: 'serve',
		configureServer(server) {
			for (const [path, handle] of Object.entries(routes)) {
				server.middlewares.use(path, (req, res, next) => {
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
		},
	};
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env: ProxyEnv & ImageEnv = loadEnv(mode, process.cwd(), [
		'LASTFM_',
		'WIKIMEDIA_',
	]);
	return {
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
