# Наши места — трекер кафе Екатеринбурга

Сайт для двоих: все кафе, кофейни и рестораны города на карте, каждый ставит свою оценку и пишет отзыв.
Живёт как артефакт Claude: публикуется собранная папка `dist/`, отзывы, профили и списки хранятся в его базе `db`,
вход привязан к аккаунту Claude (возможность `user`).

## Стек

Vite + React 19 + TypeScript, карта на Leaflet через react-leaflet (векторная, из своих JSON — внешние тайлы
в артефакте заблокированы), шрифт Onest из @fontsource, тесты на Vitest.

```
npm install
npm test          # логика: оценки, фильтры, разбор данных из базы, форматирование
npm run build     # → dist/, его файлы публикуются в артефакт
npm run dev       # локально: база и вход недоступны вне claude.ai
```

Код: `src/App.tsx` (состояние и раскладка), `src/components/` (карта, вход, панель, карточка места),
`src/lib/useCloud.ts` (подписки на базу), `src/lib/places.ts` (чистая логика + проверка всего, что приходит из базы).

## Данные (OpenStreetMap, © участники OSM, ODbL)

Готовые файлы — `public/places.json`, `public/map.json`, `public/map-detail.json`. Сырые выгрузки лежат в `data/raw/` (в git не попадают). Запросы к `https://overpass-api.de/api/interpreter`:

- `venues.json` — `[out:json];nwr["amenity"~"^(cafe|restaurant)$"]["name"](56.70,60.42,56.94,60.80);out center tags;`
- `ekb.json` — дороги motorway…tertiary, `natural=water`, `waterway=river` в bbox `56.74,60.45,56.93,60.78`, `out geom;`
- `detail.json` — дороги residential/unclassified/living_street/pedestrian, парки и леса там же, `out geom;`
- `places.json` — `node["place"~"^(suburb|quarter|neighbourhood)$"]` там же, `out;`

Пересборка:

```
npm run data
```
