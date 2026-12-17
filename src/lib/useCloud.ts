import { useEffect, useState } from 'react'
import type { Db } from './claude'
import { parseCustom, parseProfiles, parseReviews } from './places'
import type { Place, Profiles, Reviews } from '../types'

export interface Cloud {
  status: 'connecting' | 'ready' | 'offline'
  note: string
  db: Db | null
  uid: string
  profiles: Profiles
  reviews: Reviews
  wish: Set<string>
  custom: Place[]
}

const initial: Cloud = { status: 'connecting', note: '', db: null, uid: '', profiles: { a: null, b: null }, reviews: {}, wish: new Set(), custom: [] }

/** Connects to the artifact's shared db and keeps profiles, reviews, wishlist and added places live. */
export function useCloud(): Cloud {
  const [c, setC] = useState(initial)
  useEffect(() => {
    const use = window.claude?.use
    const set = (p: Partial<Cloud>) => setC(s => ({ ...s, ...p }))
    if (!use) { set({ status: 'offline', note: 'Откройте сайт по ссылке на claude.ai: там работает вход и общие отзывы.' }); return }
    const slow = setTimeout(() => set({ note: 'Подключение затянулось. Проверьте интернет и обновите страницу.' }), 10_000)
    const unsubs: (() => void)[] = []
    let dead = false
    ;(async () => {
      const [db, user] = await Promise.all([use('db'), use('user')])
      if (dead) return
      if (!db || !user) { clearTimeout(slow); set({ status: 'offline', note: 'Войдите в свой аккаунт Claude, чтобы зайти на сайт.' }); return }
      const uid = await user.id()
      if (dead) return
      set({ db, uid })
      const fail = (e: Error) => { clearTimeout(slow); set({ note: 'Не удалось подключиться: ' + e.message }) }
      unsubs.push(
        db.collection('profiles').onSnapshot(s => { clearTimeout(slow); set({ status: 'ready', note: '', profiles: parseProfiles(s.docs) }) }, fail),
        db.collection('reviews').onSnapshot(s => set({ reviews: parseReviews(s.docs) }), fail),
        db.collection('wish').onSnapshot(s => set({ wish: new Set(s.docs.map(d => d.id)) }), fail),
        db.collection('custom').onSnapshot(s => set({ custom: parseCustom(s.docs) }), fail),
      )
    })()
    return () => { dead = true; clearTimeout(slow); unsubs.forEach(u => u()) }
  }, [])
  return c
}
