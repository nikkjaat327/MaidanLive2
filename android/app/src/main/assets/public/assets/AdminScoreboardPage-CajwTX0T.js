import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $ as SlidersVertical, $i as require_react, At as Plus, Br as Coins, Bt as Pause, Cn as LoaderCircle, D as Trophy, Dt as Radio, E as Tv, Fi as Award, Gn as History, Hi as ArrowLeftRight, Ht as PanelRightClose, J as Sparkles, Mt as Play, Nn as Layers, O as TriangleAlert, P as Timer, Q as SlidersHorizontal, Qi as Activity, Sr as EyeOff, Ur as CloudOff, Vt as PanelRightOpen, Wr as Clock, _t as Save, at as Shield, bn as Lock, bt as RotateCcw, fi as ChartColumn, ft as Settings2, gr as Flag, h as Users, hr as Flame, j as Trash2, k as TrendingUp, li as Check, mt as Send, o as Wifi, ot as ShieldCheck, qr as ClipboardList, r as Zap, ri as CircleCheck, sn as MessageSquarePlus, st as ShieldAlert, w as Undo2, wt as RefreshCw, xn as LockOpen, xr as Eye, y as UserPlus, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { A as EmptyState, Bn as pickFresherOverlayConfig, Cr as normalizeBroadcast, Ct as engagementService, Fn as computeOverlayMetrics, It as offlineScoreService, Nr as usePullToRefresh, Sr as LiveStreamPlayer, Tr as scoreboardService, Vt as TeamAvatar, _n as DEFAULT_OVERLAY_CONFIG, d as Modal, jt as FeedbackBanner, kt as useOnlineStatus, on as validateMatchResult, rn as STANDARD_MATCH_STATUSES, wr as useScoreboard, zn as normalizeOverlayConfig } from "./index-qbwMYAnc.js";
import { c as completeScoreTraceApi, p as startScoreTrace, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { a as BroadcastScoreboard, c as useLiveStream, n as extractCommentaryFeedEntries, o as CricketScorecardPanel, s as ScoreboardSummary, t as KabaddiWinnerScreen } from "./KabaddiWinnerScreen-DGRzazm_.js";
import { a as setStickyMatchId, i as resolveStickyOrPreferredMatch, n as clearStickyMatchId } from "./activeMatchSelection-C0xs_aRD.js";
import { t as StreamStatusIndicator } from "./StreamStatusIndicator-XsrqRpOb.js";
import { i as isMatchPreparedDraft } from "./broadcastWorkflow-DFaWK312.js";
import { r as resolveTeamId } from "./dedupe-BJFKg7vu.js";
import { n as KabaddiCourtDots, t as LiveScoreboardView } from "./LiveScoreboardView-ClvnkW3-.js";
import { a as applyKabaddiAction, c as createDefaultKabaddiScorerSettings, d as hasKabaddiScoringStarted, f as normalizeKabaddiDetails, i as hasFootballScoringStarted, l as createDefaultKabaddiViewerSettings, n as applyFootballAction, r as createInitialFootballDetails, s as computeEffectiveKabaddiClock, t as KabaddiAnimations, u as createInitialKabaddiDetails } from "./KabaddiAnimations-BRNSeMJ_.js";
import { a as Bar, c as ReferenceLine, d as ResponsiveContainer, i as XAxis, l as Cell, n as BarChart, o as Area, r as YAxis, s as CartesianGrid, t as AreaChart, u as Tooltip } from "./ui-vendor-BJa1GZWm.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CE4nGXKF.js";
import { a as createInitialCricketDetails, c as formatCricketOvers, d as getCurrentOverBalls, g as normalizeCricketDetails, h as isCricketScoringLocked, i as computeCricketChaseState, m as hasCricketScoringStarted, n as applyCricketAction, o as deriveCricketBattingTeamFromToss, t as CRICKET_OVER_PRESETS } from "./cricketScoring-C4pU0HTA.js";
import { a as subscribePendingScoreCount, c as applyOptimisticStructuredEvent, i as getPendingScoreCount, l as makeClientEventId$2, n as QuickLiveScoreControls, o as applyOptimisticKabaddiEngineEvent, r as enqueueScoreMutation, s as applyOptimisticPatch, t as RealtimeDiagnosticsDrawer, u as PlayerPickerField } from "./RealtimeDiagnosticsDrawer-BsCdl5vB.js";
import { i as mergeMatchRoster } from "./sportPositions-DW12TgEn.js";
import { a as getVolleyballSetTargets, c as normalizeVolleyballDetails, i as getVolleyballCompletionEligibility, l as validateVolleyballRules, n as applyVolleyballAction, o as hasVolleyballScoringStarted, r as createInitialVolleyballDetails, s as isVolleyballScoringLocked, t as VOLLEYBALL_SET_PRESETS } from "./volleyballScoring-CIjS47Ym.js";
import { t as MatchHighlightsManager } from "./MatchHighlightsManager-Dw-JfUWA.js";
import { t as computeLiveMvpCandidates } from "./liveMvp-B7FtDZDV.js";
import { t as isMatchCompletedLocked } from "./matchCompletionLock-DZJ9rMiT.js";
import { n as triggerScorerHaptic } from "./haptics-DdpXvzSq.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as useBroadcastEventQueue } from "./useBroadcastEventQueue-BdBcGPfw.js";
// src/components/scoreboard/broadcast/BroadcastScoreboardOverlay.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var BroadcastScoreboardOverlay = (0, import_react.memo)(function BroadcastScoreboardOverlay({ stream, score, compact = false, layoutMode = "landscape", activeEventItem = null, isEventExiting = false, eventPhase, overlayConfig }) {
	const resultDeclared = Boolean(score.resultStatus && score.resultStatus !== "NOT_DECLARED");
	const overlayCfg = (0, import_react.useMemo)(() => normalizeOverlayConfig(overlayConfig || stream.overlayConfig), [overlayConfig, stream.overlayConfig]);
	const isKabaddi = score.sportType === "Kabaddi" || stream.gameName === "Kabaddi";
	const kabaddiDetails = (0, import_react.useMemo)(() => isKabaddi ? normalizeKabaddiDetails(score.sportSpecificDetails) : null, [isKabaddi, score.sportSpecificDetails]);
	const isClockActive = Boolean(kabaddiDetails && !kabaddiDetails.matchCompleted && (kabaddiDetails.clock.status === "RUNNING" || kabaddiDetails.clock.status === "EXTRA_TIME" || kabaddiDetails.clock.status === "BREAK" || kabaddiDetails.clock.timeoutActive || kabaddiDetails.clock.raidRunning || kabaddiDetails.doOrDie.active || Boolean(kabaddiDetails.lastAllOut?.triggeredAtIso)));
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		if (!isClockActive) return;
		setNowMs(Date.now());
		const id = window.setInterval(() => setNowMs(Date.now()), 500);
		return () => window.clearInterval(id);
	}, [isClockActive]);
	const normalized = (0, import_react.useMemo)(() => normalizeBroadcast(stream, score, nowMs), [
		stream,
		score,
		nowMs
	]);
	const kabaddiEff = (0, import_react.useMemo)(() => kabaddiDetails ? computeEffectiveKabaddiClock(kabaddiDetails, nowMs) : null, [kabaddiDetails, nowMs]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-overlay-mode": layoutMode,
		className: "flex flex-col items-stretch w-full gap-1 max-w-full",
		children: [
			kabaddiDetails && kabaddiEff && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiAnimations, {
				streamId: stream.id,
				teamAName: stream.teamAName || "Team A",
				teamBName: stream.teamBName || "Team B",
				doOrDie: kabaddiDetails.doOrDie,
				doOrDieVisible: kabaddiEff.doOrDieVisible,
				doOrDieRemainingSec: kabaddiEff.doOrDieRemainingSec,
				lastAllOut: kabaddiDetails.lastAllOut,
				allOutDurationSec: kabaddiDetails.rules.allOutBannerDurationSec,
				timeoutActive: kabaddiDetails.clock.timeoutActive,
				timeoutTeam: kabaddiDetails.clock.timeoutTeam,
				timeoutRemainingSec: kabaddiEff.timeoutRemainingSec,
				displaySettings: kabaddiDetails.viewerDisplaySettings,
				compact: true,
				showTimer: false
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastScoreboard, {
				broadcast: normalized,
				compact,
				layoutMode,
				hideSubStrip: compact,
				className: "w-full",
				activeEventItem,
				isEventExiting,
				eventPhase,
				overlayConfig: overlayCfg
			}),
			resultDeclared && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] sm:text-[11px] font-bold tracking-wide shadow-md max-w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3 h-3 shrink-0" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "uppercase shrink-0",
						children: score.resultStatus === "DECLARED" ? "WINNER" : score.resultStatus === "DRAW" ? "DRAW" : score.resultStatus === "TIE" ? "TIE" : "NO RESULT"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate font-semibold",
						children: score.resultDescription || score.winnerTeamName
					})
				]
			}),
			overlayCfg.liveMvpVisible && overlayCfg.liveMvpPlayerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-slate-950/90 border border-amber-400/50 text-white text-[10px] sm:text-[11px] font-semibold shadow-md max-w-full",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AwardIcon, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "uppercase text-amber-300 font-bold shrink-0",
						children: overlayCfg.liveMvpLabel || "LIVE MVP"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate font-bold",
						children: overlayCfg.liveMvpPlayerName
					}),
					overlayCfg.liveMvpStatsLine && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "truncate font-mono text-slate-300",
						children: ["· ", overlayCfg.liveMvpStatsLine]
					})
				]
			})
		]
	});
});
function AwardIcon() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3 h-3 text-amber-400 shrink-0" });
}
// src/utils/scoringMomentum.ts
function formatClock(iso) {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	return d.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	});
}
function toNum(val, fallback = 0) {
	return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}
