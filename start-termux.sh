#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -f .env ]; then
  cat > .env <<'EOF'
DATABASE_URL="file:./dev.db"
AUTH_SECRET="dev-secret-change-me"
SINGLE_USER_MODE="true"
EOF
  echo "Created .env with default single-user settings."
fi

if [ ! -d node_modules ]; then
  npm install
fi

npm run db:push
npm run db:seed

echo "Building production bundle (required for PWA)..."
npm run build

IP="$(ip -4 a 2>/dev/null | grep -o 'inet [0-9.]*' | grep -v '127.0.0.1' | head -n1 | cut -d' ' -f2 || true)"
echo "Local:  http://127.0.0.1:3000"
if [ -n "$IP" ]; then
  echo "LAN:    http://$IP:3000"
fi

termux-wake-lock 2>/dev/null || true
npm run start -- -H 0.0.0.0
