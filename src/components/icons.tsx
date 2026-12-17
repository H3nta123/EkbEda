import type { Kind } from '../types'

const P = {
  pin: <><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  route: <><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  out: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  again: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 5v6h-6" /></>,
}
export type IconName = keyof typeof P

/** Kind icons as markup: Yandex placemark layouts (outside React) use them too. Constants only, never data. */
const kindPaths: Record<Kind, string> = {
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>',
  cafe: '<path d="M4 13h16a8 8 0 0 1-16 0Z"/><path d="M12 5v4M8 7v2M16 7v2"/>',
  rest: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 21V3c-2 1-3 4-3 8h3"/>',
}
const attrs = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'
export const kindSvg = (k: Kind, size = 16) => `<svg width="${size}" height="${size}" ${attrs}>${kindPaths[k]}</svg>`

export const Icon = ({ name, size = 18 }: { name: IconName | Kind; size?: number }) =>
  name in kindPaths
    ? <span className="inline-flex" dangerouslySetInnerHTML={{ __html: kindSvg(name as Kind, size) }} />
    : <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name as IconName]}</svg>

export const Mark = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
    <path d="M16 2C9.4 2 4 7.2 4 13.6 4 22 16 30 16 30s12-8 12-16.4C28 7.2 22.6 2 16 2Z" fill="#f0416f" />
    <circle cx="12.5" cy="13" r="4.5" fill="#fff" /><circle cx="19.5" cy="13" r="4.5" fill="#fff" fillOpacity=".75" />
  </svg>
)

export const Avatar = ({ name, color, big }: { name: string; color: string; big?: boolean }) => (
  <span className={`grid shrink-0 place-items-center rounded-full font-extrabold text-white ${big ? 'size-13 text-xl' : 'size-9 text-[15px]'}`} style={{ background: color }}>
    {name[0]?.toUpperCase() || '?'}
  </span>
)
