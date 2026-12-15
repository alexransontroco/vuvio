import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { STREAM_TIMEOUTS } from '../config/env.js';
import { collections, db } from '../shared/firestore.js';
import { addStreamEvent } from './streamHelpers.js';
import { endStream } from './endStream.js';
import { createCloudflareClient } from '../cloudflare/cloudflareClient.js';
import type { StreamDocument } from '../types/stream.js';

function fakeResponse() {
  return {
    json: () => undefined,
    status: () => ({ json: () => undefined }),
  } as never;
}

export async function monitorStreamHeartbeats() {
  const snap = await db.collection(collections.streams)
    .where('status', 'in', ['live', 'reconnecting', 'preparing'])
    .get();

  const nowMs = Date.now();
  await Promise.all(snap.docs.map(async (doc) => {
    const stream = doc.data() as StreamDocument;

    // B3: for 'preparing', use updatedAt as reference (startedAt/lastHeartbeatAt are null)
    const lastMs = stream.status === 'preparing'
      ? (stream.updatedAt?.toMillis?.() ?? stream.createdAt.toMillis())
      : (stream.lastHeartbeatAt?.toMillis?.() ?? stream.startedAt?.toMillis?.() ?? stream.createdAt.toMillis());
    const staleSeconds = Math.floor((nowMs - lastMs) / 1000);

    // B3: watchdog for abandoned preparing sessions (> 10 min)
    if (stream.status === 'preparing' && staleSeconds >= STREAM_TIMEOUTS.preparingTimeoutSeconds) {
      await endStream({ body: { reason: 'preparing_timeout' } } as never, fakeResponse(), stream.id, 'preparing_timeout');
      if (stream.cloudflareLiveInputId) {
        createCloudflareClient().deleteLiveInput(stream.cloudflareLiveInputId).catch((err) => {
          console.warn(`[monitor] failed to delete orphaned CF input ${stream.cloudflareLiveInputId}:`, err instanceof Error ? err.message : err);
        });
      }
      return;
    }

    if (stream.status === 'live' && staleSeconds >= STREAM_TIMEOUTS.reconnectAfterSeconds) {
      await doc.ref.update({
        status: 'reconnecting',
        networkStatus: 'disconnected',
        interruptionCount: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      });
      addStreamEvent(stream.id, {
        type: 'connection_lost',
        userId: null,
        anonymousSessionId: null,
        source: 'direct',
        metadata: { staleSeconds },
        occurredAt: Timestamp.now(),
      });
      return;
    }

    if (stream.status === 'reconnecting' && staleSeconds >= STREAM_TIMEOUTS.endAfterSeconds) {
      await endStream({ body: { reason: 'heartbeat_timeout' } } as never, fakeResponse(), stream.id, 'heartbeat_timeout');
    }
  }));
}
