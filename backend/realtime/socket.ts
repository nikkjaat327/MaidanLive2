import crypto from 'crypto';
import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import {
  canManageStream,
  checkSessionValidCached,
  getJwtSecret,
  hasBroadcastAccess,
  hasGranularPermission,
} from '../../server/middleware/auth.ts';
import type { JwtPayload } from '../../server/middleware/auth.ts';
import { ADMIN_PORTAL_ROLES, User } from '../../server/models/User.ts';
import { LiveStream } from '../../server/models/LiveStream.ts';
import { BroadcastCamera } from '../../server/models/BroadcastCamera.ts';
import { AcademyEnquiryThread } from '../../server/models/Academy.ts';
import { DirectConversation } from '../../server/models/DirectChat.ts';
import { verifyScopedToken } from '../../server/utils/obsCrypto.ts';
import { corsOriginDelegate } from '../../server/config/cors.ts';
import { getCricketCreaseSummary } from '../../src/utils/cricketScoring.ts';

let io: SocketIOServer | null = null;
const SERVER_BOOT_ID = crypto.randomUUID();
let eventSequence = Date.now() * 100;
let cleanupTimer: NodeJS.Timeout | null = null;

export interface ObsAgentContext {
  bridgeId?: string;
  matchId?: string;
  matchIds?: string[];
  label: string;
  platform?: string;
  bridgeVersion?: string;
  capabilities?: string[];
}

export interface ObsAgentRegistrationHandlers {
  verifyAgentHandshake: (auth: {
    bridgeId?: string;
    bridgeToken?: string;
    matchId?: string;
    agentToken?: string;
    label?: string;
    platform?: string;
    bridgeVersion?: string;
    capabilities?: string[];
    manualResume?: boolean;
  }) => Promise<{ ok: boolean; reason?: string; context?: ObsAgentContext }>;
  onAgentConnected: (socket: any, context: ObsAgentContext) => Promise<void>;
  onAgentDisconnected: (socket: any, context: ObsAgentContext, reason: string) => Promise<void>;
  onAgentStateUpdate: (context: ObsAgentContext, payload: Record<string, any>) => Promise<void>;
  onAgentAudioLevels?: (context: ObsAgentContext, payload: Record<string, any>) => Promise<void>;
  onAgentHeartbeat?: (context: ObsAgentContext, payload: Record<string, any>) => Promise<void>;
  onAgentDiagnostic?: (context: ObsAgentContext, payload: Record<string, any>) => Promise<void>;
  onAgentError: (context: ObsAgentContext, errorMessage: string) => Promise<void>;
}

let obsAgentHandlers: ObsAgentRegistrationHandlers | null = null;

export function registerObsAgentHandlers(handlers: ObsAgentRegistrationHandlers): void {
  obsAgentHandlers = handlers;
}

interface TrackedViewerSession {
  sessionId: string;
  socketId: string;
  targetType: 'match' | 'stream';
  targetId: string;
  lastHeartbeatAt: number;
}

// Key: `${targetType}:${targetId}` -> Map<sessionId, TrackedViewerSession>
const activeViewerSessions = new Map<string, Map<string, TrackedViewerSession>>();
// Key: socket.id -> Set<bucketKey> for O(1) cleanup on disconnect
const socketSessionBuckets = new Map<string, Set<string>>();
const pendingViewerBroadcastTimers = new Map<string, ReturnType<typeof setTimeout>>();
const visibilityCache = new Map<string, { value: 'public' | 'admin_only' | 'hidden'; cachedAt: number }>();
const onlineUserSockets = new Map<string, Set<string>>();
const lastSeenWriteByUser = new Map<string, number>();

const MAX_VISIBILITY_CACHE_ENTRIES = 1000;
const MAX_LAST_SEEN_TRACKED_USERS = 10_000;
const MAX_CHEER_MATCH_ENTRIES = 500;
const MAX_CHEER_SOCKET_ENTRIES = 5000;

let totalEmitCount = 0;
let scoreEmitCount = 0;
let lastScoreDispatchMs = 0;

