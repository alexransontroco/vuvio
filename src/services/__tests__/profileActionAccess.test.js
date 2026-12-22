import { describe, expect, it, vi } from 'vitest';
import { requireSignedInProfileAction } from '../profileActionAccess.js';

describe('public profile actions', () => {
  it('asks visitors to sign in and returns them to the public profile', () => {
    const navigate = vi.fn();
    const allowed = requireSignedInProfileAction(null, navigate, { pathname: '/profile/creator-42', search: '?tab=lives' });

    expect(allowed).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/login', { state: { returnTo: '/profile/creator-42?tab=lives' } });
  });

  it('allows authenticated users to continue the profile action', () => {
    const navigate = vi.fn();
    expect(requireSignedInProfileAction({ uid: 'viewer-1' }, navigate, { pathname: '/profile/creator-42', search: '' })).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
