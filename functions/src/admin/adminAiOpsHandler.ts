import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { getAuth } from 'firebase-admin/auth';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { db } from '../shared/firestore.js';
import { ApiError, sendError } from '../shared/errors.js';

const PRIMARY_ADMIN_EMAILS = new Set(['alexandre.ranson@gmail.com', 'christophe.ranson@gmail.com']);

function canReadAiOps(token: Record<string, unknown>): boolean {
  if (token.admin === true) return true;
  const email = typeof token.email === 'string' ? token.email : '';
  if (token.email_verified === true && PRIMARY_ADMIN_EMAILS.has(email)) return true;
  const role = token.adminWorkspaceRole;
  return token.email_verified === true && (role === 'owner' || role === 'cofounder');
}

function canWriteAiOps(token: Record<string, unknown>): boolean {
  if (token.admin === true) return true;
  const email = typeof token.email === 'string' ? token.email : '';
  return token.email_verified === true && PRIMARY_ADMIN_EMAILS.has(email);
}

function validateSnapshotPayload(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError('bad_request', 'Snapshot body required');
  const data = body as Record<string, unknown>;
  const allowed = new Set(['syncedAt', 'syncedBy', 'worktrees', 'chantiers', 'agents', 'skills', 'deployments', 'tests', 'handoffs', 'uncommitted', 'divergences', 'expectedVersion', 'activeSessions', 'registryEntries']);
  for (const key of Object.keys(data)) {
    if (!allowed.has(key)) throw new ApiError('bad_request', `Unexpected field: ${key}`);
  }
  if (typeof data.syncedAt !== 'string') throw new ApiError('bad_request', 'syncedAt required');
  if (!Number.isSafeInteger(data.expectedVersion) || (data.expectedVersion as number) < 0) throw new ApiError('bad_request', 'expectedVersion required');
  const json = JSON.stringify(data);
  if (json.length > 500_000) throw new ApiError('bad_request', 'Snapshot too large (max 500KB)');
  return data;
}

const col = () => db.collection('adminAiOpsSnapshots');

export async function getAiOpsSnapshot(req: Request, res: Response): Promise<void> {
  try {
    const { token } = await authenticateUser(req);
    if (!canReadAiOps(token as unknown as Record<string, unknown>)) throw new ApiError('forbidden', 'AI Ops read access required');
    const snapshot = await col().doc('main').get();
    if (!snapshot.exists) { res.json({ id: 'main', version: 0, data: null }); return; }
    res.json({ id: 'main', ...snapshot.data() });
  } catch (error) { sendError(res, error); }
}

export async function putAiOpsSnapshot(req: Request, res: Response): Promise<void> {
  try {
    const { uid, token } = await authenticateUser(req);
    if (!canWriteAiOps(token as unknown as Record<string, unknown>)) throw new ApiError('forbidden', 'Primary admin access required to sync AI Ops');
    const payload = validateSnapshotPayload(req.body);
    const ref = col().doc('main');
    const result = await db.runTransaction(async tx => {
      const current = await tx.get(ref);
      const previousVersion = current.exists ? (current.data()?.version ?? 0) : 0;
      if (previousVersion !== payload.expectedVersion) {
        throw new ApiError('conflict', 'Snapshot changed since last read', { currentVersion: previousVersion });
      }
      const version = previousVersion + 1;
      const { expectedVersion: _, ...data } = payload;
      const doc = { ...data, version, updatedAt: new Date().toISOString(), updatedBy: uid };
      tx.set(ref, doc);
      tx.create(col().doc('main').collection('history').doc(String(version).padStart(8, '0')), { syncedAt: data.syncedAt, version, recordedAt: new Date().toISOString() });
      return doc;
    });
    res.json({ id: 'main', ...result });
  } catch (error) { sendError(res, error); }
}

export async function getAiOpsHistory(req: Request, res: Response): Promise<void> {
  try {
    const { token } = await authenticateUser(req);
    if (!canReadAiOps(token as unknown as Record<string, unknown>)) throw new ApiError('forbidden', 'AI Ops read access required');
    const cursor = req.query.before;
    let query = col().doc('main').collection('history').orderBy('version', 'desc').limit(21);
    if (cursor != null && Number.isSafeInteger(Number(cursor))) query = query.startAfter(Number(cursor));
    const snap = await query.get();
    const page = snap.docs.slice(0, 20);
    res.json({ history: page.map(d => d.data()), nextBefore: snap.docs.length > 20 ? page.at(-1)?.data().version : null });
  } catch (error) { sendError(res, error); }
}

/**
 * POST /api/admin/aiops/sync-auth
 * Returns a Firebase custom token for the calling user (PRIMARY_ADMIN only).
 * Client exchanges it for a refresh_token to store in macOS Keychain.
 * The refresh_token survives ID token expiry (~1h) and can be exchanged for
 * a fresh ID token via the Firebase Auth REST API.
 */
export async function getAiOpsSyncToken(req: Request, res: Response): Promise<void> {
  try {
    const { uid, token } = await authenticateUser(req);
    if (!canWriteAiOps(token as unknown as Record<string, unknown>)) throw new ApiError('forbidden', 'Primary admin access required');
    const customToken = await getAuth().createCustomToken(uid, { aiOpsSyncUser: true });
    res.json({ customToken });
  } catch (error) { sendError(res, error); }
}
