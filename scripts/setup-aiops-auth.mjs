#!/usr/bin/env node
/**
 * setup-aiops-auth.mjs — Configure l'authentification autonome du collecteur AI Ops
 *
 * Flux en 3 étapes :
 *   1. Lit un ID token court-terme depuis ~/.vuvio/sync-token (copié depuis Admin V2)
 *   2. Échange via la Cloud Function pour un custom token Firebase
 *   3. Échange le custom token pour un refresh_token (via Firebase Auth REST API)
 *   4. Stocke le refresh_token dans macOS Keychain
 *
 * Après cette étape, le collecteur peut s'authentifier sans intervention humaine.
 * Le refresh_token ne s'expire pas automatiquement (révocable depuis Firebase Console).
 *
 * Usage:
 *   node scripts/setup-aiops-auth.mjs [--api-url https://...] [--web-api-key APIKEY]
 *
 * Prérequis:
 *   ~/.vuvio/sync-token doit contenir un ID token valide (depuis Admin V2 → UserChip → Copier token sync)
 */

import { readFileSync, existsSync, unlinkSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { execSync } from 'child_process';

const ARGS = process.argv.slice(2);
const API_BASE = ARGS[ARGS.indexOf('--api-url') + 1] || process.env.VUVIO_API_URL || 'https://api-4clo52m3sq-ew.a.run.app/api';
// Web API key is public — in the browser bundle, not a secret
const WEB_API_KEY = ARGS[ARGS.indexOf('--web-api-key') + 1] || process.env.FIREBASE_WEB_API_KEY || 'AIzaSyB1gUWasdRkPBKA8xFIoBTtBcRJ4-nFn7w';

const TOKEN_PATH = join(homedir(), '.vuvio', 'sync-token');
const KEYCHAIN_SERVICE = 'vuvio-aiops-sync';
const KEYCHAIN_ACCOUNT = 'refresh-token';

function readIdToken() {
  if (!existsSync(TOKEN_PATH)) {
    console.error('❌ ~/.vuvio/sync-token introuvable.');
    console.error('   Ouvrir Admin V2 → UserChip → "Copier token sync" → enregistrer dans ~/.vuvio/sync-token');
    process.exit(1);
  }
  const token = readFileSync(TOKEN_PATH, 'utf8').trim();
  if (!token || token.length < 100) {
    console.error('❌ Token dans ~/.vuvio/sync-token invalide ou trop court.');
    process.exit(1);
  }
  return token;
}

async function getCustomToken(idToken) {
  const res = await fetch(`${API_BASE}/admin/aiops/sync-auth`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Erreur sync-auth (${res.status}): ${body}`);
  }
  const { customToken } = await res.json();
  if (!customToken) throw new Error('Pas de customToken dans la réponse');
  return customToken;
}

async function exchangeCustomTokenForRefreshToken(customToken) {
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${WEB_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Erreur signInWithCustomToken (${res.status}): ${body?.error?.message || JSON.stringify(body)}`);
  }
  const data = await res.json();
  if (!data.refreshToken) throw new Error('Pas de refreshToken dans la réponse');
  return { refreshToken: data.refreshToken, idToken: data.idToken };
}

function storeInKeychain(refreshToken) {
  // Delete existing entry first (ignore errors)
  try {
    execSync(`security delete-generic-password -s "${KEYCHAIN_SERVICE}" -a "${KEYCHAIN_ACCOUNT}" 2>/dev/null`, { stdio: 'pipe' });
  } catch { /* ok if not exists */ }
  execSync(`security add-generic-password -s "${KEYCHAIN_SERVICE}" -a "${KEYCHAIN_ACCOUNT}" -w "${refreshToken}"`, { stdio: 'inherit' });
}

async function main() {
  console.log('🔑 Configuration de l\'authentification autonome AI Ops\n');

  console.log('1. Lecture du token depuis ~/.vuvio/sync-token…');
  const idToken = readIdToken();
  console.log('   ✓ Token lu\n');

  console.log('2. Obtention d\'un custom token depuis la Cloud Function…');
  let customToken;
  try {
    customToken = await getCustomToken(idToken);
    console.log('   ✓ Custom token obtenu\n');
  } catch (err) {
    console.error(`   ❌ ${err.message}`);
    console.error('   Vérifier que le token n\'est pas expiré (< 1h) et que vous êtes PRIMARY_ADMIN.');
    process.exit(1);
  }

  console.log('3. Échange du custom token contre un refresh_token…');
  if (!WEB_API_KEY.startsWith('AIzaSy')) {
    console.error('   ❌ Firebase Web API Key invalide.');
    console.error('   Passer --web-api-key AIzaSy... ou définir FIREBASE_WEB_API_KEY');
    process.exit(1);
  }
  let refreshToken;
  try {
    const result = await exchangeCustomTokenForRefreshToken(customToken);
    refreshToken = result.refreshToken;
    console.log('   ✓ refresh_token obtenu\n');
  } catch (err) {
    console.error(`   ❌ ${err.message}`);
    process.exit(1);
  }

  console.log('4. Stockage dans macOS Keychain…');
  try {
    storeInKeychain(refreshToken);
    console.log(`   ✓ Stocké sous service="${KEYCHAIN_SERVICE}" account="${KEYCHAIN_ACCOUNT}"\n`);
  } catch (err) {
    console.error(`   ❌ Erreur Keychain: ${err.message}`);
    console.error('   Essayer : security add-generic-password -s vuvio-aiops-sync -a refresh-token -w "REFRESH_TOKEN"');
    process.exit(1);
  }

  // Supprimer le fichier token temporaire (ne doit pas rester sur disque)
  try {
    if (existsSync(TOKEN_PATH)) {
      unlinkSync(TOKEN_PATH);
      console.log('   ✓ ~/.vuvio/sync-token supprimé (token temporaire nettoyé)\n');
    }
  } catch { /* non-bloquant */ }

  console.log('✅ Authentification autonome configurée.\n');
  console.log('   Tester avec : node scripts/sync-ai-ops.mjs --dry-run');
  console.log('   Synchroniser : node scripts/sync-ai-ops.mjs');
}

main().catch(err => { console.error('Erreur inattendue:', err); process.exit(1); });
