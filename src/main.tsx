import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './index.css'
import { App } from './App'
import { demoBackend } from './lib/demo'
import { supabaseBackend } from './lib/supabase'
import { applyTheme, savedDark } from './lib/theme'

applyTheme(savedDark())

const env = import.meta.env
const backend = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
  ? supabaseBackend(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
  : demoBackend()

createRoot(document.getElementById('root')!).render(
  <StrictMode><App backend={backend} mapKey={env.VITE_YANDEX_MAPS_KEY} /></StrictMode>,
)
