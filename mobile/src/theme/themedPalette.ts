import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme, type ThemePalette } from '../context/ThemeContext';

/**
 * Dynamic adapter mapping legacy `COLORS` token names onto the live
 * `ThemeContext` palette so switching Light/Dark mode or Accent color
 * updates every screen and component instantaneously.
 */
export interface LegacyThemedColors {
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  brand: string;
  brandSoft: string;
  live: string;
  liveSoft: string;
  emerald: string;
  emeraldSoft: string;
  amber: string;
  white: string;
  black: string;
  lightBg: string;
  lightCard: string;
  lightSubtle: string;
  lightBorder: string;
  lightBorderSoft: string;
  lightText: string;
  lightTextBody: string;
  lightMuted: string;
  brandOrangeSoft: string;
  brandOrangeBorder: string;
  brandOrangeDark: string;
  emeraldLightBg: string;
  emeraldLightText: string;
  indigoLightBg: string;
  indigoText: string;
  violetLightBg: string;
  violetText: string;
  skyLightBg: string;
  skyText: string;
  dangerLightBg: string;
  dangerLightBorder: string;
  dangerText: string;
}

export function buildLegacyThemedColors(c: ThemePalette): LegacyThemedColors {
  return {
    bg: c.bg,
    surface: c.surface,
    surfaceElevated: c.surfaceElevated,
    surfaceMuted: c.surfaceMuted,
    border: c.border,
    borderStrong: c.borderStrong,
    textPrimary: c.text,
    textSecondary: c.textBody,
    textMuted: c.muted,
    brand: c.brand,
    brandSoft: c.brandSoft,
    live: c.live,
    liveSoft: c.liveSoft,
    emerald: c.emerald,
    emeraldSoft: c.emeraldSoft,
    amber: c.amber,
    white: c.white,
    black: c.black,
    lightBg: c.bg,
    lightCard: c.surface,
    lightSubtle: c.surfaceMuted,
    lightBorder: c.border,
    lightBorderSoft: c.borderSoft,
    lightText: c.text,
    lightTextBody: c.textBody,
    lightMuted: c.muted,
    brandOrangeSoft: c.brandSoft,
    brandOrangeBorder: c.brandBorder,
    brandOrangeDark: c.brandDark,
    emeraldLightBg: c.emeraldSoft,
    emeraldLightText: c.emerald,
    indigoLightBg: c.surfaceMuted,
    indigoText: '#6366F1',
    violetLightBg: c.surfaceMuted,
    violetText: '#7C3AED',
    skyLightBg: c.surfaceMuted,
    skyText: '#0284C7',
    dangerLightBg: c.dangerBg,
    dangerLightBorder: c.dangerBorder,
    dangerText: c.dangerText,
  };
}

export function useThemedColors(): {
  COLORS: LegacyThemedColors;
  colors: ThemePalette;
  isDark: boolean;
} {
  const { colors, isDark } = useTheme();
  const COLORS = useMemo(() => buildLegacyThemedColors(colors), [colors]);
  return { COLORS, colors, isDark };
}

/**
 * Runtime StyleSheet token remapper for legacy `StyleSheet.create({...})`
 * blocks that originally baked dark-mode hexes from static `COLORS`.
 */
const DARK_HEX_MAP: Record<string, keyof ThemePalette> = {
  '#070d1a': 'bg',
  '#070e1c': 'bg',
  '#0b1221': 'headerBg',
  '#0e1526': 'surface',
  '#0f172a': 'surface',
  '#131c31': 'surfaceElevated',
  '#1a243c': 'surfaceMuted',
  '#1e293b': 'surfaceMuted',
  '#f8fafc': 'text',
  '#e2e8f0': 'text',
  '#cbd5e1': 'textBody',
  '#94a3b8': 'muted',
  '#ff6b00': 'brand',
  '#ea580c': 'brandDark',
};

const DARK_RGBA_MAP: Record<string, keyof ThemePalette> = {
  'rgba(255,255,255,0.10)': 'border',
  'rgba(255,255,255,0.1)': 'border',
  'rgba(255,255,255,0.18)': 'borderStrong',
  'rgba(255,255,255,0.06)': 'surfaceMuted',
  'rgba(255,255,255,0.05)': 'surfaceMuted',
  'rgba(255,255,255,0.04)': 'surfaceMuted',
  'rgba(255,255,255,0.08)': 'border',
  'rgba(255,107,0,0.16)': 'brandSoft',
  'rgba(255,107,0,0.18)': 'brandSoft',
};

const COLOR_PROP_KEYS = new Set([
  'backgroundColor',
  'color',
  'borderColor',
  'borderTopColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderRightColor',
  'tintColor',
  'shadowColor',
]);

function remapColorValue(val: unknown, palette: ThemePalette, isDark: boolean): unknown {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim().toLowerCase();
  // Always remap brand accent colors in both light & dark mode
  if (trimmed === '#ff6b00' || trimmed === '#ea580c' || trimmed === 'rgba(255,107,0,0.16)' || trimmed === 'rgba(255,107,0,0.18)') {
    const key = DARK_HEX_MAP[trimmed] || DARK_RGBA_MAP[trimmed];
    return key ? palette[key] : val;
  }
  if (isDark) return val;
  const hexKey = DARK_HEX_MAP[trimmed];
  if (hexKey) return palette[hexKey];
  const rgbaKey = DARK_RGBA_MAP[trimmed];
  if (rgbaKey) return palette[rgbaKey];
  // Remap static light-mode hexes when needed is already handled by dark mode default
  return val;
}

export function remapStyleSheet<T extends Record<string, any>>(
  baseStyles: T,
  palette: ThemePalette,
  isDark: boolean
): T {
  const flat: Record<string, Record<string, unknown>> = {};
  for (const key of Object.keys(baseStyles)) {
    const resolved = StyleSheet.flatten(baseStyles[key]);
    if (!resolved || typeof resolved !== 'object') {
      flat[key] = baseStyles[key];
      continue;
    }
    const next: Record<string, unknown> = { ...resolved };
    let changed = false;
    for (const prop of Object.keys(next)) {
      if (COLOR_PROP_KEYS.has(prop)) {
        const mapped = remapColorValue(next[prop], palette, isDark);
        if (mapped !== next[prop]) {
          next[prop] = mapped;
          changed = true;
        }
      }
    }
    // Keep white text readable if a container background flipped to light surface
    if (
      !isDark &&
      typeof next.color === 'string' &&
      next.color.toLowerCase() === '#ffffff' &&
      typeof next.backgroundColor === 'string' &&
      (next.backgroundColor.toLowerCase() === palette.surface.toLowerCase() ||
        next.backgroundColor.toLowerCase() === palette.bg.toLowerCase() ||
        next.backgroundColor.toLowerCase() === palette.surfaceMuted.toLowerCase())
    ) {
      next.color = palette.text;
      changed = true;
    }
    flat[key] = changed ? next : baseStyles[key];
  }
  return flat as T;
}

export function useRemappedStyles<T extends Record<string, any>>(baseStyles: T): T {
  const { colors, isDark } = useTheme();
  return useMemo(() => remapStyleSheet(baseStyles, colors, isDark), [baseStyles, colors, isDark]);
}
