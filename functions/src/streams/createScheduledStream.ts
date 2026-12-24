import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { collections, db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { asRecord, parseApproximateLocation, parseEnvironment, parseVisibility, stringArray, stringField } from '../shared/validation.js';
import { assertGearOwnership } from '../gear/gearHelpers.js';
import { initializeStats } from '../analytics/stats.js';
import { addStreamEvent } from './streamHelpers.js';
import { sendEmail } from '../events/emailService.js';
import { rescheduleEmail } from '../events/emailTemplates.js';
import type { StreamDocument } from '../types/stream.js';

const APP_URL = process.env.VUVIO_PUBLIC_URL?.trim().replace(/\/$/, '') || 'https://vuvio.app';

function parseScheduledStartAt(value: unknown) {
  if (typeof value !== 'string') throw new ApiError('bad_request', 'scheduledStartAt is required');
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new ApiError('bad_request', 'scheduledStartAt is invalid');
  if (date.getTime() < Date.now() + 5 * 60 * 1000) {
    throw new ApiError('bad_request', 'scheduledStartAt must be at least 5 minutes from now');
  }
  return Timestamp.fromDate(date);
}

export async function createScheduledStream(req: Request, res: Response) {
  const user = await authenticateUser(req);
  const body = asRecord(req.body);
  const title = stringField(body, 'title', { required: true, max: 120 })!;
  const category = stringField(body, 'category', { required: true, max: 64 })!;
  const description = stringField(body, 'description', { max: 500 }) ?? null;
  const scheduledStartAt = parseScheduledStartAt(body.scheduledStartAt);
  const environment = parseEnvironment(body.environment);
  const visibility = parseVisibility(body.visibility);
  const gearIds = await assertGearOwnership(user.uid, stringArray(body, 'gearIds', 20));
  const subcategories = stringArray(body, 'subcategories', 8);
  const languages = stringArray(body, 'languages', 6, 12);
  const approximateLocation = parseApproximateLocation(body);
  const city = stringField(body, 'city', { max: 80 }) ?? null;
  const countryCode = stringField(body, 'countryCode', { max: 2 })?.toUpperCase() ?? null;
  const thumbnailUrl = stringField(body, 'thumbnailUrl', { max: 500 }) ?? null;
  const estimatedDurationMinutes = typeof body.estimatedDurationMinutes === 'number'
    ? Math.min(Math.max(Math.round(body.estimatedDurationMinutes), 1), 480)
    : null;

  const ref = db.collection(collections.streams).doc();
  const now = FieldValue.serverTimestamp();

  const stream: Omit<StreamDocument, 'createdAt' | 'updatedAt'> & { createdAt: FieldValue; updatedAt: FieldValue } = {
    id: ref.id,
    creatorId: user.uid,
    title,
    description,
    category,
    subcategories,
    environment,
    status: 'scheduled',
    visibility,
    countryCode,
    city,
    approximateLocation,
    languages: languages.length ? languages : ['en'],
    cloudflareLiveInputId: null,
    cloudflareUid: null,
    playbackUrl: null,
    hlsManifestUrl: null,
    scheduledStartAt,
    startedAt: null,
    endedAt: null,
    lastHeartbeatAt: null,
    durationSeconds: 0,
    currentViewerCount: 0,
    peakViewerCount: 0,
    totalUniqueViewers: 0,
    thumbnailUrl,
    estimatedDurationMinutes,
    gearIds,
    networkStatus: 'unknown',
    interruptionCount: 0,
    disconnectedSeconds: 0,
    moderationStatus: 'pending',
    recommendationStatus: 'eligible',
    createdAt: now,
    updatedAt: now,
  };

  await ref.set(stream);
  await initializeStats(ref.id);
  addStreamEvent(ref.id, {
    type: 'stream_scheduled',
    userId: user.uid,
    anonymousSessionId: null,
    source: 'direct',
    metadata: {},
  });

  res.status(201).json({
    stream: {
      id: ref.id,
      status: 'scheduled',
      scheduledStartAt,
    },
  });
}


export async function updateScheduledStream(req: Request, res: Response, streamId: string) {
  const user = await authenticateUser(req);
  const body = asRecord(req.body);
  const title = stringField(body, 'title', { required: true, max: 120 })!;
  const category = stringField(body, 'category', { required: true, max: 64 })!;
  const scheduledStartAt = parseScheduledStartAt(body.scheduledStartAt);
  const environment = parseEnvironment(body.environment);
  const visibility = parseVisibility(body.visibility);
  const description = stringField(body, 'description', { max: 500 }) ?? null;
  const city = stringField(body, 'city', { max: 80 }) ?? null;
  const thumbnailUrl = stringField(body, 'thumbnailUrl', { max: 500 }) ?? null;
  const estimatedDurationMinutes = typeof body.estimatedDurationMinutes === 'number'
    ? Math.min(Math.max(Math.round(body.estimatedDurationMinutes), 1), 480) : null;
  const ref = db.collection(collections.streams).doc(streamId);
  let creatorId = '';
  let streamTitle = '';
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new ApiError('not_found', 'Stream not found');
    const stream = snap.data() as StreamDocument;
    if (stream.creatorId !== user.uid) throw new ApiError('forbidden', 'Not your stream');
    if (stream.status !== 'scheduled') throw new ApiError('bad_request', 'Only scheduled streams can be edited');
    creatorId = stream.creatorId;
    streamTitle = stream.title;
    tx.update(ref, { title, category, scheduledStartAt, environment, visibility, description, city,
      thumbnailUrl, estimatedDurationMinutes, updatedAt: FieldValue.serverTimestamp() });
  });

  // B5: notify registered subscribers of the rescheduled date in background
  const capturedStreamId = streamId;
  const newDate = scheduledStartAt.toDate();
  Promise.resolve().then(async () => {
    let creatorName = '';
    try {
      const userSnap = await db.collection(collections.users).doc(creatorId).get();
      if (userSnap.exists) {
        creatorName = String((userSnap.data() as Record<string, unknown>).displayName ?? '');
      }
    } catch { /* ignore */ }

    // Fetch ALL confirmed registrations — rescheduleSentForTs tracks the last notified
    // timestamp so each distinct reschedule date triggers a new notification.
    const registrationSnap = await db.collection('eventRegistrations')
      .where('streamId', '==', capturedStreamId)
      .where('confirmed', '==', true)
      .get();

    const eventUrl = `${APP_URL}/event/${encodeURIComponent(capturedStreamId)}`;
    const newTs = scheduledStartAt.toMillis();
    for (const regDoc of registrationSnap.docs) {
      const reg = regDoc.data();
      if (reg.unsubscribedAt) continue;
      // Skip if this exact reschedule date was already notified (idempotency per timestamp)
      if (Number(reg.rescheduleSentForTs) === newTs) continue;
      await sendEmail({
        to: reg.email as string,
        subject: `${streamTitle} has been rescheduled`,
        html: rescheduleEmail({ streamTitle, creatorName, eventUrl, newScheduledAt: newDate }),
        idempotencyKey: `reschedule-${regDoc.id}-${newTs}`,
      });
      await regDoc.ref.update({ rescheduleSentForTs: newTs });
    }
  }).catch((err) => {
    console.error(`[updateScheduledStream] reschedule email error for stream ${capturedStreamId}:`, err);
  });

  res.json({ stream: { id: streamId, status: 'scheduled', scheduledStartAt } });
}
