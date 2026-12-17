import { useState } from 'react'
import type { Backend } from '../lib/backend'
import { KINDS, SLOT_COLOR, avg, hours, longDate, other, score, today, yandexUrl } from '../lib/places'
import type { Place, Profiles, Reviews, Slot } from '../types'
import { Avatar, Icon } from './icons'

interface Props {
  place: Place; me: Slot; backend: Backend; reviews: Reviews; wish: Set<string>; again: Set<string>; profiles: Profiles
  onBack: () => void; toast: (t: string) => void
}

const Star = ({ size = 24 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.8 2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3L2.9 9.4l6.3-.8Z" /></svg>

/** Mount with key={place.id}: the form starts from the saved review and survives the other person's live updates. */
export function PlaceDetail({ place: p, me, backend, reviews, wish, again, profiles, onBack, toast }: Props) {
  const mine = reviews[p.id]?.[me], them = other(me), theirs = reviews[p.id]?.[them]
  const [stars, setStars] = useState(mine?.r ?? 0)
  const [text, setText] = useState(mine?.t ?? '')
  const [date, setDate] = useState(mine?.d || today())
  const [busy, setBusy] = useState(false), [sure, setSure] = useState(false)
  const a = avg(reviews, p.id), k = KINDS[p.c], wished = wish.has(p.id), back = again.has(p.id), been = !!reviews[p.id]
  const nm = (s: Slot) => profiles[s]?.name || '…'

  const act = async (f: () => Promise<void>, ok: string, fail: string) => {
    setBusy(true)
    try { await f(); if (ok) toast(ok) } catch (x) { toast(`${fail}: ${(x as Error).message}`) }
    setBusy(false)
  }
  const save = () => stars
    ? act(async () => { await backend.saveReview(p.id, me, { r: stars, t: text.trim(), d: date || today() }); if (wished) await backend.setWish(p.id, me, false) }, 'Отзыв сохранён', 'Отзыв не сохранён')
    : toast('Поставьте оценку от 1 до 5 звёзд.')
  const remove = () => sure
    ? act(async () => { await backend.deleteReview(p.id, me); setStars(0); setText(''); setSure(false) }, 'Отзыв удалён', 'Не удалось удалить')
    : setSure(true)

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className="sticky top-0 z-10 bg-inherit px-3 pt-3">
        <button className="btn bg-transparent text-stone-500 dark:bg-transparent" onClick={onBack}><Icon name="back" /> Все места</button>
      </div>
      <div className="grid gap-5 px-5 pb-6 md:px-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: k.color }}><Icon name={p.c} /> {k.one}{p.k ? ', ' + p.k : ''}</span>
          <h2 className="mt-2 text-[clamp(28px,3vw,36px)] leading-[1.05] font-extrabold tracking-[-.03em] [overflow-wrap:anywhere]">{p.n}</h2>
        </div>

        <div className="grid gap-2 text-[15px] text-stone-600 dark:text-stone-300">
          {p.a && <div className="flex gap-2.5"><span className="mt-0.5 text-stone-400"><Icon name="pin" /></span>{p.a}</div>}
          {p.h && <div className="flex gap-2.5"><span className="mt-0.5 text-stone-400"><Icon name="clock" /></span>{hours(p.h)}</div>}
          {p.w?.startsWith('https://') && <div className="flex gap-2.5"><span className="mt-0.5 text-stone-400"><Icon name="link" /></span>
            <a className="truncate underline decoration-black/20 underline-offset-4 hover:text-rho" href={p.w} target="_blank" rel="noopener noreferrer">{p.w.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</a></div>}
        </div>

        <div className="flex flex-wrap gap-2">
          {been
            ? <button className={`btn ${back ? 'bg-rho/12 text-rho dark:bg-rho/20' : ''}`} aria-pressed={back} disabled={busy}
                onClick={() => act(() => backend.setAgain(p.id, me, !back), back ? '' : 'Добавлено в «Вернуться»', 'Не удалось изменить список «Вернуться»')}>
                <Icon name="again" /> {back ? 'Вернёмся сюда' : 'Хотим вернуться'}
              </button>
            : <button className={`btn ${wished ? 'bg-sun/20 text-amber-700 dark:text-sun' : ''}`} aria-pressed={wished} disabled={busy}
                onClick={() => act(() => backend.setWish(p.id, me, !wished), '', 'Не удалось изменить список «Хотим»')}>
                <Icon name="heart" /> {wished ? 'В списке «Хотим»' : 'Хотим сходить'}
              </button>}
          <a className="btn" href={yandexUrl(p)} target="_blank" rel="noopener noreferrer"><Icon name="route" /> Маршрут</a>
        </div>

        {a > 0 && <div className="flex items-baseline gap-3"><b className="text-[64px] leading-none font-extrabold tracking-[-.05em] text-rho">{score(a)}</b><span className="text-stone-500">наша оценка</span></div>}

        <section className="grid gap-3 rounded-3xl p-4 ring-2 ring-rho">
          <header className="flex items-center gap-3">
            <Avatar name={nm(me)} color={SLOT_COLOR[me]} />
            <div><b className="block">{mine ? 'Ваш отзыв' : 'Были здесь? Оцените'}</b><small className="text-[13px] text-stone-500">{nm(me)}</small></div>
          </header>
          <div className="flex gap-1" role="group" aria-label="Оценка">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" aria-label={`${n} из 5`} aria-pressed={n === stars} onClick={() => setStars(n)}
                className={`grid size-11 cursor-pointer place-items-center rounded-xl bg-black/4 transition hover:scale-105 dark:bg-white/6 ${n <= stars ? 'text-sun' : 'text-black/15 dark:text-white/15'}`}><Star /></button>))}
          </div>
          <textarea id="review" className="field min-h-24 resize-y" value={text} maxLength={2000} onChange={e => setText(e.target.value)}
            placeholder="Что заказали, что понравилось, вернёмся ли" aria-label="Текст отзыва" />
          <label className="grid max-w-56 gap-1.5 text-sm font-semibold">Когда были<input id="visited" className="field" type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} /></label>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-pri" disabled={busy} onClick={save}>{mine ? 'Сохранить изменения' : 'Сохранить отзыв'}</button>
            {mine && <button className={`btn bg-transparent dark:bg-transparent ${sure ? 'text-rho' : 'text-stone-500'}`} disabled={busy} onClick={remove}>{sure ? 'Точно удалить?' : 'Удалить мой отзыв'}</button>}
          </div>
        </section>

        <section className="grid gap-3 rounded-3xl bg-black/4 p-4 dark:bg-white/6">
          <header className="flex items-center gap-3">
            <Avatar name={nm(them)} color={SLOT_COLOR[them]} />
            <div className="min-w-0 flex-1"><b className="block">{nm(them)}</b>
              <small className="text-[13px] text-stone-500">{theirs ? longDate(theirs.d) : profiles[them] ? 'Ещё не оценивал(а)' : 'Пока не зарегистрировался(ась)'}</small></div>
            {theirs && <span className="flex text-sun" role="img" aria-label={`${theirs.r} из 5`}>{[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= theirs.r ? '' : 'text-black/15 dark:text-white/15'}><Star size={18} /></span>)}</span>}
          </header>
          {theirs && <p className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${theirs.t ? '' : 'text-stone-500'}`}>{theirs.t || 'Без комментария'}</p>}
        </section>
      </div>
    </div>
  )
}
