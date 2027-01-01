import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LiveStreamData } from '../../types/index.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { reelService, type ReelItem } from '../../services/community/reelService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { usePreferredSport, useSpoilerFreeMode } from '../../utils/viewerPreferences.ts';
import { resolveStreamThumbnailUrl } from '../../utils/youtube.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import {
  RECENT_MATCHES_CHANGED_EVENT,
  RecentMatchEntry,
  recentlyWatchedStore,
} from '../../utils/recentlyWatched.ts';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';
import { getCachedViewerData, setCachedViewerData } from '../../utils/viewerCache.ts';
import { useReplaysListQuery, useStreamsListQuery } from '../../hooks/queries/useMatchesQueries.ts';
import { useTournamentsListQuery } from '../../hooks/queries/useTournamentsQueries.ts';
import { useFollowingFeedQuery, useSponsorsQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useMyTeamsQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useNearMePreference, useNearMeRanked } from '../../utils/locationPref.ts';
import { SPORT_KEYS, getSportLabel } from '../../components/home/homeHelpers.tsx';
import { HomeHeroCarousel } from '../../components/home/HomeHeroCarousel.tsx';
import { HomeLocalDiscoverStrip } from '../../components/home/HomeLocalDiscoverStrip.tsx';
import { HomeLiveSection } from '../../components/home/HomeLiveSection.tsx';
import { HomeForYouSection } from '../../components/home/HomeForYouSection.tsx';
import { HomeMatchesSection } from '../../components/home/HomeMatchesSection.tsx';
import { HomeTournamentsSection } from '../../components/home/HomeTournamentsSection.tsx';
import {
  HomeContinueWatching,
  HomeFollowedTeams,
  HomeQuickActions,
  HomeSponsors,
  HomeTodaysMatches,
} from '../../components/home/HomePersonalSections.tsx';

