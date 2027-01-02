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
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { setHapticsEnabled as applyGlobalHapticsEnabled } from '../utils/haptics';

export type PreferredVideoQuality = 'auto' | 'hd' | 'saver';

const SPOILER_KEY = 'maidanlive_spoiler_free_v1';
const DATA_SAVER_KEY = 'maidanlive_data_saver_v1';
const VIDEO_QUALITY_KEY = 'maidanlive_video_quality_v1';
const HAPTICS_KEY = 'maidanlive_haptics_enabled_v1';

async function readPref(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    }
    const stored = await AsyncStorage.getItem(key);
    if (stored !== null) return stored;
    // One-time migration from SecureStore
    const legacy = await SecureStore.getItemAsync(key);
    if (legacy !== null) {
      await AsyncStorage.setItem(key, legacy);
      void SecureStore.deleteItemAsync(key).catch(() => {});
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}

async function writePref(key: string, val: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, val);
      return;
    }
    await AsyncStorage.setItem(key, val);
  } catch {
    // Non-fatal
  }
}

interface PreferencesContextValue {
  spoilerFree: boolean;
  setSpoilerFree: (next: boolean) => void;
  toggleSpoilerFree: () => void;
  dataSaver: boolean;
  setDataSaver: (next: boolean) => void;
  toggleDataSaver: () => void;
  preferredQuality: PreferredVideoQuality;
  setPreferredQuality: (next: PreferredVideoQuality) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (next: boolean) => void;
  toggleHapticsEnabled: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [spoilerFree, setSpoilerFreeState] = useState(false);
  const [dataSaver, setDataSaverState] = useState(false);
  const [preferredQuality, setPreferredQualityState] =
    useState<PreferredVideoQuality>('auto');
  const [hapticsEnabled, setHapticsEnabledState] = useState(true);

  useEffect(() => {
    void Promise.all([
      readPref(SPOILER_KEY),
      readPref(DATA_SAVER_KEY),
      readPref(VIDEO_QUALITY_KEY),
      readPref(HAPTICS_KEY),
    ]).then(([spoilerRaw, saverRaw, qualityRaw, hapticsRaw]) => {
      setSpoilerFreeState(spoilerRaw === '1' || spoilerRaw === 'true');
      setDataSaverState(saverRaw === '1' || saverRaw === 'true');
      if (qualityRaw === 'auto' || qualityRaw === 'hd' || qualityRaw === 'saver') {
        setPreferredQualityState(qualityRaw);
      }
      const enabled = hapticsRaw === null ? true : hapticsRaw !== '0' && hapticsRaw !== 'false';
      setHapticsEnabledState(enabled);
      applyGlobalHapticsEnabled(enabled);
    });
  }, []);

  const setSpoilerFree = useCallback((next: boolean) => {
    setSpoilerFreeState(next);
    void writePref(SPOILER_KEY, next ? '1' : '0');
  }, []);

  const toggleSpoilerFree = useCallback(() => {
    setSpoilerFreeState((prev) => {
      const next = !prev;
      void writePref(SPOILER_KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  const setDataSaver = useCallback((next: boolean) => {
    setDataSaverState(next);
    void writePref(DATA_SAVER_KEY, next ? '1' : '0');
    if (next) {
      setPreferredQualityState('saver');
      void writePref(VIDEO_QUALITY_KEY, 'saver');
    }
  }, []);

  const toggleDataSaver = useCallback(() => {
    setDataSaverState((prev) => {
      const next = !prev;
      void writePref(DATA_SAVER_KEY, next ? '1' : '0');
      if (next) {
        setPreferredQualityState('saver');
        void writePref(VIDEO_QUALITY_KEY, 'saver');
      } else {
        setPreferredQualityState('auto');
        void writePref(VIDEO_QUALITY_KEY, 'auto');
      }
      return next;
    });
  }, []);

  const setPreferredQuality = useCallback((next: PreferredVideoQuality) => {
    setPreferredQualityState(next);
    void writePref(VIDEO_QUALITY_KEY, next);
    const shouldSave = next === 'saver';
    setDataSaverState(shouldSave);
    void writePref(DATA_SAVER_KEY, shouldSave ? '1' : '0');
  }, []);

  const setHapticsEnabled = useCallback((next: boolean) => {
    setHapticsEnabledState(next);
    applyGlobalHapticsEnabled(next);
    void writePref(HAPTICS_KEY, next ? '1' : '0');
  }, []);

  const toggleHapticsEnabled = useCallback(() => {
    setHapticsEnabledState((prev) => {
      const next = !prev;
      applyGlobalHapticsEnabled(next);
      void writePref(HAPTICS_KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      spoilerFree,
      setSpoilerFree,
      toggleSpoilerFree,
      dataSaver,
      setDataSaver,
      toggleDataSaver,
      preferredQuality,
      setPreferredQuality,
      hapticsEnabled,
      setHapticsEnabled,
      toggleHapticsEnabled,
    }),
    [
      spoilerFree,
      setSpoilerFree,
      toggleSpoilerFree,
      dataSaver,
      setDataSaver,
      toggleDataSaver,
      preferredQuality,
      setPreferredQuality,
      hapticsEnabled,
      setHapticsEnabled,
      toggleHapticsEnabled,
    ]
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
