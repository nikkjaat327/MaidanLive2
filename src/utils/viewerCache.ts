import type { LiveScoreData, LiveStreamData } from '../types/index.ts';

const CACHE_PREFIX = 'ml_vcache_v1:';
const INDEX_KEY = 'ml_vcache_v1_index';
const MAX_CACHE_ENTRIES = 24;
const DEFAULT_TTL_MS = 5 * 60 * 1000;

interface CacheEnvelope<T> {
  storedAt: number;
  data: T;
}

function readIndex(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

function writeIndex(keys: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INDEX_KEY, JSON.stringify(keys.slice(-MAX_CACHE_ENTRIES)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedViewerData<T>(key: string, maxAgeMs = DEFAULT_TTL_MS): T | null {
  if (typeof window === 'undefined' || !key) return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.storedAt !== 'number') return null;
    if (Date.now() - parsed.storedAt > maxAgeMs) {
      window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return null;
    }
    return parsed.data ?? null;
  } catch {
    return null;
  }
}

export function setCachedViewerData<T>(key: string, data: T): void {
  if (typeof window === 'undefined' || !key) return;
  try {
    const envelope: CacheEnvelope<T> = {
      storedAt: Date.now(),
      data,
    };
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(envelope));
    const idx = readIndex().filter((k) => k !== key);
    idx.push(key);
    while (idx.length > MAX_CACHE_ENTRIES) {
      const oldest = idx.shift();
      if (oldest) {
        window.localStorage.removeItem(`${CACHE_PREFIX}${oldest}`);
      }
    }
    writeIndex(idx);
  } catch {
    // Ignore storage quota errors
  }
}

export function removeCachedViewerData(key: string): void {
  if (typeof window === 'undefined' || !key) return;
  try {
    window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
    writeIndex(readIndex().filter((k) => k !== key));
  } catch {
    // Ignore errors
  }
}

function parseTimestampMs(val: unknown): number {
  if (typeof val !== 'string' || !val) return 0;
  const parsed = Date.parse(val);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Ensures stale cached snapshots never overwrite fresher live WebSocket or API score updates.
 */
export function pickFresherScore(
  current: LiveScoreData | null,
  incoming: LiveScoreData | null,
  options?: { allowOlder?: boolean }
): LiveScoreData | null {
  if (!incoming) return current;
  if (!current) return incoming;
  if (options?.allowOlder) return incoming;

  const sameStream =
    !current.liveStreamId ||
    !incoming.liveStreamId ||
    String(current.liveStreamId) === String(incoming.liveStreamId);

  const curVer =
    typeof current.version === 'number' && Number.isFinite(current.version)
      ? current.version
      : null;
  const incVer =
    typeof incoming.version === 'number' && Number.isFinite(incoming.version)
      ? incoming.version
      : null;

  if (sameStream && curVer !== null && incVer !== null && curVer > 0 && incVer > 0) {
    if (incVer < curVer) {
      return current;
    }
    if (incVer > curVer) {
      return incoming;
    }
  }

  const currentTs = parseTimestampMs(current.lastUpdatedAt);
  const incomingTs = parseTimestampMs(incoming.lastUpdatedAt);
  if (currentTs > 0 && incomingTs > 0 && incomingTs < currentTs) {
    return current;
  }
  return incoming;
}

function matchesTargetStream(item: LiveStreamData | null | undefined, targetId: string): boolean {
  if (!item || !targetId) return false;
  const sid = String(item.id || item._id || '');
  return sid === targetId;
}

function patchStreamItem(
  item: LiveStreamData,
  patch: Partial<LiveStreamData>,
  forceEnded = false
): LiveStreamData {
  const mergedScore = patch.score
    ? pickFresherScore(item.score || null, patch.score) || patch.score
    : forceEnded && item.score && item.score.matchStatus === 'Live'
      ? { ...item.score, matchStatus: 'Completed' }
      : item.score;
  return {
    ...item,
    ...patch,
    ...(forceEnded
      ? {
          status: 'ENDED' as const,
          broadcastPublished: false,
          broadcastPhase: 'BROADCAST_ENDED' as const,
        }
      : {}),
    ...(mergedScore ? { score: mergedScore } : {}),
  };
}

/**
 * Synchronizes stream lifecycle updates (started/updated/ended/deleted) into localStorage viewer caches
 * so navigating back or reopening pages never rehydrates stale LIVE status.
 */
export function syncStreamLifecycleInViewerCache(
  eventType: 'started' | 'updated' | 'ended' | 'deleted',
  payload: any
): void {
  if (typeof window === 'undefined' || !payload || typeof payload !== 'object') return;
  const targetId = String(payload.id || payload._id || payload.streamId || '');
  if (!targetId) return;

  for (const listKey of ['home_streams_v1', 'live_streams_list_v1']) {
    const list = getCachedViewerData<LiveStreamData[]>(listKey);
    if (!Array.isArray(list)) continue;
    if (eventType === 'deleted') {
      setCachedViewerData(
        listKey,
        list.filter((s) => !matchesTargetStream(s, targetId))
      );
      continue;
    }
    const forceEnded = eventType === 'ended';
    const exists = list.some((s) => matchesTargetStream(s, targetId));
    if (exists) {
      setCachedViewerData(
        listKey,
        list.map((s) => (matchesTargetStream(s, targetId) ? patchStreamItem(s, payload, forceEnded) : s))
      );
    } else if (eventType === 'started' && payload.broadcastPublished !== false) {
      setCachedViewerData(listKey, [patchStreamItem(payload as LiveStreamData, payload, false), ...list]);
    }
  }

  for (const suffix of ['auth', 'pub']) {
    const detailKey = `match_detail_${targetId}_${suffix}`;
    if (eventType === 'deleted') {
      removeCachedViewerData(detailKey);
      continue;
    }
    const bundle = getCachedViewerData<{ stream?: LiveStreamData; score?: LiveScoreData | null }>(
      detailKey,
      DEFAULT_TTL_MS
    );
    if (bundle && typeof bundle === 'object' && bundle.stream) {
      const forceEnded = eventType === 'ended';
      const nextStream = patchStreamItem(bundle.stream, payload, forceEnded);
      const nextScore = payload.score
        ? pickFresherScore(bundle.score || null, payload.score) || payload.score
        : forceEnded && bundle.score && bundle.score.matchStatus === 'Live'
          ? { ...bundle.score, matchStatus: 'Completed' }
          : bundle.score;
      setCachedViewerData(detailKey, {
        ...bundle,
        stream: nextStream,
        ...(nextScore ? { score: nextScore } : {}),
      });
    }
  }
}
