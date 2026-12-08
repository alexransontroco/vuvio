/**
 * aiOpsSync.js — Client frontend pour le snapshot AI Ops
 *
 * - Lecture du snapshot Firestore via API authentifiée
 * - Cache localStorage avec TTL
 * - Fallback sur données statiques si API indisponible
 * - Détection de fraîcheur (stale > 24h)
 */

const CACHE_KEY = 'vuvio-aiops-snapshot-v1';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

export function isSnapshotStale(snapshot) {
  if (!snapshot?.syncedAt) return true;
  const age = Date.now() - new Date(snapshot.syncedAt).getTime();
  return age > 24 * 60 * 60 * 1000; // > 24h = stale
}

export function snapshotAge(snapshot) {
  if (!snapshot?.syncedAt) return null;
  const ms = Date.now() - new Date(snapshot.syncedAt).getTime();
  if (ms < 60_000) return 'à l\'instant';
  if (ms < 3600_000) return `il y a ${Math.floor(ms / 60_000)} min`;
  if (ms < 86_400_000) return `il y a ${Math.floor(ms / 3600_000)}h`;
  return `il y a ${Math.floor(ms / 86_400_000)}j`;
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { data, cachedAt } = JSON.parse(raw);
    if (!data || Date.now() - cachedAt > CACHE_TTL_MS) return null;
    return data;
  } catch { return null; }
}

function writeCache(data) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ data, cachedAt: Date.now() })); } catch {}
}

export function clearAiOpsCache() {
  try { localStorage.removeItem(CACHE_KEY); } catch {}
}

export async function fetchAiOpsSnapshot(user, { forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = readCache();
    if (cached) return { data: cached, source: 'cache' };
  }

  if (!user) return { data: null, source: 'unauthenticated' };

  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/admin/aiops/snapshot', {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
    });

    if (res.status === 404 || res.status === 204) return { data: null, source: 'empty' };
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw Object.assign(new Error(body.message || `HTTP ${res.status}`), { code: body.code || `http-${res.status}` });
    }

    const json = await res.json();
    if (!json?.syncedAt) return { data: null, source: 'empty' };

    const data = json;
    writeCache(data);
    return { data, source: 'remote' };
  } catch (error) {
    // Fallback sur cache expiré plutôt que rien
    const staleCache = (() => { try { const raw = localStorage.getItem(CACHE_KEY); return raw ? JSON.parse(raw).data : null; } catch { return null; } })();
    if (staleCache) return { data: staleCache, source: 'stale-cache', error };
    return { data: null, source: 'error', error };
  }
}

export async function copyTokenForSync(user) {
  if (!user) throw new Error('Non authentifié');
  const token = await user.getIdToken(true);
  await navigator.clipboard.writeText(token);
  return token;
}

export async function getSyncHistory(user) {
  if (!user) return { history: [] };
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/admin/aiops/history', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return { history: [] };
    return res.json();
  } catch { return { history: [] }; }
}
