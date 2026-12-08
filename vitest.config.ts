import { defineConfig } from 'vitest/config'

// Kept separate from vite.config.ts so unit tests of pure modules
// (stats engine, source adapters) run without the React/Babel pipeline.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
    passWithNoTests: true,
  },
})
