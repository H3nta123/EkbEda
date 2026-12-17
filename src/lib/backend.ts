import { useSyncExternalStore } from 'react'
import type { Kind, Place, Profiles, Review, Reviews, Slot } from '../types'

export interface Shared {
  ready: boolean                       // first load finished
  /** slot is set in open mode, where you pick who you are instead of logging in */
  user: { id: string; email: string; slot?: Slot } | null
  profiles: Profiles
  reviews: Reviews
  wish: Set<string>
  custom: Place[]
  error: string
}
export interface NewPlace { n: string; c: Kind; a: string; y: number; x: number }

/** What the app needs from storage + accounts. Supabase in production, an in-memory demo without keys. */
export interface Backend {
  demo: boolean
  /** No login: the two of you just pick who you are (supabase/open-access.sql). */
  open: boolean
  pick(slot: Slot | null): void
  get(): Shared
  subscribe(cb: () => void): () => void
  /** Accounts are created by hand in the Supabase dashboard: there is no sign-up on the site. */
  signIn(login: string, password: string): Promise<void>
  signOut(): Promise<void>
  claim(slot: Slot, name: string): Promise<void>
  saveReview(place: string, slot: Slot, r: Review): Promise<void>
  deleteReview(place: string, slot: Slot): Promise<void>
  setWish(place: string, slot: Slot, on: boolean): Promise<void>
  addPlace(p: NewPlace, slot: Slot): Promise<string>
}

export const emptyShared: Shared = { ready: false, user: null, profiles: { a: null, b: null }, reviews: {}, wish: new Set(), custom: [], error: '' }

/** Tiny observable state shared by both backends. */
export function store(initial: Shared) {
  let s = initial
  const subs = new Set<() => void>()
  return {
    get: () => s,
    set(p: Partial<Shared>) { s = { ...s, ...p }; subs.forEach(f => f()) },
    subscribe(cb: () => void) { subs.add(cb); return () => { subs.delete(cb) } },
  }
}

export const useShared = (b: Backend) => useSyncExternalStore(b.subscribe, b.get)
