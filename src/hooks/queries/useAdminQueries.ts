import { useQuery } from '@tanstack/react-query';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { playerProfileService } from '../../services/players/playerProfileService.ts';

export function useAdminDashboardQuery(adminId?: string, enabled = true) {
  const cleanId = (adminId || '').trim();
  return useQuery({
    queryKey: queryKeys.adminDashboard(cleanId),
    queryFn: () => entityService.getDashboardStats(),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.adminDashboard.staleTime,
    gcTime: CACHE_POLICIES.adminDashboard.gcTime,
  });
}

export function useAdminUsersQuery(adminId?: string, enabled = true) {
  const cleanId = (adminId || '').trim();
  return useQuery({
    queryKey: queryKeys.adminUsers(cleanId),
    queryFn: () => entityService.listUsers(),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.adminDirectory.staleTime,
    gcTime: CACHE_POLICIES.adminDirectory.gcTime,
  });
}

export function useAdminAcademiesQuery(
  adminId?: string,
  status?: string,
  search?: string,
  enabled = true
) {
  const cleanId = (adminId || '').trim();
  const statusKey = (status || 'ALL').trim();
  const searchKey = (search || '').trim();
  return useQuery({
    queryKey: queryKeys.adminAcademies(cleanId, statusKey, searchKey),
    queryFn: () =>
      academyService.adminListAcademies({
        status: statusKey === 'ALL' ? undefined : statusKey,
        search: searchKey || undefined,
      }),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.adminDirectory.staleTime,
    gcTime: CACHE_POLICIES.adminDirectory.gcTime,
  });
}

export function useAdminPlayerProfilesQuery(
  adminId?: string,
  status?: string,
  search?: string,
  enabled = true
) {
  const cleanId = (adminId || '').trim();
  const statusKey = (status || 'ALL').trim();
  const searchKey = (search || '').trim();
  return useQuery({
    queryKey: queryKeys.adminPlayerProfiles(cleanId, statusKey, searchKey),
    queryFn: () =>
      playerProfileService.adminListPlayerProfiles({
        status: statusKey === 'ALL' ? undefined : statusKey,
        search: searchKey || undefined,
      }),
    enabled: Boolean(cleanId) && enabled,
    staleTime: CACHE_POLICIES.adminDirectory.staleTime,
    gcTime: CACHE_POLICIES.adminDirectory.gcTime,
  });
}

export function useAdminAcademyDetailQuery(adminId?: string, id?: string, enabled = true) {
  const cleanAdminId = (adminId || '').trim();
  const cleanId = (id || '').trim();
  return useQuery({
    queryKey: queryKeys.adminAcademyDetail(cleanAdminId, cleanId),
    queryFn: () => academyService.adminGetAcademyDetail(cleanId),
    enabled: Boolean(cleanAdminId && cleanId) && enabled,
    staleTime: CACHE_POLICIES.adminDirectory.staleTime,
    gcTime: CACHE_POLICIES.adminDirectory.gcTime,
  });
}

export function useAdminPlayerProfileDetailQuery(adminId?: string, id?: string, enabled = true) {
  const cleanAdminId = (adminId || '').trim();
  const cleanId = (id || '').trim();
  return useQuery({
    queryKey: queryKeys.adminPlayerProfileDetail(cleanAdminId, cleanId),
    queryFn: () => playerProfileService.adminGetPlayerProfileDetail(cleanId),
    enabled: Boolean(cleanAdminId && cleanId) && enabled,
    staleTime: CACHE_POLICIES.adminDirectory.staleTime,
    gcTime: CACHE_POLICIES.adminDirectory.gcTime,
  });
}

export function useAdminTournamentTemplatesQuery(adminId?: string, enabled = true) {
  const cleanAdminId = (adminId || '').trim();
  return useQuery({
    queryKey: queryKeys.adminTournamentTemplates(cleanAdminId),
    queryFn: () => entityService.listTournamentTemplates(),
    enabled: Boolean(cleanAdminId) && enabled,
    staleTime: CACHE_POLICIES.adminDirectory.staleTime,
    gcTime: CACHE_POLICIES.adminDirectory.gcTime,
  });
}

export function useAdminTournamentApplicationsQuery(adminId?: string, enabled = true) {
  const cleanAdminId = (adminId || '').trim();
  return useQuery({
    queryKey: queryKeys.adminTournamentApplications(cleanAdminId),
    queryFn: () =>
      import('../../services/platformOps/platformOpsService.ts').then((m) =>
        m.platformOpsService.listAdminTournamentApplications()
      ),
    enabled: Boolean(cleanAdminId) && enabled,
    staleTime: CACHE_POLICIES.adminDashboard.staleTime,
    gcTime: CACHE_POLICIES.adminDashboard.gcTime,
  });
}

export function useAdminSponsorsListQuery(adminId?: string, enabled = true) {
  const cleanAdminId = (adminId || '').trim();
  return useQuery({
    queryKey: ['admin', 'sponsors', cleanAdminId] as const,
    queryFn: () =>
      import('../../services/platformOps/platformOpsService.ts').then((m) =>
        m.platformOpsService.listSponsors(false)
      ),
    enabled: Boolean(cleanAdminId) && enabled,
    staleTime: CACHE_POLICIES.sponsors.staleTime,
    gcTime: CACHE_POLICIES.sponsors.gcTime,
  });
}

export function useAdminSponsorOverlaysQuery(adminId?: string, enabled = true) {
  const cleanAdminId = (adminId || '').trim();
  return useQuery({
    queryKey: ['admin', 'sponsorOverlays', cleanAdminId] as const,
    queryFn: () =>
      import('../../services/platformOps/platformOpsService.ts').then((m) =>
        m.platformOpsService.listAdminSponsorOverlays()
      ),
    enabled: Boolean(cleanAdminId) && enabled,
    staleTime: CACHE_POLICIES.sponsors.staleTime,
    gcTime: CACHE_POLICIES.sponsors.gcTime,
  });
}
