const queueKey = 'vuvio-admin-v2-workspace-pending-v1';
const validKinds = new Set(['investor', 'contact', 'organization', 'roadmap', 'experiment', 'hypothesis', 'decision', 'knowledge', 'dossierChapter', 'strategyNote', 'objective', 'partnership', 'action']);
const readQueue = storage => { try { const value = JSON.parse(storage.getItem(queueKey)); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; } catch { return {}; } };
const writeQueue = (storage, queue) => storage.setItem(queueKey, JSON.stringify(queue));
const recordId = (kind, legacyId) => {
  if (!validKinds.has(kind) || typeof legacyId !== 'string' || !legacyId || legacyId.length > 200) throw new Error('Identifiant de registre invalide.');
  return `${kind}:${encodeURIComponent(legacyId)}`;
};

export const sharedWorkspaceEnabled = import.meta.env?.VITE_ADMIN_V2_SHARED_WORKSPACE === 'true';

export function createWorkspaceTransport(user, fetcher = fetch) {
  const request = async (path, options = {}) => {
    if (!user) throw new Error('Compte Firebase requis.');
    const response = await fetcher(`/api/admin/workspace/${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` }, cache: 'no-store' });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(body.message || `Workspace HTTP ${response.status}`), { code: body.code || `http-${response.status}`, details: body.details });
    return body;
  };
  return {
    get: id => request(`records/${encodeURIComponent(id)}`),
    list: (kind, cursor) => request(`records?kind=${encodeURIComponent(kind)}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`),
    history: (id, before) => request(`records/${encodeURIComponent(id)}/versions${before ? `?before=${before}` : ''}`),
    put: (id, body) => request(`records/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
  };
}

export function createWorkspaceSync({ storage, transport, enabled = sharedWorkspaceEnabled, isOnline = () => navigator.onLine, onState = () => {} }) {
  const pending = () => readQueue(storage);
  const save = async ({ kind, legacyId, data, expectedVersion = 0 }) => {
    const id = recordId(kind, legacyId);
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw new Error('Version attendue invalide.');
    const entry = { kind, legacyId, data, expectedVersion, savedLocallyAt: new Date().toISOString(), mutationId: crypto.randomUUID() };
    if (!enabled) { onState(id, 'local-only'); return { id, status: 'local-only', entry }; }
    writeQueue(storage, { ...pending(), [id]: entry });
    onState(id, 'unsaved');
    if (!isOnline()) { onState(id, 'offline'); return { id, status: 'offline', entry }; }
    onState(id, 'saving');
    try {
      const remote = await transport.put(id, { kind, legacyId, data, expectedVersion });
      const queue = pending();
      if (queue[id]?.mutationId === entry.mutationId) { delete queue[id]; writeQueue(storage, queue); onState(id, 'synced'); return { id, status: 'synced', remote }; }
      onState(id, 'unsaved');
      return { id, status: 'unsaved', remote };
    } catch (error) {
      if (pending()[id]?.mutationId !== entry.mutationId) { onState(id, 'unsaved'); return { id, status: 'unsaved', error, entry }; }
      const status = error.code === 'conflict' ? 'conflict' : 'error';
      onState(id, status);
      return { id, status, error, entry };
    }
  };
  const resume = async () => {
    if (!enabled) return { status: 'local-only', results: [] };
    if (!isOnline()) return { status: 'offline', results: [] };
    const results = [];
    for (const entry of Object.values(pending())) results.push(await save(entry));
    return { status: results.some(item => item.status === 'conflict') ? 'conflict' : results.some(item => item.status === 'error') ? 'error' : 'synced', results };
  };
  const resolveConflict = ({ kind, legacyId, data, remoteVersion }) => save({ kind, legacyId, data, expectedVersion: remoteVersion });
  const discardPending = (kind, legacyId) => {
    const id = recordId(kind, legacyId);
    const queue = pending();
    delete queue[id];
    writeQueue(storage, queue);
    onState(id, 'local-only');
  };
  return { pending, save, resume, resolveConflict, discardPending, recordId };
}
