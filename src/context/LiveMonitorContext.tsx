import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { LiveStreamData } from '../types/index.ts';
import { liveStreamService } from '../services/liveStream/liveStreamService.ts';
import { useAuth } from '../hooks/useAuth.ts';
import { getSocketClient, retainFeedRoom } from '../services/socket/socketClient.ts';
import {
  getStickyMatchId,
  resolveStickyOrPreferredMatch,
  setStickyMatchId,
  subscribeStickyMatchId,
} from '../utils/activeMatchSelection.ts';

interface LiveMonitorContextValue {
  isOpen: boolean;
  minimized: boolean;
  expanded: boolean;
  selectedStreamId: string;
  streams: LiveStreamData[];
  loadingStreams: boolean;
  openMonitor: (streamId?: string, streamSnapshot?: LiveStreamData) => void;
  closeMonitor: () => void;
  toggleMonitor: (streamId?: string, streamSnapshot?: LiveStreamData) => void;
  setSelectedStreamId: (streamId: string) => void;
  setMinimized: React.Dispatch<React.SetStateAction<boolean>>;
  setExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  refreshStreams: () => Promise<void>;
}

const LiveMonitorContext = createContext<LiveMonitorContextValue | null>(null);

function upsertStreamSnapshot(
  prev: LiveStreamData[],
  snapshot?: LiveStreamData
): LiveStreamData[] {
  if (!snapshot) return prev;
  const sid = String(snapshot.id || snapshot._id || '');
  if (!sid) return prev;
  const exists = prev.some((s) => String(s.id || s._id || '') === sid);
  if (exists) {
    return prev.map((s) => (String(s.id || s._id || '') === sid ? { ...s, ...snapshot } : s));
  }
  return [snapshot, ...prev];
}

