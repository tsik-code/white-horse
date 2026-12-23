# Арт-бар «Белая лошадь» — афиша и бронирование мест

- **Клиент:** React 19 (SPA), React Router 7, Vite 8.
- **Сервер:** ASP.NET Core 9 Web API (Minimal API), Entity Framework Core 9.
- **БД:** SQLite (реляционная, файл `server/WhiteHorse.Api/whitehorse.db`).
- **Авторизация администратора:** JWT, логин и PBKDF2-хеш пароля в `appsettings.json`.

## Запуск

Требования: Node.js 20+, .NET SDK 9.

### 1. API

```powershell
cd server\WhiteHorse.Api
dotnet run
```

API поднимется на `http://localhost:5080`. При первом запуске создаётся
`whitehorse.db` и заполняются демо-данные: 6 мероприятий с сеансами,
зал «Основной зал» (54 места за столами 1–11 и 3 зоны: Танцпол, Meet&Greet,
Backstage) и 3 демо-брони на первом сеансе.

### 2. Фронтенд

```powershell
npm install
npm run dev
```

Открыть `http://localhost:5173`. Vite проксирует запросы `/api` на
`http://localhost:5080` (см. `vite.config.js`).

### Администратор

- Адрес: `http://localhost:5173/admin`
- Логин: `admin`
- Пароль: `admin123`

Логин и хеш пароля хранятся в `server/WhiteHorse.Api/appsettings.json`
(`Admin:Login`, `Admin:PasswordHash` — формат `PBKDF2$итерации$соль$хеш`,
HMAC-SHA256, 100 000 итераций). Там же ключ подписи JWT (`Admin:JwtKey`).

