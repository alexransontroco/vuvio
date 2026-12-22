// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { navigate, updateProfile, refreshUserProfile, authState } = vi.hoisted(() => ({
  navigate: vi.fn(),
  updateProfile: vi.fn(),
  refreshUserProfile: vi.fn(),
  authState: { user: { uid: 'new-local-user' }, userProfile: null, authLoading: false, profileLoading: false },
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ state: { returnTo: '/watch' } }),
  Navigate: ({ to, state, replace }) => { navigate(to, { state, replace }); return null; },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));
vi.mock('framer-motion', async () => {
  const ReactModule = await import('react');
  return {
    AnimatePresence: ({ children }) => children,
    motion: { div: ({ children, ...props }) => ReactModule.createElement('div', props, children) },
  };
});
vi.mock('../../../context/AuthContext.jsx', () => ({
  useAuth: () => ({ ...authState, updateProfile, refreshUserProfile }),
}));
vi.mock('../useOnboardingDraft.js', () => ({
  useOnboardingDraft: () => ({
    draft: { step: 0, selectedCategories: [], activities: [], selectedEquipment: [], bio: '', displayName: '', avatarDataUrl: '' },
    patch: vi.fn(), setStep: vi.fn(), nextStep: vi.fn(), prevStep: vi.fn(), toggleCategory: vi.fn(),
    toggleActivity: vi.fn(), addCustomActivity: vi.fn(), addEquipment: vi.fn(), removeEquipment: vi.fn(),
    updateEquipment: vi.fn(), hasEquipment: false, reset: vi.fn(),
  }),
  clearDraft: vi.fn(),
}));
vi.mock('../components/ProgressBar.jsx', () => ({ default: () => null }));
vi.mock('../components/VuvioCompanionMessage.jsx', () => ({ default: () => null }));
vi.mock('../../../components/BrandMark.jsx', () => ({ default: () => null }));
vi.mock('../steps/StepCover.jsx', () => ({ default: () => null }));
vi.mock('../steps/StepInterests.jsx', () => ({ default: () => null }));
vi.mock('../steps/StepActivities.jsx', () => ({ default: () => null }));
vi.mock('../steps/StepEquipment.jsx', () => ({ default: () => null }));
vi.mock('../steps/StepBio.jsx', () => ({ default: () => null }));
vi.mock('../steps/StepRecap.jsx', () => ({ default: () => null }));

import OnboardingShell from '../OnboardingShell.jsx';

describe('OnboardingShell', () => {
  beforeEach(() => {
    HTMLElement.prototype.scrollTo = vi.fn();
    navigate.mockClear();
    updateProfile.mockReset().mockResolvedValue(undefined);
    refreshUserProfile.mockReset().mockResolvedValue(undefined);
    Object.assign(authState, { user: { uid: 'new-local-user' }, userProfile: null, authLoading: false, profileLoading: false });
  });

  it('persists completion before leaving in local development', async () => {
    render(<OnboardingShell />);

    fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));

    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({ onboardingCompleted: true }));
    expect(refreshUserProfile).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/watch', { replace: true });
  });

  it('waits for Auth before rendering onboarding', () => {
    authState.authLoading = true;
    const { container } = render(<OnboardingShell />);

    expect(container.firstChild).toBeNull();
  });

  it('redirects guests to login and retains the onboarding return path', () => {
    authState.user = null;
    render(<OnboardingShell />);

    expect(navigate).toHaveBeenCalledWith('/login', { state: { returnTo: '/experimental/onboarding' }, replace: true });
  });

  it('redirects accounts that already completed onboarding to Watch', () => {
    authState.userProfile = { onboardingCompleted: true };
    render(<OnboardingShell />);

    expect(navigate).toHaveBeenCalledWith('/watch', { state: undefined, replace: true });
  });
});
