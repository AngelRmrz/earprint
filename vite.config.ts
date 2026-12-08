import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { handleLastfmRequest, type ProxyEnv } from './api/lastfm.ts';

/**
 * Serves the Vercel function api/lastfm.ts from the Vite dev server, so the
 * app works with plain `npm run dev`. Env vars come from .env.local and stay
 * on the server (no VITE_ prefix, never bundled).
 */
function lastfmDevProxy(env: ProxyEnv): Plugin {
	return {
		name: 'earprint:lastfm-dev-proxy',
		apply: 'serve',
		configureServer(server) {
			server.middlewares.use('/api/lastfm', (req, res, next) => {
				const url = new URL(
					req.originalUrl ?? req.url ?? '/',
					'http://localhost',
				);
				handleLastfmRequest(url, env)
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
		},
	};
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), 'LASTFM_');
	return {
		devtools: {
			// Remove this `apply` property to enable devtools for build as well
			apply: 'serve',
		},
		plugins: [
			react(),
			babel({ presets: [reactCompilerPreset()] }),
			tailwindcss(),
			lastfmDevProxy(env),
		],
	};
});
