#!/bin/bash
# install-ai-ops-sync.sh — Synchronisation AI Ops autonome (macOS Catalina+)
#
# Usage:
#   bash scripts/install-ai-ops-sync.sh             # Crée le plist (non activé)
#   bash scripts/install-ai-ops-sync.sh --uninstall # Désinstalle
#   bash scripts/install-ai-ops-sync.sh --manual    # Lance une sync manuelle
#
# Options:
#   --interval N   Intervalle en secondes (défaut : 900 = 15 min)
#   --no-auth-check  Ignorer la vérification d'authentification
#
# Prérequis :
#   - Keychain configuré : node scripts/setup-aiops-auth.mjs
#   - OU ~/.vuvio/sync-token (expire ~1h, déconseillé pour usage permanent)
#
# NE PAS ACTIVER (launchctl load) sans autorisation explicite.

set -euo pipefail

# ── Paramètres ────────────────────────────────────────────────────────────────

INTERVAL=900
UNINSTALL=false
MANUAL=false
SKIP_AUTH_CHECK=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --uninstall)     UNINSTALL=true ;;
    --manual)        MANUAL=true ;;
    --no-auth-check) SKIP_AUTH_CHECK=true ;;
    --interval)      shift; INTERVAL="${1:-900}" ;;
    --interval=*)    INTERVAL="${1#--interval=}" ;;
  esac
  shift
done

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLIST_LABEL="app.vuvio.ai-ops-sync"
PLIST_PATH="$HOME/Library/LaunchAgents/${PLIST_LABEL}.plist"
WRAPPER_SCRIPT="$HOME/.vuvio/sync-wrapper.sh"
LOG_DIR="$HOME/.vuvio/logs"
LOG_FILE="$LOG_DIR/ai-ops-sync.log"
LOG_MAX_BYTES=1048576  # 1 MB

# ── Résolution de node pour launchd (ne charge pas .zshrc / .nvm) ─────────────

# launchd démarre avec un environnement minimal — PATH=/usr/bin:/bin uniquement.
# NVM n'est pas disponible. On résout le chemin absolu ici (au moment de l'install).

NODE_PATH=""

# 1. Chemin NVM via l'alias default (le plus fiable)
NVM_DEFAULT_FILE="$HOME/.nvm/alias/default"
if [ -f "$NVM_DEFAULT_FILE" ]; then
  NVM_DEFAULT=$(cat "$NVM_DEFAULT_FILE" | tr -d ' \n')
  # Résoudre les alias chaînés (ex: "lts/iron" → "v20.x.x")
  for _ in 1 2 3; do
    ALIAS_FILE="$HOME/.nvm/alias/$NVM_DEFAULT"
    if [ -f "$ALIAS_FILE" ]; then
      NVM_DEFAULT=$(cat "$ALIAS_FILE" | tr -d ' \n')
    else
      break
    fi
  done
  # Chercher le chemin concret (avec ou sans préfixe v)
  for VCANDIDATE in "$HOME/.nvm/versions/node/$NVM_DEFAULT/bin/node" "$HOME/.nvm/versions/node/v$NVM_DEFAULT/bin/node"; do
    if [ -f "$VCANDIDATE" ]; then
      NODE_PATH="$VCANDIDATE"
      break
    fi
  done
fi

# 2. Fallback : version la plus récente installée
if [ -z "$NODE_PATH" ] && [ -d "$HOME/.nvm/versions/node" ]; then
  LATEST_NVM=$(ls -1t "$HOME/.nvm/versions/node" 2>/dev/null | head -1)
  if [ -n "$LATEST_NVM" ] && [ -f "$HOME/.nvm/versions/node/$LATEST_NVM/bin/node" ]; then
    NODE_PATH="$HOME/.nvm/versions/node/$LATEST_NVM/bin/node"
  fi
fi

# 3. Homebrew
[ -z "$NODE_PATH" ] && [ -f "/opt/homebrew/bin/node" ] && NODE_PATH="/opt/homebrew/bin/node"
[ -z "$NODE_PATH" ] && [ -f "/usr/local/bin/node" ] && NODE_PATH="/usr/local/bin/node"
[ -z "$NODE_PATH" ] && NODE_PATH="$(command -v node 2>/dev/null || echo '')"

