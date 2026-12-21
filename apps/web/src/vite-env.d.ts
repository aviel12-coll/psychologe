/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_LOCAL_CLASSIFIER?: string;
  /** Absolute base URL of the deployed Worker. Empty or unset: same origin. */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/**
 * The generated token stylesheet. It has no file on disk, so TypeScript has
 * nothing to find unless it is declared: see the `designTokens` plugin in
 * `vite.config.ts` for what it contains and why it is not checked in.
 */
declare module 'virtual:design-tokens.css';
