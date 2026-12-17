# Наши места — трекер кафе Екатеринбурга

Сайт для двоих: все кафе, кофейни и рестораны города на Яндекс Карте, вход по логину и паролю,
у каждого своя оценка и отзыв, общий список «Хотим сходить».

## Стек

Vite + React 19 + TypeScript, Tailwind CSS 4, Яндекс Карты JS API 2.1, Supabase (вход и база), Vitest.
Без ключей Supabase сайт работает в демо-режиме: войти можно с любым логином, данные живут до перезагрузки.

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
   - Project Settings → API Keys и Data API: скопировать Project URL (Data API) и Publishable key (`sb_publishable_…`, не secret!);
   - Authentication → Sign In / Providers: выключить **Allow new users to sign up** — регистрации с сайта нет;
   - Authentication → Users → **Add user → Create new user**, дважды, для каждого из вас:
     Email `ЛОГИН@nashi-mesta.local` (логин латиницей: буквы, цифры, `.` `_` `-`), пароль,
     галочка **Auto Confirm User**. На сайте вводится только логин, `@nashi-mesta.local` дописывается сам:
     Supabase умеет входить только по почте, писем туда не уходит.
3. **GitHub:** создать репозиторий, отправить туда этот проект (ветку `main`), затем
   - Settings → Pages → Source: **GitHub Actions**;
   - Settings → Secrets and variables → Actions → **Variables**: `VITE_YANDEX_MAPS_KEY`,
     `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
   После каждого пуша в `main` сайт пересобирается сам (`.github/workflows/deploy.yml`).
**Пока без логинов (временно).** Выполните `supabase/open-access.sql` и задайте `VITE_OPEN_ACCESS=true`
(в `.env.local` и в переменных GitHub). Тогда сайт просто спрашивает «Кто вы?». Минус: зайти и что-то
поменять может любой, кто знает адрес сайта. Вернуть логины — блок в конце того же файла и `VITE_OPEN_ACCESS` убрать.

4. Каждый из вас входит своим логином и при первом входе вводит имя. Других аккаунтов нет,
   а профилей в базе только два, так что третий человек не попадёт внутрь, даже если аккаунт как-то появится.
   Письма восстановления пароля не дойдут (почта ненастоящая): пароли храните в менеджере паролей.
   Не удаляйте пользователя в Supabase — его профиль и отзывы удалятся вместе с ним.

## Данные (OpenStreetMap, © участники OSM, ODbL)

`public/places.json` собирается из выгрузки Overpass API (`data/raw/venues.json`, в git не попадает):

```
[out:json];nwr["amenity"~"^(cafe|restaurant)$"]["name"](56.70,60.42,56.94,60.80);out center tags;
```

Пересборка: `npm run data`.
