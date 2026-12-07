import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { adminAuth } from '../lib/shared/firestore.js';
import { getAdminWorkspaceRecord, getAdminWorkspaceHistory, listAdminWorkspaceRecords, putAdminWorkspaceRecord } from '../lib/admin/adminWorkspaceHandlers.js';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, setDoc, terminate } from 'firebase/firestore';

const authUrl = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`;

async function identity(role) {
  const email = `${randomUUID()}@example.test`;
  const password = 'f5-isolated-test-only-123';
  const user = await adminAuth.createUser({ email, password, emailVerified: true });
  if (role) await adminAuth.setCustomUserClaims(user.uid, { adminWorkspaceRole: role });
  const response = await fetch(authUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  assert.equal(response.status, 200);
  return { uid: user.uid, token: (await response.json()).idToken, email, password };
}

async function call(handler, token, arg, body, query = {}) {
  const req = { body, query, header: name => name.toLowerCase() === 'authorization' && token ? `Bearer ${token}` : undefined };
  const res = { code: 200, payload: null, status(code) { this.code = code; return this; }, json(value) { this.payload = value; return this; } };
  await handler(req, res, arg);
  return res;
}

test('workspace handlers enforce roles, versions, history and cross-session reads in the demo emulator', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const editor = await identity('cofounder');
  const reader = await identity('viewer');
  const unassigned = await identity(null);
  const legacyId = `f5-${randomUUID()}`;
  const id = `investor:${legacyId}`;
  const body = { kind: 'investor', legacyId, expectedVersion: 0, data: { name: 'Fictif F5', status: 'À qualifier' } };
  const created = await call(putAdminWorkspaceRecord, editor.token, id, body);
  assert.equal(created.code, 200);
  assert.equal(created.payload.version, 1);
  assert.equal(created.payload.createdBy, editor.uid);
  const crossSession = await call(getAdminWorkspaceRecord, reader.token, id);
  assert.equal(crossSession.code, 200);
  assert.equal(crossSession.payload.data.name, 'Fictif F5');
  const list = await call(listAdminWorkspaceRecords, reader.token, 'investor');
  assert.equal(list.code, 200);
  assert.ok(list.payload.records.some(item => item.id === id));
  const denied = await call(putAdminWorkspaceRecord, reader.token, id, { ...body, expectedVersion: 1 });
  assert.equal(denied.code, 403);
  const unassignedRead = await call(getAdminWorkspaceRecord, unassigned.token, id);
  assert.equal(unassignedRead.code, 403);
  const changed = await call(putAdminWorkspaceRecord, editor.token, id, { ...body, expectedVersion: 1, data: { name: 'Fictif F5', status: 'En cours' } });
  assert.equal(changed.code, 200);
  assert.equal(changed.payload.version, 2);
  const conflict = await call(putAdminWorkspaceRecord, editor.token, id, { ...body, expectedVersion: 1 });
  assert.equal(conflict.code, 409);
  assert.equal(conflict.payload.details.currentVersion, 2);
  const history = await call(getAdminWorkspaceHistory, reader.token, id);
  assert.equal(history.code, 200);
  assert.deepEqual(history.payload.versions.map(item => item.version), [2, 1]);
  const app = initializeApp({ apiKey: 'fake', projectId: 'demo-vuvio-f5', authDomain: 'demo-vuvio-f5.firebaseapp.com' }, `f5-${randomUUID()}`);
  const clientAuth = getAuth(app);
  connectAuthEmulator(clientAuth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  await signInWithEmailAndPassword(clientAuth, editor.email, editor.password);
  const clientDb = getFirestore(app);
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
  connectFirestoreEmulator(clientDb, host, Number(port));
  await assert.rejects(() => setDoc(doc(clientDb, 'adminWorkspaceRecords', id), { bypass: true }), /permission/i);
  await clientAuth.signOut();
  await terminate(clientDb);
  await deleteApp(app);
});
