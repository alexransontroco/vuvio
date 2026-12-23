#!/usr/bin/env bash
set -euo pipefail

ROOT="/Users/alexandreranson/Desktop/vuvio-admin-v2"
NODE_BIN="$HOME/.nvm/versions/node/v22.23.3/bin"
JAVA_HOME="$HOME/.local/share/vuvio-c008/jdk/jdk-25.0.5.1+2/Contents/Home"
DATA_ROOT="$HOME/.local/share/vuvio-c008/data"
RUNTIME_TMP="$HOME/.local/share/vuvio-c008/runtime-tmp"
CURRENT_DATA="$DATA_ROOT/current"
PROJECT_ID="demo-vuvio-local"
CLI_VERSION="16.0.1"

if [[ ! -x "$NODE_BIN/node" || ! -x "$JAVA_HOME/bin/java" ]]; then
  echo "Node 22 or the C008-local JDK 25 is missing." >&2
  exit 1
fi

export JAVA_HOME
export PATH="$JAVA_HOME/bin:$NODE_BIN:$PATH"
mkdir -p "$DATA_ROOT/backups"
chmod 700 "$DATA_ROOT" "$DATA_ROOT/backups"
mkdir -p "$DATA_ROOT/gcloud-empty"
chmod 700 "$DATA_ROOT/gcloud-empty"
mkdir -p "$RUNTIME_TMP"
chmod 700 "$RUNTIME_TMP"
unset GOOGLE_APPLICATION_CREDENTIALS
export CLOUDSDK_CONFIG="$DATA_ROOT/gcloud-empty"
export GCLOUD_PROJECT="$PROJECT_ID"
export GOOGLE_CLOUD_PROJECT="$PROJECT_ID"
export GCE_METADATA_HOST="127.0.0.1:1"
export FUNCTIONS_DISCOVERY_TIMEOUT="60"

firebase_cli() {
  npx --yes "firebase-tools@$CLI_VERSION" "$@"
}

require_backup() {
  local backup_path="$1"
  [[ -f "$backup_path/firebase-export-metadata.json" ]] || {
    echo "No Firebase export manifest at $backup_path" >&2
    exit 1
  }
  node -e 'const fs=require("node:fs");const p=process.argv[1];const m=JSON.parse(fs.readFileSync(p,"utf8"));if(!m.firestore||!m.auth||!m.storage){console.error("The export must contain Firestore, Auth, and Storage.");process.exit(1)}' "$backup_path/firebase-export-metadata.json"
  node -e 'const fs=require("node:fs");const p=process.argv[1];if(!fs.existsSync(p)){console.error("Missing C008 project marker; refusing to import an unverified export.");process.exit(1)}const m=JSON.parse(fs.readFileSync(p,"utf8"));if(m.projectId!=="demo-vuvio-local"||m.format!==1){console.error("Export is not a verified C008 local backup.");process.exit(1)}' "$backup_path/c008-local.json"
}

mark_backup() {
  local backup_path="$1"
  node -e 'const fs=require("node:fs");fs.writeFileSync(process.argv[1],JSON.stringify({projectId:"demo-vuvio-local",format:1,createdAt:new Date().toISOString()},null,2)+"\n",{mode:0o600})' "$backup_path/c008-local.json"
}

