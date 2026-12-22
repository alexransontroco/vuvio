/**
 * manageInvitations
 * Server-side invitation management for the Creator Pilot Program.
 *
 * SECURITY: All write operations run server-side (admin-only via requireAdmin).
 * Token generation uses crypto.randomUUID() — never the client.
 *
 * Routes:
 *   POST /api/pilots/invitations/create  → createInvitation
 *   POST /api/pilots/invitations/revoke  → revokeInvitation
 *   POST /api/pilots/invitations/renew   → renewInvitation
 */
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import * as crypto from 'crypto';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { ApiError } from '../shared/errors.js';

const db = getFirestore();

function generateToken(): string {
  return crypto.randomUUID().replace(/-/g, '');
}

function expiresAtDate(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d;
}

function sanitize(str: unknown, max: number): string {
  return String(str || '').trim().slice(0, max);
}

function validateEmail(email: string): boolean {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);
}

// ── Create invitation ─────────────────────────────────────────────────────────

/**
 * POST /api/pilots/invitations/create
 * Body: { pilotId, email, lang, hasExistingAccount? }
 * Admin-only. Checks for existing non-revoked/non-expired invitation for same email.
 * Returns { success: true, invitationId, token }
 */
export async function createInvitation(req: Request, res: Response) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  await requireAdmin(req);

  const body = req.body || {};
  const pilotId = sanitize(body.pilotId, 128);
  const email = sanitize(body.email, 254).toLowerCase();
  const lang = body.lang === 'en' ? 'en' : 'fr';
  const hasExistingAccount = Boolean(body.hasExistingAccount);

  if (!pilotId) return res.status(400).json({ error: 'invalid-argument', field: 'pilotId', message: 'pilotId is required' });
  if (!email || !validateEmail(email)) return res.status(400).json({ error: 'invalid-argument', field: 'email', message: 'Valid email is required' });

  // ── Check for existing non-revoked, non-expired invitation ──────────────────
  const now = Timestamp.now();
  const existing = await db
    .collection('creatorInvitations')
    .where('email', '==', email)
    .where('status', 'in', ['pending', 'sent'])
    .limit(1)
    .get();

  if (!existing.empty) {
    const inv = existing.docs[0].data();
    const expiry: Timestamp | undefined = inv.expiresAt;
    // Only block if still valid (not expired)
    if (!expiry || expiry.toDate() > now.toDate()) {
      return res.status(409).json({
        error: 'duplicate',
        message: `A pending invitation already exists for ${email}`,
        invitationId: existing.docs[0].id,
      });
    }
  }

  // ── Verify pilot doc exists ──────────────────────────────────────────────────
  const pilotDoc = await db.collection('creatorPilots').doc(pilotId).get();
  if (!pilotDoc.exists) {
    return res.status(404).json({ error: 'not_found', message: `Pilot ${pilotId} not found` });
  }

  const token = generateToken();
  const expiresAt = Timestamp.fromDate(expiresAtDate());

  const invData = {
    pilotId,
    email,
    lang,
    hasExistingAccount,
    token,
    status: 'pending',
    expiresAt,
    usedAt: null,
    revokedAt: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  const ref = await db.collection('creatorInvitations').add(invData);

  return res.status(200).json({ success: true, invitationId: ref.id, token });
}

// ── Revoke invitation ─────────────────────────────────────────────────────────

/**
 * POST /api/pilots/invitations/revoke
 * Body: { invitationId }
 * Admin-only. Sets status=revoked, revokedAt=now.
 */
export async function revokeInvitation(req: Request, res: Response) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  await requireAdmin(req);

  const { invitationId } = req.body || {};
  if (!invitationId || typeof invitationId !== 'string') {
    return res.status(400).json({ error: 'invalid-argument', message: 'invitationId is required' });
  }

  const invRef = db.collection('creatorInvitations').doc(invitationId);
  const invDoc = await invRef.get();
  if (!invDoc.exists) {
    return res.status(404).json({ error: 'not_found', message: 'Invitation not found' });
  }

  const inv = invDoc.data()!;
  if (inv.status === 'used') {
    return res.status(409).json({ error: 'conflict', message: 'Cannot revoke an already-used invitation' });
  }

  await invRef.update({
    status: 'revoked',
    revokedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return res.status(200).json({ success: true });
}

// ── Renew invitation ──────────────────────────────────────────────────────────

/**
 * POST /api/pilots/invitations/renew
 * Body: { invitationId }
 * Admin-only. Revokes old token, issues new one with 7-day expiry.
 * Returns { success: true, invitationId (same), token (new) }
 */
export async function renewInvitation(req: Request, res: Response) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  await requireAdmin(req);

  const { invitationId } = req.body || {};
  if (!invitationId || typeof invitationId !== 'string') {
    return res.status(400).json({ error: 'invalid-argument', message: 'invitationId is required' });
  }

  const invRef = db.collection('creatorInvitations').doc(invitationId);
  const invDoc = await invRef.get();
  if (!invDoc.exists) {
    return res.status(404).json({ error: 'not_found', message: 'Invitation not found' });
  }

  const inv = invDoc.data()!;
  if (inv.status === 'used') {
    return res.status(409).json({ error: 'conflict', message: 'Cannot renew an already-used invitation' });
  }
  if (inv.status === 'revoked') {
    return res.status(409).json({ error: 'conflict', message: 'Cannot renew a revoked invitation — create a new one instead' });
  }

  const newToken = generateToken();
  const newExpiresAt = Timestamp.fromDate(expiresAtDate());

  await invRef.update({
    token: newToken,
    expiresAt: newExpiresAt,
    status: 'pending',
    revokedAt: null,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return res.status(200).json({ success: true, invitationId, token: newToken });
}
