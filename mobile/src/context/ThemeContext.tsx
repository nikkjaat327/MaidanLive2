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

export type ThemeMode = 'light' | 'dark';
export type AccentKey = 'orange' | 'emerald' | 'blue' | 'crimson' | 'violet';

export interface AccentPreset {
  key: AccentKey;
  label: string;
  brand: string;
  brandDark: string;
  softLight: string;
  softDark: string;
  borderLight: string;
  borderDark: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    key: 'orange',
    label: 'Maidan Orange',
    brand: '#FF6B00',
    brandDark: '#EA580C',
    softLight: '#FFF0E3',
    softDark: 'rgba(255,107,0,0.18)',
    borderLight: '#FED7AA',
    borderDark: 'rgba(255,107,0,0.42)',
  },
  {
    key: 'emerald',
    label: 'Pitch Emerald',
    brand: '#10B981',
    brandDark: '#059669',
    softLight: '#ECFDF5',
    softDark: 'rgba(16,185,129,0.18)',
    borderLight: '#A7F3D0',
    borderDark: 'rgba(16,185,129,0.42)',
  },
  {
    key: 'blue',
    label: 'Stadium Blue',
    brand: '#2563EB',
    brandDark: '#1D4ED8',
    softLight: '#EFF6FF',
    softDark: 'rgba(37,99,235,0.20)',
    borderLight: '#BFDBFE',
    borderDark: 'rgba(59,130,246,0.45)',
  },
  {
    key: 'crimson',
    label: 'Match Crimson',
    brand: '#E11D48',
    brandDark: '#BE123C',
    softLight: '#FFF1F2',
    softDark: 'rgba(225,29,72,0.18)',
    borderLight: '#FECDD3',
    borderDark: 'rgba(225,29,72,0.45)',
  },
  {
    key: 'violet',
    label: 'Arena Violet',
    brand: '#7C3AED',
    brandDark: '#6D28D9',
    softLight: '#F5F3FF',
    softDark: 'rgba(124,58,237,0.20)',
    borderLight: '#DDD6FE',
    borderDark: 'rgba(139,92,246,0.45)',
  },
];

export interface ThemePalette {
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  headerBg: string;
  navBg: string;
  border: string;
  borderSoft: string;
  borderStrong: string;
  text: string;
  textBody: string;
  muted: string;
  icon: string;
  inputBg: string;
  brand: string;
  brandDark: string;
  brandSoft: string;
  brandBorder: string;
  live: string;
  liveSoft: string;
  emerald: string;
  emeraldSoft: string;
  amber: string;
  amberSoft: string;
  sky: string;
  skySoft: string;
  violet: string;
  violetSoft: string;
  accentPink: string;
  accentPinkSoft: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
  overlay: string;
  scrim: string;
  glassBg: string;
  glassBorder: string;
  white: string;
  black: string;
}

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  accentKey: AccentKey;
  setAccentKey: (key: AccentKey) => void;
  accent: AccentPreset;
  colors: ThemePalette;
  hydrated: boolean;
}

const MODE_STORAGE_KEY = 'maidanlive_mobile_theme_mode';
const ACCENT_STORAGE_KEY = 'maidanlive_mobile_theme_accent';

async function readStorage(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorage(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage error
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Ignore storage error
  }
}

