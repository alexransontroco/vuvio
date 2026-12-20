import { createHash } from 'crypto';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';

const APP_URL = 'https://vuvio.app';

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

export async function confirmRegistration(req: Request, res: Response, token: string) {
  if (req.method !== 'GET') throw new ApiError('not_found', 'Route not found');

  if (!token || token.length < 10) {
    res.redirect(`${APP_URL}/watch?error=invalid_token`);
    return;
  }

  const tokenHash = sha256(token);
  const now = Timestamp.now();

  const snap = await db.collection('eventRegistrations')
    .where('token', '==', tokenHash)
    .where('confirmed', '==', false)
    .limit(1)
    .get();

  if (snap.empty) {
    res.redirect(`${APP_URL}/watch?error=invalid_or_expired_token`);
    return;
  }

  const docRef = snap.docs[0].ref;
  const data = snap.docs[0].data();

  // Check expiry
  const expiresAt = data.tokenExpiresAt as Timestamp | null;
  if (expiresAt && expiresAt.toMillis() < now.toMillis()) {
    res.redirect(`${APP_URL}/watch?error=token_expired`);
    return;
  }

  // Mark confirmed
  await docRef.update({
    confirmed: true,
    confirmedAt: FieldValue.serverTimestamp(),
    token: '', // clear the token
    updatedAt: FieldValue.serverTimestamp(),
  });

  const streamId = data.streamId as string;
  res.redirect(`${APP_URL}/event/${encodeURIComponent(streamId)}?confirmed=true`);
}
