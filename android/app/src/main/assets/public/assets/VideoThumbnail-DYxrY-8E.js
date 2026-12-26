import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { a as resolveVideoPosterUrl } from "./mediaProcessing-BWzO9SPc.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/common/VideoThumbnail.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var MAX_FRAME_CACHE_ENTRIES = 160;
var capturedFrameCache = /* @__PURE__ */ new Map();
var captureFailedUrls = /* @__PURE__ */ new Set();
var inFlightCaptures = /* @__PURE__ */ new Map();
function rememberCapturedFrame(videoSrc, dataUrl) {
	if (capturedFrameCache.size >= MAX_FRAME_CACHE_ENTRIES) {
		const oldestKey = capturedFrameCache.keys().next().value;
		if (oldestKey) capturedFrameCache.delete(oldestKey);
	}
	capturedFrameCache.set(videoSrc, dataUrl);
}
function isFrameVisiblyNonEmpty(ctx, w, h) {
	try {
		const sw = Math.min(24, w);
		const sh = Math.min(24, h);
		const data = ctx.getImageData(0, 0, sw, sh).data;
		for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 8 && (data[i] > 10 || data[i + 1] > 10 || data[i + 2] > 10)) return true;
		return false;
	} catch {
		return false;
	}
}
function captureFirstVideoFrameDataUrl(videoSrc) {
	const existing = capturedFrameCache.get(videoSrc);
	if (existing) return Promise.resolve(existing);
	if (captureFailedUrls.has(videoSrc) || typeof document === "undefined") return Promise.resolve(null);
	const pending = inFlightCaptures.get(videoSrc);
	if (pending) return pending;
	const task = new Promise((resolve) => {
		const video = document.createElement("video");
		video.crossOrigin = "anonymous";
		video.preload = "auto";
		video.muted = true;
		video.defaultMuted = true;
		video.playsInline = true;
		video.setAttribute("playsinline", "");
		video.setAttribute("webkit-playsinline", "");
		let done = false;
		let fallbackTimer = 0;
		const cleanup = () => {
			window.clearTimeout(timeout);
			window.clearTimeout(fallbackTimer);
			video.onloadedmetadata = null;
			video.onloadeddata = null;
			video.oncanplay = null;
			video.onseeked = null;
			video.onerror = null;
			try {
				video.pause();
				video.removeAttribute("src");
				video.load();
			} catch {}
		};
		const finish = (result) => {
			if (done) return;
			done = true;
			cleanup();
			inFlightCaptures.delete(videoSrc);
			if (result) rememberCapturedFrame(videoSrc, result);
			else captureFailedUrls.add(videoSrc);
			resolve(result);
		};
		const tryDraw = (allowDark = false) => {
			if (done) return true;
			try {
				if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
					const canvas = document.createElement("canvas");
					const scale = Math.min(1, 560 / video.videoWidth);
					canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
					canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
					const ctx = canvas.getContext("2d");
					if (!ctx) return false;
					ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
					if (!allowDark && !isFrameVisiblyNonEmpty(ctx, canvas.width, canvas.height)) return false;
					const dataUrl = canvas.toDataURL("image/jpeg", .78);
					if (dataUrl && dataUrl.startsWith("data:image/")) {
						finish(dataUrl);
						return true;
					}
				}
			} catch {
				finish(null);
				return true;
			}
			return false;
		};
		const timeout = window.setTimeout(() => {
			if (!tryDraw(true)) finish(null);
		}, 6500);
		const scheduleCheck = () => {
			if (fallbackTimer || done) return;
			fallbackTimer = window.setTimeout(() => {
				if (!done && !tryDraw(true)) finish(null);
			}, 1400);
		};
		video.onloadedmetadata = () => {
			const target = Number.isFinite(video.duration) && video.duration > .7 ? .4 : 0;
			try {
				video.currentTime = target;
			} catch {}
			video.play().catch(() => {});
			scheduleCheck();
		};
		video.onloadeddata = () => {
			if (!tryDraw(false)) scheduleCheck();
		};
		video.oncanplay = () => {
			if (!tryDraw(false)) scheduleCheck();
		};
		video.onseeked = () => {
			if (!tryDraw(false)) scheduleCheck();
		};
		video.onerror = () => finish(null);
		video.src = videoSrc;
	});
	inFlightCaptures.set(videoSrc, task);
	return task;
}
function buildVideoFramePreviewSrc(videoSrc) {
	if (!videoSrc) return "";
	return videoSrc.includes("#") ? videoSrc : `${videoSrc}#t=0.1`;
}
function VideoThumbnail({ videoUrl, thumbnailUrl, alt, className = "", imgClassName = "w-full h-full object-cover", fallbackClassName = "", maxWidth = 480, loading = "lazy", draggable = false, allowTransientBlob = false }) {
	const posterSrc = (0, import_react.useMemo)(() => resolveVideoPosterUrl(videoUrl, thumbnailUrl, { allowTransientBlob }), [
		videoUrl,
		thumbnailUrl,
		allowTransientBlob
	]);
	const resolvedVideoSrc = (0, import_react.useMemo)(() => resolveApiMediaUrl(videoUrl, { allowTransientBlob: true }), [videoUrl]);
	const [posterFailed, setPosterFailed] = (0, import_react.useState)(false);
	const [capturedUrl, setCapturedUrl] = (0, import_react.useState)(() => resolvedVideoSrc ? capturedFrameCache.get(resolvedVideoSrc) || "" : "");
	const [captureAttempted, setCaptureAttempted] = (0, import_react.useState)(false);
	const [nativeVideoFailed, setNativeVideoFailed] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setPosterFailed(false);
		setCaptureAttempted(false);
		setNativeVideoFailed(false);
		setCapturedUrl(resolvedVideoSrc ? capturedFrameCache.get(resolvedVideoSrc) || "" : "");
	}, [posterSrc, resolvedVideoSrc]);
	const needsClientRecovery = Boolean(resolvedVideoSrc) && (!posterSrc || posterFailed);
	(0, import_react.useEffect)(() => {
		if (!needsClientRecovery || capturedUrl || captureAttempted || !resolvedVideoSrc) return;
		let cancelled = false;
		captureFirstVideoFrameDataUrl(resolvedVideoSrc).then((dataUrl) => {
			if (cancelled) return;
			if (dataUrl) setCapturedUrl(dataUrl);
			setCaptureAttempted(true);
		});
		return () => {
			cancelled = true;
		};
	}, [
		needsClientRecovery,
		capturedUrl,
		captureAttempted,
		resolvedVideoSrc
	]);
	if (posterSrc && !posterFailed) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
		src: posterSrc,
		alt,
		variant: "video",
		maxWidth,
		loading,
		draggable,
		allowTransientBlob,
		className,
		imgClassName,
		fallbackClassName,
		onLoadError: () => setPosterFailed(true)
	});
	if (capturedUrl) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
		src: capturedUrl,
		alt,
		variant: "video",
		maxWidth,
		loading,
		draggable,
		allowTransientBlob: true,
		className,
		imgClassName,
		fallbackClassName,
		onLoadError: () => setCapturedUrl("")
	});
	if (resolvedVideoSrc && !nativeVideoFailed) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `relative overflow-hidden ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
			src: buildVideoFramePreviewSrc(resolvedVideoSrc),
			muted: true,
			playsInline: true,
			preload: "metadata",
			disablePictureInPicture: true,
			"aria-label": alt,
			onError: () => setNativeVideoFailed(true),
			className: `pointer-events-none ${imgClassName}`
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
		src: void 0,
		alt,
		variant: "video",
		maxWidth,
		loading,
		draggable,
		className,
		imgClassName,
		fallbackClassName
	});
}
export { VideoThumbnail as t };
