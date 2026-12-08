import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// Runs *.live.test.ts against the real Last.fm API, using LASTFM_API_KEY and
// LASTFM_TEST_USER from .env.local. Not part of `npm test` or CI.
export default defineConfig(({ mode }) => ({
	test: {
		environment: 'node',
		include: ['src/**/*.live.test.ts', 'api/**/*.live.test.ts'],
		env: loadEnv(mode, process.cwd(), 'LASTFM_'),
		testTimeout: 30_000,
	},
}));