function trimMapToMaxSize<K, V>(map: Map<K, V>, maxEntries: number) {
  while (map.size > maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

function recordPayloadDispatchStats(event: string, payload: unknown) {
  totalEmitCount += 1;
  if (
    event === 'score:updated' ||
    event === 'score:event:created' ||
    event === 'score:event:corrected' ||
    event === 'score:undo' ||
    event === 'score:reset' ||
    event === 'kabaddi:state' ||
    event === 'kabaddi:timer' ||
    event.endsWith(':match_completed')
  ) {
    scoreEmitCount += 1;
    const serverReceivedAtMs =
      payload && typeof payload === 'object'
        ? (payload as { diag?: { serverReceivedAtMs?: number } }).diag?.serverReceivedAtMs
        : undefined;
    if (typeof serverReceivedAtMs === 'number' && Number.isFinite(serverReceivedAtMs)) {
      lastScoreDispatchMs = Math.max(0, Date.now() - serverReceivedAtMs);
    }
  }
}

function touchUserLastSeen(userId: string, at = new Date(), force = false) {
  const cleanId = String(userId || '').trim();
  if (!cleanId || !mongoose.Types.ObjectId.isValid(cleanId)) return;
  const nowMs = at.getTime();
  const prevWrite = lastSeenWriteByUser.get(cleanId) || 0;
  if (!force && nowMs - prevWrite < 20_000) return;
  lastSeenWriteByUser.set(cleanId, nowMs);
  if (lastSeenWriteByUser.size > MAX_LAST_SEEN_TRACKED_USERS) {
    trimMapToMaxSize(lastSeenWriteByUser, MAX_LAST_SEEN_TRACKED_USERS);
  }
  User.updateOne({ _id: cleanId }, { $set: { lastSeenAt: at } }).catch(() => {});
}

async function verifyActiveSocketSession(
  tokenStr: string
): Promise<{ decoded: JwtPayload; user: any } | null> {
  const clean = typeof tokenStr === 'string' ? tokenStr.trim() : '';
  if (!clean) return null;
  try {
    const decoded = jwt.verify(clean, getJwtSecret()) as JwtPayload;
    if (!decoded?.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) return null;
    const [user, sessionValid] = await Promise.all([
      User.findById(decoded.sub).select('name role isActive permissions granularPermissions assignedStreamIds assignedTournamentIds').lean(),
      decoded.sid ? checkSessionValidCached(decoded.sid) : Promise.resolve(true),
    ]);
    if (!user || !user.isActive || !sessionValid) return null;
    return { decoded, user };
  } catch {
    return null;
  }
}

function attachVerifiedSocketUser(
  socket: any,
  verifiedUserId: string,
  userName?: string
): void {
  const now = new Date();
  const prevUserId = (socket.data as any)?.verifiedUserId;
  if (prevUserId && prevUserId !== verifiedUserId) {
    socket.leave(`user:${prevUserId}`);
    const prevSet = onlineUserSockets.get(prevUserId);
    if (prevSet) {
      prevSet.delete(socket.id);
      if (prevSet.size === 0) {
        onlineUserSockets.delete(prevUserId);
        touchUserLastSeen(prevUserId, now, true);
        io?.to('dm:presence').emit(
          'dm:presence',
          attachMeta({
            userId: prevUserId,
            isOnline: false,
            lastSeenAt: now.toISOString(),
          })
        );
      }
    }
  }
  socket.join(`user:${verifiedUserId}`);
  socket.join('community:feed-notify');
  (socket.data as any).verifiedUserId = verifiedUserId;
  if (typeof userName === 'string' && userName) {
    (socket.data as any).verifiedUserName = userName;
  }
  let set = onlineUserSockets.get(verifiedUserId);
  const wasOffline = !set || set.size === 0;
  if (!set) {
    set = new Set<string>();
    onlineUserSockets.set(verifiedUserId, set);
  }
  set.add(socket.id);
  touchUserLastSeen(verifiedUserId, now, wasOffline);
  if (wasOffline) {
    io?.to('dm:presence').emit(
      'dm:presence',
      attachMeta({
        userId: verifiedUserId,
        isOnline: true,
        lastSeenAt: now.toISOString(),
      })
    );
  }
}

export type FanCheerReaction = 'FIRE' | 'SIX' | 'CLAP' | 'TROPHY';
export type FanCheerCounts = Record<FanCheerReaction, number>;
const ALLOWED_FAN_CHEERS: ReadonlySet<FanCheerReaction> = new Set([
  'FIRE',
  'SIX',
  'CLAP',
  'TROPHY',
]);
const matchCheerTotals = new Map<string, FanCheerCounts>();
const socketCheerTimestamps = new Map<string, number[]>();

function getOrInitCheerCounts(streamId: string): FanCheerCounts {
  let entry = matchCheerTotals.get(streamId);
  if (!entry) {
    entry = { FIRE: 0, SIX: 0, CLAP: 0, TROPHY: 0 };
    matchCheerTotals.set(streamId, entry);
    if (matchCheerTotals.size > MAX_CHEER_MATCH_ENTRIES) {
      trimMapToMaxSize(matchCheerTotals, MAX_CHEER_MATCH_ENTRIES);
    }
  }
  return entry;
}

function nextMetadata(logicalEventId?: string) {
  eventSequence += 1;
  return {
    eventId: crypto.randomUUID(),
    ...(logicalEventId ? { logicalEventId } : {}),
    emittedAt: new Date().toISOString(),
    sequence: eventSequence,
    serverBootId: SERVER_BOOT_ID,
  };
}

function attachMeta(payload: unknown, meta = nextMetadata()): Record<string, unknown> {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    return { ...(payload as Record<string, unknown>), ...meta };
  }
  return { data: payload, ...meta };
}

function trimScoreForFeed(score: any): any {
  if (!score || typeof score !== 'object') return score;
  const plain = typeof score.toObject === 'function' ? score.toObject() : score;
  const details = plain.sportSpecificDetails;
  let slimDetails: Record<string, unknown> | undefined;

  if (details && typeof details === 'object' && !Array.isArray(details)) {
    const sport = plain.sportType || '';
    if (sport === 'Cricket') {
      const creaseSummary = getCricketCreaseSummary(details);
      slimDetails = {
        battingTeam: details.battingTeam,
        innings: details.innings,
        teamARuns: details.teamARuns,
        teamAWickets: details.teamAWickets,
        teamABalls: details.teamABalls,
        teamBRuns: details.teamBRuns,
        teamBWickets: details.teamBWickets,
        teamBBalls: details.teamBBalls,
        oversLimit: details.oversLimit,
        target: details.target,
        matchPhase: details.matchPhase,
        batsman1: details.batsman1 || '',
        batsman2: details.batsman2 || '',
        bowler: details.bowler || '',
        ...(Array.isArray(details.substitutions) && details.substitutions.length > 0
          ? { substitutions: details.substitutions.slice(0, 5) }
          : {}),
        ...(creaseSummary.batsman1 || creaseSummary.batsman2 || creaseSummary.bowler
          ? { creaseSummary }
          : {}),
      };
    } else if (sport === 'Kabaddi') {
      slimDetails = {
        half: details.half,
        matchCompleted: details.matchCompleted,
        activeRaidingTeam: details.activeRaidingTeam,
        ...(details.clock
          ? {
              clock: {
                halfLabel: details.clock.halfLabel,
                status: details.clock.status,
              },
            }
          : {}),
      };
    } else if (sport === 'Volleyball') {
      slimDetails = {
        teamASetsWon: details.teamASetsWon,
        teamBSetsWon: details.teamBSetsWon,
        currentSet: details.currentSet,
        setScores: details.setScores,
        matchCompleted: details.matchCompleted,
      };
    } else if (sport === 'Football') {
      slimDetails = {
        currentHalf: details.currentHalf,
        matchCompleted: details.matchCompleted,
      };
    }
  }

  return {
    _id: plain._id,
    id: plain.id || (plain._id ? String(plain._id) : undefined),
    liveStreamId: plain.liveStreamId,
    sportType: plain.sportType,
    teamAScore: plain.teamAScore,
    teamBScore: plain.teamBScore,
    matchStatus: plain.matchStatus,
    resultStatus: plain.resultStatus,
    resultType: plain.resultType,
    winnerTeamId: plain.winnerTeamId,
    winnerTeamName: plain.winnerTeamName,
    winningMargin: plain.winningMargin,
    resultDescription: plain.resultDescription,
    version: typeof plain.version === 'number' ? plain.version : undefined,
    lastUpdatedAt: plain.lastUpdatedAt,
    ...(slimDetails ? { sportSpecificDetails: slimDetails } : {}),
  };
}

function trimPayloadForFeed(payload: unknown): unknown {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return payload;
  const obj = payload as Record<string, unknown>;
  if (!obj.score && !obj.historyItem) return payload;
  return {
    ...obj,
    ...(obj.score ? { score: trimScoreForFeed(obj.score) } : {}),
    ...(obj.historyItem ? { historyItem: undefined } : {}),
  };
}

async function getViewerVisibility(streamId: string): Promise<'public' | 'admin_only' | 'hidden'> {
  const cached = visibilityCache.get(streamId);
  if (cached && Date.now() - cached.cachedAt < 10_000) {
    return cached.value;
  }
  try {
    const stream: any = await LiveStream.findById(streamId).select('viewerCountVisibility').lean();
    const vis = (stream?.viewerCountVisibility || 'public') as 'public' | 'admin_only' | 'hidden';
    visibilityCache.set(streamId, { value: vis, cachedAt: Date.now() });
    if (visibilityCache.size > MAX_VISIBILITY_CACHE_ENTRIES) {
      trimMapToMaxSize(visibilityCache, MAX_VISIBILITY_CACHE_ENTRIES);
    }
    return vis;
  } catch {
    return 'public';
  }
}

export function invalidateViewerVisibilityCache(streamId: string) {
  visibilityCache.delete(streamId);
}

function getSessionBucketKey(targetType: 'match' | 'stream', targetId: string): string {
  return `${targetType}:${targetId}`;
}

function getDistinctViewerCount(targetType: 'match' | 'stream', targetId: string): number {
  const bucket = activeViewerSessions.get(getSessionBucketKey(targetType, targetId));
  if (!bucket) return 0;
  return bucket.size;
}

function recordSocketBucket(socketId: string, bucketKey: string) {
  let set = socketSessionBuckets.get(socketId);
  if (!set) {
    set = new Set<string>();
    socketSessionBuckets.set(socketId, set);
  }
  set.add(bucketKey);
}

function unrecordSocketBucket(socketId: string, bucketKey: string) {
  const set = socketSessionBuckets.get(socketId);
  if (!set) return;
  set.delete(bucketKey);
  if (set.size === 0) socketSessionBuckets.delete(socketId);
}

function scheduleBroadcastViewerCounts(targetType: 'match' | 'stream', targetId: string) {
  const key = getSessionBucketKey(targetType, targetId);
  if (pendingViewerBroadcastTimers.has(key)) return;
  const timer = setTimeout(() => {
    pendingViewerBroadcastTimers.delete(key);
    broadcastViewerCounts(targetType, targetId).catch(() => {});
  }, 250);
  timer.unref?.();
  pendingViewerBroadcastTimers.set(key, timer);
}

async function broadcastViewerCounts(targetType: 'match' | 'stream', targetId: string) {
  if (!io) return;
  const count = getDistinctViewerCount(targetType, targetId);
  const visibility = await getViewerVisibility(targetId);
  const meta = nextMetadata();

  // Admin-only rooms always receive real viewer counts
  io.to(`viewer-admin:${targetType}:${targetId}`).emit('viewer:count_updated', {
    targetType,
    targetId,
    streamId: targetId,
    viewers: count,
    visibility,
    ...meta,
  });
  io.to('viewer-admin:all').emit('viewer:count_updated', {
    targetType,
    targetId,
    streamId: targetId,
    viewers: count,
    visibility,
    ...meta,
  });

  // Public rooms receive viewer counts ONLY when visibility === 'public'
  if (visibility === 'public') {
    const publicPayload = {
      targetType,
      targetId,
      streamId: targetId,
      viewers: count,
      visibility,
      ...meta,
    };
    io.to(`stream:${targetId}`).emit('stream:viewers', publicPayload);
    io.to(`match:${targetId}`).emit('viewer:count_updated', publicPayload);
  } else {
    // Emit redacted state so public clients clear any stale count
    const redactedPayload = {
      targetType,
      targetId,
      streamId: targetId,
      viewers: null,
      visibility,
      ...meta,
    };
    io.to(`stream:${targetId}`).emit('stream:viewers', redactedPayload);
    io.to(`match:${targetId}`).emit('viewer:count_updated', redactedPayload);
  }
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOriginDelegate,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingInterval: 15_000,
    pingTimeout: 60_000,
    connectTimeout: 45_000,
    perMessageDeflate: false,
  });

  if (cleanupTimer) clearInterval(cleanupTimer);
  // 20-second stale session cleanup (removes sessions missing 25s heartbeats > 50s)
  cleanupTimer = setInterval(() => {
    const now = Date.now();
    const staleThresholdMs = 50_000;
    const touchedTargets: Array<{ targetType: 'match' | 'stream'; targetId: string }> = [];

    for (const [bucketKey, sessions] of activeViewerSessions.entries()) {
      let changed = false;
      for (const [sid, session] of sessions.entries()) {
        if (now - session.lastHeartbeatAt > staleThresholdMs) {
          sessions.delete(sid);
          changed = true;
        }
      }
      if (changed) {
        const [tType, tId] = bucketKey.split(':') as ['match' | 'stream', string];
        touchedTargets.push({ targetType: tType, targetId: tId });
        if (sessions.size === 0) activeViewerSessions.delete(bucketKey);
      }
    }

    for (const t of touchedTargets) {
      broadcastViewerCounts(t.targetType, t.targetId).catch(() => {});
    }

    // Evict expired cache & rate-limit entries so long-running Render processes stay lean
    for (const [sid, entry] of visibilityCache.entries()) {
      if (now - entry.cachedAt > 15_000) {
        visibilityCache.delete(sid);
      }
    }
    for (const [uid, writtenAt] of lastSeenWriteByUser.entries()) {
      if (!onlineUserSockets.has(uid) && now - writtenAt > 5 * 60_000) {
        lastSeenWriteByUser.delete(uid);
      }
    }
    for (const [sockId, timestamps] of socketCheerTimestamps.entries()) {
      const recent = timestamps.filter((ts) => now - ts < 10_000);
      if (recent.length === 0) {
        socketCheerTimestamps.delete(sockId);
      } else if (recent.length !== timestamps.length) {
        socketCheerTimestamps.set(sockId, recent);
      }
    }
    if (socketCheerTimestamps.size > MAX_CHEER_SOCKET_ENTRIES) {
      trimMapToMaxSize(socketCheerTimestamps, MAX_CHEER_SOCKET_ENTRIES);
    }
  }, 20_000);
  cleanupTimer.unref?.();

  io.on('connection', (socket) => {
    socket.on('feed:join', () => {
      socket.join('feed');
    });

    socket.on('feed:leave', () => {
      socket.leave('feed');
    });

    socket.on('community:join', () => {
      socket.join('community');
    });

    socket.on('community:leave', () => {
      socket.leave('community');
    });

    socket.on('dm:presence:join', () => {
      socket.join('dm:presence');
    });

    socket.on('dm:presence:leave', () => {
      socket.leave('dm:presence');
    });

    socket.on('diag:ping', (payload: { clientSentAtMs?: number } | undefined, ack?: (res: any) => void) => {
      if (typeof ack === 'function') {
        ack({
          ok: true,
          clientSentAtMs: typeof payload?.clientSentAtMs === 'number' ? payload.clientSentAtMs : null,
          serverNowMs: Date.now(),
          transport: (socket as any).conn?.transport?.name || 'unknown',
        });
      }
    });

    socket.on('tournament:join', (tournamentId: string) => {
      if (typeof tournamentId !== 'string' || !tournamentId.trim()) return;
      socket.join(`tournament:${tournamentId.trim()}`);
    });

    socket.on('tournament:leave', (tournamentId: string) => {
      if (typeof tournamentId !== 'string' || !tournamentId.trim()) return;
      socket.leave(`tournament:${tournamentId.trim()}`);
    });

    const joinedMatchRooms = new Set<string>();
    const joinedStreamRooms = new Set<string>();

    socket.on('match:join', (matchId: string, ack?: (res: any) => void) => {
      if (typeof matchId !== 'string' || !matchId.trim()) {
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }
      const cleanId = matchId.trim();
      joinedMatchRooms.add(cleanId);
      socket.join(`match:${cleanId}`);
      socket.join(`stream:${cleanId}`);
      if (typeof ack === 'function') {
        ack({ ok: true, matchId: cleanId, serverNowMs: Date.now() });
      }
    });

    socket.on('match:leave', (matchId: string) => {
      if (typeof matchId !== 'string' || !matchId.trim()) return;
      const cleanId = matchId.trim();
      joinedMatchRooms.delete(cleanId);
      if (!joinedStreamRooms.has(cleanId)) {
        socket.leave(`match:${cleanId}`);
        socket.leave(`stream:${cleanId}`);
      }
    });

    socket.on(
      'match:get_cheers',
      (payload: string | { streamId?: string }, ack?: (res: any) => void) => {
        const cleanId =
          typeof payload === 'string'
            ? payload.trim()
            : typeof payload?.streamId === 'string'
              ? payload.streamId.trim()
              : '';
        if (!cleanId) return;
        const counts = { ...getOrInitCheerCounts(cleanId) };
        if (typeof ack === 'function') {
          ack({ ok: true, streamId: cleanId, counts });
        } else {
          socket.emit('match:cheer_totals', attachMeta({ streamId: cleanId, counts }));
        }
      }
    );

    socket.on(
      'match:cheer',
      (
        payload: { streamId?: string; reaction?: string } | undefined,
        ack?: (res: any) => void
      ) => {
        const cleanId = typeof payload?.streamId === 'string' ? payload.streamId.trim() : '';
        const reactionRaw = typeof payload?.reaction === 'string' ? payload.reaction.trim().toUpperCase() : '';
        if (!cleanId || !ALLOWED_FAN_CHEERS.has(reactionRaw as FanCheerReaction)) {
          if (typeof ack === 'function') ack({ ok: false, error: 'Invalid cheer payload' });
          return;
        }
        const reaction = reactionRaw as FanCheerReaction;
        const now = Date.now();
        const recent = (socketCheerTimestamps.get(socket.id) || []).filter(
          (ts) => now - ts < 2000
        );
        if (recent.length >= 6) {
          socketCheerTimestamps.set(socket.id, recent);
          if (typeof ack === 'function') ack({ ok: false, rateLimited: true });
          return;
        }
        recent.push(now);
        socketCheerTimestamps.set(socket.id, recent);

        const counts = getOrInitCheerCounts(cleanId);
        counts[reaction] = (counts[reaction] || 0) + 1;
        const snapshot = { ...counts };
        const burstPayload = attachMeta({
          streamId: cleanId,
          reaction,
          counts: snapshot,
          senderSocketId: socket.id,
        });
        io?.to([`stream:${cleanId}`, `match:${cleanId}`]).emit('match:cheer_burst', burstPayload);
        if (typeof ack === 'function') {
          ack({ ok: true, streamId: cleanId, reaction, counts: snapshot });
        }
      }
    );

    socket.on('stream:join', (streamId: string, ack?: (res: any) => void) => {
      if (typeof streamId !== 'string' || !streamId.trim()) {
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }
      const cleanId = streamId.trim();
      joinedStreamRooms.add(cleanId);
      socket.join(`stream:${cleanId}`);
      socket.join(`match:${cleanId}`);
      const sessionId = `sock_${socket.id}`;
      const bucketKey = getSessionBucketKey('stream', cleanId);
      const bucket = activeViewerSessions.get(bucketKey) || new Map();
      bucket.set(sessionId, {
        sessionId,
        socketId: socket.id,
        targetType: 'stream',
        targetId: cleanId,
        lastHeartbeatAt: Date.now(),
      });
      activeViewerSessions.set(bucketKey, bucket);
      recordSocketBucket(socket.id, bucketKey);
      scheduleBroadcastViewerCounts('stream', cleanId);
      if (typeof ack === 'function') {
        ack({ ok: true, streamId: cleanId, serverNowMs: Date.now() });
      }
    });

    socket.on('stream:leave', (streamId: string) => {
      if (typeof streamId !== 'string' || !streamId.trim()) return;
      const cleanId = streamId.trim();
      joinedStreamRooms.delete(cleanId);
      if (!joinedMatchRooms.has(cleanId)) {
        socket.leave(`stream:${cleanId}`);
        socket.leave(`match:${cleanId}`);
      }
      const bucketKey = getSessionBucketKey('stream', cleanId);
      const bucket = activeViewerSessions.get(bucketKey);
      if (bucket) {
        bucket.delete(`sock_${socket.id}`);
        if (bucket.size === 0) activeViewerSessions.delete(bucketKey);
      }
      unrecordSocketBucket(socket.id, bucketKey);
      scheduleBroadcastViewerCounts('stream', cleanId);
    });

    socket.on(
      'viewer:join',
      (payload: { targetType?: 'match' | 'stream'; targetId?: string; sessionKey?: string }) => {
        const targetId = typeof payload?.targetId === 'string' ? payload.targetId.trim() : '';
        const targetType = payload?.targetType === 'match' ? 'match' : 'stream';
        if (!targetId) return;
        const sessionId =
          typeof payload?.sessionKey === 'string' && payload.sessionKey.trim()
            ? payload.sessionKey.trim()
            : `sock_${socket.id}`;

        socket.join(`stream:${targetId}`);
        socket.join(`match:${targetId}`);

        const bucketKey = getSessionBucketKey(targetType, targetId);
        const bucket = activeViewerSessions.get(bucketKey) || new Map();
        bucket.set(sessionId, {
          sessionId,
          socketId: socket.id,
          targetType,
          targetId,
          lastHeartbeatAt: Date.now(),
        });
        activeViewerSessions.set(bucketKey, bucket);
        recordSocketBucket(socket.id, bucketKey);
        scheduleBroadcastViewerCounts(targetType, targetId);
      }
    );

    socket.on(
      'viewer:heartbeat',
      (payload: { targetType?: 'match' | 'stream'; targetId?: string; sessionKey?: string }) => {
        const targetId = typeof payload?.targetId === 'string' ? payload.targetId.trim() : '';
        const targetType = payload?.targetType === 'match' ? 'match' : 'stream';
        if (!targetId) return;
        const sessionId =
          typeof payload?.sessionKey === 'string' && payload.sessionKey.trim()
            ? payload.sessionKey.trim()
            : `sock_${socket.id}`;
        const bucketKey = getSessionBucketKey(targetType, targetId);
        const bucket = activeViewerSessions.get(bucketKey) || new Map();
        bucket.set(sessionId, {
          sessionId,
          socketId: socket.id,
          targetType,
          targetId,
          lastHeartbeatAt: Date.now(),
        });
        activeViewerSessions.set(bucketKey, bucket);
        recordSocketBucket(socket.id, bucketKey);
      }
    );

    socket.on(
      'viewer:leave',
      (payload: { targetType?: 'match' | 'stream'; targetId?: string; sessionKey?: string }) => {
        const targetId = typeof payload?.targetId === 'string' ? payload.targetId.trim() : '';
        const targetType = payload?.targetType === 'match' ? 'match' : 'stream';
        if (!targetId) return;
        const sessionId =
          typeof payload?.sessionKey === 'string' && payload.sessionKey.trim()
            ? payload.sessionKey.trim()
            : `sock_${socket.id}`;
        const bucketKey = getSessionBucketKey(targetType, targetId);
        const bucket = activeViewerSessions.get(bucketKey);
        if (bucket) {
          bucket.delete(sessionId);
          if (bucket.size === 0) activeViewerSessions.delete(bucketKey);
        }
        unrecordSocketBucket(socket.id, bucketKey);
        scheduleBroadcastViewerCounts(targetType, targetId);
      }
    );

    socket.on(
      'viewer-admin:join',
      async (payload: { token?: string; targetType?: 'match' | 'stream'; targetId?: string }) => {
        if (!payload?.token) return;
        const verified = await verifyActiveSocketSession(payload.token);
        if (!verified || verified.decoded.portal !== 'admin') return;
        if (!ADMIN_PORTAL_ROLES.includes(verified.user.role)) return;

        if (payload.targetId) {
          const tType = payload.targetType === 'match' ? 'match' : 'stream';
          const cleanTarget = String(payload.targetId).trim();
          if (!cleanTarget) return;
          socket.join(`viewer-admin:${tType}:${cleanTarget}`);
          broadcastViewerCounts(tType, cleanTarget).catch(() => {});
        } else {
          socket.join('viewer-admin:all');
        }
      }
    );

    const joinedBroadcastStudios = new Set<string>();

    // Authenticated Broadcast Studio room (for OBS camera/scene/layout real-time sync)
    socket.on(
      'broadcast-studio:join',
      async (payload: { token?: string; matchId?: string }) => {
        if (!payload?.token || !payload?.matchId) return;
        const cleanMatchId = String(payload.matchId).trim();
        if (!cleanMatchId) return;
        try {
          const verified = await verifyActiveSocketSession(payload.token);
          if (!verified || verified.decoded.portal !== 'admin') return;
          const user = verified.user;
          if (!ADMIN_PORTAL_ROLES.includes(user.role)) return;

          const allowed =
            (await hasBroadcastAccess(user, cleanMatchId, 'broadcast:control')) ||
            (await canManageStream(user, cleanMatchId, 'stream')) ||
            (await hasGranularPermission(user, 'broadcast:control', {
              scopeType: 'match',
              scopeId: cleanMatchId,
            }));
          if (!allowed) return;

          joinedBroadcastStudios.add(cleanMatchId);
          (socket.data as any).broadcastUser = {
            userId: String(user._id),
            userName: user.name,
            userRole: user.role,
          };
          socket.join(`broadcast-studio:${cleanMatchId}`);
          socket.emit('broadcast-studio:joined', attachMeta({ matchId: cleanMatchId }));
          emitBroadcastStudioEvent(cleanMatchId, 'obs:controller_presence', {
            matchId: cleanMatchId,
            userId: String(user._id),
            userName: user.name,
            userRole: user.role,
            action: 'joined',
          });
        } catch {
          // Ignore invalid broadcast studio socket tokens
        }
      }
    );

    socket.on('broadcast-studio:leave', (matchId: string) => {
      if (typeof matchId !== 'string' || !matchId.trim()) return;
      const cleanMatchId = matchId.trim();
      socket.leave(`broadcast-studio:${cleanMatchId}`);
      if (joinedBroadcastStudios.delete(cleanMatchId)) {
        const bUser = (socket.data as any)?.broadcastUser;
        if (bUser?.userId) {
          emitBroadcastStudioEvent(cleanMatchId, 'obs:controller_presence', {
            matchId: cleanMatchId,
            userId: bUser.userId,
            userName: bUser.userName,
            userRole: bUser.userRole,
            action: 'left',
          });
        }
      }
    });

    // Dedicated read-only Program output room for OBS Browser Source (NEVER receives Preview events)
    socket.on('graphics-program:join', (payload: { matchId?: string } | string) => {
      const rawId = typeof payload === 'string' ? payload : payload?.matchId;
      if (typeof rawId !== 'string') return;
      const cleanMatchId = rawId.trim();
      if (!/^[a-fA-F0-9]{24}$/.test(cleanMatchId)) return;
      socket.join(`graphics-program:${cleanMatchId}`);
      socket.emit('graphics-program:joined', attachMeta({ matchId: cleanMatchId }));
    });

    socket.on('graphics-program:leave', (matchId: string) => {
      if (typeof matchId !== 'string' || !matchId.trim()) return;
      socket.leave(`graphics-program:${matchId.trim()}`);
    });

    // Scoped Smartphone Camera Companion room (remote Admin Rear <-> Front lens sync)
    socket.on(
      'camera-companion:join',
      async (payload: { cameraDocId?: string; token?: string }) => {
        const cleanDocId = typeof payload?.cameraDocId === 'string' ? payload.cameraDocId.trim() : '';
        const cleanToken = typeof payload?.token === 'string' ? payload.token.trim() : '';
        if (!cleanDocId || !cleanToken) return;
        try {
          const cam: any = await BroadcastCamera.findById(cleanDocId)
            .select('+pushTokenHash matchId cameraId facingMode pushTokenExpiresAt status')
            .lean();
          if (!cam || !verifyScopedToken(cleanToken, cam.pushTokenHash || '')) return;
          if (cam.pushTokenExpiresAt && new Date(cam.pushTokenExpiresAt).getTime() <= Date.now()) {
            return;
          }
          socket.join(`camera-companion:${cleanDocId}`);
          socket.emit(
            'camera-companion:joined',
            attachMeta({
              cameraDocId: cleanDocId,
              matchId: String(cam.matchId),
              cameraId: cam.cameraId,
              facingMode: cam.facingMode === 'user' ? 'user' : 'environment',
              status: cam.status,
            })
          );
        } catch {
          // Ignore invalid companion join attempts
        }
      }
    );

    socket.on('camera-companion:leave', (payload: string | { cameraDocId?: string }) => {
      const cleanDocId =
        typeof payload === 'string'
          ? payload.trim()
          : typeof payload?.cameraDocId === 'string'
            ? payload.cameraDocId.trim()
            : '';
      if (!cleanDocId) return;
      socket.leave(`camera-companion:${cleanDocId}`);
    });

    socket.on('user:join', async (payload: string | { token?: string; userId?: string }) => {
      const tokenStr =
        typeof payload === 'object' && payload?.token
          ? payload.token
          : typeof payload === 'string'
            ? payload.trim()
            : '';
      if (!tokenStr) return;
      const verified = await verifyActiveSocketSession(tokenStr);
      if (!verified) return;
      const verifiedUserId = String(verified.decoded.sub);
      attachVerifiedSocketUser(socket, verifiedUserId, verified.user?.name || '');
      socket.emit('user:joined', attachMeta({ userId: verifiedUserId }));
    });

    socket.on('user:heartbeat', () => {
      const uid = (socket.data as any)?.verifiedUserId;
      if (!uid) return;
      touchUserLastSeen(uid, new Date(), false);
    });

    socket.on('user:leave', (payload: string | { token?: string; userId?: string }) => {
      const currentVerifiedId = String((socket.data as any)?.verifiedUserId || '').trim();
      let targetUserId = '';
      if (typeof payload === 'object' && payload?.userId) {
        const requestedId = String(payload.userId).trim();
        if (!currentVerifiedId || requestedId !== currentVerifiedId) {
          return;
        }
        targetUserId = currentVerifiedId;
      } else {
        const tokenStr =
          typeof payload === 'object' && payload?.token
            ? payload.token
            : typeof payload === 'string'
              ? payload.trim()
              : '';
        if (tokenStr) {
          try {
            const decoded = jwt.verify(tokenStr, getJwtSecret()) as JwtPayload;
            const decodedId = decoded?.sub ? String(decoded.sub) : '';
            if (!decodedId || (currentVerifiedId && decodedId !== currentVerifiedId)) {
              return;
            }
            targetUserId = decodedId;
          } catch {
            return;
          }
        } else if (currentVerifiedId) {
          targetUserId = currentVerifiedId;
        }
      }
      if (targetUserId && targetUserId === currentVerifiedId) {
        socket.leave(`user:${targetUserId}`);
        socket.leave('community:feed-notify');
        delete (socket.data as any).verifiedUserId;
        delete (socket.data as any).verifiedUserName;
        const set = onlineUserSockets.get(targetUserId);
        if (set) {
          set.delete(socket.id);
          if (set.size === 0) {
            onlineUserSockets.delete(targetUserId);
            const now = new Date();
            touchUserLastSeen(targetUserId, now, true);
            io?.to('dm:presence').emit(
              'dm:presence',
              attachMeta({
                userId: targetUserId,
                isOnline: false,
                lastSeenAt: now.toISOString(),
              })
            );
          }
        }
      }
    });

    socket.on('dm:join', async (payload: { token?: string; conversationId?: string }) => {
      const cleanConvId = typeof payload?.conversationId === 'string' ? payload.conversationId.trim() : '';
      const tokenStr = typeof payload?.token === 'string' ? payload.token.trim() : '';
      if (!cleanConvId || !tokenStr || !mongoose.Types.ObjectId.isValid(cleanConvId)) return;
      try {
        const verified = await verifyActiveSocketSession(tokenStr);
        if (!verified) return;
        const verifiedUserId = String(verified.decoded.sub);
        const conv: any = await DirectConversation.findById(cleanConvId).select('participantIds').lean();
        if (!conv) return;
        const isParticipant = (conv.participantIds || []).some(
          (id: any) => String(id) === verifiedUserId
        );
        if (!isParticipant) return;
        attachVerifiedSocketUser(socket, verifiedUserId, verified.user?.name || '');
        socket.join(`dm:${cleanConvId}`);
        socket.emit('dm:joined', attachMeta({ conversationId: cleanConvId }));
      } catch {
        // Ignore invalid DM room join attempts
      }
    });

    socket.on('dm:leave', (payload: string | { conversationId?: string }) => {
      const cleanConvId =
        typeof payload === 'string'
          ? payload.trim()
          : typeof payload?.conversationId === 'string'
            ? payload.conversationId.trim()
            : '';
      if (!cleanConvId) return;
      socket.leave(`dm:${cleanConvId}`);
    });

    socket.on('dm:typing', (payload: { conversationId?: string; isTyping?: boolean }) => {
      const cleanConvId =
        typeof payload?.conversationId === 'string' ? payload.conversationId.trim() : '';
      const uid = (socket.data as any)?.verifiedUserId;
      if (!cleanConvId || !uid) return;
      if (!socket.rooms.has(`dm:${cleanConvId}`)) return;
      socket.to(`dm:${cleanConvId}`).emit(
        'dm:typing',
        attachMeta({
          conversationId: cleanConvId,
          userId: uid,
          userName: (socket.data as any)?.verifiedUserName || '',
          isTyping: Boolean(payload?.isTyping),
        })
      );
    });

    socket.on(
      'enquiry:join',
      async (payload: { token?: string; threadId?: string }) => {
        const cleanThreadId = typeof payload?.threadId === 'string' ? payload.threadId.trim() : '';
        const tokenStr = typeof payload?.token === 'string' ? payload.token.trim() : '';
        if (!cleanThreadId || !tokenStr || !mongoose.Types.ObjectId.isValid(cleanThreadId)) {
          return;
        }
        try {
          const verified = await verifyActiveSocketSession(tokenStr);
          if (!verified) return;
          const verifiedUserId = String(verified.decoded.sub);

          const thread: any = await AcademyEnquiryThread.findById(cleanThreadId)
            .select('academyOwnerUserId enquirerUserId')
            .lean();
          if (!thread) return;

          const ownerId = thread.academyOwnerUserId ? String(thread.academyOwnerUserId) : '';
          const enquirerId = thread.enquirerUserId ? String(thread.enquirerUserId) : '';
          if (verifiedUserId !== ownerId && verifiedUserId !== enquirerId) {
            socket.emit('enquiry:error', { threadId: cleanThreadId, message: 'Forbidden' });
            return;
          }

          socket.join(`enquiry:${cleanThreadId}`);
          socket.emit('enquiry:joined', attachMeta({ threadId: cleanThreadId }));
        } catch {
          // Ignore invalid enquiry room join attempts
        }
      }
    );

    socket.on('enquiry:leave', (payload: string | { threadId?: string }) => {
      const cleanThreadId =
        typeof payload === 'string'
          ? payload.trim()
          : typeof payload?.threadId === 'string'
            ? payload.threadId.trim()
            : '';
      if (!cleanThreadId) return;
      socket.leave(`enquiry:${cleanThreadId}`);
    });

    socket.on('disconnecting', () => {
      if (joinedBroadcastStudios.size > 0) {
        const bUser = (socket.data as any)?.broadcastUser;
        for (const matchId of joinedBroadcastStudios) {
          if (bUser?.userId) {
            emitBroadcastStudioEvent(matchId, 'obs:controller_presence', {
              matchId,
              userId: bUser.userId,
              userName: bUser.userName,
              userRole: bUser.userRole,
              action: 'left',
            });
          }
        }
        joinedBroadcastStudios.clear();
      }
      const uid = (socket.data as any)?.verifiedUserId;
      if (uid) {
        const set = onlineUserSockets.get(uid);
        if (set) {
          set.delete(socket.id);
          if (set.size === 0) {
            onlineUserSockets.delete(uid);
            const now = new Date();
            touchUserLastSeen(uid, now, true);
            io?.to('dm:presence').emit(
              'dm:presence',
              attachMeta({
                userId: uid,
                isOnline: false,
                lastSeenAt: now.toISOString(),
              })
            );
          }
        }
      }
      socketCheerTimestamps.delete(socket.id);
      const joinedBuckets = socketSessionBuckets.get(socket.id);
      socketSessionBuckets.delete(socket.id);
      if (joinedBuckets && joinedBuckets.size > 0) {
        for (const bucketKey of joinedBuckets) {
          const sessions = activeViewerSessions.get(bucketKey);
          if (!sessions) continue;
          let changed = false;
          for (const [sid, session] of sessions.entries()) {
            if (session.socketId === socket.id) {
              sessions.delete(sid);
              changed = true;
            }
          }
          if (changed) {
            const [tType, tId] = bucketKey.split(':') as ['match' | 'stream', string];
            if (sessions.size === 0) activeViewerSessions.delete(bucketKey);
            scheduleBroadcastViewerCounts(tType, tId);
          }
        }
      }
    });
  });

  // Dedicated authenticated namespace for Local OBS Controller Bridges / Agents
  const obsAgentNs = io.of('/obs-agent');
  obsAgentNs.use(async (socket, next) => {
    try {
      const auth = (socket.handshake.auth || {}) as Record<string, unknown>;
      const bridgeId = typeof auth.bridgeId === 'string' ? auth.bridgeId.trim().toUpperCase() : '';
      const bridgeToken =
        typeof auth.bridgeToken === 'string'
          ? auth.bridgeToken.trim()
          : typeof auth.token === 'string'
            ? auth.token.trim()
            : '';
      const matchId = typeof auth.matchId === 'string' ? auth.matchId.trim() : '';
      const agentToken = typeof auth.agentToken === 'string' ? auth.agentToken.trim() : '';
      const label = typeof auth.label === 'string' ? auth.label.trim().slice(0, 120) : '';
      const platform = typeof auth.platform === 'string' ? auth.platform.trim().slice(0, 40) : '';
      const bridgeVersion =
        typeof auth.bridgeVersion === 'string' ? auth.bridgeVersion.trim().slice(0, 40) : '';
      const capabilities = Array.isArray(auth.capabilities)
        ? auth.capabilities
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim().slice(0, 64))
            .slice(0, 32)
        : [];
      const manualResume = Boolean(auth.manualResume);

      if (!obsAgentHandlers) {
        next(new Error('OBS bridge handler unavailable.'));
        return;
      }

      const result = await obsAgentHandlers.verifyAgentHandshake({
        bridgeId,
        bridgeToken: bridgeToken || agentToken,
        matchId,
        agentToken: agentToken || bridgeToken,
        label,
        platform,
        bridgeVersion,
        capabilities,
        manualResume,
      });

      if (!result.ok || !result.context) {
        next(new Error(result.reason || 'Unauthorized OBS bridge handshake.'));
        return;
      }

      (socket.data as any).obsContext = result.context;
      next();
    } catch {
      next(new Error('OBS bridge authentication error.'));
    }
  });

  obsAgentNs.on('connection', (socket) => {
    const context = ((socket.data as any).obsContext || {}) as ObsAgentContext;
    if (obsAgentHandlers && (context.bridgeId || context.matchId)) {
      obsAgentHandlers.onAgentConnected(socket, context).catch(() => {});
    }

    socket.on('agent:obs_state', (payload: Record<string, any>) => {
      if (obsAgentHandlers && payload && typeof payload === 'object') {
        obsAgentHandlers.onAgentStateUpdate(context, payload).catch(() => {});
      }
    });

    socket.on('agent:audio_levels', (payload: Record<string, any>) => {
      if (obsAgentHandlers?.onAgentAudioLevels && payload && typeof payload === 'object') {
        obsAgentHandlers.onAgentAudioLevels(context, payload).catch(() => {});
      }
    });

    socket.on('agent:heartbeat', (payload: Record<string, any>, ack?: (res: any) => void) => {
      if (typeof ack === 'function') {
        ack({ ok: true, serverNowMs: Date.now() });
      }
      if (obsAgentHandlers?.onAgentHeartbeat) {
        obsAgentHandlers
          .onAgentHeartbeat(context, payload && typeof payload === 'object' ? payload : {})
          .catch(() => {});
      }
    });

    socket.on('agent:diagnostic', (payload: Record<string, any>) => {
      if (obsAgentHandlers?.onAgentDiagnostic && payload && typeof payload === 'object') {
        obsAgentHandlers.onAgentDiagnostic(context, payload).catch(() => {});
      }
    });

    socket.on('agent:obs_error', (payload: { message?: string }) => {
      if (obsAgentHandlers) {
        obsAgentHandlers
          .onAgentError(context, String(payload?.message || 'OBS reported an error.'))
          .catch(() => {});
      }
    });

    socket.on('disconnect', (reason) => {
      if (obsAgentHandlers) {
        obsAgentHandlers
          .onAgentDisconnected(socket, context, String(reason || 'disconnected'))
          .catch(() => {});
      }
    });
  });

  return io;
}

