#!/usr/bin/env node
/**
 * seed-dossier-firestore.mjs — Seed Master Dossier content into Firestore workspace
 *
 * Reads scripts/dossier-seed-data.json and PUTs each chapter + meta record
 * to the authenticated Cloud Function transport (adminWorkspaceRecords collection).
 *
 * Usage:
 *   node scripts/seed-dossier-firestore.mjs
 *   node scripts/seed-dossier-firestore.mjs --dry-run
 *   node scripts/seed-dossier-firestore.mjs --emulator
 *   node scripts/seed-dossier-firestore.mjs --token /path/to/token-file
 *
 * Authentication (same as sync-ai-ops.mjs):
 *   1. macOS Keychain — service: vuvio-aiops-sync, account: refresh-token
 *   2. ~/.vuvio/sync-token (static ID token, expires ~1h)
 *   3. --token <file> argument
 *
 * To generate a token: Admin V2 → UserChip → "Copier token sync" → save to ~/.vuvio/sync-token
 */

import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ── Config ────────────────────────────────────────────────────────────────────

const ARGS = process.argv.slice(2);
const DRY_RUN = ARGS.includes('--dry-run');
const USE_EMULATOR = ARGS.includes('--emulator');
const _tokenIdx = ARGS.indexOf('--token');
const TOKEN_ARG = _tokenIdx >= 0 ? ARGS[_tokenIdx + 1] : null;

const PROD_API_BASE = 'https://api-4clo52m3sq-ew.a.run.app/api';
const EMULATOR_API_BASE = 'http://localhost:5001/vuvio-bf328/europe-west1/api';
const API_BASE = USE_EMULATOR ? EMULATOR_API_BASE : PROD_API_BASE;

const DEFAULT_TOKEN_PATH = join(homedir(), '.vuvio', 'sync-token');
const KEYCHAIN_SERVICE = 'vuvio-aiops-sync';
const KEYCHAIN_ACCOUNT = 'refresh-token';
const FIREBASE_WEB_API_KEY = 'AIzaSyB1gUWasdRkPBKA8xFIoBTtBcRJ4-nFn7w';

const SEED_FILE = join(__dirname, 'dossier-seed-data.json');
const KIND = 'dossierChapter';

// ── Authentication ─────────────────────────────────────────────────────────────

function readRefreshTokenFromKeychain() {
  try {
    const result = execSync(
      `security find-generic-password -s "${KEYCHAIN_SERVICE}" -a "${KEYCHAIN_ACCOUNT}" -w 2>/dev/null`,
      { stdio: ['pipe', 'pipe', 'pipe'], encoding: 'utf8' },
    ).trim();
    return result || null;
  } catch { return null; }
}

async function exchangeRefreshToken(refreshToken) {
  const url = `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_WEB_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Token refresh failed (${res.status}): ${body?.error?.message || JSON.stringify(body)}`);
  }
  const data = await res.json();
  return data.id_token || data.access_token || null;
}

async function readToken() {
  // 1. Explicit --token file argument
  if (TOKEN_ARG && existsSync(TOKEN_ARG)) {
    const token = readFileSync(TOKEN_ARG, 'utf8').trim();
    if (token && token.length > 100) return token;
  }

  // 2. Keychain refresh_token → exchange for ID token
  const refreshToken = readRefreshTokenFromKeychain();
  if (refreshToken) {
    try {
      const idToken = await exchangeRefreshToken(refreshToken);
      if (idToken) {
        console.log('   🔑 Token obtenu depuis Keychain');
        return idToken;
      }
    } catch (err) {
      console.warn(`   ⚠️  Échange Keychain échoué: ${err.message}`);
    }
  }

  // 3. Fallback: static ID token file
  if (existsSync(DEFAULT_TOKEN_PATH)) {
    const token = readFileSync(DEFAULT_TOKEN_PATH, 'utf8').trim();
    if (token && token.length > 100) {
      console.log('   🔑 Token lu depuis ~/.vuvio/sync-token (expire dans ~1h)');
      return token;
    }
  }

  return null;
}

// ── API transport ─────────────────────────────────────────────────────────────

