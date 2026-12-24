import { FieldValue } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { collections, db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { verifyCloudflareWebhook } from './verifyCloudflareWebhook.js';
import { addStreamEvent } from '../streams/streamHelpers.js';
import { endStream } from '../streams/endStream.js';
import { getCloudflareEnv } from '../config/env.js';
import { createCloudflareClient } from './cloudflareClient.js';
import { sendEmail } from '../events/emailService.js';
import { liveStartedEmail } from '../events/emailTemplates.js';
import type { StreamDocument } from '../types/stream.js';

const APP_URL = process.env.VUVIO_PUBLIC_URL?.trim().replace(/\/$/, '') || 'https://vuvio.app';

const eventMap: Record<string, string> = {
  'live_input.connected': 'input_connected',
  'live_input.disconnected': 'input_disconnected',
  'live_input.started': 'live_started',
  'live_input.ended': 'live_ended',
  'video.ready': 'video_ready',
  'video.errored': 'error',
};

function fakeResponse() {
  return {
    json: () => undefined,
    status: () => ({ json: () => undefined }),
  } as never;
}

function extractEvent(body: Record<string, unknown>) {
  const id = String(body.id ?? body.eventId ?? body.uid ?? `${body.type ?? 'unknown'}-${Date.now()}`);
  const type = String(body.type ?? body.event ?? body.name ?? 'unknown');
  const data = (body.data && typeof body.data === 'object' ? body.data : body) as Record<string, unknown>;
  const meta = data.meta && typeof data.meta === 'object' ? data.meta as Record<string, unknown> : {};
  const streamId = String(data.streamId ?? meta.streamId ?? body.streamId ?? '');
  return { id, type, mapped: eventMap[type] ?? type, streamId, data };
}

function extractLiveInputUid(body: Record<string, unknown>, data: Record<string, unknown>) {
  const meta = data.meta && typeof data.meta === 'object' ? data.meta as Record<string, unknown> : {};
  return String(
    data.liveInput
    ?? data.liveInputUid
    ?? data.live_input
    ?? data.live_input_uid
    ?? meta.liveInput
    ?? meta.liveInputUid
    ?? body.liveInput
    ?? body.liveInputUid
    ?? body.live_input
    ?? body.live_input_uid
    ?? ''
  );
}

export async function cloudflareWebhook(req: Request, res: Response) {
  const signature = req.header('cf-webhook-signature') ?? req.header('webhook-signature') ?? req.header('x-cloudflare-signature') ?? undefined;
  if (!verifyCloudflareWebhook(req.rawBody, signature)) throw new ApiError('forbidden', 'Invalid webhook signature');

  const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
  const event = extractEvent(body);
  const eventRef = db.collection(collections.webhookEvents).doc(event.id);

  const accepted = await db.runTransaction(async (tx) => {
    const existing = await tx.get(eventRef);
    if (existing.exists) return false;
    tx.set(eventRef, {
      id: event.id,
      type: event.type,
      mappedType: event.mapped,
      streamId: event.streamId || null,
      receivedAt: FieldValue.serverTimestamp(),
      processedAt: null,
    });
    return true;
  });

  if (!accepted) {
    res.status(200).json({ accepted: true, deduped: true });
    return;
  }

  if (event.mapped === 'video_ready') {
    const { customerCode } = getCloudflareEnv();
    const recordingUid = String(body.uid ?? '');
    const liveInputUid = extractLiveInputUid(body, event.data);
    console.log(`[cloudflare-webhook] video.ready — recordingUid=${recordingUid} liveInputUid=${liveInputUid}`);
    const recordingUrl = recordingUid
      ? `https://customer-${customerCode}.cloudflarestream.com/${recordingUid}/manifest/video.m3u8`
      : '';
    if (recordingUid) {
      // Try cloudflareLiveInputId first, then liveInputId (set by WatchPage frontend)
      let snap = await db.collection('activeLives')
        .where('cloudflareLiveInputId', '==', liveInputUid)
        .limit(1)
        .get();
      if (snap.empty && liveInputUid) {
        snap = await db.collection('activeLives')
          .where('liveInputId', '==', liveInputUid)
          .limit(1)
          .get();
      }
      if (!snap.empty) {
        const liveRef = snap.docs[0].ref;
        const liveData = snap.docs[0].data() as { cloudflareLiveInputId?: string | null; liveInputId?: string | null; replayCleanupPending?: boolean };
        await liveRef.set(
          { replayUrl: recordingUrl, replayThumbnailUrl: typeof event.data.thumbnail === 'string' ? event.data.thumbnail : '', recordingStatus: 'ready', recordingUid, cloudflareVideoId: recordingUid, updatedAt: FieldValue.serverTimestamp(), replayCleanupPending: false },
          { merge: true }
        );
        const liveInputId = typeof liveData.cloudflareLiveInputId === 'string' && liveData.cloudflareLiveInputId
          ? liveData.cloudflareLiveInputId
          : typeof liveData.liveInputId === 'string' && liveData.liveInputId
            ? liveData.liveInputId
            : liveInputUid;
        if (liveInputId && liveData.replayCleanupPending !== false) {
          await createCloudflareClient().deleteLiveInput(liveInputId).catch((err) => {
            console.warn(`[cloudflare-webhook] failed to delete live input ${liveInputId}:`, err instanceof Error ? err.message : err);
          });
        }
        console.log(`[cloudflare-webhook] video.ready saved for liveInput=${liveInputUid} uid=${recordingUid}`);
      } else {
        console.warn(`[cloudflare-webhook] video.ready — no activeLives doc found for liveInputUid=${liveInputUid} recordingUid=${recordingUid}`);
      }
    }
  }

  if (event.streamId) {
    const streamRef = db.collection(collections.streams).doc(event.streamId);

    // B1: guard backward state — only advance to 'connecting' from 'preparing'/'connecting'
    if (event.mapped === 'input_connected' || event.mapped === 'live_started') {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(streamRef);
        if (!snap.exists) return;
        const currentStatus = (snap.data() as StreamDocument).status;
        if (currentStatus === 'preparing' || currentStatus === 'connecting') {
          tx.update(streamRef, { status: 'connecting', updatedAt: FieldValue.serverTimestamp() });
        } else {
          console.log(`[cloudflare-webhook] skipping backward status update: ${event.mapped} while status=${currentStatus}`);
        }
      });
    }

    // B2: notify registered subscribers when Cloudflare confirms live started
    if (event.mapped === 'live_started') {
      const capturedStreamId = event.streamId;
      const streamSnap = await db.collection(collections.streams).doc(capturedStreamId).get();
      const streamData = streamSnap.data() as StreamDocument | undefined;
      if (streamData) {
        const streamTitle = streamData.title;
        const creatorId = streamData.creatorId;
        Promise.resolve().then(async () => {
          let creatorName = '';
          try {
            const userSnap = await db.collection(collections.users).doc(creatorId).get();
            if (userSnap.exists) {
              creatorName = String((userSnap.data() as Record<string, unknown>).displayName ?? '');
            }
          } catch { /* ignore */ }

          const registrationSnap = await db.collection('eventRegistrations')
            .where('streamId', '==', capturedStreamId)
            .where('confirmed', '==', true)
            .where('notifyOnStart', '==', true)
            .where('liveStartSent', '==', false)
            .get();

          const watchUrl = `${APP_URL}/watch?live=${encodeURIComponent(capturedStreamId)}&mode=view`;
          for (const regDoc of registrationSnap.docs) {
            const reg = regDoc.data();
            if (reg.unsubscribedAt) continue;
            await sendEmail({
              to: reg.email as string,
              subject: `${streamTitle} is live now!`,
              html: liveStartedEmail({ streamTitle, creatorName, watchUrl }),
              idempotencyKey: `live-start-${regDoc.id}`,
            });
            await regDoc.ref.update({ liveStartSent: true });
          }
        }).catch((err) => {
          console.error(`[cloudflare-webhook] live-start email error for stream ${capturedStreamId}:`, err);
        });
      }
    }

    if (event.mapped === 'input_disconnected') {
      await streamRef.set({ networkStatus: 'disconnected', updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    if (event.mapped === 'live_ended') {
      await endStream({ body: { reason: 'cloudflare_ended' } } as never, fakeResponse(), event.streamId, 'cloudflare_ended');
    }
    addStreamEvent(event.streamId, {
      type: event.mapped === 'live_ended' ? 'stream_ended' : event.mapped === 'input_disconnected' ? 'connection_lost' : 'heartbeat',
      userId: null,
      anonymousSessionId: null,
      source: 'direct',
      metadata: { cloudflareEventType: event.type, mappedType: event.mapped },
    });
  }

  await eventRef.update({ processedAt: FieldValue.serverTimestamp() });
  res.status(202).json({ accepted: true });
}
