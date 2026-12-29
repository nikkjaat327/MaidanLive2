import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const SPOILER_KEY = 'maidanlive_spoiler_free_v1';

async function readSpoilerPref(): Promise<boolean> {
  try {
    const raw =
      Platform.OS === 'web'
        ? typeof localStorage !== 'undefined'
          ? localStorage.getItem(SPOILER_KEY)
          : null
        : await SecureStore.getItemAsync(SPOILER_KEY);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

async function writeSpoilerPref(val: boolean): Promise<void> {
  try {
    const encoded = val ? '1' : '0';
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(SPOILER_KEY, encoded);
      return;
    }
    await SecureStore.setItemAsync(SPOILER_KEY, encoded);
  } catch {
    // Non-fatal
  }
}

interface PreferencesContextValue {
  spoilerFree: boolean;
  setSpoilerFree: (next: boolean) => void;
  toggleSpoilerFree: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [spoilerFree, setSpoilerFreeState] = useState(false);

  useEffect(() => {
    void readSpoilerPref().then(setSpoilerFreeState);
  }, []);

  const setSpoilerFree = useCallback((next: boolean) => {
    setSpoilerFreeState(next);
    void writeSpoilerPref(next);
  }, []);

  const toggleSpoilerFree = useCallback(() => {
    setSpoilerFreeState((prev) => {
      const next = !prev;
      void writeSpoilerPref(next);
      return next;
    });
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({ spoilerFree, setSpoilerFree, toggleSpoilerFree }),
    [spoilerFree, setSpoilerFree, toggleSpoilerFree]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside PreferencesProvider');
  }
  return ctx;
}
