import { QueryClient } from '@tanstack/react-query';
import type { MatchDetailBundleResponse } from '../services/liveStream/liveStreamService.ts';
import type { LiveStreamData } from '../types/index.ts';
import { pickFresherScore } from '../utils/viewerCache.ts';
import {
  clearPersistedScopeCaches,
  getPersistencePolicy,
  persistQueryRecord,
  readAllValidPersistedRecords,
  serializeQueryKey,
} from './indexedDbCache.ts';

export const appQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      retry: 1,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 6000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: 0,
    },
  },
});

let persistenceStarted = false;
const pendingPersistMap = new Map<string, { queryKey: readonly unknown[]; data: unknown; updatedAt: number }>();
let persistFlushTimer: number | null = null;

function flushPendingPersists() {
  persistFlushTimer = null;
  const entries = Array.from(pendingPersistMap.values());
  pendingPersistMap.clear();
  for (const item of entries) {
    void persistQueryRecord(item.queryKey, item.data, item.updatedAt);
  }
}

function schedulePersist(queryKey: readonly unknown[], data: unknown, updatedAt: number) {
  if (!getPersistencePolicy(queryKey) || data === undefined) return;
  const keyStr = serializeQueryKey(queryKey);
  pendingPersistMap.set(keyStr, { queryKey, data, updatedAt });
  if (persistFlushTimer !== null) return;
  persistFlushTimer = window.setTimeout(flushPendingPersists, 350);
}

function mergeHydratedMatchData(
  queryKey: readonly unknown[],
  existingData: unknown,
  hydratedData: unknown
): unknown {
  if (!existingData) return hydratedData;
  if (queryKey[0] === 'matches' && queryKey[1] === 'detail') {
    const existing = existingData as MatchDetailBundleResponse;
    const incoming = hydratedData as MatchDetailBundleResponse;
    if (!existing?.score) return existingData;
    return {
      ...existing,
      score: pickFresherScore(existing.score, incoming?.score || null),
    };
  }
  if (queryKey[0] === 'matches' && queryKey[1] === 'list' && Array.isArray(existingData)) {
    const existingList = existingData as LiveStreamData[];
    const incomingList = Array.isArray(hydratedData) ? (hydratedData as LiveStreamData[]) : [];
    const incomingMap = new Map(incomingList.map((s) => [s.id || s._id, s]));
    return existingList.map((item) => {
      const inc = incomingMap.get(item.id || item._id);
      if (!inc?.score || !item.score) return item;
      return {
        ...item,
        score: pickFresherScore(item.score, inc.score) || item.score,
      };
    });
  }
  return existingData;
}

export function startQueryPersistence(): () => void {
  if (typeof window === 'undefined' || persistenceStarted) {
    return () => {};
  }
  persistenceStarted = true;

  void readAllValidPersistedRecords().then((records) => {
    for (const rec of records) {
      const existing = appQueryClient.getQueryData(rec.queryKey);
      if (existing === undefined) {
        appQueryClient.setQueryData(rec.queryKey, rec.data, {
          updatedAt: rec.updatedAt,
        });
      } else {
        const merged = mergeHydratedMatchData(rec.queryKey, existing, rec.data);
        if (merged !== existing) {
          appQueryClient.setQueryData(rec.queryKey, merged);
        }
      }
    }
  });

  const unsubscribe = appQueryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated') return;
    const query = event.query;
    if (query.state.status !== 'success') return;
    if (query.state.data === undefined) return;
    if (!getPersistencePolicy(query.queryKey)) return;
    schedulePersist(query.queryKey, query.state.data, query.state.dataUpdatedAt || Date.now());
  });

  return () => {
    unsubscribe();
    persistenceStarted = false;
    if (persistFlushTimer !== null) {
      window.clearTimeout(persistFlushTimer);
      persistFlushTimer = null;
    }
  };
}

export function clearPortalQueryCaches(portal: 'customer' | 'admin', userId?: string): void {
  const scopePrefix = portal === 'admin' ? 'admin:' : 'cust:';
  const exactScope = userId ? `${scopePrefix}${userId}` : null;

  // Drop queued debounced IndexedDB writes for this portal/user so a pending timer
  // cannot re-persist signed-out data 350ms after logout.
  if (persistFlushTimer !== null) {
    window.clearTimeout(persistFlushTimer);
    persistFlushTimer = null;
  }
  for (const [k, entry] of pendingPersistMap.entries()) {
    const key = entry.queryKey;
    const matchesScope =
      Array.isArray(key) &&
      key.some((part) => {
        if (typeof part !== 'string') return false;
        return exactScope ? part === exactScope : part.startsWith(scopePrefix);
      });
    const isPortalRoot =
      Array.isArray(key) &&
      ((portal === 'admin' && String(key[0]) === 'admin') ||
        (portal === 'customer' &&
          ['community', 'reels', 'userProfile', 'chat', 'following', 'userPrivate', 'currentUser'].includes(
            String(key[0])
          )));
    if (matchesScope || isPortalRoot) {
      pendingPersistMap.delete(k);
    }
  }

  appQueryClient.removeQueries({
    predicate: (query) => {
      const key = query.queryKey;
      if (!Array.isArray(key) || key.length === 0) return false;
      const root = String(key[0]);

      if (portal === 'admin' && root === 'admin') return true;
      if (root === 'notifications' && key[1] === portal) return true;
      if (
        portal === 'customer' &&
        (root === 'chat' ||
          root === 'following' ||
          root === 'userPrivate' ||
          root === 'currentUser' ||
          root === 'community' ||
          root === 'reels' ||
          root === 'userProfile' ||
          root === 'global-search')
      ) {
        return true;
      }

      return key.some((part) => {
        if (typeof part !== 'string') return false;
        return exactScope ? part === exactScope : part.startsWith(scopePrefix);
      });
    },
  });

  void clearPersistedScopeCaches(userId, portal);
}
