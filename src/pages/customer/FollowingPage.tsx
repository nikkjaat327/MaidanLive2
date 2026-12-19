import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, Calendar, Heart, MapPin, Radio, Trophy, UserCheck, Users, X } from 'lucide-react';
import { LiveStreamData, PlayerData, TeamData, TournamentData } from '../../types/index.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { ImagePlaceholder } from '../../components/common/ImagePlaceholder.tsx';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useFollowingFeedQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import type { FollowingFeedPayload } from '../../services/engagement/engagementService.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function FollowingPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, customerLoading, updateCustomerUser } = useAuth();
  const { t } = useLanguage();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const feedQuery = useFollowingFeedQuery(Boolean(customerUser));
  const feedData = feedQuery.data;
  const teams = feedData?.teams || [];
  const players = feedData?.players || [];
  const tournaments = feedData?.tournaments || [];
  const liveMatches = feedData?.liveMatches || [];
  const upcomingMatches = feedData?.upcomingMatches || [];
  const recentResults = feedData?.recentResults || [];
  const loading = Boolean(customerUser) && feedQuery.isLoading && !feedData;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastSyncAtRef = useRef<number>(0);

  const queryError =
    error ||
    (feedQuery.isError
      ? extractApiError(feedQuery.error, 'Failed to load your favorites feed.')
      : null);

  useScrollRestoration('following', { ready: !customerLoading && !loading });

  const loadFeed = useCallback(async (_quiet = false) => {
    if (!customerUser) return;
    lastSyncAtRef.current = Date.now();
    await feedQuery.refetch();
  }, [customerUser, feedQuery]);

  usePullToRefresh(() => loadFeed(true));

  useEffect(() => {
    if (feedData) {
      lastSyncAtRef.current = Date.now();
    }
  }, [feedData]);

  useEffect(() => {
    if (!customerUser) return;
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    const feedKey = queryKeys.followingFeed(customerScope);

    const matchStreamId = (s: LiveStreamData, targetId?: string) =>
      Boolean(targetId && (s.id === targetId || s._id === targetId));

    const handleEnded = (ended: LiveStreamData & { streamId?: string }) => {
      const targetId = ended?.id || ended?._id || ended?.streamId;
      if (!targetId) return;
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev) => {
        if (!prev) return prev;
        let capturedItem: LiveStreamData | null = null;
        const nextLive = (prev.liveMatches || []).filter((s) => {
          if (matchStreamId(s, targetId)) {
            capturedItem = s;
            return false;
          }
          return true;
        });
        const nextUpcoming = (prev.upcomingMatches || []).filter((s) => {
          if (matchStreamId(s, targetId)) {
            if (!capturedItem) capturedItem = s;
            return false;
          }
          return true;
        });
        const applyPatch = (base: LiveStreamData): LiveStreamData => ({
          ...base,
          ...ended,
          status: 'ENDED',
          broadcastPublished: false,
          broadcastPhase: 'BROADCAST_ENDED',
          score:
            ended.score ??
            (base.score && base.score.matchStatus === 'Live'
              ? { ...base.score, matchStatus: 'Completed' }
              : base.score),
        });
        const prevRecent = prev.recentResults || [];
        const already = prevRecent.some((s) => matchStreamId(s, targetId));
        const nextRecent = already
          ? prevRecent.map((s) => (matchStreamId(s, targetId) ? applyPatch(s) : s))
          : capturedItem
            ? [applyPatch(capturedItem), ...prevRecent]
            : prevRecent;
        return {
          ...prev,
          liveMatches: nextLive,
          upcomingMatches: nextUpcoming,
          recentResults: nextRecent,
        };
      });
    };

    const handleUpdated = (updated: LiveStreamData & { streamId?: string }) => {
      const targetId = updated?.id || updated?._id || updated?.streamId;
      if (!targetId) return;
      const patch = (s: LiveStreamData) =>
        matchStreamId(s, targetId) ? { ...s, ...updated, score: updated.score ?? s.score } : s;
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev) =>
        prev
          ? {
              ...prev,
              liveMatches: (prev.liveMatches || []).map(patch),
              upcomingMatches: (prev.upcomingMatches || []).map(patch),
              recentResults: (prev.recentResults || []).map(patch),
            }
          : prev
      );
    };

    const handleStarted = (started: LiveStreamData & { streamId?: string }) => {
      const targetId = started?.id || started?._id || started?.streamId;
      if (!targetId) {
        void queryClient.invalidateQueries({ queryKey: feedKey });
        return;
      }
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev) =>
        prev
          ? {
              ...prev,
              upcomingMatches: (prev.upcomingMatches || []).filter(
                (s) => !matchStreamId(s, targetId)
              ),
            }
          : prev
      );
      void queryClient.invalidateQueries({ queryKey: feedKey });
    };

    const handleDeleted = (deleted: { id?: string; _id?: string; streamId?: string }) => {
      const targetId = deleted?.id || deleted?._id || deleted?.streamId;
      if (!targetId) return;
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev) =>
        prev
          ? {
              ...prev,
              liveMatches: (prev.liveMatches || []).filter((s) => !matchStreamId(s, targetId)),
              upcomingMatches: (prev.upcomingMatches || []).filter(
                (s) => !matchStreamId(s, targetId)
              ),
              recentResults: (prev.recentResults || []).filter((s) => !matchStreamId(s, targetId)),
            }
          : prev
      );
    };

    const updateScore = (payload: { streamId?: string; score?: any }) => {
      if (!payload?.streamId || !payload?.score) return;
      const patch = (s: LiveStreamData) =>
        matchStreamId(s, payload.streamId) ? { ...s, score: payload.score } : s;
      queryClient.setQueryData<FollowingFeedPayload>(feedKey, (prev) =>
        prev
          ? {
              ...prev,
              liveMatches: (prev.liveMatches || []).map(patch),
              upcomingMatches: (prev.upcomingMatches || []).map(patch),
              recentResults: (prev.recentResults || []).map(patch),
            }
          : prev
      );
    };

    let hasConnectedOnce = socket.connected;
    const handleConnect = () => {
      if (hasConnectedOnce) {
        void loadFeed(true);
      }
      hasConnectedOnce = true;
    };

    const handleVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncAtRef.current > 2500
      ) {
        void loadFeed(true);
      }
    };

    socket.on('connect', handleConnect);
    socket.on('live:started', handleStarted);
    socket.on('live:updated', handleUpdated);
    socket.on('live:ended', handleEnded);
    socket.on('live:deleted', handleDeleted);
    socket.on('score:updated', updateScore);
    socket.on('match:result:declared', updateScore);
    socket.on('match:result:updated', updateScore);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
      socket.off('live:started', handleStarted);
      socket.off('live:updated', handleUpdated);
      socket.off('live:ended', handleEnded);
      socket.off('live:deleted', handleDeleted);
      socket.off('score:updated', updateScore);
      socket.off('match:result:declared', updateScore);
      socket.off('match:result:updated', updateScore);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [customerUser, customerScope, queryClient, loadFeed]);

  async function handleUnfollowTeam(teamId: string) {
    if (!customerUser) return;
    try {
      setBusyId(teamId);
      const res = await engagementService.unfollowTeam(teamId);
      updateCustomerUser({ ...customerUser, followedTeamIds: res.followedTeamIds });
      queryClient.setQueryData<FollowingFeedPayload>(
        queryKeys.followingFeed(customerScope),
        (prev) => (prev ? { ...prev, teams: prev.teams.filter((t) => t.id !== teamId) } : prev)
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
    } catch (err) {
      setError(extractApiError(err, 'Unable to unfollow team.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnfollowPlayer(playerId: string) {
    if (!customerUser) return;
    try {
      setBusyId(playerId);
      const res = await engagementService.unfollowPlayer(playerId);
      updateCustomerUser({ ...customerUser, followedPlayerIds: res.followedPlayerIds });
      queryClient.setQueryData<FollowingFeedPayload>(
        queryKeys.followingFeed(customerScope),
        (prev) => (prev ? { ...prev, players: prev.players.filter((p) => p.id !== playerId) } : prev)
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
    } catch (err) {
      setError(extractApiError(err, 'Unable to unfollow player.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnfollowTournament(tournamentId: string) {
    if (!customerUser) return;
    try {
      setBusyId(tournamentId);
      const res = await engagementService.unfollowTournament(tournamentId);
      updateCustomerUser({ ...customerUser, followedTournamentIds: res.followedTournamentIds });
      queryClient.setQueryData<FollowingFeedPayload>(
        queryKeys.followingFeed(customerScope),
        (prev) =>
          prev
            ? { ...prev, tournaments: prev.tournaments.filter((t) => t.id !== tournamentId) }
            : prev
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
    } catch (err) {
      setError(extractApiError(err, 'Unable to unfollow tournament.'));
    } finally {
      setBusyId(null);
    }
  }

  if (customerLoading || loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
        <CardGridSkeleton count={6} />
      </div>
    );
  }

  if (!customerUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title={t('following.signInTitle', 'Sign in for My Favorites')}
          description="Follow your favorite local teams, players, and tournaments to get a personalized hub of live streams, schedules, and results."
          action={
            <Link
              to="/login"
              className="min-h-[42px] inline-flex items-center px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              {t('nav.signIn', 'Sign In')}
            </Link>
          }
        />
      </div>
    );
  }

  const hasAnyFollowed = teams.length > 0 || players.length > 0 || tournaments.length > 0;

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 inline-flex items-center gap-2">
            <Heart className="w-6 h-6 text-[#EA580C]" />
            <span>{t('following.title', 'My Favorites & Following')}</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t('following.subtitle', 'Matches, stats, and schedules for your followed teams, players, and tournaments.')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/teams"
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Users className="w-4 h-4" />
            <span>{t('nav.teams', 'Teams')}</span>
          </Link>
          <Link
            to="/players"
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <UserCheck className="w-4 h-4" />
            <span>{t('nav.players', 'Players')}</span>
          </Link>
          <Link
            to="/tournaments"
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Trophy className="w-4 h-4" />
            <span>{t('nav.tournaments', 'Tournaments')}</span>
          </Link>
        </div>
      </div>

      <FeedbackBanner type="error" message={queryError} onDismiss={() => setError(null)} />

      {!isOnline && !hasAnyFollowed ? (
        <OfflineState onRetry={() => void loadFeed(false)} />
      ) : queryError && !hasAnyFollowed ? (
        <ErrorState message={queryError} onRetry={() => void loadFeed(false)} />
      ) : !hasAnyFollowed ? (
        <EmptyState
          variant="teams"
          icon={<Heart className="w-6 h-6" />}
          title={t('following.emptyTitle', "You aren't following any teams, players, or tournaments yet")}
          description="Tap Follow on any team, player profile, or tournament page to build your personalized sports feed."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/tournaments"
                className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-orange-700"
              >
                Explore Tournaments
              </Link>
              <Link
                to="/teams"
                className="min-h-[42px] inline-flex items-center px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                Explore Teams
              </Link>
            </div>
          }
        />
      ) : (
        <>
          {/* Followed Squads */}
          {teams.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Followed Teams ({teams.length})
              </h2>
              <div className="flex flex-wrap gap-3">
                {teams.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 inline-flex items-center gap-2.5"
                  >
                    <Link to={`/teams/${t.id}`} className="inline-flex items-center gap-2.5 hover:text-[#EA580C]">
                      <TeamAvatar
                        name={t.name}
                        logoUrl={t.logoUrl}
                        size="sm"
                        variant="team"
                        fallbackMode="placeholder"
                      />
                      <span className="text-sm font-semibold text-slate-900">{t.name}</span>
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => handleUnfollowTeam(t.id)}
                      aria-label={`Unfollow ${t.name}`}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Followed Players */}
          {players.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Followed Players ({players.length})
              </h2>
              <div className="flex flex-wrap gap-3">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 inline-flex items-center gap-2.5"
                  >
                    <Link to={`/players/${p.id}`} className="inline-flex items-center gap-2.5 hover:text-[#EA580C]">
                      <TeamAvatar
                        name={p.name}
                        logoUrl={p.avatarUrl}
                        size="sm"
                        variant="player"
                        fallbackMode="initials"
                      />
                      <div>
                        <span className="text-sm font-semibold text-slate-900 block leading-tight">
                          {p.name}
                        </span>
                        <span className="text-[11px] text-slate-500">{p.sportType}</span>
                      </div>
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleUnfollowPlayer(p.id)}
                      aria-label={`Unfollow ${p.name}`}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Followed Tournaments */}
          {tournaments.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Followed Tournaments ({tournaments.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {tournaments.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-start justify-between gap-2"
                  >
                    <Link to={`/tournaments/${t.id}`} className="min-w-0 flex items-center gap-3">
                      <ImagePlaceholder
                        src={t.logoUrl}
                        alt={t.name}
                        variant="tournament"
                        className="w-10 h-10 rounded-lg border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <p className="text-[11px] font-bold uppercase text-[#EA580C]">
                          {t.sportType} · {t.status}
                        </p>
                        <p className="font-semibold text-sm text-slate-900 truncate">{t.name}</p>
                        {t.location && (
                          <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate">{t.location}</span>
                          </p>
                        )}
                      </div>
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => handleUnfollowTournament(t.id)}
                      aria-label={`Unfollow ${t.name}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {liveMatches.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900 inline-flex items-center gap-2">
                <Radio className="w-5 h-5 text-red-600" />
                <span>Live Now</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {liveMatches.map((s) => (
                  <StreamCard key={s.id} stream={s} to={`/live/${s.id}`} />
                ))}
              </div>
            </section>
          )}

          {upcomingMatches.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900 inline-flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-600" />
                <span>Upcoming Matches</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {upcomingMatches.map((s) => (
                  <StreamCard key={s.id} stream={s} to={`/live/${s.id}`} />
                ))}
              </div>
            </section>
          )}

          {recentResults.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900 inline-flex items-center gap-2">
                <Trophy className="w-5 h-5 text-emerald-600" />
                <span>Recent Matches &amp; Results</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {recentResults.map((s) => (
                  <StreamCard key={s.id} stream={s} to={`/live/${s.id}`} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
