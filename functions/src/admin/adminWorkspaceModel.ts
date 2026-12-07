export const workspaceKinds = ['investor', 'contact', 'organization', 'roadmap', 'experiment', 'hypothesis', 'decision', 'knowledge', 'strategyNote', 'objective', 'partnership', 'action'] as const;
export type WorkspaceKind = typeof workspaceKinds[number];
export type WorkspaceRole = 'owner' | 'cofounder' | 'collaborator' | 'viewer';

const commonFields = ['status', 'ownerUid', 'dueDate', 'relatedIds', 'modules', 'notes'];
const fields: Record<WorkspaceKind, readonly string[]> = {
  investor: ['name', 'organization', 'email', 'nextAction', 'createdAt', 'updatedAt', 'history', ...commonFields],
  contact: ['name', 'organizationId', 'email', 'phone', 'role', 'nextAction', ...commonFields],
  organization: ['name', 'website', 'sector', ...commonFields],
  roadmap: ['priority', 'branch', 'tests', 'blocker', 'nextAction', 'updatedAt', ...commonFields],
  experiment: ['priority', 'branch', 'tests', 'blocker', 'nextAction', 'updatedAt', ...commonFields],
  hypothesis: ['content', 'validationStatus', 'source', 'relatedDocuments', 'consumers', ...commonFields],
  decision: ['content', 'validationStatus', 'source', 'relatedDocuments', 'consumers', ...commonFields],
  knowledge: ['content', 'validationStatus', 'author', 'updatedAt', 'source', 'relatedDocuments', 'consumers', ...commonFields],
  strategyNote: ['title', 'content', 'source', 'relatedDocuments', ...commonFields],
  objective: ['title', 'description', 'target', 'progress', ...commonFields],
  partnership: ['name', 'organizationId', 'contactId', 'nextAction', ...commonFields],
  action: ['title', 'description', 'completedAt', 'priority', ...commonFields],
};

export class WorkspaceModelError extends Error {
  constructor(public readonly code: 'bad_request' | 'forbidden', message: string) { super(message); }
}

export function isWorkspaceKind(value: unknown): value is WorkspaceKind {
  return typeof value === 'string' && (workspaceKinds as readonly string[]).includes(value);
}

export function recordIdFor(kind: WorkspaceKind, legacyId: string) {
  if (!legacyId || legacyId.length > 200 || /[\u0000-\u001f]/.test(legacyId)) throw new WorkspaceModelError('bad_request', 'Stable record ID required');
  try {
    const encoded = encodeURIComponent(legacyId);
    if (encoded.length > 1000) throw new WorkspaceModelError('bad_request', 'Stable record ID too long');
    return `${kind}:${encoded}`;
  } catch { throw new WorkspaceModelError('bad_request', 'Stable record ID required'); }
}

export function workspaceAccess(claims: Record<string, unknown>, kind: WorkspaceKind, operation: 'read' | 'write'): WorkspaceRole {
  const role = claims.adminWorkspaceRole;
  if (claims.email_verified !== true || !['owner', 'cofounder', 'collaborator', 'viewer'].includes(String(role))) throw new WorkspaceModelError('forbidden', 'Workspace role required');
  if (operation === 'write' && role === 'viewer') throw new WorkspaceModelError('forbidden', 'Workspace is read only');
  if (role === 'collaborator' && (!Array.isArray(claims.adminWorkspaceModules) || !claims.adminWorkspaceModules.includes(kind))) throw new WorkspaceModelError('forbidden', 'Module permission required');
  return role as WorkspaceRole;
}

export function parseWorkspaceWrite(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new WorkspaceModelError('bad_request', 'Record body required');
  const input = body as Record<string, unknown>;
  if (!isWorkspaceKind(input.kind)) throw new WorkspaceModelError('bad_request', 'Unknown record kind');
  if (typeof input.legacyId !== 'string') throw new WorkspaceModelError('bad_request', 'Stable record ID required');
  const id = recordIdFor(input.kind, input.legacyId);
  if (!Number.isSafeInteger(input.expectedVersion) || (input.expectedVersion as number) < 0) throw new WorkspaceModelError('bad_request', 'Expected version required');
  if (!input.data || typeof input.data !== 'object' || Array.isArray(input.data)) throw new WorkspaceModelError('bad_request', 'Record data required');
  const data = input.data as Record<string, unknown>;
  if (Object.keys(data).some(key => !fields[input.kind as WorkspaceKind].includes(key))) throw new WorkspaceModelError('bad_request', 'Unexpected record field');
  if (JSON.stringify(data).length > 120_000) throw new WorkspaceModelError('bad_request', 'Record too large');
  for (const key of ['status', 'ownerUid', 'dueDate']) if (data[key] != null && typeof data[key] !== 'string') throw new WorkspaceModelError('bad_request', `${key} must be a string`);
  if (typeof data.dueDate === 'string' && data.dueDate) {
    const parsedDate = new Date(`${data.dueDate}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.dueDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== data.dueDate) throw new WorkspaceModelError('bad_request', 'dueDate must be a valid date');
  }
  for (const key of ['relatedIds', 'modules']) if (data[key] != null && (!Array.isArray(data[key]) || data[key].length > 50 || data[key].some((value: unknown) => typeof value !== 'string' || value.length > 300))) throw new WorkspaceModelError('bad_request', `${key} must be a short string array`);
  return { id, kind: input.kind as WorkspaceKind, legacyId: input.legacyId, expectedVersion: input.expectedVersion as number, data };
}
