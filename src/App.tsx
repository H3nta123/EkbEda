import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { LatLng, LatLngBounds } from 'leaflet'
import { CityMap } from './components/CityMap'
import { Login } from './components/Login'
import { Home } from './components/Panel'
import { PlaceDetail } from './components/PlaceDetail'
import { Avatar, Icon, Mark } from './components/icons'
import { hot } from './lib/claude'
import { KINDS, SLOT_COLOR, avg, matches, newId, parsePlaces } from './lib/places'
import { useCloud } from './lib/useCloud'
import type { Filters, Kind, Place, Slot } from './types'

export interface Saved { filters?: Filters; sel?: string | null; draft?: string | null }

export function App({ saved }: { saved: Saved }) {
  const cloud = useCloud()
  const { db, uid, profiles, reviews, wish, custom } = cloud
  const [base, setBase] = useState<Place[]>([])
  const [me, setMe] = useState<Slot | null>(null)
  const [filters, setFilters] = useState<Filters>(saved.filters ?? { q: '', k: 'all', v: 'all' })
  const [query, setQuery] = useState(filters.q)
  const [sel, setSel] = useState<string | null>(saved.sel ?? null)
  const [view, setView] = useState<{ b: LatLngBounds; c: LatLng } | null>(null)
  const [adding, setAdding] = useState<LatLng | true | null>(null)
  const [msg, setMsg] = useState('')
  const draft = useRef<string | null>(saved.draft ?? null)
  const toastTimer = useRef(0)

  const toast = useCallback((t: string) => {
    setMsg(t); clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setMsg(''), 3500)
  }, [])

  useEffect(() => {
    fetch('places.json').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .then(d => setBase(parsePlaces(d))).catch(() => toast('Не загрузился список заведений. Обновите страницу.'))
  }, [toast])

  // republishing the site reloads open pages: hand the current view to the next version
  useEffect(() => { hot()?.snapshot(() => ({ filters, sel, draft: draft.current } satisfies Saved)) }, [filters, sel])

  // auto sign-in when this account already owns the profile it used last time
  useEffect(() => {
    if (cloud.status !== 'ready') return
    let last: string | null = null
    try { last = localStorage.getItem('slot') } catch { /* storage may be blocked */ }
    if (!me && (last === 'a' || last === 'b') && profiles[last]?.uid === uid) setMe(last)
    if (me && profiles[me]?.uid !== uid) setMe(null)
  }, [cloud.status, profiles, uid, me])

  const enter = (s: Slot) => { setMe(s); try { localStorage.setItem('slot', s) } catch { /* ignore */ } }
  const leave = () => { setMe(null); try { localStorage.removeItem('slot') } catch { /* ignore */ } }

  useEffect(() => { const t = setTimeout(() => setFilters(f => ({ ...f, q: query })), 150); return () => clearTimeout(t) }, [query])

  const all = useMemo(() => base.concat(custom), [base, custom])
  const shown = useMemo(() => all.filter(p => matches(p, filters, reviews, wish)), [all, filters, reviews, wish])
  const selected = useMemo(() => all.find(p => p.id === sel) ?? null, [all, sel])
  const byView = !filters.q && filters.v !== 'been' && filters.v !== 'wish'
  const list = useMemo(() => {
    const c = view?.c, inView = byView && view ? shown.filter(p => view.b.contains([p.y, p.x])) : shown
    if (filters.v === 'been') return [...inView].sort((x, y) => avg(reviews, y.id) - avg(reviews, x.id))
    if (!c) return inView
    const d = (p: Place) => (p.y - c.lat) ** 2 + ((p.x - c.lng) * 0.55) ** 2 // 0.55 ≈ cos(56.8°): degrees of longitude are shorter here
    return [...inView].sort((x, y) => d(x) - d(y))
  }, [shown, view, byView, filters.v, reviews])

  const pick = (id: string) => { if (id !== sel) draft.current = null; setSel(id); setAdding(null) }
  const onMapClick = (ll: LatLng) => { if (adding === true) setAdding(ll) }

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (adding) setAdding(null); else setSel(null) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [adding])

  async function addPlace(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget), n = String(f.get('n') ?? '').trim()
    if (!n || !db || !(adding && adding !== true)) return
    const id = newId()
    try {
      await db.doc('custom/' + id).set({ n, c: f.get('c'), a: String(f.get('a') ?? '').trim(), y: +adding.lat.toFixed(6), x: +adding.lng.toFixed(6), by: me, ts: Date.now() })
      setAdding(null); setSel('u' + id)
    } catch (x) { toast('Место не добавлено: ' + (x as Error).message) }
  }

  return (
    <div className={adding === true ? 'adding' : undefined}>
      <CityMap places={shown} reviews={reviews} wish={wish} selected={selected} onPick={pick} onView={(b, c) => setView({ b, c })} onMapClick={onMapClick} />

      {!me ? <Login cloud={cloud} count={base.length} onEnter={enter} toast={toast} /> : <>
        <div className="bar">
          <div className="brand"><Mark /><span>Наши места</span></div>
          <div className="search">
            <Icon name="search" size={20} />
            <input id="q" type="search" value={query} onChange={e => { setQuery(e.target.value); setSel(null) }} placeholder="Кафе, кухня, улица или отзыв" aria-label="Поиск мест" autoComplete="off" />
          </div>
          <div className="people">
            {(['a', 'b'] as Slot[]).map(k => profiles[k] && <Avatar key={k} name={profiles[k]!.name} color={SLOT_COLOR[k]} />)}
            <span className="nm">{profiles[me]?.name}</span>
            <button className="btn ghost" onClick={leave}>Выйти</button>
          </div>
        </div>
        <section id="panel" className={selected ? 'd' : undefined} aria-label="Места">
          {selected
            ? <PlaceDetail key={selected.id} place={selected} me={me} uid={uid} db={db} reviews={reviews} wish={wish} profiles={profiles}
                draft={draft.current} onDraft={t => { draft.current = t }} onBack={() => setSel(null)} toast={toast} />
            : <Home all={all} list={list} byView={byView} reviews={reviews} wish={wish} profiles={profiles}
                filters={filters} setFilters={setFilters} onPick={pick} onAdd={() => setAdding(true)} />}
        </section>
        {adding === true && <div id="hint">Нажмите на карте, где находится место. Esc — отмена</div>}
        {adding && adding !== true && <AddDialog onSubmit={addPlace} onClose={() => setAdding(null)} />}
      </>}
      {msg && <div id="msg" role="status">{msg}</div>}
    </div>
  )
}

function AddDialog({ onSubmit, onClose }: { onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <h2>Новое место</h2>
        <label>Название<input id="f-name" name="n" required maxLength={80} autoFocus /></label>
        <label>Тип<select id="f-kind" name="c">{(Object.keys(KINDS) as Kind[]).map(k => <option key={k} value={k}>{KINDS[k].one}</option>)}</select></label>
        <label>Адрес<input id="f-addr" name="a" maxLength={120} placeholder="Улица, дом" /></label>
        <div className="row"><button className="btn pri">Добавить на карту</button><button type="button" className="btn" onClick={onClose}>Отмена</button></div>
      </form>
    </dialog>
  )
}
