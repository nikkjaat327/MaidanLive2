import type { QueryKey } from '@tanstack/react-query';

export const CACHE_DB_NAME = 'maidanlive_query_cache_v1';
export const CACHE_STORE_NAME = 'records';
export const CACHE_SCHEMA_VERSION = 1;
export const MAX_PERSISTED_ENTRIES = 60;
export const MAX_ENTRY_BYTES = 180_000;

const BLOCKED_ROOTS = new Set([
  'currentUser',
  'userPrivate',
  'admin',
  'chat',
  'notifications',
  'community',
  'following',
]);

const ALLOWLISTED_ROOT_TTLS: Record<string, number> = {
  matches: 3 * 60_000,
  tournaments: 10 * 60_000,
  teams: 15 * 60_000,
  players: 15 * 60_000,
  academies: 20 * 60_000,
  sponsors: 15 * 60_000,
  leaderboards: 5 * 60_000,
  venues: 20 * 60_000,
  userProfile: 5 * 60_000,
};

export interface PersistedQueryRecord {
  key: string;
  queryKey: QueryKey;
  scope: string;
  data: unknown;
  updatedAt: number;
  expiresAt: number;
  lastAccessedAt: number;
  schemaVersion: number;
  byteSize: number;
}

export interface PersistencePolicy {
  ttlMs: number;
  scope: string;
}

function extractScopeFromKey(queryKey: QueryKey): string {
  for (const part of queryKey) {
    if (typeof part === 'string') {
      if (part.startsWith('cust:') || part.startsWith('admin:') || part === 'pub') {
        return part;
      }
    }
  }
  return 'pub';
}

export function getPersistencePolicy(queryKey: QueryKey): PersistencePolicy | null {
  if (!Array.isArray(queryKey) || queryKey.length === 0) return null;
  const root = String(queryKey[0] || '');
  if (!root || BLOCKED_ROOTS.has(root)) {
    return null;
  }

  // Never persist admin-scoped queries or adminView tournament lists
  for (const part of queryKey) {
    if (typeof part === 'string' && part.startsWith('admin:')) {
      return null;
    }
    if (part && typeof part === 'object' && (part as { adminView?: boolean }).adminView) {
      return null;
    }
  }

  // Only persist public profile headers/stats when unauthenticated or non-private scope,
  // and skip authenticated follow lists which mutate often
  if (root === 'userProfile' && (queryKey[1] === 'followers' || queryKey[1] === 'following')) {
    return null;
  }

  const ttlMs = ALLOWLISTED_ROOT_TTLS[root];
  if (!ttlMs) return null;

  return {
    ttlMs,
    scope: extractScopeFromKey(queryKey),
  };
}

export function serializeQueryKey(queryKey: QueryKey): string {
  return JSON.stringify(queryKey);
}

