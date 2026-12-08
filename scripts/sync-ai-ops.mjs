#!/usr/bin/env node
/**
 * sync-ai-ops.mjs — Collecteur local d'état de développement Vuvio
 *
 * Lit l'état réel des worktrees git, filtre les données sensibles,
 * et envoie un snapshot à Firestore via l'API Admin V2 authentifiée.
 *
 * Usage:
 *   node scripts/sync-ai-ops.mjs [--dry-run] [--token /path/to/token-file] [--api-url https://...]
 *
 * Authentification:
 *   1. Argument --token <fichier>  (fichier contenant un ID token Firebase)
 *   2. ~/.vuvio/sync-token          (ID token copié depuis Admin V2)
 *   3. --dry-run                    (sortie JSON uniquement, pas d'envoi)
 *
 * Pour générer un token depuis Admin V2:
 *   Ouvrir /admin-v2 → UserChip → "Copier token sync" → enregistrer dans ~/.vuvio/sync-token
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = join(__dirname, '..');

// ── Config ────────────────────────────────────────────────────────────────────

const ARGS = process.argv.slice(2);
const DRY_RUN = ARGS.includes('--dry-run');
const TOKEN_ARG = ARGS[ARGS.indexOf('--token') + 1] || null;
const API_URL_ARG = ARGS[ARGS.indexOf('--api-url') + 1] || null;

const API_BASE = API_URL_ARG || 'https://api-h75tfywqzq-ew.a.run.app/api';
const DEFAULT_TOKEN_PATH = join(homedir(), '.vuvio', 'sync-token');
const SYNC_VERSION = '1.0.0';

// Worktrees actifs connus — ceux à surveiller en priorité
const KNOWN_ACTIVE_PATHS = new Set([
  join(homedir(), 'Desktop/vuvio'),
  join(homedir(), 'Desktop/vuvio-admin-v2'),
  join(homedir(), 'Desktop/vuvio-creator-pilots'),
  join(homedir(), 'Desktop/Vuvio-Lab'),
  join(homedir(), 'Desktop/vuvio-onboarding'),
  join(homedir(), 'Desktop/vuvio-mvp-stabilization'),
]);

// Branches/patterns indiquant un worktree encore actif
const ACTIVE_BRANCH_PATTERNS = [/^feat\//, /^fix\//, /^experimental/, /^main$/, /^dev$/];

// ── Helpers git ───────────────────────────────────────────────────────────────

function git(cmd, cwd = REPO_ROOT) {
  try {
    return execSync(`git ${cmd}`, { cwd, stdio: ['pipe', 'pipe', 'pipe'], encoding: 'utf8', timeout: 5000 }).trim();
  } catch {
    return null;
  }
}

function safeRead(path) {
  try { return readFileSync(path, 'utf8'); } catch { return null; }
}

// ── Collect worktrees ─────────────────────────────────────────────────────────

function collectWorktrees() {
  const raw = git('worktree list --porcelain');
  if (!raw) return [];

  const worktrees = [];
  let current = null;

  for (const line of raw.split('\n')) {
    if (line.startsWith('worktree ')) {
      if (current) worktrees.push(current);
      current = { path: line.slice(9), commit: null, branch: null };
    } else if (current && line.startsWith('HEAD ')) {
      current.commit = line.slice(5, 12);
    } else if (current && line.startsWith('branch refs/heads/')) {
      current.branch = line.slice(18);
    } else if (current && line === 'bare') {
      current.bare = true;
    }
  }
  if (current) worktrees.push(current);

  return worktrees
    .filter(wt => !wt.bare)
    .filter(wt => {
      const inKnown = KNOWN_ACTIVE_PATHS.has(wt.path);
      const inTmp = wt.path.startsWith('/private/tmp/') || wt.path.startsWith('/tmp/');
      const activeBranch = wt.branch && ACTIVE_BRANCH_PATTERNS.some(p => p.test(wt.branch));
      return inKnown || (!inTmp && activeBranch);
    });
}

function getWorktreeDetails(wt) {
  const { path, branch, commit } = wt;
  if (!existsSync(path)) return null;

  // Uncommitted changes (counts only, no content)
  const statusRaw = git('status --porcelain', path) || '';
  const statusLines = statusRaw.split('\n').filter(Boolean);
  const modified = statusLines.filter(l => l.match(/^.M/)).length;
  const added = statusLines.filter(l => l.match(/^\?\?/)).length;
  const deleted = statusLines.filter(l => l.match(/^.D/)).length;
  const staged = statusLines.filter(l => l.match(/^[MADRC]/)).length;

  // Divergence with origin
  let ahead = 0, behind = 0;
  if (branch) {
    const diverge = git(`rev-list --left-right --count origin/${branch}...HEAD`, path);
    if (diverge) {
      const parts = diverge.split('\t');
      behind = parseInt(parts[0], 10) || 0;
      ahead = parseInt(parts[1], 10) || 0;
    }
  }

  // Last 5 commits
  const logRaw = git('log --oneline -5 --no-merges', path) || '';
  const recentCommits = logRaw.split('\n').filter(Boolean).map(line => {
    const spaceIdx = line.indexOf(' ');
    return { hash: line.slice(0, spaceIdx), message: line.slice(spaceIdx + 1) };
  });

  // Last activity timestamp
  const lastCommitDate = git('log -1 --format=%cd --date=short', path) || null;

  // Package version
  const pkgJson = safeRead(join(path, 'package.json'));
  const version = pkgJson ? (JSON.parse(pkgJson).version || null) : null;

  // Last CHANGELOG entry (first 3 lines after first ##)
  const changelog = safeRead(join(path, 'CHANGELOG.md'));
  let lastChangelogEntry = null;
  if (changelog) {
    const match = changelog.match(/##[^\n]+\n([\s\S]*?)(?=\n##|\n$|$)/);
    if (match) lastChangelogEntry = match[0].slice(0, 300).trim();
  }

  return {
    path,
    branch: branch || 'unknown',
    commit: commit || null,
    uncommitted: { modified, added, deleted, staged, total: statusLines.length },
    divergence: { ahead, behind },
    recentCommits,
    lastActivity: lastCommitDate,
    version,
    lastChangelogEntry,
  };
}

// ── Chantiers (derived from worktrees + static metadata) ─────────────────────

const CHANTIER_META = {
  'feat/admin-v2-f7': { id: 'admin-v2', name: 'Admin V2 — Centre de pilotage', objective: 'Centre de pilotage unifié pour Vuvio', agent: 'Claude Code' },
  'feat/admin-v2-phase-c': { id: 'admin-v2', name: 'Admin V2 — Centre de pilotage', objective: 'Centre de pilotage unifié pour Vuvio', agent: 'Claude Code' },
  main: { id: 'main', name: 'Production', objective: 'Version stable en production', agent: null },
  'feat/creator-pilots': { id: 'creator-pilots', name: 'Creator Pilots', objective: 'Programme pilote créateurs avec tracking acquisition', agent: 'Claude Code' },
  'experimental': { id: 'lab', name: 'Vuvio Lab', objective: 'Prototypes expérimentaux', agent: 'Claude Code' },
  'feat/discovery-v1': { id: 'lab', name: 'Vuvio Lab', objective: 'Prototypes expérimentaux', agent: 'Claude Code' },
  'fix/mvp-stabilization-20261205': { id: 'mvp-stabilization', name: 'MVP Stabilization', objective: 'Corrections P0 avant lancement', agent: 'Claude Code' },
  'feat/onboarding-gear-ux': { id: 'onboarding', name: 'Onboarding V2', objective: 'Onboarding RPG V2', agent: 'Claude Code' },
};

function deriveChantiers(worktreeDetails) {
  return worktreeDetails
    .filter(Boolean)
    .map(wt => {
      const meta = CHANTIER_META[wt.branch] || { id: wt.branch, name: wt.branch, objective: null, agent: null };
      // Untracked files alone don't indicate active work (node_modules, build artifacts, etc.)
      const hasActiveWork = (wt.uncommitted.modified + wt.uncommitted.staged + wt.uncommitted.deleted) > 0;
      const status = hasActiveWork ? 'in-progress' : wt.divergence.ahead > 0 ? 'ready-to-push' : 'deployed';
      return {
        id: meta.id,
        name: meta.name,
        status,
        branch: wt.branch,
        worktree: wt.path.replace(homedir(), '~'),
        lastCommit: wt.commit,
        lastActivity: wt.lastActivity,
        agent: meta.agent,
        objective: meta.objective,
        uncommitted: wt.uncommitted.total,
        ahead: wt.divergence.ahead,
        behind: wt.divergence.behind,
        recentCommits: wt.recentCommits,
      };
    });
}

// ── Agents (semi-static, enriched with worktree data) ─────────────────────────

function collectAgents(chantiers) {
  const activeBranches = new Set(chantiers.map(c => c.branch));
  return [
    {
      id: 'claude-code', name: 'Claude Code', type: 'general',
      capabilities: ['Code', 'Architecture', 'Déploiement', 'Tests', 'Sécurité'],
      status: 'active',
      activeChantiers: chantiers.filter(c => c.agent === 'Claude Code').map(c => c.id),
      config: 'CLI + Desktop app + VS Code extension',
    },
    {
      id: 'vuvio-qa', name: 'vuvio-qa', type: 'specialized',
      capabilities: ['Audit qualité', 'Bug reports', 'Rapports priorisés'],
      status: 'available', activeChantiers: [], config: 'Agent disponible dans Claude Code',
    },
    {
      id: 'vuvio-product', name: 'vuvio-product', type: 'specialized',
      capabilities: ['Scope MVP', 'Vision produit', 'Évaluation features'],
      status: 'available', activeChantiers: [], config: 'Agent disponible dans Claude Code',
    },
    {
      id: 'vuvio-launch', name: 'vuvio-launch', type: 'specialized',
      capabilities: ['Outreach créateurs', 'Stratégie contenu', 'Launch sequencing'],
      status: 'available', activeChantiers: [], config: 'Agent disponible dans Claude Code',
    },
    {
      id: 'codex', name: 'OpenAI Codex', type: 'general',
      capabilities: ['Code', 'Tests', 'Refactoring'],
      status: git('branch --list "codex/*"') ? 'recent' : 'available',
      activeChantiers: [], config: 'Branches codex/* dans le dépôt',
    },
  ];
}

// ── Skills & MCP (semi-static) ─────────────────────────────────────────────────

function collectSkills() {
  const memPath = join(homedir(), '.claude/projects');
  const memExists = existsSync(memPath);
  return [
    { id: 'claude-mem', name: 'claude-mem:mcp-search', type: 'mcp', status: memExists ? 'active' : 'unknown', location: 'MCP server', lastVerified: new Date().toISOString().slice(0, 10) },
    { id: 'claude-docs', name: 'Claude Docs (claude.ai)', type: 'mcp', status: 'available', location: 'claude.ai', lastVerified: new Date().toISOString().slice(0, 10) },
    { id: 'skill-vuvio-qa', name: 'vuvio-qa', type: 'skill', status: 'active', location: 'Claude Code agents', lastVerified: new Date().toISOString().slice(0, 10) },
    { id: 'skill-vuvio-product', name: 'vuvio-product', type: 'skill', status: 'active', location: 'Claude Code agents', lastVerified: new Date().toISOString().slice(0, 10) },
    { id: 'skill-vuvio-launch', name: 'vuvio-launch', type: 'skill', status: 'active', location: 'Claude Code agents', lastVerified: new Date().toISOString().slice(0, 10) },
    { id: 'memory-files', name: 'Fichiers mémoire auto', type: 'config', status: memExists ? 'active' : 'unknown', location: '~/.claude/projects/*/memory/', lastVerified: new Date().toISOString().slice(0, 10) },
  ];
}

