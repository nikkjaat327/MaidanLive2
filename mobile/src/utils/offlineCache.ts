import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = 'maidanlive_cache_v1:';
const MAX_DEFAULT_AGE_MS = 1000 * 60 * 60 * 24 * 3; // 3 days

export interface CachedEnvelope<T> {
  data: T;
  savedAt: number;
}

export async function writeOfflineCache<T>(key: string, data: T): Promise<void> {
  const fullKey = `${CACHE_PREFIX}${key}`;
  const payload: CachedEnvelope<T> = {
    data,
    savedAt: Date.now(),
  };
  try {
    const serialized = JSON.stringify(payload);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(fullKey, serialized);
      return;
    }
    await AsyncStorage.setItem(fullKey, serialized);
  } catch {
    // Non-fatal: quota or unsupported storage
  }
}

export async function readOfflineCache<T>(
  key: string,
  maxAgeMs = MAX_DEFAULT_AGE_MS
): Promise<CachedEnvelope<T> | null> {
  const fullKey = `${CACHE_PREFIX}${key}`;
  try {
    const raw =
      Platform.OS === 'web'
        ? typeof localStorage !== 'undefined'
          ? localStorage.getItem(fullKey)
          : null
        : await AsyncStorage.getItem(fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEnvelope<T>;
    if (!parsed || typeof parsed.savedAt !== 'number') return null;
    if (Date.now() - parsed.savedAt > maxAgeMs) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function formatCacheAge(savedAt: number, isHindi = false): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - savedAt) / 1000));
  if (diffSec < 60) return isHindi ? 'अभी अपडेट किया गया' : 'Updated just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return isHindi ? `${diffMin} मिनट पहले सेव किया गया` : `Saved ${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return isHindi ? `${diffHr} घंटे पहले सेव किया गया` : `Saved ${diffHr}h ago`;
  }
  const diffDays = Math.floor(diffHr / 24);
  return isHindi ? `${diffDays} दिन पहले सेव किया गया` : `Saved ${diffDays}d ago`;
}