if [ -z "$NODE_PATH" ]; then
  echo "❌ Impossible de localiser node. Installer Node.js via nvm ou homebrew."
  exit 1
fi

# NVM bin dir (pour que le script fils puisse appeler git/etc.)
NVM_BIN_DIR="$(dirname "$NODE_PATH")"

# ── Désinstallation ───────────────────────────────────────────────────────────

if [ "$UNINSTALL" = true ]; then
  echo "🗑  Désinstallation de $PLIST_LABEL…"
  if launchctl list "$PLIST_LABEL" &>/dev/null; then
    launchctl unload "$PLIST_PATH" 2>/dev/null || true
    echo "   ✓ Service déchargé"
  fi
  [ -f "$PLIST_PATH" ] && rm -f "$PLIST_PATH" && echo "   ✓ Plist supprimé"
  [ -f "$WRAPPER_SCRIPT" ] && rm -f "$WRAPPER_SCRIPT" && echo "   ✓ Wrapper supprimé"
  echo "✅ Désinstallation terminée."
  echo "   Logs conservés : $LOG_DIR"
  exit 0
fi

# ── Sync manuelle ─────────────────────────────────────────────────────────────

if [ "$MANUAL" = true ]; then
  echo "▶  Synchronisation manuelle…"
  exec "$NODE_PATH" "$REPO_DIR/scripts/sync-ai-ops.mjs" --force
fi

# ── Vérification d'authentification ──────────────────────────────────────────

if [ "$SKIP_AUTH_CHECK" = false ]; then
  KEYCHAIN_LEN=$(security find-generic-password -s "vuvio-aiops-sync" -a "refresh-token" -w 2>/dev/null | wc -c | tr -d ' ')
  FILE_LEN=$([ -f "$HOME/.vuvio/sync-token" ] && wc -c < "$HOME/.vuvio/sync-token" | tr -d ' ' || echo 0)

  if [ "$KEYCHAIN_LEN" -ge 50 ]; then
    AUTH_MODE="keychain"
    echo "   ✓ Keychain configuré (auth autonome, recommandé)"
  elif [ "$FILE_LEN" -ge 100 ]; then
    AUTH_MODE="file"
    echo "   ⚠️  Token fichier uniquement — expire dans ~1h"
    echo "      Pour configurer l'auth Keychain : node scripts/setup-aiops-auth.mjs"
  else
    echo "⚠️  Aucune authentification configurée."
    echo ""
    echo "   OPTION A — Auth autonome (recommandée) :"
    echo "   1. Admin V2 → UserChip → Copier token sync"
    echo "   2. pbpaste > ~/.vuvio/sync-token"
    echo "   3. node scripts/setup-aiops-auth.mjs"
    echo ""
    echo "   OPTION B — Token manuel (expire en ~1h) :"
    echo "   Admin V2 → UserChip → Copier token sync → pbpaste > ~/.vuvio/sync-token"
    echo ""
    echo "   Relancer après configuration."
    exit 1
  fi
fi

# ── Copie du script dans ~/.vuvio/ (macOS TCC : launchd n'a pas accès à ~/Desktop/) ──

SYNC_SCRIPT_SRC="$REPO_DIR/scripts/sync-ai-ops.mjs"
SYNC_SCRIPT_LOCAL="$HOME/.vuvio/sync-ai-ops.mjs"
mkdir -p "$HOME/.vuvio"
cp "$SYNC_SCRIPT_SRC" "$SYNC_SCRIPT_LOCAL"

# ── Création du wrapper script ────────────────────────────────────────────────
# Le wrapper gère la rotation des logs avant chaque sync.

mkdir -p "$LOG_DIR"

cat > "$WRAPPER_SCRIPT" << WRAPPER
#!/bin/bash
# Généré par install-ai-ops-sync.sh — NE PAS MODIFIER MANUELLEMENT

LOG_FILE="$LOG_FILE"
LOG_MAX=$LOG_MAX_BYTES
NODE_PATH="$NODE_PATH"
REPO_DIR="$REPO_DIR"

