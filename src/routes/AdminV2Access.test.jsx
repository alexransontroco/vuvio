// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const useAuthMock = vi.fn();
vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => useAuthMock() }));
import AdminV2Access from './AdminV2Access.jsx';

describe('Admin V2 authentication gate', () => {
  beforeEach(() => useAuthMock.mockReset());

  it('shows sign-in controls instead of rendering protected data anonymously', () => {
    useAuthMock.mockReturnValue({ user: null, authLoading: false, signIn: vi.fn(), signInWithGoogle: vi.fn(), logout: vi.fn() });
    render(<AdminV2Access><div>Protected data</div></AdminV2Access>);
    expect(screen.queryByText('Protected data')).toBeNull();
    expect(screen.getByRole('button', { name: 'Se connecter avec Google' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Se connecter avec email' })).toBeTruthy();
  });

  it('renders protected data for an allowlisted Firebase user', () => {
    useAuthMock.mockReturnValue({ user: { email: 'alexandre.ranson@gmail.com' }, authLoading: false });
    render(<AdminV2Access><div>Protected data</div></AdminV2Access>);
    expect(screen.getByText('Protected data')).toBeTruthy();
  });

  it('lets a signed-in non-admin switch accounts', async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({ user: { email: 'viewer@example.com' }, authLoading: false, logout });
    render(<AdminV2Access><div>Protected data</div></AdminV2Access>);
    expect(screen.queryByText('Protected data')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Déconnecter ce compte' }));
    await waitFor(() => expect(logout).toHaveBeenCalledOnce());
  });
});
