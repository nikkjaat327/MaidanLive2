import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { gr as normalizeEventAnimationsConfig, tr as BROADCAST_EVENT_KEYS } from "./index-DPk2Ckn0.js";
import { a as retainMatchRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
// src/hooks/useBroadcastEventQueue.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var VALID_EVENT_KEY_SET = new Set(BROADCAST_EVENT_KEYS);
function useBroadcastEventQueue({ matchId, overlayConfig, allowLiveSocket = true }) {
	const [queue, setQueue] = (0, import_react.useState)([]);
	const [stagedItem, setStagedItem] = (0, import_react.useState)(null);
	const [eventPhase, setEventPhase] = (0, import_react.useState)("idle");
	const seenEventIdsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const eventAnimationsRef = (0, import_react.useRef)(normalizeEventAnimationsConfig(overlayConfig?.eventAnimations));
	const phaseRef = (0, import_react.useRef)("idle");
	const timersRef = (0, import_react.useRef)([]);
	phaseRef.current = eventPhase;
	const clearPhaseTimers = (0, import_react.useCallback)(() => {
		for (const id of timersRef.current) window.clearTimeout(id);
		timersRef.current = [];
	}, []);
	(0, import_react.useEffect)(() => {
		eventAnimationsRef.current = normalizeEventAnimationsConfig(overlayConfig?.eventAnimations);
	}, [overlayConfig?.eventAnimations]);
	(0, import_react.useEffect)(() => {
		return () => {
			clearPhaseTimers();
		};
	}, [clearPhaseTimers]);
	(0, import_react.useEffect)(() => {
		clearPhaseTimers();
		seenEventIdsRef.current.clear();
		setQueue([]);
		setStagedItem(null);
		setEventPhase("idle");
	}, [matchId, clearPhaseTimers]);
	const enqueuePayload = (0, import_react.useCallback)((payload, options) => {
		if (!payload || !VALID_EVENT_KEY_SET.has(payload.eventKey)) return;
		const rule = eventAnimationsRef.current[payload.eventKey];
		if (!options?.bypassEnabledCheck && rule && rule.enabled === false) return;
		if (!options?.bypassDedup && payload.eventId) {
			if (seenEventIdsRef.current.has(payload.eventId)) return;
			seenEventIdsRef.current.add(payload.eventId);
			if (seenEventIdsRef.current.size > 300) {
				const oldest = seenEventIdsRef.current.values().next().value;
				if (oldest) seenEventIdsRef.current.delete(oldest);
			}
		}
		setQueue((prev) => [...prev.slice(-14), payload]);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!allowLiveSocket || !matchId) return;
		const socket = getSocketClient();
		const releaseMatch = retainMatchRoom(matchId);
		const handleEventAnimation = (payload) => {
			if (!payload) return;
			if (payload.streamId && String(payload.streamId) !== String(matchId)) return;
			enqueuePayload(payload);
		};
		socket.on("broadcast:event_animation", handleEventAnimation);
		return () => {
			releaseMatch();
			socket.off("broadcast:event_animation", handleEventAnimation);
		};
	}, [
		allowLiveSocket,
		matchId,
		enqueuePayload
	]);
	(0, import_react.useEffect)(() => {
		if (eventPhase !== "idle" || stagedItem || queue.length === 0) return;
		const [next, ...rest] = queue;
		const durationSec = eventAnimationsRef.current[next.eventKey]?.durationSeconds ?? 4;
		const durationMs = Math.max(1500, Math.min(15e3, Math.round(durationSec * 1e3)));
		setQueue(rest);
		setStagedItem({
			payload: next,
			durationMs,
			instanceKey: `${next.eventId || next.eventKey}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			sticky: false
		});
		setEventPhase("scoreboard_exit");
	}, [
		eventPhase,
		stagedItem,
		queue
	]);
	(0, import_react.useEffect)(() => {
		clearPhaseTimers();
		if (eventPhase === "scoreboard_exit" && stagedItem) {
			const id = window.setTimeout(() => {
				setEventPhase("event_active");
			}, 280);
			timersRef.current.push(id);
			return clearPhaseTimers;
		}
		if (eventPhase === "event_active" && stagedItem && !stagedItem.sticky) {
			const holdMs = Math.max(500, stagedItem.durationMs - 320);
			const id = window.setTimeout(() => {
				setEventPhase("event_exit");
			}, holdMs);
			timersRef.current.push(id);
			return clearPhaseTimers;
		}
		if (eventPhase === "event_exit") {
			const id = window.setTimeout(() => {
				setStagedItem(null);
				setEventPhase("scoreboard_enter");
			}, 320);
			timersRef.current.push(id);
			return clearPhaseTimers;
		}
		if (eventPhase === "scoreboard_enter") {
			const id = window.setTimeout(() => {
				setEventPhase("idle");
			}, 300);
			timersRef.current.push(id);
			return clearPhaseTimers;
		}
		return clearPhaseTimers;
	}, [
		eventPhase,
		stagedItem,
		clearPhaseTimers
	]);
	const triggerLocalPreview = (0, import_react.useCallback)((payload, replaceCurrent = true, options) => {
		if (replaceCurrent) {
			clearPhaseTimers();
			setQueue([]);
			const sticky = Boolean(options?.sticky);
			const replayEntry = options?.replayEntry !== false;
			const durationSec = eventAnimationsRef.current[payload.eventKey]?.durationSeconds ?? 4;
			const durationMs = typeof options?.durationMsOverride === "number" ? Math.max(1100, Math.min(15e3, Math.round(options.durationMsOverride))) : Math.max(1500, Math.min(15e3, Math.round(durationSec * 1e3)));
			const currentPhase = phaseRef.current;
			setStagedItem((prev) => {
				const keepInstance = !replayEntry && prev && prev.payload.eventKey === payload.eventKey && sticky;
				return {
					payload,
					durationMs,
					sticky,
					instanceKey: keepInstance ? prev.instanceKey : `preview-${payload.eventKey}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
				};
			});
			if (currentPhase === "event_active") setEventPhase("event_active");
			else setEventPhase("scoreboard_exit");
			return;
		}
		enqueuePayload(payload, {
			bypassEnabledCheck: true,
			bypassDedup: true
		});
	}, [enqueuePayload, clearPhaseTimers]);
	const clearQueue = (0, import_react.useCallback)(() => {
		clearPhaseTimers();
		setQueue([]);
		setStagedItem(null);
		if (phaseRef.current !== "idle") setEventPhase("scoreboard_enter");
	}, [clearPhaseTimers]);
	return {
		activeItem: eventPhase === "event_active" || eventPhase === "event_exit" ? stagedItem : null,
		isExiting: eventPhase === "event_exit",
		eventPhase,
		queueLength: queue.length,
		triggerLocalPreview,
		clearQueue
	};
}
export { useBroadcastEventQueue as t };
