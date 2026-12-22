import { getAuth } from 'firebase-admin/auth';
import type { Request } from 'firebase-functions/v2/https';
import { ApiError } from '../shared/errors.js';
import { isAdminEmail } from '../shared/adminEmails.js';

export async function requireAdmin(req: Request): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new ApiError('unauthenticated', 'Authentication required');
  }
  const token = authHeader.slice(7);
  try {
    const decoded = await getAuth().verifyIdToken(token, true);
    const adminClaim = decoded.admin === true;
    const verifiedAllowlistedEmail = decoded.email_verified === true && isAdminEmail(decoded.email);
    if (!adminClaim && !verifiedAllowlistedEmail) {
      throw new ApiError('forbidden', 'Admin access required');
    }
  } catch (err: unknown) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('unauthenticated', 'Invalid token');
  }
}
