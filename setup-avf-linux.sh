#!/usr/bin/env bash
# One-command installer/launcher for BA/SA LMS inside Android 17's
# Linux development environment (AVF Debian VM, app "Terminal").
#
# Usage:
#   ./setup-avf-linux.sh                 # install/update, build, start in tmux
#   ./setup-avf-linux.sh --tailscale     # same + install/start Tailscale
#   ./setup-avf-linux.sh --rebuild       # force production rebuild
#   ./setup-avf-linux.sh --dir ~/site --port 3000
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/DUPLETION/Site_BA-SA.git}"
BRANCH="${BRANCH:-main}"
APP_DIR="${APP_DIR:-$HOME/site}"
PORT="${PORT:-3000}"
SESSION="${SESSION:-lms}"
NODE_VERSION="${NODE_VERSION:-20.20.2}"
INSTALL_TAILSCALE=0
REBUILD=0

usage() {
  cat <<'EOF'
Usage: setup-avf-linux.sh [options]

Options:
  --dir PATH        App directory (default: ~/site)
  --port PORT       HTTP port (default: 3000)
  --branch NAME     Git branch (default: main)
  --tailscale       Install/start Tailscale and print its URL
  --rebuild         Force npm run build even if the commit did not change
  -h, --help        Show this help

After startup:
  tmux attach -t lms        # view server logs / keep session alive
  Ctrl+B, then D            # detach from tmux
  tmux kill-session -t lms  # stop the server
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dir) APP_DIR="$2"; shift 2 ;;
    --port) PORT="$2"; shift 2 ;;
    --branch) BRANCH="$2"; shift 2 ;;
    --tailscale) INSTALL_TAILSCALE=1; shift ;;
    --rebuild) REBUILD=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

log() { printf '\n=== %s ===\n' "$*"; }

if [[ "$(id -u)" -eq 0 ]]; then
  SUDO=""
else
  SUDO="sudo"
fi

log "1/7 System packages"
$SUDO apt-get update -y
$SUDO apt-get install -y --no-install-recommends \
  git curl ca-certificates xz-utils tmux procps

log "2/7 Node.js"
need_node=1
if command -v node >/dev/null 2>&1; then
  major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  if [[ "$major" -ge 20 ]]; then
    need_node=0
  fi
fi

if [[ "$need_node" -eq 1 ]]; then
  case "$(uname -m)" in
    aarch64|arm64) NODE_ARCH="arm64" ;;
    x86_64|amd64) NODE_ARCH="x64" ;;
    armv7l) NODE_ARCH="armv7l" ;;
    *) echo "Unsupported CPU architecture: $(uname -m)" >&2; exit 1 ;;
  esac

  NODE_DIR="$HOME/.local/node-v${NODE_VERSION}-linux-${NODE_ARCH}"
  if [[ ! -x "$NODE_DIR/bin/node" ]]; then
    log "Downloading Node.js ${NODE_VERSION} (${NODE_ARCH})"
    mkdir -p "$HOME/.local"
    TARBALL="$HOME/.local/node-v${NODE_VERSION}-linux-${NODE_ARCH}.tar.xz"
    curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-${NODE_ARCH}.tar.xz" -o "$TARBALL"
    tar -xJf "$TARBALL" -C "$HOME/.local"
    rm -f "$TARBALL"
  fi

  export PATH="$NODE_DIR/bin:$PATH"
  if ! grep -q "$NODE_DIR/bin" "$HOME/.bashrc" 2>/dev/null; then
    printf 'export PATH="%s/bin:$PATH"\n' "$NODE_DIR" >> "$HOME/.bashrc"
  fi
fi
echo "Node: $(node -v), npm: $(npm -v)"

log "3/7 Repository"
if [[ -d "$APP_DIR/.git" ]]; then
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" checkout "$BRANCH"
  git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
elif [[ -e "$APP_DIR" && -n "$(ls -A "$APP_DIR" 2>/dev/null || true)" ]]; then
  echo "Directory $APP_DIR exists and is not a git repository." >&2
  echo "Remove it or pass another --dir path." >&2
  exit 1
