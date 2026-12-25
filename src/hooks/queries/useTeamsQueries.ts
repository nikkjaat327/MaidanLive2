import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { communityService } from '../../services/community/communityService.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { useViewerScope } from './useAuthScope.ts';

export function useTeamsListQuery(
  params?: {
    sportType?: string;
    tournamentId?: string;
    search?: string;
    includeUnderReview?: boolean;
  },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.teamsList(params),
    queryFn: () => entityService.listTeams(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.teams.staleTime,
    gcTime: CACHE_POLICIES.teams.gcTime,
  });
}

export function useTeamDetailQuery(id?: string, enabled = true) {
  const { scope } = useViewerScope();
  const cleanId = (id || '').trim();
  return useQuery({
    queryKey: queryKeys.teamDetail(cleanId, scope),
    queryFn: () => entityService.getTeamProfile(cleanId),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.teams.staleTime,
    gcTime: CACHE_POLICIES.teams.gcTime,
  });
}

export function useMyTeamsQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.myTeams(customerScope),
    queryFn: () => communityService.getMyTeams(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.teams.staleTime,
    gcTime: CACHE_POLICIES.teams.gcTime,
  });
}
