import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { useViewerScope } from './useAuthScope.ts';

export function usePlayersListQuery(
  teamIdOrParams?: string | { teamId?: string; sportType?: string; search?: string },
  enabled = true
) {
  const params =
    typeof teamIdOrParams === 'string' ? { teamId: teamIdOrParams } : teamIdOrParams;
  return useQuery({
    queryKey: queryKeys.playersList(params),
    queryFn: () => entityService.listPlayers(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.players.staleTime,
    gcTime: CACHE_POLICIES.players.gcTime,
  });
}

export function usePlayerDetailQuery(id?: string, enabled = true) {
  const cleanId = (id || '').trim();
  return useQuery({
    queryKey: queryKeys.playerDetail(cleanId),
    queryFn: () => entityService.getPlayerProfile(cleanId),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.players.staleTime,
    gcTime: CACHE_POLICIES.players.gcTime,
  });
}

export function useVerifiedPlayersListQuery(
  params?: {
    search?: string;
    sport?: string;
    city?: string;
    state?: string;
    availability?: string;
    verifiedOnly?: boolean;
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.verifiedPlayersList(params),
    queryFn: () => playerProfileService.listPublicVerifiedPlayers(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.players.staleTime,
    gcTime: CACHE_POLICIES.players.gcTime,
  });
}

export function useVerifiedPlayerDetailQuery(identifier?: string, enabled = true) {
  const cleanId = (identifier || '').trim();
  return useQuery({
    queryKey: queryKeys.verifiedPlayerDetail(cleanId),
    queryFn: () => playerProfileService.getPublicVerifiedPlayer(cleanId),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.players.staleTime,
    gcTime: CACHE_POLICIES.players.gcTime,
  });
}

export function useMyPlayerSummaryQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.myPlayerSummary(customerScope),
    queryFn: () => playerProfileService.getMySummary(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
}

export function useMyPlayerProfileQuery(enabled = true) {
  const { customerScope, isCustomer } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.myPlayerProfile(customerScope),
    queryFn: () => playerProfileService.getMyProfile(),
    enabled: isCustomer && enabled,
    staleTime: CACHE_POLICIES.userProfile.staleTime,
    gcTime: CACHE_POLICIES.userProfile.gcTime,
  });
}
