import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './': the built site is served from an artifact URL, so every asset path must be relative
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { environment: 'node' },
})
