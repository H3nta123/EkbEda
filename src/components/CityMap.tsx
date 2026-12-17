import { useEffect, useMemo, useState } from 'react'
import L, { type LatLng } from 'leaflet'
import { CircleMarker, MapContainer, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { KINDS, avg, score } from '../lib/places'
import { useDark } from '../lib/useDark'
import { kindSvg } from './icons'
import type { CityMap as CityData, Place, Reviews } from '../types'

const BOUNDS: L.LatLngBoundsExpression = [[56.66, 60.30], [56.99, 60.92]]
const dec = (a: number[]) => { const r: [number, number][] = []; for (let i = 0; i < a.length; i += 2) r.push([a[i] / 1e4, a[i + 1] / 1e4]); return r }
const palette = (dark: boolean) => dark
  ? { g: '#18291f', w: '#142c3a', r: '#1e4256', x: '#222c28', t: '#2a3531', s: '#34413c', m: '#46544e', dot: '#1d2623' }
  : { g: '#d7e7cf', w: '#acd5e6', r: '#93c6dc', x: '#ffffff', t: '#ffffff', s: '#ffffff', m: '#fff3d6', dot: '#ffffff' }
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

/** The city itself: parks, water, streets and district names, drawn from our OSM extract (tile servers are blocked in artifacts). */
function City() {
  const map = useMap(), dark = useDark()
  const [layers, setLayers] = useState<Record<string, L.Path>>({})
  useEffect(() => {
    const no = { interactive: false }, made: Record<string, L.Path> = {}
    let labels: L.LayerGroup | null = null, alive = true
    const zoomed = () => {
      const z = map.getZoom()
      if (labels) z >= 12 && z < 15 ? labels.addTo(map) : labels.remove()
      if (made.x) z >= 14 ? made.x.addTo(map) : made.x.remove()
    }
    fetch('map.json').then(r => r.json() as Promise<CityData>).then(E => {
      if (!alive) return
      made.g = L.polygon(E.g.map(dec), { ...no, stroke: false, fillOpacity: 1 }).addTo(map)
      made.w = L.polygon(E.w.map(dec), { ...no, stroke: false, fillOpacity: 1 }).addTo(map)
      made.r = L.polyline(E.r.map(dec), { ...no, weight: 3 }).addTo(map)
      made.t = L.polyline(E.t.map(dec), { ...no, weight: 2 }).addTo(map)
      made.s = L.polyline(E.s.map(dec), { ...no, weight: 3 }).addTo(map)
      made.m = L.polyline(E.m.map(dec), { ...no, weight: 4.5 }).addTo(map)
      labels = L.layerGroup(E.l.map(([n, a, b]) => L.marker([a, b], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'lbl', html: esc(n) }) })))
      setLayers({ ...made }); zoomed()
      // small streets come second: they only show from zoom 14
      return fetch('map-detail.json').then(r => r.json() as Promise<{ x: number[][] }>).then(D => {
        if (!alive) return
        made.x = L.polyline(D.x.map(dec), { ...no, weight: 1.5 })
        setLayers({ ...made }); zoomed()
        made.x.bringToBack(); made.w.bringToBack(); made.g.bringToBack()
      })
    }).catch(() => {})
    map.on('zoomend', zoomed)
    return () => { alive = false; map.off('zoomend', zoomed); labels?.remove(); Object.values(made).forEach(l => l.remove()) }
  }, [map])
  useEffect(() => {
    const P = palette(dark)
    for (const [k, l] of Object.entries(layers)) l.setStyle(k === 'g' || k === 'w' ? { fillColor: P[k] } : { color: P[k as 'r'] })
  }, [layers, dark])
  return null
}

function Fly({ to }: { to: Place | null }) {
  const map = useMap()
  useEffect(() => {
    if (!to) return
    const z = Math.max(map.getZoom(), 16), pt = map.project([to.y, to.x], z)
    // keep the place clear of the panel: it sits left on desktop, at the bottom on phones
    const shifted = innerWidth <= 760 ? pt.add([0, innerHeight * 0.3]) : pt.subtract([210, 0])
    map.flyTo(map.unproject(shifted, z), z, { duration: 0.5 })
  }, [to, map])
  return null
}

function Events({ onZoom, onView, onClick }: { onZoom: (z: number) => void; onView: (b: L.LatLngBounds, c: LatLng) => void; onClick: (ll: LatLng) => void }) {
  const map = useMapEvents({
    zoomend: () => onZoom(map.getZoom()),
    moveend: () => onView(map.getBounds(), map.getCenter()),
    click: e => onClick(e.latlng),
  })
  useEffect(() => onView(map.getBounds(), map.getCenter()), [map]) // initial list once the map knows its size
  return null
}

interface Props {
  places: Place[]; reviews: Reviews; wish: Set<string>; selected: Place | null
  onPick: (id: string) => void; onView: (b: L.LatLngBounds, c: LatLng) => void; onMapClick: (ll: LatLng) => void
}

export function CityMap({ places, reviews, wish, selected, onPick, onView, onMapClick }: Props) {
  const dark = useDark(), [zoom, setZoom] = useState(13)
  const r = zoom < 13 ? 3 : zoom < 15 ? 5 : 7, dot = palette(dark).dot
  const pinned = useMemo(() => places.filter(p => reviews[p.id] || p.id === selected?.id), [places, reviews, selected])
  return (
    <MapContainer id="map" center={[56.836, 60.605]} zoom={13} minZoom={11} maxZoom={19} preferCanvas maxBounds={BOUNDS} maxBoundsViscosity={0.8}
      attributionControl={false}>
      <City />
      <Fly to={selected} />
      <Events onZoom={setZoom} onView={onView} onClick={onMapClick} />
      <Attribution />
      {places.map(p => {
        if (reviews[p.id] || p.id === selected?.id) return null
        const w = wish.has(p.id)
        return (
          <CircleMarker key={p.id} center={[p.y, p.x]} radius={w ? r + 2 : r} eventHandlers={{ click: () => onPick(p.id) }}
            pathOptions={{ color: w ? '#0f7a5f' : dot, weight: w ? 3 : 1.5, fillColor: w ? '#fff' : KINDS[p.c].color, fillOpacity: 1 }}>
            <Tooltip direction="top" offset={[0, -6]}>{p.n}</Tooltip>
          </CircleMarker>
        )
      })}
      {pinned.map(p => {
        const a = avg(reviews, p.id), sel = p.id === selected?.id
        const icon = L.divIcon({ className: `pin${sel ? ' sel' : ''}${a ? '' : ' new'}`, html: `<b>${a ? score(a) : kindSvg(p.c)}</b>` })
        return <Marker key={p.id + a + sel} position={[p.y, p.x]} icon={icon} title={p.n} keyboard={false} zIndexOffset={sel ? 2000 : 1000} eventHandlers={{ click: () => onPick(p.id) }} />
      })}
    </MapContainer>
  )
}

function Attribution() {
  const map = useMap()
  useEffect(() => {
    const c = L.control.attribution({ prefix: false }).addAttribution('© участники <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>').addTo(map)
    return () => { c.remove() }
  }, [map])
  return null
}
