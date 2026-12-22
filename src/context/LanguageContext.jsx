import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import i18n from '../i18n/index.js';
import { getInitialLanguage, getLanguageMode, persistLanguagePreference } from '../i18n/languagePreference.js';

const LanguageContext = createContext({
  language: 'en',
  mode: 'auto',
  setLanguage: () => {},
});

export function LanguageProvider({ children }) {
  const [mode, setMode] = useState(() => getLanguageMode());
  const [language, setLanguageState] = useState(() => getInitialLanguage());

  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', language);
    }
  }, [language]);

  const setLanguage = useCallback((next) => {
    if (next === 'auto') {
      if (typeof window !== 'undefined') {
        persistLanguagePreference('auto');
      }
      setMode('auto');
      setLanguageState(getInitialLanguage(null));
      return;
    }
    const safe = next === 'fr' ? 'fr' : 'en';
    if (typeof window !== 'undefined') {
      persistLanguagePreference(safe);
    }
    void i18n.changeLanguage(safe);
    setMode('manual');
    setLanguageState(safe);
  }, []);

  const value = useMemo(() => ({ language, mode, setLanguage }), [language, mode, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