export function getSocketIO(): SocketIOServer | null {
  return io;
}

const streamEventObservers = new Set<(streamId: string, event: string) => void>();

export function registerStreamEventObserver(
  listener: (streamId: string, event: string) => void
): () => void {
  streamEventObservers.add(listener);
  return () => {
    streamEventObservers.delete(listener);
  };
}

export function emitStreamEvent(
  streamId: string,
  event: string,
  payload: unknown,
  options?: { logicalEventId?: string }
): void {
  if (!io) return;
  recordPayloadDispatchStats(event, payload);
  const meta = nextMetadata(options?.logicalEventId);
  const enriched = attachMeta(payload, meta);
  io.to([`stream:${streamId}`, `match:${streamId}`]).emit(event, enriched);
  const feedPayload = trimPayloadForFeed(payload);
  const feedEnriched = feedPayload === payload ? enriched : attachMeta(feedPayload, meta);
  io.to('feed').emit(event, feedEnriched);
  if (streamEventObservers.size > 0) {
    for (const observer of streamEventObservers) {
      try {
        observer(streamId, event);
      } catch {
        // Keep primary socket dispatch resilient
      }
    }
  }
}

export function emitRoomOnlyEvent(
  streamId: string,
  event: string,
  payload: unknown,
  options?: { logicalEventId?: string }
): void {
  if (!io) return;
  recordPayloadDispatchStats(event, payload);
  const enriched = attachMeta(payload, nextMetadata(options?.logicalEventId));
  io.to([`stream:${streamId}`, `match:${streamId}`]).emit(event, enriched);
}

