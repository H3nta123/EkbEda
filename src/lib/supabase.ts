import { createClient, type Session } from '@supabase/supabase-js'
import type { Slot } from '../types'
import type { Backend, NewPlace } from './backend'
import { emptyShared, store } from './backend'
import { loginToEmail, toPlaces, toProfiles, toReviews, type PlaceRow, type ProfileRow, type ReviewRow } from './places'

const RU: [RegExp, string][] = [
  [/Invalid login credentials/i, 'Неверный логин или пароль.'],
  [/Email not confirmed/i, 'Аккаунт не подтверждён: в Supabase у пользователя должно стоять Auto Confirm.'],
  [/duplicate key|row-level security/i, 'Этот профиль уже занят.'],
  [/permission denied/i, 'База не пускает без входа: выполните supabase/open-access.sql в SQL Editor Supabase.'],
  [/Failed to fetch|NetworkError/i, 'Нет связи с сервером. Проверьте интернет.'],
]
const human = (e: { message: string }) => new Error(RU.find(([re]) => re.test(e.message))?.[1] ?? e.message)
const check = <T,>(r: { data: T; error: { message: string } | null } | { data: unknown; error: { message: string } }) => { if (r.error) throw human(r.error); return r.data as T }

export function supabaseBackend(url: string, key: string, open = false): Backend {
  const sb = createClient(url, key)
  const s = store(emptyShared)

  const load = {
    profiles: async () => s.set({ profiles: toProfiles(check(await sb.from('profiles').select('slot,user_id,name')) as ProfileRow[]) }),
    reviews: async () => s.set({ reviews: toReviews(check(await sb.from('reviews').select('place,slot,stars,body,visited')) as ReviewRow[]) }),
    wish: async () => s.set({ wish: new Set((check(await sb.from('wish').select('place')) as { place: string }[]).map(r => r.place)) }),
    custom_places: async () => s.set({ custom: toPlaces(check(await sb.from('custom_places').select('id,name,kind,address,lat,lng')) as PlaceRow[]) }),
  }
  const loadAll = () => Promise.all(Object.values(load).map(f => f())).catch(e => s.set({ error: e.message }))
  let channel: ReturnType<typeof sb.channel> | null = null

  async function onSession(session: Session | null) {
    channel && sb.removeChannel(channel); channel = null
    if (!session) { s.set({ ...emptyShared, ready: true }); return }
    s.set({ user: { id: session.user.id, email: session.user.email ?? '' } })
    await live()
  }
  async function live() {
    await loadAll()
    s.set({ ready: true })
    // the other person's changes arrive live: reload just the table that changed
    channel = sb.channel('db')
    for (const t of Object.keys(load) as (keyof typeof load)[])
      channel.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => { load[t]().catch(() => {}) })
    channel.subscribe()
  }
  const pick = (slot: Slot | null) => {
    try { slot ? localStorage.setItem('slot', slot) : localStorage.removeItem('slot') } catch { /* storage may be blocked */ }
    s.set({ user: slot ? { id: '', email: '', slot } : null })
  }
  if (open) {
    let saved: string | null = null
    try { saved = localStorage.getItem('slot') } catch { /* ignore */ }
    pick(saved === 'a' || saved === 'b' ? saved : null)
    live()
  } else {
    sb.auth.getSession().then(({ data }) => onSession(data.session))
    sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') onSession(session) })
  }

  const me = () => s.get().user?.id || undefined
  return {
    demo: false,
    open,
    pick,
    get: s.get,
    subscribe: s.subscribe,
    async signIn(login, password) {
      const email = loginToEmail(login)
      if (!email) throw new Error('Неверный логин или пароль.')
      check(await sb.auth.signInWithPassword({ email, password }))
    },
    async signOut() { if (open) pick(null); else await sb.auth.signOut() },
    async claim(slot, name) {
      if (open) { check(await sb.from('profiles').upsert({ slot, name })); await load.profiles(); pick(slot); return }
      check(await sb.from('profiles').insert({ slot, name, user_id: me() })); await loadAll()
    },
    async saveReview(place, slot, r) {
      check(await sb.from('reviews').upsert({ place, slot, user_id: me(), stars: r.r, body: r.t, visited: r.d, updated_at: new Date().toISOString() }))
      await load.reviews()
    },
    async deleteReview(place, slot) { check(await sb.from('reviews').delete().match({ place, slot })); await load.reviews() },
    async setWish(place, slot, on) {
      check(on ? await sb.from('wish').upsert({ place, slot }) : await sb.from('wish').delete().eq('place', place))
      await load.wish()
    },
    async addPlace(p: NewPlace, slot) {
      const row = check(await sb.from('custom_places').insert({ name: p.n, kind: p.c, address: p.a, lat: p.y, lng: p.x, slot }).select('id').single()) as { id: string }
      await load.custom_places()
      return 'u' + row.id
    },
  }
}
