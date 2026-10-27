import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import type { Plugin } from 'vite';

/**
 * Dev-server endpoint for the classifier.
 *
 * The handler is imported lazily so that a missing API key, or a missing SDK,
 * breaks this one request instead of the whole dev server.
 */
function apiEndpoint(route: string, module: string, fn: string): Plugin {
  return {
    name: `therapy-sim${route.replace(/\//g, '-')}`,
    configureServer(server) {
      server.middlewares.use(route, async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end('POST only');
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));

          const mod = await server.ssrLoadModule(module);
          const result = await mod[fn](body);

          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify(result));
        } catch (error) {
          // The client falls back to the offline classifier on any failure,
          // so a bad key costs accuracy, not the session.
          server.config.logger.warn(`[${route}] ${(error as Error).message}`);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: (error as Error).message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    apiEndpoint('/api/classify', '/server/classify.ts', 'classify'),
    apiEndpoint('/api/respond', '/server/respond.ts', 'respond'),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