export function emitBroadcastStudioEvent(matchId: string, event: string, payload: unknown): void {
  if (!io) return;
  const enriched = attachMeta(payload);
  io.to(`broadcast-studio:${matchId}`).emit(event, enriched);
}

export function emitCameraCompanionEvent(cameraDocId: string, event: string, payload: unknown): void {
  if (!io || !cameraDocId) return;
  const enriched = attachMeta(payload);
  io.to(`camera-companion:${cameraDocId}`).emit(event, enriched);
}

export function emitTournamentEvent(tournamentId: string, event: string, payload: unknown): void {
  if (!io) return;
  const enriched = attachMeta(payload);
  io.to([`tournament:${tournamentId}`, 'feed']).emit(event, enriched);
}

export function emitUserNotification(userId: string, payload: unknown): void {
  if (!io) return;
  io.to(`user:${userId}`).emit('notification:new', attachMeta(payload));
}

export function emitUserNotificationUpdated(userId: string, payload: unknown): void {
  if (!io) return;
  io.to(`user:${userId}`).emit('notification:updated', attachMeta(payload));
}

export function emitUserNotificationDeleted(
  userId: string,
  payload: { id: string; unreadCount: number }
): void {
  if (!io) return;
  io.to(`user:${userId}`).emit('notification:deleted', attachMeta(payload));
}