async function putRecord(token, legacyId, data) {
  const url = `${API_BASE}/admin/workspace/records/${KIND}:${encodeURIComponent(legacyId)}`;
  if (DRY_RUN) {
    console.log(`  [dry-run] PUT ${url}`);
    console.log(`           data keys: ${Object.keys(data).join(', ')}`);
    return { ok: true, dry: true };
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      kind: KIND,
      legacyId,
      data,
      expectedVersion: 0,
    }),
  });

  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }

  if (!res.ok && res.status !== 409) {
    // 409 = already exists, still count as ok for idempotent seeding
    throw new Error(`PUT ${legacyId} failed (${res.status}): ${text.slice(0, 200)}`);
  }

  return json;
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 Vuvio Master Dossier — Seed Firestore');
  console.log(`   Mode: ${DRY_RUN ? 'DRY-RUN' : USE_EMULATOR ? 'EMULATOR' : 'PRODUCTION'}`);
  console.log(`   API:  ${API_BASE}`);
  console.log('');

  // Load seed data
  if (!existsSync(SEED_FILE)) {
    console.error(`❌ Seed file not found: ${SEED_FILE}`);
    console.error('   Run this script from the project root.');
    process.exit(1);
  }

  const data = JSON.parse(readFileSync(SEED_FILE, 'utf8'));
  console.log(`📄 Seed data loaded — version ${data.version}, exported ${data.exportedAt}`);

  const chapterIds = Object.keys(data.chapters || {});
  const metaIds = Object.keys(data.meta || {});
  const totalRecords = chapterIds.length + metaIds.length;
  console.log(`   Chapters: ${chapterIds.length} · Meta: ${metaIds.length} · Total: ${totalRecords}\n`);

  // Auth
  const token = await readToken();
  if (!token && !DRY_RUN) {
    console.error('❌ No authentication token found.');
    console.error('');
    console.error('Options:');
    console.error('  1. Add a macOS Keychain entry:');
    console.error('       security add-generic-password -s vuvio-aiops-sync -a refresh-token -w "<your-refresh-token>"');
    console.error('  2. Save a Firebase ID token (from Admin V2 → UserChip → Copy sync token):');
    console.error('       echo "<token>" > ~/.vuvio/sync-token');
    console.error('  3. Use --token /path/to/token-file');
    console.error('  4. Use --dry-run to preview without sending');
    process.exit(1);
  }

  let success = 0;
  let skipped = 0;
  let errors = 0;

  // Seed chapters
  console.log('📚 Seeding chapters…');
  for (const id of chapterIds) {
    const chapterData = data.chapters[id];
    try {
      const result = await putRecord(token, id, chapterData);
      if (result?.skipped || result?.status === 'exists') {
        process.stdout.write(`  ⏭  ${id} (already exists)\n`);
        skipped++;
      } else {
        process.stdout.write(`  ✅ ${id}\n`);
        success++;
      }
    } catch (err) {
      process.stdout.write(`  ❌ ${id}: ${err.message}\n`);
      errors++;
    }
  }

  // Seed meta
  console.log('\n📊 Seeding meta records…');
  for (const id of metaIds) {
    const metaData = data.meta[id];
    try {
      const result = await putRecord(token, id, metaData);
      if (result?.skipped || result?.status === 'exists') {
        process.stdout.write(`  ⏭  ${id} (already exists)\n`);
        skipped++;
      } else {
        process.stdout.write(`  ✅ ${id}\n`);
        success++;
      }
    } catch (err) {
      process.stdout.write(`  ❌ ${id}: ${err.message}\n`);
      errors++;
    }
  }

  console.log('');
  console.log(`━━━ Résultat ━━━`);
  console.log(`  ✅ Seeded:  ${success}`);
  console.log(`  ⏭  Skipped: ${skipped}`);
  console.log(`  ❌ Errors:  ${errors}`);
  console.log(`  Total:     ${success + skipped + errors} / ${totalRecords}`);

  if (errors > 0) {
    console.error('\n⚠️  Some records failed. Check the Cloud Function logs.');
    process.exit(1);
  }

  if (DRY_RUN) {
    console.log('\n✅ Dry-run complete — no records were written.');
  } else {
    console.log('\n✅ Seed complete. The Master Dossier content is now in Firestore.');
    console.log('   Open Admin V2 → Master Dossier to verify.');
  }
}

main().catch(err => {
  console.error('❌ Fatal error:', err.message);
  process.exit(1);
});
