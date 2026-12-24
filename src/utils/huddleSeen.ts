const SEEN_PREFIX = 'maidanlive_own_huddle_seen_v1_';
const MAX_IDS = 100;

function readSeenSet(userId?: string | null): Set<string> {
  if (!userId || typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`${SEEN_PREFIX}${userId}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) {
      return new Set(arr.filter((v): v is string => typeof v === 'string' && v.length > 0));
    }
  } catch {
    // Ignore storage errors
  }
  return new Set();
}

function writeSeenSet(userId: string, set: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    const arr = Array.from(set).slice(-MAX_IDS);
    window.localStorage.setItem(`${SEEN_PREFIX}${userId}`, JSON.stringify(arr));
  } catch {
    // Ignore storage errors
  }
}

export function isOwnHuddleSeenLocally(userId: string | undefined | null, huddleId: string): boolean {
  if (!userId || !huddleId) return true;
  return readSeenSet(userId).has(huddleId);
}

export function markOwnHuddleSeenLocally(userId: string | undefined | null, huddleId: string): void {
  if (!userId || !huddleId) return;
  const set = readSeenSet(userId);
  if (!set.has(huddleId)) {
    set.add(huddleId);
    writeSeenSet(userId, set);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('maidanlive:huddle-seen-changed'));
    }
  }
}

export function markOwnHuddleUnseenLocally(userId: string | undefined | null, huddleId: string): void {
  if (!userId || !huddleId) return;
  const set = readSeenSet(userId);
  if (set.delete(huddleId)) {
    writeSeenSet(userId, set);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('maidanlive:huddle-seen-changed'));
  }
}

export function hasUnseenInOwnHuddleGroup(
  userId: string | undefined | null,
  items: Array<{ id: string }> | undefined | null
): boolean {
  if (!items || items.length === 0) return false;
  if (!userId) return false;
  const seen = readSeenSet(userId);
  return items.some((it) => it?.id && !seen.has(it.id));
}
