import { isPrimaryAdminEmail } from '../constants/adminEmails.js';

export function canAccessAdminFeatures(user) {
  return Boolean(user?.emailVerified && isPrimaryAdminEmail(user.email));
}

export function getAccountAccessLevel({ user, profile, pilotStatus } = {}) {
  if (!user?.uid) return 'visitor';
  if (canAccessAdminFeatures(user)) return 'administrator';
  if (pilotStatus?.isPilot === true && typeof pilotStatus.slug === 'string' && pilotStatus.slug) return 'creator-pilot';
  if (profile?.profession || profile?.creatorType || profile?.isCreator === true) return 'creator';
  return 'user';
}

export function getOwnedPilotSlug({ user, ownerId, pilotStatus } = {}) {
  return user?.uid && user.uid === ownerId && pilotStatus?.isPilot === true
    && typeof pilotStatus.slug === 'string' && /^[a-zA-Z0-9._-]{1,80}$/.test(pilotStatus.slug)
    ? pilotStatus.slug
    : '';
}
