/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_YANDEX_MAPS_KEY?: string
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  /** 'true': no login, pick who you are (needs supabase/open-access.sql) */
  readonly VITE_OPEN_ACCESS?: string
}
