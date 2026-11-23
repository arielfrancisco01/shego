/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base da API Shego, sem barra final (ex.: https://api.kikis.ao). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
