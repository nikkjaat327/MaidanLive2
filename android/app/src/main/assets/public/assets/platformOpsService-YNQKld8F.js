import { r as __exportAll } from "./rolldown-runtime-IU03mCrw.js";
import { l as adminApi, u as customerApi, v as publicApi } from "./httpClient-DDeKIgOY.js";
import { t as dedupeEntitiesById } from "./dedupe-BJFKg7vu.js";
// src/services/platformOps/platformOpsService.ts
var platformOpsService_exports = /* @__PURE__ */ __exportAll({ platformOpsService: () => platformOpsService });
var platformOpsService = {
	async listVenues() {
		const { data } = await publicApi.get("/venues");
		return data.venues;
	},
	async createVenue(payload) {
		const { data } = await adminApi.post("/venues", payload);
		return data.venue;
	},
	async updateVenue(id, payload) {
		const { data } = await adminApi.patch(`/venues/${id}`, payload);
		return data.venue;
	},
	async deleteVenue(id) {
		await adminApi.delete(`/venues/${id}`);
	},
	async listSponsors(publishedOnly = false) {
		const { data } = await publicApi.get("/sponsors", { params: publishedOnly ? { publishedOnly: "true" } : void 0 });
		return data.sponsors;
	},
	async listPublicSponsors(params) {
		const { data } = await publicApi.get("/v1/sponsors/public", { params });
		if (!Array.isArray(data?.sponsors)) throw new Error("Invalid response from server: expected a sponsors array.");
		return data.sponsors;
	},
	async trackSponsorImpression(id) {
		await publicApi.post(`/v1/sponsors/${id}/impression`).catch(() => {});
	},
	async trackSponsorClick(id) {
		await publicApi.post(`/v1/sponsors/${id}/click`).catch(() => {});
	},
	async createSponsor(payload) {
		const { data } = await adminApi.post("/sponsors", payload);
		return data.sponsor;
	},
	async updateSponsor(id, payload) {
		const { data } = await adminApi.patch(`/sponsors/${id}`, payload);
		return data.sponsor;
	},
	async deleteSponsor(id) {
		await adminApi.delete(`/sponsors/${id}`);
	},
	async listLiveSponsorOverlays(streamId) {
		const { data } = await publicApi.get(`/live/${streamId}/sponsors`);
		return data.overlays;
	},
	async listAdminSponsorOverlays() {
		const { data } = await adminApi.get("/admin/sponsor-overlays");
		return data.overlays;
	},
	async createSponsorOverlay(payload) {
		const { data } = await adminApi.post("/admin/sponsor-overlays", payload);
		return data.overlay;
	},
	async updateSponsorOverlay(id, payload) {
		const { data } = await adminApi.patch(`/admin/sponsor-overlays/${id}`, payload);
		return data.overlay;
	},
	async deleteSponsorOverlay(id) {
		await adminApi.delete(`/admin/sponsor-overlays/${id}`);
	},
	async listNotifications(portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).get("/notifications");
		return data;
	},
	async markNotificationRead(id, portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).patch(`/notifications/${id}/read`);
		return data || {};
	},
	async markAllNotificationsRead(portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).post("/notifications/read-all");
		return data || {};
	},
	async deleteNotification(id, portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).delete(`/notifications/${id}`);
		return data;
	},
	async updateNotificationPreferences(prefs) {
		const { data } = await customerApi.patch("/notifications/preferences", prefs);
		return data.notificationPreferences;
	},
	async submitIssueReport(streamId, payload, isSignedIn = false) {
		const { data } = await (isSignedIn ? customerApi : publicApi).post(`/live/${streamId}/reports`, payload);
		return data.report;
	},
	async listAdminReports(status) {
		const { data } = await adminApi.get("/admin/reports", { params: status ? { status } : void 0 });
		return data.reports;
	},
	async updateAdminReport(id, payload) {
		const { data } = await adminApi.patch(`/admin/reports/${id}`, payload);
		return data.report;
	},
	async trackViewerSession(payload) {
		await publicApi.post("/analytics/track", payload);
	},
	async getAdminAnalytics() {
		const { data } = await adminApi.get("/admin/analytics");
		return data;
	},
	async getMatchHealthOverview() {
		const { data } = await adminApi.get("/admin/match-health");
		return data;
	},
	async getLeaderboards(params) {
		const { data } = await publicApi.get("/leaderboards", { params });
		return data;
	},
	async listMatchPlayerStats(streamId) {
		const { data } = await publicApi.get(`/live/${streamId}/player-stats`);
		return data.stats;
	},
	async upsertMatchPlayerStat(streamId, payload) {
		const { data } = await adminApi.post(`/live/${streamId}/player-stats`, payload);
		return data.stat;
	},
	async verifyPlayer(playerId, isVerified = true) {
		const { data } = await adminApi.post(`/players/${playerId}/verify`, { isVerified });
		return data.player;
	},
	async getDiagnostics() {
		const { data } = await adminApi.get("/v1/admin/diagnostics");
		return data;
	},
	async retryMongoConnection() {
		const { data } = await adminApi.post("/v1/admin/diagnostics/retry-mongo");
		return data;
	},
	async uploadDocument(params) {
		const formData = new FormData();
		formData.append("file", params.file);
		if (params.purpose) formData.append("purpose", params.purpose);
		if (params.source) formData.append("source", params.source);
		if (params.driveFileId) formData.append("driveFileId", params.driveFileId);
		if (params.driveWebViewLink) formData.append("driveWebViewLink", params.driveWebViewLink);
		if (params.tournamentId) formData.append("tournamentId", params.tournamentId);
		if (params.registrationId) formData.append("registrationId", params.registrationId);
		const { data } = await customerApi.post("/v1/documents/upload", formData, {
			headers: { "Content-Type": "multipart/form-data" },
			onUploadProgress: (evt) => {
				if (evt.total && params.onProgress) params.onProgress(Math.min(100, Math.round(evt.loaded / evt.total * 100)));
			}
		});
		return data.file;
	},
	async fetchProtectedFileBlob(urlPath, portal = "customer") {
		const response = await (portal === "admin" ? adminApi : customerApi).get(urlPath, { responseType: "blob" });
		const blob = response.data;
		const objectUrl = URL.createObjectURL(blob);
		const headerCt = response.headers["content-type"];
		return {
			blob,
			objectUrl,
			mimeType: blob.type || (typeof headerCt === "string" ? headerCt : "application/octet-stream")
		};
	},
	async uploadPlayerPhoto(file, onProgress, portal = "customer") {
		const formData = new FormData();
		formData.append("file", file);
		const { data } = await (portal === "admin" ? adminApi : customerApi).post("/v1/players/photo", formData, {
			headers: { "Content-Type": "multipart/form-data" },
			onUploadProgress: (evt) => {
				if (evt.total && onProgress) onProgress(Math.min(100, Math.round(evt.loaded / evt.total * 100)));
			}
		});
		return data;
	},
	async registerTeamForTournament(tournamentId, payload) {
		const { data } = await customerApi.post(`/v1/tournaments/${tournamentId}/register`, payload);
		return data;
	},
	async getMyTournamentRegistration(tournamentId) {
		const { data } = await customerApi.get(`/v1/tournaments/${tournamentId}/my-registration`);
		return data.registration;
	},
	async listPublicTournamentRegistrations(tournamentId) {
		const { data } = await publicApi.get(`/v1/tournaments/${tournamentId}/registrations`);
		return dedupeEntitiesById(data.registrations || []);
	},
	async getMySavedTeamRosters() {
		const { data } = await customerApi.get("/v1/tournaments/my-team-registrations");
		return Array.isArray(data?.teams) ? data.teams : [];
	},
	async lookupPlayerByUniqueId(uniquePlayerId) {
		const { data } = await customerApi.get("/v1/tournaments/player-id-lookup", { params: { uniquePlayerId } });
		return data.player;
	},
	async listOrganizerRegistrations(tournamentId, portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).get(`/v1/tournaments/${tournamentId}/organizer-registrations`);
		return data;
	},
	async setTournamentRosterLock(tournamentId, payload, portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).patch(`/v1/tournaments/${tournamentId}/roster-lock`, payload);
		return data;
	},
	async setRegistrationRosterLock(tournamentId, regId, payload, portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).patch(`/v1/tournaments/${tournamentId}/registrations/${regId}/roster-lock`, payload);
		return data;
	},
	async replaceRegistrationPlayer(tournamentId, regId, payload, portal = "customer") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).post(`/v1/tournaments/${tournamentId}/registrations/${regId}/replace-player`, payload);
		return data;
	},
	async updateRegistration(id, payload) {
		const { data } = await customerApi.patch(`/v1/registrations/${id}`, payload);
		return data;
	},
	async withdrawRegistration(id) {
		const { data } = await customerApi.post(`/v1/registrations/${id}/withdraw`);
		return data.registration;
	},
	async submitPaymentProof(registrationId, params) {
		if (params.storedFileId && !params.file) {
			const { data } = await customerApi.post(`/v1/registrations/${registrationId}/payment-proof`, {
				storedFileId: params.storedFileId,
				referenceNote: params.referenceNote || ""
			});
			return data;
		}
		const formData = new FormData();
		if (params.file) formData.append("file", params.file);
		if (params.source) formData.append("source", params.source);
		if (params.driveFileId) formData.append("driveFileId", params.driveFileId);
		if (params.referenceNote) formData.append("referenceNote", params.referenceNote);
		const { data } = await customerApi.post(`/v1/registrations/${registrationId}/payment-proof`, formData, {
			headers: { "Content-Type": "multipart/form-data" },
			onUploadProgress: (evt) => {
				if (evt.total && params.onProgress) params.onProgress(Math.min(100, Math.round(evt.loaded / evt.total * 100)));
			}
		});
		return data;
	},
	async listAdminRegistrations(params) {
		const { data } = await adminApi.get("/v1/admin/registrations", { params });
		return data.registrations;
	},
	async reviewAdminRegistration(id, payload) {
		const { data } = await adminApi.post(`/v1/admin/registrations/${id}/review`, payload);
		return data.registration;
	},
	async listAdminPayments(params) {
		const { data } = await adminApi.get("/v1/admin/payments", { params });
		return data.payments;
	},
	async verifyAdminPayment(registrationId, payload) {
		const { data } = await adminApi.post(`/v1/admin/payments/${registrationId}/verify`, payload);
		return data;
	},
	async updateDepositRefundStatus(registrationId, payload) {
		const { data } = await adminApi.patch(`/v1/admin/payments/${registrationId}/refund`, payload);
		return data.registration;
	},
	async getOrganizerOverview() {
		const { data } = await adminApi.get("/organizer/overview");
		return data;
	},
	async listSubscriptionPlans() {
		const { data } = await publicApi.get("/subscription-plans");
		return data.plans;
	},
	async createSubscriptionPlan(payload) {
		const { data } = await adminApi.post("/admin/subscription-plans", payload);
		return data.plan;
	},
	async assignOrganizerSubscription(payload) {
		const { data } = await adminApi.post("/admin/organizer-subscriptions", payload);
		return data.subscription;
	},
	async createRevenueRecord(payload) {
		const { data } = await adminApi.post("/admin/revenue-records", payload);
		return data.record;
	},
	async getTournamentCreationConfig() {
		const { data } = await publicApi.get("/v1/tournaments/creation-config");
		return data;
	},
	async applyForTournament(payload) {
		const { data } = await customerApi.post("/v1/tournaments/apply", payload);
		return data;
	},
	async listMyTournamentApplications() {
		const { data } = await customerApi.get("/v1/tournaments/my-applications");
		return dedupeEntitiesById(data.applications || []);
	},
	async updateMyTournamentApplication(id, payload) {
		const { data } = await customerApi.patch(`/v1/tournaments/my-applications/${id}`, payload);
		return data;
	},
	async listAdminTournamentApplications(params) {
		const { data } = await adminApi.get("/v1/admin/tournament-applications", { params });
		return dedupeEntitiesById(data.applications || []);
	},
	async reviewTournamentApplication(id, payload) {
		const { data } = await adminApi.post(`/v1/admin/tournament-applications/${id}/review`, payload);
		return data;
	},
	async updateTournamentApplicationRefund(id, payload) {
		const { data } = await adminApi.patch(`/v1/admin/tournament-applications/${id}/refund`, payload);
		return data;
	},
	async submitPostApprovalTournamentEdit(id, payload) {
		const { data } = await customerApi.post(`/v1/tournaments/my-applications/${id}/post-approval-edit`, payload);
		return data;
	},
	async reviewPostApprovalTournamentEdit(id, payload) {
		const { data } = await adminApi.post(`/v1/admin/tournament-applications/${id}/review-post-approval-edit`, payload);
		return data;
	},
	async getAdminPendingCounts() {
		const { data } = await adminApi.get("/admin/pending-counts");
		return data.counts;
	},
	async getSplashConfig() {
		const { data } = await publicApi.get("/splash-config");
		return data;
	},
	async updateSplashConfig(payload) {
		const { data } = await adminApi.patch("/admin/splash-config", payload);
		return data;
	}
};
export { platformOpsService_exports as n, platformOpsService as t };
