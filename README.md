# Сочно — маркетплейс продуктов

React 18 + TypeScript + Tailwind CSS + Zustand. Vite.

## Запуск

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # сборка в dist/ для хостинга (Vercel, Netlify, Render, Railway)
npm run build:single # всё в одном dist/index.html
```

## Что внутри

| Раздел | Адрес | Файл |
|---|---|---|
| Главная | `#home` | `src/pages/Home.tsx` |
| Каталог, фильтры, сортировка | `#catalog`, `#catalog-dairy`, `#catalog-deals` | `src/pages/Catalog.tsx` |
| Оформление заказа | `#checkout` | `src/pages/Checkout.tsx` |
| Подтверждение | `#order-S12345` | `src/pages/Account.tsx` |
| Кабинет, избранное | `#account`, `#favorites` | `src/pages/Account.tsx` |
| Админ-панель | `#admin`, `#admin-products` … | `src/pages/Admin.tsx` |

- Корзина, быстрый просмотр, уведомления: `src/components/Overlays.tsx`
- Карточка товара и полки: `src/components/ProductCard.tsx`
- Шапка, мобильная навигация, футер: `src/components/Chrome.tsx`
- Поиск с подсказками: `src/components/Search.tsx`
- Состояние (каталог, корзина, избранное, профиль, заказы): `src/store/index.ts`
- Демо-товары и категории: `src/data/catalog.ts`

## Дизайн-система

- Цвета (`tailwind.config.js`): фон `paper #FBFAF6`, текст `ink #13261C`, бренд `basil #1D6B45` / `basil-deep #0F3D27`, акцент `lime #CFF26B`, скидки `tomato #EE4B2B`. У каждой категории свой пастельный цвет плитки.
- Шрифты: Unbounded (заголовки), Onest (текст). Подключены локально через @fontsource, есть кириллица и казахские буквы.
- Скругления: карточки 24px, большие блоки 28–32px, кнопки полностью круглые.
- Иллюстрации товаров: Microsoft Fluent Emoji 3D (лицензия MIT), `src/assets/p`. Замените их фотографиями товаров на прозрачном фоне. Загрузка фото в админке уже работает.

## Подключение бэкенда

Сейчас данные хранятся в браузере (localStorage), поэтому всё работает без сервера.
Эндпоинты, которые нужно реализовать, описаны в `src/lib/api.ts`. Замените тела функций на `fetch()` и перенесите действия стора на вызовы API. Компоненты менять не придётся.

Перед запуском в продакшен:
- вход по SMS-коду (`POST /api/auth/otp`);
- закрыть `#admin` ролью администратора на сервере;
- оплата Kaspi через платёжного провайдера;
- заменить демо-отзывы, телефон и email в футере на настоящие.
