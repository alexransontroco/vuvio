#!/bin/bash
# install-ai-ops-sync.sh — Installe la synchronisation AI Ops automatique
#
# Usage: bash scripts/install-ai-ops-sync.sh [--interval 900]
#
# Installe un launchd agent qui lance sync-ai-ops.mjs toutes les 15 minutes.
# Compatible macOS Catalina (10.15) et versions ultérieures.
#
# Prérequis :
#   1. Keychain configuré via scripts/setup-aiops-auth.mjs (auth autonome, recommandé)
#      OU ~/.vuvio/sync-token (ID token manuel, expire dans ~1h)
#   2. launchd ne charge pas les profils shell (.zshrc, .nvm) — node doit
#      être résolu via le chemin NVM absolu ou /usr/local/bin/node.
#
# NE PAS ACTIVER sans autorisation explicite de l'utilisateur.

set -e

INTERVAL=${1:-900}  # 15 minutes par défaut
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Résolution robuste de node pour launchd (ne charge pas .zshrc / .nvm)
# Priorité : NVM absolu > homebrew > /usr/local/bin > fallback
NVM_NODE=""
if [ -d "$HOME/.nvm/versions/node" ]; then
  # Prend la version la plus récente installée
  NVM_NODE=$(ls -t "$HOME/.nvm/versions/node" | head -1)
fi

if [ -n "$NVM_NODE" ] && [ -f "$HOME/.nvm/versions/node/$NVM_NODE/bin/node" ]; then
  NODE_PATH="$HOME/.nvm/versions/node/$NVM_NODE/bin/node"
elif [ -f "/opt/homebrew/bin/node" ]; then
  NODE_PATH="/opt/homebrew/bin/node"
elif [ -f "/usr/local/bin/node" ]; then
  NODE_PATH="/usr/local/bin/node"
else
  NODE_PATH="$(command -v node 2>/dev/null || echo '/usr/local/bin/node')"
fi
PLIST_LABEL="app.vuvio.ai-ops-sync"
PLIST_PATH="$HOME/Library/LaunchAgents/${PLIST_LABEL}.plist"
LOG_DIR="$HOME/.vuvio/logs"

echo "🚀 Installation Vuvio AI Ops Sync"
echo "   Repo: $REPO_DIR"
echo "   Node: $NODE_PATH"
echo "   Interval: ${INTERVAL}s"
echo ""

# Vérification préalable — Keychain OU token fichier requis
KEYCHAIN_OK=$(security find-generic-password -s "vuvio-aiops-sync" -a "refresh-token" -w 2>/dev/null | wc -c | tr -d ' ')
FILE_OK=$([ -f "$HOME/.vuvio/sync-token" ] && wc -c < "$HOME/.vuvio/sync-token" | tr -d ' ' || echo 0)

if [ "$KEYCHAIN_OK" -lt 50 ] && [ "$FILE_OK" -lt 100 ]; then
  echo "⚠️  Aucune authentification configurée."
  echo "   Option A (recommandée, autonome) :"
  echo "     1. Admin V2 → UserChip → Copier token sync → pbpaste > ~/.vuvio/sync-token"
  echo "     2. node scripts/setup-aiops-auth.mjs --web-api-key AIzaSy..."
  echo "   Option B (manuelle, expire en ~1h) :"
  echo "     Admin V2 → UserChip → Copier token sync → pbpaste > ~/.vuvio/sync-token"
  echo ""
  echo "   Installation interrompue."
  exit 1
fi

if [ "$KEYCHAIN_OK" -ge 50 ]; then
  echo "   ✓ Keychain configuré (auth autonome)"
else
  echo "   ⚠️  Token fichier uniquement — expire dans ~1h (configurer Keychain pour la prod)"
fi

mkdir -p "$LOG_DIR"

# Désinstaller si déjà présent
if launchctl list | grep -q "$PLIST_LABEL" 2>/dev/null; then
  echo "🔄 Désinstallation de la version existante…"
  launchctl unload "$PLIST_PATH" 2>/dev/null || true
fi

# Créer le plist
cat > "$PLIST_PATH" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PLIST_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${NODE_PATH}</string>
    <string>${REPO_DIR}/scripts/sync-ai-ops.mjs</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${REPO_DIR}</string>
  <key>StartInterval</key>
  <integer>${INTERVAL}</integer>
  <key>RunAtLoad</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${LOG_DIR}/ai-ops-sync.log</string>
  <key>StandardErrorPath</key>
  <string>${LOG_DIR}/ai-ops-sync-error.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>HOME</key>
    <string>${HOME}</string>
    <key>PATH</key>
    <string>/usr/local/bin:/usr/bin:/bin:/opt/homebrew/bin</string>
  </dict>
  <key>ThrottleInterval</key>
  <integer>60</integer>
</dict>
</plist>
PLIST

echo "✅ Plist créé : $PLIST_PATH"
echo ""
echo "⚠️  Pour activer : launchctl load $PLIST_PATH"
echo "   Pour vérifier : launchctl list | grep vuvio"
echo "   Pour stopper  : launchctl unload $PLIST_PATH"
echo "   Logs          : tail -f $LOG_DIR/ai-ops-sync.log"
echo ""
echo "   Auth autonome (recommandée) : node scripts/setup-aiops-auth.mjs --web-api-key AIzaSy..."
echo "   Auth manuelle (expire ~1h)  : Admin V2 → UserChip → Copier token sync → pbpaste > ~/.vuvio/sync-token"
echo ""
echo "   Activation NON effectuée — autorisation requise."
