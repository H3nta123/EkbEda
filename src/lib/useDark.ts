import { useSyncExternalStore } from 'react'

// The Claude viewer sets data-theme="dark"/"light" on <html>, or nothing (then the OS decides).
const mq = matchMedia('(prefers-color-scheme: dark)')
const get = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : mq.matches }
const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  mq.addEventListener('change', cb)
  return () => { mo.disconnect(); mq.removeEventListener('change', cb) }
}
export const useDark = () => useSyncExternalStore(subscribe, get)
