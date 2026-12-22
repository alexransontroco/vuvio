/**
 * acceptInvitation
 * Cloud Function (callable) that validates an invitation token and activates pilot status.
 *
 * SECURITY: This MUST run server-side. Never trust the frontend to perform this action.
 * The token and userId are verified here, not on the client.
 */
import { Request, Response } from 'express';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const db = getFirestore();

export async function acceptInvitation(req: Request, res: Response) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Verify Firebase Auth token ───────────────────────────────────────────────
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  let userId: string;
  let userEmail: string;
  try {
    const idToken = authHeader.slice(7);
    const decoded = await getAuth().verifyIdToken(idToken);
    userId = decoded.uid;
    userEmail = String(decoded.email || '').trim().toLowerCase();
    if (!userEmail || decoded.email_verified !== true) return res.status(403).json({ error: 'email_required', message: 'A verified email is required' });
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const { token } = req.body || {};
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: 'invalid-argument', message: 'token is required' });
  }

  // ── Look up invitation ───────────────────────────────────────────────────────
  const invSnap = await db
    .collection('creatorInvitations')
    .where('token', '==', token)
    .limit(1)
    .get();

  if (invSnap.empty) {
    return res.status(404).json({ error: 'not_found', message: 'Invitation not found' });
  }

  const invDoc = invSnap.docs[0];
  const inv = invDoc.data();

  // The token alone is not enough: the authenticated account must match the
  // invitation recipient. This prevents a forwarded link from activating the
  // pilot under an unrelated account.
  if (String(inv.email || '').trim().toLowerCase() !== userEmail) {
    return res.status(403).json({ error: 'email_mismatch', message: 'Invitation email does not match the authenticated account' });
  }

  // ── Validate status ──────────────────────────────────────────────────────────
  if (inv.status === 'used' || inv.usedAt) {
    return res.status(409).json({ error: 'used', message: 'Invitation already used' });
  }
  if (inv.status === 'revoked' || inv.revokedAt) {
    return res.status(409).json({ error: 'revoked', message: 'Invitation revoked' });
  }

  const expiresAt: Timestamp | undefined = inv.expiresAt;
  if (expiresAt && expiresAt.toDate() < new Date()) {
    return res.status(410).json({ error: 'expired', message: 'Invitation expired' });
  }

  // ── Atomic update ────────────────────────────────────────────────────────────
  const batch = db.batch();

  // Mark invitation as used
  batch.update(invDoc.ref, {
    status: 'used',
    usedAt: FieldValue.serverTimestamp(),
    linkedUserId: userId,
  });

  // Update pilot document
  if (inv.pilotId) {
    const pilotRef = db.collection('creatorPilots').doc(inv.pilotId);
    batch.update(pilotRef, {
      status: 'active',
      linkedUserId: userId,
      activatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  // Create pilots/{userId} entry for usePilotStatus hook
  const pilotStatusRef = db.collection('pilots').doc(userId);
  batch.set(pilotStatusRef, {
    userId,
    email: inv.email,
    source: inv.pilotId ? 'invitation' : 'direct',
    active: true,
    slug: inv.slug || null,
    activatedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });

  await batch.commit();

  return res.status(200).json({ success: true });
}
