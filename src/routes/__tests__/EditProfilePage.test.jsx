// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const profileMocks = vi.hoisted(() => ({
  saveOwnCreatorProfile: vi.fn(async (profile) => profile),
  normalizeProfile: vi.fn((profile) => profile),
  readImageFile: vi.fn(),
}));
const authMocks = vi.hoisted(() => ({
  user: { uid: 'creator-test' },
  userProfile: { uid: 'creator-test', id: 'creator-test', displayName: 'Creator', profession: '', city: '', country: '', bio: '', languages: [], categories: [], playlists: [] },
  profileLoading: false,
  setLocalUserProfile: vi.fn(),
}));

vi.mock('../../services/profileService.js', () => profileMocks);
vi.mock('../../context/AuthContext.jsx', () => ({ useAuth: () => authMocks }));
vi.mock('../../services/spotifyService.js', () => ({ isValidSpotifyPlaylistUrl: () => true }));
vi.mock('../../firebase.js', () => ({ storage: {} }));
vi.mock('firebase/storage', () => ({ ref: () => ({}), getDownloadURL: vi.fn(), uploadBytesResumable: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));

import EditProfilePage from '../EditProfilePage.jsx';

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={['/profile/edit']}>
      <Routes>
        <Route path="/profile/edit" element={<EditProfilePage />} />
        <Route path="/profile" element={<output>profile route</output>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('EditProfilePage save toolbar', () => {
  beforeEach(() => {
    profileMocks.saveOwnCreatorProfile.mockReset().mockImplementation(async (profile) => profile);
    authMocks.setLocalUserProfile.mockReset();
  });
  afterEach(() => cleanup());

  it('enables save for a valid edit when profession is empty and returns to profile after saving', async () => {
    renderEditor();
    const save = await screen.findByRole('button', { name: 'common.save' });
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/editProfile.city/), { target: { value: 'Lyon' } });
    expect(save.disabled).toBe(false);

    fireEvent.click(save);
    await waitFor(() => expect(profileMocks.saveOwnCreatorProfile).toHaveBeenCalledWith(expect.objectContaining({ city: 'Lyon', profession: '' })));
    await screen.findByText('profile route', {}, { timeout: 1500 });
    expect(authMocks.setLocalUserProfile).toHaveBeenCalled();
  }, 20000);

  it('shows a save failure in the fixed toolbar so it remains visible regardless of body scroll', async () => {
    profileMocks.saveOwnCreatorProfile.mockRejectedValueOnce(new Error('offline'));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderEditor();
    fireEvent.change(await screen.findByLabelText(/editProfile.city/), { target: { value: 'Lyon' } });
    fireEvent.click(screen.getByRole('button', { name: 'common.save' }));

    expect((await screen.findByRole('alert')).textContent).toContain('editProfile.saveFailed');
    expect(error).toHaveBeenCalledWith('[EditProfile] Save failed', { code: undefined, message: 'offline' });
    error.mockRestore();
  }, 20000);
});
