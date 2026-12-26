import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { n as lookup } from "./media-vendor-DdYr1Q45.js";
import { S as getSocketOrigin, a as API_ORIGIN, g as markServerAwake } from "./httpClient-DDeKIgOY.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
// src/utils/viewerCache.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var CACHE_PREFIX = "ml_vcache_v1:";
var INDEX_KEY = "ml_vcache_v1_index";
var MAX_CACHE_ENTRIES = 24;
var DEFAULT_TTL_MS = 3e5;
function readIndex() {
	if (typeof window === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(INDEX_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((k) => typeof k === "string") : [];
	} catch {
		return [];
	}
}
function writeIndex(keys) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(INDEX_KEY, JSON.stringify(keys.slice(-24)));
	} catch {}
}
function getCachedViewerData(key, maxAgeMs = DEFAULT_TTL_MS) {
	if (typeof window === "undefined" || !key) return null;
	try {
		const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed.storedAt !== "number") return null;
		if (Date.now() - parsed.storedAt > maxAgeMs) {
			window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
			return null;
		}
		return parsed.data ?? null;
	} catch {
		return null;
	}
}
function setCachedViewerData(key, data) {
	if (typeof window === "undefined" || !key) return;
	try {
		const envelope = {
			storedAt: Date.now(),
			data
		};
		window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(envelope));
		const idx = readIndex().filter((k) => k !== key);
		idx.push(key);
		while (idx.length > MAX_CACHE_ENTRIES) {
			const oldest = idx.shift();
			if (oldest) window.localStorage.removeItem(`${CACHE_PREFIX}${oldest}`);
		}
		writeIndex(idx);
	} catch {}
}
function removeCachedViewerData(key) {
	if (typeof window === "undefined" || !key) return;
	try {
		window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
		writeIndex(readIndex().filter((k) => k !== key));
	} catch {}
}
function parseTimestampMs(val) {
	if (typeof val !== "string" || !val) return 0;
	const parsed = Date.parse(val);
	return Number.isFinite(parsed) ? parsed : 0;
}
/**
* Ensures stale cached snapshots never overwrite fresher live WebSocket or API score updates.
*/
function pickFresherScore(current, incoming, options) {
	if (!incoming) return current;
	if (!current) return incoming;
	if (options?.allowOlder) return incoming;
	const sameStream = !current.liveStreamId || !incoming.liveStreamId || String(current.liveStreamId) === String(incoming.liveStreamId);
	const curVer = typeof current.version === "number" && Number.isFinite(current.version) ? current.version : null;
	const incVer = typeof incoming.version === "number" && Number.isFinite(incoming.version) ? incoming.version : null;
	if (sameStream && curVer !== null && incVer !== null && curVer > 0 && incVer > 0) {
		if (incVer < curVer) return current;
		if (incVer > curVer) return incoming;
	}
	const currentTs = parseTimestampMs(current.lastUpdatedAt);
	const incomingTs = parseTimestampMs(incoming.lastUpdatedAt);
	if (currentTs > 0 && incomingTs > 0 && incomingTs < currentTs) return current;
	return incoming;
}
function matchesTargetStream(item, targetId) {
	if (!item || !targetId) return false;
	return String(item.id || item._id || "") === targetId;
}
function patchStreamItem(item, patch, forceEnded = false) {
	const mergedScore = patch.score ? pickFresherScore(item.score || null, patch.score) || patch.score : forceEnded && item.score && item.score.matchStatus === "Live" ? {
		...item.score,
		matchStatus: "Completed"
	} : item.score;
	return {
		...item,
		...patch,
		...forceEnded ? {
			status: "ENDED",
			broadcastPublished: false,
			broadcastPhase: "BROADCAST_ENDED"
		} : {},
		...mergedScore ? { score: mergedScore } : {}
	};
}
/**
* Synchronizes stream lifecycle updates (started/updated/ended/deleted) into localStorage viewer caches
* so navigating back or reopening pages never rehydrates stale LIVE status.
*/
function syncStreamLifecycleInViewerCache(eventType, payload) {
	if (typeof window === "undefined" || !payload || typeof payload !== "object") return;
	const targetId = String(payload.id || payload._id || payload.streamId || "");
	if (!targetId) return;
	for (const listKey of ["home_streams_v1", "live_streams_list_v1"]) {
		const list = getCachedViewerData(listKey);
		if (!Array.isArray(list)) continue;
		if (eventType === "deleted") {
			setCachedViewerData(listKey, list.filter((s) => !matchesTargetStream(s, targetId)));
			continue;
		}
		const forceEnded = eventType === "ended";
		if (list.some((s) => matchesTargetStream(s, targetId))) setCachedViewerData(listKey, list.map((s) => matchesTargetStream(s, targetId) ? patchStreamItem(s, payload, forceEnded) : s));
		else if (eventType === "started" && payload.broadcastPublished !== false) setCachedViewerData(listKey, [patchStreamItem(payload, payload, false), ...list]);
	}
	for (const suffix of ["auth", "pub"]) {
		const detailKey = `match_detail_${targetId}_${suffix}`;
		if (eventType === "deleted") {
			removeCachedViewerData(detailKey);
			continue;
		}
		const bundle = getCachedViewerData(detailKey, DEFAULT_TTL_MS);
		if (bundle && typeof bundle === "object" && bundle.stream) {
			const forceEnded = eventType === "ended";
			const nextStream = patchStreamItem(bundle.stream, payload, forceEnded);
			const nextScore = payload.score ? pickFresherScore(bundle.score || null, payload.score) || payload.score : forceEnded && bundle.score && bundle.score.matchStatus === "Live" ? {
				...bundle.score,
				matchStatus: "Completed"
			} : bundle.score;
			setCachedViewerData(detailKey, {
				...bundle,
				stream: nextStream,
				...nextScore ? { score: nextScore } : {}
			});
		}
	}
}
// src/utils/realtimeDiagnostics.ts
var DIAG_STORAGE_KEY = "maidanlive_diag";
var MAX_TRACES = 25;
var deepTracingEnabled = false;
try {
	deepTracingEnabled = typeof window !== "undefined" && window.localStorage.getItem(DIAG_STORAGE_KEY) === "1";
} catch {
	deepTracingEnabled = false;
}
var state = {
	deepTracingEnabled,
	socketConnected: false,
	transport: "unknown",
	reconnectCount: 0,
	lastPingRttMs: null,
	lastApiLatencyMs: null,
	lastServerDbMs: null,
	lastSocketDeliveryMs: null,
	lastObsDeliveryMs: null,
	lastEndToEndMs: null,
	traces: []
};
var listeners = /* @__PURE__ */ new Set();
function notify() {
	const snap = {
		...state,
		traces: [...state.traces]
	};
	listeners.forEach((fn) => fn(snap));
}
function setDeepTracingEnabled(enabled) {
	state.deepTracingEnabled = enabled;
	try {
		if (typeof window !== "undefined") {
			if (enabled) window.localStorage.setItem(DIAG_STORAGE_KEY, "1");
			else window.localStorage.removeItem(DIAG_STORAGE_KEY);
		}
	} catch {}
	notify();
}
function getDiagRequestHeaders(traceId) {
	if (!state.deepTracingEnabled && !traceId) return {};
	return {
		...state.deepTracingEnabled ? { "x-maidan-diag": "1" } : {},
		...traceId ? { "x-maidan-trace-id": traceId } : {}
	};
}
function updateSocketDiagState(partial) {
	if (typeof partial.socketConnected === "boolean") state.socketConnected = partial.socketConnected;
	if (partial.transport) state.transport = partial.transport;
	if (partial.incrementReconnect) state.reconnectCount += 1;
	notify();
}
function startScoreTrace(traceId, action, clickAtMs = Date.now()) {
	if (state.traces.find((t) => t.traceId === traceId)) return;
	state.traces = [{
		traceId,
		action,
		clickAtMs,
		uiOptimisticMs: Math.max(0, Date.now() - clickAtMs),
		apiLatencyMs: null,
		serverDbMs: null,
		serverTotalMs: null,
		socketDeliveryMs: null,
		obsDeliveryMs: null,
		endToEndMs: null,
		transport: state.transport,
		status: "pending"
	}, ...state.traces].slice(0, MAX_TRACES);
	notify();
}
function completeScoreTraceApi(traceId, params) {
	const now = Date.now();
	const apiLatencyMs = Math.max(0, now - params.apiStartAtMs);
	state.lastApiLatencyMs = apiLatencyMs;
	if (typeof params.diag?.dbMs === "number") state.lastServerDbMs = params.diag.dbMs;
	const idx = state.traces.findIndex((t) => t.traceId === traceId);
	if (idx >= 0) {
		const cur = state.traces[idx];
		const updated = {
			...cur,
			status: params.status,
			apiLatencyMs,
			serverDbMs: params.diag?.dbMs ?? cur.serverDbMs,
			serverTotalMs: params.diag?.totalServerMs ?? cur.serverTotalMs,
			endToEndMs: Math.max(0, now - cur.clickAtMs),
			errorText: params.errorText
		};
		state.lastEndToEndMs = updated.endToEndMs;
		state.traces = [
			...state.traces.slice(0, idx),
			updated,
			...state.traces.slice(idx + 1)
		];
	}
	notify();
}
function recordSocketDiagEvent(payload, role = "client") {
	if (!payload) return;
	const now = Date.now();
	const emittedAtMs = typeof payload.diag?.socketEmittedAtMs === "number" ? payload.diag.socketEmittedAtMs : payload.emittedAt ? Date.parse(payload.emittedAt) : NaN;
	const deliveryMs = Number.isFinite(emittedAtMs) ? Math.max(0, now - emittedAtMs) : null;
	if (deliveryMs !== null) {
		if (role === "obs") state.lastObsDeliveryMs = deliveryMs;
		else state.lastSocketDeliveryMs = deliveryMs;
	}
	if (typeof payload.diag?.dbMs === "number") state.lastServerDbMs = payload.diag.dbMs;
	const traceId = payload.diag?.traceId;
	if (traceId) {
		const idx = state.traces.findIndex((t) => t.traceId === traceId);
		if (idx >= 0) {
			const cur = state.traces[idx];
			const next = {
				...cur,
				serverDbMs: payload.diag?.dbMs ?? cur.serverDbMs,
				serverTotalMs: payload.diag?.totalServerMs ?? cur.serverTotalMs,
				socketDeliveryMs: role === "client" && deliveryMs !== null ? deliveryMs : cur.socketDeliveryMs,
				obsDeliveryMs: role === "obs" && deliveryMs !== null ? deliveryMs : cur.obsDeliveryMs,
				endToEndMs: Math.max(0, now - cur.clickAtMs)
			};
			state.lastEndToEndMs = next.endToEndMs;
			state.traces = [
				...state.traces.slice(0, idx),
				next,
				...state.traces.slice(idx + 1)
			];
		}
	}
	notify();
}
function measureSocketRtt(socket) {
	return new Promise((resolve, reject) => {
		if (!socket.connected) {
			reject(/* @__PURE__ */ new Error("Socket disconnected"));
			return;
		}
		const sentAt = Date.now();
		let settled = false;
		const timer = window.setTimeout(() => {
			if (!settled) {
				settled = true;
				reject(/* @__PURE__ */ new Error("Ping timed out"));
			}
		}, 4e3);
		socket.emit("diag:ping", { clientSentAtMs: sentAt }, (ack) => {
			if (settled) return;
			settled = true;
			window.clearTimeout(timer);
			const rttMs = Math.max(0, Date.now() - sentAt);
			const transport = ack?.transport || state.transport || "unknown";
			state.lastPingRttMs = rttMs;
			if (transport && transport !== "unknown") state.transport = transport;
			notify();
			resolve({
				rttMs,
				transport
			});
		});
	});
}
function clearDiagTraces() {
	state.traces = [];
	notify();
}
function useRealtimeDiagnostics() {
	const [snap, setSnap] = (0, import_react.useState)(() => ({
		...state,
		traces: [...state.traces]
	}));
	(0, import_react.useEffect)(() => {
		const listener = (next) => setSnap(next);
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	}, []);
	return snap;
}
// src/services/socket/socketClient.ts
var socketInstance = null;
var lifecycleListenersAttached = false;
var feedRoomRefCount = 0;
var communityRoomRefCount = 0;
var dmPresenceRoomRefCount = 0;
var matchRoomRefCounts = /* @__PURE__ */ new Map();
var streamRoomRefCounts = /* @__PURE__ */ new Map();
function emitRoomJoinWithAck(sock, event, cleanId, refMap, attempt = 0) {
	if (!sock.connected || (refMap.get(cleanId) || 0) <= 0) return;
	sock.emit(event, cleanId, (res) => {
		if (res?.ok) return;
		if (attempt < 2 && sock.connected && (refMap.get(cleanId) || 0) > 0 && typeof window !== "undefined") window.setTimeout(() => {
			emitRoomJoinWithAck(sock, event, cleanId, refMap, attempt + 1);
		}, 350 * (attempt + 1));
	});
}
function getSocketTransportName(socket = socketInstance) {
	try {
		return (socket?.io?.engine)?.transport?.name || (socket?.connected ? "connected" : "disconnected");
	} catch {
		return socket?.connected ? "connected" : "disconnected";
	}
}
function retainMatchRoom(matchId) {
	const cleanId = typeof matchId === "string" ? matchId.trim() : "";
	if (!cleanId) return () => {};
	const sock = getSocketClient();
	const nextCount = (matchRoomRefCounts.get(cleanId) || 0) + 1;
	matchRoomRefCounts.set(cleanId, nextCount);
	if (nextCount === 1 && sock.connected) emitRoomJoinWithAck(sock, "match:join", cleanId, matchRoomRefCounts);
	let released = false;
	return () => {
		if (released) return;
		released = true;
		const prev = matchRoomRefCounts.get(cleanId) || 0;
		const remaining = Math.max(0, prev - 1);
		if (remaining === 0) {
			matchRoomRefCounts.delete(cleanId);
			if (socketInstance?.connected && (streamRoomRefCounts.get(cleanId) || 0) === 0) socketInstance.emit("match:leave", cleanId);
		} else matchRoomRefCounts.set(cleanId, remaining);
	};
}
function retainStreamRoom(streamId) {
	const cleanId = typeof streamId === "string" ? streamId.trim() : "";
	if (!cleanId) return () => {};
	const sock = getSocketClient();
	const nextCount = (streamRoomRefCounts.get(cleanId) || 0) + 1;
	streamRoomRefCounts.set(cleanId, nextCount);
	if (nextCount === 1 && sock.connected) emitRoomJoinWithAck(sock, "stream:join", cleanId, streamRoomRefCounts);
	let released = false;
	return () => {
		if (released) return;
		released = true;
		const prev = streamRoomRefCounts.get(cleanId) || 0;
		const remaining = Math.max(0, prev - 1);
		if (remaining === 0) {
			streamRoomRefCounts.delete(cleanId);
			if (socketInstance?.connected) {
				socketInstance.emit("stream:leave", cleanId);
				if ((matchRoomRefCounts.get(cleanId) || 0) > 0) emitRoomJoinWithAck(socketInstance, "match:join", cleanId, matchRoomRefCounts);
			}
		} else streamRoomRefCounts.set(cleanId, remaining);
	};
}
function retainFeedRoom() {
	const sock = getSocketClient();
	feedRoomRefCount += 1;
	if (feedRoomRefCount === 1 && sock.connected) sock.emit("feed:join");
	let released = false;
	return () => {
		if (released) return;
		released = true;
		feedRoomRefCount = Math.max(0, feedRoomRefCount - 1);
		if (feedRoomRefCount === 0 && socketInstance?.connected) socketInstance.emit("feed:leave");
	};
}
function retainCommunityRoom() {
	const sock = getSocketClient();
	communityRoomRefCount += 1;
	if (communityRoomRefCount === 1 && sock.connected) sock.emit("community:join");
	let released = false;
	return () => {
		if (released) return;
		released = true;
		communityRoomRefCount = Math.max(0, communityRoomRefCount - 1);
		if (communityRoomRefCount === 0 && socketInstance?.connected) socketInstance.emit("community:leave");
	};
}
function retainDmPresenceRoom() {
	const sock = getSocketClient();
	dmPresenceRoomRefCount += 1;
	if (dmPresenceRoomRefCount === 1 && sock.connected) sock.emit("dm:presence:join");
	let released = false;
	return () => {
		if (released) return;
		released = true;
		dmPresenceRoomRefCount = Math.max(0, dmPresenceRoomRefCount - 1);
		if (dmPresenceRoomRefCount === 0 && socketInstance?.connected) socketInstance.emit("dm:presence:leave");
	};
}
function getSocketClient() {
	if (!socketInstance) {
		const socketOrigin = getSocketOrigin() || API_ORIGIN;
		const opts = {
			path: "/socket.io",
			transports: ["websocket", "polling"],
			upgrade: true,
			rememberUpgrade: true,
			reconnection: true,
			reconnectionAttempts: 1e400,
			reconnectionDelay: 1e3,
			reconnectionDelayMax: 1e4,
			randomizationFactor: .5,
			timeout: 15e3,
			autoConnect: true
		};
		socketInstance = socketOrigin ? lookup(socketOrigin, opts) : lookup(opts);
		if (!lifecycleListenersAttached) {
			lifecycleListenersAttached = true;
			const sock = socketInstance;
			const syncTransport = () => {
				updateSocketDiagState({
					socketConnected: sock.connected,
					transport: getSocketTransportName(sock)
				});
			};
			sock.on("connect", () => {
				markServerAwake();
				syncTransport();
				if (feedRoomRefCount > 0) sock.emit("feed:join");
				if (communityRoomRefCount > 0) sock.emit("community:join");
				if (dmPresenceRoomRefCount > 0) sock.emit("dm:presence:join");
				for (const [cleanId, count] of matchRoomRefCounts.entries()) if (count > 0) emitRoomJoinWithAck(sock, "match:join", cleanId, matchRoomRefCounts);
				for (const [cleanId, count] of streamRoomRefCounts.entries()) if (count > 0) emitRoomJoinWithAck(sock, "stream:join", cleanId, streamRoomRefCounts);
				try {
					(sock?.io?.engine)?.on?.("upgrade", () => {
						syncTransport();
					});
				} catch {}
			});
			sock.on("disconnect", () => {
				updateSocketDiagState({
					socketConnected: false,
					transport: "disconnected"
				});
			});
			sock.on("live:started", (payload) => syncStreamLifecycleInViewerCache("started", payload));
			sock.on("live:updated", (payload) => syncStreamLifecycleInViewerCache("updated", payload));
			sock.on("live:ended", (payload) => syncStreamLifecycleInViewerCache("ended", payload));
			sock.on("live:deleted", (payload) => syncStreamLifecycleInViewerCache("deleted", payload));
			try {
				sock.io?.on?.("reconnect", () => {
					updateSocketDiagState({
						socketConnected: sock.connected,
						transport: getSocketTransportName(sock),
						incrementReconnect: true
					});
				});
			} catch {}
			if (typeof window !== "undefined") window.addEventListener("online", () => {
				if (!sock.connected) sock.connect();
			});
			if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
				if (document.visibilityState === "visible" && (typeof navigator === "undefined" || navigator.onLine) && !sock.connected) sock.connect();
			});
		}
	}
	return socketInstance;
}
export { setCachedViewerData as _, retainMatchRoom as a, completeScoreTraceApi as c, recordSocketDiagEvent as d, setDeepTracingEnabled as f, pickFresherScore as g, getCachedViewerData as h, retainFeedRoom as i, getDiagRequestHeaders as l, useRealtimeDiagnostics as m, retainCommunityRoom as n, retainStreamRoom as o, startScoreTrace as p, retainDmPresenceRoom as r, clearDiagTraces as s, getSocketClient as t, measureSocketRtt as u };
