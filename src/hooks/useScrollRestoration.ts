import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const SCROLL_MAP_KEY = 'maidanlive_scroll_positions_v1';
const MAX_SCROLL_KEYS = 80;
const memoryScrollMap = new Map<string, number>();

function readStoredMap(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(SCROLL_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function writeStoredMap(map: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Object.entries(map).slice(-MAX_SCROLL_KEYS);
    window.sessionStorage.setItem(SCROLL_MAP_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore quota errors
  }
}

export function clearScrollRestorationCache(prefix?: string): void {
  if (!prefix) {
    memoryScrollMap.clear();
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(SCROLL_MAP_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    return;
  }

  for (const key of Array.from(memoryScrollMap.keys())) {
    if (key.startsWith(prefix)) {
      memoryScrollMap.delete(key);
    }
  }
  const stored = readStoredMap();
  let changed = false;
  for (const key of Object.keys(stored)) {
    if (key.startsWith(prefix)) {
      delete stored[key];
      changed = true;
    }
  }
  if (changed) {
    writeStoredMap(stored);
  }
}

export function useScrollRestoration(
  storageKey?: string,
  options?: { ready?: boolean; delayMs?: number }
): void {
  const location = useLocation();
  const key = storageKey || `${location.pathname}${location.search}`;
  const ready = options?.ready !== false;
  const resetForKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    clearScrollRestorationCache();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !ready) return;
    if (resetForKeyRef.current === key) return;
    resetForKeyRef.current = key;

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
    }
  }, [key, ready]);
}
