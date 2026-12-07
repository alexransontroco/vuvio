import { describe, expect, it } from 'vitest';
import { prepareAdminMigration, previewAdminBackup, restoreAdminBackup, validateAdminBackup } from './sharedMigration.js';

const memoryStorage = (initial = {}) => {
  const values = new Map(Object.entries(initial));
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
};

describe('Admin V2 local backup', () => {
  it('previews missing records, duplicates and conflicts without changing local data', () => {
    const source = memoryStorage({ 'vuvio-admin-v2-investor-crm': JSON.stringify([{ id: 'one', name: 'Fictif 1' }, { id: 'two', name: 'Fictif 2' }, { id: 'three', name: 'Fictif 3' }]) });
    const backup = prepareAdminMigration(source);
    const target = memoryStorage({ 'vuvio-admin-v2-investor-crm': JSON.stringify([{ id: 'one', name: 'Fictif 1' }, { id: 'two', name: 'Autre nom' }]) });
    const before = target.getItem('vuvio-admin-v2-investor-crm');
    const preview = previewAdminBackup(JSON.stringify(backup), target);
    expect([preview.create.length, preview.duplicates.length, preview.conflicts.length]).toEqual([1, 1, 1]);
    expect(target.getItem('vuvio-admin-v2-investor-crm')).toBe(before);
    const result = restoreAdminBackup(backup, target);
    expect(result.status).toBe('partial');
    expect(JSON.parse(target.getItem('vuvio-admin-v2-investor-crm')).map(item => item.name)).toEqual(['Fictif 1', 'Autre nom', 'Fictif 3']);
    expect(JSON.parse(target.getItem('vuvio-admin-v2-migration-journal-v1'))).toHaveLength(1);
  });

  it('rejects duplicate IDs and unexpected fields before restore', () => {
    const record = { id: 'roadmap:A01', kind: 'roadmap', legacyId: 'A01', legacyStorageKey: 'vuvio-admin-v2-roadmap-tracking', data: { status: 'Testé' } };
    expect(validateAdminBackup({ schemaVersion: 1, records: [record, record] }).valid).toBe(false);
    expect(validateAdminBackup({ schemaVersion: 1, records: [{ ...record, data: { admin: true } }] }).valid).toBe(false);
    const target = memoryStorage();
    expect(restoreAdminBackup({ schemaVersion: 1, records: [record, record] }, target).status).toBe('invalid');
    expect(target.getItem('vuvio-admin-v2-roadmap-tracking')).toBeNull();
  });

  it('rolls back local changes if writing the migration journal fails', () => {
    const backup = prepareAdminMigration(memoryStorage({ 'vuvio-admin-v2-roadmap-tracking': JSON.stringify({ A01: { status: 'Testé' } }) }));
    const target = memoryStorage();
    const originalSet = target.setItem;
    target.setItem = (key, value) => { if (key === 'vuvio-admin-v2-migration-journal-v1') throw new Error('Quota'); originalSet(key, value); };
    expect(restoreAdminBackup(backup, target).status).toBe('error');
    expect(target.getItem('vuvio-admin-v2-roadmap-tracking')).toBeNull();
  });

  it('refuses to replace an unreadable existing local store', () => {
    const backup = prepareAdminMigration(memoryStorage({ 'vuvio-admin-v2-roadmap-tracking': JSON.stringify({ A01: { status: 'Testé' } }) }));
    const target = memoryStorage({ 'vuvio-admin-v2-roadmap-tracking': '{broken-json' });
    expect(restoreAdminBackup(backup, target).status).toBe('invalid');
    expect(target.getItem('vuvio-admin-v2-roadmap-tracking')).toBe('{broken-json');
  });
});
