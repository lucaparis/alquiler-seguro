/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL del backend. Vacío = http://localhost:8000 */
  readonly VITE_API_URL?: string
  /** "true" para usar datos de ejemplo sin backend */
  readonly VITE_USAR_EJEMPLO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
