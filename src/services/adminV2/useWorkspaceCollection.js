import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { createWorkspaceSync, createWorkspaceTransport, sharedWorkspaceEnabled } from './sharedWorkspace.js';

export function useWorkspaceCollection(kind) {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [status, setStatus] = useState(sharedWorkspaceEnabled ? 'not-checked' : 'local-only');
  const [itemStates, setItemStates] = useState({});
  const [conflicts, setConflicts] = useState({});
  const [error, setError] = useState('');
  const [history, setHistory] = useState({});
  useEffect(() => { setRecords([]); setConflicts({}); setStatus(sharedWorkspaceEnabled ? 'not-checked' : 'local-only'); setError(''); }, [kind]);
  const transport = useMemo(() => createWorkspaceTransport(user), [user]);
  const sync = useMemo(() => createWorkspaceSync({ storage: localStorage, transport, onState: (id, value) => setItemStates(current => ({ ...current, [id]: value })) }), [transport]);
  const load = useCallback(async () => {
    if (!sharedWorkspaceEnabled) return;
    setStatus('loading'); setError('');
    try {
      const all = [];
      let cursor;
      do {
        const page = await transport.list(kind, cursor);
        all.push(...page.records);
        cursor = page.nextCursor;
      } while (cursor && all.length < 1000);
      setRecords(all);
      setStatus(cursor ? 'partial' : 'ready');
    } catch (cause) { setStatus('error'); setError(cause.message || 'Lecture partagée impossible.'); }
  }, [kind, transport]);
  const publish = useCallback(async (legacyId, data) => {
    const id = sync.recordId(kind, legacyId);
    const expectedVersion = records.find(item => item.id === id)?.version || 0;
    const result = await sync.save({ kind, legacyId, data, expectedVersion });
    if (result.status === 'synced') setRecords(current => [result.remote, ...current.filter(item => item.id !== id)]);
    if (result.status === 'conflict') {
      setError('Conflit de version : votre brouillon local est conservé. Comparez les versions avant toute résolution.');
      try { const remote = await transport.get(id); setConflicts(current => ({ ...current, [id]: remote })); }
      catch { setError('Conflit de version : brouillon conservé, mais lecture de la version distante impossible.'); }
    }
    if (result.status === 'error') setError(result.error?.message || 'Échec de synchronisation ; brouillon local conservé.');
    return result;
  }, [kind, records, sync, transport]);
  const resolve = useCallback(async (legacyId, data) => {
    const id = sync.recordId(kind, legacyId);
    const remote = conflicts[id];
    if (!remote) return { id, status: 'conflict', error: new Error('Version distante non chargée.') };
    const result = await sync.resolveConflict({ kind, legacyId, data, remoteVersion: remote.version });
    if (result.status === 'synced') {
      setRecords(current => [result.remote, ...current.filter(item => item.id !== id)]);
      setConflicts(current => { const next = { ...current }; delete next[id]; return next; });
      setError('');
    }
    if (result.status === 'conflict') {
      try { const latest = await transport.get(id); setConflicts(current => ({ ...current, [id]: latest })); }
      catch { setError('Nouveau conflit ; version distante indisponible.'); }
    }
    return result;
  }, [kind, sync, conflicts, transport]);
  const keepRemote = useCallback(legacyId => {
    const id = sync.recordId(kind, legacyId);
    const remote = conflicts[id];
    if (!remote) return;
    sync.discardPending(kind, legacyId);
    setRecords(current => [remote, ...current.filter(item => item.id !== id)]);
    setConflicts(current => { const next = { ...current }; delete next[id]; return next; });
    setError('La version distante est conservée ; votre brouillon local reste sur cet appareil.');
  }, [kind, sync, conflicts]);
  const markUnsaved = useCallback(legacyId => setItemStates(current => ({ ...current, [sync.recordId(kind, legacyId)]: sharedWorkspaceEnabled ? 'unsaved' : 'local-only' })), [kind, sync]);
  const loadHistory = useCallback(async legacyId => {
    const id = sync.recordId(kind, legacyId);
    try { const result = await transport.history(id); setHistory(current => ({ ...current, [id]: result })); return result; }
    catch (cause) { setError(cause.message || 'Historique partagé indisponible.'); return null; }
  }, [kind, sync, transport]);
  useEffect(() => {
    if (!sharedWorkspaceEnabled) return;
    const reconnect = () => sync.resume().then(result => { if (result.status === 'synced') load(); });
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [sync, load]);
  return { enabled: sharedWorkspaceEnabled, records, status, itemStates, conflicts, history, error, load, loadHistory, publish, resolve, keepRemote, markUnsaved, pending: sync.pending };
}
