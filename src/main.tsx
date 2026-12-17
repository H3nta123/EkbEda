import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import '@fontsource-variable/onest'
import './styles.css'
import { App, type Saved } from './App'
import { hot } from './lib/claude'

const start = (saved: unknown) =>
  createRoot(document.getElementById('root')!).render(<StrictMode><App saved={(saved ?? {}) as Saved} /></StrictMode>)

const h = hot()
h?.ready ? h.ready(start) : start(h?.data)
