/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WHOOP_CLIENT_ID: string;
  readonly VITE_WHOOP_REDIRECT_URI: string;
  readonly VITE_WHOOP_ENABLED: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
