/**
 * Test script — Lifecycle P0.a (B1-B5)
 *
 * Validates B1 (backward guard), B2 (notification timing), B3 (watchdog),
 * B4 (activate idempotence), B5 (reschedule email).
 *
 * Usage:
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8281 GCLOUD_PROJECT=demo-creator-pilots-integration \
 *     node functions/scripts/testLifecycleP0a.mjs
 *
 * Requires: local-functions server on :5101, Firestore emulator on :8281
 * Note: sendEmail is a no-op in emulator (no RESEND_API_KEY) — B2/B5 test
 *       the email dispatch logic, not actual delivery.
 */

import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';

const PROJECT_ID = 'demo-creator-pilots-integration';
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!FIRESTORE_HOST) throw new Error('FIRESTORE_EMULATOR_HOST required');

initializeApp({ projectId: PROJECT_ID });
const db = getFirestore();

const BASE_URL = 'http://127.0.0.1:5101';
const API = `${BASE_URL}/${PROJECT_ID}/europe-west1/api`;
const WARREN_UID = 'JBTst2GCQYNzdo7he0k6nwjXKIDv';

let passed = 0;
let failed = 0;
const results = [];

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✓ ${label}`);
    passed++;
    results.push({ label, ok: true });
  } else {
    console.error(`  ✗ ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
    results.push({ label, ok: false, detail });
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function getIdToken() {
  const url = `http://127.0.0.1:9311/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'warren@test.local', password: 'warren2024!', returnSecureToken: true }),
  });
  const j = await r.json();
  if (!j.idToken) throw new Error(`Auth failed: ${JSON.stringify(j)}`);
  return j.idToken;
}

async function simulateWebhook(body) {
  // Route in index.ts: POST webhooks/cloudflare
  // verifyCloudflareWebhook bypasses verification when CLOUDFLARE_WEBHOOK_SECRET is empty
  const r = await fetch(`${API}/webhooks/cloudflare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}

