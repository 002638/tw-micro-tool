import React, { createContext, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS } from './translations';
import { LangCode, LanguageOption, LocalizedText, SUPPORTED_LANGUAGES } from './types';

const LANG_STORAGE_KEY = 'tw_microtools_lang_v1';

function detectInitialLang(): LangCode {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY) as LangCode | null;
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage error
  }

  if (typeof navigator !== 'undefined') {
    const navLang = (navigator.language || '').toLowerCase();
    if (navLang.startsWith('vi')) return 'vi';
    if (navLang.startsWith('id') || navLang.startsWith('in')) return 'id';
    if (navLang.startsWith('tl') || navLang.startsWith('fil')) return 'tl';
    if (navLang.startsWith('th')) return 'th';
    if (navLang.startsWith('en')) return 'en';
  }
  return 'zh-TW';
}

interface I18nContextValue {
  lang: LangCode;
  setLang: (code: LangCode) => void;
  t: (key: string) => string;
  pick: (text: LocalizedText) => string;
  languages: LanguageOption[];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<LangCode>(detectInitialLang);

  useEffect(() => {
    const meta = SUPPORTED_LANGUAGES.find((item) => item.code === lang);
    if (meta && typeof document !== 'undefined') {
      document.documentElement.lang = meta.htmlLang;
    }
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  const setLang = (code: LangCode) => {
    setLangState(code);
  };

  const t = (key: string): string => {
    return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS['zh-TW'][key] ?? key;
  };

  const pick = (text: LocalizedText): string => {
    return text[lang] ?? text['zh-TW'];
  };

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang,
        t,
        pick,
        languages: SUPPORTED_LANGUAGES,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
