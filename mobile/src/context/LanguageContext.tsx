import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export type AppLanguage = 'en' | 'hi';

const LANG_KEY = 'maidanlive_language_v1';

async function readStoredLanguage(): Promise<AppLanguage | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? typeof localStorage !== 'undefined'
          ? localStorage.getItem(LANG_KEY)
          : null
        : await SecureStore.getItemAsync(LANG_KEY);
    return raw === 'hi' || raw === 'en' ? raw : null;
  } catch {
    return null;
  }
}

async function writeStoredLanguage(lang: AppLanguage): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_KEY, lang);
      return;
    }
    await SecureStore.setItemAsync(LANG_KEY, lang);
  } catch {
    // Non-fatal
  }
}

interface LanguageContextValue {
  language: AppLanguage;
  isHi: boolean;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  tr: (en: string, hi: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    void readStoredLanguage().then((saved) => {
      if (saved) setLanguageState(saved);
    });
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    void writeStoredLanguage(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'hi' : 'en';
      void writeStoredLanguage(next);
      return next;
    });
  }, []);

  const tr = useCallback(
    (en: string, hi: string) => (language === 'hi' ? hi : en),
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isHi: language === 'hi',
      setLanguage,
      toggleLanguage,
      tr,
    }),
    [language, setLanguage, toggleLanguage, tr]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
