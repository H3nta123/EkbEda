# Наши места — трекер кафе Екатеринбурга

Сайт для двоих: все кафе, кофейни и рестораны города на карте, каждый ставит свою оценку и пишет отзыв.
Живёт как артефакт Claude (`site/` — то, что публикуется), данные отзывов — в его базе `db`.

## Данные (OpenStreetMap, © участники OSM, ODbL)

Сырые выгрузки лежат в `data/raw/` (в git не попадают). Запросы к `https://overpass-api.de/api/interpreter`:

- `venues.json` — `[out:json];nwr["amenity"~"^(cafe|restaurant)$"]["name"](56.70,60.42,56.94,60.80);out center tags;`
- `ekb.json` — дороги motorway…tertiary, `natural=water`, `waterway=river` в bbox `56.74,60.45,56.93,60.78`, `out geom;`
- `detail.json` — дороги residential/unclassified/living_street/pedestrian, парки и леса там же, `out geom;`
- `places.json` — `node["place"~"^(suburb|quarter|neighbourhood)$"]` там же, `out;`

Пересборка:

```
python tools/build_places.py
python tools/build_map.py
```
