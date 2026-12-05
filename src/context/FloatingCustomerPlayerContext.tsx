import React, { createContext, useCallback, useContext, useState } from 'react';
import type { StreamingProvider, StreamStatus } from '../types/index.ts';

export interface FloatingCustomerStreamPayload {
  id: string;
  title: string;
  sport?: string;
  status: StreamStatus;
  provider: StreamingProvider;
  youtubeVideoId: string;
  mediamtxPlaybackUrl?: string;
  mediamtxWebrtcUrl?: string;
  scoreSummary?: string;
}

interface FloatingCustomerPlayerContextValue {
  floatingStream: FloatingCustomerStreamPayload | null;
  dismissedStreamId: string | null;
  openFloatingPlayer: (payload: FloatingCustomerStreamPayload) => void;
  updateFloatingPlayer: (payload: FloatingCustomerStreamPayload) => void;
  closeFloatingPlayer: () => void;
  resetDismissal: (streamId?: string) => void;
}

const FloatingCustomerPlayerContext = createContext<FloatingCustomerPlayerContextValue | null>(null);

export function FloatingCustomerPlayerProvider({ children }: { children: React.ReactNode }) {
  const [floatingStream, setFloatingStream] = useState<FloatingCustomerStreamPayload | null>(null);
  const [dismissedStreamId, setDismissedStreamId] = useState<string | null>(null);

  const openFloatingPlayer = useCallback((payload: FloatingCustomerStreamPayload) => {
    setDismissedStreamId(null);
    setFloatingStream(payload);
  }, []);

  const updateFloatingPlayer = useCallback(
    (payload: FloatingCustomerStreamPayload) => {
      setFloatingStream((prev) => {
        if (dismissedStreamId && dismissedStreamId === payload.id) {
          return prev;
        }
        if (
          prev &&
          prev.id === payload.id &&
          prev.title === payload.title &&
          prev.provider === payload.provider &&
          prev.youtubeVideoId === payload.youtubeVideoId &&
          prev.mediamtxPlaybackUrl === payload.mediamtxPlaybackUrl &&
          prev.mediamtxWebrtcUrl === payload.mediamtxWebrtcUrl &&
          prev.status === payload.status &&
          prev.scoreSummary === payload.scoreSummary
        ) {
          return prev;
        }
        return payload;
      });
    },
    [dismissedStreamId]
  );

  const closeFloatingPlayer = useCallback(() => {
    setFloatingStream((prev) => {
      if (prev?.id) {
        setDismissedStreamId(prev.id);
      }
      return null;
    });
  }, []);

  const resetDismissal = useCallback((streamId?: string) => {
    setDismissedStreamId((prev) => (!streamId || prev === streamId ? null : prev));
  }, []);

  return (
    <FloatingCustomerPlayerContext.Provider
      value={{
        floatingStream,
        dismissedStreamId,
        openFloatingPlayer,
        updateFloatingPlayer,
        closeFloatingPlayer,
        resetDismissal,
      }}
    >
      {children}
    </FloatingCustomerPlayerContext.Provider>
  );
}

export function useFloatingCustomerPlayer(): FloatingCustomerPlayerContextValue {
  const ctx = useContext(FloatingCustomerPlayerContext);
  if (!ctx) {
    throw new Error('useFloatingCustomerPlayer must be used within FloatingCustomerPlayerProvider');
  }
  return ctx;
}
