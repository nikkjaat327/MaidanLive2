import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { academyService } from '../../services/academies/academyService.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';

export function useAcademiesListQuery(params?: {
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
}) {
  return useQuery({
    queryKey: queryKeys.academiesList(params),
    queryFn: () => academyService.listPublicAcademies(params),
    staleTime: CACHE_POLICIES.academies.staleTime,
    gcTime: CACHE_POLICIES.academies.gcTime,
    placeholderData: keepPreviousData,
  });
}

export function useAcademyDetailQuery(id?: string, scope = 'pub') {
  return useQuery({
    queryKey: queryKeys.academyDetail(id || '', scope),
    queryFn: () => academyService.getAcademyDetail(id!),
    enabled: Boolean(id),
    staleTime: CACHE_POLICIES.academies.staleTime,
    gcTime: CACHE_POLICIES.academies.gcTime,
  });
}

export function useAcademyBookmarksQuery(userId?: string | null) {
  return useQuery({
    queryKey: queryKeys.academyBookmarks(userId || ''),
    queryFn: () => academyService.getMyBookmarks(),
    enabled: Boolean(userId),
    staleTime: CACHE_POLICIES.academies.staleTime,
    gcTime: CACHE_POLICIES.academies.gcTime,
  });
}

export function useToggleAcademyBookmarkMutation(userId?: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (academyId: string) => academyService.toggleBookmark(academyId),
    onMutate: async (academyId) => {
      if (!userId) return {};
      const key = queryKeys.academyBookmarks(userId);
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key);
      if (Array.isArray(prev)) {
        const next = prev.includes(academyId)
          ? prev.filter((id) => id !== academyId)
          : [...prev, academyId];
        qc.setQueryData(key, next);
      }
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (userId && ctx?.prev) {
        qc.setQueryData(queryKeys.academyBookmarks(userId), ctx.prev);
      }
    },
    onSuccess: (res, academyId) => {
      if (userId) {
        const key = queryKeys.academyBookmarks(userId);
        qc.setQueryData<string[]>(key, (prev) => {
          const list = Array.isArray(prev) ? prev : [];
          return res.bookmarked
            ? list.includes(academyId)
              ? list
              : [...list, academyId]
            : list.filter((id) => id !== academyId);
        });
      }
    },
  });
}
