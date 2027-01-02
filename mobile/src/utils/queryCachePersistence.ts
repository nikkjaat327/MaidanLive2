import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Query, QueryClient, QueryKey } from '@tanstack/react-query';

const STORAGE_KEY = 'maidanlive_query_cache_v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_ENTRIES = 24;
const MAX_SERIALIZED_BYTES = 1_500_000; // ~1.5 MB guard for AsyncStorage
const PERSIST_DEBOUNCE_MS = 1200;

interface CachedQueryEntry {
  queryKey: QueryKey;
  data: unknown;
  dataUpdatedAt: number;
  scopedUserId?: string;
}

interface PersistedPayload {
  savedAt: number;
  entries: CachedQueryEntry[];
}

function getScopedUserId(queryKey: QueryKey): string | undefined {
  const scope = queryKey[0];
  const sub = queryKey[1];
  const third = queryKey[2];
  if (
    (scope === 'players' && sub === 'my-profile') ||
    (scope === 'academies' &&
      (sub === 'my-connections' || sub === 'bookmarks' || sub === 'me-summary'))
  ) {
    if (typeof third === 'string' && third && third !== 'guest') {
      return third;
    }
  }
  return undefined;
}

/**
 * Only persist safe, read-only essentials so the user can view their
 * Player ID summary, saved/home fixtures, calendar, and academy listings offline.
 */
function shouldPersistQuery(queryKey: QueryKey): boolean {
  if (!Array.isArray(queryKey) || queryKey.length === 0) return false;
  const [scope, sub] = queryKey;
  if (scope === 'streams' && sub === 'home') return true;
  if (scope === 'tournaments' && sub === 'home') return true;
  if (scope === 'sponsors' && sub === 'home_feed') return true;
  if (scope === 'calendar' && (sub === 'streams' || sub === 'tournaments')) return true;
  if (scope === 'players' && sub === 'my-profile') return true;
  if (
    scope === 'academies' &&
    (sub === 'my-connections' || sub === 'bookmarks' || sub === 'me-summary' || sub === 'list')
  ) {
    return true;
  }
  return false;
}

function isPersistableQuery(query: Query): boolean {
  if (query.state.status !== 'success') return false;
  if (query.state.data === undefined) return false;
  return shouldPersistQuery(query.queryKey);
}

export async function hydrateQueryClient(queryClient: QueryClient): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as PersistedPayload | null;
    if (!parsed || !Array.isArray(parsed.entries)) return;

    const now = Date.now();
    for (const entry of parsed.entries) {
      if (!entry || !Array.isArray(entry.queryKey)) continue;
      if (!shouldPersistQuery(entry.queryKey)) continue;
      if (typeof entry.dataUpdatedAt !== 'number' || now - entry.dataUpdatedAt > CACHE_TTL_MS) {
        continue;
      }
      queryClient.setQueryData(entry.queryKey, entry.data, {
        updatedAt: entry.dataUpdatedAt,
      });
    }
  } catch {
    // Ignore corrupt cache payloads silently
  }
}

export async function persistQueryClient(queryClient: QueryClient): Promise<void> {
  try {
    const now = Date.now();
    const candidates = queryClient
      .getQueryCache()
      .getAll()
      .filter(isPersistableQuery)
      .filter((q) => now - q.state.dataUpdatedAt <= CACHE_TTL_MS)
      .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
      .slice(0, MAX_ENTRIES);

    const entries: CachedQueryEntry[] = candidates.map((q) => ({
      queryKey: q.queryKey,
      data: q.state.data,
      dataUpdatedAt: q.state.dataUpdatedAt,
      scopedUserId: getScopedUserId(q.queryKey),
    }));

    const payload: PersistedPayload = {
      savedAt: now,
      entries,
    };
    const serialized = JSON.stringify(payload);
    if (serialized.length > MAX_SERIALIZED_BYTES) {
      // Trim oldest entries until under the cap
      const trimmed = [...entries];
      while (trimmed.length > 0) {
        trimmed.pop();
        const nextStr = JSON.stringify({ savedAt: now, entries: trimmed });
        if (nextStr.length <= MAX_SERIALIZED_BYTES) {
          await AsyncStorage.setItem(STORAGE_KEY, nextStr);
          return;
        }
      }
      return;
    }

    await AsyncStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Best-effort offline cache
  }
}

function isViewerScopedQuery(queryKey: QueryKey): boolean {
  if (getScopedUserId(queryKey)) return true;
  if (!Array.isArray(queryKey) || queryKey.length === 0) return false;
  const scope = queryKey[0];
  return (
    scope === 'reel-detail' ||
    scope === 'reels-tab' ||
    scope === 'savedHub' ||
    scope === 'global-search' ||
    scope === 'notifications' ||
    scope === 'chat' ||
    scope === 'messages' ||
    scope === 'conversations' ||
    scope === 'following' ||
    scope === 'community' ||
    scope === 'community-posts' ||
    scope === 'community-huddles' ||
    scope === 'reels' ||
    scope === 'global-search' ||
    scope === 'profile' ||
    scope === 'userProfile'
  );
}

let activePersistTimer: ReturnType<typeof setTimeout> | null = null;

export async function clearUserScopedQueryCache(queryClient: QueryClient): Promise<void> {
  if (activePersistTimer) {
    clearTimeout(activePersistTimer);
    activePersistTimer = null;
  }
  try {
    queryClient.removeQueries({
      predicate: (query) => isViewerScopedQuery(query.queryKey),
    });
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as PersistedPayload | null;
    if (!parsed || !Array.isArray(parsed.entries)) return;
    const nextEntries = parsed.entries.filter((entry) => !entry.scopedUserId);
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ savedAt: Date.now(), entries: nextEntries })
    );
  } catch {
    // Ignore storage errors on sign-out cleanup
  }
}

const OFFLINE_CACHE_PREFIX = 'maidanlive_cache_v1:';

export async function getAppCacheSizeBytes(): Promise<number> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter(
      (k) => k === STORAGE_KEY || k.startsWith(OFFLINE_CACHE_PREFIX)
    );
    if (cacheKeys.length === 0) return 0;
    const pairs = await AsyncStorage.multiGet(cacheKeys);
    let total = 0;
    for (const [, val] of pairs) {
      if (typeof val === 'string') total += val.length;
    }
    return total;
  } catch {
    return 0;
  }
}

export async function clearAppOfflineCache(queryClient: QueryClient): Promise<number> {
  const bytesBefore = await getAppCacheSizeBytes();
  if (activePersistTimer) {
    clearTimeout(activePersistTimer);
    activePersistTimer = null;
  }
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter(
      (k) => k === STORAGE_KEY || k.startsWith(OFFLINE_CACHE_PREFIX)
    );
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
    queryClient.clear();
  } catch {
    // Best-effort clear
  }
  return bytesBefore;
}

export function subscribeQueryClientPersistence(queryClient: QueryClient): () => void {
  const schedulePersist = () => {
    if (activePersistTimer) clearTimeout(activePersistTimer);
    activePersistTimer = setTimeout(() => {
      activePersistTimer = null;
      void persistQueryClient(queryClient);
    }, PERSIST_DEBOUNCE_MS);
  };

  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated') return;
    if (event.action?.type !== 'success') return;
    if (!shouldPersistQuery(event.query.queryKey)) return;
    schedulePersist();
  });

  return () => {
    if (activePersistTimer) {
      clearTimeout(activePersistTimer);
      activePersistTimer = null;
    }
    unsubscribe();
  };
}
