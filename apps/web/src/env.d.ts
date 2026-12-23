/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set by the Pages workflow to the repository URL. */
  readonly VITE_REPO_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
