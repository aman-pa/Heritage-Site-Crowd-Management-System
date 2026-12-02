'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SUPPORTED_LANGUAGES, translateKey } from '@/lib/translations';
import DomTranslator from '@/components/i18n/DomTranslator';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'anvaya_language';

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState('en');

  const setLanguage = useCallback((langCode) => {
    const valid = SUPPORTED_LANGUAGES.some((l) => l.code === langCode) ? langCode : 'en';
    setLanguageState(valid);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = valid;
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, valid);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        setLanguage(saved);
      }
    } catch {}
  }, [setLanguage]);

  const t = useCallback(
    (key, fallback) => translateKey(language, key, fallback),
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        languages: SUPPORTED_LANGUAGES,
      }}
    >
      {children}
      <DomTranslator />
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: 'en',
      setLanguage: () => {},
      t: (key, fallback) => translateKey('en', key, fallback),
      languages: SUPPORTED_LANGUAGES,
    };
  }
  return context;
}
