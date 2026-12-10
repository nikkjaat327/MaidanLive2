import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  Eye,
  EyeOff,
  Heart,
  History,
  Lock,
  PlaySquare,
  Radio,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { HERO_BANNER_IMAGE, SPORT_OPTIONS } from '../../constants/sports.ts';
import { LiveStreamData } from '../../types/index.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { useSpoilerFreeMode } from '../../utils/viewerPreferences.ts';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { ImagePlaceholder } from '../../components/common/ImagePlaceholder.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { PWAInstallButton } from '../../components/common/PWAInstallButton.tsx';
import { NearMeControl } from '../../components/common/NearMeControl.tsx';
import { RecentMatchEntry, recentlyWatchedStore } from '../../utils/recentlyWatched.ts';
import { MatchStatusBadge } from '../../components/common/MatchStatusBadge.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';
import { getCachedViewerData, setCachedViewerData } from '../../utils/viewerCache.ts';
import { useReplaysListQuery, useStreamsListQuery } from '../../hooks/queries/useMatchesQueries.ts';
import { useTournamentsListQuery } from '../../hooks/queries/useTournamentsQueries.ts';
import { useFollowingFeedQuery, useSponsorsQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useMyTeamsQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { formatDistanceKm } from '../../utils/geoDistance.ts';
import {
  matchesPreferredCity,
  useNearMePreference,
  useNearMeRanked,
} from '../../utils/locationPref.ts';

export function HomePage() {
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  const { backdrops } = useEnvAssets();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [backdrops.heroBanner]);
  const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const isAuthenticated = Boolean(customerUser || adminUser);
  const authLoading = customerLoading || adminLoading;

  const initialStreams = useMemo(() => getCachedViewerData<LiveStreamData[]>('home_streams_v1'), []);
  const initialTournaments = useMemo(() => getCachedViewerData<any[]>('home_tournaments_v1') || [], []);
  const initialSponsors = useMemo(() => getCachedViewerData<any[]>('home_sponsors_v1') || [], []);

  const [selectedSport, setSelectedSport] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const nearMePref = useNearMePreference();
  const [recentMatches, setRecentMatches] = useState<RecentMatchEntry[]>(() =>
    recentlyWatchedStore.getMatches()
  );
  const [errorDismissed, setErrorDismissed] = useState(false);
  const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();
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

  const streams = streamsQuery.data || initialStreams || [];
  const replays = isAuthenticated ? replaysQuery.data || [] : [];
  const tournaments = tournamentsQuery.data || initialTournaments;
  const homeSponsors = sponsorsQuery.data || initialSponsors;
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
    if (streamsQuery.data) {
      setCachedViewerData('home_streams_v1', streamsQuery.data);
    }
  }, [streamsQuery.data]);

  useEffect(() => {
    if (tournamentsQuery.data) {
      setCachedViewerData('home_tournaments_v1', tournamentsQuery.data);
    }
  }, [tournamentsQuery.data]);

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
  });
  refetchRef.current = {
    streams: streamsQuery.refetch,
    replays: replaysQuery.refetch,
    tournaments: tournamentsQuery.refetch,
    sponsors: sponsorsQuery.refetch,
    following: followingQuery.refetch,
  };

  const loadData = useCallback(async () => {
    setErrorDismissed(false);
    await Promise.all([
      refetchRef.current.streams(),
      isAuthenticated ? refetchRef.current.replays() : Promise.resolve(),
      refetchRef.current.tournaments(),
      refetchRef.current.sponsors(),
      customerUser ? refetchRef.current.following() : Promise.resolve(),
    ]);
  }, [isAuthenticated, customerUser]);

  usePullToRefresh(loadData);
  useScrollRestoration('home_page', { ready: !loading });

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) {
        void refetchRef.current.streams();
      }
      hasConnectedOnce = true;
    };

    socket.on('connect', handleConnect);
    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
    };
  }, []);

  const availableLocations = Array.from(
    new Set(
      streams
        .map((s) => (s.location || '').split(',').pop()?.trim() || '')
        .filter(Boolean)
    )
  ).slice(0, 8);

  const filterItem = useCallback(
    (item: LiveStreamData) => {
      const sportMatch =
        selectedSport === 'ALL' ||
        item.gameName === selectedSport ||
        item.score?.sportType === selectedSport;
      const locMatch =
        locationFilter === 'ALL' ||
        (item.location || '').toLowerCase().includes(locationFilter.toLowerCase());
      return sportMatch && locMatch;
    },
    [selectedSport, locationFilter]
  );

  const getStreamGeoTarget = useCallback((s: LiveStreamData) => {
    const venueObj = typeof s.venueId === 'object' && s.venueId ? s.venueId : null;
    return {
      lat: venueObj?.latitude ?? null,
      lng: venueObj?.longitude ?? null,
      locationText: s.location || (venueObj ? `${venueObj.name} ${venueObj.city}` : ''),
    };
  }, []);

  const getTournamentGeoTarget = useCallback((tour: any) => ({
    lat: tour.latitude ?? null,
    lng: tour.longitude ?? null,
    googleMapsUrl: tour.googleMapsUrl ?? null,
    locationText: tour.location ?? '',
  }), []);

  const liveNowBase = useMemo(
    () => streams.filter((s) => s.status === 'LIVE' && filterItem(s)),
    [streams, filterItem]
  );
  const upcomingBase = useMemo(
    () => streams.filter((s) => s.status === 'UPCOMING' && filterItem(s)),
    [streams, filterItem]
  );
  const completedBase = useMemo(
    () => streams.filter((s) => s.status === 'ENDED' && filterItem(s)),
    [streams, filterItem]
  );
  const replaysBase = useMemo(
    () => replays.filter(filterItem),
    [replays, filterItem]
  );
  const todaysBase = useMemo(() => {
    const todayStr = new Date().toDateString();
    return streams.filter((s) => {
      if (!filterItem(s)) return false;
      const d = s.matchDate || s.startedAt;
      return d ? new Date(d).toDateString() === todayStr : s.status === 'LIVE';
    });
  }, [streams, filterItem]);
  const featuredTournamentsBase = useMemo(
    () =>
      tournaments.filter(
        (tour) =>
          (selectedSport === 'ALL' || tour.sportType === selectedSport) &&
          (locationFilter === 'ALL' ||
            (tour.location || '').toLowerCase().includes(locationFilter.toLowerCase()))
      ),
    [tournaments, selectedSport, locationFilter]
  );

  const liveNow = useNearMeRanked(liveNowBase, nearMePref, getStreamGeoTarget).ranked;
  const upcoming = useNearMeRanked(upcomingBase, nearMePref, getStreamGeoTarget).ranked;
  const completed = useNearMeRanked(completedBase, nearMePref, getStreamGeoTarget).ranked.slice(0, 6);
  const filteredReplays = useNearMeRanked(replaysBase, nearMePref, getStreamGeoTarget).ranked.slice(0, 6);
  const todaysMatches = useNearMeRanked(todaysBase, nearMePref, getStreamGeoTarget).ranked.slice(0, 4);
  const featuredTournaments = useNearMeRanked(
    featuredTournamentsBase,
    nearMePref,
    getTournamentGeoTarget
  ).ranked.slice(0, 3);

  const streamByIdMap = new Map(streams.map((s) => [s.id || s._id, s]));
  const visibleFollowedTicker = followedMatches
    .map((m) => {
      const latest = streamByIdMap.get(m.id || m._id);
      return latest ? { ...m, ...latest, score: latest.score || m.score } : m;
    })
    .filter(filterItem)
    .slice(0, 8);

  const hasLiveNow = !loading && liveNow.length > 0;
  const playerSummary = playerSummaryQuery.data;
  const academySummary = academySummaryQuery.data;
  const myTeams = myTeamsQuery.data?.teams || [];

  return (
    <div className="space-y-6 md:space-y-8 pb-10">
      {/* Compact Live-First Mobile Banner when Live Matches Exist */}
      {hasLiveNow && (
        <section className="md:hidden relative bg-slate-950 text-white overflow-hidden border-b border-slate-800">
          <img
            src={!heroImgFailed ? backdrops.heroBanner : HERO_BANNER_IMAGE}
            alt="Live sports broadcast arena"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/70" />
          <div className="relative px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-400">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>
                  {t('home.liveNowBar', 'Live Now')} · {liveNow.length}
                </span>
              </div>
              <p className="font-display text-sm font-bold text-white truncate">
                {liveNow[0]?.item.matchTitle ||
                  liveNow[0]?.item.gameName ||
                  t('hero.title')}
              </p>
            </div>
            <Link
              to={liveNow[0]?.item.id ? `/live/${liveNow[0].item.id}` : '/live'}
              className="min-h-[44px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{t('hero.watchLive')}</span>
            </Link>
          </div>
        </section>
      )}

      {/* Hero Banner (always visible on desktop, and on mobile when no live matches are active) */}
      <section
        className={`relative bg-slate-950 text-white overflow-hidden ${
          hasLiveNow ? 'hidden md:block' : 'block'
        }`}
      >
        <img
          src={!heroImgFailed ? backdrops.heroBanner : HERO_BANNER_IMAGE}
          alt="Community sports ground under evening floodlights"
          referrerPolicy="no-referrer"
          onError={() => {
            if (!heroImgFailed && backdrops.heroBanner !== HERO_BANNER_IMAGE) {
              setHeroImgFailed(true);
            }
          }}
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/35" />

        <div className="relative w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-10 sm:py-16 lg:py-20">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs sm:text-sm font-bold text-[#EA580C] tracking-wide uppercase">
              {t('hero.badge')}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-balance">
              {t('hero.title')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              {t('hero.subtitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/live"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                <Radio className="w-4 h-4" />
                <span>{t('hero.watchLive')}</span>
              </Link>
              <Link
                to="/tournaments"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-white/10 border border-white/20 rounded-lg hover:bg-white/20 transition-colors"
              >
                <Trophy className="w-4 h-4" />
                <span>{t('hero.browseTournaments')}</span>
              </Link>
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </section>

      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] space-y-8 md:space-y-10">
        <FeedbackBanner type="error" message={error} onDismiss={() => setErrorDismissed(true)} />

        {/* Sport + Optional Location Filter Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              aria-pressed={selectedSport === 'ALL'}
              onClick={() => setSelectedSport('ALL')}
              className={`min-h-[44px] px-4 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${
                selectedSport === 'ALL'
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t('common.allSports')}
            </button>
            {SPORT_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                aria-pressed={selectedSport === sp}
                onClick={() => setSelectedSport(sp)}
                className={`min-h-[44px] px-4 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition-colors ${
                  selectedSport === sp
                    ? 'bg-[#EA580C] text-white border-[#EA580C]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {sp}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <NearMeControl defaultCityHint={customerUser?.city || ''} />

            {availableLocations.length > 0 && (
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                aria-label="Filter by city or ground"
                className="min-h-[44px] px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700"
              >
                <option value="ALL">All Locations</option>
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Personalized Role Quick-Actions Strip */}
        {(customerUser || adminUser) && (
          <section aria-label="Quick Actions" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {customerUser && playerSummary && (
              <Link
                to={playerSummary.isApproved ? '/my-player-id' : '/players/register'}
                className="min-h-[54px] bg-white border border-slate-200 hover:border-orange-300 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0">
                    {playerSummary.hasProfile ? (
                      <BadgeCheck className="w-4 h-4" />
                    ) : (
                      <UserPlus className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {playerSummary.hasProfile
                        ? t('home.myPlayerId', 'My Player ID')
                        : t('home.registerPlayer', 'Register as Player')}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {playerSummary.hasProfile
                        ? playerSummary.uniquePlayerId
                          ? `${playerSummary.uniquePlayerId} · ${playerSummary.approvalStatus || 'Verified'}`
                          : `Status: ${playerSummary.approvalStatus || 'Pending review'}`
                        : 'Get your verified MaidanLive Player ID'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}

            {customerUser && academySummary && academySummary.ownedCount > 0 && (
              <Link
                to="/my-academy"
                className="min-h-[54px] bg-white border border-slate-200 hover:border-orange-300 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {t('home.myAcademy', 'My Academy')}
                      </p>
                      {academySummary.unreadEnquiries > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none">
                          {academySummary.unreadEnquiries}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {academySummary.academies?.[0]?.name || `${academySummary.ownedCount} registered`}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}

            {customerUser && myTeams.length > 0 && (
              <Link
                to="/teams"
                className="min-h-[54px] bg-white border border-slate-200 hover:border-orange-300 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {t('home.myTeams', 'My Teams')} ({myTeams.length})
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {myTeams[0]?.name || 'Manage squads & invites'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}

            {adminUser && (
              <Link
                to="/admin"
                className="min-h-[54px] bg-white border border-slate-200 hover:border-orange-300 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {t('nav.admin')}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Control room &amp; tournament ops
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}
          </section>
        )}

        {/* Compact Mobile Live Matches Strip right at top when live matches are streaming */}
        {hasLiveNow && (
          <section aria-labelledby="live-now-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <h2 id="live-now-heading" className="font-display text-2xl font-bold text-slate-900">
                  Live Now
                </h2>
                <span className="text-xs font-mono tabular-nums font-semibold text-red-600">
                  {liveNow.length} active
                </span>
              </div>
              <Link
                to="/live"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#EA580C] hover:underline whitespace-nowrap"
              >
                <span>All live</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {liveNow.map(({ item: stream, distanceKm }) => (
                <StreamCard
                  key={stream.id}
                  stream={stream}
                  to={`/live/${stream.id}`}
                  distanceKm={distanceKm}
                />
              ))}
            </div>
          </section>
        )}

        {/* Followed Teams Live & Next Up Ticker */}
        {visibleFollowedTicker.length > 0 ? (
          <section aria-label="Followed Teams Ticker" className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                <Heart className="w-4 h-4 text-[#EA580C]" />
                <span>Your Followed Teams</span>
              </h2>
              <Link
                to="/following"
                className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap"
              >
                Manage Following
              </Link>
            </div>
            <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
              {visibleFollowedTicker.map((fm) => (
                <Link
                  key={`fol-${fm.id}`}
                  to={`/live/${fm.id}`}
                  className="min-w-[240px] max-w-[280px] shrink-0 bg-white border border-slate-200 hover:border-orange-300 rounded-xl p-3 flex flex-col justify-between gap-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-[#EA580C]">
                      {fm.gameName || 'Match'}
                    </span>
                    <MatchStatusBadge stream={fm} score={fm.score} compact />
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {fm.matchTitle || `${fm.teamAName || 'Team A'} vs ${fm.teamBName || 'Team B'}`}
                  </p>
                  {fm.score ? (
                    <p className="font-mono tabular-nums text-xs font-semibold text-slate-700">
                      {fm.teamAName || 'A'} {fm.score.teamAScore} - {fm.score.teamBScore}{' '}
                      {fm.teamBName || 'B'}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 truncate">
                      {fm.matchDate ? new Date(fm.matchDate).toLocaleString() : 'Scheduled'}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        ) : (
          !loading &&
          !customerUser && (
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Heart className="w-4 h-4 text-[#EA580C] shrink-0" />
                <p className="text-xs sm:text-sm text-slate-600">
                  Follow your favorite local teams to pin their live scores &amp; get match-start alerts.
                </p>
              </div>
              <Link
                to="/teams"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
              >
                <span>Browse Teams</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )
        )}

        {/* Continue Watching / Recently Watched */}
        {recentMatches.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                <History className="w-4 h-4 text-[#EA580C]" />
                <span>Continue Watching</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  recentlyWatchedStore.clearMatches();
                  setRecentMatches([]);
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Clear history
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentMatches.slice(0, 4).map((m) => (
                <Link
                  key={m.id}
                  to={`/live/${m.id}`}
                  className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-orange-300 transition-colors flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#EA580C] uppercase">{m.sport}</span>
                    <MatchStatusBadge rawStatus={m.status} compact />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 line-clamp-1">{m.title}</p>
                  {m.tournamentName && (
                    <p className="text-xs text-slate-500 truncate">{m.tournamentName}</p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Today's Matches Strip */}
        {!loading && todaysMatches.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Today&apos;s Matches</h2>
              <Link
                to="/calendar"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
              >
                <span>Full schedule</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {todaysMatches.map(({ item: m, distanceKm }) => (
                <Link
                  key={`today-${m.id}`}
                  to={`/live/${m.id}`}
                  className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600 uppercase">
                      {m.gameName || 'Match'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {distanceKm !== null && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold font-mono tabular-nums">
                          {formatDistanceKm(distanceKm)}
                        </span>
                      )}
                      <MatchStatusBadge stream={m} score={m.score} compact />
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {m.matchTitle || `${m.teamAName || 'Team A'} vs ${m.teamBName || 'Team B'}`}
                  </p>
                  {m.score && (
                    <div className="space-y-0.5">
                      <p className="font-mono text-xs font-bold tabular-nums text-slate-700">
                        {m.score.teamAScore} - {m.score.teamBScore}
                      </p>
                      {m.score.sportType === 'Cricket' &&
                        (m.score.sportSpecificDetails?.batsman1 ||
                          m.score.sportSpecificDetails?.bowler) && (
                          <p className="text-[11px] text-slate-500 truncate">
                            {[
                              m.score.sportSpecificDetails?.batsman1
                                ? `${m.score.sportSpecificDetails.batsman1}*`
                                : '',
                              m.score.sportSpecificDetails?.batsman2 || '',
                            ]
                              .filter(Boolean)
                              .join(' & ')}
                            {m.score.sportSpecificDetails?.bowler
                              ? ` · ${m.score.sportSpecificDetails.bowler}`
                              : ''}
                          </p>
                        )}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Tournaments */}
        {!loading && featuredTournaments.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Featured Tournaments</h2>
              <Link
                to="/tournaments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
              >
                <span>Explore all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {featuredTournaments.map(({ item: tour, distanceKm }) => {
                const badgeText =
                  distanceKm !== null
                    ? `${formatDistanceKm(distanceKm)} away`
                    : nearMePref.city && matchesPreferredCity(tour.location, nearMePref.city)
                      ? 'Near You'
                      : '';
                return (
                  <Link
                    key={tour.id}
                    to={`/tournaments/${tour.id}`}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 transition-colors flex flex-col"
                  >
                    {tour.galleryImages && tour.galleryImages.length > 0 && tour.galleryImages[0] && (
                      <div className="aspect-video w-full bg-slate-900 border-b border-slate-100 overflow-hidden">
                        <ImagePlaceholder
                          src={tour.galleryImages[0]}
                          alt={`${tour.name} banner`}
                          variant="tournament"
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4 flex items-center gap-3.5">
                      <ImagePlaceholder
                        src={tour.logoUrl}
                        alt={tour.name}
                        variant="tournament"
                        className="w-12 h-12 rounded-xl border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#EA580C] uppercase">{tour.sportType}</span>
                          <span className="font-semibold text-slate-600">{tour.status}</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-slate-900 line-clamp-1">
                          {tour.name}
                        </h3>
                        <p className="text-xs text-slate-500 truncate flex items-center gap-1.5">
                          <span className="truncate">
                            {tour.location || 'Local Ground'}
                            {tour.prizeMoney ? ` · Prize: ${tour.prizeMoney}` : ''}
                          </span>
                          {badgeText && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold font-mono tabular-nums shrink-0">
                              {badgeText}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Live Now Section (when loading or zero live matches, shown in standard slot; when liveNow > 0, already promoted above) */}
        {!hasLiveNow && (
          <section aria-labelledby="live-now-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <h2 id="live-now-heading" className="font-display text-2xl font-bold text-slate-900">
                  Live Now
                </h2>
              </div>
              <Link
                to="/live"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#EA580C] hover:underline whitespace-nowrap"
              >
                <span>All live</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <CardGridSkeleton count={3} />
            ) : !isOnline && streams.length === 0 ? (
              <OfflineState onRetry={() => void loadData()} />
            ) : error && streams.length === 0 ? (
              <ErrorState message={error} onRetry={() => void loadData()} />
            ) : (
              <EmptyState
                variant="matches"
                icon={<Radio className="w-6 h-6" />}
                title={t('common.noMatches')}
                description="When an organizer starts a live match stream, it will appear here immediately with real-time scoreboards."
                action={
                  <Link
                    to="/replays"
                    className="min-h-[44px] inline-flex items-center px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    Browse Published Replays
                  </Link>
                }
              />
            )}
          </section>
        )}

        {/* Home Feed Sponsors (if configured by organizers) */}
        {homeSponsors.length > 0 && (
          <section className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>Featured Community Sponsors</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {homeSponsors.map((sp) => (
                <a
                  key={sp.id}
                  href={sp.websiteUrl || undefined}
                  target={sp.websiteUrl ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  onClick={() => platformOpsService.trackSponsorClick(sp.id)}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3 hover:border-orange-300 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ImagePlaceholder
                      src={sp.logoUrl}
                      alt={sp.name}
                      variant="tournament"
                      className="w-11 h-11 rounded-lg border border-slate-200 shrink-0"
                      imgClassName="w-full h-full object-contain bg-slate-50 p-1"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{sp.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {sp.tagline || sp.sponsorshipType}
                      </p>
                    </div>
                  </div>
                  {sp.websiteUrl && (
                    <span className="text-xs font-semibold text-[#EA580C] shrink-0">
                      {sp.ctaText || 'Learn More'}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Upcoming Streams Section */}
        <section aria-labelledby="upcoming-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="upcoming-heading" className="font-display text-2xl font-bold text-slate-900">
              Upcoming Streams
            </h2>
          </div>

          {loading ? (
            <CardGridSkeleton count={3} />
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon={<Calendar className="w-6 h-6" />}
              title="No upcoming streams scheduled"
              description="Upcoming fixtures scheduled by organizers will be listed here before kickoff or toss."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {upcoming.map(({ item: stream, distanceKm }) => (
                <StreamCard
                  key={stream.id}
                  stream={stream}
                  to={`/live/${stream.id}`}
                  distanceKm={distanceKm}
                />
              ))}
            </div>
          )}
        </section>

        {/* Recently Completed */}
        <section aria-labelledby="completed-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="completed-heading" className="font-display text-2xl font-bold text-slate-900">
              Recently Completed
            </h2>
          </div>

          {loading ? (
            <CardGridSkeleton count={3} />
          ) : completed.length === 0 ? (
            <EmptyState
              title="No completed broadcasts yet"
              description="Finished matches and their final preserved scoreboards appear here once streams end."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {completed.map(({ item: stream, distanceKm }) => (
                <StreamCard
                  key={stream.id}
                  stream={stream}
                  to={`/live/${stream.id}`}
                  distanceKm={distanceKm}
                />
              ))}
            </div>
          )}
        </section>

        {/* Available Replays */}
        <section aria-labelledby="replays-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="replays-heading" className="font-display text-2xl font-bold text-slate-900">
              Available Replays
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSpoilerFree}
                aria-pressed={spoilerFree}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  spoilerFree
                    ? 'bg-[#EA580C] border-[#EA580C] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {spoilerFree ? (
                  <EyeOff className="w-3.5 h-3.5 text-orange-400" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>Spoiler-Free: {spoilerFree ? 'ON' : 'OFF'}</span>
              </button>
              <Link
                to="/replays"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#EA580C] hover:underline whitespace-nowrap"
              >
                <span>All replays</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {loading || authLoading ? (
            <CardGridSkeleton count={3} />
          ) : !isAuthenticated ? (
            <EmptyState
              icon={<Lock className="w-6 h-6 text-[#EA580C]" />}
              title="Sign in to watch Match Replays & Highlights"
              description="Live video streams, match highlights, and full replays are available to signed-in MaidanLive members."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Link
                    to="/login?next=%2Freplays"
                    className="min-h-[40px] inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register?next=%2Freplays"
                    className="min-h-[40px] inline-flex items-center px-4 py-2 text-sm font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    Create Account
                  </Link>
                </div>
              }
            />
          ) : filteredReplays.length === 0 ? (
            <EmptyState
              icon={<PlaySquare className="w-6 h-6" />}
              title="No replays published yet"
              description="Verified full-match replays published by organizers will be available here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredReplays.map(({ item: stream, distanceKm }) => (
                <StreamCard
                  key={stream.id}
                  stream={stream}
                  to={`/live/${stream.id}?mode=replay`}
                  useReplayThumbnail
                  distanceKm={distanceKm}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
