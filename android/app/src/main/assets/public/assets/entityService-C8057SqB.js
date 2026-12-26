import { h as getViewerApi, l as adminApi, u as customerApi, v as publicApi } from "./httpClient-DDeKIgOY.js";
import { t as dedupeEntitiesById } from "./dedupe-BJFKg7vu.js";
// src/services/entities/entityService.ts
var entityService = {
	async getDashboardStats() {
		const { data } = await adminApi.get("/admin/dashboard-stats");
		return {
			stats: data.stats,
			recentActivity: data.recentActivity || [],
			recentPlayerRegistrations: data.recentPlayerRegistrations ?? data.stats?.recentPlayerRegistrations ?? []
		};
	},
	async getActivityLogs(params) {
		const { data } = await adminApi.get("/admin/activity-logs", { params });
		return data.logs;
	},
	async listTournaments(params) {
		const client = params?.adminView ? adminApi : publicApi;
		const queryParams = params?.adminView ? {
			sportType: params.sportType,
			status: params.status,
			search: params.search,
			publishedOnly: params.publishedOnly,
			includeAll: "true"
		} : params;
		const { data } = await client.get("/tournaments", { params: queryParams });
		return dedupeEntitiesById(data.tournaments || []);
	},
	async getTournamentDetail(id) {
		const { data } = await getViewerApi().get(`/tournaments/${id}`);
		return {
			...data,
			streams: dedupeEntitiesById(data.streams || []),
			teams: dedupeEntitiesById(data.teams || []),
			...Array.isArray(data.players) ? { players: dedupeEntitiesById(data.players) } : {},
			fixtures: dedupeEntitiesById(data.fixtures || [])
		};
	},
	async createTournament(payload) {
		const { data } = await adminApi.post("/tournaments", payload);
		return data.tournament;
	},
	async updateTournament(id, payload) {
		const { data } = await adminApi.patch(`/tournaments/${id}`, payload);
		return data.tournament;
	},
	async updateTournamentStatus(id, payload, portal = "admin") {
		const { data } = await (portal === "customer" ? customerApi : adminApi).patch(`/tournaments/${id}/status`, payload);
		return data.tournament;
	},
	async updateTournamentResultsAwards(id, payload) {
		const { data } = await adminApi.patch(`/tournaments/${id}/results-awards`, payload);
		return data.tournament;
	},
	async deleteTournament(id) {
		await adminApi.delete(`/tournaments/${id}`);
	},
	async listTeams(params) {
		const { data } = await (params?.includeUnderReview ? adminApi : publicApi).get("/teams", { params: {
			...params,
			...params?.recruiting ? { recruiting: "true" } : {},
			...params?.includeUnderReview ? { includeUnderReview: "true" } : {}
		} });
		return dedupeEntitiesById(data.teams || []);
	},
	async getTeamProfile(id) {
		const { data } = await getViewerApi().get(`/teams/${id}`);
		return {
			...data,
			players: dedupeEntitiesById(data.players || []),
			streams: dedupeEntitiesById(data.streams || []),
			fixtures: dedupeEntitiesById(data.fixtures || [])
		};
	},
	async createTeam(payload) {
		const { data } = await adminApi.post("/teams", payload);
		return data.team;
	},
	async updateTeam(id, payload) {
		const { data } = await adminApi.patch(`/teams/${id}`, payload);
		return data.team;
	},
	async deleteTeam(id) {
		await adminApi.delete(`/teams/${id}`);
	},
	async setTeamReviewStatus(id, status) {
		const { data } = await adminApi.patch(`/admin/teams/${id}/review-status`, { status });
		return data;
	},
	async listPlayers(teamIdOrParams) {
		const params = typeof teamIdOrParams === "string" ? { teamId: teamIdOrParams } : teamIdOrParams;
		const { data } = await publicApi.get("/players", { params });
		return dedupeEntitiesById(data.players || []);
	},
	async getPlayerProfile(id) {
		const { data } = await publicApi.get(`/players/${id}`);
		return data;
	},
	async createPlayer(payload) {
		const { data } = await adminApi.post("/players", payload);
		return data.player;
	},
	async updatePlayer(id, payload) {
		const { data } = await adminApi.patch(`/players/${id}`, payload);
		return data.player;
	},
	async deletePlayer(id) {
		await adminApi.delete(`/players/${id}`);
	},
	async listUsers() {
		const { data } = await adminApi.get("/admin/users");
		return data.users;
	},
	async createUser(payload) {
		const { data } = await adminApi.post("/admin/users", payload);
		return data.user;
	},
	async updateUser(id, payload) {
		const { data } = await adminApi.patch(`/admin/users/${id}`, payload);
		return data.user;
	},
	async deleteUser(id) {
		await adminApi.delete(`/admin/users/${id}`);
	},
	async globalSearch(q, type = "all", signal) {
		const { data } = await getViewerApi().get("/search", {
			params: {
				q,
				type
			},
			signal
		});
		return data;
	},
	async listTournamentTemplates() {
		const { data } = await adminApi.get("/tournament-templates");
		return data.templates;
	},
	async createTournamentTemplate(payload) {
		const { data } = await adminApi.post("/tournament-templates", payload);
		return data.template;
	},
	async deleteTournamentTemplate(id) {
		await adminApi.delete(`/tournament-templates/${id}`);
	}
};
export { entityService as t };
