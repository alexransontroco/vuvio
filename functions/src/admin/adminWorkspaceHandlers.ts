import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { db } from '../shared/firestore.js';
import { ApiError, sendError } from '../shared/errors.js';
import { isWorkspaceKind, parseWorkspaceWrite, recordIdFor, workspaceAccess, WorkspaceModelError, type WorkspaceKind } from './adminWorkspaceModel.js';

const records = () => db.collection('adminWorkspaceRecords');

function kindFromId(recordId: string): WorkspaceKind {
  const split = recordId.indexOf(':');
  const kind = recordId.slice(0, split);
  if (split < 1 || !isWorkspaceKind(kind)) throw new ApiError('bad_request', 'Unknown record kind');
  let legacyId: string;
  try { legacyId = decodeURIComponent(recordId.slice(split + 1)); } catch { throw new ApiError('bad_request', 'Invalid record ID'); }
  if (recordIdFor(kind, legacyId) !== recordId) throw new ApiError('bad_request', 'Invalid record ID');
  return kind;
}

async function authorized(req: Request, kind: WorkspaceKind, operation: 'read' | 'write') {
  const identity = await authenticateUser(req);
  workspaceAccess(identity.token as unknown as Record<string, unknown>, kind, operation);
  return identity.uid;
}

function handleError(res: Response, error: unknown) {
  if (error instanceof WorkspaceModelError) return sendError(res, new ApiError(error.code, error.message));
  return sendError(res, error);
}

export async function listAdminWorkspaceRecords(req: Request, res: Response, kind: string) {
  try {
    if (!isWorkspaceKind(kind)) throw new ApiError('bad_request', 'Unknown record kind');
    await authorized(req, kind, 'read');
    const cursor = req.query.cursor;
    if (cursor != null && (typeof cursor !== 'string' || !cursor.startsWith(`${kind}:`) || cursor.length > 700)) throw new ApiError('bad_request', 'Invalid cursor');
    const prefix = `${kind}:`;
    let query = records().orderBy('__name__').startAt(prefix).endAt(`${prefix}\uf8ff`).limit(51);
    if (cursor) query = query.startAfter(cursor);
    const snapshot = await query.get();
    const page = snapshot.docs.slice(0, 50);
    res.json({ kind, records: page.map(doc => ({ id: doc.id, ...doc.data() })), nextCursor: snapshot.docs.length > 50 ? page.at(-1)?.id : null });
  } catch (error) { handleError(res, error); }
}

export async function getAdminWorkspaceRecord(req: Request, res: Response, recordId: string) {
  try {
    await authorized(req, kindFromId(recordId), 'read');
    const snapshot = await records().doc(recordId).get();
    if (!snapshot.exists) throw new ApiError('not_found', 'Record not found');
    res.json({ id: snapshot.id, ...snapshot.data() });
  } catch (error) { handleError(res, error); }
}

export async function getAdminWorkspaceHistory(req: Request, res: Response, recordId: string) {
  try {
    await authorized(req, kindFromId(recordId), 'read');
    const ref = records().doc(recordId);
    if (!(await ref.get()).exists) throw new ApiError('not_found', 'Record not found');
    const cursor = req.query.before;
    if (cursor != null && (!Number.isSafeInteger(Number(cursor)) || Number(cursor) < 1)) throw new ApiError('bad_request', 'Invalid history cursor');
    let query = ref.collection('versions').orderBy('version', 'desc').limit(51);
    if (cursor) query = query.startAfter(Number(cursor));
    const snapshot = await query.get();
    const page = snapshot.docs.slice(0, 50);
    res.json({ id: recordId, versions: page.map(doc => doc.data()), nextBefore: snapshot.docs.length > 50 ? page.at(-1)?.data().version : null });
  } catch (error) { handleError(res, error); }
}

export async function putAdminWorkspaceRecord(req: Request, res: Response, recordId: string) {
  try {
    const input = parseWorkspaceWrite(req.body);
    if (recordId !== input.id) throw new ApiError('bad_request', 'Record ID mismatch');
    const uid = await authorized(req, input.kind, 'write');
    const ref = records().doc(recordId);
    const result = await db.runTransaction(async tx => {
      const current = await tx.get(ref);
      const previousVersion = current.exists ? current.data()?.version : 0;
      if (previousVersion !== input.expectedVersion) throw new ApiError('conflict', 'Record changed since last read', { currentVersion: previousVersion });
      const version = previousVersion + 1;
      const at = new Date().toISOString();
      const next = { kind: input.kind, legacyId: input.legacyId, data: input.data, version, status: input.data.status || null, ownerUid: input.data.ownerUid || null, dueDate: input.data.dueDate || null, relatedIds: input.data.relatedIds || [], modules: input.data.modules || [], createdAt: current.data()?.createdAt || at, createdBy: current.data()?.createdBy || uid, updatedAt: at, updatedBy: uid };
      tx.set(ref, next);
      tx.create(ref.collection('versions').doc(String(version).padStart(8, '0')), { data: input.data, version, at, authorUid: uid });
      return next;
    });
    res.json({ id: recordId, ...result });
  } catch (error) { handleError(res, error); }
}
