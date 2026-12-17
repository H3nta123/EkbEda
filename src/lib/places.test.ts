import { describe, expect, it } from 'vitest'
import { avg, emailToLogin, escapeHtml, loginToEmail, hours, matches, plural, toPlaces, toProfiles, toReviews, today } from './places'
import type { Kind, Place } from '../types'

const cafe: Place = { id: 'n1', n: 'Кофейня Утро', c: 'coffee', y: 56.8, x: 60.6, a: 'Вайнера 9' }

describe('reviews', () => {
  const rev = toReviews([
    { place: 'n1', slot: 'a', stars: 4, body: 'раф', visited: '2026-12-01' },
    { place: 'n1', slot: 'b', stars: 9, body: null, visited: null },
    { place: 'n2', slot: 'c', stars: 5, body: '', visited: null },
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
    const f = { q: '', k: [] as Kind[], v: 'been' as const }
    expect(matches(cafe, f, rev, new Set())).toBe(true)
    expect(matches(cafe, { ...f, v: 'new' }, rev, new Set())).toBe(false)
    expect(matches(cafe, { ...f, v: 'all', q: 'РАФ' }, rev, new Set())).toBe(true)
    expect(matches(cafe, { ...f, v: 'all', k: ['rest'] }, rev, new Set())).toBe(false)
    expect(matches(cafe, { ...f, v: 'all', k: ['rest', 'coffee'] }, rev, new Set())).toBe(true)
  })
})

it('maps profile and place rows defensively', () => {
  expect(toProfiles([{ slot: 'a', user_id: 'u1', name: ' Дима ' }, { slot: 'z', user_id: 'u2', name: 'X' }, { slot: 'b', user_id: 'u3', name: '  ' }]))
    .toEqual({ a: { uid: 'u1', name: 'Дима' }, b: null })
  expect(toProfiles([{ slot: 'b', user_id: null, name: 'Аня' }]).b).toEqual({ uid: '', name: 'Аня' })
  expect(toPlaces([{ id: 'x1', name: 'Бар', kind: 'pub', address: null, lat: 56.8, lng: 60.6 }, { id: 'x2', name: '', kind: 'cafe', address: '', lat: 1, lng: 1 }]))
    .toEqual([{ id: 'ux1', n: 'Бар', c: 'cafe', a: '', y: 56.8, x: 60.6 }])
  expect(escapeHtml('<img src=x onerror="a">')).toBe('&#60;img src=x onerror=&#34;a&#34;&#62;')
})

it('turns a login into the service email and back', () => {
  expect(loginToEmail(' Dima ')).toBe('dima@nashi-mesta.local')
  expect(loginToEmail('anya.k_2')).toBe('anya.k_2@nashi-mesta.local')
  expect(['', 'a', 'дима', 'x y', '-dima', 'a@b'].map(loginToEmail)).toEqual([null, null, null, null, null, null])
  expect(emailToLogin('dima@nashi-mesta.local')).toBe('dima')
})

it('formats Russian plurals, hours and the local date', () => {
  expect([1, 2, 5, 11, 21, 104].map(n => plural(n, 'место', 'места', 'мест'))).toEqual(['место', 'места', 'мест', 'мест', 'место', 'места'])
  expect(hours('Mo-Fr 08:00-21:00; Sa-Su off')).toBe('Пн-Пт 08:00-21:00, Сб-Вс выходной')
  expect(today(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
})
