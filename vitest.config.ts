import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

/**
 * One test run for the whole repo. The engine is the bulk of it, and it is
 * deliberately free of anything a browser or a phone would bring — so those
 * run in plain node, in under two seconds.
 *
 * `apps/web` now has tests too, and they need a DOM. The environment is
 * switched per directory rather than globally: giving the engine a jsdom
 * environment would make it slower and, worse, would stop its tests from
 * catching the day somebody reaches for `window` or `localStorage` inside
 * the reducer. The environment the engine runs in is part of what its tests
 * assert.
 *
 * `environmentMatchGlobs` is a vitest 2 feature. If this repo ever moves to
 * vitest 3 it becomes two project configs (`test.projects`); the shape of the
 * decision — node for the engine, jsdom for the web app, one command — does
 * not change.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@therapy-sim/engine': fileURLToPath(new URL('./packages/engine/src/index.ts', import.meta.url)),
    },
  },
  // The web tests are `.tsx`. Vitest's esbuild transform reads the `jsx`
  // setting from the nearest tsconfig, which is the root one here — stated
  // outright so a future tsconfig split cannot silently break the transform.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    environmentMatchGlobs: [['apps/web/tests/**', 'jsdom']],
    include: ['packages/engine/tests/**/*.test.ts', 'apps/web/tests/**/*.test.{ts,tsx}'],
  },
});
