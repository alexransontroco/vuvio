import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.GCLOUD_PROJECT || 'demo-vuvio-p1b-harness';
const require = createRequire(import.meta.url);
const exportedFunctions = require('../lib/index.js');
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:18080';
const functionsBaseUrl = process.env.P1B_FUNCTIONS_BASE_URL || `http://127.0.0.1:15001/${projectId}/europe-west1/api`;
const app = initializeApp({ projectId }, `p1b-lifecycle-${Date.now()}`);
const db = getFirestore(app);
const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const waitFor = async (check, label) => {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for ${label}`);
};

test('active live viewer attribution is validated, stored and deduplicated', async () => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, firestoreHost);
  const creatorUid = `warren-${runId}`;
  const streamId = `immediate-${runId}`;
  const eventId = `viewer-joined-${runId}`;
  const stalePilotFixtures = await db.collection('pilots').where('slug', '==', 'warren').get();
  await Promise.all(stalePilotFixtures.docs.map((doc) => doc.ref.delete()));
  await db.collection('pilots').doc(`pilot-${runId}`).set({ userId: creatorUid, slug: 'warren', active: true });
  await db.collection('activeLives').doc(streamId).set({
    id: streamId,
    creatorUid,
    title: 'P1.b immediate live fixture',
    status: 'live',
    liveStatus: 'live',
    visibility: 'public',
  });

  const event = {
    id: eventId,
    eventName: 'stream_view_started',
    streamId,
    creatorId: creatorUid,
    sessionId: `session-${runId}`,
    anonymousId: `anonymous-${runId}`,
    timestamp: Date.now(),
    source: 'watch',
    creatorRef: 'warren',
  };
  const send = () => fetch(`${functionsBaseUrl}/analytics/events`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ events: [event] }),
  });

  const first = await send();
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { accepted: 1, deduped: 0, errors: 0 });
  const stored = await db.collection('analyticsEvents').doc(eventId).get();
  assert.equal(stored.get('creatorRef'), 'warren');
  assert.equal(stored.get('eventName'), 'stream_view_started');
  assert.equal((await db.collection('activeLives').doc(streamId).get()).get('viewStarts'), 1);

  const duplicate = await send();
  assert.equal(duplicate.status, 200);
  assert.deepEqual(await duplicate.json(), { accepted: 0, deduped: 1, errors: 0 });
  assert.equal((await db.collection('activeLives').doc(streamId).get()).get('viewStarts'), 1);
});

test('Live Recap resolves completed public stream documents without exposing private streams', async () => {
  const publicStreamId = `replay-public-${runId}`;
  const privateStreamId = `replay-private-${runId}`;
  const publicRef = db.collection('streams').doc(publicStreamId);
  const privateRef = db.collection('streams').doc(privateStreamId);
  await Promise.all([
    publicRef.set({
      id: publicStreamId,
      status: 'completed',
      visibility: 'public',
      cloudflareLiveInputId: 'recipe-input',
      recordingUid: 'recipe-video',
      replayUrl: 'https://example.test/replay.m3u8',
      replayThumbnailUrl: 'https://example.test/thumbnail.jpg',
    }),
    privateRef.set({
      id: privateStreamId,
      status: 'completed',
      visibility: 'followers',
      replayUrl: 'https://example.test/private-replay.m3u8',
    }),
  ]);

  try {
    const publicResponse = await fetch(`${functionsBaseUrl}/streams/${publicStreamId}/replay-status`);
    const publicReplay = await publicResponse.json();
    assert.equal(publicResponse.status, 200);
    assert.equal(publicReplay.recordingStatus, 'ready');
    assert.equal(publicReplay.replayUrl, 'https://example.test/replay.m3u8');
    assert.equal(publicReplay.replayThumbnailUrl, 'https://example.test/thumbnail.jpg');

    const privateResponse = await fetch(`${functionsBaseUrl}/streams/${privateStreamId}/replay-status`);
    assert.equal(privateResponse.status, 404);
  } finally {
    await Promise.all([publicRef.delete(), privateRef.delete()]);
  }
});

test('isolated Pub/Sub scheduled handler runs with local data and no email send', async () => {
  const scheduled = exportedFunctions.remindScheduledStreamsScheduled;
  assert.equal(typeof scheduled?.run, 'function');
  await scheduled.run({ jobName: `projects/${projectId}/topics/remindScheduledStreamsScheduled`, scheduleTime: new Date().toISOString() });
  assert.equal((await db.collection('streams').where('status', '==', 'scheduled').get()).size, 0);
});

test('Firestore notification and waitlist triggers work with local email suppressed', async () => {
  const creatorUid = `creator-${runId}`;
  const followerUid = `follower-${runId}`;
  const recipientUid = `recipient-${runId}`;
  const liveId = `live-${runId}`;
  const conversationId = `conversation-${runId}`;
  const waitlistId = `waitlist-${runId}`;

  await db.collection('users').doc(creatorUid).set({ displayName: 'Creator Harness', followedCreators: [] });
  await db.collection('users').doc(followerUid).set({ displayName: 'Follower Harness', liveNotifications: [creatorUid], followedCreators: [] });
  await db.collection('users').doc(recipientUid).set({ displayName: 'Recipient Harness' });
  await db.collection('activeLives').doc(liveId).set({ creatorUid, creatorDisplayName: 'Creator Harness', title: 'Harness live', status: 'live' });
  await db.collection('users').doc(followerUid).update({ followedCreators: [creatorUid] });
  await db.collection('conversations').doc(conversationId).set({ participantIds: [followerUid, recipientUid] });
  await db.collection('conversations').doc(conversationId).collection('messages').doc(`message-${runId}`).set({ senderId: followerUid, text: 'Harness message' });
  await db.collection('launchWaitlist').doc(waitlistId).set({ email: `no-send-${runId}@example.test`, source: 'landing', status: 'subscribed' });

  const liveNotice = await waitFor(async () => {
    const snap = await db.collection('users').doc(followerUid).collection('notifications').where('streamId', '==', liveId).get();
    return snap.empty ? null : snap.docs[0].data();
  }, 'creator live notification');
  assert.equal(liveNotice.type, 'creator_live');

  const followNotice = await waitFor(async () => {
    const snap = await db.collection('users').doc(creatorUid).collection('notifications').where('followerUid', '==', followerUid).get();
    return snap.empty ? null : snap.docs[0].data();
  }, 'new follower notification');
  assert.equal(followNotice.type, 'new_follower');

  const messageNotice = await waitFor(async () => {
    const snap = await db.collection('users').doc(recipientUid).collection('notifications').where('conversationId', '==', conversationId).get();
    return snap.empty ? null : snap.docs[0].data();
  }, 'new message notification');
  assert.equal(messageNotice.type, 'message_received');
  assert.equal(messageNotice.body, 'Harness message');

  await new Promise((resolve) => setTimeout(resolve, 800));
  const waitlistSnap = await db.collection('launchWaitlist').doc(waitlistId).get();
  assert.equal(waitlistSnap.data()?.confirmationEmailSentAt, undefined);
});

test.after(async () => { await deleteApp(app); });
