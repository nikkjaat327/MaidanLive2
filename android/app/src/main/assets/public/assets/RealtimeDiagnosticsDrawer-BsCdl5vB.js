import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { It as offlineScoreService, Jt as HotstarBroadcastOverlay, Rt as resolveMatchTimeoutState, Tr as scoreboardService, an as deriveShortTeamName, d as Modal, rn as STANDARD_MATCH_STATUSES, zn as normalizeOverlayConfig } from "./index-qbwMYAnc.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, E as Tv, En as ListFilter, Hi as ArrowLeftRight, In as Keyboard, Mt as Play, Qi as Activity, Sr as EyeOff, Wr as Clock, bn as Lock, bt as RotateCcw, h as Users, j as Trash2, o as Wifi, pn as Maximize2, r as Zap, s as WifiOff, st as ShieldAlert, w as Undo2, wt as RefreshCw, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { c as completeScoreTraceApi, f as setDeepTracingEnabled, m as useRealtimeDiagnostics, p as startScoreTrace, s as clearDiagTraces, t as getSocketClient, u as measureSocketRtt } from "./socketClient-DkPELn5k.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { g as normalizeCricketDetails, h as isCricketScoringLocked, i as computeCricketChaseState, n as applyCricketAction } from "./cricketScoring-C4pU0HTA.js";
import { a as applyKabaddiAction, f as normalizeKabaddiDetails, n as applyFootballAction, o as applyKabaddiEngineAction, r as createInitialFootballDetails } from "./KabaddiAnimations-BRNSeMJ_.js";
import { c as normalizeVolleyballDetails, n as applyVolleyballAction, s as isVolleyballScoringLocked } from "./volleyballScoring-CIjS47Ym.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { i as mergeMatchRoster, t as formatUnifiedPlayerLabel } from "./sportPositions-DW12TgEn.js";
import { t as isMatchCompletedLocked } from "./matchCompletionLock-DZJ9rMiT.js";
// src/components/scoreboard/PlayerPickerField.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PlayerPickerField({ value, onChange, players, placeholder = "Type player name (optional)", emptyOptionLabel = "-- Select player (Optional) --", ariaLabel, themeVariant = "light", compact = false, disabled = false }) {
	const normalizedVal = value.trim().toLowerCase();
	const matchedPlayer = players.find((p) => p.name.trim().toLowerCase() === normalizedVal) || null;
	const hasCustomValue = Boolean(value.trim()) && !matchedPlayer;
	const [manualMode, setManualMode] = (0, import_react.useState)(players.length === 0 || hasCustomValue);
	(0, import_react.useEffect)(() => {
		if (players.length === 0) setManualMode(true);
		else if (!value.trim()) setManualMode(false);
		else if (matchedPlayer) setManualMode(false);
	}, [
		players.length,
		matchedPlayer,
		value
	]);
	const isDark = themeVariant === "dark";
	const heightCls = compact ? "min-h-[36px] text-xs" : "min-h-[40px] text-sm";
	const inputCls = isDark ? "bg-slate-950 border-slate-700 text-slate-100 placeholder-slate-500" : "bg-white border-slate-300 text-slate-900 placeholder-slate-400";
	const toggleBtnCls = isDark ? "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700";
	if (players.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		type: "text",
		value,
		disabled,
		"aria-label": ariaLabel,
		onChange: (e) => onChange(e.target.value, null),
		placeholder,
		className: `w-full ${heightCls} px-3 py-1.5 border rounded-lg ${inputCls}`
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center gap-1.5",
		children: [!manualMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
			value: matchedPlayer ? matchedPlayer.name : "",
			disabled,
			"aria-label": ariaLabel,
			onChange: (e) => {
				const picked = e.target.value;
				if (picked === "__CUSTOM__") {
					setManualMode(true);
					return;
				}
				onChange(picked, players.find((p) => p.name.trim().toLowerCase() === picked.trim().toLowerCase()) || null);
			},
			className: `flex-1 min-w-0 ${heightCls} px-2.5 py-1.5 border rounded-lg ${inputCls}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "",
					children: emptyOptionLabel
				}),
				players.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: p.name,
					children: formatUnifiedPlayerLabel(p)
				}, p.id)),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "__CUSTOM__",
					children: "+ Type custom name..."
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "text",
			value,
			disabled,
			"aria-label": ariaLabel,
			onChange: (e) => {
				const next = e.target.value;
				onChange(next, players.find((p) => p.name.trim().toLowerCase() === next.trim().toLowerCase()) || null);
			},
			placeholder,
			className: `flex-1 min-w-0 ${heightCls} px-2.5 py-1.5 border rounded-lg ${inputCls}`
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			disabled,
			onClick: () => setManualMode((v) => !v),
			title: manualMode ? "Switch to roster dropdown" : "Type a custom player name",
			"aria-label": manualMode ? "Switch to roster dropdown" : "Type a custom player name",
			className: `${compact ? "min-h-[36px] px-2" : "min-h-[40px] px-2.5"} inline-flex items-center justify-center rounded-lg border shrink-0 transition-colors disabled:opacity-40 ${toggleBtnCls}`,
			children: manualMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListFilter, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "w-3.5 h-3.5" })
		})]
	});
}
// src/utils/optimisticScore.ts
function makeClientEventId(prefix = "evt") {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
	return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
function applyOptimisticPatch(currentScore, patch) {
	if (!currentScore) return null;
	return {
		...currentScore,
		teamAScore: patch.teamAScore !== void 0 ? patch.teamAScore : currentScore.teamAScore,
		teamBScore: patch.teamBScore !== void 0 ? patch.teamBScore : currentScore.teamBScore,
		sportSpecificDetails: patch.sportSpecificDetails !== void 0 ? patch.sportSpecificDetails : currentScore.sportSpecificDetails,
		matchStatus: patch.matchStatus !== void 0 ? patch.matchStatus : currentScore.matchStatus,
		sportType: patch.sportType ?? currentScore.sportType,
		tossWinner: patch.tossWinner !== void 0 ? patch.tossWinner : currentScore.tossWinner,
		tossDecision: patch.tossDecision !== void 0 ? patch.tossDecision : currentScore.tossDecision,
		lastUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
}
function applyOptimisticStructuredEvent(currentScore, sportType, action) {
	if (!currentScore || !action || typeof action !== "object") return currentScore;
	const nowIso = (/* @__PURE__ */ new Date()).toISOString();
	try {
		if (sportType === "Cricket") {
			const applied = applyCricketAction(currentScore.sportSpecificDetails || {}, action);
			const nextStatus = applied.autoCompletedMatch ? "Completed" : applied.autoCompletedInnings1 ? "Innings Break" : currentScore.matchStatus === "Upcoming" ? "Live" : currentScore.matchStatus;
			return {
				...currentScore,
				sportType: "Cricket",
				teamAScore: applied.teamAScore,
				teamBScore: applied.teamBScore,
				matchStatus: nextStatus,
				sportSpecificDetails: applied.details,
				lastUpdatedAt: nowIso
			};
		}
		if (sportType === "Volleyball") {
			const applied = applyVolleyballAction(currentScore.sportSpecificDetails, currentScore.teamAScore, currentScore.teamBScore, action);
			if (applied.blockedReason) return currentScore;
			return {
				...currentScore,
				sportType: "Volleyball",
				teamAScore: applied.teamAScore,
				teamBScore: applied.teamBScore,
				matchStatus: applied.autoCompletedMatch ? "Completed" : currentScore.matchStatus === "Upcoming" ? "Live" : currentScore.matchStatus,
				sportSpecificDetails: applied.details,
				lastUpdatedAt: nowIso
			};
		}
		if (sportType === "Football") {
			const baseDetails = {
				...createInitialFootballDetails(),
				...currentScore.sportSpecificDetails || {}
			};
			const applied = applyFootballAction(baseDetails, currentScore.teamAScore, currentScore.teamBScore, action);
			return {
				...currentScore,
				sportType: "Football",
				teamAScore: applied.teamAScore,
				teamBScore: applied.teamBScore,
				matchStatus: currentScore.matchStatus === "Upcoming" ? "Live" : currentScore.matchStatus,
				sportSpecificDetails: applied.details,
				lastUpdatedAt: nowIso
			};
		}
		if (sportType === "Kabaddi") {
			const applied = applyKabaddiAction(normalizeKabaddiDetails(currentScore.sportSpecificDetails), currentScore.teamAScore, currentScore.teamBScore, action);
			return {
				...currentScore,
				sportType: "Kabaddi",
				teamAScore: applied.teamAScore,
				teamBScore: applied.teamBScore,
				matchStatus: currentScore.matchStatus === "Upcoming" ? "Live" : currentScore.matchStatus,
				sportSpecificDetails: applied.details,
				lastUpdatedAt: nowIso
			};
		}
	} catch {
		return currentScore;
	}
	return currentScore;
}
function applyOptimisticKabaddiEngineEvent(currentScore, action) {
	if (!currentScore) return null;
	try {
		const norm = normalizeKabaddiDetails(currentScore.sportSpecificDetails);
		const applied = applyKabaddiEngineAction(norm, currentScore.teamAScore, currentScore.teamBScore, action, Date.now());
		return {
			...currentScore,
			sportType: "Kabaddi",
			teamAScore: applied.teamAScore,
			teamBScore: applied.teamBScore,
			matchStatus: currentScore.matchStatus === "Upcoming" ? "Live" : currentScore.matchStatus,
			sportSpecificDetails: applied.details,
			lastUpdatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
	} catch {
		return currentScore;
	}
}
// src/utils/scoreMutationQueue.ts
var streamQueues = /* @__PURE__ */ new Map();
var streamPendingCounts = /* @__PURE__ */ new Map();
var listeners = /* @__PURE__ */ new Map();
function notify(streamId) {
	const count = streamPendingCounts.get(streamId) || 0;
	const set = listeners.get(streamId);
	if (!set) return;
	for (const cb of set) try {
		cb(count);
	} catch {}
}
function getPendingScoreCount(streamId) {
	if (!streamId) return 0;
	return streamPendingCounts.get(streamId) || 0;
}
function subscribePendingScoreCount(streamId, cb) {
	let set = listeners.get(streamId);
	if (!set) {
		set = /* @__PURE__ */ new Set();
		listeners.set(streamId, set);
	}
	set.add(cb);
	cb(streamPendingCounts.get(streamId) || 0);
	return () => {
		set?.delete(cb);
		if (set && set.size === 0) listeners.delete(streamId);
	};
}
/**
* Executes score mutations sequentially per stream in strict FIFO order
* so rapid multi-tap scoring (1, 4, 6, points) never races or drops events,
* without blocking UI buttons while network requests complete.
*/
function enqueueScoreMutation(streamId, task) {
	const key = streamId || "__default__";
	const prev = streamQueues.get(key) || Promise.resolve();
	streamPendingCounts.set(key, (streamPendingCounts.get(key) || 0) + 1);
	notify(key);
	const nextPromise = prev.catch(() => void 0).then(() => task());
	const cleanup = nextPromise.finally(() => {
		const remaining = Math.max(0, (streamPendingCounts.get(key) || 1) - 1);
		if (remaining === 0) streamPendingCounts.delete(key);
		else streamPendingCounts.set(key, remaining);
		if (streamQueues.get(key) === cleanup) streamQueues.delete(key);
		notify(key);
	});
	streamQueues.set(key, cleanup);
	return nextPromise;
}
// src/components/obs/QuickLiveScoreControls.tsx
var WICKET_TYPES = [
	"CAUGHT",
	"BOWLED",
	"LBW",
	"RUN_OUT",
	"STUMPED",
	"HIT_WICKET",
	"RETIRED_OUT"
];
function QuickLiveScoreControls({ stream, score, history, players: propPlayers, onScoreChange, onStreamChange, onRefresh, themeVariant = "dark" }) {
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [reopeningMatch, setReopeningMatch] = (0, import_react.useState)(false);
	const [pendingOps, setPendingOps] = (0, import_react.useState)(0);
	const [isOnline, setIsOnline] = (0, import_react.useState)(() => typeof navigator !== "undefined" ? navigator.onLine : true);
	const [scorerMode, setScorerMode] = (0, import_react.useState)(() => {
		try {
			return window.localStorage.getItem("maidanlive_scorer_mode") === "simple" ? "simple" : "pro";
		} catch {
			return "pro";
		}
	});
	const [showHotkeys, setShowHotkeys] = (0, import_react.useState)(false);
	const [showLivePreview, setShowLivePreview] = (0, import_react.useState)(false);
	const [confirmAdArmed, setConfirmAdArmed] = (0, import_react.useState)(false);
	const confirmAdTimerRef = (0, import_react.useRef)(null);
	const [recentActions, setRecentActions] = (0, import_react.useState)([]);
	const scoreRef = (0, import_react.useRef)(score);
	const confirmedScoreRef = (0, import_react.useRef)(score);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [fetchedPlayers, setFetchedPlayers] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		const onOnline = () => setIsOnline(true);
		const onOffline = () => setIsOnline(false);
		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
			if (confirmAdTimerRef.current !== null) window.clearTimeout(confirmAdTimerRef.current);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		return subscribePendingScoreCount(stream.id, setPendingOps);
	}, [stream.id]);
	(0, import_react.useEffect)(() => {
		if (getPendingScoreCount(stream.id) === 0) {
			scoreRef.current = score;
			confirmedScoreRef.current = score;
		}
	}, [score, stream.id]);
	(0, import_react.useEffect)(() => {
		if (propPlayers || !stream.teamAId && !stream.teamBId) return;
		let cancelled = false;
		Promise.all([stream.teamAId ? entityService.listPlayers({ teamId: stream.teamAId }) : Promise.resolve([]), stream.teamBId ? entityService.listPlayers({ teamId: stream.teamBId }) : Promise.resolve([])]).then(([a, b]) => {
			if (!cancelled) setFetchedPlayers([...a, ...b]);
		}).catch(() => {});
		return () => {
			cancelled = true;
		};
	}, [
		propPlayers,
		stream.teamAId,
		stream.teamBId
	]);
	const terminalBusy = busy || pendingOps > 0;
	const [wicketModalOpen, setWicketModalOpen] = (0, import_react.useState)(false);
	const [wicketType, setWicketType] = (0, import_react.useState)("CAUGHT");
	const [newBatsman, setNewBatsman] = (0, import_react.useState)("");
	const [secondInningsOpen, setSecondInningsOpen] = (0, import_react.useState)(false);
	const [secondBatter1, setSecondBatter1] = (0, import_react.useState)("");
	const [secondBatter2, setSecondBatter2] = (0, import_react.useState)("");
	const [secondBowler, setSecondBowler] = (0, import_react.useState)("");
	const [subModalOpen, setSubModalOpen] = (0, import_react.useState)(false);
	const [subRole, setSubRole] = (0, import_react.useState)("STRIKER");
	const [subOut, setSubOut] = (0, import_react.useState)("");
	const [subIn, setSubIn] = (0, import_react.useState)("");
	const [subReason, setSubReason] = (0, import_react.useState)("");
	const [quickStriker, setQuickStriker] = (0, import_react.useState)("");
	const [quickNonStriker, setQuickNonStriker] = (0, import_react.useState)("");
	const [quickBowler, setQuickBowler] = (0, import_react.useState)("");
	const [quickPlayerA, setQuickPlayerA] = (0, import_react.useState)("");
	const [quickPlayerB, setQuickPlayerB] = (0, import_react.useState)("");
	const sport = score?.sportType || stream.gameName || "Other";
	const nameA = stream.teamAName || "Team A";
	const nameB = stream.teamBName || "Team B";
	const shortA = deriveShortTeamName(nameA, "TMA");
	const shortB = deriveShortTeamName(nameB, "TMB");
	const cricketDetails = (0, import_react.useMemo)(() => normalizeCricketDetails(score?.sportSpecificDetails || {}), [score?.sportSpecificDetails]);
	(0, import_react.useEffect)(() => {
		setQuickStriker(cricketDetails.batsman1 || "");
		setQuickNonStriker(cricketDetails.batsman2 || "");
		setQuickBowler(cricketDetails.bowler || "");
	}, [
		cricketDetails.batsman1,
		cricketDetails.batsman2,
		cricketDetails.bowler
	]);
	const roster = (0, import_react.useMemo)(() => mergeMatchRoster(stream, propPlayers ?? fetchedPlayers), [
		stream,
		propPlayers,
		fetchedPlayers
	]);
	const battingRoster = (0, import_react.useMemo)(() => {
		const side = cricketDetails.battingTeam === "A" ? roster.teamA : roster.teamB;
		return side.length > 0 ? side : roster.all;
	}, [roster, cricketDetails.battingTeam]);
	const bowlingRoster = (0, import_react.useMemo)(() => {
		const side = cricketDetails.battingTeam === "A" ? roster.teamB : roster.teamA;
		return side.length > 0 ? side : roster.all;
	}, [roster, cricketDetails.battingTeam]);
	const secondBattingTeam = (cricketDetails.firstInningsBattingTeam || cricketDetails.battingTeam || "A") === "A" ? "B" : "A";
	const secondBattingRoster = (0, import_react.useMemo)(() => {
		const side = secondBattingTeam === "A" ? roster.teamA : roster.teamB;
		return side.length > 0 ? side : roster.all;
	}, [roster, secondBattingTeam]);
	const secondBowlingRoster = (0, import_react.useMemo)(() => {
		const side = secondBattingTeam === "A" ? roster.teamB : roster.teamA;
		return side.length > 0 ? side : roster.all;
	}, [roster, secondBattingTeam]);
	const findDbPlayerId = (name, pool) => {
		const norm = name.trim().toLowerCase();
		if (!norm) return void 0;
		return pool.find((p) => p.name.trim().toLowerCase() === norm)?.dbPlayerId;
	};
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
	const effectiveCricketLock = cricketLock.locked || matchCompletionLock.locked;
	const effectiveVolleyballLock = volleyballLock.locked || matchCompletionLock.locked;
	const cricketChase = (0, import_react.useMemo)(() => computeCricketChaseState(cricketDetails, nameA, nameB), [
		cricketDetails,
		nameA,
		nameB
	]);
	const timeoutInfo = (0, import_react.useMemo)(() => resolveMatchTimeoutState(stream, score), [stream, score]);
	const currentOverlay = (0, import_react.useMemo)(() => normalizeOverlayConfig(stream.overlayConfig), [stream.overlayConfig]);
	const toggleScorerMode = () => {
		setScorerMode((prev) => {
			const next = prev === "pro" ? "simple" : "pro";
			try {
				window.localStorage.setItem("maidanlive_scorer_mode", next);
			} catch {}
			return next;
		});
	};
	const submitQuickCricketRuns = (runs, labelOverride) => {
		const s = quickStriker.trim() || cricketDetails.batsman1 || "";
		const ns = quickNonStriker.trim() || cricketDetails.batsman2 || "";
		const bw = quickBowler.trim() || cricketDetails.bowler || "";
		submitEvent({
			type: "RUNS",
			runs,
			striker: s || void 0,
			nonStriker: ns || void 0,
			bowler: bw || void 0
		}, labelOverride || `+${runs} run${runs === 1 ? "" : "s"}`, "Cricket", {
			playerId: findDbPlayerId(s, battingRoster),
			playerName: s || void 0,
			assistPlayerId: findDbPlayerId(bw, bowlingRoster),
			assistPlayerName: bw || void 0
		});
	};
	const submitQuickCricketWide = () => {
		const s = quickStriker.trim() || cricketDetails.batsman1 || "";
		const ns = quickNonStriker.trim() || cricketDetails.batsman2 || "";
		const bw = quickBowler.trim() || cricketDetails.bowler || "";
		submitEvent({
			type: "WIDE",
			extraRuns: 0,
			striker: s || void 0,
			nonStriker: ns || void 0,
			bowler: bw || void 0
		}, "Wide +1", "Cricket", {
			playerId: findDbPlayerId(s, battingRoster),
			playerName: s || void 0,
			assistPlayerId: findDbPlayerId(bw, bowlingRoster),
			assistPlayerName: bw || void 0
		});
	};
	const submitQuickCricketNoBall = () => {
		const s = quickStriker.trim() || cricketDetails.batsman1 || "";
		const ns = quickNonStriker.trim() || cricketDetails.batsman2 || "";
		const bw = quickBowler.trim() || cricketDetails.bowler || "";
		submitEvent({
			type: "NO_BALL",
			extraRuns: 0,
			batRuns: 0,
			striker: s || void 0,
			nonStriker: ns || void 0,
			bowler: bw || void 0
		}, "No Ball +1", "Cricket", {
			playerId: findDbPlayerId(s, battingRoster),
			playerName: s || void 0,
			assistPlayerId: findDbPlayerId(bw, bowlingRoster),
			assistPlayerName: bw || void 0
		});
	};
	const hotkeyActionsRef = (0, import_react.useRef)({
		sport,
		enabled: stream.status === "LIVE" && !matchCompletionLock.locked && !wicketModalOpen && !secondInningsOpen && !subModalOpen,
		onCricketRun: (runs) => {
			if (effectiveCricketLock) return;
			submitQuickCricketRuns(runs, runs === 0 ? "Dot ball" : runs === 4 ? "FOUR!" : runs === 6 ? "SIX!" : void 0);
		},
		onCricketWicket: () => {
			if (effectiveCricketLock) return;
			setWicketType("CAUGHT");
			setNewBatsman("");
			setWicketModalOpen(true);
		},
		onUndo: () => {
			if (terminalBusy || matchCompletionLock.locked) return;
			handleUndo();
		},
		onTimeout: () => {
			if (busy || matchCompletionLock.locked) return;
			handleTimeoutAction(timeoutInfo.isTimeout ? "END" : "A");
		},
		onToggleFullScoreboard: () => {
			if (busy) return;
			handleToggleOverlayTakeover("full_scoreboard");
		}
	});
	hotkeyActionsRef.current = {
		sport,
		enabled: stream.status === "LIVE" && !matchCompletionLock.locked && !wicketModalOpen && !secondInningsOpen && !subModalOpen,
		onCricketRun: (runs) => {
			if (effectiveCricketLock) return;
			submitQuickCricketRuns(runs, runs === 0 ? "Dot ball" : runs === 4 ? "FOUR!" : runs === 6 ? "SIX!" : void 0);
		},
		onCricketWicket: () => {
			if (effectiveCricketLock) return;
			setWicketType("CAUGHT");
			setNewBatsman("");
			setWicketModalOpen(true);
		},
		onUndo: () => {
			if (terminalBusy || matchCompletionLock.locked) return;
			handleUndo();
		},
		onTimeout: () => {
			if (busy || matchCompletionLock.locked) return;
			handleTimeoutAction(timeoutInfo.isTimeout ? "END" : "A");
		},
		onToggleFullScoreboard: () => {
			if (busy) return;
			handleToggleOverlayTakeover("full_scoreboard");
		}
	};
	(0, import_react.useEffect)(() => {
		const onKeyDown = (e) => {
			const ctx = hotkeyActionsRef.current;
			if (!ctx.enabled) return;
			const target = e.target;
			const tag = target?.tagName?.toLowerCase();
			if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) return;
			const key = e.key.toLowerCase();
			if ((e.ctrlKey || e.metaKey) && key === "z") {
				e.preventDefault();
				ctx.onUndo();
				return;
			}
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			if (ctx.sport === "Cricket" && [
				"0",
				"1",
				"2",
				"3",
				"4",
				"6"
			].includes(key)) {
				e.preventDefault();
				ctx.onCricketRun(Number(key));
			} else if (ctx.sport === "Cricket" && key === "w") {
				e.preventDefault();
				ctx.onCricketWicket();
			} else if (key === "u") {
				e.preventDefault();
				ctx.onUndo();
			} else if (key === "t") {
				e.preventDefault();
				ctx.onTimeout();
			} else if (key === "f") {
				e.preventDefault();
				ctx.onToggleFullScoreboard();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);
	const lastSixActions = (0, import_react.useMemo)(() => {
		if (history && history.length > 0) return history.slice(0, 6).map((item) => ({
			id: item._id,
			text: item.action || item.eventType || "Score Update",
			at: item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], {
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit"
			}) : "",
			queued: false
		}));
		return recentActions.slice(0, 6);
	}, [history, recentActions]);
	if (stream.status !== "LIVE" && stream.status !== "ENDED") return null;
	const isDark = themeVariant === "dark";
	const shellClass = isDark ? "bg-slate-900/95 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900";
	const subBarClass = isDark ? "bg-slate-950/70 border-slate-800 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-600";
	const btnNeutral = isDark ? "bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700" : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300";
	async function submitEvent(action, successFallback, sportTypeOverride, playerMeta) {
		if (matchCompletionLock.locked) {
			setFeedback({
				type: "error",
				text: matchCompletionLock.reason
			});
			return;
		}
		const baseScore = scoreRef.current || score;
		const effectiveSport = sportTypeOverride || sport;
		const traceId = makeClientEventId("quick");
		const apiStartAtMs = Date.now();
		startScoreTrace(traceId, successFallback, apiStartAtMs);
		const optimistic = applyOptimisticStructuredEvent(baseScore, effectiveSport, action);
		if (optimistic && optimistic !== baseScore) {
			scoreRef.current = optimistic;
			onScoreChange(optimistic);
		}
		setFeedback(null);
		return enqueueScoreMutation(stream.id, async () => {
			try {
				const res = await offlineScoreService.submitScoreEvent(stream.id, {
					clientEventId: traceId,
					traceId,
					sportType: effectiveSport,
					action,
					...playerMeta?.playerId ? { playerId: playerMeta.playerId } : {},
					...playerMeta?.playerName ? { playerName: playerMeta.playerName } : {},
					...playerMeta?.assistPlayerId ? { assistPlayerId: playerMeta.assistPlayerId } : {},
					...playerMeta?.assistPlayerName ? { assistPlayerName: playerMeta.assistPlayerName } : {}
				}, baseScore);
				completeScoreTraceApi(traceId, {
					status: res.queued ? "queued" : "synced",
					apiStartAtMs,
					diag: res.diag
				});
				if (res.score) {
					confirmedScoreRef.current = res.score;
					if (getPendingScoreCount(stream.id) <= 1) {
						scoreRef.current = res.score;
						onScoreChange(res.score);
					}
				} else if (!res.queued) onRefresh?.();
				const actionLabel = res.queued ? `Cached offline (${successFallback})` : res.historyItem?.action || successFallback;
				setRecentActions((prev) => [{
					id: traceId,
					text: actionLabel,
					at: (/* @__PURE__ */ new Date()).toLocaleTimeString([], {
						hour: "2-digit",
						minute: "2-digit",
						second: "2-digit"
					}),
					queued: Boolean(res.queued)
				}, ...prev.slice(0, 5)]);
				setFeedback({
					type: "success",
					text: actionLabel
				});
			} catch (err) {
				if (getPendingScoreCount(stream.id) <= 1) {
					const rollback = confirmedScoreRef.current || baseScore;
					if (rollback) {
						scoreRef.current = rollback;
						onScoreChange(rollback);
					}
				}
				const msg = extractApiError(err, "Failed to update live score.");
				completeScoreTraceApi(traceId, {
					status: "error",
					apiStartAtMs,
					errorText: msg
				});
				setFeedback({
					type: "error",
					text: msg
				});
			}
		});
	}
	async function submitPatch(payload) {
		if (matchCompletionLock.locked) {
			setFeedback({
				type: "error",
				text: matchCompletionLock.reason
			});
			return;
		}
		const baseScore = scoreRef.current || score;
		const traceId = makeClientEventId("quick_patch");
		const apiStartAtMs = Date.now();
		startScoreTrace(traceId, payload.action, apiStartAtMs);
		const optimistic = applyOptimisticPatch(baseScore, payload);
		if (optimistic) {
			scoreRef.current = optimistic;
			onScoreChange(optimistic);
		}
		setFeedback(null);
		return enqueueScoreMutation(stream.id, async () => {
			try {
				const res = await offlineScoreService.submitScorePatch(stream.id, {
					...payload,
					clientEventId: traceId,
					traceId
				}, baseScore);
				completeScoreTraceApi(traceId, {
					status: res.queued ? "queued" : "synced",
					apiStartAtMs,
					diag: res.diag
				});
				if (res.score) {
					confirmedScoreRef.current = res.score;
					if (getPendingScoreCount(stream.id) <= 1) {
						scoreRef.current = res.score;
						onScoreChange(res.score);
					}
				} else if (!res.queued) onRefresh?.();
				setFeedback({
					type: "success",
					text: res.queued ? `Cached offline (${payload.action})` : payload.action
				});
			} catch (err) {
				if (getPendingScoreCount(stream.id) <= 1) {
					const rollback = confirmedScoreRef.current || baseScore;
					if (rollback) {
						scoreRef.current = rollback;
						onScoreChange(rollback);
					}
				}
				const msg = extractApiError(err, "Failed to update match score.");
				completeScoreTraceApi(traceId, {
					status: "error",
					apiStartAtMs,
					errorText: msg
				});
				setFeedback({
					type: "error",
					text: msg
				});
			}
		});
	}
	async function handleUndo() {
		if (matchCompletionLock.locked) {
			setFeedback({
				type: "error",
				text: matchCompletionLock.reason
			});
			return;
		}
		const traceId = makeClientEventId("quick_undo");
		const apiStartAtMs = Date.now();
		startScoreTrace(traceId, "Quick Undo", apiStartAtMs);
		try {
			setBusy(true);
			setFeedback(null);
			const res = await scoreboardService.undoScore(stream.id, {
				clientEventId: traceId,
				traceId
			});
			completeScoreTraceApi(traceId, {
				status: "synced",
				apiStartAtMs,
				diag: res.diag
			});
			if (res.score) {
				confirmedScoreRef.current = res.score;
				scoreRef.current = res.score;
				onScoreChange(res.score);
			} else onRefresh?.();
			setFeedback({
				type: "success",
				text: `Undid: ${res.undoneAction}`
			});
		} catch (err) {
			const msg = extractApiError(err, "Nothing to undo.");
			completeScoreTraceApi(traceId, {
				status: "error",
				apiStartAtMs,
				errorText: msg
			});
			setFeedback({
				type: "error",
				text: msg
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
			if (res.score) {
				confirmedScoreRef.current = res.score;
				scoreRef.current = res.score;
				onScoreChange(res.score);
			}
			if (res.stream) onStreamChange?.(res.stream);
			onRefresh?.();
			setFeedback({
				type: "success",
				text: "Match reopened — previous scores preserved and scoring unlocked."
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
					action: side === "END" ? "Resumed Live" : `Timeout (${side === "A" ? shortA : shortB})`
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
	async function handleToggleOverlayTakeover(target) {
		try {
			setBusy(true);
			setFeedback(null);
			const patch = target === "full_scoreboard" ? {
				fullScoreboardVisible: !currentOverlay.fullScoreboardVisible,
				...!currentOverlay.fullScoreboardVisible ? { timeoutFullscreenSponsorAdActive: false } : {}
			} : {
				timeoutFullscreenSponsorAdActive: !currentOverlay.timeoutFullscreenSponsorAdActive,
				...!currentOverlay.timeoutFullscreenSponsorAdActive ? { fullScoreboardVisible: false } : {}
			};
			await liveStreamService.updateOverlayConfig(stream.id, patch);
			onRefresh?.();
			setFeedback({
				type: "success",
				text: target === "full_scoreboard" ? !currentOverlay.fullScoreboardVisible ? "JioHotstar Full Scoreboard ON" : "Full Scoreboard OFF" : !currentOverlay.timeoutFullscreenSponsorAdActive ? "Fullscreen Timeout Sponsor Ad ON" : "Fullscreen Timeout Ad OFF"
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Failed to update broadcast takeover.")
			});
		} finally {
			setBusy(false);
		}
	}
	async function handleCompleteFirstInnings() {
		try {
			setBusy(true);
			setFeedback(null);
			onScoreChange((await scoreboardService.completeCricketInnings(stream.id, "MANUAL")).score);
			onRefresh?.();
			setFeedback({
				type: "success",
				text: "1st Innings completed. Ready for 2nd Innings."
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Unable to complete 1st innings.")
			});
		} finally {
			setBusy(false);
		}
	}
	async function handleStartSecondInnings() {
		try {
			setBusy(true);
			setFeedback(null);
			const firstSide = cricketDetails.firstInningsBattingTeam || cricketDetails.battingTeam || "A";
			const nextBatting = firstSide === "A" ? "B" : "A";
			const firstRuns = firstSide === "A" ? cricketDetails.teamARuns : cricketDetails.teamBRuns;
			onScoreChange((await scoreboardService.startSecondCricketInnings(stream.id, {
				battingTeam: nextBatting,
				batsman1: secondBatter1.trim(),
				batsman2: secondBatter2.trim(),
				bowler: secondBowler.trim(),
				oversLimit: cricketDetails.oversLimit,
				target: firstRuns + 1
			})).score);
			onRefresh?.();
			setSecondInningsOpen(false);
			setFeedback({
				type: "success",
				text: "2nd Innings started!"
			});
		} catch (err) {
			setFeedback({
				type: "error",
				text: extractApiError(err, "Unable to start 2nd innings.")
			});
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `rounded-xl border p-4 space-y-3 ${shellClass}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-4 h-4 text-[#EA580C] shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-sm font-bold tracking-wide uppercase",
							children: "Quick Live Score Controls"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-mono px-2 py-0.5 rounded bg-red-600/15 text-red-400 border border-red-500/30 font-semibold",
							children: sport
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${!isOnline ? "bg-red-500/15 text-red-400 border-red-500/40" : pendingOps > 0 ? "bg-amber-500/15 text-amber-400 border-amber-500/40" : "bg-emerald-500/15 text-emerald-500 border-emerald-500/40"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${!isOnline ? "bg-red-400" : pendingOps > 0 ? "bg-amber-400 animate-pulse" : "bg-emerald-500"}` }), !isOnline ? "Offline · Queued" : pendingOps > 0 ? `Syncing (${pendingOps})` : "Synced"]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: toggleScorerMode,
							className: `min-h-[34px] px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-colors whitespace-nowrap ${scorerMode === "simple" ? "bg-emerald-600 text-white border-emerald-500" : btnNeutral}`,
							title: "Switch between Simple volunteer mode and Pro broadcast mode",
							children: scorerMode === "simple" ? "Simple Mode" : "Pro Mode"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowLivePreview((v) => !v),
							className: `min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-colors whitespace-nowrap ${showLivePreview ? "bg-[#EA580C] text-white border-orange-500" : btnNeutral}`,
							children: [showLivePreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: "Preview"
							})]
						}),
						scorerMode === "pro" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setShowHotkeys((v) => !v),
							className: `min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-colors whitespace-nowrap ${showHotkeys ? "bg-indigo-600 text-white border-indigo-400" : btnNeutral}`,
							title: "Toggle keyboard shortcuts cheat-sheet",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "w-3.5 h-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: STANDARD_MATCH_STATUSES.includes((score?.matchStatus || "LIVE").toUpperCase()) ? (score?.matchStatus || "LIVE").toUpperCase() : "",
							disabled: terminalBusy || effectiveVolleyballLock || matchCompletionLock.locked,
							onChange: (e) => {
								if (!e.target.value) return;
								submitPatch({
									matchStatus: e.target.value,
									action: `Status -> ${e.target.value}`
								});
							},
							"aria-label": "Quick match status",
							className: `min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-lg border ${isDark ? "bg-slate-950 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-800"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: "",
								children: ["Status: ", score?.matchStatus || "LIVE"]
							}), STANDARD_MATCH_STATUSES.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: st,
								children: st
							}, st))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: handleUndo,
							className: `min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-40 ${btnNeutral}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Undo" })]
						})
					]
				})]
			}),
			showLivePreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "relative h-[132px] sm:h-[150px] rounded-xl overflow-hidden border border-slate-700 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:14px_14px] bg-slate-950",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HotstarBroadcastOverlay, {
					stream,
					score,
					config: {
						...currentOverlay,
						visible: true
					},
					destination: "obs"
				})
			}),
			scorerMode === "pro" && showHotkeys && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `px-3 py-2 rounded-lg border flex flex-wrap items-center gap-2 text-[11px] ${subBarClass}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-bold text-indigo-400",
						children: "Hotkeys:"
					}),
					sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono px-1.5 py-0.5 rounded bg-slate-800 text-white",
						children: "0–6 Runs"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono px-1.5 py-0.5 rounded bg-slate-800 text-white",
						children: "W Wicket"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono px-1.5 py-0.5 rounded bg-slate-800 text-white",
						children: "U / Ctrl+Z Undo"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono px-1.5 py-0.5 rounded bg-slate-800 text-white",
						children: "T Timeout"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono px-1.5 py-0.5 rounded bg-slate-800 text-white",
						children: "F Full Scoreboard"
					})
				]
			}),
			matchCompletionLock.locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-3 rounded-lg bg-amber-500/15 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 font-semibold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4 shrink-0 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: matchCompletionLock.reason })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: reopeningMatch,
					onClick: handleOpenMatchAgain,
					className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wide whitespace-nowrap disabled:opacity-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reopeningMatch ? "Reopening..." : "OPEN MATCH AGAIN" })]
				})]
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `px-3 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between gap-2 ${feedback.type === "error" ? "bg-red-500/15 text-red-300 border border-red-500/30" : isDark ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" : "bg-emerald-50 text-emerald-800 border border-emerald-200"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "truncate",
					children: feedback.text
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setFeedback(null),
					className: "text-[11px] opacity-75 hover:opacity-100 shrink-0",
					children: "Dismiss"
				})]
			}),
			lastSixActions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `px-3 py-2 rounded-lg border space-y-1.5 ${subBarClass}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[10px] font-extrabold uppercase tracking-wider",
						children: [
							"Last ",
							lastSixActions.length,
							" Actions"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: terminalBusy || matchCompletionLock.locked,
						onClick: handleUndo,
						className: "text-[10px] font-bold text-[#EA580C] hover:underline disabled:opacity-40",
						children: "Undo Last"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5",
					children: lastSixActions.map((act, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: `inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-mono whitespace-nowrap shrink-0 ${i === 0 ? "border-[#EA580C]/50 bg-orange-500/10 text-orange-400 font-bold" : isDark ? "border-slate-700 bg-slate-900 text-slate-300" : "border-slate-200 bg-white text-slate-700"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate max-w-[150px]",
							children: act.text
						}), act.at && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "opacity-60",
							children: act.at
						})]
					}, act.id))
				})]
			}),
			!matchCompletionLock.locked && sport === "Cricket" && !effectiveCricketLock && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "sm:hidden grid grid-cols-4 gap-2 pt-1",
				children: [
					{
						label: "0",
						onClick: () => submitQuickCricketRuns(0, "Dot ball"),
						cls: btnNeutral
					},
					{
						label: "1",
						onClick: () => submitQuickCricketRuns(1, "+1 Run"),
						cls: btnNeutral
					},
					{
						label: "2",
						onClick: () => submitQuickCricketRuns(2, "+2 Runs"),
						cls: btnNeutral
					},
					{
						label: "4",
						onClick: () => submitQuickCricketRuns(4, "FOUR!"),
						cls: "bg-sky-600 text-white border-sky-500"
					},
					{
						label: "6",
						onClick: () => submitQuickCricketRuns(6, "SIX!"),
						cls: "bg-purple-600 text-white border-purple-500"
					},
					{
						label: "W",
						onClick: () => {
							setWicketType("CAUGHT");
							setNewBatsman("");
							setWicketModalOpen(true);
						},
						cls: "bg-red-600 text-white border-red-500"
					},
					{
						label: "WD",
						onClick: submitQuickCricketWide,
						cls: "bg-amber-600 text-white border-amber-500"
					},
					{
						label: "NB",
						onClick: submitQuickCricketNoBall,
						cls: "bg-amber-600 text-white border-amber-500"
					}
				].map((btn) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: effectiveCricketLock,
					onClick: btn.onClick,
					className: `min-h-[50px] rounded-xl border font-mono text-base font-black active:scale-95 transition-transform disabled:opacity-40 ${btn.cls}`,
					children: btn.label
				}, `mob-cric-${btn.label}`))
			}),
			scorerMode === "pro" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `px-3 py-2 rounded-lg border flex flex-wrap items-center gap-2 ${subBarClass}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: busy,
						onClick: () => handleToggleOverlayTakeover("full_scoreboard"),
						className: `min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${currentOverlay.fullScoreboardVisible ? "bg-indigo-600 text-white border-indigo-400" : btnNeutral}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: currentOverlay.fullScoreboardVisible ? "Hide Full Scoreboard" : "Show Full Scoreboard" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: busy,
						onClick: () => {
							if (currentOverlay.timeoutFullscreenSponsorAdActive) {
								setConfirmAdArmed(false);
								handleToggleOverlayTakeover("fullscreen_ad");
								return;
							}
							if (!confirmAdArmed) {
								setConfirmAdArmed(true);
								if (confirmAdTimerRef.current !== null) window.clearTimeout(confirmAdTimerRef.current);
								confirmAdTimerRef.current = window.setTimeout(() => {
									setConfirmAdArmed(false);
								}, 3500);
								return;
							}
							setConfirmAdArmed(false);
							if (confirmAdTimerRef.current !== null) window.clearTimeout(confirmAdTimerRef.current);
							handleToggleOverlayTakeover("fullscreen_ad");
						},
						className: `min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${currentOverlay.timeoutFullscreenSponsorAdActive ? "bg-amber-600 text-white border-amber-400" : confirmAdArmed ? "bg-red-600 text-white border-red-400 animate-pulse" : btnNeutral}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: currentOverlay.timeoutFullscreenSponsorAdActive ? "Close Fullscreen Ad" : confirmAdArmed ? "Tap Again to Show Ad" : "Fullscreen Timeout Ad" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: busy || matchCompletionLock.locked,
						onClick: () => handleTimeoutAction("A"),
						className: `min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 ${timeoutInfo.isTimeout && timeoutInfo.teamSide === "A" ? "bg-amber-500 text-slate-950 border-amber-400" : btnNeutral}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [shortA, " Timeout"] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: busy || matchCompletionLock.locked,
						onClick: () => handleTimeoutAction("B"),
						className: `min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 ${timeoutInfo.isTimeout && timeoutInfo.teamSide === "B" ? "bg-amber-500 text-slate-950 border-amber-400" : btnNeutral}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [shortB, " Timeout"] })]
					}),
					timeoutInfo.isTimeout && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: busy || matchCompletionLock.locked,
						onClick: () => handleTimeoutAction("END"),
						className: "min-h-[32px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-40",
						children: "Resume Live"
					})
				]
			}),
			sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					cricketLock.locked && !matchCompletionLock.locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 font-semibold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: cricketLock.reason })]
						}), cricketChase.isInningsBreak && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy || matchCompletionLock.locked,
							onClick: () => {
								setSecondBatter1("");
								setSecondBatter2("");
								setSecondBowler("");
								setSecondInningsOpen(true);
							},
							className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EA580C] text-white font-semibold hover:bg-orange-600 disabled:opacity-40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Start 2nd Innings" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							[
								{
									label: "0 (Dot)",
									runs: 0,
									cls: btnNeutral
								},
								{
									label: "+1",
									runs: 1,
									cls: btnNeutral
								},
								{
									label: "+2",
									runs: 2,
									cls: btnNeutral
								},
								{
									label: "+3",
									runs: 3,
									cls: btnNeutral
								},
								{
									label: "4 FOUR",
									runs: 4,
									cls: "bg-sky-600 hover:bg-sky-500 text-white border-sky-500"
								},
								{
									label: "6 SIX",
									runs: 6,
									cls: "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500"
								}
							].map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: effectiveCricketLock,
								onClick: () => {
									const s = quickStriker.trim() || cricketDetails.batsman1 || "";
									const ns = quickNonStriker.trim() || cricketDetails.batsman2 || "";
									const bw = quickBowler.trim() || cricketDetails.bowler || "";
									submitEvent({
										type: "RUNS",
										runs: b.runs,
										striker: s || void 0,
										nonStriker: ns || void 0,
										bowler: bw || void 0
									}, `+${b.runs} run${b.runs === 1 ? "" : "s"}`, "Cricket", {
										playerId: findDbPlayerId(s, battingRoster),
										playerName: s || void 0,
										assistPlayerId: findDbPlayerId(bw, bowlingRoster),
										assistPlayerName: bw || void 0
									});
								},
								className: `min-h-[42px] px-3.5 py-2 rounded-lg border font-mono tabular-nums text-xs font-extrabold transition-colors disabled:opacity-40 whitespace-nowrap ${b.cls}`,
								children: b.label
							}, b.runs)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: effectiveCricketLock,
								onClick: () => {
									const s = quickStriker.trim() || cricketDetails.batsman1 || "";
									const ns = quickNonStriker.trim() || cricketDetails.batsman2 || "";
									const bw = quickBowler.trim() || cricketDetails.bowler || "";
									submitEvent({
										type: "WIDE",
										extraRuns: 0,
										striker: s || void 0,
										nonStriker: ns || void 0,
										bowler: bw || void 0
									}, "Wide +1", "Cricket", {
										playerId: findDbPlayerId(s, battingRoster),
										playerName: s || void 0,
										assistPlayerId: findDbPlayerId(bw, bowlingRoster),
										assistPlayerName: bw || void 0
									});
								},
								className: "min-h-[42px] px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 font-mono text-xs font-bold disabled:opacity-40 whitespace-nowrap",
								children: "Wd +1"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: effectiveCricketLock,
								onClick: () => {
									const s = quickStriker.trim() || cricketDetails.batsman1 || "";
									const ns = quickNonStriker.trim() || cricketDetails.batsman2 || "";
									const bw = quickBowler.trim() || cricketDetails.bowler || "";
									submitEvent({
										type: "NO_BALL",
										extraRuns: 0,
										batRuns: 0,
										striker: s || void 0,
										nonStriker: ns || void 0,
										bowler: bw || void 0
									}, "No Ball +1", "Cricket", {
										playerId: findDbPlayerId(s, battingRoster),
										playerName: s || void 0,
										assistPlayerId: findDbPlayerId(bw, bowlingRoster),
										assistPlayerName: bw || void 0
									});
								},
								className: "min-h-[42px] px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 font-mono text-xs font-bold disabled:opacity-40 whitespace-nowrap",
								children: "NB +1"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: effectiveCricketLock,
								onClick: () => {
									setWicketType("CAUGHT");
									setNewBatsman("");
									setWicketModalOpen(true);
								},
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500 bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold uppercase tracking-wide disabled:opacity-40 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Wicket" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: effectiveCricketLock,
								onClick: () => submitEvent({ type: "CHANGE_STRIKER" }, "Swapped striker"),
								className: `min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 whitespace-nowrap ${btnNeutral}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Swap Strike" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: terminalBusy || effectiveCricketLock,
								onClick: () => {
									setSubRole("STRIKER");
									setSubOut(quickStriker || cricketDetails.batsman1 || "");
									setSubIn("");
									setSubReason("");
									setSubModalOpen(true);
								},
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-violet-500/40 bg-violet-600/25 text-violet-200 hover:bg-violet-600/40 text-xs font-semibold disabled:opacity-40 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Substitute" })]
							}),
							cricketDetails.innings === 1 && !cricketDetails.innings1Completed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: terminalBusy || matchCompletionLock.locked,
								onClick: handleCompleteFirstInnings,
								className: "min-h-[42px] px-3 py-2 rounded-lg border border-orange-500/40 bg-[#EA580C]/20 text-orange-300 hover:bg-[#EA580C]/30 text-xs font-semibold disabled:opacity-40 whitespace-nowrap",
								children: "End 1st Innings"
							})
						]
					}),
					!effectiveCricketLock && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto] gap-2 items-end",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[10px] font-semibold uppercase tracking-wider opacity-75 mb-1",
								children: "Striker (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								compact: true,
								themeVariant,
								value: quickStriker,
								onChange: (name) => setQuickStriker(name),
								players: battingRoster,
								placeholder: "Striker name",
								emptyOptionLabel: "-- Select striker --",
								ariaLabel: "Quick Striker"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[10px] font-semibold uppercase tracking-wider opacity-75 mb-1",
								children: "Non-Striker (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								compact: true,
								themeVariant,
								value: quickNonStriker,
								onChange: (name) => setQuickNonStriker(name),
								players: battingRoster,
								placeholder: "Non-striker",
								emptyOptionLabel: "-- Select non-striker --",
								ariaLabel: "Quick Non-Striker"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[10px] font-semibold uppercase tracking-wider opacity-75 mb-1",
								children: "Bowler (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								compact: true,
								themeVariant,
								value: quickBowler,
								onChange: (name) => setQuickBowler(name),
								players: bowlingRoster,
								placeholder: "Current bowler",
								emptyOptionLabel: "-- Select bowler --",
								ariaLabel: "Quick Bowler"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: terminalBusy,
								onClick: () => submitEvent({
									type: "UPDATE_META",
									batsman1: quickStriker.trim(),
									batsman2: quickNonStriker.trim(),
									bowler: quickBowler.trim()
								}, "Updated crease batters & bowler"),
								className: `min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${btnNeutral}`,
								children: "Apply Crease"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `px-3 py-2 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs ${subBarClass}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-3 font-mono tabular-nums",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Batting: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cricketDetails.battingTeam === "A" ? shortA : shortB }),
									" (",
									cricketDetails.battingTeam === "A" ? `${cricketDetails.teamARuns}/${cricketDetails.teamAWickets}` : `${cricketDetails.teamBRuns}/${cricketDetails.teamBWickets}`,
									")"
								] }),
								(quickStriker || cricketDetails.batsman1) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Striker: ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: ["*", quickStriker || cricketDetails.batsman1] })] }),
								(quickBowler || cricketDetails.bowler) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Bowler: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: quickBowler || cricketDetails.bowler })] })
							]
						}), cricketChase.isSecondInnings && cricketChase.target > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono font-bold text-amber-400",
							children: [
								"Target ",
								cricketChase.target,
								" · ",
								cricketChase.chaseSummaryText
							]
						})]
					})
				]
			}),
			sport === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5",
				children: [(roster.teamA.length > 0 || roster.teamB.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
						compact: true,
						themeVariant,
						value: quickPlayerA,
						onChange: (name) => setQuickPlayerA(name),
						players: roster.teamA,
						placeholder: `${shortA} player (optional)`,
						emptyOptionLabel: `-- ${shortA} Player (Optional) --`,
						ariaLabel: `${shortA} player`
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
						compact: true,
						themeVariant,
						value: quickPlayerB,
						onChange: (name) => setQuickPlayerB(name),
						players: roster.teamB,
						placeholder: `${shortB} player (optional)`,
						emptyOptionLabel: `-- ${shortB} Player (Optional) --`,
						ariaLabel: `${shortB} player`
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => {
								const pName = quickPlayerA.trim();
								const fdCur = {
									...createInitialFootballDetails(),
									...score?.sportSpecificDetails || {}
								};
								submitEvent(pName ? {
									type: "STRUCTURED_EVENT",
									team: "A",
									eventType: "GOAL",
									minute: fdCur.timerMinutes,
									playerName: pName
								} : {
									type: "GOAL",
									team: "A",
									delta: 1
								}, `${shortA} Goal (+1)${pName ? ` · ${pName}` : ""}`, "Football", pName ? {
									playerId: findDbPlayerId(pName, roster.teamA),
									playerName: pName
								} : void 0);
							},
							className: "min-h-[42px] px-3 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold whitespace-nowrap disabled:opacity-40",
							children: [
								"+1 Goal (",
								shortA,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => submitEvent({
								type: "GOAL",
								team: "A",
								delta: -1
							}, `${shortA} -1`, "Football"),
							className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap disabled:opacity-40 ${btnNeutral}`,
							children: [
								"-1 (",
								shortA,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => {
								const pName = quickPlayerB.trim();
								const fdCur = {
									...createInitialFootballDetails(),
									...score?.sportSpecificDetails || {}
								};
								submitEvent(pName ? {
									type: "STRUCTURED_EVENT",
									team: "B",
									eventType: "GOAL",
									minute: fdCur.timerMinutes,
									playerName: pName
								} : {
									type: "GOAL",
									team: "B",
									delta: 1
								}, `${shortB} Goal (+1)${pName ? ` · ${pName}` : ""}`, "Football", pName ? {
									playerId: findDbPlayerId(pName, roster.teamB),
									playerName: pName
								} : void 0);
							},
							className: "min-h-[42px] px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap disabled:opacity-40",
							children: [
								"+1 Goal (",
								shortB,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => submitEvent({
								type: "GOAL",
								team: "B",
								delta: -1
							}, `${shortB} -1`, "Football"),
							className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap disabled:opacity-40 ${btnNeutral}`,
							children: [
								"-1 (",
								shortB,
								")"
							]
						}),
						(() => {
							const fd = {
								...createInitialFootballDetails(),
								...score?.sportSpecificDetails || {}
							};
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `col-span-full px-3 py-1.5 rounded-lg border text-xs font-mono ${subBarClass}`,
								children: [
									fd.half,
									" · ",
									String(fd.timerMinutes).padStart(2, "0"),
									":",
									String(fd.timerSeconds).padStart(2, "0"),
									" · ",
									shortA,
									" ",
									score?.teamAScore ?? 0,
									" -",
									" ",
									score?.teamBScore ?? 0,
									" ",
									shortB
								]
							});
						})()
					]
				})]
			}),
			sport === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-3",
				children: ["A", "B"].map((side) => {
					const label = side === "A" ? shortA : shortB;
					const kd = normalizeKabaddiDetails(score?.sportSpecificDetails);
					const curScore = side === "A" ? score?.teamAScore ?? 0 : score?.teamBScore ?? 0;
					const courtCount = side === "A" ? kd.playersOnCourtA : kd.playersOnCourtB;
					const triggerKabaddi = (action, fallbackText) => {
						if (matchCompletionLock.locked) {
							setFeedback({
								type: "error",
								text: matchCompletionLock.reason
							});
							return;
						}
						const baseScore = scoreRef.current || score;
						const traceId = makeClientEventId("quick_kbd");
						const apiStartAtMs = Date.now();
						startScoreTrace(traceId, fallbackText, apiStartAtMs);
						const optimistic = applyOptimisticKabaddiEngineEvent(baseScore, action);
						if (optimistic) {
							scoreRef.current = optimistic;
							onScoreChange(optimistic);
						}
						setFeedback(null);
						return enqueueScoreMutation(stream.id, async () => {
							try {
								const res = await scoreboardService.recordKabaddiEvent(stream.id, {
									clientEventId: traceId,
									traceId,
									action
								});
								completeScoreTraceApi(traceId, {
									status: "synced",
									apiStartAtMs,
									diag: res.diag
								});
								if (res.score) {
									confirmedScoreRef.current = res.score;
									if (getPendingScoreCount(stream.id) <= 1) {
										scoreRef.current = res.score;
										onScoreChange(res.score);
									}
								} else onRefresh?.();
								setFeedback({
									type: "success",
									text: res.historyItem?.action || fallbackText
								});
							} catch (err) {
								if (getPendingScoreCount(stream.id) <= 1) {
									const rollback = confirmedScoreRef.current || baseScore;
									if (rollback) {
										scoreRef.current = rollback;
										onScoreChange(rollback);
									}
								}
								const msg = extractApiError(err, "Failed to update Kabaddi score.");
								completeScoreTraceApi(traceId, {
									status: "error",
									apiStartAtMs,
									errorText: msg
								});
								setFeedback({
									type: "error",
									text: msg
								});
							}
						});
					};
					const sideRoster = side === "A" ? roster.teamA : roster.teamB;
					const sidePlayerName = side === "A" ? quickPlayerA : quickPlayerB;
					const setSidePlayerName = side === "A" ? setQuickPlayerA : setQuickPlayerB;
					const pickedPlayer = sideRoster.find((p) => p.name.trim().toLowerCase() === sidePlayerName.trim().toLowerCase());
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `p-2.5 rounded-lg border space-y-2 ${subBarClass}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									label,
									" (",
									kd.half,
									" · ",
									courtCount,
									" on court)"
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-sm",
									children: curScore
								})]
							}),
							sideRoster.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								compact: true,
								themeVariant,
								value: sidePlayerName,
								onChange: (name) => setSidePlayerName(name),
								players: sideRoster,
								placeholder: `${label} player (optional)`,
								emptyOptionLabel: `-- ${label} Player (Optional) --`,
								ariaLabel: `${label} active player`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: kd.matchCompleted || matchCompletionLock.locked,
										onClick: () => triggerKabaddi({
											type: "TOUCH_POINT",
											team: side,
											...pickedPlayer?.dbPlayerId ? { raiderId: pickedPlayer.dbPlayerId } : {},
											...sidePlayerName.trim() ? { raiderName: sidePlayerName.trim() } : {}
										}, `${label} Touch Point`),
										className: "min-h-[36px] px-2.5 py-1 rounded bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-40",
										children: [
											"Touch Point (+",
											kd.rules.touchPointValue,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: kd.matchCompleted || matchCompletionLock.locked,
										onClick: () => triggerKabaddi({
											type: "TACKLE_POINT",
											team: side,
											...pickedPlayer?.dbPlayerId ? { defenderId: pickedPlayer.dbPlayerId } : {},
											...sidePlayerName.trim() ? { defenderName: sidePlayerName.trim() } : {}
										}, `${label} Tackle Point (+${kd.rules.unsuccessfulRaidDefenderPoints})`),
										className: "min-h-[36px] px-2.5 py-1 rounded bg-red-700 hover:bg-red-600 text-white text-xs font-bold disabled:opacity-40",
										children: [
											"Tackle Point (+",
											kd.rules.unsuccessfulRaidDefenderPoints,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: kd.matchCompleted || matchCompletionLock.locked,
										onClick: () => triggerKabaddi({
											type: "EMPTY_RAID",
											team: side,
											...pickedPlayer?.dbPlayerId ? { raiderId: pickedPlayer.dbPlayerId } : {},
											...sidePlayerName.trim() ? { raiderName: sidePlayerName.trim() } : {}
										}, `${label} Empty Raid`),
										className: `min-h-[36px] px-2.5 py-1 rounded border text-xs font-bold disabled:opacity-40 ${btnNeutral}`,
										children: "Empty Raid"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: kd.matchCompleted || matchCompletionLock.locked,
										onClick: () => triggerKabaddi({
											type: "BONUS_POINT",
											team: side,
											...pickedPlayer?.dbPlayerId ? { raiderId: pickedPlayer.dbPlayerId } : {},
											...sidePlayerName.trim() ? { raiderName: sidePlayerName.trim() } : {}
										}, `${label} Bonus Point`),
										className: "min-h-[36px] px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-40",
										children: [
											"Bonus (+",
											kd.rules.bonusPointValue,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: kd.matchCompleted || matchCompletionLock.locked || courtCount > kd.rules.superTackleMaxDefenders,
										onClick: () => triggerKabaddi({
											type: "SUPER_TACKLE",
											team: side,
											...pickedPlayer?.dbPlayerId ? { defenderId: pickedPlayer.dbPlayerId } : {},
											...sidePlayerName.trim() ? { defenderName: sidePlayerName.trim() } : {}
										}, `${label} Super Tackle`),
										className: "min-h-[36px] px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-35",
										children: "Super Tackle"
									})
								]
							})
						]
					}, side);
				})
			}),
			sport === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [
					volleyballLock.locked && !matchCompletionLock.locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-200 font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: volleyballLock.reason })]
					}),
					(roster.teamA.length > 0 || roster.teamB.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							compact: true,
							themeVariant,
							value: quickPlayerA,
							onChange: (name) => setQuickPlayerA(name),
							players: roster.teamA,
							placeholder: `${shortA} scorer (optional)`,
							emptyOptionLabel: `-- ${shortA} Player (Optional) --`,
							ariaLabel: `${shortA} Volleyball player`
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							compact: true,
							themeVariant,
							value: quickPlayerB,
							onChange: (name) => setQuickPlayerB(name),
							players: roster.teamB,
							placeholder: `${shortB} scorer (optional)`,
							emptyOptionLabel: `-- ${shortB} Player (Optional) --`,
							ariaLabel: `${shortB} Volleyball player`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: (() => {
							const vd = normalizeVolleyballDetails(score?.sportSpecificDetails || {});
							const disabled = effectiveVolleyballLock;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled,
									onClick: () => {
										const pName = quickPlayerA.trim();
										submitEvent(pName ? {
											type: "STRUCTURED_POINT",
											team: "A",
											eventType: "ATTACK_POINT",
											points: 1,
											playerName: pName
										} : {
											type: "POINT",
											team: "A",
											delta: 1
										}, `${shortA} +1 Point${pName ? ` (${pName})` : ""}`, "Volleyball", pName ? {
											playerId: findDbPlayerId(pName, roster.teamA),
											playerName: pName
										} : void 0);
									},
									className: "min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-40 whitespace-nowrap",
									children: [
										"+1 ",
										shortA,
										" (",
										score?.teamAScore ?? 0,
										")"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: disabled || (score?.teamAScore ?? 0) <= 0,
									onClick: () => submitEvent({
										type: "POINT",
										team: "A",
										delta: -1
									}, `${shortA} -1 Point`, "Volleyball"),
									className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 ${btnNeutral}`,
									children: "-1"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled,
									onClick: () => {
										const pName = quickPlayerB.trim();
										submitEvent(pName ? {
											type: "STRUCTURED_POINT",
											team: "B",
											eventType: "ATTACK_POINT",
											points: 1,
											playerName: pName
										} : {
											type: "POINT",
											team: "B",
											delta: 1
										}, `${shortB} +1 Point${pName ? ` (${pName})` : ""}`, "Volleyball", pName ? {
											playerId: findDbPlayerId(pName, roster.teamB),
											playerName: pName
										} : void 0);
									},
									className: "min-h-[42px] px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold disabled:opacity-40 whitespace-nowrap",
									children: [
										"+1 ",
										shortB,
										" (",
										score?.teamBScore ?? 0,
										")"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: disabled || (score?.teamBScore ?? 0) <= 0,
									onClick: () => submitEvent({
										type: "POINT",
										team: "B",
										delta: -1
									}, `${shortB} -1 Point`, "Volleyball"),
									className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 ${btnNeutral}`,
									children: "-1"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled,
									onClick: () => submitEvent({
										type: "SET_SERVING_TEAM",
										team: vd.servingTeam === "A" ? "B" : "A"
									}, "Switched Serve", "Volleyball"),
									className: `min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 whitespace-nowrap ${btnNeutral}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Serve: ", vd.servingTeam === "A" ? shortA : shortB] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled,
									onClick: () => submitEvent({
										type: "SET_ADVANTAGE",
										team: vd.advantageTeam === "A" ? null : "A"
									}, `Advantage ${shortA}`, "Volleyball"),
									className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 whitespace-nowrap ${vd.advantageTeam === "A" ? "bg-emerald-600 text-white border-emerald-500" : btnNeutral}`,
									children: ["ADV ", shortA]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled,
									onClick: () => submitEvent({
										type: "SET_ADVANTAGE",
										team: vd.advantageTeam === "B" ? null : "B"
									}, `Advantage ${shortB}`, "Volleyball"),
									className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 whitespace-nowrap ${vd.advantageTeam === "B" ? "bg-emerald-600 text-white border-emerald-500" : btnNeutral}`,
									children: ["ADV ", shortB]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs px-2.5 py-1 rounded border border-slate-700/60 whitespace-nowrap",
									children: [
										"Set ",
										vd.currentSet,
										"/",
										vd.bestOfSets,
										vd.isDeuce && !vd.advantageTeam ? " · DEUCE" : ""
									]
								})
							] });
						})()
					})
				]
			}),
			sport === "Other" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5",
				children: [(roster.teamA.length > 0 || roster.teamB.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
						compact: true,
						themeVariant,
						value: quickPlayerA,
						onChange: (name) => setQuickPlayerA(name),
						players: roster.teamA,
						placeholder: `${shortA} player (optional)`,
						emptyOptionLabel: `-- ${shortA} Player (Optional) --`,
						ariaLabel: `${shortA} player`
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
						compact: true,
						themeVariant,
						value: quickPlayerB,
						onChange: (name) => setQuickPlayerB(name),
						players: roster.teamB,
						placeholder: `${shortB} player (optional)`,
						emptyOptionLabel: `-- ${shortB} Player (Optional) --`,
						ariaLabel: `${shortB} player`
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => {
								const pName = quickPlayerA.trim();
								submitPatch({
									teamAScore: (scoreRef.current?.teamAScore ?? score?.teamAScore ?? 0) + 1,
									action: `${shortA} +1${pName ? ` (${pName})` : ""}`
								});
							},
							className: "min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-40",
							children: [
								"+1 ",
								shortA,
								" (",
								score?.teamAScore ?? 0,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => submitPatch({
								teamAScore: Math.max(0, (scoreRef.current?.teamAScore ?? score?.teamAScore ?? 0) - 1),
								action: `${shortA} -1`
							}),
							className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 ${btnNeutral}`,
							children: "-1"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => {
								const pName = quickPlayerB.trim();
								submitPatch({
									teamBScore: (scoreRef.current?.teamBScore ?? score?.teamBScore ?? 0) + 1,
									action: `${shortB} +1${pName ? ` (${pName})` : ""}`
								});
							},
							className: "min-h-[42px] px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold disabled:opacity-40",
							children: [
								"+1 ",
								shortB,
								" (",
								score?.teamBScore ?? 0,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: terminalBusy || matchCompletionLock.locked,
							onClick: () => submitPatch({
								teamBScore: Math.max(0, (scoreRef.current?.teamBScore ?? score?.teamBScore ?? 0) - 1),
								action: `${shortB} -1`
							}),
							className: `min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 ${btnNeutral}`,
							children: "-1"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: wicketModalOpen,
				onClose: () => setWicketModalOpen(false),
				title: "Record Wicket",
				subtitle: `Striker: ${cricketDetails.batsman1 || "Current Striker"}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Dismissal Type"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: wicketType,
							onChange: (e) => setWicketType(e.target.value),
							className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900",
							children: WICKET_TYPES.map((wt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: wt,
								children: wt.replace(/_/g, " ")
							}, wt))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Next Batsman / Incoming Batter (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: newBatsman,
							onChange: (name) => setNewBatsman(name),
							players: battingRoster,
							placeholder: "Select or type next batsman",
							emptyOptionLabel: "-- Select next batsman (Optional) --",
							ariaLabel: "Incoming New Batter"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setWicketModalOpen(false),
								className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busy,
								onClick: async () => {
									const s = quickStriker.trim() || cricketDetails.batsman1 || "";
									const ns = quickNonStriker.trim() || cricketDetails.batsman2 || "";
									const bw = quickBowler.trim() || cricketDetails.bowler || "";
									await submitEvent({
										type: "WICKET",
										wicketType,
										dismissedPlayer: s || void 0,
										newBatsman: newBatsman.trim() || void 0,
										striker: s || void 0,
										nonStriker: ns || void 0,
										bowler: bw || void 0
									}, `Wicket (${wicketType.replace(/_/g, " ")})`, "Cricket", {
										playerId: findDbPlayerId(s, battingRoster),
										playerName: s || void 0,
										assistPlayerId: findDbPlayerId(bw, bowlingRoster),
										assistPlayerName: bw || void 0
									});
									setWicketModalOpen(false);
								},
								className: "min-h-[40px] px-4 py-2 text-xs font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50",
								children: "Confirm Wicket"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: secondInningsOpen,
				onClose: () => setSecondInningsOpen(false),
				title: "Start 2nd Innings",
				subtitle: `Chasing Target: ${cricketChase.target || cricketDetails.teamARuns + 1} · All player fields optional`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Opening Striker (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: secondBatter1,
							onChange: (name) => setSecondBatter1(name),
							players: secondBattingRoster,
							placeholder: "Opening striker (optional)",
							emptyOptionLabel: "-- Select striker (Optional) --",
							ariaLabel: "Opening Striker"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Opening Non-Striker (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: secondBatter2,
							onChange: (name) => setSecondBatter2(name),
							players: secondBattingRoster,
							placeholder: "Non-striker (optional)",
							emptyOptionLabel: "-- Select non-striker (Optional) --",
							ariaLabel: "Opening Non-Striker"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Opening Bowler (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: secondBowler,
							onChange: (name) => setSecondBowler(name),
							players: secondBowlingRoster,
							placeholder: "Opening bowler (optional)",
							emptyOptionLabel: "-- Select bowler (Optional) --",
							ariaLabel: "Opening Bowler"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSecondInningsOpen(false),
								className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busy,
								onClick: handleStartSecondInnings,
								className: "min-h-[40px] px-4 py-2 text-xs font-bold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: "Start Chase"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: subModalOpen,
				onClose: () => setSubModalOpen(false),
				title: "Substitute Player",
				subtitle: "Swap an active player from the team list and update Active Players live.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Slot"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-3 gap-2",
							children: [
								{
									id: "STRIKER",
									label: "Striker",
									current: quickStriker || cricketDetails.batsman1 || ""
								},
								{
									id: "NON_STRIKER",
									label: "Non-Striker",
									current: quickNonStriker || cricketDetails.batsman2 || ""
								},
								{
									id: "BOWLER",
									label: "Bowler",
									current: quickBowler || cricketDetails.bowler || ""
								}
							].map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setSubRole(slot.id);
									setSubOut(slot.current);
									setSubIn("");
								},
								className: `min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold ${subRole === slot.id ? "bg-violet-600 text-white border-violet-600" : "bg-white text-slate-700 border-slate-300"}`,
								children: slot.label
							}, slot.id))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Player Out"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: subOut,
							onChange: (name) => setSubOut(name),
							players: subRole === "BOWLER" ? bowlingRoster : battingRoster,
							placeholder: "Player swapped out",
							emptyOptionLabel: "-- Select outgoing player --",
							ariaLabel: "Player Out"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Substitute In"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: subIn,
							onChange: (name) => setSubIn(name),
							players: subRole === "BOWLER" ? bowlingRoster : battingRoster,
							placeholder: "Select substitute from team",
							emptyOptionLabel: "-- Select substitute player --",
							ariaLabel: "Substitute In"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Reason (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 80,
							value: subReason,
							onChange: (e) => setSubReason(e.target.value),
							placeholder: "e.g. Injury / Tactical",
							className: "w-full min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSubModalOpen(false),
								className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: terminalBusy || !subIn.trim(),
								onClick: async () => {
									const subTeamSide = subRole === "BOWLER" ? cricketDetails.battingTeam === "A" ? "B" : "A" : cricketDetails.battingTeam;
									const pool = subRole === "BOWLER" ? bowlingRoster : battingRoster;
									await submitEvent({
										type: "SUBSTITUTE_PLAYER",
										team: subTeamSide,
										role: subRole,
										playerOut: subOut.trim(),
										playerIn: subIn.trim(),
										...subReason.trim() ? { reason: subReason.trim() } : {}
									}, `Subbed in ${subIn.trim()}`, "Cricket", {
										playerId: findDbPlayerId(subIn, pool),
										playerName: subIn.trim(),
										assistPlayerId: findDbPlayerId(subOut, pool),
										assistPlayerName: subOut.trim() || void 0
									});
									setSubModalOpen(false);
								},
								className: "min-h-[40px] px-4 py-2 text-xs font-bold text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:opacity-50",
								children: "Confirm Substitution"
							})]
						})
					]
				})
			})
		]
	});
}
// src/components/admin/RealtimeDiagnosticsDrawer.tsx
function RealtimeDiagnosticsDrawer({ open, onClose }) {
	const diag = useRealtimeDiagnostics();
	const [pinging, setPinging] = (0, import_react.useState)(false);
	const [pingError, setPingError] = (0, import_react.useState)(null);
	async function handlePing() {
		try {
			setPinging(true);
			setPingError(null);
			await measureSocketRtt(getSocketClient());
		} catch (err) {
			setPingError(err?.message || "Ping failed");
		} finally {
			setPinging(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Real-Time Sync & Latency Diagnostics",
		subtitle: "Inspect WebSocket transport, MongoDB server timing, and live Admin-to-Viewer/OBS delivery.",
		maxWidthClass: "max-w-3xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-medium text-slate-500",
									children: "Socket Status"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900",
									children: [diag.socketConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4 text-emerald-600 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-4 h-4 text-red-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: diag.socketConnected ? "Connected" : "Disconnected" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 uppercase",
									children: [
										diag.transport,
										" · Reconnects: ",
										diag.reconnectCount
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-medium text-slate-500",
									children: "WS Ping RTT"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1 text-lg font-mono font-bold tabular-nums text-slate-900",
									children: diag.lastPingRttMs !== null ? `${diag.lastPingRttMs} ms` : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handlePing,
									disabled: pinging || !diag.socketConnected,
									className: "mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-500 disabled:opacity-45",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3 h-3 ${pinging ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pinging ? "Pinging..." : "Measure RTT" })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-medium text-slate-500",
									children: "API / DB Latency"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1 text-lg font-mono font-bold tabular-nums text-slate-900",
									children: diag.lastApiLatencyMs !== null ? `${diag.lastApiLatencyMs} ms` : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-0.5 text-[11px] font-mono tabular-nums text-slate-500",
									children: ["Server DB: ", diag.lastServerDbMs !== null ? `${diag.lastServerDbMs} ms` : "Enable trace"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-medium text-slate-500",
									children: "Socket Delivery"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-1 text-lg font-mono font-bold tabular-nums text-slate-900",
									children: diag.lastSocketDeliveryMs !== null ? `${diag.lastSocketDeliveryMs} ms` : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-0.5 text-[11px] font-mono tabular-nums text-slate-500",
									children: ["OBS Ack: ", diag.lastObsDeliveryMs !== null ? `${diag.lastObsDeliveryMs} ms` : "—"]
								})
							]
						})
					]
				}),
				pingError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700",
					children: pingError
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: diag.deepTracingEnabled,
							onChange: (e) => setDeepTracingEnabled(e.target.checked),
							className: "w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Attach per-click server timing trace (x-maidan-diag)" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => clearDiagTraces(),
						disabled: diag.traces.length === 0,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-45",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Clear Log" })]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border border-slate-200 rounded-lg overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5 text-indigo-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Recent Scoring & Sync Events" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] font-mono tabular-nums text-slate-500",
							children: [diag.traces.length, " recorded"]
						})]
					}), diag.traces.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-6 text-center text-xs text-slate-500",
						children: "Trigger any score button to inspect local optimistic update, API round-trip, MongoDB latency, and socket propagation timing."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto max-h-64 overflow-y-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-slate-200 bg-slate-50/70 text-[11px] text-slate-500",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-3 font-semibold",
										children: "Action"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 font-semibold text-right",
										children: "UI"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 font-semibold text-right",
										children: "API"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 font-semibold text-right",
										children: "DB"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 font-semibold text-right",
										children: "Socket"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-3 font-semibold text-right",
										children: "Status"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100 font-mono tabular-nums",
								children: diag.traces.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-3 font-sans text-slate-800 max-w-[200px] truncate",
											title: t.action,
											children: t.action
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-2 text-right text-emerald-700",
											children: t.uiOptimisticMs !== null ? `${t.uiOptimisticMs}ms` : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-2 text-right text-slate-800",
											children: t.apiLatencyMs !== null ? `${t.apiLatencyMs}ms` : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-2 text-right text-slate-600",
											children: t.serverDbMs !== null ? `${t.serverDbMs}ms` : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-2 text-right text-indigo-600",
											children: t.socketDeliveryMs !== null ? `${t.socketDeliveryMs}ms` : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 px-3 text-right font-sans font-semibold",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: t.status === "synced" ? "text-emerald-600" : t.status === "error" ? "text-red-600" : t.status === "queued" ? "text-amber-600" : "text-slate-500",
												children: t.status === "synced" ? "Synced" : t.status === "queued" ? "Offline Queue" : t.status === "error" ? "Rolled Back" : "Pending"
											})
										})
									]
								}, t.traceId))
							})]
						})
					})]
				})
			]
		})
	});
}
export { subscribePendingScoreCount as a, applyOptimisticStructuredEvent as c, getPendingScoreCount as i, makeClientEventId as l, QuickLiveScoreControls as n, applyOptimisticKabaddiEngineEvent as o, enqueueScoreMutation as r, applyOptimisticPatch as s, RealtimeDiagnosticsDrawer as t, PlayerPickerField as u };
