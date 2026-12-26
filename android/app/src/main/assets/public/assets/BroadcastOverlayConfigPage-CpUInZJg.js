import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $ as SlidersVertical, $i as require_react, $n as Grid3x3, At as Plus, Bn as Image, Bt as Pause, C as Ungroup, Ci as Box, Cr as ExternalLink, Dt as Radio, E as Tv, Gn as History, Gt as Palette, Hi as ArrowLeftRight, Ir as Copy, J as Sparkles, K as Square, L as TextAlignStart, Li as ArrowUp, Mt as Play, Nn as Layers, Nt as Pin, O as TriangleAlert, Or as Download, Pt as PinOff, Q as SlidersHorizontal, Qn as GripHorizontal, Qr as CircleQuestionMark, R as TextAlignEnd, Sn as LocateFixed, Sr as EyeOff, T as Type, Tt as Redo2, Ui as ArrowDown, Vi as ArrowLeft, Vn as ImagePlus, Wr as Clock, Xi as AlignCenterVertical, Yt as Move, Z as Smartphone, Zi as AlignCenterHorizontal, Zt as Monitor, _n as Magnet, _t as Save, a as X, bn as Lock, bt as RotateCcw, en as Minus, f as Video, hr as Flame, ht as Search, j as Trash2, jn as LayoutGrid, jr as Crosshair, li as Check, n as ZoomIn, o as Wifi, pn as Maximize2, ri as CircleCheck, s as WifiOff, st as ShieldAlert, t as ZoomOut, un as Megaphone, ur as FolderPlus, w as Undo2, x as Upload, xn as LockOpen, xr as Eye, yi as CalendarClock, z as TextAlignCenter } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, l as useLocation, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { $n as LOWER_THIRD_TRANSITIONS, $t as buildElementFromLibraryItem, A as EmptyState, Bt as JioHotstarFullScoreboard, Cn as OVERLAY_POSITIONS, Dn as PRESET_SCALE_MULTIPLIERS, En as OVERLAY_THEMES, Fn as computeOverlayMetrics, Gn as normalizeLowerThirdSystemConfig, Hn as resolveEffectiveOverlayConfig, Ht as TimeoutFullscreenSponsorAd, Ir as useBroadcastPreview, It as offlineScoreService, Jn as DEFAULT_CANVAS_LANDSCAPE_WIDTH, Jt as HotstarBroadcastOverlay, Kn as sanitizeCssColor, Ln as mergeOverlayConfigPatch, On as SCOREBOARD_BOX_BOUNDS, Pn as clampScoreboardGeometryBox, Qn as LOWER_THIRD_PRIORITY, Rn as normalizeCustomScoreboardDesign, Rt as resolveMatchTimeoutState, Sn as OVERLAY_MODES, Tn as OVERLAY_SLIDER_BOUNDS, Tr as scoreboardService, Un as resolveScoreboardVisibilityDecision, Ut as BroadcastSponsorAdBanner, Vn as resolveBrandLogoUrl, Vt as TeamAvatar, Xn as DEFAULT_LOWER_THIRD_SYSTEM, Xt as BroadcastEventAnimationLayer, Yn as DEFAULT_CUSTOM_CANVAS_CONFIG, Zn as LOWER_THIRD_CATEGORY_META, Zt as BroadcastQrImg, _n as DEFAULT_OVERLAY_CONFIG, _r as resolveEventStyleOption, an as deriveShortTeamName, ar as EVENT_ANIMATION_PRESETS, bn as FULL_SCOREBOARD_STYLES, cn as useEnvBrandLogo, cr as EVENT_IDLE_ANIMATIONS, dn as CUSTOM_DESIGN_BOUNDS, dr as EVENT_TEXT_ALIGNS, en as createDefaultLowerThirdOverlay, er as SCOREBOARD_ELEMENT_LIBRARY, fn as CUSTOM_FONT_FAMILIES, fr as applyStyleOptionToRule, gn as DEFAULT_OBS_BOX, gr as normalizeEventAnimationsConfig, hn as DEFAULT_CUSTOM_SCOREBOARD_DESIGN, hr as loadGlobalEventAnimationDefaults, in as resolveMatchStatus, ir as EVENT_ANIMATION_BOUNDS, jt as FeedbackBanner, kn as SCOREBOARD_STYLES, ln as OBS_THEME_MAP, lr as EVENT_PATTERN_STYLES, mn as CUSTOM_LAYOUT_VARIANTS, mr as getEventPositionPresetCoords, nn as resolveScoreboardBindingValue, nr as BROADCAST_EVENT_META, or as EVENT_ENTRY_TRANSITIONS, pn as CUSTOM_FONT_WEIGHTS, pr as createDefaultEventRule, qn as sanitizeSafeMediaOrLinkUrl, r as HeaderYouTubePreviewControl, rn as STANDARD_MATCH_STATUSES, rr as DEFAULT_EVENT_ANIMATIONS, sn as BroadcastBrandLogoBug, sr as EVENT_EXIT_TRANSITIONS, tn as createStarterCanvasElements, tr as BROADCAST_EVENT_KEYS, un as BRAND_LOGO_BOUNDS, ur as EVENT_POSITION_PRESETS, vn as DEFAULT_VIEWER_LANDSCAPE_BOX, vr as saveGlobalEventAnimationDefaults, wn as OVERLAY_SCALES, xn as OVERLAY_LAYOUT_STYLE_BOUNDS, yn as DEFAULT_VIEWER_PORTRAIT_BOX, yr as buildOverlayPreviewMockData, zn as normalizeOverlayConfig, zt as resolveTimeoutOverlayDecision } from "./index-qbwMYAnc.js";
import { l as adminApi, p as extractApiError, x as getPublicWebOrigin } from "./httpClient-DDeKIgOY.js";
import { t as ClearableNumberInput } from "./ClearableNumberInput-9sl_8Yau.js";
import { t as useObsOverlay } from "./useObsOverlay-sMn1E85a.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { c as formatCricketOvers, g as normalizeCricketDetails, h as isCricketScoringLocked, i as computeCricketChaseState } from "./cricketScoring-C4pU0HTA.js";
import { t as isMatchCompletedLocked } from "./matchCompletionLock-DZJ9rMiT.js";
import { c as normalizeVolleyballDetails, s as isVolleyballScoringLocked } from "./volleyballScoring-CIjS47Ym.js";
import { t as ScoreboardStyleSelector } from "./ScoreboardStyleSelector-DyD0UiyZ.js";
import { a as arena_turf_empty_1795011087551_default, n as BRAND_ASSETS, o as stadium_floodlight_hero_1795011087164_default, t as useEnvAssets } from "./useEnvAssets-DVi7RE78.js";
import { t as broadcastGraphicsService } from "./broadcastGraphicsService-se5n3j8f.js";
import { a as setStickyMatchId, i as resolveStickyOrPreferredMatch, n as clearStickyMatchId } from "./activeMatchSelection-C0xs_aRD.js";
import { t as useBroadcastEventQueue } from "./useBroadcastEventQueue-BdBcGPfw.js";
// src/components/obs/FloatingOverlayScorePanel.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var GEOMETRY_STORAGE_KEY = "maidanlive_quick_score_panel_geometry";
var EDGE_MARGIN = 12;
var MIN_PANEL_WIDTH = 290;
var MIN_PANEL_HEIGHT = 250;
var DEFAULT_PANEL_WIDTH = 392;
var DEFAULT_PANEL_HEIGHT = 510;
function clampPanelGeometry(g) {
	if (typeof window === "undefined") return g;
	const maxW = Math.max(MIN_PANEL_WIDTH, window.innerWidth - 24);
	const maxH = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - 24);
	const width = Math.round(Math.min(maxW, Math.max(Math.min(MIN_PANEL_WIDTH, maxW), g.width)));
	const height = Math.round(Math.min(maxH, Math.max(Math.min(MIN_PANEL_HEIGHT, maxH), g.height)));
	const maxX = Math.max(EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN);
	const maxY = Math.max(EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN);
	return {
		x: Math.round(Math.min(maxX, Math.max(EDGE_MARGIN, g.x))),
		y: Math.round(Math.min(maxY, Math.max(EDGE_MARGIN, g.y))),
		width,
		height
	};
}
function getDefaultPanelGeometry(overlayPosition) {
	if (typeof window === "undefined") return {
		x: 24,
		y: 24,
		width: DEFAULT_PANEL_WIDTH,
		height: DEFAULT_PANEL_HEIGHT
	};
	const width = Math.min(DEFAULT_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, window.innerWidth - 24));
	const height = Math.min(DEFAULT_PANEL_HEIGHT, Math.max(MIN_PANEL_HEIGHT, window.innerHeight - 24));
	return clampPanelGeometry({
		x: overlayPosition === "bottom-right" ? EDGE_MARGIN : window.innerWidth - width - EDGE_MARGIN,
		y: window.innerHeight - height - EDGE_MARGIN,
		width,
		height
	});
}
function loadSavedPanelGeometry(overlayPosition) {
	if (typeof window !== "undefined") try {
		const raw = window.localStorage.getItem(GEOMETRY_STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw);
			if (typeof parsed.x === "number" && typeof parsed.y === "number" && typeof parsed.width === "number" && typeof parsed.height === "number") return {
				geometry: clampPanelGeometry(parsed),
				isCustom: true
			};
		}
	} catch {}
	return {
		geometry: getDefaultPanelGeometry(overlayPosition),
		isCustom: false
	};
}
function savePanelGeometry(g) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(GEOMETRY_STORAGE_KEY, JSON.stringify(g));
	} catch {}
}
function clearSavedPanelGeometry() {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.removeItem(GEOMETRY_STORAGE_KEY);
	} catch {}
}
function makeClientEventId(prefix) {
	return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function FloatingOverlayScorePanel({ stream, score, overlayPosition, overlayConfig, onOverlayConfigChange, onScoreChange, onStreamChange, onRefresh, onClose, positioning = "fixed", defaultTab = "manual" }) {
	const [activeTab, setActiveTab] = (0, import_react.useState)(defaultTab);
	const initialSaved = (0, import_react.useMemo)(() => loadSavedPanelGeometry(overlayPosition), [overlayPosition]);
	const [geometry, setGeometry] = (0, import_react.useState)(initialSaved.geometry);
	const [hasCustomGeometry, setHasCustomGeometry] = (0, import_react.useState)(initialSaved.isCustom);
	const [isInteracting, setIsInteracting] = (0, import_react.useState)(false);
	const geometryRef = (0, import_react.useRef)(geometry);
	geometryRef.current = geometry;
	const interactionRef = (0, import_react.useRef)({
		mode: "none",
		dir: "se",
		pointerId: -1,
		startX: 0,
		startY: 0,
		orig: initialSaved.geometry
	});
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [reopeningMatch, setReopeningMatch] = (0, import_react.useState)(false);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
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
	const normalizedOverlay = (0, import_react.useMemo)(() => overlayConfig ? normalizeOverlayConfig(overlayConfig) : null, [overlayConfig]);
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
				clientEventId: makeClientEventId("overlay"),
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
	async function handleToggleTakeover(target) {
		if (!normalizedOverlay || !onOverlayConfigChange) return;
		const prev = normalizedOverlay;
		const patch = target === "full_scoreboard" ? {
			fullScoreboardVisible: !prev.fullScoreboardVisible,
			...!prev.fullScoreboardVisible ? { timeoutFullscreenSponsorAdActive: false } : {}
		} : {
			timeoutFullscreenSponsorAdActive: !prev.timeoutFullscreenSponsorAdActive,
			...!prev.timeoutFullscreenSponsorAdActive ? { fullScoreboardVisible: false } : {}
		};
		const next = normalizeOverlayConfig({
			...prev,
			...patch
		});
		onOverlayConfigChange(next);
		try {
			setBusy(true);
			setFeedback(null);
			const res = await liveStreamService.updateOverlayConfig(stream.id, patch);
			if (res?.overlayConfig) onOverlayConfigChange(normalizeOverlayConfig(res.overlayConfig));
			setFeedback({
				type: "success",
				text: target === "full_scoreboard" ? next.fullScoreboardVisible ? "Full Scoreboard ON" : "Full Scoreboard OFF" : next.timeoutFullscreenSponsorAdActive ? "Fullscreen Timeout Ad ON" : "Fullscreen Timeout Ad OFF"
			});
		} catch (err) {
			onOverlayConfigChange(prev);
			setFeedback({
				type: "error",
				text: extractApiError(err, "Failed to toggle takeover.")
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
			action: next.label || `Manual adjustment: ${side === "A" ? shortA : shortB} ${runs}/${wickets} (${formatCricketOvers(balls)} ov)`,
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
		const syncViewport = () => {
			setGeometry((prev) => hasCustomGeometry ? clampPanelGeometry(prev) : getDefaultPanelGeometry(overlayPosition));
		};
		window.addEventListener("resize", syncViewport);
		return () => window.removeEventListener("resize", syncViewport);
	}, [hasCustomGeometry, overlayPosition]);
	const handleHeaderPointerDown = (0, import_react.useCallback)((e) => {
		if (e.button !== 0) return;
		if (e.target instanceof Element && e.target.closest("button, input, select, a, label")) return;
		e.preventDefault();
		interactionRef.current = {
			mode: "drag",
			dir: "se",
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			orig: geometryRef.current
		};
		setIsInteracting(true);
	}, []);
	const handleResizePointerDown = (0, import_react.useCallback)((dir) => (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		e.stopPropagation();
		interactionRef.current = {
			mode: "resize",
			dir,
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			orig: geometryRef.current
		};
		setIsInteracting(true);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!isInteracting) return;
		const onPointerMove = (e) => {
			const st = interactionRef.current;
			if (st.mode === "none" || e.pointerId !== st.pointerId) return;
			const dx = e.clientX - st.startX;
			const dy = e.clientY - st.startY;
			if (st.mode === "drag") {
				const next = clampPanelGeometry({
					...st.orig,
					x: st.orig.x + dx,
					y: st.orig.y + dy
				});
				geometryRef.current = next;
				setGeometry(next);
				setHasCustomGeometry(true);
				return;
			}
			const maxW = Math.max(MIN_PANEL_WIDTH, window.innerWidth - 24);
			const maxH = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - 24);
			let nextX = st.orig.x;
			let nextY = st.orig.y;
			let nextW = st.orig.width;
			let nextH = st.orig.height;
			if (st.dir === "e" || st.dir === "se") nextW = Math.max(MIN_PANEL_WIDTH, Math.min(maxW, st.orig.width + dx));
			if (st.dir === "w" || st.dir === "sw") {
				const proposedW = Math.max(MIN_PANEL_WIDTH, Math.min(maxW, st.orig.width - dx));
				const deltaW = st.orig.width - proposedW;
				nextX = Math.max(EDGE_MARGIN, st.orig.x + deltaW);
				nextW = st.orig.x + st.orig.width - nextX;
			}
			if (st.dir === "s" || st.dir === "se" || st.dir === "sw") nextH = Math.max(MIN_PANEL_HEIGHT, Math.min(maxH, st.orig.height + dy));
			const clamped = clampPanelGeometry({
				x: nextX,
				y: nextY,
				width: nextW,
				height: nextH
			});
			geometryRef.current = clamped;
			setGeometry(clamped);
			setHasCustomGeometry(true);
		};
		const stopInteraction = (e) => {
			const st = interactionRef.current;
			if (st.mode === "none" || e.pointerId !== st.pointerId) return;
			st.mode = "none";
			setIsInteracting(false);
			savePanelGeometry(geometryRef.current);
		};
		window.addEventListener("pointermove", onPointerMove);
		window.addEventListener("pointerup", stopInteraction);
		window.addEventListener("pointercancel", stopInteraction);
		return () => {
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("pointerup", stopInteraction);
			window.removeEventListener("pointercancel", stopInteraction);
		};
	}, [isInteracting]);
	function handleResetGeometry() {
		clearSavedPanelGeometry();
		setHasCustomGeometry(false);
		setGeometry(getDefaultPanelGeometry(overlayPosition));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		"aria-label": "Quick Score Control Panel",
		"data-quick-score-panel": "true",
		"data-no-pull-refresh": "true",
		style: {
			transform: `translate3d(${geometry.x}px, ${geometry.y}px, 0)`,
			width: geometry.width,
			height: geometry.height
		},
		className: `${positioning === "absolute" ? "absolute z-40" : "fixed z-[80]"} top-0 left-0 pointer-events-auto flex flex-col overflow-hidden rounded-xl border ${isInteracting ? "border-[#EA580C] shadow-[0_24px_56px_rgba(0,0,0,0.8)]" : "border-slate-700/90 shadow-2xl"} bg-slate-950/95 text-slate-100 backdrop-blur-md transition-[border-color] duration-150`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				onPointerDown: handleHeaderPointerDown,
				onDoubleClick: (e) => {
					if (e.target instanceof Element && e.target.closest("button, input, select, a, label")) return;
					handleResetGeometry();
				},
				title: "Drag to move · Resize from edges/corners · Double-click to reset",
				className: `shrink-0 px-3.5 py-2.5 border-b border-slate-800 bg-slate-900/85 flex items-center justify-between gap-2 select-none touch-none ${isInteracting ? "cursor-grabbing" : "cursor-grab"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GripHorizontal, { className: "w-4 h-4 text-slate-400 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-xs font-bold text-white truncate",
								children: "Quick Score Controls"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[10px] text-slate-400 truncate",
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
						hasCustomGeometry && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handleResetGeometry,
							title: "Reset panel position and size",
							"aria-label": "Reset floating panel position and size",
							className: "min-h-[30px] w-7 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 inline-flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LocateFixed, { className: "w-3.5 h-3.5" })
						}),
						onClose && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							title: "Minimize floating control panel",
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
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActiveTab("manual"),
								className: `px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${activeTab === "manual" ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
								children: "Manual Adjust"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActiveTab("events"),
								className: `px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${activeTab === "events" ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
								children: "Quick Events"
							})]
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
							className: "min-h-[32px] px-2 py-1 text-[11px] font-semibold rounded-lg border border-slate-700 bg-slate-900 text-slate-200 max-w-[130px] disabled:opacity-40",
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
								children: matchCompletionLock.reason ? matchCompletionLock.reason : volleyballLock.reason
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
							normalizedOverlay && onOverlayConfigChange && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy,
								onClick: () => handleToggleTakeover("full_scoreboard"),
								className: `min-h-[28px] px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 border transition-colors ${normalizedOverlay.fullScoreboardVisible ? "bg-indigo-600 text-white border-indigo-400" : "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: normalizedOverlay.fullScoreboardVisible ? "Hide Full Score" : "Full Scoreboard" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy,
								onClick: () => handleToggleTakeover("fullscreen_ad"),
								className: `min-h-[28px] px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 border transition-colors ${normalizedOverlay.timeoutFullscreenSponsorAdActive ? "bg-amber-600 text-white border-amber-400" : "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: normalizedOverlay.timeoutFullscreenSponsorAdActive ? "End Ad" : "Timeout Ad" })]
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
									className: "text-[11px] font-mono tabular-nums text-slate-400",
									children: [formatCricketOvers(manualBalls), " ov"]
								})]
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
													disabled: busy,
													onClick: () => applyManualCricketScore({
														runs: Math.max(0, manualRuns - 1),
														label: `${cricketSide === "A" ? shortA : shortB} -1 run`
													}),
													className: "min-h-[28px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy,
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
													onClick: () => applyManualCricketScore({
														wickets: Math.max(0, manualWickets - 1),
														label: `${cricketSide === "A" ? shortA : shortB} -1 wicket`
													}),
													className: "min-h-[28px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 flex items-center justify-center disabled:opacity-40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy || manualWickets >= 10,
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
													onClick: () => applyManualCricketScore({
														balls: Math.max(0, manualBalls - 1),
														label: "Adjusted -1 ball"
													}),
													className: "min-h-[28px] rounded bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-slate-200 flex items-center justify-center disabled:opacity-40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: busy,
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
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-400",
									children: "Quick manual override syncs live"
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
											className: "grid grid-cols-3 gap-1",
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
								children: [cricketLock.reason, " — use Manual Adjust to edit or Switch to Scorer Console."]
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
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-2 border-t border-slate-800/90 flex items-center justify-between gap-2 text-[11px] text-slate-400",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "truncate",
							children: [
								"Live sync to overlay · ",
								geometry.width,
								"×",
								geometry.height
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
				"aria-label": "Resize Quick Score Controls panel",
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
// src/components/obs/FullScoreboardStyleSelector.tsx
var SPORT_FILTER_TABS = [
	"All",
	"Cricket",
	"Kabaddi",
	"Football",
	"Volleyball",
	"Multi-Sport"
];
function FullScoreboardMiniSchematic({ meta, active }) {
	const accent = meta.accentHex;
	const stroke = active ? "#FFFFFF" : "#475569";
	const id = meta.id;
	const isLightTheme = id === "cricket_test_heritage" || id === "volleyball_olympic_clean";
	const bg = isLightTheme ? "#E2E8F0" : "#090D1A";
	const cardBg = isLightTheme ? "#FFFFFF" : "#111827";
	const subRowBg = isLightTheme ? "#F1F5F9" : "#0F172A";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 96 54",
		className: "w-full h-14 rounded-md",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "0",
				y: "0",
				width: "96",
				height: "54",
				rx: "4",
				fill: bg
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "0",
				y: "0",
				width: "96",
				height: "3",
				rx: "1.5",
				fill: accent
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "4",
				y: "5",
				width: "88",
				height: "6",
				rx: "1.5",
				fill: cardBg,
				stroke,
				strokeWidth: "0.5"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "7",
				y: "6.8",
				width: "26",
				height: "2.4",
				rx: "1",
				fill: accent
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "72",
				y: "6.8",
				width: "16",
				height: "2.4",
				rx: "1",
				fill: isLightTheme ? "#1E293B" : "#94A3B8"
			}),
			id === "cricket_world_cup_royal" || id === "multisport_olympic_medallion" || id === "kabaddi_royal_akhada" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "13",
					width: "38",
					height: "14",
					rx: "2.5",
					fill: cardBg,
					stroke: accent,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "54",
					y: "13",
					width: "38",
					height: "14",
					rx: "2.5",
					fill: cardBg,
					stroke: accent,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "48",
					cy: "20",
					r: "6.5",
					fill: accent,
					stroke: cardBg,
					strokeWidth: "1"
				})
			] }) : id === "cricket_broadcaster_test_center" || id === "football_world_turf" || id === "volleyball_vnl_court" || id === "kabaddi_pro_mat_fire" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "13",
					width: "35",
					height: "14",
					rx: "2",
					fill: cardBg,
					stroke,
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "41",
					y: "13",
					width: "14",
					height: "14",
					rx: "2",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "57",
					y: "13",
					width: "35",
					height: "14",
					rx: "2",
					fill: cardBg,
					stroke,
					strokeWidth: "0.7"
				})
			] }) : id === "cricket_ipl_stadium_neon" || id === "football_premier_studio" || id === "multisport_esports_chamfer" || id === "volleyball_neon_net" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
				points: "8,13 88,13 92,17 88,27 8,27 4,17",
				fill: cardBg,
				stroke: accent,
				strokeWidth: "0.9"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
				points: "42,13 54,13 56,20 54,27 42,27 40,20",
				fill: accent
			})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "13",
					width: "88",
					height: "14",
					rx: "2.5",
					fill: cardBg,
					stroke,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "7",
					y: "15.5",
					width: "24",
					height: "9",
					rx: "1.5",
					fill: accent,
					fillOpacity: "0.28"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "43",
					y: "16.5",
					width: "10",
					height: "7",
					rx: "3.5",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "65",
					y: "15.5",
					width: "24",
					height: "9",
					rx: "1.5",
					fill: accent,
					fillOpacity: "0.28"
				})
			] }),
			meta.sport === "Volleyball" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: [
				0,
				1,
				2,
				3,
				4
			].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: 4 + idx * 18,
				y: "30",
				width: "16",
				height: "16",
				rx: "2",
				fill: idx === 2 ? accent : subRowBg,
				fillOpacity: idx === 2 ? .3 : 1,
				stroke: idx === 2 ? accent : stroke,
				strokeWidth: "0.7"
			}, idx)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "30",
					width: "42",
					height: "16",
					rx: "2",
					fill: subRowBg,
					stroke,
					strokeWidth: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "50",
					y: "30",
					width: "42",
					height: "16",
					rx: "2",
					fill: subRowBg,
					stroke,
					strokeWidth: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "7",
					y1: "35",
					x2: "43",
					y2: "35",
					stroke: accent,
					strokeWidth: "1",
					strokeOpacity: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "7",
					y1: "39.5",
					x2: "43",
					y2: "39.5",
					stroke,
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "53",
					y1: "35",
					x2: "89",
					y2: "35",
					stroke: accent,
					strokeWidth: "1",
					strokeOpacity: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "53",
					y1: "39.5",
					x2: "89",
					y2: "39.5",
					stroke,
					strokeWidth: "0.7"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: "4",
				y: "48.5",
				width: "88",
				height: "3.5",
				rx: "1",
				fill: cardBg
			})
		]
	});
}
function FullScoreboardStyleSelector({ value, onChange, matchSport, disabled = false, darkSurface = true, compact = false }) {
	const normalizedMatchSport = (0, import_react.useMemo)(() => {
		const raw = (matchSport || "").trim().toLowerCase();
		if (raw.includes("cricket")) return "Cricket";
		if (raw.includes("kabaddi")) return "Kabaddi";
		if (raw.includes("football") || raw.includes("soccer")) return "Football";
		if (raw.includes("volleyball")) return "Volleyball";
		return "All";
	}, [matchSport]);
	const [sportFilter, setSportFilter] = (0, import_react.useState)("All");
	const visibleStyles = (0, import_react.useMemo)(() => {
		if (sportFilter === "All") return FULL_SCOREBOARD_STYLES;
		return FULL_SCOREBOARD_STYLES.filter((s) => s.sport === sportFilter);
	}, [sportFilter]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-wrap items-center gap-1.5",
			children: SPORT_FILTER_TABS.map((cat) => {
				const isCurrent = sportFilter === cat;
				const count = cat === "All" ? FULL_SCOREBOARD_STYLES.length : FULL_SCOREBOARD_STYLES.filter((s) => s.sport === cat).length;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setSportFilter(cat),
					className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${isCurrent ? "bg-sky-600 border-sky-500 text-white" : darkSurface ? "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white" : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"}`,
					children: [
						cat,
						" (",
						count,
						")"
					]
				}, cat);
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `max-h-[380px] overflow-y-auto pr-1 grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`,
			children: visibleStyles.map((item) => {
				const active = value === item.id;
				const matchesSport = normalizedMatchSport !== "All" && item.sport === normalizedMatchSport;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled,
					onClick: () => onChange(item.id),
					className: `group relative text-left rounded-xl border p-2.5 transition-all disabled:opacity-50 ${active ? darkSurface ? "border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/50 text-white" : "border-sky-600 bg-sky-50 ring-1 ring-sky-500/40 text-slate-900" : darkSurface ? "border-slate-800 bg-slate-950/90 hover:border-slate-700 hover:bg-slate-900 text-slate-200" : "border-slate-200 bg-white hover:border-slate-300 text-slate-800"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-2 rounded-lg bg-[#050812] p-1 border border-slate-800/80",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FullScoreboardMiniSchematic, {
								meta: item,
								active
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold truncate leading-tight",
									children: compact ? item.shortName : item.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-[10px] mt-0.5 truncate ${darkSurface ? "text-slate-400" : "text-slate-500"}`,
									children: [item.sport, matchesSport ? " · Match Sport" : ""]
								})]
							}), active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "w-4 h-4 rounded-full bg-sky-500 text-slate-950 flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-2.5 h-2.5" })
							})]
						}),
						!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[10px] leading-snug mt-1 line-clamp-2 ${darkSurface ? "text-slate-400" : "text-slate-500"}`,
							children: item.tagline
						})
					]
				}, item.id);
			})
		})]
	});
}
// src/components/obs/designer/ScoreboardElementsLibrary.tsx
var CATEGORIES = [
	{
		id: "all",
		label: "All"
	},
	{
		id: "match",
		label: "Match Info"
	},
	{
		id: "team",
		label: "Teams"
	},
	{
		id: "cricket",
		label: "Cricket"
	},
	{
		id: "football",
		label: "Football"
	},
	{
		id: "kabaddi",
		label: "Kabaddi"
	},
	{
		id: "volleyball",
		label: "Volleyball"
	},
	{
		id: "design",
		label: "Shapes & Media"
	}
];
function ScoreboardElementsLibrary({ sport, onAddElement, disabled = false }) {
	const [search, setSearch] = (0, import_react.useState)("");
	const [cat, setCat] = (0, import_react.useState)("all");
	const items = (0, import_react.useMemo)(() => {
		const q = search.trim().toLowerCase();
		return SCOREBOARD_ELEMENT_LIBRARY.filter((item) => {
			if (cat !== "all" && item.category !== cat) return false;
			if (cat === "all" && sport !== "All" && item.sportFilter && item.sportFilter !== "ALL" && item.sportFilter !== sport) return false;
			if (!q) return true;
			return item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q) || (item.bindingKey || "").toLowerCase().includes(q);
		});
	}, [
		search,
		cat,
		sport
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					value: search,
					onChange: (e) => setSearch(e.target.value),
					placeholder: "Search runs, timer, logo, QR, banner...",
					className: "w-full min-h-[32px] pl-8 pr-2.5 text-xs rounded-lg border border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-1",
				children: CATEGORIES.map((c) => {
					const active = cat === c.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setCat(c.id),
						className: `px-2 py-1 text-[10px] font-bold rounded-md border transition-colors ${active ? "bg-orange-600 text-white border-orange-500" : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"}`,
						children: c.label
					}, c.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto pr-1",
				children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled,
					onClick: () => onAddElement(item),
					className: "flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-900/90 hover:border-orange-500/70 hover:bg-slate-800/80 text-left transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-semibold text-slate-100 truncate",
							children: item.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[9px] text-slate-400 uppercase tracking-wider truncate",
							children: [
								item.bindingKey || item.kind,
								" · ",
								item.defaultW,
								"×",
								item.defaultH
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5 text-orange-400 shrink-0" })]
				}, item.id))
			})
		]
	});
}
// src/services/obs/scoreboardDesignerService.ts
var scoreboardDesignerService = {
	async listTemplates(params) {
		const { data } = await adminApi.get("/obs/scoreboard-templates", { params: {
			...params?.sport ? { sport: params.sport } : {},
			...params?.matchId ? { matchId: params.matchId } : {},
			...params?.tournamentId ? { tournamentId: params.tournamentId } : {}
		} });
		return data.templates || [];
	},
	async createTemplate(payload) {
		const { data } = await adminApi.post("/obs/scoreboard-templates", payload);
		return data.template;
	},
	async updateTemplate(templateId, payload) {
		const { data } = await adminApi.patch(`/obs/scoreboard-templates/${templateId}`, payload);
		return data.template;
	},
	async duplicateTemplate(templateId, name) {
		const { data } = await adminApi.post(`/obs/scoreboard-templates/${templateId}/duplicate`, { name });
		return data.template;
	},
	async publishTemplate(templateId, draftConfig) {
		const { data } = await adminApi.post(`/obs/scoreboard-templates/${templateId}/publish`, draftConfig ? { draftConfig } : {});
		return data.template;
	},
	async revertTemplate(templateId) {
		const { data } = await adminApi.post(`/obs/scoreboard-templates/${templateId}/revert`);
		return data.template;
	},
	async exportTemplate(templateId) {
		const { data } = await adminApi.get(`/obs/scoreboard-templates/${templateId}/export`);
		return data;
	},
	async importTemplate(payload) {
		const { data } = await adminApi.post("/obs/scoreboard-templates/import", payload);
		return data.template;
	},
	async applyTemplateToMatch(templateId, matchId, options) {
		const { data } = await adminApi.post(`/obs/scoreboard-templates/${templateId}/apply/${matchId}`, options || {});
		return data;
	},
	async deleteTemplate(templateId) {
		await adminApi.delete(`/obs/scoreboard-templates/${templateId}`);
	},
	async controlLowerThirdLive(matchId, payload) {
		const { data } = await adminApi.post(`/live/${matchId}/overlay/lower-third/control`, payload);
		return data;
	},
	async saveLowerThirdLibrary(matchId, payload) {
		const { data } = await adminApi.put(`/live/${matchId}/overlay/lower-third/library`, payload);
		return data;
	},
	async uploadGraphicsAsset(params) {
		return (await broadcastGraphicsService.uploadAsset({
			file: params.file,
			name: params.name,
			assetType: params.assetType || "banner",
			scope: params.matchId ? "match" : "global",
			matchId: params.matchId
		})).url;
	}
};
// src/components/obs/designer/ScoreboardElementInspector.tsx
var FONT_OPTIONS = [
	{
		label: "Rajdhani Broadcast",
		value: "\"Rajdhani\", \"Plus Jakarta Sans\", sans-serif"
	},
	{
		label: "Plus Jakarta Sans",
		value: "\"Plus Jakarta Sans\", Inter, sans-serif"
	},
	{
		label: "Inter Clean",
		value: "Inter, system-ui, sans-serif"
	},
	{
		label: "Mono Telemetry",
		value: "ui-monospace, SFMono-Regular, Menlo, monospace"
	}
];
function ScoreboardElementInspector({ element, matchId, onChange, onDuplicate, onDelete, onBringForward, onSendBackward, disabled = false }) {
	const fileRef = (0, import_react.useRef)(null);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	if (!element) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-4 text-center text-xs text-slate-400",
		children: "Select an element on the canvas or in Layers to customize position, typography, colors, margins, border, glow, or media."
	});
	async function handleFileSelect(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setUploading(true);
		try {
			onChange({ imageUrl: await scoreboardDesignerService.uploadGraphicsAsset({
				file,
				name: element?.layerName || file.name,
				assetType: element?.kind === "sponsor_logo" ? "logo" : "banner",
				matchId
			}) });
		} catch {} finally {
			setUploading(false);
		}
	}
	const numInput = (label, key, min, max, step = 1) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "space-y-0.5 block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "number",
			min,
			max,
			step,
			disabled: disabled || element.locked,
			value: Number.isFinite(Number(element[key])) ? Number(element[key]) : "",
			onChange: (e) => {
				const raw = e.target.value;
				if (raw === "" || raw === "-") return;
				const parsed = Number(raw);
				if (!Number.isFinite(parsed)) return;
				onChange({ [key]: Math.min(max, Math.max(min, parsed)) });
			},
			className: "w-full min-h-[28px] px-2 text-[11px] font-mono rounded border border-slate-700 bg-slate-900 text-slate-100"
		})]
	});
	const safeColorHex = (val, fallback) => val && /^#[0-9A-Fa-f]{6}$/.test(val) ? val : fallback;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-slate-100",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					disabled,
					value: element.layerName,
					onChange: (e) => onChange({ layerName: e.target.value }),
					className: "min-w-[140px] flex-1 px-2 py-1 text-xs font-bold rounded border border-slate-700 bg-slate-900 text-white"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							title: "Bring Forward",
							onClick: onBringForward,
							className: "p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3.5 h-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							title: "Send Backward",
							onClick: onSendBackward,
							className: "p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "w-3.5 h-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							title: element.locked ? "Unlock Element" : "Lock Element",
							onClick: () => onChange({ locked: !element.locked }),
							className: `p-1.5 rounded border ${element.locked ? "border-amber-500 bg-amber-500/20 text-amber-300" : "border-slate-700 bg-slate-900 text-slate-300"}`,
							children: element.locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							title: element.visible ? "Hide Element" : "Show Element",
							onClick: () => onChange({ visible: !element.visible }),
							className: "p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800",
							children: element.visible ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5 text-slate-500" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							title: "Duplicate",
							onClick: onDuplicate,
							className: "p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							title: "Delete",
							onClick: onDelete,
							className: "p-1.5 rounded border border-red-800/70 bg-red-950/60 text-red-400 hover:bg-red-900/60",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-3 sm:grid-cols-6 gap-1.5",
				children: [
					numInput("X (px)", "x", -400, 3840),
					numInput("Y (px)", "y", -400, 2160),
					numInput("Width (px)", "width", 4, 3840),
					numInput("Height (px)", "height", 2, 2160),
					numInput("Rotate°", "rotation", -360, 360),
					numInput("Layer Z", "zIndex", 0, 500)
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-3 sm:grid-cols-6 gap-1.5",
				children: [
					numInput("Pad X", "paddingX", 0, 80),
					numInput("Pad Y", "paddingY", 0, 80),
					numInput("M-Top", "marginTop", 0, 120),
					numInput("M-Right", "marginRight", 0, 120),
					numInput("M-Bottom", "marginBottom", 0, 120),
					numInput("M-Left", "marginLeft", 0, 120)
				]
			}),
			(element.kind === "text" || element.kind === "data_field") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
					children: element.bindingKey ? `Fallback / Preview Text (Bound: ${element.bindingKey})` : "Text Label"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					value: element.text ?? "",
					onChange: (e) => onChange({ text: e.target.value }),
					className: "w-full min-h-[30px] px-2.5 text-xs rounded border border-slate-700 bg-slate-900 text-white"
				})]
			}),
			(element.kind === "image" || element.kind === "sponsor_logo" || element.kind === "brand_logo") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-[9px] font-bold uppercase tracking-wider text-slate-400",
					children: "Image / Logo Source"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							placeholder: "https://... or upload PNG/JPG/WebP",
							value: element.imageUrl ?? "",
							onChange: (e) => onChange({ imageUrl: e.target.value }),
							className: "flex-1 min-h-[30px] px-2.5 text-xs rounded border border-slate-700 bg-slate-900 text-white"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: fileRef,
							type: "file",
							accept: "image/png,image/jpeg,image/webp",
							onChange: handleFileSelect,
							className: "hidden"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: uploading,
							onClick: () => fileRef.current?.click(),
							className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-bold shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploading ? "Uploading..." : "Upload" })]
						})
					]
				})]
			}),
			element.kind === "qr" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
					children: "QR Destination URL"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					value: element.qrUrl ?? "",
					onChange: (e) => onChange({ qrUrl: e.target.value }),
					placeholder: "https://maidanlive.com",
					className: "w-full min-h-[30px] px-2.5 text-xs rounded border border-slate-700 bg-slate-900 text-white"
				})]
			}),
			element.kind === "icon" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
					children: "Icon Style"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: element.iconName || "trophy",
					onChange: (e) => onChange({ iconName: e.target.value }),
					className: "w-full min-h-[30px] px-2 text-xs rounded border border-slate-700 bg-slate-900 text-white",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "trophy",
							children: "Trophy 🏆"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "flame",
							children: "Fire 🔥"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "bolt",
							children: "Bolt ⚡"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "star",
							children: "Star ★"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "shield",
							children: "Shield 🛡️"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 sm:grid-cols-4 gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "space-y-0.5 col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
							children: "Font Family"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: element.fontFamily || FONT_OPTIONS[0].value,
							onChange: (e) => onChange({ fontFamily: e.target.value }),
							className: "w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white",
							children: FONT_OPTIONS.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: f.value,
								children: f.label
							}, f.value))
						})]
					}),
					numInput("Font px", "fontSize", 8, 140),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
							children: "Align"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: element.textAlign || "center",
							onChange: (e) => onChange({ textAlign: e.target.value }),
							className: "w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "left",
									children: "Left"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "center",
									children: "Center"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "right",
									children: "Right"
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 sm:grid-cols-4 gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
							children: "Weight"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: element.fontWeight || "800",
							onChange: (e) => onChange({ fontWeight: e.target.value }),
							className: "w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "500",
									children: "Medium (500)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "700",
									children: "Bold (700)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "800",
									children: "ExtraBold (800)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "900",
									children: "Black (900)"
								})
							]
						})]
					}),
					numInput("Tracking", "letterSpacing", -4, 24, .5),
					numInput("Line H", "lineHeight", .8, 3, .05),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[9px] font-bold uppercase tracking-wider text-slate-400",
							children: "Case"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: element.textTransform || "none",
							onChange: (e) => onChange({ textTransform: e.target.value }),
							className: "w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "none",
									children: "Normal"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "uppercase",
									children: "UPPERCASE"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "lowercase",
									children: "lowercase"
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "color",
							value: safeColorHex(element.fontColor, "#FFFFFF"),
							onChange: (e) => onChange({ fontColor: e.target.value.toUpperCase() }),
							className: "w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold",
							children: "Text Color"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "color",
							value: safeColorHex(element.backgroundColor, "#0F172A"),
							onChange: (e) => onChange({ backgroundColor: e.target.value.toUpperCase() }),
							className: "w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold",
							children: "Fill Color"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "color",
							value: safeColorHex(element.borderColor, "#334155"),
							onChange: (e) => onChange({ borderColor: e.target.value.toUpperCase() }),
							className: "w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold",
							children: "Border"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "color",
							value: safeColorHex(element.glowColor, "#EA580C"),
							onChange: (e) => onChange({ glowColor: e.target.value.toUpperCase() }),
							className: "w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold",
							children: "Glow"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 sm:grid-cols-5 gap-1.5",
				children: [
					numInput("Opacity", "opacity", .05, 1, .05),
					numInput("Fill Opac", "backgroundOpacity", 0, 1, .05),
					numInput("Border W", "borderWidth", 0, 16),
					numInput("Radius", "borderRadius", 0, 999),
					numInput("Glow px", "glowIntensity", 0, 48)
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onChange({ backgroundColor: "transparent" }),
						className: "px-2 py-1 rounded border border-slate-700 bg-slate-900 text-[10px] font-semibold hover:bg-slate-800",
						children: "Clear Fill"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: Boolean(element.gradientEnabled),
							onChange: (e) => onChange({ gradientEnabled: e.target.checked }),
							className: "w-3.5 h-3.5 rounded border-slate-600 text-orange-500"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Linear Gradient" })]
					}),
					element.gradientEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "color",
								value: safeColorHex(element.gradientFrom, "#1E293B"),
								onChange: (e) => onChange({ gradientFrom: e.target.value.toUpperCase() }),
								className: "w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] text-slate-400",
								children: "→"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "color",
								value: safeColorHex(element.gradientTo, "#0F172A"),
								onChange: (e) => onChange({ gradientTo: e.target.value.toUpperCase() }),
								className: "w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
							})
						]
					})
				]
			})
		]
	});
}
// src/components/obs/designer/ScoreboardCanvasEditor.tsx
function ScoreboardCanvasEditor({ canvas, orientation, sport, matchId, stream, score, config, onChange, onOrientationChange, disabled = false }) {
	const [selectedIds, setSelectedIds] = (0, import_react.useState)([]);
	const [zoom, setZoom] = (0, import_react.useState)(.72);
	const [showLayersDrawer, setShowLayersDrawer] = (0, import_react.useState)(true);
	const [pastHistory, setPastHistory] = (0, import_react.useState)([]);
	const [futureHistory, setFutureHistory] = (0, import_react.useState)([]);
	const [guideLines, setGuideLines] = (0, import_react.useState)({
		x: null,
		y: null
	});
	const [liveDragCanvas, setLiveDragCanvas] = (0, import_react.useState)(null);
	const [dragBadge, setDragBadge] = (0, import_react.useState)(null);
	const [canvasSizeDraft, setCanvasSizeDraft] = (0, import_react.useState)({});
	const stageRef = (0, import_react.useRef)(null);
	const dragStateRef = (0, import_react.useRef)(null);
	const activeCanvas = liveDragCanvas || canvas;
	const canvasW = Math.max(240, activeCanvas.canvasWidth || (orientation === "portrait" ? 960 : 1180));
	const canvasH = Math.max(48, activeCanvas.canvasHeight || (orientation === "portrait" ? 176 : 132));
	const gridStep = Math.max(4, activeCanvas.gridSize || 10);
	const commitCanvas = (0, import_react.useCallback)((next, recordHistory = true) => {
		if (recordHistory) {
			setPastHistory((prev) => [...prev.slice(-24), canvas]);
			setFutureHistory([]);
		}
		onChange(next);
	}, [canvas, onChange]);
	const handleUndo = (0, import_react.useCallback)(() => {
		setPastHistory((prev) => {
			if (prev.length === 0) return prev;
			const prevState = prev[prev.length - 1];
			setFutureHistory((f) => [canvas, ...f.slice(0, 24)]);
			onChange(prevState);
			return prev.slice(0, -1);
		});
	}, [canvas, onChange]);
	const handleRedo = (0, import_react.useCallback)(() => {
		setFutureHistory((prev) => {
			if (prev.length === 0) return prev;
			const nextState = prev[0];
			setPastHistory((p) => [...p.slice(-24), canvas]);
			onChange(nextState);
			return prev.slice(1);
		});
	}, [canvas, onChange]);
	(0, import_react.useEffect)(() => {
		setCanvasSizeDraft({});
	}, [
		orientation,
		canvas.canvasWidth,
		canvas.canvasHeight
	]);
	(0, import_react.useEffect)(() => {
		function onKeyDown(e) {
			const target = e.target;
			const tag = target?.tagName?.toLowerCase();
			if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) return;
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				if (e.shiftKey) handleRedo();
				else handleUndo();
			} else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
				e.preventDefault();
				handleRedo();
			}
		}
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [handleUndo, handleRedo]);
	const selectedPrimaryId = selectedIds[selectedIds.length - 1] || null;
	const selectedElement = (0, import_react.useMemo)(() => activeCanvas.elements.find((e) => e.id === selectedPrimaryId) || null, [activeCanvas.elements, selectedPrimaryId]);
	const sortedElements = (0, import_react.useMemo)(() => [...activeCanvas.elements].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)), [activeCanvas.elements]);
	const dragOptsRef = (0, import_react.useRef)({
		zoom,
		snapToGrid: canvas.snapToGrid,
		gridStep,
		canvasW,
		canvasH,
		onChange
	});
	dragOptsRef.current = {
		zoom,
		snapToGrid: canvas.snapToGrid,
		gridStep,
		canvasW,
		canvasH,
		onChange
	};
	(0, import_react.useEffect)(() => {
		function onPointerMove(ev) {
			const drag = dragStateRef.current;
			if (!drag) return;
			const opts = dragOptsRef.current;
			const dx = (ev.clientX - drag.startClientX) / opts.zoom;
			const dy = (ev.clientY - drag.startClientY) / opts.zoom;
			const snapVal = (v) => opts.snapToGrid ? Math.round(v / opts.gridStep) * opts.gridStep : Math.round(v);
			let guideX = null;
			let guideY = null;
			let badge = null;
			const nextElements = drag.snapshotCanvas.elements.map((el) => {
				if (el.id !== drag.elementId) return el;
				if (drag.mode === "move") {
					let nextX = snapVal(drag.origX + dx);
					let nextY = snapVal(drag.origY + dy);
					const centerX = nextX + el.width / 2;
					const centerY = nextY + el.height / 2;
					if (Math.abs(centerX - opts.canvasW / 2) <= 8) {
						nextX = Math.round(opts.canvasW / 2 - el.width / 2);
						guideX = Math.round(opts.canvasW / 2);
					}
					if (Math.abs(centerY - opts.canvasH / 2) <= 8) {
						nextY = Math.round(opts.canvasH / 2 - el.height / 2);
						guideY = Math.round(opts.canvasH / 2);
					}
					badge = {
						x: nextX,
						y: Math.max(0, nextY - 22),
						text: `X: ${nextX}  Y: ${nextY}`
					};
					return {
						...el,
						x: nextX,
						y: nextY
					};
				}
				const nextW = drag.mode === "resize-h" ? drag.origW : Math.max(8, snapVal(drag.origW + dx));
				const nextH = drag.mode === "resize-w" ? drag.origH : Math.max(6, snapVal(drag.origH + dy));
				badge = {
					x: el.x,
					y: Math.max(0, el.y - 22),
					text: `W: ${nextW}px × H: ${nextH}px`
				};
				return {
					...el,
					width: nextW,
					height: nextH
				};
			});
			const nextCanvas = {
				...drag.snapshotCanvas,
				elements: nextElements
			};
			drag.didChange = true;
			drag.lastCanvas = nextCanvas;
			setGuideLines({
				x: guideX,
				y: guideY
			});
			setDragBadge(badge);
			setLiveDragCanvas(nextCanvas);
		}
		function finishDrag() {
			const drag = dragStateRef.current;
			if (!drag) return;
			dragStateRef.current = null;
			setGuideLines({
				x: null,
				y: null
			});
			setDragBadge(null);
			setLiveDragCanvas(null);
			if (drag.didChange) {
				setPastHistory((prev) => [...prev.slice(-24), drag.snapshotCanvas]);
				setFutureHistory([]);
				dragOptsRef.current.onChange(drag.lastCanvas);
			}
		}
		window.addEventListener("pointermove", onPointerMove);
		window.addEventListener("pointerup", finishDrag);
		window.addEventListener("pointercancel", finishDrag);
		return () => {
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("pointerup", finishDrag);
			window.removeEventListener("pointercancel", finishDrag);
		};
	}, []);
	const handleLoadStarter = () => {
		const els = createStarterCanvasElements(sport, orientation === "portrait");
		const w = orientation === "portrait" ? 960 : DEFAULT_CANVAS_LANDSCAPE_WIDTH;
		const h = orientation === "portrait" ? 176 : 132;
		commitCanvas({
			...canvas,
			useCanvasLayout: true,
			canvasWidth: w,
			canvasHeight: h,
			elements: els
		});
		if (els.length > 0) setSelectedIds([els[0].id]);
	};
	const handleAddElement = (item) => {
		const maxZ = canvas.elements.reduce((acc, el) => Math.max(acc, el.zIndex || 0), 1);
		const created = buildElementFromLibraryItem(item, {
			x: Math.round(canvasW / 2 - item.defaultW / 2),
			y: Math.round(canvasH / 2 - item.defaultH / 2),
			zIndex: maxZ + 1,
			teamAColor: config.teamAColor,
			teamBColor: config.teamBColor
		});
		commitCanvas({
			...canvas,
			useCanvasLayout: true,
			elements: [...canvas.elements, created]
		});
		setSelectedIds([created.id]);
	};
	const updateElement = (id, patch) => {
		commitCanvas({
			...canvas,
			elements: canvas.elements.map((el) => el.id === id ? {
				...el,
				...patch
			} : el)
		});
	};
	const duplicateById = (id) => {
		const target = canvas.elements.find((e) => e.id === id);
		if (!target) return;
		const maxZ = canvas.elements.reduce((acc, el) => Math.max(acc, el.zIndex || 0), 1);
		const copy = {
			...target,
			id: `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
			layerName: `${target.layerName} Copy`,
			x: target.x + 16,
			y: target.y + 12,
			zIndex: maxZ + 1,
			locked: false
		};
		commitCanvas({
			...canvas,
			elements: [...canvas.elements, copy]
		});
		setSelectedIds([copy.id]);
	};
	const duplicateSelected = () => {
		if (!selectedElement) return;
		duplicateById(selectedElement.id);
	};
	const updateCanvasDimensions = (patch) => {
		commitCanvas({
			...canvas,
			...patch.canvasWidth !== void 0 ? { canvasWidth: Math.min(1920, Math.max(240, Math.round(patch.canvasWidth))) } : {},
			...patch.canvasHeight !== void 0 ? { canvasHeight: Math.min(1080, Math.max(48, Math.round(patch.canvasHeight))) } : {}
		}, false);
	};
	const resetCanvasDimensions = () => {
		const w = orientation === "portrait" ? 960 : DEFAULT_CANVAS_LANDSCAPE_WIDTH;
		const h = orientation === "portrait" ? 176 : 132;
		setCanvasSizeDraft({});
		commitCanvas({
			...canvas,
			canvasWidth: w,
			canvasHeight: h
		});
	};
	const deleteSelected = () => {
		if (selectedIds.length === 0) return;
		const removeSet = new Set(selectedIds);
		commitCanvas({
			...canvas,
			elements: canvas.elements.filter((el) => !removeSet.has(el.id))
		});
		setSelectedIds([]);
	};
	const alignSelected = (mode) => {
		if (!selectedElement || selectedElement.locked) return;
		let patch = {};
		if (mode === "left") patch = { x: 10 };
		if (mode === "right") patch = { x: Math.max(0, canvasW - selectedElement.width - 10) };
		if (mode === "center-h") patch = { x: Math.round((canvasW - selectedElement.width) / 2) };
		if (mode === "center-v") patch = { y: Math.round((canvasH - selectedElement.height) / 2) };
		updateElement(selectedElement.id, patch);
	};
	const handleGroupSelected = () => {
		if (selectedIds.length < 2) return;
		const groupId = `grp_${Date.now().toString(36)}`;
		const selSet = new Set(selectedIds);
		commitCanvas({
			...canvas,
			elements: canvas.elements.map((el) => selSet.has(el.id) ? {
				...el,
				groupId
			} : el),
			groups: [...canvas.groups || [], {
				groupId,
				name: `Group ${(canvas.groups || []).length + 1}`,
				visible: true,
				locked: false
			}]
		});
	};
	const handleUngroupSelected = () => {
		if (!selectedElement?.groupId) return;
		const gid = selectedElement.groupId;
		commitCanvas({
			...canvas,
			elements: canvas.elements.map((el) => el.groupId === gid ? {
				...el,
				groupId: void 0
			} : el),
			groups: (canvas.groups || []).filter((g) => g.groupId !== gid)
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4 text-orange-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
						className: "text-xs font-extrabold uppercase tracking-wider",
						children: [
							"Visual Drag & Drop Scoreboard Canvas (",
							orientation.toUpperCase(),
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] text-slate-400",
						children: "Drag, resize, align, snap, group & bind live telemetry separately for Landscape and Portrait"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5",
						children: ["landscape", "portrait"].map((ori) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onOrientationChange(ori),
							className: `px-2.5 py-1 text-[10px] font-bold uppercase rounded-md ${orientation === ori ? "bg-orange-600 text-white" : "text-slate-300 hover:bg-slate-800"}`,
							children: ori === "landscape" ? "Landscape 16:9" : "Portrait 9:16"
						}, ori))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-[11px] font-bold cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: canvas.useCanvasLayout,
							disabled,
							onChange: (e) => commitCanvas({
								...canvas,
								useCanvasLayout: e.target.checked
							}),
							className: "w-3.5 h-3.5 rounded border-slate-500 text-orange-500"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Active on Live" })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/90",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: handleLoadStarter,
						className: "px-2.5 py-1 rounded bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-bold",
						children: "Load Starter Layout"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: pastHistory.length === 0,
						onClick: handleUndo,
						title: "Undo",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950 disabled:opacity-40",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: futureHistory.length === 0,
						onClick: handleRedo,
						title: "Redo",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950 disabled:opacity-40",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Redo2, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-px h-4 bg-slate-700 mx-0.5" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => alignSelected("left"),
						title: "Align Left",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextAlignStart, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => alignSelected("center-h"),
						title: "Center Horizontal",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignCenterHorizontal, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => alignSelected("right"),
						title: "Align Right",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextAlignEnd, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => alignSelected("center-v"),
						title: "Center Vertical",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignCenterVertical, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-px h-4 bg-slate-700 mx-0.5" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => commitCanvas({
							...canvas,
							showGrid: !canvas.showGrid
						}, false),
						title: "Toggle Grid",
						className: `p-1.5 rounded border ${canvas.showGrid ? "border-sky-500 bg-sky-500/20 text-sky-300" : "border-slate-700 bg-slate-950 text-slate-400"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Grid3x3, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => commitCanvas({
							...canvas,
							snapToGrid: !canvas.snapToGrid
						}, false),
						title: "Snap to Grid",
						className: `p-1.5 rounded border ${canvas.snapToGrid ? "border-emerald-500 bg-emerald-500/20 text-emerald-300" : "border-slate-700 bg-slate-950 text-slate-400"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Magnet, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setZoom((z) => Math.max(.35, Math.round((z - .1) * 100) / 100)),
						title: "Zoom Out",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomOut, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[10px] font-mono font-bold text-slate-300 min-w-[38px] text-center",
						children: [Math.round(zoom * 100), "%"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setZoom((z) => Math.min(1.5, Math.round((z + .1) * 100) / 100)),
						title: "Zoom In",
						className: "p-1.5 rounded border border-slate-700 bg-slate-950",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomIn, { className: "w-3.5 h-3.5" })
					}),
					selectedIds.length >= 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleGroupSelected,
						className: "inline-flex items-center gap-1 px-2 py-1 rounded border border-purple-500/60 bg-purple-600/20 text-purple-200 text-[10px] font-bold",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderPlus, { className: "w-3 h-3" }),
							"Group (",
							selectedIds.length,
							")"
						]
					}),
					selectedElement?.groupId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleUngroupSelected,
						className: "inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-600 bg-slate-800 text-[10px] font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ungroup, { className: "w-3 h-3" }), "Ungroup"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowLayersDrawer((v) => !v),
						className: "inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-950 text-[10px] font-bold ml-auto",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3 h-3" }),
							"Layers (",
							activeCanvas.elements.length,
							")"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							commitCanvas({
								...DEFAULT_CUSTOM_CANVAS_CONFIG,
								elements: [],
								groups: []
							});
							setSelectedIds([]);
						},
						title: "Clear Canvas",
						className: "inline-flex items-center gap-1 px-2 py-1 rounded border border-red-800/70 bg-red-950/40 text-red-300 text-[10px] font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), "Clear"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900/70",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-[200px] flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-[10px] font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap",
								children: "Width (px)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 240,
								max: 1920,
								step: 1,
								disabled,
								value: canvasSizeDraft.w ?? String(canvasW),
								onChange: (e) => {
									const raw = e.target.value;
									setCanvasSizeDraft((prev) => ({
										...prev,
										w: raw
									}));
									if (raw.trim() === "") return;
									const n = Number(raw);
									if (Number.isFinite(n) && n >= 240 && n <= 1920) updateCanvasDimensions({ canvasWidth: n });
								},
								onBlur: () => {
									const raw = canvasSizeDraft.w;
									setCanvasSizeDraft((prev) => ({
										...prev,
										w: void 0
									}));
									if (raw !== void 0 && raw.trim() !== "") {
										const n = Number(raw);
										if (Number.isFinite(n)) updateCanvasDimensions({ canvasWidth: n });
									}
								},
								className: "w-[68px] px-2 py-1 rounded border border-slate-700 bg-slate-950 text-[11px] font-mono font-bold text-white"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "range",
								min: 240,
								max: 1920,
								step: 10,
								disabled,
								value: canvasW,
								onChange: (e) => {
									setCanvasSizeDraft((prev) => ({
										...prev,
										w: void 0
									}));
									updateCanvasDimensions({ canvasWidth: Number(e.target.value) });
								},
								className: "flex-1 min-w-[70px] h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-[200px] flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-[10px] font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap",
								children: "Height (px)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 48,
								max: 1080,
								step: 1,
								disabled,
								value: canvasSizeDraft.h ?? String(canvasH),
								onChange: (e) => {
									const raw = e.target.value;
									setCanvasSizeDraft((prev) => ({
										...prev,
										h: raw
									}));
									if (raw.trim() === "") return;
									const n = Number(raw);
									if (Number.isFinite(n) && n >= 48 && n <= 1080) updateCanvasDimensions({ canvasHeight: n });
								},
								onBlur: () => {
									const raw = canvasSizeDraft.h;
									setCanvasSizeDraft((prev) => ({
										...prev,
										h: void 0
									}));
									if (raw !== void 0 && raw.trim() !== "") {
										const n = Number(raw);
										if (Number.isFinite(n)) updateCanvasDimensions({ canvasHeight: n });
									}
								},
								className: "w-[68px] px-2 py-1 rounded border border-slate-700 bg-slate-950 text-[11px] font-mono font-bold text-white"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "range",
								min: 48,
								max: 1080,
								step: 4,
								disabled,
								value: canvasH,
								onChange: (e) => {
									setCanvasSizeDraft((prev) => ({
										...prev,
										h: void 0
									}));
									updateCanvasDimensions({ canvasHeight: Number(e.target.value) });
								},
								className: "flex-1 min-w-[70px] h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[10px] font-mono font-bold text-orange-300 bg-slate-950 border border-slate-800 px-2 py-1 rounded",
							children: [
								canvasW,
								" × ",
								canvasH,
								" px"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled,
							onClick: resetCanvasDimensions,
							className: "inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800 text-[10px] font-semibold text-slate-300",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-2.5 h-2.5" }), "Reset Size"]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl border border-slate-800 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] bg-slate-950 p-3 overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: stageRef,
					style: {
						width: `${canvasW * zoom}px`,
						height: `${canvasH * zoom}px`
					},
					onClick: () => setSelectedIds([]),
					className: "relative mx-auto rounded-lg border border-slate-700/80 bg-slate-900/85 overflow-hidden shadow-2xl select-none",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						style: {
							width: `${canvasW}px`,
							height: `${canvasH}px`,
							transform: `scale(${zoom})`,
							transformOrigin: "top left",
							backgroundImage: activeCanvas.showGrid ? `linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)` : void 0,
							backgroundSize: activeCanvas.showGrid ? `${gridStep}px ${gridStep}px` : void 0
						},
						className: "relative",
						children: [
							guideLines.x !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: { left: `${guideLines.x}px` },
								className: "absolute top-0 bottom-0 w-px bg-cyan-400 z-[999] pointer-events-none"
							}),
							guideLines.y !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: { top: `${guideLines.y}px` },
								className: "absolute left-0 right-0 h-px bg-cyan-400 z-[999] pointer-events-none"
							}),
							dragBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									left: `${dragBadge.x}px`,
									top: `${dragBadge.y}px`
								},
								className: "absolute z-[1000] px-1.5 py-0.5 rounded bg-slate-950/95 border border-orange-400 text-[10px] font-mono font-bold text-orange-300 whitespace-nowrap pointer-events-none shadow-lg",
								children: dragBadge.text
							}),
							sortedElements.map((el) => {
								if (el.visible === false) return null;
								const isSelected = selectedIds.includes(el.id);
								const resolved = el.bindingKey ? resolveScoreboardBindingValue(el.bindingKey, {
									stream,
									score,
									config
								}) : null;
								let bg = sanitizeCssColor(el.backgroundColor, "transparent");
								if (resolved?.colorHex) bg = resolved.colorHex;
								if (el.gradientEnabled && el.gradientFrom && el.gradientTo) bg = `linear-gradient(${el.gradientAngle ?? 90}deg, ${el.gradientFrom}, ${el.gradientTo})`;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onClick: (e) => {
										e.stopPropagation();
										if (e.shiftKey) setSelectedIds((prev) => prev.includes(el.id) ? prev.filter((x) => x !== el.id) : [...prev, el.id]);
										else setSelectedIds([el.id]);
									},
									onPointerDown: (e) => {
										e.stopPropagation();
										if (e.shiftKey) return;
										setSelectedIds([el.id]);
										if (el.locked) return;
										e.currentTarget.setPointerCapture?.(e.pointerId);
										dragStateRef.current = {
											mode: "move",
											elementId: el.id,
											startClientX: e.clientX,
											startClientY: e.clientY,
											origX: el.x,
											origY: el.y,
											origW: el.width,
											origH: el.height,
											didChange: false,
											lastCanvas: canvas,
											snapshotCanvas: canvas
										};
									},
									style: {
										position: "absolute",
										left: `${el.x}px`,
										top: `${el.y}px`,
										width: `${el.width}px`,
										height: `${el.height}px`,
										zIndex: el.zIndex ?? 1,
										opacity: el.opacity ?? 1,
										transform: el.rotation ? `rotate(${el.rotation}deg)` : void 0,
										background: bg,
										borderWidth: el.borderWidth ? `${el.borderWidth}px` : void 0,
										borderStyle: el.borderWidth ? el.borderStyle || "solid" : void 0,
										borderColor: el.borderWidth ? sanitizeCssColor(el.borderColor, "#334155") : void 0,
										borderRadius: el.shapeKind === "circle" ? "9999px" : `${el.borderRadius ?? 6}px`,
										color: sanitizeCssColor(el.fontColor, "#FFFFFF"),
										fontFamily: el.fontFamily,
										fontSize: `${el.fontSize ?? 16}px`,
										fontWeight: el.fontWeight || "800",
										textAlign: el.textAlign || "center",
										display: "flex",
										alignItems: "center",
										justifyContent: el.textAlign === "left" ? "flex-start" : el.textAlign === "right" ? "flex-end" : "center",
										paddingLeft: `${el.paddingX ?? 4}px`,
										paddingRight: `${el.paddingX ?? 4}px`,
										cursor: el.locked ? "not-allowed" : "move",
										outline: isSelected ? "2px solid #F97316" : "1px dashed rgba(148,163,184,0.2)"
									},
									children: [el.kind === "qr" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastQrImg, {
										url: el.qrUrl || "https://maidanlive.com",
										sizePx: el.width,
										className: "w-full h-full"
									}) : el.kind === "image" || el.kind === "sponsor_logo" || el.kind === "brand_logo" || el.bindingKey === "teamA.logo" || el.bindingKey === "teamB.logo" ? sanitizeSafeMediaOrLinkUrl(resolved?.imageUrl || el.imageUrl) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: sanitizeSafeMediaOrLinkUrl(resolved?.imageUrl || el.imageUrl),
										alt: el.layerName,
										className: "w-full h-full object-contain pointer-events-none"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] opacity-80 truncate pointer-events-none",
										children: resolved?.text || el.layerName
									}) : el.kind === "shape" ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate pointer-events-none",
										children: resolved ? resolved.text : el.text || el.layerName
									}), isSelected && !el.locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											onPointerDown: (e) => {
												e.stopPropagation();
												e.currentTarget.setPointerCapture?.(e.pointerId);
												dragStateRef.current = {
													mode: "resize-w",
													elementId: el.id,
													startClientX: e.clientX,
													startClientY: e.clientY,
													origX: el.x,
													origY: el.y,
													origW: el.width,
													origH: el.height,
													didChange: false,
													lastCanvas: canvas,
													snapshotCanvas: canvas
												};
											},
											title: "Drag to resize width",
											className: "w-2.5 h-5 rounded-sm bg-cyan-400 border border-slate-950 absolute -right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											onPointerDown: (e) => {
												e.stopPropagation();
												e.currentTarget.setPointerCapture?.(e.pointerId);
												dragStateRef.current = {
													mode: "resize-h",
													elementId: el.id,
													startClientX: e.clientX,
													startClientY: e.clientY,
													origX: el.x,
													origY: el.y,
													origW: el.width,
													origH: el.height,
													didChange: false,
													lastCanvas: canvas,
													snapshotCanvas: canvas
												};
											},
											title: "Drag to resize height",
											className: "w-5 h-2.5 rounded-sm bg-cyan-400 border border-slate-950 absolute left-1/2 -translate-x-1/2 -bottom-1.5 cursor-ns-resize"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											onPointerDown: (e) => {
												e.stopPropagation();
												e.currentTarget.setPointerCapture?.(e.pointerId);
												dragStateRef.current = {
													mode: "resize",
													elementId: el.id,
													startClientX: e.clientX,
													startClientY: e.clientY,
													origX: el.x,
													origY: el.y,
													origW: el.width,
													origH: el.height,
													didChange: false,
													lastCanvas: canvas,
													snapshotCanvas: canvas
												};
											},
											title: "Drag to resize width & height",
											className: "w-3.5 h-3.5 rounded-sm bg-orange-500 border border-white absolute -right-1.5 -bottom-1.5 cursor-nwse-resize"
										})
									] })]
								}, el.id);
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-[10px] font-extrabold uppercase tracking-wider text-orange-400",
							children: "1. Add Telemetry & Design Elements"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardElementsLibrary, {
							sport,
							onAddElement: handleAddElement,
							disabled
						})]
					}),
					showLayersDrawer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "block text-[10px] font-extrabold uppercase tracking-wider text-slate-300",
							children: [
								"2. Layers Stack (",
								sortedElements.length,
								") — Hold Shift to multi-select for Group"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "max-h-[140px] overflow-y-auto space-y-1 pr-1",
							children: [...sortedElements].reverse().map((el) => {
								const isSel = selectedIds.includes(el.id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onClick: (e) => setSelectedIds((prev) => e.shiftKey ? prev.includes(el.id) ? prev.filter((x) => x !== el.id) : [...prev, el.id] : [el.id]),
									className: `flex items-center justify-between gap-2 px-2 py-1 rounded border text-[11px] cursor-pointer ${isSel ? "border-orange-500 bg-orange-500/15 text-white" : "border-slate-800 bg-slate-950/70 text-slate-300 hover:bg-slate-900"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "truncate font-semibold",
										children: [
											"[",
											el.zIndex,
											"] ",
											el.layerName
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1 shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: (e) => {
													e.stopPropagation();
													updateElement(el.id, { visible: !el.visible });
												},
												className: "p-0.5 text-slate-400 hover:text-white",
												children: el.visible ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3 h-3" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: (e) => {
													e.stopPropagation();
													updateElement(el.id, { locked: !el.locked });
												},
												className: "p-0.5 text-slate-400 hover:text-amber-300",
												children: el.locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3 text-amber-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3 h-3" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: (e) => {
													e.stopPropagation();
													duplicateById(el.id);
												},
												className: "p-0.5 text-slate-400 hover:text-sky-300",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3 h-3" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: (e) => {
													e.stopPropagation();
													commitCanvas({
														...canvas,
														elements: canvas.elements.filter((item) => item.id !== el.id)
													});
												},
												className: "p-0.5 text-slate-400 hover:text-red-400",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" })
											})
										]
									})]
								}, el.id);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardElementInspector, {
						element: selectedElement,
						matchId,
						disabled,
						onChange: (patch) => selectedElement && updateElement(selectedElement.id, patch),
						onDuplicate: duplicateSelected,
						onDelete: deleteSelected,
						onBringForward: () => selectedElement && updateElement(selectedElement.id, { zIndex: (selectedElement.zIndex || 1) + 1 }),
						onSendBackward: () => selectedElement && updateElement(selectedElement.id, { zIndex: Math.max(0, (selectedElement.zIndex || 1) - 1) })
					})
				]
			})
		]
	});
}
// src/components/obs/designer/ScoreboardTemplatesPanel.tsx
function ScoreboardTemplatesPanel({ matchId, sport, config, onApplyLiveResult, disabled = false }) {
	const [templates, setTemplates] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const [newName, setNewName] = (0, import_react.useState)("");
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const fileInputRef = (0, import_react.useRef)(null);
	const loadTemplates = (0, import_react.useCallback)(async () => {
		setLoading(true);
		try {
			const list = await scoreboardDesignerService.listTemplates({
				sport,
				matchId
			});
			setTemplates(list);
		} catch {
			setFeedback("Could not load saved templates.");
		} finally {
			setLoading(false);
		}
	}, [sport, matchId]);
	(0, import_react.useEffect)(() => {
		loadTemplates();
	}, [loadTemplates]);
	const buildCurrentSnapshot = () => ({
		style: config.style,
		theme: config.theme,
		teamAColor: config.teamAColor,
		teamBColor: config.teamBColor,
		customScoreboardDesign: config.customScoreboardDesign,
		portraitConfig: config.portraitConfig,
		landscapeConfig: config.landscapeConfig,
		lowerThirdSystem: config.lowerThirdSystem
	});
	const handleSaveNew = async () => {
		const clean = newName.trim() || `${sport} Custom Scoreboard`;
		setBusyId("create");
		setFeedback(null);
		try {
			const created = await scoreboardDesignerService.createTemplate({
				name: clean,
				sport,
				scope: "global",
				matchId,
				draftConfig: buildCurrentSnapshot(),
				publishNow: false
			});
			setTemplates((prev) => [created, ...prev]);
			setNewName("");
			setFeedback(`Saved draft "${created.name}".`);
		} catch {
			setFeedback("Failed to create template.");
		} finally {
			setBusyId(null);
		}
	};
	const handleUpdateDraft = async (tpl) => {
		setBusyId(tpl.id);
		setFeedback(null);
		try {
			const updated = await scoreboardDesignerService.updateTemplate(tpl.id, { draftConfig: buildCurrentSnapshot() });
			setTemplates((prev) => prev.map((t) => t.id === tpl.id ? updated : t));
			setFeedback(`Updated draft "${updated.name}".`);
		} catch {
			setFeedback("Failed to update template draft.");
		} finally {
			setBusyId(null);
		}
	};
	const handlePublish = async (tpl) => {
		setBusyId(tpl.id);
		setFeedback(null);
		try {
			const pub = await scoreboardDesignerService.publishTemplate(tpl.id, buildCurrentSnapshot());
			setTemplates((prev) => prev.map((t) => t.id === tpl.id ? pub : t));
			setFeedback(`Published "${pub.name}" v${pub.version}.`);
		} catch {
			setFeedback("Failed to publish template.");
		} finally {
			setBusyId(null);
		}
	};
	const handleRevert = async (tpl) => {
		setBusyId(tpl.id);
		setFeedback(null);
		try {
			const rev = await scoreboardDesignerService.revertTemplate(tpl.id);
			setTemplates((prev) => prev.map((t) => t.id === tpl.id ? rev : t));
			setFeedback(`Reverted "${rev.name}" to previous version.`);
		} catch (err) {
			setFeedback(err?.response?.data?.message || "No previous published version available.");
		} finally {
			setBusyId(null);
		}
	};
	const handleDuplicate = async (tpl) => {
		setBusyId(tpl.id);
		setFeedback(null);
		try {
			const dup = await scoreboardDesignerService.duplicateTemplate(tpl.id);
			setTemplates((prev) => [dup, ...prev]);
			setFeedback(`Duplicated as "${dup.name}".`);
		} catch {
			setFeedback("Failed to duplicate template.");
		} finally {
			setBusyId(null);
		}
	};
	const handleApplyLive = async (tpl) => {
		setBusyId(tpl.id);
		setFeedback(null);
		try {
			onApplyLiveResult((await scoreboardDesignerService.applyTemplateToMatch(tpl.id, matchId, { useDraft: tpl.status !== "published" })).overlayConfig);
			setFeedback(`Applied "${tpl.name}" live without interrupting video!`);
		} catch {
			setFeedback("Failed to apply template live.");
		} finally {
			setBusyId(null);
		}
	};
	const handleExport = async (tpl) => {
		try {
			const data = await scoreboardDesignerService.exportTemplate(tpl.id);
			const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = `${tpl.name.replace(/[^a-z0-9-_]+/gi, "_").toLowerCase()}.maidan-template.json`;
			a.click();
			URL.revokeObjectURL(url);
		} catch {
			setFeedback("Failed to export template JSON.");
		}
	};
	const handleImportFile = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		try {
			const text = await file.text();
			const parsed = JSON.parse(text);
			const imported = await scoreboardDesignerService.importTemplate({
				template: parsed?.template || parsed,
				matchId
			});
			setTemplates((prev) => [imported, ...prev]);
			setFeedback(`Imported "${imported.name}".`);
		} catch {
			setFeedback("Invalid template JSON file.");
		}
	};
	const handleDelete = async (tpl) => {
		setBusyId(tpl.id);
		try {
			await scoreboardDesignerService.deleteTemplate(tpl.id);
			setTemplates((prev) => prev.filter((t) => t.id !== tpl.id));
		} catch {
			setFeedback("Could not delete template.");
		} finally {
			setBusyId(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: newName,
						onChange: (e) => setNewName(e.target.value),
						placeholder: "New template name (e.g. Finals Neon Bar)",
						className: "flex-1 min-w-[180px] min-h-[34px] px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-900 text-white"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: disabled || busyId === "create",
						onClick: handleSaveNew,
						className: "inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), "Save Current as Draft"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						ref: fileInputRef,
						type: "file",
						accept: ".json,application/json",
						onChange: handleImportFile,
						className: "hidden"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => fileInputRef.current?.click(),
						className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }), "Import JSON"]
					})
				]
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 text-emerald-300 text-[11px] font-semibold",
				children: feedback
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 max-h-[300px] overflow-y-auto pr-1",
				children: [
					loading && templates.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-400 text-center py-4",
						children: "Loading saved templates..."
					}),
					!loading && templates.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-400 text-center py-4",
						children: "No custom scoreboard templates saved yet. Click “Save Current as Draft” to store your layout."
					}),
					templates.map((tpl) => {
						const isActive = config.lowerThirdSystem?.activeTemplateId === tpl.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `rounded-lg border p-2.5 space-y-2 ${isActive ? "border-emerald-500 bg-emerald-950/20" : "border-slate-800 bg-slate-900/70"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-bold text-white truncate",
												children: tpl.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-slate-800 text-slate-300",
												children: [
													"v",
													tpl.version,
													" · ",
													tpl.status
												]
											}),
											isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-600 text-white",
												children: "ACTIVE LIVE"
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[10px] text-slate-400",
										children: [
											"Sport: ",
											tpl.sport,
											" · Scope: ",
											tpl.scope
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: disabled || busyId === tpl.id,
											onClick: () => handleApplyLive(tpl),
											className: "inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3" }), "Apply Live"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: disabled || busyId === tpl.id,
											onClick: () => handleUpdateDraft(tpl),
											title: "Overwrite draft with current editor state",
											className: "inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3 h-3" }), "Update Draft"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: disabled || busyId === tpl.id,
											onClick: () => handlePublish(tpl),
											title: "Publish new version",
											className: "inline-flex items-center gap-1 px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3 h-3" }), "Publish"]
										}),
										tpl.previousPublishedConfig && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: disabled || busyId === tpl.id,
											onClick: () => handleRevert(tpl),
											title: "Revert to previous published version",
											className: "p-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-3 h-3 text-amber-300" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: disabled || busyId === tpl.id,
											onClick: () => handleDuplicate(tpl),
											title: "Duplicate",
											className: "p-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3 h-3" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleExport(tpl),
											title: "Export JSON",
											className: "p-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3 h-3" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: disabled || busyId === tpl.id,
											onClick: () => handleDelete(tpl),
											title: "Delete",
											className: "p-1.5 rounded border border-red-800/70 bg-red-950/60 text-red-400",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" })
										})
									]
								})]
							})
						}, tpl.id);
					})
				]
			})
		]
	});
}
// src/components/obs/CustomScoreboardDesigner.tsx
function mergeDesignerDraftPatch(baseConfig, prevDraft, nextPatch) {
	const prev = prevDraft || {};
	const merged = {
		...prev,
		...nextPatch
	};
	if (nextPatch.customScoreboardDesign) {
		const baseDesign = prev.customScoreboardDesign || baseConfig.customScoreboardDesign;
		merged.customScoreboardDesign = normalizeCustomScoreboardDesign({
			...baseDesign,
			...nextPatch.customScoreboardDesign,
			canvasLayout: nextPatch.customScoreboardDesign.canvasLayout ? {
				...baseDesign?.canvasLayout || DEFAULT_CUSTOM_CANVAS_CONFIG,
				...nextPatch.customScoreboardDesign.canvasLayout
			} : baseDesign?.canvasLayout
		});
	}
	if (nextPatch.portraitConfig) {
		const basePortrait = prev.portraitConfig || baseConfig.portraitConfig || {};
		merged.portraitConfig = {
			...basePortrait,
			...nextPatch.portraitConfig,
			...nextPatch.portraitConfig.customScoreboardDesign ? { customScoreboardDesign: {
				...basePortrait.customScoreboardDesign || {},
				...nextPatch.portraitConfig.customScoreboardDesign,
				...nextPatch.portraitConfig.customScoreboardDesign.canvasLayout ? { canvasLayout: {
					...basePortrait.customScoreboardDesign?.canvasLayout || DEFAULT_CUSTOM_CANVAS_CONFIG,
					...nextPatch.portraitConfig.customScoreboardDesign.canvasLayout
				} } : {}
			} } : {}
		};
	}
	if (nextPatch.landscapeConfig) {
		const baseLandscape = prev.landscapeConfig || baseConfig.landscapeConfig || {};
		merged.landscapeConfig = {
			...baseLandscape,
			...nextPatch.landscapeConfig,
			...nextPatch.landscapeConfig.customScoreboardDesign ? { customScoreboardDesign: {
				...baseLandscape.customScoreboardDesign || {},
				...nextPatch.landscapeConfig.customScoreboardDesign,
				...nextPatch.landscapeConfig.customScoreboardDesign.canvasLayout ? { canvasLayout: {
					...baseLandscape.customScoreboardDesign?.canvasLayout || DEFAULT_CUSTOM_CANVAS_CONFIG,
					...nextPatch.landscapeConfig.customScoreboardDesign.canvasLayout
				} } : {}
			} } : {}
		};
	}
	return merged;
}
var POSITION_SHORT_LABELS = {
	"top-left": "Top Left",
	"top-center": "Top Center",
	"top-right": "Top Right",
	"bottom-left": "Bot Left",
	"bottom-center": "Bot Center",
	"bottom-right": "Bot Right"
};
var LAYOUT_VARIANT_LABELS = {
	classic_bar: "Classic Bar",
	split_wings: "Split Wings",
	floating_pill: "Floating Pill",
	angled_ribbon: "Angled Ribbon",
	compact_tower: "Compact Bug"
};
var FONT_FAMILY_LABELS = {
	display: "Display",
	sans: "Clean Sans",
	mono: "Tech Mono"
};
var FONT_WEIGHT_LABELS = {
	bold: "Bold",
	extrabold: "ExtraBold",
	black: "Black"
};
var DESIGNER_PRESETS = [
	{
		id: "neon_cyber",
		label: "Neon Cyber",
		swatch: "linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)",
		design: { ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN }
	},
	{
		id: "championship_gold",
		label: "Champ Gold",
		swatch: "linear-gradient(135deg, #F59E0B 0%, #B45309 100%)",
		design: {
			...DEFAULT_CUSTOM_SCOREBOARD_DESIGN,
			layoutVariant: "split_wings",
			primaryColor: "#F59E0B",
			secondaryColor: "#38BDF8",
			backgroundColor: "#0B1120",
			backgroundOpacity: .94,
			accentColor: "#FBBF24",
			textColor: "#FEFCE8",
			subStripColor: "#050814",
			borderColor: "#F59E0B",
			borderWidth: 2,
			glowColor: "#F59E0B",
			glowIntensity: 18,
			borderRadius: 14,
			fontFamily: "display",
			fontWeight: "black"
		}
	},
	{
		id: "arena_carbon",
		label: "Arena Carbon",
		swatch: "linear-gradient(135deg, #EF4444 0%, #1E293B 100%)",
		design: {
			...DEFAULT_CUSTOM_SCOREBOARD_DESIGN,
			layoutVariant: "angled_ribbon",
			primaryColor: "#EF4444",
			secondaryColor: "#10B981",
			backgroundColor: "#111827",
			backgroundOpacity: .96,
			accentColor: "#F87171",
			textColor: "#F8FAFC",
			subStripColor: "#030712",
			borderColor: "#475569",
			borderWidth: 2,
			glowColor: "#EF4444",
			glowIntensity: 10,
			borderRadius: 6,
			fontFamily: "mono",
			fontWeight: "black"
		}
	},
	{
		id: "clean_ice",
		label: "Clean Ice",
		swatch: "linear-gradient(135deg, #E2E8F0 0%, #2563EB 100%)",
		design: {
			...DEFAULT_CUSTOM_SCOREBOARD_DESIGN,
			layoutVariant: "floating_pill",
			primaryColor: "#2563EB",
			secondaryColor: "#EA580C",
			backgroundColor: "#F8FAFC",
			backgroundOpacity: .95,
			accentColor: "#1D4ED8",
			textColor: "#0F172A",
			subStripColor: "#E2E8F0",
			borderColor: "#94A3B8",
			borderWidth: 2,
			glowColor: "#38BDF8",
			glowIntensity: 8,
			borderRadius: 24,
			fontFamily: "sans",
			fontWeight: "extrabold",
			showGradient: false
		}
	}
];
var COLOR_FIELDS = [
	{
		key: "primaryColor",
		label: "Team A / Left"
	},
	{
		key: "secondaryColor",
		label: "Team B / Right"
	},
	{
		key: "backgroundColor",
		label: "Bar Base"
	},
	{
		key: "subStripColor",
		label: "Sub-Strip"
	},
	{
		key: "accentColor",
		label: "Center Accent"
	},
	{
		key: "textColor",
		label: "Text Color"
	},
	{
		key: "borderColor",
		label: "Border Rim"
	},
	{
		key: "glowColor",
		label: "Neon Glow"
	}
];
function CustomScoreboardDesigner({ config, onChange, onDraftChange, onSave, onApplyFullConfig, disabled = false, darkSurface = true, serverLogoUrl, matchId, sport = "Cricket", stream, score }) {
	const [builderSubTab, setBuilderSubTab] = (0, import_react.useState)("canvas");
	const [canvasOrientation, setCanvasOrientation] = (0, import_react.useState)("landscape");
	const [logoThumbFailed, setLogoThumbFailed] = (0, import_react.useState)(false);
	const [draftPatch, setDraftPatch] = (0, import_react.useState)(null);
	const [savingDraft, setSavingDraft] = (0, import_react.useState)(false);
	const draftPatchRef = (0, import_react.useRef)(null);
	const onDraftChangeRef = (0, import_react.useRef)(onDraftChange);
	onDraftChangeRef.current = onDraftChange;
	const onSaveRef = (0, import_react.useRef)(onSave);
	onSaveRef.current = onSave;
	const onChangeRef = (0, import_react.useRef)(onChange);
	onChangeRef.current = onChange;
	const disabledRef = (0, import_react.useRef)(disabled);
	disabledRef.current = disabled;
	const savingDraftRef = (0, import_react.useRef)(savingDraft);
	savingDraftRef.current = savingDraft;
	const isDirty = Boolean(draftPatch && Object.keys(draftPatch).length > 0);
	const effectiveConfig = (0, import_react.useMemo)(() => draftPatch ? mergeOverlayConfigPatch(config, draftPatch) : config, [config, draftPatch]);
	const fallbackMock = (0, import_react.useMemo)(() => buildOverlayPreviewMockData(sport === "All" ? "Cricket" : sport), [sport]);
	const activeStream = stream || fallbackMock.stream;
	const activeScore = score !== void 0 ? score : fallbackMock.score;
	const envLogoUrl = useEnvBrandLogo(serverLogoUrl);
	const effectiveLogoUrl = resolveBrandLogoUrl(effectiveConfig, envLogoUrl) || BRAND_ASSETS.logoWhite;
	const previewLogoUrl = logoThumbFailed ? BRAND_ASSETS.logoWhite : effectiveLogoUrl;
	const hasExplicitEnvLogo = Boolean((serverLogoUrl || "").trim()) || Boolean(envLogoUrl) && envLogoUrl !== BRAND_ASSETS.logoWhite;
	(0, import_react.useEffect)(() => {
		setLogoThumbFailed(false);
	}, [effectiveLogoUrl]);
	(0, import_react.useEffect)(() => {
		draftPatchRef.current = null;
		setDraftPatch(null);
		onDraftChangeRef.current?.(null);
	}, [matchId]);
	const design = normalizeCustomScoreboardDesign(effectiveConfig.customScoreboardDesign);
	const logoSize = effectiveConfig.brandLogoSize ?? BRAND_LOGO_BOUNDS.brandLogoSize.defaultVal;
	const logoOpacity = effectiveConfig.brandLogoOpacity ?? BRAND_LOGO_BOUNDS.brandLogoOpacity.defaultVal;
	const logoOffsetX = effectiveConfig.brandLogoOffsetX ?? BRAND_LOGO_BOUNDS.brandLogoOffsetX.defaultVal;
	const logoOffsetY = effectiveConfig.brandLogoOffsetY ?? BRAND_LOGO_BOUNDS.brandLogoOffsetY.defaultVal;
	const stageDraftPatch = (0, import_react.useCallback)((patch) => {
		const nextDraft = mergeDesignerDraftPatch(config, draftPatchRef.current, patch);
		draftPatchRef.current = nextDraft;
		setDraftPatch(nextDraft);
		onDraftChangeRef.current?.(nextDraft);
	}, [config]);
	const discardDraft = (0, import_react.useCallback)(() => {
		draftPatchRef.current = null;
		setDraftPatch(null);
		onDraftChangeRef.current?.(null);
	}, []);
	const triggerSave = (0, import_react.useCallback)(async () => {
		const payload = draftPatchRef.current;
		if (!payload || Object.keys(payload).length === 0) return;
		if (disabledRef.current || savingDraftRef.current) return;
		setSavingDraft(true);
		try {
			if (onSaveRef.current) {
				if (await onSaveRef.current(payload) === false) return;
			} else onChangeRef.current(payload);
			if (draftPatchRef.current === payload) {
				draftPatchRef.current = null;
				setDraftPatch(null);
				onDraftChangeRef.current?.(null);
			}
		} finally {
			setSavingDraft(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		function handleKeyDown(e) {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
				e.preventDefault();
				triggerSave();
			}
		}
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [triggerSave]);
	function updateDesignField(patch) {
		const mergedDesign = normalizeCustomScoreboardDesign({
			...design,
			...patch
		});
		stageDraftPatch({
			style: "custom_designer",
			customScoreboardDesign: mergedDesign
		});
	}
	function updateLogoNumberField(key, value) {
		stageDraftPatch({ [key]: value });
	}
	const cardBg = darkSurface ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900";
	const subCardBg = darkSurface ? "bg-slate-900/80 border-slate-800" : "bg-white border-slate-200";
	const labelMuted = darkSurface ? "text-slate-400" : "text-slate-500";
	const inputCls = darkSurface ? "bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500" : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `sticky top-2 z-20 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xl backdrop-blur-md transition-colors ${isDirty ? "bg-amber-950/90 border-amber-500/60 text-amber-100" : darkSurface ? "bg-slate-950/90 border-slate-800 text-slate-200" : "bg-white/95 border-slate-200 text-slate-800"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [isDirty ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-extrabold uppercase tracking-wider truncate",
							children: savingDraft ? "Saving Changes..." : isDirty ? "Unsaved Custom Scoreboard Changes" : "All Changes Saved"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[10px] truncate ${isDirty ? "text-amber-200/80" : labelMuted}`,
							children: isDirty ? "Live editing is local & smooth — press Save or Ctrl+S to publish." : "Auto-save is off. Edit freely, then save once with Save or Ctrl+S."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [isDirty && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: disabled || savingDraft,
						onClick: discardDraft,
						className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-400/40 bg-slate-950/60 hover:bg-slate-900 text-[11px] font-bold text-amber-100 disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), "Discard"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !isDirty || disabled || savingDraft,
						onClick: () => void triggerSave(),
						className: `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wider transition-all ${isDirty && !disabled && !savingDraft ? "bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-lg shadow-orange-500/25 cursor-pointer" : "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingDraft ? "Saving..." : "Save Changes (Ctrl+S)" })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-xl border p-3.5 space-y-3 ${cardBg}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, { className: "w-4 h-4 text-pink-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-extrabold uppercase tracking-wider",
								children: "Broadcast Logo Overlay (All Screens)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[10px] ${labelMuted}`,
								children: "Position & resize your brand logo across OBS, Control Room & Player"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: effectiveConfig.showBrandLogo !== false,
								disabled,
								onChange: (e) => stageDraftPatch({ showBrandLogo: e.target.checked }),
								className: "w-4 h-4 rounded border-slate-500 text-pink-500"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Show" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg border p-2.5 flex items-center gap-3 ${subCardBg}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-20 h-12 rounded-md bg-slate-900/90 border border-slate-700/70 flex items-center justify-center p-1 shrink-0 overflow-hidden",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: previewLogoUrl,
								alt: "Broadcast Logo Preview",
								referrerPolicy: "no-referrer",
								onError: () => {
									if (previewLogoUrl !== BRAND_ASSETS.logoWhite) setLogoThumbFailed(true);
								},
								className: "max-h-full max-w-full object-contain"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-semibold",
								children: hasExplicitEnvLogo && !logoThumbFailed ? "Active .env Brand Logo" : "Default Folder Brand Logo"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[10px] truncate ${labelMuted}`,
								children: hasExplicitEnvLogo && !logoThumbFailed ? effectiveLogoUrl : "Showing assets/branding/logo-white.png (override with VITE_BRAND_LOGO_URL in .env)."
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`,
							children: "Logo Corner / Position"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-3 gap-1.5",
							children: OVERLAY_POSITIONS.map((pos) => {
								const active = (effectiveConfig.brandLogoPosition || "top-left") === pos;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled,
									onClick: () => stageDraftPatch({ brandLogoPosition: pos }),
									className: `min-h-[32px] px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors ${active ? "bg-pink-600 text-white border-pink-500" : darkSurface ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"}`,
									children: POSITION_SHORT_LABELS[pos]
								}, pos);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: "Logo Size"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-bold text-pink-400",
										children: [logoSize, "px"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: BRAND_LOGO_BOUNDS.brandLogoSize.min,
									max: BRAND_LOGO_BOUNDS.brandLogoSize.max,
									step: BRAND_LOGO_BOUNDS.brandLogoSize.step,
									value: logoSize,
									onChange: (e) => updateLogoNumberField("brandLogoSize", Number(e.target.value)),
									className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: "Opacity"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-bold text-pink-400",
										children: [Math.round(logoOpacity * 100), "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: BRAND_LOGO_BOUNDS.brandLogoOpacity.min,
									max: BRAND_LOGO_BOUNDS.brandLogoOpacity.max,
									step: BRAND_LOGO_BOUNDS.brandLogoOpacity.step,
									value: logoOpacity,
									onChange: (e) => updateLogoNumberField("brandLogoOpacity", Number(e.target.value)),
									className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: "Edge Margin X"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-bold text-pink-400",
										children: [logoOffsetX, "px"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: BRAND_LOGO_BOUNDS.brandLogoOffsetX.min,
									max: BRAND_LOGO_BOUNDS.brandLogoOffsetX.max,
									step: BRAND_LOGO_BOUNDS.brandLogoOffsetX.step,
									value: logoOffsetX,
									onChange: (e) => updateLogoNumberField("brandLogoOffsetX", Number(e.target.value)),
									className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: "Edge Margin Y"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-bold text-pink-400",
										children: [logoOffsetY, "px"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: BRAND_LOGO_BOUNDS.brandLogoOffsetY.min,
									max: BRAND_LOGO_BOUNDS.brandLogoOffsetY.max,
									step: BRAND_LOGO_BOUNDS.brandLogoOffsetY.step,
									value: logoOffsetY,
									onChange: (e) => updateLogoNumberField("brandLogoOffsetY", Number(e.target.value)),
									className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-xl border p-3.5 space-y-3.5 ${cardBg}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, { className: "w-4 h-4 text-purple-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-extrabold uppercase tracking-wider",
								children: "Custom Scoreboard Builder"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[10px] ${labelMuted}`,
								children: "Build your own broadcast scoreboard with custom palette, borders, glow & fonts"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [effectiveConfig.style !== "custom_designer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled,
								onClick: () => stageDraftPatch({ style: "custom_designer" }),
								className: "inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg bg-purple-600 hover:bg-purple-500 text-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Use Custom Style" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled,
								onClick: () => stageDraftPatch({
									style: "custom_designer",
									customScoreboardDesign: { ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN }
								}),
								className: "inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-lg border border-slate-600 hover:bg-slate-700/30",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset" })]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-1.5 p-1 rounded-xl border border-slate-800 bg-slate-900/90",
						children: [
							{
								id: "canvas",
								label: "Drag & Drop Canvas",
								icon: LayoutGrid
							},
							{
								id: "templates",
								label: "Templates & Versions",
								icon: Layers
							},
							{
								id: "frame",
								label: "Frame & Palette",
								icon: Palette
							}
						].map((tab) => {
							const Icon = tab.icon;
							const active = builderSubTab === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setBuilderSubTab(tab.id),
								className: `flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${active ? "bg-purple-600 text-white shadow" : "text-slate-300 hover:bg-slate-800"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label })]
							}, tab.id);
						})
					}),
					builderSubTab === "canvas" && (() => {
						const activeCanvas = canvasOrientation === "portrait" ? effectiveConfig.portraitConfig?.customScoreboardDesign?.canvasLayout || effectiveConfig.customScoreboardDesign.canvasLayout || DEFAULT_CUSTOM_CANVAS_CONFIG : effectiveConfig.landscapeConfig?.customScoreboardDesign?.canvasLayout || effectiveConfig.customScoreboardDesign.canvasLayout || DEFAULT_CUSTOM_CANVAS_CONFIG;
						const handleCanvasChange = (nextCanvas) => {
							if (canvasOrientation === "portrait") stageDraftPatch({
								style: "custom_designer",
								portraitConfig: {
									...effectiveConfig.portraitConfig || {},
									style: "custom_designer",
									customScoreboardDesign: {
										...effectiveConfig.portraitConfig?.customScoreboardDesign || {},
										canvasLayout: nextCanvas
									}
								}
							});
							else stageDraftPatch({
								style: "custom_designer",
								customScoreboardDesign: {
									...effectiveConfig.customScoreboardDesign,
									canvasLayout: nextCanvas
								},
								landscapeConfig: {
									...effectiveConfig.landscapeConfig || {},
									style: "custom_designer",
									customScoreboardDesign: {
										...effectiveConfig.landscapeConfig?.customScoreboardDesign || {},
										canvasLayout: nextCanvas
									}
								}
							});
						};
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardCanvasEditor, {
							canvas: activeCanvas,
							orientation: canvasOrientation,
							sport,
							matchId,
							stream: activeStream,
							score: activeScore,
							config: effectiveConfig,
							onChange: handleCanvasChange,
							onOrientationChange: setCanvasOrientation,
							disabled: disabled || savingDraft
						});
					})(),
					builderSubTab === "templates" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardTemplatesPanel, {
						matchId: matchId || activeStream.id,
						sport,
						config: effectiveConfig,
						disabled: disabled || savingDraft,
						onApplyLiveResult: (nextCfg) => {
							discardDraft();
							if (onApplyFullConfig) onApplyFullConfig(nextCfg);
							else onChange(nextCfg);
						}
					}),
					builderSubTab === "frame" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`,
								children: "Quick Starter Templates"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-1.5",
								children: DESIGNER_PRESETS.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled,
									onClick: () => stageDraftPatch({
										style: "custom_designer",
										customScoreboardDesign: { ...preset.design }
									}),
									className: `flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${subCardBg} hover:border-purple-500`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										style: { background: preset.swatch },
										className: "w-3.5 h-3.5 rounded-full shrink-0 border border-white/30"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: preset.label
									})]
								}, preset.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`,
								children: "Frame Geometry"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 sm:grid-cols-5 gap-1.5",
								children: CUSTOM_LAYOUT_VARIANTS.map((variant) => {
									const active = design.layoutVariant === variant;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled,
										onClick: () => updateDesignField({ layoutVariant: variant }),
										className: `px-2 py-1.5 rounded-lg border text-[10px] font-bold transition-colors ${active ? "bg-purple-600 text-white border-purple-500" : darkSurface ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"}`,
										children: LAYOUT_VARIANT_LABELS[variant]
									}, variant);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`,
								children: "Custom Colors"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
								children: COLOR_FIELDS.map((cf) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: `flex items-center gap-2 px-2 py-1.5 rounded-lg border cursor-pointer ${subCardBg}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "color",
										value: design[cf.key],
										disabled,
										onChange: (e) => updateDesignField({ [cf.key]: e.target.value.toUpperCase() }),
										className: "w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block text-[10px] font-semibold truncate",
											children: cf.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `block text-[9px] font-mono ${labelMuted}`,
											children: design[cf.key]
										})]
									})]
								}, cf.key))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold",
											children: "Background Opacity"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-bold text-purple-400",
											children: [Math.round(design.backgroundOpacity * 100), "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: CUSTOM_DESIGN_BOUNDS.backgroundOpacity.min,
										max: CUSTOM_DESIGN_BOUNDS.backgroundOpacity.max,
										step: CUSTOM_DESIGN_BOUNDS.backgroundOpacity.step,
										value: design.backgroundOpacity,
										onChange: (e) => updateDesignField({ backgroundOpacity: Number(e.target.value) }),
										className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold",
											children: "Corner Radius"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-bold text-purple-400",
											children: [design.borderRadius, "px"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: CUSTOM_DESIGN_BOUNDS.borderRadius.min,
										max: CUSTOM_DESIGN_BOUNDS.borderRadius.max,
										step: CUSTOM_DESIGN_BOUNDS.borderRadius.step,
										value: design.borderRadius,
										onChange: (e) => updateDesignField({ borderRadius: Number(e.target.value) }),
										className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold",
											children: "Border Width"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-bold text-purple-400",
											children: [design.borderWidth, "px"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: CUSTOM_DESIGN_BOUNDS.borderWidth.min,
										max: CUSTOM_DESIGN_BOUNDS.borderWidth.max,
										step: CUSTOM_DESIGN_BOUNDS.borderWidth.step,
										value: design.borderWidth,
										onChange: (e) => updateDesignField({ borderWidth: Number(e.target.value) }),
										className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-2 rounded-lg border space-y-1 ${subCardBg}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold",
											children: "Neon Glow"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-bold text-purple-400",
											children: [design.glowIntensity, "px"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: CUSTOM_DESIGN_BOUNDS.glowIntensity.min,
										max: CUSTOM_DESIGN_BOUNDS.glowIntensity.max,
										step: CUSTOM_DESIGN_BOUNDS.glowIntensity.step,
										value: design.glowIntensity,
										onChange: (e) => updateDesignField({ glowIntensity: Number(e.target.value) }),
										className: "w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${labelMuted}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Type, { className: "w-3 h-3" }), "Font Family"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: design.fontFamily,
									disabled,
									onChange: (e) => updateDesignField({ fontFamily: e.target.value }),
									className: `w-full min-h-[34px] px-2.5 text-xs font-semibold rounded-lg border ${inputCls}`,
									children: CUSTOM_FONT_FAMILIES.map((ff) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: ff,
										children: FONT_FAMILY_LABELS[ff]
									}, ff))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`,
									children: "Font Weight"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: design.fontWeight,
									disabled,
									onChange: (e) => updateDesignField({ fontWeight: e.target.value }),
									className: `w-full min-h-[34px] px-2.5 text-xs font-semibold rounded-lg border ${inputCls}`,
									children: CUSTOM_FONT_WEIGHTS.map((fw) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: fw,
										children: FONT_WEIGHT_LABELS[fw]
									}, fw))
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 gap-1.5",
							children: [
								{
									key: "showBorders",
									label: "Show Borders"
								},
								{
									key: "showGradient",
									label: "Team Gradient"
								},
								{
									key: "showShadow",
									label: "Drop Shadow"
								},
								{
									key: "showDivider",
									label: "Center Divider"
								},
								{
									key: "showTelemetryBar",
									label: "Sub-Strip Stats"
								}
							].map((tog) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: `flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${subCardBg}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: tog.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: design[tog.key],
									disabled,
									onChange: (e) => updateDesignField({ [tog.key]: e.target.checked }),
									className: "w-3.5 h-3.5 rounded border-slate-500 text-purple-500 shrink-0"
								})]
							}, tog.key))
						})
					] })
				]
			})
		]
	});
}
// src/components/obs/EventAnimationStudioPanel.tsx
var SPORT_FILTERS = [
	"All",
	"Kabaddi",
	"Cricket",
	"Football",
	"Volleyball"
];
function inferDefaultFilterFromSport(sport) {
	const s = String(sport || "").toLowerCase();
	if (s.includes("kabaddi")) return "Kabaddi";
	if (s.includes("cricket")) return "Cricket";
	if (s.includes("football") || s.includes("soccer")) return "Football";
	if (s.includes("volley") || s.includes("badminton") || s.includes("tennis")) return "Volleyball";
	return "All";
}
function EventAnimationStudioPanel({ streamId, sportType, teamAName, teamColorOverride, eventAnimations, eventAnimationDisplayMode, onChangeEventAnimationDisplayMode, hasUnsavedChanges, saving, selectedEventKey, onSelectEventKey, stagePickActive, onToggleStagePick, pinPreview, onTogglePinPreview, onLocalConfigChange, onDiscardUnsaved, onSaveEventAnimations, onPreviewOnStage, onTriggerLiveBroadcast }) {
	const [sportFilter, setSportFilter] = (0, import_react.useState)(() => inferDefaultFilterFromSport(sportType));
	const [inspectorTab, setInspectorTab] = (0, import_react.useState)("motion");
	const [autoPreviewOnEdit, setAutoPreviewOnEdit] = (0, import_react.useState)(true);
	const [triggeringLive, setTriggeringLive] = (0, import_react.useState)(false);
	const [templateNotice, setTemplateNotice] = (0, import_react.useState)(null);
	const normalizedMap = (0, import_react.useMemo)(() => normalizeEventAnimationsConfig(eventAnimations), [eventAnimations]);
	const visibleEventKeys = (0, import_react.useMemo)(() => {
		if (sportFilter === "All") return BROADCAST_EVENT_KEYS;
		return BROADCAST_EVENT_KEYS.filter((k) => BROADCAST_EVENT_META[k].sport === sportFilter);
	}, [sportFilter]);
	const activeRule = normalizedMap[selectedEventKey];
	const activeMeta = BROADCAST_EVENT_META[selectedEventKey];
	const activePresets = EVENT_ANIMATION_PRESETS[selectedEventKey];
	const activeStyle = resolveEventStyleOption(selectedEventKey, activeRule.styleId);
	const buildSamplePayload = (key, ruleForPayload) => {
		const meta = BROADCAST_EVENT_META[key];
		const r = ruleForPayload || normalizedMap[key];
		return {
			streamId,
			eventId: `preview-${key}-${Date.now()}`,
			eventKey: key,
			sportType: meta.sport,
			teamSide: "A",
			teamName: teamAName || "HOME SQUAD",
			teamColor: teamColorOverride || "#EA580C",
			subtitle: (r.customSubtitle || "").trim() || meta.defaultSubtitle,
			pointsLabel: (r.customBadgeText || "").trim() || meta.badge,
			triggeredAtIso: (/* @__PURE__ */ new Date()).toISOString(),
			manualOverride: true,
			previewStyleId: r.styleId
		};
	};
	const patchActiveRule = (partial, previewOpts) => {
		const nextRule = {
			...activeRule,
			...partial
		};
		const nextMap = {
			...normalizedMap,
			[selectedEventKey]: nextRule
		};
		onLocalConfigChange(nextMap);
		if (previewOpts?.forcePreview ?? autoPreviewOnEdit) onPreviewOnStage(buildSamplePayload(selectedEventKey, nextRule), nextMap, {
			replayEntry: previewOpts?.replayEntry ?? false,
			sticky: previewOpts?.stickyOverride ?? pinPreview,
			durationMsOverride: previewOpts?.durationMsOverride
		});
	};
	const handleSelectEventWithAutoPreview = (key) => {
		onSelectEventKey(key);
		if (pinPreview) onTogglePinPreview(false);
		if (autoPreviewOnEdit) {
			const targetRule = normalizedMap[key];
			onPreviewOnStage(buildSamplePayload(key, targetRule), normalizedMap, {
				replayEntry: true,
				sticky: false
			});
		}
	};
	const handleApplyPresetOption = (styleId) => {
		const nextRule = applyStyleOptionToRule(activeRule, selectedEventKey, styleId);
		const nextMap = {
			...normalizedMap,
			[selectedEventKey]: nextRule
		};
		onLocalConfigChange(nextMap);
		if (autoPreviewOnEdit) onPreviewOnStage(buildSamplePayload(selectedEventKey, nextRule), nextMap, {
			replayEntry: true,
			sticky: false
		});
	};
	const handleSelectPresetPosition = (preset) => {
		if (preset === "custom") {
			patchActiveRule({ positionPreset: "custom" });
			return;
		}
		const coords = getEventPositionPresetCoords(preset);
		patchActiveRule({
			positionPreset: preset,
			xPct: coords.xPct,
			yPct: coords.yPct
		});
	};
	const handleApplyVisualsToAllEvents = () => {
		const nextMap = { ...normalizedMap };
		for (const key of BROADCAST_EVENT_KEYS) {
			if (key === selectedEventKey) continue;
			nextMap[key] = {
				...nextMap[key],
				primaryHex: activeRule.primaryHex,
				secondaryHex: activeRule.secondaryHex,
				accentHex: activeRule.accentHex,
				textColorHex: activeRule.textColorHex,
				badgeTextColorHex: activeRule.badgeTextColorHex,
				subtitleColorHex: activeRule.subtitleColorHex,
				borderColorHex: activeRule.borderColorHex,
				bgOpacity: activeRule.bgOpacity,
				logoSizePx: activeRule.logoSizePx,
				badgeTextSizePx: activeRule.badgeTextSizePx,
				teamTextSizePx: activeRule.teamTextSizePx,
				headlineTextSizePx: activeRule.headlineTextSizePx,
				subtitleTextSizePx: activeRule.subtitleTextSizePx,
				containerWidthPx: activeRule.containerWidthPx,
				containerPaddingX: activeRule.containerPaddingX,
				containerPaddingY: activeRule.containerPaddingY,
				containerRadiusPx: activeRule.containerRadiusPx,
				borderWidthPx: activeRule.borderWidthPx,
				entryTransition: activeRule.entryTransition,
				exitTransition: activeRule.exitTransition,
				idleAnimation: activeRule.idleAnimation,
				pattern: activeRule.pattern,
				showShockwaves: activeRule.showShockwaves,
				showSparks: activeRule.showSparks,
				showSheen: activeRule.showSheen,
				showStadiumBackdrop: activeRule.showStadiumBackdrop,
				textAlign: activeRule.textAlign,
				durationSeconds: activeRule.durationSeconds,
				scale: activeRule.scale
			};
		}
		onLocalConfigChange(nextMap);
		setTemplateNotice(`Copied ${activeMeta.shortLabel} alignment, colors, sizes, container & transitions to all 11 events. Click Save to apply live!`);
		window.setTimeout(() => setTemplateNotice(null), 4e3);
	};
	const handleSaveGlobalTemplate = () => {
		saveGlobalEventAnimationDefaults(normalizedMap);
		setTemplateNotice("Saved all 11 event rules as your Global Studio Preset.");
		window.setTimeout(() => setTemplateNotice(null), 3500);
	};
	const handleApplyGlobalTemplate = async () => {
		const loaded = loadGlobalEventAnimationDefaults();
		if (!loaded) {
			setTemplateNotice("No saved Global Studio Preset found in this browser yet.");
			window.setTimeout(() => setTemplateNotice(null), 3500);
			return;
		}
		onLocalConfigChange(loaded);
		await onSaveEventAnimations(loaded, "Applied Global Studio Preset & saved to this match.");
	};
	const handleResetAllEvents = async () => {
		onLocalConfigChange(DEFAULT_EVENT_ANIMATIONS);
		await onSaveEventAnimations(DEFAULT_EVENT_ANIMATIONS, "Reset all 11 event animations to pro defaults.");
	};
	const handleTriggerLive = async () => {
		setTriggeringLive(true);
		try {
			await onTriggerLiveBroadcast({
				eventKey: selectedEventKey,
				styleId: activeRule.styleId,
				teamSide: "A",
				teamName: teamAName || "HOME SQUAD",
				teamColor: teamColorOverride || "#EA580C",
				subtitle: (activeRule.customSubtitle || "").trim() || activeMeta.defaultSubtitle
			});
		} finally {
			setTriggeringLive(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		id: "event-animations-studio",
		className: "rounded-xl border border-cyan-500/35 bg-slate-900/95 p-4 sm:p-5 space-y-4 shadow-[0_0_32px_rgba(6,182,212,0.08)]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { className: "w-4 h-4 text-cyan-400 shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm sm:text-base font-extrabold uppercase tracking-wide text-white",
								children: "Pro Match Event Animations Studio"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-[10px] font-bold uppercase tracking-wider text-cyan-300",
								children: "11 Events · Full Designer"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-400 mt-0.5",
						children: "Customize text position (Left/Center/Right), logo size, text sizes, colors, transitions, hold animations & duration for both Inside Scoreboard & Floating Overlay. Edits preview live on stage until you click Save."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleSaveGlobalTemplate,
							className: "min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-950 border border-slate-700 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5 text-cyan-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save Template" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving,
							onClick: handleApplyGlobalTemplate,
							className: "min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-950 border border-slate-700 text-slate-200 hover:border-emerald-400/50 hover:text-emerald-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Load Template" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving,
							onClick: handleResetAllEvents,
							className: "min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-950 border border-slate-700 text-slate-300 hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset All" })]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 space-y-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-extrabold uppercase tracking-wider text-white",
							children: "User Panel & Scoreboard Animation Display Mode"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-slate-400",
						children: "Choose where SIX, FOUR, WICKET & all 11 events appear for viewers"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 md:grid-cols-3 gap-2",
					children: [
						{
							id: "scoreboard_takeover",
							title: "Inside Scoreboard Area",
							subtitle: "Sony / JioHotstar style — replaces scoreboard data during event",
							icon: Monitor
						},
						{
							id: "floating_overlay",
							title: "Floating Screen Overlay",
							subtitle: "Full animated card over video at custom X / Y coordinates",
							icon: Layers
						},
						{
							id: "both",
							title: "Both Modes Together",
							subtitle: "Scoreboard area takeover + floating video overlay card",
							icon: Sparkles
						}
					].map((opt) => {
						const Icon = opt.icon;
						const selected = eventAnimationDisplayMode === opt.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving,
							"aria-pressed": selected,
							onClick: async () => {
								await onChangeEventAnimationDisplayMode(opt.id);
								if (autoPreviewOnEdit) onPreviewOnStage(buildSamplePayload(selectedEventKey, activeRule), normalizedMap, {
									replayEntry: true,
									sticky: false
								});
							},
							className: `text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${selected ? "border-[#EA580C] bg-[#EA580C]/15 shadow-[0_0_16px_rgba(234,88,12,0.2)]" : "border-slate-800 bg-slate-900/70 hover:border-slate-700"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${selected ? "bg-[#EA580C] text-white" : "bg-slate-800 text-slate-300"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-center justify-between gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-bold text-white truncate",
										children: opt.title
									}), selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-orange-400 shrink-0" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[10px] leading-snug text-slate-400 mt-0.5",
									children: opt.subtitle
								})]
							})]
						}, opt.id);
					})
				})]
			}),
			hasUnsavedChanges && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-amber-400/50 bg-amber-500/10 text-amber-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-xs font-semibold min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: "Unsaved style changes active in preview — click Save to push live to OBS & viewers."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: saving,
						onClick: onDiscardUnsaved,
						className: "px-3 py-1.5 rounded-lg text-[11px] font-bold bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800",
						children: "Discard Changes"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: saving,
						onClick: () => onSaveEventAnimations(normalizedMap, "Saved all Event Animation customizations to live broadcast!"),
						className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.4)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving..." : "Save All Changes" })]
					})]
				})]
			}),
			templateNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-3 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-xs font-medium text-cyan-200",
				children: templateNotice
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: SPORT_FILTERS.map((sf) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setSportFilter(sf);
								if (sf !== "All" && BROADCAST_EVENT_META[selectedEventKey].sport !== sf) {
									const firstInSport = BROADCAST_EVENT_KEYS.find((k) => BROADCAST_EVENT_META[k].sport === sf);
									if (firstInSport) handleSelectEventWithAutoPreview(firstInSport);
								}
							},
							className: `px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border transition-colors ${sportFilter === sf ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/60 shadow-[0_0_12px_rgba(34,211,238,0.2)]" : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"}`,
							children: sf
						}, sf))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: autoPreviewOnEdit,
								onChange: (e) => setAutoPreviewOnEdit(e.target.checked),
								className: "w-3.5 h-3.5 rounded border-slate-600 text-cyan-500"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-Preview Every Edit" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								const nextPinned = !pinPreview;
								onTogglePinPreview(nextPinned);
								if (nextPinned) onPreviewOnStage(buildSamplePayload(selectedEventKey, activeRule), normalizedMap, {
									replayEntry: true,
									sticky: true
								});
								else onPreviewOnStage(buildSamplePayload(selectedEventKey, activeRule), normalizedMap, {
									replayEntry: false,
									sticky: false
								});
							},
							className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${pinPreview ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/60" : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"}`,
							title: "Keep animation pinned visible on Stage Preview while adjusting sliders & colors",
							children: [pinPreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pin, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PinOff, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pinPreview ? "Stage Pinned" : "Pin on Stage" })]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-3 gap-2",
					children: visibleEventKeys.map((key) => {
						const meta = BROADCAST_EVENT_META[key];
						const rule = normalizedMap[key];
						const style = resolveEventStyleOption(key, rule.styleId);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-xl border p-2.5 transition-all cursor-pointer ${key === selectedEventKey ? "border-cyan-400/80 bg-cyan-500/10 shadow-[0_0_18px_rgba(34,211,238,0.22)]" : "border-slate-800 bg-slate-950/90 hover:border-slate-700"}`,
							onClick: () => handleSelectEventWithAutoPreview(key),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											style: { background: rule.accentHex || style.accentHex },
											className: "w-2 h-2 rounded-full shrink-0"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400",
											children: meta.sport
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-extrabold text-white truncate mt-0.5",
										children: meta.label
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									title: `Replay timed ${meta.label} animation on Stage`,
									onClick: (e) => {
										e.stopPropagation();
										onSelectEventKey(key);
										if (pinPreview) onTogglePinPreview(false);
										onPreviewOnStage(buildSamplePayload(key, rule), normalizedMap, {
											replayEntry: true,
											sticky: false
										});
									},
									className: "w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 flex items-center justify-center text-cyan-300 shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3 fill-current" })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex items-center justify-between gap-1 text-[10px] font-mono text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: style.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `px-1.5 py-0.5 rounded font-bold shrink-0 ${rule.enabled ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-800 text-slate-500"}`,
									children: rule.enabled ? `${rule.durationSeconds}s` : "OFF"
								})]
							})]
						}, key);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-slate-950/85 p-4 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									background: `linear-gradient(135deg, ${activeRule.primaryHex}, ${activeRule.secondaryHex})`,
									borderColor: activeRule.borderColorHex
								},
								className: "w-10 h-10 rounded-xl border-2 flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4 text-white" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-sm font-extrabold uppercase tracking-wide text-white truncate",
										children: activeMeta.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold uppercase text-slate-300",
										children: activeMeta.sport
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-slate-400 truncate",
									children: [
										activeStyle.name,
										" · Logo ",
										activeRule.logoSizePx,
										"px · Box ",
										activeRule.containerWidthPx,
										"px · Headline ",
										activeRule.headlineTextSizePx,
										"px · ",
										activeRule.durationSeconds,
										"s"
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-bold text-white cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: activeRule.enabled,
								onChange: (e) => patchActiveRule({ enabled: e.target.checked }),
								className: "w-4 h-4 rounded border-slate-600 text-emerald-500"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeRule.enabled ? "Auto-Trigger ON" : "Disabled" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800",
						children: [
							{
								id: "motion",
								label: "Presets & Motion",
								icon: Sparkles
							},
							{
								id: "typography",
								label: "Logo & Text Sizes",
								icon: Type
							},
							{
								id: "colors",
								label: "Colors & Container",
								icon: Palette
							},
							{
								id: "layout",
								label: "Position & Time",
								icon: SlidersVertical
							}
						].map((tab) => {
							const Icon = tab.icon;
							const active = inspectorTab === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setInspectorTab(tab.id),
								className: `min-h-[34px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${active ? "bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-cyan-200 border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.18)]" : "text-slate-400 hover:text-slate-200 border border-transparent"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: tab.label
								})]
							}, tab.id);
						})
					}),
					inspectorTab === "motion" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
										children: ["10 Pro Presets for ", activeMeta.label]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-mono text-cyan-300",
										children: "Click any preset to apply & preview"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 sm:grid-cols-2 gap-2 max-h-[250px] overflow-y-auto pr-1 sidebar-neon-scroll",
									children: activePresets.map((opt) => {
										const isSelected = activeRule.styleId === opt.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleApplyPresetOption(opt.id),
											className: `relative rounded-xl border p-2 text-left transition-all flex flex-col justify-between gap-1 ${isSelected ? "border-cyan-400 bg-cyan-500/15 shadow-[0_0_16px_rgba(34,211,238,0.22)]" : "border-slate-800 bg-slate-900/90 hover:border-slate-600"}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													style: { background: `linear-gradient(120deg, ${opt.secondaryHex} 0%, ${opt.primaryHex} 65%, ${opt.accentHex} 100%)` },
													className: "h-4 w-full rounded flex items-center justify-between px-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-[9px] font-black text-white/95",
														children: ["#", opt.index]
													}), isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3 text-white" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-extrabold text-white leading-tight truncate",
													children: opt.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] text-slate-400 leading-tight line-clamp-1",
													children: opt.tagline
												})
											]
										}, opt.id);
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-bold uppercase tracking-wider text-slate-300",
											children: "Entry Transition (10 Options)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: activeRule.entryTransition,
											onChange: (e) => patchActiveRule({ entryTransition: e.target.value }, {
												forcePreview: true,
												replayEntry: true
											}),
											className: "w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white",
											children: EVENT_ENTRY_TRANSITIONS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: t.id,
												children: t.label
											}, t.id))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-bold uppercase tracking-wider text-slate-300",
												children: "Exit Transition (10 Options)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => onPreviewOnStage(buildSamplePayload(selectedEventKey, activeRule), normalizedMap, {
													replayEntry: true,
													sticky: false,
													durationMsOverride: 1500
												}),
												className: "text-[10px] font-bold text-cyan-300 hover:underline",
												children: "Test Entry + Exit"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: activeRule.exitTransition,
											onChange: (e) => patchActiveRule({ exitTransition: e.target.value }, {
												forcePreview: true,
												replayEntry: true,
												stickyOverride: false,
												durationMsOverride: 1500
											}),
											className: "w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white",
											children: EVENT_EXIT_TRANSITIONS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: t.id,
												children: t.label
											}, t.id))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-bold uppercase tracking-wider text-slate-300",
											children: "Continuous Hold Animation (7 Options)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: activeRule.idleAnimation,
											onChange: (e) => patchActiveRule({ idleAnimation: e.target.value }),
											className: "w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white",
											children: EVENT_IDLE_ANIMATIONS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: t.id,
												children: t.label
											}, t.id))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-bold uppercase tracking-wider text-slate-300",
											children: "Backdrop Texture Pattern (10 Options)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: activeRule.pattern,
											onChange: (e) => patchActiveRule({ pattern: e.target.value }),
											className: "w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white",
											children: EVENT_PATTERN_STYLES.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: t.id,
												children: t.label
											}, t.id))
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1",
								children: [
									{
										key: "showStadiumBackdrop",
										label: "Stadium Floodlights & Turf"
									},
									{
										key: "showShockwaves",
										label: "Shockwave Rings"
									},
									{
										key: "showSparks",
										label: "Pyro Sparks & Embers"
									},
									{
										key: "showSheen",
										label: "Light Sheen Sweep"
									}
								].map((fx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fx.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: activeRule[fx.key],
										onChange: (e) => patchActiveRule({ [fx.key]: e.target.checked }),
										className: "w-4 h-4 rounded border-slate-600 text-cyan-500"
									})]
								}, fx.key))
							})
						]
					}),
					inspectorTab === "typography" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-bold text-slate-200",
										children: "Headline & Event Alignment (Inside Scoreboard & Floating Card)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-mono text-cyan-300 uppercase",
										children: activeRule.textAlign
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-2",
									children: EVENT_TEXT_ALIGNS.map((opt) => {
										const active = activeRule.textAlign === opt.id;
										const Icon = opt.id === "left" ? TextAlignStart : opt.id === "right" ? TextAlignEnd : TextAlignCenter;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => patchActiveRule({ textAlign: opt.id }, {
												forcePreview: true,
												replayEntry: true
											}),
											className: `min-h-[34px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${active ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/70 shadow-[0_0_12px_rgba(34,211,238,0.2)]" : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label })]
										}, opt.id);
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5 sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-xs font-bold text-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Event Sport Artwork / Logo Size" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.logoSizePx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.logoSizePx.min,
											max: EVENT_ANIMATION_BOUNDS.logoSizePx.max,
											step: EVENT_ANIMATION_BOUNDS.logoSizePx.step,
											value: activeRule.logoSizePx,
											onChange: (e) => patchActiveRule({ logoSizePx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-xs font-semibold text-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Line 1: Badge & Sport Size" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.badgeTextSizePx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.badgeTextSizePx.min,
											max: EVENT_ANIMATION_BOUNDS.badgeTextSizePx.max,
											step: EVENT_ANIMATION_BOUNDS.badgeTextSizePx.step,
											value: activeRule.badgeTextSizePx,
											onChange: (e) => patchActiveRule({ badgeTextSizePx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-xs font-semibold text-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Line 1b: Team Pill Text Size" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.teamTextSizePx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.teamTextSizePx.min,
											max: EVENT_ANIMATION_BOUNDS.teamTextSizePx.max,
											step: EVENT_ANIMATION_BOUNDS.teamTextSizePx.step,
											value: activeRule.teamTextSizePx,
											onChange: (e) => patchActiveRule({ teamTextSizePx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-xs font-semibold text-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Line 2: Main Headline Text Size" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.headlineTextSizePx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.headlineTextSizePx.min,
											max: EVENT_ANIMATION_BOUNDS.headlineTextSizePx.max,
											step: EVENT_ANIMATION_BOUNDS.headlineTextSizePx.step,
											value: activeRule.headlineTextSizePx,
											onChange: (e) => patchActiveRule({ headlineTextSizePx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-xs font-semibold text-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Line 3: Bottom Subtitle Size" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.subtitleTextSizePx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.subtitleTextSizePx.min,
											max: EVENT_ANIMATION_BOUNDS.subtitleTextSizePx.max,
											step: EVENT_ANIMATION_BOUNDS.subtitleTextSizePx.step,
											value: activeRule.subtitleTextSizePx,
											onChange: (e) => patchActiveRule({ subtitleTextSizePx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-2 border-t border-slate-800 space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
									children: "Custom Text Overrides (Leave blank to use live match text)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[10px] font-semibold uppercase text-slate-400 mb-1",
											children: "Custom Badge Text"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 40,
											placeholder: activeMeta.badge,
											value: activeRule.customBadgeText,
											onChange: (e) => patchActiveRule({ customBadgeText: e.target.value }),
											className: "w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[10px] font-semibold uppercase text-slate-400 mb-1",
											children: "Custom Headline"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 60,
											placeholder: activeMeta.defaultHeadline,
											value: activeRule.customHeadline,
											onChange: (e) => patchActiveRule({ customHeadline: e.target.value }),
											className: "w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[10px] font-semibold uppercase text-slate-400 mb-1",
											children: "Custom Subtitle"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 120,
											placeholder: activeMeta.defaultSubtitle,
											value: activeRule.customSubtitle,
											onChange: (e) => patchActiveRule({ customSubtitle: e.target.value }),
											className: "w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600"
										})] })
									]
								})]
							})
						]
					}),
					inspectorTab === "colors" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-bold uppercase tracking-wider text-slate-300",
								children: "Custom Palette & Line Colors"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5",
								children: [
									{
										key: "primaryHex",
										label: "Primary Glow"
									},
									{
										key: "secondaryHex",
										label: "Secondary Base"
									},
									{
										key: "accentHex",
										label: "Accent / Badge Bg"
									},
									{
										key: "borderColorHex",
										label: "Border Color"
									},
									{
										key: "textColorHex",
										label: "Headline Text"
									},
									{
										key: "badgeTextColorHex",
										label: "Badge Text"
									},
									{
										key: "subtitleColorHex",
										label: "Subtitle Text"
									}
								].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800 cursor-pointer hover:border-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "color",
										value: activeRule[c.key],
										onChange: (e) => patchActiveRule({ [c.key]: e.target.value }),
										className: "w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block text-[10px] font-semibold text-slate-300 truncate",
											children: c.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block font-mono text-[10px] text-slate-400 uppercase",
											children: activeRule[c.key]
										})]
									})]
								}, c.key))
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-2 border-t border-slate-800 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, { className: "w-3.5 h-3.5 text-cyan-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Container Box Dimensions & Opacity" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] font-semibold text-slate-200 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Container Width" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.containerWidthPx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.containerWidthPx.min,
											max: EVENT_ANIMATION_BOUNDS.containerWidthPx.max,
											step: EVENT_ANIMATION_BOUNDS.containerWidthPx.step,
											value: activeRule.containerWidthPx,
											onChange: (e) => patchActiveRule({ containerWidthPx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] font-semibold text-slate-200 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Background Opacity" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [Math.round(activeRule.bgOpacity * 100), "%"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.bgOpacity.min,
											max: EVENT_ANIMATION_BOUNDS.bgOpacity.max,
											step: EVENT_ANIMATION_BOUNDS.bgOpacity.step,
											value: activeRule.bgOpacity,
											onChange: (e) => patchActiveRule({ bgOpacity: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] font-semibold text-slate-200 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Horizontal Padding" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.containerPaddingX, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.containerPaddingX.min,
											max: EVENT_ANIMATION_BOUNDS.containerPaddingX.max,
											step: EVENT_ANIMATION_BOUNDS.containerPaddingX.step,
											value: activeRule.containerPaddingX,
											onChange: (e) => patchActiveRule({ containerPaddingX: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] font-semibold text-slate-200 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Vertical Padding" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.containerPaddingY, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.containerPaddingY.min,
											max: EVENT_ANIMATION_BOUNDS.containerPaddingY.max,
											step: EVENT_ANIMATION_BOUNDS.containerPaddingY.step,
											value: activeRule.containerPaddingY,
											onChange: (e) => patchActiveRule({ containerPaddingY: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] font-semibold text-slate-200 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Corner Radius" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.containerRadiusPx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.containerRadiusPx.min,
											max: EVENT_ANIMATION_BOUNDS.containerRadiusPx.max,
											step: EVENT_ANIMATION_BOUNDS.containerRadiusPx.step,
											value: activeRule.containerRadiusPx,
											onChange: (e) => patchActiveRule({ containerRadiusPx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[11px] font-semibold text-slate-200 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Border Thickness" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.borderWidthPx, "px"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.borderWidthPx.min,
											max: EVENT_ANIMATION_BOUNDS.borderWidthPx.max,
											step: EVENT_ANIMATION_BOUNDS.borderWidthPx.step,
											value: activeRule.borderWidthPx,
											onChange: (e) => patchActiveRule({ borderWidthPx: Number(e.target.value) }),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									})
								]
							})]
						})]
					}),
					inspectorTab === "layout" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-lg bg-slate-900 border border-cyan-500/30 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-bold uppercase tracking-wider text-cyan-200",
											children: "Inside Scoreboard & Card Text Position"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-mono text-cyan-300 uppercase",
											children: activeRule.textAlign
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-3 gap-1.5",
										children: EVENT_TEXT_ALIGNS.map((opt) => {
											const active = activeRule.textAlign === opt.id;
											const Icon = opt.id === "left" ? TextAlignStart : opt.id === "right" ? TextAlignEnd : TextAlignCenter;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => patchActiveRule({ textAlign: opt.id }, {
													forcePreview: true,
													replayEntry: true
												}),
												className: `min-h-[32px] inline-flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors ${active ? "bg-cyan-500 text-slate-950 border-cyan-300" : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label })]
											}, opt.id);
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
										children: "Floating Card Position & Manual X / Y"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onToggleStagePick(!stagePickActive),
										className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${stagePickActive ? "bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.45)]" : "bg-slate-900 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/10"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stagePickActive ? "Click Stage Preview Now" : "Pick on Stage Preview" })]
									})]
								}),
								eventAnimationDisplayMode === "scoreboard_takeover" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-cyan-200/90 bg-cyan-500/10 border border-cyan-400/30 rounded-lg px-2.5 py-1.5",
									children: "Inside Scoreboard Area mode is active — use Text Position (Left/Center/Right), Duration, Sizes & Transitions above/right. X/Y sliders apply when Floating Screen Overlay is enabled."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: EVENT_POSITION_PRESETS.map((p) => {
										const active = activeRule.positionPreset === p.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleSelectPresetPosition(p.id),
											className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${active ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"}`,
											children: p.label
										}, p.id);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-[11px] font-semibold text-slate-300 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Horizontal X%" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.xPct, "%"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.xPct.min,
											max: EVENT_ANIMATION_BOUNDS.xPct.max,
											step: EVENT_ANIMATION_BOUNDS.xPct.step,
											value: activeRule.xPct,
											onChange: (e) => patchActiveRule({
												positionPreset: "custom",
												xPct: Number(e.target.value)
											}),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-slate-900 border border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-[11px] font-semibold text-slate-300 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Vertical Y%" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-cyan-300",
												children: [activeRule.yPct, "%"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.yPct.min,
											max: EVENT_ANIMATION_BOUNDS.yPct.max,
											step: EVENT_ANIMATION_BOUNDS.yPct.step,
											value: activeRule.yPct,
											onChange: (e) => patchActiveRule({
												positionPreset: "custom",
												yPct: Number(e.target.value)
											}),
											className: "w-full accent-cyan-400 cursor-pointer"
										})]
									})]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-bold uppercase tracking-wider text-slate-200 block",
												children: "Animation Duration (Admin Only)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] text-slate-400",
												children: "Hidden from viewers & OBS broadcast audience"
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "px-2.5 py-1 rounded bg-slate-950 border border-cyan-500/40 font-mono text-xs font-extrabold text-cyan-300",
												children: [activeRule.durationSeconds.toFixed(1), "s"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "range",
											min: EVENT_ANIMATION_BOUNDS.durationSeconds.min,
											max: EVENT_ANIMATION_BOUNDS.durationSeconds.max,
											step: EVENT_ANIMATION_BOUNDS.durationSeconds.step,
											value: activeRule.durationSeconds,
											onChange: (e) => patchActiveRule({ durationSeconds: Number(e.target.value) }),
											className: "w-full accent-orange-500 cursor-pointer"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between text-[10px] font-mono text-slate-500",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "1.5s" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "5.0s" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "10.0s" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "15.0s" })
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-bold uppercase tracking-wider text-slate-200",
											children: "Master Zoom Scale"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-xs font-bold text-slate-200",
											children: [Math.round(activeRule.scale * 100), "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: EVENT_ANIMATION_BOUNDS.scale.min,
										max: EVENT_ANIMATION_BOUNDS.scale.max,
										step: EVENT_ANIMATION_BOUNDS.scale.step,
										value: activeRule.scale,
										onChange: (e) => patchActiveRule({ scale: Number(e.target.value) }),
										className: "w-full accent-purple-400 cursor-pointer"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleApplyVisualsToAllEvents,
									className: "w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Apply ",
										activeMeta.shortLabel,
										" Colors, Sizes & Motion to All 11 Events"
									] })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => onPreviewOnStage(buildSamplePayload(selectedEventKey, activeRule), normalizedMap, {
									replayEntry: true,
									sticky: false
								}),
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-cyan-500/40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Replay Timed (",
									activeRule.durationSeconds,
									"s)"
								] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: triggeringLive,
								onClick: handleTriggerLive,
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 text-white shadow-[0_0_16px_rgba(234,88,12,0.35)] disabled:opacity-60",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: triggeringLive ? "Firing Live..." : "Trigger Live on OBS" })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									const defRule = createDefaultEventRule(selectedEventKey);
									patchActiveRule(defRule, {
										forcePreview: true,
										replayEntry: true
									});
								},
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Reset ", activeMeta.shortLabel] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving,
								onClick: () => onSaveEventAnimations(normalizedMap, `Saved "${activeMeta.label}" animation (${activeStyle.name}, ${activeRule.durationSeconds}s) to live broadcast!`),
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_16px_rgba(16,185,129,0.35)] disabled:opacity-60",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving..." : `Save ${activeMeta.shortLabel}` })]
							})]
						})]
					})
				]
			})
		]
	});
}
// src/components/obs/designer/LowerThirdOverlayStudio.tsx
var MATCH_EVENT_OPTIONS = [
	{
		value: "OVER_END",
		label: "End of Over (Cricket)"
	},
	{
		value: "INNINGS_BREAK",
		label: "Innings Break"
	},
	{
		value: "TIMEOUT",
		label: "Team / Technical Timeout"
	},
	{
		value: "HALF_TIME",
		label: "Half-Time Break"
	},
	{
		value: "SET_BREAK",
		label: "Between Sets (Volleyball)"
	},
	{
		value: "MATCH_STARTING",
		label: "Match Starting"
	},
	{
		value: "MATCH_COMPLETED",
		label: "Match Completed"
	}
];
var POSITION_PRESETS = [
	{
		value: "scoreboard_area",
		label: "Replace Scoreboard Area"
	},
	{
		value: "bottom-center",
		label: "Bottom Center"
	},
	{
		value: "bottom-left",
		label: "Bottom Left"
	},
	{
		value: "bottom-right",
		label: "Bottom Right"
	},
	{
		value: "top-center",
		label: "Top Center"
	},
	{
		value: "top-left",
		label: "Top Left"
	},
	{
		value: "top-right",
		label: "Top Right"
	},
	{
		value: "center",
		label: "Center Stage"
	},
	{
		value: "custom",
		label: "Custom X/Y %"
	}
];
function LowerThirdOverlayStudio({ matchId, config, onSyncConfig, disabled = false }) {
	const serverLts = normalizeLowerThirdSystemConfig(config.lowerThirdSystem || DEFAULT_LOWER_THIRD_SYSTEM);
	const [savedOverlays, setSavedOverlays] = (0, import_react.useState)(serverLts.savedOverlays);
	const [autoRules, setAutoRules] = (0, import_react.useState)(serverLts.autoRules);
	const [selectedId, setSelectedId] = (0, import_react.useState)(serverLts.savedOverlays[0]?.id || "");
	const [geomMode, setGeomMode] = (0, import_react.useState)("landscape");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [statusMsg, setStatusMsg] = (0, import_react.useState)(null);
	const [remainingSec, setRemainingSec] = (0, import_react.useState)(null);
	const imageInputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setSavedOverlays(serverLts.savedOverlays);
		setAutoRules(serverLts.autoRules);
		if (!selectedId && serverLts.savedOverlays[0]?.id) setSelectedId(serverLts.savedOverlays[0].id);
	}, [config.version]);
	(0, import_react.useEffect)(() => {
		const expIso = serverLts.activeOverlay?.expiresAtIso;
		if (!expIso) {
			setRemainingSec(null);
			return;
		}
		const updateRem = () => {
			const diff = Math.max(0, Math.ceil((Date.parse(expIso) - Date.now()) / 1e3));
			setRemainingSec(diff);
		};
		updateRem();
		const timer = window.setInterval(updateRem, 1e3);
		return () => window.clearInterval(timer);
	}, [serverLts.activeOverlay?.instanceId, serverLts.activeOverlay?.expiresAtIso]);
	const selectedOverlay = savedOverlays.find((o) => o.id === selectedId) || savedOverlays[0] || null;
	const runControl = async (command, extra) => {
		setBusy(true);
		setStatusMsg(null);
		try {
			onSyncConfig((await scoreboardDesignerService.controlLowerThirdLive(matchId, {
				command,
				...extra
			})).overlayConfig);
			setStatusMsg({
				tone: "ok",
				text: `Live control executed: ${command.replace(/_/g, " ")}`
			});
		} catch (err) {
			setStatusMsg({
				tone: "err",
				text: err?.response?.data?.message || "Control command rejected or failed."
			});
		} finally {
			setBusy(false);
		}
	};
	const persistLibrary = async (nextOverlays, nextRules) => {
		setBusy(true);
		setStatusMsg(null);
		try {
			onSyncConfig((await scoreboardDesignerService.saveLowerThirdLibrary(matchId, {
				savedOverlays: nextOverlays,
				autoRules: nextRules
			})).overlayConfig);
			setStatusMsg({
				tone: "ok",
				text: "Saved lower-third overlays & auto rules."
			});
		} catch (err) {
			setStatusMsg({
				tone: "err",
				text: err?.response?.data?.message || "Failed to save lower-third library."
			});
		} finally {
			setBusy(false);
		}
	};
	const handleAddCategory = (category) => {
		const created = createDefaultLowerThirdOverlay(category);
		const nextList = [created, ...savedOverlays];
		setSavedOverlays(nextList);
		setSelectedId(created.id);
	};
	const updateSelected = (patch) => {
		if (!selectedOverlay) return;
		setSavedOverlays((prev) => prev.map((o) => o.id === selectedOverlay.id ? {
			...o,
			...patch
		} : o));
	};
	const handleUploadImage = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file || !selectedOverlay) return;
		setUploading(true);
		try {
			const url = await scoreboardDesignerService.uploadGraphicsAsset({
				file,
				name: selectedOverlay.name || file.name,
				assetType: selectedOverlay.category === "sponsor_banner" ? "logo" : "banner",
				matchId
			});
			updateSelected({ imageUrl: url });
		} catch {
			setStatusMsg({
				tone: "err",
				text: "Image upload failed (PNG/JPG/WebP max 5MB)."
			});
		} finally {
			setUploading(false);
		}
	};
	const handleAddAutoRule = () => {
		if (savedOverlays.length === 0) {
			setStatusMsg({
				tone: "err",
				text: "Create at least one overlay item first before adding a schedule rule."
			});
			return;
		}
		const newRule = {
			id: `rule_${Date.now().toString(36)}`,
			name: `Auto Rule ${autoRules.length + 1}`,
			enabled: true,
			triggerKind: "match_event",
			intervalMinutes: 10,
			matchEvent: "OVER_END",
			durationSeconds: 15,
			skipDuringCriticalPlay: true,
			overlayId: selectedOverlay?.id || savedOverlays[0].id,
			lastTriggeredAtIso: null
		};
		setAutoRules((prev) => [newRule, ...prev]);
	};
	const activeOv = serverLts.activeOverlay;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4 text-rose-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-extrabold uppercase tracking-wider",
								children: "Live Lower-Third Replacement Control Deck"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] text-slate-400",
								children: "Priority: Emergency (100) > Manual Announce (80) > Manual Ad (60) > Scheduled (40) > Scoreboard (20)"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `px-2 py-0.5 rounded text-[10px] font-black uppercase ${activeOv ? "bg-amber-500/20 text-amber-300 border border-amber-500/40" : serverLts.scoreboardVisible ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-slate-800 text-slate-300 border border-slate-700"}`,
							children: activeOv ? `LIVE: ${activeOv.overlay.name} (P${activeOv.priority})${remainingSec !== null ? ` · ${remainingSec}s` : ""}` : serverLts.scoreboardVisible ? "SCOREBOARD LIVE (P20)" : "LOWER-THIRD HIDDEN"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 sm:grid-cols-3 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: disabled || busy,
								onClick: () => runControl("SHOW_SCOREBOARD"),
								className: "inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), "Show Scoreboard"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: disabled || busy,
								onClick: () => runControl("HIDE_SCOREBOARD"),
								className: "inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }), "Hide Scoreboard"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: disabled || busy || !activeOv,
								onClick: () => runControl("RETURN_TO_SCOREBOARD"),
								className: "inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-[11px] font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), "Return Scoreboard"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: disabled || busy || !activeOv,
								onClick: () => runControl("STOP_CURRENT_OVERLAY"),
								className: "inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-rose-700/70 bg-rose-950/60 text-rose-200 disabled:opacity-40 text-[11px] font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3.5 h-3.5" }), "Stop Overlay Now"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: disabled || busy,
								onClick: () => runControl(serverLts.autoOverlaysPaused ? "RESUME_AUTO_OVERLAYS" : "PAUSE_AUTO_OVERLAYS"),
								className: `inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-bold ${serverLts.autoOverlaysPaused ? "border-amber-500 bg-amber-500/20 text-amber-200" : "border-slate-700 bg-slate-900 text-slate-200"}`,
								children: serverLts.autoOverlaysPaused ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), "Resume Auto Rules"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" }), "Pause Auto Rules"] })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: disabled || busy,
								onClick: () => runControl("SHOW_OVERLAY", { overlay: createDefaultLowerThirdOverlay("emergency_info") }),
								className: "inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5" }),
									"Emergency Notice (P",
									LOWER_THIRD_PRIORITY.EMERGENCY_INFO,
									")"
								]
							})
						]
					}),
					statusMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `px-3 py-1.5 rounded-lg text-[11px] font-semibold border ${statusMsg.tone === "ok" ? "border-emerald-500/40 bg-emerald-950/40 text-emerald-300" : "border-rose-500/40 bg-rose-950/40 text-rose-300"}`,
						children: statusMsg.text
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-xs font-extrabold uppercase tracking-wider",
								children: "Create Overlay (All 8 Broadcast Categories)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] text-slate-400",
								children: "Smoothly replace or accompany the scoreboard on OBS, Portrait & Landscape Player"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: disabled || busy,
							onClick: () => persistLibrary(savedOverlays, autoRules),
							className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), "Save Overlays & Rules"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 sm:grid-cols-4 gap-1.5",
						children: LOWER_THIRD_CATEGORY_META.map((cat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleAddCategory(cat.id),
							className: "flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-orange-500/70 text-left",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								style: { background: cat.accentHex },
								className: "w-2.5 h-2.5 rounded-full shrink-0"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[10px] font-bold truncate",
								children: ["+ ", cat.shortLabel]
							})]
						}, cat.id))
					}),
					savedOverlays.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-1.5",
						children: savedOverlays.map((ov) => {
							const isSel = ov.id === selectedOverlay?.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								onClick: () => setSelectedId(ov.id),
								className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${isSel ? "border-orange-500 bg-orange-500/20 text-white" : "border-slate-800 bg-slate-900 text-slate-300"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate max-w-[140px]",
									children: ov.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									title: "Trigger Live Now",
									onClick: (e) => {
										e.stopPropagation();
										runControl("SHOW_OVERLAY", { overlay: ov });
									},
									className: "px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-black",
									children: "LIVE"
								})]
							}, ov.id);
						})
					}),
					selectedOverlay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: selectedOverlay.name,
										onChange: (e) => updateSelected({ name: e.target.value }),
										className: "min-w-[160px] flex-1 px-2.5 py-1 text-xs font-bold rounded border border-slate-700 bg-slate-950 text-white"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: selectedOverlay.category,
										onChange: (e) => updateSelected({ category: e.target.value }),
										className: "px-2 py-1 text-xs font-semibold rounded border border-slate-700 bg-slate-950 text-white",
										children: LOWER_THIRD_CATEGORY_META.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: c.id,
											children: c.label
										}, c.id))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: disabled || busy,
										onClick: () => runControl("SHOW_OVERLAY", { overlay: selectedOverlay }),
										className: "inline-flex items-center gap-1 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3" }), "Launch Live"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											const remaining = savedOverlays.filter((o) => o.id !== selectedOverlay.id);
											setSavedOverlays(remaining);
											setSelectedId(remaining[0]?.id || "");
										},
										className: "p-1.5 rounded border border-red-800/70 bg-red-950/60 text-red-400",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "Badge Label"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: selectedOverlay.badgeText,
											onChange: (e) => updateSelected({ badgeText: e.target.value }),
											className: "w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "Duration (sec, 0=manual)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											max: 3600,
											value: selectedOverlay.durationSeconds,
											onChange: (e) => updateSelected({ durationSeconds: Number(e.target.value) }),
											className: "w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5 sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "Main Headline / Message"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: selectedOverlay.headline,
											onChange: (e) => updateSelected({ headline: e.target.value }),
											className: "w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5 sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "Subtitle / Details"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: selectedOverlay.subtitle,
											onChange: (e) => updateSelected({ subtitle: e.target.value }),
											className: "w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									})
								]
							}),
							selectedOverlay.category === "promotional_offer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-2 p-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-emerald-300",
											children: "Discount Tag"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: "25% OFF",
											value: selectedOverlay.discountText || "",
											onChange: (e) => updateSelected({ discountText: e.target.value }),
											className: "w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-emerald-300",
											children: "Coupon Code"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: "MAIDAN25",
											value: selectedOverlay.couponCode || "",
											onChange: (e) => updateSelected({ couponCode: e.target.value }),
											className: "w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-emerald-300",
											children: "Valid Until Label"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: "Ends tonight",
											value: selectedOverlay.validUntilText || "",
											onChange: (e) => updateSelected({ validUntilText: e.target.value }),
											className: "w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1 sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "Banner / Logo Image (Upload or URL)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													placeholder: "https://... or upload PNG/JPG/WebP",
													value: selectedOverlay.imageUrl,
													onChange: (e) => updateSelected({ imageUrl: e.target.value }),
													className: "flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													ref: imageInputRef,
													type: "file",
													accept: "image/png,image/jpeg,image/webp",
													onChange: handleUploadImage,
													className: "hidden"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: uploading,
													onClick: () => imageInputRef.current?.click(),
													className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shrink-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }), uploading ? "Uploading..." : "Upload"]
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "CTA Button Text"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: "Visit Partner",
											value: selectedOverlay.ctaText,
											onChange: (e) => updateSelected({ ctaText: e.target.value }),
											className: "w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "CTA / QR Link URL"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: "https://...",
											value: selectedOverlay.qrUrl || selectedOverlay.ctaUrl,
											onChange: (e) => updateSelected({
												qrUrl: e.target.value,
												ctaUrl: e.target.value
											}),
											className: "w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-3 pt-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: selectedOverlay.replaceScoreboardArea,
											onChange: (e) => updateSelected({ replaceScoreboardArea: e.target.checked }),
											className: "w-3.5 h-3.5 rounded text-orange-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Replace Scoreboard Bar" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: selectedOverlay.tickerMode,
											onChange: (e) => updateSelected({ tickerMode: e.target.checked }),
											className: "w-3.5 h-3.5 rounded text-orange-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Scrolling Ticker Mode" })]
									}),
									[
										{
											k: "obs",
											label: "OBS"
										},
										{
											k: "viewer",
											label: "Player"
										},
										{
											k: "landscape",
											label: "Landscape"
										},
										{
											k: "portrait",
											label: "Portrait"
										}
									].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: selectedOverlay.outputTargets[t.k],
											onChange: (e) => updateSelected({ outputTargets: {
												...selectedOverlay.outputTargets,
												[t.k]: e.target.checked
											} }),
											className: "w-3.5 h-3.5 rounded text-sky-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.label })]
									}, t.k))
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "Entry Animation"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: selectedOverlay.animation.entryTransition,
											onChange: (e) => updateSelected({ animation: {
												...selectedOverlay.animation,
												entryTransition: e.target.value
											} }),
											className: "w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white",
											children: LOWER_THIRD_TRANSITIONS.map((tr) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: tr,
												children: tr
											}, tr))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] font-bold uppercase text-slate-400",
											children: "Exit Animation"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: selectedOverlay.animation.exitTransition,
											onChange: (e) => updateSelected({ animation: {
												...selectedOverlay.animation,
												exitTransition: e.target.value
											} }),
											className: "w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white",
											children: LOWER_THIRD_TRANSITIONS.map((tr) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: tr,
												children: tr
											}, tr))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-950 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "color",
											value: selectedOverlay.accentColor,
											onChange: (e) => updateSelected({ accentColor: e.target.value.toUpperCase() }),
											className: "w-5 h-5 border-0 bg-transparent cursor-pointer"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-semibold",
											children: "Accent"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-950 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "color",
											value: selectedOverlay.gradientFrom,
											onChange: (e) => updateSelected({ gradientFrom: e.target.value.toUpperCase() }),
											className: "w-5 h-5 border-0 bg-transparent cursor-pointer"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-semibold",
											children: "Bg Grad"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-slate-800 bg-slate-950 p-2.5 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-extrabold uppercase tracking-wider text-sky-400",
										children: [
											"Orientation Position & Size (",
											geomMode,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "inline-flex rounded border border-slate-700 bg-slate-900 p-0.5",
										children: ["landscape", "portrait"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setGeomMode(m),
											className: `px-2 py-0.5 text-[10px] font-bold uppercase rounded ${geomMode === m ? "bg-sky-600 text-white" : "text-slate-300"}`,
											children: m
										}, m))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[9px] font-bold uppercase text-slate-400",
												children: "Position"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: selectedOverlay[geomMode].positionPreset,
												onChange: (e) => updateSelected({ [geomMode]: {
													...selectedOverlay[geomMode],
													positionPreset: e.target.value
												} }),
												className: "w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white",
												children: POSITION_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: p.value,
													children: p.label
												}, p.value))
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[9px] font-bold uppercase text-slate-400",
												children: "Height (px)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 52,
												max: 420,
												value: selectedOverlay[geomMode].heightPx,
												onChange: (e) => updateSelected({ [geomMode]: {
													...selectedOverlay[geomMode],
													heightPx: Number(e.target.value)
												} }),
												className: "w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[9px] font-bold uppercase text-slate-400",
												children: "Font px"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 10,
												max: 48,
												value: selectedOverlay[geomMode].fontSizePx,
												onChange: (e) => updateSelected({ [geomMode]: {
													...selectedOverlay[geomMode],
													fontSizePx: Number(e.target.value)
												} }),
												className: "w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[9px] font-bold uppercase text-slate-400",
												children: "Width Mode"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: selectedOverlay[geomMode].widthMode,
												onChange: (e) => updateSelected({ [geomMode]: {
													...selectedOverlay[geomMode],
													widthMode: e.target.value
												} }),
												className: "w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "match_scoreboard",
														children: "Match Scoreboard"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "percent",
														children: "Percent %"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "px",
														children: "Pixels px"
													})
												]
											})]
										})
									]
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 space-y-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "w-4 h-4 text-sky-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-xs font-extrabold uppercase tracking-wider",
								children: "Automatic Scheduler & Match-Event Rules"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] text-slate-400",
								children: "Trigger ads/announcements on intervals, time windows, or Cricket/Football/Kabaddi/Volleyball breaks"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleAddAutoRule,
							className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), "Add Rule"]
						})]
					}),
					autoRules.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-400 py-2",
						children: "No automatic lower-third rules yet. Add a rule for end-of-over, half-time, innings break, or every N minutes."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: autoRules.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: rule.enabled,
										onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
											...r,
											enabled: e.target.checked
										} : r)),
										className: "w-3.5 h-3.5 rounded text-sky-500"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: rule.name,
										onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
											...r,
											name: e.target.value
										} : r)),
										className: "flex-1 min-w-[140px] px-2 py-1 text-xs font-semibold rounded border border-slate-700 bg-slate-950 text-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setAutoRules((prev) => prev.filter((r) => r.id !== rule.id)),
										className: "p-1 rounded border border-red-800/70 bg-red-950/60 text-red-400",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" })
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-4 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: rule.triggerKind,
										onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
											...r,
											triggerKind: e.target.value
										} : r)),
										className: "px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "match_event",
												children: "Match Event Trigger"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "time_interval",
												children: "Every N Minutes"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "time_window",
												children: "Time Window"
											})
										]
									}),
									rule.triggerKind === "match_event" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: rule.matchEvent || "OVER_END",
										onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
											...r,
											matchEvent: e.target.value
										} : r)),
										className: "px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white",
										children: MATCH_EVENT_OPTIONS.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: ev.value,
											children: ev.label
										}, ev.value))
									}) : rule.triggerKind === "time_interval" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										max: 240,
										value: rule.intervalMinutes,
										onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
											...r,
											intervalMinutes: Number(e.target.value)
										} : r)),
										placeholder: "Minutes",
										className: "px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "datetime-local",
										value: rule.startTimeIso ? rule.startTimeIso.slice(0, 16) : "",
										onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
											...r,
											startTimeIso: e.target.value ? new Date(e.target.value).toISOString() : ""
										} : r)),
										className: "px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: rule.overlayId,
										onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
											...r,
											overlayId: e.target.value
										} : r)),
										className: "px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white",
										children: savedOverlays.map((ov) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: ov.id,
											children: ov.name
										}, ov.id))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 3,
											max: 600,
											value: rule.durationSeconds,
											onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
												...r,
												durationSeconds: Number(e.target.value)
											} : r)),
											title: "Duration (seconds)",
											className: "w-16 px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1 text-[10px] text-slate-300 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: rule.skipDuringCriticalPlay,
												onChange: (e) => setAutoRules((prev) => prev.map((r) => r.id === rule.id ? {
													...r,
													skipDuringCriticalPlay: e.target.checked
												} : r)),
												className: "w-3 h-3 rounded text-amber-500"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												title: "Skip non-break triggers during active critical play",
												children: "Safe Play"
											})]
										})]
									})
								]
							})]
						}, rule.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-[10px] text-amber-300/90 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Click “Save Overlays & Rules” above after editing rules or overlay cards so OBS & auto-scheduler stay synced." })]
					})
				]
			})
		]
	});
}
// src/pages/broadcast/BroadcastOverlayConfigPage.tsx
function getDefaultBoxForTarget(target) {
	if (target === "viewerLandscapeBox") return DEFAULT_VIEWER_LANDSCAPE_BOX;
	if (target === "viewerPortraitBox") return DEFAULT_VIEWER_PORTRAIT_BOX;
	return DEFAULT_OBS_BOX;
}
var GEOMETRY_BOX_TABS = [
	{
		id: "obsBox",
		label: "OBS Output",
		hint: "1920x1080 Browser Source canvas"
	},
	{
		id: "viewerLandscapeBox",
		label: "Viewer Landscape",
		hint: "Desktop & landscape player"
	},
	{
		id: "viewerPortraitBox",
		label: "Viewer Portrait",
		hint: "Mobile 9:16 & portrait player"
	}
];
var MODE_LABELS = {
	full: "Full Broadcast",
	compact: "Compact Bar",
	score_only: "Score Only",
	hidden: "Hide Overlay"
};
var POSITION_LABELS = {
	"top-left": "Top Left",
	"top-center": "Top Center",
	"top-right": "Top Right",
	"bottom-left": "Bottom Left",
	"bottom-center": "Bottom Center",
	"bottom-right": "Bottom Right"
};
var SCALE_LABELS = {
	small: `Small (${Math.round(PRESET_SCALE_MULTIPLIERS.small * 100)}%)`,
	medium: `Medium (${Math.round(PRESET_SCALE_MULTIPLIERS.medium * 100)}%)`,
	large: `Large (${Math.round(PRESET_SCALE_MULTIPLIERS.large * 100)}%)`
};
var SLIDER_FIELDS = [
	{
		key: "customScale",
		label: "Overall Bar Size",
		hint: "Master multiplier on top of preset"
	},
	{
		key: "textScale",
		label: "Global Text Size",
		hint: "Scales all names, stats & labels"
	},
	{
		key: "scoreScale",
		label: "Score Numbers",
		hint: "Main runs/wickets or goals pill size"
	},
	{
		key: "logoScale",
		label: "Team Logos & Crest",
		hint: "Team badges & MaidanLive shield"
	},
	{
		key: "teamNameScale",
		label: "Team Names",
		hint: "Short & full team titles"
	},
	{
		key: "metaScale",
		label: "Stats & Sub-Strip Text",
		hint: "CRR, batters, bowler & live pills"
	}
];
var TOGGLE_FIELDS = [
	{
		key: "showTournamentName",
		label: "Tournament Name"
	},
	{
		key: "showTeamLogos",
		label: "Team Logos"
	},
	{
		key: "showRunRate",
		label: "Current Run Rate"
	},
	{
		key: "showRequiredRunRate",
		label: "Required Run Rate"
	},
	{
		key: "showTarget",
		label: "Target"
	},
	{
		key: "showRunsRequired",
		label: "Runs Required"
	},
	{
		key: "showBallsRemaining",
		label: "Balls Remaining"
	},
	{
		key: "showBatters",
		label: "Batters"
	},
	{
		key: "showBowler",
		label: "Bowler"
	},
	{
		key: "showRecentOver",
		label: "Recent Over"
	},
	{
		key: "showLiveIndicator",
		label: "Live Indicator"
	},
	{
		key: "showMatchStatus",
		label: "Match Status / Timer"
	}
];
var SCOPED_LAYOUT_KEYS = /* @__PURE__ */ new Set([
	"visible",
	"mode",
	"position",
	"scale",
	"theme",
	"style",
	"teamAColor",
	"teamBColor",
	"customScale",
	"textScale",
	"scoreScale",
	"logoScale",
	"teamNameScale",
	"metaScale",
	"marginX",
	"marginY",
	"paddingX",
	"paddingY",
	"backgroundColor",
	"backgroundOpacity",
	"borderColor",
	"borderWidth",
	"borderRadius",
	"textColor",
	"fontFamily",
	"fontWeight",
	"showTournamentName",
	"showTeamLogos",
	"showRunRate",
	"showRequiredRunRate",
	"showTarget",
	"showRunsRequired",
	"showBallsRemaining",
	"showBatters",
	"showBowler",
	"showRecentOver",
	"showLiveIndicator",
	"showMatchStatus",
	"customScoreboardDesign"
]);
function hasCustomOrientationOverrides(overrides) {
	if (!overrides || typeof overrides !== "object") return false;
	return Object.entries(overrides).some(([k, v]) => {
		if (v === void 0) return false;
		if (k === "box" && v && typeof v === "object") return Boolean(v.enabled);
		if (k === "customScoreboardDesign" && v && typeof v === "object") return Object.keys(v).length > 0;
		return true;
	});
}
function buildScopedOverlayPatch(partial, scope) {
	if (scope === "shared" || Object.prototype.hasOwnProperty.call(partial, "portraitConfig") || Object.prototype.hasOwnProperty.call(partial, "landscapeConfig")) return partial;
	const scopedBucket = {};
	const topLevelBucket = {};
	for (const [key, value] of Object.entries(partial)) {
		if (value === void 0) continue;
		if (SCOPED_LAYOUT_KEYS.has(key)) scopedBucket[key] = value;
		else topLevelBucket[key] = value;
	}
	if (Object.keys(scopedBucket).length === 0) return partial;
	return {
		...topLevelBucket,
		[scope === "portrait" ? "portraitConfig" : "landscapeConfig"]: scopedBucket
	};
}
function BroadcastOverlayConfigPage() {
	const { matchId } = useParams();
	const navigate = useNavigate();
	const [streams, setStreams] = (0, import_react.useState)([]);
	const [sponsors, setSponsors] = (0, import_react.useState)([]);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [saveNotice, setSaveNotice] = (0, import_react.useState)(null);
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const [copiedKey, setCopiedKey] = (0, import_react.useState)(null);
	const { closeOverlayPreview } = useBroadcastPreview();
	const [backdrop, setBackdrop] = (0, import_react.useState)("stadium");
	const { backdrops } = useEnvAssets();
	const [stadiumBackdropFailed, setStadiumBackdropFailed] = (0, import_react.useState)(false);
	const [turfBackdropFailed, setTurfBackdropFailed] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setStadiumBackdropFailed(false);
	}, [backdrops.heroBanner]);
	(0, import_react.useEffect)(() => {
		setTurfBackdropFailed(false);
	}, [backdrops.emptyArena]);
	const [previewOrientation, setPreviewOrientation] = (0, import_react.useState)("landscape");
	const [previewDestination, setPreviewDestination] = (0, import_react.useState)("obs");
	const [editingScope, setEditingScope] = (0, import_react.useState)("shared");
	const [enforceVisibilityInPreview, setEnforceVisibilityInPreview] = (0, import_react.useState)(false);
	const [customBackdropUrl, setCustomBackdropUrl] = (0, import_react.useState)("");
	const fileInputRef = (0, import_react.useRef)(null);
	const previewContainerRef = (0, import_react.useRef)(null);
	const [previewWidth, setPreviewWidth] = (0, import_react.useState)(580);
	const sliderDebounceRef = (0, import_react.useRef)(null);
	const sliderClearDraftRef = (0, import_react.useRef)(null);
	const lastSliderEditAtRef = (0, import_react.useRef)(0);
	const [sliderDraft, setSliderDraft] = (0, import_react.useState)(null);
	const { stream, setStream, score, setScore, overlayConfig, setOverlayConfig, brandLogoUrl, serverClockOffsetMs, loading, error, notFound: overlayNotFound, clearError: clearOverlayError, connected, refetch } = useObsOverlay(matchId);
	const [streamsLoading, setStreamsLoading] = (0, import_react.useState)(true);
	const location = useLocation();
	const [studioTab, setStudioTab] = (0, import_react.useState)("scoreboard_canvas");
	const [floatingControlsOpen, setFloatingControlsOpen] = (0, import_react.useState)(false);
	const [selectedEventKey, setSelectedEventKey] = (0, import_react.useState)("SUPER_RAID");
	const [stagePickActive, setStagePickActive] = (0, import_react.useState)(false);
	const [pinPreview, setPinPreview] = (0, import_react.useState)(false);
	const [stageDataSource, setStageDataSource] = (0, import_react.useState)("live");
	const [previewSport, setPreviewSport] = (0, import_react.useState)("Cricket");
	const previewSportInitStreamIdRef = (0, import_react.useRef)(null);
	const [eventAnimationsDraft, setEventAnimationsDraft] = (0, import_react.useState)(null);
	const [customDesignerDraft, setCustomDesignerDraft] = (0, import_react.useState)(null);
	const [activeBoxTarget, setActiveBoxTarget] = (0, import_react.useState)("obsBox");
	const [boxDraft, setBoxDraft] = (0, import_react.useState)({});
	const boxDragRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setEventAnimationsDraft(null);
		setCustomDesignerDraft(null);
		setBoxDraft({});
	}, [matchId]);
	(0, import_react.useEffect)(() => {
		if (stream?.status === "LIVE") setFloatingControlsOpen(true);
	}, [stream?.id, stream?.status]);
	(0, import_react.useEffect)(() => {
		if (stream?.id && previewSportInitStreamIdRef.current !== stream.id) {
			previewSportInitStreamIdRef.current = stream.id;
			const candidate = score?.sportType || stream.gameName || "Cricket";
			setPreviewSport(SPORT_OPTIONS.includes(candidate) ? candidate : "Cricket");
		}
	}, [
		stream?.id,
		stream?.gameName,
		score?.sportType
	]);
	(0, import_react.useEffect)(() => {
		const sport = String(score?.sportType || stream?.gameName || "").toLowerCase();
		if (sport.includes("cricket")) setSelectedEventKey("SIX");
		else if (sport.includes("football") || sport.includes("soccer")) setSelectedEventKey("GOAL");
		else if (sport.includes("volley") || sport.includes("badminton")) setSelectedEventKey("SET_WIN");
		else if (sport.includes("kabaddi")) setSelectedEventKey("SUPER_RAID");
	}, [
		stream?.id,
		stream?.gameName,
		score?.sportType
	]);
	(0, import_react.useEffect)(() => {
		closeOverlayPreview();
	}, [closeOverlayPreview]);
	(0, import_react.useEffect)(() => {
		if (matchId && streams.some((s) => s.id === matchId)) setStickyMatchId(matchId);
	}, [matchId, streams]);
	(0, import_react.useEffect)(() => {
		setStreamsLoading(true);
		liveStreamService.listStreams().then((list) => {
			setStreams(list);
			const hasExact = Boolean(matchId && list.some((s) => s.id === matchId));
			if (list.length > 0 && (!matchId || !hasExact)) {
				clearStickyMatchId();
				clearOverlayError();
				const targetId = resolveStickyOrPreferredMatch(void 0, list);
				if (targetId) {
					setStickyMatchId(targetId);
					navigate(`/broadcast/overlay/${targetId}${location.search}`, { replace: true });
				}
			} else if (list.length === 0 && matchId) {
				clearStickyMatchId();
				clearOverlayError();
				navigate(`/broadcast/overlay${location.search}`, { replace: true });
			}
		}).catch(() => {}).finally(() => setStreamsLoading(false));
	}, [
		matchId,
		navigate,
		location.search,
		clearOverlayError
	]);
	(0, import_react.useEffect)(() => {
		if (!overlayNotFound || loading || streamsLoading) return;
		if (streams.length > 0) {
			if (!Boolean(matchId && streams.some((s) => s.id === matchId))) {
				clearStickyMatchId();
				clearOverlayError();
				const targetId = resolveStickyOrPreferredMatch(void 0, streams);
				if (targetId) {
					setStickyMatchId(targetId);
					navigate(`/broadcast/overlay/${targetId}${location.search}`, { replace: true });
				}
			}
		} else if (matchId) {
			clearStickyMatchId();
			clearOverlayError();
			navigate(`/broadcast/overlay${location.search}`, { replace: true });
		}
	}, [
		overlayNotFound,
		loading,
		streamsLoading,
		streams,
		matchId,
		navigate,
		location.search,
		clearOverlayError
	]);
	(0, import_react.useEffect)(() => {
		platformOpsService.listSponsors().then((items) => setSponsors(items)).catch(() => {
			platformOpsService.listPublicSponsors().then((items) => setSponsors(items)).catch(() => {});
		});
	}, []);
	(0, import_react.useEffect)(() => {
		if (loading || streamsLoading || !stream) return;
		const el = previewContainerRef.current;
		if (!el) return;
		const measure = () => {
			const nextW = el.getBoundingClientRect().width;
			if (nextW > 0) setPreviewWidth(nextW);
		};
		measure();
		const rafId = window.requestAnimationFrame(measure);
		if (typeof ResizeObserver === "undefined") {
			window.addEventListener("resize", measure);
			return () => {
				window.cancelAnimationFrame(rafId);
				window.removeEventListener("resize", measure);
			};
		}
		const ro = new ResizeObserver((entries) => {
			for (const entry of entries) if (entry.contentRect.width > 0) setPreviewWidth(entry.contentRect.width);
		});
		ro.observe(el);
		return () => {
			window.cancelAnimationFrame(rafId);
			ro.disconnect();
		};
	}, [
		loading,
		streamsLoading,
		stream?.id,
		previewOrientation
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (sliderDebounceRef.current !== null) window.clearTimeout(sliderDebounceRef.current);
			if (sliderClearDraftRef.current !== null) window.clearTimeout(sliderClearDraftRef.current);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		return () => {
			if (customBackdropUrl && customBackdropUrl.startsWith("blob:")) URL.revokeObjectURL(customBackdropUrl);
		};
	}, [customBackdropUrl]);
	const effectiveOverlayConfig = (0, import_react.useMemo)(() => {
		const hasBoxDraft = Boolean(boxDraft.obsBox) || Boolean(boxDraft.viewerLandscapeBox) || Boolean(boxDraft.viewerPortraitBox);
		if (!sliderDraft && !eventAnimationsDraft && !customDesignerDraft && !hasBoxDraft) return overlayConfig;
		let next = mergeOverlayConfigPatch(overlayConfig, {
			...sliderDraft || {},
			...eventAnimationsDraft ? { eventAnimations: eventAnimationsDraft } : {},
			...boxDraft.obsBox ? { obsBox: boxDraft.obsBox } : {},
			...boxDraft.viewerLandscapeBox ? { viewerLandscapeBox: boxDraft.viewerLandscapeBox } : {},
			...boxDraft.viewerPortraitBox ? { viewerPortraitBox: boxDraft.viewerPortraitBox } : {}
		});
		if (customDesignerDraft) {
			const scopedCustomDraft = buildScopedOverlayPatch(customDesignerDraft, editingScope);
			next = mergeOverlayConfigPatch(next, scopedCustomDraft);
		}
		return next;
	}, [
		overlayConfig,
		sliderDraft,
		eventAnimationsDraft,
		customDesignerDraft,
		boxDraft,
		editingScope
	]);
	const savedScopedConfig = (0, import_react.useMemo)(() => {
		if (editingScope === "shared") return overlayConfig;
		return resolveEffectiveOverlayConfig(overlayConfig, {
			orientation: editingScope,
			destination: editingScope === "portrait" ? "viewer" : previewDestination
		});
	}, [
		overlayConfig,
		editingScope,
		previewDestination
	]);
	const scopedOverlayConfig = (0, import_react.useMemo)(() => {
		if (editingScope === "shared") return effectiveOverlayConfig;
		return resolveEffectiveOverlayConfig(effectiveOverlayConfig, {
			orientation: editingScope,
			destination: editingScope === "portrait" ? "viewer" : previewDestination
		});
	}, [
		effectiveOverlayConfig,
		editingScope,
		previewDestination
	]);
	const portraitCustomized = (0, import_react.useMemo)(() => hasCustomOrientationOverrides(effectiveOverlayConfig.portraitConfig), [effectiveOverlayConfig.portraitConfig]);
	const landscapeCustomized = (0, import_react.useMemo)(() => hasCustomOrientationOverrides(effectiveOverlayConfig.landscapeConfig), [effectiveOverlayConfig.landscapeConfig]);
	const activeBoxDraft = (0, import_react.useMemo)(() => clampScoreboardGeometryBox(boxDraft[activeBoxTarget] || effectiveOverlayConfig[activeBoxTarget], getDefaultBoxForTarget(activeBoxTarget)), [
		activeBoxTarget,
		boxDraft,
		effectiveOverlayConfig
	]);
	const updateActiveBoxDraft = (patch) => {
		const next = clampScoreboardGeometryBox({
			...activeBoxDraft,
			...patch
		}, getDefaultBoxForTarget(activeBoxTarget));
		setBoxDraft((prev) => ({
			...prev,
			[activeBoxTarget]: next
		}));
	};
	(0, import_react.useEffect)(() => {
		const handlePointerMove = (ev) => {
			const drag = boxDragRef.current;
			const container = previewContainerRef.current;
			if (!drag || !container) return;
			const rect = container.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;
			const dxPct = (ev.clientX - drag.startClientX) / rect.width * 100;
			const dyPct = (ev.clientY - drag.startClientY) / rect.height * 100;
			const next = clampScoreboardGeometryBox({
				...drag.box,
				xPct: drag.startXPct + dxPct,
				yPct: drag.startYPct + dyPct
			}, getDefaultBoxForTarget(drag.target));
			setBoxDraft((prev) => ({
				...prev,
				[drag.target]: next
			}));
		};
		const handlePointerUp = () => {
			boxDragRef.current = null;
		};
		window.addEventListener("pointermove", handlePointerMove);
		window.addEventListener("pointerup", handlePointerUp);
		window.addEventListener("pointercancel", handlePointerUp);
		return () => {
			window.removeEventListener("pointermove", handlePointerMove);
			window.removeEventListener("pointerup", handlePointerUp);
			window.removeEventListener("pointercancel", handlePointerUp);
		};
	}, []);
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const timeoutInfo = (0, import_react.useMemo)(() => resolveMatchTimeoutState(stream, score, nowMs + serverClockOffsetMs), [
		stream,
		score,
		nowMs,
		serverClockOffsetMs
	]);
	(0, import_react.useMemo)(() => resolveTimeoutOverlayDecision(effectiveOverlayConfig, timeoutInfo), [effectiveOverlayConfig, timeoutInfo]);
	const matchLock = (0, import_react.useMemo)(() => isMatchCompletedLocked(stream, score), [stream, score]);
	const mockPreview = (0, import_react.useMemo)(() => buildOverlayPreviewMockData(previewSport), [previewSport]);
	const mockTimeoutInfo = (0, import_react.useMemo)(() => resolveMatchTimeoutState(mockPreview.stream, mockPreview.score, nowMs + serverClockOffsetMs), [
		mockPreview,
		nowMs,
		serverClockOffsetMs
	]);
	(0, import_react.useEffect)(() => {
		if (!timeoutInfo.isTimeout) return;
		setNowMs(Date.now());
		const id = window.setInterval(() => setNowMs(Date.now()), 500);
		return () => window.clearInterval(id);
	}, [timeoutInfo.isTimeout]);
	const pendingSliderPatchRef = (0, import_react.useRef)({});
	const { activeItem: activeEventItem, isExiting: isEventExiting, eventPhase, triggerLocalPreview } = useBroadcastEventQueue({
		matchId,
		overlayConfig: effectiveOverlayConfig
	});
	async function persistOverlayPatch(partial, customNotice, overrideScope) {
		if (!matchId) return false;
		const prev = overlayConfig;
		const apiPatch = { ...buildScopedOverlayPatch(partial, overrideScope ?? editingScope) };
		if (apiPatch.mode === "hidden") apiPatch.visible = false;
		else if (apiPatch.mode && apiPatch.visible === void 0) apiPatch.visible = true;
		if (apiPatch.visible === true && (apiPatch.mode ?? effectiveOverlayConfig.mode) === "hidden") apiPatch.mode = "full";
		if (apiPatch.eventAnimations) apiPatch.eventAnimations = normalizeEventAnimationsConfig({
			...effectiveOverlayConfig.eventAnimations,
			...apiPatch.eventAnimations
		});
		if (apiPatch.obsBox) apiPatch.obsBox = clampScoreboardGeometryBox({
			...effectiveOverlayConfig.obsBox,
			...apiPatch.obsBox
		}, DEFAULT_OBS_BOX);
		if (apiPatch.viewerLandscapeBox) apiPatch.viewerLandscapeBox = clampScoreboardGeometryBox({
			...effectiveOverlayConfig.viewerLandscapeBox,
			...apiPatch.viewerLandscapeBox
		}, DEFAULT_VIEWER_LANDSCAPE_BOX);
		if (apiPatch.viewerPortraitBox) apiPatch.viewerPortraitBox = clampScoreboardGeometryBox({
			...effectiveOverlayConfig.viewerPortraitBox,
			...apiPatch.viewerPortraitBox
		}, DEFAULT_VIEWER_PORTRAIT_BOX);
		const next = mergeOverlayConfigPatch(effectiveOverlayConfig, apiPatch);
		pendingSliderPatchRef.current = {};
		setSliderDraft(null);
		setOverlayConfig(next);
		setSaving(true);
		setActionError(null);
		try {
			const res = await liveStreamService.updateOverlayConfig(matchId, apiPatch);
			if (Date.now() - lastSliderEditAtRef.current >= 400) {
				const synced = normalizeOverlayConfig(res.overlayConfig);
				setOverlayConfig(synced);
			}
			if (partial.eventAnimations) setEventAnimationsDraft(null);
			if (partial.obsBox || partial.viewerLandscapeBox || partial.viewerPortraitBox) setBoxDraft((prevDraft) => {
				const updated = { ...prevDraft };
				if (partial.obsBox) delete updated.obsBox;
				if (partial.viewerLandscapeBox) delete updated.viewerLandscapeBox;
				if (partial.viewerPortraitBox) delete updated.viewerPortraitBox;
				return updated;
			});
			setSaveNotice(customNotice || "Synced to live OBS & MaidanLive players");
			window.setTimeout(() => setSaveNotice(null), 2400);
			return true;
		} catch (err) {
			setOverlayConfig(prev);
			setActionError(extractApiError(err, "Failed to save overlay configuration."));
			return false;
		} finally {
			setSaving(false);
		}
	}
	function handleToggleOneClickSponsorAd() {
		if (Boolean(effectiveOverlayConfig.sponsorAdVisible)) {
			persistOverlayPatch({ sponsorAdVisible: false });
			return;
		}
		const matchedSponsor = sponsors.find((s) => s.id === effectiveOverlayConfig.sponsorAdId) || sponsors.find((s) => s.isActive !== false) || sponsors[0] || null;
		const adName = (effectiveOverlayConfig.sponsorAdName || "").trim() || matchedSponsor?.name || "Official Broadcast Partner";
		const adTagline = (effectiveOverlayConfig.sponsorAdTagline || "").trim() || matchedSponsor?.tagline || matchedSponsor?.sponsorshipType || "Live Match Sponsor";
		const adLogoUrl = (effectiveOverlayConfig.sponsorAdLogoUrl || "").trim() || matchedSponsor?.logoUrl || "";
		const adCta = (effectiveOverlayConfig.sponsorAdCta || "").trim() || matchedSponsor?.ctaText || "SPONSORED";
		persistOverlayPatch({
			sponsorAdVisible: true,
			sponsorAdId: effectiveOverlayConfig.sponsorAdId || matchedSponsor?.id || "",
			sponsorAdName: adName,
			sponsorAdTagline: adTagline,
			sponsorAdLogoUrl: adLogoUrl,
			sponsorAdCta: adCta,
			sponsorAdPosition: effectiveOverlayConfig.sponsorAdPosition || "top-right"
		});
	}
	async function handleTriggerTeamTimeout(side) {
		if (!matchId || !stream) return;
		if (matchLock.locked) {
			setActionError(matchLock.reason);
			return;
		}
		const activeSport = score?.sportType || stream.gameName || "Other";
		setSaving(true);
		setActionError(null);
		try {
			if (activeSport === "Kabaddi") {
				const res = await scoreboardService.controlKabaddiClock(stream.id, side === "END" ? { type: "END_TIMEOUT" } : {
					type: "START_TIMEOUT",
					team: side
				});
				if (res?.score) setScore(res.score);
			} else {
				const nextStatus = side === "END" ? "LIVE" : `${side === "A" ? stream.teamAName || "TEAM A" : stream.teamBName || "TEAM B"} TIMEOUT`;
				const res = await offlineScoreService.submitScorePatch(stream.id, {
					matchStatus: nextStatus,
					action: side === "END" ? "Resumed Live" : `Timeout (${side})`
				}, score);
				if (res?.score) setScore(res.score);
			}
			setSaveNotice(side === "END" ? "Timeout ended — resumed live" : "Team Timeout started");
			window.setTimeout(() => setSaveNotice(null), 2200);
			refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to update timeout state."));
		} finally {
			setSaving(false);
		}
	}
	async function handleToggleScoreboardOnYoutube(nextVal) {
		if (!matchId || !stream) return;
		const prevVal = stream.showScoreboardOnYoutube !== false;
		setStream((prev) => prev ? {
			...prev,
			showScoreboardOnYoutube: nextVal
		} : prev);
		setSaving(true);
		setActionError(null);
		try {
			const updated = await liveStreamService.updateStream(matchId, { showScoreboardOnYoutube: nextVal });
			setStream((prev) => prev ? {
				...prev,
				showScoreboardOnYoutube: updated.showScoreboardOnYoutube
			} : updated);
			setSaveNotice(nextVal ? "Scoreboard enabled on YouTube (OBS Overlay) + MaidanLive" : "YouTube clean feed: scoreboard active on MaidanLive embedded video only");
			window.setTimeout(() => setSaveNotice(null), 2600);
		} catch (err) {
			setStream((prev) => prev ? {
				...prev,
				showScoreboardOnYoutube: prevVal
			} : prev);
			setActionError(extractApiError(err, "Failed to update Scoreboard on YouTube setting."));
		} finally {
			setSaving(false);
		}
	}
	function handleSliderChange(key, val) {
		if (!matchId) return;
		lastSliderEditAtRef.current = Date.now();
		const combinedDraft = {
			...sliderDraft || {},
			...editingScope === "shared" ? { [key]: val } : editingScope === "portrait" ? { portraitConfig: {
				...sliderDraft?.portraitConfig || {},
				[key]: val
			} } : { landscapeConfig: {
				...sliderDraft?.landscapeConfig || {},
				[key]: val
			} }
		};
		if (editingScope === "shared") pendingSliderPatchRef.current = {
			...pendingSliderPatchRef.current,
			[key]: val
		};
		else if (editingScope === "portrait") pendingSliderPatchRef.current = {
			...pendingSliderPatchRef.current,
			portraitConfig: {
				...pendingSliderPatchRef.current.portraitConfig || {},
				[key]: val
			}
		};
		else pendingSliderPatchRef.current = {
			...pendingSliderPatchRef.current,
			landscapeConfig: {
				...pendingSliderPatchRef.current.landscapeConfig || {},
				[key]: val
			}
		};
		setSliderDraft(combinedDraft);
		const next = mergeOverlayConfigPatch(overlayConfig, combinedDraft);
		setOverlayConfig(next);
		if (sliderDebounceRef.current !== null) window.clearTimeout(sliderDebounceRef.current);
		if (sliderClearDraftRef.current !== null) window.clearTimeout(sliderClearDraftRef.current);
		sliderDebounceRef.current = window.setTimeout(async () => {
			sliderDebounceRef.current = null;
			const patchToSend = { ...pendingSliderPatchRef.current };
			pendingSliderPatchRef.current = {};
			if (Object.keys(patchToSend).length === 0) return;
			setSaving(true);
			setActionError(null);
			try {
				const res = await liveStreamService.updateOverlayConfig(matchId, patchToSend);
				if (Date.now() - lastSliderEditAtRef.current >= 350) setOverlayConfig(normalizeOverlayConfig(res.overlayConfig));
				setSaveNotice("Synced slider sizes to live OBS & players");
				window.setTimeout(() => setSaveNotice(null), 1800);
			} catch (err) {
				setActionError(extractApiError(err, "Failed to sync slider scale."));
			} finally {
				setSaving(false);
				sliderClearDraftRef.current = window.setTimeout(() => {
					if (Date.now() - lastSliderEditAtRef.current >= 350) setSliderDraft(null);
				}, 400);
			}
		}, 160);
	}
	function handleResetSliders() {
		lastSliderEditAtRef.current = 0;
		if (sliderDebounceRef.current !== null) {
			window.clearTimeout(sliderDebounceRef.current);
			sliderDebounceRef.current = null;
		}
		if (sliderClearDraftRef.current !== null) {
			window.clearTimeout(sliderClearDraftRef.current);
			sliderClearDraftRef.current = null;
		}
		setSliderDraft(null);
		persistOverlayPatch({
			customScale: 1,
			textScale: 1,
			scoreScale: 1,
			logoScale: 1,
			teamNameScale: 1,
			metaScale: 1
		});
	}
	function handleUploadFrame(e) {
		const file = e.target.files?.[0];
		if (!file) return;
		if (customBackdropUrl && customBackdropUrl.startsWith("blob:")) URL.revokeObjectURL(customBackdropUrl);
		const url = URL.createObjectURL(file);
		setCustomBackdropUrl(url);
		setBackdrop("custom");
	}
	function copyUrl(key, value) {
		if (!value) return;
		navigator.clipboard?.writeText(value).catch(() => {});
		setCopiedKey(key);
		window.setTimeout(() => setCopiedKey(null), 1800);
	}
	const origin = getPublicWebOrigin();
	const primaryObsPath = matchId ? `/broadcast/overlay/view/${matchId}` : "";
	const primaryObsUrl = `${origin}${primaryObsPath}`;
	const compactObsUrl = `${primaryObsUrl}?mode=compact`;
	const isPreviewPortrait = previewOrientation === "portrait";
	const stageCanvasW = isPreviewPortrait ? 1080 : 1920;
	const stageCanvasH = isPreviewPortrait ? 1920 : 1080;
	const previewScale = Math.max(.15, previewWidth / stageCanvasW);
	const previewVisibilityDecision = (0, import_react.useMemo)(() => resolveScoreboardVisibilityDecision({
		config: effectiveOverlayConfig,
		showScoreboardOnYoutube: stream?.showScoreboardOnYoutube,
		orientation: previewOrientation
	}), [
		effectiveOverlayConfig,
		stream?.showScoreboardOnYoutube,
		previewOrientation
	]);
	const landscapeVisibilityDecision = (0, import_react.useMemo)(() => resolveScoreboardVisibilityDecision({
		config: effectiveOverlayConfig,
		showScoreboardOnYoutube: stream?.showScoreboardOnYoutube,
		orientation: "landscape"
	}), [effectiveOverlayConfig, stream?.showScoreboardOnYoutube]);
	const portraitVisibilityDecision = (0, import_react.useMemo)(() => resolveScoreboardVisibilityDecision({
		config: effectiveOverlayConfig,
		showScoreboardOnYoutube: stream?.showScoreboardOnYoutube,
		orientation: "portrait"
	}), [effectiveOverlayConfig, stream?.showScoreboardOnYoutube]);
	const previewOverlayConfig = (0, import_react.useMemo)(() => {
		const resolved = resolveEffectiveOverlayConfig(effectiveOverlayConfig, {
			orientation: previewOrientation,
			destination: previewDestination
		});
		const resolvedBox = activeBoxTarget === "obsBox" && previewDestination === "obs" || activeBoxTarget === "viewerLandscapeBox" && previewDestination === "viewer" && previewOrientation === "landscape" || activeBoxTarget === "viewerPortraitBox" && previewDestination === "viewer" && previewOrientation === "portrait" ? activeBoxDraft : resolved.obsBox;
		return {
			...resolved,
			obsBox: resolvedBox,
			visible: true,
			mode: resolved.mode === "hidden" ? "full" : resolved.mode || "full"
		};
	}, [
		effectiveOverlayConfig,
		previewOrientation,
		previewDestination,
		activeBoxTarget,
		activeBoxDraft
	]);
	const previewShouldRenderScoreboard = !enforceVisibilityInPreview || (previewDestination === "obs" ? previewVisibilityDecision.obsVisible : previewVisibilityDecision.viewerVisible);
	const previewMetrics = (0, import_react.useMemo)(() => computeOverlayMetrics(previewOverlayConfig, isPreviewPortrait), [previewOverlayConfig, isPreviewPortrait]);
	const stageUsingLive = stageDataSource === "live" && Boolean(stream);
	const stageStream = stageUsingLive && stream ? stream : mockPreview.stream;
	const stageScore = stageUsingLive && stream ? score : mockPreview.score;
	const stageTimeoutInfo = stageUsingLive && stream ? timeoutInfo : mockTimeoutInfo;
	const stageTimeoutDecision = (0, import_react.useMemo)(() => resolveTimeoutOverlayDecision(previewOverlayConfig, stageTimeoutInfo), [previewOverlayConfig, stageTimeoutInfo]);
	const sport = score?.sportType || stream?.gameName || "Other";
	const stdStatus = stream ? resolveMatchStatus(stream, score) : "UPCOMING";
	const scoreSummary = (0, import_react.useMemo)(() => {
		if (!score) return "0 - 0";
		if (sport === "Cricket") {
			const d = normalizeCricketDetails(score.sportSpecificDetails);
			const chase = computeCricketChaseState(d, stream?.teamAName || "Team A", stream?.teamBName || "Team B");
			return `${`${d.teamARuns}/${d.teamAWickets} (${formatCricketOvers(d.teamABalls)})`} vs ${`${d.teamBRuns}/${d.teamBWickets} (${formatCricketOvers(d.teamBBalls)})`}${chase.isSecondInnings && chase.target > 0 ? ` · Target ${chase.target}` : ""}`;
		}
		return `${score.teamAScore} - ${score.teamBScore}`;
	}, [
		score,
		sport,
		stream?.teamAName,
		stream?.teamBName
	]);
	const activeProvider = stream?.activeStreamingProvider || stream?.streamingProvider || "youtube";
	function handleStageClickPick(e) {
		if (!stagePickActive || !previewContainerRef.current) return;
		const rect = previewContainerRef.current.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const rawX = (e.clientX - rect.left) / rect.width * 100;
		const rawY = (e.clientY - rect.top) / rect.height * 100;
		const xPct = Math.round(Math.min(EVENT_ANIMATION_BOUNDS.xPct.max, Math.max(EVENT_ANIMATION_BOUNDS.xPct.min, rawX)));
		const yPct = Math.round(Math.min(EVENT_ANIMATION_BOUNDS.yPct.max, Math.max(EVENT_ANIMATION_BOUNDS.yPct.min, rawY)));
		const currentMap = normalizeEventAnimationsConfig(effectiveOverlayConfig.eventAnimations);
		const targetRule = currentMap[selectedEventKey];
		const nextMap = {
			...currentMap,
			[selectedEventKey]: {
				...targetRule,
				positionPreset: "custom",
				xPct,
				yPct
			}
		};
		setEventAnimationsDraft(nextMap);
		setStagePickActive(false);
		const meta = BROADCAST_EVENT_META[selectedEventKey];
		triggerLocalPreview({
			streamId: matchId || "",
			eventId: `pick-${selectedEventKey}-${Date.now()}`,
			eventKey: selectedEventKey,
			sportType: meta.sport,
			teamSide: "A",
			teamName: stream?.teamAName || "HOME SQUAD",
			teamColor: effectiveOverlayConfig.teamAColor,
			subtitle: (targetRule.customSubtitle || "").trim() || meta.defaultSubtitle,
			pointsLabel: (targetRule.customBadgeText || "").trim() || meta.badge,
			triggeredAtIso: (/* @__PURE__ */ new Date()).toISOString(),
			manualOverride: true,
			previewStyleId: targetRule.styleId
		}, true, {
			sticky: pinPreview,
			replayEntry: false
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-full overflow-x-clip rounded-2xl bg-[#080D18] text-slate-100",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
			className: "relative z-10 border-b border-slate-800 bg-[#0B1220]/95 shadow-lg shadow-black/10 backdrop-blur-xl",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: matchId ? `/admin/scoreboard/${matchId}` : "/admin/scoreboard",
							className: "min-h-[40px] inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-bold text-slate-200 shadow-sm transition hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Scoreboard" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/admin/live-streams",
							className: "min-h-[40px] inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs font-bold text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Streams" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: matchId ? `/admin/broadcast-studio/${matchId}` : "/admin/broadcast-studio",
							className: "min-h-[40px] inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-xs font-bold text-slate-200 shadow-sm transition hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Multi-Cam OBS" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "truncate font-display text-base font-black tracking-[0.08em] text-white sm:text-lg",
									children: "OBS BROADCAST OVERLAY STUDIO"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-[11px] font-medium tracking-wide text-slate-400",
								children: "Real-time Socket.IO television graphic controller for OBS Studio Browser Source"
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeaderYouTubePreviewControl, {
							tone: "dark",
							compact: true
						}),
						streams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: matchId && streams.some((s) => s.id === matchId) ? matchId : "",
							onChange: (e) => {
								if (!e.target.value) return;
								setStickyMatchId(e.target.value);
								navigate(`/broadcast/overlay/${e.target.value}${location.search}`);
							},
							"aria-label": "Switch broadcast match",
							className: "min-h-[40px] rounded-xl border border-slate-700 bg-[#0B1423] px-3.5 py-2 text-xs font-bold text-slate-100 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15 max-w-[240px]",
							children: [(!matchId || !streams.some((s) => s.id === matchId)) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Select broadcast match..."
							}), streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: s.id,
								children: [
									"[",
									s.status,
									"]",
									" ",
									s.matchTitle || `${s.teamAName || "Team A"} vs ${s.teamBName || "Team B"}`
								]
							}, s.id))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-semibold border whitespace-nowrap ${connected ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30" : "bg-amber-500/10 text-amber-300 border-amber-500/30"}`,
							children: [connected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: connected ? "Socket Live" : "Reconnecting" })]
						}),
						stream && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: scopedOverlayConfig.visible ? scopedOverlayConfig.mode : "hidden",
							disabled: saving,
							onChange: (e) => {
								const nextMode = e.target.value;
								persistOverlayPatch({
									mode: nextMode,
									visible: nextMode !== "hidden"
								});
							},
							"aria-label": "Overlay visibility mode",
							className: "min-h-[40px] rounded-xl border border-slate-700 bg-[#0B1423] px-3.5 py-2 text-xs font-bold text-slate-100 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15",
							children: OVERLAY_MODES.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: m,
								children: ["Mode: ", MODE_LABELS[m]]
							}, m))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving,
							onClick: () => persistOverlayPatch({
								visible: !overlayConfig.visible,
								mode: !overlayConfig.visible && overlayConfig.mode === "hidden" ? "full" : overlayConfig.mode
							}, void 0, "shared"),
							className: `min-h-[40px] inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition-all whitespace-nowrap ${overlayConfig.visible && overlayConfig.mode !== "hidden" ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500" : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600"}`,
							children: overlayConfig.visible && overlayConfig.mode !== "hidden" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stream.showScoreboardOnYoutube === false ? "Scoreboard ON (Player Only)" : "Scoreboard ON (OBS & Live)" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Master Scoreboard Hidden" })] })
						})] })
					]
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: actionError || (overlayNotFound && (streamsLoading || streams.length === 0 || !streams.some((s) => s.id === matchId)) ? null : error),
					onDismiss: () => {
						setActionError(null);
						clearOverlayError();
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "success",
					message: saveNotice,
					onDismiss: () => setSaveNotice(null)
				}),
				loading || streamsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-slate-800 bg-[#111B2B] p-10 text-sm text-slate-300 shadow-xl",
					children: "Loading OBS Broadcast Overlay Studio..."
				}) : !stream ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-6 h-6" }),
					title: "Match broadcast not found",
					description: "Select an active or scheduled match stream to configure its OBS Broadcast Scoreboard Overlay.",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/live-streams",
						className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-xl hover:bg-orange-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Manage Live Streams" })]
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-700/70 bg-gradient-to-br from-[#142033] to-[#0E1726] p-4 shadow-lg shadow-black/10 sm:p-5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col lg:flex-row lg:items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-4 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center -space-x-2 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
										name: stream.teamAName || "Team A",
										logoUrl: stream.teamALogo,
										size: "md"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
										name: stream.teamBName || "Team B",
										logoUrl: stream.teamBLogo,
										size: "md"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#EA580C]",
												children: sport
											}),
											stream.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: stream.tournamentName
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `px-2 py-0.5 rounded font-mono ${stream.status === "LIVE" ? "bg-red-600 text-white" : "bg-slate-800 text-slate-300"}`,
												children: [
													stream.status,
													" (",
													stdStatus,
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-lg sm:text-xl font-bold text-white truncate mt-0.5",
										children: stream.matchTitle || `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 gap-4 border-t lg:border-t-0 lg:border-l border-slate-800 pt-3 lg:pt-0 lg:pl-6 shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-400",
										children: "Live Score"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono tabular-nums text-sm font-bold text-white mt-0.5",
										children: scoreSummary
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-400",
										children: "Video Feed"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-xs font-semibold text-slate-200 uppercase mt-0.5",
										children: activeProvider
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-2 sm:col-span-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400",
											children: "Match ID"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-xs text-slate-300 truncate mt-0.5 max-w-[180px]",
											children: stream.id
										})]
									})
								]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-5 xl:grid-cols-12 xl:gap-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "xl:col-span-6",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "xl:sticky xl:top-20 z-10 space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "overflow-hidden rounded-2xl border border-slate-700/80 bg-[#101A2A] shadow-2xl shadow-black/30",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 bg-[#131F31] px-4 py-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 flex-wrap",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, { className: "w-4 h-4 text-[#EA580C]" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
														className: "font-display text-sm font-bold uppercase tracking-wide text-white",
														children: previewDestination === "obs" ? isPreviewPortrait ? "Live 9:16 OBS Preview (1080 x 1920)" : "Live 16:9 OBS Preview (1920 x 1080)" : isPreviewPortrait ? "Live 9:16 MaidanLive Player Preview" : "Live 16:9 MaidanLive Player Preview"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `px-2 py-0.5 rounded border text-[10px] font-mono font-semibold ${stageUsingLive ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-300" : "bg-slate-800 border-slate-700 text-amber-300"}`,
														children: stageUsingLive ? `Live ${sport} Data` : `Mock ${previewSport} Data`
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
														value: stageDataSource === "live" ? "__live__" : previewSport,
														onChange: (e) => {
															if (e.target.value === "__live__") setStageDataSource("live");
															else {
																setStageDataSource("mock");
																setPreviewSport(e.target.value);
															}
														},
														"aria-label": "Stage preview data source",
														className: "px-2 py-1 rounded border border-slate-700 bg-slate-950 text-[11px] font-semibold text-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "__live__",
															children: "Live Match Data"
														}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
															value: sp,
															children: ["Mock: ", sp]
														}, sp))]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "inline-flex rounded border border-slate-700 bg-slate-950 p-0.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => {
																setPreviewDestination("obs");
																setActiveBoxTarget("obsBox");
															},
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${previewDestination === "obs" ? "bg-sky-500 text-slate-950" : "text-slate-300 hover:text-white"}`,
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OBS" })
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => {
																setPreviewDestination("viewer");
																setActiveBoxTarget(previewOrientation === "portrait" ? "viewerPortraitBox" : "viewerLandscapeBox");
															},
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${previewDestination === "viewer" ? "bg-sky-500 text-slate-950" : "text-slate-300 hover:text-white"}`,
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Player" })
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "inline-flex rounded border border-slate-700 bg-slate-950 p-0.5 mr-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setPreviewOrientation("landscape");
																if (editingScope === "portrait") setEditingScope("landscape");
																if (previewDestination === "viewer") setActiveBoxTarget("viewerLandscapeBox");
															},
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${!isPreviewPortrait ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "16:9" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setPreviewOrientation("portrait");
																if (editingScope === "landscape") setEditingScope("portrait");
																if (previewDestination === "viewer") setActiveBoxTarget("viewerPortraitBox");
															},
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${isPreviewPortrait ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "9:16" })]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setEnforceVisibilityInPreview((p) => !p),
														title: "Toggle between Always Preview Styling vs Live Output Visibility Gate",
														className: `inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap ${enforceVisibilityInPreview ? "bg-amber-500/20 text-amber-200 border-amber-500/50" : "bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: [enforceVisibilityInPreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: enforceVisibilityInPreview ? "Output Gate" : "Always Show" })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setFloatingControlsOpen((prev) => !prev),
														className: `inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap ${floatingControlsOpen ? "bg-emerald-600 text-white border-emerald-500" : "bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: floatingControlsOpen ? "Score Panel On" : "Quick Score" })]
													}),
													[
														{
															id: "stadium",
															label: "Stadium Feed"
														},
														{
															id: "turf",
															label: "Turf Cam"
														},
														{
															id: "checker",
															label: "Transparent"
														}
													].map((bg) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => setBackdrop(bg.id),
														className: `px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap ${backdrop === bg.id ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: bg.label
													}, bg.id)),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														ref: fileInputRef,
														type: "file",
														accept: "image/*",
														onChange: handleUploadFrame,
														className: "hidden"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => fileInputRef.current?.click(),
														className: `inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap ${backdrop === "custom" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Upload Frame" })]
													})
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "px-4 py-2 bg-slate-950/90 border-b border-slate-800 space-y-2 text-[11px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono font-bold ${previewVisibilityDecision.obsVisible ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-slate-800 text-slate-400 border border-slate-700"}`,
															children: [
																"OBS/YT:",
																" ",
																previewVisibilityDecision.obsVisible ? "ON" : "OFF"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono font-bold ${previewVisibilityDecision.viewerVisible ? "bg-sky-500/15 text-sky-300 border border-sky-500/30" : previewVisibilityDecision.duplicateSuppressed ? "bg-amber-500/15 text-amber-200 border border-amber-500/30" : "bg-slate-800 text-slate-400 border border-slate-700"}`,
															children: [
																"Player (",
																previewOrientation,
																"):",
																" ",
																previewVisibilityDecision.viewerVisible ? "ON (HTML Overlay)" : previewVisibilityDecision.duplicateSuppressed ? "Deduped (OBS Embedded)" : "OFF"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono text-[10px] text-slate-500",
															children: ["v", effectiveOverlayConfig.version || 1]
														}),
														effectiveOverlayConfig.lowerThirdSystem?.activeOverlay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold bg-amber-500/20 text-amber-200 border border-amber-500/40",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
																"Lower-Third:",
																" ",
																effectiveOverlayConfig.lowerThirdSystem.activeOverlay.overlay.name
															] })]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[10px] text-slate-400",
													children: [
														"Source of truth: Admin Preview → OBS + Player (",
														previewOverlayConfig.style,
														")"
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1",
														children: "4-Mode View:"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => {
															setPreviewOrientation("portrait");
															if (editingScope === "landscape") setEditingScope("portrait");
															if (previewDestination === "viewer") setActiveBoxTarget("viewerPortraitBox");
														},
														className: `inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold border transition-colors ${isPreviewPortrait ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Portrait (9:16)" })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => {
															setPreviewOrientation("landscape");
															if (editingScope === "portrait") setEditingScope("landscape");
															if (previewDestination === "viewer") setActiveBoxTarget("viewerLandscapeBox");
														},
														className: `inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold border transition-colors ${!isPreviewPortrait ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Landscape (16:9)" })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => {
															setPreviewDestination("obs");
															setActiveBoxTarget("obsBox");
														},
														className: `inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold border transition-colors ${previewDestination === "obs" ? "bg-sky-500 text-slate-950 border-sky-400" : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OBS Output" })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => {
															setPreviewDestination("viewer");
															setActiveBoxTarget(previewOrientation === "portrait" ? "viewerPortraitBox" : "viewerLandscapeBox");
														},
														className: `inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold border transition-colors ${previewDestination === "viewer" ? "bg-sky-500 text-slate-950 border-sky-400" : "bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "MaidanLive Player" })]
													})
												]
											})]
										}),
										stream.showScoreboardOnYoutube === false && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "px-4 py-2 bg-amber-500/15 border-b border-amber-500/30 text-[11px] font-medium text-amber-200",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Scoreboard on YouTube is UNCHECKED:" }),
												" ",
												"Live OBS Browser Source stays blank so YouTube video stays clean; MaidanLive Player renders this synced HTML/CSS scoreboard directly."
											]
										}),
										(previewDestination === "obs" ? !previewVisibilityDecision.obsVisible : !previewVisibilityDecision.viewerVisible) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "px-4 py-1.5 bg-slate-800/80 border-b border-slate-700/70 text-[11px] font-medium text-slate-300",
											children: enforceVisibilityInPreview ? `Live Output Gate active: ${previewDestination.toUpperCase()} (${previewOrientation}) output is currently hidden.` : `Currently hidden on ${previewDestination.toUpperCase()} (${previewOrientation}) — preview kept visible for styling (click "Always Show" to test Output Gate).`
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: isPreviewPortrait ? "py-4 bg-slate-950/90 flex justify-center" : "",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												ref: previewContainerRef,
												onClick: handleStageClickPick,
												className: `relative overflow-hidden ${stagePickActive ? "cursor-crosshair ring-2 ring-cyan-400/80" : ""} ${isPreviewPortrait ? "w-full max-w-[320px] aspect-[9/16] rounded-xl border border-slate-700" : "w-full aspect-video"} ${backdrop === "checker" ? "obs-checkerboard" : "bg-slate-950"}`,
												children: [
													backdrop === "stadium" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: !stadiumBackdropFailed ? backdrops.heroBanner : stadium_floodlight_hero_1795011087164_default,
														alt: "Simulated stadium broadcast camera",
														referrerPolicy: "no-referrer",
														onError: () => {
															if (!stadiumBackdropFailed && backdrops.heroBanner !== stadium_floodlight_hero_1795011087164_default) setStadiumBackdropFailed(true);
														},
														className: "absolute inset-0 w-full h-full object-cover brightness-75"
													}),
													backdrop === "turf" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: !turfBackdropFailed ? backdrops.emptyArena : arena_turf_empty_1795011087551_default,
														alt: "Simulated sports turf broadcast camera",
														referrerPolicy: "no-referrer",
														onError: () => {
															if (!turfBackdropFailed && backdrops.emptyArena !== arena_turf_empty_1795011087551_default) setTurfBackdropFailed(true);
														},
														className: "absolute inset-0 w-full h-full object-cover brightness-75"
													}),
													backdrop === "custom" && customBackdropUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: customBackdropUrl,
														alt: "Uploaded broadcast frame preview",
														className: "absolute inset-0 w-full h-full object-cover"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														style: {
															width: stageCanvasW,
															height: stageCanvasH,
															transform: `scale(${previewScale})`,
															transformOrigin: "top left"
														},
														className: "absolute top-0 left-0 pointer-events-none",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastBrandLogoBug, {
																config: previewOverlayConfig,
																serverLogoUrl: brandLogoUrl,
																variant: "canvas",
																zIndex: 24
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastSponsorAdBanner, {
																config: previewOverlayConfig,
																variant: "canvas",
																zIndex: 26,
																suppress: stageTimeoutDecision.isAnyTakeoverActive
															}),
															!stageTimeoutDecision.isAnyTakeoverActive && previewShouldRenderScoreboard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HotstarBroadcastOverlay, {
																stream: stageStream,
																score: stageScore,
																config: previewOverlayConfig,
																isPortrait: isPreviewPortrait,
																serverClockOffsetMs,
																activeEventItem,
																isEventExiting,
																eventPhase,
																destination: previewDestination,
																brandLogoUrl
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(JioHotstarFullScoreboard, {
																stream: stageStream,
																score: stageScore,
																config: previewOverlayConfig,
																timeoutInfo: stageTimeoutInfo,
																isPortrait: isPreviewPortrait,
																variant: "canvas",
																serverClockOffsetMs,
																zIndex: 31,
																visible: stageTimeoutDecision.showFullScoreboard
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimeoutFullscreenSponsorAd, {
																stream: stageStream,
																score: stageScore,
																config: previewOverlayConfig,
																timeoutInfo: stageTimeoutInfo,
																variant: "canvas",
																isPortrait: isPreviewPortrait,
																zIndex: 32,
																visible: stageTimeoutDecision.showFullscreenSponsorAd
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastEventAnimationLayer, {
																activeItem: activeEventItem,
																isExiting: isEventExiting,
																overlayConfig: previewOverlayConfig,
																variant: "canvas",
																isPortrait: isPreviewPortrait,
																zIndex: 42,
																stagePositionGuide: {
																	eventKey: selectedEventKey,
																	rule: normalizeEventAnimationsConfig(previewOverlayConfig.eventAnimations)[selectedEventKey],
																	active: stagePickActive
																}
															})
														]
													}),
													activeBoxDraft.enabled && !stagePickActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														style: {
															left: `${activeBoxDraft.xPct}%`,
															top: `${activeBoxDraft.yPct}%`,
															width: `${activeBoxDraft.widthPct}%`
														},
														className: "absolute z-40 pointer-events-none border-2 border-dashed border-cyan-400/90 rounded-xl bg-cyan-400/5",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: (e) => e.stopPropagation(),
															onPointerDown: (e) => {
																e.preventDefault();
																e.stopPropagation();
																boxDragRef.current = {
																	target: activeBoxTarget,
																	startClientX: e.clientX,
																	startClientY: e.clientY,
																	startXPct: activeBoxDraft.xPct,
																	startYPct: activeBoxDraft.yPct,
																	widthPct: activeBoxDraft.widthPct,
																	box: activeBoxDraft
																};
															},
															title: "Drag to move scoreboard box",
															className: "pointer-events-auto -top-6 left-1 absolute inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow cursor-grab active:cursor-grabbing",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Move, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
																"Drag",
																" ",
																GEOMETRY_BOX_TABS.find((t) => t.id === activeBoxTarget)?.label
															] })]
														})
													})
												]
											})
										})
									]
								}), floatingControlsOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FloatingOverlayScorePanel, {
									stream,
									score,
									overlayPosition: overlayConfig.position,
									overlayConfig,
									onOverlayConfigChange: setOverlayConfig,
									onScoreChange: setScore,
									onStreamChange: setStream,
									onRefresh: refetch,
									onClose: () => setFloatingControlsOpen(false),
									positioning: "fixed"
								})]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "xl:col-span-6 space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 gap-2 rounded-2xl border border-slate-700/70 bg-[#111B2B] p-2 shadow-lg sm:grid-cols-4",
									children: [
										{
											id: "scoreboard_canvas",
											label: "Scoreboard & Canvas",
											icon: Layers
										},
										{
											id: "ads_lower_thirds",
											label: "Ads & Lower-Thirds",
											icon: Megaphone
										},
										{
											id: "layout_sizes",
											label: "Layout & Sizes",
											icon: SlidersHorizontal
										},
										{
											id: "event_animations",
											label: "Event Animations",
											icon: Sparkles
										}
									].map((t) => {
										const Icon = t.icon;
										const active = studioTab === t.id;
										const hasLiveLowerThird = t.id === "ads_lower_thirds" && Boolean(effectiveOverlayConfig.lowerThirdSystem?.activeOverlay);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setStudioTab(t.id),
											className: `min-h-[44px] flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[11px] font-extrabold tracking-wide transition-all ${active ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white border-orange-400 shadow-lg shadow-orange-950/30" : "bg-[#0B1321] text-slate-300 border-slate-700/70 hover:bg-slate-800 hover:text-white hover:border-slate-500"}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "truncate",
													children: t.label
												}),
												hasLiveLowerThird && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" })
											]
										}, t.id);
									})
								}),
								studioTab === "ads_lower_thirds" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LowerThirdOverlayStudio, {
									matchId: stream.id,
									config: effectiveOverlayConfig,
									onSyncConfig: (next) => setOverlayConfig(normalizeOverlayConfig(next)),
									disabled: saving
								}),
								(studioTab === "scoreboard_canvas" || studioTab === "layout_sizes") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-700/70 bg-gradient-to-br from-[#142033] to-[#0E1726] p-4 shadow-lg shadow-black/10 sm:p-5 space-y-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 border-b border-slate-800 pb-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-display text-sm font-bold uppercase tracking-wide text-white",
													children: studioTab === "scoreboard_canvas" ? "Scoreboard Designer & Visibility" : "Layout, Geometry, Sliders & Typography"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: saving,
												onClick: () => persistOverlayPatch({
													...DEFAULT_OVERLAY_CONFIG,
													portraitConfig: null,
													landscapeConfig: null
												}, "Reset all scoreboard & orientation settings to default", "shared"),
												className: "inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-300 bg-slate-950 border border-slate-700 rounded-xl hover:bg-slate-800 whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Defaults" })]
											})]
										}),
										studioTab === "scoreboard_canvas" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-3 rounded-2xl border border-slate-700/70 bg-[#0B1423] p-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
															children: "Unified Visibility & Duplicate Control"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-[10px] font-mono text-slate-400",
															children: [
																"L:",
																" ",
																landscapeVisibilityDecision.obsVisible ? "OBS" : landscapeVisibilityDecision.viewerVisible ? "Player" : "Off",
																" ",
																"· P:",
																" ",
																portraitVisibilityDecision.obsVisible ? "OBS" : portraitVisibilityDecision.viewerVisible ? "Player" : "Off"
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-200 cursor-pointer hover:border-slate-700",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: stream.showScoreboardOnYoutube !== false,
															disabled: saving || stream.status === "ENDED",
															onChange: (e) => handleToggleScoreboardOnYoutube(e.target.checked),
															className: "w-4 h-4 mt-0.5 rounded border-slate-600 text-[#EA580C] shrink-0"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "leading-snug",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-white block",
																children: "Scoreboard on YouTube / OBS Broadcast"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] text-slate-400",
																children: stream.showScoreboardOnYoutube !== false ? "ON: Embedded via OBS into YouTube & broadcast video (MaidanLive Player auto-suppresses duplicate)." : "OFF: YouTube / OBS stays clean — MaidanLive Player displays this synced HTML/CSS scoreboard."
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-200 cursor-pointer hover:border-slate-700",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: effectiveOverlayConfig.viewerVisible !== false,
															disabled: saving,
															onChange: (e) => void persistOverlayPatch({ viewerVisible: e.target.checked }, e.target.checked ? "MaidanLive Video Player scoreboard enabled" : "MaidanLive Video Player scoreboard hidden", "shared"),
															className: "w-4 h-4 mt-0.5 rounded border-slate-600 text-[#EA580C] shrink-0"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "leading-snug",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-white block",
																children: "Scoreboard on MaidanLive Video Player"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] text-slate-400",
																children: effectiveOverlayConfig.viewerVisible !== false ? "Enabled: Shows inside MaidanLive Portrait & Landscape players when not already burned in by OBS." : "Disabled: Hidden on MaidanLive Video Player even when YouTube OBS overlay is OFF."
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-200 cursor-pointer hover:border-slate-700",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																	className: "text-white block truncate",
																	children: "Landscape Player"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[10px] text-slate-400 block truncate",
																	children: "16:9 / fullscreen player"
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: effectiveOverlayConfig.showScoreboardInLandscapePlayer !== false,
																disabled: saving,
																onChange: (e) => void persistOverlayPatch({ showScoreboardInLandscapePlayer: e.target.checked }, void 0, "shared"),
																className: "w-4 h-4 rounded border-slate-600 text-[#EA580C] shrink-0"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-200 cursor-pointer hover:border-slate-700",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																	className: "text-white block truncate",
																	children: "Portrait Player"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[10px] text-slate-400 block truncate",
																	children: "9:16 mobile vertical player"
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: effectiveOverlayConfig.showScoreboardInPortraitPlayer !== false,
																disabled: saving,
																onChange: (e) => void persistOverlayPatch({ showScoreboardInPortraitPlayer: e.target.checked }, void 0, "shared"),
																className: "w-4 h-4 rounded border-slate-600 text-[#EA580C] shrink-0"
															})]
														})]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 rounded-xl bg-slate-950 border border-cyan-500/30 space-y-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[11px] font-bold uppercase tracking-wider text-cyan-300",
															children: "Editing Scope (Independent Orientation Config)"
														}), editingScope !== "shared" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: saving,
															onClick: () => void persistOverlayPatch(editingScope === "portrait" ? { portraitConfig: null } : { landscapeConfig: null }, `Cleared custom ${editingScope} overrides (inheriting Shared Defaults)`, "shared"),
															className: "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Inherit Shared" })]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "grid grid-cols-3 gap-1.5",
														children: [
															{
																id: "shared",
																label: "Shared Defaults",
																activeDot: false
															},
															{
																id: "landscape",
																label: "Landscape 16:9",
																activeDot: landscapeCustomized
															},
															{
																id: "portrait",
																label: "Portrait 9:16",
																activeDot: portraitCustomized
															}
														].map((scopeItem) => {
															const active = editingScope === scopeItem.id;
															return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => {
																	setEditingScope(scopeItem.id);
																	if (scopeItem.id === "portrait") {
																		setPreviewOrientation("portrait");
																		setPreviewDestination("viewer");
																		setActiveBoxTarget("viewerPortraitBox");
																	} else if (scopeItem.id === "landscape") setPreviewOrientation("landscape");
																},
																className: `min-h-[36px] px-2 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${active ? "bg-cyan-500/20 border-cyan-400 text-white" : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "truncate",
																	children: scopeItem.label
																}), scopeItem.activeDot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	title: "Has custom overrides",
																	className: "w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0"
																})]
															}, scopeItem.id);
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[10px] text-slate-400",
														children: editingScope === "shared" ? "Changes below apply to OBS, Landscape, and Portrait unless overridden in an orientation tab." : `Saving layout, style, sliders, colors, borders & typography into ${editingScope === "portrait" ? "Portrait (9:16)" : "Landscape (16:9)"} only.`
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "block text-[11px] font-bold uppercase tracking-wider text-slate-400",
														children: [
															"Scoreboard Style (",
															SCOREBOARD_STYLES.length,
															" ",
															"Layouts + Custom Designer)"
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[10px] font-mono text-purple-300",
														children: scopedOverlayConfig.style || "broadcast_classic"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardStyleSelector, {
													value: scopedOverlayConfig.style || "broadcast_classic",
													disabled: saving,
													darkSurface: true,
													onChange: (style) => persistOverlayPatch({ style })
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomScoreboardDesigner, {
												config: savedScopedConfig,
												serverLogoUrl: brandLogoUrl,
												matchId: stream.id,
												sport,
												stream: stageStream,
												score: stageScore,
												disabled: saving,
												darkSurface: true,
												onDraftChange: setCustomDesignerDraft,
												onSave: (patch) => persistOverlayPatch(patch, "Saved custom scoreboard changes to live OBS & players"),
												onChange: (patch) => void persistOverlayPatch(patch),
												onApplyFullConfig: (next) => {
													setCustomDesignerDraft(null);
													setOverlayConfig(normalizeOverlayConfig(next));
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2 min-w-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-xs font-bold text-white truncate",
																children: "Live Sponsor Advertisement"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[10px] text-slate-400 truncate",
																children: "1-click live sponsor banner on OBS Browser Source & player"
															})]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: saving,
														onClick: handleToggleOneClickSponsorAd,
														className: `min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider border transition-colors shrink-0 ${effectiveOverlayConfig.sponsorAdVisible ? "bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20" : "bg-slate-900 hover:bg-slate-800 text-amber-300 border-amber-500/40"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: effectiveOverlayConfig.sponsorAdVisible ? "Sponsor Ad ON" : "Show Sponsor Ad" })]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono truncate",
														children: [
															"Staged:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-amber-300",
																children: effectiveOverlayConfig.sponsorAdName || "Default Sponsor"
															}),
															" · ",
															effectiveOverlayConfig.sponsorAdPosition || "top-right",
															" · ",
															effectiveOverlayConfig.sponsorAdDurationSeconds,
															"s"
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: matchId ? `/admin/broadcast-studio/${matchId}?tab=ads` : "/admin/sponsors",
														className: "font-bold text-[#FB923C] hover:underline whitespace-nowrap",
														children: "Configure Ads & Timing in Sponsor Studio →"
													})]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3.5 rounded-xl bg-slate-950 border border-indigo-500/35 space-y-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "flex flex-wrap items-center justify-between gap-2",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2 min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-4 h-4 text-sky-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-xs font-bold text-white truncate",
																	children: "Timeout Ad & JioHotstar Full Scoreboard"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] text-slate-400 truncate",
																	children: "Auto full-screen sponsor ad on timeout, or trigger full scoreboard anytime"
																})]
															})]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: saving,
															onClick: () => void persistOverlayPatch({
																fullScoreboardVisible: !effectiveOverlayConfig.fullScoreboardVisible,
																...effectiveOverlayConfig.fullScoreboardVisible ? {} : { timeoutFullscreenSponsorAdActive: false }
															}),
															className: `min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-colors ${effectiveOverlayConfig.fullScoreboardVisible ? "bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-400 shadow-lg shadow-sky-500/25" : "bg-slate-900 hover:bg-slate-800 text-sky-300 border-sky-500/40"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: effectiveOverlayConfig.fullScoreboardVisible ? "Full Scoreboard ON" : "Show Full Scoreboard" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: saving,
															onClick: () => void persistOverlayPatch({
																timeoutFullscreenSponsorAdActive: !effectiveOverlayConfig.timeoutFullscreenSponsorAdActive,
																...effectiveOverlayConfig.timeoutFullscreenSponsorAdActive ? {} : { fullScoreboardVisible: false }
															}),
															className: `min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-colors ${effectiveOverlayConfig.timeoutFullscreenSponsorAdActive ? "bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/25" : "bg-slate-900 hover:bg-slate-800 text-amber-300 border-amber-500/40"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: effectiveOverlayConfig.timeoutFullscreenSponsorAdActive ? "Fullscreen Ad ON" : "Show Fullscreen Ad" })]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono truncate",
															children: [
																"On Timeout:",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																	className: "text-sky-300",
																	children: effectiveOverlayConfig.timeoutDisplayMode || "fullscreen_ad"
																}),
																" · ",
																(effectiveOverlayConfig.timeoutAdLayout || "fullscreen_card").replace("_", " "),
																" ",
																"(",
																effectiveOverlayConfig.timeoutAdPosition || "center",
																")"
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: matchId ? `/admin/broadcast-studio/${matchId}?tab=ads` : "/admin/sponsors",
															className: "font-bold text-orange-300 hover:underline whitespace-nowrap",
															children: "Configure Timeout Ad Layout →"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "pt-2 border-t border-slate-800 space-y-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "text-[11px] font-bold uppercase tracking-wider text-sky-300",
																children: [
																	"Full Scoreboard Designs (",
																	FULL_SCOREBOARD_STYLES.length,
																	" Sport Layouts)"
																]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[10px] font-mono text-slate-400",
																children: effectiveOverlayConfig.fullScoreboardStyle
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FullScoreboardStyleSelector, {
															value: effectiveOverlayConfig.fullScoreboardStyle,
															matchSport: sport,
															disabled: saving,
															darkSurface: true,
															compact: true,
															onChange: (fullScoreboardStyle) => void persistOverlayPatch({ fullScoreboardStyle })
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-1.5 pt-1",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: saving || matchLock.locked,
																onClick: () => void handleTriggerTeamTimeout("A"),
																className: "flex-1 min-h-[32px] px-2.5 py-1 rounded-xl bg-orange-600/20 hover:bg-orange-600/35 disabled:opacity-50 border border-orange-500/40 text-orange-200 text-[11px] font-bold inline-flex items-center justify-center gap-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [stream.teamAName || "Team A", " Timeout"] })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: saving || matchLock.locked,
																onClick: () => void handleTriggerTeamTimeout("B"),
																className: "flex-1 min-h-[32px] px-2.5 py-1 rounded-xl bg-sky-600/20 hover:bg-sky-600/35 disabled:opacity-50 border border-sky-500/40 text-sky-200 text-[11px] font-bold inline-flex items-center justify-center gap-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [stream.teamBName || "Team B", " Timeout"] })]
															}),
															timeoutInfo.isTimeout && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																disabled: saving || matchLock.locked,
																onClick: () => void handleTriggerTeamTimeout("END"),
																className: "min-h-[32px] px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-bold",
																children: "Resume Live"
															})
														]
													})
												]
											})
										] }),
										studioTab === "layout_sizes" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-bold uppercase tracking-wider text-slate-400",
													children: "Display Mode"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-2 gap-2",
													children: OVERLAY_MODES.map((mode) => {
														const active = (scopedOverlayConfig.visible ? scopedOverlayConfig.mode : "hidden") === mode;
														return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: saving,
															onClick: () => persistOverlayPatch({
																mode,
																visible: mode !== "hidden"
															}),
															className: `min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors ${active ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800"}`,
															children: MODE_LABELS[mode]
														}, mode);
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-bold uppercase tracking-wider text-slate-400",
													children: "Screen Position (1920x1080 Safe Margin)"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-3 gap-2",
													children: OVERLAY_POSITIONS.map((pos) => {
														const active = scopedOverlayConfig.position === pos;
														return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: saving,
															onClick: () => persistOverlayPatch({ position: pos }),
															className: `min-h-[38px] px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border transition-colors ${active ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800"}`,
															children: POSITION_LABELS[pos]
														}, pos);
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-[11px] font-bold uppercase tracking-wider text-slate-400",
														children: "Graphic Scale Preset"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-[10px] font-mono text-slate-400",
														children: [
															"Width ",
															previewMetrics.barWidthPct,
															"% · Scale",
															" ",
															Math.round(previewMetrics.overallScale * 100),
															"%"
														]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-3 gap-2",
													children: OVERLAY_SCALES.map((sc) => {
														const active = scopedOverlayConfig.scale === sc;
														return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: saving,
															onClick: () => persistOverlayPatch({ scale: sc }),
															className: `min-h-[38px] px-2 py-1.5 text-xs font-semibold rounded-xl border transition-colors ${active ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800"}`,
															children: SCALE_LABELS[sc]
														}, sc);
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-3 pt-3 border-t border-slate-800",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5 text-cyan-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
																children: "Scoreboard Geometry & Position (OBS vs Viewer)"
															})]
														}), boxDraft[activeBoxTarget] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[10px] font-mono text-amber-300",
															children: "Unsaved draft"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "grid grid-cols-3 gap-1.5",
														children: GEOMETRY_BOX_TABS.map((tab) => {
															const active = activeBoxTarget === tab.id;
															const tabCfg = effectiveOverlayConfig[tab.id];
															return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => {
																	setActiveBoxTarget(tab.id);
																	if (tab.id === "obsBox") setPreviewDestination("obs");
																	else if (tab.id === "viewerPortraitBox") {
																		setPreviewDestination("viewer");
																		setPreviewOrientation("portrait");
																	} else if (tab.id === "viewerLandscapeBox") {
																		setPreviewDestination("viewer");
																		setPreviewOrientation("landscape");
																	}
																},
																className: `min-h-[40px] px-2 py-1.5 rounded-xl border text-left transition-colors ${active ? "bg-cyan-500/15 border-cyan-400 text-white" : "bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between gap-1",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-[11px] font-bold truncate",
																		children: tab.label
																	}), tabCfg?.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" })]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[9px] text-slate-400 block truncate",
																	children: tab.hint
																})]
															}, tab.id);
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "flex items-center justify-between gap-2 text-xs text-slate-100 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																	className: "block",
																	children: "Enable Custom Box"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "text-[10px] text-slate-400",
																	children: [
																		"Overrides preset margins for",
																		" ",
																		GEOMETRY_BOX_TABS.find((t) => t.id === activeBoxTarget)?.label,
																		" ",
																		"only."
																	]
																})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "checkbox",
																	checked: activeBoxDraft.enabled,
																	onChange: (e) => updateActiveBoxDraft({ enabled: e.target.checked }),
																	className: "w-4 h-4 rounded border-slate-600 text-cyan-500 shrink-0"
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
																children: [
																	{
																		key: "xPct",
																		label: "X %",
																		bounds: SCOREBOARD_BOX_BOUNDS.xPct,
																		unit: "%"
																	},
																	{
																		key: "yPct",
																		label: "Y %",
																		bounds: SCOREBOARD_BOX_BOUNDS.yPct,
																		unit: "%"
																	},
																	{
																		key: "widthPct",
																		label: "Width %",
																		bounds: SCOREBOARD_BOX_BOUNDS.widthPct,
																		unit: "%"
																	},
																	{
																		key: "heightPx",
																		label: "Height px (0 = Auto)",
																		bounds: SCOREBOARD_BOX_BOUNDS.heightPx,
																		unit: "px"
																	},
																	{
																		key: "scale",
																		label: "Scale",
																		bounds: SCOREBOARD_BOX_BOUNDS.scale,
																		unit: "x"
																	}
																].map((field) => {
																	const val = activeBoxDraft[field.key];
																	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: `p-2 rounded border border-slate-800/90 bg-slate-900/70 space-y-1.5 ${field.key === "scale" ? "sm:col-span-2" : ""}`,
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex items-center justify-between gap-2",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "text-[11px] font-semibold text-slate-200",
																				children: field.label
																			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																				className: "flex items-center gap-1",
																				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
																					min: field.bounds.min,
																					max: field.bounds.max,
																					step: field.bounds.step,
																					value: val,
																					fallbackValue: 0,
																					onNumberChange: (next) => updateActiveBoxDraft({ [field.key]: next }),
																					placeholder: "0",
																					"aria-label": `${activeBoxTarget} ${field.label} number`,
																					className: "w-16 px-1.5 py-0.5 text-right font-mono text-[11px] bg-slate-950 border border-slate-700 rounded text-cyan-300"
																				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																					className: "text-[10px] font-mono text-slate-400",
																					children: field.unit
																				})]
																			})]
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																			type: "range",
																			min: field.bounds.min,
																			max: field.bounds.max,
																			step: field.bounds.step,
																			value: val,
																			onChange: (e) => updateActiveBoxDraft({ [field.key]: Number(e.target.value) }),
																			"aria-label": `${activeBoxTarget} ${field.label}`,
																			className: "w-full h-1.5 bg-slate-800 rounded-xl appearance-none cursor-pointer accent-cyan-400"
																		})]
																	}, field.key);
																})
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex flex-wrap items-center justify-between gap-2 pt-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	disabled: saving,
																	onClick: () => {
																		const def = getDefaultBoxForTarget(activeBoxTarget);
																		setBoxDraft((prevDraft) => {
																			const updated = { ...prevDraft };
																			delete updated[activeBoxTarget];
																			return updated;
																		});
																		persistOverlayPatch({ [activeBoxTarget]: def }, `Reset ${GEOMETRY_BOX_TABS.find((t) => t.id === activeBoxTarget)?.label} geometry box to default`);
																	},
																	className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-700 rounded-xl hover:bg-slate-800",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Target Default" })]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	disabled: saving,
																	onClick: () => persistOverlayPatch({ [activeBoxTarget]: activeBoxDraft }, `Saved ${GEOMETRY_BOX_TABS.find((t) => t.id === activeBoxTarget)?.label} box geometry`),
																	className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save Box Settings" })]
																})]
															})
														]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2.5 pt-2 border-t border-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
															children: "Size & Element Sliders"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: saving,
														onClick: handleResetSliders,
														className: "inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-slate-300 bg-slate-950 border border-slate-700 rounded hover:bg-slate-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Sliders" })]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "max-h-[340px] overflow-y-auto pr-1.5 space-y-3",
													children: SLIDER_FIELDS.map((field) => {
														const bounds = OVERLAY_SLIDER_BOUNDS[field.key];
														const currentVal = scopedOverlayConfig[field.key];
														const pct = Math.round(currentVal * 100);
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-2.5 rounded-xl bg-slate-950 border border-slate-800/90 space-y-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-xs font-semibold text-slate-100 block truncate",
																		children: field.label
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "text-[10px] text-slate-400 block truncate",
																		children: field.hint
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-xs font-bold text-[#FB923C] bg-[#EA580C]/15 border border-[#EA580C]/30 px-2 py-0.5 rounded shrink-0",
																	children: [pct, "%"]
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "range",
																min: bounds.min,
																max: bounds.max,
																step: bounds.step,
																value: currentVal,
																"aria-label": field.label,
																onChange: (e) => handleSliderChange(field.key, Number(e.target.value)),
																className: "w-full h-1.5 bg-slate-800 rounded-xl appearance-none cursor-pointer accent-[#EA580C]"
															})]
														}, field.key);
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-3 pt-3 border-t border-slate-800",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
															children: "Margins, Surface, Borders & Typography"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: saving,
															onClick: () => void persistOverlayPatch({
																marginX: OVERLAY_LAYOUT_STYLE_BOUNDS.marginX.defaultVal,
																marginY: OVERLAY_LAYOUT_STYLE_BOUNDS.marginY.defaultVal,
																paddingX: OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX.defaultVal,
																paddingY: OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY.defaultVal,
																backgroundColor: "",
																backgroundOpacity: OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.defaultVal,
																borderColor: "",
																borderWidth: OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth.defaultVal,
																borderRadius: OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius.defaultVal,
																textColor: "",
																fontFamily: "display",
																fontWeight: "extrabold"
															}),
															className: "inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-slate-300 bg-slate-950 border border-slate-700 rounded hover:bg-slate-800",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Surface" })]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
														children: [[
															{
																key: "marginX",
																label: "Margin X",
																bounds: OVERLAY_LAYOUT_STYLE_BOUNDS.marginX,
																unit: "px"
															},
															{
																key: "marginY",
																label: "Margin Y",
																bounds: OVERLAY_LAYOUT_STYLE_BOUNDS.marginY,
																unit: "px"
															},
															{
																key: "paddingX",
																label: "Pad X",
																bounds: OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX,
																unit: "px"
															},
															{
																key: "paddingY",
																label: "Pad Y",
																bounds: OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY,
																unit: "px"
															},
															{
																key: "borderWidth",
																label: "Border",
																bounds: OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth,
																unit: "px"
															},
															{
																key: "borderRadius",
																label: "Radius",
																bounds: OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius,
																unit: "px"
															}
														].map((item) => {
															const val = Number(scopedOverlayConfig[item.key] ?? item.bounds.defaultVal);
															return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between text-[10px]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-semibold text-slate-300",
																		children: item.label
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "font-mono text-[#FB923C]",
																		children: [val, item.unit]
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "range",
																	min: item.bounds.min,
																	max: item.bounds.max,
																	step: item.bounds.step,
																	value: val,
																	onChange: (e) => void persistOverlayPatch({ [item.key]: Number(e.target.value) }),
																	"aria-label": item.label,
																	className: "w-full h-1.5 bg-slate-800 rounded-xl appearance-none cursor-pointer accent-[#EA580C]"
																})]
															}, item.key);
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-1 col-span-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between text-[10px]",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-semibold text-slate-300",
																	children: "Background Opacity"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[#FB923C]",
																	children: [Math.round((scopedOverlayConfig.backgroundOpacity ?? .94) * 100), "%"]
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "range",
																min: OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.min,
																max: OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.max,
																step: OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.step,
																value: scopedOverlayConfig.backgroundOpacity ?? .94,
																onChange: (e) => void persistOverlayPatch({ backgroundOpacity: Number(e.target.value) }),
																"aria-label": "Background Opacity",
																className: "w-full h-1.5 bg-slate-800 rounded-xl appearance-none cursor-pointer accent-[#EA580C]"
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between text-[10px]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-semibold text-slate-300",
																		children: "Surface Bg"
																	}), scopedOverlayConfig.backgroundColor && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => void persistOverlayPatch({ backgroundColor: "" }),
																		className: "text-[9px] text-slate-400 hover:text-white underline",
																		children: "Theme"
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-2",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																		type: "color",
																		value: scopedOverlayConfig.backgroundColor || "#090D1A",
																		onChange: (e) => void persistOverlayPatch({ backgroundColor: e.target.value }),
																		"aria-label": "Surface background color",
																		className: "w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-mono text-[10px] text-slate-300 truncate",
																		children: scopedOverlayConfig.backgroundColor || "Theme Default"
																	})]
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between text-[10px]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-semibold text-slate-300",
																		children: "Border Color"
																	}), scopedOverlayConfig.borderColor && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => void persistOverlayPatch({ borderColor: "" }),
																		className: "text-[9px] text-slate-400 hover:text-white underline",
																		children: "Theme"
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-2",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																		type: "color",
																		value: scopedOverlayConfig.borderColor || "#334155",
																		onChange: (e) => void persistOverlayPatch({ borderColor: e.target.value }),
																		"aria-label": "Border color",
																		className: "w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-mono text-[10px] text-slate-300 truncate",
																		children: scopedOverlayConfig.borderColor || "Theme Default"
																	})]
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-1",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between text-[10px]",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-semibold text-slate-300",
																		children: "Text Color"
																	}), scopedOverlayConfig.textColor && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => void persistOverlayPatch({ textColor: "" }),
																		className: "text-[9px] text-slate-400 hover:text-white underline",
																		children: "Theme"
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-2",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																		type: "color",
																		value: scopedOverlayConfig.textColor || "#FFFFFF",
																		onChange: (e) => void persistOverlayPatch({ textColor: e.target.value }),
																		"aria-label": "Text color",
																		className: "w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "font-mono text-[10px] text-slate-300 truncate",
																		children: scopedOverlayConfig.textColor || "Theme Default"
																	})]
																})]
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "block text-[10px] font-bold uppercase tracking-wider text-slate-400",
																children: "Font Family"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "grid grid-cols-3 gap-1",
																children: CUSTOM_FONT_FAMILIES.map((ff) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: saving,
																	onClick: () => void persistOverlayPatch({ fontFamily: ff }),
																	className: `py-1.5 rounded text-[11px] font-semibold border transition-colors ${(scopedOverlayConfig.fontFamily || "display") === ff ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800"}`,
																	children: ff === "display" ? "Display" : ff === "sans" ? "Sans" : "Mono"
																}, ff))
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "block text-[10px] font-bold uppercase tracking-wider text-slate-400",
																children: "Font Weight"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "grid grid-cols-3 gap-1",
																children: CUSTOM_FONT_WEIGHTS.map((fw) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: saving,
																	onClick: () => void persistOverlayPatch({ fontWeight: fw }),
																	className: `py-1.5 rounded text-[11px] font-semibold border transition-colors ${(scopedOverlayConfig.fontWeight || "extrabold") === fw ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800"}`,
																	children: fw === "bold" ? "Bold" : fw === "extrabold" ? "Extra" : "Black"
																}, fw))
															})]
														})]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-bold uppercase tracking-wider text-slate-400",
													children: "Broadcast Color Theme"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
													children: OVERLAY_THEMES.map((themeKey) => {
														const t = OBS_THEME_MAP[themeKey];
														const active = scopedOverlayConfig.theme === themeKey;
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: saving,
															onClick: () => persistOverlayPatch({ theme: themeKey }),
															className: `min-h-[42px] px-3 py-2 rounded-xl border flex items-center gap-2.5 text-left text-xs font-semibold transition-colors ${active ? "border-[#EA580C] bg-[#EA580C]/15 text-white" : "border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																style: { background: t.brandBg },
																className: "w-4 h-4 rounded shrink-0 border border-white/25"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "truncate",
																children: t.label
															})]
														}, themeKey);
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 truncate",
													children: [stream.teamAName || "Team A", " Accent"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "color",
														value: scopedOverlayConfig.teamAColor,
														onChange: (e) => persistOverlayPatch({ teamAColor: e.target.value }),
														className: "w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-xs text-slate-200",
														children: scopedOverlayConfig.teamAColor
													})]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 truncate",
													children: [stream.teamBName || "Team B", " Accent"]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "color",
														value: scopedOverlayConfig.teamBColor,
														onChange: (e) => persistOverlayPatch({ teamBColor: e.target.value }),
														className: "w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-xs text-slate-200",
														children: scopedOverlayConfig.teamBColor
													})]
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2.5 pt-2 border-t border-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
														children: "Overlay Elements"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
													children: TOGGLE_FIELDS.map((item) => {
														const checked = scopedOverlayConfig[item.key];
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800/90 text-xs text-slate-200 cursor-pointer hover:border-slate-700",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-medium truncate",
																children: item.label
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked,
																disabled: saving,
																onChange: (e) => persistOverlayPatch({ [item.key]: e.target.checked }),
																className: "w-4 h-4 rounded border-slate-600 text-[#EA580C] shrink-0"
															})]
														}, item.key);
													})
												})]
											})
										] })
									]
								}),
								studioTab === "event_animations" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventAnimationStudioPanel, {
									streamId: stream.id,
									sportType: sport,
									teamAName: stream.teamAName,
									teamBName: stream.teamBName,
									teamColorOverride: effectiveOverlayConfig.teamAColor,
									eventAnimations: normalizeEventAnimationsConfig(effectiveOverlayConfig.eventAnimations),
									eventAnimationDisplayMode: effectiveOverlayConfig.eventAnimationDisplayMode,
									onChangeEventAnimationDisplayMode: async (nextMode) => {
										await persistOverlayPatch({ eventAnimationDisplayMode: nextMode }, `User Panel & Broadcast events set to: ${nextMode === "scoreboard_takeover" ? "Inside Scoreboard Area (Sony / JioHotstar)" : nextMode === "floating_overlay" ? "Floating Screen Overlay" : "Both (Scoreboard Area + Floating Overlay)"}`);
									},
									hasUnsavedChanges: eventAnimationsDraft !== null,
									saving,
									selectedEventKey,
									onSelectEventKey: setSelectedEventKey,
									stagePickActive,
									onToggleStagePick: setStagePickActive,
									pinPreview,
									onTogglePinPreview: setPinPreview,
									onLocalConfigChange: (nextMap) => {
										setEventAnimationsDraft(normalizeEventAnimationsConfig(nextMap));
									},
									onDiscardUnsaved: () => {
										setEventAnimationsDraft(null);
										setSaveNotice("Discarded unsaved event animation edits.");
										window.setTimeout(() => setSaveNotice(null), 2200);
									},
									onSaveEventAnimations: async (nextMap, notice) => {
										await persistOverlayPatch({ eventAnimations: nextMap }, notice);
									},
									onPreviewOnStage: (payload, nextMap, options) => {
										if (nextMap) setEventAnimationsDraft(normalizeEventAnimationsConfig(nextMap));
										triggerLocalPreview(payload, true, {
											sticky: options?.sticky ?? pinPreview,
											replayEntry: options?.replayEntry ?? true,
											durationMsOverride: options?.durationMsOverride
										});
									},
									onTriggerLiveBroadcast: async (payload) => {
										setActionError(null);
										try {
											await liveStreamService.triggerEventAnimation(stream.id, payload);
											setSaveNotice(`Triggered live "${BROADCAST_EVENT_META[payload.eventKey].label}" animation on OBS & viewer players!`);
											window.setTimeout(() => setSaveNotice(null), 2600);
										} catch (err) {
											setActionError(extractApiError(err, "Failed to trigger live event animation."));
										}
									}
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-700/70 bg-gradient-to-br from-[#142033] to-[#0E1726] p-4 shadow-lg shadow-black/10 sm:p-5 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-sm font-bold uppercase tracking-wide text-white",
										children: "OBS Browser Source URLs"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: `${primaryObsPath}?controls=1`,
									target: "_blank",
									rel: "noopener noreferrer",
									className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-xl hover:bg-orange-600 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Overlay Preview in New Tab" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1",
									children: "Primary OBS Overlay URL (Synced Live Settings)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										readOnly: true,
										value: primaryObsUrl,
										onFocus: (e) => e.currentTarget.select(),
										className: "flex-1 min-h-[40px] px-3 py-1.5 text-xs font-mono bg-slate-950 border border-slate-700 rounded-xl text-slate-100"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => copyUrl("primary", primaryObsUrl),
										className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 rounded-xl whitespace-nowrap shrink-0",
										children: copiedKey === "primary" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copied!" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy URL" })] })
									})]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1",
									children: "Compact Corner URL (Optional Override)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										readOnly: true,
										value: compactObsUrl,
										onFocus: (e) => e.currentTarget.select(),
										className: "flex-1 min-h-[38px] px-3 py-1.5 text-xs font-mono bg-slate-950 border border-slate-800 rounded-xl text-slate-300"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => copyUrl("compact", compactObsUrl),
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl whitespace-nowrap shrink-0",
										children: copiedKey === "compact" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copied!" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })] })
									})]
								})] })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-700/70 bg-gradient-to-br from-[#142033] to-[#0E1726] p-4 shadow-lg shadow-black/10 sm:p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleQuestionMark, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-sm font-bold uppercase tracking-wide text-white",
										children: "HOW TO ADD THIS SCOREBOARD TO OBS"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: "https://obsproject.com/",
									target: "_blank",
									rel: "noopener noreferrer",
									className: "text-xs font-semibold text-orange-400 hover:text-orange-300 inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "obsproject.com" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
								className: "space-y-2 text-xs text-slate-300 list-decimal list-inside",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Open ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "OBS Studio"
										}),
										" ",
										"(available at",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-orange-300",
											children: "obsproject.com"
										}),
										") and select your live match scene."
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"In the ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "Sources"
										}),
										" dock, click ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "+"
										}),
										" and choose",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "Browser"
										}),
										"."
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Paste the",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "Primary OBS Overlay URL"
										}),
										" ",
										"above into the URL field."
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Set ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "Width: 1920"
										}),
										" and",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "Height: 1080"
										}),
										" ",
										"(matches standard 16:9 canvas; background outside the score bar stays 100% transparent)."
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										"Keep this Browser Source",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-white",
											children: "above"
										}),
										" your camera/video feed. Score changes, chases, and show/hide toggles sync live via Socket.IO without refreshing OBS."
									] })
								]
							})]
						})]
					})
				] })
			]
		})]
	});
}
export { BroadcastOverlayConfigPage };
