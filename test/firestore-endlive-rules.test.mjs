/**
 * Firestore security rules — endLive() stats write tests
 *
 * Covers the bug where broadcastDurationSeconds / totalPausedSeconds /
 * pauseCount / pauseSegments were absent from approvedLiveFields(), causing
 * every live ending with pause data to silently fail with permission-denied.
 *
 * Run:  node --test test/firestore-endlive-rules.test.mjs
 * Requires: Firebase emulator binary (firebase emulators:exec or standalone).
 * The test suite uses @firebase/rules-unit-testing which starts an in-process
 * emulator automatically — no external process needed.
 */

import { readFileSync } from 'node:fs';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';

const PROJECT_ID = 'vuvio-rules-test';
const RULES_PATH = new URL('../firestore.rules', import.meta.url).pathname;

const CREATOR_UID = 'creator-abc';
const STRANGER_UID = 'stranger-xyz';
const LIVE_ID = 'test-live-endlive';

// Minimal valid live doc that satisfies create rule requirements
const BASE_LIVE = {
  id: LIVE_ID,
  creatorUid: CREATOR_UID,
  creatorId: CREATOR_UID,
  status: 'live',
  publicSafe: true,
  visibility: 'public',
  privacy: 'Everyone',
  title: 'Test live',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

// Stats written by endLive() with pause data (the failing case before fix)
const STATS_WITH_PAUSE = {
  status: 'ended',
  liveStatus: 'ended',
  durationSeconds: 300,
  broadcastDurationSeconds: 290,  // ← was missing from approvedLiveFields
  totalPausedSeconds: 10,          // ← was missing from approvedLiveFields
  pauseCount: 1,                   // ← was missing from approvedLiveFields
  pauseSegments: [                 // ← was missing from approvedLiveFields
    {
      startedAt: '2026-01-01T00:00:00.000Z',
      resumedAt: '2026-01-01T00:00:10.000Z',
      durationMs: 10000,
      expectedMinutes: null,
    },
  ],
  totalUniqueViewers: 5,
  peakViewerCount: 7,
  commentCount: 3,
  starCount: 2,
  endedAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

// Stats written by endLive() without pause (normal live, regression check)
const STATS_NO_PAUSE = {
  status: 'ended',
  liveStatus: 'ended',
  durationSeconds: 180,
  totalUniqueViewers: 3,
  peakViewerCount: 4,
  commentCount: 1,
  starCount: 0,
  endedAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(RULES_PATH, 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

// Helper: create a fresh live doc bypassing rules (admin SDK context)
async function seedLive(liveId = LIVE_ID, data = BASE_LIVE) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'activeLives', liveId), data);
  });
}

// ── Test suite ────────────────────────────────────────────────────────────────

describe('endLive() stats write — with pause data', () => {
  it('creator can write stats including pause fields (fix verification)', async () => {
    await seedLive();
    const ctx = testEnv.authenticatedContext(CREATOR_UID);
    const liveRef = doc(ctx.firestore(), 'activeLives', LIVE_ID);
    await assertSucceeds(updateDoc(liveRef, STATS_WITH_PAUSE));
  });

  it('stranger cannot write stats to another creator\'s live', async () => {
    await seedLive();
    const ctx = testEnv.authenticatedContext(STRANGER_UID);
    const liveRef = doc(ctx.firestore(), 'activeLives', LIVE_ID);
    await assertFails(updateDoc(liveRef, STATS_WITH_PAUSE));
  });

  it('unauthenticated user cannot write stats', async () => {
    await seedLive();
    const ctx = testEnv.unauthenticatedContext();
    const liveRef = doc(ctx.firestore(), 'activeLives', LIVE_ID);
    await assertFails(updateDoc(liveRef, STATS_WITH_PAUSE));
  });
});

describe('endLive() stats write — without pause (normal live)', () => {
  it('creator can write stats without pause fields', async () => {
    await seedLive('test-live-nopause', { ...BASE_LIVE, id: 'test-live-nopause' });
    const ctx = testEnv.authenticatedContext(CREATOR_UID);
    const liveRef = doc(ctx.firestore(), 'activeLives', 'test-live-nopause');
    await assertSucceeds(updateDoc(liveRef, STATS_NO_PAUSE));
  });

  it('stranger cannot write stats to another live (no-pause case)', async () => {
    await seedLive('test-live-nopause2', { ...BASE_LIVE, id: 'test-live-nopause2' });
    const ctx = testEnv.authenticatedContext(STRANGER_UID);
    const liveRef = doc(ctx.firestore(), 'activeLives', 'test-live-nopause2');
    await assertFails(updateDoc(liveRef, STATS_NO_PAUSE));
  });
});

describe('security boundary — secrets must stay blocked', () => {
  it('creator cannot inject a streamKey field', async () => {
    await seedLive('test-live-secrets', { ...BASE_LIVE, id: 'test-live-secrets' });
    const ctx = testEnv.authenticatedContext(CREATOR_UID);
    const liveRef = doc(ctx.firestore(), 'activeLives', 'test-live-secrets');
    await assertFails(updateDoc(liveRef, {
      ...STATS_WITH_PAUSE,
      streamKey: 'sk-malicious',
    }));
  });

  it('creator cannot inject an arbitrary unknown field', async () => {
    await seedLive('test-live-arb', { ...BASE_LIVE, id: 'test-live-arb' });
    const ctx = testEnv.authenticatedContext(CREATOR_UID);
    const liveRef = doc(ctx.firestore(), 'activeLives', 'test-live-arb');
    await assertFails(updateDoc(liveRef, {
      ...STATS_WITH_PAUSE,
      _unknownField: 'injected',
    }));
  });
});
