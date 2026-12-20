import { createHash } from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { asRecord, stringField } from '../shared/validation.js';
import { authenticateUser } from '../middleware/authenticateUser.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

export async function unregisterFromEvent(req: Request, res: Response, streamId: string) {
  if (req.method !== 'POST') throw new ApiError('not_found', 'Route not found');

  const body = asRecord(req.body);
  const authorization = req.header('authorization') ?? req.header('Authorization') ?? '';
  const hasBearer = /^Bearer\s+.+$/i.test(authorization);
  const authenticatedUser = hasBearer ? await authenticateUser(req) : null;
  const cancelToken = stringField(body, 'cancelToken', { max: 128 });
  if (!authenticatedUser && !cancelToken) throw new ApiError('unauthenticated', 'Account or cancellation token required');

  let snap;
  if (authenticatedUser) {
    snap = await db.collection('eventRegistrations')
      .where('userId', '==', authenticatedUser.uid)
      .where('streamId', '==', streamId)
      .where('confirmed', '==', true).limit(10).get();
  } else {
    const tokenHash = sha256(cancelToken!);
    snap = await db.collection('eventRegistrations')
      .where('cancelTokenHash', '==', tokenHash)
      .where('streamId', '==', streamId).limit(2).get();
  }

  if (!snap.empty) {
    const doc = snap.docs[0];
    const data = doc.data();
    const expiresAt = data.cancelTokenExpiresAt?.toMillis?.() ?? 0;
    if (!authenticatedUser && (!expiresAt || expiresAt <= Date.now() || data.cancelTokenHash !== sha256(cancelToken!))) {
      res.json({ success: true });
      return;
    }
    // Only update if not already unsubscribed
    if (!data.unsubscribedAt) {
      await doc.ref.update({
        unsubscribedAt: FieldValue.serverTimestamp(),
        cancelTokenHash: FieldValue.delete(),
        cancelTokenExpiresAt: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  // Always respond 200 — do not reveal whether registration existed
  res.json({ success: true });
}
