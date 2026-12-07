import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { adminAuth } from '../shared/firestore.js';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { ApiError, sendError } from '../shared/errors.js';

const ADMIN_EMAILS = new Set([
  'alexandre.ranson@gmail.com',
  'doug.benchetrit@gmail.com',
  'cecilia.ranson@outlook.com',
  'christophe.ranson@gmail.com',
]);

const WORKSPACE_ROLES = new Set(['owner', 'cofounder', 'collaborator', 'viewer']);
const WORKSPACE_MODULE_PERMISSIONS = new Set([
  'roadmap', 'experiment', 'knowledge', 'decision', 'hypothesis',
  'investor', 'finance', 'product', 'objective',
]);

function isSensitiveAdmin(token: Record<string, unknown>): boolean {
  if (token.admin === true) return true;
  const email = typeof token.email === 'string' ? token.email : '';
  return token.email_verified === true && ADMIN_EMAILS.has(email);
}

export async function setAdminWorkspaceClaimsHandler(req: Request, res: Response): Promise<void> {
  try {
    const caller = await authenticateUser(req);
    if (!isSensitiveAdmin(caller.token as unknown as Record<string, unknown>)) {
      throw new ApiError('forbidden', 'Sensitive admin access required to manage workspace claims');
    }

    const { targetEmail, role, modules } = req.body as {
      targetEmail?: unknown;
      role?: unknown;
      modules?: unknown;
    };

    if (typeof targetEmail !== 'string' || !targetEmail.includes('@')) {
      throw new ApiError('bad_request', 'targetEmail must be a valid email address');
    }
    if (typeof role !== 'string' || !WORKSPACE_ROLES.has(role)) {
      throw new ApiError('bad_request', `role must be one of: ${[...WORKSPACE_ROLES].join(', ')}`);
    }
    if (role === 'collaborator') {
      if (!Array.isArray(modules) || modules.length === 0) {
        throw new ApiError('bad_request', 'collaborator role requires a non-empty modules array');
      }
      for (const m of modules) {
        if (typeof m !== 'string' || !WORKSPACE_MODULE_PERMISSIONS.has(m)) {
          throw new ApiError('bad_request', `invalid module permission: ${m}. Must be one of: ${[...WORKSPACE_MODULE_PERMISSIONS].join(', ')}`);
        }
      }
    }

    let targetUid: string;
    try {
      const user = await adminAuth.getUserByEmail(targetEmail);
      targetUid = user.uid;
    } catch {
      throw new ApiError('not_found', `No Firebase user found for email: ${targetEmail}`);
    }

    const claims: Record<string, unknown> = {
      adminWorkspaceRole: role,
      email_verified: true,
    };
    if (role === 'collaborator' && Array.isArray(modules)) {
      claims.adminWorkspaceModules = modules;
    } else {
      claims.adminWorkspaceModules = [];
    }

    await adminAuth.setCustomUserClaims(targetUid, claims);

    res.json({
      ok: true,
      targetEmail,
      targetUid,
      role,
      modules: claims.adminWorkspaceModules,
      message: `Workspace claims set for ${targetEmail}. The user must sign out and sign in again for the new role to take effect.`,
    });
  } catch (error) {
    sendError(res, error);
  }
}

export async function getAdminWorkspaceClaimsHandler(req: Request, res: Response): Promise<void> {
  try {
    const caller = await authenticateUser(req);
    if (!isSensitiveAdmin(caller.token as unknown as Record<string, unknown>)) {
      throw new ApiError('forbidden', 'Sensitive admin access required');
    }

    const targetEmail = req.query.email;
    if (typeof targetEmail !== 'string' || !targetEmail.includes('@')) {
      throw new ApiError('bad_request', 'email query parameter required');
    }

    let user: Awaited<ReturnType<typeof adminAuth.getUserByEmail>>;
    try {
      user = await adminAuth.getUserByEmail(targetEmail);
    } catch {
      throw new ApiError('not_found', `No Firebase user found for email: ${targetEmail}`);
    }

    const claims = user.customClaims as Record<string, unknown> | undefined ?? {};
    res.json({
      targetEmail,
      targetUid: user.uid,
      displayName: user.displayName ?? null,
      emailVerified: user.emailVerified,
      workspaceRole: claims.adminWorkspaceRole ?? null,
      workspaceModules: claims.adminWorkspaceModules ?? [],
    });
  } catch (error) {
    sendError(res, error);
  }
}

export async function revokeAdminWorkspaceClaimsHandler(req: Request, res: Response): Promise<void> {
  try {
    const caller = await authenticateUser(req);
    if (!isSensitiveAdmin(caller.token as unknown as Record<string, unknown>)) {
      throw new ApiError('forbidden', 'Sensitive admin access required to revoke workspace claims');
    }

    const { targetEmail } = req.body as { targetEmail?: unknown };
    if (typeof targetEmail !== 'string' || !targetEmail.includes('@')) {
      throw new ApiError('bad_request', 'targetEmail must be a valid email address');
    }

    // Protect: cannot revoke own sensitiveAdmin emails from workspace (self-lock prevention)
    if (targetEmail === 'alexandre.ranson@gmail.com') {
      throw new ApiError('forbidden', 'Cannot modify workspace claims for the primary admin account');
    }

    let targetUid: string;
    try {
      const user = await adminAuth.getUserByEmail(targetEmail);
      targetUid = user.uid;
    } catch {
      throw new ApiError('not_found', `No Firebase user found for email: ${targetEmail}`);
    }

    await adminAuth.setCustomUserClaims(targetUid, {});
    res.json({
      ok: true,
      targetEmail,
      targetUid,
      message: `Workspace claims revoked for ${targetEmail}. The user must sign out and sign in again.`,
    });
  } catch (error) {
    sendError(res, error);
  }
}
