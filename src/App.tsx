import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Auth } from './components/Auth'
import { Home } from './components/Panel'
import { PlaceDetail } from './components/PlaceDetail'
import { YandexMap, type LatLng } from './components/YandexMap'
import { Avatar, Icon, Mark } from './components/icons'
import { useShared, type Backend } from './lib/backend'
import { useTheme } from './lib/theme'
import { KINDS, SLOT_COLOR, avg, matches, parsePlaces } from './lib/places'
import type { Filters, Kind, Place, Slot } from './types'

export function App({ backend, mapKey }: { backend: Backend; mapKey?: string }) {
  const shared = useShared(backend)
  const { user, profiles, reviews, wish, again, custom } = shared
  const [dark, setDark] = useTheme()
  const me = (['a', 'b'] as Slot[]).find(k => user && profiles[k]?.uid === user.id) ?? null
  const [base, setBase] = useState<Place[]>([])
  const [filters, setFilters] = useState<Filters>({ q: '', k: [], v: 'all' })
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState<string | null>(null)
  const [view, setView] = useState<{ b: [LatLng, LatLng]; c: LatLng } | null>(null)
  const [adding, setAdding] = useState<LatLng | true | null>(null)
  const [msg, setMsg] = useState('')
  const timer = useRef(0)

  const toast = useCallback((t: string) => { setMsg(t); clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(''), 3500) }, [])
  useEffect(() => {
    fetch('places.json').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .then(d => setBase(parsePlaces(d))).catch(() => toast('Не загрузился список заведений. Обновите страницу.'))
  }, [toast])
  useEffect(() => { if (shared.error) toast(shared.error) }, [shared.error, toast])
  useEffect(() => { const t = setTimeout(() => setFilters(f => ({ ...f, q: query })), 150); return () => clearTimeout(t) }, [query])

  const all = useMemo(() => base.concat(custom), [base, custom])
  const shown = useMemo(() => all.filter(p => matches(p, filters, reviews, wish, again)), [all, filters, reviews, wish, again])
  const selected = useMemo(() => all.find(p => p.id === sel) ?? null, [all, sel])
  const byView = !filters.q && (filters.v === 'all' || filters.v === 'new')
  const list = useMemo(() => {
    const inView = byView && view ? shown.filter(p => p.y >= view.b[0][0] && p.y <= view.b[1][0] && p.x >= view.b[0][1] && p.x <= view.b[1][1]) : shown
    if (filters.v === 'been') return [...inView].sort((x, y) => avg(reviews, y.id) - avg(reviews, x.id))
    if (!view) return inView
    const [cy, cx] = view.c, d = (p: Place) => (p.y - cy) ** 2 + ((p.x - cx) * 0.55) ** 2 // 0.55 ≈ cos 56.8°: a degree of longitude is shorter here
    return [...inView].sort((x, y) => d(x) - d(y))
  }, [shown, view, byView, filters.v, reviews])

  const pick = useCallback((id: string) => { setSel(id); setAdding(null) }, [])
  const onView = useCallback((b: [LatLng, LatLng], c: LatLng) => setView({ b, c }), [])
  const onMapClick = useCallback((at: LatLng) => setAdding(a => (a === true ? at : a)), [])

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (adding) setAdding(null); else setSel(null) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [adding])

  async function addPlace(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget), n = String(f.get('n') ?? '').trim()
    if (!n || !me || !Array.isArray(adding)) return
    try {
      const id = await backend.addPlace({ n, c: String(f.get('c')) as Kind, a: String(f.get('a') ?? '').trim(), y: +adding[0].toFixed(6), x: +adding[1].toFixed(6) }, me)
      setAdding(null); setSel(id)
    } catch (x) { toast('Место не добавлено: ' + (x as Error).message) }
  }

  return (
    <>
      <YandexMap apiKey={mapKey} places={me ? shown : all} reviews={reviews} wish={wish} again={again} selected={me ? selected : null} adding={adding === true}
        onPick={me ? pick : undefined} onView={onView} onMapClick={onMapClick} />

      {!me ? <Auth backend={backend} shared={shared} count={base.length} /> : <>
        <header className="pointer-events-none fixed inset-x-3 top-3 z-20 flex items-center gap-2 md:inset-x-4 md:top-4">
          <div className="glass pointer-events-auto flex h-13 items-center gap-2.5 rounded-2xl px-2.5 font-extrabold tracking-tight md:px-4 md:pl-3">
            <Mark /><span className="hidden md:inline">Наши места</span>
          </div>
          <label className="glass pointer-events-auto relative flex h-13 max-w-md flex-1 items-center rounded-2xl">
            <span className="absolute left-4 text-stone-400"><Icon name="search" size={20} /></span>
            <input id="q" type="search" value={query} onChange={e => { setQuery(e.target.value); setSel(null) }} autoComplete="off"
              placeholder="Кафе, кухня, улица или отзыв" aria-label="Поиск мест" className="size-full rounded-2xl bg-transparent pr-3 pl-12 outline-none" />
          </label>
          <div className="glass pointer-events-auto ml-auto flex h-13 items-center gap-1.5 rounded-2xl pr-1.5 pl-2">
            <span className="flex -space-x-3">{(['a', 'b'] as Slot[]).map(k => profiles[k] && <span key={k} className="rounded-full ring-[2.5px] ring-white dark:ring-ink"><Avatar name={profiles[k]!.name} color={SLOT_COLOR[k]} /></span>)}</span>
            <span className="hidden px-1.5 font-semibold md:inline">{profiles[me]?.name}</span>
            <button className="btn min-h-10 bg-transparent px-2.5 text-stone-500 dark:bg-transparent" onClick={() => setDark(!dark)} aria-label={dark ? 'Светлая тема' : 'Тёмная тема'} title={dark ? 'Светлая тема' : 'Тёмная тема'}>
              <Icon name={dark ? 'sun' : 'moon'} size={18} />
            </button>
            <button className="btn min-h-10 bg-transparent px-3 text-sm text-stone-500 dark:bg-transparent" onClick={() => backend.signOut()} aria-label="Выйти"><Icon name="out" size={18} /><span className="hidden md:inline">Выйти</span></button>
          </div>
        </header>

        <section aria-label="Места" className={`glass fixed inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden rounded-t-[28px] transition-[height] duration-300
          md:inset-x-auto md:top-21 md:bottom-4 md:left-4 md:h-auto md:w-[420px] md:rounded-[28px] ${selected ? 'h-[74vh]' : 'h-[46vh]'}`}>
          <span className="mx-auto mt-2 block h-1.5 w-10 shrink-0 rounded-full bg-black/15 md:hidden dark:bg-white/20" aria-hidden="true" />
          {selected
            ? <PlaceDetail key={selected.id} place={selected} me={me} backend={backend} reviews={reviews} wish={wish} again={again} profiles={profiles} onBack={() => setSel(null)} toast={toast} />
            : <Home all={all} list={list} byView={byView} reviews={reviews} wish={wish} again={again} profiles={profiles} filters={filters} setFilters={setFilters} onPick={pick} onAdd={() => setAdding(true)} />}
        </section>

        {adding === true && <div className="fixed top-20 left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-center font-semibold text-white shadow-xl md:top-24">Нажмите на карте, где находится место. Esc — отмена</div>}
        {Array.isArray(adding) && <AddDialog onSubmit={addPlace} onClose={() => setAdding(null)} />}
        {backend.demo && <p className="fixed right-4 bottom-4 z-10 hidden rounded-full bg-sun px-4 py-2 text-sm font-semibold text-ink shadow-lg md:block">Демо-режим: данные не сохраняются</p>}
      </>}
      {msg && <div role="status" className="fixed bottom-6 left-1/2 z-[60] max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-2xl bg-ink px-5 py-3 text-center font-semibold text-white shadow-2xl dark:bg-white dark:text-ink">{msg}</div>}
    </>
  )
}

function AddDialog({ onSubmit, onClose }: { onSubmit: (e: FormEvent<HTMLFormElement>) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onClose={onClose} className="glass m-auto w-[min(440px,calc(100vw-24px))] rounded-[28px] p-6 text-ink backdrop:bg-ink/50 dark:text-stone-100">
      <form onSubmit={onSubmit} className="grid gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight">Новое место</h2>
        <label className="grid gap-1.5 text-sm font-semibold">Название<input className="field" id="f-name" name="n" required maxLength={80} autoFocus /></label>
        <label className="grid gap-1.5 text-sm font-semibold">Тип<select className="field" id="f-kind" name="c">{(Object.keys(KINDS) as Kind[]).map(k => <option key={k} value={k}>{KINDS[k].one}</option>)}</select></label>
        <label className="grid gap-1.5 text-sm font-semibold">Адрес<input className="field" id="f-addr" name="a" maxLength={120} placeholder="Улица, дом" /></label>
        <div className="flex flex-wrap gap-2"><button className="btn btn-pri">Добавить на карту</button><button type="button" className="btn" onClick={onClose}>Отмена</button></div>
      </form>
    </dialog>
  )
}