export function emitUserCelebration(userId: string, payload: unknown): void {
  if (!io) return;
  io.to(`user:${userId}`).emit('celebration:new', attachMeta(payload));
}

export function emitUserEnquiryEvent(userId: string | string[], event: string, payload: unknown): void {
  if (!io) return;
  const ids = (Array.isArray(userId) ? userId : [userId])
    .map((id) => String(id || '').trim())
    .filter(Boolean);
  if (ids.length === 0) return;
  const rooms = Array.from(new Set(ids.map((id) => `user:${id}`)));
  io.to(rooms).emit(event, attachMeta(payload));
}

export function emitEnquiryRealtimeEvent(
  targets: { userIds?: string[]; threadId?: string },
  event: string,
  payload: unknown
): void {
  if (!io) return;
  const rooms = new Set<string>();
  for (const uid of targets.userIds || []) {
    const clean = String(uid || '').trim();
    if (clean) rooms.add(`user:${clean}`);
  }
  const cleanThreadId = String(targets.threadId || '').trim();
  if (cleanThreadId) rooms.add(`enquiry:${cleanThreadId}`);
  if (rooms.size === 0) return;
  io.to(Array.from(rooms)).emit(event, attachMeta(payload));
}

export function isUserOnline(userId: string): boolean {
  const clean = String(userId || '').trim();
  if (!clean) return false;
  return (onlineUserSockets.get(clean)?.size || 0) > 0;
}

