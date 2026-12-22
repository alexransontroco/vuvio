import type { Request, Response } from 'express';
import { getFirestore } from 'firebase-admin/firestore';

const TOKEN_RE = /^[a-f0-9]{32}$/i;

/** Public token exchange for /join. Returns only the fields needed by that page. */
export async function previewInvitation(req: Request, res: Response) {
  res.set('Cache-Control', 'no-store');
  const token = req.body?.token;
  if (typeof token !== 'string' || !TOKEN_RE.test(token)) {
    return res.status(404).json({ error: 'not_found' });
  }
  const result = await getFirestore().collection('creatorInvitations')
    .where('token', '==', token).limit(1).get();
  if (result.empty) return res.status(404).json({ error: 'not_found' });
  const invitation = result.docs[0].data();
  return res.status(200).json({
    email: String(invitation.email || ''),
    lang: invitation.lang === 'en' ? 'en' : 'fr',
    status: String(invitation.status || 'pending'),
    expiresAt: invitation.expiresAt?.seconds ? { seconds: invitation.expiresAt.seconds } : null,
    usedAt: invitation.usedAt ? true : null,
    revokedAt: invitation.revokedAt ? true : null,
  });
}
