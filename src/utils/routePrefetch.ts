import { appQueryClient } from '../cache/queryClient.ts';
import { CACHE_POLICIES, queryKeys } from '../cache/queryKeys.ts';
import { communityService } from '../services/community/communityService.ts';
import { reelService } from '../services/community/reelService.ts';
import { liveStreamService } from '../services/liveStream/liveStreamService.ts';
import { entityService } from '../services/entities/entityService.ts';
import { getLowDataModePreference } from './viewerPreferences.ts';

export interface RoutePrefetchContext {
  isCustomer?: boolean;
  customerScope?: string;
  scope?: string;
}

const prefetchedChunks = new Set<string>();
const prefetchedQueries = new Map<string, number>();

const ROUTE_LOADERS: Array<[prefix: string, loader: () => Promise<unknown>]> = [
  ['/updates', () => import('../pages/customer/UpdatesPage.tsx')],
  ['/skills', () => import('../pages/customer/ReelsPage.tsx')],
  ['/reels', () => import('../pages/customer/ReelsPage.tsx')],
  ['/messages', () => import('../pages/customer/MessagesPage.tsx')],
  ['/live', () => import('../pages/customer/LiveStreamsPage.tsx')],
  ['/tournaments', () => import('../pages/customer/TournamentsPage.tsx')],
  ['/teams', () => import('../pages/customer/TeamsPage.tsx')],
  ['/players', () => import('../pages/customer/PlayersPage.tsx')],
  ['/academies', () => import('../pages/customer/AcademyDirectoryPage.tsx')],
  ['/calendar', () => import('../pages/customer/CalendarPage.tsx')],
  ['/leaderboards', () => import('../pages/customer/LeaderboardsPage.tsx')],
  ['/replays', () => import('../pages/customer/ReplaysPage.tsx')],
  ['/search', () => import('../pages/customer/SearchPage.tsx')],
  ['/profile', () => import('../pages/customer/ProfilePage.tsx')],
  ['/following', () => import('../pages/customer/FollowingPage.tsx')],
  ['/notifications', () => import('../pages/customer/NotificationsPage.tsx')],
];

function normalizeRouteKey(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0].split('#')[0];
  if (clean === '/' || !clean) return '/';
  const matched = ROUTE_LOADERS.find(
    ([prefix]) => clean === prefix || clean.startsWith(`${prefix}/`)
  );
  return matched ? matched[0] : clean;
}

function shouldPrefetchDataOnNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (navigator.onLine === false) return false;
  if (getLowDataModePreference()) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return false;
  return true;
}

