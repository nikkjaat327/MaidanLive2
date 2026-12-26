import { h as getViewerApi, l as adminApi, v as publicApi } from "./httpClient-DDeKIgOY.js";
// src/services/liveStream/liveStreamService.ts
var liveStreamService = {
	async listStreams(params) {
		const { data } = await getViewerApi().get("/live", { params });
		if (!Array.isArray(data?.streams)) throw new Error("Invalid response from server: expected a streams array.");
		return data.streams;
	},
	async listActiveStreams() {
		const { data } = await getViewerApi().get("/live/active");
		return data.streams;
	},
	async listStreamHistory() {
		const { data } = await getViewerApi().get("/live/history");
		return data.streams;
	},
	async listReplays(all = false, gameName) {
		const { data } = await getViewerApi().get("/live/replays", { params: {
			...all ? { all: "true" } : {},
			...gameName ? { gameName } : {}
		} });
		if (!Array.isArray(data?.replays)) throw new Error("Invalid response from server: expected a replays array.");
		return data.replays;
	},
	async getStreamById(id) {
		const { data } = await getViewerApi().get(`/live/${id}`);
		return data.stream;
	},
	async getMatchDetail(id) {
		const { data } = await getViewerApi().get(`/live/${id}/detail`);
		return data;
	},
	async verifyYouTubeVideo(youtubeInput) {
		const { data } = await adminApi.post("/live/verify-youtube", { youtubeInput });
		return data;
	},
	async createStream(payload) {
		const { data } = await adminApi.post("/live", payload);
		return data.stream;
	},
	async initializeMatch(payload) {
		const { data } = await adminApi.post("/live/initialize", payload);
		return data;
	},
	async connectYouTube(id, payload) {
		const { data } = await adminApi.patch(`/live/${id}/youtube`, payload);
		return data;
	},
	async activateBroadcast(id, payload) {
		const { data } = await adminApi.post(`/live/${id}/activate`, payload || {});
		return data;
	},
	async updateStream(id, payload) {
		const { data } = await adminApi.patch(`/live/${id}`, payload);
		return data.stream;
	},
	async endStream(id) {
		const { data } = await adminApi.patch(`/live/${id}/end`);
		return data;
	},
	async deleteStream(id) {
		const { data } = await adminApi.delete(`/live/${id}`);
		return data;
	},
	async updateReplay(id, payload) {
		const { data } = await adminApi.patch(`/live/${id}/replay`, payload);
		return data.stream;
	},
	async getAdminStreamConfig(id) {
		const { data } = await adminApi.get(`/live/${id}/stream-config`);
		return data;
	},
	async verifyStreamHealth(id, provider) {
		const { data } = await adminApi.post(`/live/${id}/verify-health`, { provider });
		return data;
	},
	async switchProvider(id, payload) {
		const { data } = await adminApi.post(`/live/${id}/switch-provider`, payload);
		return data;
	},
	async getOverlayData(id) {
		const { data } = await publicApi.get(`/live/${id}/overlay`, {
			params: { _t: Date.now() },
			headers: {
				"Cache-Control": "no-cache, no-store",
				Pragma: "no-cache"
			}
		});
		return data;
	},
	async updateOverlayConfig(id, overlayConfig) {
		const { data } = await adminApi.patch(`/live/${id}/overlay`, { overlayConfig });
		return data;
	},
	async triggerEventAnimation(id, payload) {
		const { data } = await adminApi.post(`/live/${id}/overlay/trigger-event-animation`, payload);
		return data;
	}
};
export { liveStreamService as t };
