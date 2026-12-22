import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import {
  FixtureData,
  MatchHighlightData,
  PlayerData,
  PlayerMatchStatRecord,
  SponsorData,
  SponsorOverlayData,
} from '../../types/index.ts';
import { useLiveStream } from '../../hooks/useLiveStream.ts';
import { useScoreboard } from '../../hooks/useScoreboard.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { type MatchDetailBundleResponse } from '../../services/liveStream/liveStreamService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { LiveBroadcastView } from '../../components/broadcast/LiveBroadcastView.tsx';
import { MatchReportModal } from '../../components/engagement/MatchReportModal.tsx';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { recentlyWatchedStore } from '../../utils/recentlyWatched.ts';
import {
  getCachedViewerData,
  pickFresherScore,
  setCachedViewerData,
} from '../../utils/viewerCache.ts';
import {
  isIncomingOverlayConfigNewer,
  pickFresherOverlayConfig,
} from '../../utils/overlayConfig.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useMatchDetailQuery } from '../../hooks/queries/useMatchesQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';

export function LiveMatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const wantsReplay = searchParams.get('mode') === 'replay';
  const urlStartParam = Number(searchParams.get('start'));

  const isOnline = useOnlineStatus();
  const { isDarkArena } = useCustomerTheme();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const { scope } = useViewerScope();
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;
  const authKey = `${customerUser?.id || ''}:${adminUser?.id || ''}`;

  const { stream, setStream, switchingBanner } = useLiveStream(id, authKey, {
    skipInitialFetch: true,
  });
  const {
    score,
    setScore,
    history,
    setHistory,
    setLoading: setScoreLoading,
    connected,
    resyncing,
  } = useScoreboard(id, {
    skipInitialFetch: true,
    onViewerCountUpdated: (viewers, visibility) => {
      setStream((prev) =>
        prev
          ? {
              ...prev,
              activeViewers: viewers,
              viewerCountVisibility: (visibility as any) || prev.viewerCountVisibility,
            }
          : prev
      );
    },
  });

  const matchDetailQuery = useMatchDetailQuery(id);
  const detailCacheKey = id ? `match_detail_${id}_${isAuthenticated ? 'auth' : 'pub'}` : '';
  const initialLocalCachedRef = useRef<MatchDetailBundleResponse | null>(null);
  if (
    initialLocalCachedRef.current === null &&
    !matchDetailQuery.data &&
    detailCacheKey
  ) {
    initialLocalCachedRef.current = getCachedViewerData<MatchDetailBundleResponse>(
      detailCacheKey,
      3 * 60 * 1000
    );
  }

  const effectiveInitialBundle = matchDetailQuery.data || initialLocalCachedRef.current;

  const [detailLoading, setDetailLoading] = useState<boolean>(
    Boolean(id) && !effectiveInitialBundle?.stream
  );
  const [detailError, setDetailError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<MatchHighlightData[]>(
    () => effectiveInitialBundle?.highlights || []
  );
  const [sponsorOverlays, setSponsorOverlays] = useState<SponsorOverlayData[]>(
    () => effectiveInitialBundle?.sponsorOverlays || []
  );
  const [publicSponsors, setPublicSponsors] = useState<SponsorData[]>(
    () => effectiveInitialBundle?.publicSponsors || []
  );
  const [matchStats, setMatchStats] = useState<PlayerMatchStatRecord[]>(
    () => effectiveInitialBundle?.playerStats || []
  );
  const [lineupPlayers, setLineupPlayers] = useState<{ teamA: PlayerData[]; teamB: PlayerData[] }>(
    () => effectiveInitialBundle?.lineupPlayers || { teamA: [], teamB: [] }
  );
  const [upcomingFixtures, setUpcomingFixtures] = useState<FixtureData[]>(
    () => effectiveInitialBundle?.upcomingFixtures || []
  );
  const [startSeconds, setStartSeconds] = useState<number | null>(
    Number.isFinite(urlStartParam) && urlStartParam > 0 ? Math.floor(urlStartParam) : null
  );
  const [jumpKey, setJumpKey] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);

  const sessionKeyRef = useRef<string>('');
  const seededStreamRef = useRef(false);
  const trackedSponsorsRef = useRef(new Set<string>());

  useScrollRestoration(`live-match-${id || ''}`, { ready: !detailLoading });

  const applyBundle = useCallback(
    (bundle: MatchDetailBundleResponse, fromCache = false) => {
      setStream((prev) => {
        if (!prev) return bundle.stream;
        if (fromCache) return prev;
        const freshOverlay =
          prev.overlayConfig || bundle.stream.overlayConfig
            ? pickFresherOverlayConfig(prev.overlayConfig, bundle.stream.overlayConfig)
            : undefined;
        const keepPrevYoutubeToggle =
          prev.overlayConfig &&
          bundle.stream.overlayConfig &&
          !isIncomingOverlayConfigNewer(prev.overlayConfig, bundle.stream.overlayConfig);
        return {
          ...prev,
          ...bundle.stream,
          ...(freshOverlay ? { overlayConfig: freshOverlay } : {}),
          ...(keepPrevYoutubeToggle
            ? { showScoreboardOnYoutube: prev.showScoreboardOnYoutube }
            : {}),
        };
      });
      setScore((prev) => pickFresherScore(prev, bundle.score));
      setHistory((prev) => (fromCache && prev.length > 0 ? prev : bundle.history || []));
      setHighlights(bundle.highlights || []);
      setSponsorOverlays(bundle.sponsorOverlays || []);
      setPublicSponsors(bundle.publicSponsors || []);
      setMatchStats(bundle.playerStats || []);
      setLineupPlayers(bundle.lineupPlayers || { teamA: [], teamB: [] });
      setUpcomingFixtures(bundle.upcomingFixtures || []);
      setScoreLoading(false);
    },
    [setStream, setScore, setHistory, setScoreLoading]
  );

  // Seed from localStorage fallback on first render if React Query has no entry yet
  useEffect(() => {
    if (!id || seededStreamRef.current) return;
    if (effectiveInitialBundle?.stream) {
      seededStreamRef.current = true;
      applyBundle(effectiveInitialBundle, true);
      setDetailLoading(false);
    }
  }, [id, effectiveInitialBundle, applyBundle]);

  // Apply fresh React Query payload whenever fetched or revalidated
  useEffect(() => {
    if (!id || !matchDetailQuery.data?.stream) return;
    const bundle = matchDetailQuery.data;
    applyBundle(bundle, false);
    setDetailError(null);
    setDetailLoading(false);
    if (detailCacheKey) {
      setCachedViewerData(detailCacheKey, bundle);
    }
    (bundle.publicSponsors || []).forEach((sp) => {
      if (!trackedSponsorsRef.current.has(sp.id)) {
        trackedSponsorsRef.current.add(sp.id);
        platformOpsService.trackSponsorImpression(sp.id);
      }
    });
  }, [id, matchDetailQuery.data, matchDetailQuery.dataUpdatedAt, detailCacheKey, applyBundle]);

  useEffect(() => {
    if (!id) {
      setDetailLoading(false);
      return;
    }
    if (matchDetailQuery.isError && !stream && !effectiveInitialBundle?.stream) {
      setDetailError(extractApiError(matchDetailQuery.error, 'Unable to load match stream details.'));
      setDetailLoading(false);
    } else if (!matchDetailQuery.isLoading && !matchDetailQuery.data && !effectiveInitialBundle) {
      setDetailLoading(false);
    }
  }, [
    id,
    matchDetailQuery.isError,
    matchDetailQuery.isLoading,
    matchDetailQuery.error,
    matchDetailQuery.data,
    stream,
    effectiveInitialBundle,
  ]);

  const refreshMatchDetail = useCallback(async () => {
    if (!id) return;
    try {
      const res = await matchDetailQuery.refetch();
      if (res.data) {
        applyBundle(res.data, false);
        if (detailCacheKey) {
          setCachedViewerData(detailCacheKey, res.data);
        }
      }
    } catch {
      // Keep active broadcast view on transient refresh failure
    }
  }, [id, matchDetailQuery, detailCacheKey, applyBundle]);

  usePullToRefresh(refreshMatchDetail);

  useEffect(() => {
    if (!id) return;
    const socket = getSocketClient();

    const refreshHighlights = (payload: { streamId?: string }) => {
      if (payload?.streamId === id && isAuthenticated) {
        engagementService
          .listHighlights(id)
          .then((list) => {
            setHighlights(list);
            queryClient.setQueryData<MatchDetailBundleResponse>(
              queryKeys.matchDetail(id, scope),
              (prev) => (prev ? { ...prev, highlights: list } : prev)
            );
          })
          .catch(() => {});
      }
    };
    const refreshSponsors = (payload: { streamId?: string }) => {
      if (payload?.streamId === id) {
        platformOpsService
          .listLiveSponsorOverlays(id)
          .then((overlays) => {
            setSponsorOverlays(overlays);
            queryClient.setQueryData<MatchDetailBundleResponse>(
              queryKeys.matchDetail(id, scope),
              (prev) => (prev ? { ...prev, sponsorOverlays: overlays } : prev)
            );
          })
          .catch(() => {});
      }
    };

    socket.on('highlight:created', refreshHighlights);
    socket.on('highlight:updated', refreshHighlights);
    socket.on('highlight:deleted', refreshHighlights);
    socket.on('sponsor:updated', refreshSponsors);

    return () => {
      socket.off('highlight:created', refreshHighlights);
      socket.off('highlight:updated', refreshHighlights);
      socket.off('highlight:deleted', refreshHighlights);
      socket.off('sponsor:updated', refreshSponsors);
    };
  }, [id, isAuthenticated, queryClient, scope]);

  useEffect(() => {
    if (!stream?.id) return;
    const title =
      stream.matchTitle ||
      (stream.teamAName && stream.teamBName
        ? `${stream.teamAName} vs ${stream.teamBName}`
        : 'Live Match');
    recentlyWatchedStore.recordMatch({
      id: stream.id,
      title,
      teamAName: stream.teamAName || 'Team A',
      teamBName: stream.teamBName || 'Team B',
      sport: stream.gameName || score?.sportType || 'Other',
      status: stream.status,
      tournamentName: stream.tournamentName,
    });
  }, [stream?.id, stream?.matchTitle, stream?.teamAName, stream?.teamBName, stream?.gameName, stream?.status, stream?.tournamentName, score?.sportType]);

  // Platform viewer session tracking (debounced once per mount + 20s watch heartbeat)
  useEffect(() => {
    if (!id || !stream) return;
    if (!sessionKeyRef.current) {
      sessionKeyRef.current = `ml_${id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
    const mode: 'LIVE' | 'REPLAY' | 'PREVIEW' =
      wantsReplay && stream.replayPublished
        ? 'REPLAY'
        : stream.status === 'LIVE'
          ? 'LIVE'
          : 'PREVIEW';

    platformOpsService
      .trackViewerSession({
        liveStreamId: id,
        sessionKey: sessionKeyRef.current,
        mode,
        watchSecondsDelta: 0,
      })
      .catch(() => {});

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        platformOpsService
          .trackViewerSession({
            liveStreamId: id,
            sessionKey: sessionKeyRef.current,
            mode,
            watchSecondsDelta: 20,
          })
          .catch(() => {});
      }
    }, 20000);

    return () => window.clearInterval(timer);
  }, [id, stream?.id, stream?.status, stream?.replayPublished, wantsReplay]);

  const handleJumpHighlight = useCallback(
    (sec: number) => {
      if (!isAuthenticated) return;
      setStartSeconds(sec);
      setJumpKey((k) => k + 1);
    },
    [isAuthenticated]
  );

  const handleOpenReport = useCallback(() => {
    setReportOpen(true);
  }, []);

  if (detailLoading) {
    return (
      <div className="w-full mx-auto px-3 sm:px-6 lg:px-[2em] py-4 sm:py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (detailError || !stream) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-4">
        {!isOnline ? (
          <OfflineState onRetry={refreshMatchDetail} />
        ) : (
          <ErrorState
            title={t('liveMatch.loadError', 'Unable to load live stream')}
            message={detailError || 'Live stream not found.'}
            onRetry={refreshMatchDetail}
          />
        )}
        <Link
          to="/live"
          className={`inline-flex items-center gap-2 text-sm font-medium transition-colors ${
            isDarkArena
              ? 'text-slate-300 hover:text-white'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Live Streams</span>
        </Link>
      </div>
    );
  }

  const displayTitle =
    stream.matchTitle ||
    (stream.teamAName && stream.teamBName
      ? `${stream.teamAName} vs ${stream.teamBName}`
      : stream.teamAName || stream.teamBName || 'MaidanLive Match Broadcast');

  return (
    <div className="w-full mx-auto px-0 lg:px-[2em] py-0 lg:py-6 space-y-3 sm:space-y-4">
      <div className="px-3 sm:px-4 lg:px-0 pt-2.5 lg:pt-0 flex items-center justify-between gap-3">
        <Link
          to="/live"
          className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
            isDarkArena
              ? 'text-slate-300 hover:text-white'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Broadcasts</span>
        </Link>
      </div>

      <LiveBroadcastView
        stream={stream}
        score={score}
        history={history}
        connected={connected}
        resyncing={resyncing}
        highlights={highlights}
        sponsorOverlays={sponsorOverlays}
        prefetchedDetailBundle
        initialPublicSponsors={publicSponsors}
        initialMatchStats={matchStats}
        initialLineupPlayers={lineupPlayers}
        initialUpcomingFixtures={upcomingFixtures}
        wantsReplay={wantsReplay}
        startSeconds={startSeconds}
        jumpKey={jumpKey}
        switchingBanner={switchingBanner}
        isAuthenticated={isAuthenticated}
        authLoading={authLoading}
        onJumpHighlight={handleJumpHighlight}
        onOpenReport={handleOpenReport}
      />

      <MatchReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        streamId={stream.id}
        matchTitle={displayTitle}
      />
    </div>
  );
}
