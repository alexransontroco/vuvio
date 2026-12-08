import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { ApiError, sendError } from '../shared/errors.js';

// ── Permission model ─────────────────────────────────────────────────────────
// Categories ranked by sensitivity (ascending access):
//   technical  — all authenticated workspace users
//   qa         — all authenticated workspace users
//   business   — owner / cofounder / collaborator (business module)
//   security   — owner / cofounder only
//   owner-only — primary admins only

export type DocCategory = 'technical' | 'qa' | 'business' | 'security' | 'owner-only';

const PRIMARY_ADMIN_EMAILS = new Set(['alexandre.ranson@gmail.com', 'christophe.ranson@gmail.com']);

function isPrimaryAdmin(token: Record<string, unknown>): boolean {
  if (token.admin === true) return true;
  const email = typeof token.email === 'string' ? token.email : '';
  return token.email_verified === true && PRIMARY_ADMIN_EMAILS.has(email);
}

function isOwnerOrCofounder(token: Record<string, unknown>): boolean {
  if (isPrimaryAdmin(token)) return true;
  const role = token.adminWorkspaceRole;
  return token.email_verified === true && (role === 'owner' || role === 'cofounder');
}

function isAuthenticatedWorkspaceUser(token: Record<string, unknown>): boolean {
  if (isPrimaryAdmin(token)) return true;
  return token.email_verified === true && typeof token.adminWorkspaceRole === 'string';
}

function hasBusinessAccess(token: Record<string, unknown>): boolean {
  if (isOwnerOrCofounder(token)) return true;
  if (!isAuthenticatedWorkspaceUser(token)) return false;
  const modules = token.adminWorkspaceModules;
  return Array.isArray(modules) && modules.includes('business');
}

function canReadCategory(token: Record<string, unknown>, category: DocCategory): boolean {
  switch (category) {
    case 'owner-only': return isPrimaryAdmin(token);
    case 'security':   return isOwnerOrCofounder(token);
    case 'business':   return hasBusinessAccess(token);
    case 'qa':
    case 'technical':  return isAuthenticatedWorkspaceUser(token);
    default:           return false;
  }
}

// ── Docs index (generated at build time by scripts/build-docs-index.mjs) ─────
interface DocEntry {
  id: string;
  path: string;
  title: string;
  category: DocCategory;
  domain: string;
  size: number;
}

interface DocsIndex {
  generatedAt: string;
  docs: DocEntry[];
}

function loadIndex(): DocsIndex {
  // Resolved relative to the compiled lib/ output directory at runtime
  const indexPath = join(__dirname, '..', '..', 'docs-index.json');
  if (!existsSync(indexPath)) {
    throw new ApiError('not_found', 'Docs index not built. Run: node scripts/build-docs-index.mjs');
  }
  return JSON.parse(readFileSync(indexPath, 'utf8')) as DocsIndex;
}

function readDocContent(docPath: string): string {
  const contentPath = join(__dirname, '..', '..', 'docs-content', docPath);
  if (!existsSync(contentPath)) throw new ApiError('not_found', 'Doc content not found');
  return readFileSync(contentPath, 'utf8');
}

// ── Route handlers ────────────────────────────────────────────────────────────

/** GET /api/admin/docs — list accessible docs (metadata only, no content) */
export async function listAdminDocs(req: Request, res: Response): Promise<void> {
  try {
    const { token } = await authenticateUser(req);
    const tk = token as unknown as Record<string, unknown>;
    if (!isAuthenticatedWorkspaceUser(tk)) throw new ApiError('forbidden', 'Workspace access required');
    const index = loadIndex();
    const visible = index.docs.filter((doc) => canReadCategory(tk, doc.category));
    res.json({ docs: visible.map(({ id, path, title, category, domain, size }) => ({ id, path, title, category, domain, size })), generatedAt: index.generatedAt });
  } catch (error) { sendError(res, error); }
}

/** GET /api/admin/docs/:id — read a single doc (content included) */
export async function getAdminDoc(req: Request, res: Response, docId: string): Promise<void> {
  try {
    const { token } = await authenticateUser(req);
    const tk = token as unknown as Record<string, unknown>;
    if (!isAuthenticatedWorkspaceUser(tk)) throw new ApiError('forbidden', 'Workspace access required');
    const index = loadIndex();
    const entry = index.docs.find((d) => d.id === docId);
    if (!entry) throw new ApiError('not_found', 'Doc not found');
    if (!canReadCategory(tk, entry.category)) throw new ApiError('forbidden', `Requires ${entry.category} access`);
    const content = readDocContent(entry.path);
    res.json({ ...entry, content });
  } catch (error) { sendError(res, error); }
}