export function prefetchRouteChunks(rawPath: string, ctx?: RoutePrefetchContext): void {
  if (typeof window === 'undefined') return;
  const key = normalizeRouteKey(rawPath);

  if (!prefetchedChunks.has(key)) {
    const entry = ROUTE_LOADERS.find(([prefix]) => prefix === key);
    if (entry) {
      prefetchedChunks.add(key);
      void entry[1]().catch(() => {
        prefetchedChunks.delete(key);
      });
    }
  }

  if (!shouldPrefetchDataOnNetwork()) return;

  const isCustomer = Boolean(ctx?.isCustomer);
  const customerScope = ctx?.customerScope || 'pub';
  const scope = ctx?.scope || customerScope || 'pub';
  const now = Date.now();
  const canWarm = (tag: string, ttlMs = 15_000) => {
    const prev = prefetchedQueries.get(tag) || 0;
    if (now - prev < ttlMs) return false;
    prefetchedQueries.set(tag, now);
    return true;
  };

  if (key === '/updates') {
    if (canWarm(`updates-huddles:${customerScope}`, CACHE_POLICIES.huddles.staleTime)) {
      void appQueryClient.prefetchQuery({
        queryKey: queryKeys.huddles(customerScope),
        queryFn: () => communityService.listHuddles(isCustomer),
        staleTime: CACHE_POLICIES.huddles.staleTime,
      });
    }
    const defaultFilters = {
      category: undefined,
      sportType: undefined,
      followingOnly: false,
      savedOnly: false,
      sort: 'recent' as const,
      limit: 15,
    };
    if (canWarm(`updates-feed:${customerScope}`, CACHE_POLICIES.communityFeed.staleTime)) {
      void appQueryClient.prefetchInfiniteQuery({
        queryKey: queryKeys.postsFeed(customerScope, defaultFilters),
        initialPageParam: 1,
        queryFn: ({ pageParam }) =>
          communityService.listPosts(
            {
              ...defaultFilters,
              page: typeof pageParam === 'number' ? pageParam : 1,
            },
            isCustomer
          ),
        getNextPageParam: (lastPage) =>
          lastPage?.hasMore ? (lastPage.page || 1) + 1 : undefined,
        staleTime: CACHE_POLICIES.communityFeed.staleTime,
      });
    }
  } else if (key === '/skills' || key === '/reels') {
    const defaultFilters = { sportType: '', limit: 8 };
    if (canWarm(`skills-feed:${customerScope}`, CACHE_POLICIES.communityFeed.staleTime)) {
      void appQueryClient.prefetchInfiniteQuery({
        queryKey: queryKeys.reelsFeed(customerScope, defaultFilters),
        initialPageParam: null as string | null,
        queryFn: ({ pageParam }) =>
          reelService.listReels({ cursor: pageParam, limit: 8 }, isCustomer),
        getNextPageParam: (lastPage) => (lastPage?.hasMore ? lastPage.nextCursor : undefined),
        staleTime: CACHE_POLICIES.communityFeed.staleTime,
      });
    }
  } else if (key === '/messages' && isCustomer) {
    if (canWarm(`messages-inbox:${customerScope}`, CACHE_POLICIES.chatThreads.staleTime)) {
      void appQueryClient.prefetchQuery({
        queryKey: queryKeys.conversationsList(customerScope, 'inbox', ''),
        queryFn: () => communityService.listConversations('inbox', ''),
        staleTime: CACHE_POLICIES.chatThreads.staleTime,
      });
    }
  } else if (key === '/live') {
    if (canWarm(`live-streams:${scope}`, CACHE_POLICIES.liveStreams.staleTime)) {
      void appQueryClient.prefetchQuery({
        queryKey: queryKeys.streamsList(scope, undefined),
        queryFn: () => liveStreamService.listStreams(undefined),
        staleTime: CACHE_POLICIES.liveStreams.staleTime,
      });
    }
  } else if (key === '/tournaments') {
    if (canWarm('tournaments-list', CACHE_POLICIES.tournaments.staleTime)) {
      void appQueryClient.prefetchQuery({
        queryKey: queryKeys.tournamentsList(undefined),
        queryFn: () => entityService.listTournaments(undefined),
        staleTime: CACHE_POLICIES.tournaments.staleTime,
      });
    }
  }
}

export function scheduleIdleRoutePrefetch(ctx: RoutePrefetchContext): () => void {
  if (typeof window === 'undefined' || !shouldPrefetchDataOnNetwork()) {
    return () => {};
  }

  let cancelled = false;
  const run = () => {
    if (cancelled) return;
    const targets = ctx.isCustomer
      ? ['/updates', '/messages', '/live', '/search', '/tournaments']
      : ['/updates', '/live', '/search', '/tournaments'];

    targets.forEach((route, idx) => {
      window.setTimeout(() => {
        if (!cancelled) {
          prefetchRouteChunks(route, ctx);
        }
      }, idx * 240);
    });
  };

  const ric = (window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  }).requestIdleCallback;

  if (typeof ric === 'function') {
    const id = ric(run, { timeout: 2000 });
    return () => {
      cancelled = true;
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      cic?.(id);
    };
  }

  const timer = window.setTimeout(run, 1100);
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}
