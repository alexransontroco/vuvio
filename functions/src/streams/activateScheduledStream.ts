import { FieldValue } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { createCloudflareClient } from '../cloudflare/cloudflareClient.js';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { addStreamEvent, streamRef } from './streamHelpers.js';
import { assertStatus } from './status.js';
import { getCloudflareEnv } from '../config/env.js';
import type { StreamDocument } from '../types/stream.js';

// Called by the creator when they're ready to go live from a scheduled stream.
// Provisions Cloudflare and moves status from 'scheduled' → 'preparing'.
export async function activateScheduledStream(req: Request, res: Response, streamId: string) {
  const user = await authenticateUser(req);
  const ref = streamRef(streamId);

  // B4+concurrent: use a transaction to atomically reserve the 'preparing' slot before
  // calling Cloudflare. Without this, two simultaneous requests would both read 'scheduled',
  // both provision a CF input, and produce one orphaned input.
  let idempotentPayload: Record<string, unknown> | null = null;
  let streamTitle = '';

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError('not_found', 'Stream not found');
    const stream = snap.data() as StreamDocument;
    if (stream.creatorId !== user.uid) throw new ApiError('forbidden', 'Only the creator can activate this stream');
    if (stream.visibility !== 'public') throw new ApiError('forbidden', 'Only public lives can be activated');

    // B4: idempotent early-return — a retry on a stream already in 'preparing' with a live
    // input avoids creating a second orphaned Cloudflare input.
    if (stream.status === 'preparing' && stream.cloudflareLiveInputId) {
      idempotentPayload = {
        stream: {
          id: streamId,
          status: 'preparing',
          cloudflareLiveInputId: stream.cloudflareLiveInputId,
          playbackUrl: stream.playbackUrl,
          hlsManifestUrl: stream.hlsManifestUrl,
        },
        ingest: { url: null, webRTCUrl: null, streamKey: null },
        idempotent: true,
      };
      return;
    }

    const conflict = assertStatus(stream.status, ['scheduled'], 'Activate');
    if (conflict) throw new ApiError('conflict', conflict);
    const cloudflare = getCloudflareEnv();
    if (!cloudflare.accountId || !cloudflare.apiToken) {
      throw new ApiError('server_error', 'Cloudflare Stream is not configured');
    }

    streamTitle = stream.title;
    // Atomically claim the slot: scheduled → preparing.
    // CF IDs are written in a separate update after provisioning completes.
    tx.update(ref, { status: 'preparing', updatedAt: FieldValue.serverTimestamp() });
  });

  if (idempotentPayload !== null) {
    res.json(idempotentPayload);
    return;
  }

  const cloudflare = await createCloudflareClient().createLiveInput({ streamId, title: streamTitle });
  const { liveInputId: cloudflareInputId, uid: cloudflareUid, playbackUrl, hlsManifestUrl, ingestUrl, streamKey } = cloudflare;

  await ref.update({
    cloudflareLiveInputId: cloudflareInputId,
    cloudflareUid,
    playbackUrl,
    hlsManifestUrl,
    updatedAt: FieldValue.serverTimestamp(),
  });

  addStreamEvent(streamId, {
    type: 'stream_activated',
    userId: user.uid,
    anonymousSessionId: null,
    source: 'direct',
    metadata: {},
  });

  res.json({
    stream: { id: streamId, status: 'preparing', cloudflareLiveInputId: cloudflareInputId, playbackUrl, hlsManifestUrl },
    ingest: { url: ingestUrl, webRTCUrl: cloudflare.webRTCUrl, streamKey },
  });
}