async function createTestStream(overrides = {}) {
  const id = `test_p0a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await db.collection('streams').doc(id).set({
    id,
    creatorId: WARREN_UID,
    title: 'P0.a Test Stream',
    description: null,
    category: 'test',
    subcategories: [],
    environment: 'urban',
    status: 'scheduled',
    visibility: 'public',
    countryCode: 'FR',
    city: 'Paris',
    approximateLocation: null,
    languages: ['fr'],
    cloudflareLiveInputId: null,
    cloudflareUid: null,
    playbackUrl: null,
    hlsManifestUrl: null,
    scheduledStartAt: Timestamp.fromDate(new Date(Date.now() + 3600000)),
    startedAt: null,
    endedAt: null,
    lastHeartbeatAt: null,
    durationSeconds: 0,
    currentViewerCount: 0,
    peakViewerCount: 0,
    totalUniqueViewers: 0,
    gearIds: [],
    networkStatus: 'unknown',
    interruptionCount: 0,
    disconnectedSeconds: 0,
    moderationStatus: 'approved',
    recommendationStatus: 'eligible',
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    ...overrides,
  });
  return id;
}

async function getStreamStatus(streamId) {
  const snap = await db.collection('streams').doc(streamId).get();
  return snap.exists ? snap.data().status : null;
}

async function cleanupStream(streamId) {
  await db.collection('streams').doc(streamId).delete().catch(() => {});
}

// ── B1 Tests ──────────────────────────────────────────────────────────────────

console.log('\n── B1: Guard backward webhook status ──');

{
  // B1-a: live_started while status='live' → no backward regression
  const streamId = await createTestStream({ status: 'live', startedAt: Timestamp.now() });
  const webhookId = `test-b1a-${Date.now()}`;
  await simulateWebhook({
    id: webhookId,
    type: 'live_input.started',
    streamId,
    data: { streamId },
  });
  const statusAfter = await getStreamStatus(streamId);
  assert('B1-a: live_started while live → status stays live', statusAfter === 'live', `got: ${statusAfter}`);
  await cleanupStream(streamId);
  await db.collection('webhookEvents').doc(webhookId).delete().catch(() => {});
}

{
  // B1-b: live_started while status='preparing' → advances to connecting
  const streamId = await createTestStream({ status: 'preparing', cloudflareLiveInputId: 'fake-input-id' });
  const webhookId = `test-b1b-${Date.now()}`;
  await simulateWebhook({
    id: webhookId,
    type: 'live_input.started',
    streamId,
    data: { streamId },
  });
  const statusAfter = await getStreamStatus(streamId);
  assert('B1-b: live_started while preparing → advances to connecting', statusAfter === 'connecting', `got: ${statusAfter}`);
  await cleanupStream(streamId);
  await db.collection('webhookEvents').doc(webhookId).delete().catch(() => {});
}

{
  // B1-c: live_started while status='connecting' → stays connecting (no-op write)
  const streamId = await createTestStream({ status: 'connecting', cloudflareLiveInputId: 'fake-input-id' });
  const webhookId = `test-b1c-${Date.now()}`;
  await simulateWebhook({
    id: webhookId,
    type: 'live_input.started',
    streamId,
    data: { streamId },
  });
  const statusAfter = await getStreamStatus(streamId);
  assert('B1-c: live_started while connecting → stays connecting', statusAfter === 'connecting', `got: ${statusAfter}`);
  await cleanupStream(streamId);
  await db.collection('webhookEvents').doc(webhookId).delete().catch(() => {});
}

{
  // B1-d: input_connected deduplicated webhook → accepted=false, no second write
  const streamId = await createTestStream({ status: 'preparing', cloudflareLiveInputId: 'fake-input-id' });
  const webhookId = `test-b1d-dup-${Date.now()}`;
  const body = { id: webhookId, type: 'live_input.connected', streamId, data: { streamId } };
  await simulateWebhook(body); // first
  const r2 = await simulateWebhook(body); // duplicate
  assert('B1-d: duplicate webhook deduplicated', r2.body?.deduped === true, `deduped: ${r2.body?.deduped}`);
  await cleanupStream(streamId);
  await db.collection('webhookEvents').doc(webhookId).delete().catch(() => {});
}

// ── B2 Tests ──────────────────────────────────────────────────────────────────

console.log('\n── B2: Live-start notifications deferred to CF webhook ──');

{
  // B2-a: live_started webhook queries eventRegistrations with liveStartSent=false
  const streamId = await createTestStream({ status: 'live', startedAt: Timestamp.now() });
  // Create a fake registration
  const regId = `test-reg-b2a-${Date.now()}`;
  await db.collection('eventRegistrations').doc(regId).set({
    streamId,
    email: 'test-b2a@example.com',
    confirmed: true,
    notifyOnStart: true,
    liveStartSent: false,
    unsubscribedAt: null,
    createdAt: Timestamp.now(),
  });

  const webhookId = `test-b2a-${Date.now()}`;
  await simulateWebhook({
    id: webhookId,
    type: 'live_input.started',
    streamId,
    data: { streamId },
  });

  // Wait for background Promise to complete
  await new Promise(r => setTimeout(r, 500));

  // In emulator, sendEmail is no-op (no RESEND key), but liveStartSent should be set to true
  const regSnap = await db.collection('eventRegistrations').doc(regId).get();
  const liveStartSent = regSnap.data()?.liveStartSent;
  assert('B2-a: liveStartSent=true after live_started webhook', liveStartSent === true, `liveStartSent: ${liveStartSent}`);

  // B2-b: second live_started → liveStartSent already true, no second dispatch
  const webhookId2 = `test-b2b-${Date.now()}`;
  await simulateWebhook({
    id: webhookId2,
    type: 'live_input.started',
    streamId,
    data: { streamId },
  });
  await new Promise(r => setTimeout(r, 500));
  const regSnap2 = await db.collection('eventRegistrations').doc(regId).get();
  assert('B2-b: idempotent — liveStartSent still true on second webhook', regSnap2.data()?.liveStartSent === true, 'idempotence OK');

  await cleanupStream(streamId);
  await db.collection('eventRegistrations').doc(regId).delete().catch(() => {});
  await db.collection('webhookEvents').doc(webhookId).delete().catch(() => {});
  await db.collection('webhookEvents').doc(webhookId2).delete().catch(() => {});
}

// ── B3 Tests ──────────────────────────────────────────────────────────────────

console.log('\n── B3: Watchdog for preparing timeout ──');

{
  // B3-a: stream in 'preparing' > 600s → endStream called → status=completed
  // Simulate by creating a stream with updatedAt 11 minutes ago
  const staleMs = Date.now() - 660 * 1000;
  const streamId = await createTestStream({
    status: 'preparing',
    cloudflareLiveInputId: null, // no CF input, skip deletion
    updatedAt: Timestamp.fromMillis(staleMs),
    createdAt: Timestamp.fromMillis(staleMs - 60000),
  });

  // Directly call monitorStreamHeartbeats via the compiled lib
  process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_HOST;
  process.env.GCLOUD_PROJECT = PROJECT_ID;
  process.env.GOOGLE_CLOUD_PROJECT = PROJECT_ID;
  process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9311';
  const { monitorStreamHeartbeats } = await import('../lib/streams/monitorStreamHeartbeats.js');
  await monitorStreamHeartbeats();

  const statusAfter = await getStreamStatus(streamId);
  assert('B3-a: preparing > 600s → endStream → completed', statusAfter === 'completed', `got: ${statusAfter}`);
  await cleanupStream(streamId);
}

{
  // B3-b: stream in 'live' > 600s is not affected by preparing logic
  // (should still trigger reconnecting after 30s threshold, not completed)
  const staleMs = Date.now() - 660 * 1000;
  const streamId = await createTestStream({
    status: 'live',
    startedAt: Timestamp.fromMillis(staleMs),
    lastHeartbeatAt: Timestamp.fromMillis(staleMs),
    updatedAt: Timestamp.fromMillis(staleMs),
  });

  const { monitorStreamHeartbeats: monitor2 } = await import('../lib/streams/monitorStreamHeartbeats.js');
  await monitor2();

  const statusAfter = await getStreamStatus(streamId);
  // After 660s without heartbeat: live → reconnecting → then > endAfterSeconds(180s) → completed
  // All in one pass: 660s > reconnectAfterSeconds(30) AND > endAfterSeconds(180) so...
  // Actually: first pass moves to reconnecting if live; second pass (or same pass) moves to completed
  // The monitor processes all in parallel, so a live stream stale 660s:
  // - stale > 30s → set reconnecting (first check), return early
  // So after one pass, it should be 'reconnecting' not 'completed'
  assert('B3-b: live stream stale not affected by preparing logic', statusAfter === 'reconnecting', `got: ${statusAfter}`);
  await cleanupStream(streamId);
}

// ── B4 Tests ──────────────────────────────────────────────────────────────────

console.log('\n── B4: Idempotent activateScheduledStream ──');

{
  // B4: stream already in 'preparing' with cloudflareLiveInputId → 200 idempotent
  const streamId = await createTestStream({
    status: 'preparing',
    cloudflareLiveInputId: 'existing-cf-input-id',
    playbackUrl: 'https://example.com/hls',
    hlsManifestUrl: 'https://example.com/hls',
  });

  const token = await getIdToken();
  const r = await fetch(`${API}/streams/${streamId}/activate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({}),
  });
  const body = await r.json().catch(() => ({}));
  assert('B4-a: activate on preparing stream → 200', r.status === 200, `status: ${r.status}`);
  assert('B4-b: returns idempotent: true', body?.idempotent === true, `idempotent: ${body?.idempotent}`);
  assert('B4-c: returns existing cloudflareLiveInputId', body?.stream?.cloudflareLiveInputId === 'existing-cf-input-id', `got: ${body?.stream?.cloudflareLiveInputId}`);
  const statusAfter = await getStreamStatus(streamId);
  assert('B4-d: status still preparing (no double-create)', statusAfter === 'preparing', `got: ${statusAfter}`);
  await cleanupStream(streamId);
}