select_import_path() {
  local import_path="$CURRENT_DATA"
  local newest_backup=""
  local current_valid=false
  local backup_valid=false
  if [[ -d "$DATA_ROOT/backups" ]]; then
    newest_backup="$(find "$DATA_ROOT/backups" -mindepth 1 -maxdepth 1 -type d -name 'recipe-*' -print | sort | tail -n 1)"
  fi
  if [[ -n "$newest_backup" && -f "$newest_backup/firebase-export-metadata.json" ]]; then
    require_backup "$newest_backup"
    backup_valid=true
  fi
  if [[ -f "$CURRENT_DATA/firebase-export-metadata.json" && -f "$CURRENT_DATA/c008-local.json" ]] \
    && node -e 'const fs=require("node:fs"),p=process.argv[1];const m=JSON.parse(fs.readFileSync(p+"/firebase-export-metadata.json"));const c=JSON.parse(fs.readFileSync(p+"/c008-local.json"));if(c.projectId!=="demo-vuvio-local"||c.format!==1||!m.auth||!m.firestore||!m.storage)process.exit(1)' "$CURRENT_DATA"; then
    current_valid=true
  fi
  if [[ "$current_valid" == true && "$backup_valid" == true ]]; then
    local current_created backup_created
    current_created="$(node -e 'const fs=require("node:fs"),p=process.argv[1];try{process.stdout.write(String(Date.parse(JSON.parse(fs.readFileSync(p+"/c008-local.json")).createdAt)||0))}catch{process.stdout.write("0")}' "$CURRENT_DATA")"
    backup_created="$(node -e 'const fs=require("node:fs"),p=process.argv[1];try{process.stdout.write(String(Date.parse(JSON.parse(fs.readFileSync(p+"/c008-local.json")).createdAt)||0))}catch{process.stdout.write("0")}' "$newest_backup")"
    if [[ "$current_created" -lt "$backup_created" ]]; then import_path="$newest_backup"; fi
  elif [[ "$current_valid" != true && "$backup_valid" == true ]]; then
    import_path="$newest_backup"
  elif [[ "$current_valid" != true ]]; then
    echo "No valid persistent C008 export is available." >&2
    exit 1
  fi
  printf '%s\n' "$import_path"
}

run_and_persist() {
  local exit_code=0
  firebase_cli emulators:start "$@" || exit_code=$?
  if [[ -f "$CURRENT_DATA/firebase-export-metadata.json" ]]; then
    if node -e 'const fs=require("node:fs"),p=process.argv[1];const m=JSON.parse(fs.readFileSync(p));if(!m.auth||!m.firestore||!m.storage)process.exit(1)' "$CURRENT_DATA/firebase-export-metadata.json"; then
      mark_backup "$CURRENT_DATA"
      require_backup "$CURRENT_DATA"
      chmod -R u+rwX,go-rwx "$CURRENT_DATA"
    fi
  fi
  return "$exit_code"
}

case "${1:-}" in
  start)
    export TMPDIR="$RUNTIME_TMP"
    import_path="$(select_import_path)"
    if [[ -f "$import_path/firebase-export-metadata.json" ]]; then
      require_backup "$import_path"
      run_and_persist \
        --config "$ROOT/firebase.c008.json" \
        --project "$PROJECT_ID" \
        --only auth,firestore,functions,storage,pubsub \
        "--import=$import_path" \
        "--export-on-exit=$CURRENT_DATA"
    else
      run_and_persist \
        --config "$ROOT/firebase.c008.json" \
        --project "$PROJECT_ID" \
        --only auth,firestore,functions,storage,pubsub \
        "--export-on-exit=$CURRENT_DATA"
    fi
    ;;
  backup)
    export TMPDIR="$RUNTIME_TMP"
    backup_path="$DATA_ROOT/backups/recipe-$(date +%Y%m%d-%H%M%S)"
    firebase_cli emulators:export \
      --only auth,firestore,storage \
      "$backup_path" \
      --project "$PROJECT_ID"
    mark_backup "$backup_path"
    require_backup "$backup_path"
    chmod -R u+rwX,go-rwx "$backup_path"
    echo "Verified C008 backup: $backup_path"
    ;;
  restore)
    backup_path="${2:-}"
    if [[ -z "$backup_path" ]]; then
      echo "Usage: $0 restore /path/to/verified-export" >&2
      exit 2
    fi
    require_backup "$backup_path"
    export TMPDIR="$RUNTIME_TMP"
    run_and_persist \
      --config "$ROOT/firebase.c008.json" \
      --project "$PROJECT_ID" \
      --only auth,firestore,functions,storage,pubsub \
      "--import=$backup_path" \
      "--export-on-exit=$CURRENT_DATA"
    ;;
  *)
    echo "Usage: $0 start | backup | restore /path/to/verified-export" >&2
    exit 2
    ;;
esac
