import { describe, expect, it } from 'vitest';
import { detectBrowserLanguage, getInitialLanguage, getLanguageMode, persistLanguagePreference } from '../languagePreference.js';
import en from '../locales/en.json';
import fr from '../locales/fr.json';

function storage(values = {}) {
  const data = new Map(Object.entries(values));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

describe('language preference', () => {
  it('uses the browser language by default for visitors and signed-in sessions', () => {
    expect(detectBrowserLanguage({ language: 'fr-CA' })).toBe('fr');
    expect(getInitialLanguage(storage(), { language: 'fr-FR' })).toBe('fr');
    expect(getInitialLanguage(storage(), { language: 'en-GB' })).toBe('en');
  });

  it('uses an explicit saved choice instead of the browser language', () => {
    const saved = storage({ 'vuvio-language-auto': 'manual', 'vuvio-language': 'fr' });
    expect(getInitialLanguage(saved, { language: 'en-US' })).toBe('fr');
    expect(getLanguageMode(saved)).toBe('manual');
  });

  it('returns to browser language in automatic mode and preserves explicit choices', () => {
    const saved = storage({ 'vuvio-language-auto': 'manual', 'vuvio-language': 'en' });
    persistLanguagePreference('auto', saved);
    expect(getInitialLanguage(saved, { language: 'fr-FR' })).toBe('fr');
    expect(getLanguageMode(saved)).toBe('auto');
    persistLanguagePreference('en', saved);
    expect(getInitialLanguage(saved, { language: 'fr-FR' })).toBe('en');
  });

  it('provides the public Creator labels in both locales', () => {
    expect(en.creatorPilot.guide).toBe('Creator Guide');
    expect(en.creatorPilot.becomeCreator).toBe('Become a Creator');
    expect(en.creatorPilot.program).toBe('Creator Pilot Program');
    expect(fr.creatorPilot.guide).toBe('Guide du créateur');
    expect(fr.creatorPilot.becomeCreator).toBe('Devenir créateur');
    expect(fr.creatorPilot.program).toBe('Programme des créateurs pilotes');
  });
});
