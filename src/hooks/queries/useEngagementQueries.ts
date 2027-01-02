import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import type { SponsorPlacement } from '../../types/index.ts';
import { useViewerScope } from './useAuthScope.ts';

export function useAcademiesListQuery(
  params?: {
    search?: string;
    sport?: string;
    city?: string;
    state?: string;
    hostel?: boolean;
    admissionOpen?: boolean;
    genderBatch?: string;
    ageGroup?: string;
    level?: string;
    maxFee?: number;
    facilities?: string[];
    sort?: 'recent' | 'alpha' | 'location';
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.academiesList(params),
    queryFn: () => academyService.listPublicAcademies(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.academies.staleTime,
    gcTime: CACHE_POLICIES.academies.gcTime,
  });
}

export function useAcademyDetailQuery(id?: string, enabled = true) {
  const { scope } = useViewerScope();
  const cleanId = (id || '').trim();
  return useQuery({
    queryKey: queryKeys.academyDetail(cleanId, scope),
    queryFn: () => academyService.getAcademyDetail(cleanId),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.academies.staleTime,
    gcTime: CACHE_POLICIES.academies.gcTime,
  });
}

export function useMyAcademySummaryQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.myAcademySummary(customerScope),
    queryFn: () => academyService.getMySummary(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
}

export function useMyAcademiesQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.myAcademies(customerScope),
    queryFn: () => academyService.getMyAcademies(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.academies.staleTime,
    gcTime: CACHE_POLICIES.academies.gcTime,
  });
}

export function useAcademyBookmarksQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.academyBookmarks(customerScope),
    queryFn: () => academyService.getMyBookmarks(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.academies.staleTime,
    gcTime: CACHE_POLICIES.academies.gcTime,
  });
}

export function useMyEnquiriesQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.myEnquiries(customerScope),
    queryFn: () => academyService.listMyEnquiries(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.chatThreads.staleTime,
    gcTime: CACHE_POLICIES.chatThreads.gcTime,
  });
}

export function useLeaderboardsQuery(
  params?: { sportType?: string; tournamentId?: string },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.leaderboards(params),
    queryFn: () => platformOpsService.getLeaderboards(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.leaderboards.staleTime,
    gcTime: CACHE_POLICIES.leaderboards.gcTime,
  });
}

export function useSponsorsQuery(
  params?: { placement?: SponsorPlacement; tournamentId?: string; liveStreamId?: string },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.sponsors(params),
    queryFn: () => platformOpsService.listPublicSponsors(params),
    enabled,
    staleTime: CACHE_POLICIES.sponsors.staleTime,
    gcTime: CACHE_POLICIES.sponsors.gcTime,
  });
}

export function useVenuesListQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.venues(),
    queryFn: () => platformOpsService.listVenues(),
    enabled,
    staleTime: CACHE_POLICIES.venues.staleTime,
    gcTime: CACHE_POLICIES.venues.gcTime,
  });
}

export function useFollowingFeedQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.followingFeed(customerScope),
    queryFn: () => engagementService.getFollowingFeed(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.following.staleTime,
    gcTime: CACHE_POLICIES.following.gcTime,
  });
}

export function useGlobalSearchQuery(q: string, type = 'all', enabled = true) {
  const { scope } = useViewerScope();
  const cleanQ = q.trim();
  return useQuery({
    queryKey: queryKeys.search(cleanQ, type, scope),
    queryFn: ({ signal }) => entityService.globalSearch(cleanQ, type, signal),
    enabled: cleanQ.length >= 2 && enabled,
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey?.[3] === scope ? previousData : undefined,
    staleTime: CACHE_POLICIES.search.staleTime,
    gcTime: CACHE_POLICIES.search.gcTime,
  });
}
