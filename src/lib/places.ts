import type { Filters, Kind, Place, Profiles, Reviews, Slot } from '../types'

export const KINDS: Record<Kind, { one: string; many: string; color: string }> = {
  coffee: { one: 'Кофейня', many: 'Кофейни', color: '#a0623a' },
  cafe: { one: 'Кафе', many: 'Кафе', color: '#2b7d74' },
  rest: { one: 'Ресторан', many: 'Рестораны', color: '#6a54a8' },
}
export const SLOT_COLOR: Record<Slot, string> = { a: '#0f7a5f', b: '#f0416f' }
export const other = (s: Slot): Slot => (s === 'a' ? 'b' : 'a')
const isKind = (k: unknown): k is Kind => typeof k === 'string' && k in KINDS
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '')

export function avg(rev: Reviews, id: string): number {
  const v = [rev[id]?.a?.r, rev[id]?.b?.r].filter((x): x is number => !!x && x > 0)
  return v.length ? v.reduce((a, b) => a + b) / v.length : 0
}

export function matches(p: Place, f: Filters, rev: Reviews, wish: Set<string>): boolean {
  if (f.k.length && !f.k.includes(p.c)) return false
  const been = !!rev[p.id]
  if (f.v === 'been' && !been) return false
  if (f.v === 'wish' && !wish.has(p.id)) return false
  if (f.v === 'new' && been) return false
  if (!f.q) return true
  const r = rev[p.id]
  return [p.n, p.a, p.k, r?.a?.t, r?.b?.t].join(' ').toLowerCase().includes(f.q.trim().toLowerCase())
}

/* ---- rows from the database (constraints live in supabase/schema.sql; still checked here) ---- */

export interface ReviewRow { place: string; slot: string; stars: number; body: string | null; visited: string | null }
export interface ProfileRow { slot: string; user_id: string | null; name: string }
export interface PlaceRow { id: string; name: string; kind: string; address: string | null; lat: number; lng: number }

const isSlot = (s: unknown): s is Slot => s === 'a' || s === 'b'

export function toReviews(rows: ReviewRow[]): Reviews {
  const out: Reviews = {}
  for (const v of rows) {
    if (typeof v.place !== 'string' || !isSlot(v.slot)) continue
    ;(out[v.place] ??= {})[v.slot] = { r: Math.max(0, Math.min(5, Math.round(Number(v.stars) || 0))), t: str(v.body), d: str(v.visited, 10) }
  }
  return out
}

export function toProfiles(rows: ProfileRow[]): Profiles {
  const out: Profiles = { a: null, b: null }
  // user_id is null in open mode (no accounts)
  for (const v of rows) if (isSlot(v.slot) && str(v.name).trim()) out[v.slot] = { uid: str(v.user_id), name: str(v.name, 20).trim() }
  return out
}

export function toPlaces(rows: PlaceRow[]): Place[] {
  return rows.flatMap(v => {
    const y = Number(v.lat), x = Number(v.lng), n = str(v.name, 80).trim()
    if (!n || !Number.isFinite(y) || !Number.isFinite(x)) return []
    return [{ id: 'u' + v.id, n, c: isKind(v.kind) ? v.kind : 'cafe', a: str(v.address, 120), y, x }]
  })
}

export const parsePlaces = (raw: unknown): Place[] =>
  Array.isArray(raw) ? raw.filter((p): p is Place => p && typeof p.id === 'string' && typeof p.n === 'string' && isKind(p.c) && Number.isFinite(p.y) && Number.isFinite(p.x)) : []

/* ---- formatting ---- */

const DAYS: Record<string, string> = { Mo: 'Пн', Tu: 'Вт', We: 'Ср', Th: 'Чт', Fr: 'Пт', Sa: 'Сб', Su: 'Вс', PH: 'праздники', off: 'выходной' }
export const hours = (h: string) =>
  h === '24/7' ? 'Круглосуточно' : h.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off)\b/g, m => DAYS[m]).replace(/;\s*/g, ', ')

export function plural(n: number, one: string, few: string, many: string) {
  const m = n % 10, h = n % 100
  return m === 1 && h !== 11 ? one : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? few : many
}
export const score = (x: number) => (x ? x.toFixed(1).replace('.', ',') : '')

/** Local date as YYYY-MM-DD (toISOString would give the UTC date). */
export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function longDate(s: string) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s)
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
}
/** Supabase signs in by email; we sign in by login. Each login maps to a fixed service address nobody receives mail at. */
export const LOGIN_DOMAIN = 'nashi-mesta.local'
export function loginToEmail(login: string): string | null {
  const l = login.trim().toLowerCase()
  return /^[a-z0-9][a-z0-9._-]{1,31}$/.test(l) ? `${l}@${LOGIN_DOMAIN}` : null
}
export const emailToLogin = (email: string) => email.replace('@' + LOGIN_DOMAIN, '')

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const yandexUrl = (p: Place) =>
  `https://yandex.ru/maps/?ll=${p.x},${p.y}&z=18&text=${encodeURIComponent(`${p.n}${p.a ? ', ' + p.a : ''}, Екатеринбург`)}`
export const newId = () => (crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20)