# Rotation des logs (> 1 MB → archive + nouveau fichier)
if [ -f "\$LOG_FILE" ]; then
  SIZE=\$(wc -c < "\$LOG_FILE" 2>/dev/null || echo 0)
  if [ "\$SIZE" -gt "\$LOG_MAX" ]; then
    mv "\$LOG_FILE" "\${LOG_FILE%.log}-\$(date +%Y%m%d-%H%M%S).log" 2>/dev/null || true
    # Garder seulement les 2 dernières archives
    ls -1t "\${LOG_FILE%.log}"-*.log 2>/dev/null | tail -n +3 | xargs rm -f 2>/dev/null || true
  fi
fi

# Vérification réseau rapide (évite les timeouts sur les syncs sans réseau)
if ! curl -s --max-time 3 --head https://securetoken.googleapis.com > /dev/null 2>&1; then
  echo "[\$(date '+%Y-%m-%d %H:%M:%S')] Pas de réseau — sync ignorée"
  exit 0
fi

echo "[\$(date '+%Y-%m-%d %H:%M:%S')] Démarrage sync v${SYNC_VERSION:-1.1.0}"
exec "\$NODE_PATH" "\$HOME/.vuvio/sync-ai-ops.mjs"
WRAPPER

chmod +x "$WRAPPER_SCRIPT"

# ── Création du plist launchd ─────────────────────────────────────────────────

mkdir -p "$HOME/Library/LaunchAgents"

# Déscharger si déjà chargé
if launchctl list "$PLIST_LABEL" &>/dev/null; then
  launchctl unload "$PLIST_PATH" 2>/dev/null || true
fi

cat > "$PLIST_PATH" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PLIST_LABEL}</string>

  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${WRAPPER_SCRIPT}</string>
  </array>

  <key>WorkingDirectory</key>
  <string>${REPO_DIR}</string>

  <!-- Intervalle régulier : toutes les ${INTERVAL}s -->
  <key>StartInterval</key>
  <integer>${INTERVAL}</integer>

  <!-- Lancer au chargement (reprise après redémarrage) -->
  <key>RunAtLoad</key>
  <true/>

  <!-- Logs fusionnés dans le même fichier (wrapper gère la rotation) -->
  <key>StandardOutPath</key>
  <string>${LOG_FILE}</string>
  <key>StandardErrorPath</key>
  <string>${LOG_FILE}</string>

  <!-- Priorité basse : processus arrière-plan, pas d'impact sur perf UI -->
  <key>ProcessType</key>
  <string>Background</string>

  <!-- I/O basse priorité sur Catalina+ -->
  <key>LowPriorityBackgroundIO</key>
  <true/>

  <!-- Minimum 60s entre deux exécutions (garde-fou anti-boucle) -->
  <key>ThrottleInterval</key>
  <integer>60</integer>

  <!-- Environnement minimal — tous les chemins sont absolus -->
  <key>EnvironmentVariables</key>
  <dict>
    <key>HOME</key>
    <string>${HOME}</string>
    <key>PATH</key>
    <string>${NVM_BIN_DIR}:/usr/local/bin:/usr/bin:/bin:/opt/homebrew/bin</string>
    <key>VUVIO_API_URL</key>
    <string>https://api-4clo52m3sq-ew.a.run.app/api</string>
    <key>VUVIO_REPO_ROOT</key>
    <string>${REPO_DIR}</string>
  </dict>

  <!-- Ne pas relancer en cas d'erreur -->
  <key>KeepAlive</key>
  <false/>
</dict>
</plist>
PLIST

echo ""
echo "✅ Installation terminée"
echo "   Node     : $NODE_PATH"
echo "   Intervalle : ${INTERVAL}s (~$(( INTERVAL / 60 )) min)"
echo "   Plist    : $PLIST_PATH"
echo "   Wrapper  : $WRAPPER_SCRIPT"
echo "   Logs     : $LOG_FILE"
echo ""
echo "▶  Pour activer :"
echo "   launchctl load $PLIST_PATH"
echo ""
echo "▶  Commandes utiles :"
echo "   launchctl list | grep vuvio              # Vérifier que le service tourne"
echo "   launchctl unload $PLIST_PATH  # Arrêter le service"
echo "   bash scripts/install-ai-ops-sync.sh --manual  # Sync immédiate"
echo "   bash scripts/install-ai-ops-sync.sh --uninstall  # Désinstaller"
echo "   tail -f $LOG_FILE        # Suivre les logs"
echo ""
echo "⚠️  Activation NON effectuée — autorisation requise."
echo "   Auth : ${AUTH_MODE:-configurée}"
