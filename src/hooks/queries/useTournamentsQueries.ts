import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { useViewerScope } from './useAuthScope.ts';

export function useTournamentsListQuery(
  params?: {
    sportType?: string;
    status?: string;
    search?: string;
    publishedOnly?: boolean;
    adminView?: boolean;
  },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.tournamentsList(params),
    queryFn: () => entityService.listTournaments(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.tournaments.staleTime,
    gcTime: CACHE_POLICIES.tournaments.gcTime,
  });
}

export function useTournamentDetailQuery(id?: string, enabled = true) {
  const { scope } = useViewerScope();
  const cleanId = (id || '').trim();
  return useQuery({
    queryKey: queryKeys.tournamentDetail(cleanId, scope),
    queryFn: () => entityService.getTournamentDetail(cleanId),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.tournaments.staleTime,
    gcTime: CACHE_POLICIES.tournaments.gcTime,
  });
}
