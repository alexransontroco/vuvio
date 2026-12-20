import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';

// Keep this allowlist in one place. Account email, roles, trust and acquisition are private.
const PUBLIC_FIELDS = ['username', 'usernameNormalized', 'displayName', 'photoURL', 'avatarUrl', 'bio', 'profession', 'city', 'country', 'location', 'coverUrl', 'isCreator', 'followerCount', 'followingCount', 'liveCount'] as const;
function project(uid: string, data: Record<string, unknown>) {
  const publicData: Record<string, unknown> = { id: uid, uid };
  for (const field of PUBLIC_FIELDS) if (data[field] !== undefined) publicData[field] = data[field];
  return publicData;
}
export async function getPublicProfile(req: Request, res: Response, uid: string) {
  if (req.method !== 'GET') throw new ApiError('not_found', 'Route not found');
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) throw new ApiError('bad_request', 'Invalid UID');
  const snap = await db.collection('users').doc(uid).get();
  if (!snap.exists) throw new ApiError('not_found', 'Profile not found');
  res.set('Cache-Control', 'public, max-age=60');
  res.json(project(snap.id, snap.data()!));
}
export async function searchPublicProfiles(req: Request, res: Response) {
  if (req.method !== 'GET') throw new ApiError('not_found', 'Route not found');
  const q = String(req.query.q ?? '').trim().toLowerCase();
  if (q.length < 2 || q.length > 80 || /[\x00-\x1f]/.test(q)) throw new ApiError('bad_request', 'Invalid search query');
  const collection = db.collection('users');
  const [byUsername, byDisplay] = await Promise.all([
    collection.where('usernameNormalized', '>=', q).where('usernameNormalized', '<=', q + '\uf8ff').limit(20).get(),
    collection.where('displayNameNormalized', '>=', q).where('displayNameNormalized', '<=', q + '\uf8ff').limit(20).get(),
  ]);
  const rows = new Map<string, Record<string, unknown>>();
  for (const snap of [...byUsername.docs, ...byDisplay.docs]) if (!rows.has(snap.id)) rows.set(snap.id, project(snap.id, snap.data()));
  res.set('Cache-Control', 'public, max-age=30');
  res.json({ profiles: [...rows.values()].slice(0, 20) });
}