export function HomePage() {
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isOnline = useOnlineStatus();
  const { backdrops, sportShortcutIcons } = useEnvAssets();

  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;

  const initialStreams = useMemo(() => getCachedViewerData<LiveStreamData[]>('home_streams_v1'), []);
  const initialTournaments = useMemo(() => getCachedViewerData<any[]>('home_tournaments_v1') || [], []);
  const initialSponsors = useMemo(() => getCachedViewerData<any[]>('home_sponsors_v1') || [], []);
  const initialReels = useMemo(() => getCachedViewerData<ReelItem[]>('home_reels_v1') || [], []);

  const { preferredSport, setPreferredSport } = usePreferredSport();
  const selectedSport = preferredSport || 'ALL';
  const setSelectedSport = useCallback((next: string) => setPreferredSport(next || 'ALL'), [setPreferredSport]);
  const handleClearSport = useCallback(() => setSelectedSport('ALL'), [setSelectedSport]);

  const nearMePref = useNearMePreference();
  const [recentMatches, setRecentMatches] = useState<RecentMatchEntry[]>(() =>
    recentlyWatchedStore.getMatches(),
  );
  const [errorDismissed, setErrorDismissed] = useState(false);
  const { spoilerFree } = useSpoilerFreeMode();
  const trackedSponsorsRef = useRef<Set<string>>(new Set());

  const streamsQuery = useStreamsListQuery();
  const replaysQuery = useReplaysListQuery(false, '', isAuthenticated);
  const tournamentsQuery = useTournamentsListQuery();
  const sponsorsQuery = useSponsorsQuery({ placement: 'home_feed' });
  const followingQuery = useFollowingFeedQuery(Boolean(customerUser));
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const academySummaryQuery = useQuery({
    queryKey: queryKeys.myAcademySummary(customerScope),
    queryFn: () => academyService.getMySummary(),
    enabled: isCustomer && Boolean(customerUser),
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
  const reelsQuery = useQuery({
    queryKey: queryKeys.reelsFeed(customerScope, {
      feedMode: 'for-you',
      sportType: selectedSport,
      limit: 12,
    }),
    queryFn: () =>
      reelService.listReels(
        {
          limit: 12,
          sportType: selectedSport !== 'ALL' ? selectedSport : undefined,
          feedMode: 'for-you',
        },
        Boolean(customerUser),
      ),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
    gcTime: CACHE_POLICIES.communityFeed.gcTime,
  });

  const streams = streamsQuery.data || initialStreams || [];
  const replays = isAuthenticated ? replaysQuery.data || [] : [];
  const tournaments = tournamentsQuery.data || initialTournaments;
  const homeSponsors = sponsorsQuery.data || initialSponsors;
  const reelsList: ReelItem[] =
    reelsQuery.data?.reels || (selectedSport === 'ALL' ? initialReels : []);

  const followedMatches = useMemo(() => {
    if (!customerUser || !followingQuery.data) return [];
    return [
      ...(followingQuery.data.liveMatches || []),
      ...(followingQuery.data.upcomingMatches || []).slice(0, 6),
    ];
  }, [customerUser, followingQuery.data]);

  const loading = streamsQuery.isPending && streams.length === 0;
  const error =
    !errorDismissed && streamsQuery.isError && streams.length === 0
      ? extractApiError(streamsQuery.error, 'Unable to load broadcasts from server.')
      : null;

  useEffect(() => {
    if (streamsQuery.data) setCachedViewerData('home_streams_v1', streamsQuery.data);
  }, [streamsQuery.data]);

  useEffect(() => {
    if (tournamentsQuery.data) setCachedViewerData('home_tournaments_v1', tournamentsQuery.data);
  }, [tournamentsQuery.data]);

  useEffect(() => {
    if (selectedSport === 'ALL' && reelsQuery.data?.reels) {
      setCachedViewerData('home_reels_v1', reelsQuery.data.reels);
    }
  }, [selectedSport, reelsQuery.data]);

  useEffect(() => {
    if (sponsorsQuery.data) {
      setCachedViewerData('home_sponsors_v1', sponsorsQuery.data);
      sponsorsQuery.data.forEach((sp) => {
        if (!trackedSponsorsRef.current.has(sp.id)) {
          trackedSponsorsRef.current.add(sp.id);
          void platformOpsService.trackSponsorImpression(sp.id);
        }
      });
    }
  }, [sponsorsQuery.data]);

  const refetchRef = useRef({
    streams: streamsQuery.refetch,
    replays: replaysQuery.refetch,
    tournaments: tournamentsQuery.refetch,
    sponsors: sponsorsQuery.refetch,
    following: followingQuery.refetch,
    reels: reelsQuery.refetch,
  });
  refetchRef.current = {
    streams: streamsQuery.refetch,
    replays: replaysQuery.refetch,
    tournaments: tournamentsQuery.refetch,
    sponsors: sponsorsQuery.refetch,
    following: followingQuery.refetch,
    reels: reelsQuery.refetch,
  };

  const loadData = useCallback(async () => {
    setErrorDismissed(false);
    await Promise.all([
      refetchRef.current.streams(),
      isAuthenticated ? refetchRef.current.replays() : Promise.resolve(),
      refetchRef.current.tournaments(),
      refetchRef.current.sponsors(),
      refetchRef.current.reels(),
      customerUser ? refetchRef.current.following() : Promise.resolve(),
    ]);
  }, [isAuthenticated, customerUser]);

  const handleRetry = useCallback(() => {
    void loadData();
  }, [loadData]);

  const handleClearHistory = useCallback(() => {
    recentlyWatchedStore.clearMatches();
    setRecentMatches([]);
  }, []);

  useEffect(() => {
    const syncRecent = () => setRecentMatches(recentlyWatchedStore.getMatches());
    window.addEventListener('focus', syncRecent);
    window.addEventListener('storage', syncRecent);
    window.addEventListener(RECENT_MATCHES_CHANGED_EVENT, syncRecent);
    document.addEventListener('visibilitychange', syncRecent);
    return () => {
      window.removeEventListener('focus', syncRecent);
      window.removeEventListener('storage', syncRecent);
      window.removeEventListener(RECENT_MATCHES_CHANGED_EVENT, syncRecent);
      document.removeEventListener('visibilitychange', syncRecent);
    };
  }, []);

  usePullToRefresh(loadData);
  useScrollRestoration('home_page', { ready: !loading });

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) void refetchRef.current.streams();
      hasConnectedOnce = true;
    };

    socket.on('connect', handleConnect);
    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
    };
  }, []);

  const filterItem = useCallback(
    (item: LiveStreamData) =>
      selectedSport === 'ALL' ||
      item.gameName === selectedSport ||
      item.score?.sportType === selectedSport,
    [selectedSport],
  );

  const getStreamGeoTarget = useCallback((s: LiveStreamData) => {
    const venueObj = typeof s.venueId === 'object' && s.venueId ? s.venueId : null;
    return {
      lat: venueObj?.latitude ?? null,
      lng: venueObj?.longitude ?? null,
      locationText: s.location || (venueObj ? `${venueObj.name} ${venueObj.city}` : ''),
    };
  }, []);

  const getTournamentGeoTarget = useCallback(
    (tour: any) => ({
      lat: tour.latitude ?? null,
      lng: tour.longitude ?? null,
      googleMapsUrl: tour.googleMapsUrl ?? null,
      locationText: tour.location ?? '',
    }),
    [],
  );

  const liveNowBase = useMemo(
    () => streams.filter((s) => s.status === 'LIVE' && filterItem(s)),
    [streams, filterItem],
  );
  const upcomingBase = useMemo(
    () => streams.filter((s) => s.status === 'UPCOMING' && filterItem(s)),
    [streams, filterItem],
  );
  const completedBase = useMemo(
    () => streams.filter((s) => s.status === 'ENDED' && filterItem(s)),
    [streams, filterItem],
  );
  const replaysBase = useMemo(() => replays.filter(filterItem), [replays, filterItem]);
  const todaysBase = useMemo(() => {
    const todayStr = new Date().toDateString();
    return streams.filter((s) => {
      if (!filterItem(s)) return false;
      const d = s.matchDate || s.startedAt;
      return d ? new Date(d).toDateString() === todayStr : s.status === 'LIVE';
    });
  }, [streams, filterItem]);
  const upcomingTournamentsBase = useMemo(
    () =>
      tournaments.filter(
        (tour) =>
          tour.status !== 'COMPLETED' &&
          (selectedSport === 'ALL' || tour.sportType === selectedSport),
      ),
    [tournaments, selectedSport],
  );

  const heroLiveNowBase = useMemo(() => streams.filter((s) => s.status === 'LIVE'), [streams]);
  const heroCompletedBase = useMemo(() => streams.filter((s) => s.status === 'ENDED'), [streams]);

  const heroLiveNow = useNearMeRanked(heroLiveNowBase, nearMePref, getStreamGeoTarget).ranked;
  const heroCompleted = useNearMeRanked(heroCompletedBase, nearMePref, getStreamGeoTarget).ranked;
  const heroReplays = useNearMeRanked(replays, nearMePref, getStreamGeoTarget).ranked;

  const liveNow = useNearMeRanked(liveNowBase, nearMePref, getStreamGeoTarget).ranked;
  const upcoming = useNearMeRanked(upcomingBase, nearMePref, getStreamGeoTarget).ranked;
  const completed = useNearMeRanked(completedBase, nearMePref, getStreamGeoTarget).ranked.slice(0, 6);
  const filteredReplays = useNearMeRanked(replaysBase, nearMePref, getStreamGeoTarget).ranked.slice(0, 6);
  const todaysMatches = useNearMeRanked(todaysBase, nearMePref, getStreamGeoTarget).ranked.slice(0, 4);
  const upcomingTournaments = useNearMeRanked(
    upcomingTournamentsBase,
    nearMePref,
    getTournamentGeoTarget,
  ).ranked.slice(0, 6);

  const highlightStreams = useMemo(() => {
    const merged = new Map<string, LiveStreamData>();
    for (const r of filteredReplays) merged.set(r.item.id, r.item);
    for (const c of completed) {
      if (!merged.has(c.item.id) && resolveStreamThumbnailUrl(c.item, true)) {
        merged.set(c.item.id, c.item);
      }
    }
    return Array.from(merged.values()).slice(0, 10);
  }, [filteredReplays, completed]);

  const fallbackHighlightCards = useMemo(() => {
    if (highlightStreams.length > 0) return highlightStreams;
    return completed.map((c) => c.item).slice(0, 10);
  }, [highlightStreams, completed]);

  const heroMatchSlides = useMemo(() => {
    if (heroLiveNow.length > 0) return heroLiveNow.slice(0, 4).map((r) => r.item);
    const merged = new Map<string, LiveStreamData>();
    for (const r of heroReplays) merged.set(r.item.id, r.item);
    for (const c of heroCompleted) {
      if (!merged.has(c.item.id) && resolveStreamThumbnailUrl(c.item, true)) {
        merged.set(c.item.id, c.item);
      }
    }
    const candidates =
      merged.size > 0 ? Array.from(merged.values()) : heroCompleted.map((c) => c.item);
    return [...candidates]
      .sort((a, b) => {
        const aTime =
          new Date(a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0).getTime() || 0;
        const bTime =
          new Date(b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0).getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, 4);
  }, [heroLiveNow, heroReplays, heroCompleted]);

  const visibleFollowedTicker = useMemo(() => {
    const streamByIdMap = new Map(streams.map((s) => [s.id || s._id, s]));
    return followedMatches
      .map((m) => {
        const latest = streamByIdMap.get(m.id || m._id);
        return latest ? { ...m, ...latest, score: latest.score || m.score } : m;
      })
      .filter(filterItem)
      .slice(0, 8);
  }, [streams, followedMatches, filterItem]);

  const skillReels = useMemo(() => {
    return [...reelsList]
      .sort((a, b) => {
        const aTagged = a.skillTag ? 1 : 0;
        const bTagged = b.skillTag ? 1 : 0;
        if (bTagged !== aTagged) return bTagged - aTagged;
        return (b.likesCount || 0) + (b.viewsCount || 0) - ((a.likesCount || 0) + (a.viewsCount || 0));
      })
      .slice(0, 10);
  }, [reelsList]);

  const myTeams = myTeamsQuery.data?.teams || [];

  return (
    <div className="relative isolate space-y-5 md:space-y-6 pb-24 md:pb-8 pt-2.5 md:pt-3">
      {/* Featured Hero Carousel */}
      <div className="w-full mx-auto sm:px-5 lg:px-8">
        <HomeHeroCarousel
          loading={loading}
          heroBannerUrl={backdrops.heroBanner}
          heroMatchSlides={heroMatchSlides}
          isDarkArena={isDarkArena}
          spoilerFree={spoilerFree}
          t={t}
        />
      </div>

      {/* Sport Shortcuts */}
      <div className="w-full mx-auto px-3 sm:px-5 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3 flex-1">
            {SPORT_KEYS.map((sp) => {
              const active = selectedSport === sp;
              const label = getSportLabel(sp, t);
              return (
                <div key={sp} className="min-w-0 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`${t('home.filterBySport', 'Filter by')} ${label}`}
                    aria-pressed={active}
                    onClick={() => setSelectedSport(active ? 'ALL' : sp)}
                    className={`group relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl border overflow-hidden p-0 flex items-center justify-center transition-all hover:scale-[1.04] active:scale-[0.97] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 ${
                      active
                        ? isDarkArena
                          ? 'bg-[#FF6B00]/15 border-[#FF6B00] ring-1 ring-[#FF6B00]/50'
                          : 'bg-orange-50 border-[#EA580C] ring-2 ring-[#EA580C]/40'
                        : isDarkArena
                        ? 'bg-[#121927] border-white/15 hover:border-white/30'
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    <img
                      src={sportShortcutIcons[sp]}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-110"
                    />
                  </button>
                  <span
                    className={`text-[11px] sm:text-xs font-semibold truncate max-w-full pointer-events-none ${
                      active
                        ? 'text-[#FF6B00] font-bold'
                        : isDarkArena
                        ? 'text-slate-200'
                        : 'text-slate-700'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Feed Stack */}
      <div className="w-full mx-auto px-3 sm:px-5 lg:px-8 space-y-6 md:space-y-7">
        <FeedbackBanner
          type="error"
          message={error}
          onDismiss={() => setErrorDismissed(true)}
        />

        <HomeLiveSection
          loading={loading}
          isOnline={isOnline}
          streamsCount={streams.length}
          error={error}
          liveNow={liveNow}
          fallbackHighlightCards={fallbackHighlightCards}
          selectedSport={selectedSport}
          spoilerFree={spoilerFree}
          isDarkArena={isDarkArena}
          onRetry={handleRetry}
          onClearSport={handleClearSport}
          t={t}
        />

        <HomeMatchesSection
          loading={loading}
          authLoading={authLoading}
          isAuthenticated={isAuthenticated}
          filteredReplays={filteredReplays}
          upcoming={upcoming}
          spoilerFree={spoilerFree}
          sportShortcutIcons={sportShortcutIcons}
          isDarkArena={isDarkArena}
          t={t}
        />

        <HomeLocalDiscoverStrip
          preferredCity={nearMePref.city}
          myTeams={myTeams}
          isDarkArena={isDarkArena}
        />

        <HomeContinueWatching
          recentMatches={recentMatches}
          onClearHistory={handleClearHistory}
          isDarkArena={isDarkArena}
          t={t}
        />

        <HomeForYouSection
          reelsLoading={reelsQuery.isPending && reelsList.length === 0}
          reelsError={reelsQuery.isError && reelsList.length === 0}
          onRetryReels={() => void reelsQuery.refetch()}
          reelsList={reelsList}
          skillReels={skillReels}
          highlightStreams={highlightStreams}
          selectedSport={selectedSport}
          isDarkArena={isDarkArena}
          onClearSport={handleClearSport}
          t={t}
        />

        <HomeTournamentsSection
          loading={loading}
          upcomingTournaments={upcomingTournaments}
          preferredCity={nearMePref.city}
          isDarkArena={isDarkArena}
          t={t}
        />

        <HomeQuickActions
          hasCustomerUser={Boolean(customerUser)}
          hasAdminUser={Boolean(adminUser)}
          playerSummary={playerSummaryQuery.data}
          academySummary={academySummaryQuery.data}
          myTeams={myTeams}
          isDarkArena={isDarkArena}
          t={t}
        />

        <HomeFollowedTeams
          loading={loading}
          hasCustomerUser={Boolean(customerUser)}
          matches={visibleFollowedTicker}
          spoilerFree={spoilerFree}
          isDarkArena={isDarkArena}
          t={t}
        />

        <HomeTodaysMatches
          loading={loading}
          todaysMatches={todaysMatches}
          spoilerFree={spoilerFree}
          isDarkArena={isDarkArena}
          t={t}
        />

        <HomeSponsors sponsors={homeSponsors} isDarkArena={isDarkArena} t={t} />
      </div>
    </div>
  );
}
