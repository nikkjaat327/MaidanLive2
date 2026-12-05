import type { Request } from 'express';

export interface ScoreDiagTrace {
  traceId: string;
  serverReceivedAtMs: number;
  dbMs: number;
  totalServerMs: number;
  socketEmittedAtMs: number;
}

export function buildInMemoryPopulatedHistory(
  historyDoc: any,
  user: { _id?: any; id?: any; name?: string; email?: string; role?: string } | null | undefined
): Record<string, any> | null {
  if (!historyDoc) return null;
  const plain =
    typeof historyDoc.toObject === 'function' ? historyDoc.toObject() : { ...historyDoc };
  const uid = user?._id || user?.id || plain.updatedBy;
  return {
    ...plain,
    updatedBy: uid
      ? {
          _id: uid,
          name: user?.name || user?.email || 'Admin',
          role: user?.role || 'ADMIN',
        }
      : plain.updatedBy || null,
  };
}

export function getRequestTraceId(req: Request): string {
  const headerTrace = req.headers['x-maidan-trace-id'];
  if (typeof headerTrace === 'string' && headerTrace.trim()) {
    return headerTrace.trim().slice(0, 100);
  }
  const bodyTrace = (req.body as any)?.traceId;
  if (typeof bodyTrace === 'string' && bodyTrace.trim()) {
    return bodyTrace.trim().slice(0, 100);
  }
  const clientEventId = (req.body as any)?.clientEventId;
  if (
    req.headers['x-maidan-diag'] === '1' &&
    typeof clientEventId === 'string' &&
    clientEventId.trim()
  ) {
    return clientEventId.trim().slice(0, 100);
  }
  return '';
}

export function buildDiagPayload(
  req: Request,
  serverReceivedAtMs: number,
  dbDoneAtMs: number
): ScoreDiagTrace | undefined {
  const traceId = getRequestTraceId(req);
  const diagEnabled = req.headers['x-maidan-diag'] === '1' || Boolean(traceId);
  if (!diagEnabled) return undefined;
  const now = Date.now();
  return {
    traceId: traceId || `srv_${now.toString(36)}`,
    serverReceivedAtMs,
    dbMs: Math.max(0, dbDoneAtMs - serverReceivedAtMs),
    totalServerMs: Math.max(0, now - serverReceivedAtMs),
    socketEmittedAtMs: now,
  };
}

export function runBackgroundTask(label: string, task: Promise<unknown>): void {
  task.catch((err) => {
    console.warn(`[BackgroundTask:${label}] Non-blocking warning:`, err?.message || err);
  });
}

export function bumpScoreVersion(score: { version?: number; lastUpdatedAt?: Date }): number {
  const current = Number(score.version);
  const next = Number.isFinite(current) && current >= 0 ? Math.floor(current) + 1 : 1;
  score.version = next;
  score.lastUpdatedAt = new Date();
  return next;
}

export interface CachedRosterPlayer {
  name?: string | null;
  teamId?: unknown;
}

const ROSTER_CACHE_TTL_MS = 10_000;
const ROSTER_CACHE_MAX_ENTRIES = 250;
const teamRosterCache = new Map<string, { expiresAt: number; players: CachedRosterPlayer[] }>();

export function invalidateTeamRosterCache(teamId?: string): void {
  if (!teamId) {
    teamRosterCache.clear();
    return;
  }
  const needle = String(teamId);
  for (const key of teamRosterCache.keys()) {
    if (key.includes(needle)) {
      teamRosterCache.delete(key);
    }
  }
}

export async function getCachedTeamPlayers(
  teamIds: string[],
  loader: () => Promise<CachedRosterPlayer[]>
): Promise<CachedRosterPlayer[]> {
  if (!teamIds.length) return [];
  const normalized = [...teamIds].map((t) => String(t)).sort();
  const cacheKey = normalized.join('|');
  const now = Date.now();
  const hit = teamRosterCache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    return hit.players;
  }
  const players = await loader();
  if (teamRosterCache.size >= ROSTER_CACHE_MAX_ENTRIES) {
    const oldestKey = teamRosterCache.keys().next().value;
    if (oldestKey) teamRosterCache.delete(oldestKey);
  }
  teamRosterCache.set(cacheKey, {
    expiresAt: now + ROSTER_CACHE_TTL_MS,
    players,
  });
  return players;
}
