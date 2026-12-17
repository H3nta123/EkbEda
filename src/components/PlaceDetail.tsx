import { useState } from 'react'
import type { Db } from '../lib/claude'
import { KINDS, SLOT_COLOR, avg, hours, longDate, other, score, today, yandexUrl } from '../lib/places'
import type { Place, Profiles, Reviews, Slot } from '../types'
import { Avatar, Icon } from './icons'

interface Props {
  place: Place; me: Slot; uid: string; db: Db | null; reviews: Reviews; wish: Set<string>; profiles: Profiles
  draft: string | null; onDraft: (t: string) => void; onBack: () => void; toast: (t: string) => void
}

const Star = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.8 2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3L2.9 9.4l6.3-.8Z" /></svg>

/** Mount with key={place.id}: the form state starts from the saved review and survives the other person's live updates. */
export function PlaceDetail({ place: p, me, uid, db, reviews, wish, profiles, draft, onDraft, onBack, toast }: Props) {
  const mine = reviews[p.id]?.[me], theirs = reviews[p.id]?.[other(me)], them = other(me)
  const [stars, setStars] = useState(mine?.r ?? 0)
  const [text, setText] = useState(draft ?? mine?.t ?? '')
  const [date, setDate] = useState(mine?.d || today())
  const [busy, setBusy] = useState(false), [sure, setSure] = useState(false)
  const a = avg(reviews, p.id), k = KINDS[p.c], wished = wish.has(p.id)
  const nm = (s: Slot) => profiles[s]?.name || '…'
  const ref = (c: string) => db!.doc(`${c}/${p.id}${c === 'reviews' ? '__' + me : ''}`)

  async function save() {
    if (!stars) { toast('Поставьте оценку от 1 до 5 звёзд.'); return }
    setBusy(true)
    try {
      await ref('reviews').set({ p: p.id, s: me, uid, r: stars, t: text.trim(), d: date || today(), ts: Date.now() })
      if (wished) ref('wish').delete().catch(() => {})
      toast('Отзыв сохранён')
    } catch (x) { toast('Отзыв не сохранён: ' + (x as Error).message) }
    setBusy(false)
  }
  async function remove() {
    if (!sure) { setSure(true); return }
    try { await ref('reviews').delete(); setStars(0); setText(''); setSure(false); toast('Отзыв удалён') }
    catch (x) { toast('Не удалось удалить: ' + (x as Error).message) }
  }
  async function toggleWish() {
    try { wished ? await ref('wish').delete() : await ref('wish').set({ by: me, ts: Date.now() }) }
    catch (x) { toast('Не удалось изменить список «Хотим»: ' + (x as Error).message) }
  }

  return (
    <div id="det">
      <div className="dtop"><button className="btn ghost" onClick={onBack}><Icon name="back" /> Все места</button></div>
      <div className="dbody">
        <div>
          <span className="kind" style={{ color: k.color }}><Icon name={p.c} /> {k.one}{p.k ? ', ' + p.k : ''}</span>
          <h2>{p.n}</h2>
        </div>
        <div className="facts">
          {p.a && <div><Icon name="pin" /><span>{p.a}</span></div>}
          {p.h && <div><Icon name="clock" /><span>{hours(p.h)}</span></div>}
          {p.w?.startsWith('https://') && <div><Icon name="link" /><a href={p.w} target="_blank" rel="noopener">{p.w.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</a></div>}
        </div>
        <div className="acts">
          <button className={'btn' + (wished ? ' on' : '')} aria-pressed={wished} onClick={toggleWish}><Icon name="heart" /> {wished ? 'В списке «Хотим»' : 'Хотим сходить'}</button>
          <a className="btn" href={yandexUrl(p)} target="_blank" rel="noopener"><Icon name="route" /> Яндекс Карты</a>
        </div>
        {a > 0 && <div className="score"><b>{score(a)}</b><span>наша оценка</span></div>}

        <div className="rv mine">
          <header><Avatar name={nm(me)} color={SLOT_COLOR[me]} /><div><b>{mine ? 'Ваш отзыв' : 'Были здесь? Оцените'}</b><small>{nm(me)}</small></div></header>
          <div className="stars" role="group" aria-label="Оценка">
            {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" className={n <= stars ? 'on' : ''} aria-label={`${n} из 5`} aria-pressed={n === stars} onClick={() => setStars(n)}><Star /></button>)}
          </div>
          <textarea id="d-text" value={text} maxLength={2000} placeholder="Что заказали, что понравилось, вернёмся ли" aria-label="Текст отзыва"
            onChange={e => { setText(e.target.value); onDraft(e.target.value) }} />
          <div className="row"><label>Когда были<input id="d-date" type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} /></label></div>
          <div className="row">
            <button className="btn pri" disabled={busy} onClick={save}>{mine ? 'Сохранить изменения' : 'Сохранить отзыв'}</button>
            {mine && <button className="btn ghost" style={sure ? { color: 'var(--rho)' } : undefined} onClick={remove}>{sure ? 'Точно удалить?' : 'Удалить мой отзыв'}</button>}
          </div>
        </div>

        <div className="rv">
          <header>
            <Avatar name={nm(them)} color={SLOT_COLOR[them]} />
            <div><b>{nm(them)}</b><small>{theirs ? longDate(theirs.d) : profiles[them] ? 'Ещё не оценивал(а)' : 'Пока не зашёл(ла) на сайт'}</small></div>
            {theirs && <span className="stars ro" role="img" aria-label={`${theirs.r} из 5`}>{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= theirs.r ? 'on' : ''}>★</i>)}</span>}
          </header>
          {theirs && <p className={theirs.t ? '' : 'mute'}>{theirs.t || 'Без комментария'}</p>}
        </div>
      </div>
    </div>
  )
}
