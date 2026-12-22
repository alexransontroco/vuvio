// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const useAuthMock = vi.hoisted(() => vi.fn());

vi.mock('../../context/AuthContext.jsx', () => ({ useAuth: () => useAuthMock() }));
vi.mock('../../routes/ProfilePage.jsx', () => ({ default: () => <div>authenticated profile page</div> }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key, options) => key === 'creatorPilot.becomeCreator' ? options?.defaultValue || 'Become a Creator' : key }) }));
vi.mock('../../context/ThemeContext.jsx', () => ({ useTheme: () => ({ theme: 'default', setTheme: vi.fn() }) }));
vi.mock('../../context/LanguageContext.jsx', () => ({ useLanguage: () => ({ language: 'en', mode: 'auto' }) }));
vi.mock('../../services/messagingService.js', () => ({
  getMessagePreferences: () => ({ whoCanMessage: 'everyone' }),
  updateMessagePreferences: vi.fn(),
}));
vi.mock('../../components/social/LiveActivityPrivacySettings.jsx', () => ({ LiveActivityPrivacySettings: () => <div>private live activity settings</div> }));
vi.mock('../../components/LanguageSheet.jsx', () => ({ default: () => <div>language picker</div> }));

import ProfileAccessRoute from '../ProfileAccessRoute.jsx';
import SettingsPage from '../../routes/SettingsPage.jsx';

function renderAtViewport(ui, width) {
  window.innerWidth = width;
  return render(<MemoryRouter>{ui}<LocationProbe /></MemoryRouter>);
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="router-location">{`${location.pathname}:${location.state?.returnTo ?? ''}`}</output>;
}

describe('guest access profile and settings', () => {
  beforeEach(() => {
    cleanup();
    useAuthMock.mockReset();
  });

  for (const [label, width] of [['desktop', 1440], ['mobile', 390], ['small mobile', 320]]) {
    it(`shows a visitor profile and public navigation on ${label}`, async () => {
      useAuthMock.mockReturnValue({ user: null, authLoading: false });
      const { container } = renderAtViewport(<ProfileAccessRoute />, width);

      expect(await screen.findByRole('heading', { name: 'profile.title', level: 1 })).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'profile.guestTitle', level: 2 })).toBeTruthy();
      expect(screen.getByRole('link', { name: /auth.signup.title/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /auth.login.title/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /creatorPilot.guide/ }).getAttribute('href')).toBe('/creator-guide');
      expect(screen.getByRole('link', { name: /Become a Creator|Devenir créateur/ }).getAttribute('href')).toBe('/creators');
      expect(screen.getByRole('button', { name: 'settings.items.appLanguage' })).toBeTruthy();
      expect(screen.getByRole('link', { name: /settings.items.whatIsVuvio/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /settings.items.helpCenter/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /settings.items.communityGuidelines/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /settings.items.terms/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /common.settings/ })).toBeTruthy();
      expect(screen.getByRole('link', { name: /settings.items.privacyPolicy/ })).toBeTruthy();
      expect(container.querySelectorAll('.guest-profile-link-chevron')).toHaveLength(9);
      expect(container.querySelectorAll('.guest-profile-action')).toHaveLength(2);
    }, 10000);

    it(`keeps account settings available to signed-in users on ${label}`, () => {
      useAuthMock.mockReturnValue({ user: { uid: 'user-1', email: 'creator@example.com' } });
      renderAtViewport(<SettingsPage />, width);

      expect(screen.getByText('settings.items.email')).toBeTruthy();
      expect(screen.getByText('settings.items.signOut')).toBeTruthy();
      expect(screen.queryByText('settings.guestDescription')).toBeNull();
    });
  }

  it('keeps visitor settings general without an account invitation box', () => {
    useAuthMock.mockReturnValue({ user: null });
    renderAtViewport(<SettingsPage />, 390);

    expect(screen.getByText('settings.items.appLanguage')).toBeTruthy();
    expect(screen.getByText('creatorPilot.program')).toBeTruthy();
    expect(screen.getByText('creatorPilot.guide')).toBeTruthy();
    expect(screen.queryByText('settings.items.email')).toBeNull();
    expect(screen.queryByText('settings.items.signOut')).toBeNull();
    expect(screen.queryByText('private live activity settings')).toBeNull();
    expect(screen.queryByRole('link', { name: 'auth.login.title' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'auth.signup.title' })).toBeNull();
  });

  it('preserves the visitor return path when opening sign-in and sign-up', async () => {
    useAuthMock.mockReturnValue({ user: null, authLoading: false });
    renderAtViewport(<ProfileAccessRoute />, 320);

    fireEvent.click(await screen.findByRole('link', { name: /auth.signup.title/ }));
    await waitFor(() => expect(screen.getByTestId('router-location').textContent).toBe('/signup:/profile'));

    fireEvent.click(screen.getByRole('link', { name: /auth.login.title/ }));
    await waitFor(() => expect(screen.getByTestId('router-location').textContent).toBe('/login:/profile'));
  });

  it('signs out from settings and routes to login', async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({ user: { uid: 'user-1' }, logout });
    renderAtViewport(<SettingsPage />, 320);

    fireEvent.click(screen.getByRole('button', { name: /settings.items.signOut/ }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'settings.items.signOut' }));

    await waitFor(() => expect(logout).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByTestId('router-location').textContent).toBe('/login:'));
  });

  it('keeps the signed-in own profile route on the existing profile page', async () => {
    useAuthMock.mockReturnValue({ user: { uid: 'user-1' }, authLoading: false });
    renderAtViewport(<ProfileAccessRoute />, 1440);
    await waitFor(() => expect(screen.getByText('authenticated profile page')).toBeTruthy());
    expect(screen.queryByText('profile.guestTitle')).toBeNull();
  });

  it('keeps public Creator links in settings for signed-in users', () => {
    useAuthMock.mockReturnValue({ user: { uid: 'user-1' } });
    renderAtViewport(<SettingsPage />, 390);

    expect(screen.getByText('creatorPilot.program')).toBeTruthy();
    expect(screen.getByText('creatorPilot.guide')).toBeTruthy();
  });
});
