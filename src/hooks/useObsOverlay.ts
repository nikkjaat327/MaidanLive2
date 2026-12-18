import { useCallback, useEffect, useRef, useState } from 'react';
import { BroadcastOverlayConfig, LiveScoreData, LiveStreamData } from '../types/index.ts';
import { liveStreamService } from '../services/liveStream/liveStreamService.ts';
import { extractApiError } from '../services/api/httpClient.ts';
import { getSocketClient, retainMatchRoom } from '../services/socket/socketClient.ts';
import {
  DEFAULT_OVERLAY_CONFIG,
  normalizeOverlayConfig,
  pickFresherOverlayConfig,
} from '../utils/overlayConfig.ts';
import { pickFresherScore } from '../utils/viewerCache.ts';
import {
  recordSocketDiagEvent,
  type ScoreDiagTraceServer,
} from '../utils/realtimeDiagnostics.ts';
import type { BroadcastGraphicsStateData } from '../types/broadcastGraphics.ts';
import type { ObsLayoutType, PipPosition, PipSize } from '../utils/obsLayoutGeometry.ts';

export interface ObsOverlayLayoutState {
  activeLayoutType: ObsLayoutType;
  activeCameraId: string;
  activeCameraIds: string[];
  activePipPosition: PipPosition;
  activePipSize: PipSize;
  activeObsScene: string;
}

function matchesOverlayTarget(payload: any, targetMatchId: string): boolean {
  const candidate =
    payload?.streamId ||
    payload?.matchId ||
    payload?.score?.liveStreamId ||
    payload?.id ||
    payload?._id ||
    '';
  return Boolean(candidate && String(candidate) === String(targetMatchId));
}

