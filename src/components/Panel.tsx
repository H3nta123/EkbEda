import { useState } from 'react'
import { KINDS, SLOT_COLOR, avg, plural, score } from '../lib/places'
import type { Filters, Kind, Place, Profiles, Reviews, Slot, Visit } from '../types'
import { Avatar, Icon } from './icons'

interface Props {
  all: Place[]; list: Place[]; byView: boolean; reviews: Reviews; wish: Set<string>; profiles: Profiles
  filters: Filters; setFilters: (f: Filters) => void; onPick: (id: string) => void; onAdd: () => void
}
const name = (p: Profiles, k: Slot) => p[k]?.name || '…'
const PAGE = 40

export function Home({ all, list, byView, reviews, wish, profiles, filters, setFilters, onPick, onAdd }: Props) {
  const [more, setMore] = useState(PAGE)
  const n = all.length, been = all.filter(p => reviews[p.id]).length, wishing = all.filter(p => wish.has(p.id) && !reviews[p.id]).length
  const mine = (k: Slot) => Object.values(reviews).map(r => r[k]?.r ?? 0).filter(x => x > 0)
  const set = (f: Partial<Filters>) => { setMore(PAGE); setFilters({ ...filters, ...f }) }
  const empty = filters.v === 'been' ? ['Пока ни одного отзыва', 'Откройте любое место и поставьте оценку.']
    : filters.v === 'wish' ? ['Список «Хотим» пуст', 'Отмечайте места сердечком, чтобы не забыть.']
    : ['Здесь ничего не нашлось', 'Сдвиньте карту или измените поиск.']

  return (
    <div id="home">
      <div className="prog">
        <h1>{been} <span>из {n}</span></h1>
        <p>{been ? `Столько мест мы уже попробовали${wishing ? `, и ещё ${wishing} ${plural(wishing, 'ждёт', 'ждут', 'ждут')} нас` : ''}.` : 'Выберите место на карте и сходите туда вдвоём.'}</p>
        <div className="meter" aria-hidden="true"><i style={{ width: `${n ? been / n * 100 : 0}%` }} /><i style={{ width: `${n ? wishing / n * 100 : 0}%` }} /></div>
        <div className="duo">
          {(['a', 'b'] as Slot[]).map(k => {
            const v = mine(k)
            return (
              <div key={k}><Avatar name={name(profiles, k)} color={SLOT_COLOR[k]} />
                <span><b>{v.length ? score(v.reduce((a, b) => a + b) / v.length) : '—'}</b><small>{name(profiles, k)}, {v.length} {plural(v.length, 'отзыв', 'отзыва', 'отзывов')}</small></span>
              </div>)
          })}
        </div>
      </div>
      <div className="filters">
        <div className="seg" role="group" aria-label="Тип заведения">
          {([['all', 'Все'], ...Object.entries(KINDS).map(([k, v]) => [k, v.many])] as [Kind | 'all', string][]).map(([k, t]) => (
            <button key={k} aria-pressed={filters.k === k} onClick={() => set({ k })}>
              {k !== 'all' && <span className="dot" style={{ background: KINDS[k].color }} />}{t}
            </button>))}
        </div>
        <div className="seg" role="group" aria-label="Статус">
          {([['all', 'Все'], ['been', 'Были'], ['wish', 'Хотим'], ['new', 'Не были']] as [Visit, string][]).map(([v, t]) => (
            <button key={v} aria-pressed={filters.v === v} onClick={() => set({ v })}>{t}</button>))}
        </div>
      </div>
      <div className="lhead">
        <span>{list.length} {plural(list.length, 'место', 'места', 'мест')}{byView ? ' на экране' : ''}</span>
        <button onClick={onAdd}>Нет в списке? Добавить</button>
      </div>
      <div id="list">
        {list.length ? <>
          {list.slice(0, more).map(p => {
            const a = avg(reviews, p.id)
            return (
              <button className="it" key={p.id} onClick={() => onPick(p.id)}>
                <span className="kd" style={{ color: KINDS[p.c].color }}><Icon name={p.c} size={20} /></span>
                <span><strong>{p.n}</strong><small>{[KINDS[p.c].one, p.k, p.a].filter(Boolean).join(', ')}</small></span>
                {a ? <span className="sc">{score(a)}</span> : wish.has(p.id) ? <span className="sc w">хотим</span> : null}
              </button>)
          })}
          {list.length > more && <button className="btn more" onClick={() => setMore(more + PAGE)}>Показать ещё</button>}
        </> : <div className="empty"><b>{empty[0]}</b>{empty[1]}</div>}
      </div>
    </div>
  )
}
