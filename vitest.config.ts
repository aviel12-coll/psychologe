import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

/**
 * One test run for the whole repo.
 *
 * Both packages run in plain node, and that is a claim their tests make rather
 * than a convenience: the engine is free of anything a browser or a phone would
 * bring, and the server's only runtime dependency is `fetch`, `Request` and
 * `Response`, which node has had for years and Workers is built on. A test
 * here that needed jsdom, or a Workers runtime, would mean something had
 * reached for the platform it was supposed to be independent of.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@therapy-sim/engine': fileURLToPath(new URL('./packages/engine/src/index.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['packages/engine/tests/**/*.test.ts', 'packages/server/tests/**/*.test.ts'],
  },
});