export function useObsOverlay(matchId?: string) {
  const [stream, setStream] = useState<LiveStreamData | null>(null);
  const [score, setScore] = useState<LiveScoreData | null>(null);
  const [overlayConfig, setOverlayConfig] = useState<BroadcastOverlayConfig>(DEFAULT_OVERLAY_CONFIG);
  const [graphicsState, setGraphicsState] = useState<BroadcastGraphicsStateData | null>(null);
  const [obsLayout, setObsLayout] = useState<ObsOverlayLayoutState | null>(null);
  const [brandLogoUrl, setBrandLogoUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(Boolean(matchId));
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [connected, setConnected] = useState<boolean>(() => getSocketClient().connected);
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState<number>(0);

  const clearError = useCallback(() => {
    setError(null);
    setErrorStatus(null);
  }, []);

  const seenEventIdsRef = useRef<Set<string>>(new Set());
  const lastSequenceRef = useRef<number>(0);
  const lastBootIdRef = useRef<string | null>(null);

  const syncServerClock = useCallback((iso?: unknown) => {
    if (typeof iso !== 'string' || !iso) return;
    const parsed = Date.parse(iso);
    if (!Number.isFinite(parsed)) return;
    const nextOffset = parsed - Date.now();
    // Smooth tiny jitter (<300ms) while adjusting promptly for larger clock skews
    setServerClockOffsetMs((prev) =>
      Math.abs(nextOffset - prev) >= 300 ? nextOffset : prev
    );
  }, []);

  const fetchOverlay = useCallback(async () => {
    if (!matchId) {
      setStream(null);
      setError(null);
      setErrorStatus(null);
      setLoading(false);
      return;
    }
    try {
      setError(null);
      setErrorStatus(null);
      const res = await liveStreamService.getOverlayData(matchId);
      syncServerClock(res.serverNowIso);
      setStream(res.stream);
      setScore((prev) => {
        if (!res.score) return null;
        if (prev && String(prev.liveStreamId || '') !== String(res.score.liveStreamId || '')) {
          return res.score;
        }
        return pickFresherScore(prev, res.score);
      });
      setOverlayConfig((prev) => pickFresherOverlayConfig(prev, res.overlayConfig));
      if (res.graphicsState) {
        setGraphicsState(res.graphicsState);
      }
      if (res.obsLayout) {
        setObsLayout({
          activeLayoutType: (res.obsLayout.activeLayoutType as ObsLayoutType) || 'SINGLE',
          activeCameraId: res.obsLayout.activeCameraId || '',
          activeCameraIds: Array.isArray(res.obsLayout.activeCameraIds)
            ? res.obsLayout.activeCameraIds
            : [],
          activePipPosition: res.obsLayout.activePipPosition || 'bottom-right',
          activePipSize: res.obsLayout.activePipSize || 'medium',
          activeObsScene: res.obsLayout.activeObsScene || '',
        });
      }
      if (typeof res.brandLogoUrl === 'string') {
        setBrandLogoUrl(res.brandLogoUrl.trim());
      } else {
        setBrandLogoUrl('');
      }
    } catch (err: any) {
      const status = typeof err?.response?.status === 'number' ? err.response.status : null;
      setErrorStatus(status);
      setError(extractApiError(err, 'Unable to load match broadcast overlay.'));
    } finally {
      setLoading(false);
    }
  }, [matchId, syncServerClock]);

  useEffect(() => {
    seenEventIdsRef.current.clear();
    lastSequenceRef.current = 0;
    lastBootIdRef.current = null;
    setOverlayConfig(DEFAULT_OVERLAY_CONFIG);
    if (!matchId) {
      setStream(null);
      setScore(null);
      setGraphicsState(null);
      setObsLayout(null);
      setError(null);
      setErrorStatus(null);
      setLoading(false);
      return;
    }
    setError(null);
    setErrorStatus(null);
    setLoading(true);
    fetchOverlay();
  }, [matchId, fetchOverlay]);

  useEffect(() => {
    if (!matchId) return;
    const socket = getSocketClient();
    const releaseMatch = retainMatchRoom(matchId);

    const shouldAcceptEvent = (payload: any, enforceOrder = true): boolean => {
      const dedupeId = payload?.logicalEventId || payload?.eventId;
      if (dedupeId) {
        if (seenEventIdsRef.current.has(dedupeId)) return false;
        seenEventIdsRef.current.add(dedupeId);
        if (seenEventIdsRef.current.size > 400) {
          const first = seenEventIdsRef.current.values().next().value;
          if (first) seenEventIdsRef.current.delete(first);
        }
      }
      if (payload?.serverBootId && payload.serverBootId !== lastBootIdRef.current) {
        lastBootIdRef.current = payload.serverBootId;
        lastSequenceRef.current = 0;
      }
      if (enforceOrder && typeof payload?.sequence === 'number') {
        if (payload.sequence < lastSequenceRef.current) return false;
        lastSequenceRef.current = payload.sequence;
      }
      return true;
    };

    const handleConnect = () => {
      setConnected(true);
      lastSequenceRef.current = 0;
      void fetchOverlay();
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    if (socket.connected) {
      setConnected(true);
    }

    const applyIncomingScore = (
      payload: {
        streamId?: string;
        matchId?: string;
        score?: LiveScoreData;
        eventId?: string;
        sequence?: number;
        serverNowIso?: string;
        emittedAt?: string;
        diag?: ScoreDiagTraceServer;
      },
      allowOlder = false
    ) => {
      if (!matchesOverlayTarget(payload, matchId)) return;
      if (!shouldAcceptEvent(payload, !allowOlder)) return;
      recordSocketDiagEvent(payload, 'obs');
      syncServerClock(payload.serverNowIso || payload.emittedAt);
      if (payload.score) {
        setScore((prev) =>
          pickFresherScore(prev, payload.score!, {
            allowOlder: allowOlder && !payload.score?.version,
          })
        );
      } else {
        void fetchOverlay();
      }
    };

    const handleScorePayload = (payload: {
      streamId?: string;
      matchId?: string;
      score?: LiveScoreData;
      eventId?: string;
      sequence?: number;
      serverNowIso?: string;
      emittedAt?: string;
      diag?: ScoreDiagTraceServer;
    }) => applyIncomingScore(payload, false);

    const handleScoreResetOrUndo = (payload: {
      streamId?: string;
      matchId?: string;
      score?: LiveScoreData;
      eventId?: string;
      sequence?: number;
      serverNowIso?: string;
      emittedAt?: string;
      diag?: ScoreDiagTraceServer;
    }) => {
      applyIncomingScore(payload, true);
    };

    const handleStreamUpdated = (
      updated: LiveStreamData & { eventId?: string; serverNowIso?: string; emittedAt?: string }
    ) => {
      const id = updated?.id || updated?._id;
      if (!id || String(id) !== String(matchId)) return;
      if (!shouldAcceptEvent(updated, false)) return;
      syncServerClock(updated.serverNowIso || updated.emittedAt);
      setStream((prev) =>
        prev ? { ...prev, ...updated, score: updated.score ?? prev.score } : updated
      );
      if (updated.score) {
        setScore((prev) => pickFresherScore(prev, updated.score!));
      }
      if (updated.overlayConfig) {
        setOverlayConfig((prev) => pickFresherOverlayConfig(prev, updated.overlayConfig));
      }
    };

    const handleStreamEnded = (ended: LiveStreamData & { eventId?: string }) => {
      const id = ended?.id || ended?._id;
      if (!id || String(id) !== String(matchId)) return;
      if (!shouldAcceptEvent(ended, false)) return;
      setStream((prev) => (prev ? { ...prev, ...ended, status: 'ENDED' } : ended));
      if (ended.score) {
        setScore((prev) => pickFresherScore(prev, ended.score!));
      }
    };

    const handleOverlayConfigUpdated = (payload: {
      streamId?: string;
      overlayConfig?: BroadcastOverlayConfig;
      version?: number;
      showScoreboardOnYoutube?: boolean;
      eventId?: string;
      serverNowIso?: string;
      emittedAt?: string;
    }) => {
      if (!matchesOverlayTarget(payload, matchId)) return;
      if (!shouldAcceptEvent(payload, false)) return;
      syncServerClock(payload.serverNowIso || payload.emittedAt);
      const incomingCfg = payload.overlayConfig
        ? normalizeOverlayConfig({
            ...payload.overlayConfig,
            ...(typeof payload.version === 'number' && !payload.overlayConfig.version
              ? { version: payload.version }
              : {}),
            ...(payload.serverNowIso && !payload.overlayConfig.updatedAt
              ? { updatedAt: payload.serverNowIso }
              : {}),
          })
        : null;
      let acceptedUpdate = true;
      if (incomingCfg) {
        setOverlayConfig((prev) => {
          const picked = pickFresherOverlayConfig(prev, incomingCfg);
          acceptedUpdate = picked.version === incomingCfg.version;
          return picked;
        });
      }
      if (acceptedUpdate && typeof payload.showScoreboardOnYoutube === 'boolean') {
        setStream((prev) =>
          prev ? { ...prev, showScoreboardOnYoutube: payload.showScoreboardOnYoutube } : prev
        );
      }
    };

    const handleGraphicsStateUpdated = (payload: {
      matchId?: string;
      streamId?: string;
      graphicsState?: BroadcastGraphicsStateData;
      eventId?: string;
      serverNowIso?: string;
      emittedAt?: string;
    }) => {
      const targetId = payload?.matchId || payload?.streamId;
      if (!targetId || String(targetId) !== String(matchId)) return;
      if (!shouldAcceptEvent(payload, false)) return;
      syncServerClock(payload.serverNowIso || payload.emittedAt);
      if (payload.graphicsState) {
        setGraphicsState(payload.graphicsState);
      }
    };

    const handleObsLayoutUpdated = (payload: {
      matchId?: string;
      layoutType?: ObsLayoutType;
      activeLayoutType?: ObsLayoutType;
      cameraId?: string;
      cameraIds?: string[];
      activeCameraId?: string;
      activeCameraIds?: string[];
      pipPosition?: PipPosition;
      pipSize?: PipSize;
      sceneName?: string;
      activeObsScene?: string;
      eventId?: string;
      serverNowIso?: string;
      emittedAt?: string;
    }) => {
      if (!payload?.matchId || String(payload.matchId) !== String(matchId)) return;
      if (!shouldAcceptEvent(payload, false)) return;
      syncServerClock(payload.serverNowIso || payload.emittedAt);
      const nextLayout = payload.layoutType || payload.activeLayoutType || 'SINGLE';
      const nextCamIds = Array.isArray(payload.activeCameraIds)
        ? payload.activeCameraIds
        : Array.isArray(payload.cameraIds)
          ? payload.cameraIds
          : payload.activeCameraId || payload.cameraId
            ? [String(payload.activeCameraId || payload.cameraId)]
            : [];
      setObsLayout((prev) => ({
        activeLayoutType: nextLayout,
        activeCameraId: payload.activeCameraId || payload.cameraId || prev?.activeCameraId || nextCamIds[0] || '',
        activeCameraIds: nextCamIds,
        activePipPosition: payload.pipPosition || prev?.activePipPosition || 'bottom-right',
        activePipSize: payload.pipSize || prev?.activePipSize || 'medium',
        activeObsScene: payload.activeObsScene || payload.sceneName || prev?.activeObsScene || '',
      }));
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('score:updated', handleScorePayload);
    socket.on('score:event:created', handleScorePayload);
    socket.on('score:event:corrected', handleScorePayload);
    socket.on('kabaddi:state', handleScorePayload);
    socket.on('kabaddi:timer', handleScorePayload);
    socket.on('kabaddi:settings_updated', handleScorePayload);
    socket.on('kabaddi:match_completed', handleScorePayload);
    socket.on('cricket:innings_completed', handleScorePayload);
    socket.on('cricket:second_innings_started', handleScorePayload);
    socket.on('cricket:match_completed', handleScorePayload);
    socket.on('volleyball:rules_updated', handleScorePayload);
    socket.on('volleyball:match_completed', handleScorePayload);
    socket.on('volleyball:match_reopened', handleScoreResetOrUndo);
    socket.on('score:undo', handleScoreResetOrUndo);
    socket.on('score:reset', handleScoreResetOrUndo);
    socket.on('match:result:declared', handleScorePayload);
    socket.on('match:result:updated', handleScoreResetOrUndo);
    socket.on('live:updated', handleStreamUpdated);
    socket.on('live:started', handleStreamUpdated);
    socket.on('live:ended', handleStreamEnded);
    socket.on('overlay:config_updated', handleOverlayConfigUpdated);
    socket.on('graphics:state_updated', handleGraphicsStateUpdated);
    socket.on('obs:layout_updated', handleObsLayoutUpdated);

    return () => {
      releaseMatch();
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('score:updated', handleScorePayload);
      socket.off('score:event:created', handleScorePayload);
      socket.off('score:event:corrected', handleScorePayload);
      socket.off('kabaddi:state', handleScorePayload);
      socket.off('kabaddi:timer', handleScorePayload);
      socket.off('kabaddi:settings_updated', handleScorePayload);
      socket.off('kabaddi:match_completed', handleScorePayload);
      socket.off('cricket:innings_completed', handleScorePayload);
      socket.off('cricket:second_innings_started', handleScorePayload);
      socket.off('cricket:match_completed', handleScorePayload);
      socket.off('volleyball:rules_updated', handleScorePayload);
      socket.off('volleyball:match_completed', handleScorePayload);
      socket.off('volleyball:match_reopened', handleScoreResetOrUndo);
      socket.off('score:undo', handleScoreResetOrUndo);
      socket.off('score:reset', handleScoreResetOrUndo);
      socket.off('match:result:declared', handleScorePayload);
      socket.off('match:result:updated', handleScoreResetOrUndo);
      socket.off('live:updated', handleStreamUpdated);
      socket.off('live:started', handleStreamUpdated);
      socket.off('live:ended', handleStreamEnded);
      socket.off('overlay:config_updated', handleOverlayConfigUpdated);
      socket.off('graphics:state_updated', handleGraphicsStateUpdated);
      socket.off('obs:layout_updated', handleObsLayoutUpdated);
    };
  }, [matchId, fetchOverlay, syncServerClock]);

  // Reliable background reconciliation polling so OBS Browser Sources never drift even if WebSocket is blocked
  useEffect(() => {
    if (!matchId) return;
    const intervalMs = connected ? 25000 : 2500;
    const timer = window.setInterval(() => {
      fetchOverlay();
    }, intervalMs);
    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void fetchOverlay();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }
    return () => {
      window.clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [matchId, connected, fetchOverlay]);

  return {
    stream,
    setStream,
    score,
    setScore,
    overlayConfig,
    setOverlayConfig,
    graphicsState,
    setGraphicsState,
    obsLayout,
    brandLogoUrl,
    serverClockOffsetMs,
    loading,
    error,
    errorStatus,
    notFound: errorStatus === 404,
    clearError,
    connected,
    refetch: fetchOverlay,
  };
}
