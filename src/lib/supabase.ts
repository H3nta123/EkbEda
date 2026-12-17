import { createClient, type Session } from '@supabase/supabase-js'
import type { Backend, NewPlace } from './backend'
import { emptyShared, store } from './backend'
import { toPlaces, toProfiles, toReviews, type PlaceRow, type ProfileRow, type ReviewRow } from './places'

const RU: [RegExp, string][] = [
  [/Invalid login credentials/i, 'Неверная почта или пароль.'],
  [/already registered/i, 'Такая почта уже зарегистрирована. Войдите.'],
  [/Password should be/i, 'Пароль слишком короткий: нужно не меньше 6 символов.'],
  [/Email not confirmed/i, 'Почта не подтверждена. Откройте письмо от Supabase.'],
  [/duplicate key|row-level security/i, 'Этот профиль уже занят.'],
  [/Failed to fetch|NetworkError/i, 'Нет связи с сервером. Проверьте интернет.'],
]
const human = (e: { message: string }) => new Error(RU.find(([re]) => re.test(e.message))?.[1] ?? e.message)
const check = <T,>(r: { data: T; error: { message: string } | null } | { data: unknown; error: { message: string } }) => { if (r.error) throw human(r.error); return r.data as T }

export function supabaseBackend(url: string, key: string): Backend {
  const sb = createClient(url, key)
  const s = store(emptyShared)

  const load = {
    profiles: async () => s.set({ profiles: toProfiles(check(await sb.from('profiles').select('slot,user_id,name')) as ProfileRow[]) }),
    reviews: async () => s.set({ reviews: toReviews(check(await sb.from('reviews').select('place,slot,stars,body,visited')) as ReviewRow[]) }),
    wish: async () => s.set({ wish: new Set((check(await sb.from('wish').select('place')) as { place: string }[]).map(r => r.place)) }),
    again: async () => s.set({ again: new Set((check(await sb.from('again').select('place')) as { place: string }[]).map(r => r.place)) }),
    custom_places: async () => s.set({ custom: toPlaces(check(await sb.from('custom_places').select('id,name,kind,address,lat,lng')) as PlaceRow[]) }),
  }
  const loadAll = () => Promise.all(Object.values(load).map(f => f())).catch(e => s.set({ error: e.message }))
  let channel: ReturnType<typeof sb.channel> | null = null

  async function onSession(session: Session | null) {
    channel && sb.removeChannel(channel); channel = null
    if (!session) { s.set({ ...emptyShared, ready: true }); return }
    s.set({ user: { id: session.user.id, email: session.user.email ?? '' } })
    await loadAll()
    s.set({ ready: true })
    // the other person's changes arrive live: reload just the table that changed
    channel = sb.channel('db')
    for (const t of Object.keys(load) as (keyof typeof load)[])
      channel.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => { load[t]().catch(() => {}) })
    channel.subscribe()
  }
  sb.auth.getSession().then(({ data }) => onSession(data.session))
  sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') onSession(session) })

  const me = () => s.get().user?.id
  return {
    demo: false,
    get: s.get,
    subscribe: s.subscribe,
    async signIn(email, password) { check(await sb.auth.signInWithPassword({ email, password })) },
    async signUp(email, password) {
      const d = check(await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } }))
      return d.session ? 'ok' : 'confirm'
    },
    async signOut() { await sb.auth.signOut() },
    async claim(slot, name) { check(await sb.from('profiles').insert({ slot, name, user_id: me() })); await load.profiles(); await loadAll() },
    async saveReview(place, slot, r) {
      check(await sb.from('reviews').upsert({ place, slot, user_id: me(), stars: r.r, body: r.t, visited: r.d, updated_at: new Date().toISOString() }))
      await load.reviews()
    },
    async deleteReview(place, slot) { check(await sb.from('reviews').delete().match({ place, slot })); await load.reviews() },
    async setWish(place, slot, on) {
      check(on ? await sb.from('wish').upsert({ place, slot }) : await sb.from('wish').delete().eq('place', place))
      await load.wish()
    },
    async setAgain(place, slot, on) {
      check(on ? await sb.from('again').upsert({ place, slot }) : await sb.from('again').delete().eq('place', place))
      await load.again()
    },
    async addPlace(p: NewPlace, slot) {
      const row = check(await sb.from('custom_places').insert({ name: p.n, kind: p.c, address: p.a, lat: p.y, lng: p.x, slot }).select('id').single()) as { id: string }
      await load.custom_places()
      return 'u' + row.id
    },
  }
}
