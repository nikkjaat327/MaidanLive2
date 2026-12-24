import { useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { communityService } from '../../services/community/communityService.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { filterOutDeletedNotifications } from '../../utils/deletedNotifications.ts';
import { useViewerScope } from './useAuthScope.ts';

export function useUserProfileQuery(identifier?: string, enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  const cleanId = (identifier || '').trim();
  return useQuery({
    queryKey: queryKeys.userProfile(cleanId, customerScope),
    queryFn: () => communityService.getPublicProfile(cleanId, isCustomer),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
}

export function useFollowRequestsQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.followRequests(customerScope),
    queryFn: () => communityService.listFollowRequests(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
}

export function useBlockedUsersQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.blockedUsers(customerScope),
    queryFn: () => communityService.listBlockedUsers(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
}

export function useNotificationsQuery(portal: 'customer' | 'admin' = 'customer', enabled = true) {
  const { customerScope, adminScope, isCustomer, isAdmin } = useViewerScope();
  const scope = portal === 'admin' ? adminScope : customerScope;
  const active = portal === 'admin' ? isAdmin : isCustomer;
  return useQuery({
    queryKey: queryKeys.notifications(portal, scope),
    queryFn: async () => {
      const res = await platformOpsService.listNotifications(portal);
      if (portal !== 'customer') return res;
      const filtered = filterOutDeletedNotifications(res.notifications || []);
      if (filtered.length === (res.notifications?.length || 0)) return res;
      return {
        ...res,
        notifications: filtered,
        unreadCount: filtered.filter((n) => !n.isRead && n.type !== 'DIRECT_MESSAGE').length,
      };
    },
    enabled: active && enabled,
    staleTime: CACHE_POLICIES.notifications.staleTime,
    gcTime: CACHE_POLICIES.notifications.gcTime,
  });
}
