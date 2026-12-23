import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

/**
 * One test run for the whole repo, across three packages that want three
 * different things from their environment.
 *
 * The engine and the server both run in plain node, and for both that is a
 * claim their tests make rather than a convenience. The engine is deliberately
 * free of anything a browser or a phone would bring. The server's only runtime
 * dependency is `fetch`, `Request` and `Response`, which node has had for
 * years and which Workers is built on, so a server test that needed `wrangler`
 * would mean `worker.ts` had stopped being thin.
 *
 * `apps/web` has tests too, and they need a DOM. The environment is switched
 * per directory rather than globally: giving the engine a jsdom environment
 * would make it slower and, worse, would stop its tests from catching the day
 * somebody reaches for `window` or `localStorage` inside the reducer. The
 * environment the engine runs in is part of what its tests assert.
 *
 * That is also why `packages/server/tests` gets no `environmentMatchGlobs`
 * entry of its own. Node is what it wants, node is the default, and listing
 * the common case would invite someone later to "simplify" this by moving the
 * default rather than the exception.
 *
 * `apps/mobile/tests` is here too, and in plain node, which needs saying
 * because the obvious expectation is jsdom. The phone's tests do not mount a
 * React Native tree and cannot: this repository holds two React majors at
 * once, React 18 for the web app and React 19 for Expo, so there is no single
 * environment in one vitest run that can render both. The answer was to put
 * the phone's rules somewhere a renderer is not needed to check them -
 * `apps/mobile/src/opening/` is pure and free of `react-native` on purpose -
 * and to read the component off disk for the rules that only exist in its
 * layout, which is the same route `apps/web/tests/rtl.test.tsx` already takes
 * to the stylesheet. A test that needed to mount the phone would be a sign
 * that a rule had moved back into a component.
 *
 * `environmentMatchGlobs` is a vitest 2 feature. If this repo ever moves to
 * vitest 3 it becomes project configs (`test.projects`); the shape of the
 * decision, node for the engine and the server, jsdom for the web app, one
 * command for all three, does not change.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@therapy-sim/design': fileURLToPath(new URL('./packages/design/src/index.ts', import.meta.url)),
      '@therapy-sim/engine': fileURLToPath(new URL('./packages/engine/src/index.ts', import.meta.url)),
    },
  },
  // The web tests are `.tsx`. Vitest's esbuild transform reads the `jsx`
  // setting from the nearest tsconfig, which is the root one here, stated
  // outright so a future tsconfig split cannot silently break the transform.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    environmentMatchGlobs: [['apps/web/tests/**', 'jsdom']],
    include: [
      'packages/engine/tests/**/*.test.ts',
      // The design registry, shared by both apps. It is deliberately a
      // module with no `react-native` import and no DOM, which is exactly
      // what lets it be tested here in plain node alongside everything
      // else, in one command, while guarding what both apps render.
      'packages/design/tests/**/*.test.ts',
      'packages/server/tests/**/*.test.ts',
      'apps/web/tests/**/*.test.{ts,tsx}',
      'apps/mobile/tests/**/*.test.ts',
    ],
  },
});
