import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { u as filterOutDeletedNotifications } from "./useAuth-GOldhoGN.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
// src/hooks/queries/useUserQueries.ts
function useUserProfileQuery(identifier, enabled = true) {
	const { customerScope, isCustomer } = useViewerScope();
	const cleanId = (identifier || "").trim();
	return useQuery({
		queryKey: queryKeys.userProfile(cleanId, customerScope),
		queryFn: () => communityService.getPublicProfile(cleanId, isCustomer),
		enabled: Boolean(cleanId) && enabled,
		staleTime: CACHE_POLICIES.userProfile.staleTime,
		gcTime: CACHE_POLICIES.userProfile.gcTime
	});
}
function useFollowRequestsQuery(enabled = true) {
	const { customerScope, isCustomer } = useViewerScope();
	return useQuery({
		queryKey: queryKeys.followRequests(customerScope),
		queryFn: () => communityService.listFollowRequests(),
		enabled: isCustomer && enabled,
		staleTime: CACHE_POLICIES.userProfile.staleTime,
		gcTime: CACHE_POLICIES.userProfile.gcTime
	});
}
function useBlockedUsersQuery(enabled = true) {
	const { customerScope, isCustomer } = useViewerScope();
	return useQuery({
		queryKey: queryKeys.blockedUsers(customerScope),
		queryFn: () => communityService.listBlockedUsers(),
		enabled: isCustomer && enabled,
		staleTime: CACHE_POLICIES.userProfile.staleTime,
		gcTime: CACHE_POLICIES.userProfile.gcTime
	});
}
function useNotificationsQuery(portal = "customer", enabled = true) {
	const { customerScope, adminScope, isCustomer, isAdmin } = useViewerScope();
	const scope = portal === "admin" ? adminScope : customerScope;
	const active = portal === "admin" ? isAdmin : isCustomer;
	return useQuery({
		queryKey: queryKeys.notifications(portal, scope),
		queryFn: async () => {
			const res = await platformOpsService.listNotifications(portal);
			if (portal !== "customer") return res;
			const filtered = filterOutDeletedNotifications(res.notifications || []);
			if (filtered.length === (res.notifications?.length || 0)) return res;
			return {
				...res,
				notifications: filtered,
				unreadCount: filtered.filter((n) => !n.isRead && n.type !== "DIRECT_MESSAGE").length
			};
		},
		enabled: active && enabled,
		staleTime: CACHE_POLICIES.notifications.staleTime,
		gcTime: CACHE_POLICIES.notifications.gcTime
	});
}
export { useUserProfileQuery as i, useFollowRequestsQuery as n, useNotificationsQuery as r, useBlockedUsersQuery as t };