function computeRunRate(runs, balls) {
	if (balls <= 0) return null;
	return Number((runs / balls * 6).toFixed(2));
}
function buildMomentumTimeline(history, score) {
	if (!Array.isArray(history) || history.length === 0) return [];
	const scoreHistoryOnly = history.filter((item) => !item.entryType || item.entryType === "SCORE_UPDATE");
	if (scoreHistoryOnly.length === 0) return [];
	const resetIdx = scoreHistoryOnly.findIndex((item) => item.action.toLowerCase().includes("scoreboard reset to zero"));
	const activeHistoryNewestFirst = resetIdx >= 0 ? scoreHistoryOnly.slice(0, resetIdx) : scoreHistoryOnly;
	if (activeHistoryNewestFirst.length === 0) return [];
	const chronological = [...activeHistoryNewestFirst].reverse();
	const points = [];
	const firstPrev = chronological[0].previousScore || {};
	const firstPrevDetails = firstPrev.sportSpecificDetails || {};
	const startBallsA = toNum(firstPrevDetails.teamABalls);
	const startBallsB = toNum(firstPrevDetails.teamBBalls);
	const startScoreA = toNum(firstPrev.teamAScore);
	const startScoreB = toNum(firstPrev.teamBScore);
	points.push({
		index: 0,
		label: "Start",
		timeLabel: formatClock(chronological[0].createdAt),
		timestamp: chronological[0].createdAt,
		teamAScore: startScoreA,
		teamBScore: startScoreB,
		deltaA: 0,
		deltaB: 0,
		leadMargin: startScoreA - startScoreB,
		runRateA: computeRunRate(startScoreA, startBallsA),
		runRateB: computeRunRate(startScoreB, startBallsB),
		teamABalls: startBallsA,
		teamBBalls: startBallsB,
		teamAWickets: toNum(firstPrevDetails.teamAWickets),
		teamBWickets: toNum(firstPrevDetails.teamBWickets),
		isWicket: false,
		action: "Match baseline"
	});
	chronological.forEach((item, idx) => {
		const prev = item.previousScore || {};
		const next = item.updatedScore || {};
		const prevDetails = prev.sportSpecificDetails || {};
		const nextDetails = next.sportSpecificDetails || {};
		const prevA = toNum(prev.teamAScore);
		const prevB = toNum(prev.teamBScore);
		const nextA = toNum(next.teamAScore);
		const nextB = toNum(next.teamBScore);
		const prevWicketsA = toNum(prevDetails.teamAWickets);
		const prevWicketsB = toNum(prevDetails.teamBWickets);
		const nextWicketsA = toNum(nextDetails.teamAWickets);
		const nextWicketsB = toNum(nextDetails.teamBWickets);
		const ballsA = toNum(nextDetails.teamABalls);
		const ballsB = toNum(nextDetails.teamBBalls);
		const isWicket = nextWicketsA > prevWicketsA || nextWicketsB > prevWicketsB || item.action.toLowerCase().includes("wicket");
		points.push({
			index: idx + 1,
			label: `#${idx + 1}`,
			timeLabel: formatClock(item.createdAt),
			timestamp: item.createdAt,
			teamAScore: nextA,
			teamBScore: nextB,
			deltaA: nextA - prevA,
			deltaB: nextB - prevB,
			leadMargin: nextA - nextB,
			runRateA: computeRunRate(nextA, ballsA),
			runRateB: computeRunRate(nextB, ballsB),
			teamABalls: ballsA,
			teamBBalls: ballsB,
			teamAWickets: nextWicketsA,
			teamBWickets: nextWicketsB,
			isWicket,
			action: item.action
		});
	});
	if (score && points.length > 0) {
		const last = points[points.length - 1];
		if (last.teamAScore !== score.teamAScore || last.teamBScore !== score.teamBScore) {
			const details = score.sportSpecificDetails || {};
			const ballsA = toNum(details.teamABalls);
			const ballsB = toNum(details.teamBBalls);
			points.push({
				index: points.length,
				label: `#${points.length}`,
				timeLabel: formatClock(score.lastUpdatedAt),
				timestamp: score.lastUpdatedAt,
				teamAScore: score.teamAScore,
				teamBScore: score.teamBScore,
				deltaA: score.teamAScore - last.teamAScore,
				deltaB: score.teamBScore - last.teamBScore,
				leadMargin: score.teamAScore - score.teamBScore,
				runRateA: computeRunRate(score.teamAScore, ballsA),
				runRateB: computeRunRate(score.teamBScore, ballsB),
				teamABalls: ballsA,
				teamBBalls: ballsB,
				teamAWickets: toNum(details.teamAWickets),
				teamBWickets: toNum(details.teamBWickets),
				isWicket: false,
				action: "Live scoreboard state"
			});
		}
	}
	return points;
}
function buildBurstSeries(timeline, sportType) {
	const updates = timeline.slice(1);
	if (updates.length === 0) return {
		mode: "events",
		data: []
	};
	if (sportType === "Cricket") {
		if (updates.some((p) => p.teamABalls > 0 || p.teamBBalls > 0)) {
			const overMap = /* @__PURE__ */ new Map();
			for (const point of updates) {
				const activeBalls = point.deltaA > 0 || point.deltaB === 0 && point.teamABalls >= point.teamBBalls ? point.teamABalls : point.teamBBalls;
				const overNum = activeBalls > 0 ? Math.floor((activeBalls - 1) / 6) + 1 : 1;
				const key = `Ov ${overNum}`;
				const existing = overMap.get(key) || {
					label: key,
					teamADelta: 0,
					teamBDelta: 0,
					wickets: 0,
					action: `Over ${overNum} summary`,
					timeLabel: point.timeLabel
				};
				existing.teamADelta += Math.max(0, point.deltaA);
				existing.teamBDelta += Math.max(0, point.deltaB);
				if (point.isWicket) existing.wickets += 1;
				existing.timeLabel = point.timeLabel;
				overMap.set(key, existing);
			}
			const overs = Array.from(overMap.values());
			if (overs.length > 0) return {
				mode: "overs",
				data: overs.slice(-16)
			};
		}
	}
	return {
		mode: "events",
		data: updates.slice(-20).map((point) => ({
			label: point.label,
			teamADelta: point.deltaA,
			teamBDelta: point.deltaB,
			wickets: point.isWicket ? 1 : 0,
			action: point.action,
			timeLabel: point.timeLabel
		}))
	};
}
function computeMomentumSummary(timeline, score, teamAName, teamBName) {
	const updates = timeline.slice(1);
	const diff = (score?.teamAScore ?? timeline[timeline.length - 1]?.teamAScore ?? 0) - (score?.teamBScore ?? timeline[timeline.length - 1]?.teamBScore ?? 0);
	const leadTeam = diff > 0 ? "A" : diff < 0 ? "B" : "TIED";
	const leadValue = Math.abs(diff);
	const leadText = leadTeam === "TIED" ? "Scores Level" : `${leadTeam === "A" ? teamAName : teamBName} +${leadValue}`;
	const recentWindow = updates.slice(-5);
	const recentTeamAGain = recentWindow.reduce((sum, p) => sum + p.deltaA, 0);
	const recentTeamBGain = recentWindow.reduce((sum, p) => sum + p.deltaB, 0);
	let recentMomentumText = "Even Run";
	if (recentTeamAGain > recentTeamBGain) recentMomentumText = `${teamAName} +${recentTeamAGain} vs +${recentTeamBGain}`;
	else if (recentTeamBGain > recentTeamAGain) recentMomentumText = `${teamBName} +${recentTeamBGain} vs +${recentTeamAGain}`;
	else if (recentWindow.length > 0) recentMomentumText = `Even (+${recentTeamAGain} each)`;
	let peakLeadA = 0;
	let peakLeadB = 0;
	let largestSingleBurst = 0;
	let largestBurstLabel = "None yet";
	for (const point of timeline) {
		if (point.leadMargin > peakLeadA) peakLeadA = point.leadMargin;
		if (point.leadMargin < 0 && Math.abs(point.leadMargin) > peakLeadB) peakLeadB = Math.abs(point.leadMargin);
		if (point.deltaA > largestSingleBurst) {
			largestSingleBurst = point.deltaA;
			largestBurstLabel = `${teamAName} (+${point.deltaA})`;
		}
		if (point.deltaB > largestSingleBurst) {
			largestSingleBurst = point.deltaB;
			largestBurstLabel = `${teamBName} (+${point.deltaB})`;
		}
	}
	let cricketCrr = null;
	if (score?.sportType === "Cricket") {
		const details = score.sportSpecificDetails || {};
		const battingTeam = details.battingTeam === "B" ? "B" : "A";
		const crr = computeRunRate(battingTeam === "A" ? toNum(details.teamARuns) : toNum(details.teamBRuns), battingTeam === "A" ? toNum(details.teamABalls) : toNum(details.teamBBalls));
		if (crr !== null) cricketCrr = `${crr.toFixed(2)} RPO`;
	}
	return {
		totalUpdates: updates.length,
		leadTeam,
		leadValue,
		leadText,
		recentTeamAGain,
		recentTeamBGain,
		recentMomentumText,
		peakLeadA,
		peakLeadB,
		largestSingleBurst,
		largestBurstLabel,
		cricketCrr
	};
}
// src/components/scoreboard/ScoreMomentumCharts.tsx
var TEAM_A_COLOR = "#059669";
var TEAM_B_COLOR = "#2563eb";
function ScoreMomentumCharts({ stream, score, history }) {
	const [chartMode, setChartMode] = (0, import_react.useState)("trend");
	const sport = score?.sportType || stream.gameName || "Other";
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const timeline = (0, import_react.useMemo)(() => buildMomentumTimeline(history, score), [history, score]);
	const burstSeries = (0, import_react.useMemo)(() => buildBurstSeries(timeline, sport), [timeline, sport]);
	const summary = (0, import_react.useMemo)(() => computeMomentumSummary(timeline, score, teamA, teamB), [
		timeline,
		score,
		teamA,
		teamB
	]);
	const hasData = timeline.length >= 2;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Real-Time Scoring Momentum and Performance Trends",
		className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-4 sm:px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "w-4 h-4 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-slate-900 truncate",
							children: "Scoring Momentum & Match Trends"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sport }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								children: "·"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono tabular-nums",
								children: [
									summary.totalUpdates,
									" live update",
									summary.totalUpdates === 1 ? "" : "s",
									" tracked"
								]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "tablist",
					"aria-label": "Momentum visualization mode",
					className: "flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							role: "tab",
							"aria-selected": chartMode === "trend",
							onClick: () => setChartMode("trend"),
							className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${chartMode === "trend" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Score Trend" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							role: "tab",
							"aria-selected": chartMode === "lead",
							onClick: () => setChartMode("lead"),
							className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${chartMode === "lead" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lead Swing" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							role: "tab",
							"aria-selected": chartMode === "bursts",
							onClick: () => setChartMode("bursts"),
							className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${chartMode === "bursts" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: burstSeries.mode === "overs" ? "Over Breakdown" : "Scoring Bursts" })]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border-b border-slate-200",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 bg-slate-50/90",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-500",
							children: "Current Advantage"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5 truncate",
							children: summary.leadText
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 bg-slate-50/90",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-500",
							children: "Last 5 Updates"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5 truncate",
							children: summary.recentMomentumText
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 bg-slate-50/90",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-500",
							children: "Peak Margin"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5 truncate",
							children: [
								teamA.split(" ")[0],
								" +",
								summary.peakLeadA,
								" · ",
								teamB.split(" ")[0],
								" +",
								summary.peakLeadB
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 bg-slate-50/90",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-500",
							children: summary.cricketCrr ? "Current Run Rate" : "Top Single Burst"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5 truncate",
							children: summary.cricketCrr || summary.largestBurstLabel
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-4 sm:p-5",
				children: !hasData ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "h-[240px] flex flex-col items-center justify-center text-center px-4 border border-dashed border-slate-200 rounded-lg bg-slate-50/50",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "w-6 h-6 text-slate-400 mb-2" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-slate-800",
							children: "Waiting for scoring activity"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 max-w-md mt-1",
							children: "Record score updates below to plot real-time cumulative progression, lead swings, and scoring momentum for this match."
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 font-medium text-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-2.5 h-2.5 rounded-xs shrink-0",
									style: { backgroundColor: TEAM_A_COLOR }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate max-w-[160px]",
									children: teamA
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 font-medium text-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-2.5 h-2.5 rounded-xs shrink-0",
									style: { backgroundColor: TEAM_B_COLOR }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate max-w-[160px]",
									children: teamB
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] text-slate-400",
							children: chartMode === "trend" ? "Cumulative score across match updates" : chartMode === "lead" ? `Positive = ${teamA} lead · Negative = ${teamB} lead` : burstSeries.mode === "overs" ? "Runs scored per over" : "Points added per scoring event"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-full h-[260px] sm:h-[290px] min-w-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
							width: "100%",
							height: "100%",
							children: chartMode === "trend" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AreaChart, {
								data: timeline,
								margin: {
									top: 8,
									right: 12,
									left: -12,
									bottom: 0
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
										id: "maidanTeamAGradient",
										x1: "0",
										y1: "0",
										x2: "0",
										y2: "1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
											offset: "5%",
											stopColor: TEAM_A_COLOR,
											stopOpacity: .22
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
											offset: "95%",
											stopColor: TEAM_A_COLOR,
											stopOpacity: .02
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
										id: "maidanTeamBGradient",
										x1: "0",
										y1: "0",
										x2: "0",
										y2: "1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
											offset: "5%",
											stopColor: TEAM_B_COLOR,
											stopOpacity: .2
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
											offset: "95%",
											stopColor: TEAM_B_COLOR,
											stopOpacity: .02
										})]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "#e2e8f0",
										vertical: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "label",
										tick: {
											fontSize: 11,
											fill: "#64748b"
										},
										tickLine: false,
										axisLine: { stroke: "#cbd5e1" }
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										allowDecimals: false,
										tick: {
											fontSize: 11,
											fill: "#64748b"
										},
										tickLine: false,
										axisLine: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { content: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendTooltip, {
										teamA,
										teamB,
										mode: "trend"
									}) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
										type: "monotone",
										dataKey: "teamAScore",
										name: teamA,
										stroke: TEAM_A_COLOR,
										strokeWidth: 2.5,
										fill: "url(#maidanTeamAGradient)",
										dot: (dotProps) => {
											if ((dotProps?.payload)?.isWicket) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
												cx: dotProps.cx,
												cy: dotProps.cy,
												r: 4,
												fill: "#dc2626",
												stroke: "#ffffff",
												strokeWidth: 1.5
											}, `wicket-${dotProps.index}`);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {}, `dot-a-${dotProps.index}`);
										},
										activeDot: {
											r: 5,
											strokeWidth: 2,
											stroke: "#ffffff"
										},
										isAnimationActive: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
										type: "monotone",
										dataKey: "teamBScore",
										name: teamB,
										stroke: TEAM_B_COLOR,
										strokeWidth: 2.5,
										fill: "url(#maidanTeamBGradient)",
										activeDot: {
											r: 5,
											strokeWidth: 2,
											stroke: "#ffffff"
										},
										isAnimationActive: false
									})
								]
							}) : chartMode === "lead" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: timeline,
								margin: {
									top: 8,
									right: 12,
									left: -12,
									bottom: 0
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "#e2e8f0",
										vertical: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "label",
										tick: {
											fontSize: 11,
											fill: "#64748b"
										},
										tickLine: false,
										axisLine: { stroke: "#cbd5e1" }
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										allowDecimals: false,
										tick: {
											fontSize: 11,
											fill: "#64748b"
										},
										tickLine: false,
										axisLine: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReferenceLine, {
										y: 0,
										stroke: "#64748b",
										strokeWidth: 1
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { content: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendTooltip, {
										teamA,
										teamB,
										mode: "lead"
									}) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "leadMargin",
										radius: 3,
										isAnimationActive: false,
										children: timeline.map((entry, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, { fill: entry.leadMargin >= 0 ? TEAM_A_COLOR : TEAM_B_COLOR }, `lead-${idx}`))
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
								data: burstSeries.data,
								margin: {
									top: 8,
									right: 12,
									left: -12,
									bottom: 0
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
										strokeDasharray: "3 3",
										stroke: "#e2e8f0",
										vertical: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
										dataKey: "label",
										tick: {
											fontSize: 11,
											fill: "#64748b"
										},
										tickLine: false,
										axisLine: { stroke: "#cbd5e1" }
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
										allowDecimals: false,
										tick: {
											fontSize: 11,
											fill: "#64748b"
										},
										tickLine: false,
										axisLine: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReferenceLine, {
										y: 0,
										stroke: "#cbd5e1"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { content: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BurstTooltip, {
										teamA,
										teamB,
										mode: burstSeries.mode
									}) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "teamADelta",
										name: teamA,
										fill: TEAM_A_COLOR,
										radius: [
											4,
											4,
											0,
											0
										],
										isAnimationActive: false
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
										dataKey: "teamBDelta",
										name: teamB,
										fill: TEAM_B_COLOR,
										radius: [
											4,
											4,
											0,
											0
										],
										isAnimationActive: false
									})
								]
							})
						})
					})]
				})
			})
		]
	});
}
function TrendTooltip({ active, payload, teamA, teamB, mode }) {
	if (!active || !payload || payload.length === 0) return null;
	const point = payload[0]?.payload;
	if (!point) return null;
	const marginText = point.leadMargin === 0 ? "Tied" : point.leadMargin > 0 ? `${teamA} +${point.leadMargin}` : `${teamB} +${Math.abs(point.leadMargin)}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-slate-950 text-white border border-slate-800 rounded-lg px-3 py-2.5 text-xs shadow-lg max-w-[240px]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3 text-slate-400 font-mono tabular-nums mb-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: point.label }), point.timeLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: point.timeLabel })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold text-white mb-2 leading-snug",
				children: point.action
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1 font-mono tabular-nums",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-emerald-400 truncate",
							children: teamA
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-bold",
							children: [point.teamAScore, point.deltaA !== 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-slate-400 ml-1",
								children: [
									"(",
									point.deltaA > 0 ? `+${point.deltaA}` : point.deltaA,
									")"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-blue-400 truncate",
							children: teamB
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-bold",
							children: [point.teamBScore, point.deltaB !== 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-slate-400 ml-1",
								children: [
									"(",
									point.deltaB > 0 ? `+${point.deltaB}` : point.deltaB,
									")"
								]
							})]
						})]
					}),
					mode === "lead" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-1 mt-1 border-t border-slate-800 flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-400 font-sans",
							children: "Margin"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-bold text-white",
							children: marginText
						})]
					})
				]
			})
		]
	});
}
function BurstTooltip({ active, payload, teamA, teamB, mode }) {
	if (!active || !payload || payload.length === 0) return null;
	const point = payload[0]?.payload;
	if (!point) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-slate-950 text-white border border-slate-800 rounded-lg px-3 py-2.5 text-xs shadow-lg max-w-[230px]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3 text-slate-400 font-mono tabular-nums mb-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: point.label }), point.timeLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: point.timeLabel })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold text-white mb-2 leading-snug",
				children: point.action
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1 font-mono tabular-nums",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-emerald-400 truncate",
							children: teamA
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-bold",
							children: point.teamADelta > 0 ? `+${point.teamADelta}` : point.teamADelta
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-blue-400 truncate",
							children: teamB
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-bold",
							children: point.teamBDelta > 0 ? `+${point.teamBDelta}` : point.teamBDelta
						})]
					}),
					mode === "overs" && point.wickets > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-1 mt-1 border-t border-slate-800 text-red-400 font-semibold",
						children: ["Wickets in over: ", point.wickets]
					})
				]
			})
		]
	});
}
// src/components/scoreboard/MatchResultModal.tsx
function MatchResultModal({ open, onClose, stream, score, players = [], saving, onConfirmSubmit }) {
	const sport = score?.sportType || stream.gameName || "Other";
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const alreadyDeclared = Boolean(score?.resultStatus && score.resultStatus !== "NOT_DECLARED");
	const [resultType, setResultType] = (0, import_react.useState)("");
	const [winningMargin, setWinningMargin] = (0, import_react.useState)("");
	const [resultDescription, setResultDescription] = (0, import_react.useState)("");
	const [mvpPlayerId, setMvpPlayerId] = (0, import_react.useState)("");
	const [mvpPlayerName, setMvpPlayerName] = (0, import_react.useState)("");
	const [finalSummary, setFinalSummary] = (0, import_react.useState)("");
	const [confirmStep, setConfirmStep] = (0, import_react.useState)(false);
	const [localError, setLocalError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (open) {
			setResultType(score?.resultType || "");
			setWinningMargin(score?.winningMargin || "");
			setResultDescription(score?.resultDescription || "");
			setMvpPlayerId(score?.mvpPlayerId || "");
			setMvpPlayerName(score?.mvpPlayerName || "");
			setFinalSummary(score?.finalSummary || "");
			setConfirmStep(false);
			setLocalError(null);
		}
	}, [
		open,
		score?.resultType,
		score?.winningMargin,
		score?.resultDescription,
		score?.mvpPlayerId,
		score?.mvpPlayerName,
		score?.finalSummary
	]);
	const details = score?.sportSpecificDetails || {};
	const scoreA = score?.teamAScore ?? 0;
	const scoreB = score?.teamBScore ?? 0;
	const renderFinalScorePreview = () => {
		if (sport === "Cricket") return `${teamA} ${details.teamARuns ?? scoreA}/${details.teamAWickets ?? 0} (${formatCricketOvers(details.teamABalls ?? 0)} ov) vs ${teamB} ${details.teamBRuns ?? scoreB}/${details.teamBWickets ?? 0} (${formatCricketOvers(details.teamBBalls ?? 0)} ov)${details.isSuperOver ? ` · Super Over: ${details.superOverTeamARuns ?? 0}/${details.superOverTeamAWickets ?? 0} vs ${details.superOverTeamBRuns ?? 0}/${details.superOverTeamBWickets ?? 0}` : ""}`;
		if (sport === "Volleyball") {
			const bestOf = details.bestOfSets ?? 5;
			return `${teamA} ${details.teamASetsWon ?? 0} sets vs ${teamB} ${details.teamBSetsWon ?? 0} sets · Best of ${bestOf} (Set ${details.currentSet ?? 1}: ${scoreA}-${scoreB})`;
		}
		if (sport === "Football" && (details.teamAPenalties > 0 || details.teamBPenalties > 0)) return `${teamA} ${scoreA} - ${scoreB} ${teamB} (Pens: ${details.teamAPenalties}-${details.teamBPenalties})`;
		if (sport === "Kabaddi" && details.isTieBreaker) return `${teamA} ${scoreA} - ${scoreB} ${teamB} (Tie-Breaker: ${details.tieBreakerScoreA ?? 0}-${details.tieBreakerScoreB ?? 0})`;
		return `${teamA} ${scoreA} - ${scoreB} ${teamB}`;
	};
	const options = [{
		value: "TEAM_A_WON",
		label: `${teamA} Won`
	}, {
		value: "TEAM_B_WON",
		label: `${teamB} Won`
	}];
	if (sport === "Football" || sport === "Other") options.push({
		value: "DRAW",
		label: "Match Drawn"
	});
	if (sport === "Cricket" || sport === "Kabaddi" || sport === "Other") options.push({
		value: "TIE",
		label: "Match Tied"
	});
	options.push({
		value: "NO_RESULT",
		label: "No Result"
	});
	options.push({
		value: "ABANDONED",
		label: "Match Abandoned"
	});
	const validation = validateMatchResult({
		sportType: sport,
		resultType,
		teamAName: teamA,
		teamBName: teamB,
		teamAScore: scoreA,
		teamBScore: scoreB,
		sportSpecificDetails: details
	});
	function handleNextStep() {
		if (!resultType) {
			setLocalError("Select an official match outcome before continuing.");
			return;
		}
		if (!validation.valid) {
			setLocalError(validation.error || "Selected result conflicts with current match scores.");
			return;
		}
		setLocalError(null);
		setConfirmStep(true);
	}
	async function handleFinalDeclare() {
		if (!validation.valid || !resultType) return;
		await onConfirmSubmit({
			resultType,
			winningMargin: winningMargin.trim(),
			resultDescription: resultDescription.trim(),
			mvpPlayerId: mvpPlayerId || void 0,
			mvpPlayerName: mvpPlayerName.trim() || void 0,
			finalSummary: finalSummary.trim() || void 0,
			confirmCorrection: alreadyDeclared
		});
	}
	const mergedRoster = (0, import_react.useMemo)(() => mergeMatchRoster(stream, players), [stream, players]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: alreadyDeclared ? "Correct Official Match Result" : "Declare Match Winner / Result",
		subtitle: "Admins must explicitly confirm the final outcome. Tournament bracket advancement occurs ONLY after confirmation.",
		maxWidthClass: "max-w-lg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3.5 rounded-lg bg-slate-900 text-white space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] uppercase tracking-wider text-slate-400 font-semibold",
						children: [sport, " · Final Score Preview"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono tabular-nums text-xs sm:text-sm font-semibold text-emerald-300",
						children: renderFinalScorePreview()
					})]
				}),
				alreadyDeclared && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 shrink-0 mt-0.5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-semibold",
						children: ["Currently declared: ", score?.resultDescription || score?.winnerTeamName]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5",
						children: "Submitting a new outcome will overwrite the official result and record a correction in the audit log."
					})] })]
				}),
				localError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800",
					children: localError
				}),
				!confirmStep ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-semibold text-slate-700",
							children: ["Select Match Outcome ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-red-600",
								children: "*"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
							children: options.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setResultType(opt.value);
									setLocalError(null);
								},
								className: `min-h-[44px] px-3.5 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${resultType === opt.value ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: opt.label
							}, opt.value))
						})]
					}),
					(resultType === "TEAM_A_WON" || resultType === "TEAM_B_WON") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-600 mb-1",
						children: "Winning Margin (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: winningMargin,
						onChange: (e) => setWinningMargin(e.target.value),
						maxLength: 120,
						placeholder: sport === "Cricket" ? "e.g. by 18 runs or by 4 wickets" : sport === "Volleyball" ? "e.g. 3-1 in sets" : "e.g. by 2 goals or 34-28",
						className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-600 mb-1",
						children: "MVP / Player of the Match (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
						value: mvpPlayerName,
						onChange: (name, picked) => {
							setMvpPlayerName(name);
							setMvpPlayerId(picked?.dbPlayerId || "");
						},
						players: mergedRoster.all,
						placeholder: "e.g. R. Sharma (optional)",
						emptyOptionLabel: "-- Select MVP from Roster (Optional) --",
						ariaLabel: "MVP or Player of the Match"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-600 mb-1",
						children: "Custom Result Summary (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: resultDescription,
						onChange: (e) => setResultDescription(e.target.value),
						maxLength: 300,
						placeholder: "Leave blank to auto-format from selected winner & margin",
						className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-600 mb-1",
						children: "Final Broadcast Note (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 2,
						value: finalSummary,
						onChange: (e) => setFinalSummary(e.target.value),
						maxLength: 500,
						placeholder: "Short summary displayed on the post-match broadcast graphic",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2 border-t border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleNextStep,
							className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Review & Confirm" })]
						})]
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-emerald-900 font-semibold text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: alreadyDeclared ? "Confirm Result Correction" : "Confirm Official Match Result" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-bold text-slate-900",
								children: resultDescription.trim() || (validation.winnerName ? winningMargin.trim() ? `${validation.winnerName} won ${winningMargin.trim()}` : `${validation.winnerName} won the match` : resultType === "DRAW" ? "Match Drawn" : resultType === "TIE" ? "Match Tied" : resultType === "ABANDONED" ? "Match Abandoned" : "No Result")
							}),
							mvpPlayerName.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "inline-flex items-center gap-1 text-xs font-semibold text-amber-800",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5" }),
									"MVP: ",
									mvpPlayerName.trim()
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: "This will immediately broadcast to viewers, update tournament fixtures/points table, and log in audit history."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2 border-t border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving,
							onClick: () => setConfirmStep(false),
							className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Back"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving,
							onClick: handleFinalDeclare,
							className: "min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Publishing..." : alreadyDeclared ? "Confirm & Update Result" : "Confirm & Publish Result" })]
						})]
					})]
				})
			]
		})
	});
}
// src/components/scoreboard/AdvancedEventComposer.tsx
function makeClientEventId$1() {
	return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function AdvancedEventComposer({ stream, score, players, saving, locked = false, onSubmitEvent }) {
	const sport = score?.sportType || stream.gameName || "Other";
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const scoreA = score?.teamAScore ?? 0;
	const scoreB = score?.teamBScore ?? 0;
	const roster = (0, import_react.useMemo)(() => mergeMatchRoster(stream, players), [stream, players]);
	const cricketBattingSide = (score?.sportSpecificDetails)?.battingTeam === "B" ? "B" : "A";
	const cricketBattingRoster = cricketBattingSide === "A" ? roster.teamA : roster.teamB;
	const cricketBowlingRoster = cricketBattingSide === "A" ? roster.teamB : roster.teamA;
	const [expanded, setExpanded] = (0, import_react.useState)(true);
	const [kabTeam, setKabTeam] = (0, import_react.useState)("A");
	const [kabEventType, setKabEventType] = (0, import_react.useState)("SUCCESSFUL_RAID");
	const [kabPoints, setKabPoints] = (0, import_react.useState)(1);
	const [kabCustomPts, setKabCustomPts] = (0, import_react.useState)("1");
	const [kabBonusIncluded, setKabBonusIncluded] = (0, import_react.useState)(0);
	const [kabDoOrDie, setKabDoOrDie] = (0, import_react.useState)(false);
	const [crkEventType, setCrkEventType] = (0, import_react.useState)("LEGAL_DELIVERY");
	const [crkBatRuns, setCrkBatRuns] = (0, import_react.useState)(0);
	const [crkExtraType, setCrkExtraType] = (0, import_react.useState)("NONE");
	const [crkExtraRuns, setCrkExtraRuns] = (0, import_react.useState)(0);
	const [crkIsWicket, setCrkIsWicket] = (0, import_react.useState)(false);
	const [crkWicketType, setCrkWicketType] = (0, import_react.useState)("Caught");
	const [crkDismissed, setCrkDismissed] = (0, import_react.useState)("");
	const [crkNewBatsman, setCrkNewBatsman] = (0, import_react.useState)("");
	const [crkBowler, setCrkBowler] = (0, import_react.useState)("");
	const [vbTeam, setVbTeam] = (0, import_react.useState)("A");
	const [vbEventType, setVbEventType] = (0, import_react.useState)("ATTACK_POINT");
	const [vbPoints, setVbPoints] = (0, import_react.useState)(1);
	const [fbTeam, setFbTeam] = (0, import_react.useState)("A");
	const [fbEventType, setFbEventType] = (0, import_react.useState)("GOAL");
	const [fbMinute, setFbMinute] = (0, import_react.useState)(String((score?.sportSpecificDetails)?.timerMinutes ?? 0));
	const [fbAddedMin, setFbAddedMin] = (0, import_react.useState)("0");
	const [fbPlayerOut, setFbPlayerOut] = (0, import_react.useState)("");
	const [playerId, setPlayerId] = (0, import_react.useState)("");
	const [playerName, setPlayerName] = (0, import_react.useState)("");
	const [assistPlayerId, setAssistPlayerId] = (0, import_react.useState)("");
	const [assistPlayerName, setAssistPlayerName] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const effectiveKabPoints = kabEventType === "EMPTY_RAID" || kabEventType === "UNSUCCESSFUL_RAID" || kabEventType === "FAILED_TACKLE" ? 0 : kabCustomPts.trim() !== "" ? Math.max(0, Math.min(20, Number(kabCustomPts) || 0)) : kabPoints;
	const previewResult = (0, import_react.useMemo)(() => {
		if (sport === "Kabaddi") {
			const details = {
				...createInitialKabaddiDetails(),
				...score?.sportSpecificDetails || {}
			};
			const action = {
				type: "STRUCTURED_EVENT",
				team: kabTeam,
				eventType: kabEventType,
				points: effectiveKabPoints,
				bonusIncluded: Math.min(effectiveKabPoints, kabBonusIncluded),
				playerName: playerName.trim(),
				description: description.trim(),
				isDoOrDie: kabDoOrDie
			};
			const applied = applyKabaddiAction(details, scoreA, scoreB, action);
			return {
				action,
				label: applied.label,
				nextScoreA: applied.teamAScore,
				nextScoreB: applied.teamBScore
			};
		}
		if (sport === "Cricket") {
			const details = {
				...createInitialCricketDetails(),
				...score?.sportSpecificDetails || {}
			};
			const action = {
				type: "STRUCTURED_DELIVERY",
				eventType: crkEventType,
				batRuns: crkBatRuns,
				extraType: crkExtraType,
				extraRuns: crkExtraRuns,
				isWicket: crkIsWicket || crkEventType === "WICKET",
				wicketType: crkIsWicket || crkEventType === "WICKET" ? crkWicketType : "",
				dismissedPlayer: crkDismissed.trim() || playerName.trim(),
				newBatsman: crkNewBatsman.trim(),
				bowler: crkBowler.trim() || assistPlayerName.trim(),
				description: description.trim()
			};
			const applied = applyCricketAction(details, action);
			return {
				action,
				label: applied.label,
				nextScoreA: applied.teamAScore,
				nextScoreB: applied.teamBScore
			};
		}
		if (sport === "Volleyball") {
			const details = normalizeVolleyballDetails(score?.sportSpecificDetails || {});
			const action = {
				type: "STRUCTURED_POINT",
				team: vbTeam,
				eventType: vbEventType,
				points: details.allowCustomMultiPoint ? vbPoints : 1,
				playerName: playerName.trim(),
				description: description.trim()
			};
			const applied = applyVolleyballAction(details, scoreA, scoreB, action);
			return {
				action,
				label: applied.label,
				nextScoreA: applied.teamAScore,
				nextScoreB: applied.teamBScore,
				blockedReason: applied.blockedReason
			};
		}
		if (sport === "Football") {
			const details = {
				...createInitialFootballDetails(),
				...score?.sportSpecificDetails || {}
			};
			const action = {
				type: "STRUCTURED_EVENT",
				team: fbTeam,
				eventType: fbEventType,
				minute: Number(fbMinute) || 0,
				addedMinute: Number(fbAddedMin) || 0,
				playerName: playerName.trim(),
				assistPlayerName: assistPlayerName.trim(),
				playerOutName: fbPlayerOut.trim(),
				description: description.trim()
			};
			const applied = applyFootballAction(details, scoreA, scoreB, action);
			return {
				action,
				label: applied.label,
				nextScoreA: applied.teamAScore,
				nextScoreB: applied.teamBScore
			};
		}
		return null;
	}, [
		sport,
		score?.sportSpecificDetails,
		scoreA,
		scoreB,
		kabTeam,
		kabEventType,
		effectiveKabPoints,
		kabBonusIncluded,
		kabDoOrDie,
		crkEventType,
		crkBatRuns,
		crkExtraType,
		crkExtraRuns,
		crkIsWicket,
		crkWicketType,
		crkDismissed,
		crkNewBatsman,
		crkBowler,
		vbTeam,
		vbEventType,
		vbPoints,
		fbTeam,
		fbEventType,
		fbMinute,
		fbAddedMin,
		fbPlayerOut,
		playerName,
		assistPlayerName,
		description
	]);
	if (!previewResult) return null;
	async function handleConfirm() {
		if (!previewResult) return;
		await onSubmitEvent({
			clientEventId: makeClientEventId$1(),
			sportType: sport,
			action: previewResult.action,
			playerId: playerId || void 0,
			playerName: playerName.trim() || void 0,
			assistPlayerId: assistPlayerId || void 0,
			assistPlayerName: assistPlayerName.trim() || void 0
		});
		setDescription("");
		setPlayerId("");
		setPlayerName("");
		setAssistPlayerId("");
		setAssistPlayerName("");
		setCrkIsWicket(false);
		setCrkDismissed("");
		setCrkNewBatsman("");
		setKabDoOrDie(false);
		setKabBonusIncluded(0);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => setExpanded((v) => !v),
			className: "w-full px-4 py-3 bg-slate-950 text-white flex items-center justify-between gap-3 text-left",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs sm:text-sm font-bold tracking-wide",
					children: [
						"Advanced Multi-Point & Structured Event Scorer (",
						sport,
						")"
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[11px] font-semibold text-slate-300",
				children: expanded ? "Hide Composer" : "Expand Composer"
			})]
		}), expanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 space-y-4",
			children: [
				sport === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Scoring Team"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-1.5",
								children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setKabTeam(side),
									className: `min-h-[40px] px-2.5 text-xs font-semibold rounded-lg border truncate ${kabTeam === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
									children: side === "A" ? teamA : teamB
								}, side))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Kabaddi Event Type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: kabEventType,
								onChange: (e) => {
									const ev = e.target.value;
									setKabEventType(ev);
									if (ev === "SUPER_RAID") {
										setKabPoints(3);
										setKabCustomPts("3");
									} else if (ev === "SUPER_TACKLE" || ev === "ALL_OUT") {
										setKabPoints(2);
										setKabCustomPts("2");
									} else if (ev === "EMPTY_RAID" || ev === "UNSUCCESSFUL_RAID" || ev === "FAILED_TACKLE") {
										setKabPoints(0);
										setKabCustomPts("0");
									} else {
										setKabPoints(1);
										setKabCustomPts("1");
									}
								},
								className: "w-full min-h-[40px] px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("optgroup", {
										label: "Raid Events",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "SUCCESSFUL_RAID",
												children: "Successful Raid"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MULTI_POINT_RAID",
												children: "Multi-Point Raid"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "SUPER_RAID",
												children: "Super Raid (3+)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "BONUS_POINT",
												children: "Bonus Point"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "DO_OR_DIE_RAID",
												children: "Do-or-Die Raid"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ALL_OUT",
												children: "All-Out (+2)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "EMPTY_RAID",
												children: "Empty Raid (0)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "UNSUCCESSFUL_RAID",
												children: "Unsuccessful Raid (0)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "CUSTOM_RAID",
												children: "Custom Raid"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("optgroup", {
										label: "Tackle Events",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "SUCCESSFUL_TACKLE",
												children: "Successful Tackle"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "SUPER_TACKLE",
												children: "Super Tackle (2+)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "TEAM_TACKLE",
												children: "Team Tackle"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MULTI_POINT_TACKLE",
												children: "Multi-Point Tackle"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "FAILED_TACKLE",
												children: "Failed Tackle (0)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "CUSTOM_TACKLE",
												children: "Custom Tackle"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("optgroup", {
										label: "Other",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "TECHNICAL_POINT",
												children: "Technical Point"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "PENALTY_POINT",
												children: "Penalty Point"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "CUSTOM_EVENT",
												children: "Custom Event"
											})
										]
									})
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Points (Quick +1 to +6 or Custom)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [[
									1,
									2,
									3,
									4,
									5,
									6
								].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setKabPoints(n);
										setKabCustomPts(String(n));
									},
									className: `min-h-[40px] flex-1 rounded-lg font-mono text-xs font-bold border ${effectiveKabPoints === n ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 text-slate-800 border-slate-300"}`,
									children: ["+", n]
								}, n)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 20,
									value: kabCustomPts,
									onChange: (e) => setKabCustomPts(e.target.value),
									"aria-label": "Custom points",
									className: "w-14 min-h-[40px] px-2 font-mono text-xs border border-slate-300 rounded-lg"
								})]
							})] })
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-4 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-slate-700 font-medium",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Bonus pts included in total (no double-count):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: effectiveKabPoints,
								value: kabBonusIncluded,
								onChange: (e) => setKabBonusIncluded(Math.max(0, Number(e.target.value) || 0)),
								className: "w-14 min-h-[34px] px-2 font-mono border border-slate-300 rounded"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: kabDoOrDie,
								onChange: (e) => setKabDoOrDie(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Do-or-Die Raid" })]
						})]
					})]
				}),
				sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Delivery Event Type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: crkEventType,
								onChange: (e) => {
									const ev = e.target.value;
									setCrkEventType(ev);
									if (ev === "WIDE") {
										setCrkExtraType("WIDE");
										setCrkExtraRuns(1);
									} else if (ev === "NO_BALL") {
										setCrkExtraType("NO_BALL");
										setCrkExtraRuns(1);
									} else if (ev === "BYE") {
										setCrkExtraType("BYE");
										setCrkExtraRuns(1);
									} else if (ev === "LEG_BYE") {
										setCrkExtraType("LEG_BYE");
										setCrkExtraRuns(1);
									} else if (ev === "PENALTY_RUNS") {
										setCrkExtraType("PENALTY");
										setCrkExtraRuns(5);
									} else if (ev === "WICKET") {
										setCrkIsWicket(true);
										setCrkExtraType("NONE");
										setCrkExtraRuns(0);
									} else {
										setCrkExtraType("NONE");
										setCrkExtraRuns(0);
									}
								},
								className: "w-full min-h-[40px] px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "LEGAL_DELIVERY",
										children: "Legal Delivery"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "WIDE",
										children: "Wide (No legal ball)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "NO_BALL",
										children: "No Ball (No legal ball)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "BYE",
										children: "Bye"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "LEG_BYE",
										children: "Leg Bye"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "WICKET",
										children: "Wicket / Run Out"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "PENALTY_RUNS",
										children: "Penalty Runs"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "MULTIPLE_EXTRAS",
										children: "Multiple Extras"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CUSTOM_EVENT",
										children: "Custom Event"
									})
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Bat Runs (0–6+)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1",
								children: [[
									0,
									1,
									2,
									3,
									4,
									6
								].map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setCrkBatRuns(r),
									className: `min-h-[40px] flex-1 rounded-lg font-mono text-xs font-bold border ${crkBatRuns === r ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-800 border-slate-300"}`,
									children: r
								}, r)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 12,
									value: crkBatRuns,
									onChange: (e) => setCrkBatRuns(Math.max(0, Number(e.target.value) || 0)),
									"aria-label": "Custom bat runs",
									className: "w-12 min-h-[40px] px-1.5 font-mono text-xs border border-slate-300 rounded-lg"
								})]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Extra Type & Extra Runs"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: crkExtraType,
									onChange: (e) => setCrkExtraType(e.target.value),
									className: "flex-1 min-h-[40px] px-2 text-xs border border-slate-300 rounded-lg bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "NONE",
											children: "None"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "WIDE",
											children: "Wide"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "NO_BALL",
											children: "No Ball"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BYE",
											children: "Bye"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "LEG_BYE",
											children: "Leg Bye"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "PENALTY",
											children: "Penalty"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 10,
									value: crkExtraRuns,
									onChange: (e) => setCrkExtraRuns(Math.max(0, Number(e.target.value) || 0)),
									"aria-label": "Extra runs",
									className: "w-16 min-h-[40px] px-2 font-mono text-xs border border-slate-300 rounded-lg"
								})]
							})] })
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-4 gap-3 items-end",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "min-h-[40px] inline-flex items-center gap-2 text-xs font-semibold text-red-700 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: crkIsWicket || crkEventType === "WICKET",
									onChange: (e) => setCrkIsWicket(e.target.checked),
									className: "w-4 h-4 rounded border-red-300 text-red-600"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Wicket on this ball" })]
							}),
							(crkIsWicket || crkEventType === "WICKET") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] text-slate-500 mb-0.5",
									children: "Dismissal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: crkWicketType,
									onChange: (e) => setCrkWicketType(e.target.value),
									className: "w-full min-h-[38px] px-2 text-xs border border-slate-300 rounded-lg bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Caught",
											children: "Caught"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Bowled",
											children: "Bowled"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "LBW",
											children: "LBW"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Run Out",
											children: "Run Out"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Stumped",
											children: "Stumped"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Hit Wicket",
											children: "Hit Wicket"
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] text-slate-500 mb-0.5",
									children: "Dismissed Batsman"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
									compact: true,
									value: crkDismissed,
									onChange: (name) => setCrkDismissed(name),
									players: cricketBattingRoster,
									placeholder: "Batsman out",
									emptyOptionLabel: "-- Select batsman (Optional) --",
									ariaLabel: "Dismissed Batsman"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] text-slate-500 mb-0.5",
									children: "New Batsman"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
									compact: true,
									value: crkNewBatsman,
									onChange: (name) => setCrkNewBatsman(name),
									players: cricketBattingRoster,
									placeholder: "Incoming batsman",
									emptyOptionLabel: "-- Select next batsman (Optional) --",
									ariaLabel: "New Batsman"
								})] })
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] text-slate-500 mb-0.5",
								children: "Bowler"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								compact: true,
								value: crkBowler,
								onChange: (name) => setCrkBowler(name),
								players: cricketBowlingRoster,
								placeholder: "Bowler name",
								emptyOptionLabel: "-- Select bowler (Optional) --",
								ariaLabel: "Bowler"
							})] })
						]
					})]
				}),
				sport === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Point Awarded To"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-1.5",
							children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setVbTeam(side),
								className: `min-h-[40px] px-2.5 text-xs font-semibold rounded-lg border truncate ${vbTeam === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
								children: side === "A" ? teamA : teamB
							}, side))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Rally / Fault Event Type"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: vbEventType,
							onChange: (e) => setVbEventType(e.target.value),
							className: "w-full min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ATTACK_POINT",
									children: "Attack / Spike Point"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "BLOCK_POINT",
									children: "Block Point"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SERVICE_ACE",
									children: "Service Ace"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "OPPONENT_ERROR",
									children: "Opponent Error"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "NET_FAULT",
									children: "Net Fault"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SERVICE_FAULT",
									children: "Service Fault"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ROTATION_FAULT",
									children: "Rotation Fault"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "PENALTY_POINT",
									children: "Penalty Point"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "CUSTOM_EVENT",
									children: "Custom Event"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Points (1 standard; multi-point requires unlock)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 15,
							disabled: !(score?.sportSpecificDetails)?.allowCustomMultiPoint,
							value: (score?.sportSpecificDetails)?.allowCustomMultiPoint ? vbPoints : 1,
							onChange: (e) => setVbPoints(Math.max(0, Number(e.target.value) || 1)),
							className: "w-full min-h-[40px] px-3 font-mono text-xs border border-slate-300 rounded-lg disabled:bg-slate-100"
						})] })
					]
				}),
				sport === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-4 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Team"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-1.5",
								children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setFbTeam(side),
									className: `min-h-[40px] px-2 text-xs font-semibold rounded-lg border truncate ${fbTeam === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
									children: side === "A" ? teamA : teamB
								}, side))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Match Event"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: fbEventType,
								onChange: (e) => setFbEventType(e.target.value),
								className: "w-full min-h-[40px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "GOAL",
										children: "Goal"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "PENALTY_GOAL",
										children: "Penalty Goal"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "OWN_GOAL",
										children: "Own Goal"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "PENALTY_MISS",
										children: "Penalty Missed"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "FOUL",
										children: "Foul"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "YELLOW_CARD",
										children: "Yellow Card"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "RED_CARD",
										children: "Red Card"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SECOND_YELLOW",
										children: "Second Yellow + Red"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SUBSTITUTION",
										children: "Substitution"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SHOOTOUT_SCORED",
										children: "Shootout Scored"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SHOOTOUT_MISSED",
										children: "Shootout Missed"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CUSTOM_EVENT",
										children: "Custom Event"
									})
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Minute"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: 130,
								value: fbMinute,
								onChange: (e) => setFbMinute(e.target.value),
								className: "w-full min-h-[40px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Added Min (+)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: 25,
								value: fbAddedMin,
								onChange: (e) => setFbAddedMin(e.target.value),
								className: "w-full min-h-[40px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
							})] })
						]
					}), fbEventType === "SUBSTITUTION" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-600 mb-1",
						children: "Player Replaced (Sub Off)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
						compact: true,
						value: fbPlayerOut,
						onChange: (name) => setFbPlayerOut(name),
						players: fbTeam === "A" ? roster.teamA : roster.teamB,
						placeholder: "Player leaving the pitch",
						emptyOptionLabel: "-- Select replaced player (Optional) --",
						ariaLabel: "Player Replaced"
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Player (Linked or Name)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							compact: true,
							value: playerName,
							onChange: (name, picked) => {
								setPlayerName(name);
								setPlayerId(picked?.dbPlayerId || "");
							},
							players: sport === "Football" ? fbTeam === "A" ? roster.teamA : roster.teamB : sport === "Volleyball" ? vbTeam === "A" ? roster.teamA : roster.teamB : sport === "Kabaddi" ? kabTeam === "A" ? roster.teamA : roster.teamB : sport === "Cricket" ? cricketBattingRoster : roster.all,
							placeholder: "Player name (optional)",
							emptyOptionLabel: "-- Select player (Optional) --",
							ariaLabel: "Event Player"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: sport === "Football" ? "Assist Player" : sport === "Cricket" ? "Bowler / Fielder" : "Secondary / Assist Player"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							compact: true,
							value: assistPlayerName,
							onChange: (name, picked) => {
								setAssistPlayerName(name);
								setAssistPlayerId(picked?.dbPlayerId || "");
							},
							players: sport === "Football" ? fbTeam === "A" ? roster.teamA : roster.teamB : sport === "Cricket" ? cricketBowlingRoster : roster.all,
							placeholder: "Assist / Secondary (optional)",
							emptyOptionLabel: "-- Select assist / secondary (Optional) --",
							ariaLabel: "Assist Player"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Event Description / Note"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: description,
							onChange: (e) => setDescription(e.target.value),
							placeholder: "Optional match commentary note",
							className: "w-full min-h-[38px] px-2.5 text-xs border border-slate-300 rounded-lg"
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 space-y-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Score Preview (No Double-Counting)" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-900 break-words",
								children: previewResult.label
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-mono tabular-nums text-emerald-700 font-bold",
								children: [
									"Resulting Score: ",
									teamA,
									" ",
									previewResult.nextScoreA,
									" – ",
									previewResult.nextScoreB,
									" ",
									teamB
								]
							}),
							(locked || previewResult.blockedReason) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-amber-700",
								children: locked ? "Match is completed and locked. Reopen the match to record new events." : previewResult.blockedReason
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: saving || locked || Boolean(previewResult.blockedReason),
						onClick: handleConfirm,
						className: "min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Recording..." : "Confirm & Record Event" })]
					})]
				})
			]
		})]
	});
}
// src/components/scoreboard/EventCorrectionModal.tsx
function EventCorrectionModal({ open, onClose, eventItem, teamA, teamB, saving, onConfirmCorrection }) {
	const [reason, setReason] = (0, import_react.useState)("");
	const [revertDiff, setRevertDiff] = (0, import_react.useState)(true);
	const [overrideScores, setOverrideScores] = (0, import_react.useState)(false);
	const [teamAScore, setTeamAScore] = (0, import_react.useState)("");
	const [teamBScore, setTeamBScore] = (0, import_react.useState)("");
	const [localError, setLocalError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (open && eventItem) {
			setReason("");
			setRevertDiff(true);
			setOverrideScores(false);
			setTeamAScore(String(eventItem.previousScore?.teamAScore ?? 0));
			setTeamBScore(String(eventItem.previousScore?.teamBScore ?? 0));
			setLocalError(null);
		}
	}, [open, eventItem]);
	if (!eventItem) return null;
	async function handleSubmit() {
		if (!reason.trim()) {
			setLocalError("A correction reason is required for the audit log.");
			return;
		}
		setLocalError(null);
		await onConfirmCorrection({
			eventId: eventItem._id,
			correctionReason: reason.trim(),
			revertToBeforeEvent: !overrideScores && revertDiff,
			...overrideScores ? {
				teamAScore: Math.max(0, Number(teamAScore) || 0),
				teamBScore: Math.max(0, Number(teamBScore) || 0)
			} : {}
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Correct Scoring Event",
		subtitle: "Corrections preserve original history and record a permanent audit entry.",
		maxWidthClass: "max-w-md",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-semibold text-slate-900",
						children: ["Original Event: ", eventItem.action]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-slate-500 font-mono tabular-nums",
						children: [
							"Before: ",
							eventItem.previousScore?.teamAScore ?? 0,
							"-",
							eventItem.previousScore?.teamBScore ?? 0,
							" → After: ",
							eventItem.updatedScore?.teamAScore ?? 0,
							"-",
							eventItem.updatedScore?.teamBScore ?? 0
						]
					})]
				}),
				localError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: localError })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 font-medium text-slate-700 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "radio",
							checked: !overrideScores,
							onChange: () => setOverrideScores(false)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Revert this event's score delta from current total" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 font-medium text-slate-700 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "radio",
							checked: overrideScores,
							onChange: () => setOverrideScores(true)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Explicitly set corrected team totals" })]
					})]
				}),
				overrideScores && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs text-slate-600 mb-1",
						children: [teamA, " Total"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: teamAScore,
						onChange: (e) => setTeamAScore(e.target.value),
						className: "w-full min-h-[40px] px-3 font-mono text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs text-slate-600 mb-1",
						children: [teamB, " Total"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: teamBScore,
						onChange: (e) => setTeamBScore(e.target.value),
						className: "w-full min-h-[40px] px-3 font-mono text-sm border border-slate-300 rounded-lg"
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block text-xs font-semibold text-slate-700 mb-1",
					children: ["Correction Reason ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-red-600",
						children: "*"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					value: reason,
					onChange: (e) => setReason(e.target.value),
					maxLength: 280,
					placeholder: "e.g. Umpire signalled 4 runs instead of 6 / wrong team selected",
					className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: saving,
						onClick: handleSubmit,
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving..." : "Save Correction" })]
					})]
				})
			]
		})
	});
}
// src/components/scoreboard/PlayerMatchStatsRecorder.tsx
function PlayerMatchStatsRecorder({ streamId, sportType, players, stats, onRefresh }) {
	const [playerId, setPlayerId] = (0, import_react.useState)("");
	const [runs, setRuns] = (0, import_react.useState)("0");
	const [wickets, setWickets] = (0, import_react.useState)("0");
	const [raidPoints, setRaidPoints] = (0, import_react.useState)("0");
	const [tacklePoints, setTacklePoints] = (0, import_react.useState)("0");
	const [goals, setGoals] = (0, import_react.useState)("0");
	const [assists, setAssists] = (0, import_react.useState)("0");
	const [attackPoints, setAttackPoints] = (0, import_react.useState)("0");
	const [blockPoints, setBlockPoints] = (0, import_react.useState)("0");
	const [serveAces, setServeAces] = (0, import_react.useState)("0");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	if (players.length === 0) return null;
	async function handleSave(e) {
		e.preventDefault();
		if (!playerId) return;
		try {
			setSaving(true);
			setError(null);
			await platformOpsService.upsertMatchPlayerStat(streamId, {
				playerId,
				runs: Number(runs) || 0,
				wickets: Number(wickets) || 0,
				raidPoints: Number(raidPoints) || 0,
				tacklePoints: Number(tacklePoints) || 0,
				goals: Number(goals) || 0,
				assists: Number(assists) || 0,
				attackPoints: Number(attackPoints) || 0,
				blockPoints: Number(blockPoints) || 0,
				serveAces: Number(serveAces) || 0
			});
			onRefresh();
		} catch (err) {
			setError(extractApiError(err, "Failed to save player match stats."));
		} finally {
			setSaving(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
					className: "text-sm font-semibold text-slate-900 inline-flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Verified Player Match Stats (",
						sportType,
						")"
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs text-slate-500 font-mono tabular-nums",
					children: [stats.length, " recorded"]
				})]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700",
				children: error
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSave,
				className: "grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-[11px] text-slate-500 mb-1",
							children: "Player"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: playerId,
							onChange: (e) => {
								const pid = e.target.value;
								setPlayerId(pid);
								const existing = stats.find((s) => (typeof s.playerId === "object" ? s.playerId.id || s.playerId._id : s.playerId) === pid);
								if (existing) {
									setRuns(String(existing.runs || 0));
									setWickets(String(existing.wickets || 0));
									setRaidPoints(String(existing.raidPoints || 0));
									setTacklePoints(String(existing.tacklePoints || 0));
									setGoals(String(existing.goals || 0));
									setAssists(String(existing.assists || 0));
									setAttackPoints(String(existing.attackPoints || 0));
									setBlockPoints(String(existing.blockPoints || 0));
									setServeAces(String(existing.serveAces || 0));
								}
							},
							className: "w-full min-h-[38px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Select Player --"
							}), players.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: p.id || p._id,
								children: p.name
							}, p.id || p._id))]
						})]
					}),
					sportType === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Runs"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: runs,
						onChange: (e) => setRuns(e.target.value),
						className: "w-full min-h-[38px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Wickets"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: wickets,
						onChange: (e) => setWickets(e.target.value),
						className: "w-full min-h-[38px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
					})] })] }),
					sportType === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Raid Pts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: raidPoints,
						onChange: (e) => setRaidPoints(e.target.value),
						className: "w-full min-h-[38px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Tackle Pts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: tacklePoints,
						onChange: (e) => setTacklePoints(e.target.value),
						className: "w-full min-h-[38px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
					})] })] }),
					sportType === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Goals"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: goals,
						onChange: (e) => setGoals(e.target.value),
						className: "w-full min-h-[38px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Assists"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: assists,
						onChange: (e) => setAssists(e.target.value),
						className: "w-full min-h-[38px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
					})] })] }),
					sportType === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Attacks"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: attackPoints,
						onChange: (e) => setAttackPoints(e.target.value),
						className: "w-full min-h-[38px] px-2.5 font-mono text-xs border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Blocks / Aces"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							value: blockPoints,
							onChange: (e) => setBlockPoints(e.target.value),
							className: "w-1/2 min-h-[38px] px-1.5 font-mono text-xs border border-slate-300 rounded-lg"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							value: serveAces,
							onChange: (e) => setServeAces(e.target.value),
							className: "w-1/2 min-h-[38px] px-1.5 font-mono text-xs border border-slate-300 rounded-lg"
						})]
					})] })] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "submit",
						disabled: saving || !playerId,
						className: "min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save Stat" })]
					})
				]
			})
		]
	});
}
// src/components/scoreboard/LiveMvpTrackerPanel.tsx
var POSITION_OPTIONS = [
	{
		value: "top-right",
		label: "Top Right"
	},
	{
		value: "top-left",
		label: "Top Left"
	},
	{
		value: "bottom-right",
		label: "Bottom Right"
	},
	{
		value: "bottom-left",
		label: "Bottom Left"
	}
];
function LiveMvpTrackerPanel({ stream, score, history, playerStats = [] }) {
	const [overlayConfig, setOverlayConfig] = (0, import_react.useState)(() => normalizeOverlayConfig(stream.overlayConfig));
	const [selectedKey, setSelectedKey] = (0, import_react.useState)("");
	const [position, setPosition] = (0, import_react.useState)(() => normalizeOverlayConfig(stream.overlayConfig).liveMvpPosition || "top-right");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [statusMsg, setStatusMsg] = (0, import_react.useState)(null);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const norm = normalizeOverlayConfig(stream.overlayConfig);
		setOverlayConfig(norm);
		setPosition(norm.liveMvpPosition || "top-right");
	}, [stream.overlayConfig]);
	(0, import_react.useEffect)(() => {
		const socket = getSocketClient();
		const handleOverlayUpdated = (payload) => {
			if (payload?.streamId === stream.id && payload?.overlayConfig) {
				const norm = normalizeOverlayConfig(payload.overlayConfig);
				setOverlayConfig(norm);
				setPosition(norm.liveMvpPosition || "top-right");
			}
		};
		socket.on("overlay:config_updated", handleOverlayUpdated);
		return () => {
			socket.off("overlay:config_updated", handleOverlayUpdated);
		};
	}, [stream.id]);
	const ranking = (0, import_react.useMemo)(() => computeLiveMvpCandidates({
		sportType: score?.sportType || stream.gameName,
		teamAName: stream.teamAName,
		teamBName: stream.teamBName,
		score,
		history,
		playerStats
	}), [
		score,
		stream.gameName,
		stream.teamAName,
		stream.teamBName,
		history,
		playerStats
	]);
	const activeCandidate = (0, import_react.useMemo)(() => {
		if (selectedKey) {
			const found = ranking.candidates.find((c) => c.key === selectedKey);
			if (found) return found;
		}
		return ranking.suggestedMvp;
	}, [ranking, selectedKey]);
	const isCurrentlyFeatured = Boolean(overlayConfig.liveMvpVisible && activeCandidate && overlayConfig.liveMvpPlayerName.trim().toLowerCase() === activeCandidate.name.trim().toLowerCase());
	async function handleFeatureOnOverlay(nextVisible = true) {
		if (nextVisible && !activeCandidate) {
			setErrorMsg("Score runs or wickets first so a Live MVP candidate can be suggested.");
			return;
		}
		try {
			setBusy(true);
			setErrorMsg(null);
			setStatusMsg(null);
			const patch = nextVisible && activeCandidate ? {
				liveMvpVisible: true,
				liveMvpPlayerName: activeCandidate.name,
				liveMvpTeamName: activeCandidate.teamName,
				liveMvpStatsLine: activeCandidate.statLine,
				liveMvpLabel: "LIVE MVP",
				liveMvpPosition: position
			} : { liveMvpVisible: false };
			const res = await liveStreamService.updateOverlayConfig(stream.id, patch);
			if (res?.overlayConfig) setOverlayConfig(normalizeOverlayConfig(res.overlayConfig));
			setStatusMsg(nextVisible && activeCandidate ? `Featured ${activeCandidate.name} on broadcast overlays.` : "Removed Live MVP graphic from broadcast overlays.");
		} catch (err) {
			setErrorMsg(extractApiError(err, "Failed to update Live MVP broadcast overlay."));
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Live MVP Tracker",
		className: "bg-slate-950 border border-slate-800 rounded-xl p-3.5 sm:p-4 text-white space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-4 h-4 text-amber-400 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-white",
							children: "Live MVP Tracker"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] text-slate-400 truncate",
							children: "Auto-suggested from live runs & wickets"
						})
					]
				}), overlayConfig.liveMvpVisible && overlayConfig.liveMvpPlayerName ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center gap-2 text-xs font-medium text-emerald-300",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["On Air: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: overlayConfig.liveMvpPlayerName })] })]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] text-slate-400",
					children: "Not featured on overlay"
				})]
			}),
			!ranking.suggestedMvp ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-400 py-1",
				children: "Start scoring runs, boundaries, or wickets to automatically identify the top-performing Live MVP candidate."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [activeCandidate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 space-y-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 text-[11px] font-semibold text-amber-300",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeCandidate.key === ranking.suggestedMvp.key ? "Auto-Suggested MVP" : "Selected Candidate" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-300",
										children: activeCandidate.teamName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums text-amber-200",
										children: [
											activeCandidate.impactScore,
											" pts (",
											activeCandidate.roleHighlight,
											")"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-base font-bold text-white truncate",
								children: activeCandidate.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono tabular-nums text-xs text-slate-300",
								children: activeCandidate.statLine
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								"aria-label": "Live MVP overlay position",
								value: position,
								onChange: (e) => setPosition(e.target.value),
								className: "min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400",
								children: POSITION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: opt.value,
									children: opt.label
								}, opt.value))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy,
								onClick: () => handleFeatureOnOverlay(true),
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isCurrentlyFeatured ? "Update Overlay" : "Feature in Overlay" })]
							}),
							overlayConfig.liveMvpVisible && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy,
								onClick: () => handleFeatureOnOverlay(false),
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hide" })]
							})
						]
					})]
				}), ranking.candidates.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-medium text-slate-400 mr-1",
						children: "Top performers:"
					}), ranking.candidates.slice(0, 4).map((cand, idx) => {
						const isSelected = activeCandidate?.key === cand.key;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setSelectedKey(cand.key),
							className: `px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${isSelected ? "bg-slate-800 border-amber-400 text-white" : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [idx === 0 ? "#1 " : `#${idx + 1} `, cand.name] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "ml-1.5 font-mono tabular-nums text-[11px] text-amber-300",
								children: cand.impactScore
							})]
						}, cand.key);
					})]
				})]
			}),
			statusMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-emerald-300",
				children: statusMsg
			}),
			errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-red-400",
				children: errorMsg
			})
		]
	});
}
// src/utils/autoCommentary.ts
function generateAutoCommentary(input) {
	const { sport, actionLabel, teamAName, teamBName, teamAScore, teamBScore, details = {} } = input;
	const lower = actionLabel.toLowerCase();
	if (sport === "Cricket") {
		const battingTeam = details.battingTeam === "B" ? teamBName : teamAName;
		const runs = details.battingTeam === "B" ? Number(details.teamBRuns ?? teamBScore) : Number(details.teamARuns ?? teamAScore);
		const wkts = details.battingTeam === "B" ? Number(details.teamBWickets ?? 0) : Number(details.teamAWickets ?? 0);
		const striker = typeof details.batsman1 === "string" && details.batsman1 ? details.batsman1 : "The batter";
		const bowler = typeof details.bowler === "string" && details.bowler ? details.bowler : "the bowler";
		if (lower.includes("wicket")) return `WICKET! ${bowler} strikes — breakthrough for the fielding side! ${battingTeam} are ${runs}/${wkts}.`;
		if (lower.includes("+6") || lower.includes("6 bat run")) return `SIX! ${striker} sends it sailing over the rope off ${bowler}! ${battingTeam} move to ${runs}/${wkts}.`;
		if (lower.includes("+4") || lower.includes("4 bat run")) return `FOUR! Crisp boundary from ${striker} to the fence. ${battingTeam} ${runs}/${wkts}.`;
		if (lower.includes("wide")) return `Wide ball signalled by the umpire. Extra run added; ${battingTeam} at ${runs}/${wkts}.`;
		if (lower.includes("no ball")) return `No ball called! Free hit opportunity coming up. ${battingTeam} ${runs}/${wkts}.`;
		if (lower.includes("end of over")) return `End of the over. ${battingTeam} stand at ${runs}/${wkts}.`;
		if (lower.includes("innings")) return `Innings update: ${actionLabel}.`;
		if (lower.includes("dot ball")) return `Tight delivery from ${bowler}, dot ball to ${striker}. ${battingTeam} ${runs}/${wkts}.`;
		return `${actionLabel}. ${battingTeam} move to ${runs}/${wkts}.`;
	}
	if (sport === "Kabaddi") {
		if (lower.includes("super raid")) return `SUPER RAID! Huge multi-point raid turns the momentum! Score: ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
		if (lower.includes("super tackle")) return `SUPER TACKLE! Clinical defensive hold worth 2 points! Score: ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
		if (lower.includes("all-out") || lower.includes("all out")) return `ALL OUT! Bonus 2 points awarded on the mat! Score: ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
		if (lower.includes("bonus")) return `Quick toe-touch across the bonus line! Score: ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
		return `${actionLabel} · ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
	}
	if (sport === "Football") {
		if (lower.includes("goal")) return `GOAL! Back of the net! ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
		if (lower.includes("red card")) return `RED CARD! Player sent off! ${actionLabel}.`;
		if (lower.includes("yellow card")) return `Caution shown by the referee: ${actionLabel}.`;
		if (lower.includes("penalty")) return `Penalty shootout update: ${actionLabel}.`;
		return `${actionLabel} · ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
	}
	if (sport === "Volleyball") {
		if (lower.includes("set") && (lower.includes("won") || lower.includes("award"))) return `Set won! ${actionLabel}.`;
		if (lower.includes("ace")) return `ACE! Unreturnable serve! Score: ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
		return `${actionLabel} · ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
	}
	return `${actionLabel} · ${teamAName} ${teamAScore} - ${teamBScore} ${teamBName}.`;
}
// src/components/scoreboard/PendingSyncQueueDrawer.tsx
function PendingSyncQueueDrawer({ open, onClose, streamId, isOnline, items, syncing, lastSyncedAt, lastSyncError, onSyncNow }) {
	const [removingId, setRemovingId] = (0, import_react.useState)(null);
	const [discardingAll, setDiscardingAll] = (0, import_react.useState)(false);
	const conflictItems = items.filter((item) => item.status === "CONFLICT");
	const pendingItems = items.filter((item) => item.status !== "CONFLICT");
	async function handleRemoveItem(itemId) {
		try {
			setRemovingId(itemId);
			await offlineScoreService.removeItem(streamId, itemId);
		} finally {
			setRemovingId(null);
		}
	}
	async function handleDiscardConflicts() {
		try {
			setDiscardingAll(true);
			await offlineScoreService.discardConflicts(streamId);
		} finally {
			setDiscardingAll(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Scorer Sync Queue",
		subtitle: "Pending score events saved safely on this device while offline or on slow 4G.",
		maxWidthClass: "max-w-xl",
		zIndexClass: "z-[110]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${!isOnline ? "bg-amber-50 border-amber-200 text-amber-950" : conflictItems.length > 0 ? "bg-red-50 border-red-200 text-red-950" : "bg-slate-50 border-slate-200 text-slate-700"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 font-semibold",
						children: [isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4 text-emerald-600 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudOff, { className: "w-4 h-4 text-amber-700 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isOnline ? "Online · Ready to sync" : "Offline · Safe to keep scoring locally" })]
					}), lastSyncedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono text-[11px] text-slate-500 tabular-nums",
						children: ["Last synced ", lastSyncedAt]
					})]
				}),
				lastSyncError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900",
					children: lastSyncError
				}),
				items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-semibold text-slate-600 tabular-nums",
						children: [
							pendingItems.length,
							" waiting · ",
							conflictItems.length,
							" conflict",
							conflictItems.length === 1 ? "" : "s"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [conflictItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !isOnline || syncing,
							onClick: () => void onSyncNow(true),
							className: "min-h-[38px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer",
							children: "Force Apply All"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: discardingAll || syncing,
							onClick: () => void handleDiscardConflicts(),
							className: "min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-50 cursor-pointer",
							children: discardingAll ? "Discarding..." : "Discard Conflicts"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !isOnline || syncing || items.length === 0,
							onClick: () => void onSyncNow(false),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: syncing ? "Syncing..." : "Sync Now" })]
						})]
					})]
				}),
				items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-10 text-center space-y-2 border border-slate-200 rounded-xl bg-slate-50",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-8 h-8 text-emerald-600 mx-auto" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-slate-900",
							children: "All scoring events synced"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "No pending score updates are waiting in your local queue."
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-80 overflow-y-auto bg-white",
					children: items.map((item) => {
						const isConflict = item.status === "CONFLICT";
						const isSyncing = item.status === "SYNCING";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-3 flex items-start justify-between gap-3 ${isConflict ? "bg-red-50/50" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1 space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${isConflict ? "bg-red-100 text-red-800 border border-red-200" : isSyncing ? "bg-sky-100 text-sky-800 border border-sky-200" : "bg-amber-100 text-amber-800 border border-amber-200"}`,
											children: [isConflict ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-3 h-3" }) : isSyncing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), item.status]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[11px] font-mono text-slate-400 tabular-nums",
											children: [
												"#",
												item.sequence,
												" · ",
												new Date(item.timestamp).toLocaleTimeString()
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-slate-900 truncate",
										children: item.actionLabel || (item.kind === "event" ? "Structured Event" : "Score Patch")
									}),
									item.errorMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-red-700 leading-snug",
										children: item.errorMessage
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: removingId === item.id || syncing,
								onClick: () => void handleRemoveItem(item.id),
								"aria-label": "Discard queued event",
								title: "Discard this queued event",
								className: "p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 cursor-pointer shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
							})]
						}, item.id);
					})
				})
			]
		})
	});
}
// src/components/scoreboard/CricketScorerConsole.tsx
var DISMISSAL_TYPES = [
	"BOWLED",
	"CAUGHT",
	"LBW",
	"RUN_OUT",
	"STUMPED",
	"HIT_WICKET",
	"RETIRED_HURT",
	"RETIRED_OUT"
];
function makeClientEventId(prefix) {
	return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function CricketScorerConsole({ stream, score, players, saving, pendingOps = 0, matchLocked = false, matchLockReason = "", onOpenMatchAgain, onScoreChange, onRefreshHistory, onRefreshStats, onOpenResultModal, onSubmitCricketEvent, onError, onSuccess }) {
	const details = (0, import_react.useMemo)(() => normalizeCricketDetails(score?.sportSpecificDetails || {}), [score?.sportSpecificDetails]);
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const chase = (0, import_react.useMemo)(() => computeCricketChaseState(details, teamA, teamB), [
		details,
		teamA,
		teamB
	]);
	const baseLockState = (0, import_react.useMemo)(() => isCricketScoringLocked(details), [details]);
	const completionLock = (0, import_react.useMemo)(() => isMatchCompletedLocked(stream, score), [stream, score]);
	const fullMatchLocked = Boolean(matchLocked || completionLock.locked);
	const lockState = {
		locked: baseLockState.locked || fullMatchLocked,
		reason: fullMatchLocked ? matchLockReason || completionLock.reason || baseLockState.reason : baseLockState.reason
	};
	const terminalBusy = saving || pendingOps > 0;
	const [batsman1, setBatsman1] = (0, import_react.useState)(details.batsman1 || "");
	const [batsman2, setBatsman2] = (0, import_react.useState)(details.batsman2 || "");
	const [bowler, setBowler] = (0, import_react.useState)(details.bowler || "");
	const [target, setTarget] = (0, import_react.useState)(String(details.target || 0));
	const [oversLimit, setOversLimit] = (0, import_react.useState)(String(details.oversLimit || 20));
	const [playersPerSide, setPlayersPerSide] = (0, import_react.useState)(String(details.playersPerSide || 11));
	const [shortA, setShortA] = (0, import_react.useState)(details.teamAShortName || "");
	const [shortB, setShortB] = (0, import_react.useState)(details.teamBShortName || "");
	const [tossWinner, setTossWinner] = (0, import_react.useState)(details.tossWinner || "");
	const [tossDecision, setTossDecision] = (0, import_react.useState)(details.tossDecision || "");
	const [isSuperOver, setIsSuperOver] = (0, import_react.useState)(Boolean(details.isSuperOver));
	const [soRunsA, setSoRunsA] = (0, import_react.useState)(String(details.superOverTeamARuns || 0));
	const [soWktsA, setSoWktsA] = (0, import_react.useState)(String(details.superOverTeamAWickets || 0));
	const [soRunsB, setSoRunsB] = (0, import_react.useState)(String(details.superOverTeamBRuns || 0));
	const [soWktsB, setSoWktsB] = (0, import_react.useState)(String(details.superOverTeamBWickets || 0));
	const [extrasPicker, setExtrasPicker] = (0, import_react.useState)(null);
	const [wicketOpen, setWicketOpen] = (0, import_react.useState)(false);
	const [wicketType, setWicketType] = (0, import_react.useState)("CAUGHT");
	const [dismissedRole, setDismissedRole] = (0, import_react.useState)("STRIKER");
	const [wicketFielder, setWicketFielder] = (0, import_react.useState)("");
	const [wicketRuns, setWicketRuns] = (0, import_react.useState)(0);
	const [wicketNewBatter, setWicketNewBatter] = (0, import_react.useState)("");
	const [endOverOpen, setEndOverOpen] = (0, import_react.useState)(false);
	const [nextOverBowler, setNextOverBowler] = (0, import_react.useState)("");
	const [completeInningsConfirmOpen, setCompleteInningsConfirmOpen] = (0, import_react.useState)(false);
	const [completingInnings, setCompletingInnings] = (0, import_react.useState)(false);
	const [secondInningsOpen, setSecondInningsOpen] = (0, import_react.useState)(false);
	const [secondBattingTeam, setSecondBattingTeam] = (0, import_react.useState)((details.firstInningsBattingTeam || details.battingTeam) === "A" ? "B" : "A");
	const [secondBatter1, setSecondBatter1] = (0, import_react.useState)("");
	const [secondBatter2, setSecondBatter2] = (0, import_react.useState)("");
	const [secondBowler, setSecondBowler] = (0, import_react.useState)("");
	const [secondOvers, setSecondOvers] = (0, import_react.useState)(String(details.oversLimit || 20));
	const [secondTarget, setSecondTarget] = (0, import_react.useState)("");
	const [startingSecondInnings, setStartingSecondInnings] = (0, import_react.useState)(false);
	const [showLiveScorecard, setShowLiveScorecard] = (0, import_react.useState)(false);
	const [substituteOpen, setSubstituteOpen] = (0, import_react.useState)(false);
	const [subRole, setSubRole] = (0, import_react.useState)("STRIKER");
	const [subTeam, setSubTeam] = (0, import_react.useState)(details.battingTeam);
	const [subPlayerOut, setSubPlayerOut] = (0, import_react.useState)("");
	const [subPlayerIn, setSubPlayerIn] = (0, import_react.useState)("");
	const [subReason, setSubReason] = (0, import_react.useState)("");
	const [toastConfirm, setToastConfirm] = (0, import_react.useState)(null);
	const flashToast = (label) => {
		setToastConfirm(label);
		window.setTimeout(() => setToastConfirm((cur) => cur === label ? null : cur), 1400);
	};
	(0, import_react.useEffect)(() => {
		setBatsman1(details.batsman1 || "");
		setBatsman2(details.batsman2 || "");
		setBowler(details.bowler || "");
		setTarget(String(details.target || 0));
		setOversLimit(String(details.oversLimit || 20));
		setPlayersPerSide(String(details.playersPerSide || 11));
		setShortA(details.teamAShortName || "");
		setShortB(details.teamBShortName || "");
		setTossWinner(details.tossWinner || "");
		setTossDecision(details.tossDecision || "");
		setIsSuperOver(Boolean(details.isSuperOver));
		setSoRunsA(String(details.superOverTeamARuns || 0));
		setSoWktsA(String(details.superOverTeamAWickets || 0));
		setSoRunsB(String(details.superOverTeamBRuns || 0));
		setSoWktsB(String(details.superOverTeamBWickets || 0));
	}, [details]);
	const roster = (0, import_react.useMemo)(() => mergeMatchRoster(stream, players), [stream, players]);
	const { battingRoster, bowlingRoster } = (0, import_react.useMemo)(() => {
		return {
			battingRoster: details.battingTeam === "A" ? roster.teamA : roster.teamB,
			bowlingRoster: details.battingTeam === "A" ? roster.teamB : roster.teamA
		};
	}, [roster, details.battingTeam]);
	const { secondBattingRoster, secondBowlingRoster } = (0, import_react.useMemo)(() => {
		return {
			secondBattingRoster: secondBattingTeam === "A" ? roster.teamA : roster.teamB,
			secondBowlingRoster: secondBattingTeam === "A" ? roster.teamB : roster.teamA
		};
	}, [roster, secondBattingTeam]);
	const strikerOptions = (0, import_react.useMemo)(() => {
		const other = batsman2.trim().toLowerCase();
		return other ? battingRoster.filter((p) => p.name.trim().toLowerCase() !== other) : battingRoster;
	}, [battingRoster, batsman2]);
	const nonStrikerOptions = (0, import_react.useMemo)(() => {
		const other = batsman1.trim().toLowerCase();
		return other ? battingRoster.filter((p) => p.name.trim().toLowerCase() !== other) : battingRoster;
	}, [battingRoster, batsman1]);
	const secondBatter1Options = (0, import_react.useMemo)(() => {
		const other = secondBatter2.trim().toLowerCase();
		return other ? secondBattingRoster.filter((p) => p.name.trim().toLowerCase() !== other) : secondBattingRoster;
	}, [secondBattingRoster, secondBatter2]);
	const secondBatter2Options = (0, import_react.useMemo)(() => {
		const other = secondBatter1.trim().toLowerCase();
		return other ? secondBattingRoster.filter((p) => p.name.trim().toLowerCase() !== other) : secondBattingRoster;
	}, [secondBattingRoster, secondBatter1]);
	(0, import_react.useEffect)(() => {
		if (roster.teamA.length === 0 && roster.teamB.length === 0) return;
		const batSet = new Set(battingRoster.map((p) => p.name.trim().toLowerCase()));
		const bowlSet = new Set(bowlingRoster.map((p) => p.name.trim().toLowerCase()));
		const b1Norm = batsman1.trim().toLowerCase();
		const b2Norm = batsman2.trim().toLowerCase();
		const bwNorm = bowler.trim().toLowerCase();
		if (b1Norm && !batSet.has(b1Norm) && bowlSet.has(b1Norm)) setBatsman1("");
		if (b2Norm && (!batSet.has(b2Norm) && bowlSet.has(b2Norm) || b1Norm && b2Norm === b1Norm)) setBatsman2("");
		if (bwNorm && !bowlSet.has(bwNorm) && batSet.has(bwNorm)) setBowler("");
	}, [
		battingRoster,
		bowlingRoster,
		roster.teamA.length,
		roster.teamB.length,
		batsman1,
		batsman2,
		bowler
	]);
	(0, import_react.useEffect)(() => {
		if (roster.teamA.length === 0 && roster.teamB.length === 0) return;
		const batSet = new Set(secondBattingRoster.map((p) => p.name.trim().toLowerCase()));
		const bowlSet = new Set(secondBowlingRoster.map((p) => p.name.trim().toLowerCase()));
		const s1 = secondBatter1.trim().toLowerCase();
		const s2 = secondBatter2.trim().toLowerCase();
		const sb = secondBowler.trim().toLowerCase();
		if (s1 && !batSet.has(s1) && bowlSet.has(s1)) setSecondBatter1("");
		if (s2 && (!batSet.has(s2) && bowlSet.has(s2) || s1 && s2 === s1)) setSecondBatter2("");
		if (sb && !bowlSet.has(sb) && batSet.has(sb)) setSecondBowler("");
	}, [
		secondBattingRoster,
		secondBowlingRoster,
		roster.teamA.length,
		roster.teamB.length,
		secondBatter1,
		secondBatter2,
		secondBowler
	]);
	function findPlayerIdByName(name, pool) {
		const norm = name.trim().toLowerCase();
		if (!norm) return void 0;
		return pool.find((p) => p.name.trim().toLowerCase() === norm)?.dbPlayerId;
	}
	async function dispatchDelivery(action, opts) {
		if (lockState.locked) {
			onError(lockState.reason);
			return;
		}
		const strikerName = (opts?.strikerOverride ?? batsman1).trim();
		const nonStrikerName = batsman2.trim();
		const bowlerName = (opts?.bowlerOverride ?? bowler).trim();
		const pId = findPlayerIdByName(opts?.dismissedOverride || strikerName, battingRoster);
		const bId = findPlayerIdByName(bowlerName, bowlingRoster);
		if (action.type === "WICKET") {
			triggerScorerHaptic("wicket");
			flashToast("WICKET Recorded");
		} else if (action.type === "RUNS" && (action.runs === 4 || action.runs === 6) || action.type === "NO_BALL" && (action.batRuns === 4 || action.batRuns === 6)) {
			triggerScorerHaptic("boundary");
			const r = action.type === "RUNS" ? action.runs : action.batRuns;
			flashToast(r === 6 ? "SIX (+6)!" : "FOUR (+4)!");
		} else {
			triggerScorerHaptic("tap");
			const label = action.type === "RUNS" ? action.runs === 0 ? "Dot Ball" : `+${action.runs} Run${action.runs === 1 ? "" : "s"}` : action.type === "WIDE" ? `Wide (+${(action.extraRuns || 0) + 1})` : action.type === "NO_BALL" ? "No Ball" : action.type === "BYE" ? `Bye (+${action.runs || 0})` : action.type === "LEG_BYE" ? `Leg Bye (+${action.runs || 0})` : "Delivery Logged";
			flashToast(label);
		}
		await onSubmitCricketEvent({
			clientEventId: makeClientEventId("cric"),
			sportType: "Cricket",
			action: {
				...action,
				striker: strikerName || void 0,
				nonStriker: nonStrikerName || void 0,
				bowler: bowlerName || void 0
			},
			playerId: pId,
			playerName: opts?.dismissedOverride || strikerName || void 0,
			assistPlayerId: bId,
			assistPlayerName: bowlerName || void 0
		});
	}
	async function handleConfirmCompleteInnings() {
		try {
			setCompletingInnings(true);
			onScoreChange((await scoreboardService.completeCricketInnings(stream.id, "MANUAL")).score);
			onRefreshHistory();
			onRefreshStats?.();
			setCompleteInningsConfirmOpen(false);
			onSuccess("1st Innings completed & locked. Setup 2nd Innings when ready.");
		} catch (err) {
			onError(extractApiError(err, "Failed to complete 1st innings."));
		} finally {
			setCompletingInnings(false);
		}
	}
	function openSecondInningsModal() {
		const firstSide = details.firstInningsBattingTeam || details.battingTeam || "A";
		const nextSide = firstSide === "A" ? "B" : "A";
		const firstRuns = firstSide === "A" ? details.teamARuns : details.teamBRuns;
		setSecondBattingTeam(nextSide);
		setSecondBatter1("");
		setSecondBatter2("");
		setSecondBowler("");
		setSecondOvers(String(details.oversLimit || 20));
		setSecondTarget(String(details.target > 0 ? details.target : firstRuns + 1));
		setSecondInningsOpen(true);
	}
	async function handleStartSecondInnings(e) {
		e.preventDefault();
		try {
			setStartingSecondInnings(true);
			const firstRunsLocal = (details.firstInningsBattingTeam || details.battingTeam || "A") === "A" ? details.teamARuns : details.teamBRuns;
			const resolvedTarget = Math.max(1, Math.floor(Number(secondTarget) || details.target || firstRunsLocal + 1 || 1));
			const resolvedOvers = Math.max(1, Math.min(90, Math.floor(Number(secondOvers) || details.oversLimit || 20)));
			onScoreChange((await scoreboardService.startSecondCricketInnings(stream.id, {
				battingTeam: secondBattingTeam,
				batsman1: secondBatter1.trim(),
				batsman2: secondBatter2.trim(),
				bowler: secondBowler.trim(),
				oversLimit: resolvedOvers,
				target: resolvedTarget
			})).score);
			onRefreshHistory();
			setSecondInningsOpen(false);
			onSuccess("2nd Innings started cleanly!");
		} catch (err) {
			onError(extractApiError(err, "Failed to start 2nd innings."));
		} finally {
			setStartingSecondInnings(false);
		}
	}
	async function handleSubmitWicket(e) {
		e.preventDefault();
		const dismissedName = dismissedRole === "NON_STRIKER" ? batsman2.trim() || batsman1.trim() || "" : batsman1.trim();
		await dispatchDelivery({
			type: "WICKET",
			wicketType,
			dismissedPlayer: dismissedName,
			newBatsman: wicketNewBatter.trim(),
			fielder: wicketFielder.trim(),
			batRuns: wicketRuns
		}, { dismissedOverride: dismissedName });
		setWicketOpen(false);
		setWicketFielder("");
		setWicketNewBatter("");
		setWicketRuns(0);
		setDismissedRole("STRIKER");
	}
	async function handleConfirmEndOver(e) {
		e.preventDefault();
		await onSubmitCricketEvent({
			clientEventId: makeClientEventId("endov"),
			sportType: "Cricket",
			action: {
				type: "END_OVER",
				nextBowler: nextOverBowler.trim() || void 0
			}
		});
		if (nextOverBowler.trim()) setBowler(nextOverBowler.trim());
		setEndOverOpen(false);
		setNextOverBowler("");
	}
	async function handleUpdateMeta() {
		await onSubmitCricketEvent({
			clientEventId: makeClientEventId("meta"),
			sportType: "Cricket",
			action: {
				type: "UPDATE_META",
				batsman1,
				batsman2,
				bowler,
				target: Number(target) || 0,
				oversLimit: Math.max(1, Math.min(90, Math.floor(Number(oversLimit) || 20))),
				playersPerSide: Math.max(2, Math.min(15, Math.floor(Number(playersPerSide) || 11))),
				teamAShortName: shortA,
				teamBShortName: shortB,
				tossWinner,
				tossDecision,
				isSuperOver,
				superOverTeamARuns: Number(soRunsA) || 0,
				superOverTeamAWickets: Number(soWktsA) || 0,
				superOverTeamBRuns: Number(soRunsB) || 0,
				superOverTeamBWickets: Number(soWktsB) || 0
			}
		});
	}
	function openSubstituteModal(initialRole = "STRIKER") {
		const batSide = details.battingTeam;
		const bowlSide = batSide === "A" ? "B" : "A";
		setSubRole(initialRole);
		setSubTeam(initialRole === "BOWLER" ? bowlSide : batSide);
		setSubPlayerOut(initialRole === "STRIKER" ? batsman1 : initialRole === "NON_STRIKER" ? batsman2 : initialRole === "BOWLER" ? bowler : "");
		setSubPlayerIn("");
		setSubReason("");
		setSubstituteOpen(true);
	}
	function handleSelectSubRole(nextRole) {
		const batSide = details.battingTeam;
		const bowlSide = batSide === "A" ? "B" : "A";
		setSubRole(nextRole);
		if (nextRole === "STRIKER") {
			setSubTeam(batSide);
			setSubPlayerOut(batsman1);
		} else if (nextRole === "NON_STRIKER") {
			setSubTeam(batSide);
			setSubPlayerOut(batsman2);
		} else if (nextRole === "BOWLER") {
			setSubTeam(bowlSide);
			setSubPlayerOut(bowler);
		} else setSubPlayerOut("");
		setSubPlayerIn("");
	}
	async function handleConfirmSubstitute(e) {
		e.preventDefault();
		const outClean = subPlayerOut.trim();
		const inClean = subPlayerIn.trim();
		if (!inClean) {
			onError("Select or enter the incoming substitute player.");
			return;
		}
		const resolvedTeam = subRole === "BOWLER" ? details.battingTeam === "A" ? "B" : "A" : subRole === "SQUAD" ? subTeam : details.battingTeam;
		const activePool = resolvedTeam === "A" ? roster.teamA : roster.teamB;
		const inId = findPlayerIdByName(inClean, activePool);
		const outId = findPlayerIdByName(outClean, activePool);
		await onSubmitCricketEvent({
			clientEventId: makeClientEventId("sub"),
			sportType: "Cricket",
			action: {
				type: "SUBSTITUTE_PLAYER",
				team: resolvedTeam,
				role: subRole,
				playerOut: outClean,
				playerIn: inClean,
				...subReason.trim() ? { reason: subReason.trim() } : {}
			},
			playerId: inId,
			playerName: inClean,
			assistPlayerId: outId,
			assistPlayerName: outClean || void 0
		});
		if (subRole === "STRIKER") setBatsman1(inClean);
		else if (subRole === "NON_STRIKER") setBatsman2(inClean);
		else if (subRole === "BOWLER") setBowler(inClean);
		setSubstituteOpen(false);
		setSubPlayerIn("");
		setSubReason("");
	}
	const activeTeamName = details.battingTeam === "A" ? teamA : teamB;
	const activeRuns = details.battingTeam === "A" ? details.teamARuns : details.teamBRuns;
	const activeWkts = details.battingTeam === "A" ? details.teamAWickets : details.teamBWickets;
	const activeBalls = details.battingTeam === "A" ? details.teamABalls : details.teamBBalls;
	const firstSide = details.firstInningsBattingTeam === "A" || details.firstInningsBattingTeam === "B" ? details.firstInningsBattingTeam : details.battingTeam;
	const firstTeamName = firstSide === "A" ? teamA : teamB;
	const firstRuns = firstSide === "A" ? details.teamARuns : details.teamBRuns;
	const firstWkts = firstSide === "A" ? details.teamAWickets : details.teamBWickets;
	const firstBalls = firstSide === "A" ? details.teamABalls : details.teamBBalls;
	const secondTeamDefaultName = firstSide === "A" ? teamB : teamA;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			chase.isInningsBreak && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl border-2 border-orange-400 bg-orange-50 p-4 sm:p-5 space-y-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-10 rounded-lg bg-orange-600 text-white flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold uppercase tracking-wider text-orange-800",
								children: "1st Innings Completed & Locked"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-base sm:text-lg font-bold text-slate-900 mt-0.5",
								children: [
									firstTeamName,
									": ",
									firstRuns,
									"/",
									firstWkts,
									" (",
									formatCricketOvers(firstBalls),
									" / ",
									details.oversLimit,
									" ov)"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-700 mt-1",
								children: [
									"Target for ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: secondTeamDefaultName }),
									":",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
										className: "font-mono text-orange-900 text-sm",
										children: [chase.target, " runs"]
									}),
									" in",
									" ",
									details.oversLimit,
									" overs."
								]
							})
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: terminalBusy,
						onClick: openSecondInningsModal,
						className: "min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-orange-700 shadow-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Start 2nd Innings" })]
					})]
				})
			}),
			(chase.isMatchCompleted || fullMatchLocked) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl border-2 border-emerald-500 bg-emerald-50 p-4 sm:p-5 space-y-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-5 h-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold uppercase tracking-wider text-emerald-800",
								children: "Match Completed · Scoring Locked"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-base sm:text-lg font-bold text-slate-900 mt-0.5",
								children: chase.isMatchCompleted ? chase.chaseSummaryText : lockState.reason
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 mt-0.5",
								children: "Click OPEN MATCH AGAIN to unlock score updates and corrections."
							})
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [onOpenMatchAgain && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy,
							onClick: () => void onOpenMatchAgain(),
							className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-extrabold uppercase tracking-wide hover:bg-slate-800 disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OPEN MATCH AGAIN" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onOpenResultModal,
							disabled: fullMatchLocked,
							className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Review Official Result" })]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-4 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 text-white",
									children: details.innings === 2 ? "2nd Innings" : "1st Innings"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-slate-500 font-mono tabular-nums",
									children: [
										"Max ",
										details.oversLimit,
										" ov · ",
										details.playersPerSide || 11,
										"/side"
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-lg sm:text-xl font-bold text-slate-900 mt-1 font-mono tabular-nums",
								children: [
									activeTeamName,
									": ",
									activeRuns,
									"/",
									activeWkts,
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-sm font-normal text-slate-500",
										children: [
											"(",
											formatCricketOvers(activeBalls),
											"/",
											details.oversLimit,
											" ov)"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-medium text-slate-700 mt-0.5",
								children: [
									chase.chaseSummaryText,
									" · CRR ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-bold",
										children: chase.crr
									}),
									chase.rrr !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										" · ",
										"RRR ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-bold text-orange-700",
											children: chase.rrr
										})
									] })
								]
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								toastConfirm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-bold animate-pulse",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toastConfirm })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowLiveScorecard((v) => !v),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "w-4 h-4 text-slate-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showLiveScorecard ? "Hide Scorecard" : "Full Scorecard" })]
								}),
								details.innings === 1 && !details.innings1Completed && !details.innings1Locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: terminalBusy || fullMatchLocked,
									onClick: () => setCompleteInningsConfirmOpen(true),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Complete 1st Innings" })]
								}),
								details.innings === 1 && (details.innings1Completed || details.innings1Locked) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: terminalBusy || fullMatchLocked,
									onClick: openSecondInningsModal,
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Start 2nd Innings" })]
								})
							]
						})]
					}),
					(() => {
						const currentOverBalls = getCurrentOverBalls(details);
						if (currentOverBalls.length === 0) return null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1",
								children: "This Over:"
							}), currentOverBalls.map((b, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-md font-mono text-xs font-bold tabular-nums ${b.includes("W") && !b.startsWith("Wd") ? "bg-red-600 text-white" : b === "4" || b === "6" ? "bg-emerald-600 text-white" : b.startsWith("Wd") || b.startsWith("Nb") ? "bg-amber-500 text-slate-950" : "bg-white border border-slate-300 text-slate-800"}`,
								children: b
							}, `${b}-${idx}`))]
						});
					})(),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
						disabled: lockState.locked,
						className: "space-y-4 disabled:opacity-55",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-600 mb-2",
								children: "Legal Delivery Runs (Auto-rotates strike & overs)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-4 sm:grid-cols-7 gap-2.5",
								children: [
									0,
									1,
									2,
									3,
									4,
									5,
									6
								].map((runs) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => dispatchDelivery({
										type: "RUNS",
										runs
									}),
									className: `min-h-[52px] rounded-xl font-mono text-base font-bold border transition-transform active:scale-[0.97] ${runs === 4 || runs === 6 ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700" : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"}`,
									children: runs === 0 ? "0 · Dot" : `+${runs}`
								}, runs))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-600 mb-2",
								children: "Extras, Wickets & Strike Control"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setExtrasPicker(extrasPicker === "WIDE" ? null : "WIDE"),
										className: `min-h-[48px] px-3 rounded-xl text-sm font-semibold border ${extrasPicker === "WIDE" ? "bg-amber-600 text-white border-amber-600" : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100"}`,
										children: "Wide"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setExtrasPicker(extrasPicker === "NO_BALL" ? null : "NO_BALL"),
										className: `min-h-[48px] px-3 rounded-xl text-sm font-semibold border ${extrasPicker === "NO_BALL" ? "bg-amber-600 text-white border-amber-600" : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100"}`,
										children: "No Ball"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setExtrasPicker(extrasPicker === "BYE" ? null : "BYE"),
										className: `min-h-[48px] px-3 rounded-xl text-sm font-semibold border ${extrasPicker === "BYE" ? "bg-slate-800 text-white border-slate-800" : "bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200"}`,
										children: "Bye"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setExtrasPicker(extrasPicker === "LEG_BYE" ? null : "LEG_BYE"),
										className: `min-h-[48px] px-3 rounded-xl text-sm font-semibold border ${extrasPicker === "LEG_BYE" ? "bg-slate-800 text-white border-slate-800" : "bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200"}`,
										children: "Leg Bye"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setWicketOpen(true),
										className: "min-h-[48px] px-3 rounded-xl text-sm font-bold bg-red-600 text-white hover:bg-red-700",
										children: "Wicket"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onSubmitCricketEvent({
											clientEventId: makeClientEventId("swap"),
											sportType: "Cricket",
											action: { type: "CHANGE_STRIKER" }
										}),
										className: "min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold bg-white text-slate-800 border border-slate-300 hover:bg-slate-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Swap Striker" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setNextOverBowler("");
											setEndOverOpen(true);
										},
										className: "min-h-[48px] px-3 rounded-xl text-xs font-semibold bg-slate-800 text-white hover:bg-slate-700",
										children: "End Over"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openSubstituteModal("STRIKER"),
										className: "min-h-[48px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 col-span-2 sm:col-span-1 lg:col-span-7",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Substitute Player" })]
									})
								]
							})] }),
							extrasPicker && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-bold text-amber-950",
									children: [
										extrasPicker === "WIDE" && "Wide Delivery Total Runs:",
										extrasPicker === "NO_BALL" && "No Ball (+1 Penalty + Bat Runs):",
										extrasPicker === "BYE" && "Byes Scored:",
										extrasPicker === "LEG_BYE" && "Leg Byes Scored:"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [
										extrasPicker === "WIDE" && [
											0,
											1,
											2,
											3,
											4
										].map((extra) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setExtrasPicker(null);
												dispatchDelivery({
													type: "WIDE",
													extraRuns: extra
												});
											},
											className: "min-h-[40px] px-3.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-slate-900 hover:bg-amber-100",
											children: extra === 0 ? "Wd (+1)" : `Wd + ${extra} (${extra + 1})`
										}, extra)),
										extrasPicker === "NO_BALL" && [
											0,
											1,
											2,
											3,
											4,
											6
										].map((bat) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setExtrasPicker(null);
												dispatchDelivery({
													type: "NO_BALL",
													extraRuns: 0,
													batRuns: bat
												});
											},
											className: "min-h-[40px] px-3.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-slate-900 hover:bg-amber-100",
											children: bat === 0 ? "Nb (+1)" : `Nb + ${bat} bat`
										}, bat)),
										(extrasPicker === "BYE" || extrasPicker === "LEG_BYE") && [
											1,
											2,
											3,
											4
										].map((runs) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												const kind = extrasPicker;
												setExtrasPicker(null);
												dispatchDelivery({
													type: kind,
													runs
												});
											},
											className: "min-h-[40px] px-3.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900 hover:bg-slate-100",
											children: [
												extrasPicker === "BYE" ? `B${runs}` : `Lb${runs}`,
												" (+",
												runs,
												")"
											]
										}, runs))
									]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
						disabled: fullMatchLocked,
						className: "pt-3 border-t border-slate-200 space-y-3 disabled:opacity-55",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Striker (On Strike)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
										compact: true,
										value: batsman1,
										onChange: (name) => setBatsman1(name),
										players: strikerOptions,
										placeholder: "Striker name (optional)",
										emptyOptionLabel: "-- Select striker --",
										ariaLabel: "Striker"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Non-Striker"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
										compact: true,
										value: batsman2,
										onChange: (name) => setBatsman2(name),
										players: nonStrikerOptions,
										placeholder: "Non-striker (optional)",
										emptyOptionLabel: "-- Select non-striker --",
										ariaLabel: "Non-Striker"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Current Bowler"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
										compact: true,
										value: bowler,
										onChange: (name) => setBowler(name),
										players: bowlingRoster,
										placeholder: "Bowler name (optional)",
										emptyOptionLabel: "-- Select bowler --",
										ariaLabel: "Current Bowler"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Overs / Side"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 1,
											max: 90,
											value: oversLimit,
											onChange: (e) => setOversLimit(e.target.value),
											"aria-label": "Overs limit",
											title: "Match Overs",
											className: "w-1/2 min-h-[40px] px-2.5 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 2,
											max: 15,
											value: playersPerSide,
											onChange: (e) => setPlayersPerSide(e.target.value),
											"aria-label": "Players per side",
											title: "Players per side",
											className: "w-1/2 min-h-[40px] px-2.5 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
										})]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Target / Codes"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												value: target,
												onChange: (e) => setTarget(e.target.value),
												"aria-label": "Target runs",
												className: "w-1/2 min-h-[40px] px-2.5 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												maxLength: 6,
												value: shortA,
												onChange: (e) => setShortA(e.target.value.toUpperCase()),
												placeholder: "TMA",
												"aria-label": "Team A Short Code",
												className: "w-1/4 min-h-[40px] px-1.5 py-1.5 text-xs font-mono uppercase border border-slate-300 rounded-lg"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												maxLength: 6,
												value: shortB,
												onChange: (e) => setShortB(e.target.value.toUpperCase()),
												placeholder: "TMB",
												"aria-label": "Team B Short Code",
												className: "w-1/4 min-h-[40px] px-1.5 py-1.5 text-xs font-mono uppercase border border-slate-300 rounded-lg"
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-end",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: saving,
											onClick: handleUpdateMeta,
											className: "w-full min-h-[40px] px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
											children: "Update Crease / Config"
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-medium text-slate-500 mr-1",
									children: "Overs Presets:"
								}), CRICKET_OVER_PRESETS.map((ov) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setOversLimit(String(ov)),
									className: `px-2 py-1 rounded text-[11px] font-mono font-semibold border ${Number(oversLimit) === ov ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
									children: ov
								}, ov))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-medium text-slate-600 mb-1",
										children: "Toss Winner"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: tossWinner,
										onChange: (e) => setTossWinner(e.target.value),
										className: "w-full min-h-[38px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: "-- Not Recorded --"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "A",
												children: teamA
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "B",
												children: teamB
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-medium text-slate-600 mb-1",
										children: "Toss Decision"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: tossDecision,
										onChange: (e) => setTossDecision(e.target.value),
										className: "w-full min-h-[38px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: "-- Decision --"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "BAT",
												children: "Bat"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "BOWL",
												children: "Bowl / Field"
											})
										]
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: isSuperOver,
											onChange: (e) => setIsSuperOver(e.target.checked),
											className: "w-4 h-4 rounded border-slate-300 text-emerald-600"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Super Over Tie-Breaker" })]
									}), isSuperOver && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-4 gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												value: soRunsA,
												onChange: (e) => setSoRunsA(e.target.value),
												placeholder: "A Runs",
												"aria-label": "Team A Super Over Runs",
												className: "min-h-[34px] px-2 text-xs font-mono border border-slate-300 rounded bg-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												max: 2,
												value: soWktsA,
												onChange: (e) => setSoWktsA(e.target.value),
												placeholder: "A Wkts",
												"aria-label": "Team A Super Over Wickets",
												className: "min-h-[34px] px-2 text-xs font-mono border border-slate-300 rounded bg-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												value: soRunsB,
												onChange: (e) => setSoRunsB(e.target.value),
												placeholder: "B Runs",
												"aria-label": "Team B Super Over Runs",
												className: "min-h-[34px] px-2 text-xs font-mono border border-slate-300 rounded bg-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												max: 2,
												value: soWktsB,
												onChange: (e) => setSoWktsB(e.target.value),
												placeholder: "B Wkts",
												"aria-label": "Team B Super Over Wickets",
												className: "min-h-[34px] px-2 text-xs font-mono border border-slate-300 rounded bg-white"
											})
										]
									})]
								})]
							})
						]
					})
				]
			}),
			showLiveScorecard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-slate-50 border border-slate-200 rounded-xl p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CricketScorecardPanel, {
					stream,
					score
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: wicketOpen,
				onClose: () => setWicketOpen(false),
				title: "Record Cricket Wicket",
				subtitle: "Specify dismissal details, fielder (optional), and incoming batter.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmitWicket,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Dismissal Type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: wicketType,
								onChange: (e) => setWicketType(e.target.value),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: DISMISSAL_TYPES.map((dt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: dt,
									children: dt.replace("_", " ")
								}, dt))
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Dismissed Batter"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: dismissedRole,
								onChange: (e) => setDismissedRole(e.target.value),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "STRIKER",
									children: batsman1 ? `Striker: ${batsman1}` : "Striker (Unselected)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "NON_STRIKER",
									children: batsman2 ? `Non-Striker: ${batsman2}` : "Non-Striker (Unselected)"
								})]
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Fielder / Keeper (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								value: wicketFielder,
								onChange: (name) => setWicketFielder(name),
								players: bowlingRoster,
								placeholder: "Catcher / Run-out fielder",
								emptyOptionLabel: "-- Select fielder (Optional) --",
								ariaLabel: "Fielder or Keeper"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Runs Completed on Ball"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: 4,
								value: wicketRuns,
								onChange: (e) => setWicketRuns(Math.max(0, Math.min(4, Number(e.target.value) || 0))),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Next Batsman / Incoming Batter (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: wicketNewBatter,
							onChange: (name) => setWicketNewBatter(name),
							players: battingRoster,
							placeholder: "Select or enter next batsman",
							emptyOptionLabel: "-- Select next batsman (Optional) --",
							ariaLabel: "Incoming New Batter"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setWicketOpen(false),
								className: "min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: saving,
								className: "min-h-[40px] px-5 py-2 text-sm font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50",
								children: "Confirm Wicket"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: endOverOpen,
				onClose: () => setEndOverOpen(false),
				title: "End Current Over",
				subtitle: "Marks over complete, rotates strike, and assigns next bowler.",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmEndOver,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Next Over Bowler (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
						value: nextOverBowler,
						onChange: (name) => setNextOverBowler(name),
						players: bowlingRoster,
						placeholder: "Select or type bowler name",
						emptyOptionLabel: "-- Select next bowler (Optional) --",
						ariaLabel: "Next Over Bowler"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setEndOverOpen(false),
							className: "min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: saving,
							className: "min-h-[40px] px-5 py-2 text-sm font-bold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
							children: "Complete Over"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: completeInningsConfirmOpen,
				onClose: () => setCompleteInningsConfirmOpen(false),
				onConfirm: handleConfirmCompleteInnings,
				loading: completingInnings,
				variant: "primary",
				title: "Complete & Lock 1st Innings?",
				message: `${activeTeamName} is currently ${activeRuns}/${activeWkts} (${formatCricketOvers(activeBalls)} ov). Completing the 1st innings will lock 1st innings scoring, set Target ${activeRuns + 1}, and move the match to INNINGS BREAK.`,
				confirmLabel: "Yes, Complete 1st Innings"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: secondInningsOpen,
				onClose: () => setSecondInningsOpen(false),
				title: "Start 2nd Innings",
				subtitle: "Confirm chasing team, target, opening batters, and opening bowler before resuming.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleStartSecondInnings,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Chasing / Batting Team"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: secondBattingTeam,
							onChange: (e) => setSecondBattingTeam(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "A",
								children: teamA
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "B",
								children: teamB
							})]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Target Runs (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								value: secondTarget,
								onChange: (e) => setSecondTarget(e.target.value),
								placeholder: String(firstRuns + 1),
								className: "w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Match Overs (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								max: 90,
								value: secondOvers,
								onChange: (e) => setSecondOvers(e.target.value),
								placeholder: String(details.oversLimit || 20),
								className: "w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Opening Striker (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								value: secondBatter1,
								onChange: (name) => setSecondBatter1(name),
								players: secondBatter1Options,
								placeholder: "Opening striker (optional)",
								emptyOptionLabel: "-- Select striker (Optional) --",
								ariaLabel: "Opening Striker"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Opening Non-Striker (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								value: secondBatter2,
								onChange: (name) => setSecondBatter2(name),
								players: secondBatter2Options,
								placeholder: "Non-striker (optional)",
								emptyOptionLabel: "-- Select non-striker (Optional) --",
								ariaLabel: "Opening Non-Striker"
							})] })]
						}),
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
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: startingSecondInnings,
								className: "min-h-[42px] inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: startingSecondInnings ? "Starting..." : "Confirm & Start 2nd Innings" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: substituteOpen,
				onClose: () => setSubstituteOpen(false),
				title: "Substitute Player",
				subtitle: "Swap an active or squad player from the team list. Updates Active Players & Match Timeline live.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmSubstitute,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1.5",
							children: "Substitution Role / Position"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
							children: [
								{
									id: "STRIKER",
									label: "Striker"
								},
								{
									id: "NON_STRIKER",
									label: "Non-Striker"
								},
								{
									id: "BOWLER",
									label: "Bowler"
								},
								{
									id: "SQUAD",
									label: "Team Squad"
								}
							].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleSelectSubRole(opt.id),
								className: `min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${subRole === opt.id ? "bg-violet-600 text-white border-violet-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: opt.label
							}, opt.id))
						})] }),
						subRole === "SQUAD" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Team"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2",
							children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setSubTeam(side);
									setSubPlayerOut("");
									setSubPlayerIn("");
								},
								className: `min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border truncate ${subTeam === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
								children: side === "A" ? teamA : teamB
							}, side))
						})] }),
						(() => {
							const sidePool = (subRole === "BOWLER" ? details.battingTeam === "A" ? "B" : "A" : subRole === "SQUAD" ? subTeam : details.battingTeam) === "A" ? roster.teamA : roster.teamB;
							const outNorm = subPlayerOut.trim().toLowerCase();
							const incomingPool = outNorm ? sidePool.filter((p) => p.name.trim().toLowerCase() !== outNorm) : sidePool;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Player Out (Swapped Out)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
									value: subPlayerOut,
									onChange: (name) => setSubPlayerOut(name),
									players: sidePool,
									placeholder: "Player leaving field",
									emptyOptionLabel: "-- Select outgoing player --",
									ariaLabel: "Player Out"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Substitute In (Team Roster)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
									value: subPlayerIn,
									onChange: (name) => setSubPlayerIn(name),
									players: incomingPool.length > 0 ? incomingPool : sidePool,
									placeholder: "Select or enter substitute",
									emptyOptionLabel: "-- Select substitute player --",
									ariaLabel: "Substitute Player In"
								})] })]
							});
						})(),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Reason (Optional)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-1.5 mb-2",
								children: [
									"Injury",
									"Tactical",
									"Concussion Sub",
									"Fielding Sub"
								].map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setSubReason(subReason === preset ? "" : preset),
									className: `px-2.5 py-1 rounded text-[11px] font-semibold border ${subReason === preset ? "bg-violet-100 border-violet-400 text-violet-900" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}`,
									children: preset
								}, preset))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 100,
								value: subReason,
								onChange: (e) => setSubReason(e.target.value),
								placeholder: "Optional substitution note (e.g. Retired hurt / Concussion)",
								className: "w-full min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSubstituteOpen(false),
								className: "min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: terminalBusy || !subPlayerIn.trim(),
								className: "min-h-[40px] inline-flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Confirm Substitution" })]
							})]
						})
					]
				})
			})
		]
	});
}
// src/components/scoreboard/kabaddi/KabaddiModals.tsx
var EXTRA_REASONS = [
	"Raider self-out",
	"Defender self-out",
	"Technical point",
	"Penalty point",
	"Score correction",
	"Other"
];
function MultiPointRaidModal({ open, onClose, team, teamName, oppTeamName, raiders, oppDefenders, defaultMode, rules, saving, onSubmit }) {
	const [touchPoints, setTouchPoints] = (0, import_react.useState)(2);
	const [includeBonus, setIncludeBonus] = (0, import_react.useState)(false);
	const [mode, setMode] = (0, import_react.useState)(defaultMode);
	const [raiderId, setRaiderId] = (0, import_react.useState)("");
	const [selectedDefIds, setSelectedDefIds] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		if (open) {
			setTouchPoints(2);
			setIncludeBonus(false);
			setMode(defaultMode);
			setRaiderId("");
			setSelectedDefIds([]);
		}
	}, [open, defaultMode]);
	const bonusValue = includeBonus ? rules.bonusPointValue || 1 : 0;
	const touchTotal = touchPoints * (rules.touchPointValue || 1);
	const grandTotal = touchTotal + bonusValue;
	const isSuper = grandTotal >= (rules.superRaidMinTotalPoints || 3);
	const toggleDefender = (id) => {
		setSelectedDefIds((prev) => {
			if (prev.includes(id)) return prev.filter((x) => x !== id);
			if (prev.length >= touchPoints) return [...prev.slice(1), id];
			return [...prev, id];
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: `Multi Points Raid · ${teamName}`,
		maxWidthClass: "max-w-xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4 text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 bg-slate-100 p-1 rounded-lg",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setMode("quick"),
						className: `flex-1 min-h-[38px] rounded-md text-xs font-bold uppercase tracking-wider ${mode === "quick" ? "bg-slate-900 text-white" : "text-slate-600"}`,
						children: "Quick Mode"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setMode("detailed"),
						className: `flex-1 min-h-[38px] rounded-md text-xs font-bold uppercase tracking-wider ${mode === "detailed" ? "bg-slate-900 text-white" : "text-slate-600"}`,
						children: "Detailed Mode (Select Players)"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-bold uppercase tracking-wider text-slate-500 mb-2",
					children: "Touch Points (Marks defenders out & revives)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-5 sm:grid-cols-9 gap-2",
					children: [
						1,
						2,
						3,
						4,
						5,
						6,
						7,
						8,
						9
					].map((num) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setTouchPoints(num);
							setSelectedDefIds((prev) => prev.slice(0, num));
						},
						className: `min-h-[44px] rounded-lg font-mono text-base font-extrabold border transition-colors ${touchPoints === num ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-900 border-slate-300 hover:bg-slate-50"}`,
						children: num
					}, num))
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-semibold text-slate-900",
						children: [
							"Include Bonus Point (+",
							rules.bonusPointValue || 1,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-slate-500",
						children: [
							"Adds +",
							rules.bonusPointValue || 1,
							" point only — bonus never marks defenders out or causes revival"
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: includeBonus,
						onChange: (e) => setIncludeBonus(e.target.checked),
						className: "w-5 h-5 rounded border-slate-300 text-[#EA580C]"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3.5 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "font-mono tabular-nums text-sm font-bold",
						children: [
							"Touch: ",
							touchTotal,
							" + Bonus: ",
							bonusValue,
							" = ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-orange-400 text-lg",
								children: [grandTotal, " Pts"]
							})
						]
					}), isSuper && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "px-2.5 py-1 rounded bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider",
						children: "SUPER RAID"
					})]
				}),
				mode === "detailed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 border-t border-slate-200 pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: [
							"Raider (",
							teamName,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: raiderId,
						onChange: (e) => setRaiderId(e.target.value),
						className: "w-full min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "-- Optional Raider Selection --"
						}), raiders.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: r.playerId,
							children: [r.jerseyNumber ? `#${r.jerseyNumber} ` : "", r.name]
						}, r.playerId))]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1.5",
						children: [
							"Select ",
							oppTeamName,
							" Defenders Put Out (",
							selectedDefIds.length,
							"/",
							touchPoints,
							" chosen)"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto",
						children: oppDefenders.map((d) => {
							const chosen = selectedDefIds.includes(d.playerId);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => toggleDefender(d.playerId),
								className: `min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border text-left flex items-center justify-between gap-1 ${chosen ? "bg-red-600 text-white border-red-600" : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "truncate",
									children: [d.jerseyNumber ? `#${d.jerseyNumber} ` : "", d.name]
								}), chosen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 shrink-0" })]
							}, d.playerId);
						})
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[44px] px-4 rounded-lg border border-slate-300 text-slate-700 font-semibold",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: saving,
						onClick: () => {
							const chosenRaider = raiders.find((r) => r.playerId === raiderId);
							const chosenDefs = oppDefenders.filter((d) => selectedDefIds.includes(d.playerId));
							onSubmit({
								team,
								touchPoints,
								includeBonus,
								raiderId: chosenRaider?.playerId,
								raiderName: chosenRaider?.name,
								defenderIds: chosenDefs.map((d) => d.playerId),
								defenderNames: chosenDefs.map((d) => d.name)
							});
						},
						className: "min-h-[44px] px-5 rounded-lg bg-[#EA580C] text-white font-bold uppercase tracking-wide hover:bg-orange-600 disabled:opacity-50",
						children: [
							"Update Raid (+",
							grandTotal,
							")"
						]
					})]
				})
			]
		})
	});
}
function ExtraPointsModal({ open, onClose, initialTeam, teamAName, teamBName, courtPlayersA, courtPlayersB, saving, onSubmit }) {
	const [team, setTeam] = (0, import_react.useState)(initialTeam);
	const [points, setPoints] = (0, import_react.useState)(1);
	const [reason, setReason] = (0, import_react.useState)("Technical point");
	const [customReason, setCustomReason] = (0, import_react.useState)("");
	const [playerId, setPlayerId] = (0, import_react.useState)("");
	const [markPlayerOut, setMarkPlayerOut] = (0, import_react.useState)(false);
	const [outTeam, setOutTeam] = (0, import_react.useState)(initialTeam === "A" ? "B" : "A");
	const [outPlayerId, setOutPlayerId] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (open) {
			setTeam(initialTeam);
			setPoints(1);
			setReason("Technical point");
			setCustomReason("");
			setPlayerId("");
			setMarkPlayerOut(false);
			setOutTeam(initialTeam === "A" ? "B" : "A");
			setOutPlayerId("");
		}
	}, [open, initialTeam]);
	const teamRoster = team === "A" ? courtPlayersA : courtPlayersB;
	const outRoster = (outTeam === "A" ? courtPlayersA : courtPlayersB).filter((p) => p.status === "ON_COURT");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Extra / Technical / Penalty Points",
		maxWidthClass: "max-w-lg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4 text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-bold uppercase text-slate-500 mb-1.5",
					children: "Award Points To"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 gap-2",
					children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setTeam(side);
							setOutTeam(side === "A" ? "B" : "A");
						},
						className: `min-h-[42px] px-3 rounded-lg font-bold border ${team === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
						children: side === "A" ? teamAName : teamBName
					}, side))
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-bold uppercase text-slate-500 mb-1",
						children: "Points"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						max: 25,
						value: points,
						onChange: (e) => setPoints(Math.max(0, Math.min(25, Number(e.target.value) || 0))),
						className: "w-full min-h-[42px] px-3 font-mono font-bold border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-bold uppercase text-slate-500 mb-1",
						children: "Reason"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						value: reason,
						onChange: (e) => setReason(e.target.value),
						className: "w-full min-h-[42px] px-3 border border-slate-300 rounded-lg bg-white",
						children: EXTRA_REASONS.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: r,
							children: r
						}, r))
					})] })]
				}),
				reason === "Other" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-semibold text-slate-700 mb-1",
					children: "Specify Reason"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					value: customReason,
					onChange: (e) => setCustomReason(e.target.value),
					placeholder: "e.g. Coach warning penalty",
					className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-semibold text-slate-700 mb-1",
					children: "Player Attribution (Optional)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: playerId,
					onChange: (e) => setPlayerId(e.target.value),
					className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "",
						children: "-- Team-level extra point --"
					}), teamRoster.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
						value: p.playerId,
						children: [p.jerseyNumber ? `#${p.jerseyNumber} ` : "", p.name]
					}, p.playerId))]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "checkbox",
						checked: markPlayerOut,
						onChange: (e) => setMarkPlayerOut(e.target.checked),
						className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-semibold text-slate-800",
						children: "Also mark a player OUT (e.g. self-out / line out)"
					})]
				}),
				markPlayerOut && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Team Putting Player Out"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: outTeam,
						onChange: (e) => setOutTeam(e.target.value),
						className: "w-full min-h-[38px] px-2.5 border border-slate-300 rounded-lg bg-white text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "A",
							children: teamAName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "B",
							children: teamBName
						})]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Specific Player"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: outPlayerId,
						onChange: (e) => setOutPlayerId(e.target.value),
						className: "w-full min-h-[38px] px-2.5 border border-slate-300 rounded-lg bg-white text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Next active player"
						}), outRoster.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: p.playerId,
							children: p.name
						}, p.playerId))]
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[42px] px-4 rounded-lg border border-slate-300 font-semibold",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: saving,
						onClick: () => {
							const pObj = teamRoster.find((p) => p.playerId === playerId);
							onSubmit({
								team,
								points,
								reason: reason === "Other" ? customReason.trim() || "Other extra point" : reason,
								playerId: pObj?.playerId,
								playerName: pObj?.name,
								markPlayerOut,
								outTeam: markPlayerOut ? outTeam : void 0,
								outPlayerId: markPlayerOut ? outPlayerId || void 0 : void 0
							});
						},
						className: "min-h-[42px] px-5 rounded-lg bg-[#EA580C] text-white font-bold hover:bg-orange-600 disabled:opacity-50",
						children: "Award Extra Points"
					})]
				})
			]
		})
	});
}
function KabaddiTimeoutModal({ open, onClose, teamAName, teamBName, details, saving, onStartTimeout }) {
	const max = details.rules.maxTimeoutsPerTeam || 2;
	const usedA = details.clock.timeoutCountA || 0;
	const usedB = details.clock.timeoutCountB || 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Call Official Timeout",
		maxWidthClass: "max-w-md",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4 text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-slate-600",
				children: [
					"Calling a timeout automatically pauses the match clock and starts a",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
						className: "font-mono",
						children: [details.rules.timeoutDurationSeconds, "s"]
					}),
					" official timeout countdown."
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: saving || usedA >= max,
					onClick: () => onStartTimeout("A"),
					className: "min-h-[60px] p-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-left disabled:opacity-45",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-bold text-slate-900 truncate",
						children: teamAName
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-mono text-xs text-slate-500 mt-0.5",
						children: [
							"Timeouts used: ",
							usedA,
							" / ",
							max
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: saving || usedB >= max,
					onClick: () => onStartTimeout("B"),
					className: "min-h-[60px] p-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-left disabled:opacity-45",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-bold text-slate-900 truncate",
						children: teamBName
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-mono text-xs text-slate-500 mt-0.5",
						children: [
							"Timeouts used: ",
							usedB,
							" / ",
							max
						]
					})]
				})]
			})]
		})
	});
}
function KabaddiPlayerOpsModal({ open, onClose, mode, teamAName, teamBName, courtPlayersA, courtPlayersB, saving, onSubstitute, onCard, onInjury }) {
	const [team, setTeam] = (0, import_react.useState)("A");
	const roster = team === "A" ? courtPlayersA : courtPlayersB;
	const onCourt = roster.filter((p) => p.status === "ON_COURT");
	const bench = roster.filter((p) => p.status === "BENCH");
	const injured = roster.filter((p) => p.status === "INJURED");
	const [playerOutId, setPlayerOutId] = (0, import_react.useState)("");
	const [playerInId, setPlayerInId] = (0, import_react.useState)("");
	const [targetPlayerId, setTargetPlayerId] = (0, import_react.useState)("");
	const [cardType, setCardType] = (0, import_react.useState)("YELLOW");
	const [customCardLabel, setCustomCardLabel] = (0, import_react.useState)("");
	const [actionImpact, setActionImpact] = (0, import_react.useState)("WARNING");
	const [penaltyPts, setPenaltyPts] = (0, import_react.useState)(0);
	const [injuryStatus, setInjuryStatus] = (0, import_react.useState)("INJURED");
	(0, import_react.useEffect)(() => {
		if (open) {
			setPlayerOutId("");
			setPlayerInId("");
			setTargetPlayerId("");
		}
	}, [open, team]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: mode === "SUBSTITUTION" ? "Player Substitution" : mode === "CARD" ? "Disciplinary Cards & Sanctions" : "Player Injury Status",
		maxWidthClass: "max-w-lg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4 text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 gap-2",
					children: ["A", "B"].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setTeam(s),
						className: `min-h-[40px] rounded-lg font-bold border ${team === s ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
						children: s === "A" ? teamAName : teamBName
					}, s))
				}),
				mode === "SUBSTITUTION" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: bench.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900",
						children: [
							"No substitute bench players available for ",
							team === "A" ? teamAName : teamBName,
							". Add players to the team roster (more than 7) so substitutes appear on bench."
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Player Leaving Court"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: playerOutId,
							onChange: (e) => setPlayerOutId(e.target.value),
							className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Select player leaving court --"
							}), onCourt.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: p.playerId,
								children: p.name
							}, p.playerId))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Substitute Coming In"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: playerInId,
							onChange: (e) => setPlayerInId(e.target.value),
							className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Select substitute --"
							}), bench.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: p.playerId,
								children: p.name
							}, p.playerId))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[40px] px-4 rounded-lg border border-slate-300",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving || !playerOutId || !playerInId,
								onClick: () => onSubstitute({
									team,
									playerOutId,
									playerInId
								}),
								className: "min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white font-bold disabled:opacity-45",
								children: "Confirm Substitution"
							})]
						})
					] })
				}),
				mode === "CARD" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Player"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: targetPlayerId,
							onChange: (e) => setTargetPlayerId(e.target.value),
							className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Select player --"
							}), roster.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: p.playerId,
								children: [
									p.name,
									" (",
									p.status,
									")"
								]
							}, p.playerId))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Card Type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: cardType,
								onChange: (e) => {
									const next = e.target.value;
									setCardType(next);
									if (next === "YELLOW") setActionImpact("SUSPEND");
									else if (next === "RED") setActionImpact("DISQUALIFY");
									else setActionImpact("WARNING");
								},
								className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "GREEN",
										children: "Green Card (Warning)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "YELLOW",
										children: "Yellow Card (Temp Suspension)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "RED",
										children: "Red Card (Disqualification)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CUSTOM",
										children: "Custom Tournament Card"
									})
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Court Impact"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: actionImpact,
								onChange: (e) => setActionImpact(e.target.value),
								className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "WARNING",
										children: "Warning Only"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SUSPEND",
										children: "Temporary Suspension"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "DISQUALIFY",
										children: "Disqualify Player"
									})
								]
							})] })]
						}),
						cardType === "CUSTOM" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: customCardLabel,
							onChange: (e) => setCustomCardLabel(e.target.value),
							placeholder: "Custom card name (e.g. Blue Card)",
							className: "w-full min-h-[38px] px-3 border border-slate-300 rounded-lg"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Penalty Points Awarded to Opponent (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 10,
							value: penaltyPts,
							onChange: (e) => setPenaltyPts(Math.max(0, Number(e.target.value) || 0)),
							className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg font-mono"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[40px] px-4 rounded-lg border border-slate-300",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving || !targetPlayerId,
								onClick: () => onCard({
									team,
									playerId: targetPlayerId,
									cardType,
									customLabel: customCardLabel,
									actionImpact,
									pointsToOpponent: penaltyPts
								}),
								className: "min-h-[40px] px-4 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700",
								children: "Issue Card"
							})]
						})
					]
				}),
				mode === "INJURY" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setInjuryStatus("INJURED");
									setTargetPlayerId("");
								},
								className: `min-h-[38px] rounded-lg text-xs font-bold border ${injuryStatus === "INJURED" ? "bg-amber-500 text-slate-950 border-amber-500" : "bg-white border-slate-300"}`,
								children: "Mark Injured (Pause)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setInjuryStatus("ON_COURT");
									setTargetPlayerId("");
								},
								className: `min-h-[38px] rounded-lg text-xs font-bold border ${injuryStatus === "ON_COURT" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white border-slate-300"}`,
								children: "Return to Court"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Player"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: targetPlayerId,
							onChange: (e) => setTargetPlayerId(e.target.value),
							className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Select player --"
							}), (injuryStatus === "INJURED" ? onCourt : injured).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: p.playerId,
								children: p.name
							}, p.playerId))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[40px] px-4 rounded-lg border border-slate-300",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving || !targetPlayerId,
								onClick: () => onInjury({
									team,
									playerId: targetPlayerId,
									status: injuryStatus
								}),
								className: "min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white font-bold disabled:opacity-45",
								children: "Update Injury Status"
							})]
						})
					]
				})
			]
		})
	});
}
function KabaddiRulesModal({ open, onClose, rules, saving, onSaveRules, onResetDefaults }) {
	const [draft, setDraft] = (0, import_react.useState)(rules);
	(0, import_react.useEffect)(() => {
		if (open) setDraft(rules);
	}, [open, rules]);
	const numField = (label, key, min = 0, max = 99) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
		className: "block text-[11px] font-semibold text-slate-600 mb-1",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		type: "number",
		min,
		max,
		value: Number(draft[key] ?? 0),
		onChange: (e) => setDraft((prev) => ({
			...prev,
			[key]: Math.max(min, Math.min(max, Number(e.target.value) || 0))
		})),
		className: "w-full min-h-[38px] px-2.5 font-mono text-sm border border-slate-300 rounded-lg"
	})] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Tournament Kabaddi Rules Configuration",
		maxWidthClass: "max-w-2xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4 text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 sm:grid-cols-3 gap-3",
					children: [
						numField("Players Per Side", "playersPerSide", 3, 12),
						numField("Touch Point Value", "touchPointValue", 1, 5),
						numField("Tackle Point Value", "unsuccessfulRaidDefenderPoints", 1, 5),
						numField("Bonus Point Value", "bonusPointValue", 1, 5),
						numField("Super Raid Min Total", "superRaidMinTotalPoints", 2, 10),
						numField("All-Out Bonus Points", "allOutBonusPoints", 1, 6),
						numField("Super Tackle Max Defenders", "superTackleMaxDefenders", 1, 6),
						numField("Super Tackle Points", "superTacklePoints", 1, 6),
						numField("Super Tackle Revivals", "superTackleRevivalCount", 0, 5),
						numField("Do-or-Die Empty Threshold", "doOrDieConsecutiveEmptyThreshold", 1, 5),
						numField("Do-or-Die Animation (Secs)", "doOrDieBannerDurationSec", 2, 120),
						numField("All-Out Animation (Secs)", "allOutBannerDurationSec", 2, 120),
						numField("Half Duration (Mins)", "halfDurationMinutes", 1, 60),
						numField("Halves Count", "halvesCount", 1, 4),
						numField("Break Duration (Mins)", "breakDurationMinutes", 1, 30),
						numField("Raid Timer Seconds", "raidTimerSeconds", 10, 60),
						numField("Timeout Duration (Secs)", "timeoutDurationSeconds", 10, 120),
						numField("Max Timeouts / Team", "maxTimeoutsPerTeam", 0, 10)
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: draft.raidTimerEnabled,
							onChange: (e) => setDraft((prev) => ({
								...prev,
								raidTimerEnabled: e.target.checked
							})),
							className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enable 30s Raid Timer" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] font-semibold text-slate-600 mb-1",
						children: "Tie Resolution Policy"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: draft.tieResolutionMode,
						onChange: (e) => setDraft((prev) => ({
							...prev,
							tieResolutionMode: e.target.value
						})),
						className: "w-full min-h-[38px] px-2.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "EXTRA_TIME",
								children: "Extra Time Halves"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "TIE_BREAKER",
								children: "5-Raid Tie-Breaker"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "GOLDEN_RAID",
								children: "Golden Raid Sudden Death"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "ALLOW_TIE",
								children: "Allow Tied Finish"
							})
						]
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: saving,
						onClick: onResetDefaults,
						className: "min-h-[40px] px-3.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50",
						children: "Reset Defaults"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300 font-semibold",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving,
							onClick: () => onSaveRules(draft),
							className: "min-h-[40px] px-5 rounded-lg bg-[#EA580C] text-white font-bold hover:bg-orange-600",
							children: "Save Match Rules"
						})]
					})]
				})
			]
		})
	});
}
function KabaddiCompleteMatchModal({ open, onClose, teamAName, teamBName, scoreA, scoreB, details, saving, onComplete, onStartExtraTime, onStartTieBreaker }) {
	const isTied = scoreA === scoreB;
	const tbDecided = details.isTieBreaker && details.tieBreakerScoreA !== details.tieBreakerScoreB;
	const autoWinnerName = scoreA > scoreB ? teamAName : scoreB > scoreA ? teamBName : tbDecided ? details.tieBreakerScoreA > details.tieBreakerScoreB ? teamAName : teamBName : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Complete Kabaddi Match & Calculate Winner",
		maxWidthClass: "max-w-lg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4 text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 rounded-xl bg-slate-950 text-white text-center space-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-mono uppercase tracking-wider text-slate-400",
						children: "Final Scoreboard Comparison"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-mono tabular-nums text-2xl font-extrabold",
						children: [
							teamAName,
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-orange-400",
								children: scoreA
							}),
							" –",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sky-400",
								children: scoreB
							}),
							" ",
							teamBName
						]
					}),
					autoWinnerName ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/25 border border-emerald-400/40 text-emerald-300 text-xs font-bold",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5" }),
							"Auto-Calculated Winner: ",
							autoWinnerName
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-bold text-amber-300",
						children: [
							"Scores are currently tied (",
							scoreA,
							"-",
							scoreB,
							")"
						]
					})
				]
			}), isTied && !tbDecided ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-600",
						children: "Choose how to resolve the tie according to tournament rules:"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving,
								onClick: () => {
									onStartExtraTime();
									onClose();
								},
								className: "min-h-[42px] px-3 rounded-lg border border-slate-300 font-semibold hover:bg-slate-50",
								children: "Start Extra Time"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving,
								onClick: () => {
									onStartTieBreaker();
									onClose();
								},
								className: "min-h-[42px] px-3 rounded-lg border border-slate-300 font-semibold hover:bg-slate-50",
								children: "Start 5-Raid Tie-Breaker"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving,
								onClick: () => onComplete({ goldenRaidWinner: "A" }),
								className: "min-h-[42px] px-3 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400",
								children: ["Golden Raid Winner: ", teamAName]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving,
								onClick: () => onComplete({ goldenRaidWinner: "B" }),
								className: "min-h-[42px] px-3 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400",
								children: ["Golden Raid Winner: ", teamBName]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: saving,
						onClick: () => onComplete({ allowDraw: true }),
						className: "w-full min-h-[42px] rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800",
						children: [
							"Confirm Match as Official Tie (",
							scoreA,
							"-",
							scoreB,
							")"
						]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-600",
					children: "Completing the match locks the clock & scoring, updates tournament standings/fixtures, and opens the official Winner Screen."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[42px] px-4 rounded-lg border border-slate-300 font-semibold",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: saving,
						onClick: () => onComplete(),
						className: "min-h-[42px] px-5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700",
						children: "Confirm & Complete Match"
					})]
				})]
			})]
		})
	});
}
function KabaddiUtilityModals({ timeOpen, onCloseTime, scoreCorrOpen, onCloseScoreCorr, forfeitOpen, onCloseForfeit, teamAName, teamBName, scoreA, scoreB, details, saving, onTimeCorrection, onScoreCorrection, onForfeit }) {
	const [mins, setMins] = (0, import_react.useState)(details.timerMinutes);
	const [secs, setSecs] = (0, import_react.useState)(details.timerSeconds);
	const [halfLabel, setHalfLabel] = (0, import_react.useState)(details.clock.halfLabel || details.half);
	const [corrA, setCorrA] = (0, import_react.useState)(scoreA);
	const [corrB, setCorrB] = (0, import_react.useState)(scoreB);
	const [corrReason, setCorrReason] = (0, import_react.useState)("");
	const [forfeitTeam, setForfeitTeam] = (0, import_react.useState)("B");
	const [forfeitReason, setForfeitReason] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (timeOpen) {
			setMins(details.timerMinutes);
			setSecs(details.timerSeconds);
			setHalfLabel(details.clock.halfLabel || details.half);
		}
	}, [timeOpen, details]);
	(0, import_react.useEffect)(() => {
		if (scoreCorrOpen) {
			setCorrA(scoreA);
			setCorrB(scoreB);
			setCorrReason("");
		}
	}, [
		scoreCorrOpen,
		scoreA,
		scoreB
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
			open: timeOpen,
			onClose: onCloseTime,
			title: "Match Clock Correction",
			maxWidthClass: "max-w-md",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-600 mb-1",
							children: "Minutes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 99,
							value: mins,
							onChange: (e) => setMins(Math.max(0, Math.min(99, Number(e.target.value) || 0))),
							className: "w-full min-h-[40px] px-3 font-mono border border-slate-300 rounded-lg"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-600 mb-1",
							children: "Seconds"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 59,
							value: secs,
							onChange: (e) => setSecs(Math.max(0, Math.min(59, Number(e.target.value) || 0))),
							className: "w-full min-h-[40px] px-3 font-mono border border-slate-300 rounded-lg"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-600 mb-1",
						children: "Half / Period"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: halfLabel,
						onChange: (e) => setHalfLabel(e.target.value),
						className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "1st Half",
								children: "1st Half"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Half Time",
								children: "Half Time"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "2nd Half",
								children: "2nd Half"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Extra Time",
								children: "Extra Time"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Tie-Breaker",
								children: "Tie-Breaker"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Golden Raid",
								children: "Golden Raid"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Full Time",
								children: "Full Time"
							})
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onCloseTime,
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving,
							onClick: () => onTimeCorrection(mins, secs, halfLabel),
							className: "min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white font-bold",
							children: "Apply Clock"
						})]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
			open: scoreCorrOpen,
			onClose: onCloseScoreCorr,
			title: "Audited Manual Score Correction",
			maxWidthClass: "max-w-md",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: teamAName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							value: corrA,
							onChange: (e) => setCorrA(Math.max(0, Number(e.target.value) || 0)),
							className: "w-full min-h-[42px] px-3 font-mono font-bold border border-slate-300 rounded-lg"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: teamBName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							value: corrB,
							onChange: (e) => setCorrB(Math.max(0, Number(e.target.value) || 0)),
							className: "w-full min-h-[42px] px-3 font-mono font-bold border border-slate-300 rounded-lg"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Audit Reason (Required)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: corrReason,
						onChange: (e) => setCorrReason(e.target.value),
						placeholder: "e.g. Referee overturned lobby out call",
						className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onCloseScoreCorr,
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || !corrReason.trim(),
							onClick: () => onScoreCorrection(corrA, corrB, corrReason.trim()),
							className: "min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white font-bold disabled:opacity-45",
							children: "Save Audited Correction"
						})]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
			open: forfeitOpen,
			onClose: onCloseForfeit,
			title: "Declare Match Forfeit",
			maxWidthClass: "max-w-md",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3",
						children: "The forfeiting team loses automatically and the opponent is awarded the win in tournament standings."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Forfeiting Team"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: forfeitTeam,
						onChange: (e) => setForfeitTeam(e.target.value),
						className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg bg-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: "A",
							children: [
								teamAName,
								" forfeits (",
								teamBName,
								" wins)"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: "B",
							children: [
								teamBName,
								" forfeits (",
								teamAName,
								" wins)"
							]
						})]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Reason"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: forfeitReason,
						onChange: (e) => setForfeitReason(e.target.value),
						placeholder: "e.g. Walkover / insufficient players",
						className: "w-full min-h-[40px] px-3 border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onCloseForfeit,
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving,
							onClick: () => onForfeit(forfeitTeam, forfeitReason.trim()),
							className: "min-h-[40px] px-4 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700",
							children: "Confirm Forfeit"
						})]
					})
				]
			})
		})
	] });
}
// src/components/scoreboard/kabaddi/KabaddiSidebarPanels.tsx
var SCORER_BUTTON_LABELS = [
	{
		key: "touchPoint",
		label: "TOUCH POINT"
	},
	{
		key: "unsuccessfulRaid",
		label: "TACKLE POINT (+1)"
	},
	{
		key: "emptyRaid",
		label: "EMPTY RAID"
	},
	{
		key: "bonusPoint",
		label: "BONUS POINT"
	},
	{
		key: "multiPointsRaid",
		label: "MULTI POINTS RAID"
	},
	{
		key: "superTackle",
		label: "SUPER TACKLE"
	},
	{
		key: "doOrDieRaid",
		label: "DO OR DIE RAID"
	},
	{
		key: "extraPoints",
		label: "EXTRA POINTS"
	}
];
var SCORER_PANEL_LABELS = [
	{
		key: "matchControls",
		label: "Match Controls Panel"
	},
	{
		key: "eventHistory",
		label: "Event History Panel"
	},
	{
		key: "raidHistory",
		label: "Raid History Timeline"
	},
	{
		key: "playerStats",
		label: "Player Statistics Table"
	},
	{
		key: "playerRoster",
		label: "Team Roster & Court Sheet"
	},
	{
		key: "timeoutControls",
		label: "Timeout Controls"
	},
	{
		key: "cardsDiscipline",
		label: "Cards & Discipline Controls"
	}
];
var VIEWER_DISPLAY_TOGGLES = [
	{
		key: "showTeamNames",
		label: "Team Names"
	},
	{
		key: "showTeamLogos",
		label: "Team Logos"
	},
	{
		key: "showScores",
		label: "Team Scores"
	},
	{
		key: "showMatchTimer",
		label: "Match Timer"
	},
	{
		key: "showHalf",
		label: "Half / Stage Label"
	},
	{
		key: "showRaidTimer",
		label: "30s Raid Timer"
	},
	{
		key: "showPlayersOnCourtDots",
		label: "Players on Court Dots"
	},
	{
		key: "showPlayerNames",
		label: "Court Player Names"
	},
	{
		key: "showJerseyNumbers",
		label: "Jersey Numbers"
	},
	{
		key: "showDoOrDieBanner",
		label: "Do-or-Die Banner"
	},
	{
		key: "showAllOutAnimation",
		label: "All-Out Animation Banner"
	},
	{
		key: "showSuperTackleBadge",
		label: "Super Tackle Badge"
	},
	{
		key: "showSuperRaidBadge",
		label: "Super Raid Badge"
	},
	{
		key: "showBonusBadge",
		label: "Bonus Point Badge"
	},
	{
		key: "showTimeoutBanner",
		label: "Official Timeout Banner"
	},
	{
		key: "showRaidHistory",
		label: "Spectator Raid History"
	},
	{
		key: "showPlayerStats",
		label: "Spectator Player Stats"
	},
	{
		key: "showSponsorLogos",
		label: "Sponsor Logos"
	},
	{
		key: "showTournamentLogo",
		label: "Tournament Badge / Name"
	},
	{
		key: "showMatchEvents",
		label: "Match Event Feed"
	},
	{
		key: "enableAnimations",
		label: "Motion Animations"
	}
];
function KabaddiSidebarPanels({ stream, score, details, history, players, playerStats, saving, formattedClock, activeTab, onChangeTab, onClockCommand, onOpenTimeCorrection, onOpenScoreCorrection, onOpenTimeout, onOpenRules, onOpenPlayerOps, onOpenForfeit, onOpenCompleteMatch, onReopenMatch, onCorrectEvent, onSyncRoster, onSaveScorerSettings, onResetScorerSettings, onSaveViewerSettings, onSaveRules, onResetViewerSettings }) {
	const teamAName = stream.teamAName || "Team A";
	const teamBName = stream.teamBName || "Team B";
	const [suspendReason, setSuspendReason] = (0, import_react.useState)("");
	const [scorerDraft, setScorerDraft] = (0, import_react.useState)(details.scorerSettings);
	const [viewerDraft, setViewerDraft] = (0, import_react.useState)(details.viewerDisplaySettings);
	const [dodDurationSec, setDodDurationSec] = (0, import_react.useState)(details.rules.doOrDieBannerDurationSec || 10);
	const [allOutDurationSec, setAllOutDurationSec] = (0, import_react.useState)(details.rules.allOutBannerDurationSec || 6);
	(0, import_react.useEffect)(() => {
		setScorerDraft(details.scorerSettings);
	}, [details.scorerSettings]);
	(0, import_react.useEffect)(() => {
		setViewerDraft(details.viewerDisplaySettings);
	}, [details.viewerDisplaySettings]);
	(0, import_react.useEffect)(() => {
		setDodDurationSec(details.rules.doOrDieBannerDurationSec || 10);
		setAllOutDurationSec(details.rules.allOutBannerDurationSec || 6);
	}, [details.rules.doOrDieBannerDurationSec, details.rules.allOutBannerDurationSec]);
	const panels = details.scorerSettings.panels;
	const isSuspended = details.clock.status === "SUSPENDED";
	const isRunning = details.clock.status === "RUNNING" || details.clock.status === "EXTRA_TIME";
	const visibleTabs = [
		...panels.matchControls ? [{
			id: "controls",
			label: "Controls",
			icon: SlidersVertical
		}] : [],
		...panels.eventHistory ? [{
			id: "events",
			label: "Events",
			icon: History
		}] : [],
		...panels.raidHistory ? [{
			id: "raids",
			label: "Raids",
			icon: Activity
		}] : [],
		...panels.playerStats ? [{
			id: "stats",
			label: "Stats",
			icon: ChartColumn
		}] : [],
		...panels.playerRoster ? [{
			id: "roster",
			label: "Roster",
			icon: Users
		}] : [],
		{
			id: "scorer_ui",
			label: "Scorer UI",
			icon: SlidersHorizontal
		},
		{
			id: "viewer_ui",
			label: "Viewer UI",
			icon: Eye
		}
	];
	const dbStatByPlayerId = /* @__PURE__ */ new Map();
	playerStats.forEach((st) => {
		const pid = typeof st.playerId === "object" && st.playerId ? st.playerId._id : String(st.playerId || "");
		if (pid) dbStatByPlayerId.set(pid, st);
	});
	const combinedPlayerRows = [...details.courtPlayersA.map((player) => ({
		teamName: teamAName,
		side: "A",
		player,
		dbStat: dbStatByPlayerId.get(player.playerId)
	})), ...details.courtPlayersB.map((player) => ({
		teamName: teamBName,
		side: "B",
		player,
		dbStat: dbStatByPlayerId.get(player.playerId)
	}))];
	const dbRosterCountA = players.filter((p) => resolveTeamId(p.teamId) === stream.teamAId).length;
	const dbRosterCountB = players.filter((p) => resolveTeamId(p.teamId) === stream.teamBId).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center gap-1 p-2 bg-slate-950/80 border-b border-slate-800 overflow-x-auto",
			children: visibleTabs.map((t) => {
				const Icon = t.icon;
				const active = activeTab === t.id;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onChangeTab(t.id),
					className: `min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${active ? "bg-[#EA580C] text-white" : "text-slate-400 hover:text-white hover:bg-slate-800"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.label })]
				}, t.id);
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 space-y-4 text-xs text-slate-200 max-h-[680px] overflow-y-auto",
			children: [
				activeTab === "controls" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
								children: "Match Half & Stage Transitions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({ type: "START_MATCH" }),
										className: "min-h-[42px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Start 1st Half" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({ type: "HALF_TIME" }),
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Half Time" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({
											type: "START_NEXT_HALF",
											halfNumber: 2
										}),
										className: "min-h-[42px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Start 2nd Half" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({
											type: "EXTRA_TIME",
											halfNumber: 1
										}),
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold disabled:opacity-40 whitespace-nowrap",
										children: "Extra Time"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({ type: "TIE_BREAKER" }),
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold disabled:opacity-40 whitespace-nowrap",
										children: "5-Raid Tie-Breaker"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({ type: "GOLDEN_RAID" }),
										className: "min-h-[42px] px-3 rounded-lg bg-amber-600/90 hover:bg-amber-500 text-slate-950 font-bold disabled:opacity-40 whitespace-nowrap",
										children: "Golden Raid"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-3 border-t border-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
								children: "Clock, Court & Official Actions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({ type: isRunning ? "PAUSE" : "RESUME" }),
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
										children: [isRunning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isRunning ? "Pause Clock" : "Resume Clock" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving,
										onClick: onOpenTimeCorrection,
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Time Correction" })]
									}),
									panels.timeoutControls && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: onOpenTimeout,
										className: "min-h-[42px] px-3 rounded-lg bg-sky-900/60 hover:bg-sky-800/70 border border-sky-700/60 text-sky-100 font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Official Timeout" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onClockCommand({ type: "SIDE_CHANGE" }),
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Swap Sides" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving,
										onClick: onOpenScoreCorrection,
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Score Correction" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving,
										onClick: onOpenRules,
										className: "min-h-[42px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Match Rules" })]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-3 border-t border-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
								children: "Player Management & Discipline"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onOpenPlayerOps("SUBSTITUTION"),
										className: "min-h-[42px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sub" })]
									}),
									panels.cardsDiscipline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onOpenPlayerOps("CARD"),
										className: "min-h-[42px] px-2.5 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 border border-amber-700/60 text-amber-200 font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cards" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => onOpenPlayerOps("INJURY"),
										className: "min-h-[42px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Injury" })]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5 pt-3 border-t border-slate-800",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
									children: "Match Lifecycle"
								}),
								!isSuspended ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: suspendReason,
										onChange: (e) => setSuspendReason(e.target.value),
										placeholder: "Suspend reason (rain, floodlight...)",
										className: "flex-1 min-h-[38px] px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: () => {
											onClockCommand({
												type: "SUSPEND_MATCH",
												reason: suspendReason.trim() || "Official Suspension"
											});
											setSuspendReason("");
										},
										className: "min-h-[38px] px-3 rounded-lg bg-amber-600 text-slate-950 font-bold hover:bg-amber-500 disabled:opacity-40 whitespace-nowrap",
										children: "Suspend"
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: saving,
									onClick: () => onClockCommand({ type: "RESUME_MATCH" }),
									className: "w-full min-h-[42px] rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-500",
									children: "Resume Suspended Match"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving || details.matchCompleted,
										onClick: onOpenForfeit,
										className: "min-h-[42px] px-3 rounded-lg bg-red-950/70 hover:bg-red-900/70 border border-red-800/70 text-red-200 font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Forfeit" })]
									}), details.matchCompleted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving,
										onClick: onReopenMatch,
										className: "min-h-[42px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reopen Match" })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: saving,
										onClick: onOpenCompleteMatch,
										className: "min-h-[42px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Complete Match" })]
									})]
								})
							]
						})
					]
				}),
				activeTab === "events" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
							children: [
								"Audited Event History (",
								history.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-[11px] text-slate-500",
							children: ["Clock ", formattedClock]
						})]
					}), history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-6 text-center text-slate-500",
						children: "No events recorded yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-slate-800",
						children: history.map((item) => {
							const isReverted = Boolean(item.reverted);
							const isUndo = item.entryType === "UNDO";
							const isCorrection = item.entryType === "CORRECTION" || item.isCorrection;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `py-2.5 flex items-start justify-between gap-2 ${isReverted ? "opacity-50" : ""}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `font-medium leading-snug ${isReverted ? "line-through text-slate-400" : "text-slate-100"}`,
										children: [
											isUndo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-amber-400 font-bold mr-1",
												children: "[UNDO]"
											}),
											isCorrection && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sky-400 font-bold mr-1",
												children: "[CORRECTION]"
											}),
											isReverted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-red-400 font-bold mr-1",
												children: "[REVERTED]"
											}),
											item.action
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500",
										children: [
											new Date(item.createdAt).toLocaleTimeString(),
											" ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono tabular-nums text-slate-400",
												children: [
													item.updatedScore?.teamAScore ?? 0,
													"-",
													item.updatedScore?.teamBScore ?? 0
												]
											})
										]
									})]
								}), (!item.entryType || item.entryType === "SCORE_UPDATE") && !isReverted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onCorrectEvent(item),
									className: "min-h-[30px] px-2 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 shrink-0",
									children: "Correct"
								})]
							}, item._id);
						})
					})]
				}),
				activeTab === "raids" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
						children: [
							"Raid Timeline (",
							details.raidTimeline.length,
							")"
						]
					}), details.raidTimeline.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-6 text-center text-slate-500",
						children: "No raids recorded yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-slate-800",
						children: details.raidTimeline.map((raid) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `py-2.5 space-y-1 ${raid.reverted ? "opacity-45 line-through" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-semibold text-white truncate",
									children: [
										raid.raidNumber ? `#${raid.raidNumber} ` : "",
										raid.team === "A" ? teamAName : teamBName,
										" ·",
										" ",
										raid.eventType.replace(/_/g, " ")
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono tabular-nums font-bold text-orange-400 shrink-0",
									children: [
										raid.points > 0 ? `+${raid.points}` : "0",
										" · ",
										raid.scoreSnapshot
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [raid.half, raid.clockText ? ` (${raid.clockText})` : ""] }),
									raid.playerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["· Player: ", raid.playerName] }),
									raid.defenderNames && raid.defenderNames.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["· Out: ", raid.defenderNames.join(", ")] }),
									raid.revivedNames && raid.revivedNames.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-emerald-400",
										children: ["· Revived: ", raid.revivedNames.join(", ")]
									}),
									raid.isDoOrDie && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-amber-300 font-bold",
										children: "· DO-OR-DIE"
									}),
									raid.isSuperRaid && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-orange-300 font-bold",
										children: "· SUPER RAID"
									}),
									raid.isSuperTackle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sky-300 font-bold",
										children: "· SUPER TACKLE"
									}),
									raid.isAllOut && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-red-400 font-bold",
										children: "· ALL-OUT"
									})
								]
							})]
						}, raid.id))
					})]
				}),
				activeTab === "stats" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
						children: "Live Kabaddi Player Statistics"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto border border-slate-800 rounded-xl",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse text-[11px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "bg-slate-950 border-b border-slate-800 text-slate-400 font-mono",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2.5 font-sans",
										children: "Player"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "Raid"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "Tck"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "Bon"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "Tot"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "R/Att"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "Empty"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "SR/ST"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-2 text-right",
										children: "Out/Rev"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-800/80 font-mono tabular-nums",
								children: combinedPlayerRows.map(({ teamName, player, dbStat }) => {
									const st = player.stats;
									const raidPts = Math.max(st.raidPoints, dbStat?.raidPoints || 0);
									const tacklePts = Math.max(st.tacklePoints, dbStat?.tacklePoints || 0);
									const bonusPts = Math.max(st.bonusPoints, dbStat?.bonusPoints || 0);
									const totalPts = Math.max(st.totalPoints, raidPts + tacklePts + bonusPts);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-800/40",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2 px-2.5 font-sans",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-semibold text-white truncate max-w-[120px]",
													children: [player.jerseyNumber ? `#${player.jerseyNumber} ` : "", player.name]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] text-slate-500 truncate max-w-[120px]",
													children: [
														teamName,
														" · ",
														player.status.replace("_", " ")
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-2 text-right font-bold text-orange-300",
												children: raidPts
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-2 text-right text-sky-300",
												children: tacklePts
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-2 text-right text-emerald-300",
												children: bonusPts
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-2 text-right font-bold text-white",
												children: totalPts
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2 px-2 text-right text-slate-300",
												children: [
													st.successfulRaids,
													"/",
													st.raidsAttempted
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-2 text-right text-slate-400",
												children: st.emptyRaids
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2 px-2 text-right text-amber-300",
												children: [
													st.superRaids,
													"/",
													st.superTackles
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2 px-2 text-right text-slate-300",
												children: [
													st.outCount,
													"/",
													st.revivals
												]
											})
										]
									}, player.playerId);
								})
							})]
						})
					})]
				}),
				activeTab === "roster" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
							children: "Team Rosters & Court Positions"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-slate-500",
							children: [
								"DB Roster available: ",
								teamAName,
								" (",
								dbRosterCountA,
								") · ",
								teamBName,
								" (",
								dbRosterCountB,
								")"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving || dbRosterCountA === 0 && dbRosterCountB === 0,
							onClick: onSyncRoster,
							className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white disabled:opacity-45 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sync DB Rosters" })]
						})]
					}), [{
						title: teamAName,
						side: "A",
						list: details.courtPlayersA
					}, {
						title: teamBName,
						side: "B",
						list: details.courtPlayersB
					}].map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 border-t border-slate-800 pt-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold text-white",
									children: group.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] font-mono text-slate-400",
									children: [
										"Active ",
										group.list.filter((p) => p.status === "ON_COURT").length,
										"/",
										details.rules.playersPerSide
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiCourtDots, {
								players: group.list,
								maxPlayers: details.rules.playersPerSide,
								teamName: group.title,
								side: group.side,
								showNames: true,
								showNumbers: true
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-800/80",
								children: group.list.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-1.5 flex items-center justify-between gap-2 text-[11px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "truncate text-slate-200",
										children: [
											p.jerseyNumber ? `#${p.jerseyNumber} ` : "",
											p.name,
											p.cards.green + p.cards.yellow + p.cards.red > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "ml-1.5 font-mono text-amber-300",
												children: [
													"(G:",
													p.cards.green,
													" Y:",
													p.cards.yellow,
													" R:",
													p.cards.red,
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-mono font-bold shrink-0 ${p.status === "ON_COURT" ? "text-emerald-400" : p.status === "OUT" ? "text-slate-500" : p.status === "DISQUALIFIED" ? "text-red-400" : "text-amber-300"}`,
										children: p.status.replace("_", " ")
									})]
								}, p.playerId))
							})
						]
					}, group.title))]
				}),
				activeTab === "scorer_ui" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
								children: "Enabled Scoring Buttons (Both Teams)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 gap-1.5",
								children: SCORER_BUTTON_LABELS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-200",
										children: item.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: scorerDraft.buttons[item.key],
										onChange: (e) => setScorerDraft((prev) => ({
											...prev,
											buttons: {
												...prev.buttons,
												[item.key]: e.target.checked
											}
										})),
										className: "w-4 h-4 rounded border-slate-600 text-[#EA580C]"
									})]
								}, item.key))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-3 border-t border-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
								children: "Visible Console Panels"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 gap-1.5",
								children: SCORER_PANEL_LABELS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-300",
										children: item.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: scorerDraft.panels[item.key],
										onChange: (e) => setScorerDraft((prev) => ({
											...prev,
											panels: {
												...prev.panels,
												[item.key]: e.target.checked
											}
										})),
										className: "w-4 h-4 rounded border-slate-600 text-[#EA580C]"
									})]
								}, item.key))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-3 border-t border-slate-800",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
									children: "Workflow Preferences"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 gap-2",
									children: ["quick", "detailed"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setScorerDraft((prev) => ({
											...prev,
											defaultScoringMode: m
										})),
										className: `min-h-[38px] rounded-lg font-bold uppercase border ${scorerDraft.defaultScoringMode === m ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-300 border-slate-700"}`,
										children: m === "quick" ? "Quick Scoring" : "Player Selection"
									}, m))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Confirm Reset / Undo / Forfeit actions" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: scorerDraft.confirmDestructiveActions,
										onChange: (e) => setScorerDraft((prev) => ({
											...prev,
											confirmDestructiveActions: e.target.checked
										})),
										className: "w-4 h-4 rounded border-slate-600 text-[#EA580C]"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving,
								onClick: () => {
									const def = createDefaultKabaddiScorerSettings();
									setScorerDraft(def);
									onResetScorerSettings();
								},
								className: "min-h-[40px] px-3 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Defaults" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving,
								onClick: () => onSaveScorerSettings(scorerDraft),
								className: "min-h-[40px] px-4 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white font-bold inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save Console Settings" })]
							})]
						})
					]
				}),
				activeTab === "viewer_ui" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
								children: "Live Spectator & OBS Display Preview"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2",
								children: [
									viewerDraft.showTournamentLogo && stream.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider text-orange-400 text-center",
										children: stream.tournamentName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 min-w-0",
												children: [viewerDraft.showTeamLogos && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: teamAName,
													logoUrl: stream.teamALogo,
													size: "sm"
												}), viewerDraft.showTeamNames && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-white truncate max-w-[90px]",
													children: teamAName
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center font-mono tabular-nums shrink-0",
												children: [viewerDraft.showScores && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-base font-extrabold text-white",
													children: [
														score?.teamAScore ?? 0,
														" - ",
														score?.teamBScore ?? 0
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[10px] text-emerald-400",
													children: [
														viewerDraft.showHalf ? details.half : "",
														viewerDraft.showHalf && viewerDraft.showMatchTimer ? " · " : "",
														viewerDraft.showMatchTimer ? formattedClock : "",
														viewerDraft.showRaidTimer && details.clock.raidTimerEnabled ? ` · R:${Math.ceil(details.clock.raidRemainingMs / 1e3)}s` : ""
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 min-w-0 justify-end",
												children: [viewerDraft.showTeamNames && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-white truncate max-w-[90px] text-right",
													children: teamBName
												}), viewerDraft.showTeamLogos && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: teamBName,
													logoUrl: stream.teamBLogo,
													size: "sm"
												})]
											})
										]
									}),
									viewerDraft.showPlayersOnCourtDots && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiCourtDots, {
											players: details.courtPlayersA,
											maxPlayers: details.rules.playersPerSide,
											teamName: teamAName,
											side: "A",
											compact: true,
											showNumbers: viewerDraft.showJerseyNumbers
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiCourtDots, {
											players: details.courtPlayersB,
											maxPlayers: details.rules.playersPerSide,
											teamName: teamBName,
											side: "B",
											compact: true,
											showNumbers: viewerDraft.showJerseyNumbers
										})]
									})
								]
							})]
						}),
						onSaveRules && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-orange-300",
								children: "OBS & Scoreboard Animation Timing (Seconds)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] text-slate-400 mb-1",
									children: "Do-or-Die Animation (s)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 2,
									max: 120,
									value: dodDurationSec,
									onChange: (e) => setDodDurationSec(Math.max(2, Math.min(120, Number(e.target.value) || 2))),
									className: "w-full min-h-[36px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] text-slate-400 mb-1",
									children: "All-Out Animation (s)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 2,
									max: 120,
									value: allOutDurationSec,
									onChange: (e) => setAllOutDurationSec(Math.max(2, Math.min(120, Number(e.target.value) || 2))),
									className: "w-full min-h-[36px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white"
								})] })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 gap-1.5",
							children: VIEWER_DISPLAY_TOGGLES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-200",
									children: item.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: viewerDraft[item.key],
									onChange: (e) => {
										const next = {
											...viewerDraft,
											[item.key]: e.target.checked
										};
										setViewerDraft(next);
										onSaveViewerSettings(next);
									},
									className: "w-4 h-4 rounded border-slate-600 text-[#EA580C]"
								})]
							}, item.key))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving,
								onClick: () => {
									const def = createDefaultKabaddiViewerSettings();
									setViewerDraft(def);
									onResetViewerSettings();
								},
								className: "min-h-[40px] px-3 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Defaults" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving,
								onClick: () => {
									onSaveViewerSettings(viewerDraft);
									if (onSaveRules && (dodDurationSec !== details.rules.doOrDieBannerDurationSec || allOutDurationSec !== details.rules.allOutBannerDurationSec)) onSaveRules({
										...details.rules,
										doOrDieBannerDurationSec: dodDurationSec,
										allOutBannerDurationSec: allOutDurationSec
									});
								},
								className: "min-h-[40px] px-4 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white font-bold inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save Viewer Layout" })]
							})]
						})
					]
				})
			]
		})]
	});
}
// src/components/scoreboard/kabaddi/KabaddiScorerConsole.tsx
function KabaddiScorerConsole({ stream, score, history, players, playerStats, matchLocked = false, onOpenMatchAgain, onScoreChange, onStreamChange, onRefreshHistory, onAddHistoryItem, onApplyUndoHistory, onRefreshStats, onError, onSuccess }) {
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [pendingOps, setPendingOps] = (0, import_react.useState)(0);
	const scoreRef = (0, import_react.useRef)(score);
	const confirmedScoreRef = (0, import_react.useRef)(score);
	const [sidebarOpen, setSidebarOpen] = (0, import_react.useState)(true);
	const [sidebarTab, setSidebarTab] = (0, import_react.useState)("controls");
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const [selectedRaiderA, setSelectedRaiderA] = (0, import_react.useState)("");
	const [selectedRaiderB, setSelectedRaiderB] = (0, import_react.useState)("");
	const [selectedDefA, setSelectedDefA] = (0, import_react.useState)("");
	const [selectedDefB, setSelectedDefB] = (0, import_react.useState)("");
	const [scoringMode, setScoringMode] = (0, import_react.useState)("quick");
	const [multiModalTeam, setMultiModalTeam] = (0, import_react.useState)(null);
	const [extraModalTeam, setExtraModalTeam] = (0, import_react.useState)(null);
	const [timeoutOpen, setTimeoutOpen] = (0, import_react.useState)(false);
	const [playerOpsMode, setPlayerOpsMode] = (0, import_react.useState)(null);
	const [rulesOpen, setRulesOpen] = (0, import_react.useState)(false);
	const [timeCorrOpen, setTimeCorrOpen] = (0, import_react.useState)(false);
	const [scoreCorrOpen, setScoreCorrOpen] = (0, import_react.useState)(false);
	const [forfeitOpen, setForfeitOpen] = (0, import_react.useState)(false);
	const [completeOpen, setCompleteOpen] = (0, import_react.useState)(false);
	const [winnerOpen, setWinnerOpen] = (0, import_react.useState)(false);
	const [correctionItem, setCorrectionItem] = (0, import_react.useState)(null);
	const [toastConfirm, setToastConfirm] = (0, import_react.useState)(null);
	const flashToast = (label) => {
		setToastConfirm(label);
		window.setTimeout(() => setToastConfirm((cur) => cur === label ? null : cur), 1400);
	};
	const details = (0, import_react.useMemo)(() => normalizeKabaddiDetails(score?.sportSpecificDetails), [score?.sportSpecificDetails]);
	(0, import_react.useEffect)(() => {
		setScoringMode(details.scorerSettings.defaultScoringMode || "quick");
	}, [details.scorerSettings.defaultScoringMode]);
	(0, import_react.useEffect)(() => {
		return subscribePendingScoreCount(stream.id, setPendingOps);
	}, [stream.id]);
	(0, import_react.useEffect)(() => {
		if (getPendingScoreCount(stream.id) === 0) {
			scoreRef.current = score;
			confirmedScoreRef.current = score;
		}
	}, [score, stream.id]);
	const completionLock = (0, import_react.useMemo)(() => isMatchCompletedLocked(stream, score), [stream, score]);
	const isCompleted = Boolean(details.matchCompleted || matchLocked || completionLock.locked);
	const isSuspended = details.clock.status === "SUSPENDED";
	const isClockTicking = Boolean(!isCompleted && (details.clock.status === "RUNNING" || details.clock.status === "EXTRA_TIME" || details.clock.status === "BREAK" || details.clock.raidRunning || details.clock.timeoutActive || details.doOrDie.active || details.lastAllOut?.triggeredAtIso && Date.now() - Date.parse(details.lastAllOut.triggeredAtIso) <= (details.rules.allOutBannerDurationSec || 5) * 1e3));
	(0, import_react.useEffect)(() => {
		if (!isClockTicking) return;
		setNowMs(Date.now());
		const id = window.setInterval(() => setNowMs(Date.now()), 500);
		return () => window.clearInterval(id);
	}, [isClockTicking]);
	const [prevCompleted, setPrevCompleted] = (0, import_react.useState)(Boolean(details.matchCompleted));
	(0, import_react.useEffect)(() => {
		if (!prevCompleted && details.matchCompleted) setWinnerOpen(true);
		setPrevCompleted(Boolean(details.matchCompleted));
	}, [details.matchCompleted, prevCompleted]);
	const clock = (0, import_react.useMemo)(() => computeEffectiveKabaddiClock(details, nowMs), [details, nowMs]);
	const teamAName = stream.teamAName || "Team A";
	const teamBName = stream.teamBName || "Team B";
	const scoreA = score?.teamAScore ?? 0;
	const scoreB = score?.teamBScore ?? 0;
	const actionDisabled = isCompleted || isSuspended;
	const terminalBusy = saving || pendingOps > 0;
	const undoableCount = history.filter((h) => (!h.entryType || h.entryType === "SCORE_UPDATE") && !h.reverted).length;
	const mergedRoster = (0, import_react.useMemo)(() => mergeMatchRoster(stream, players), [stream, players]);
	function buildSelectableCourtPlayers(side, activeCourtList, fullCourtList, rosterSide) {
		if (rosterSide.length === 0) return activeCourtList;
		const toCourtPlayer = (p) => ({
			playerId: p.dbPlayerId || p.id,
			name: p.name,
			team: side,
			jerseyNumber: p.jerseyNumber ?? void 0,
			role: p.position || void 0,
			status: "ON_COURT",
			cards: {
				green: 0,
				yellow: 0,
				red: 0,
				custom: []
			},
			stats: {
				raidPoints: 0,
				tacklePoints: 0,
				bonusPoints: 0,
				totalPoints: 0,
				raidsAttempted: 0,
				successfulRaids: 0,
				emptyRaids: 0,
				raidersTackled: 0,
				superRaids: 0,
				superTackles: 0,
				outCount: 0,
				revivals: 0,
				substitutions: 0
			}
		});
		const isGenericSlot = (p) => /^slot_[AB]_/i.test(p.playerId) || /^Player\s+\d+$/i.test(p.name.trim());
		if (!fullCourtList.some((p) => !isGenericSlot(p))) return rosterSide.map((p) => toCourtPlayer(p));
		const existingNames = new Set(fullCourtList.map((p) => p.name.trim().toLowerCase()));
		const extras = rosterSide.filter((p) => !existingNames.has(p.name.trim().toLowerCase())).map((p) => toCourtPlayer(p));
		return extras.length > 0 ? [...activeCourtList, ...extras] : activeCourtList;
	}
	async function dispatchEvent(action, successFallback) {
		const baseScore = scoreRef.current || score;
		const traceId = makeClientEventId$2("kbd");
		const apiStartAtMs = Date.now();
		const actionType = String(action?.type || "Kabaddi Event");
		if (actionType === "SUPER_TACKLE" || actionType === "MULTI_POINT_RAID" || actionType === "DO_OR_DIE_TRIGGER" || actionType === "ALL_OUT") triggerScorerHaptic("boundary");
		else if (actionType !== "SYNC_ROSTER") triggerScorerHaptic("tap");
		if (successFallback) flashToast(successFallback);
		startScoreTrace(traceId, `Kabaddi: ${actionType}`, apiStartAtMs);
		if (baseScore && actionType !== "SYNC_ROSTER") {
			const optimistic = applyOptimisticKabaddiEngineEvent(baseScore, action);
			if (optimistic) {
				scoreRef.current = optimistic;
				onScoreChange(optimistic);
			}
		}
		onError(null);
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
				confirmedScoreRef.current = res.score;
				if (getPendingScoreCount(stream.id) <= 1) {
					scoreRef.current = res.score;
					onScoreChange(res.score);
				}
				if (res.historyItem && onAddHistoryItem) onAddHistoryItem(res.historyItem);
				else onRefreshHistory();
				onRefreshStats?.();
				if (!res.duplicatePrevented) onSuccess(res.historyItem?.action || successFallback || "Kabaddi score updated.");
				return res;
			} catch (err) {
				if (getPendingScoreCount(stream.id) <= 1) {
					const rollback = confirmedScoreRef.current || baseScore;
					if (rollback) {
						scoreRef.current = rollback;
						onScoreChange(rollback);
					}
				}
				const msg = extractApiError(err, "Unable to apply Kabaddi scoring event.");
				completeScoreTraceApi(traceId, {
					status: "error",
					apiStartAtMs,
					errorText: msg
				});
				onError(msg);
				return null;
			}
		});
	}
	async function dispatchClock(command) {
		try {
			setSaving(true);
			onError(null);
			const res = await scoreboardService.controlKabaddiClock(stream.id, command);
			confirmedScoreRef.current = res.score;
			scoreRef.current = res.score;
			onScoreChange(res.score);
			if (res.historyItem && onAddHistoryItem) onAddHistoryItem(res.historyItem);
			else onRefreshHistory();
			onSuccess(res.historyItem?.action || "Match clock updated.");
		} catch (err) {
			onError(extractApiError(err, "Failed to update match clock."));
		} finally {
			setSaving(false);
		}
	}
	async function handleUndoLast() {
		triggerScorerHaptic("undo");
		flashToast("Undoing last raid...");
		const traceId = makeClientEventId$2("undo");
		const apiStartAtMs = Date.now();
		startScoreTrace(traceId, "Kabaddi: Undo", apiStartAtMs);
		try {
			setSaving(true);
			onError(null);
			const res = await scoreboardService.undoScore(stream.id, {
				clientEventId: traceId,
				traceId
			});
			completeScoreTraceApi(traceId, {
				status: "synced",
				apiStartAtMs,
				diag: res.diag
			});
			confirmedScoreRef.current = res.score;
			scoreRef.current = res.score;
			onScoreChange(res.score);
			if (!onApplyUndoHistory?.(res)) onRefreshHistory();
			onRefreshStats?.();
			onSuccess(`Undid: ${res.undoneAction}`);
		} catch (err) {
			const msg = extractApiError(err, "Unable to undo last update.");
			completeScoreTraceApi(traceId, {
				status: "error",
				apiStartAtMs,
				errorText: msg
			});
			onError(msg);
		} finally {
			setSaving(false);
		}
	}
	async function handleSyncRosterFromDb() {
		const teamAPlayers = mergedRoster.teamA.map((p) => ({
			playerId: p.dbPlayerId || p.id,
			name: p.name,
			jerseyNumber: p.jerseyNumber ?? void 0,
			role: p.position || void 0
		})).filter((p) => p.playerId && p.name);
		const teamBPlayers = mergedRoster.teamB.map((p) => ({
			playerId: p.dbPlayerId || p.id,
			name: p.name,
			jerseyNumber: p.jerseyNumber ?? void 0,
			role: p.position || void 0
		})).filter((p) => p.playerId && p.name);
		if (teamAPlayers.length === 0 && teamBPlayers.length === 0) {
			onError("No drafted or database roster players linked to Team A or Team B yet.");
			return;
		}
		await dispatchEvent({
			type: "SYNC_ROSTER",
			teamAPlayers,
			teamBPlayers
		}, "Team rosters synced to Kabaddi court sheet.");
	}
	async function handleSaveSettings(payload) {
		try {
			setSaving(true);
			onError(null);
			onScoreChange((await scoreboardService.saveKabaddiSettings(stream.id, payload)).score);
			onSuccess("Kabaddi configuration saved.");
		} catch (err) {
			onError(extractApiError(err, "Failed to save Kabaddi configuration."));
		} finally {
			setSaving(false);
		}
	}
	async function handleCompleteMatch(opts) {
		try {
			setSaving(true);
			onError(null);
			onScoreChange((await scoreboardService.completeKabaddiMatch(stream.id, opts)).score);
			onRefreshHistory();
			onRefreshStats?.();
			setCompleteOpen(false);
			setForfeitOpen(false);
			setWinnerOpen(true);
			onSuccess("Match completed and official winner calculated!");
		} catch (err) {
			onError(extractApiError(err, "Unable to complete match."));
		} finally {
			setSaving(false);
		}
	}
	async function handleReopenMatch() {
		if (onOpenMatchAgain) {
			await onOpenMatchAgain("Reopened via OPEN MATCH AGAIN");
			setWinnerOpen(false);
			return;
		}
		try {
			setSaving(true);
			onError(null);
			const res = await scoreboardService.reopenKabaddiMatch(stream.id, "Reopened via OPEN MATCH AGAIN");
			confirmedScoreRef.current = res.score;
			scoreRef.current = res.score;
			onScoreChange(res.score);
			if (res.stream) onStreamChange?.(res.stream);
			onRefreshHistory();
			setWinnerOpen(false);
			onSuccess("Match reopened for live scoring.");
		} catch (err) {
			onError(extractApiError(err, "Unable to reopen match."));
		} finally {
			setSaving(false);
		}
	}
	const btns = details.scorerSettings.buttons;
	const renderTeamScoringCard = (side) => {
		const isTeamA = side === "A";
		const name = isTeamA ? teamAName : teamBName;
		const logo = isTeamA ? stream.teamALogo : stream.teamBLogo;
		const teamScore = isTeamA ? scoreA : scoreB;
		const breakdown = isTeamA ? details.teamA : details.teamB;
		const activeRaider = details.activeRaidingTeam === side;
		const emptyStreak = isTeamA ? details.consecutiveEmptyRaidsA : details.consecutiveEmptyRaidsB;
		const courtList = isTeamA ? details.courtPlayersA : details.courtPlayersB;
		const oppCourtList = isTeamA ? details.courtPlayersB : details.courtPlayersA;
		const activeOnCourt = courtList.filter((p) => p.status === "ON_COURT");
		const oppActiveOnCourt = oppCourtList.filter((p) => p.status === "ON_COURT");
		const oppSide = isTeamA ? "B" : "A";
		const selectableTeamPlayers = buildSelectableCourtPlayers(side, activeOnCourt, courtList, isTeamA ? mergedRoster.teamA : mergedRoster.teamB);
		const selectableOppPlayers = buildSelectableCourtPlayers(oppSide, oppActiveOnCourt, oppCourtList, isTeamA ? mergedRoster.teamB : mergedRoster.teamA);
		const raiderId = isTeamA ? selectedRaiderA : selectedRaiderB;
		const defId = isTeamA ? selectedDefA : selectedDefB;
		const setRaiderId = isTeamA ? setSelectedRaiderA : setSelectedRaiderB;
		const setDefId = isTeamA ? setSelectedDefA : setSelectedDefB;
		const chosenRaider = selectableTeamPlayers.find((p) => p.playerId === raiderId);
		const chosenDefender = selectableOppPlayers.find((p) => p.playerId === defId);
		const superTackleEligible = activeOnCourt.length <= (details.rules.superTackleMaxDefenders || 3);
		const dodActiveForSide = details.doOrDie.active && details.doOrDie.team === side && clock.doOrDieVisible;
		const pendingDodForSide = isTeamA ? details.pendingDoOrDieA : details.pendingDoOrDieB;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `rounded-2xl border p-4 space-y-3.5 transition-colors ${activeRaider ? "bg-slate-900 border-[#EA580C]/70" : "bg-slate-900/75 border-slate-800"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name,
							logoUrl: logo,
							size: "md"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-base sm:text-lg font-extrabold text-white truncate",
										children: name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: actionDisabled || activeRaider,
										onClick: () => dispatchEvent({
											type: "SET_RAIDING_TEAM",
											team: side
										}),
										className: `min-h-[26px] px-2 rounded text-[10px] font-bold uppercase tracking-wider border ${activeRaider ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-950 text-slate-400 border-slate-700 hover:text-white"}`,
										children: activeRaider ? "RAIDING NOW" : "Set Raider"
									}),
									pendingDodForSide && !dodActiveForSide && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "min-h-[24px] inline-flex items-center px-2 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider",
										children: "Next Raid: Do-or-Die"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums",
								children: [
									"Raid ",
									breakdown.raidPoints,
									" · Tackle ",
									breakdown.tacklePoints,
									" · Bonus",
									" ",
									breakdown.bonusPoints,
									" · AO ",
									breakdown.allOutPoints,
									" · ST ",
									breakdown.superTackles
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right font-mono tabular-nums shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-3xl sm:text-4xl font-black text-white leading-none",
							children: teamScore
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-amber-300 font-semibold mt-1",
							children: [
								"Empty Streak: ",
								emptyStreak,
								"/",
								details.rules.doOrDieConsecutiveEmptyThreshold
							]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pt-2 border-t border-slate-800/80",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiCourtDots, {
						players: courtList,
						maxPlayers: details.rules.playersPerSide,
						teamName: name,
						side,
						showNumbers: details.viewerDisplaySettings.showJerseyNumbers
					})
				}),
				scoringMode === "detailed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: raiderId,
						onChange: (e) => setRaiderId(e.target.value),
						"aria-label": `${name} raider player`,
						className: "min-h-[38px] px-2.5 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Raider / Scorer (Optional)"
						}), selectableTeamPlayers.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: p.playerId,
							children: [
								p.jerseyNumber ? `#${p.jerseyNumber} ` : "",
								p.name,
								p.role ? ` (${p.role})` : ""
							]
						}, p.playerId))]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: defId,
						onChange: (e) => setDefId(e.target.value),
						"aria-label": `Opponent defender put out`,
						className: "min-h-[38px] px-2.5 text-xs rounded-lg bg-slate-950 border border-slate-700 text-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Opp Player Put Out (Optional)"
						}), selectableOppPlayers.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: p.playerId,
							children: [
								p.jerseyNumber ? `#${p.jerseyNumber} ` : "",
								p.name,
								p.role ? ` (${p.role})` : ""
							]
						}, p.playerId))]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2 pt-1",
					children: [
						btns.touchPoint && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => dispatchEvent({
								type: "TOUCH_POINT",
								team: side,
								raiderId: chosenRaider?.playerId,
								raiderName: chosenRaider?.name,
								defenderId: chosenDefender?.playerId,
								defenderName: chosenDefender?.name,
								clockText: clock.formattedClock
							}, `${name} Touch Point (+${details.rules.touchPointValue})`),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"TOUCH POINT (+",
								details.rules.touchPointValue,
								")"
							] })]
						}),
						btns.unsuccessfulRaid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => dispatchEvent({
								type: "TACKLE_POINT",
								team: side,
								defenderId: chosenRaider?.playerId,
								defenderName: chosenRaider?.name,
								raiderId: chosenDefender?.playerId,
								raiderName: chosenDefender?.name,
								clockText: clock.formattedClock
							}, `${name} Tackle Point (+${details.rules.unsuccessfulRaidDefenderPoints})`),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-red-700 hover:bg-red-600 border border-red-500/60 text-white text-xs font-extrabold uppercase tracking-wide disabled:opacity-40 whitespace-nowrap",
							children: [
								"TACKLE POINT (+",
								details.rules.unsuccessfulRaidDefenderPoints,
								")"
							]
						}),
						btns.emptyRaid && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => dispatchEvent({
								type: "EMPTY_RAID",
								team: side,
								raiderId: chosenRaider?.playerId,
								raiderName: chosenRaider?.name,
								clockText: clock.formattedClock
							}, `${name} Empty Raid`),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold uppercase tracking-wide disabled:opacity-40 whitespace-nowrap",
							children: "EMPTY RAID"
						}),
						btns.bonusPoint && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => dispatchEvent({
								type: "BONUS_POINT",
								team: side,
								raiderId: chosenRaider?.playerId,
								raiderName: chosenRaider?.name,
								clockText: clock.formattedClock
							}, `${name} Bonus Point (+${details.rules.bonusPointValue})`),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-extrabold uppercase tracking-wide disabled:opacity-40 whitespace-nowrap",
							children: [
								"BONUS POINT (+",
								details.rules.bonusPointValue,
								")"
							]
						}),
						btns.multiPointsRaid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => setMultiModalTeam(side),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "MULTI POINTS RAID" })]
						}),
						btns.superTackle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled || !superTackleEligible,
							title: superTackleEligible ? `Execute Super Tackle (+${details.rules.superTacklePoints})` : `Requires <= ${details.rules.superTackleMaxDefenders} defenders on court (${activeOnCourt.length} active)`,
							onClick: () => dispatchEvent({
								type: "SUPER_TACKLE",
								team: side,
								defenderId: chosenRaider?.playerId,
								defenderName: chosenRaider?.name,
								raiderId: chosenDefender?.playerId,
								raiderName: chosenDefender?.name,
								clockText: clock.formattedClock
							}, `${name} Super Tackle (+${details.rules.superTacklePoints})`),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 disabled:opacity-35 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"SUPER TACKLE (+",
								details.rules.superTacklePoints,
								")"
							] })]
						}),
						btns.doOrDieRaid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled || dodActiveForSide,
							onClick: () => dispatchEvent({
								type: "DO_OR_DIE_TRIGGER",
								team: side,
								triggerType: "MANUAL"
							}, `Team ${side} DO-OR-DIE RAID Triggered`),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wide inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: dodActiveForSide ? "DOD ACTIVE" : "DO OR DIE RAID" })]
						}),
						btns.extraPoints && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => setExtraModalTeam(side),
							className: "min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "EXTRA POINTS" })]
						})
					]
				})
			]
		});
	};
	const orderedSides = details.clock.sideSwapped ? ["B", "A"] : ["A", "B"];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "MaidanLive Kabaddi Scorer Console",
		className: "bg-slate-950 text-slate-100 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-slate-900 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 font-mono tabular-nums",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-2xl sm:text-3xl font-black text-white",
							children: clock.formattedClock
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col leading-tight",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-bold uppercase tracking-wider text-emerald-400",
								children: details.clock.halfLabel || details.half
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-slate-400",
								children: details.clock.status.replace("_", " ")
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5",
						children: [details.clock.status === "NOT_STARTED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || isCompleted,
							onClick: () => dispatchClock({ type: "START_MATCH" }),
							className: "min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Start Match" })]
						}) : details.clock.status === "RUNNING" || details.clock.status === "EXTRA_TIME" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || isCompleted,
							onClick: () => dispatchClock({ type: "PAUSE" }),
							className: "min-h-[40px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pause" })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || isCompleted,
							onClick: () => dispatchClock({ type: "RESUME" }),
							className: "min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Resume" })]
						}), details.rules.raidTimerEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono tabular-nums text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400",
									children: "Raid"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `font-black ${clock.raidRemainingSec <= 5 ? "text-red-400" : "text-orange-400"}`,
									children: [String(clock.raidRemainingSec).padStart(2, "0"), "s"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: actionDisabled,
									onClick: () => dispatchClock({ type: details.clock.raidRunning ? "PAUSE_RAID_TIMER" : "START_RAID_TIMER" }),
									"aria-label": details.clock.raidRunning ? "Pause raid timer" : "Start raid timer",
									className: "p-1 rounded hover:bg-slate-800 text-slate-200",
									children: details.clock.raidRunning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: actionDisabled,
									onClick: () => dispatchClock({ type: "RESET_RAID_TIMER" }),
									"aria-label": "Reset raid timer",
									className: "p-1 rounded hover:bg-slate-800 text-slate-200",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" })
								})
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						toastConfirm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["✓ ", toastConfirm] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex p-0.5 rounded-lg bg-slate-950 border border-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setScoringMode("quick"),
								className: `min-h-[34px] px-2.5 rounded-md text-[11px] font-bold whitespace-nowrap ${scoringMode === "quick" ? "bg-slate-800 text-white" : "text-slate-400"}`,
								children: "Quick"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setScoringMode("detailed"),
								className: `min-h-[34px] px-2.5 rounded-md text-[11px] font-bold whitespace-nowrap ${scoringMode === "detailed" ? "bg-slate-800 text-white" : "text-slate-400"}`,
								children: "Player Pick"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => dispatchEvent({
								type: "SET_RAIDING_TEAM",
								team: details.activeRaidingTeam === "A" ? "B" : "A"
							}),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-3.5 h-3.5 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Raid: ", details.activeRaidingTeam === "A" ? teamAName : teamBName] })]
						}),
						details.scorerSettings.panels.timeoutControls && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: actionDisabled,
							onClick: () => details.clock.timeoutActive ? dispatchClock({ type: "END_TIMEOUT" }) : setTimeoutOpen(true),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-sky-900/60 hover:bg-sky-800/70 border border-sky-700/60 text-xs font-semibold text-sky-100 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: details.clock.timeoutActive ? "End Timeout" : "Timeout" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy || isCompleted || undoableCount === 0,
							onClick: handleUndoLast,
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold disabled:opacity-40 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Undo" })]
						}),
						isCompleted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy,
							onClick: () => void handleReopenMatch(),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-950 text-xs font-extrabold uppercase tracking-wide whitespace-nowrap disabled:opacity-40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OPEN MATCH AGAIN" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setWinnerOpen(true),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Winner Screen" })]
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: terminalBusy,
							onClick: () => setCompleteOpen(true),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold whitespace-nowrap disabled:opacity-40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Complete Match" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setSidebarOpen((v) => !v),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold whitespace-nowrap",
							children: [sidebarOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelRightClose, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelRightOpen, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sidebarOpen ? "Hide Tools" : "Tools" })]
						})
					]
				})]
			}),
			isSuspended && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-3 rounded-xl bg-amber-500/20 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 font-semibold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Match Suspended: ", details.clock.suspendedReason || "Paused by officials"] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: terminalBusy,
					onClick: () => dispatchClock({ type: "RESUME_MATCH" }),
					className: "min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-40",
					children: "Resume Match"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiAnimations, {
				streamId: stream.id,
				teamAName,
				teamBName,
				doOrDie: details.doOrDie,
				doOrDieVisible: clock.doOrDieVisible,
				doOrDieRemainingSec: clock.doOrDieRemainingSec,
				lastAllOut: details.lastAllOut,
				allOutDurationSec: details.rules.allOutBannerDurationSec,
				timeoutActive: details.clock.timeoutActive,
				timeoutTeam: details.clock.timeoutTeam,
				timeoutRemainingSec: clock.timeoutRemainingSec,
				displaySettings: details.viewerDisplaySettings,
				onClearDoOrDie: () => dispatchEvent({ type: "CLEAR_DO_OR_DIE" }, "Do-or-Die cleared")
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `grid grid-cols-1 gap-4 ${sidebarOpen ? "xl:grid-cols-[1fr_390px]" : ""}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-4",
							children: orderedSides.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: renderTeamScoringCard(s) }, s))
						}),
						isCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiWinnerScreen, {
							inline: true,
							stream,
							score,
							details,
							onReopenMatch: handleReopenMatch
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold uppercase tracking-wider text-slate-400",
									children: "Recent Kabaddi Events"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-slate-500",
									children: [
										"Raid #",
										details.raidNumber,
										" · ",
										details.raidTimeline.length,
										" logged"
									]
								})]
							}), details.raidTimeline.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "No raids scored yet — tap any scoring button above to begin."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-1.5 max-h-40 overflow-y-auto",
								children: details.raidTimeline.slice(0, 6).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-800/70 last:border-b-0 ${item.reverted ? "opacity-45 line-through" : ""}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-200 truncate",
										children: item.description || item.eventType
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums font-bold text-orange-400 shrink-0",
										children: item.scoreSnapshot
									})]
								}, item.id))
							})]
						})
					]
				}), sidebarOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiSidebarPanels, {
					stream,
					score,
					details,
					history,
					players,
					playerStats,
					saving: terminalBusy,
					formattedClock: clock.formattedClock,
					activeTab: sidebarTab,
					onChangeTab: setSidebarTab,
					onClockCommand: dispatchClock,
					onOpenTimeCorrection: () => setTimeCorrOpen(true),
					onOpenScoreCorrection: () => setScoreCorrOpen(true),
					onOpenTimeout: () => setTimeoutOpen(true),
					onOpenRules: () => setRulesOpen(true),
					onOpenPlayerOps: (mode) => setPlayerOpsMode(mode),
					onOpenForfeit: () => setForfeitOpen(true),
					onOpenCompleteMatch: () => setCompleteOpen(true),
					onReopenMatch: handleReopenMatch,
					onCorrectEvent: (item) => setCorrectionItem(item),
					onSyncRoster: handleSyncRosterFromDb,
					onSaveScorerSettings: (scorerSettings) => handleSaveSettings({ scorerSettings }),
					onResetScorerSettings: () => handleSaveSettings({ resetScorerDefaults: true }),
					onSaveViewerSettings: (viewerDisplaySettings) => handleSaveSettings({ viewerDisplaySettings }),
					onSaveRules: (rules) => handleSaveSettings({ rules }),
					onResetViewerSettings: () => handleSaveSettings({ resetViewerDefaults: true })
				})]
			}),
			multiModalTeam && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MultiPointRaidModal, {
				open: Boolean(multiModalTeam),
				onClose: () => setMultiModalTeam(null),
				team: multiModalTeam,
				teamName: multiModalTeam === "A" ? teamAName : teamBName,
				oppTeamName: multiModalTeam === "A" ? teamBName : teamAName,
				raiders: buildSelectableCourtPlayers(multiModalTeam, (multiModalTeam === "A" ? details.courtPlayersA : details.courtPlayersB).filter((p) => p.status === "ON_COURT"), multiModalTeam === "A" ? details.courtPlayersA : details.courtPlayersB, multiModalTeam === "A" ? mergedRoster.teamA : mergedRoster.teamB),
				oppDefenders: buildSelectableCourtPlayers(multiModalTeam === "A" ? "B" : "A", (multiModalTeam === "A" ? details.courtPlayersB : details.courtPlayersA).filter((p) => p.status === "ON_COURT"), multiModalTeam === "A" ? details.courtPlayersB : details.courtPlayersA, multiModalTeam === "A" ? mergedRoster.teamB : mergedRoster.teamA),
				defaultMode: scoringMode,
				rules: details.rules,
				saving: false,
				onSubmit: async (payload) => {
					await dispatchEvent({
						type: "MULTI_POINT_RAID",
						...payload,
						clockText: clock.formattedClock
					}, "Multi-point raid recorded");
					setMultiModalTeam(null);
				}
			}),
			extraModalTeam && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExtraPointsModal, {
				open: Boolean(extraModalTeam),
				onClose: () => setExtraModalTeam(null),
				initialTeam: extraModalTeam,
				teamAName,
				teamBName,
				courtPlayersA: details.courtPlayersA,
				courtPlayersB: details.courtPlayersB,
				saving: false,
				onSubmit: async (payload) => {
					await dispatchEvent({
						type: "EXTRA_POINTS",
						...payload,
						clockText: clock.formattedClock
					}, "Extra points awarded");
					setExtraModalTeam(null);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiTimeoutModal, {
				open: timeoutOpen,
				onClose: () => setTimeoutOpen(false),
				teamAName,
				teamBName,
				details,
				saving: terminalBusy,
				onStartTimeout: async (team) => {
					await dispatchClock({
						type: "START_TIMEOUT",
						team
					});
					setTimeoutOpen(false);
				}
			}),
			playerOpsMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiPlayerOpsModal, {
				open: Boolean(playerOpsMode),
				onClose: () => setPlayerOpsMode(null),
				mode: playerOpsMode,
				teamAName,
				teamBName,
				courtPlayersA: details.courtPlayersA,
				courtPlayersB: details.courtPlayersB,
				saving,
				onSubstitute: async (payload) => {
					await dispatchEvent({
						type: "SUBSTITUTION",
						...payload
					});
					setPlayerOpsMode(null);
				},
				onCard: async (payload) => {
					await dispatchEvent({
						type: "CARD",
						...payload
					});
					setPlayerOpsMode(null);
				},
				onInjury: async (payload) => {
					await dispatchEvent({
						type: "INJURY",
						...payload
					});
					setPlayerOpsMode(null);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiRulesModal, {
				open: rulesOpen,
				onClose: () => setRulesOpen(false),
				rules: details.rules,
				saving: terminalBusy,
				onSaveRules: async (rules) => {
					await handleSaveSettings({ rules });
					setRulesOpen(false);
				},
				onResetDefaults: async () => {
					await handleSaveSettings({ resetRulesDefaults: true });
					setRulesOpen(false);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiUtilityModals, {
				timeOpen: timeCorrOpen,
				onCloseTime: () => setTimeCorrOpen(false),
				scoreCorrOpen,
				onCloseScoreCorr: () => setScoreCorrOpen(false),
				forfeitOpen,
				onCloseForfeit: () => setForfeitOpen(false),
				teamAName,
				teamBName,
				scoreA,
				scoreB,
				details,
				saving: terminalBusy,
				onTimeCorrection: async (minutes, seconds, halfLabel) => {
					await dispatchClock({
						type: "TIME_CORRECTION",
						minutes,
						seconds,
						halfLabel
					});
					setTimeCorrOpen(false);
				},
				onScoreCorrection: async (nextA, nextB, reason) => {
					await dispatchEvent({
						type: "MANUAL_SCORE_CORRECTION",
						teamAScore: nextA,
						teamBScore: nextB,
						reason
					});
					setScoreCorrOpen(false);
				},
				onForfeit: async (fTeam, reason) => {
					await handleCompleteMatch({
						forfeitTeam: fTeam,
						forfeitReason: reason
					});
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiCompleteMatchModal, {
				open: completeOpen,
				onClose: () => setCompleteOpen(false),
				teamAName,
				teamBName,
				scoreA,
				scoreB,
				details,
				saving: terminalBusy,
				onComplete: (opts) => handleCompleteMatch(opts),
				onStartExtraTime: () => dispatchClock({
					type: "EXTRA_TIME",
					halfNumber: 1
				}),
				onStartTieBreaker: () => dispatchClock({ type: "TIE_BREAKER" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventCorrectionModal, {
				open: Boolean(correctionItem),
				onClose: () => setCorrectionItem(null),
				eventItem: correctionItem,
				teamA: teamAName,
				teamB: teamBName,
				saving: terminalBusy,
				onConfirmCorrection: async (payload) => {
					try {
						setSaving(true);
						onError(null);
						onScoreChange((await scoreboardService.correctScoreEvent(stream.id, payload.eventId, {
							correctionReason: payload.correctionReason,
							teamAScore: payload.teamAScore,
							teamBScore: payload.teamBScore,
							revertToBeforeEvent: payload.revertToBeforeEvent
						})).score);
						onRefreshHistory();
						onRefreshStats?.();
						setCorrectionItem(null);
						onSuccess("Scoring event corrected and audited.");
					} catch (err) {
						onError(extractApiError(err, "Failed to apply event correction."));
					} finally {
						setSaving(false);
					}
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiWinnerScreen, {
				open: winnerOpen,
				onClose: () => setWinnerOpen(false),
				stream,
				score,
				details,
				onReopenMatch: handleReopenMatch
			})
		]
	});
}
// src/utils/scoringEngine.ts
function getInitialSportDetails(sportType, options) {
	switch (sportType) {
		case "Cricket": return createInitialCricketDetails(options?.oversLimit, options?.playersPerSide);
		case "Kabaddi": return createInitialKabaddiDetails();
		case "Football": return createInitialFootballDetails();
		case "Volleyball": return createInitialVolleyballDetails({
			...options?.volleyballRules || {},
			...options?.bestOfSets !== void 0 ? { bestOfSets: options.bestOfSets } : {}
		});
		default: return {
			periodLabel: "",
			notes: ""
		};
	}
}
// src/components/scoreboard/PreMatchTossSetupPanel.tsx
function PreMatchTossSetupPanel({ stream, score, userRole, locked = false, onScoreChange, onRefreshHistory, onError, onSuccess }) {
	const sport = score?.sportType || stream.gameName || "Other";
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [adminOverride, setAdminOverride] = (0, import_react.useState)(false);
	const [cricketWinner, setCricketWinner] = (0, import_react.useState)("");
	const [cricketDecision, setCricketDecision] = (0, import_react.useState)("");
	const [footballKickoff, setFootballKickoff] = (0, import_react.useState)("");
	const [footballWinner, setFootballWinner] = (0, import_react.useState)("");
	const [footballDecision, setFootballDecision] = (0, import_react.useState)("");
	const [kabaddiWinner, setKabaddiWinner] = (0, import_react.useState)("");
	const [kabaddiDecision, setKabaddiDecision] = (0, import_react.useState)("");
	const [volleyballServe, setVolleyballServe] = (0, import_react.useState)("");
	const [volleyballWinner, setVolleyballWinner] = (0, import_react.useState)("");
	const [volleyballDecision, setVolleyballDecision] = (0, import_react.useState)("");
	const matchStarted = (0, import_react.useMemo)(() => {
		const raw = score?.sportSpecificDetails || {};
		const scoreA = score?.teamAScore ?? 0;
		const scoreB = score?.teamBScore ?? 0;
		if (sport === "Cricket") return hasCricketScoringStarted(normalizeCricketDetails(raw));
		if (sport === "Football") return hasFootballScoringStarted({
			...createInitialFootballDetails(),
			...raw
		}, scoreA, scoreB);
		if (sport === "Kabaddi") return hasKabaddiScoringStarted(normalizeKabaddiDetails(raw), scoreA, scoreB);
		if (sport === "Volleyball") return hasVolleyballScoringStarted(normalizeVolleyballDetails(raw), scoreA, scoreB);
		return false;
	}, [
		sport,
		score?.sportSpecificDetails,
		score?.teamAScore,
		score?.teamBScore
	]);
	(0, import_react.useEffect)(() => {
		const raw = score?.sportSpecificDetails || {};
		if (sport === "Cricket") {
			const cd = normalizeCricketDetails(raw);
			setCricketWinner(cd.tossWinner || "");
			setCricketDecision(cd.tossDecision || "");
		} else if (sport === "Football") {
			const fd = {
				...createInitialFootballDetails(),
				...raw
			};
			setFootballKickoff(fd.kickoffTeam || "");
			setFootballWinner(fd.tossWinner || "");
			setFootballDecision(fd.tossDecision || "");
		} else if (sport === "Kabaddi") {
			const kd = normalizeKabaddiDetails(raw);
			setKabaddiWinner(kd.tossWinner || "");
			setKabaddiDecision(kd.tossDecision || "");
		} else if (sport === "Volleyball") {
			const vd = normalizeVolleyballDetails(raw);
			setVolleyballServe(vd.servingTeam || "");
			setVolleyballWinner(vd.tossWinner || "");
			setVolleyballDecision(vd.tossDecision || "");
		}
	}, [sport, score?.sportSpecificDetails]);
	if (sport !== "Cricket" && sport !== "Football" && sport !== "Kabaddi" && sport !== "Volleyball") return null;
	const controlsLocked = locked || isMatchCompletedLocked(stream, score).locked || matchStarted && !(isAdmin && adminOverride);
	const hasSavedSetup = (() => {
		if (sport === "Cricket") return Boolean(cricketWinner && cricketDecision);
		if (sport === "Football") return Boolean(footballKickoff);
		if (sport === "Kabaddi") return Boolean(kabaddiWinner && kabaddiDecision);
		if (sport === "Volleyball") return Boolean(volleyballServe);
		return false;
	})();
	const cricketDerivedBatting = cricketWinner && cricketDecision ? deriveCricketBattingTeamFromToss(cricketWinner, cricketDecision) : null;
	const kabaddiDerivedFirstRaider = kabaddiWinner && kabaddiDecision ? kabaddiDecision === "RAID" ? kabaddiWinner : kabaddiWinner === "A" ? "B" : "A" : null;
	async function handleSaveToss(e) {
		e.preventDefault();
		onError(null);
		onSuccess(null);
		let payload = null;
		if (sport === "Cricket") {
			if (!cricketWinner || !cricketDecision) {
				onError("Select both Toss Winner and Bat/Bowl decision.");
				return;
			}
			payload = {
				tossWinner: cricketWinner,
				tossDecision: cricketDecision,
				...isAdmin && adminOverride ? { adminOverride: true } : {}
			};
		} else if (sport === "Football") {
			if (!footballKickoff) {
				onError("Select the Opening Kick-off team.");
				return;
			}
			payload = {
				kickoffTeam: footballKickoff,
				...footballWinner ? { tossWinner: footballWinner } : {},
				...footballDecision ? { tossDecision: footballDecision } : {},
				...isAdmin && adminOverride ? { adminOverride: true } : {}
			};
		} else if (sport === "Kabaddi") {
			if (!kabaddiWinner || !kabaddiDecision) {
				onError("Select both Toss Winner and First Raid / Court Side choice.");
				return;
			}
			payload = {
				tossWinner: kabaddiWinner,
				tossDecision: kabaddiDecision,
				...isAdmin && adminOverride ? { adminOverride: true } : {}
			};
		} else if (sport === "Volleyball") {
			if (!volleyballServe) {
				onError("Select the First Serve team.");
				return;
			}
			payload = {
				servingTeam: volleyballServe,
				...volleyballWinner ? { tossWinner: volleyballWinner } : {},
				...volleyballDecision ? { tossDecision: volleyballDecision } : {},
				...isAdmin && adminOverride ? { adminOverride: true } : {}
			};
		}
		if (!payload) return;
		try {
			setSaving(true);
			onScoreChange((await scoreboardService.savePreMatchToss(stream.id, payload)).score);
			onRefreshHistory();
			setAdminOverride(false);
			onSuccess(`Pre-match ${sport} toss setup saved cleanly.`);
		} catch (err) {
			onError(extractApiError(err, "Failed to save pre-match toss setup."));
		} finally {
			setSaving(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit: handleSaveToss,
		className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coins, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
						className: "text-sm font-bold text-slate-900",
						children: [
							"Pre-Match Toss & Opening Setup (",
							sport,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-slate-500",
						children: [
							sport === "Cricket" && "Set toss winner and bat/bowl choice to configure batting & bowling wings.",
							sport === "Football" && "Set opening kick-off team and optional toss record.",
							sport === "Kabaddi" && "Set toss winner and First Raid vs Court Side to set opening raid & mat sides.",
							sport === "Volleyball" && "Set opening serving team and optional toss record."
						]
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [matchStarted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-300 text-[11px] font-semibold text-slate-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Locked (Scoring Started)" })]
					}) : hasSavedSetup ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Toss Configured" })]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pending Toss Setup" })
					}), matchStarted && isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-300 text-[11px] font-semibold text-amber-950 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: adminOverride,
							onChange: (e) => setAdminOverride(e.target.checked),
							className: "w-3.5 h-3.5 rounded border-amber-400 text-amber-600"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Admin Override" })]
					})]
				})]
			}),
			sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-3 gap-3 items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Toss Winner"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: controlsLocked || saving,
							onClick: () => setCricketWinner(side),
							className: `min-h-[44px] px-3 rounded-lg text-xs font-bold border truncate transition-colors disabled:opacity-50 ${cricketWinner === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
							children: side === "A" ? teamA : teamB
						}, side))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Toss Decision"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [{
							id: "BAT",
							label: "Bat First"
						}, {
							id: "BOWL",
							label: "Bowl First"
						}].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: controlsLocked || saving,
							onClick: () => setCricketDecision(opt.id),
							className: `min-h-[44px] px-3 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${cricketDecision === opt.id ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
							children: opt.label
						}, opt.id))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:items-end justify-between gap-2",
						children: [cricketDerivedBatting && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-medium text-slate-600",
							children: [
								"Batting:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-slate-900",
									children: cricketDerivedBatting === "A" ? teamA : teamB
								}),
								" ",
								"· Bowling:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-slate-900",
									children: cricketDerivedBatting === "A" ? teamB : teamA
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: controlsLocked || saving || !cricketWinner || !cricketDecision,
							className: "w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap",
							children: saving ? "Saving Toss..." : "Save Toss Setup"
						})]
					})
				]
			}),
			sport === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-4 gap-3 items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Opening Kick-Off"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: controlsLocked || saving,
							onClick: () => setFootballKickoff(side),
							className: `min-h-[44px] px-3 rounded-lg text-xs font-bold border truncate disabled:opacity-50 ${footballKickoff === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
							children: side === "A" ? teamA : teamB
						}, side))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Toss Winner (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: footballWinner,
						disabled: controlsLocked || saving,
						onChange: (e) => setFootballWinner(e.target.value),
						className: "w-full min-h-[44px] px-3 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Optional --"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "A",
								children: teamA
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "B",
								children: teamB
							})
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Choice (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: footballDecision,
						disabled: controlsLocked || saving,
						onChange: (e) => setFootballDecision(e.target.value),
						className: "w-full min-h-[44px] px-3 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Optional --"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "KICKOFF",
								children: "Kick-Off"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "SIDE",
								children: "Choose Side"
							})
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: controlsLocked || saving || !footballKickoff,
						className: "min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap",
						children: saving ? "Saving..." : "Save Kick-Off Setup"
					})
				]
			}),
			sport === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-3 gap-3 items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Toss Winner"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: controlsLocked || saving,
							onClick: () => setKabaddiWinner(side),
							className: `min-h-[44px] px-3 rounded-lg text-xs font-bold border truncate disabled:opacity-50 ${kabaddiWinner === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
							children: side === "A" ? teamA : teamB
						}, side))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Toss Choice"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [{
							id: "RAID",
							label: "First Raid"
						}, {
							id: "COURT",
							label: "Court Side"
						}].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: controlsLocked || saving,
							onClick: () => setKabaddiDecision(opt.id),
							className: `min-h-[44px] px-3 rounded-lg text-xs font-bold border disabled:opacity-50 ${kabaddiDecision === opt.id ? "bg-orange-600 text-white border-orange-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
							children: opt.label
						}, opt.id))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:items-end justify-between gap-2",
						children: [kabaddiDerivedFirstRaider && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-medium text-slate-600",
							children: [
								"First Raid:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "text-slate-900",
									children: kabaddiDerivedFirstRaider === "A" ? teamA : teamB
								}),
								kabaddiDecision === "COURT" ? " · Court sides swapped" : ""
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: controlsLocked || saving || !kabaddiWinner || !kabaddiDecision,
							className: "w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap",
							children: saving ? "Saving..." : "Save Toss Setup"
						})]
					})
				]
			}),
			sport === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-4 gap-3 items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "First Serve"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: controlsLocked || saving,
							onClick: () => setVolleyballServe(side),
							className: `min-h-[44px] px-3 rounded-lg text-xs font-bold border truncate disabled:opacity-50 ${volleyballServe === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
							children: side === "A" ? teamA : teamB
						}, side))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Toss Winner (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: volleyballWinner,
						disabled: controlsLocked || saving,
						onChange: (e) => setVolleyballWinner(e.target.value),
						className: "w-full min-h-[44px] px-3 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Optional --"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "A",
								children: teamA
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "B",
								children: teamB
							})
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Choice (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: volleyballDecision,
						disabled: controlsLocked || saving,
						onChange: (e) => setVolleyballDecision(e.target.value),
						className: "w-full min-h-[44px] px-3 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Optional --"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "SERVE",
								children: "Serve"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "RECEIVE",
								children: "Receive First"
							})
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: controlsLocked || saving || !volleyballServe,
						className: "min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap",
						children: saving ? "Saving..." : "Save Serve Setup"
					})
				]
			})
		]
	});
}
// src/components/scoreboard/ScoreControlPanel.tsx
function ScoreControlPanel({ stream, score, history, players = [], highlights = [], playerStats = [], onScoreChange, onStreamChange, onRefreshStream, onRefreshHistory, onAddHistoryItem, onApplyUndoHistory, onRefreshHighlights, onRefreshStats }) {
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [pendingOps, setPendingOps] = (0, import_react.useState)(0);
	const [error, setError] = (0, import_react.useState)(null);
	const [successMsg, setSuccessMsg] = (0, import_react.useState)(null);
	const [quickConfirmPill, setQuickConfirmPill] = (0, import_react.useState)(null);
	const [resetOpen, setResetOpen] = (0, import_react.useState)(false);
	const flashQuickConfirm = (0, import_react.useCallback)((label) => {
		setQuickConfirmPill(label);
		window.setTimeout(() => setQuickConfirmPill((cur) => cur === label ? null : cur), 1400);
	}, []);
	const [undoOpen, setUndoOpen] = (0, import_react.useState)(false);
	const [resultModalOpen, setResultModalOpen] = (0, import_react.useState)(false);
	const [correctionItem, setCorrectionItem] = (0, import_react.useState)(null);
	const [substituteModalOpen, setSubstituteModalOpen] = (0, import_react.useState)(false);
	const [panelSubTeam, setPanelSubTeam] = (0, import_react.useState)("A");
	const [panelSubRole, setPanelSubRole] = (0, import_react.useState)("STRIKER");
	const [panelSubOut, setPanelSubOut] = (0, import_react.useState)("");
	const [panelSubIn, setPanelSubIn] = (0, import_react.useState)("");
	const [panelSubReason, setPanelSubReason] = (0, import_react.useState)("");
	const [commentaryText, setCommentaryText] = (0, import_react.useState)("");
	const [commentaryCategory, setCommentaryCategory] = (0, import_react.useState)("COMMENTARY");
	const [postingCommentary, setPostingCommentary] = (0, import_react.useState)(false);
	const [autoCommentaryEnabled, setAutoCommentaryEnabled] = (0, import_react.useState)(() => {
		try {
			return localStorage.getItem("maidanlive_auto_commentary") !== "false";
		} catch {
			return true;
		}
	});
	const [autoPostCommentary, setAutoPostCommentary] = (0, import_react.useState)(false);
	const isOnline = useOnlineStatus();
	const [queuedItems, setQueuedItems] = (0, import_react.useState)([]);
	const [syncingQueue, setSyncingQueue] = (0, import_react.useState)(false);
	const [lastSyncedAt, setLastSyncedAt] = (0, import_react.useState)(null);
	const [lastSyncError, setLastSyncError] = (0, import_react.useState)(null);
	const [syncQueueDrawerOpen, setSyncQueueDrawerOpen] = (0, import_react.useState)(false);
	const { adminUser } = useAuth();
	const sport = score?.sportType || stream.gameName || "Other";
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const mergedRoster = (0, import_react.useMemo)(() => mergeMatchRoster(stream, players), [stream, players]);
	const [matchStatusInput, setMatchStatusInput] = (0, import_react.useState)(score?.matchStatus || "Live");
	const scoreUpdateCount = history.filter((h) => (!h.entryType || h.entryType === "SCORE_UPDATE" || h.entryType === "RULES" || sport === "Volleyball" && h.entryType === "RESULT") && !h.reverted).length;
	const resultDeclared = Boolean(score?.resultStatus && score.resultStatus !== "NOT_DECLARED");
	const volleyballLock = sport === "Volleyball" ? isVolleyballScoringLocked(score?.sportSpecificDetails, score?.resultStatus) : {
		locked: false,
		reason: ""
	};
	const matchCompletionLock = (0, import_react.useMemo)(() => isMatchCompletedLocked(stream, score), [stream, score]);
	const controlLocked = volleyballLock.locked || matchCompletionLock.locked;
	const activeLockReason = matchCompletionLock.reason || volleyballLock.reason;
	const terminalBusy = saving || pendingOps > 0;
	const scoreRef = (0, import_react.useRef)(score);
	const confirmedScoreRef = (0, import_react.useRef)(score);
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
		if (score?.matchStatus) setMatchStatusInput(score.matchStatus);
	}, [score?.matchStatus]);
	(0, import_react.useEffect)(() => {
		return offlineScoreService.subscribe(stream.id, (snapshot) => {
			setQueuedItems(snapshot.items);
			setSyncingQueue(snapshot.syncing);
			setLastSyncedAt(snapshot.lastSyncedAt);
			setLastSyncError(snapshot.lastSyncError);
		}, { onScoreSynced: (syncedScore) => {
			onScoreChange(syncedScore);
			onRefreshHistory();
			onRefreshStats?.();
		} });
	}, [
		stream.id,
		onScoreChange,
		onRefreshHistory,
		onRefreshStats
	]);
	const syncOfflineQueue = (0, import_react.useCallback)(async (forceOverride = false) => {
		const result = await offlineScoreService.syncStream(stream.id, {
			forceOverride,
			onScoreSynced: (syncedScore) => {
				onScoreChange(syncedScore);
			}
		});
		if (result.syncedCount > 0) {
			onRefreshHistory();
			onRefreshStats?.();
			setSuccessMsg(`Synced ${result.syncedCount} cached scoring update${result.syncedCount === 1 ? "" : "s"} to server.`);
		}
	}, [
		stream.id,
		onScoreChange,
		onRefreshHistory,
		onRefreshStats
	]);
	function handleAutoCommentaryAfterEvent(actionLabel, nextA, nextB, nextDetails) {
		if (!autoCommentaryEnabled) return;
		const generated = generateAutoCommentary({
			sport,
			actionLabel,
			teamAName: teamA,
			teamBName: teamB,
			teamAScore: nextA,
			teamBScore: nextB,
			details: nextDetails
		});
		if (autoPostCommentary && navigator.onLine) scoreboardService.submitCommentary(stream.id, generated).then(() => onRefreshHistory()).catch(() => setCommentaryText(generated));
		else setCommentaryText(generated);
	}
	async function commitUpdate(payload) {
		if (controlLocked) {
			setError(activeLockReason || "Match is completed and locked. Click OPEN MATCH AGAIN to edit scores.");
			return;
		}
		const baseScore = scoreRef.current || score;
		const actionUpper = payload.action.toUpperCase();
		triggerScorerHaptic(actionUpper.includes("GOAL") || actionUpper.includes("SET") ? "boundary" : actionUpper.includes("CARD") || actionUpper.includes("-1") ? "wicket" : "tap");
		flashQuickConfirm(payload.action);
		const clientEventId = makeClientEventId$2("patch");
		const traceId = clientEventId;
		const apiStartAtMs = Date.now();
		startScoreTrace(traceId, payload.action, apiStartAtMs);
		const optimistic = applyOptimisticPatch(baseScore, payload);
		if (optimistic) {
			scoreRef.current = optimistic;
			onScoreChange(optimistic);
		}
		setError(null);
		return enqueueScoreMutation(stream.id, async () => {
			try {
				const result = await offlineScoreService.submitScorePatch(stream.id, {
					...payload,
					clientEventId,
					traceId
				}, baseScore);
				completeScoreTraceApi(traceId, {
					status: result.queued ? "queued" : "synced",
					apiStartAtMs,
					diag: result.diag
				});
				if (result.score) {
					confirmedScoreRef.current = result.score;
					if (getPendingScoreCount(stream.id) <= 1) {
						scoreRef.current = result.score;
						onScoreChange(result.score);
					}
				}
				if (result.queued) {
					setSuccessMsg(`Saved offline (${payload.action}) — will sync automatically on reconnect.`);
					handleAutoCommentaryAfterEvent(payload.action, result.score?.teamAScore ?? 0, result.score?.teamBScore ?? 0, payload.sportSpecificDetails);
				} else {
					if (result.historyItem && onAddHistoryItem) onAddHistoryItem(result.historyItem);
					else onRefreshHistory();
					setSuccessMsg(payload.action);
					if (result.score) handleAutoCommentaryAfterEvent(payload.action, result.score.teamAScore, result.score.teamBScore, result.score.sportSpecificDetails);
				}
			} catch (err) {
				if (getPendingScoreCount(stream.id) <= 1) {
					const rollback = confirmedScoreRef.current || baseScore;
					if (rollback) {
						scoreRef.current = rollback;
						onScoreChange(rollback);
					}
				}
				const msg = extractApiError(err, "Failed to update score.");
				completeScoreTraceApi(traceId, {
					status: "error",
					apiStartAtMs,
					errorText: msg
				});
				setError(msg);
			}
		});
	}
	async function handleSubmitStructuredEvent(payload) {
		if (controlLocked) {
			setError(activeLockReason || "Match is completed and locked. Click OPEN MATCH AGAIN to edit scores.");
			return;
		}
		const baseScore = scoreRef.current || score;
		const traceId = payload.clientEventId || makeClientEventId$2("evt");
		const apiStartAtMs = Date.now();
		const actionName = String(payload.action?.type || "Structured Event");
		if (payload.sportType !== "Cricket") {
			const evUpper = `${actionName} ${String(payload.action?.eventType || "")}`.toUpperCase();
			triggerScorerHaptic(evUpper.includes("RED_CARD") || evUpper.includes("WICKET") ? "wicket" : evUpper.includes("GOAL") || evUpper.includes("COMPLETE_SET") || evUpper.includes("ACE") ? "boundary" : "tap");
			flashQuickConfirm(String(payload.action?.eventType || actionName).replace(/_/g, " "));
		}
		startScoreTrace(traceId, `${payload.sportType}: ${actionName}`, apiStartAtMs);
		const optimistic = applyOptimisticStructuredEvent(baseScore, payload.sportType, payload.action);
		if (optimistic && optimistic !== baseScore) {
			scoreRef.current = optimistic;
			onScoreChange(optimistic);
		}
		setError(null);
		return enqueueScoreMutation(stream.id, async () => {
			try {
				const result = await offlineScoreService.submitScoreEvent(stream.id, {
					...payload,
					clientEventId: traceId,
					traceId
				}, baseScore);
				completeScoreTraceApi(traceId, {
					status: result.queued ? "queued" : "synced",
					apiStartAtMs,
					diag: result.diag
				});
				if (result.queued) {
					if ((!optimistic || optimistic === baseScore) && payload.sportType === "Cricket" && baseScore) {
						const applied = applyCricketAction(baseScore.sportSpecificDetails || {}, payload.action);
						const nextStatus = applied.autoCompletedMatch ? "COMPLETED" : applied.autoCompletedInnings1 ? "INNINGS BREAK" : baseScore.matchStatus;
						const nextQueuedScore = {
							...baseScore,
							teamAScore: applied.teamAScore,
							teamBScore: applied.teamBScore,
							matchStatus: nextStatus,
							sportSpecificDetails: applied.details
						};
						confirmedScoreRef.current = nextQueuedScore;
						if (getPendingScoreCount(stream.id) <= 1) {
							scoreRef.current = nextQueuedScore;
							onScoreChange(nextQueuedScore);
						}
					}
					setSuccessMsg("Scoring event cached in IndexedDB — will sync automatically upon reconnection.");
					return;
				}
				if (result.score) {
					confirmedScoreRef.current = result.score;
					if (getPendingScoreCount(stream.id) <= 1) {
						scoreRef.current = result.score;
						onScoreChange(result.score);
					}
				}
				if (result.historyItem && onAddHistoryItem) onAddHistoryItem(result.historyItem);
				else onRefreshHistory();
				onRefreshStats?.();
				const actionLabel = result.historyItem?.action || "Structured scoring event recorded.";
				setSuccessMsg(result.duplicatePrevented ? "Duplicate submission safely ignored." : actionLabel);
				if (!result.duplicatePrevented && result.score) handleAutoCommentaryAfterEvent(actionLabel, result.score.teamAScore, result.score.teamBScore, result.score.sportSpecificDetails);
			} catch (err) {
				if (getPendingScoreCount(stream.id) <= 1) {
					const rollback = confirmedScoreRef.current || baseScore;
					if (rollback) {
						scoreRef.current = rollback;
						onScoreChange(rollback);
					}
				}
				const msg = extractApiError(err, "Failed to record scoring event.");
				completeScoreTraceApi(traceId, {
					status: "error",
					apiStartAtMs,
					errorText: msg
				});
				setError(msg);
			}
		});
	}
	async function handleConfirmEventCorrection(payload) {
		try {
			setSaving(true);
			setError(null);
			onScoreChange((await scoreboardService.correctScoreEvent(stream.id, payload.eventId, {
				correctionReason: payload.correctionReason,
				teamAScore: payload.teamAScore,
				teamBScore: payload.teamBScore,
				revertToBeforeEvent: payload.revertToBeforeEvent
			})).score);
			onRefreshHistory();
			setCorrectionItem(null);
			setSuccessMsg("Scoring event corrected and recorded in audit history.");
		} catch (err) {
			setError(extractApiError(err, "Failed to apply event correction."));
		} finally {
			setSaving(false);
		}
	}
	async function handleUndo() {
		if (controlLocked) {
			setError(activeLockReason || "Match is completed and locked. Click OPEN MATCH AGAIN to edit scores.");
			return;
		}
		triggerScorerHaptic("undo");
		flashQuickConfirm("Undoing last action...");
		const traceId = makeClientEventId$2("undo");
		const apiStartAtMs = Date.now();
		startScoreTrace(traceId, "Undo Last Action", apiStartAtMs);
		try {
			setSaving(true);
			setError(null);
			const res = await scoreboardService.undoScore(stream.id, {
				clientEventId: traceId,
				traceId
			});
			completeScoreTraceApi(traceId, {
				status: "synced",
				apiStartAtMs,
				diag: res.diag
			});
			confirmedScoreRef.current = res.score;
			scoreRef.current = res.score;
			onScoreChange(res.score);
			if (!onApplyUndoHistory?.(res)) onRefreshHistory();
			setUndoOpen(false);
			setSuccessMsg(`Undid: ${res.undoneAction}`);
		} catch (err) {
			const msg = extractApiError(err, "Unable to undo score update.");
			completeScoreTraceApi(traceId, {
				status: "error",
				apiStartAtMs,
				errorText: msg
			});
			setError(msg);
		} finally {
			setSaving(false);
		}
	}
	async function handleReset() {
		if (controlLocked) {
			setError(activeLockReason || "Match is completed and locked. Click OPEN MATCH AGAIN to edit scores.");
			return;
		}
		try {
			setSaving(true);
			setError(null);
			const res = await scoreboardService.resetScore(stream.id);
			confirmedScoreRef.current = res.score;
			scoreRef.current = res.score;
			onScoreChange(res.score);
			if (res.resetHistoryItem && onAddHistoryItem) onAddHistoryItem(res.resetHistoryItem);
			else onRefreshHistory();
			setResetOpen(false);
			setSuccessMsg("Scoreboard reset to zero.");
		} catch (err) {
			setError(extractApiError(err, "Failed to reset scoreboard."));
		} finally {
			setSaving(false);
		}
	}
	async function handleSportChange(nextSport) {
		if (controlLocked) {
			setError(activeLockReason || "Match is completed and locked. Click OPEN MATCH AGAIN to edit scores.");
			return;
		}
		await commitUpdate({
			sportType: nextSport,
			teamAScore: 0,
			teamBScore: 0,
			sportSpecificDetails: getInitialSportDetails(nextSport),
			action: `Switched scoreboard mode to ${nextSport}`
		});
	}
	async function handleSubmitCommentary(e) {
		e.preventDefault();
		const snippet = commentaryText.trim();
		if (!snippet) return;
		try {
			setPostingCommentary(true);
			setError(null);
			await scoreboardService.submitCommentary(stream.id, snippet, commentaryCategory);
			setCommentaryText("");
			onRefreshHistory();
			setSuccessMsg("Live commentary posted to viewers.");
		} catch (err) {
			setError(extractApiError(err, "Failed to submit commentary snippet."));
		} finally {
			setPostingCommentary(false);
		}
	}
	async function handleDeclareResult(payload) {
		try {
			setSaving(true);
			setError(null);
			const res = await scoreboardService.declareMatchResult(stream.id, payload);
			onScoreChange(res.score);
			onRefreshHistory();
			onRefreshStats?.();
			setResultModalOpen(false);
			setSuccessMsg(res.isCorrection ? `Match result updated: ${res.score.resultDescription}` : `Official match result declared: ${res.score.resultDescription}`);
		} catch (err) {
			setError(extractApiError(err, "Failed to declare match result."));
		} finally {
			setSaving(false);
		}
	}
	async function handleVolleyballEvent(action, playerMeta) {
		await handleSubmitStructuredEvent({
			clientEventId: `vb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
			sportType: "Volleyball",
			action,
			...playerMeta?.playerId ? { playerId: playerMeta.playerId } : {},
			...playerMeta?.playerName ? { playerName: playerMeta.playerName } : {}
		});
	}
	async function handleSaveVolleyballRules(rules) {
		try {
			setSaving(true);
			setError(null);
			const res = await scoreboardService.saveVolleyballRules(stream.id, {
				...rules,
				rules
			});
			onScoreChange(res.score);
			onRefreshHistory();
			setSuccessMsg(res.historyItem?.action || `Volleyball format updated: Best of ${res.score.sportSpecificDetails?.bestOfSets ?? rules.bestOfSets ?? 5}`);
		} catch (err) {
			setError(extractApiError(err, "Failed to update Volleyball match rules."));
			throw err;
		} finally {
			setSaving(false);
		}
	}
	async function handleCompleteVolleyballMatch(payload) {
		try {
			setSaving(true);
			setError(null);
			const res = await scoreboardService.completeVolleyballMatch(stream.id, payload);
			onScoreChange(res.score);
			onRefreshHistory();
			onRefreshStats?.();
			setSuccessMsg(`Match completed & locked. Official winner: ${res.score.winnerTeamName || (payload.winnerSide === "A" ? teamA : teamB)}.`);
		} catch (err) {
			setError(extractApiError(err, "Failed to complete Volleyball match."));
			throw err;
		} finally {
			setSaving(false);
		}
	}
	async function handleReopenVolleyballMatch(reason) {
		try {
			setSaving(true);
			setError(null);
			const res = await scoreboardService.reopenVolleyballMatch(stream.id, reason);
			confirmedScoreRef.current = res.score;
			scoreRef.current = res.score;
			onScoreChange(res.score);
			if (res.stream) onStreamChange?.(res.stream);
			await onRefreshStream?.();
			onRefreshHistory();
			onRefreshStats?.();
			setSuccessMsg("Match opened again and returned to active scoring state. All set scores preserved.");
		} catch (err) {
			setError(extractApiError(err, "Failed to reopen Volleyball match."));
			throw err;
		} finally {
			setSaving(false);
		}
	}
	async function handleOpenMatchAgain(reason) {
		try {
			setSaving(true);
			setError(null);
			const res = await scoreboardService.reopenMatch(stream.id, reason || "Reopened via OPEN MATCH AGAIN");
			if (res.score) {
				confirmedScoreRef.current = res.score;
				scoreRef.current = res.score;
				onScoreChange(res.score);
			}
			if (res.stream) onStreamChange?.(res.stream);
			await onRefreshStream?.();
			onRefreshHistory();
			onRefreshStats?.();
			setSuccessMsg("Match reopened for live scoring. Previous scores and history preserved.");
		} catch (err) {
			setError(extractApiError(err, "Failed to open match again."));
		} finally {
			setSaving(false);
		}
	}
	function openPanelSubstituteModal() {
		if (sport === "Cricket") {
			const c = score?.sportSpecificDetails || {};
			const batSide = c.battingTeam === "B" ? "B" : "A";
			setPanelSubRole("STRIKER");
			setPanelSubTeam(batSide);
			setPanelSubOut(String(c.batsman1 || ""));
		} else {
			setPanelSubRole("SQUAD");
			setPanelSubTeam("A");
			setPanelSubOut("");
		}
		setPanelSubIn("");
		setPanelSubReason("");
		setSubstituteModalOpen(true);
	}
	async function handleConfirmPanelSubstitute(e) {
		e.preventDefault();
		const outClean = panelSubOut.trim();
		const inClean = panelSubIn.trim();
		if (!inClean) {
			setError("Select or enter the incoming substitute player.");
			return;
		}
		if (sport === "Cricket") {
			const batSide = (score?.sportSpecificDetails || {}).battingTeam === "B" ? "B" : "A";
			const resolvedTeam = panelSubRole === "BOWLER" ? batSide === "A" ? "B" : "A" : panelSubRole === "SQUAD" ? panelSubTeam : batSide;
			const pool = resolvedTeam === "A" ? mergedRoster.teamA : mergedRoster.teamB;
			const effectivePool = pool.length > 0 ? pool : mergedRoster.all;
			const inId = effectivePool.find((p) => p.name.trim().toLowerCase() === inClean.toLowerCase())?.dbPlayerId;
			const outId = outClean ? effectivePool.find((p) => p.name.trim().toLowerCase() === outClean.toLowerCase())?.dbPlayerId : void 0;
			await handleSubmitStructuredEvent({
				clientEventId: makeClientEventId$2("sub"),
				sportType: "Cricket",
				action: {
					type: "SUBSTITUTE_PLAYER",
					team: resolvedTeam,
					role: panelSubRole,
					playerOut: outClean,
					playerIn: inClean,
					...panelSubReason.trim() ? { reason: panelSubReason.trim() } : {}
				},
				playerId: inId,
				playerName: inClean,
				assistPlayerId: outId,
				assistPlayerName: outClean || void 0
			});
			setSubstituteModalOpen(false);
			return;
		}
		const pool = panelSubTeam === "A" ? mergedRoster.teamA : mergedRoster.teamB;
		const effectivePool = pool.length > 0 ? pool : mergedRoster.all;
		const inId = effectivePool.find((p) => p.name.trim().toLowerCase() === inClean.toLowerCase())?.dbPlayerId;
		const outId = outClean ? effectivePool.find((p) => p.name.trim().toLowerCase() === outClean.toLowerCase())?.dbPlayerId : void 0;
		if (sport === "Kabaddi") {
			try {
				setSaving(true);
				setError(null);
				const res = await scoreboardService.recordKabaddiEvent(stream.id, {
					clientEventId: makeClientEventId$2("ksub"),
					action: {
						type: "SUBSTITUTION",
						team: panelSubTeam,
						playerOutName: outClean || void 0,
						playerInName: inClean,
						reason: panelSubReason.trim() || void 0
					}
				});
				onScoreChange(res.score);
				if (res.historyItem && onAddHistoryItem) onAddHistoryItem(res.historyItem);
				else onRefreshHistory();
				setSuccessMsg(`Substitution: ${outClean || "Player"} → ${inClean}`);
				setSubstituteModalOpen(false);
			} catch (err) {
				setError(extractApiError(err, "Failed to record substitution."));
			} finally {
				setSaving(false);
			}
			return;
		}
		if (sport === "Football") {
			const fbMin = Number((score?.sportSpecificDetails)?.timerMinutes || 0);
			await handleSubmitStructuredEvent({
				clientEventId: makeClientEventId$2("fsub"),
				sportType: "Football",
				action: {
					type: "STRUCTURED_EVENT",
					team: panelSubTeam,
					eventType: "SUBSTITUTION",
					minute: fbMin,
					playerName: inClean,
					playerOutName: outClean,
					...panelSubReason.trim() ? { reason: panelSubReason.trim() } : {}
				},
				playerId: inId,
				playerName: inClean,
				assistPlayerId: outId,
				assistPlayerName: outClean || void 0
			});
			setSubstituteModalOpen(false);
			return;
		}
		await handleSubmitStructuredEvent({
			clientEventId: makeClientEventId$2("sub"),
			sportType: sport,
			action: {
				type: "SUBSTITUTE_PLAYER",
				team: panelSubTeam,
				playerOut: outClean,
				playerIn: inClean,
				...panelSubReason.trim() ? { reason: panelSubReason.trim() } : {}
			},
			playerId: inId,
			playerName: inClean,
			assistPlayerId: outId,
			assistPlayerName: outClean || void 0
		});
		setSubstituteModalOpen(false);
	}
	const conflictItems = queuedItems.filter((q) => q.status === "CONFLICT");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${queuedItems.length > 0 || !isOnline ? "sticky top-14 z-20 shadow-sm " : ""}${!isOnline ? "bg-amber-50 border-amber-300 text-amber-950" : conflictItems.length > 0 ? "bg-red-50 border-red-300 text-red-950" : queuedItems.length > 0 ? "bg-sky-50 border-sky-200 text-sky-950" : "bg-white border-slate-200 text-slate-700"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 font-semibold",
							children: [isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudOff, { className: "w-4 h-4 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: queuedItems.length > 0 ? `${queuedItems.length} event${queuedItems.length === 1 ? "" : "s"} waiting to sync — Safe to keep scoring` : isOnline ? "Connected · Live Sync Ready" : "Offline Mode · Safe to keep scoring locally" })]
						}),
						lastSyncError && isOnline && queuedItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-amber-800 font-medium",
							children: ["· ", lastSyncError]
						}),
						lastSyncedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-slate-500 font-mono tabular-nums hidden sm:inline",
							children: ["· Last synced ", lastSyncedAt]
						})
					]
				}), (queuedItems.length > 0 || !isOnline) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setSyncQueueDrawerOpen(true),
						className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"View Queue (",
							queuedItems.length,
							")"
						] })
					}), queuedItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !isOnline || syncingQueue,
						onClick: () => syncOfflineQueue(false),
						className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${syncingQueue ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: syncingQueue ? "Syncing..." : "Sync Now" })]
					})]
				})]
			}),
			conflictItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-red-300 bg-red-50 p-4 space-y-2.5 text-xs text-red-950",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-red-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							conflictItems.length,
							" queued update",
							conflictItems.length === 1 ? "" : "s",
							" paused due to newer server score state"
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-red-800",
						children: "Another scorer updated this match while you were offline. Review before overwriting valid server state:"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => syncOfflineQueue(true),
							className: "min-h-[36px] px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700",
							children: "Apply Local Queue Anyway"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: async () => {
								await offlineScoreService.discardConflicts(stream.id);
							},
							className: "min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-800 font-semibold hover:bg-red-100",
							children: "Discard Conflicting Queue"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			successMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: successMsg,
				onDismiss: () => setSuccessMsg(null)
			}),
			controlLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border-2 border-amber-400 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-9 h-9 rounded-lg bg-amber-400/30 text-amber-950 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-extrabold text-slate-950",
							children: "Match Completed & Scoring Locked"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-700",
							children: activeLockReason || "Scores cannot be updated after completion until you click OPEN MATCH AGAIN."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: terminalBusy,
					onClick: () => void handleOpenMatchAgain(),
					className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-xs font-extrabold uppercase tracking-wide whitespace-nowrap shrink-0 disabled:opacity-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Reopening..." : "OPEN MATCH AGAIN" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-4 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-500 mb-1",
							children: "Scoreboard Sport"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: sport,
							disabled: terminalBusy || controlLocked,
							title: controlLocked ? activeLockReason : void 0,
							onChange: (e) => handleSportChange(e.target.value),
							className: "min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:opacity-50",
							children: SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: sp,
								children: sp
							}, sp))
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-500 mb-1",
							children: "Match Status"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: STANDARD_MATCH_STATUSES.includes(matchStatusInput.toUpperCase()) ? matchStatusInput.toUpperCase() : "",
									disabled: terminalBusy || controlLocked,
									onChange: (e) => {
										if (!e.target.value) return;
										setMatchStatusInput(e.target.value);
										commitUpdate({
											matchStatus: e.target.value,
											action: `Match status: ${e.target.value}`
										});
									},
									"aria-label": "Standardized match status preset",
									className: "min-h-[42px] px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Quick Status..."
									}), STANDARD_MATCH_STATUSES.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: st,
										children: st
									}, st))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: matchStatusInput,
									disabled: terminalBusy || controlLocked,
									onChange: (e) => setMatchStatusInput(e.target.value),
									placeholder: "e.g. Live, Half Time",
									className: "min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg w-36 sm:w-44 focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:opacity-50"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: terminalBusy || controlLocked,
									onClick: () => commitUpdate({
										matchStatus: matchStatusInput.trim() || "Live",
										action: `Match status: ${matchStatusInput.trim() || "Live"}`
									}),
									className: "min-h-[42px] px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap disabled:opacity-50",
									children: "Save Status"
								})
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							quickConfirmPill && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-bold",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["✓ ", quickConfirmPill] })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: terminalBusy || controlLocked,
								onClick: openPanelSubstituteModal,
								className: "min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-bold tracking-wide uppercase text-white bg-violet-600 rounded-lg hover:bg-violet-700 whitespace-nowrap shrink-0 disabled:opacity-40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Substitute Player" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: terminalBusy || controlLocked,
								title: controlLocked ? activeLockReason : void 0,
								onClick: () => setResultModalOpen(true),
								className: "min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-bold tracking-wide uppercase text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 whitespace-nowrap shrink-0 disabled:opacity-40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: resultDeclared ? "Correct Result" : "Declare Match Result" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: terminalBusy || controlLocked || scoreUpdateCount === 0,
								title: controlLocked ? activeLockReason : void 0,
								onClick: () => setUndoOpen(true),
								className: "min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Undo Last" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: terminalBusy || controlLocked,
								title: controlLocked ? activeLockReason : void 0,
								onClick: () => setResetOpen(true),
								className: "min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-40 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset" })]
							})
						]
					})]
				}), resultDeclared && score && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-emerald-950 font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-emerald-700 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Official Result: ",
							score.resultDescription || score.winnerTeamName,
							score.declaredByName ? ` (by ${score.declaredByName})` : ""
						] })]
					}), !controlLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setResultModalOpen(true),
						className: "text-emerald-800 font-semibold underline hover:text-emerald-950",
						children: "Edit / Correct"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: terminalBusy,
						onClick: () => void handleOpenMatchAgain(),
						className: "px-2.5 py-1 rounded bg-slate-900 text-white font-bold uppercase tracking-wide hover:bg-slate-800 disabled:opacity-50",
						children: "OPEN MATCH AGAIN"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreMatchTossSetupPanel, {
				stream,
				score,
				userRole: adminUser?.role,
				locked: controlLocked,
				onScoreChange,
				onRefreshHistory,
				onError: setError,
				onSuccess: setSuccessMsg
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveMvpTrackerPanel, {
				stream,
				score,
				history,
				playerStats
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmitCommentary,
				className: "bg-white border border-slate-200 rounded-xl p-4 space-y-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "live-commentary-input",
							className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquarePlus, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Commentary Feed Broadcaster" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-3 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md border border-slate-200",
									children: [
										{
											id: "COMMENTARY",
											label: "Commentary"
										},
										{
											id: "HIGHLIGHT",
											label: "Highlight"
										},
										{
											id: "UPDATE",
											label: "Match Update"
										}
									].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setCommentaryCategory(opt.id),
										className: `px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${commentaryCategory === opt.id ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`,
										children: opt.label
									}, opt.id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-1.5 text-slate-700 cursor-pointer font-medium",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: autoCommentaryEnabled,
											onChange: (e) => {
												const next = e.target.checked;
												setAutoCommentaryEnabled(next);
												try {
													localStorage.setItem("maidanlive_auto_commentary", String(next));
												} catch {}
											},
											className: "w-3.5 h-3.5 rounded border-slate-300 text-emerald-600"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-emerald-600" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-Commentary" })
									]
								}),
								autoCommentaryEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-1.5 text-slate-600 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: autoPostCommentary,
										onChange: (e) => setAutoPostCommentary(e.target.checked),
										className: "w-3.5 h-3.5 rounded border-slate-300 text-[#EA580C]"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-Post Live" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] text-slate-500 font-mono tabular-nums",
									children: [commentaryText.length, "/280"]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "live-commentary-input",
							type: "text",
							maxLength: 280,
							value: commentaryText,
							onChange: (e) => setCommentaryText(e.target.value),
							placeholder: "Broadcast a match update, highlight, or live commentary",
							className: "flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: postingCommentary || !commentaryText.trim(),
							className: "min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: postingCommentary ? "Sending..." : "Broadcast" })]
						})]
					}),
					(() => {
						const recentCommentary = extractCommentaryFeedEntries(history, "ALL").slice(0, 8);
						if (recentCommentary.length === 0) return null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-1 border-t border-slate-100 max-h-36 overflow-y-auto divide-y divide-slate-100",
							children: recentCommentary.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-1.5 flex items-start justify-between gap-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-semibold mr-1.5 ${entry.category === "HIGHLIGHT" ? "text-amber-700" : entry.category === "UPDATE" ? "text-sky-700" : "text-emerald-700"}`,
										children: entry.categoryLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-800 break-words",
										children: entry.text
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono tabular-nums text-[11px] text-slate-400 shrink-0",
									children: entry.formattedTime
								})]
							}, entry.id))
						});
					})()
				]
			}),
			sport !== "Cricket" && sport !== "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdvancedEventComposer, {
				stream,
				score,
				players,
				saving: false,
				locked: controlLocked,
				onSubmitEvent: handleSubmitStructuredEvent
			}),
			sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CricketScorerConsole, {
				stream,
				score,
				players,
				saving,
				pendingOps,
				matchLocked: controlLocked,
				matchLockReason: activeLockReason,
				onOpenMatchAgain: handleOpenMatchAgain,
				onScoreChange,
				onRefreshHistory,
				onRefreshStats,
				onOpenResultModal: () => setResultModalOpen(true),
				onSubmitCricketEvent: handleSubmitStructuredEvent,
				onError: setError,
				onSuccess: setSuccessMsg
			}),
			sport === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiScorerConsole, {
				stream,
				score,
				history,
				players,
				playerStats,
				matchLocked: controlLocked,
				onOpenMatchAgain: handleOpenMatchAgain,
				onScoreChange,
				onStreamChange,
				onRefreshHistory,
				onAddHistoryItem,
				onApplyUndoHistory,
				onRefreshStats,
				onError: setError,
				onSuccess: setSuccessMsg
			}),
			sport === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FootballControls, {
				teamA,
				teamB,
				scoreA: score?.teamAScore ?? 0,
				scoreB: score?.teamBScore ?? 0,
				details: {
					...createInitialFootballDetails(),
					...score?.sportSpecificDetails || {}
				},
				rosterA: mergedRoster.teamA,
				rosterB: mergedRoster.teamB,
				saving: false,
				locked: controlLocked,
				onStructuredEvent: handleSubmitStructuredEvent,
				onApply: (next) => commitUpdate({
					teamAScore: next.teamAScore,
					teamBScore: next.teamBScore,
					sportSpecificDetails: next.details,
					action: next.label
				})
			}),
			sport === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolleyballControls, {
				teamA,
				teamB,
				scoreA: score?.teamAScore ?? 0,
				scoreB: score?.teamBScore ?? 0,
				details: normalizeVolleyballDetails(score?.sportSpecificDetails || {}),
				saving: false,
				terminalBusy,
				locked: controlLocked,
				winnerName: score?.winnerTeamName || "",
				resultDescription: score?.resultDescription || "",
				rosterA: mergedRoster.teamA,
				rosterB: mergedRoster.teamB,
				rosterAll: mergedRoster.all,
				onEvent: handleVolleyballEvent,
				onSaveRules: handleSaveVolleyballRules,
				onCompleteMatch: handleCompleteVolleyballMatch,
				onReopenMatch: handleReopenVolleyballMatch
			}),
			sport === "Other" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OtherSportControls, {
				teamA,
				teamB,
				scoreA: score?.teamAScore ?? 0,
				scoreB: score?.teamBScore ?? 0,
				details: score?.sportSpecificDetails || {},
				rosterA: mergedRoster.teamA,
				rosterB: mergedRoster.teamB,
				saving: false,
				locked: controlLocked,
				onCommit: commitUpdate
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 py-3 border-b border-slate-200 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-900",
						children: "Score & Commentary Audit History"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-slate-500 font-mono tabular-nums",
						children: [
							history.length,
							" event",
							history.length === 1 ? "" : "s"
						]
					})]
				}), history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "p-4 text-sm text-slate-500",
					children: "No score updates or commentary recorded yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100 max-h-72 overflow-y-auto",
					children: history.map((item) => {
						const actorName = typeof item.updatedBy === "object" && item.updatedBy ? item.updatedBy.name : "Admin";
						const isCommentary = item.entryType === "COMMENTARY";
						const isResult = item.entryType === "RESULT";
						const isUndo = item.entryType === "UNDO";
						const isRules = item.entryType === "RULES";
						const isCorrection = item.entryType === "CORRECTION";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `px-4 py-2.5 flex items-center justify-between gap-3 text-xs ${item.reverted ? "bg-slate-50 text-slate-400" : isCommentary ? "bg-emerald-50/40" : isResult ? "bg-amber-50/50" : isUndo || isCorrection ? "bg-sky-50/40" : isRules ? "bg-slate-50/70" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `font-medium break-words ${item.reverted ? "line-through text-slate-400" : "text-slate-800"}`,
									children: [
										isCommentary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-emerald-700 mr-1.5",
											children: "[Commentary]"
										}),
										isResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-amber-800 mr-1.5",
											children: "[Result]"
										}),
										isUndo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-sky-700 mr-1.5",
											children: "[Undo]"
										}),
										isRules && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-700 mr-1.5",
											children: "[Rules]"
										}),
										isCorrection && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-indigo-700 mr-1.5",
											children: "[Audit]"
										}),
										item.action,
										item.reverted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "ml-1.5 no-underline inline-block font-semibold text-slate-500",
											children: "[Reverted]"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-slate-500 mt-0.5",
									children: [
										actorName,
										" · ",
										new Date(item.createdAt).toLocaleTimeString()
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono tabular-nums font-semibold text-slate-700",
									children: [
										item.updatedScore?.teamAScore ?? 0,
										" - ",
										item.updatedScore?.teamBScore ?? 0
									]
								}), (!item.entryType || item.entryType === "SCORE_UPDATE") && !item.reverted && !controlLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setCorrectionItem(item),
									title: "Correct this scoring event",
									className: "inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:border-slate-300",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Correct" })]
								})]
							})]
						}, item._id);
					})
				})]
			}),
			onRefreshHighlights && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchHighlightsManager, {
				streamId: stream.id,
				highlights,
				onRefresh: onRefreshHighlights
			}),
			onRefreshStats && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerMatchStatsRecorder, {
				streamId: stream.id,
				sportType: sport,
				players,
				stats: playerStats,
				onRefresh: onRefreshStats
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: undoOpen,
				onClose: () => setUndoOpen(false),
				onConfirm: handleUndo,
				loading: saving,
				variant: "primary",
				title: "Undo Last Score Update",
				message: "This will revert the scoreboard to its state prior to the last score update and notify live viewers.",
				confirmLabel: "Yes, Undo Update"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: resetOpen,
				onClose: () => setResetOpen(false),
				onConfirm: handleReset,
				loading: saving,
				title: "Reset Scoreboard",
				message: "This will reset both teams' scores and sport-specific counters back to zero. This action is logged in score history.",
				confirmLabel: "Yes, Reset Scoreboard"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchResultModal, {
				open: resultModalOpen,
				onClose: () => setResultModalOpen(false),
				stream,
				score,
				players,
				saving,
				onConfirmSubmit: handleDeclareResult
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EventCorrectionModal, {
				open: Boolean(correctionItem),
				onClose: () => setCorrectionItem(null),
				eventItem: correctionItem,
				teamA,
				teamB,
				saving,
				onConfirmCorrection: handleConfirmEventCorrection
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: substituteModalOpen,
				onClose: () => setSubstituteModalOpen(false),
				title: "Substitute Player",
				subtitle: "Swap a player from the team roster and update Active Players & Match Timeline.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmPanelSubstitute,
					className: "space-y-4",
					children: [
						sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1.5",
							children: "Position / Role"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
							children: [
								{
									id: "STRIKER",
									label: "Striker"
								},
								{
									id: "NON_STRIKER",
									label: "Non-Striker"
								},
								{
									id: "BOWLER",
									label: "Bowler"
								},
								{
									id: "SQUAD",
									label: "Team Squad"
								}
							].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									const c = score?.sportSpecificDetails || {};
									const batSide = c.battingTeam === "B" ? "B" : "A";
									const bowlSide = batSide === "A" ? "B" : "A";
									setPanelSubRole(opt.id);
									if (opt.id === "STRIKER") {
										setPanelSubTeam(batSide);
										setPanelSubOut(String(c.batsman1 || ""));
									} else if (opt.id === "NON_STRIKER") {
										setPanelSubTeam(batSide);
										setPanelSubOut(String(c.batsman2 || ""));
									} else if (opt.id === "BOWLER") {
										setPanelSubTeam(bowlSide);
										setPanelSubOut(String(c.bowler || ""));
									} else setPanelSubOut("");
									setPanelSubIn("");
								},
								className: `min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${panelSubRole === opt.id ? "bg-violet-600 text-white border-violet-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: opt.label
							}, opt.id))
						})] }),
						(sport !== "Cricket" || panelSubRole === "SQUAD") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Team"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2",
							children: ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setPanelSubTeam(side);
									setPanelSubOut("");
									setPanelSubIn("");
								},
								className: `min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border truncate ${panelSubTeam === side ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
								children: side === "A" ? teamA : teamB
							}, side))
						})] }),
						(() => {
							const batSide = (score?.sportSpecificDetails || {}).battingTeam === "B" ? "B" : "A";
							const sidePool = (sport === "Cricket" && panelSubRole !== "SQUAD" ? panelSubRole === "BOWLER" ? batSide === "A" ? "B" : "A" : batSide : panelSubTeam) === "A" ? mergedRoster.teamA : mergedRoster.teamB;
							const outNorm = panelSubOut.trim().toLowerCase();
							const incomingPool = outNorm ? sidePool.filter((p) => p.name.trim().toLowerCase() !== outNorm) : sidePool;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Player Out (Swapped Out)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
									value: panelSubOut,
									onChange: (name) => setPanelSubOut(name),
									players: sidePool,
									placeholder: "Player leaving",
									emptyOptionLabel: "-- Select outgoing player --",
									ariaLabel: "Player Out"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Substitute In (Team List)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
									value: panelSubIn,
									onChange: (name) => setPanelSubIn(name),
									players: incomingPool.length > 0 ? incomingPool : sidePool,
									placeholder: "Select substitute player",
									emptyOptionLabel: "-- Select substitute player --",
									ariaLabel: "Substitute In"
								})] })]
							});
						})(),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Reason (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 100,
							value: panelSubReason,
							onChange: (e) => setPanelSubReason(e.target.value),
							placeholder: "e.g. Injury, Tactical, Concussion Sub",
							className: "w-full min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSubstituteModalOpen(false),
								className: "min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: terminalBusy || !panelSubIn.trim(),
								className: "min-h-[40px] px-5 py-2 text-sm font-bold text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:opacity-50",
								children: "Confirm Substitution"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PendingSyncQueueDrawer, {
				open: syncQueueDrawerOpen,
				onClose: () => setSyncQueueDrawerOpen(false),
				streamId: stream.id,
				isOnline,
				items: queuedItems,
				syncing: syncingQueue,
				lastSyncedAt,
				lastSyncError,
				onSyncNow: syncOfflineQueue
			})
		]
	});
}
function FootballControls({ teamA, teamB, scoreA, scoreB, details, rosterA, rosterB, saving, locked = false, onStructuredEvent, onApply }) {
	const [half, setHalf] = (0, import_react.useState)(details.half);
	const [mins, setMins] = (0, import_react.useState)(String(details.timerMinutes));
	const [secs, setSecs] = (0, import_react.useState)(String(details.timerSeconds));
	const [extraMins, setExtraMins] = (0, import_react.useState)(String(details.extraTimeMinutes));
	const [selectedA, setSelectedA] = (0, import_react.useState)("");
	const [selectedB, setSelectedB] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setHalf(details.half);
		setMins(String(details.timerMinutes));
		setSecs(String(details.timerSeconds));
		setExtraMins(String(details.extraTimeMinutes));
	}, [
		details.half,
		details.timerMinutes,
		details.timerSeconds,
		details.extraTimeMinutes
	]);
	const dispatchTeamAction = (team, eventType, fallbackAction) => {
		const pickedName = (team === "A" ? selectedA : selectedB).trim();
		if (!pickedName) {
			onApply(applyFootballAction(details, scoreA, scoreB, fallbackAction));
			return;
		}
		const match = (team === "A" ? rosterA : rosterB).find((p) => p.name.trim().toLowerCase() === pickedName.toLowerCase());
		onStructuredEvent({
			clientEventId: makeClientEventId$2("fb"),
			sportType: "Football",
			action: {
				type: "STRUCTURED_EVENT",
				team,
				eventType,
				minute: Number(mins) || details.timerMinutes || 0,
				playerName: pickedName
			},
			...match?.dbPlayerId ? { playerId: match.dbPlayerId } : {},
			playerName: pickedName
		});
	};
	const renderTeam = (team, name, goals) => {
		const teamRoster = team === "A" ? rosterA : rosterB;
		const picked = team === "A" ? selectedA : selectedB;
		const setPicked = team === "A" ? setSelectedA : setSelectedB;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "font-semibold text-slate-900",
						children: name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono text-xl font-bold tabular-nums",
						children: goals
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-[11px] font-medium text-slate-500 mb-1",
					children: "Active Player (Optional)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
					compact: true,
					value: picked,
					onChange: (val) => setPicked(val),
					players: teamRoster,
					placeholder: "Type player name (optional)",
					emptyOptionLabel: `-- ${name} Player (Optional) --`,
					ariaLabel: `${name} active player`
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || locked,
							onClick: () => dispatchTeamAction(team, "GOAL", {
								type: "GOAL",
								team,
								delta: 1
							}),
							className: "min-h-[46px] rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40",
							children: "+1 Goal"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || locked || goals <= 0,
							onClick: () => onApply(applyFootballAction(details, scoreA, scoreB, {
								type: "GOAL",
								team,
								delta: -1
							})),
							className: "min-h-[46px] rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 disabled:opacity-40",
							children: "-1 Goal"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || locked,
							onClick: () => dispatchTeamAction(team, "YELLOW_CARD", {
								type: "CARD",
								team,
								card: "yellow",
								delta: 1
							}),
							className: "min-h-[42px] rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold hover:bg-amber-200 disabled:opacity-40",
							children: "+1 Yellow Card"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || locked,
							onClick: () => dispatchTeamAction(team, "RED_CARD", {
								type: "CARD",
								team,
								card: "red",
								delta: 1
							}),
							className: "min-h-[42px] rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-40",
							children: "+1 Red Card"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving || locked,
							onClick: () => dispatchTeamAction(team, "FOUL", {
								type: "FOUL",
								team,
								delta: 1
							}),
							className: "min-h-[42px] rounded-lg bg-orange-100 text-orange-900 text-xs font-semibold hover:bg-orange-200 disabled:opacity-40",
							children: [
								"+1 Foul (",
								(team === "A" ? details.teamAFouls : details.teamBFouls) || 0,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || locked,
							onClick: () => dispatchTeamAction(team, "SHOOTOUT_SCORED", {
								type: "PENALTY",
								team,
								delta: 1
							}),
							className: "min-h-[42px] rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40",
							children: "+1 Shootout Penalty"
						})
					]
				})
			]
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 md:grid-cols-2 gap-4",
			children: [renderTeam("A", teamA, scoreA), renderTeam("B", teamB, scoreB)]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
			disabled: locked,
			className: "bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end gap-3 disabled:opacity-55",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-medium text-slate-500 mb-1",
					children: "Period"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: half,
					onChange: (e) => setHalf(e.target.value),
					className: "min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "1st Half",
							children: "1st Half"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "Half Time",
							children: "Half Time"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "2nd Half",
							children: "2nd Half"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "Extra Time",
							children: "Extra Time"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "Penalties",
							children: "Penalties"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "Full Time",
							children: "Full Time"
						})
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-medium text-slate-500 mb-1",
					children: "Clock (MM:SS)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 130,
							value: mins,
							onChange: (e) => setMins(e.target.value),
							className: "w-16 min-h-[40px] px-2.5 text-sm font-mono border border-slate-300 rounded-lg"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ":" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 59,
							value: secs,
							onChange: (e) => setSecs(e.target.value),
							className: "w-16 min-h-[40px] px-2.5 text-sm font-mono border border-slate-300 rounded-lg"
						})
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-medium text-slate-500 mb-1",
					children: "Added Mins"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "number",
					min: 0,
					max: 30,
					value: extraMins,
					onChange: (e) => setExtraMins(e.target.value),
					className: "w-20 min-h-[40px] px-2.5 text-sm font-mono border border-slate-300 rounded-lg"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: saving || locked,
					onClick: () => onApply(applyFootballAction(details, scoreA, scoreB, {
						type: "SET_META",
						half,
						timerMinutes: Number(mins) || 0,
						timerSeconds: Number(secs) || 0,
						extraTimeMinutes: Number(extraMins) || 0
					})),
					className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40",
					children: "Update Time & Period"
				})
			]
		})]
	});
}
function VolleyballControls({ teamA, teamB, scoreA, scoreB, details, saving, terminalBusy, locked, winnerName, resultDescription, rosterA, rosterB, rosterAll, onEvent, onSaveRules, onCompleteMatch, onReopenMatch }) {
	const eligibility = getVolleyballCompletionEligibility(details);
	const targets = getVolleyballSetTargets(details.currentSet, details.rules);
	const activeSet = details.setScores.find((s) => s.set === details.currentSet);
	const currentSetAwarded = Boolean(activeSet?.winner);
	const [rulesDrawerOpen, setRulesDrawerOpen] = (0, import_react.useState)(false);
	const [customSetsInput, setCustomSetsInput] = (0, import_react.useState)(String(details.bestOfSets));
	const [rulesDraft, setRulesDraft] = (0, import_react.useState)(details.rules);
	const [rulesError, setRulesError] = (0, import_react.useState)(null);
	const [selectedPlayerA, setSelectedPlayerA] = (0, import_react.useState)("");
	const [selectedPlayerB, setSelectedPlayerB] = (0, import_react.useState)("");
	const [completeModalOpen, setCompleteModalOpen] = (0, import_react.useState)(false);
	const [winnerSide, setWinnerSide] = (0, import_react.useState)(eligibility.thresholdWinnerSide || (details.teamBSetsWon > details.teamASetsWon ? "B" : "A"));
	const [completeReason, setCompleteReason] = (0, import_react.useState)("");
	const [mvpPlayerId, setMvpPlayerId] = (0, import_react.useState)("");
	const [mvpPlayerName, setMvpPlayerName] = (0, import_react.useState)("");
	const [reopenModalOpen, setReopenModalOpen] = (0, import_react.useState)(false);
	const [reopenReason, setReopenReason] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setCustomSetsInput(String(details.bestOfSets));
		setRulesDraft(details.rules);
	}, [details.bestOfSets, details.rules]);
	const openCompleteModal = () => {
		setWinnerSide(eligibility.thresholdWinnerSide || (details.teamBSetsWon > details.teamASetsWon ? "B" : details.teamASetsWon > details.teamBSetsWon ? "A" : scoreB > scoreA ? "B" : "A"));
		setCompleteReason(eligibility.thresholdReached ? "Winning set threshold reached" : "Manual official match decision");
		setCompleteModalOpen(true);
	};
	const completedSetsList = details.setScores.filter((s) => s.winner === "A" || s.winner === "B");
	const minAllowedBestOf = Math.max(1, completedSetsList.length, completedSetsList.reduce((acc, s) => Math.max(acc, s.set), 0));
	const handleApplyCustomSets = async () => {
		const parsed = Number(customSetsInput);
		const check = validateVolleyballRules({
			...details.rules,
			bestOfSets: parsed
		});
		if (!check.valid) {
			setRulesError(check.error || "Enter a valid odd number between 1 and 15.");
			return;
		}
		if (parsed < minAllowedBestOf) {
			setRulesError(`Cannot reduce below Best of ${minAllowedBestOf} because ${completedSetsList.length} set(s) are already completed.`);
			return;
		}
		setRulesError(null);
		await onSaveRules({ bestOfSets: parsed });
	};
	const handleSaveRulesDrawer = async () => {
		const check = validateVolleyballRules(rulesDraft);
		if (!check.valid) {
			setRulesError(check.error || "Invalid Volleyball rules.");
			return;
		}
		if (check.rules.bestOfSets < minAllowedBestOf) {
			setRulesError(`Cannot reduce below Best of ${minAllowedBestOf} because ${completedSetsList.length} set(s) are already completed.`);
			return;
		}
		setRulesError(null);
		await onSaveRules(check.rules);
		setRulesDrawerOpen(false);
	};
	const advTeamName = details.advantageTeam === "A" ? teamA : details.advantageTeam === "B" ? teamB : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-9 h-9 rounded-lg bg-amber-400/30 text-amber-900 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 space-y-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm font-bold text-slate-900",
								children: ["Match Completed & Locked", winnerName ? ` · Winner: ${winnerName}` : ""]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-700 font-mono tabular-nums",
								children: [
									"Final Sets: ",
									teamA,
									" ",
									details.teamASetsWon,
									" – ",
									details.teamBSetsWon,
									" ",
									teamB,
									resultDescription ? ` · ${resultDescription}` : ""
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: "Scoring, set awards, advantage, and rule edits are locked until reopened or undone."
							})
						]
					})]
				}), (details.rules.allowMatchReopen, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: terminalBusy,
					onClick: () => setReopenModalOpen(true),
					className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold uppercase tracking-wide whitespace-nowrap shrink-0 disabled:opacity-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OPEN MATCH AGAIN" })]
				}))]
			}),
			!locked && eligibility.thresholdReached && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-emerald-50 border border-emerald-300 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-xs text-emerald-950 font-medium",
					children: [
						"Winning threshold reached (",
						eligibility.winningThreshold,
						" sets won by",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-bold",
							children: eligibility.thresholdWinnerSide === "A" ? teamA : teamB
						}),
						"). Complete the match or adjust rules / reopen sets."
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: terminalBusy,
					onClick: openCompleteModal,
					className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Complete & Lock Match" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-medium text-slate-500 mr-1",
								children: "Serving:"
							}), ["A", "B"].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving || locked,
								onClick: () => onEvent({
									type: "SET_SERVING_TEAM",
									team: side
								}),
								className: `min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 disabled:opacity-45 ${details.servingTeam === side ? "bg-amber-400 text-slate-950 border-amber-400" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: side === "A" ? teamA : teamB
							}, side))]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-slate-500",
									children: "Format:"
								}),
								VOLLEYBALL_SET_PRESETS.map((bo) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: saving || locked || bo < minAllowedBestOf,
									onClick: () => onSaveRules({ bestOfSets: bo }),
									className: `min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 disabled:opacity-45 ${details.bestOfSets === bo ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
									children: ["Best of ", bo]
								}, bo)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										max: 15,
										step: 2,
										disabled: saving || locked,
										value: customSetsInput,
										onChange: (e) => setCustomSetsInput(e.target.value),
										"aria-label": "Custom total sets",
										className: "w-16 min-h-[38px] px-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || locked,
										onClick: handleApplyCustomSets,
										className: "min-h-[38px] px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 disabled:opacity-45",
										children: "Set Format"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: saving || locked,
									onClick: () => setRulesDrawerOpen((v) => !v),
									className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 disabled:opacity-45",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Match Rules" })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: details.currentSet,
									disabled: saving || locked,
									"aria-label": "Active set",
									onChange: (e) => onEvent({
										type: "SET_CURRENT_SET",
										setNumber: Number(e.target.value)
									}),
									className: "min-h-[38px] px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white disabled:opacity-45",
									children: Array.from({ length: details.bestOfSets }, (_, idx) => idx + 1).map((n) => {
										const alreadyExists = details.setScores.some((s) => s.set === n);
										const disabledOption = eligibility.thresholdReached && !alreadyExists;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: n,
											disabled: disabledOption,
											children: [
												"Set ",
												n,
												" ",
												details.bestOfSets > 1 && n === details.bestOfSets ? "(Decider)" : ""
											]
										}, n);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-slate-600 font-mono tabular-nums",
									children: [
										"Target ",
										targets.targetPoints,
										" pts · Min +",
										targets.requiredMargin,
										targets.isDecidingSet ? " · Decider Set" : ""
									]
								}),
								details.isDeuce && !details.advantageTeam && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-bold text-amber-800 bg-amber-100 px-2 py-1 rounded",
									children: [
										"DEUCE (",
										scoreA,
										"-",
										scoreB,
										")"
									]
								}),
								details.advantageTeam && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-1 rounded",
									children: ["ADVANTAGE: ", advTeamName]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: saving || locked || currentSetAwarded,
									onClick: () => onEvent({
										type: "SET_ADVANTAGE",
										team: details.advantageTeam === "A" ? null : "A"
									}),
									className: `min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 disabled:opacity-45 ${details.advantageTeam === "A" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
									children: ["Advantage ", teamA]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: saving || locked || currentSetAwarded,
									onClick: () => onEvent({
										type: "SET_ADVANTAGE",
										team: details.advantageTeam === "B" ? null : "B"
									}),
									className: `min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 disabled:opacity-45 ${details.advantageTeam === "B" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
									children: ["Advantage ", teamB]
								}),
								details.advantageTeam && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: saving || locked,
									onClick: () => onEvent({
										type: "SET_ADVANTAGE",
										team: null
									}),
									className: "min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0 disabled:opacity-45",
									children: "Clear Advantage"
								}),
								(details.rules.allowManualWinnerDeclaration || eligibility.thresholdReached) && !locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: terminalBusy,
									onClick: openCompleteModal,
									className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-45",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Declare Match Winner / Complete" })]
								})
							]
						})]
					}),
					rulesError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2",
						children: rulesError
					}),
					rulesDrawerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-3 border-t border-slate-200 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Points Per Set"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 5,
									max: 99,
									value: rulesDraft.pointsPerSet,
									onChange: (e) => setRulesDraft((prev) => ({
										...prev,
										pointsPerSet: Math.max(5, Math.min(99, Number(e.target.value) || 25))
									})),
									className: "w-full min-h-[38px] px-2.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Min Win Margin"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									max: 10,
									value: rulesDraft.minMargin,
									onChange: (e) => setRulesDraft((prev) => ({
										...prev,
										minMargin: Math.max(1, Math.min(10, Number(e.target.value) || 2))
									})),
									className: "w-full min-h-[38px] px-2.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Final Set Points"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 5,
									max: 99,
									value: rulesDraft.finalSetPoints,
									onChange: (e) => setRulesDraft((prev) => ({
										...prev,
										finalSetPoints: Math.max(5, Math.min(99, Number(e.target.value) || 15))
									})),
									className: "w-full min-h-[38px] px-2.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Final Set Min Margin"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									max: 10,
									value: rulesDraft.finalSetMinMargin,
									onChange: (e) => setRulesDraft((prev) => ({
										...prev,
										finalSetMinMargin: Math.max(1, Math.min(10, Number(e.target.value) || 2))
									})),
									className: "w-full min-h-[38px] px-2.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
								})] })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-4 text-xs text-slate-700",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: rulesDraft.autoCompleteSets,
											onChange: (e) => setRulesDraft((prev) => ({
												...prev,
												autoCompleteSets: e.target.checked
											})),
											className: "w-4 h-4 rounded border-slate-300"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-complete set on target + margin" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: rulesDraft.allowManualWinnerDeclaration,
											onChange: (e) => setRulesDraft((prev) => ({
												...prev,
												allowManualWinnerDeclaration: e.target.checked
											})),
											className: "w-4 h-4 rounded border-slate-300"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Allow manual winner anytime" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: rulesDraft.allowMatchReopen,
											onChange: (e) => setRulesDraft((prev) => ({
												...prev,
												allowMatchReopen: e.target.checked
											})),
											className: "w-4 h-4 rounded border-slate-300"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Allow reopen completed match" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || locked,
										onClick: () => onEvent({
											type: "SET_CUSTOM_MULTI_POINT",
											enabled: !details.allowCustomMultiPoint
										}),
										className: `min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-lg border whitespace-nowrap ${details.allowCustomMultiPoint ? "bg-amber-100 text-amber-900 border-amber-300" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`,
										children: details.allowCustomMultiPoint ? "Multi-Point Unlocked" : "Unlock Multi-Point"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: terminalBusy || locked,
								onClick: handleSaveRulesDrawer,
								className: "min-h-[38px] px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-45",
								children: "Save Match Rules"
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-4",
				children: [{
					team: "A",
					name: teamA,
					pts: scoreA,
					setsWon: details.teamASetsWon
				}, {
					team: "B",
					name: teamB,
					pts: scoreB,
					setsWon: details.teamBSetsWon
				}].map((side) => {
					const hasAdvantage = details.advantageTeam === side.team;
					const awardSetDisabled = saving || locked || eligibility.thresholdReached || currentSetAwarded;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "font-semibold text-slate-900 truncate",
											children: side.name
										}),
										details.servingTeam === side.team && !locked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-semibold text-amber-700 shrink-0",
											children: "· Serving"
										}),
										hasAdvantage && !locked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-bold text-emerald-700 shrink-0",
											children: "· ADVANTAGE"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-base font-bold tabular-nums shrink-0 text-slate-900",
									children: [
										"Sets ",
										side.setsWon,
										"/",
										details.winningThreshold,
										" · Pts ",
										side.pts
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-medium text-slate-500 mb-1",
								children: "Scorer / Active Player (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
								compact: true,
								value: side.team === "A" ? selectedPlayerA : selectedPlayerB,
								onChange: (val) => side.team === "A" ? setSelectedPlayerA(val) : setSelectedPlayerB(val),
								players: side.team === "A" ? rosterA : rosterB,
								placeholder: "Type player name (optional)",
								emptyOptionLabel: `-- ${side.name} Player (Optional) --`,
								ariaLabel: `${side.name} active player`
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || locked || currentSetAwarded,
										onClick: () => {
											const pickedName = (side.team === "A" ? selectedPlayerA : selectedPlayerB).trim();
											if (pickedName) {
												const match = (side.team === "A" ? rosterA : rosterB).find((p) => p.name.trim().toLowerCase() === pickedName.toLowerCase());
												onEvent({
													type: "STRUCTURED_POINT",
													team: side.team,
													eventType: "ATTACK_POINT",
													points: 1,
													playerName: pickedName
												}, {
													...match?.dbPlayerId ? { playerId: match.dbPlayerId } : {},
													playerName: pickedName
												});
											} else onEvent({
												type: "POINT",
												team: side.team,
												delta: 1
											});
										},
										className: "min-h-[48px] rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap",
										children: "+1 Point"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saving || locked || side.pts <= 0 || currentSetAwarded,
										onClick: () => onEvent({
											type: "POINT",
											team: side.team,
											delta: -1
										}),
										className: "min-h-[48px] rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 disabled:opacity-40 whitespace-nowrap",
										children: "-1 Point"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: awardSetDisabled,
										title: eligibility.thresholdReached ? `Winning threshold (${details.winningThreshold} sets) already reached` : currentSetAwarded ? `Set ${details.currentSet} already awarded` : void 0,
										onClick: () => onEvent({
											type: "COMPLETE_SET",
											winner: side.team
										}),
										className: "col-span-2 min-h-[44px] rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40 whitespace-nowrap",
										children: currentSetAwarded ? `Set ${details.currentSet} Won by ${activeSet?.winner === "A" ? teamA : teamB}` : `Award Set ${details.currentSet} to ${side.name}`
									})
								]
							})
						]
					}, side.team);
				})
			}),
			details.setScores.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-700",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-sans font-semibold text-slate-500",
					children: [
						"Sets (Best of ",
						details.bestOfSets,
						" · First to ",
						details.winningThreshold,
						"):"
					]
				}), details.setScores.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: `px-2 py-1 rounded border ${s.set === details.currentSet ? "border-slate-900 bg-slate-900 text-white font-semibold" : "border-slate-200 bg-slate-50 text-slate-700"}`,
					children: [
						"S",
						s.set,
						": ",
						s.teamA,
						"-",
						s.teamB,
						s.winner ? ` (${s.winner === "A" ? teamA : teamB})` : ""
					]
				}, s.set))]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: completeModalOpen,
				onClose: () => setCompleteModalOpen(false),
				title: "Declare Match Winner & Complete Match",
				maxWidthClass: "max-w-lg",
				zIndexClass: "z-[110]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-slate-900",
								children: [
									teamA,
									" vs ",
									teamB,
									" · Best of ",
									details.bestOfSets
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono tabular-nums text-slate-600",
								children: [
									"Current Sets: ",
									details.teamASetsWon,
									" - ",
									details.teamBSetsWon,
									" · Set ",
									details.currentSet,
									" ",
									"Points: ",
									scoreA,
									" - ",
									scoreB
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-2",
							children: "Select Official Match Winner"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2.5",
							children: ["A", "B"].map((side) => {
								const label = side === "A" ? teamA : teamB;
								const sets = side === "A" ? details.teamASetsWon : details.teamBSetsWon;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setWinnerSide(side),
									className: `min-h-[48px] px-3 py-2 rounded-lg border text-left transition-colors ${winnerSide === side ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-bold truncate",
										children: label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-[11px] font-mono tabular-nums opacity-80",
										children: ["Sets Won: ", sets]
									})]
								}, side);
							})
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: "Decision Reason / Margin (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: completeReason,
							onChange: (e) => setCompleteReason(e.target.value),
							placeholder: "e.g. Threshold reached, Opponent forfeit, Retired",
							className: "w-full min-h-[40px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: "Player of the Match (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							value: mvpPlayerName,
							onChange: (name, player) => {
								setMvpPlayerName(name);
								setMvpPlayerId(player?.dbPlayerId || "");
							},
							players: rosterAll,
							placeholder: "MVP player name (optional)",
							emptyOptionLabel: "-- Select MVP from Roster (Optional) --",
							ariaLabel: "Volleyball MVP"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-lg p-3",
							children: "Completing the match preserves the real set scores and points without fabricating unplayed set wins. All Volleyball scoring and rule controls will lock immediately until reopened or undone."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving,
								onClick: () => setCompleteModalOpen(false),
								className: "min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving,
								onClick: async () => {
									await onCompleteMatch({
										winnerSide,
										reason: completeReason.trim() || void 0,
										mvpPlayerId: mvpPlayerId || void 0,
										mvpPlayerName: mvpPlayerName.trim() || void 0
									});
									setCompleteModalOpen(false);
								},
								className: "min-h-[42px] px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg whitespace-nowrap",
								children: saving ? "Completing..." : `Confirm Winner: ${winnerSide === "A" ? teamA : teamB}`
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: reopenModalOpen,
				onClose: () => setReopenModalOpen(false),
				title: "Resume / Reopen Completed Match",
				maxWidthClass: "max-w-md",
				zIndexClass: "z-[110]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-slate-600 leading-relaxed",
							children: [
								"Reopening returns this Volleyball match to active Live status and unlocks score, set, advantage, and rule controls. All existing set scores (",
								details.teamASetsWon,
								"-",
								details.teamBSetsWon,
								") and points (",
								scoreA,
								"-",
								scoreB,
								") are preserved cleanly."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: "Reopen Reason (Optional Audit Note)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: reopenReason,
							onChange: (e) => setReopenReason(e.target.value),
							placeholder: "e.g. Correcting final set score or resuming play",
							className: "w-full min-h-[40px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col-reverse sm:flex-row sm:justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving,
								onClick: () => setReopenModalOpen(false),
								className: "min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving,
								onClick: async () => {
									await onReopenMatch(reopenReason.trim() || void 0);
									setReopenModalOpen(false);
									setReopenReason("");
								},
								className: "min-h-[42px] px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap",
								children: saving ? "Reopening..." : "Yes, Resume Match"
							})]
						})
					]
				})
			})
		]
	});
}
function OtherSportControls({ teamA, teamB, scoreA, scoreB, details, rosterA, rosterB, saving, locked = false, onCommit }) {
	const [valA, setValA] = (0, import_react.useState)(String(scoreA));
	const [valB, setValB] = (0, import_react.useState)(String(scoreB));
	const [periodLabel, setPeriodLabel] = (0, import_react.useState)(String(details.periodLabel || ""));
	const [notes, setNotes] = (0, import_react.useState)(String(details.notes || ""));
	const [playerA, setPlayerA] = (0, import_react.useState)("");
	const [playerB, setPlayerB] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setValA(String(scoreA));
		setValB(String(scoreB));
		setPeriodLabel(String(details.periodLabel || ""));
		setNotes(String(details.notes || ""));
	}, [
		scoreA,
		scoreB,
		details.periodLabel,
		details.notes
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
		disabled: locked,
		className: "bg-white border border-slate-200 rounded-xl p-4 space-y-4 disabled:opacity-60",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-semibold text-slate-900",
								children: teamA
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-xl font-bold tabular-nums",
								children: scoreA
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							compact: true,
							value: playerA,
							onChange: (val) => setPlayerA(val),
							players: rosterA,
							placeholder: `${teamA} player (optional)`,
							emptyOptionLabel: `-- ${teamA} Player (Optional) --`,
							ariaLabel: `${teamA} player`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [[
								1,
								2,
								5
							].map((inc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving || locked,
								onClick: () => {
									const pName = playerA.trim();
									onCommit({
										teamAScore: scoreA + inc,
										action: `${teamA} +${inc}${pName ? ` (${pName})` : ""}`
									});
								},
								className: "min-h-[44px] flex-1 px-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40",
								children: ["+", inc]
							}, inc)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving || locked || scoreA <= 0,
								onClick: () => onCommit({
									teamAScore: Math.max(0, scoreA - 1),
									action: `${teamA} -1`
								}),
								className: "min-h-[44px] px-4 rounded-lg bg-white border border-slate-300 text-slate-700 text-sm font-semibold disabled:opacity-40",
								children: "-1"
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-semibold text-slate-900",
								children: teamB
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-xl font-bold tabular-nums",
								children: scoreB
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPickerField, {
							compact: true,
							value: playerB,
							onChange: (val) => setPlayerB(val),
							players: rosterB,
							placeholder: `${teamB} player (optional)`,
							emptyOptionLabel: `-- ${teamB} Player (Optional) --`,
							ariaLabel: `${teamB} player`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [[
								1,
								2,
								5
							].map((inc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: saving || locked,
								onClick: () => {
									const pName = playerB.trim();
									onCommit({
										teamBScore: scoreB + inc,
										action: `${teamB} +${inc}${pName ? ` (${pName})` : ""}`
									});
								},
								className: "min-h-[44px] flex-1 px-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40",
								children: ["+", inc]
							}, inc)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: saving || locked || scoreB <= 0,
								onClick: () => onCommit({
									teamBScore: Math.max(0, scoreB - 1),
									action: `${teamB} -1`
								}),
								className: "min-h-[44px] px-4 rounded-lg bg-white border border-slate-300 text-slate-700 text-sm font-semibold disabled:opacity-40",
								children: "-1"
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-medium text-slate-500 mb-1",
						children: [teamA, " Score"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: valA,
						onChange: (e) => setValA(e.target.value),
						className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-medium text-slate-500 mb-1",
						children: [teamB, " Score"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						value: valB,
						onChange: (e) => setValB(e.target.value),
						className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-500 mb-1",
						children: "Period / Round"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: periodLabel,
						onChange: (e) => setPeriodLabel(e.target.value),
						placeholder: "e.g. Round 2",
						className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-end",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || locked,
							onClick: () => onCommit({
								teamAScore: Math.max(0, Number(valA) || 0),
								teamBScore: Math.max(0, Number(valB) || 0),
								sportSpecificDetails: {
									periodLabel,
									notes
								},
								action: `Manual score update (${Number(valA) || 0} - ${Number(valB) || 0})`
							}),
							className: "w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40",
							children: "Apply Manual Score"
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-medium text-slate-500 mb-1",
				children: "Scoreboard Notes"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "text",
				value: notes,
				onChange: (e) => setNotes(e.target.value),
				placeholder: "Optional match commentary or note",
				className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
			})] })
		]
	});
}
// src/pages/admin/AdminScoreboardPage.tsx
function AdminScoreboardPage() {
	const { id } = useParams();
	const navigate = useNavigate();
	const [streams, setStreams] = (0, import_react.useState)([]);
	const [listLoading, setListLoading] = (0, import_react.useState)(true);
	const [listError, setListError] = (0, import_react.useState)(null);
	const [showVideoMonitor, setShowVideoMonitor] = (0, import_react.useState)(false);
	const [showMomentumCharts, setShowMomentumCharts] = (0, import_react.useState)(true);
	const [diagOpen, setDiagOpen] = (0, import_react.useState)(false);
	const [reopeningMatch, setReopeningMatch] = (0, import_react.useState)(false);
	const [players, setPlayers] = (0, import_react.useState)([]);
	const [highlights, setHighlights] = (0, import_react.useState)([]);
	const [playerStats, setPlayerStats] = (0, import_react.useState)([]);
	const [obsOverlayConfig, setObsOverlayConfig] = (0, import_react.useState)(DEFAULT_OVERLAY_CONFIG);
	const selectedId = id || streams[0]?.id || "";
	const { activeItem: activeEventItem, isExiting: isEventExiting, eventPhase } = useBroadcastEventQueue({
		matchId: selectedId || void 0,
		overlayConfig: obsOverlayConfig
	});
	const { stream, setStream, loading: streamLoading, notFound: streamNotFound, clearError: clearStreamError, refetch: refetchStream } = useLiveStream(selectedId || void 0);
	const { score, setScore, history, connected, refetch: refetchScore, refreshHistoryOnly, addHistoryItem, applyUndoHistory } = useScoreboard(selectedId || void 0);
	(0, import_react.useEffect)(() => {
		if (id && streams.some((s) => s.id === id)) setStickyMatchId(id);
	}, [id, streams]);
	const loadStreams = (0, import_react.useCallback)(async () => {
		try {
			const data = await liveStreamService.listStreams();
			setStreams(data);
			const hasExact = Boolean(id && data.some((s) => s.id === id));
			if (data.length > 0 && (!id || !hasExact)) {
				clearStickyMatchId();
				clearStreamError();
				const targetId = resolveStickyOrPreferredMatch(void 0, data);
				if (targetId) {
					setStickyMatchId(targetId);
					navigate(`/admin/scoreboard/${targetId}`, { replace: true });
				}
			} else if (data.length === 0 && id) {
				clearStickyMatchId();
				clearStreamError();
				navigate("/admin/scoreboard", { replace: true });
			}
		} catch (err) {
			setListError(extractApiError(err, "Failed to load streams."));
		} finally {
			setListLoading(false);
		}
	}, [
		id,
		navigate,
		clearStreamError
	]);
	(0, import_react.useEffect)(() => {
		loadStreams();
	}, [loadStreams]);
	(0, import_react.useEffect)(() => {
		if (!streamNotFound || streamLoading || listLoading) return;
		if (streams.length > 0 && id && !streams.some((s) => s.id === id)) {
			clearStickyMatchId();
			clearStreamError();
			const targetId = resolveStickyOrPreferredMatch(void 0, streams);
			if (targetId) {
				setStickyMatchId(targetId);
				navigate(`/admin/scoreboard/${targetId}`, { replace: true });
			}
		}
	}, [
		streamNotFound,
		streamLoading,
		listLoading,
		streams,
		id,
		navigate,
		clearStreamError
	]);
	const loadHighlights = (0, import_react.useCallback)(async () => {
		if (!selectedId) return;
		try {
			const list = await engagementService.listHighlights(selectedId);
			setHighlights(list);
		} catch {}
	}, [selectedId]);
	const loadPlayerStats = (0, import_react.useCallback)(async () => {
		if (!selectedId) return;
		try {
			const list = await platformOpsService.listMatchPlayerStats(selectedId);
			setPlayerStats(list);
		} catch {}
	}, [selectedId]);
	const refreshScoreboardPage = (0, import_react.useCallback)(async () => {
		await Promise.all([
			loadStreams(),
			refetchStream(),
			refetchScore(),
			loadHighlights(),
			loadPlayerStats()
		]);
	}, [
		loadStreams,
		refetchStream,
		refetchScore,
		loadHighlights,
		loadPlayerStats
	]);
	usePullToRefresh(refreshScoreboardPage);
	(0, import_react.useEffect)(() => {
		if (!stream?.id) return;
		loadHighlights();
		loadPlayerStats();
		entityService.listPlayers(stream.gameName ? { sportType: stream.gameName } : void 0).then((all) => {
			if (stream.teamAId || stream.teamBId) {
				const matching = all.filter((p) => {
					const tid = resolveTeamId(p.teamId);
					return tid === stream.teamAId || tid === stream.teamBId;
				});
				setPlayers(matching);
			} else setPlayers(all);
		}).catch(() => setPlayers([]));
	}, [
		stream?.id,
		stream?.gameName,
		stream?.teamAId,
		stream?.teamBId,
		loadHighlights,
		loadPlayerStats
	]);
	(0, import_react.useEffect)(() => {
		if (!selectedId) {
			setObsOverlayConfig(DEFAULT_OVERLAY_CONFIG);
			return;
		}
		let cancelled = false;
		liveStreamService.getOverlayData(selectedId).then((res) => {
			if (!cancelled && res?.overlayConfig) setObsOverlayConfig(normalizeOverlayConfig(res.overlayConfig));
		}).catch(() => {});
		const socket = getSocketClient();
		const handleOverlayUpdated = (payload) => {
			if (payload?.streamId !== selectedId || !payload.overlayConfig) return;
			setObsOverlayConfig((prev) => pickFresherOverlayConfig(prev, payload.overlayConfig));
		};
		socket.on("overlay:config_updated", handleOverlayUpdated);
		return () => {
			cancelled = true;
			socket.off("overlay:config_updated", handleOverlayUpdated);
		};
	}, [selectedId]);
	const activeProvider = stream?.activeStreamingProvider || stream?.streamingProvider || "youtube";
	const normalized = stream ? normalizeBroadcast(stream, score) : null;
	const obsOverlayMetrics = computeOverlayMetrics(obsOverlayConfig, false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Live Scoreboard Control"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Record structured sport events, mark video highlights, and declare verified match results."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2.5",
					children: [streams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						value: selectedId,
						onChange: (e) => {
							if (!e.target.value) return;
							setStickyMatchId(e.target.value);
							navigate(`/admin/scoreboard/${e.target.value}`);
						},
						"aria-label": "Select broadcast stream",
						className: "min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg max-w-xs",
						children: streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: s.id,
							children: [
								"[",
								isMatchPreparedDraft(s) ? "PREPARED" : s.status,
								"]",
								" ",
								s.matchTitle || `${s.teamAName || "Team A"} vs ${s.teamBName || "Team B"}` || s.youtubeVideoId
							]
						}, s.id))
					}), stream && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamStatusIndicator, {
							stream,
							socketConnected: connected
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setDiagOpen(true),
							className: "min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-4 h-4 text-indigo-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Latency" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowMomentumCharts((v) => !v),
							className: "min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showMomentumCharts ? "Hide Trends" : "Show Trends" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowVideoMonitor((v) => !v),
							className: "min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap",
							children: [showVideoMonitor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showVideoMonitor ? "Hide Video Preview" : "Live Video Preview" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/broadcast/overlay/${stream.id}`,
							className: "min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Overlay Studio" })]
						})
					] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: listError,
				onDismiss: () => setListError(null)
			}),
			listLoading || streamLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500",
				children: "Loading scoreboard console..."
			}) : !stream ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-6 h-6" }),
				title: "No stream selected or available",
				description: "Create or start a live stream first to control its scoreboard.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/admin/live-streams",
					className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Go to Live Streams" })]
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					isMatchPreparedDraft(stream) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-900",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Prepared Draft (Unpublished):" }), " Scoreboard updates sync live to the OBS Browser Source overlay while hidden from Player Portal until activated."] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: `/admin/broadcast-studio/${stream.id}`,
							className: "font-bold text-[#EA580C] hover:underline whitespace-nowrap",
							children: "Open Control Room →"
						})]
					}),
					stream.status === "ENDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Match Completed & Locked:" }), " Scores cannot be updated after match completion unless you reopen the match."] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: reopeningMatch,
							onClick: async () => {
								try {
									setReopeningMatch(true);
									const res = await scoreboardService.reopenMatch(stream.id, "Reopened via OPEN MATCH AGAIN");
									if (res.stream) setStream(res.stream);
									if (res.score) setScore(res.score);
									await Promise.all([
										loadStreams(),
										refetchStream(),
										refetchScore(),
										loadPlayerStats()
									]);
								} catch (err) {
									setListError(extractApiError(err, "Failed to reopen match."));
								} finally {
									setReopeningMatch(false);
								}
							},
							className: "min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold uppercase tracking-wide whitespace-nowrap shrink-0 disabled:opacity-50",
							children: reopeningMatch ? "REOPENING..." : "OPEN MATCH AGAIN"
						})]
					}),
					showVideoMonitor && normalized && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 max-w-2xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "aspect-video rounded-xl overflow-hidden border border-slate-200",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveStreamPlayer, {
								provider: normalized.activeProvider,
								youtubeVideoId: normalized.youtubeVideoId,
								mediamtxPlaybackUrl: normalized.mediamtxPlaybackUrl,
								mediamtxWebrtcUrl: normalized.mediamtxWebrtcUrl,
								title: normalized.title
							})
						}), (stream.status === "LIVE" || stream.status === "ENDED") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuickLiveScoreControls, {
							stream,
							score,
							history,
							onScoreChange: setScore,
							onStreamChange: setStream,
							onRefresh: refreshScoreboardPage,
							themeVariant: "light"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 font-semibold text-slate-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OBS Overlay Status" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-slate-700 tabular-nums",
								children: [
									"Mode: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "uppercase",
										children: obsOverlayConfig.visible ? obsOverlayConfig.mode : "hidden"
									}),
									" · ",
									"Pos: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "uppercase",
										children: obsOverlayConfig.position
									}),
									" · ",
									"Scale: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [Math.round(obsOverlayMetrics.overallScale * 100), "%"] }),
									" · ",
									"Feed: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "uppercase",
										children: activeProvider
									}),
									obsOverlayConfig.fullScoreboardVisible ? " · Full Scoreboard ON" : "",
									obsOverlayConfig.timeoutFullscreenSponsorAdActive ? " · Timeout Ad ON" : ""
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-3 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: async () => {
										if (!stream?.id) return;
										const nextVal = obsOverlayConfig.showScoreboardInPortraitPlayer === false;
										setObsOverlayConfig((prev) => ({
											...prev,
											showScoreboardInPortraitPlayer: nextVal
										}));
										try {
											const res = await liveStreamService.updateOverlayConfig(stream.id, { showScoreboardInPortraitPlayer: nextVal });
											if (res?.overlayConfig) setObsOverlayConfig(normalizeOverlayConfig(res.overlayConfig));
										} catch {
											setObsOverlayConfig((prev) => ({
												...prev,
												showScoreboardInPortraitPlayer: !nextVal
											}));
										}
									},
									"aria-pressed": obsOverlayConfig.showScoreboardInPortraitPlayer !== false,
									title: "Control whether scoreboard displays inside the portrait video player",
									className: `min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${obsOverlayConfig.showScoreboardInPortraitPlayer !== false ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100" : "bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200"}`,
									children: [obsOverlayConfig.showScoreboardInPortraitPlayer !== false ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Portrait Video SB:",
										" ",
										obsOverlayConfig.showScoreboardInPortraitPlayer !== false ? "ON" : "OFF"
									] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/admin/live-streams",
									className: "font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap",
									children: "Manage Feed & Failover →"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/broadcast/overlay/${stream.id}`,
									className: "font-bold text-[#EA580C] hover:underline whitespace-nowrap",
									children: "Customize in Overlay Studio →"
								})
							]
						})]
					}),
					score && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-semibold uppercase tracking-wider text-slate-500",
							children: [
								"Live Video Overlay Preview (",
								score.sportType,
								" · ",
								stream.scoreboardPosition || "BOTTOM",
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastScoreboardOverlay, {
							stream,
							score,
							activeEventItem,
							isEventExiting,
							eventPhase,
							overlayConfig: obsOverlayConfig
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveScoreboardView, {
						stream,
						score,
						socketConnected: connected
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardSummary, {
						stream,
						score,
						variant: "compact"
					}),
					score?.sportType === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CricketScorecardPanel, {
						stream,
						score,
						players
					}),
					showMomentumCharts && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreMomentumCharts, {
						stream,
						score,
						history
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreControlPanel, {
						stream,
						score,
						history,
						players,
						highlights,
						playerStats,
						onScoreChange: setScore,
						onStreamChange: setStream,
						onRefreshStream: refetchStream,
						onRefreshHistory: refreshHistoryOnly,
						onAddHistoryItem: addHistoryItem,
						onApplyUndoHistory: applyUndoHistory,
						onRefreshHighlights: loadHighlights,
						onRefreshStats: loadPlayerStats
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RealtimeDiagnosticsDrawer, {
				open: diagOpen,
				onClose: () => setDiagOpen(false)
			})
		]
	});
}
export { AdminScoreboardPage };
