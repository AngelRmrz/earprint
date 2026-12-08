import { defineConfig } from 'vitest/config';

// Kept separate from vite.config.ts so unit tests of pure modules
// (stats engine, source adapters) run without the React/Babel pipeline.
// Live tests (*.live.test.ts) hit the real Last.fm API and only run via
// `npm run test:live` (see vitest.live.config.ts).
export default defineConfig({
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
		exclude: ['**/node_modules/**', '**/*.live.test.ts'],
		passWithNoTests: true,
	},
});
