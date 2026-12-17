import type { Backend } from './backend'
import { emptyShared, store } from './backend'
import { newId } from './places'

/** Runs the whole site without keys: one fake account, data kept in memory until reload. For a first look and for testing. */
export function demoBackend(): Backend {
  const s = store({ ...emptyShared, ready: true })
  const wait = () => new Promise(r => setTimeout(r, 150))
  return {
    demo: true,
    get: s.get,
    subscribe: s.subscribe,
    async signIn(email) { await wait(); s.set({ user: { id: 'demo-' + email, email } }) },
    async signUp(email) { await wait(); s.set({ user: { id: 'demo-' + email, email } }); return 'ok' },
    async signOut() { s.set({ user: null }) },
    async claim(slot, name) {
      const { profiles, user } = s.get()
      if (profiles[slot] || !user) throw new Error('Этот профиль уже занят.')
      s.set({ profiles: { ...profiles, [slot]: { uid: user.id, name } } })
    },
    async saveReview(place, slot, r) { await wait(); const rv = s.get().reviews; s.set({ reviews: { ...rv, [place]: { ...rv[place], [slot]: r } } }) },
    async deleteReview(place, slot) {
      const mine = { ...s.get().reviews[place] }
      delete mine[slot]
      const rv = { ...s.get().reviews, [place]: mine }
      if (!Object.keys(mine).length) delete rv[place]
      s.set({ reviews: rv })
    },
    async setWish(place, _slot, on) { const w = new Set(s.get().wish); on ? w.add(place) : w.delete(place); s.set({ wish: w }) },
    async setAgain(place, _slot, on) { const w = new Set(s.get().again); on ? w.add(place) : w.delete(place); s.set({ again: w }) },
    async addPlace(p) { const id = 'u' + newId(); s.set({ custom: [...s.get().custom, { id, ...p }] }); return id },
  }
}
