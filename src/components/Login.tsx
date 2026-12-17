import type { FormEvent } from 'react'
import { SLOT_COLOR } from '../lib/places'
import type { Cloud } from '../lib/useCloud'
import type { Slot } from '../types'
import { Avatar } from './icons'

interface Props { cloud: Cloud; count: number; onEnter: (s: Slot) => void; toast: (t: string) => void }

/** Two profiles, each bound to a Claude account on first claim: no passwords, nobody can sign in as the other. */
export function Login({ cloud, count, onEnter, toast }: Props) {
  const { profiles, uid, db, status, note } = cloud
  const mine = (['a', 'b'] as Slot[]).find(k => profiles[k]?.uid === uid)

  async function claim(e: FormEvent<HTMLFormElement>, k: Slot) {
    e.preventDefault()
    const name = String(new FormData(e.currentTarget).get('name') ?? '').trim().slice(0, 20)
    if (!name || !db) return
    try {
      const s = await db.doc<{ uid: string }>('profiles/' + k).get()
      if (s.exists && s.data().uid !== uid) { toast('Этот профиль только что заняли.'); return }
      await db.doc('profiles/' + k).set({ uid, name })
      onEnter(k)
    } catch (x) { toast('Не удалось занять профиль: ' + (x as Error).message) }
  }

  return (
    <section id="login" aria-labelledby="lg-t">
      <div className="lg">
        <div>
          <h1 id="lg-t">Наши места <em>в Екатеринбурге</em></h1>
          <p className="lead"><b>{count || 'Все'}</b> кафе, кофеен и ресторанов города на одной карте. Ходим вдвоём, оцениваем каждый сам.</p>
        </div>
        <div className="who">
          <h2>Кто заходит?</h2>
          {status !== 'ready' ? <p className="lgmsg">{note || 'Подключаемся…'}</p> : <>
            {(['a', 'b'] as Slot[]).map(k => {
              const p = profiles[k]
              if (p && p.uid === uid) return (
                <div className="tile mine" key={k}>
                  <div className="top"><Avatar name={p.name} color={SLOT_COLOR[k]} size={52} /><div><b>{p.name}</b><small>Это вы</small></div></div>
                  <button className="btn pri" onClick={() => onEnter(k)}>Войти как {p.name}</button>
                </div>)
              if (p) return (
                <div className="tile" key={k}>
                  <div className="top"><Avatar name={p.name} color={SLOT_COLOR[k]} size={52} /><div><b>{p.name}</b><small>Входит со своего аккаунта</small></div></div>
                </div>)
              if (mine) return (
                <div className="tile" key={k}>
                  <div className="top"><span className="ava free">+</span><div><b>Место для второго</b><small>Пригласите через «Поделиться», и профиль займут с другого аккаунта</small></div></div>
                </div>)
              return (
                <div className="tile" key={k}>
                  <div className="top"><span className="ava free">+</span><div><b>Свободный профиль</b><small>Займите его, и он будет привязан к вашему аккаунту</small></div></div>
                  <form onSubmit={e => claim(e, k)}><input id={'name-' + k} name="name" maxLength={20} required placeholder="Как вас зовут" aria-label="Ваше имя" /><button className="btn pri">Это я</button></form>
                </div>)
            })}
            {!mine && profiles.a && profiles.b && <p className="lgmsg">Оба профиля заняты: этот сайт только для двоих.</p>}
          </>}
        </div>
      </div>
    </section>
  )
}
