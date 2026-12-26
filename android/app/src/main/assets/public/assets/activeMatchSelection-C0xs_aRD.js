// src/utils/activeMatchSelection.ts
var ACTIVE_MATCH_STORAGE_KEY = "maidanlive_active_control_room_match_id";
var ACTIVE_MATCH_CHANGED_EVENT = "maidanlive:active_match_changed";
var ACTIVE_MATCH_CHANNEL_NAME = "maidanlive_active_match_channel";
var cachedBroadcastChannel;
function getMatchBroadcastChannel() {
	if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
	if (cachedBroadcastChannel !== void 0) return cachedBroadcastChannel;
	try {
		cachedBroadcastChannel = new BroadcastChannel(ACTIVE_MATCH_CHANNEL_NAME);
	} catch {
		cachedBroadcastChannel = null;
	}
	return cachedBroadcastChannel;
}
function getSafeStorages() {
	if (typeof window === "undefined") return [];
	const storages = [];
	try {
		if (window.localStorage) storages.push(window.localStorage);
	} catch {}
	try {
		if (window.sessionStorage) storages.push(window.sessionStorage);
	} catch {}
	return storages;
}
function sanitizeStickyMatchId(raw) {
	const normalized = typeof raw === "string" ? raw.trim() : "";
	if (!normalized) return "";
	const lower = normalized.toLowerCase();
	if (lower === "undefined" || lower === "null" || lower === "view") return "";
	return normalized;
}
function getStickyMatchId() {
	for (const storage of getSafeStorages()) try {
		const clean = sanitizeStickyMatchId(storage.getItem(ACTIVE_MATCH_STORAGE_KEY));
		if (clean) return clean;
	} catch {}
	return "";
}
function setStickyMatchId(matchId) {
	const normalized = sanitizeStickyMatchId(matchId);
	if (!normalized) return "";
	const previous = getStickyMatchId();
	for (const storage of getSafeStorages()) try {
		storage.setItem(ACTIVE_MATCH_STORAGE_KEY, normalized);
	} catch {}
	if (typeof window !== "undefined" && previous !== normalized) {
		const notify = () => {
			try {
				window.dispatchEvent(new CustomEvent(ACTIVE_MATCH_CHANGED_EVENT, { detail: { matchId: normalized } }));
			} catch {}
			try {
				getMatchBroadcastChannel()?.postMessage({ matchId: normalized });
			} catch {}
		};
		if (typeof queueMicrotask === "function") queueMicrotask(notify);
		else Promise.resolve().then(notify).catch(() => {});
	}
	return normalized;
}
function clearStickyMatchId() {
	const previous = getStickyMatchId();
	for (const storage of getSafeStorages()) try {
		storage.removeItem(ACTIVE_MATCH_STORAGE_KEY);
	} catch {}
	if (typeof window !== "undefined" && previous) {
		const notify = () => {
			try {
				window.dispatchEvent(new CustomEvent(ACTIVE_MATCH_CHANGED_EVENT, { detail: { matchId: "" } }));
			} catch {}
			try {
				getMatchBroadcastChannel()?.postMessage({ matchId: "" });
			} catch {}
		};
		if (typeof queueMicrotask === "function") queueMicrotask(notify);
		else Promise.resolve().then(notify).catch(() => {});
	}
}
function subscribeStickyMatchId(onChange) {
	if (typeof window === "undefined") return () => {};
	const handleCustom = (ev) => {
		onChange((ev.detail?.matchId ?? getStickyMatchId()) || "");
	};
	const handleStorage = (ev) => {
		if (!ev.key || ev.key === "maidanlive_active_control_room_match_id") onChange((ev.newValue || getStickyMatchId() || "").trim());
	};
	const channel = getMatchBroadcastChannel();
	const handleChannel = (ev) => {
		const incoming = typeof ev.data?.matchId === "string" ? ev.data.matchId.trim() : "";
		if (incoming) for (const storage of getSafeStorages()) try {
			storage.setItem(ACTIVE_MATCH_STORAGE_KEY, incoming);
		} catch {}
		onChange(incoming);
	};
	window.addEventListener(ACTIVE_MATCH_CHANGED_EVENT, handleCustom);
	window.addEventListener("storage", handleStorage);
	channel?.addEventListener("message", handleChannel);
	return () => {
		window.removeEventListener(ACTIVE_MATCH_CHANGED_EVENT, handleCustom);
		window.removeEventListener("storage", handleStorage);
		channel?.removeEventListener("message", handleChannel);
	};
}
/**
* Resolves the match to show when a workspace loads:
* 1. Explicit route matchId (if valid and in list, or even before list finishes loading)
* 2. Previously selected sticky matchId stored across tabs/refreshes (ONLY if present in list)
* 3. Initial fallback ONLY when user has not selected a match yet: LIVE -> first match
*
* Notice: Once a user selects a match, it stays sticky across all tabs and page refreshes
* even if another match goes LIVE, until the user explicitly selects a different match.
*/
function resolveStickyOrPreferredMatch(routeMatchId, list, storedMatchId = getStickyMatchId()) {
	const routeNormalized = typeof routeMatchId === "string" ? routeMatchId.trim() : "";
	if (routeNormalized) {
		if (list.length === 0 || list.some((m) => m.id === routeNormalized)) return routeNormalized;
	}
	const storedNormalized = typeof storedMatchId === "string" ? storedMatchId.trim() : "";
	if (storedNormalized && list.some((m) => m.id === storedNormalized)) return storedNormalized;
	if (list.length === 0) return "";
	return (list.find((m) => m.status === "LIVE" && m.broadcastPublished !== false) || list.find((m) => m.status === "LIVE") || list[0])?.id || "";
}
export { setStickyMatchId as a, resolveStickyOrPreferredMatch as i, clearStickyMatchId as n, subscribeStickyMatchId as o, getStickyMatchId as r, ACTIVE_MATCH_CHANGED_EVENT as t };
