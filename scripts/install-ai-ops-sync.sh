#!/bin/bash
# install-ai-ops-sync.sh — Installe la synchronisation AI Ops automatique
#
# Usage: bash scripts/install-ai-ops-sync.sh [--interval 900]
#
# Installe un launchd agent qui lance sync-ai-ops.mjs toutes les 15 minutes.
# Compatible macOS Catalina (10.15) et versions ultérieures.
#
# Prérequis :
#   1. node doit être dans /usr/local/bin/node ou PATH
#   2. ~/.vuvio/sync-token doit contenir un ID token Firebase valide
#      → Obtenir via Admin V2 : UserChip → "Copier token sync"
#      → Enregistrer : pbpaste > ~/.vuvio/sync-token
#
# NE PAS ACTIVER sans autorisation explicite de l'utilisateur.

set -e

INTERVAL=${1:-900}  # 15 minutes par défaut
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NODE_PATH="$(command -v node || echo '/usr/local/bin/node')"
PLIST_LABEL="app.vuvio.ai-ops-sync"
PLIST_PATH="$HOME/Library/LaunchAgents/${PLIST_LABEL}.plist"
LOG_DIR="$HOME/.vuvio/logs"

echo "🚀 Installation Vuvio AI Ops Sync"
echo "   Repo: $REPO_DIR"
echo "   Node: $NODE_PATH"
echo "   Interval: ${INTERVAL}s"
echo ""

# Vérification préalable
if [ ! -f "$HOME/.vuvio/sync-token" ]; then
  echo "⚠️  Aucun token sync trouvé dans ~/.vuvio/sync-token"
  echo "   1. Ouvrir Admin V2 → UserChip → Copier token sync"
  echo "   2. Enregistrer : pbpaste > ~/.vuvio/sync-token"
  echo ""
  echo "   Installation interrompue. Relancer après avoir créé le token."
  exit 1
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
echo "   IMPORTANT : Le token expire dans ~1h. Pour renouveler :"
echo "   Admin V2 → UserChip → Copier token sync → pbpaste > ~/.vuvio/sync-token"
echo ""
echo "   Activation NON effectuée — autorisation requise."