export function isUserInDmConversation(userId: string, conversationId: string): boolean {
  const cleanUserId = String(userId || '').trim();
  const cleanConvId = String(conversationId || '').trim();
  if (!io || !cleanUserId || !cleanConvId) return false;
  const roomSockets = io.sockets.adapter.rooms.get(`dm:${cleanConvId}`);
  if (!roomSockets || roomSockets.size === 0) return false;
  for (const sid of roomSockets) {
    const s = io.sockets.sockets.get(sid);
    if (s && (s.data as any)?.verifiedUserId === cleanUserId) {
      return true;
    }
  }
  return false;
}

export function emitDirectChatEvent(
  targets: { userIds?: string[]; conversationId?: string },
  event: string,
  payload: unknown
): void {
  if (!io) return;
  const rooms = new Set<string>();
  for (const uid of targets.userIds || []) {
    const clean = String(uid || '').trim();
    if (clean) rooms.add(`user:${clean}`);
  }
  const cleanConvId = String(targets.conversationId || '').trim();
  if (cleanConvId) rooms.add(`dm:${cleanConvId}`);
  if (rooms.size === 0) return;
  io.to(Array.from(rooms)).emit(event, attachMeta(payload));
}

export function emitCommunityEvent(event: string, payload: unknown): void {
  if (!io) return;
  recordPayloadDispatchStats(event, payload);
  const enriched = attachMeta(payload);
  if (event === 'community:post:approved' || event === 'community:huddle:new') {
    io.to(['community', 'community:feed-notify']).emit(event, enriched);
    return;
  }
  if (event === 'community:follow-changed' && payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const rooms = new Set<string>(['community']);
    const followerId = typeof obj.followerUserId === 'string' ? obj.followerUserId.trim() : '';
    const targetId =
      typeof obj.targetUserId === 'string'
        ? obj.targetUserId.trim()
        : typeof obj.followingUserId === 'string'
          ? obj.followingUserId.trim()
          : '';
    if (followerId) rooms.add(`user:${followerId}`);
    if (targetId) rooms.add(`user:${targetId}`);
    io.to(Array.from(rooms)).emit(event, enriched);
    return;
  }
  io.to('community').emit(event, enriched);
}