function buildPalette(mode: ThemeMode, accent: AccentPreset): ThemePalette {
  const isDark = mode === 'dark';
  if (isDark) {
    return {
      bg: '#070D1A',
      surface: '#0E1526',
      surfaceElevated: '#131C31',
      surfaceMuted: '#1A243C',
      headerBg: '#0B1221',
      navBg: '#0E1526',
      border: 'rgba(255,255,255,0.10)',
      borderSoft: 'rgba(255,255,255,0.06)',
      borderStrong: 'rgba(255,255,255,0.18)',
      text: '#F8FAFC',
      textBody: '#CBD5E1',
      muted: '#94A3B8',
      icon: '#CBD5E1',
      inputBg: '#131C31',
      brand: accent.brand,
      brandDark: accent.brandDark,
      brandSoft: accent.softDark,
      brandBorder: accent.borderDark,
      live: '#EF4444',
      liveSoft: 'rgba(239,68,68,0.18)',
      emerald: '#10B981',
      emeraldSoft: 'rgba(16,185,129,0.18)',
      amber: '#F59E0B',
      amberSoft: 'rgba(245,158,11,0.18)',
      sky: '#38BDF8',
      skySoft: 'rgba(56,189,248,0.20)',
      violet: '#A78BFA',
      violetSoft: 'rgba(139,92,246,0.22)',
      accentPink: '#F472B6',
      accentPinkSoft: 'rgba(236,72,153,0.20)',
      dangerBg: 'rgba(239,68,68,0.14)',
      dangerBorder: 'rgba(239,68,68,0.38)',
      dangerText: '#F87171',
      overlay: 'rgba(2,6,23,0.72)',
      scrim: 'rgba(2,6,23,0.34)',
      glassBg: 'rgba(10,16,28,0.72)',
      glassBorder: 'rgba(255,255,255,0.30)',
      white: '#FFFFFF',
      black: '#000000',
    };
  }
  return {
    bg: '#F4F6FA',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#F1F5F9',
    headerBg: '#FFFFFF',
    navBg: '#FFFFFF',
    border: '#E2E8F0',
    borderSoft: '#F1F5F9',
    borderStrong: '#CBD5E1',
    text: '#0B162B',
    textBody: '#334155',
    muted: '#64748B',
    icon: '#334155',
    inputBg: '#F8FAFC',
    brand: accent.brand,
    brandDark: accent.brandDark,
    brandSoft: accent.softLight,
    brandBorder: accent.borderLight,
    live: '#EF4444',
    liveSoft: '#FEE2E2',
    emerald: '#059669',
    emeraldSoft: '#E7FBEF',
    amber: '#D97706',
    amberSoft: '#FEF3C7',
    sky: '#0284C7',
    skySoft: '#E0F2FE',
    violet: '#7C3AED',
    violetSoft: '#F3E8FF',
    accentPink: '#DB2777',
    accentPinkSoft: '#FCE7F3',
    dangerBg: '#FFF5F5',
    dangerBorder: '#FECACA',
    dangerText: '#DC2626',
    overlay: 'rgba(2,6,23,0.58)',
    scrim: 'rgba(2,6,23,0.30)',
    glassBg: 'rgba(15,23,42,0.68)',
    glassBorder: 'rgba(255,255,255,0.32)',
    white: '#FFFFFF',
    black: '#000000',
  };
}

const DEFAULT_ACCENT = ACCENT_PRESETS[0];

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'dark',
  isDark: true,
  setMode: () => {},
  toggleMode: () => {},
  accentKey: 'orange',
  setAccentKey: () => {},
  accent: DEFAULT_ACCENT,
  colors: buildPalette('dark', DEFAULT_ACCENT),
  hydrated: false,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [accentKey, setAccentKeyState] = useState<AccentKey>('orange');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [savedMode, savedAccent] = await Promise.all([
        readStorage(MODE_STORAGE_KEY),
        readStorage(ACCENT_STORAGE_KEY),
      ]);
      if (!active) return;
      if (savedMode === 'light' || savedMode === 'dark') {
        setModeState(savedMode);
      }
      if (
        savedAccent === 'orange' ||
        savedAccent === 'emerald' ||
        savedAccent === 'blue' ||
        savedAccent === 'crimson' ||
        savedAccent === 'violet'
      ) {
        setAccentKeyState(savedAccent);
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void writeStorage(MODE_STORAGE_KEY, next);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((curr) => {
      const next: ThemeMode = curr === 'light' ? 'dark' : 'light';
      void writeStorage(MODE_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setAccentKey = useCallback((next: AccentKey) => {
    setAccentKeyState(next);
    void writeStorage(ACCENT_STORAGE_KEY, next);
  }, []);

  const accent = useMemo(
    () => ACCENT_PRESETS.find((p) => p.key === accentKey) || DEFAULT_ACCENT,
    [accentKey]
  );

  const colors = useMemo(() => buildPalette(mode, accent), [mode, accent]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      setMode,
      toggleMode,
      accentKey,
      setAccentKey,
      accent,
      colors,
      hydrated,
    }),
    [mode, setMode, toggleMode, accentKey, setAccentKey, accent, colors, hydrated]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