function getIndexedDbApi(): IDBFactory | null {
  if (typeof window !== 'undefined' && window.indexedDB) {
    return window.indexedDB;
  }
  if (typeof globalThis !== 'undefined' && (globalThis as { indexedDB?: IDBFactory }).indexedDB) {
    return (globalThis as { indexedDB?: IDBFactory }).indexedDB || null;
  }
  return null;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  const idb = getIndexedDbApi();
  if (!idb) return Promise.resolve(null);

  return new Promise((resolve) => {
    try {
      const req = idb.open(CACHE_DB_NAME, CACHE_SCHEMA_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CACHE_STORE_NAME)) {
          const store = db.createObjectStore(CACHE_STORE_NAME, { keyPath: 'key' });
          store.createIndex('lastAccessedAt', 'lastAccessedAt', { unique: false });
          store.createIndex('expiresAt', 'expiresAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
}

function estimateByteSize(value: unknown): number {
  try {
    const str = JSON.stringify(value);
    return typeof str === 'string' ? str.length * 2 : MAX_ENTRY_BYTES + 1;
  } catch {
    return MAX_ENTRY_BYTES + 1;
  }
}

export async function persistQueryRecord(
  queryKey: QueryKey,
  data: unknown,
  updatedAt = Date.now()
): Promise<boolean> {
  if (data === undefined) return false;
  const policy = getPersistencePolicy(queryKey);
  if (!policy) return false;

  const byteSize = estimateByteSize(data);
  if (byteSize > MAX_ENTRY_BYTES) {
    return false;
  }

  const db = await openCacheDb();
  if (!db) return false;

  const now = Date.now();
  const record: PersistedQueryRecord = {
    key: serializeQueryKey(queryKey),
    queryKey,
    scope: policy.scope,
    data,
    updatedAt,
    expiresAt: now + policy.ttlMs,
    lastAccessedAt: now,
    schemaVersion: CACHE_SCHEMA_VERSION,
    byteSize,
  };

  try {
    const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
    const store = tx.objectStore(CACHE_STORE_NAME);
    store.put(record);
    await txDone(tx);
    await pruneExpiredAndExcessRecords(db);
    return true;
  } catch {
    return false;
  } finally {
    db.close();
  }
}

async function readStoreRecords(db: IDBDatabase): Promise<PersistedQueryRecord[]> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CACHE_STORE_NAME, 'readonly');
      const store = tx.objectStore(CACHE_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        resolve(Array.isArray(req.result) ? (req.result as PersistedQueryRecord[]) : []);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function pruneExpiredAndExcessRecords(existingDb?: IDBDatabase): Promise<void> {
  const db = existingDb || (await openCacheDb());
  if (!db) return;

  try {
    const all = await readStoreRecords(db);
    const now = Date.now();
    const expiredOrInvalidKeys: string[] = [];
    const valid: PersistedQueryRecord[] = [];

    for (const item of all) {
      if (
        !item ||
        typeof item.key !== 'string' ||
        item.schemaVersion !== CACHE_SCHEMA_VERSION ||
        typeof item.expiresAt !== 'number' ||
        item.expiresAt <= now ||
        !Array.isArray(item.queryKey)
      ) {
        if (item?.key) expiredOrInvalidKeys.push(item.key);
      } else {
        valid.push(item);
      }
    }

    if (valid.length > MAX_PERSISTED_ENTRIES) {
      valid.sort((a, b) => (a.lastAccessedAt || 0) - (b.lastAccessedAt || 0));
      const excessCount = valid.length - MAX_PERSISTED_ENTRIES;
      for (let i = 0; i < excessCount; i += 1) {
        expiredOrInvalidKeys.push(valid[i].key);
      }
    }

    if (expiredOrInvalidKeys.length > 0) {
      const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(CACHE_STORE_NAME);
      for (const k of expiredOrInvalidKeys) {
        store.delete(k);
      }
      await txDone(tx);
    }
  } catch {
    // Non-blocking cleanup
  } finally {
    if (!existingDb) {
      db.close();
    }
  }
}

export async function readAllValidPersistedRecords(): Promise<PersistedQueryRecord[]> {
  const db = await openCacheDb();
  if (!db) return [];

  try {
    const all = await readStoreRecords(db);
    const now = Date.now();
    const valid: PersistedQueryRecord[] = [];
    const invalidKeys: string[] = [];

    for (const item of all) {
      const isSchemaOk = item && item.schemaVersion === CACHE_SCHEMA_VERSION;
      const isNotExpired = typeof item?.expiresAt === 'number' && item.expiresAt > now;
      const isPolicyAllowed =
        Array.isArray(item?.queryKey) && getPersistencePolicy(item.queryKey) !== null;

      if (isSchemaOk && isNotExpired && isPolicyAllowed && item.data !== undefined) {
        valid.push(item);
      } else if (typeof item?.key === 'string') {
        invalidKeys.push(item.key);
      }
    }

    if (invalidKeys.length > 0) {
      const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(CACHE_STORE_NAME);
      for (const k of invalidKeys) {
        store.delete(k);
      }
      await txDone(tx);
    }

    return valid;
  } catch {
    return [];
  } finally {
    db.close();
  }
}

export async function clearPersistedScopeCaches(
  userId?: string,
  portal?: 'customer' | 'admin'
): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;

  try {
    const all = await readStoreRecords(db);
    const targetPrefix = portal === 'admin' ? 'admin:' : portal === 'customer' ? 'cust:' : '';
    const exactTarget =
      userId && portal
        ? `${portal === 'admin' ? 'admin' : 'cust'}:${userId}`
        : userId
          ? [ `cust:${userId}`, `admin:${userId}` ]
          : null;

    const keysToDelete: string[] = [];
    for (const item of all) {
      if (!item?.key) continue;
      const scope = item.scope || extractScopeFromKey(item.queryKey || []);
      if (exactTarget) {
        if (Array.isArray(exactTarget) ? exactTarget.includes(scope) : scope === exactTarget) {
          keysToDelete.push(item.key);
        }
      } else if (targetPrefix) {
        if (scope.startsWith(targetPrefix)) {
          keysToDelete.push(item.key);
        }
      } else if (scope !== 'pub') {
        keysToDelete.push(item.key);
      }
    }

    if (keysToDelete.length > 0) {
      const tx = db.transaction(CACHE_STORE_NAME, 'readwrite');
      const store = tx.objectStore(CACHE_STORE_NAME);
      for (const k of keysToDelete) {
        store.delete(k);
      }
      await txDone(tx);
    }
  } catch {
    // Ignore storage errors
  } finally {
    db.close();
  }
}
