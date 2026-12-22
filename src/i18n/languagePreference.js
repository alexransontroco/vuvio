const LANGUAGE_KEY = 'vuvio-language';
const MODE_KEY = 'vuvio-language-auto';

export function normalizeLanguage(value) {
  return String(value || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function detectBrowserLanguage(nav = typeof navigator === 'undefined' ? null : navigator) {
  return normalizeLanguage(nav?.language || nav?.languages?.[0] || 'en');
}

export function getInitialLanguage(storage = typeof window === 'undefined' ? null : window.localStorage, nav) {
  if (storage?.getItem(MODE_KEY) === 'manual') {
    const saved = storage.getItem(LANGUAGE_KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  }
  return detectBrowserLanguage(nav);
}

export function getLanguageMode(storage = typeof window === 'undefined' ? null : window.localStorage) {
  return storage?.getItem(MODE_KEY) === 'manual' ? 'manual' : 'auto';
}

export function persistLanguagePreference(language, storage = window.localStorage) {
  if (language === 'auto') {
    storage.setItem(MODE_KEY, 'auto');
    storage.removeItem(LANGUAGE_KEY);
    return;
  }
  const safe = language === 'fr' ? 'fr' : 'en';
  storage.setItem(MODE_KEY, 'manual');
  storage.setItem(LANGUAGE_KEY, safe);
}
