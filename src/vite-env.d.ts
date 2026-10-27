/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_LOCAL_CLASSIFIER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
