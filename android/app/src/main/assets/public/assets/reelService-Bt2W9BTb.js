import { _ as performSingleFlightRefresh, f as ensureFreshPortalToken, o as CUSTOMER_REFRESH_KEY, s as CUSTOMER_TOKEN_KEY, u as customerApi, v as publicApi, w as resolveApiUrl } from "./httpClient-DDeKIgOY.js";
// src/services/community/reelService.ts
function authClientOrPublic(isLoggedIn) {
	return isLoggedIn ? customerApi : publicApi;
}
function resolveAbsoluteApiUrl(urlOrPath) {
	if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
	return resolveApiUrl(urlOrPath);
}
async function uploadVideoWithProgress(file, signaturePayload, options = {}) {
	const isCloudinary = signaturePayload.mode === "cloudinary_direct";
	const targetUrl = isCloudinary ? signaturePayload.uploadUrl : resolveAbsoluteApiUrl(signaturePayload.uploadUrl);
	const initialToken = !isCloudinary ? await ensureFreshPortalToken("customer") || void 0 : void 0;
	const sendAttempt = (authToken) => new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		const onAbort = () => {
			try {
				xhr.abort();
			} catch {}
			reject(new DOMException("Upload cancelled", "AbortError"));
		};
		if (options.signal) {
			if (options.signal.aborted) {
				onAbort();
				return;
			}
			options.signal.addEventListener("abort", onAbort, { once: true });
		}
		xhr.open("POST", targetUrl, true);
		xhr.timeout = 18e4;
		if (!isCloudinary && authToken) xhr.setRequestHeader("Authorization", `Bearer ${authToken}`);
		xhr.upload.onprogress = (ev) => {
			if (ev.lengthComputable && ev.total > 0) {
				const pct = Math.min(99, Math.max(1, Math.round(ev.loaded / ev.total * 100)));
				options.onProgress?.(pct);
			}
		};
		xhr.onload = () => {
			options.signal?.removeEventListener("abort", onAbort);
			let parsed = {};
			try {
				parsed = JSON.parse(xhr.responseText || "{}");
			} catch {
				parsed = {};
			}
			resolve({
				status: xhr.status,
				parsed
			});
		};
		xhr.onerror = () => {
			options.signal?.removeEventListener("abort", onAbort);
			reject(/* @__PURE__ */ new Error("Network error while uploading video. Please try again."));
		};
		xhr.ontimeout = () => {
			options.signal?.removeEventListener("abort", onAbort);
			reject(/* @__PURE__ */ new Error("Video upload timed out. Please check your connection and try again."));
		};
		const form = new FormData();
		if (isCloudinary) {
			form.append("file", file);
			form.append("api_key", String(signaturePayload.apiKey || ""));
			form.append("timestamp", String(signaturePayload.timestamp || ""));
			form.append("signature", String(signaturePayload.signature || ""));
			form.append("folder", String(signaturePayload.folder || "maidanlive/reels"));
			form.append("public_id", String(signaturePayload.publicId || ""));
		} else {
			form.append("file", file, file.name || "skill-video.mp4");
			if (options.thumbnailBlob) form.append("thumbnail", options.thumbnailBlob, "reel-thumb.jpg");
			if (typeof options.durationSeconds === "number" && options.durationSeconds > 0) form.append("durationSeconds", String(options.durationSeconds));
			if (typeof options.coverTimestampSeconds === "number" && options.coverTimestampSeconds >= 0) form.append("coverTimestampSeconds", String(options.coverTimestampSeconds));
			if (typeof options.width === "number" && options.width > 0) form.append("width", String(options.width));
			if (typeof options.height === "number" && options.height > 0) form.append("height", String(options.height));
		}
		xhr.send(form);
	});
	let { status, parsed } = await sendAttempt(initialToken);
	if (!isCloudinary && status === 401) {
		const refreshed = await performSingleFlightRefresh(CUSTOMER_TOKEN_KEY, CUSTOMER_REFRESH_KEY, "customer", { force: true });
		if (refreshed?.token) {
			const retryRes = await sendAttempt(refreshed.token);
			status = retryRes.status;
			parsed = retryRes.parsed;
		}
	}
	if (status < 200 || status >= 300) {
		const msg = parsed?.error?.message || parsed?.message || `Video upload failed (${status}).`;
		throw new Error(msg);
	}
	options.onProgress?.(100);
	if (isCloudinary) return {
		storageProvider: "cloudinary",
		rawUrl: String(parsed.secure_url || parsed.url || ""),
		publicId: String(parsed.public_id || signaturePayload.publicId || ""),
		mimeType: file.type || "video/mp4",
		bytes: typeof parsed.bytes === "number" ? parsed.bytes : file.size,
		durationSeconds: typeof parsed.duration === "number" ? parsed.duration : options.durationSeconds ?? null,
		width: typeof parsed.width === "number" ? parsed.width : options.width ?? null,
		height: typeof parsed.height === "number" ? parsed.height : options.height ?? null
	};
	return {
		storageProvider: parsed.storageProvider === "cloudinary" ? "cloudinary" : "local",
		rawUrl: String(parsed.rawUrl || parsed.playbackUrl || ""),
		playbackUrl: String(parsed.playbackUrl || ""),
		dataSaverUrl: String(parsed.dataSaverUrl || ""),
		thumbnailUrl: String(parsed.thumbnailUrl || ""),
		publicId: String(parsed.publicId || signaturePayload.publicId || ""),
		mimeType: String(parsed.mimeType || file.type || "video/mp4"),
		bytes: typeof parsed.bytes === "number" ? parsed.bytes : file.size,
		durationSeconds: typeof parsed.durationSeconds === "number" ? parsed.durationSeconds : options.durationSeconds ?? null,
		width: typeof parsed.width === "number" ? parsed.width : options.width ?? null,
		height: typeof parsed.height === "number" ? parsed.height : options.height ?? null
	};
}
var reelService = {
	async getConfig(isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get("/reels/config");
		return data;
	},
	async requestUploadSignature(payload) {
		const { data } = await customerApi.post("/reels/upload-signature", payload);
		return data;
	},
	async createReel(payload) {
		const { data } = await customerApi.post("/reels", payload);
		return data.reel;
	},
	async listReels(params = {}, isLoggedIn = false) {
		const client = authClientOrPublic(isLoggedIn);
		const cleanParams = {};
		if (params.cursor) cleanParams.cursor = params.cursor;
		if (params.limit) cleanParams.limit = params.limit;
		if (params.sportType && params.sportType !== "ALL") cleanParams.sportType = params.sportType;
		if (params.skillTag && params.skillTag !== "ALL") cleanParams.skillTag = params.skillTag;
		if (params.feedMode && params.feedMode !== "for-you") cleanParams.feedMode = params.feedMode;
		if (params.authorId) cleanParams.authorId = params.authorId;
		const { data } = await client.get("/reels", { params: cleanParams });
		return data;
	},
	async getReelById(reelId, isLoggedIn = false) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/reels/${encodeURIComponent(reelId)}`);
		return data.reel;
	},
	async deleteReel(reelId) {
		await customerApi.delete(`/reels/${encodeURIComponent(reelId)}`);
	},
	async toggleLike(reelId) {
		const { data } = await customerApi.post(`/reels/${encodeURIComponent(reelId)}/like`);
		return data;
	},
	async listComments(reelId, isLoggedIn = false) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/reels/${encodeURIComponent(reelId)}/comments`);
		return data;
	},
	async addComment(reelId, payload) {
		const { data } = await customerApi.post(`/reels/${encodeURIComponent(reelId)}/comments`, payload);
		return data;
	},
	async deleteComment(reelId, commentId) {
		const { data } = await customerApi.delete(`/reels/${encodeURIComponent(reelId)}/comments/${encodeURIComponent(commentId)}`);
		return data;
	},
	async recordShare(reelId) {
		const { data } = await publicApi.post(`/reels/${encodeURIComponent(reelId)}/share`);
		return { sharesCount: data.sharesCount };
	},
	async recordView(reelId, isLoggedIn = false) {
		const { data } = await authClientOrPublic(isLoggedIn).post(`/reels/${encodeURIComponent(reelId)}/view`);
		return { viewsCount: data.viewsCount };
	}
};
export { uploadVideoWithProgress as n, reelService as t };
