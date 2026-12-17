import { useEffect, useRef, useState } from 'react'
import { KINDS, avg, escapeHtml, score } from '../lib/places'
import { kindSvg } from './icons'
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
const DOTS = Object.fromEntries(Object.entries(KINDS).map(([k, v]) =>
  [k, svgIcon(16, `<circle cx="8" cy="8" r="6" fill="${v.color}" stroke="#fff" stroke-width="2"/>`)])) as Record<keyof typeof KINDS, object>
const WISH = svgIcon(24, '<circle cx="12" cy="12" r="9" fill="#fff" stroke="#0f7a5f" stroke-width="4"/><path d="M12 16.5s-4-2.5-4-5.6a2.2 2.2 0 0 1 4-1.4 2.2 2.2 0 0 1 4 1.4c0 3.1-4 5.6-4 5.6Z" fill="#0f7a5f"/>')

export type LatLng = [number, number]
interface Props {
  apiKey?: string
  places: Place[]; reviews: Reviews; wish: Set<string>; selected: Place | null; adding?: boolean
  onPick?: (id: string) => void
  onView?: (bounds: [LatLng, LatLng], center: LatLng) => void
  onMapClick?: (at: LatLng) => void
}

export function YandexMap({ apiKey, places, reviews, wish, selected, adding, onPick, onView, onMapClick }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const [api, setApi] = useState<{ ym: Y; map: Y; om: Y; pins: Y; Pin: Y } | null>(null)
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
      const pins = new ym.GeoObjectCollection()
      map.geoObjects.add(om).add(pins)
      // label is a score or one of our constant kind icons, never user text
      const Pin = ym.templateLayoutFactory.createClass('<div class="ypin {{ properties.cls }}">{{ properties.label|raw }}</div>')
      const view = () => cb.current.onView?.(map.getBounds(), map.getCenter())
      map.events.add('boundschange', view)
      map.events.add('click', (e: Y) => cb.current.onMapClick?.(e.get('coords')))
      view()
      setApi({ ym, map, om, pins, Pin })
    }).catch(e => setError(e.message))
    return () => { dead = true; map?.destroy() }
  }, [apiKey])

  useEffect(() => {
    if (!api) return
    const { ym, om, pins, Pin } = api
    om.removeAll()
    om.add({
      type: 'FeatureCollection',
      features: places.filter(p => !reviews[p.id] && p.id !== selected?.id).map(p => ({
        type: 'Feature', id: p.id, geometry: { type: 'Point', coordinates: [p.y, p.x] },
        properties: { hintContent: escapeHtml(p.n) },
        options: wish.has(p.id) ? WISH : DOTS[p.c],
      })),
    })
    pins.removeAll()
    for (const p of places) {
      if (!reviews[p.id] && p.id !== selected?.id) continue
      const a = avg(reviews, p.id), sel = p.id === selected?.id
      const pm = new ym.Placemark([p.y, p.x],
        { hintContent: escapeHtml(p.n), cls: `${sel ? 'sel' : ''} ${a ? '' : 'new'}`, label: a ? score(a) : kindSvg(p.c) },
        { iconLayout: Pin, iconShape: { type: 'Rectangle', coordinates: [[-6, -42], [52, 0]] }, zIndex: sel ? 3000 : 2000 })
      pm.events.add('click', () => cb.current.onPick?.(p.id))
      pins.add(pm)
    }
  }, [api, places, reviews, wish, selected])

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
