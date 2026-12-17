import { useEffect, useRef, useState } from 'react'
import { KINDS, MARK_COLOR, escapeHtml, mark } from '../lib/places'
import type { Place, Reviews } from '../types'

/* Yandex Maps JS API 2.1 has no published types; this file is the only place that touches it. */
type Y = any
declare global { interface Window { ymaps?: Y } }

let loading: Promise<Y> | null = null
function loadYmaps(key?: string): Promise<Y> {
  return loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = `https://api-maps.yandex.ru/2.1/?lang=ru_RU${key ? '&apikey=' + encodeURIComponent(key) : ''}`
    s.onload = () => window.ymaps.ready(() => resolve(window.ymaps))
    s.onerror = () => { loading = null; reject(new Error('Яндекс Карты не загрузились. Проверьте интернет и обновите страницу.')) }
    document.head.append(s)
  })
}

// Small flat dots: Yandex's own presets are too big for 800 places on one screen
const svgIcon = (size: number, body: string) => ({
  iconLayout: 'default#image', iconImageSize: [size, size], iconImageOffset: [-size / 2, -size / 2],
  iconImageHref: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`),
})
const dot = (fill: string, r = 6) => `<circle cx="12" cy="12" r="${r}" fill="${fill}" stroke="#fff" stroke-width="2.5"/>`
const ICON = {
  none: (c: string) => dot(c, 5.5),
  one: () => dot(MARK_COLOR.one, 7),
  both: () => dot(MARK_COLOR.both, 7),
  wish: () => `<circle cx="12" cy="12" r="9" fill="#fff"/><path d="M12 17.5s-5-3-5-7a2.6 2.6 0 0 1 5-1.6 2.6 2.6 0 0 1 5 1.6c0 4-5 7-5 7Z" fill="${MARK_COLOR.wish}"/>`,
  again: () => dot(MARK_COLOR.again, 9) + '<path d="M15.2 9.6a4 4 0 1 0 .8 3.2M15.6 7v2.9h-2.9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
}
const SEL = '<circle cx="12" cy="12" r="11" fill="none" stroke="#18201d" stroke-width="2"/>'
const icons = new Map<string, object>()
/** One cached data-URI icon per (mark, kind colour, selected): Yandex reuses the image across hundreds of points. */
function iconFor(m: keyof typeof ICON, color: string, sel: boolean) {
  const key = m + color + sel
  if (!icons.has(key)) icons.set(key, svgIcon(sel ? 34 : 24, `<g transform="scale(${sel ? 34 / 24 : 1})">${ICON[m](color)}${sel ? SEL : ''}</g>`))
  return icons.get(key)!
}

export type LatLng = [number, number]
interface Props {
  apiKey?: string
  places: Place[]; reviews: Reviews; wish: Set<string>; again: Set<string>; selected: Place | null; adding?: boolean
  onPick?: (id: string) => void
  onView?: (bounds: [LatLng, LatLng], center: LatLng) => void
  onMapClick?: (at: LatLng) => void
}

export function YandexMap({ apiKey, places, reviews, wish, again, selected, adding, onPick, onView, onMapClick }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const [api, setApi] = useState<{ map: Y; om: Y } | null>(null)
  const [error, setError] = useState('')
  const cb = useRef({ onPick, onView, onMapClick })
  cb.current = { onPick, onView, onMapClick }

  useEffect(() => {
    let map: Y, dead = false
    loadYmaps(apiKey).then(ym => {
      if (dead || !el.current) return
      map = new ym.Map(el.current, { center: [56.836, 60.605], zoom: 13, controls: [] },
        { suppressMapOpenBlock: true, autoFitToViewport: 'always', minZoom: 10, restrictMapArea: [[56.55, 60.15], [57.1, 61.05]], yandexMapDisablePoiInteractivity: true })
      map.controls.add('zoomControl', { size: 'small', position: { right: 16, top: 84 } })
      map.controls.add('geolocationControl', { position: { right: 16, top: 160 } })
      const om = new ym.ObjectManager({ clusterize: false })
      om.objects.events.add('click', (e: Y) => cb.current.onPick?.(e.get('objectId')))
      map.geoObjects.add(om)
      const view = () => cb.current.onView?.(map.getBounds(), map.getCenter())
      map.events.add('boundschange', view)
      map.events.add('click', (e: Y) => cb.current.onMapClick?.(e.get('coords')))
      view()
      setApi({ map, om })
    }).catch(e => setError(e.message))
    return () => { dead = true; map?.destroy() }
  }, [apiKey])

  useEffect(() => {
    if (!api) return
    const order = { none: 0, wish: 1, one: 2, both: 3, again: 4 }
    api.om.removeAll()
    api.om.add({
      type: 'FeatureCollection',
      features: places.map(p => {
        const m = mark(p.id, reviews, wish, again), sel = p.id === selected?.id
        return {
          type: 'Feature', id: p.id, geometry: { type: 'Point', coordinates: [p.y, p.x] },
          properties: { hintContent: escapeHtml(p.n) },
          options: { ...iconFor(m, KINDS[p.c].color, sel), zIndex: sel ? 1000 : order[m] * 100 },
        }
      }),
    })
  }, [api, places, reviews, wish, again, selected])

  useEffect(() => {
    if (!api || !selected) return
    const { map } = api, z = Math.max(map.getZoom(), 16), proj = map.options.get('projection')
    const px = proj.toGlobalPixels([selected.y, selected.x], z)
    // keep the place clear of the panel: it sits left on desktop, at the bottom on phones
    const c = innerWidth < 768 ? [px[0], px[1] + innerHeight * 0.3] : [px[0] - 220, px[1]]
    map.setCenter(proj.fromGlobalPixels(c, z), z, { duration: 400 })
  }, [api, selected])

  useEffect(() => {
    if (!api || !adding) return
    const c = api.map.cursors.push('crosshair')
    return () => c.remove()
  }, [api, adding])

  return (
    <div className="fixed inset-0 bg-[#eceee6] dark:bg-[#1b211e]">
      <div ref={el} className="ymap size-full" aria-label="Карта Екатеринбурга" />
      {error && <p className="absolute inset-x-4 top-1/2 mx-auto max-w-md -translate-y-1/2 rounded-2xl bg-ink p-5 text-center font-semibold text-white">{error}</p>}
    </div>
  )
}
