// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const useAuthMock = vi.fn();
vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => useAuthMock() }));
import AdminV2Access from './AdminV2Access.jsx';

describe('Admin V2 authentication gate', () => {
  beforeEach(() => useAuthMock.mockReset());
  afterEach(cleanup);

  it('shows sign-in controls instead of rendering protected data anonymously', () => {
    useAuthMock.mockReturnValue({ user: null, authLoading: false, signIn: vi.fn(), signInWithGoogle: vi.fn(), logout: vi.fn() });
    render(<AdminV2Access><div>Protected data</div></AdminV2Access>);
    expect(screen.queryByText('Protected data')).toBeNull();
    expect(screen.getByRole('button', { name: 'Se connecter avec Google' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Se connecter avec email' })).toBeTruthy();
  });

  it('renders protected data for an allowlisted Firebase user after restoring token claims', async () => {
    useAuthMock.mockReturnValue({
      user: {
        email: 'alexandre.ranson@gmail.com',
        getIdTokenResult: vi.fn().mockResolvedValue({ claims: { admin: true, email_verified: true } }),
      },
      authLoading: false,
    });
    render(<AdminV2Access><div>Protected data</div></AdminV2Access>);
    expect(await screen.findByText('Protected data')).toBeTruthy();
  });

  it('lets a signed-in non-admin switch accounts', async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({ user: { email: 'viewer@example.com' }, authLoading: false, logout });
    render(<AdminV2Access><div>Protected data</div></AdminV2Access>);
    expect(screen.queryByText('Protected data')).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Déconnecter ce compte' }));
    await waitFor(() => expect(logout).toHaveBeenCalledOnce());
  });
});
