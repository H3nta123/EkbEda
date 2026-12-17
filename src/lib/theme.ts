import { useEffect, useState } from 'react'

/** Light by default; the choice is remembered on this device. main.tsx applies it before the first paint. */
export function savedDark() {
  try { return localStorage.getItem('theme') === 'dark' } catch { return false }
}
export const applyTheme = (dark: boolean) => document.documentElement.classList.toggle('dark', dark)

export function useTheme() {
  const [dark, setDark] = useState(savedDark)
  useEffect(() => {
    applyTheme(dark)
    try { localStorage.setItem('theme', dark ? 'dark' : 'light') } catch { /* storage may be blocked */ }
  }, [dark])
  return [dark, setDark] as const
}
