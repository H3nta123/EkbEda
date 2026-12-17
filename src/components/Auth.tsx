import { useState, type FormEvent, type ReactNode } from 'react'
import type { Backend, Shared } from '../lib/backend'
import { SLOT_COLOR, emailToLogin } from '../lib/places'
import type { Slot } from '../types'
import { Avatar, Mark } from './icons'

interface Props { backend: Backend; shared: Shared; count: number }

/** Sign in with one of the two accounts made in the Supabase dashboard, then (first time only) give your name. */
export function Auth({ backend, shared, count }: Props) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/55 backdrop-blur-[3px] dark:bg-black/65">
      <div className="mx-auto grid min-h-full max-w-6xl items-center gap-10 px-5 py-10 md:grid-cols-[1.2fr_1fr] md:px-10">
        <div className="text-white">
          <Mark size={56} />
          <h1 className="mt-6 text-[clamp(52px,8vw,112px)] font-extrabold leading-[.9] tracking-[-.05em]">
            Наши места
            <span className="block text-rho">в Екатеринбурге</span>
          </h1>
          <p className="mt-6 max-w-[34ch] text-lg text-white/80">
            <b className="text-white">{count || 'Все'}</b> кафе, кофеен и ресторанов города на одной карте. Ходим вдвоём, оцениваем каждый сам.
          </p>
        </div>
        <div className="glass rounded-[28px] p-6 md:p-8">
          {!shared.ready ? <p className="text-stone-500">Подключаемся…</p>
            : backend.open ? <Pick backend={backend} shared={shared} />
            : !shared.user ? <SignIn backend={backend} />
            : <Claim backend={backend} shared={shared} />}
          {backend.demo && <p className="mt-5 rounded-2xl bg-sun/20 px-4 py-3 text-sm text-ink dark:text-stone-100">Демо-режим: ключи Supabase не заданы, поэтому подойдёт любой логин латиницей, а данные пропадут после перезагрузки.</p>}
        </div>
      </div>
    </div>
  )
}

function useSubmit() {
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setError(''); try { await f() } catch (e) { setError((e as Error).message) } setBusy(false) }
  return { busy, error, run }
}
const Err = ({ children }: { children: ReactNode }) => children ? <p role="alert" className="rounded-2xl bg-rho/12 px-4 py-3 text-sm font-semibold text-rho-deep dark:text-rho">{children}</p> : null

function SignIn({ backend }: { backend: Backend }) {
  const { busy, error, run } = useSubmit()
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    run(() => backend.signIn(String(f.get('login')), String(f.get('password'))))
  }
  return (
    <form onSubmit={submit} className="grid gap-4">
      <h2 className="text-2xl font-extrabold tracking-tight">Вход</h2>
      <label className="grid gap-1.5 text-sm font-semibold">Логин
        <input className="field" id="login" name="login" required autoComplete="username" autoCapitalize="none" spellCheck={false} />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">Пароль
        <input className="field" id="password" name="password" type="password" required autoComplete="current-password" />
      </label>
      <Err>{error}</Err>
      <button className="btn btn-pri min-h-12 text-base" disabled={busy}>Войти</button>
    </form>
  )
}

/** Open mode: no accounts. Tap your name, or give one to a free profile. */
function Pick({ backend, shared }: { backend: Backend; shared: Shared }) {
  const { busy, error, run } = useSubmit()
  const submit = (e: FormEvent<HTMLFormElement>, k: Slot) => {
    e.preventDefault()
    const name = String(new FormData(e.currentTarget).get('name')).trim().slice(0, 20)
    if (name) run(() => backend.claim(k, name))
  }
  return (
    <div className="grid gap-3">
      <h2 className="mb-1 text-2xl font-extrabold tracking-tight">Кто вы?</h2>
      {(['a', 'b'] as Slot[]).map(k => {
        const p = shared.profiles[k]
        return p
          ? <button key={k} onClick={() => backend.pick(k)}
              className="flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl bg-black/4 p-3 text-left transition hover:bg-black/8 dark:bg-white/6 dark:hover:bg-white/10">
              <Avatar name={p.name} color={SLOT_COLOR[k]} big /><b className="text-lg">{p.name}</b>
              <span className="ml-auto font-semibold text-rho">Это я</span>
            </button>
          : <form key={k} onSubmit={e => submit(e, k)} className="flex items-center gap-2 rounded-2xl bg-black/4 p-3 dark:bg-white/6">
              <input className="field" id={'name-' + k} name="name" maxLength={20} required placeholder={k === 'a' ? 'Ваше имя' : 'Имя второго'} aria-label="Имя" />
              <button className="btn btn-pri shrink-0" disabled={busy}>Это я</button>
            </form>
      })}
      <Err>{error}</Err>
    </div>
  )
}

function Claim({ backend, shared }: { backend: Backend; shared: Shared }) {
  const { busy, error, run } = useSubmit()
  const free = (['a', 'b'] as Slot[]).filter(k => !shared.profiles[k])
  const taken = (['a', 'b'] as Slot[]).filter(k => shared.profiles[k])
  const submit = (e: FormEvent<HTMLFormElement>, k: Slot) => {
    e.preventDefault()
    const name = String(new FormData(e.currentTarget).get('name')).trim().slice(0, 20)
    if (name) run(() => backend.claim(k, name))
  }
  return (
    <div className="grid gap-4">
      <h2 className="text-2xl font-extrabold tracking-tight">{free.length ? 'Как вас зовут?' : 'Сайт уже занят'}</h2>
      <p className="text-stone-600 dark:text-stone-300">
        {free.length ? 'Имя увидит второй человек рядом с вашими оценками. Профиль привяжется к этому логину.' : 'Оба профиля принадлежат другим аккаунтам: этот сайт только для двоих.'}
      </p>
      {taken.map(k => (
        <div key={k} className="flex items-center gap-3 rounded-2xl bg-black/4 p-3 dark:bg-white/6">
          <Avatar name={shared.profiles[k]!.name} color={SLOT_COLOR[k]} /><span className="font-semibold">{shared.profiles[k]!.name}</span>
          <span className="ml-auto text-sm text-stone-500">уже здесь</span>
        </div>
      ))}
      {free.slice(0, 1).map(k => (
        <form key={k} onSubmit={e => submit(e, k)} className="flex gap-2">
          <input className="field" id="name" name="name" maxLength={20} required placeholder="Имя" aria-label="Ваше имя" autoFocus />
          <button className="btn btn-pri shrink-0" disabled={busy}>Это я</button>
        </form>
      ))}
      <Err>{error}</Err>
      <button className="btn justify-self-start bg-transparent px-0 text-stone-500 hover:bg-transparent dark:bg-transparent" onClick={() => backend.signOut()}>Выйти из {emailToLogin(shared.user?.email ?? '')}</button>
    </div>
  )
}
