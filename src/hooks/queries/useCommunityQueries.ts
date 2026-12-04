import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { communityService } from '../../services/community/communityService.ts';
import { useViewerScope } from './useAuthScope.ts';

export function usePostsFeedInfiniteQuery(
  filters: {
    category?: string;
    sportType?: string;
    followingOnly?: boolean;
    savedOnly?: boolean;
    authorId?: string;
    entityType?: 'tournament' | 'academy' | 'team' | 'player';
    entityId?: string;
    sort?: 'recent' | 'popular';
    limit?: number;
  },
  enabled = true
) {
  const { customerScope, isCustomer } = useViewerScope();
  const limit = filters.limit ?? 15;
  return useInfiniteQuery({
    queryKey: queryKeys.postsFeed(customerScope, { ...filters, limit }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      communityService.listPosts(
        {
          ...filters,
          page: typeof pageParam === 'number' ? pageParam : 1,
          limit,
        },
        isCustomer
      ),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? (lastPage.page || 1) + 1 : undefined,
    enabled,
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
    gcTime: CACHE_POLICIES.communityFeed.gcTime,
  });
}

export function usePostDetailQuery(postId?: string, enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  const cleanId = (postId || '').trim();
  return useQuery({
    queryKey: queryKeys.postDetail(cleanId, customerScope),
    queryFn: () => communityService.getPost(cleanId, isCustomer),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
    gcTime: CACHE_POLICIES.communityFeed.gcTime,
  });
}

export function useHuddlesQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.huddles(customerScope),
    queryFn: () => communityService.listHuddles(isCustomer),
    enabled,
    staleTime: CACHE_POLICIES.huddles.staleTime,
    gcTime: CACHE_POLICIES.huddles.gcTime,
  });
}

export function useConversationsListQuery(
  tab: 'inbox' | 'groups' | 'requests' | 'archived' = 'inbox',
  search = '',
  enabled = true
) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.conversationsList(customerScope, tab, search.trim()),
    queryFn: () => communityService.listConversations(tab, search.trim()),
    enabled: isCustomer && enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.chatThreads.staleTime,
    gcTime: CACHE_POLICIES.chatThreads.gcTime,
  });
}

export function useConversationMessagesQuery(conversationId?: string, enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  const cleanId = (conversationId || '').trim();
  return useQuery({
    queryKey: queryKeys.conversationMessages(cleanId, customerScope),
    queryFn: () => communityService.getConversationMessages(cleanId),
    enabled: isCustomer && Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.chatThreads.staleTime,
    gcTime: CACHE_POLICIES.chatThreads.gcTime,
  });
}

export function useUnreadDmCountQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.unreadDmCount(customerScope),
    queryFn: () => communityService.getUnreadDmCount(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.chatThreads.staleTime,
    gcTime: CACHE_POLICIES.chatThreads.gcTime,
  });
}
