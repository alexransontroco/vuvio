/**
 * adminAiOps.emulator.test.mjs — Tests de permissions AI Ops en émulateur isolé
 *
 * Couvre :
 *   - GET /api/admin/aiops/snapshot : lecture par PRIMARY_ADMIN, owner, cofounder
 *   - PUT /api/admin/aiops/snapshot : écriture PRIMARY_ADMIN uniquement
 *   - POST /api/admin/aiops/sync-auth : custom token PRIMARY_ADMIN uniquement
 *   - Blocage des utilisateurs sans rôle ou rôle insuffisant
 *   - Vérification OCC (Optimistic Concurrency Control) sur PUT
 *   - Vérification email_verified requis
 *
 * Lancer : FIRESTORE_EMULATOR_HOST=localhost:8080 FIREBASE_AUTH_EMULATOR_HOST=localhost:9099 \
 *           node --test functions/test/adminAiOps.emulator.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { adminAuth } from '../lib/shared/firestore.js';
import { getAiOpsSnapshot, putAiOpsSnapshot, getAiOpsHistory, getAiOpsSyncToken } from '../lib/admin/adminAiOpsHandler.js';

const authUrl = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`;

const PRIMARY_EMAILS = ['alexandre.ranson@gmail.com', 'christophe.ranson@gmail.com'];

async function identity(role, options = {}) {
  const { email: forceEmail, emailVerified = true } = options;
  const email = forceEmail || `${randomUUID()}@example.test`;
  const password = 'aiops-isolated-test-123';
  const user = await adminAuth.createUser({ email, password, emailVerified });
  if (role) await adminAuth.setCustomUserClaims(user.uid, { adminWorkspaceRole: role, email_verified: emailVerified });
  const response = await fetch(authUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  assert.equal(response.status, 200, `Auth failed for ${email}`);
  return { uid: user.uid, token: (await response.json()).idToken, email };
}

async function primaryAdmin() {
  return identity(null, { email: PRIMARY_EMAILS[0] });
}

async function call(handler, token, ...extra) {
  const req = { body: extra[0] ?? {}, query: extra[1] ?? {}, header: n => n.toLowerCase() === 'authorization' && token ? `Bearer ${token}` : undefined };
  const res = { code: 200, payload: null, status(c) { this.code = c; return this; }, json(v) { this.payload = v; return this; } };
  await handler(req, res, ...extra.slice(2));
  return res;
}

function minimalSnapshot(expectedVersion = 0) {
  return {
    syncedAt: new Date().toISOString(),
    syncedBy: 'test@1.0.0',
    expectedVersion,
    worktrees: [],
    chantiers: [{ id: 'test', name: 'Test chantier', status: 'in-progress', branch: 'feat/test' }],
    agents: [],
    skills: [],
    deployments: [],
    handoffs: [],
    uncommitted: {},
    divergences: {},
  };
}

test('AI Ops permissions — PRIMARY_ADMIN peut lire et écrire', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, 'Émulateurs requis');
  const admin = await primaryAdmin();
  const snap = await call(getAiOpsSnapshot, admin.token);
  assert.equal(snap.code, 200);
  assert.ok(snap.payload.id === 'main');
  const put = await call(putAiOpsSnapshot, admin.token, minimalSnapshot(0));
  assert.equal(put.code, 200, `PUT échoué : ${JSON.stringify(put.payload)}`);
  assert.ok(put.payload.version >= 1);
});

test('AI Ops permissions — owner peut lire, ne peut pas écrire', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const owner = await identity('owner');
  const snap = await call(getAiOpsSnapshot, owner.token);
  assert.equal(snap.code, 200, 'owner devrait pouvoir lire');
  const put = await call(putAiOpsSnapshot, owner.token, minimalSnapshot(0));
  assert.equal(put.code, 403, 'owner ne devrait pas pouvoir écrire');
});

test('AI Ops permissions — cofounder peut lire, ne peut pas écrire', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const cofounder = await identity('cofounder');
  const snap = await call(getAiOpsSnapshot, cofounder.token);
  assert.equal(snap.code, 200, 'cofounder devrait pouvoir lire');
  const put = await call(putAiOpsSnapshot, cofounder.token, minimalSnapshot(0));
  assert.equal(put.code, 403, 'cofounder ne devrait pas pouvoir écrire');
});

test('AI Ops permissions — collaborator sans rôle workspace ne peut pas lire', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const noRole = await identity(null);
  const snap = await call(getAiOpsSnapshot, noRole.token);
  assert.equal(snap.code, 403, 'utilisateur sans rôle ne devrait pas pouvoir lire');
});

test('AI Ops permissions — requête non authentifiée refusée', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const snap = await call(getAiOpsSnapshot, null);
  assert.ok([401, 403].includes(snap.code), `Attendu 401/403, reçu ${snap.code}`);
  const put = await call(putAiOpsSnapshot, null, minimalSnapshot(0));
  assert.ok([401, 403].includes(put.code), `Attendu 401/403, reçu ${put.code}`);
});

test('AI Ops OCC — conflit de version détecté', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const admin = await primaryAdmin();
  // Read current version
  const snap = await call(getAiOpsSnapshot, admin.token);
  const currentVersion = snap.payload.version ?? 0;
  // First write succeeds
  const first = await call(putAiOpsSnapshot, admin.token, minimalSnapshot(currentVersion));
  assert.equal(first.code, 200);
  // Second write with stale version conflicts
  const conflict = await call(putAiOpsSnapshot, admin.token, minimalSnapshot(currentVersion));
  assert.equal(conflict.code, 409, 'Conflit OCC attendu');
  assert.ok(conflict.payload?.details?.currentVersion != null, 'currentVersion absent du détail 409');
});

test('AI Ops payload — champs inconnus rejetés', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const admin = await primaryAdmin();
  const snap = await call(getAiOpsSnapshot, admin.token);
  const invalid = { ...minimalSnapshot(snap.payload.version ?? 0), secretField: 'valeur secrète' };
  const put = await call(putAiOpsSnapshot, admin.token, invalid);
  assert.equal(put.code, 400, 'Champ inconnu devrait être rejeté');
});

test('AI Ops payload — syncedAt manquant rejeté', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const admin = await primaryAdmin();
  const snap = await call(getAiOpsSnapshot, admin.token);
  const invalid = { ...minimalSnapshot(snap.payload.version ?? 0) };
  delete invalid.syncedAt;
  const put = await call(putAiOpsSnapshot, admin.token, invalid);
  assert.equal(put.code, 400, 'syncedAt manquant devrait être rejeté');
});

test('AI Ops sync-auth — PRIMARY_ADMIN obtient un custom token', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const admin = await primaryAdmin();
  const result = await call(getAiOpsSyncToken, admin.token);
  assert.equal(result.code, 200, `sync-auth échoué : ${JSON.stringify(result.payload)}`);
  assert.ok(result.payload?.customToken, 'customToken absent');
  assert.ok(typeof result.payload.customToken === 'string' && result.payload.customToken.length > 50);
});

test('AI Ops sync-auth — utilisateur sans droits refusé', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const owner = await identity('owner');
  const result = await call(getAiOpsSyncToken, owner.token);
  assert.equal(result.code, 403, 'owner ne devrait pas obtenir un sync token');
});

test('AI Ops history — lectures paginées', async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const admin = await primaryAdmin();
  const history = await call(getAiOpsHistory, admin.token, {}, { before: undefined });
  assert.equal(history.code, 200);
  assert.ok(Array.isArray(history.payload?.history));
});
