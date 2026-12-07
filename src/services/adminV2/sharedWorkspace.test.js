import { describe, expect, it } from 'vitest';
import { createWorkspaceSync } from './sharedWorkspace.js';

const memoryStorage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
};

describe('shared workspace synchronization', () => {
  it('does not queue a local draft for a future automatic upload while sharing is disabled', async () => {
    const storage = memoryStorage();
    const sync = createWorkspaceSync({ storage, transport: { put: () => { throw new Error('should not call'); } }, enabled: false });
    const result = await sync.save({ kind: 'roadmap', legacyId: 'A01', data: { status: 'En cours' } });
    expect(result.status).toBe('local-only');
    expect(sync.pending()).toEqual({});
  });

  it('preserves edits on conflict and does not overwrite the remote version', async () => {
    const storage = memoryStorage();
    const calls = [];
    const sync = createWorkspaceSync({ storage, transport: { put: async (id, body) => { calls.push([id, body.expectedVersion]); throw Object.assign(new Error('Conflict'), { code: 'conflict', details: { currentVersion: 2 } }); } }, enabled: true, isOnline: () => true });
    const result = await sync.save({ kind: 'investor', legacyId: 'contact-1', data: { name: 'Fictif' }, expectedVersion: 1 });
    expect(result.status).toBe('conflict');
    expect(calls).toEqual([['investor:contact-1', 1]]);
    expect(sync.pending()['investor:contact-1'].data.name).toBe('Fictif');
  });

  it('resumes an offline draft after reconnecting and removes only the saved draft', async () => {
    const storage = memoryStorage();
    let online = false;
    const sync = createWorkspaceSync({ storage, transport: { put: async id => ({ id, version: 1 }) }, enabled: true, isOnline: () => online });
    expect((await sync.save({ kind: 'action', legacyId: 'task-1', data: { title: 'Test' } })).status).toBe('offline');
    online = true;
    expect((await sync.resume()).status).toBe('synced');
    expect(sync.pending()).toEqual({});
  });

  it('keeps a newer local edit when an older request completes', async () => {
    const storage = memoryStorage();
    const pendingRequests = [];
    const sync = createWorkspaceSync({ storage, enabled: true, isOnline: () => true, transport: { put: () => new Promise(resolve => pendingRequests.push(resolve)) } });
    const first = sync.save({ kind: 'roadmap', legacyId: 'A01', data: { status: 'À vérifier' } });
    const second = sync.save({ kind: 'roadmap', legacyId: 'A01', data: { status: 'En cours' } });
    pendingRequests[0]({ version: 1 });
    expect((await first).status).toBe('unsaved');
    expect(sync.pending()['roadmap:A01'].data.status).toBe('En cours');
    pendingRequests[1]({ version: 2 });
    expect((await second).status).toBe('synced');
  });

  it('resolves a conflict only with an explicitly chosen remote version', async () => {
    const storage = memoryStorage();
    const versions = [];
    const sync = createWorkspaceSync({ storage, enabled: true, isOnline: () => true, transport: { put: async (id, body) => { versions.push(body.expectedVersion); if (body.expectedVersion === 0) throw Object.assign(new Error('Conflict'), { code: 'conflict' }); return { id, version: 3 }; } } });
    expect((await sync.save({ kind: 'knowledge', legacyId: 'vision', data: { content: 'Brouillon' } })).status).toBe('conflict');
    expect(sync.pending()['knowledge:vision']).toBeTruthy();
    expect((await sync.resolveConflict({ kind: 'knowledge', legacyId: 'vision', data: { content: 'Brouillon' }, remoteVersion: 2 })).status).toBe('synced');
    expect(versions).toEqual([0, 2]);
    expect(sync.pending()).toEqual({});
  });

  it('does not turn a newer edit into an error when an older request fails', async () => {
    const storage = memoryStorage();
    const pendingRequests = [];
    const sync = createWorkspaceSync({ storage, enabled: true, isOnline: () => true, transport: { put: () => new Promise((resolve, reject) => pendingRequests.push({ resolve, reject })) } });
    const first = sync.save({ kind: 'roadmap', legacyId: 'A01', data: { status: 'À vérifier' } });
    const second = sync.save({ kind: 'roadmap', legacyId: 'A01', data: { status: 'En cours' } });
    pendingRequests[0].reject(new Error('Network'));
    expect((await first).status).toBe('unsaved');
    expect(sync.pending()['roadmap:A01'].data.status).toBe('En cours');
    pendingRequests[1].resolve({ version: 1 });
    expect((await second).status).toBe('synced');
  });
});
