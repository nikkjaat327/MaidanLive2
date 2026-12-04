import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { liveStreamService } from '../../services/liveStream/liveStreamService.ts';
import { useViewerScope } from './useAuthScope.ts';

export function useStreamsListQuery(
  params?: {
    status?: string;
    gameName?: string;
    tournamentId?: string;
    search?: string;
    page?: number;
    limit?: number;
  },
  enabled = true
) {
  const { scope } = useViewerScope();
  return useQuery({
    queryKey: queryKeys.streamsList(scope, params),
    queryFn: () => liveStreamService.listStreams(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.liveStreams.staleTime,
    gcTime: CACHE_POLICIES.liveStreams.gcTime,
  });
}

export function useReplaysListQuery(all = false, gameName = '', enabled = true) {
  return useQuery({
    queryKey: queryKeys.replaysList(all, gameName),
    queryFn: () => liveStreamService.listReplays(all, gameName || undefined),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: CACHE_POLICIES.replays.staleTime,
    gcTime: CACHE_POLICIES.replays.gcTime,
  });
}

export function useMatchDetailQuery(id?: string, enabled = true) {
  const { scope } = useViewerScope();
  const cleanId = (id || '').trim();
  return useQuery({
    queryKey: queryKeys.matchDetail(cleanId, scope),
    queryFn: () => liveStreamService.getMatchDetail(cleanId),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.matchDetail.staleTime,
    gcTime: CACHE_POLICIES.matchDetail.gcTime,
  });
}
