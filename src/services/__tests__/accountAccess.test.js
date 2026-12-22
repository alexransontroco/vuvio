import { describe, expect, it } from 'vitest';
import { canAccessAdminFeatures, getAccountAccessLevel, getOwnedPilotSlug } from '../accountAccess.js';

const visitor = { user: null };
const signedIn = { user: { uid: 'user-1', email: 'user@example.test', emailVerified: true } };
const creator = { ...signedIn, profile: { profession: 'Guide' } };
const pilot = { user: { uid: 'warren-1', email: 'warren.pilot@example.test', emailVerified: true }, profile: { profession: 'Guide' }, pilotStatus: { isPilot: true, slug: 'warren' } };
const admin = { user: { uid: 'admin-1', email: 'alexandre.ranson@gmail.com', emailVerified: true } };

describe('account access levels', () => {
  it.each([
    [visitor, 'visitor'],
    [signedIn, 'user'],
    [creator, 'creator'],
    [pilot, 'creator-pilot'],
    [admin, 'administrator'],
  ])('classifies %s without granting extra access', (input, expected) => {
    expect(getAccountAccessLevel(input)).toBe(expected);
    expect(canAccessAdminFeatures(input.user)).toBe(expected === 'administrator');
  });

  it('only adds Warren attribution when the signed-in pilot owns the live', () => {
    expect(getOwnedPilotSlug({ user: pilot.user, ownerId: 'warren-1', pilotStatus: pilot.pilotStatus })).toBe('warren');
    expect(getOwnedPilotSlug({ user: pilot.user, ownerId: 'other-1', pilotStatus: pilot.pilotStatus })).toBe('');
    expect(getOwnedPilotSlug({ user: creator.user, ownerId: 'user-1', pilotStatus: { isPilot: false } })).toBe('');
  });

  it('requires a verified email for administrator access', () => {
    expect(canAccessAdminFeatures({ email: 'alexandre.ranson@gmail.com', emailVerified: false })).toBe(false);
  });
});
