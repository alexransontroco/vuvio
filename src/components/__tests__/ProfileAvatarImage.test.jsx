// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));

import ProfileAvatarImage from '../ProfileAvatarImage.jsx';

describe('ProfileAvatarImage', () => {
  it('uses the Vuvio avatar when the profile image fails and keeps a diagnostic marker', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<ProfileAvatarImage src="/profile-image.png" alt="Creator avatar" />);
    const image = container.querySelector('img');

    fireEvent.error(image);

    expect(container.querySelector('img').getAttribute('src')).toBe('/assets/icons/icon-192.png');
    expect(container.querySelector('img').dataset.profileImageError).toBe('load-failed');
    expect(warning).toHaveBeenCalledWith('[profile-image] Avatar request failed; using the Vuvio fallback.');
  });
});
