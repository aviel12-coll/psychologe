import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

/**
 * One test run for the whole repo. The engine is the only thing worth testing
 * at this level, and it is deliberately free of anything a browser or a phone
 * would bring — so these run in plain node, in under two seconds.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@therapy-sim/engine': fileURLToPath(new URL('./packages/engine/src/index.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['packages/engine/tests/**/*.test.ts'],
  },
});
