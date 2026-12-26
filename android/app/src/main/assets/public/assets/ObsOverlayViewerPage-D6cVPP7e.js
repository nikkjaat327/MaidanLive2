import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cr as ExternalLink, E as Tv, Hi as ArrowLeftRight, Q as SlidersHorizontal, Qn as GripHorizontal, Sn as LocateFixed, Wr as Clock, a as X, bn as Lock, bt as RotateCcw, en as Minus, li as Check, pn as Maximize2, w as Undo2 } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, l as useLocation, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as useObsOverlay } from "./useObsOverlay-DBZaZMw0.js";
import { l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { Bt as JioHotstarFullScoreboard, Cn as OVERLAY_POSITIONS, Dn as PRESET_SCALE_MULTIPLIERS, Fr as dispatchTabChangedEvent, Hn as resolveEffectiveOverlayConfig, Ht as TimeoutFullscreenSponsorAd, Ir as useBroadcastPreview, It as offlineScoreService, Jt as HotstarBroadcastOverlay, Nn as applyOverlayQueryParams, Rt as resolveMatchTimeoutState, Sn as OVERLAY_MODES, Tn as OVERLAY_SLIDER_BOUNDS, Tr as scoreboardService, Un as resolveScoreboardVisibilityDecision, Ut as BroadcastSponsorAdBanner, Xt as BroadcastEventAnimationLayer, an as deriveShortTeamName, rn as STANDARD_MATCH_STATUSES, sn as BroadcastBrandLogoBug, wn as OVERLAY_SCALES, zn as normalizeOverlayConfig, zt as resolveTimeoutOverlayDecision } from "./index-DPk2Ckn0.js";
import { o as ObsGraphicsLayer, r as computeObsLayoutBoxes } from "./obsLayoutGeometry-DF9mZPei.js";
import { t as LiveMvpBroadcastOverlay } from "./LiveMvpBroadcastOverlay-BR_JzryN.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { t as ClearableNumberInput } from "./ClearableNumberInput-9sl_8Yau.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { c as formatCricketOvers, g as normalizeCricketDetails, h as isCricketScoringLocked, i as computeCricketChaseState } from "./cricketScoring-C4pU0HTA.js";
import { c as normalizeVolleyballDetails, s as isVolleyballScoringLocked } from "./volleyballScoring-CIjS47Ym.js";
import { t as isMatchCompletedLocked } from "./matchCompletionLock-DZJ9rMiT.js";
import { t as ScoreboardStyleSelector } from "./ScoreboardStyleSelector-cp95Q86q.js";
import { t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as obsStudioService } from "./obsStudioService-ijHJN0cB.js";
import { t as MultiCamSplitBorders } from "./MultiCamSplitBorders-DLN7HcpO.js";
import { t as useBroadcastEventQueue } from "./useBroadcastEventQueue-wQ3AK7Mb.js";
// src/components/obs/DraggableObsScorePanel.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_PANEL_WIDTH = 404;
var DEFAULT_PANEL_HEIGHT = 480;
var MIN_PANEL_WIDTH = 300;
var MIN_PANEL_HEIGHT = 260;
var EDGE_MARGIN = 14;
function makeClientEventId(prefix) {
	return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function clampSize(sz) {
	if (typeof window === "undefined") return sz;
	const maxW = Math.max(MIN_PANEL_WIDTH, window.innerWidth - 28);
	const maxH = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - 28);
	return {
		width: Math.round(Math.min(maxW, Math.max(Math.min(MIN_PANEL_WIDTH, maxW), sz.width))),
		height: Math.round(Math.min(maxH, Math.max(Math.min(MIN_PANEL_HEIGHT, maxH), sz.height)))
	};
}
function getDefaultSize() {
	return clampSize({
		width: DEFAULT_PANEL_WIDTH,
		height: DEFAULT_PANEL_HEIGHT
	});
}
function clampToViewport(pt, panelEl, sizeOverride) {
	if (typeof window === "undefined") return pt;
	const width = sizeOverride?.width || panelEl?.offsetWidth || Math.min(DEFAULT_PANEL_WIDTH, window.innerWidth - 28);
	const height = sizeOverride?.height || panelEl?.offsetHeight || Math.min(DEFAULT_PANEL_HEIGHT, window.innerHeight - 28);
	const maxX = Math.max(EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN);
	const maxY = Math.max(EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN);
	return {
		x: Math.round(Math.min(maxX, Math.max(EDGE_MARGIN, pt.x))),
		y: Math.round(Math.min(maxY, Math.max(EDGE_MARGIN, pt.y)))
	};
}
function computeDefaultPosition(overlayPosition, panelEl, sizeOverride) {
	if (typeof window === "undefined") return {
		x: 24,
		y: 24
	};
	const width = sizeOverride?.width || panelEl?.offsetWidth || Math.min(DEFAULT_PANEL_WIDTH, window.innerWidth - 28);
	const height = sizeOverride?.height || panelEl?.offsetHeight || Math.min(DEFAULT_PANEL_HEIGHT, window.innerHeight - 28);
	const dockLeft = overlayPosition === "bottom-right";
	const dockTop = overlayPosition === "bottom-right" && overlayPosition.startsWith("bottom") && window.innerHeight < 700;
	return clampToViewport({
		x: dockLeft ? EDGE_MARGIN : window.innerWidth - width - EDGE_MARGIN,
		y: dockTop ? EDGE_MARGIN : window.innerHeight - height - EDGE_MARGIN
	}, panelEl, sizeOverride);
}
function DraggableObsScorePanel({ stream, score, overlayPosition, overlayConfig, onOverlayConfigChange, onScoreChange, onStreamChange, onRefresh, onClose }) {
	const panelRef = (0, import_react.useRef)(null);
	const [size, setSize] = (0, import_react.useState)(() => getDefaultSize());
	const sizeRef = (0, import_react.useRef)(size);
	sizeRef.current = size;
	const dragStateRef = (0, import_react.useRef)({
		mode: "none",
		dir: "se",
		pointerId: -1,
		startX: 0,
		startY: 0,
		originX: 0,
		originY: 0,
		originW: DEFAULT_PANEL_WIDTH,
		originH: DEFAULT_PANEL_HEIGHT
	});
	const [isDragging, setIsDragging] = (0, import_react.useState)(false);
	const [hasCustomPos, setHasCustomPos] = (0, import_react.useState)(false);
	const [pos, setPos] = (0, import_react.useState)(() => computeDefaultPosition(overlayPosition, null, size));
	const posRef = (0, import_react.useRef)(pos);
	posRef.current = pos;
	const [activeTab, setActiveTabState] = (0, import_react.useState)("manual");
	const { triggerOverlayPreview } = useBroadcastPreview();
	const setActiveTab = (0, import_react.useCallback)((tab) => {
		setActiveTabState(tab);
		dispatchTabChangedEvent(`draggable_panel_${tab}`);
	}, []);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [reopeningMatch, setReopeningMatch] = (0, import_react.useState)(false);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const overlaySliderDebounceRef = (0, import_react.useRef)(null);
	const pendingOverlaySliderRef = (0, import_react.useRef)({});
	const sport = score?.sportType || stream.gameName || "Other";
	const nameA = stream.teamAName || "Team A";
	const nameB = stream.teamBName || "Team B";
	const shortA = deriveShortTeamName(nameA, "TMA");
	const shortB = deriveShortTeamName(nameB, "TMB");
	const cricketDetails = (0, import_react.useMemo)(() => normalizeCricketDetails(score?.sportSpecificDetails || {}), [score?.sportSpecificDetails]);
	const matchCompletionLock = (0, import_react.useMemo)(() => isMatchCompletedLocked(stream, score), [stream, score]);
	const cricketLock = (0, import_react.useMemo)(() => isCricketScoringLocked(cricketDetails), [cricketDetails]);
	const volleyballLock = (0, import_react.useMemo)(() => sport === "Volleyball" ? isVolleyballScoringLocked(score?.sportSpecificDetails, score?.resultStatus) : {
		locked: false,
		reason: ""
	}, [
		sport,
		score?.sportSpecificDetails,
		score?.resultStatus
	]);
	const isScoreLocked = volleyballLock.locked || matchCompletionLock.locked;
	const effectiveCricketEventsLocked = cricketLock.locked || matchCompletionLock.locked;
	const cricketChase = (0, import_react.useMemo)(() => computeCricketChaseState(cricketDetails, nameA, nameB), [
		cricketDetails,
		nameA,
		nameB
	]);
	const timeoutInfo = (0, import_react.useMemo)(() => resolveMatchTimeoutState(stream, score), [stream, score]);
	const [manualTeamAScore, setManualTeamAScore] = (0, import_react.useState)(score?.teamAScore ?? 0);
	const [manualTeamBScore, setManualTeamBScore] = (0, import_react.useState)(score?.teamBScore ?? 0);
	const [cricketSide, setCricketSide] = (0, import_react.useState)(cricketDetails.battingTeam || "A");
	const [manualRuns, setManualRuns] = (0, import_react.useState)(cricketDetails.battingTeam === "B" ? cricketDetails.teamBRuns : cricketDetails.teamARuns);
	const [manualWickets, setManualWickets] = (0, import_react.useState)(cricketDetails.battingTeam === "B" ? cricketDetails.teamBWickets : cricketDetails.teamAWickets);
	const [manualBalls, setManualBalls] = (0, import_react.useState)(cricketDetails.battingTeam === "B" ? cricketDetails.teamBBalls : cricketDetails.teamABalls);
	const [manualTarget, setManualTarget] = (0, import_react.useState)(cricketDetails.target || 0);
	(0, import_react.useEffect)(() => {
		setManualTeamAScore(score?.teamAScore ?? 0);
		setManualTeamBScore(score?.teamBScore ?? 0);
	}, [score?.teamAScore, score?.teamBScore]);
	(0, import_react.useEffect)(() => {
		const active = cricketDetails.battingTeam || "A";
		setCricketSide(active);
		setManualRuns(active === "B" ? cricketDetails.teamBRuns : cricketDetails.teamARuns);
		setManualWickets(active === "B" ? cricketDetails.teamBWickets : cricketDetails.teamAWickets);
		setManualBalls(active === "B" ? cricketDetails.teamBBalls : cricketDetails.teamABalls);
		setManualTarget(cricketDetails.target || 0);
	}, [cricketDetails]);
	(0, import_react.useEffect)(() => {
		const syncBounds = () => {
			const nextSize = clampSize(sizeRef.current);
			setSize(nextSize);
			setPos((prev) => hasCustomPos ? clampToViewport(prev, panelRef.current, nextSize) : computeDefaultPosition(overlayPosition, panelRef.current, nextSize));
		};
		syncBounds();
		window.addEventListener("resize", syncBounds);
		return () => window.removeEventListener("resize", syncBounds);
	}, [
		hasCustomPos,
		overlayPosition,
		activeTab,
		sport
	]);
	const handleHeaderPointerDown = (0, import_react.useCallback)((e) => {
		if (e.button !== 0) return;
		if (e.target instanceof Element && e.target.closest("button, input, select, a, label")) return;
		e.preventDefault();
		dragStateRef.current = {
			mode: "drag",
			dir: "se",
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			originX: posRef.current.x,
			originY: posRef.current.y,
			originW: sizeRef.current.width,
			originH: sizeRef.current.height
		};
		setIsDragging(true);
	}, []);
	const handleResizePointerDown = (0, import_react.useCallback)((dir) => (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		e.stopPropagation();
		dragStateRef.current = {
			mode: "resize",
			dir,
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			originX: posRef.current.x,
			originY: posRef.current.y,
			originW: sizeRef.current.width,
			originH: sizeRef.current.height
		};
		setIsDragging(true);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!isDragging) return;
		const onPointerMove = (e) => {
			const state = dragStateRef.current;
			if (state.mode === "none" || e.pointerId !== state.pointerId) return;
			const dx = e.clientX - state.startX;
			const dy = e.clientY - state.startY;
			setHasCustomPos(true);
			if (state.mode === "drag") {
				setPos(clampToViewport({
					x: state.originX + dx,
					y: state.originY + dy
				}, panelRef.current, sizeRef.current));
				return;
			}
			const maxW = Math.max(MIN_PANEL_WIDTH, window.innerWidth - 28);
			const maxH = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - 28);
			let nextX = state.originX;
			let nextW = state.originW;
			let nextH = state.originH;
			if (state.dir === "e" || state.dir === "se") nextW = Math.max(MIN_PANEL_WIDTH, Math.min(maxW, state.originW + dx));
			if (state.dir === "w" || state.dir === "sw") {
				const proposedW = Math.max(MIN_PANEL_WIDTH, Math.min(maxW, state.originW - dx));
				const deltaW = state.originW - proposedW;
				nextX = Math.max(EDGE_MARGIN, state.originX + deltaW);
				nextW = state.originX + state.originW - nextX;
			}
			if (state.dir === "s" || state.dir === "se" || state.dir === "sw") nextH = Math.max(MIN_PANEL_HEIGHT, Math.min(maxH, state.originH + dy));
			const clampedSize = clampSize({
				width: nextW,
				height: nextH
			});
			setSize(clampedSize);
			setPos(clampToViewport({
				x: nextX,
				y: state.originY
			}, panelRef.current, clampedSize));
		};
		const stopDragging = (e) => {
			const state = dragStateRef.current;
			if (state.mode === "none" || e.pointerId !== state.pointerId) return;
			state.mode = "none";
			setIsDragging(false);
		};
		window.addEventListener("pointermove", onPointerMove);
		window.addEventListener("pointerup", stopDragging);
		window.addEventListener("pointercancel", stopDragging);
		return () => {
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("pointerup", stopDragging);
			window.removeEventListener("pointercancel", stopDragging);
		};
	}, [isDragging]);
	function handleResetPosition() {
		const defSize = getDefaultSize();
		setSize(defSize);
		setHasCustomPos(false);
		setPos(computeDefaultPosition(overlayPosition, panelRef.current, defSize));
	}
	function handleSelectCricketSide(side) {
		setCricketSide(side);
		setManualRuns(side === "B" ? cricketDetails.teamBRuns : cricketDetails.teamARuns);
		setManualWickets(side === "B" ? cricketDetails.teamBWickets : cricketDetails.teamAWickets);
		setManualBalls(side === "B" ? cricketDetails.teamBBalls : cricketDetails.teamABalls);
	}
	async function submitPatch(payload) {
		if (matchCompletionLock.locked) {
			setFeedback({
				type: "error",
				text: matchCompletionLock.reason
			});
			return;
		}
		try {
			setBusy(true);
			setFeedback(null);
			const res = await offlineScoreService.submitScorePatch(stream.id, payload, score);
			if (res.score) onScoreChange(res.score);
			onRefresh?.();
			setFeedback({
				type: "success",
				text: res.queued ? `Cached offline (${payload.action})` : payload.action
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Failed to adjust score.")
			});
		} finally {
			setBusy(false);
		}
	}
	async function submitEvent(action, successFallback, sportTypeOverride) {
		if (matchCompletionLock.locked) {
			setFeedback({
				type: "error",
				text: matchCompletionLock.reason
			});
			return;
		}
		try {
			setBusy(true);
			setFeedback(null);
			const res = await offlineScoreService.submitScoreEvent(stream.id, {
				clientEventId: makeClientEventId("obs_panel"),
				sportType: sportTypeOverride || sport,
				action
			}, score);
			if (res.score) onScoreChange(res.score);
			onRefresh?.();
			setFeedback({
				type: "success",
				text: res.queued ? `Cached offline (${successFallback})` : res.historyItem?.action || successFallback
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Failed to record score event.")
			});
		} finally {
			setBusy(false);
		}
	}
	async function handleUndo() {
		if (matchCompletionLock.locked) {
			setFeedback({
				type: "error",
				text: matchCompletionLock.reason
			});
			return;
		}
		try {
			setBusy(true);
			setFeedback(null);
			const res = await scoreboardService.undoScore(stream.id);
			onScoreChange(res.score);
			onRefresh?.();
			setFeedback({
				type: "success",
				text: `Undid: ${res.undoneAction}`
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Nothing to undo.")
			});
		} finally {
			setBusy(false);
		}
	}
	async function handleOpenMatchAgain() {
		try {
			setReopeningMatch(true);
			setFeedback(null);
			const res = await scoreboardService.reopenMatch(stream.id);
			if (res.score) onScoreChange(res.score);
			if (res.stream) onStreamChange?.(res.stream);
			onRefresh?.();
			setFeedback({
				type: "success",
				text: "Match reopened — scores preserved and scoring unlocked."
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Failed to reopen match.")
			});
		} finally {
			setReopeningMatch(false);
		}
	}
	async function handleTimeoutAction(side) {
		if (matchCompletionLock.locked) {
			setFeedback({
				type: "error",
				text: matchCompletionLock.reason
			});
			return;
		}
		try {
			setBusy(true);
			setFeedback(null);
			if (sport === "Kabaddi") {
				const res = await scoreboardService.controlKabaddiClock(stream.id, side === "END" ? { type: "END_TIMEOUT" } : {
					type: "START_TIMEOUT",
					team: side
				});
				if (res?.score) onScoreChange(res.score);
			} else {
				const nextStatus = side === "END" ? "LIVE" : `${side === "A" ? nameA : nameB} TIMEOUT`;
				const res = await offlineScoreService.submitScorePatch(stream.id, {
					matchStatus: nextStatus,
					action: side === "END" ? "Resumed Live" : `Timeout (${side === "A" ? shortA : shortB})`,
					allowLockedOverride: true
				}, score);
				if (res.score) onScoreChange(res.score);
			}
			onRefresh?.();
			setFeedback({
				type: "success",
				text: side === "END" ? "Timeout ended — Match Live" : `${side === "A" ? shortA : shortB} Timeout Active`
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Failed to update timeout.")
			});
		} finally {
			setBusy(false);
		}
	}
	async function applyManualCricketScore(next) {
		const side = next.side ?? cricketSide;
		const runs = Math.max(0, Math.floor(next.runs ?? manualRuns));
		const wickets = Math.max(0, Math.min(10, Math.floor(next.wickets ?? manualWickets)));
		const balls = Math.max(0, Math.floor(next.balls ?? manualBalls));
		const target = Math.max(0, Math.floor(next.target ?? manualTarget));
		setManualRuns(runs);
		setManualWickets(wickets);
		setManualBalls(balls);
		setManualTarget(target);
		const updatedDetails = {
			...cricketDetails,
			battingTeam: side,
			...side === "A" ? {
				teamARuns: runs,
				teamAWickets: wickets,
				teamABalls: balls,
				teamAOvers: formatCricketOvers(balls)
			} : {
				teamBRuns: runs,
				teamBWickets: wickets,
				teamBBalls: balls,
				teamBOvers: formatCricketOvers(balls)
			},
			...target > 0 ? { target } : {}
		};
		await submitPatch({
			teamAScore: side === "A" ? runs : cricketDetails.teamARuns,
			teamBScore: side === "B" ? runs : cricketDetails.teamBRuns,
			sportSpecificDetails: updatedDetails,
			action: next.label || `Manual: ${side === "A" ? shortA : shortB} ${runs}/${wickets} (${formatCricketOvers(balls)} ov)`,
			allowLockedOverride: true
		});
	}
	async function applyManualGenericScore(nextA, nextB, actionLabel) {
		const safeA = Math.max(0, Math.floor(nextA));
		const safeB = Math.max(0, Math.floor(nextB));
		setManualTeamAScore(safeA);
		setManualTeamBScore(safeB);
		await submitPatch({
			teamAScore: safeA,
			teamBScore: safeB,
			action: actionLabel || `Manual score: ${shortA} ${safeA} - ${safeB} ${shortB}`,
			allowLockedOverride: true
		});
	}
	(0, import_react.useEffect)(() => {
		return () => {
			if (overlaySliderDebounceRef.current !== null) window.clearTimeout(overlaySliderDebounceRef.current);
		};
	}, []);
	async function applyOverlayPatch(patch, label) {
		if (!overlayConfig || !onOverlayConfigChange) return;
		const prev = overlayConfig;
		const apiPatch = { ...patch };
		if (patch.mode === "hidden") apiPatch.visible = false;
		else if (patch.mode && patch.visible === void 0) apiPatch.visible = true;
		if (patch.visible === true && (patch.mode ?? prev.mode) === "hidden") apiPatch.mode = "full";
		const next = normalizeOverlayConfig({
			...prev,
			...apiPatch
		});
		pendingOverlaySliderRef.current = {};
		onOverlayConfigChange(next);
		triggerOverlayPreview({
			matchId: stream.id,
			stream,
			score,
			config: next,
			sourceTabKey: `draggable_panel_${activeTab}`
		});
		try {
			setBusy(true);
			setFeedback(null);
			const res = await liveStreamService.updateOverlayConfig(stream.id, apiPatch);
			if (res?.overlayConfig) {
				const synced = normalizeOverlayConfig(res.overlayConfig);
				onOverlayConfigChange(synced);
				triggerOverlayPreview({
					matchId: stream.id,
					stream,
					score,
					config: synced,
					sourceTabKey: `draggable_panel_${activeTab}`
				});
			}
			setFeedback({
				type: "success",
				text: label || "Overlay updated live"
			});
		} catch (err) {
			onOverlayConfigChange(prev);
			setFeedback({
				type: "error",
				text: extractApiError(err, "Failed to update overlay.")
			});
		} finally {
			setBusy(false);
		}
	}
	function handleOverlayScaleSlider(val) {
		if (!overlayConfig || !onOverlayConfigChange) return;
		const next = normalizeOverlayConfig({
			...overlayConfig,
			customScale: val
		});
		pendingOverlaySliderRef.current = {
			...pendingOverlaySliderRef.current,
			customScale: val
		};
		onOverlayConfigChange(next);
		triggerOverlayPreview({
			matchId: stream.id,
			stream,
			score,
			config: next,
			sourceTabKey: `draggable_panel_${activeTab}`
		});
		if (overlaySliderDebounceRef.current !== null) window.clearTimeout(overlaySliderDebounceRef.current);
		overlaySliderDebounceRef.current = window.setTimeout(async () => {
			overlaySliderDebounceRef.current = null;
			const patchToSend = { ...pendingOverlaySliderRef.current };
			pendingOverlaySliderRef.current = {};
			if (Object.keys(patchToSend).length === 0) return;
			try {
				setBusy(true);
				const res = await liveStreamService.updateOverlayConfig(stream.id, patchToSend);
				if (res?.overlayConfig) onOverlayConfigChange(normalizeOverlayConfig(res.overlayConfig));
				setFeedback({
					type: "success",
					text: `OBS size ${Math.round(val * 100)}%`
				});
			} catch (err) {
				setFeedback({
					type: "error",
					text: extractApiError(err, "Failed to sync OBS size.")
				});
			} finally {
				setBusy(false);
			}
		}, 160);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		ref: panelRef,
		"aria-label": "Draggable OBS Score Control Panel",
		"data-no-pull-refresh": "true",
		style: {
			transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
			width: size.width,
			height: size.height
		},
		className: `fixed top-0 left-0 z-50 pointer-events-auto flex flex-col overflow-hidden rounded-xl border ${isDragging ? "border-[#EA580C] shadow-[0_24px_48px_rgba(0,0,0,0.65)]" : "border-slate-700/90 shadow-2xl"} bg-slate-950/95 text-slate-100 backdrop-blur-md transition-[border-color] duration-150`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				onPointerDown: handleHeaderPointerDown,
				onDoubleClick: (e) => {
					if (e.target instanceof Element && e.target.closest("button, input, select, a, label")) return;
					handleResetPosition();
				},
				title: "Drag to move · Resize from edges/corners · Double-click to reset",
				className: "shrink-0 px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none touch-none bg-slate-900/75",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GripHorizontal, { className: "w-4 h-4 text-slate-400 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-display text-xs font-bold text-white truncate",
									children: "Admin Score Controls"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-slate-400 truncate",
								children: [
									shortA,
									" vs ",
									shortB,
									" · ",
									sport,
									" · Drag & resize"
								]
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy || matchCompletionLock.locked,
							onClick: handleUndo,
							title: "Undo last score action",
							className: "min-h-[30px] px-2 py-1 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Undo" })]
						}),
						hasCustomPos && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handleResetPosition,
							title: "Reset panel position and size",
							"aria-label": "Reset floating panel position",
							className: "min-h-[30px] w-7 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 inline-flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LocateFixed, { className: "w-3.5 h-3.5" })
						}),
						onClose && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							title: "Minimize control panel",
							"aria-label": "Close floating control panel",
							className: "min-h-[30px] w-7 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 inline-flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setActiveTab("manual"),
									className: `px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${activeTab === "manual" ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
									children: "Manual"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setActiveTab("events"),
									className: `px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${activeTab === "events" ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
									children: "Events"
								}),
								overlayConfig && onOverlayConfigChange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setActiveTab("size"),
									className: `px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${activeTab === "size" ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
									children: "Size & Pos"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: STANDARD_MATCH_STATUSES.includes((score?.matchStatus || "LIVE").toUpperCase()) ? (score?.matchStatus || "LIVE").toUpperCase() : "",
							disabled: busy || isScoreLocked,
							onChange: (e) => {
								if (!e.target.value) return;
								submitPatch({
									matchStatus: e.target.value,
									action: `Status -> ${e.target.value}`,
									allowLockedOverride: sport !== "Volleyball" && !matchCompletionLock.locked
								});
							},
							"aria-label": "Match status",
							className: "min-h-[30px] px-2 py-1 text-[11px] font-semibold rounded-lg border border-slate-700 bg-slate-900 text-slate-200 max-w-[130px] disabled:opacity-40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: score?.matchStatus || "LIVE"
							}), STANDARD_MATCH_STATUSES.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: st,
								children: st
							}, st))]
						})]
					}),
					isScoreLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 font-semibold min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 shrink-0 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "leading-snug",
								children: matchCompletionLock.locked ? matchCompletionLock.reason : volleyballLock.reason
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: reopeningMatch,
							onClick: handleOpenMatchAgain,
							className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reopeningMatch ? "Reopening..." : "OPEN MATCH AGAIN" })]
						})]
					}),
					feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `px-2.5 py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-between gap-2 ${feedback.type === "error" ? "bg-red-500/15 text-red-300 border border-red-500/30" : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: feedback.text
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setFeedback(null),
							className: "text-[10px] opacity-80 hover:opacity-100 shrink-0",
							children: "Hide"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/80",
						children: [
							overlayConfig && onOverlayConfigChange && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy,
								onClick: () => applyOverlayPatch({
									fullScoreboardVisible: !overlayConfig.fullScoreboardVisible,
									...!overlayConfig.fullScoreboardVisible ? { timeoutFullscreenSponsorAdActive: false } : {}
								}, !overlayConfig.fullScoreboardVisible ? "Full Scoreboard ON" : "Full Scoreboard OFF"),
								className: `min-h-[28px] px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 border transition-colors ${overlayConfig.fullScoreboardVisible ? "bg-indigo-600 text-white border-indigo-400" : "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: overlayConfig.fullScoreboardVisible ? "Hide Full Score" : "Full Scoreboard" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy,
								onClick: () => applyOverlayPatch({
									timeoutFullscreenSponsorAdActive: !overlayConfig.timeoutFullscreenSponsorAdActive,
									...!overlayConfig.timeoutFullscreenSponsorAdActive ? { fullScoreboardVisible: false } : {}
								}, !overlayConfig.timeoutFullscreenSponsorAdActive ? "Fullscreen Timeout Ad ON" : "Fullscreen Timeout Ad OFF"),
								className: `min-h-[28px] px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 border transition-colors ${overlayConfig.timeoutFullscreenSponsorAdActive ? "bg-amber-600 text-white border-amber-400" : "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: overlayConfig.timeoutFullscreenSponsorAdActive ? "End Ad" : "Timeout Ad" })]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy || matchCompletionLock.locked,
								onClick: () => handleTimeoutAction("A"),
								className: `min-h-[28px] px-2 py-1 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 border disabled:opacity-40 ${timeoutInfo.isTimeout && timeoutInfo.teamSide === "A" ? "bg-amber-500 text-slate-950 border-amber-300" : "bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [shortA, " TO"] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy || matchCompletionLock.locked,
								onClick: () => handleTimeoutAction("B"),
								className: `min-h-[28px] px-2 py-1 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 border disabled:opacity-40 ${timeoutInfo.isTimeout && timeoutInfo.teamSide === "B" ? "bg-amber-500 text-slate-950 border-amber-300" : "bg-slate-800 text-sky-300 border-slate-700 hover:bg-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [shortB, " TO"] })]
							}),
							timeoutInfo.isTimeout && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busy || matchCompletionLock.locked,
								onClick: () => handleTimeoutAction("END"),
								className: "min-h-[28px] px-2 py-1 rounded-md text-[10px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400 disabled:opacity-40",
								children: "Resume"
							})
						]
					}),
					activeTab === "manual" && sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
						disabled: busy || matchCompletionLock.locked,
						className: "space-y-2.5 disabled:opacity-60",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800",
									children: ["A", "B"].map((side) => {
										const label = side === "A" ? shortA : shortB;
										const runs = side === "A" ? cricketDetails.teamARuns : cricketDetails.teamBRuns;
										const wk = side === "A" ? cricketDetails.teamAWickets : cricketDetails.teamBWickets;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleSelectCricketSide(side),
											className: `px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums font-semibold transition-colors whitespace-nowrap ${cricketSide === side ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-200"}`,
											children: [
												label,
												" ",
												runs,
												"/",
												wk
											]
										}, side);
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] font-mono tabular-nums text-slate-300",
									children: [formatCricketOvers(manualBalls), " ov"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-5 gap-1.5",
								children: [
									{
										delta: -1,
										label: "-1 Run",
										cls: "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
									},
									{
										delta: 1,
										label: "+1",
										cls: "bg-slate-800 hover:bg-slate-700 text-white border-slate-700"
									},
									{
										delta: 2,
										label: "+2",
										cls: "bg-slate-800 hover:bg-slate-700 text-white border-slate-700"
									},
									{
										delta: 4,
										label: "+4",
										cls: "bg-sky-600 hover:bg-sky-500 text-white border-sky-500"
									},
									{
										delta: 6,
										label: "+6",
										cls: "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500"
									}
								].map((btn) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: busy || btn.delta < 0 && manualRuns <= 0,
									onClick: () => applyManualCricketScore({
										runs: Math.max(0, manualRuns + btn.delta),
										label: `${cricketSide === "A" ? shortA : shortB} ${btn.delta > 0 ? `+${btn.delta}` : btn.delta} runs`
									}),
									className: `min-h-[32px] rounded-lg border font-mono tabular-nums text-xs font-bold whitespace-nowrap disabled:opacity-40 ${btn.cls}`,
									children: btn.label
								}, btn.label))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2 rounded-lg border border-slate-800 bg-slate-900/90 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] font-semibold text-slate-400",
												children: "Runs"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 0,
												integer: true,
												value: manualRuns,
												onNumberChange: (next) => setManualRuns(next),
												placeholder: "0",
												"aria-label": "Manual runs",
												className: "w-full min-h-[32px] px-2 py-1 text-sm font-mono tabular-nums font-bold bg-slate-950 border border-slate-700 rounded text-white text-center"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || manualRuns <= 0,
													"aria-label": "Decrease runs",
													onClick: () => applyManualCricketScore({
														runs: Math.max(0, manualRuns - 1),
														label: `${cricketSide === "A" ? shortA : shortB} -1 run`
													}),
													className: "min-h-[28px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 flex items-center justify-center disabled:opacity-40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy,
													"aria-label": "Increase runs",
													onClick: () => applyManualCricketScore({
														runs: manualRuns + 1,
														label: `${cricketSide === "A" ? shortA : shortB} +1 run`
													}),
													className: "min-h-[28px] rounded bg-[#EA580C] hover:bg-orange-600 text-xs font-mono font-bold text-white flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3 h-3" })
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2 rounded-lg border border-slate-800 bg-slate-900/90 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] font-semibold text-slate-400",
												children: "Wickets"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 0,
												max: 10,
												integer: true,
												value: manualWickets,
												onNumberChange: (next) => setManualWickets(next),
												placeholder: "0",
												"aria-label": "Manual wickets",
												className: "w-full min-h-[32px] px-2 py-1 text-sm font-mono tabular-nums font-bold bg-slate-950 border border-slate-700 rounded text-white text-center"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || manualWickets <= 0,
													"aria-label": "Decrease wickets",
													onClick: () => applyManualCricketScore({
														wickets: Math.max(0, manualWickets - 1),
														label: `${cricketSide === "A" ? shortA : shortB} -1 wicket`
													}),
													className: "min-h-[28px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 flex items-center justify-center disabled:opacity-40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || manualWickets >= 10,
													"aria-label": "Increase wickets",
													onClick: () => applyManualCricketScore({
														wickets: Math.min(10, manualWickets + 1),
														label: `${cricketSide === "A" ? shortA : shortB} +1 wicket`
													}),
													className: "min-h-[28px] rounded bg-red-600 hover:bg-red-500 text-xs font-mono font-bold text-white flex items-center justify-center disabled:opacity-40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3 h-3" })
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2 rounded-lg border border-slate-800 bg-slate-900/90 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block text-[10px] font-semibold text-slate-400",
												children: "Legal Balls"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 0,
												integer: true,
												value: manualBalls,
												onNumberChange: (next) => setManualBalls(next),
												placeholder: "0",
												"aria-label": "Manual legal balls",
												className: "w-full min-h-[32px] px-2 py-1 text-sm font-mono tabular-nums font-bold bg-slate-950 border border-slate-700 rounded text-white text-center"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || manualBalls <= 0,
													"aria-label": "Decrease legal balls",
													onClick: () => applyManualCricketScore({
														balls: Math.max(0, manualBalls - 1),
														label: "Adjusted -1 ball"
													}),
													className: "min-h-[28px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 flex items-center justify-center disabled:opacity-40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy,
													"aria-label": "Increase legal balls",
													onClick: () => applyManualCricketScore({
														balls: manualBalls + 1,
														label: "Adjusted +1 ball"
													}),
													className: "min-h-[28px] rounded bg-sky-600 hover:bg-sky-500 text-xs font-mono font-bold text-white flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3 h-3" })
												})]
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 pt-0.5",
								children: [cricketChase.isSecondInnings ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-1.5 text-[11px] text-slate-400",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Target" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
										min: 0,
										integer: true,
										value: manualTarget,
										onNumberChange: (next) => setManualTarget(next),
										placeholder: "0",
										className: "w-16 min-h-[30px] px-1.5 py-0.5 text-xs font-mono tabular-nums bg-slate-950 border border-slate-700 rounded text-white text-center"
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: busy,
									onClick: () => applyManualCricketScore({
										balls: manualBalls + 6,
										label: "Adjusted +1 over (+6 balls)"
									}),
									className: "min-h-[30px] px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-mono font-semibold text-slate-300 whitespace-nowrap",
									children: "+1 Over"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: busy,
									onClick: () => applyManualCricketScore({}),
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Apply Score" })]
								})]
							})
						]
					}),
					activeTab === "manual" && sport !== "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [
							isScoreLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center gap-1.5 text-[11px] text-amber-200 font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Match Completed & Locked. Click OPEN MATCH AGAIN above to edit." })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2.5",
								children: [{
									side: "A",
									label: shortA,
									value: manualTeamAScore,
									setter: setManualTeamAScore,
									accent: "bg-[#EA580C] hover:bg-orange-600"
								}, {
									side: "B",
									label: shortB,
									value: manualTeamBScore,
									setter: setManualTeamBScore,
									accent: "bg-sky-600 hover:bg-sky-500"
								}].map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-lg border border-slate-800 bg-slate-900/90 space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex items-center justify-between text-xs font-semibold text-slate-300",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: tm.label
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
											min: 0,
											integer: true,
											disabled: busy || isScoreLocked,
											value: tm.value,
											onNumberChange: (next) => tm.setter(next),
											placeholder: "0",
											"aria-label": `${tm.label} score`,
											className: "w-full min-h-[36px] px-2 py-1 text-base font-mono tabular-nums font-bold bg-slate-950 border border-slate-700 rounded text-white text-center disabled:opacity-50"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-4 gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || isScoreLocked || tm.value <= 0,
													onClick: () => applyManualGenericScore(tm.side === "A" ? Math.max(0, manualTeamAScore - 1) : manualTeamAScore, tm.side === "B" ? Math.max(0, manualTeamBScore - 1) : manualTeamBScore, `${tm.label} -1`),
													className: "min-h-[30px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 disabled:opacity-40",
													children: "-1"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || isScoreLocked,
													onClick: () => applyManualGenericScore(tm.side === "A" ? manualTeamAScore + 1 : manualTeamAScore, tm.side === "B" ? manualTeamBScore + 1 : manualTeamBScore, `${tm.label} +1`),
													className: `min-h-[30px] rounded text-xs font-mono font-bold text-white disabled:opacity-40 ${tm.accent}`,
													children: "+1"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || isScoreLocked,
													onClick: () => applyManualGenericScore(tm.side === "A" ? manualTeamAScore + 2 : manualTeamAScore, tm.side === "B" ? manualTeamBScore + 2 : manualTeamBScore, `${tm.label} +2`),
													className: "min-h-[30px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-100 disabled:opacity-40",
													children: "+2"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || isScoreLocked,
													onClick: () => applyManualGenericScore(tm.side === "A" ? manualTeamAScore + 3 : manualTeamAScore, tm.side === "B" ? manualTeamBScore + 3 : manualTeamBScore, `${tm.label} +3`),
													className: "min-h-[30px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-100 disabled:opacity-40",
													children: "+3"
												})
											]
										})
									]
								}, tm.side))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: busy || isScoreLocked,
									onClick: () => applyManualGenericScore(manualTeamAScore, manualTeamBScore),
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Apply Score" })]
								})
							})
						]
					}),
					activeTab === "events" && sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [
							cricketLock.locked && !matchCompletionLock.locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5",
								children: [cricketLock.reason, " — use Manual Adjust to edit or open Full Scorer."]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-6 gap-1.5",
								children: [
									0,
									1,
									2,
									3,
									4,
									6
								].map((runs) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: busy || effectiveCricketEventsLocked,
									onClick: () => submitEvent({
										type: "RUNS",
										runs,
										striker: cricketDetails.batsman1 || void 0,
										nonStriker: cricketDetails.batsman2 || void 0,
										bowler: cricketDetails.bowler || void 0
									}, `+${runs} run${runs === 1 ? "" : "s"}`),
									className: `min-h-[36px] rounded-lg border font-mono tabular-nums text-xs font-bold disabled:opacity-40 ${runs === 4 ? "bg-sky-600 hover:bg-sky-500 text-white border-sky-500" : runs === 6 ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500" : "bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700"}`,
									children: runs === 0 ? "0" : `+${runs}`
								}, runs))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-4 gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: busy || effectiveCricketEventsLocked,
										onClick: () => submitEvent({
											type: "WIDE",
											extraRuns: 0,
											striker: cricketDetails.batsman1 || void 0,
											nonStriker: cricketDetails.batsman2 || void 0,
											bowler: cricketDetails.bowler || void 0
										}, "Wide +1"),
										className: "min-h-[34px] rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-mono text-xs font-bold disabled:opacity-40",
										children: "Wd"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: busy || effectiveCricketEventsLocked,
										onClick: () => submitEvent({
											type: "NO_BALL",
											extraRuns: 0,
											batRuns: 0,
											striker: cricketDetails.batsman1 || void 0,
											nonStriker: cricketDetails.batsman2 || void 0,
											bowler: cricketDetails.bowler || void 0
										}, "No Ball +1"),
										className: "min-h-[34px] rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-mono text-xs font-bold disabled:opacity-40",
										children: "NB"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: busy || effectiveCricketEventsLocked,
										onClick: () => submitEvent({
											type: "WICKET",
											wicketType: "CAUGHT",
											dismissedPlayer: cricketDetails.batsman1 || void 0,
											striker: cricketDetails.batsman1 || void 0,
											nonStriker: cricketDetails.batsman2 || void 0,
											bowler: cricketDetails.bowler || void 0
										}, "Wicket"),
										className: "min-h-[34px] rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-40",
										children: "Wicket"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: busy || effectiveCricketEventsLocked,
										onClick: () => submitEvent({ type: "CHANGE_STRIKER" }, "Swapped striker"),
										className: "min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold disabled:opacity-40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Strike" })]
									})
								]
							})
						]
					}),
					activeTab === "events" && sport === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy || isScoreLocked,
							onClick: () => submitEvent({
								type: "GOAL",
								team: "A",
								delta: 1
							}, `${shortA} Goal`, "Football"),
							className: "min-h-[38px] rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-40",
							children: [
								"+1 Goal (",
								shortA,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy || isScoreLocked,
							onClick: () => submitEvent({
								type: "GOAL",
								team: "B",
								delta: 1
							}, `${shortB} Goal`, "Football"),
							className: "min-h-[38px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold disabled:opacity-40",
							children: [
								"+1 Goal (",
								shortB,
								")"
							]
						})]
					}),
					activeTab === "events" && sport === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: ["A", "B"].map((side) => {
							const label = side === "A" ? shortA : shortB;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-semibold text-slate-400",
									children: label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy || isScoreLocked,
											onClick: () => submitEvent({
												type: "ADD_POINTS",
												team: side,
												category: "raidPoints",
												points: 1
											}, `${label} +1 Raid`, "Kabaddi"),
											className: "min-h-[32px] rounded bg-[#EA580C] hover:bg-orange-600 text-white text-[11px] font-bold disabled:opacity-40",
											children: "+1 Raid"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy || isScoreLocked,
											onClick: () => submitEvent({
												type: "ADD_POINTS",
												team: side,
												category: "tacklePoints",
												points: 1
											}, `${label} +1 Tackle`, "Kabaddi"),
											className: "min-h-[32px] rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold disabled:opacity-40",
											children: "+1 Tackle"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy || isScoreLocked,
											onClick: () => submitEvent({
												type: "ADD_POINTS",
												team: side,
												category: "bonusPoints",
												points: 1
											}, `${label} +1 Bonus`, "Kabaddi"),
											className: "min-h-[32px] rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold disabled:opacity-40",
											children: "+1 Bonus"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy || isScoreLocked,
											onClick: () => submitEvent({
												type: "ADD_POINTS",
												team: side,
												category: "superRaids",
												points: 3
											}, `${label} +3 Super`, "Kabaddi"),
											className: "min-h-[32px] rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold disabled:opacity-40",
											children: "+3 Super"
										})
									]
								})]
							}, side);
						})
					}),
					activeTab === "events" && sport === "Volleyball" && (() => {
						const vd = normalizeVolleyballDetails(score?.sportSpecificDetails || {});
						const disabled = busy || isScoreLocked;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								isScoreLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center gap-1.5 text-[11px] text-amber-200 font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Match Completed & Locked. Click OPEN MATCH AGAIN above to edit." })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled,
											onClick: () => submitEvent({
												type: "POINT",
												team: "A",
												delta: 1
											}, `${shortA} +1`, "Volleyball"),
											className: "flex-1 min-h-[36px] rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold whitespace-nowrap disabled:opacity-40",
											children: ["+1 ", shortA]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled,
											onClick: () => submitEvent({
												type: "POINT",
												team: "B",
												delta: 1
											}, `${shortB} +1`, "Volleyball"),
											className: "flex-1 min-h-[36px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap disabled:opacity-40",
											children: ["+1 ", shortB]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled,
											onClick: () => submitEvent({
												type: "SET_SERVING_TEAM",
												team: vd.servingTeam === "A" ? "B" : "A"
											}, "Switched Serve", "Volleyball"),
											className: "min-h-[36px] px-2.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: vd.servingTeam === "A" ? shortA : shortB })]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled,
											onClick: () => submitEvent({
												type: "SET_ADVANTAGE",
												team: vd.advantageTeam === "A" ? null : "A"
											}, `Advantage ${shortA}`, "Volleyball"),
											className: `flex-1 min-h-[32px] px-2 rounded-lg border text-[11px] font-semibold whitespace-nowrap disabled:opacity-40 ${vd.advantageTeam === "A" ? "bg-emerald-600 text-white border-emerald-500" : "border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"}`,
											children: ["ADV ", shortA]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled,
											onClick: () => submitEvent({
												type: "SET_ADVANTAGE",
												team: vd.advantageTeam === "B" ? null : "B"
											}, `Advantage ${shortB}`, "Volleyball"),
											className: `flex-1 min-h-[32px] px-2 rounded-lg border text-[11px] font-semibold whitespace-nowrap disabled:opacity-40 ${vd.advantageTeam === "B" ? "bg-emerald-600 text-white border-emerald-500" : "border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"}`,
											children: ["ADV ", shortB]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[11px] font-mono tabular-nums text-slate-400 px-1.5 whitespace-nowrap",
											children: [
												"S",
												vd.currentSet,
												"/",
												vd.bestOfSets,
												vd.isDeuce && !vd.advantageTeam ? " DEUCE" : ""
											]
										})
									]
								})
							]
						});
					})(),
					activeTab === "events" && sport === "Other" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy || isScoreLocked,
							onClick: () => applyManualGenericScore((score?.teamAScore ?? 0) + 1, score?.teamBScore ?? 0, `${shortA} +1`),
							className: "min-h-[36px] rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-40",
							children: ["+1 ", shortA]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy || isScoreLocked,
							onClick: () => applyManualGenericScore(score?.teamAScore ?? 0, (score?.teamBScore ?? 0) + 1, `${shortB} +1`),
							className: "min-h-[36px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold disabled:opacity-40",
							children: ["+1 ", shortB]
						})]
					}),
					activeTab === "size" && overlayConfig && onOverlayConfigChange && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-300",
										children: "Scoreboard Style (25)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-mono text-purple-300",
										children: overlayConfig.style || "broadcast_classic"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "max-h-44 overflow-y-auto pr-1",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardStyleSelector, {
										compact: true,
										darkSurface: true,
										disabled: busy,
										value: overlayConfig.style || "broadcast_classic",
										onChange: (style) => applyOverlayPatch({ style }, `Style: ${style}`)
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-300",
										children: "Size Preset"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: busy,
										onClick: () => applyOverlayPatch({
											scale: "medium",
											customScale: 1
										}, "Reset OBS size"),
										className: "text-[10px] font-semibold text-orange-400 hover:text-orange-300",
										children: "Reset"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-1.5",
									children: OVERLAY_SCALES.map((sc) => {
										const active = overlayConfig.scale === sc;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: busy,
											onClick: () => applyOverlayPatch({ scale: sc }, `Size: ${sc}`),
											className: `min-h-[32px] rounded-md text-[11px] font-semibold border capitalize ${active ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
											children: [
												sc,
												" (",
												Math.round(PRESET_SCALE_MULTIPLIERS[sc] * 100),
												"%)"
											]
										}, sc);
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-300",
										children: "Custom Bar Scale"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-bold text-[#FB923C]",
										children: [Math.round(overlayConfig.customScale * 100), "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: OVERLAY_SLIDER_BOUNDS.customScale.min,
									max: OVERLAY_SLIDER_BOUNDS.customScale.max,
									step: OVERLAY_SLIDER_BOUNDS.customScale.step,
									value: overlayConfig.customScale,
									"aria-label": "Custom Bar Scale",
									onChange: (e) => handleOverlayScaleSlider(Number(e.target.value)),
									className: "w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#EA580C]"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[11px] font-semibold text-slate-300",
										children: "Position"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: overlayConfig.position,
										disabled: busy,
										onChange: (e) => applyOverlayPatch({ position: e.target.value }, `Pos: ${e.target.value}`),
										className: "w-full min-h-[32px] px-2 text-[11px] font-semibold rounded-md border border-slate-700 bg-slate-900 text-slate-200",
										children: OVERLAY_POSITIONS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: p,
											children: p
										}, p))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[11px] font-semibold text-slate-300",
										children: "Mode"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: overlayConfig.visible ? overlayConfig.mode : "hidden",
										disabled: busy,
										onChange: (e) => {
											const m = e.target.value;
											applyOverlayPatch({
												mode: m,
												visible: m !== "hidden"
											}, `Mode: ${m}`);
										},
										className: "w-full min-h-[32px] px-2 text-[11px] font-semibold rounded-md border border-slate-700 bg-slate-900 text-slate-200",
										children: OVERLAY_MODES.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: m,
											children: m.replace("_", " ").toUpperCase()
										}, m))
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-2 border-t border-slate-800/90 flex items-center justify-between gap-2 text-[11px] text-slate-400",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "truncate",
							children: [
								"Live sync to overlay · ",
								size.width,
								"×",
								size.height
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/admin/scoreboard/${stream.id}`,
							className: "inline-flex items-center gap-1 font-semibold text-orange-400 hover:text-orange-300 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Full Scorer" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				onPointerDown: handleResizePointerDown("e"),
				title: "Resize width",
				"aria-hidden": "true",
				className: "absolute top-3 bottom-4 right-0 w-2 cursor-ew-resize touch-none z-20 hover:bg-[#EA580C]/25 transition-colors"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				onPointerDown: handleResizePointerDown("w"),
				title: "Resize width",
				"aria-hidden": "true",
				className: "absolute top-3 bottom-4 left-0 w-2 cursor-ew-resize touch-none z-20 hover:bg-[#EA580C]/25 transition-colors"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				onPointerDown: handleResizePointerDown("s"),
				title: "Resize height",
				"aria-hidden": "true",
				className: "absolute left-3 right-3 bottom-0 h-2 cursor-ns-resize touch-none z-20 hover:bg-[#EA580C]/25 transition-colors"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				onPointerDown: handleResizePointerDown("sw"),
				title: "Drag corner to resize",
				"aria-hidden": "true",
				className: "absolute left-0 bottom-0 w-3.5 h-3.5 cursor-nesw-resize touch-none z-30"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				onPointerDown: handleResizePointerDown("se"),
				title: "Drag corner to resize",
				"aria-label": "Resize Admin Score Controls panel",
				className: "absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize touch-none z-30 flex items-end justify-end p-0.5 text-slate-400 hover:text-orange-400",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
					viewBox: "0 0 12 12",
					className: "w-3 h-3",
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M11 5L5 11M11 9L9 11",
						strokeLinecap: "round"
					})
				})
			})
		]
	});
}
// src/pages/broadcast/ObsOverlayViewerPage.tsx
function ObsOverlayViewerPage() {
	const { matchId: routeMatchId } = useParams();
	const location = useLocation();
	const searchParams = (0, import_react.useMemo)(() => new URLSearchParams(location.search), [location.search]);
	const followActive = routeMatchId === "active" || searchParams.get("followActive") === "1";
	const bridgeFilter = searchParams.get("bridgeId")?.trim() || "";
	const [effectiveMatchId, setEffectiveMatchId] = (0, import_react.useState)(() => routeMatchId && routeMatchId !== "active" ? routeMatchId : void 0);
	(0, import_react.useEffect)(() => {
		if (routeMatchId && routeMatchId !== "active") {
			setEffectiveMatchId(routeMatchId);
			return;
		}
		if (routeMatchId === "active") {
			let cancelled = false;
			obsStudioService.getActiveOverlayTarget(bridgeFilter || void 0).then((res) => {
				if (!cancelled && res.matchId) setEffectiveMatchId(res.matchId);
			}).catch(() => {});
			return () => {
				cancelled = true;
			};
		}
	}, [routeMatchId, bridgeFilter]);
	(0, import_react.useEffect)(() => {
		if (!followActive) return;
		const socket = getSocketClient();
		const handleActiveChanged = (payload) => {
			if (!payload?.matchId) return;
			if (bridgeFilter && payload.bridgeId && payload.bridgeId.toUpperCase() !== bridgeFilter.toUpperCase()) return;
			setEffectiveMatchId(payload.matchId);
		};
		const handleReconnect = () => {
			if (routeMatchId === "active") obsStudioService.getActiveOverlayTarget(bridgeFilter || void 0).then((res) => {
				if (res.matchId) setEffectiveMatchId(res.matchId);
			}).catch(() => {});
		};
		socket.on("obs:active_match_changed", handleActiveChanged);
		socket.on("connect", handleReconnect);
		return () => {
			socket.off("obs:active_match_changed", handleActiveChanged);
			socket.off("connect", handleReconnect);
		};
	}, [
		followActive,
		bridgeFilter,
		routeMatchId
	]);
	const { adminUser, adminLoading } = useAuth();
	const { stream, setStream, score, setScore, overlayConfig, setOverlayConfig, graphicsState, obsLayout, brandLogoUrl, serverClockOffsetMs, loading, refetch } = useObsOverlay(effectiveMatchId);
	const obsForced = searchParams.get("obs") === "1" || searchParams.get("controls") === "0";
	const sbOff = searchParams.get("sb") === "0";
	const canShowAdminControls = !adminLoading && Boolean(adminUser) && Boolean(authService.getAdminToken()) && !obsForced;
	const [controlsOpen, setControlsOpen] = (0, import_react.useState)(true);
	const [viewport, setViewport] = (0, import_react.useState)({
		w: typeof window !== "undefined" ? window.innerWidth : 1920,
		h: typeof window !== "undefined" ? window.innerHeight : 1080
	});
	(0, import_react.useLayoutEffect)(() => {
		const root = document.documentElement;
		root.setAttribute("data-obs-overlay-view", "true");
		return () => {
			root.removeAttribute("data-obs-overlay-view");
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
		const hadController = Boolean(navigator.serviceWorker.controller);
		navigator.serviceWorker.getRegistrations().then(async (regs) => {
			if (regs.length === 0) return;
			await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
			if ("caches" in window) {
				const keys = await window.caches.keys().catch(() => []);
				await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
			}
			if (hadController) {
				const reloadKey = "maidanlive_obs_sw_cleared";
				try {
					if (!window.sessionStorage.getItem(reloadKey)) {
						window.sessionStorage.setItem(reloadKey, "1");
						window.location.reload();
					}
				} catch {}
			}
		}).catch(() => {});
	}, []);
	(0, import_react.useEffect)(() => {
		const onResize = () => {
			setViewport({
				w: window.innerWidth || 1920,
				h: window.innerHeight || 1080
			});
		};
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, []);
	const effectiveConfig = (0, import_react.useMemo)(() => applyOverlayQueryParams(overlayConfig, location.search), [overlayConfig, location.search]);
	const { activeItem: activeEventItem, isExiting: isEventExiting, eventPhase } = useBroadcastEventQueue({
		matchId: effectiveMatchId,
		overlayConfig: effectiveConfig
	});
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const timeoutInfo = (0, import_react.useMemo)(() => resolveMatchTimeoutState(stream, score, nowMs + serverClockOffsetMs), [
		stream,
		score,
		nowMs,
		serverClockOffsetMs
	]);
	const timeoutDecision = (0, import_react.useMemo)(() => resolveTimeoutOverlayDecision(effectiveConfig, timeoutInfo), [effectiveConfig, timeoutInfo]);
	(0, import_react.useEffect)(() => {
		if (!timeoutInfo.isTimeout) return;
		setNowMs(Date.now());
		const id = window.setInterval(() => setNowMs(Date.now()), 500);
		return () => window.clearInterval(id);
	}, [timeoutInfo.isTimeout]);
	const isPortrait = viewport.h > viewport.w;
	const orientation = isPortrait ? "portrait" : "landscape";
	const resolvedObsConfig = (0, import_react.useMemo)(() => resolveEffectiveOverlayConfig(effectiveConfig, {
		orientation,
		destination: "obs"
	}), [effectiveConfig, orientation]);
	const obsVisibilityDecision = (0, import_react.useMemo)(() => resolveScoreboardVisibilityDecision({
		config: effectiveConfig,
		showScoreboardOnYoutube: stream?.showScoreboardOnYoutube,
		orientation,
		obsQueryHidden: sbOff
	}), [
		effectiveConfig,
		stream?.showScoreboardOnYoutube,
		orientation,
		sbOff
	]);
	const { canvasWidth, canvasHeight, scale } = (0, import_react.useMemo)(() => {
		if (isPortrait) {
			const w = 1080;
			const aspect = viewport.h / Math.max(1, viewport.w);
			return {
				canvasWidth: w,
				canvasHeight: Math.max(1200, Math.round(w * aspect)),
				scale: Math.max(.2, viewport.w / w)
			};
		}
		const sw = viewport.w / 1920;
		const sh = viewport.h / 1080;
		return {
			canvasWidth: 1920,
			canvasHeight: 1080,
			scale: Math.max(.2, Math.min(sw, sh))
		};
	}, [viewport, isPortrait]);
	const multiCamBoxes = (0, import_react.useMemo)(() => {
		if (!obsLayout || obsLayout.activeLayoutType === "SINGLE") return [];
		const ids = obsLayout.activeCameraIds.length ? obsLayout.activeCameraIds : obsLayout.activeCameraId ? [obsLayout.activeCameraId] : [];
		if (ids.length <= 1) return [];
		return computeObsLayoutBoxes(obsLayout.activeLayoutType, ids, obsLayout.activeCameraId || ids[0], canvasWidth, canvasHeight, {
			pipPosition: obsLayout.activePipPosition,
			pipSize: obsLayout.activePipSize
		});
	}, [
		obsLayout,
		canvasWidth,
		canvasHeight
	]);
	if (loading || !stream) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-screen h-screen bg-transparent overflow-hidden" });
	const showScoreboardOnYoutube = stream.showScoreboardOnYoutube !== false;
	const launcherCorner = effectiveConfig.position === "bottom-right" ? "bottom-4 left-4" : "bottom-4 right-4";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-screen h-screen bg-transparent overflow-hidden relative flex items-center justify-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: {
					width: canvasWidth,
					height: canvasHeight,
					transform: `scale(${scale})`,
					transformOrigin: "center center"
				},
				className: "shrink-0 relative bg-transparent overflow-hidden pointer-events-none",
				children: [
					obsLayout && obsLayout.activeLayoutType !== "SINGLE" && multiCamBoxes.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MultiCamSplitBorders, {
						layoutType: obsLayout.activeLayoutType,
						boxes: multiCamBoxes,
						canvasWidth,
						canvasHeight,
						zIndex: 10
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastBrandLogoBug, {
						config: effectiveConfig,
						serverLogoUrl: brandLogoUrl,
						variant: "canvas",
						zIndex: 24
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastSponsorAdBanner, {
						config: effectiveConfig,
						variant: "canvas",
						zIndex: 26,
						suppress: timeoutDecision.isAnyTakeoverActive
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveMvpBroadcastOverlay, {
						stream,
						score,
						config: effectiveConfig,
						variant: "canvas",
						zIndex: 27,
						suppress: timeoutDecision.isAnyTakeoverActive
					}),
					obsVisibilityDecision.obsVisible && !timeoutDecision.isAnyTakeoverActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HotstarBroadcastOverlay, {
						stream,
						score,
						config: resolvedObsConfig,
						isPortrait,
						serverClockOffsetMs,
						activeEventItem,
						isEventExiting,
						eventPhase,
						destination: "obs",
						brandLogoUrl
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(JioHotstarFullScoreboard, {
						stream,
						score,
						config: effectiveConfig,
						timeoutInfo,
						isPortrait,
						variant: "canvas",
						serverClockOffsetMs,
						zIndex: 31,
						visible: timeoutDecision.showFullScoreboard && !sbOff
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimeoutFullscreenSponsorAd, {
						stream,
						score,
						config: effectiveConfig,
						timeoutInfo,
						variant: "canvas",
						isPortrait,
						zIndex: 32,
						visible: timeoutDecision.showFullscreenSponsorAd
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ObsGraphicsLayer, {
						graphicsState,
						canvasWidth,
						canvasHeight,
						matchId: effectiveMatchId,
						tournamentId: stream.tournamentId || null
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastEventAnimationLayer, {
						activeItem: activeEventItem,
						isExiting: isEventExiting,
						overlayConfig: effectiveConfig,
						variant: "canvas",
						isPortrait,
						zIndex: 42
					})
				]
			}),
			canShowAdminControls && (!showScoreboardOnYoutube || sbOff) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed top-4 left-4 z-50 pointer-events-none px-3.5 py-2 rounded-lg border border-amber-500/40 bg-slate-950/90 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md",
				children: sbOff ? "Scoreboard hidden via ?sb=0 — multi-cam split borders & brand logo remain active." : "Scoreboard on YouTube is OFF — overlay hidden in OBS; visible only inside MaidanLive video player."
			}),
			canShowAdminControls && (controlsOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DraggableObsScorePanel, {
				stream,
				score,
				overlayPosition: effectiveConfig.position,
				overlayConfig,
				onOverlayConfigChange: setOverlayConfig,
				onScoreChange: setScore,
				onStreamChange: setStream,
				onRefresh: refetch,
				onClose: () => setControlsOpen(false)
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => setControlsOpen(true),
				className: `fixed ${launcherCorner} z-50 pointer-events-auto min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700/90 bg-slate-950/90 hover:bg-slate-900 text-xs font-semibold text-white shadow-xl backdrop-blur-md whitespace-nowrap`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Admin Score Controls" })]
			}))
		]
	});
}
export { ObsOverlayViewerPage };
