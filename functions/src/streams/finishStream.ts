import { FieldValue } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { asRecord } from '../shared/validation.js';
import { streamRef } from './streamHelpers.js';

export async function finishStream(req: Request, res: Response, streamId: string) {
  const user = await authenticateUser(req);
  const body = req.body ? asRecord(req.body) : {};
  const reason = typeof body.reason === 'string' ? body.reason : 'creator_finished';
  const rawStats = body.stats && typeof body.stats === 'object' && !Array.isArray(body.stats)
    ? body.stats as Record<string, unknown>
    : {};
  const stats = Object.fromEntries(
    ['durationSeconds', 'broadcastDurationSeconds', 'totalUniqueViewers', 'peakViewerCount', 'commentCount', 'starCount']
      .filter((key) => Number.isFinite(rawStats[key]) && Number(rawStats[key]) >= 0)
      .map((key) => [key, Math.floor(Number(rawStats[key]))]),
  );

  const streamRefDoc = streamRef(streamId);
  const activeLiveRef = db.collection('activeLives').doc(streamId);
  const [streamSnap, activeLiveSnap] = await Promise.all([streamRefDoc.get(), activeLiveRef.get()]);
  const snap = streamSnap.exists ? streamSnap : activeLiveSnap;
  if (!snap.exists) throw new ApiError('not_found', 'Stream not found');

  const stream = snap.data() as { creatorId?: string; creatorUid?: string; cloudflareLiveInputId?: string | null; liveInputId?: string | null; status?: string };
  const creatorId = stream.creatorId ?? stream.creatorUid ?? null;
  if (creatorId !== user.uid) throw new ApiError('forbidden', 'Only the creator can finish this stream');

  await db.runTransaction(async (tx) => {
    const current = await tx.get(snap.ref);
    if (!current.exists) throw new ApiError('not_found', 'Stream not found');
    const currentData = current.data() as { status?: string };
    if (['completed', 'failed', 'cancelled'].includes(currentData.status ?? '')) {
      if (Object.keys(stats).length) {
        tx.update(snap.ref, { ...stats, updatedAt: FieldValue.serverTimestamp() });
      }
      return;
    }

    tx.update(snap.ref, {
      status: 'completed',
      endedAt: FieldValue.serverTimestamp(),
      currentViewerCount: 0,
      updatedAt: FieldValue.serverTimestamp(),
      endReason: reason,
      replayCleanupPending: true,
      ...stats,
    });
  });

  res.json({ stream: { id: streamId, status: 'completed' } });
}
