import { useCallback, useEffect, useRef, useState } from 'react';
import { LiveStreamData } from '../types/index.ts';
import { liveStreamService } from '../services/liveStream/liveStreamService.ts';
import { extractApiError } from '../services/api/httpClient.ts';
import { getSocketClient } from '../services/socket/socketClient.ts';
import {
  isIncomingOverlayConfigNewer,
  pickFresherOverlayConfig,
} from '../utils/overlayConfig.ts';

export function useLiveStream(
  streamId?: string,
  authKey = '',
  options?: { skipInitialFetch?: boolean }
) {
  const [stream, setStream] = useState<LiveStreamData | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(streamId));
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [switchingBanner, setSwitchingBanner] = useState(false);
  const skipInitialFetch = Boolean(options?.skipInitialFetch);

  const clearError = useCallback(() => {
    setError(null);
    setErrorStatus(null);
  }, []);

  const fetchStream = useCallback(async () => {
    if (!streamId) {
      setStream(null);
      setError(null);
      setErrorStatus(null);
      setLoading(false);
      return;
    }
    try {
      setError(null);
      setErrorStatus(null);
      const data = await liveStreamService.getStreamById(streamId);
      setStream((prev) => {
        if (!prev) return data;
        const freshOverlay =
          prev.overlayConfig || data.overlayConfig
            ? pickFresherOverlayConfig(prev.overlayConfig, data.overlayConfig)
            : undefined;
        const keepPrevYoutubeToggle =
          prev.overlayConfig &&
          data.overlayConfig &&
          !isIncomingOverlayConfigNewer(prev.overlayConfig, data.overlayConfig);
        return {
          ...prev,
          ...data,
          ...(freshOverlay ? { overlayConfig: freshOverlay } : {}),
          ...(keepPrevYoutubeToggle
            ? { showScoreboardOnYoutube: prev.showScoreboardOnYoutube }
            : {}),
        };
      });
    } catch (err: any) {
      const status = typeof err?.response?.status === 'number' ? err.response.status : null;
      setErrorStatus(status);
      setError(extractApiError(err, 'Unable to load stream.'));
    } finally {
      setLoading(false);
    }
  }, [streamId, authKey]);

  useEffect(() => {
    if (!streamId) {
      setStream(null);
      setError(null);
      setErrorStatus(null);
      setLoading(false);
      return;
    }
    if (skipInitialFetch) {
      return;
    }
    setError(null);
    setErrorStatus(null);
    setLoading(true);
    fetchStream();
  }, [streamId, fetchStream, skipInitialFetch]);

  const fetchStreamRef = useRef(fetchStream);
  useEffect(() => {
    fetchStreamRef.current = fetchStream;
  }, [fetchStream]);

  useEffect(() => {
    if (!streamId) return;
    const socket = getSocketClient();

    const handleUpdated = (updated: LiveStreamData & { streamId?: string }) => {
      const targetId = updated?.id || updated?._id || updated?.streamId;
      if (targetId === streamId) {
        setStream((prev) => {
          if (!prev) return updated;
          const freshOverlay =
            prev.overlayConfig || updated.overlayConfig
              ? pickFresherOverlayConfig(prev.overlayConfig, updated.overlayConfig)
              : undefined;
          const keepPrevYoutubeToggle =
            prev.overlayConfig &&
            updated.overlayConfig &&
            !isIncomingOverlayConfigNewer(prev.overlayConfig, updated.overlayConfig);
          return {
            ...prev,
            ...updated,
            score: updated.score ?? prev.score,
            ...(freshOverlay ? { overlayConfig: freshOverlay } : {}),
            ...(keepPrevYoutubeToggle
              ? { showScoreboardOnYoutube: prev.showScoreboardOnYoutube }
              : {}),
          };
        });
      }
    };

    const handleEnded = (ended: LiveStreamData & { streamId?: string }) => {
      const targetId = ended?.id || ended?._id || ended?.streamId;
      if (targetId === streamId) {
        setStream((prev) =>
          prev
            ? {
                ...prev,
                ...ended,
                status: 'ENDED',
                broadcastPublished: false,
                broadcastPhase: 'BROADCAST_ENDED',
                score:
                  ended.score ??
                  (prev.score && prev.score.matchStatus === 'Live'
                    ? { ...prev.score, matchStatus: 'Completed' }
                    : prev.score),
              }
            : ended
        );
      }
    };

    const handleDeleted = (deleted: { id?: string; _id?: string; streamId?: string }) => {
      const targetId = deleted?.id || deleted?._id || deleted?.streamId;
      if (targetId === streamId) {
        setStream(null);
        setErrorStatus(404);
        setError('This match stream was removed.');
      }
    };

    const handleProviderChanged = (payload: any) => {
      if (payload?.streamId !== streamId) return;
      setSwitchingBanner(true);
      setStream((prev) =>
        prev
          ? {
              ...prev,
              streamingProvider: payload.activeStreamingProvider || payload.toProvider,
              activeStreamingProvider: payload.activeStreamingProvider || payload.toProvider,
              youtubeVideoId: payload.youtubeVideoId || prev.youtubeVideoId,
              mediamtxPlaybackUrl: payload.mediamtxPlaybackUrl ?? prev.mediamtxPlaybackUrl,
              mediamtxWebrtcUrl: payload.mediamtxWebrtcUrl ?? prev.mediamtxWebrtcUrl,
            }
          : prev
      );
      window.setTimeout(() => setSwitchingBanner(false), 3500);
    };

    const handleViewerUpdate = (payload: {
      streamId?: string;
      targetId?: string;
      viewers: number | null;
      visibility?: string;
    }) => {
      const target = payload?.streamId || payload?.targetId;
      if (target !== streamId) return;
      setStream((prev) =>
        prev
          ? {
              ...prev,
              activeViewers: payload.viewers,
              viewerCountVisibility: (payload.visibility as any) || prev.viewerCountVisibility,
            }
          : prev
      );
    };

    const handleHealthUpdated = (payload: {
      streamId?: string;
      provider?: 'youtube' | 'mediamtx';
      mediamtxPublishStatus?: LiveStreamData['mediamtxPublishStatus'];
      youtubeStreamStatus?: LiveStreamData['youtubeStreamStatus'];
      streamHealth?: LiveStreamData['streamHealth'];
    }) => {
      if (payload?.streamId !== streamId) return;
      setStream((prev) =>
        prev
          ? {
              ...prev,
              mediamtxPublishStatus: payload.mediamtxPublishStatus ?? prev.mediamtxPublishStatus,
              youtubeStreamStatus: payload.youtubeStreamStatus ?? prev.youtubeStreamStatus,
              streamHealth: payload.streamHealth ?? prev.streamHealth,
            }
          : prev
      );
    };

    const handleOverlayConfigUpdated = (payload: {
      streamId?: string;
      overlayConfig?: LiveStreamData['overlayConfig'];
      version?: number;
      showScoreboardOnYoutube?: boolean;
      serverNowIso?: string;
    }) => {
      if (payload?.streamId !== streamId) return;
      setStream((prev) => {
        if (!prev) return prev;
        const incomingCfg = payload.overlayConfig
          ? {
              ...payload.overlayConfig,
              ...(typeof payload.version === 'number' && !payload.overlayConfig.version
                ? { version: payload.version }
                : {}),
              ...(payload.serverNowIso && !payload.overlayConfig.updatedAt
                ? { updatedAt: payload.serverNowIso }
                : {}),
            }
          : undefined;
        if (incomingCfg && !isIncomingOverlayConfigNewer(prev.overlayConfig, incomingCfg)) {
          return prev;
        }
        return {
          ...prev,
          ...(incomingCfg
            ? { overlayConfig: pickFresherOverlayConfig(prev.overlayConfig, incomingCfg) }
            : {}),
          ...(typeof payload.showScoreboardOnYoutube === 'boolean'
            ? { showScoreboardOnYoutube: payload.showScoreboardOnYoutube }
            : {}),
        };
      });
    };

    let hasConnectedOnce = socket.connected;
    const handleConnect = () => {
      if (hasConnectedOnce) {
        void fetchStreamRef.current();
      }
      hasConnectedOnce = true;
    };

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void fetchStreamRef.current();
      }
    };

    socket.on('live:updated', handleUpdated);
    socket.on('live:started', handleUpdated);
    socket.on('live:ended', handleEnded);
    socket.on('live:deleted', handleDeleted);
    socket.on('overlay:config_updated', handleOverlayConfigUpdated);
    socket.on('streaming_provider_changed', handleProviderChanged);
    socket.on('mediamtx:status_changed', handleHealthUpdated);
    socket.on('stream:health_updated', handleHealthUpdated);
    socket.on('stream:viewers', handleViewerUpdate);
    socket.on('viewer:count_updated', handleViewerUpdate);
    socket.on('connect', handleConnect);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      socket.off('live:updated', handleUpdated);
      socket.off('live:started', handleUpdated);
      socket.off('live:ended', handleEnded);
      socket.off('live:deleted', handleDeleted);
      socket.off('overlay:config_updated', handleOverlayConfigUpdated);
      socket.off('streaming_provider_changed', handleProviderChanged);
      socket.off('mediamtx:status_changed', handleHealthUpdated);
      socket.off('stream:health_updated', handleHealthUpdated);
      socket.off('stream:viewers', handleViewerUpdate);
      socket.off('viewer:count_updated', handleViewerUpdate);
      socket.off('connect', handleConnect);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [streamId]);

  return {
    stream,
    setStream,
    loading,
    error,
    errorStatus,
    notFound: errorStatus === 404,
    clearError,
    switchingBanner,
    refetch: fetchStream,
  };
}
