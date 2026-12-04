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
  const delayMs = options?.delayMs ?? 0;
  const restoredForKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const savePosition = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      memoryScrollMap.set(key, y);
      const map = readStoredMap();
      map[key] = y;
      writeStoredMap(map);
    };

    let timer: number | null = null;
    const onScroll = () => {
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        savePosition();
      }, 150);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      savePosition();
    };
  }, [key]);

  useEffect(() => {
    if (typeof window === 'undefined' || !ready) return;
    if (restoredForKeyRef.current === key) return;
    restoredForKeyRef.current = key;

    const stored = readStoredMap();
    const savedY = memoryScrollMap.get(key) ?? stored[key];
    if (typeof savedY !== 'number' || savedY <= 0) return;

    const runRestore = () => {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'auto' });
      });
    };

    if (delayMs > 0) {
      const t = window.setTimeout(runRestore, delayMs);
      return () => window.clearTimeout(t);
    }
    runRestore();
  }, [key, ready, delayMs]);
}
