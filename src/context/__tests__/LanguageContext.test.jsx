// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useTranslation } from 'react-i18next';
import { LanguageProvider, useLanguage } from '../LanguageContext.jsx';

function LanguageProbe() {
  const { t } = useTranslation();
  const { language, mode, setLanguage } = useLanguage();
  return (
    <div>
      <output>{`${language}:${mode}:${t('creatorPilot.becomeCreator')}`}</output>
      <button type="button" onClick={() => setLanguage('fr')}>fr</button>
      <button type="button" onClick={() => setLanguage('en')}>en</button>
      <button type="button" onClick={() => setLanguage('auto')}>auto</button>
    </div>
  );
}

describe('LanguageProvider', () => {
  afterEach(() => cleanup());

  it('updates i18next and persists a manual language selection', async () => {
    localStorage.clear();
    const view = render(<LanguageProvider><LanguageProbe /></LanguageProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'fr' }));

    await waitFor(() => expect(screen.getByText('fr:manual:Devenir créateur')).toBeTruthy());
    expect(localStorage.getItem('vuvio-language')).toBe('fr');
    expect(localStorage.getItem('vuvio-language-auto')).toBe('manual');

    view.unmount();
    render(<LanguageProvider><LanguageProbe /></LanguageProvider>);
    await waitFor(() => expect(screen.getByText('fr:manual:Devenir créateur')).toBeTruthy());
  });

  it('switches back to the browser language in automatic mode', async () => {
    localStorage.clear();
    const languageDescriptor = Object.getOwnPropertyDescriptor(window.navigator, 'language');
    Object.defineProperty(window.navigator, 'language', { configurable: true, value: 'en-US' });
    render(<LanguageProvider><LanguageProbe /></LanguageProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'fr' }));
    await waitFor(() => expect(screen.getByText('fr:manual:Devenir créateur')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'auto' }));
    await waitFor(() => expect(screen.getByText('en:auto:Become a Creator')).toBeTruthy());
    if (languageDescriptor) Object.defineProperty(window.navigator, 'language', languageDescriptor);
  });
});
