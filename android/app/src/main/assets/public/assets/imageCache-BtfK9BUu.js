import { y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { i as optimizeThumbnailImageUrl } from "./imageOptimize-CM4IdrI7.js";
// src/utils/imageCache.ts
var MAX_STATUS_ENTRIES = 320;
var MAX_DECODED_REFS = 120;
var MAX_CONCURRENT_PREFETCH = 2;
var statusCache = /* @__PURE__ */ new Map();
var decodedImageCache = /* @__PURE__ */ new Map();
var inFlightPrefetches = /* @__PURE__ */ new Map();
var prefetchQueue = [];
var activePrefetchCount = 0;
function pruneMapOldest(map, maxEntries) {
	while (map.size > maxEntries) {
		const oldestKey = map.keys().next().value;
		if (oldestKey === void 0) break;
		map.delete(oldestKey);
	}
}
function shouldPrefetchImages() {
	if (typeof navigator === "undefined") return false;
	const conn = navigator.connection;
	if (!conn) return true;
	if (conn.saveData) return false;
	if (conn.effectiveType === "2g" || conn.effectiveType === "slow-2g") return false;
	return true;
}
function getCachedImageEntry(url) {
	const key = String(url || "").trim();
	if (!key) return null;
	return statusCache.get(key) || null;
}
function isImageKnownFailed(url, ttlMs = 3e5) {
	const entry = getCachedImageEntry(url);
	if (!entry || entry.status !== "failed") return false;
	return Date.now() - entry.updatedAt < ttlMs;
}
function markImageLoaded(url, dims) {
	const key = String(url || "").trim();
	if (!key) return;
	statusCache.delete(key);
	statusCache.set(key, {
		url: key,
		status: "loaded",
		updatedAt: Date.now(),
		retryCount: 0,
		width: dims?.width,
		height: dims?.height
	});
	pruneMapOldest(statusCache, MAX_STATUS_ENTRIES);
}
function markImageFailed(url) {
	const key = String(url || "").trim();
	if (!key) return;
	const prev = statusCache.get(key);
	statusCache.delete(key);
	statusCache.set(key, {
		url: key,
		status: "failed",
		updatedAt: Date.now(),
		retryCount: (prev?.retryCount || 0) + 1
	});
	pruneMapOldest(statusCache, MAX_STATUS_ENTRIES);
}
function invalidateCachedImageUrl(url) {
	const raw = String(url || "").trim();
	if (!raw) return;
	const normalized = resolveApiMediaUrl(raw);
	const candidates = /* @__PURE__ */ new Set([raw, normalized]);
	for (const key of statusCache.keys()) if (candidates.has(key) || normalized && key.startsWith(normalized)) statusCache.delete(key);
	for (const key of decodedImageCache.keys()) if (candidates.has(key) || normalized && key.startsWith(normalized)) decodedImageCache.delete(key);
}
function withImageRetryParam(url, attempt) {
	if (!url || attempt <= 0) return url;
	if (url.startsWith("data:") || url.startsWith("blob:")) return url;
	return `${url}${url.includes("?") ? "&" : "?"}_r=${attempt}`;
}
function drainPrefetchQueue() {
	if (typeof window === "undefined") return;
	while (activePrefetchCount < MAX_CONCURRENT_PREFETCH && prefetchQueue.length > 0) {
		prefetchQueue.sort((a, b) => a.priority - b.priority);
		const task = prefetchQueue.shift();
		if (!task) break;
		activePrefetchCount += 1;
		const startLoad = () => new Promise((res) => {
			if (statusCache.get(task.url)?.status === "loaded" && decodedImageCache.has(task.url)) {
				res(true);
				return;
			}
			const img = new Image();
			img.decoding = "async";
			img.referrerPolicy = "no-referrer";
			const timer = window.setTimeout(() => {
				res(false);
			}, 12e3);
			img.onload = () => {
				window.clearTimeout(timer);
				markImageLoaded(task.url, {
					width: img.naturalWidth,
					height: img.naturalHeight
				});
				decodedImageCache.delete(task.url);
				decodedImageCache.set(task.url, img);
				pruneMapOldest(decodedImageCache, MAX_DECODED_REFS);
				res(true);
			};
			img.onerror = () => {
				window.clearTimeout(timer);
				markImageFailed(task.url);
				res(false);
			};
			img.src = task.url;
		});
		startLoad().then((ok) => task.resolve(ok)).finally(() => {
			inFlightPrefetches.delete(task.url);
			activePrefetchCount = Math.max(0, activePrefetchCount - 1);
			drainPrefetchQueue();
		});
	}
}
function prefetchImage(rawUrl, targetWidth = 960, priority = 1) {
	if (typeof window === "undefined" || !shouldPrefetchImages()) return Promise.resolve(false);
	const resolved = resolveApiMediaUrl(rawUrl);
	if (!resolved) return Promise.resolve(false);
	const optimized = optimizeThumbnailImageUrl(resolved, targetWidth);
	if (!optimized || optimized.startsWith("blob:") || optimized.startsWith("data:")) return Promise.resolve(false);
	const cached = statusCache.get(optimized);
	if (cached?.status === "loaded" && decodedImageCache.has(optimized)) return Promise.resolve(true);
	if (cached?.status === "failed" && Date.now() - cached.updatedAt < 3e5) return Promise.resolve(false);
	const inflight = inFlightPrefetches.get(optimized);
	if (inflight) return inflight;
	const p = new Promise((resolve) => {
		prefetchQueue.push({
			url: optimized,
			priority,
			resolve
		});
		drainPrefetchQueue();
	});
	inFlightPrefetches.set(optimized, p);
	return p;
}
/**
* Controlled Instagram-style prefetching for multi-image carousels:
* prioritizes activeIndex + 1 immediately (low-res thumb -> full slide width),
* followed by activeIndex - 1 at lower priority.
*/
function prefetchGalleryAdjacentSlides(slides, activeIndex, options) {
	if (!Array.isArray(slides) || slides.length <= 1 || !shouldPrefetchImages()) return;
	const thumbWidth = options?.thumbWidth ?? 360;
	const fullWidth = options?.fullWidth ?? 960;
	const nextIdx = activeIndex + 1;
	const prevIdx = activeIndex - 1;
	const queueSlide = (idx, basePriority) => {
		if (idx < 0 || idx >= slides.length) return;
		const item = slides[idx];
		if (!item) return;
		const targetUrl = item.type === "video" ? item.thumbnailUrl : item.url;
		if (!targetUrl) return;
		prefetchImage(targetUrl, thumbWidth, basePriority).then((ok) => {
			if (ok) prefetchImage(targetUrl, fullWidth, basePriority + 1);
		});
	};
	queueSlide(nextIdx, 1);
	queueSlide(prevIdx, 3);
}
export { markImageLoaded as a, withImageRetryParam as c, markImageFailed as i, invalidateCachedImageUrl as n, prefetchGalleryAdjacentSlides as o, isImageKnownFailed as r, prefetchImage as s, getCachedImageEntry as t };
