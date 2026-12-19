import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  Clock,
  Flame,
  MapPin,
  Search as SearchIcon,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import axios from 'axios';
import { SearchResultsPayload } from '../../types/index.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useDebounce } from '../../hooks/useDebounce.ts';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { ImagePlaceholder } from '../../components/common/ImagePlaceholder.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { ListSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import {
  getSocketClient,
  retainCommunityRoom,
  retainFeedRoom,
} from '../../services/socket/socketClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useGlobalSearchQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';

type SearchTab =
  | 'all'
  | 'users'
  | 'matches'
  | 'tournaments'
  | 'teams'
  | 'players'
  | 'academies'
  | 'posts'
  | 'venues'
  | 'organizers';

const RECENT_SEARCHES_KEY = 'maidanlive_recent_searches';

function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term: string): string[] {
  const clean = term.trim();
  if (!clean) return readRecentSearches();
  const next = [clean, ...readRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function SearchPage() {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();
  const { customerUser } = useAuth();
  const { scope } = useViewerScope();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [queryInput, setQueryInput] = useState(initialQ);
  const [activeQuery, setActiveQuery] = useState(initialQ.trim());
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());
  const lastSyncedQueryRef = useRef<string>(initialQ.trim());

  const debouncedInput = useDebounce(queryInput, 300);

  const searchQuery = useGlobalSearchQuery(activeQuery, activeTab, activeQuery.trim().length >= 1);
  const results: SearchResultsPayload | null = activeQuery.trim()
    ? searchQuery.data ?? null
    : null;
  const loading = Boolean(activeQuery.trim()) && searchQuery.isLoading && !results;
  const error = searchQuery.isError
    ? extractApiError(searchQuery.error, 'Search failed. Please try again.')
    : null;

  useScrollRestoration('search', { ready: !loading });

  useEffect(() => {
    if (searchQuery.data && activeQuery.trim()) {
      setRecentSearches(saveRecentSearch(activeQuery.trim()));
    }
  }, [searchQuery.data, activeQuery]);

  // Sync input only when URL ?q= changes externally (e.g. navigating from GlobalSearchModal or Back/Forward)
  useEffect(() => {
    const qParam = (searchParams.get('q') || '').trim();
    if (qParam !== lastSyncedQueryRef.current) {
      lastSyncedQueryRef.current = qParam;
      setQueryInput(qParam);
    }
  }, [searchParams]);

  // Trigger debounced query update whenever debounced input changes
  useEffect(() => {
    const trimmed = debouncedInput.trim();
    setActiveQuery(trimmed);

    if (trimmed !== lastSyncedQueryRef.current) {
      lastSyncedQueryRef.current = trimmed;
      if (trimmed) {
        setSearchParams({ q: trimmed }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }
  }, [debouncedInput, setSearchParams]);

  const refreshSearch = useCallback(async () => {
    if (!activeQuery.trim()) return;
    await searchQuery.refetch();
  }, [activeQuery, searchQuery]);

  usePullToRefresh(refreshSearch);

  useEffect(() => retainCommunityRoom(), []);

  useEffect(() => {
    const releaseFeed = retainFeedRoom();
    const socket = getSocketClient();
    const currentSearchKey = queryKeys.search(activeQuery.trim(), activeTab, scope);

    const handleStreamUpdated = (payload: any) => {
      const updated = payload?.stream || payload;
      const targetId = updated?.id || payload?.streamId;
      if (!targetId) return;
      queryClient.setQueryData<SearchResultsPayload>(currentSearchKey, (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          matches: prev.matches.map((m) =>
            m.id === targetId
              ? { ...m, ...(typeof updated === 'object' ? updated : {}), id: targetId }
              : m
          ),
        };
      });
    };

    const handleStreamEnded = (payload: any) => {
      const targetId = payload?.streamId || payload?.stream?.id || payload?.id;
      if (!targetId) return;
      queryClient.setQueryData<SearchResultsPayload>(currentSearchKey, (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          matches: prev.matches.map((m) =>
            m.id === targetId
              ? {
                  ...m,
                  ...(payload?.stream && typeof payload.stream === 'object' ? payload.stream : {}),
                  id: targetId,
                  status: 'ENDED',
                  broadcastPublished: false,
                  broadcastPhase: 'BROADCAST_ENDED',
                  score: payload?.score
                    ? { ...m.score, ...payload.score, matchStatus: 'Completed' }
                    : m.score
                      ? { ...m.score, matchStatus: 'Completed' }
                      : m.score,
                }
              : m
          ),
        };
      });
    };

    const handleStreamDeleted = (payload: { streamId?: string; id?: string }) => {
      const targetId = payload?.streamId || payload?.id;
      if (!targetId) return;
      queryClient.setQueryData<SearchResultsPayload>(currentSearchKey, (prev) =>
        prev ? { ...prev, matches: prev.matches.filter((m) => m.id !== targetId) } : prev
      );
    };

    const handleScoreUpdated = (payload: { streamId?: string; score?: any }) => {
      if (!payload?.streamId || !payload.score) return;
      queryClient.setQueryData<SearchResultsPayload>(currentSearchKey, (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          matches: prev.matches.map((m) =>
            m.id === payload.streamId ? { ...m, score: payload.score } : m
          ),
        };
      });
    };

    const handleFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
      following?: boolean;
    }) => {
      const myId = customerUser?.id;
      if (!myId || !payload) return;
      const targetId = payload.targetUserId || payload.followingUserId;
      const followerId = payload.followerUserId;
      const nextStatus: 'NONE' | 'PENDING' | 'ACCEPTED' =
        payload.followStatus || (payload.following ? 'ACCEPTED' : 'NONE');

      queryClient.setQueryData<SearchResultsPayload>(currentSearchKey, (prev) => {
        if (!prev?.users?.length) return prev;
        return {
          ...prev,
          users: prev.users.map((u) => {
            if (followerId === myId && targetId === u.id) {
              const isFollowedByMe = nextStatus === 'ACCEPTED';
              return {
                ...u,
                followStatus: nextStatus,
                isFollowedByMe,
                isMutual: isFollowedByMe && Boolean(u.followsMe),
              };
            }
            if (targetId === myId && followerId === u.id) {
              const followsMe = nextStatus === 'ACCEPTED';
              return {
                ...u,
                followsMe,
                isMutual: Boolean(u.isFollowedByMe) && followsMe,
              };
            }
            return u;
          }),
        };
      });
    };

    socket.on('live:updated', handleStreamUpdated);
    socket.on('live:started', handleStreamUpdated);
    socket.on('live:ended', handleStreamEnded);
    socket.on('live:deleted', handleStreamDeleted);
    socket.on('score:updated', handleScoreUpdated);
    socket.on('community:follow-changed', handleFollowChanged);
    return () => {
      socket.off('live:updated', handleStreamUpdated);
      socket.off('live:started', handleStreamUpdated);
      socket.off('live:ended', handleStreamEnded);
      socket.off('live:deleted', handleStreamDeleted);
      socket.off('score:updated', handleScoreUpdated);
      socket.off('community:follow-changed', handleFollowChanged);
      releaseFeed();
    };
  }, [customerUser?.id, activeQuery, activeTab, scope, queryClient]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = queryInput.trim();
    lastSyncedQueryRef.current = trimmed;
    if (!trimmed) {
      setSearchParams({});
      setActiveQuery('');
      return;
    }
    setActiveQuery(trimmed);
    setSearchParams({ q: trimmed });
  }

  function handleSelectQuick(term: string) {
    const trimmed = term.trim();
    lastSyncedQueryRef.current = trimmed;
    setQueryInput(trimmed);
    setActiveQuery(trimmed);
    setSearchParams({ q: trimmed });
  }

  function handleClearRecent() {
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore
    }
    setRecentSearches([]);
  }

  const totalCount = results
    ? results.matches.length +
      results.tournaments.length +
      results.teams.length +
      results.players.length +
      results.venues.length +
      results.organizers.length +
      (results.users?.length ?? 0) +
      (results.academies?.length ?? 0) +
      (results.posts?.length ?? 0)
    : 0;

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="space-y-3">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          {t('search.title')}
        </h1>
        <p className="text-sm text-slate-500">
          {t('search.subtitle')}
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-2xl">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={t('search.placeholder')}
              className="w-full min-h-[46px] pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[46px] px-6 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap"
          >
            {t('nav.search')}
          </button>
        </form>

        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{t('search.recent')}</span>
            </span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleSelectQuick(term)}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-[#EA580C] hover:text-[#EA580C] transition-colors"
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClearRecent}
              aria-label="Clear recent searches"
              className="min-h-[34px] px-2 text-xs font-medium text-slate-500 hover:text-slate-700 inline-flex items-center gap-1 ml-1 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('common.clear')}</span>
            </button>
          </div>
        )}
      </div>

      <FeedbackBanner type="error" message={error} />

      {/* Category Filter Tabs */}
      {activeQuery && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'all' as const, label: t('search.allResults') },
            { id: 'users' as const, label: `People (${results?.users?.length ?? 0})` },
            { id: 'matches' as const, label: `Matches (${results?.matches.length ?? 0})` },
            { id: 'tournaments' as const, label: `${t('nav.tournaments')} (${results?.tournaments.length ?? 0})` },
            { id: 'teams' as const, label: `${t('nav.teams')} (${results?.teams.length ?? 0})` },
            { id: 'players' as const, label: `${t('nav.players')} (${results?.players.length ?? 0})` },
            { id: 'academies' as const, label: `${t('nav.academies')} (${results?.academies?.length ?? 0})` },
            { id: 'posts' as const, label: `${t('nav.updates')} (${results?.posts?.length ?? 0})` },
            { id: 'venues' as const, label: `Venues (${results?.venues.length ?? 0})` },
            { id: 'organizers' as const, label: `Organizers (${results?.organizers.length ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {!activeQuery ? (
        <EmptyState
          variant="matches"
          icon={<SearchIcon className="w-6 h-6" />}
          title={t('search.emptyTitle')}
          description={t('search.emptyDesc')}
        />
      ) : loading ? (
        <ListSkeleton count={5} />
      ) : !isOnline && !results ? (
        <OfflineState onRetry={() => void refreshSearch()} />
      ) : error && !results ? (
        <ErrorState message={error} onRetry={() => void refreshSearch()} />
      ) : results && totalCount === 0 ? (
        <EmptyState
          variant="matches"
          icon={<SearchIcon className="w-6 h-6" />}
          title={`No results for "${activeQuery}"`}
          description="Try a shorter keyword, team name, sport, or venue city."
        />
      ) : (
        results && (
          <div className="space-y-8">
            {/* People (@username) */}
            {(results.users?.length ?? 0) > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-[#EA580C]" />
                  <span>People &amp; Athletes ({results.users!.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.users!.map((u) => {
                    const isMutual = Boolean(u.isMutual || (u.isFollowedByMe && u.followsMe));
                    const isFollowed = Boolean(u.isFollowedByMe || u.followStatus === 'ACCEPTED');
                    const isRequested = !isFollowed && u.followStatus === 'PENDING';
                    const badgeLabel = isMutual
                      ? 'Mutual'
                      : isFollowed
                        ? 'Followed'
                        : isRequested
                          ? 'Requested'
                          : u.followsMe
                            ? 'Follows you'
                            : null;
                    const badgeCls = isMutual
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : isFollowed
                        ? 'bg-slate-100 text-slate-700 border-slate-200'
                        : isRequested
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200';

                    return (
                      <Link
                        key={u.id}
                        to={u.username ? `/u/${encodeURIComponent(u.username)}` : `/users/${u.id}`}
                        className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3 hover:border-orange-300 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamAvatar
                            name={u.name}
                            logoUrl={u.avatarUrl}
                            variant="player"
                            fallbackMode="initials"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{u.name}</p>
                            {u.username && (
                              <p className="text-xs font-mono text-[#EA580C] truncate">@{u.username}</p>
                            )}
                            <p className="text-xs text-slate-500 truncate">
                              {[u.favoriteSport, u.city].filter(Boolean).join(' · ') || 'MaidanLive Member'}
                            </p>
                          </div>
                        </div>
                        {badgeLabel && (
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badgeCls}`}
                          >
                            {badgeLabel}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Matches */}
            {results.matches.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Matches ({results.matches.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {results.matches.map((m) => (
                    <StreamCard key={m.id} stream={m} to={`/live/${m.id}`} />
                  ))}
                </div>
              </section>
            )}

            {/* Tournaments */}
            {results.tournaments.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#EA580C]" />
                  <span>Tournaments ({results.tournaments.length})</span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.tournaments.map((t) => (
                    <Link
                      key={t.id}
                      to={`/tournaments/${t.id}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition-colors flex items-center gap-3"
                    >
                      <ImagePlaceholder
                        src={t.logoUrl}
                        alt={t.name}
                        variant="tournament"
                        className="w-11 h-11 rounded-lg border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-bold text-[#EA580C] uppercase">{t.sportType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{t.status}</span>
                        </div>
                        <p className="font-display font-bold text-slate-900 truncate">{t.name}</p>
                        {t.location && (
                          <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{t.location}</span>
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Teams */}
            {results.teams.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <span>Teams ({results.teams.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.teams.map((tm) => (
                    <Link
                      key={tm.id}
                      to={`/teams/${tm.id}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-emerald-400 transition-colors"
                    >
                      <TeamAvatar
                        name={tm.name}
                        logoUrl={tm.logoUrl}
                        variant="team"
                        fallbackMode="placeholder"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{tm.name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {[tm.sportType, tm.city].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Players */}
            {results.players.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-sky-600" />
                  <span>Players ({results.players.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.players.map((p) => (
                    <Link
                      key={p.id}
                      to={`/players/${p.id}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-sky-400 transition-colors"
                    >
                      <TeamAvatar
                        name={p.name}
                        logoUrl={p.avatarUrl}
                        variant="player"
                        fallbackMode="initials"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{p.name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {[p.sportType, p.role].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Venues */}
            {results.venues.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-amber-600" />
                  <span>Venues &amp; Grounds ({results.venues.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.venues.map((v) => (
                    <div
                      key={v.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 space-y-1"
                    >
                      <p className="font-semibold text-slate-900">{v.name}</p>
                      <p className="text-xs text-slate-500">
                        {[v.address, v.city, v.state].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Organizers */}
            {results.organizers.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-slate-700" />
                  <span>Organizers ({results.organizers.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.organizers.map((org) => (
                    <Link
                      key={org.name}
                      to={
                        org.latestTournamentId
                          ? `/tournaments/${org.latestTournamentId}`
                          : '/tournaments'
                      }
                      className="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-300 transition-colors space-y-1"
                    >
                      <p className="font-semibold text-slate-900">{org.name}</p>
                      <p className="text-xs text-slate-500">
                        {org.tournamentCount} tournament{org.tournamentCount === 1 ? '' : 's'}
                        {org.sports.length > 0 ? ` · ${org.sports.join(', ')}` : ''}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {/* Academies */}
            {(results.academies?.length ?? 0) > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-sky-600" />
                  <span>Academies ({results.academies!.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.academies!.map((ac) => (
                    <Link
                      key={ac.id}
                      to={`/academies/${ac.id}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-sky-300 transition-colors"
                    >
                      <TeamAvatar name={ac.name} logoUrl={ac.logoUrl} />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{ac.name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {[ac.city, ac.state, ac.admissionOpen ? 'Admissions Open' : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Community Posts */}
            {(results.posts?.length ?? 0) > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#EA580C]" />
                  <span>Updates ({results.posts!.length})</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.posts!.map((p) => (
                    <Link
                      key={p.id}
                      to={`/updates/${p.id}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition-colors space-y-1.5"
                    >
                      <p className="text-[11px] font-bold uppercase text-[#EA580C]">
                        {p.sportType || p.category}
                      </p>
                      <p className="text-sm text-slate-800 line-clamp-3">{p.caption || 'Sports Update'}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      )}
    </div>
  );
}
