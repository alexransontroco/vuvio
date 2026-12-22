import { createHash, randomUUID } from 'crypto';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { db, collections } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { asRecord, stringField } from '../shared/validation.js';
import type { StreamDocument } from '../types/stream.js';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { sendEmail } from './emailService.js';
import { confirmationEmail } from './emailTemplates.js';
import { validatePilotAttribution } from '../pilots/validatePilotAttribution.js';
import { appUrlForRequest } from './appUrl.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CREATOR_REF_REGEX = /^[a-zA-Z0-9._-]{1,80}$/;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, 254);
}

async function checkRateLimit(ip: string): Promise<boolean> {
  if (!ip || ip === '127.0.0.1' || ip === '::1') return true; // allow localhost
  const key = sha256(ip).slice(0, 32);
  const ref = db.collection('registrationRateLimit').doc(key);
  const now = Date.now();

  try {
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        tx.set(ref, { count: 1, windowStart: now, updatedAt: FieldValue.serverTimestamp() });
        return true;
      }
      const data = snap.data()!;
      const windowStart = data.windowStart as number ?? 0;
      if (now - windowStart > RATE_LIMIT_WINDOW_MS) {
        tx.set(ref, { count: 1, windowStart: now, updatedAt: FieldValue.serverTimestamp() });
        return true;
      }
      const count = (data.count as number) ?? 0;
      if (count >= RATE_LIMIT_MAX) return false;
      tx.update(ref, { count: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
      return true;
    });
    return result;
  } catch (err) {
    console.error('[registerForEvent] Rate limit check failed:', err);
    return true; // fail open to avoid blocking legitimate users
  }
}

