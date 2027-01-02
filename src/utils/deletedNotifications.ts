const STORAGE_KEY = 'maidanlive_deleted_notif_ids_v1';
const TTL_MS = 5 * 60 * 1000;

interface EntryMap {
  [id: string]: number;
}

const memoryMap = new Map<string, number>();
let hydrated = false;

function pruneAndHydrate() {
  const now = Date.now();
  if (!hydrated && typeof window !== 'undefined') {
    hydrated = true;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as EntryMap;
        if (parsed && typeof parsed === 'object') {
          for (const [id, expiresAt] of Object.entries(parsed)) {
            if (typeof expiresAt === 'number' && expiresAt > now) {
              memoryMap.set(id, expiresAt);
            }
          }
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }
  for (const [id, expiresAt] of memoryMap.entries()) {
    if (expiresAt <= now) {
      memoryMap.delete(id);
    }
  }
}

function persist() {
  if (typeof window === 'undefined') return;
  try {
    const obj: EntryMap = {};
    for (const [id, expiresAt] of memoryMap.entries()) {
      obj[id] = expiresAt;
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage errors
  }
}

export function getNotificationId(n: { id?: string | null; _id?: string | null }): string {
  return String(n.id ?? n._id ?? '');
}

export function markNotificationDeleted(id: string): void {
  const cleanId = String(id || '').trim();
  if (!cleanId) return;
  pruneAndHydrate();
  memoryMap.set(cleanId, Date.now() + TTL_MS);
  persist();
}

export function unmarkNotificationDeleted(id: string): void {
  const cleanId = String(id || '').trim();
  if (!cleanId) return;
  pruneAndHydrate();
  if (memoryMap.delete(cleanId)) {
    persist();
  }
}

export function isNotificationDeleted(id: string): boolean {
  const cleanId = String(id || '').trim();
  if (!cleanId) return false;
  pruneAndHydrate();
  const expiresAt = memoryMap.get(cleanId);
  if (typeof expiresAt !== 'number') return false;
  if (expiresAt <= Date.now()) {
    memoryMap.delete(cleanId);
    persist();
    return false;
  }
  return true;
}

export function filterOutDeletedNotifications<T extends { id?: string | null; _id?: string | null }>(
  list: T[]
): T[] {
  pruneAndHydrate();
  if (memoryMap.size === 0) return list;
  return list.filter((n) => !isNotificationDeleted(getNotificationId(n)));
}

export function clearDeletedNotificationsCache(): void {
  memoryMap.clear();
  hydrated = true;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}