// ── Deployments (from git tags + main branch recent commits) ──────────────────

function collectDeployments() {
  const mainLog = git('log main --oneline -10 --no-merges') || '';
  return mainLog.split('\n').filter(Boolean).map(line => {
    const spaceIdx = line.indexOf(' ');
    return { hash: line.slice(0, spaceIdx), message: line.slice(spaceIdx + 1), branch: 'main' };
  });
}

// ── Handoffs from localStorage (not accessible in Node — read marker file) ────

function collectHandoffs() {
  const handoffFile = join(homedir(), '.vuvio', 'handoffs.json');
  if (!existsSync(handoffFile)) return [];
  try { return JSON.parse(readFileSync(handoffFile, 'utf8')); } catch { return []; }
}

// ── Build snapshot ─────────────────────────────────────────────────────────────

function buildSnapshot(currentVersion) {
  console.log('🔍 Collecte des worktrees…');
  const worktreeList = collectWorktrees();
  console.log(`   ${worktreeList.length} worktrees actifs détectés`);

  const worktreeDetails = worktreeList.map(wt => getWorktreeDetails(wt)).filter(Boolean);
  const chantiers = deriveChantiers(worktreeDetails);
  const agents = collectAgents(chantiers);
  const skills = collectSkills();
  const deployments = collectDeployments();
  const handoffs = collectHandoffs();

  return {
    syncedAt: new Date().toISOString(),
    syncedBy: `sync-ai-ops.mjs@${SYNC_VERSION}`,
    expectedVersion: currentVersion,
    worktrees: worktreeDetails.map(wt => ({
      path: wt.path.replace(homedir(), '~'),
      branch: wt.branch,
      commit: wt.commit,
      uncommitted: wt.uncommitted,
      divergence: wt.divergence,
      lastActivity: wt.lastActivity,
      version: wt.version,
    })),
    chantiers,
    agents,
    skills,
    deployments,
    handoffs,
    uncommitted: Object.fromEntries(
      worktreeDetails.map(wt => [wt.path.replace(homedir(), '~'), wt.uncommitted])
    ),
    divergences: Object.fromEntries(
      worktreeDetails.map(wt => [wt.path.replace(homedir(), '~'), wt.divergence])
    ),
  };
}