export async function registerForEvent(req: Request, res: Response, streamId: string) {
  if (req.method !== 'POST') throw new ApiError('not_found', 'Route not found');

  const body = asRecord(req.body);
  const authorization = req.header('authorization') ?? req.header('Authorization') ?? '';
  const authenticatedUser = /^Bearer\s+.+$/i.test(authorization) ? await authenticateUser(req) : null;
  const rawEmail = authenticatedUser?.token.email ?? stringField(body, 'email', { required: true, max: 254 });
  if (!rawEmail) throw new ApiError('bad_request', 'email is required');

  const email = normalizeEmail(rawEmail);
  if (!EMAIL_REGEX.test(email)) throw new ApiError('bad_request', 'Invalid email address');

  const notifyOnStart = typeof body.notifyOnStart === 'boolean' ? body.notifyOnStart : true;
  // marketingConsent no longer collected from frontend — stored as false for backward compatibility
  const marketingConsent = false;
  const rawRef = stringField(body, 'creatorRef', { max: 80 });
  let creatorRef: string | null = null;

  // Rate limiting by IP
  const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || '';
  const allowed = await checkRateLimit(clientIp);
  if (!allowed) {
    // Return success to avoid revealing rate limit
    res.json({ success: true, message: 'Check your inbox to confirm your spot' });
    return;
  }

  // Load stream
  const streamSnap = await db.collection(collections.streams).doc(streamId).get();
  if (!streamSnap.exists) throw new ApiError('not_found', 'Stream not found');
  const stream = streamSnap.data() as StreamDocument;
  creatorRef = await validatePilotAttribution(streamId, stream, rawRef);
  if (stream.status !== 'scheduled') {
    // Not scheduled — still respond 200 to avoid leaking status
    res.json({ success: true, message: 'Check your inbox to confirm your spot' });
    return;
  }
  if (stream.visibility !== 'public') {
    res.json({ success: true, message: 'Check your inbox to confirm your spot' });
    return;
  }

  const emailHash = sha256(email);

  // Reuse a prior email registration when the visitor later creates an account.
  const registrationsQuery = db.collection('eventRegistrations')
    .where('emailHash', '==', emailHash)
    .where('streamId', '==', streamId).limit(10);
  const existing = await registrationsQuery.get();

  if (!existing.empty) {
    const registration = existing.docs[0];
    const registrationData = registration.data();
    if (authenticatedUser) {
      await db.runTransaction(async (tx) => {
        const fresh = await tx.get(registration.ref);
        if (!fresh.exists) return;
        const current = fresh.data()!;
        tx.update(registration.ref, {
        confirmed: true,
        confirmedAt: current.confirmedAt ?? FieldValue.serverTimestamp(),
        notifyOnStart,
        unsubscribedAt: null,
        userId: authenticatedUser.uid,
        creatorRef: current.creatorRef || creatorRef,
        updatedAt: FieldValue.serverTimestamp(),
        });
      });
    } else if (registrationData.unsubscribedAt) {
      await registration.ref.update({
        unsubscribedAt: null,
        notifyOnStart,
        creatorRef: registrationData.creatorRef || creatorRef,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    // Do not create another registration or send another confirmation email.
    res.json({ success: true, message: 'Check your inbox to confirm your spot' });
    return;
  }

  if (authenticatedUser) {
    const registrationId = sha256(`${streamId}:${authenticatedUser.uid}`).slice(0, 40);
    const registrationRef = db.collection('eventRegistrations').doc(`account-${registrationId}`);
    await db.runTransaction(async (tx) => {
      const current = await tx.get(registrationRef);
      const currentData = current.data();
      tx.set(registrationRef, {
        streamId,
        email,
        emailHash,
        userId: authenticatedUser.uid,
        confirmed: true,
        confirmedAt: currentData?.confirmedAt ?? FieldValue.serverTimestamp(),
        token: null,
        tokenExpiresAt: null,
        notifyOnStart,
        marketingConsent: false,
        creatorRef: currentData?.creatorRef || creatorRef,
        reminders60Sent: currentData?.reminders60Sent ?? false,
        reminders15Sent: currentData?.reminders15Sent ?? false,
        liveStartSent: currentData?.liveStartSent ?? false,
        cancelSent: currentData?.cancelSent ?? false,
        rescheduleSent: currentData?.rescheduleSent ?? false,
        rescheduleSentForTs: currentData?.rescheduleSentForTs ?? null,
        unsubscribedAt: null,
        createdAt: currentData?.createdAt ?? FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
    });
    res.json({ success: true, registered: true });
    return;
  }

  // Generate token
  const tokenPlain = randomUUID();
  const tokenHash = sha256(tokenPlain);
  const cancelToken = randomUUID();
  const tokenExpiresAt = Timestamp.fromMillis(Date.now() + 72 * 60 * 60 * 1000);

  // Store registration
  const regRef = db.collection('eventRegistrations').doc(`guest-${sha256(`${streamId}:${emailHash}`).slice(0, 40)}`);
  const created = await db.runTransaction(async (tx) => {
    const matches = await tx.get(registrationsQuery);
    if (!matches.empty) return false;
    const current = await tx.get(regRef);
    if (current.exists) return false;
    tx.create(regRef, {
    streamId,
    email,
    emailHash,
    confirmed: false,
    registeredAsGuest: true,
    token: tokenHash,
    tokenExpiresAt,
    cancelTokenHash: sha256(cancelToken),
    cancelTokenExpiresAt: Timestamp.fromMillis(Date.now() + 365 * 24 * 60 * 60 * 1000),
    notifyOnStart,
    marketingConsent,
    creatorRef,
    reminders60Sent: false,
    reminders15Sent: false,
    liveStartSent: false,
    cancelSent: false,
    rescheduleSent: false,
    rescheduleSentForTs: null,
    unsubscribedAt: null,
    createdAt: FieldValue.serverTimestamp(),
    confirmedAt: null,
    });
    return true;
  });
  if (!created) {
    res.json({ success: true, message: 'Check your inbox to confirm your spot' });
    return;
  }

  // Send confirmation email
  const appUrl = appUrlForRequest(req);
  const confirmUrl = `${appUrl}/api/events/confirm/${encodeURIComponent(tokenPlain)}`;
  const scheduledAt = stream.scheduledStartAt?.toDate() ?? new Date();

  // Load creator name
  let creatorName = 'the creator';
  try {
    const userSnap = await db.collection(collections.users).doc(stream.creatorId).get();
    if (userSnap.exists) {
      const user = userSnap.data() as Record<string, unknown>;
      creatorName = String(user.displayName || user.username || creatorName);
    }
  } catch { /* ignore */ }

  await sendEmail({
    to: email,
    subject: `Confirm your spot for "${stream.title}"`,
    html: confirmationEmail({
      streamTitle: stream.title,
      creatorName,
      confirmUrl,
      scheduledAt,
      appUrl,
    }),
    idempotencyKey: `confirm-${regRef.id}`,
  });

  res.json({ success: true, message: 'Check your inbox to confirm your spot', cancelToken });
}

export async function getEventRegistration(req: Request, res: Response, streamId: string) {
  const user = await authenticateUser(req);
  const email = normalizeEmail(String(user.token.email ?? ''));
  if (!email) throw new ApiError('bad_request', 'Account email is unavailable');

  const matches = await db.collection('eventRegistrations')
    .where('emailHash', '==', sha256(email))
    .where('streamId', '==', streamId)
    .limit(10)
    .get();

  const selected = matches.docs.find((doc) => !doc.get('mergedInto')) ?? matches.docs[0];
  const data = selected?.data() ?? null;
  const registered = Boolean(data?.confirmed && data?.notifyOnStart && !data?.unsubscribedAt);
  res.json({
    registered,
    pending: Boolean(data && !data.confirmed && !data.unsubscribedAt),
    notifyOnStart: data
      ? Boolean(data.notifyOnStart && !data.unsubscribedAt)
      : true,
  });
}

export async function reconcileEventRegistration(req: Request, res: Response, streamId: string) {
  const user = await authenticateUser(req);
  const email = normalizeEmail(String(user.token.email ?? ''));
  if (!email) throw new ApiError('bad_request', 'Account email is unavailable');

  const registrations = await db.collection('eventRegistrations')
    .where('emailHash', '==', sha256(email))
    .where('streamId', '==', streamId)
    .limit(5)
    .get();

  if (registrations.empty) {
    res.json({ reconciled: false });
    return;
  }

  const selected = registrations.docs.find((doc) => doc.get('confirmed') && !doc.get('unsubscribedAt'))
    ?? registrations.docs[0];
  const batch = db.batch();
  batch.update(selected.ref, {
    userId: user.uid,
    // Attribution is immutable once accepted by registration.
    creatorRef: selected.get('creatorRef') || null,
    updatedAt: FieldValue.serverTimestamp(),
  });
  for (const duplicate of registrations.docs) {
    if (duplicate.id !== selected.id) {
      batch.update(duplicate.ref, {
        mergedInto: selected.id,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }
  await batch.commit();
  res.json({ reconciled: true, registrationId: selected.id });
}
