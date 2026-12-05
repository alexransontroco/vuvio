import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { db } from '../shared/firestore.js';
import { ApiError, sendError } from '../shared/errors.js';

const allowedFields = {
  investor: ['name', 'organization', 'email', 'status', 'notes', 'nextAction', 'dueDate', 'createdAt', 'updatedAt', 'history'],
  roadmap: ['status', 'priority', 'branch', 'tests', 'blocker', 'nextAction', 'updatedAt'],
  experiment: ['status', 'priority', 'branch', 'tests', 'blocker', 'nextAction', 'updatedAt'],
  knowledge: ['content', 'validationStatus', 'author', 'updatedAt', 'source', 'relatedDocuments', 'consumers', 'versions'],
} as const;
type RecordKind = keyof typeof allowedFields;

async function editor(req: Request) {
  const identity = await authenticateUser(req);
  if (identity.token.email_verified !== true || identity.token.admin !== true || identity.token.adminWorkspaceEditor !== true) throw new ApiError('forbidden', 'Workspace editor claim required');
  return identity.uid;
}

function parseBody(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError('bad_request', 'Record body required');
  const input = body as Record<string, unknown>;
  if (typeof input.kind !== 'string' || !(input.kind in allowedFields)) throw new ApiError('bad_request', 'Unknown record kind');
  const kind = input.kind as RecordKind;
  if (typeof input.legacyId !== 'string' || !input.legacyId || input.legacyId.length > 200) throw new ApiError('bad_request', 'Stable legacy ID required');
  if (!Number.isSafeInteger(input.expectedVersion) || (input.expectedVersion as number) < 0) throw new ApiError('bad_request', 'Expected version required');
  if (!input.data || typeof input.data !== 'object' || Array.isArray(input.data)) throw new ApiError('bad_request', 'Record data required');
  const data = input.data as Record<string, unknown>;
  if (Object.keys(data).some(key => !(allowedFields[kind] as readonly string[]).includes(key))) throw new ApiError('bad_request', 'Unexpected record field');
  if (JSON.stringify(data).length > 120_000) throw new ApiError('bad_request', 'Record too large');
  return { kind, legacyId: input.legacyId, expectedVersion: input.expectedVersion as number, data };
}

export async function getAdminWorkspaceRecord(req: Request, res: Response, recordId: string) {
  try {
    await editor(req);
    const snapshot = await db.collection('adminWorkspaceRecords').doc(recordId).get();
    if (!snapshot.exists) throw new ApiError('not_found', 'Record not found');
    res.json({ id: snapshot.id, ...snapshot.data() });
  } catch (error) { sendError(res, error); }
}

export async function putAdminWorkspaceRecord(req: Request, res: Response, recordId: string) {
  try {
    const uid = await editor(req);
    const input = parseBody(req.body);
    if (recordId !== `${input.kind}:${encodeURIComponent(input.legacyId)}`) throw new ApiError('bad_request', 'Record ID mismatch');
    const ref = db.collection('adminWorkspaceRecords').doc(recordId);
    const result = await db.runTransaction(async tx => {
      const current = await tx.get(ref);
      const previousVersion = current.exists ? current.data()?.version : 0;
      if (previousVersion !== input.expectedVersion) throw new ApiError('conflict', 'Record changed since last read', { currentVersion: previousVersion });
      const version = previousVersion + 1;
      const at = new Date().toISOString();
      const next = { kind: input.kind, legacyId: input.legacyId, data: input.data, version, updatedAt: at, updatedBy: uid, createdAt: current.data()?.createdAt || at };
      tx.set(ref, next);
      tx.create(ref.collection('versions').doc(String(version).padStart(8, '0')), { data: input.data, version, at, authorUid: uid });
      return next;
    });
    res.json({ id: recordId, ...result });
  } catch (error) { sendError(res, error); }
}
