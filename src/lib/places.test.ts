import { describe, expect, it } from 'vitest'
import { avg, hours, matches, parseCustom, parseProfiles, parseReviews, plural, today } from './places'
import type { Place } from '../types'

const snap = (id: string, v: unknown) => ({ id, exists: true, data: () => v })
const cafe: Place = { id: 'n1', n: 'Кофейня Утро', c: 'coffee', y: 56.8, x: 60.6, a: 'Вайнера 9' }

describe('reviews', () => {
  const rev = parseReviews([
    snap('n1__a', { p: 'n1', s: 'a', r: 4, t: 'раф', d: '2026-12-01' }),
    snap('n1__b', { p: 'n1', s: 'b', r: 9, t: 42 }),
    snap('bad', { p: 'n2', s: 'c', r: 5 }),
  ])
  it('keeps valid rows, clamps stars, drops unknown slots', () => {
    expect(rev.n1.a).toEqual({ r: 4, t: 'раф', d: '2026-12-01' })
    expect(rev.n1.b).toEqual({ r: 5, t: '', d: '' })
    expect(rev.n2).toBeUndefined()
  })
  it('averages both ratings', () => {
    expect(avg(rev, 'n1')).toBe(4.5)
    expect(avg(rev, 'n9')).toBe(0)
  })
  it('filters by visit status and searches review text', () => {
    const f = { q: '', k: 'all' as const, v: 'been' as const }
    expect(matches(cafe, f, rev, new Set())).toBe(true)
    expect(matches(cafe, { ...f, v: 'new' }, rev, new Set())).toBe(false)
    expect(matches(cafe, { ...f, v: 'all', q: 'РАФ' }, rev, new Set())).toBe(true)
    expect(matches(cafe, { ...f, v: 'all', k: 'rest' }, rev, new Set())).toBe(false)
  })
})

it('parses profiles and custom places defensively', () => {
  expect(parseProfiles([snap('a', { uid: 'u1', name: ' Дима ' }), snap('z', { uid: 'u2', name: 'X' }), snap('b', { uid: 1 })]))
    .toEqual({ a: { uid: 'u1', name: 'Дима' }, b: null })
  expect(parseCustom([snap('x1', { n: 'Бар', c: 'pub', y: '56.8', x: 60.6 }), snap('x2', { n: '', y: 1, x: 1 })]))
    .toEqual([{ id: 'ux1', n: 'Бар', c: 'cafe', a: '', y: 56.8, x: 60.6 }])
})

it('formats Russian plurals, hours and the local date', () => {
  expect([1, 2, 5, 11, 21, 104].map(n => plural(n, 'место', 'места', 'мест'))).toEqual(['место', 'места', 'мест', 'мест', 'место', 'места'])
  expect(hours('Mo-Fr 08:00-21:00; Sa-Su off')).toBe('Пн-Пт 08:00-21:00, Сб-Вс выходной')
  expect(today(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
})
