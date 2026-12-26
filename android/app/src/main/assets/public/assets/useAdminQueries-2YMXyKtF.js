const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/platformOpsService-YNQKld8F.js","assets/rolldown-runtime-IU03mCrw.js","assets/httpClient-DDeKIgOY.js","assets/dist-CFkD9yQB.js","assets/dedupe-BJFKg7vu.js"])))=>i.map(i=>d[i]);
import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { Mt as academyService, dt as playerProfileService } from "./index-DPk2Ckn0.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { r as __vitePreload } from "./maidanNativePlugin-DM3P7zRJ.js";
// src/hooks/queries/useAdminQueries.ts
function useAdminDashboardQuery(adminId, enabled = true) {
	const cleanId = (adminId || "").trim();
	return useQuery({
		queryKey: queryKeys.adminDashboard(cleanId),
		queryFn: () => entityService.getDashboardStats(),
		enabled: Boolean(cleanId) && enabled,
		staleTime: CACHE_POLICIES.adminDashboard.staleTime,
		gcTime: CACHE_POLICIES.adminDashboard.gcTime
	});
}
function useAdminUsersQuery(adminId, enabled = true) {
	const cleanId = (adminId || "").trim();
	return useQuery({
		queryKey: queryKeys.adminUsers(cleanId),
		queryFn: () => entityService.listUsers(),
		enabled: Boolean(cleanId) && enabled,
		staleTime: CACHE_POLICIES.adminDirectory.staleTime,
		gcTime: CACHE_POLICIES.adminDirectory.gcTime
	});
}
function useAdminAcademiesQuery(adminId, status, search, enabled = true) {
	const cleanId = (adminId || "").trim();
	const statusKey = (status || "ALL").trim();
	const searchKey = (search || "").trim();
	return useQuery({
		queryKey: queryKeys.adminAcademies(cleanId, statusKey, searchKey),
		queryFn: () => academyService.adminListAcademies({
			status: statusKey === "ALL" ? void 0 : statusKey,
			search: searchKey || void 0
		}),
		enabled: Boolean(cleanId) && enabled,
		staleTime: CACHE_POLICIES.adminDirectory.staleTime,
		gcTime: CACHE_POLICIES.adminDirectory.gcTime
	});
}
function useAdminPlayerProfilesQuery(adminId, status, search, enabled = true) {
	const cleanId = (adminId || "").trim();
	const statusKey = (status || "ALL").trim();
	const searchKey = (search || "").trim();
	return useQuery({
		queryKey: queryKeys.adminPlayerProfiles(cleanId, statusKey, searchKey),
		queryFn: () => playerProfileService.adminListPlayerProfiles({
			status: statusKey === "ALL" ? void 0 : statusKey,
			search: searchKey || void 0
		}),
		enabled: Boolean(cleanId) && enabled,
		staleTime: CACHE_POLICIES.adminDirectory.staleTime,
		gcTime: CACHE_POLICIES.adminDirectory.gcTime
	});
}
function useAdminAcademyDetailQuery(adminId, id, enabled = true) {
	const cleanAdminId = (adminId || "").trim();
	const cleanId = (id || "").trim();
	return useQuery({
		queryKey: queryKeys.adminAcademyDetail(cleanAdminId, cleanId),
		queryFn: () => academyService.adminGetAcademyDetail(cleanId),
		enabled: Boolean(cleanAdminId && cleanId) && enabled,
		staleTime: CACHE_POLICIES.adminDirectory.staleTime,
		gcTime: CACHE_POLICIES.adminDirectory.gcTime
	});
}
function useAdminPlayerProfileDetailQuery(adminId, id, enabled = true) {
	const cleanAdminId = (adminId || "").trim();
	const cleanId = (id || "").trim();
	return useQuery({
		queryKey: queryKeys.adminPlayerProfileDetail(cleanAdminId, cleanId),
		queryFn: () => playerProfileService.adminGetPlayerProfileDetail(cleanId),
		enabled: Boolean(cleanAdminId && cleanId) && enabled,
		staleTime: CACHE_POLICIES.adminDirectory.staleTime,
		gcTime: CACHE_POLICIES.adminDirectory.gcTime
	});
}
function useAdminTournamentTemplatesQuery(adminId, enabled = true) {
	const cleanAdminId = (adminId || "").trim();
	return useQuery({
		queryKey: queryKeys.adminTournamentTemplates(cleanAdminId),
		queryFn: () => entityService.listTournamentTemplates(),
		enabled: Boolean(cleanAdminId) && enabled,
		staleTime: CACHE_POLICIES.adminDirectory.staleTime,
		gcTime: CACHE_POLICIES.adminDirectory.gcTime
	});
}
function useAdminTournamentApplicationsQuery(adminId, enabled = true) {
	const cleanAdminId = (adminId || "").trim();
	return useQuery({
		queryKey: queryKeys.adminTournamentApplications(cleanAdminId),
		queryFn: () => __vitePreload(() => import("./platformOpsService-YNQKld8F.js").then((n) => n.n).then((m) => m.platformOpsService.listAdminTournamentApplications()), __vite__mapDeps([0,1,2,3,4])),
		enabled: Boolean(cleanAdminId) && enabled,
		staleTime: CACHE_POLICIES.adminDashboard.staleTime,
		gcTime: CACHE_POLICIES.adminDashboard.gcTime
	});
}
function useAdminSponsorsListQuery(adminId, enabled = true) {
	const cleanAdminId = (adminId || "").trim();
	return useQuery({
		queryKey: [
			"admin",
			"sponsors",
			cleanAdminId
		],
		queryFn: () => __vitePreload(() => import("./platformOpsService-YNQKld8F.js").then((n) => n.n).then((m) => m.platformOpsService.listSponsors(false)), __vite__mapDeps([0,1,2,3,4])),
		enabled: Boolean(cleanAdminId) && enabled,
		staleTime: CACHE_POLICIES.sponsors.staleTime,
		gcTime: CACHE_POLICIES.sponsors.gcTime
	});
}
function useAdminSponsorOverlaysQuery(adminId, enabled = true) {
	const cleanAdminId = (adminId || "").trim();
	return useQuery({
		queryKey: [
			"admin",
			"sponsorOverlays",
			cleanAdminId
		],
		queryFn: () => __vitePreload(() => import("./platformOpsService-YNQKld8F.js").then((n) => n.n).then((m) => m.platformOpsService.listAdminSponsorOverlays()), __vite__mapDeps([0,1,2,3,4])),
		enabled: Boolean(cleanAdminId) && enabled,
		staleTime: CACHE_POLICIES.sponsors.staleTime,
		gcTime: CACHE_POLICIES.sponsors.gcTime
	});
}
export { useAdminPlayerProfilesQuery as a, useAdminTournamentApplicationsQuery as c, useAdminPlayerProfileDetailQuery as i, useAdminTournamentTemplatesQuery as l, useAdminAcademyDetailQuery as n, useAdminSponsorOverlaysQuery as o, useAdminDashboardQuery as r, useAdminSponsorsListQuery as s, useAdminAcademiesQuery as t, useAdminUsersQuery as u };
