import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWorkspaceWrite, recordIdFor, workspaceAccess, WorkspaceModelError } from '../src/admin/adminWorkspaceModel.js';

const verified = { email_verified: true };

test('requires an explicit workspace role, separate from the sensitive admin claim', () => {
  assert.throws(() => workspaceAccess({ ...verified, admin: true }, 'investor', 'read'), (error: unknown) => error instanceof WorkspaceModelError && error.code === 'forbidden');
  assert.equal(workspaceAccess({ ...verified, adminWorkspaceRole: 'cofounder' }, 'investor', 'write'), 'cofounder');
});

test('viewer cannot write and collaborator is limited to assigned modules', () => {
  assert.throws(() => workspaceAccess({ ...verified, adminWorkspaceRole: 'viewer' }, 'roadmap', 'write'), /read only/);
  const claims = { ...verified, adminWorkspaceRole: 'collaborator', adminWorkspaceModules: ['roadmap'] };
  assert.equal(workspaceAccess(claims, 'roadmap', 'write'), 'collaborator');
  assert.throws(() => workspaceAccess(claims, 'investor', 'read'), /Module permission required/);
});

test('stable IDs and compare versions are mandatory', () => {
  assert.equal(recordIdFor('knowledge', 'strategy.decisions/2026'), 'knowledge:strategy.decisions%2F2026');
  assert.deepEqual(parseWorkspaceWrite({ kind: 'roadmap', legacyId: 'A01', expectedVersion: 0, data: { status: 'En cours', relatedIds: ['experiment:H01'] } }), { id: 'roadmap:A01', kind: 'roadmap', legacyId: 'A01', expectedVersion: 0, data: { status: 'En cours', relatedIds: ['experiment:H01'] } });
  assert.throws(() => parseWorkspaceWrite({ kind: 'roadmap', legacyId: 'A01', data: {} }), /Expected version required/);
  assert.throws(() => parseWorkspaceWrite({ kind: 'roadmap', legacyId: 'A01', expectedVersion: 0, data: { admin: true } }), /Unexpected record field/);
  assert.throws(() => parseWorkspaceWrite({ kind: 'roadmap', legacyId: 'A01', expectedVersion: 0, data: { relatedIds: [17] } }), /relatedIds/);
  assert.throws(() => recordIdFor('knowledge', '\uD800'), /Stable record ID/);
  assert.throws(() => parseWorkspaceWrite({ kind: 'action', legacyId: 'A01', expectedVersion: 0, data: { dueDate: '2026-02-31' } }), /dueDate/);
});
