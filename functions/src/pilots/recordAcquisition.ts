import { FieldValue } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { adminAuth, db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { asRecord, stringField } from '../shared/validation.js';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { validatePilotAttribution } from './validatePilotAttribution.js';
import type { StreamDocument } from '../types/stream.js';

export async function recordCreatorPilotAcquisition(req: Request, res: Response) {
  if (req.method !== 'POST') throw new ApiError('not_found', 'Route not found');
  const user = await authenticateUser(req);
  const body = asRecord(req.body);
  const streamId = stringField(body, 'streamId', { required: true, max: 160 });
  const rawRef = stringField(body, 'creatorRef', { required: true, max: 80 });
  if (!streamId || !rawRef) throw new ApiError('bad_request', 'streamId and creatorRef are required');

  const streamRef = db.collection('streams').doc(streamId);
  const userRef = db.collection('users').doc(user.uid);
  const authRecord = await adminAuth.getUser(user.uid);
  const accountCreatedAt = Date.parse(authRecord.metadata.creationTime);
  if (!Number.isFinite(accountCreatedAt)) throw new ApiError('forbidden', 'Account creation date unavailable');
  await db.runTransaction(async (tx) => {
    const [streamSnap, userSnap] = await Promise.all([tx.get(streamRef), tx.get(userRef)]);
    if (!streamSnap.exists || !userSnap.exists) throw new ApiError('not_found', 'Event or user not found');
    const stream = streamSnap.data() as StreamDocument;
    const validatedRef = await validatePilotAttribution(streamId, stream, rawRef);
    if (!validatedRef || user.uid === stream.creatorId) throw new ApiError('forbidden', 'Invalid Creator Pilot attribution');
    // The URL parameter alone is not evidence that this account came through the event.
    // Reconciliation binds a confirmed guest registration to the authenticated UID.
    const registrations = await tx.get(db.collection('eventRegistrations')
      .where('userId', '==', user.uid).where('streamId', '==', streamId));
    const hasConfirmedReferral = registrations.docs.some((registration) => {
      const data = registration.data();
      const registeredAt = data.createdAt?.toMillis?.();
      return data.confirmed === true && data.registeredAsGuest === true
        && typeof registeredAt === 'number' && registeredAt < accountCreatedAt
        && data.creatorRef === validatedRef && !data.unsubscribedAt && !data.mergedInto;
    });
    if (!hasConfirmedReferral) throw new ApiError('forbidden', 'Confirmed pre-account event registration required');
    const existing = userSnap.get('acquiredVia');
    if (existing) {
      if (existing.pilotSlug !== validatedRef || existing.streamId !== streamId) return;
      return;
    }
    tx.update(userRef, {
      acquiredVia: { pilotSlug: validatedRef, streamId, source: 'event_page', recordedAt: FieldValue.serverTimestamp() },
    });
  });
  res.json({ success: true });
}