export function LiveMonitorProvider({ children }: { children: React.ReactNode }) {
  const { adminUser } = useAuth();
  const hasAdminSession = Boolean(adminUser);

  const [isOpen, setIsOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [selectedStreamId, setSelectedStreamIdState] = useState(() => getStickyMatchId());
  const selectedStreamIdRef = useRef(selectedStreamId);
  selectedStreamIdRef.current = selectedStreamId;
  const [streams, setStreams] = useState<LiveStreamData[]>([]);
  const [loadingStreams, setLoadingStreams] = useState(false);

  const setSelectedStreamId = useCallback((streamId: string) => {
    selectedStreamIdRef.current = streamId;
    setSelectedStreamIdState(streamId);
    if (streamId) setStickyMatchId(streamId);
  }, []);

  useEffect(() => {
    return subscribeStickyMatchId((nextId) => {
      if (nextId) {
        setSelectedStreamIdState(nextId);
      }
    });
  }, []);

  const refreshStreams = useCallback(async () => {
    if (!hasAdminSession) {
      setStreams([]);
      return;
    }
    try {
      setLoadingStreams(true);
      const list = await liveStreamService.listStreams({ limit: 40 });
      const liveFirst = [...list].sort((a, b) => {
        const order: Record<string, number> = { LIVE: 0, UPCOMING: 1, ENDED: 2 };
        return (order[a.status] ?? 3) - (order[b.status] ?? 3);
      });
      setStreams(liveFirst);
      const normalizedList = liveFirst.map((s) => ({
        id: String(s.id || s._id || ''),
        status: s.status,
        broadcastPublished: s.broadcastPublished,
      }));
      const currentSelected = selectedStreamIdRef.current;
      if (!currentSelected || !normalizedList.some((s) => s.id === currentSelected)) {
        const resolved = resolveStickyOrPreferredMatch(undefined, normalizedList);
        if (resolved) {
          selectedStreamIdRef.current = resolved;
          setSelectedStreamIdState(resolved);
          setStickyMatchId(resolved);
        }
      }
    } catch {
      // Keep prior snapshot cleanly on transient fetch failure
    } finally {
      setLoadingStreams(false);
    }
  }, [hasAdminSession]);

  useEffect(() => {
    if (!hasAdminSession && isOpen) {
      setIsOpen(false);
    }
  }, [hasAdminSession, isOpen]);

  // Keep admin stream list synced on login + live socket updates so Header Preview detects active embeds
  useEffect(() => {
    if (!hasAdminSession) {
      setStreams([]);
      return;
    }

    refreshStreams();

    const releaseFeed = retainFeedRoom();
    const socket = getSocketClient();
    const handleStreamSync = (payload: any) => {
      if (payload && typeof payload === 'object' && (payload.id || payload._id)) {
        setStreams((prev) => upsertStreamSnapshot(prev, payload as LiveStreamData));
      } else {
        refreshStreams();
      }
    };

    const handleStreamEnded = (payload: any) => {
      const targetId = String(payload?.id || payload?._id || payload?.streamId || '');
      if (!targetId) {
        refreshStreams();
        return;
      }
      setStreams((prev) =>
        upsertStreamSnapshot(prev, {
          ...payload,
          id: targetId,
          status: 'ENDED',
          broadcastPublished: false,
          broadcastPhase: 'BROADCAST_ENDED',
        } as LiveStreamData)
      );
    };

    const handleStreamDeleted = (payload: any) => {
      const targetId = String(payload?.id || payload?._id || payload?.streamId || '');
      if (!targetId) {
        refreshStreams();
        return;
      }
      setStreams((prev) => prev.filter((s) => String(s.id || s._id || '') !== targetId));
    };

    let hasConnected = socket.connected;
    const handleReconnect = () => {
      if (hasConnected) {
        void refreshStreams();
      }
      hasConnected = true;
    };

    socket.on('live:started', handleStreamSync);
    socket.on('live:updated', handleStreamSync);
    socket.on('live:ended', handleStreamEnded);
    socket.on('live:deleted', handleStreamDeleted);
    socket.on('stream:updated', handleStreamSync);
    socket.on('stream:created', handleStreamSync);
    socket.on('streaming_provider_changed', handleStreamSync);
    socket.on('connect', handleReconnect);

    return () => {
      releaseFeed();
      socket.off('live:started', handleStreamSync);
      socket.off('live:updated', handleStreamSync);
      socket.off('live:ended', handleStreamEnded);
      socket.off('live:deleted', handleStreamDeleted);
      socket.off('stream:updated', handleStreamSync);
      socket.off('stream:created', handleStreamSync);
      socket.off('streaming_provider_changed', handleStreamSync);
      socket.off('connect', handleReconnect);
    };
  }, [hasAdminSession, refreshStreams]);

  useEffect(() => {
    if (isOpen && hasAdminSession) {
      refreshStreams();
    }
  }, [isOpen, hasAdminSession, refreshStreams]);

  const openMonitor = useCallback(
    (streamId?: string, streamSnapshot?: LiveStreamData) => {
      if (streamSnapshot) {
        setStreams((prev) => upsertStreamSnapshot(prev, streamSnapshot));
      }
      if (streamId) {
        setSelectedStreamId(streamId);
      }
      setMinimized(false);
      setIsOpen(true);
    },
    [setSelectedStreamId]
  );

  const closeMonitor = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleMonitor = useCallback(
    (streamId?: string, streamSnapshot?: LiveStreamData) => {
      if (streamSnapshot) {
        setStreams((prev) => upsertStreamSnapshot(prev, streamSnapshot));
      }
      if (streamId && streamId !== selectedStreamId) {
        setSelectedStreamId(streamId);
        setMinimized(false);
        setIsOpen(true);
        return;
      }
      setIsOpen((prev) => {
        if (!prev) setMinimized(false);
        return !prev;
      });
    },
    [selectedStreamId, setSelectedStreamId]
  );

  return (
    <LiveMonitorContext.Provider
      value={{
        isOpen,
        minimized,
        expanded,
        selectedStreamId,
        streams,
        loadingStreams,
        openMonitor,
        closeMonitor,
        toggleMonitor,
        setSelectedStreamId,
        setMinimized,
        setExpanded,
        refreshStreams,
      }}
    >
      {children}
    </LiveMonitorContext.Provider>
  );
}

export function useLiveMonitor(): LiveMonitorContextValue {
  const ctx = useContext(LiveMonitorContext);
  if (!ctx) {
    throw new Error('useLiveMonitor must be used inside LiveMonitorProvider');
  }
  return ctx;
}
