// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { navigate, updateProfile, refreshUserProfile } = vi.hoisted(() => ({
  navigate: vi.fn(),
  updateProfile: vi.fn(),
  refreshUserProfile: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ state: { returnTo: '/watch' } }),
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
  useAuth: () => ({ user: { uid: 'new-local-user' }, userProfile: null, updateProfile, refreshUserProfile }),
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
  });

  it('persists completion before leaving in local development', async () => {
    render(<OnboardingShell />);

    fireEvent.click(screen.getByRole('button', { name: 'onboarding.skip' }));

    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({ onboardingCompleted: true }));
    expect(refreshUserProfile).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/watch', { replace: true });
  });
});
