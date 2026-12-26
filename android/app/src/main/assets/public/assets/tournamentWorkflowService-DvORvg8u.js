import { l as adminApi, v as publicApi } from "./httpClient-DDeKIgOY.js";
// src/services/tournaments/tournamentWorkflowService.ts
var tournamentWorkflowService = {
	async listFixtures(tournamentId) {
		const { data } = await publicApi.get(`/tournaments/${tournamentId}/fixtures`);
		return data.fixtures;
	},
	async getStandings(tournamentId) {
		const { data } = await publicApi.get(`/tournaments/${tournamentId}/standings`);
		return data.pointsTable;
	},
	async createFixture(tournamentId, payload) {
		const { data } = await adminApi.post(`/tournaments/${tournamentId}/fixtures`, payload);
		return data.fixture;
	},
	async generateFixtures(tournamentId, payload) {
		const { data } = await adminApi.post(`/tournaments/${tournamentId}/fixtures/generate`, payload || {});
		return data.fixtures;
	},
	async updateFixture(fixtureId, payload) {
		const { data } = await adminApi.patch(`/fixtures/${fixtureId}`, payload);
		return data.fixture;
	},
	async deleteFixture(fixtureId) {
		await adminApi.delete(`/fixtures/${fixtureId}`);
	},
	async linkStream(fixtureId, payload) {
		const { data } = await adminApi.post(`/fixtures/${fixtureId}/link-stream`, payload);
		return data;
	}
};
export { tournamentWorkflowService as t };