export function getActiveRoomViewerCount(streamId: string): number {
  const fromStream = getDistinctViewerCount('stream', streamId);
  const fromMatch = getDistinctViewerCount('match', streamId);
  if (fromStream > 0 || fromMatch > 0) return Math.max(fromStream, fromMatch);
  if (!io) return 0;
  return io.sockets.adapter.rooms.get(`stream:${streamId}`)?.size || 0;
}

export function getAllActiveViewerCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [bucketKey, sessions] of activeViewerSessions.entries()) {
    const [, id] = bucketKey.split(':');
    counts[id] = Math.max(counts[id] || 0, sessions.size);
  }
  if (io) {
    for (const [roomName, members] of io.sockets.adapter.rooms.entries()) {
      if (roomName.startsWith('stream:')) {
        const id = roomName.slice(7);
        counts[id] = Math.max(counts[id] || 0, members.size);
      }
    }
  }
  return counts;
}

export function getSocketMonitoringStats() {
  const viewersPerMatch = getAllActiveViewerCounts();
  let totalActiveViewers = 0;
  let activeMatchRooms = 0;
  for (const count of Object.values(viewersPerMatch)) {
    totalActiveViewers += count;
    if (count > 0) activeMatchRooms += 1;
  }
  return {
    connectedSockets: io ? io.engine.clientsCount : 0,
    obsAgentSockets: io ? io.of('/obs-agent').sockets.size : 0,
    totalRooms: io ? io.sockets.adapter.rooms.size : 0,
    activeMatchRooms,
    totalActiveViewers,
    viewersPerMatch,
    onlineAuthenticatedUsers: onlineUserSockets.size,
    totalEmitCount,
    scoreEmitCount,
    lastScoreDispatchMs,
  };
}

export async function closeSocketServer(): Promise<void> {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
  for (const timer of pendingViewerBroadcastTimers.values()) {
    clearTimeout(timer);
  }
  pendingViewerBroadcastTimers.clear();
  activeViewerSessions.clear();
  socketSessionBuckets.clear();
  visibilityCache.clear();
  onlineUserSockets.clear();
  lastSeenWriteByUser.clear();
  matchCheerTotals.clear();
  socketCheerTimestamps.clear();
  const currentIo = io;
  io = null;
  if (currentIo) {
    await new Promise<void>((resolve) => {
      try {
        currentIo.close(() => resolve());
      } catch {
        resolve();
      }
    });
  }
}
