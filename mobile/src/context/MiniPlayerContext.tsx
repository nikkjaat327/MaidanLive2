import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { router } from 'expo-router';

export interface MiniPlayerSession {
  matchId: string;
  url: string;
  dataSaverUrl?: string;
  title: string;
  subtitle?: string;
  posterUrl?: string;
  isLive: boolean;
  startSeconds?: number;
  paused?: boolean;
  muted?: boolean;
  scoreText?: string;
}

interface MiniPlayerContextValue {
  session: MiniPlayerSession | null;
  minimizeStream: (next: MiniPlayerSession) => void;
  closeMiniPlayer: () => void;
  expandMiniPlayer: () => void;
  togglePaused: () => void;
  toggleMuted: () => void;
  updateScoreText: (matchId: string, scoreText: string) => void;
}

const MiniPlayerContext = createContext<MiniPlayerContextValue | null>(null);

export function MiniPlayerProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<MiniPlayerSession | null>(null);

  const minimizeStream = useCallback((next: MiniPlayerSession) => {
    setSession({
      ...next,
      paused: Boolean(next.paused),
      muted: Boolean(next.muted),
    });
  }, []);

  const closeMiniPlayer = useCallback(() => {
    setSession(null);
  }, []);

  const expandMiniPlayer = useCallback(() => {
    setSession((current) => {
      if (current?.matchId) {
        const matchId = current.matchId;
        const start =
          typeof current.startSeconds === 'number' && current.startSeconds > 0
            ? Math.floor(current.startSeconds)
            : undefined;
        setTimeout(() => {
          router.push({
            pathname: `/match/${matchId}` as never,
            params: {
              autoplay: '1',
              ...(start ? { start: String(start) } : {}),
            },
          });
        }, 0);
      }
      return null;
    });
  }, []);

  const togglePaused = useCallback(() => {
    setSession((prev) => (prev ? { ...prev, paused: !prev.paused } : prev));
  }, []);

  const toggleMuted = useCallback(() => {
    setSession((prev) => (prev ? { ...prev, muted: !prev.muted } : prev));
  }, []);

  const updateScoreText = useCallback((matchId: string, scoreText: string) => {
    setSession((prev) => {
      if (!prev || prev.matchId !== matchId) return prev;
      if (prev.scoreText === scoreText) return prev;
      return { ...prev, scoreText };
    });
  }, []);

  const value = useMemo<MiniPlayerContextValue>(
    () => ({
      session,
      minimizeStream,
      closeMiniPlayer,
      expandMiniPlayer,
      togglePaused,
      toggleMuted,
      updateScoreText,
    }),
    [
      session,
      minimizeStream,
      closeMiniPlayer,
      expandMiniPlayer,
      togglePaused,
      toggleMuted,
      updateScoreText,
    ]
  );

  return (
    <MiniPlayerContext.Provider value={value}>
      {children}
    </MiniPlayerContext.Provider>
  );
}

export function useMiniPlayer(): MiniPlayerContextValue {
  const ctx = useContext(MiniPlayerContext);
  if (!ctx) {
    throw new Error('useMiniPlayer must be used inside MiniPlayerProvider');
  }
  return ctx;
}