// ── Authentication ─────────────────────────────────────────────────────────────

const KEYCHAIN_SERVICE = 'vuvio-aiops-sync';
const KEYCHAIN_ACCOUNT = 'refresh-token';
// Web API key is public (Firebase project-level, not secret)
const FIREBASE_WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyB6ZKGEhE-FaHC3H1jQBQ1UZ7E4PQtYMVQ';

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

  // 2. Keychain refresh_token → exchange for ID token (autonomous, no expiry)
  const refreshToken = readRefreshTokenFromKeychain();
  if (refreshToken) {
    try {
      const idToken = await exchangeRefreshToken(refreshToken);
      if (idToken) { console.log('   🔑 Token obtenu depuis Keychain'); return idToken; }
    } catch (err) {
      console.warn(`   ⚠️  Échange Keychain échoué: ${err.message}`);
    }
  }

  // 3. Fallback: static ID token file (~/.vuvio/sync-token, expires in ~1h)
  if (existsSync(DEFAULT_TOKEN_PATH)) {
    const token = readFileSync(DEFAULT_TOKEN_PATH, 'utf8').trim();
    if (token && token.length > 100) { console.log('   🔑 Token lu depuis ~/.vuvio/sync-token (expire dans ~1h)'); return token; }
  }

  return null;
}

