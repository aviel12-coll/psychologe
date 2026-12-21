import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { bootScript, themesCss } from '../../packages/design/src/index';

/**
 * Dev-server endpoints for the classifier and the rephraser.
 *
 * These are the same two routes the deployed Worker serves, and since this
 * commit they run the same handler: `packages/server/http.ts` owns the
 * method check, the size cap, the input limits, the quota and the status
 * codes, and this file only reads the socket. Dev and production can now
 * only disagree about the quota store (in memory here, a Durable Object
 * there), which is exactly the part you want different while developing.
 *
 * The handler is still imported lazily, so a missing API key, or a missing
 * SDK, breaks one request instead of the whole dev server.
 */
/**
 * The palettes, as a stylesheet that exists only while the build runs.
 *
 * `apps/web/src/ui/styles.css` holds the design of this app and not one of
 * its colours. Every `var(--bg)` in it resolves to a value generated here
 * from `packages/design`, the same registry the phone resolves through
 * `apps/mobile/src/theme.ts`.
 *
 * A virtual module rather than a file written into `src/`, because a
 * generated file that lives in the repository is a copy with a comment on
 * top asking to be left alone, and the thing this replaces is precisely a
 * copy that went stale while everyone believed a comment. There is no file
 * to forget to regenerate: the dev server builds it on start and the
 * production build builds it again.
 *
 * `packages/design/tests/css.test.ts` guards the other direction, holding
 * the stylesheet to asking only for properties this emits.
 *
 * The import at the top of this file is relative rather than
 * `@therapy-sim/design`, and that is not an oversight. Vite bundles its own
 * config with esbuild before any of the `resolve.alias` below exists, and
 * node cannot load the package's TypeScript entry on its own. A relative
 * path is inlined by that bundling step and works in both. It also makes
 * the registry a config dependency, so editing a theme restarts the dev
 * server and the stylesheet is rebuilt.
 */
const TOKENS_ID = 'virtual:design-tokens.css';

function designTokens(): Plugin {
  const resolved = '\0' + TOKENS_ID;
  return {
    name: 'therapy-sim-design-tokens',
    resolveId: (id) => (id === TOKENS_ID ? resolved : null),
    load: (id) => (id === resolved ? themesCss() : null),

    /*
     * The stored theme, applied before the first paint.
     *
     * This runs in `<head>`, ahead of the stylesheet and well ahead of
     * React, so a player who chose the purple theme never watches the warm
     * one flash past. It is generated from the registry for the same reason
     * the stylesheet is: the alternative spells the storage key and the
     * list of themes into `index.html`, where adding a theme later would
     * mean remembering a file nobody would think to look at.
     */
    transformIndexHtml: () => [
      { tag: 'script', children: bootScript(), injectTo: 'head' as const },
    ],
  };
}

function apiEndpoints(): Plugin {
  return {
    name: 'therapy-sim-api',
    configureServer(server) {
      // One store for the life of the dev server. Restarting it hands
      // everyone a fresh allowance, which is the point of a dev store.
      let store: unknown;

      const serve = (route: 'classify' | 'respond') => {
        return async (req: IncomingMessage, res: ServerResponse) => {
          try {
            const { MAX_BODY_BYTES, DEVICE_HEADER } = await server.ssrLoadModule(
              '/../../packages/server/protocol.ts',
            );

            // Read with a hard ceiling rather than buffering whatever arrives.
            // On overflow we stop reading, answer, and only then drop the
            // socket: destroying it first would reach the client as a
            // network error instead of the 413 that explains itself.
            const rawBody = await new Promise<string | null>((resolve) => {
              const chunks: Buffer[] = [];
              let size = 0;
              let settled = false;
              const settle = (value: string | null) => {
                if (settled) return;
                settled = true;
                resolve(value);
              };
              req.on('data', (chunk: Buffer) => {
                size += chunk.length;
                if (size > MAX_BODY_BYTES) {
                  req.pause();
                  return settle(null);
                }
                chunks.push(chunk);
              });
              req.on('end', () => settle(Buffer.concat(chunks).toString('utf8')));
              req.on('error', () => settle(null));
            });

            if (rawBody === null) {
              res.statusCode = 413;
              res.setHeader('content-type', 'application/json; charset=utf-8');
              res.setHeader('connection', 'close');
              res.end(JSON.stringify({ error: 'body_too_large', message: 'הבקשה ארוכה מדי.' }), () =>
                req.destroy(),
              );
              return;
            }

            const { handleApi } = await server.ssrLoadModule('/../../packages/server/http.ts');
            if (!store) {
              const { MemoryQuotaStore } = await server.ssrLoadModule(
                '/../../packages/server/quota.ts',
              );
              store = new MemoryQuotaStore();
            }

            const header = req.headers[DEVICE_HEADER];
            const result = await handleApi({
              route,
              method: req.method ?? 'GET',
              deviceId: Array.isArray(header) ? (header[0] ?? null) : (header ?? null),
              rawBody,
              quota: store,
              log: (message: string) => server.config.logger.warn(message),
            });

            res.statusCode = result.status;
            res.setHeader('content-type', 'application/json; charset=utf-8');
            for (const [key, value] of Object.entries(result.headers ?? {})) {
              res.setHeader(key, value as string);
            }
            res.end(JSON.stringify(result.body));
          } catch (error) {
            // Loading the module itself failed: no SDK, a syntax error. The
            // client falls back to the offline classifier, so this costs
            // accuracy, not the session.
            server.config.logger.warn(`[/api/${route}] ${(error as Error).message}`);
            res.statusCode = 500;
            res.setHeader('content-type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'upstream_error', message: (error as Error).message }));
          }
        };
      };

      server.middlewares.use('/api/classify', serve('classify'));
      server.middlewares.use('/api/respond', serve('respond'));
    },
  };
}

export default defineConfig({
  // GitHub Pages serves a project site from /<repo>/, not from the root, so
  // every asset URL needs that prefix. It comes from the environment rather
  // than being hard-coded: locally the variable is unset and the app stays at
  // '/', which keeps `vite dev` and `vite preview` working at the address you
  // would expect. The workflow sets it.
  base: process.env.PAGES_BASE ?? '/',
  plugins: [react(), designTokens(), apiEndpoints()],
  resolve: {
    alias: {
      // Point straight at the workspace source: no build step between an
      // engine edit and the page reloading.
      '@therapy-sim/design': fileURLToPath(
        new URL('../../packages/design/src/index.ts', import.meta.url),
      ),
      '@therapy-sim/engine': fileURLToPath(
        new URL('../../packages/engine/src/index.ts', import.meta.url),
      ),
    },
  },
  server: {
    fs: { allow: ['../..'] },
    // The phone needs to reach this machine, not its own loopback.
    host: true,
    port: 5173,
    strictPort: true,
  },
});
