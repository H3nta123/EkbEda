# Наши места — трекер кафе Екатеринбурга

Сайт для двоих: все кафе, кофейни и рестораны города на Яндекс Карте, вход по почте,
у каждого своя оценка и отзыв, общий список «Хотим сходить».

## Стек

Vite + React 19 + TypeScript, Tailwind CSS 4, Яндекс Карты JS API 2.1, Supabase (вход и база), Vitest.
Без ключей Supabase сайт работает в демо-режиме: войти можно с любой почтой, данные живут до перезагрузки.

```
npm install
npm run dev       # http://localhost:5173
npm test
npm run build     # → dist/
```

Ключи кладутся в `.env.local` (в git не попадает), образец в `.env.example`.

Код: `src/App.tsx` (состояние и раскладка), `src/components/` (карта, вход, панель, карточка места),
`src/lib/supabase.ts` и `src/lib/demo.ts` (два хранилища за одним интерфейсом из `src/lib/backend.ts`),
`src/lib/places.ts` (логика и проверка того, что приходит из базы), `supabase/schema.sql` (таблицы и права).

## Запуск в интернете: один раз

1. **Яндекс Карты.** Ключ JavaScript API уже есть. В кабинете разработчика у ключа откройте
   «Ограничения по HTTP Referer» и добавьте `localhost`, `127.0.0.1` и адрес сайта
   (для GitHub Pages это `ВАШ-ЛОГИН.github.io`). Бесплатный тариф даёт 100 загрузок карты в сутки.
2. **Supabase** (supabase.com, бесплатный проект):
   - SQL Editor → вставить `supabase/schema.sql` → Run;
   - Authentication → URL Configuration → Site URL: адрес сайта;
   - Project Settings → API Keys и Data API: скопировать Project URL (Data API) и Publishable key (`sb_publishable_…`, не secret!).
   - По желанию: Authentication → Sign In / Providers → Email → выключить «Confirm email»,
     тогда регистрация пройдёт без письма.
3. **GitHub:** создать репозиторий, отправить туда этот проект (ветку `main`), затем
   - Settings → Pages → Source: **Deploy from a branch**, ветка `gh-pages`, папка `/ (root)` (ветка появится после первой сборки);
   - Settings → Secrets and variables → Actions → **Variables**: `VITE_YANDEX_MAPS_KEY`,
     `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
   После каждого пуша в `main` сайт пересобирается сам (`.github/workflows/deploy.yml`).
4. Каждый из вас открывает сайт, создаёт аккаунт и вводит своё имя. Третий человек
   зарегистрироваться сможет, но внутрь не попадёт: профилей только два.

## Данные (OpenStreetMap, © участники OSM, ODbL)

`public/places.json` собирается из выгрузки Overpass API (`data/raw/venues.json`, в git не попадает):

```
[out:json];nwr["amenity"~"^(cafe|restaurant)$"]["name"](56.70,60.42,56.94,60.80);out center tags;
```

Пересборка: `npm run data`.
