# BA/SA LMS

Адаптивный PWA-курс по бизнес- и системному анализу: лекции в Markdown, тесты с объяснениями, SQL-песочница и тренажёр артефактов. Один пользователь, прогресс хранится в SQLite через Prisma.

## Стек

- Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui-конфигурация
- Prisma + SQLite (`prisma/dev.db`)
- sql.js (SQL-песочница в браузере), Zod (валидация артефактов), yaml
- next-pwa (service worker, офлайн, установка на телефон)

## Локальный запуск (Windows / macOS / Linux)

```bash
npm install          # postinstall: prisma generate + копирование sql-wasm.wasm
npm run db:push
npm run db:seed
npm run dev
```

Откройте `http://localhost:3000`.

Пользователь по умолчанию: `student@local.dev` / `student123`. Включён режим одного пользователя (`SINGLE_USER_MODE=true` в `.env`), вход не требуется.

## Производственный запуск (нужен для PWA)

В `next.config.mjs` service worker отключён в dev-режиме, поэтому для установки на телефон собирайте production:

```bash
npm run build
npm run start -- -H 0.0.0.0
```

> PWA (установка и офлайн) требует HTTPS или `localhost`. По `http://192.168.x.x:3000` приложение работает, но service worker не регистрируется. Для доступа с телефона/iPad используйте Tailscale, Cloudflare Tunnel или другой HTTPS-туннель/прокси.

## Запуск на Android через Termux

```bash
pkg update -y && pkg upgrade -y
pkg install -y nodejs-lts git unzip curl openssl termux-api iproute2
termux-setup-storage

cd ~ && unzip /sdcard/Download/site.zip
cd site

cat > .env <<'EOF'
DATABASE_URL="file:./dev.db"
AUTH_SECRET="dev-secret-change-me"
SINGLE_USER_MODE="true"
EOF

npm install
npm run db:push
npm run db:seed
npm run build
npm run start -- -H 0.0.0.0
```

IP телефона: `ip -4 a | grep inet`. С iPad в том же Wi-Fi открывайте `http://<IP>:3000`.

Чтобы сервер не засыпал: `termux-wake-lock` и отключите оптимизацию батареи для Termux.

Для HTTPS можно поднять быстрый туннель:

```bash
curl -L -o ~/cloudflared \
  https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64
chmod +x ~/cloudflared
~/cloudflared tunnel --url http://localhost:3000
```

## Полезные команды

```bash
npm run db:studio   # просмотр SQLite
npm run sql:wasm    # скопировать sql-wasm.wasm вручную
npm run lint
```

## Структура курса

6 модулей, 20 уроков:

1. Основы BA и SA
2. Сбор и анализ требований
3. Моделирование и диаграммы
4. Работа с API
5. Базы данных и SQL
6. Документация и коммуникация

Типы уроков: `lecture` (Markdown), `test` (квиз), `exercise` (`sql` или `artifact`).

Seed идемпотентен — `npm run db:seed` можно повторять.
