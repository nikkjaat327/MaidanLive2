import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { a as requestPermission } from "./permissionService-SvsZlVYQ.js";
// src/utils/viewerPreferences.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var SPOILER_FREE_STORAGE_KEY = "maidanlive_spoiler_free_mode";
var LOW_DATA_STORAGE_KEY = "maidanlive_low_data_mode";
var REMINDERS_STORAGE_KEY = "maidanlive_match_reminders_v1";
var FEED_AUDIO_MUTED_STORAGE_KEY = "maidanlive_feed_audio_muted";
var SPOILER_FREE_EVENT = "maidanlive:spoiler-free-changed";
var LOW_DATA_EVENT = "maidanlive:low-data-changed";
var MATCH_REMINDERS_EVENT = "maidanlive:match-reminders-changed";
var FEED_AUDIO_MUTED_EVENT = "maidanlive:feed-audio-muted-changed";
function getSpoilerFreePreference() {
	if (typeof window === "undefined") return false;
	try {
		return window.localStorage.getItem(SPOILER_FREE_STORAGE_KEY) === "true";
	} catch {
		return false;
	}
}
function setSpoilerFreePreference(enabled) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(SPOILER_FREE_STORAGE_KEY, enabled ? "true" : "false");
	} catch {}
	window.dispatchEvent(new CustomEvent(SPOILER_FREE_EVENT, { detail: { enabled } }));
}
function useSpoilerFreeMode() {
	const [spoilerFree, setSpoilerFreeState] = (0, import_react.useState)(() => getSpoilerFreePreference());
	(0, import_react.useEffect)(() => {
		const sync = () => setSpoilerFreeState(getSpoilerFreePreference());
		window.addEventListener(SPOILER_FREE_EVENT, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(SPOILER_FREE_EVENT, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	return {
		spoilerFree,
		setSpoilerFree: (0, import_react.useCallback)((next) => {
			setSpoilerFreePreference(next);
			setSpoilerFreeState(next);
		}, []),
		toggleSpoilerFree: (0, import_react.useCallback)(() => {
			setSpoilerFreePreference(!getSpoilerFreePreference());
		}, [])
	};
}
function getLowDataModePreference() {
	if (typeof window === "undefined") return false;
	try {
		return window.localStorage.getItem(LOW_DATA_STORAGE_KEY) === "true";
	} catch {
		return false;
	}
}
function setLowDataModePreference(enabled) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(LOW_DATA_STORAGE_KEY, enabled ? "true" : "false");
	} catch {}
	window.dispatchEvent(new CustomEvent(LOW_DATA_EVENT, { detail: { enabled } }));
}
function useLowDataMode() {
	const [lowDataMode, setLowDataState] = (0, import_react.useState)(() => getLowDataModePreference());
	(0, import_react.useEffect)(() => {
		const sync = () => setLowDataState(getLowDataModePreference());
		window.addEventListener(LOW_DATA_EVENT, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(LOW_DATA_EVENT, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	return {
		lowDataMode,
		setLowDataMode: (0, import_react.useCallback)((next) => {
			setLowDataModePreference(next);
			setLowDataState(next);
		}, []),
		toggleLowDataMode: (0, import_react.useCallback)(() => {
			setLowDataModePreference(!getLowDataModePreference());
		}, [])
	};
}
function getStoredMatchReminders() {
	if (typeof window === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((item) => Boolean(item && typeof item === "object" && typeof item.matchId === "string"));
	} catch {
		return [];
	}
}
function writeStoredMatchReminders(items) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(items.slice(0, 40)));
	} catch {}
	window.dispatchEvent(new CustomEvent(MATCH_REMINDERS_EVENT));
}
function markReminderNotified(matchId, kind) {
	const current = getStoredMatchReminders();
	const nowIso = (/* @__PURE__ */ new Date()).toISOString();
	let changed = false;
	const next = current.map((item) => {
		if (item.matchId !== matchId) return item;
		if (kind === "upcoming" && !item.notifiedUpcomingAt) {
			changed = true;
			return {
				...item,
				notifiedUpcomingAt: nowIso
			};
		}
		if (kind === "live" && !item.notifiedLiveAt) {
			changed = true;
			return {
				...item,
				notifiedLiveAt: nowIso
			};
		}
		return item;
	});
	if (changed) writeStoredMatchReminders(next);
}
function useMatchReminders() {
	const [reminders, setReminders] = (0, import_react.useState)(() => getStoredMatchReminders());
	(0, import_react.useEffect)(() => {
		const sync = () => setReminders(getStoredMatchReminders());
		window.addEventListener(MATCH_REMINDERS_EVENT, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(MATCH_REMINDERS_EVENT, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	const isReminded = (0, import_react.useCallback)((matchId) => Boolean(matchId && reminders.some((item) => item.matchId === matchId)), [reminders]);
	const toggleReminder = (0, import_react.useCallback)(async (stream) => {
		const current = getStoredMatchReminders();
		if (current.some((item) => item.matchId === stream.id)) {
			writeStoredMatchReminders(current.filter((item) => item.matchId !== stream.id));
			return false;
		}
		try {
			await requestPermission("notifications");
		} catch {}
		const title = stream.matchTitle || [stream.teamAName, stream.teamBName].filter(Boolean).join(" vs ") || "Upcoming Match";
		writeStoredMatchReminders([{
			matchId: stream.id,
			entityType: "match",
			targetRoute: `/live/${stream.id}`,
			title,
			sport: stream.gameName || "Match",
			matchDate: stream.matchDate || null,
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		}, ...current]);
		return true;
	}, []);
	const toggleTournamentReminder = (0, import_react.useCallback)(async (tournament) => {
		const key = `tournament:${tournament.id}`;
		const current = getStoredMatchReminders();
		if (current.some((item) => item.matchId === key || item.matchId === tournament.id)) {
			writeStoredMatchReminders(current.filter((item) => item.matchId !== key && item.matchId !== tournament.id));
			return false;
		}
		try {
			await requestPermission("notifications");
		} catch {}
		writeStoredMatchReminders([{
			matchId: key,
			entityType: "tournament",
			targetRoute: `/tournaments/${tournament.id}`,
			title: tournament.name || "Upcoming Tournament",
			sport: tournament.sportType || "Tournament",
			matchDate: tournament.startDate || null,
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		}, ...current]);
		return true;
	}, []);
	return {
		reminders,
		isReminded,
		toggleReminder,
		isTournamentReminded: (0, import_react.useCallback)((tournamentId) => Boolean(tournamentId && reminders.some((item) => item.matchId === `tournament:${tournamentId}` || item.matchId === tournamentId)), [reminders]),
		toggleTournamentReminder,
		removeReminder: (0, import_react.useCallback)((matchId) => {
			writeStoredMatchReminders(getStoredMatchReminders().filter((item) => item.matchId !== matchId));
		}, [])
	};
}
function getFeedAudioMutedPreference() {
	if (typeof window === "undefined") return true;
	try {
		const val = window.localStorage.getItem(FEED_AUDIO_MUTED_STORAGE_KEY);
		return val === null ? true : val !== "false";
	} catch {
		return true;
	}
}
function setFeedAudioMutedPreference(muted) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(FEED_AUDIO_MUTED_STORAGE_KEY, muted ? "true" : "false");
	} catch {}
	window.dispatchEvent(new CustomEvent(FEED_AUDIO_MUTED_EVENT, { detail: { muted } }));
}
function useFeedAudioMuted() {
	const [muted, setMutedState] = (0, import_react.useState)(() => getFeedAudioMutedPreference());
	(0, import_react.useEffect)(() => {
		const sync = () => setMutedState(getFeedAudioMutedPreference());
		window.addEventListener(FEED_AUDIO_MUTED_EVENT, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(FEED_AUDIO_MUTED_EVENT, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	return {
		feedMuted: muted,
		setFeedMuted: (0, import_react.useCallback)((next) => {
			setFeedAudioMutedPreference(next);
			setMutedState(next);
		}, []),
		toggleFeedMuted: (0, import_react.useCallback)(() => {
			setFeedAudioMutedPreference(!getFeedAudioMutedPreference());
		}, [])
	};
}
var PREFERRED_SPORT_STORAGE_KEY = "maidanlive_preferred_sport";
var PREFERRED_SPORT_EVENT = "maidanlive:preferred-sport-changed";
function getPreferredSportPreference() {
	if (typeof window === "undefined") return "ALL";
	try {
		const val = window.localStorage.getItem(PREFERRED_SPORT_STORAGE_KEY);
		return val && val.trim() ? val.trim() : "ALL";
	} catch {
		return "ALL";
	}
}
function setPreferredSportPreference(sport) {
	if (typeof window === "undefined") return;
	const clean = sport && sport.trim() ? sport.trim() : "ALL";
	try {
		window.localStorage.setItem(PREFERRED_SPORT_STORAGE_KEY, clean);
	} catch {}
	window.dispatchEvent(new CustomEvent(PREFERRED_SPORT_EVENT, { detail: { sport: clean } }));
}
function usePreferredSport() {
	const [preferredSport, setPreferredSportState] = (0, import_react.useState)(() => getPreferredSportPreference());
	(0, import_react.useEffect)(() => {
		const sync = () => setPreferredSportState(getPreferredSportPreference());
		window.addEventListener(PREFERRED_SPORT_EVENT, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(PREFERRED_SPORT_EVENT, sync);
			window.removeEventListener("storage", sync);
		};
	}, []);
	return {
		preferredSport,
		setPreferredSport: (0, import_react.useCallback)((sport) => {
			setPreferredSportPreference(sport);
			setPreferredSportState(sport && sport.trim() ? sport.trim() : "ALL");
		}, [])
	};
}
// src/utils/imageOptimize.ts
function getEffectiveNetworkQuality() {
	if (getLowDataModePreference()) return "auto:eco";
	if (typeof navigator === "undefined") return "auto";
	const conn = navigator.connection;
	if (!conn) return "auto";
	if (conn.saveData) return "auto:low";
	if (conn.effectiveType === "2g" || conn.effectiveType === "slow-2g") return "auto:low";
	if (conn.effectiveType === "3g") return "auto:eco";
	return "auto";
}
function normalizeMediaProtocol(url) {
	const raw = typeof url === "string" ? url.trim() : "";
	if (!raw) return "";
	if (/^http:\/\/res\.cloudinary\.com\//i.test(raw)) return raw.replace(/^http:\/\//i, "https://");
	return raw;
}
function isTransformSegment(seg) {
	if (!seg || /^v\d+$/.test(seg)) return false;
	return seg.includes(",") || /^(f_|q_|w_|h_|c_|so_|e_|dpr_|ar_|g_|fl_)/.test(seg);
}
/**
* Generates an optimized Cloudinary URL with merged width/format/quality/dpr transforms,
* even when base URLs already contain `f_auto,q_auto` from backend upload storage.
* Non-Cloudinary URLs, local `/assets/`, `/api/...`, and data/blob URIs pass through cleanly.
*/
function buildCloudinaryVariantUrl(url, options) {
	const normalized = normalizeMediaProtocol(url);
	if (!normalized) return "";
	if (normalized.startsWith("/") || normalized.startsWith("data:") || normalized.startsWith("blob:")) return normalized;
	const idx = normalized.indexOf("/image/upload/");
	if (idx === -1 || !normalized.includes("res.cloudinary.com")) return normalized;
	try {
		const prefix = normalized.slice(0, idx + 14);
		const afterMarker = normalized.slice(idx + 14).replace(/^\/+/, "");
		const queryIdx = afterMarker.indexOf("?");
		const pathOnly = queryIdx >= 0 ? afterMarker.slice(0, queryIdx) : afterMarker;
		const querySuffix = queryIdx >= 0 ? afterMarker.slice(queryIdx) : "";
		const segments = pathOnly.split("/").filter(Boolean);
		if (segments.length === 0) return normalized;
		const tokenMap = /* @__PURE__ */ new Map();
		let restStart = 0;
		while (restStart < segments.length - 1 && isTransformSegment(segments[restStart])) {
			for (const token of segments[restStart].split(",").filter(Boolean)) {
				const key = token.split("_")[0];
				tokenMap.set(key, token);
			}
			restStart += 1;
		}
		if (!tokenMap.has("f")) tokenMap.set("f", "f_auto");
		const desiredQuality = options?.quality || getEffectiveNetworkQuality();
		if (options?.quality || !tokenMap.has("q") || tokenMap.get("q") === "q_auto") tokenMap.set("q", `q_${desiredQuality}`);
		if (typeof options?.width === "number" && options.width > 0) {
			const clampedWidth = Math.max(48, Math.min(1800, Math.round(options.width)));
			tokenMap.set("w", `w_${clampedWidth}`);
			tokenMap.set("c", `c_${options.crop || "limit"}`);
			tokenMap.set("dpr", `dpr_${options.dpr || "auto"}`);
		}
		if (typeof options?.blur === "number" && options.blur > 0) tokenMap.set("e", `e_blur:${Math.round(options.blur)}`);
		return `${prefix}${Array.from(tokenMap.values()).join(",")}/${segments.slice(restStart).join("/")}${querySuffix}`;
	} catch {
		return normalized;
	}
}
function buildCloudinaryBlurPlaceholderUrl(url) {
	const normalized = normalizeMediaProtocol(url);
	if (!normalized || !normalized.includes("res.cloudinary.com") || !normalized.includes("/image/upload/")) return "";
	return buildCloudinaryVariantUrl(normalized, {
		width: 32,
		quality: "auto:low",
		crop: "limit",
		blur: 800,
		dpr: "1.0"
	});
}
function buildImageSrcSet(url, widths = [
	320,
	640,
	960,
	1280
], options) {
	const normalized = normalizeMediaProtocol(url);
	if (!normalized || !normalized.includes("res.cloudinary.com") || !normalized.includes("/image/upload/")) return;
	const uniqueSorted = Array.from(new Set(widths.filter((w) => w >= 48 && w <= 1800))).sort((a, b) => a - b);
	if (uniqueSorted.length < 2) return void 0;
	return uniqueSorted.map((w) => `${buildCloudinaryVariantUrl(normalized, {
		width: w,
		quality: options?.quality
	})} ${w}w`).join(", ");
}
/**
* Optimizes thumbnail / avatar / gallery image URLs while preserving local/API routes
* and safely merging Cloudinary width/quality transforms even when `f_auto,q_auto` exists.
*/
function optimizeThumbnailImageUrl(url, maxWidth = 360, options) {
	if (!url || typeof url !== "string") return "";
	const trimmed = normalizeMediaProtocol(url);
	if (!trimmed) return "";
	if (trimmed.startsWith("/") || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;
	return buildCloudinaryVariantUrl(trimmed, {
		width: maxWidth,
		quality: options?.quality
	});
}
export { getLowDataModePreference as a, useFeedAudioMuted as c, usePreferredSport as d, useSpoilerFreeMode as f, optimizeThumbnailImageUrl as i, useLowDataMode as l, buildImageSrcSet as n, getStoredMatchReminders as o, normalizeMediaProtocol as r, markReminderNotified as s, buildCloudinaryBlurPlaceholderUrl as t, useMatchReminders as u };
