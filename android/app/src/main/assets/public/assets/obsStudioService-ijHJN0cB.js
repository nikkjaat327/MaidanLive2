import { l as adminApi, v as publicApi } from "./httpClient-DDeKIgOY.js";
// src/services/obs/obsStudioService.ts
var obsStudioService = {
	async getStudio(matchId) {
		const { data } = await adminApi.get(`/obs/matches/${matchId}/studio`);
		return data;
	},
	async updateProfile(matchId, payload) {
		const { data } = await adminApi.patch(`/obs/matches/${matchId}/profile`, payload);
		return data;
	},
	async generateAgentToken(matchId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/agent-token`);
		return data;
	},
	async testConnection(matchId, candidate) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/test-connection`, candidate || {});
		return data;
	},
	async connectObs(matchId, mode) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/connect`, { mode });
		return data;
	},
	async disconnectObs(matchId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/disconnect`);
		return data;
	},
	async refreshObs(matchId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/refresh`);
		return data;
	},
	async refreshScenes(matchId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/scenes/refresh`);
		return data;
	},
	async listBridges(matchId) {
		const { data } = await adminApi.get("/obs/bridges", { params: matchId ? { matchId } : void 0 });
		return data;
	},
	async registerBridge(payload) {
		const { data } = await adminApi.post("/obs/bridges", payload);
		return data;
	},
	async updateBridge(bridgeId, payload) {
		const { data } = await adminApi.patch(`/obs/bridges/${encodeURIComponent(bridgeId)}`, payload);
		return data;
	},
	async rotateBridgeToken(bridgeId) {
		const { data } = await adminApi.post(`/obs/bridges/${encodeURIComponent(bridgeId)}/rotate-token`);
		return data;
	},
	async revokeBridge(bridgeId, reason = "") {
		const { data } = await adminApi.post(`/obs/bridges/${encodeURIComponent(bridgeId)}/revoke`, { reason });
		return data;
	},
	async reactivateBridge(bridgeId) {
		const { data } = await adminApi.post(`/obs/bridges/${encodeURIComponent(bridgeId)}/reactivate`);
		return data;
	},
	async createBridgePairingCode(payload) {
		const { data } = await adminApi.post("/obs/bridges/pairing-code", payload);
		return data;
	},
	async reconnectBridgeObs(bridgeId) {
		const { data } = await adminApi.post(`/obs/bridges/${encodeURIComponent(bridgeId)}/reconnect-obs`);
		return data;
	},
	async disconnectBridge(bridgeId) {
		const { data } = await adminApi.post(`/obs/bridges/${encodeURIComponent(bridgeId)}/disconnect`);
		return data;
	},
	async triggerBridgeSceneTransition(bridgeId, payload) {
		const { data } = await adminApi.post(`/obs/bridges/${encodeURIComponent(bridgeId)}/trigger-transition`, payload || {});
		return data;
	},
	async getBridgeInstallerStatus() {
		const { data } = await adminApi.get("/obs/bridge/installer/status");
		return data;
	},
	async probeLocalBridgeStatus() {
		try {
			const controller = new AbortController();
			const timer = window.setTimeout(() => controller.abort(), 1200);
			const res = await fetch("http://127.0.0.1:44691/status", {
				method: "GET",
				signal: controller.signal
			});
			window.clearTimeout(timer);
			if (!res.ok) return null;
			return await res.json();
		} catch {
			return null;
		}
	},
	async activateLocalBridge(code, serverUrl) {
		const controller = new AbortController();
		const timer = window.setTimeout(() => controller.abort(), 7e3);
		try {
			const res = await fetch("http://127.0.0.1:44691/activate", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					code,
					serverUrl
				}),
				signal: controller.signal
			});
			const json = await res.json().catch(() => ({}));
			if (!res.ok) return {
				ok: false,
				message: json?.message || "Failed activating local bridge."
			};
			return json;
		} catch {
			return { ok: false };
		} finally {
			window.clearTimeout(timer);
		}
	},
	async triggerLocalBridgeTransition(payload) {
		const controller = new AbortController();
		const timer = window.setTimeout(() => controller.abort(), 6e3);
		try {
			const res = await fetch("http://127.0.0.1:44691/transition", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload || {}),
				signal: controller.signal
			});
			const json = await res.json().catch(() => ({}));
			if (!res.ok) return {
				ok: false,
				message: json?.message || "Failed to trigger OBS Scene Transition."
			};
			return json;
		} catch {
			return {
				ok: false,
				message: "Local OBS Bridge is unreachable on 127.0.0.1:44691."
			};
		} finally {
			window.clearTimeout(timer);
		}
	},
	async createCamera(matchId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras`, payload);
		return data;
	},
	async scaffoldCameras(matchId, count, expiresInHours) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/scaffold`, {
			count,
			...expiresInHours ? { expiresInHours } : {}
		});
		return data;
	},
	async updateCamera(matchId, cameraId, payload) {
		const { data } = await adminApi.patch(`/obs/matches/${matchId}/cameras/${cameraId}`, payload);
		return data;
	},
	async deleteCamera(matchId, cameraId, removeFromObs = false) {
		await adminApi.delete(`/obs/matches/${matchId}/cameras/${cameraId}`, { params: removeFromObs ? { removeFromObs: "true" } : void 0 });
	},
	async rotateLarixCredentials(matchId, cameraId, syncObs = true, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/larix/rotate`, {
			syncObs,
			override
		});
		return data;
	},
	async revokeLarixCredentials(matchId, cameraId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/larix/revoke`);
		return data;
	},
	async assignCameraToObs(matchId, cameraId, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/assign-obs`, { override });
		return data;
	},
	async getMediaMTXConfig(matchId) {
		const { data } = await adminApi.get(`/obs/matches/${matchId}/mediamtx/config`);
		return data;
	},
	async controlMediaMTX(matchId, action, options) {
		const opts = typeof options === "string" ? { executablePath: options } : options || {};
		const { data } = await adminApi.post(`/obs/matches/${matchId}/mediamtx/control`, {
			action,
			...opts.executablePath ? { executablePath: opts.executablePath } : {},
			...opts.configPath ? { configPath: opts.configPath } : {},
			...opts.limit ? { limit: opts.limit } : {}
		});
		return data;
	},
	async reorderCameras(matchId, orderedIds) {
		await adminApi.patch(`/obs/matches/${matchId}/cameras/reorder`, { orderedIds });
	},
	async rotateCameraToken(matchId, cameraId, expiresInHours = 12) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/rotate-token`, { expiresInHours });
		return data;
	},
	async disconnectCamera(matchId, cameraId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/disconnect`);
		return data;
	},
	async reconnectCamera(matchId, cameraId, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/reconnect`, { override });
		return data;
	},
	async setCameraAudioMute(matchId, cameraId, muted, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/audio`, {
			muted,
			override
		});
		return data;
	},
	async executeObsAction(matchId, action, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/obs-action`, {
			action,
			override
		});
		return data;
	},
	async manageSession(matchId, mode) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/session`, { mode });
		return data;
	},
	async getBroadcasterDashboard() {
		const { data } = await adminApi.get("/obs/broadcaster/dashboard");
		return data;
	},
	async listBroadcasters() {
		const { data } = await adminApi.get("/obs/broadcasters");
		return data;
	},
	async assignBroadcaster(payload) {
		const { data } = await adminApi.post("/obs/broadcasters/assign", payload);
		return data;
	},
	async updateBroadcasterAssignment(id, payload) {
		const { data } = await adminApi.patch(`/obs/broadcasters/assignments/${id}`, payload);
		return data;
	},
	async testCamera(matchId, cameraId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/test`);
		return data;
	},
	async switchCamera(matchId, cameraId, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/switch`, { override });
		return data;
	},
	async disconnectAllCameras(matchId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/disconnect-all`);
		return data;
	},
	async refreshCameras(matchId) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/refresh`);
		return data;
	},
	async executeTransition(matchId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/transition`, payload);
		return data;
	},
	async applyLayout(matchId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/layouts/apply`, payload);
		return data;
	},
	async listObsInputs(matchId) {
		const { data } = await adminApi.get(`/obs/matches/${matchId}/obs-inputs`);
		return data;
	},
	async mapCameraSources(matchId, mappings) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/map-sources`, { mappings });
		return data;
	},
	async createScene(matchId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/scenes`, payload);
		return data;
	},
	async deleteScene(matchId, sceneId) {
		await adminApi.delete(`/obs/matches/${matchId}/scenes/${sceneId}`);
	},
	async switchScene(matchId, sceneName, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/scenes/switch`, {
			sceneName,
			override
		});
		return data;
	},
	async triggerSceneTransition(matchId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/scenes/trigger-transition`, payload || {});
		return data;
	},
	async setStudioMode(matchId, studioModeEnabled, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/studio-mode`, {
			studioModeEnabled,
			override
		});
		return data;
	},
	async setPreviewScene(matchId, sceneName, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/scenes/preview`, {
			sceneName,
			override
		});
		return data;
	},
	async setPrimaryAudioInput(matchId, inputName, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/audio/primary-input`, {
			inputName,
			override
		});
		return data;
	},
	async setObsInputMute(matchId, inputName, muted, override = false) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/audio/mute`, {
			inputName,
			muted,
			override
		});
		return data;
	},
	async getSceneItems(matchId, sceneName = "") {
		const { data } = await adminApi.get(`/obs/matches/${matchId}/scene-items`, { params: sceneName ? { sceneName } : void 0 });
		return data;
	},
	async toggleSceneItem(matchId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/scene-items/toggle`, payload);
		return data;
	},
	async getSceneTransforms(matchId, sceneName = "") {
		const { data } = await adminApi.get(`/obs/matches/${matchId}/scene-transforms`, { params: sceneName ? { sceneName } : void 0 });
		return data;
	},
	async updateCameraTransform(matchId, cameraId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/cameras/${cameraId}/transform`, payload);
		return data;
	},
	async updateYouTubeOutput(matchId, payload) {
		const { data } = await adminApi.patch(`/obs/matches/${matchId}/youtube`, payload);
		return data;
	},
	async setAdminOverride(matchId, locked, reason = "") {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/override`, {
			locked,
			reason
		});
		return data;
	},
	async capturePreview(matchId, sourceName, fallbackSourceNames = []) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/preview`, {
			sourceName,
			...fallbackSourceNames.length > 0 ? { fallbackSourceNames } : {}
		});
		return data;
	},
	async listAuditLogs(matchId, actionType = "") {
		const { data } = await adminApi.get(`/obs/matches/${matchId}/audit-logs`, { params: actionType ? { actionType } : void 0 });
		return data;
	},
	async getCameraCompanionConfig(cameraDocId, token) {
		const { data } = await publicApi.get(`/obs/camera-connect/${cameraDocId}`, { params: { token } });
		return data;
	},
	async sendCameraHeartbeat(cameraDocId, token, payload) {
		const { data } = await publicApi.post(`/obs/camera-connect/${cameraDocId}/heartbeat`, {
			token,
			...payload
		});
		return data;
	},
	async getActiveOverlayTarget(bridgeId) {
		const { data } = await publicApi.get("/obs/overlay/active-target", { params: bridgeId ? { bridgeId } : void 0 });
		return data;
	},
	async switchObsMatchBroadcast(matchId, payload) {
		const { data } = await adminApi.post(`/obs/matches/${matchId}/switch-obs-broadcast`, payload);
		return data;
	}
};
export { obsStudioService as t };
