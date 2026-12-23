#!/usr/bin/env bash
set -euo pipefail

ROOT="/Users/alexandreranson/Desktop/vuvio-admin-v2"
DATA_ROOT="$HOME/.local/share/vuvio-c008/data"

source "$HOME/.nvm/nvm.sh"
nvm use --silent >/dev/null

mkdir -p "$DATA_ROOT/logs"
chmod 700 "$DATA_ROOT" "$DATA_ROOT/logs"

if ! curl -ksf --max-time 2 https://127.0.0.1:5191/ >/dev/null 2>&1; then
  nohup node "$ROOT/admin-v2-vite-server.mjs" >> "$DATA_ROOT/logs/vite-5191.log" 2>&1 < /dev/null &
  vite_ready=false
  for _ in {1..30}; do
    if curl -ksf --max-time 2 https://127.0.0.1:5191/ >/dev/null 2>&1; then
      vite_ready=true
      break
    fi
    sleep 1
  done
  if [[ "$vite_ready" != true ]]; then
    echo "Vite HTTPS did not become ready; see $DATA_ROOT/logs/vite-5191.log" >&2
    exit 1
  fi
fi

exec "$ROOT/scripts/c008-emulator.sh" start
