import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { adminAuth, db } from '../lib/shared/firestore.js';

const project = 'demo-vuvio-f52';
const base = `http://127.0.0.1:15001/${project}/europe-west1/api/admin/workspace/records`;

async function account(role, modules = []) {
  const email = `${randomUUID()}@example.test`;
  const password = 'f52-isolated-test-only-123';
  const created = await adminAuth.createUser({ email, password, emailVerified: true });
  if (role) await adminAuth.setCustomUserClaims(created.uid, { adminWorkspaceRole: role, adminWorkspaceModules: modules });
  const response = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  assert.equal(response.status, 200);
  return { uid: created.uid, token: (await response.json()).idToken };
}

async function request(path, token, method = 'GET', body) {
  const response = await fetch(`${base}${path}`, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: response.status, body: await response.json().catch(() => null) };
}

test('real Workspace HTTP routes enforce identity, roles, validation, versioning and history in demo emulators', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  assert.equal((await request('?kind=investor')).status, 401);
  const owner = await account('owner');
  const cofounder = await account('cofounder');
  const collaborator = await account('collaborator', ['roadmap']);
  const viewer = await account('viewer');
  const noRole = await account(null);
  const legacyId = `f52-${randomUUID()}`;
  const id = `investor:${legacyId}`;
  const path = `/${encodeURIComponent(id)}`;
  const create = { kind: 'investor', legacyId, expectedVersion: 0, data: { name: 'Fictif F5.2', status: 'À qualifier' } };
  assert.equal((await request(path, noRole.token)).status, 403);
  assert.equal((await request(path, collaborator.token)).status, 403);
  assert.equal((await request(path, viewer.token, 'PUT', create)).status, 403);
  assert.equal((await request(path, owner.token, 'PUT', { ...create, data: { ...create.data, unexpected: true } })).status, 400);
  const created = await request(path, owner.token, 'PUT', create);
  assert.equal(created.status, 200);
  assert.equal(created.body.version, 1);
  assert.equal(created.body.createdBy, owner.uid);
  assert.equal(created.body.updatedBy, owner.uid);
  assert.match(created.body.createdAt, /^20\d\d-/);
  const read = await request(path, cofounder.token);
  assert.equal(read.status, 200);
  assert.equal(read.body.data.name, 'Fictif F5.2');
  const list = await request('?kind=investor', viewer.token);
  assert.equal(list.status, 200);
  assert.ok(list.body.records.some(item => item.id === id));
  const changed = await request(path, cofounder.token, 'PUT', { ...create, expectedVersion: 1, data: { ...create.data, status: 'En cours' } });
  assert.equal(changed.status, 200);
  assert.equal(changed.body.version, 2);
  assert.equal(changed.body.createdBy, owner.uid);
  assert.equal(changed.body.updatedBy, cofounder.uid);
  const conflict = await request(path, owner.token, 'PUT', { ...create, expectedVersion: 1 });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.details.currentVersion, 2);
  const history = await request(`${path}/versions`, viewer.token);
  assert.equal(history.status, 200);
  assert.deepEqual(history.body.versions.map(item => item.version), [2, 1]);
  assert.equal((await request(`${path}/versions`, collaborator.token)).status, 403);
  assert.equal((await request('?kind=investor', collaborator.token)).status, 403);
  assert.equal((await request('?kind=roadmap', collaborator.token)).status, 200);
});

test('finance cache GET follows Workspace roles while sync POST stays Admin only', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const owner = await account('owner');
  const viewer = await account('viewer', ['finance']);
  const denied = await account('collaborator', ['roadmap']);
  await db.collection('adminFinancialData').doc('forecast').set({ last_sync: new Date().toISOString(), test_marker: 'demo-vuvio-f52' });
  const url = `http://127.0.0.1:15001/${project}/europe-west1/api/admin/financial`;
  const call = (path, token, method = 'GET') => fetch(`${url}/${path}`, { method, headers: { Authorization: `Bearer ${token}` } });
  assert.equal((await call('data', denied.token)).status, 403);
  const read = await call('data', owner.token);
  assert.equal(read.status, 200);
  assert.equal((await read.json()).data.test_marker, 'demo-vuvio-f52');
  assert.equal((await call('data', viewer.token)).status, 200);
  assert.equal((await call('sync', viewer.token, 'POST')).status, 403);
});
