#!/usr/bin/env node
/**
 * publish-progress.mjs — Publie un bilan d'avancement dans le registre de coordination
 *
 * À exécuter par Claude Code ou Codex :
 *   - En fin de tâche
 *   - Après un commit significatif
 *   - En cas de blocage
 *   - Avant un handoff
 *
 * Usage :
 *   node scripts/publish-progress.mjs [options]
 *
 * Options :
 *   --agent <claude-code|codex|claude-opus>   Agent (défaut: claude-code)
 *   --task <description>                       Description de la tâche en cours
 *   --status <active|blocked|completed>        Statut (défaut: active)
 *   --blockers <text>                          Blocages actuels
 *   --next <text>                              Prochaine action recommandée
 *   --sync                                     Déclencher sync vers Firestore après
 *   --worktree <path>                          Chemin du worktree (défaut: CWD)
 *
 * Registres mis à jour :
 *   ~/.vuvio-ai/sessions/<agent>-<timestamp>-<pid>.json
 *   ~/.vuvio/handoffs.json  (pour le collecteur AI Ops)
 *
 * Exemples :
 *   node scripts/publish-progress.mjs --task "F7 auth keychain" --status completed --next "Deploy Lot A"
 *   node scripts/publish-progress.mjs --status blocked --blockers "Firebase emulator not running" --sync
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ARGS = process.argv.slice(2);
const VUVIO_AI_DIR = join(homedir(), '.vuvio-ai');
const VUVIO_DIR = join(homedir(), '.vuvio');

function getArg(flag, defaultVal = null) {
  const idx = ARGS.indexOf(flag);
  return idx >= 0 && ARGS[idx + 1] ? ARGS[idx + 1] : defaultVal;
}

const AGENT = getArg('--agent', 'claude-code');
const TASK = getArg('--task');
const STATUS = getArg('--status', 'active');
const BLOCKERS = getArg('--blockers');
const NEXT_ACTION = getArg('--next');
const WORKTREE = getArg('--worktree', process.cwd());
const DO_SYNC = ARGS.includes('--sync');

// ── Git helpers ───────────────────────────────────────────────────────────────

function git(cmd, cwd = WORKTREE) {
  try { return execSync(`git ${cmd}`, { cwd, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], timeout: 5000 }).trim(); }
  catch { return null; }
}

function readGitState() {
  const branch = git('rev-parse --abbrev-ref HEAD') || 'unknown';
  const commit = git('rev-parse --short HEAD') || null;
  const commitMsg = git('log -1 --format=%s') || null;
  const statusRaw = git('status --porcelain') || '';
  const statusLines = statusRaw.split('\n').filter(Boolean);
  const ahead = (() => { const r = git('rev-list --count @{u}..HEAD 2>/dev/null') || git(`rev-list --count origin/${branch}..HEAD`); return parseInt(r, 10) || 0; })();

  return {
    branch,
    commit,
    commitMessage: commitMsg,
    uncommitted: statusLines.length,
    ahead,
    worktree: WORKTREE.replace(homedir(), '~'),
  };
}

// ── Build progress record ─────────────────────────────────────────────────────

function buildRecord(gitState) {
  const now = new Date().toISOString();
  const sessionId = `${AGENT}-${now.slice(0, 10).replace(/-/g, '')}-${process.pid}`;

  return {
    session_id: sessionId,
    tool: AGENT,
    started_at: now,
    pid: process.pid,
    user: process.env.USER || process.env.LOGNAME || 'unknown',
    worktree: gitState.worktree,
    branch: gitState.branch,
    commit: gitState.commit,
    commitMessage: gitState.commitMessage,
    domain: inferDomain(gitState.branch),
    task: TASK || `Working on ${gitState.branch}`,
    status: STATUS,
    ...(BLOCKERS && { blockers: BLOCKERS }),
    ...(NEXT_ACTION && { nextAction: NEXT_ACTION }),
    uncommitted: gitState.uncommitted,
    ahead: gitState.ahead,
    publishedAt: now,
  };
}

function inferDomain(branch) {
  if (!branch) return 'unknown';
  if (/admin-v2|admin/.test(branch)) return 'admin';
  if (/onboarding/.test(branch)) return 'onboarding';
  if (/creator/.test(branch)) return 'creators';
  if (/p0|fix\/p0|whep|hls/.test(branch)) return 'streaming';
  if (/discovery|lab|experimental/.test(branch)) return 'discovery';
  if (/mvp|stabiliz/.test(branch)) return 'mvp';
  if (branch === 'main') return 'production';
  if (branch === 'dev') return 'dev';
  return 'general';
}

// ── Atomic write helper ────────────────────────────────────────────────────────

function atomicWriteSync(path, content) {
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, content, 'utf8');
  execSync(`mv "${tmp}" "${path}"`);
}

// ── Persist ────────────────────────────────────────────────────────────────────

function persistToRegistry(record) {
  // 1. Write session JSON to ~/.vuvio-ai/sessions/
  const sessionsDir = join(VUVIO_AI_DIR, 'sessions');
  mkdirSync(sessionsDir, { recursive: true });
  const sessionFile = join(sessionsDir, `${record.session_id}.json`);
  atomicWriteSync(sessionFile, JSON.stringify(record, null, 2));
  console.log(`   ✓ Session : ${sessionFile.replace(homedir(), '~')}`);

  // 2. Append to ~/.vuvio-ai/REGISTRY.md (append-only, never modify)
  const registryPath = join(VUVIO_AI_DIR, 'REGISTRY.md');
  const entry = `- [${record.publishedAt}] ${record.tool} | ${record.branch} | ${record.commit || '?'} | ${record.task.slice(0, 80)} | ${record.status}${BLOCKERS ? ` | ⚠ ${BLOCKERS.slice(0, 60)}` : ''}${NEXT_ACTION ? ` | → ${NEXT_ACTION.slice(0, 60)}` : ''}\n`;
  writeFileSync(registryPath, entry, { flag: 'a' });
  console.log(`   ✓ Registry : ${registryPath.replace(homedir(), '~')}`);
}

function persistToHandoffs(record) {
  // Update ~/.vuvio/handoffs.json — read by the AI Ops collector
  mkdirSync(VUVIO_DIR, { recursive: true });
  const handoffsPath = join(VUVIO_DIR, 'handoffs.json');

  let handoffs = [];
  if (existsSync(handoffsPath)) {
    try { handoffs = JSON.parse(readFileSync(handoffsPath, 'utf8')); }
    catch { handoffs = []; }
  }

  // Keep last 20 handoffs per agent
  const thisAgent = handoffs.filter(h => h.agent === record.tool).slice(-19);
  const others = handoffs.filter(h => h.agent !== record.tool);

  const handoff = {
    agent: record.tool,
    branch: record.branch,
    commit: record.commit,
    task: record.task,
    status: record.status,
    ...(record.blockers && { blockers: record.blockers }),
    ...(record.nextAction && { nextAction: record.nextAction }),
    uncommitted: record.uncommitted,
    ahead: record.ahead,
    publishedAt: record.publishedAt,
    // Minimal resume prompt
    resumePrompt: buildResumePrompt(record),
  };

  atomicWriteSync(handoffsPath, JSON.stringify([...others, ...thisAgent, handoff], null, 2));
  console.log(`   ✓ Handoffs : ${handoffsPath.replace(homedir(), '~')}`);
}

function buildResumePrompt(record) {
  const lines = [
    `Branche : ${record.branch}`,
    `Worktree : ${record.worktree}`,
    `Dernier commit : ${record.commit} — ${record.commitMessage || '?'}`,
    `Statut : ${record.status}`,
    record.uncommitted ? `⚠ ${record.uncommitted} fichier(s) non commités` : null,
    record.ahead ? `📤 ${record.ahead} commit(s) non poussé(s)` : null,
    record.blockers ? `🚫 Blocage : ${record.blockers}` : null,
    record.nextAction ? `→ Prochaine action : ${record.nextAction}` : null,
  ].filter(Boolean);
  return lines.join('\n');
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`📋 Publication du bilan (${AGENT})`);

  const gitState = readGitState();
  console.log(`   Branche : ${gitState.branch} @ ${gitState.commit || '?'}`);
  if (gitState.uncommitted) console.log(`   ⚠ ${gitState.uncommitted} fichier(s) non commités`);
  if (gitState.ahead) console.log(`   📤 ${gitState.ahead} commit(s) non poussé(s)`);

  const record = buildRecord(gitState);

  console.log('\n1. Enregistrement dans le registre…');
  persistToRegistry(record);

  console.log('\n2. Mise à jour des handoffs AI Ops…');
  persistToHandoffs(record);

  if (DO_SYNC) {
    console.log('\n3. Déclenchement de la synchronisation Firestore…');
    const syncScript = join(__dirname, 'sync-ai-ops.mjs');
    if (existsSync(syncScript)) {
      try {
        execSync(`node "${syncScript}" --force`, { stdio: 'inherit', timeout: 30000 });
      } catch (err) {
        console.warn(`   ⚠️  Sync échouée : ${err.message}`);
      }
    } else {
      console.warn('   ⚠️  sync-ai-ops.mjs introuvable');
    }
  }

  console.log('\n✅ Bilan publié.');
  console.log(`   Session ID : ${record.session_id}`);
  if (record.nextAction) console.log(`   → ${record.nextAction}`);
  if (!DO_SYNC) console.log('\n   Tip: ajouter --sync pour synchroniser avec Firestore');
}

main().catch(err => { console.error('Erreur:', err.message); process.exit(1); });