// ── B5 Tests ──────────────────────────────────────────────────────────────────

console.log('\n── B5: Reschedule email notification ──');

{
  // B5: updateScheduledStream → email sent to confirmed registrants.
  // Fixture uses old-style rescheduleSent:false (backward compat — no rescheduleSentForTs).
  const streamId = await createTestStream({ status: 'scheduled' });
  const regId = `test-reg-b5-${Date.now()}`;
  await db.collection('eventRegistrations').doc(regId).set({
    streamId,
    email: 'test-b5@example.com',
    confirmed: true,
    rescheduleSent: false,   // legacy field — new code ignores it for dedup
    unsubscribedAt: null,
    createdAt: Timestamp.now(),
  });

  const token = await getIdToken();
  const newDate1 = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  const expectedTs1 = new Date(newDate1).getTime();
  const r = await fetch(`${API}/streams/${streamId}/edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ title: 'P0.a Test Stream Updated', category: 'test',
      scheduledStartAt: newDate1, environment: 'urban', visibility: 'public' }),
  });
  assert('B5-a: updateScheduledStream → 200', r.status === 200, `status: ${r.status}`);

  // Wait for background Promise
  await new Promise(resolve => setTimeout(resolve, 800));

  const regSnap = await db.collection('eventRegistrations').doc(regId).get();
  const rescheduleSentForTs1 = regSnap.data()?.rescheduleSentForTs;
  assert('B5-b: rescheduleSentForTs set to T1 after first reschedule',
    rescheduleSentForTs1 === expectedTs1, `got: ${rescheduleSentForTs1}`);

  // B5-c: same date again → rescheduleSentForTs unchanged (idempotent)
  const r2 = await fetch(`${API}/streams/${streamId}/edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ title: 'P0.a Test Stream Updated', category: 'test',
      scheduledStartAt: newDate1, environment: 'urban', visibility: 'public' }),
  });
  assert('B5-c: second update same date → 200', r2.status === 200, `status: ${r2.status}`);
  await new Promise(resolve => setTimeout(resolve, 500));
  const regSnap2 = await db.collection('eventRegistrations').doc(regId).get();
  assert('B5-d: rescheduleSentForTs unchanged on same-date retry',
    regSnap2.data()?.rescheduleSentForTs === expectedTs1);

  // B5-e: successive reschedule to a NEW date → notification fires again
  const newDate2 = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();
  const expectedTs2 = new Date(newDate2).getTime();
  const r3 = await fetch(`${API}/streams/${streamId}/edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ title: 'P0.a Test Stream Updated', category: 'test',
      scheduledStartAt: newDate2, environment: 'urban', visibility: 'public' }),
  });
  assert('B5-e: second reschedule to new date → 200', r3.status === 200, `status: ${r3.status}`);
  await new Promise(resolve => setTimeout(resolve, 800));
  const regSnap3 = await db.collection('eventRegistrations').doc(regId).get();
  const rescheduleSentForTs2 = regSnap3.data()?.rescheduleSentForTs;
  assert('B5-f: rescheduleSentForTs updated to T2 after second reschedule',
    rescheduleSentForTs2 === expectedTs2, `got: ${rescheduleSentForTs2}`);

  await cleanupStream(streamId);
  await db.collection('eventRegistrations').doc(regId).delete().catch(() => {});
}

// ── Summary ───────────────────────────────────────────────────────────────────

console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
console.log(`  Lifecycle P0.a — ${passed + failed} tests`);
console.log(`  ✓ ${passed} passed   ✗ ${failed} failed`);
if (failed > 0) {
  console.log('\n  Failed tests:');
  results.filter(r => !r.ok).forEach(r => console.log(`  - ${r.label}: ${r.detail ?? ''}`));
}
console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

process.exit(failed > 0 ? 1 : 0);
