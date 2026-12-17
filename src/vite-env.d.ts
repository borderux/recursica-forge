/// <reference types="vite/client" />

/** The Vite environment variables the app reads (see .env). Without them they type as `any`. */
interface ImportMetaEnv {
  readonly VITE_RECURSICA_API_URL?: string
  readonly VITE_PLUGIN_PHRASE?: string
}
