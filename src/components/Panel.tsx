import { useState } from 'react'
import { KINDS, MARK_COLOR, SLOT_COLOR, avg, mark, plural, score } from '../lib/places'
import type { Filters, Kind, Place, Profiles, Reviews, Slot, Visit } from '../types'
import { Avatar, Icon } from './icons'

interface Props {
  all: Place[]; list: Place[]; byView: boolean; reviews: Reviews; wish: Set<string>; again: Set<string>; profiles: Profiles
  filters: Filters; setFilters: (f: Filters) => void; onPick: (id: string) => void; onAdd: () => void
}
const PAGE = 40

export function Home({ all, list, byView, reviews, wish, again, profiles, filters, setFilters, onPick, onAdd }: Props) {
  const [more, setMore] = useState(PAGE)
  const who = (id: string) => (reviews[id]?.a ? 1 : 0) + (reviews[id]?.b ? 1 : 0)
  const n = all.length, both = all.filter(p => who(p.id) === 2).length, one = all.filter(p => who(p.id) === 1).length
  const wishing = all.filter(p => mark(p.id, reviews, wish, again) === 'wish').length, been = both + one
  const stars = (k: Slot) => Object.values(reviews).map(r => r[k]?.r ?? 0).filter(x => x > 0)
  const set = (f: Partial<Filters>) => { setMore(PAGE); setFilters({ ...filters, ...f }) }
  const empty = filters.v === 'been' ? ['Пока ни одного отзыва', 'Откройте любое место и поставьте оценку.']
    : filters.v === 'wish' ? ['Список «Хотим» пуст', 'Отмечайте места сердечком, чтобы не забыть.']
    : filters.v === 'again' ? ['Пока некуда возвращаться', 'В карточке места, где вы уже были, нажмите «Хотим вернуться».']
    : ['Здесь ничего не нашлось', 'Сдвиньте карту или измените поиск.']

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-5 pt-5 pb-4 md:px-6 md:pt-6">
        <p className="text-[44px] leading-none font-extrabold tracking-[-.045em] md:text-[56px]">
          {been}<span className="text-2xl font-semibold tracking-tight text-stone-400 md:text-3xl"> из {n}</span>
        </p>
        <p className="mt-2 text-stone-600 dark:text-stone-300">
          {been ? `мест мы уже попробовали${wishing ? `, и ещё ${wishing} ${plural(wishing, 'ждёт', 'ждут', 'ждут')} нас` : ''}` : 'Выберите место на карте и сходите туда вдвоём'}
        </p>
        <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-black/6 dark:bg-white/8" aria-hidden="true">
          {([[both, MARK_COLOR.both], [one, MARK_COLOR.one], [wishing, MARK_COLOR.wish]] as const).map(([v, c], i) =>
            <i key={i} className="transition-[width] duration-700" style={{ width: `${n ? v / n * 100 : 0}%`, background: c }} />)}
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-stone-500" aria-label="Что значат цвета на карте">
          <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: MARK_COLOR.both }} />были оба · {both}</li>
          <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: MARK_COLOR.one }} />отзыв от одного · {one}</li>
          <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full" style={{ background: MARK_COLOR.wish }} />хотим · {wishing}</li>
          <li className="flex items-center gap-1.5"><span style={{ color: MARK_COLOR.again }}><Icon name="again" size={13} /></span>вернуться · {again.size}</li>
        </ul>
        <div className="mt-4 hidden grid-cols-2 gap-2 md:grid">
          {(['a', 'b'] as Slot[]).map(k => {
            const v = stars(k), nm = profiles[k]?.name || 'Пока никого'
            return (
              <div key={k} className="flex items-center gap-3 rounded-2xl bg-black/4 p-3 dark:bg-white/6">
                <Avatar name={nm} color={SLOT_COLOR[k]} />
                <span className="min-w-0">
                  <b className="block text-xl leading-tight font-extrabold tracking-tight">{v.length ? score(v.reduce((a, b) => a + b) / v.length) : '—'}</b>
                  <small className="block truncate text-[13px] text-stone-500">{nm}, {v.length} {plural(v.length, 'отзыв', 'отзыва', 'отзывов')}</small>
                </span>
              </div>)
          })}
        </div>
      </div>

      <div className="grid gap-2 px-5 pb-3 md:px-6">
        <div className="seg" role="group" aria-label="Тип заведения: можно выбрать несколько">
          <button aria-pressed={!filters.k.length} onClick={() => set({ k: [] })}>Все</button>
          {(Object.keys(KINDS) as Kind[]).map(k => {
            const on = filters.k.includes(k)
            // toggling the last one off, or all three on, is the same as "Все"
            const next = on ? filters.k.filter(x => x !== k) : [...filters.k, k]
            return (
              <button key={k} aria-pressed={on} onClick={() => set({ k: next.length === 3 ? [] : next })}>
                <span className="mr-1.5 inline-grid size-3.5 place-items-center rounded-[5px] align-[-2px] text-[10px] leading-none text-white"
                  style={on ? { background: KINDS[k].color } : { boxShadow: `inset 0 0 0 2px ${KINDS[k].color}` }}>{on ? '✓' : ''}</span>{KINDS[k].many}
              </button>)
          })}
        </div>
        <div className="seg" role="group" aria-label="Статус">
          {([['all', 'Все'], ['been', 'Были'], ['wish', 'Хотим'], ['again', 'Вернуться'], ['new', 'Не были']] as [Visit, string][]).map(([v, t]) => (
            <button key={v} aria-pressed={filters.v === v} onClick={() => set({ v })}>{t}</button>))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-black/6 px-5 py-2.5 text-sm text-stone-500 md:px-6 dark:border-white/8">
        <span>{list.length} {plural(list.length, 'место', 'места', 'мест')}{byView ? ' на экране' : ''}</span>
        <button className="inline-flex min-h-9 cursor-pointer items-center gap-1 font-semibold text-rho" onClick={onAdd}><Icon name="plus" size={16} /> Добавить своё</button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3">
        {list.length ? <>
          {list.slice(0, more).map(p => {
            const a = avg(reviews, p.id)
            return (
              <button key={p.id} onClick={() => onPick(p.id)}
                className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-black/4 dark:hover:bg-white/6">
                <span className="grid size-10 place-items-center rounded-xl" style={{ color: KINDS[p.c].color, background: KINDS[p.c].color + '1f' }}><Icon name={p.c} size={20} /></span>
                <span className="min-w-0">
                  <strong className="block truncate font-semibold">{p.n}</strong>
                  <small className="block truncate text-[13px] text-stone-500">{[KINDS[p.c].one, p.k, p.a].filter(Boolean).join(', ')}</small>
                </span>
                {a ? <span className="text-lg font-extrabold text-rho">{score(a)}</span>
                  : wish.has(p.id) ? <span className="rounded-full bg-sun/20 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-sun">хотим</span> : null}
              </button>)
          })}
          {list.length > more && <button className="btn mx-auto mt-2 flex" onClick={() => setMore(more + PAGE)}>Показать ещё</button>}
        </> : <div className="px-5 py-8 text-center text-stone-500"><b className="mb-1.5 block text-lg text-ink dark:text-white">{empty[0]}</b>{empty[1]}</div>}
      </div>
    </div>
  )
}
