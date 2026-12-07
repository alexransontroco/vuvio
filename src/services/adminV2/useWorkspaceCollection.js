import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { createWorkspaceSync, createWorkspaceTransport, sharedWorkspaceEnabled } from './sharedWorkspace.js';

export function useWorkspaceCollection(kind) {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [status, setStatus] = useState(sharedWorkspaceEnabled ? 'not-checked' : 'local-only');
  const [itemStates, setItemStates] = useState({});
  const [error, setError] = useState('');
  useEffect(() => { setRecords([]); setStatus(sharedWorkspaceEnabled ? 'not-checked' : 'local-only'); setError(''); }, [kind]);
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
    if (result.status === 'conflict') setError('Conflit de version : votre brouillon local est conservé. Rechargez la fiche partagée avant de résoudre le conflit.');
    if (result.status === 'error') setError(result.error?.message || 'Échec de synchronisation ; brouillon local conservé.');
    return result;
  }, [kind, records, sync]);
  const markUnsaved = useCallback(legacyId => setItemStates(current => ({ ...current, [sync.recordId(kind, legacyId)]: sharedWorkspaceEnabled ? 'unsaved' : 'local-only' })), [kind, sync]);
  useEffect(() => {
    if (!sharedWorkspaceEnabled) return;
    const reconnect = () => sync.resume().then(result => { if (result.status === 'synced') load(); });
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [sync, load]);
  return { enabled: sharedWorkspaceEnabled, records, status, itemStates, error, load, publish, markUnsaved, pending: sync.pending };
}
