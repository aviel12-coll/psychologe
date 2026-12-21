import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setApiBase } from '@therapy-sim/engine';
import App from './ui/App';
// The palettes, generated from `packages/design` by the plugin in
// `vite.config.ts`. It is a virtual module: there is no such file on disk,
// which is the point. See the comment on the plugin.
import 'virtual:design-tokens.css';
import './ui/styles.css';

/**
 * Where this build looks for the two endpoints.
 *
 * An empty base means "the page's own origin", which is correct in
 * development, where the Vite dev server serves the page and `/api/*` from
 * the same place. It is wrong on GitHub Pages: that site is static, there is
 * no `/api` on it at all, and every turn would 404 into the offline
 * classifier (the weakest the game ever plays), with nothing on screen
 * saying so.
 *
 * So the base is a build-time variable that defaults to the relative path.
 * `npm run dev` is unchanged, and a deployed build can be pointed at the
 * Worker without touching this file.
 *
 * The app reads the variable and hands it to the engine, never the other way
 * round: `import.meta.env` does not exist under Metro, and the comment at the
 * top of `config.ts` explains why reaching for it there breaks the iOS build.
 *
 * This URL is not a secret: it is in the network tab of every deployed
 * build. `pages.yml` therefore reads it from a repository *variable*, not a
 * secret. A secret would be the wrong tool twice over: it protects nothing,
 * and GitHub would mask it in the build log, making a wrong value harder to
 * diagnose rather than easier.
 */
setApiBase(import.meta.env.VITE_API_BASE ?? '');

const root = document.getElementById('root');
if (!root) throw new Error('missing #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
