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

> PWA (установка и офлайн) требует HTTPS или `localhost`. По `http://192.168.x.x:3000` приложение работает, но service worker не регистрируется. Для доступа с телефона/iPad используйте Tailscale, Cloudflare Tunnel или другой HTTPS-туннель/прокси. Браузер на самом телефоне может открыть `http://localhost:3000` — это тоже безопасный контекст, поэтому при production-сборке PWA установится и без HTTPS.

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

## Запуск на Pixel 10 / Android 17: Linux development environment (AVF)

Это **не Termux**, а отдельная Debian-VM со своим ядром и сетью (Android Virtualization Framework, приложение `Terminal`). Сайт можно запустить прямо внутри неё и открыть браузером на том же телефоне.

| Вопрос | Ответ |
| --- | --- |
| Запустить внутри Linux development environment | Да |
| Открыть браузером на телефоне | Да: `http://localhost:3000` (нужно разрешить порт 3000 в Port control) |
| Открыть с iPad в том же Wi-Fi | Напрямую нет: VM в другой подсети, port-forward работает только «внутрь телефона». Нужен Tailscale / Cloudflare Tunnel |
| Установить как PWA на телефон | Да: `localhost` — безопасный контекст, но только после production-сборки (`npm run build`) |

### Быстрый запуск одной командой (рекомендуется)

Вставьте в терминал Android 17 **одну строку** — скрипт сам установит зависимости, Node.js 20 (если нужно), скачает/обновит репозиторий, создаст `.env`, применит схему БД, выполнит seed, соберёт production-версию и запустит сервер в `tmux`:

```bash
curl -fsSL https://raw.githubusercontent.com/DUPLETION/Site_BA-SA/main/setup-avf-linux.sh -o ~/setup-avf-linux.sh && chmod +x ~/setup-avf-linux.sh && ~/setup-avf-linux.sh
```

После этого для повторного запуска/обновления достаточно одной команды:

```bash
~/setup-avf-linux.sh
```

Полезные варианты:

```bash
~/setup-avf-linux.sh --tailscale   # установить/запустить Tailscale и показать его URL
~/setup-avf-linux.sh --rebuild     # принудительно пересобрать production-сборку
~/setup-avf-linux.sh --dir ~/site --port 3000
```

Скрипт идемпотентен: база `prisma/dev.db` и прогресс сохраняются, при повторном запуске обновляется код и перезапускается только сервер. Логи сервера: `tmux attach -t lms` (выйти — `Ctrl+B`, затем `D`). Остановить: `tmux kill-session -t lms`.

### 1. Готовим VM

В приложении **Terminal** → шестерёнка (Settings):

- **Advanced → Memory size**: 2048–3072 МБ. По умолчанию ~1 ГБ — этого мало для `next build`; после изменения VM перезапускается.
- **Advanced → Keep awake**: 1–2 часа, иначе Android усыпит VM при выключенном экране.
- **Port control**: разрешите порт `3000` (или подтвердите уведомление Android, когда сервер начнёт слушать). Порты `<1024` добавлять нельзя, 3000 — допустим.

### 2. Ставим зависимости

В Debian(Node.js и git **не предустановлены** — есть только `python3`, `curl`, `wget`):

```bash
sudo apt update
sudo apt install -y git nodejs npm tmux
node -v
```

Если версия младше 18.17, возьмите Node 20 напрямую:

```bash
curl -LO https://nodejs.org/dist/v20.20.2/node-v20.20.2-linux-arm64.tar.xz
tar -xf node-v20.20.2-linux-arm64.tar.xz
echo 'export PATH="$HOME/node-v20.20.2-linux-arm64/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

> Вставка длинных команд в AVF-терминал работает ненадёжно — клонируйте код из GitHub вместо копипасты.

### 3. Клонируем и запускаем

```bash
git clone https://github.com/DUPLETION/Site_BA-SA.git ~/site
cd ~/site
cp .env.example .env

npm install
npm run db:push
npm run db:seed

tmux new -s lms
npm run build
npm run start -- -H 0.0.0.0 -p 3000
```

`tmux` нужен, потому что Android может пересоздавать окно Terminal — сессия внутри tmux переживёт это. Отключиться: `Ctrl+B`, затем `D`; вернуться: `tmux attach -t lms`.

Prisma в Debian использует цель `native` (glibc). Добавленный в схему `linux-musl` нужен только для Termux и здесь не мешает.

### 4. Доступ

- На телефоне: `http://localhost:3000`.
- Если страница не открывается, проверьте **Settings → Port control** — порт `3000` должен быть включён.

### 5. Доступ с iPad

VM получает адрес из другой подсети (например, `192.168.0.2`, пока телефон в `192.168.1.x`), и `http://<IP-телефона>:3000` с iPad **не заработает**. Варианты:

**Tailscale внутри VM:**

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
tailscale ip
```

На iPad с приложением Tailscale открывайте `http://100.x.y.z:3000`. Для HTTPS и PWA: `tailscale serve --bg 3000`.

**Cloudflare quick tunnel** (HTTPS-ссылка для телефона и iPad):

```bash
curl -L -o cloudflared \
  https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64
chmod +x cloudflared
./cloudflared tunnel --url http://localhost:3000
```

### 6. Нюансы AVF

- Проект держите в `~` внутри VM: `/mnt/shared` (общая память телефона) во много раз медленнее для `npm install`.
- VM при резком выключении может повредиться — периодически копируйте `~/site/prisma/dev.db` в `/mnt/shared` (файл виден через приложение «Файлы»). База в `.gitignore`, в Git не попадает.
- `npm run db:seed` идемпотентен — повторяйте сколько угодно.
- PWA-кнопка «Установить» появится только в production-сборке; в dev service worker отключён.
- Оптимизацию батареи для приложения `Terminal` лучше отключить в настройках Android.

## Полезные команды

```bash
npm run db:studio   # просмотр SQLite
npm run sql:wasm    # скопировать sql-wasm.wasm вручную
npm run lint
```

## Структура курса

13 модулей, 39 уроков: основы BA/SA, требования, моделирование (BPMN/UML), API, базы данных и SQL, документация и коммуникация, стратегия и процессы, продуктовые кейсы, артефакты, тестирование, интеграции и архитектура, Agile и продуктовая аналитика, карьера и собеседование, итоговая аттестация.

Типы уроков: `lecture` (Markdown), `test` (квиз), `exercise` (`sql` или `artifact`).

Seed идемпотентен — `npm run db:seed` можно повторять.