else
  log "Cloning $REPO_URL into $APP_DIR"
  mkdir -p "$(dirname "$APP_DIR")"
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

cd "$APP_DIR"

log "4/7 Environment and dependencies"
if [[ ! -f .env ]]; then
  if [[ -f .env.example ]]; then
    cp .env.example .env
  else
    cat > .env <<'EOF'
DATABASE_URL="file:./dev.db"
AUTH_SECRET="change-me-to-a-random-string"
SINGLE_USER_MODE="true"
COOKIE_SECURE="false"
EOF
  fi
  grep -q '^SINGLE_USER_MODE=' .env || echo 'SINGLE_USER_MODE="true"' >> .env
  grep -q '^COOKIE_SECURE=' .env || echo 'COOKIE_SECURE="false"' >> .env
  echo "Created .env (single-user mode, HTTP cookies allowed)."
fi

npm install --no-audit --no-fund

log "5/7 Database"
npm run db:push
npm run db:seed

log "6/7 Production build"
CURRENT_STATE="$(git rev-parse HEAD)-$(git status --porcelain | sha256sum | cut -c1-8)"
BUILD_STATE_FILE=".next/lms-build-state"
NEED_BUILD=0
if [[ "$REBUILD" -eq 1 || ! -f .next/BUILD_ID || ! -f "$BUILD_STATE_FILE" ]]; then
  NEED_BUILD=1
elif [[ "$(cat "$BUILD_STATE_FILE" 2>/dev/null || true)" != "$CURRENT_STATE" ]]; then
  NEED_BUILD=1
fi

if [[ "$NEED_BUILD" -eq 1 ]]; then
  npm run build
  mkdir -p .next
  echo "$CURRENT_STATE" > "$BUILD_STATE_FILE"
else
  echo "Production build is up to date for $CURRENT_STATE"
fi

log "7/7 Restarting server in tmux session '$SESSION'"
tmux kill-session -t "$SESSION" 2>/dev/null || true
pkill -f "next-server" 2>/dev/null || true
pkill -f "next start" 2>/dev/null || true
sleep 1

RUNNER="$APP_DIR/.next/lms-run.sh"
mkdir -p "$APP_DIR/.next"
cat > "$RUNNER" <<EOF
#!/usr/bin/env bash
set -euo pipefail
export PATH="$PATH"
cd "$APP_DIR"
exec npm run start -- -H 0.0.0.0 -p $PORT
EOF
chmod +x "$RUNNER"

tmux new-session -d -s "$SESSION" "$RUNNER"

if [[ "$INSTALL_TAILSCALE" -eq 1 ]]; then
  log "Tailscale"
  if ! command -v tailscale >/dev/null 2>&1; then
    curl -fsSL https://tailscale.com/install.sh | sh
  fi
  $SUDO tailscale up || echo "Tailscale needs manual login: run 'sudo tailscale up' and open the URL."
fi

echo "Waiting for LMS on port $PORT..."
for _ in $(seq 1 30); do
  if curl -fsS --max-time 2 "http://127.0.0.1:$PORT/" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo
echo "=============================================="
if curl -fsS --max-time 3 "http://127.0.0.1:$PORT/" >/dev/null 2>&1; then
  echo "LMS is running"
else
  echo "LMS is starting (check logs: tmux attach -t $SESSION)"
fi
echo "Local:    http://localhost:$PORT"
LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}' || true)"
if [[ -n "$LAN_IP" ]]; then
  echo "LAN/VM:   http://$LAN_IP:$PORT"
fi
if command -v tailscale >/dev/null 2>&1; then
  TS_IP="$(tailscale ip -4 2>/dev/null | head -n1 || true)"
  if [[ -n "$TS_IP" ]]; then
    echo "Tailscale: http://$TS_IP:$PORT"
  fi
fi
echo "Logs:     tmux attach -t $SESSION  (detach: Ctrl+B, then D)"
echo "Stop:     tmux kill-session -t $SESSION"
echo "Note:     allow port $PORT in Terminal app -> Settings -> Port control"
echo "=============================================="