// ── Sync to API ───────────────────────────────────────────────────────────────

async function getCurrentVersion(token) {
  const res = await fetch(`${API_BASE}/admin/aiops/snapshot`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    if (res.status === 404) return 0;
    throw new Error(`GET snapshot failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.version ?? 0;
}

async function putSnapshot(token, snapshot) {
  const res = await fetch(`${API_BASE}/admin/aiops/snapshot`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(snapshot),
  });
  if (!res.ok) throw new Error(`PUT snapshot failed: ${res.status} ${await res.text()}`);
  return res.json();
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🚀 Vuvio AI Ops Sync v' + SYNC_VERSION);

  const token = await readToken();

  if (DRY_RUN || !token) {
    if (!token && !DRY_RUN) {
      console.warn('\n⚠️  Aucun token d\'authentification trouvé.');
      console.warn(`   Créer ~/.vuvio/sync-token avec un ID token Firebase depuis Admin V2.`);
      console.warn(`   Utiliser --dry-run pour afficher le snapshot sans l'envoyer.\n`);
    }
    const snapshot = buildSnapshot(0);
    const output = JSON.stringify(snapshot, null, 2);
    console.log('\n📋 Snapshot (dry-run):\n');
    console.log(output);

    // Écrire dans ~/.vuvio/last-snapshot.json pour usage futur
    const dir = join(homedir(), '.vuvio');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'last-snapshot.json'), output);
    console.log(`\n✅ Snapshot enregistré dans ~/.vuvio/last-snapshot.json`);
    return;
  }

  try {
    console.log('🔑 Token présent, connexion à l\'API…');
    const currentVersion = await getCurrentVersion(token);
    console.log(`   Version actuelle : ${currentVersion}`);

    const snapshot = buildSnapshot(currentVersion);
    console.log('\n📤 Envoi du snapshot…');
    const result = await putSnapshot(token, snapshot);
    console.log(`✅ Snapshot synchronisé — version ${result.version} — ${result.syncedAt}`);

    // Écrire un fichier local de confirmation
    const dir = join(homedir(), '.vuvio');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'last-sync.json'), JSON.stringify({ version: result.version, syncedAt: result.syncedAt, success: true }, null, 2));
  } catch (err) {
    console.error('❌ Erreur lors de la synchronisation:', err.message);
    process.exit(1);
  }
}

main();
