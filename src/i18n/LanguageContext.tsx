import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { formatBytes, formatCount, formatNumber } from '../lib/format';
import { isNativeApp } from '../lib/platform';
import { DEFAULT_LANG, detectLang, isLang, MESSAGES, type Fmt, type Lang, type Messages } from './messages';

const STORAGE_KEY = 'smallerisbetter-lang';

interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Messages;
  fmt: Fmt;
}

const LanguageContext = createContext<I18n | null>(null);

/**
 * The Android app always follows the phone's language and has no switch.
 * The website uses the language chosen with the EN / PL switch, or English.
 */
function readInitialLang(): Lang {
  if (isNativeApp()) return detectLang(navigator.language);
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isLang(stored)) return stored;
  } catch {
    // Storage blocked, e.g. in some private modes: use the default below.
  }
  return DEFAULT_LANG;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  // Android app: follow the phone when its language changes while the app is open.
  useEffect(() => {
    if (!isNativeApp()) return;
    const follow = () => setLangState(detectLang(navigator.language));
    window.addEventListener('languagechange', follow);
    return () => window.removeEventListener('languagechange', follow);
  }, []);

  const value = useMemo<I18n>(() => {
    const t = MESSAGES[lang];
    const fmt: Fmt = {
      bytes: (bytes) => formatBytes(bytes, t.locale),
      number: (n) => formatNumber(n, t.locale),
      count: (n, forms) => formatCount(n, forms, t.locale),
    };
    return {
      lang,
      t,
      fmt,
      setLang: (next) => {
        setLangState(next);
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // Not saved; the choice still applies until the page is closed.
        }
      },
    };
  }, [lang]);

  useEffect(() => {
    const { t } = value;
    document.documentElement.lang = lang;
    document.title = t.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description);
  }, [lang, value]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): I18n {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useI18n must be used inside <LanguageProvider>');
  return context;
}
