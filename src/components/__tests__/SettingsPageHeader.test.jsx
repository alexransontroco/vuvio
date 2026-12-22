// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key) => key }) }));

import SettingsPageHeader from '../SettingsPageHeader.jsx';

afterEach(() => cleanup());

function CurrentPath() {
  return <output>{useLocation().pathname}</output>;
}

describe('SettingsPageHeader back navigation', () => {
  it('returns to the originating page', async () => {
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<><Link to="/creator-guide">Open guide</Link><CurrentPath /></>} />
          <Route path="/creator-guide" element={<><SettingsPageHeader variant="button" fallbackTo="/profile" /><CurrentPath /></>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Open guide' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'common.back' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'common.back' }));
    await waitFor(() => expect(screen.getByText('/profile')).toBeTruthy());
  });

  it('falls back to Profile when opened directly', () => {
    render(
      <MemoryRouter initialEntries={['/creators']}>
        <Routes>
          <Route path="/creators" element={<><SettingsPageHeader variant="button" fallbackTo="/profile" /><CurrentPath /></>} />
          <Route path="/profile" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.back' }));
    expect(screen.getByText('/profile')).toBeTruthy();
  });
});
