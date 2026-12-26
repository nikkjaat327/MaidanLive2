import { l as adminApi } from "./httpClient-DDeKIgOY.js";
// src/services/obs/broadcastGraphicsService.ts
var broadcastGraphicsService = {
	async listAssets(params) {
		const { data } = await adminApi.get("/obs/graphics/assets", { params });
		return data.assets || [];
	},
	async uploadAsset(params) {
		const form = new FormData();
		form.append("file", params.file);
		if (params.name) form.append("name", params.name);
		form.append("assetType", params.assetType);
		form.append("scope", params.scope);
		if (params.matchId) form.append("matchId", params.matchId);
		if (params.tournamentId) form.append("tournamentId", params.tournamentId);
		if (params.width) form.append("width", String(params.width));
		if (params.height) form.append("height", String(params.height));
		const { data } = await adminApi.post("/obs/graphics/assets", form, { headers: { "Content-Type": "multipart/form-data" } });
		return data.asset;
	},
	async replaceAsset(assetId, file, dims) {
		const form = new FormData();
		form.append("file", file);
		if (dims?.width) form.append("width", String(dims.width));
		if (dims?.height) form.append("height", String(dims.height));
		const { data } = await adminApi.put(`/obs/graphics/assets/${assetId}/replace`, form, { headers: { "Content-Type": "multipart/form-data" } });
		return data.asset;
	},
	async deleteAsset(assetId) {
		await adminApi.delete(`/obs/graphics/assets/${assetId}`);
	},
	async listDesigns(params) {
		const { data } = await adminApi.get("/obs/graphics/designs", { params: {
			...params?.matchId ? { matchId: params.matchId } : {},
			...params?.tournamentId ? { tournamentId: params.tournamentId } : {},
			...params?.scope ? { scope: params.scope } : {},
			...params?.isTemplate !== void 0 ? { isTemplate: String(params.isTemplate) } : {},
			...params?.search ? { search: params.search } : {}
		} });
		return data.designs || [];
	},
	async saveDesign(payload) {
		const { data } = await adminApi.post("/obs/graphics/designs", payload);
		return data.design;
	},
	async updateDesign(designId, payload) {
		const { data } = await adminApi.patch(`/obs/graphics/designs/${designId}`, payload);
		return data.design;
	},
	async duplicateDesign(designId, name) {
		const { data } = await adminApi.post(`/obs/graphics/designs/${designId}/duplicate`, { name });
		return data.design;
	},
	async deleteDesign(designId) {
		await adminApi.delete(`/obs/graphics/designs/${designId}`);
	},
	async getMatchState(matchId) {
		const { data } = await adminApi.get(`/obs/graphics/matches/${matchId}/state`);
		return data.graphicsState;
	},
	async applyLive(matchId, payload) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/apply-live`, payload);
		return data.graphicsState;
	},
	async showSavedLive(matchId, designId, opts) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/designs/${designId}/show-live`, opts || {});
		return data;
	},
	async hideLive(matchId, instanceId) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/hide`, { instanceId });
		return data.graphicsState;
	},
	async clearLive(matchId) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/clear`);
		return data.graphicsState;
	},
	async pauseAnimations(matchId, paused) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/pause-animation`, { paused });
		return data.graphicsState;
	},
	async updateSettings(matchId, payload) {
		const { data } = await adminApi.put(`/obs/graphics/matches/${matchId}/settings`, payload);
		return data.graphicsState;
	},
	async updateQueue(matchId, payload) {
		const { data } = await adminApi.put(`/obs/graphics/matches/${matchId}/queue`, payload);
		return data.graphicsState;
	},
	async controlQueue(matchId, action) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/queue/control`, { action });
		return data.graphicsState;
	},
	async testEventTrigger(matchId, trigger) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/event-rules/test`, { trigger });
		return data;
	},
	async listSchedules(matchId) {
		const { data } = await adminApi.get(`/obs/graphics/matches/${matchId}/schedules`);
		return {
			schedules: data.schedules || [],
			serverNowIso: data.serverNowIso || (/* @__PURE__ */ new Date()).toISOString()
		};
	},
	async checkScheduleConflicts(matchId, payload) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/schedules/check-conflict`, payload);
		return data;
	},
	async createSchedule(matchId, payload) {
		const { data } = await adminApi.post(`/obs/graphics/matches/${matchId}/schedules`, payload);
		return data;
	},
	async updateSchedule(scheduleId, payload) {
		const { data } = await adminApi.patch(`/obs/graphics/schedules/${scheduleId}`, payload);
		return data;
	},
	async controlSchedule(scheduleId, action) {
		const { data } = await adminApi.post(`/obs/graphics/schedules/${scheduleId}/action`, { action });
		return data;
	},
	async deleteSchedule(scheduleId) {
		await adminApi.delete(`/obs/graphics/schedules/${scheduleId}`);
	}
};
export { broadcastGraphicsService as t };
