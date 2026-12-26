// src/utils/obsTransformGeometry.ts
var VALID_ORIENTATION_MODES = [
	"auto",
	"0",
	"90",
	"180",
	"270"
];
var VALID_PREVIEW_FITS = [
	"contain",
	"cover",
	"fill"
];
function normalizeOrientationMode(val) {
	if (typeof val === "string" && VALID_ORIENTATION_MODES.includes(val)) return val;
	return "auto";
}
function normalizePreviewFit(val) {
	if (typeof val === "string" && VALID_PREVIEW_FITS.includes(val)) return val;
	return "contain";
}
function parseOrientationDegrees(mode) {
	switch (mode) {
		case "90": return 90;
		case "180": return 180;
		case "270": return 270;
		default: return 0;
	}
}
function classifyDimensionsOrientation(width, height) {
	const w = Number(width) || 0;
	const h = Number(height) || 0;
	if (w <= 0 || h <= 0) return "UNKNOWN";
	const ratio = w / h;
	if (ratio < .92) return "PORTRAIT";
	if (ratio > 1.08) return "LANDSCAPE";
	return "SQUARE";
}
/**
* Inspects non-black active content bounding box inside an OBS screenshot <img> element.
* Detects portrait video centered inside a 16:9 pillarboxed OBS frame without guessing.
*/
function detectFrameActiveContentOrientation(imgEl) {
	if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return null;
	if (typeof document === "undefined") return null;
	try {
		const sampleW = 160;
		const sampleH = Math.max(45, Math.round(sampleW * imgEl.naturalHeight / imgEl.naturalWidth));
		const canvas = document.createElement("canvas");
		canvas.width = sampleW;
		canvas.height = sampleH;
		const ctx = canvas.getContext("2d", { willReadFrequently: true });
		if (!ctx) return null;
		ctx.drawImage(imgEl, 0, 0, sampleW, sampleH);
		const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
		const threshold = 24;
		let minCol = sampleW;
		let maxCol = -1;
		let minRow = sampleH;
		let maxRow = -1;
		const minColPixels = Math.max(2, Math.floor(sampleH * .12));
		for (let x = 0; x < sampleW; x += 1) {
			let lit = 0;
			for (let y = 0; y < sampleH; y += 1) {
				const idx = (y * sampleW + x) * 4;
				if (data[idx] + data[idx + 1] + data[idx + 2] > threshold) lit += 1;
			}
			if (lit >= minColPixels) {
				if (x < minCol) minCol = x;
				if (x > maxCol) maxCol = x;
			}
		}
		const minRowPixels = Math.max(2, Math.floor(sampleW * .08));
		for (let y = 0; y < sampleH; y += 1) {
			let lit = 0;
			for (let x = 0; x < sampleW; x += 1) {
				const idx = (y * sampleW + x) * 4;
				if (data[idx] + data[idx + 1] + data[idx + 2] > threshold) lit += 1;
			}
			if (lit >= minRowPixels) {
				if (y < minRow) minRow = y;
				if (y > maxRow) maxRow = y;
			}
		}
		if (maxCol <= minCol || maxRow <= minRow) return null;
		const activeSampleW = maxCol - minCol + 1;
		const activeSampleH = maxRow - minRow + 1;
		const activeWidth = Math.round(activeSampleW / sampleW * imgEl.naturalWidth);
		const activeHeight = Math.round(activeSampleH / sampleH * imgEl.naturalHeight);
		const aspectRatio = activeWidth / Math.max(1, activeHeight);
		return {
			orientation: classifyDimensionsOrientation(activeWidth, activeHeight),
			activeWidth,
			activeHeight,
			frameWidth: imgEl.naturalWidth,
			frameHeight: imgEl.naturalHeight,
			aspectRatio
		};
	} catch {
		return null;
	}
}
function resolveCameraOrientationSummary(input) {
	const { telemetry, obsTransform, frameContent } = input;
	if (obsTransform && obsTransform.sourceWidth > 0 && obsTransform.sourceHeight > 0) {
		const rot = Math.abs(Math.round(obsTransform.rotation || 0)) % 180;
		const effW = rot === 90 ? obsTransform.sourceHeight : obsTransform.sourceWidth;
		const effH = rot === 90 ? obsTransform.sourceWidth : obsTransform.sourceHeight;
		if (frameContent && frameContent.orientation === "PORTRAIT" && effW > effH) return {
			orientation: "PORTRAIT",
			dimensionText: `${frameContent.activeWidth}×${frameContent.activeHeight} in ${effW}×${effH}`,
			sourceLabel: "OBS Frame Content",
			isPortraitFeed: true
		};
		const ori = classifyDimensionsOrientation(effW, effH);
		return {
			orientation: ori,
			dimensionText: `${effW}×${effH}`,
			sourceLabel: "OBS Source",
			isPortraitFeed: ori === "PORTRAIT"
		};
	}
	if (telemetry?.videoWidth && telemetry?.videoHeight) {
		const ori = classifyDimensionsOrientation(telemetry.videoWidth, telemetry.videoHeight);
		return {
			orientation: ori,
			dimensionText: `${telemetry.videoWidth}×${telemetry.videoHeight}`,
			sourceLabel: "Video Track",
			isPortraitFeed: ori === "PORTRAIT"
		};
	}
	if (frameContent && frameContent.orientation !== "UNKNOWN") return {
		orientation: frameContent.orientation,
		dimensionText: `${frameContent.activeWidth}×${frameContent.activeHeight}`,
		sourceLabel: "Frame Scan",
		isPortraitFeed: frameContent.orientation === "PORTRAIT"
	};
	if (telemetry?.deviceOrientation) {
		const upper = telemetry.deviceOrientation.toUpperCase();
		const ori = upper.includes("PORTRAIT") ? "PORTRAIT" : upper.includes("LANDSCAPE") ? "LANDSCAPE" : classifyDimensionsOrientation(telemetry.viewportWidth, telemetry.viewportHeight);
		return {
			orientation: ori,
			dimensionText: telemetry.viewportWidth && telemetry.viewportHeight ? `${telemetry.viewportWidth}×${telemetry.viewportHeight}` : telemetry.resolutionActual || "",
			sourceLabel: "Device Sensor",
			isPortraitFeed: ori === "PORTRAIT"
		};
	}
	if (telemetry?.resolutionActual) {
		const parts = telemetry.resolutionActual.split("x").map(Number);
		const ori = parts.length === 2 ? classifyDimensionsOrientation(parts[0], parts[1]) : "UNKNOWN";
		return {
			orientation: ori,
			dimensionText: telemetry.resolutionActual,
			sourceLabel: "Profile",
			isPortraitFeed: ori === "PORTRAIT"
		};
	}
	return {
		orientation: "UNKNOWN",
		dimensionText: "",
		sourceLabel: "",
		isPortraitFeed: false
	};
}
/**
* Computes safe CSS object-fit + rotation transform for preview cards/program views.
* Note: For 90°/270° turns inside a 16:9 slot, swaps width/height around center or
* applies aspect-matched scale so video never distorts or overflows container bounds.
*/
function getPreviewMediaStyles(options) {
	const deg = options.skipRotation ? 0 : options.rotationDeg;
	const isQuarter = deg === 90 || deg === 270;
	let objectClass = "object-contain";
	if (options.previewFit === "cover") objectClass = "object-cover";
	else if (options.previewFit === "fill") objectClass = "object-fill";
	if (deg === 0) return {
		objectClass,
		transform: "none",
		needsRotatedContainerSwap: false
	};
	if (deg === 180) return {
		objectClass,
		transform: "rotate(180deg)",
		needsRotatedContainerSwap: false
	};
	const canvasRatio = 16 / 9;
	const sourceRatio = options.contentAspectRatio && options.contentAspectRatio > 0 ? options.contentAspectRatio : options.isPortraitContent ? 9 / 16 : 16 / 9;
	const rawScale = options.previewFit === "cover" ? Math.max(canvasRatio, 1 / sourceRatio) : Math.min(canvasRatio, 1 / sourceRatio);
	const scaleFactor = Number(Math.max(.4, Math.min(2.4, rawScale)).toFixed(4));
	return {
		objectClass,
		transform: `rotate(${deg}deg) scale(${scaleFactor})`,
		needsRotatedContainerSwap: isQuarter
	};
}
function isolateVdoPushUrl(rawUrl, options) {
	const trimmed = String(rawUrl || "").trim();
	if (!trimmed) return "";
	try {
		const parsed = new URL(trimmed, typeof window !== "undefined" ? window.location.origin : "https://maidanlive.local");
		if (!(parsed.hostname.toLowerCase().includes("vdo.ninja") || parsed.searchParams.has("push")) || !parsed.searchParams.has("push")) return trimmed;
		if (options?.includeCameraSelection === false) parsed.searchParams.delete("videodevice");
		else {
			const rawDevice = parsed.searchParams.get("videodevice") || parsed.searchParams.get("facing") || parsed.searchParams.get("facingmode") || "";
			if (rawDevice) {
				const lower = rawDevice.trim().toLowerCase();
				if (lower === "user" || lower === "front") parsed.searchParams.set("videodevice", "front");
				else if (lower === "environment" || lower === "back" || lower === "rear") parsed.searchParams.set("videodevice", "back");
			}
		}
		parsed.searchParams.delete("facing");
		parsed.searchParams.delete("facingmode");
		parsed.searchParams.delete("scene");
		parsed.searchParams.delete("broadcast");
		parsed.searchParams.delete("bc");
		parsed.searchParams.set("view", "");
		parsed.searchParams.set("novideo", "");
		parsed.searchParams.set("noaudio", "");
		parsed.searchParams.set("mutespeaker", "1");
		parsed.searchParams.set("showpreview", "");
		return parsed.toString();
	} catch {
		return trimmed;
	}
}
function resolveCameraLiveWebUrl(cam) {
	if (!cam) return "";
	const candidates = [cam.obsBrowserSourceUrl, cam.connectionUrl].map((u) => typeof u === "string" ? u.trim() : "").filter(Boolean);
	for (const rawUrl of candidates) {
		if (/^(rtsp|rtmp|srt|udp|tcp):\/\//i.test(rawUrl)) continue;
		try {
			const parsed = new URL(rawUrl, typeof window !== "undefined" ? window.location.origin : "https://maidanlive.local");
			if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
			const viewTarget = (parsed.searchParams.get("view") || "").trim();
			if (parsed.hostname.includes("vdo.ninja") || Boolean(viewTarget)) {
				if (parsed.searchParams.has("push") && !viewTarget) continue;
				parsed.searchParams.delete("scene");
				if (viewTarget && !parsed.searchParams.has("solo")) parsed.searchParams.set("solo", "1");
				parsed.searchParams.set("muted", "1");
				parsed.searchParams.set("autoplay", "1");
				parsed.searchParams.set("noaudio", "1");
			}
			return parsed.toString();
		} catch {
			continue;
		}
	}
	return "";
}
export { normalizePreviewFit as a, resolveCameraOrientationSummary as c, normalizeOrientationMode as i, getPreviewMediaStyles as n, parseOrientationDegrees as o, isolateVdoPushUrl as r, resolveCameraLiveWebUrl as s, detectFrameActiveContentOrientation as t };
