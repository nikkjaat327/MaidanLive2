import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { Bn as pickFresherOverlayConfig, I as MatchStatusBadge, In as isIncomingOverlayConfigNewer, Vn as resolveBrandLogoUrl, Vt as TeamAvatar, Wn as shouldShowScoreboardTakeover, Yt as ScoreboardEventTakeoverOverlay, cn as useEnvBrandLogo, zn as normalizeOverlayConfig } from "./index-qbwMYAnc.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, D as Trophy, Fi as Award, Mt as Play, Qi as Activity, V as Target, Wr as Clock, a as X, at as Shield } from "./icons-vendor-BrH_wgPl.js";
import { t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { c as formatCricketOvers, d as getCurrentOverBalls, g as normalizeCricketDetails, i as computeCricketChaseState, p as getTotalExtras, s as deriveCricketInningsScorecard, u as getCricketCreaseSummary } from "./cricketScoring-C4pU0HTA.js";
import { f as normalizeKabaddiDetails, r as createInitialFootballDetails, s as computeEffectiveKabaddiClock } from "./KabaddiAnimations-BRNSeMJ_.js";
import { c as normalizeVolleyballDetails } from "./volleyballScoring-CIjS47Ym.js";
import { i as mergeMatchRoster } from "./sportPositions-DW12TgEn.js";
import { t as usePlayerChangeFlash } from "./usePlayerChangeFlash-BJTf0fIf.js";
// src/hooks/useLiveStream.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function useLiveStream(streamId, authKey = "", options) {
	const [stream, setStream] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(Boolean(streamId));
	const [error, setError] = (0, import_react.useState)(null);
	const [errorStatus, setErrorStatus] = (0, import_react.useState)(null);
	const [switchingBanner, setSwitchingBanner] = (0, import_react.useState)(false);
	const skipInitialFetch = Boolean(options?.skipInitialFetch);
	const clearError = (0, import_react.useCallback)(() => {
		setError(null);
		setErrorStatus(null);
	}, []);
	const fetchStream = (0, import_react.useCallback)(async () => {
		if (!streamId) {
			setStream(null);
			setError(null);
			setErrorStatus(null);
			setLoading(false);
			return;
		}
		try {
			setError(null);
			setErrorStatus(null);
			const data = await liveStreamService.getStreamById(streamId);
			setStream((prev) => {
				if (!prev) return data;
				const freshOverlay = prev.overlayConfig || data.overlayConfig ? pickFresherOverlayConfig(prev.overlayConfig, data.overlayConfig) : void 0;
				const keepPrevYoutubeToggle = prev.overlayConfig && data.overlayConfig && !isIncomingOverlayConfigNewer(prev.overlayConfig, data.overlayConfig);
				return {
					...prev,
					...data,
					...freshOverlay ? { overlayConfig: freshOverlay } : {},
					...keepPrevYoutubeToggle ? { showScoreboardOnYoutube: prev.showScoreboardOnYoutube } : {}
				};
			});
		} catch (err) {
			const status = typeof err?.response?.status === "number" ? err.response.status : null;
			setErrorStatus(status);
			setError(extractApiError(err, "Unable to load stream."));
		} finally {
			setLoading(false);
		}
	}, [streamId, authKey]);
	(0, import_react.useEffect)(() => {
		if (!streamId) {
			setStream(null);
			setError(null);
			setErrorStatus(null);
			setLoading(false);
			return;
		}
		if (skipInitialFetch) return;
		setError(null);
		setErrorStatus(null);
		setLoading(true);
		fetchStream();
	}, [
		streamId,
		fetchStream,
		skipInitialFetch
	]);
	const fetchStreamRef = (0, import_react.useRef)(fetchStream);
	(0, import_react.useEffect)(() => {
		fetchStreamRef.current = fetchStream;
	}, [fetchStream]);
	(0, import_react.useEffect)(() => {
		if (!streamId) return;
		const socket = getSocketClient();
		const handleUpdated = (updated) => {
			if ((updated?.id || updated?._id || updated?.streamId) === streamId) setStream((prev) => {
				if (!prev) return updated;
				const freshOverlay = prev.overlayConfig || updated.overlayConfig ? pickFresherOverlayConfig(prev.overlayConfig, updated.overlayConfig) : void 0;
				const keepPrevYoutubeToggle = prev.overlayConfig && updated.overlayConfig && !isIncomingOverlayConfigNewer(prev.overlayConfig, updated.overlayConfig);
				return {
					...prev,
					...updated,
					score: updated.score ?? prev.score,
					...freshOverlay ? { overlayConfig: freshOverlay } : {},
					...keepPrevYoutubeToggle ? { showScoreboardOnYoutube: prev.showScoreboardOnYoutube } : {}
				};
			});
		};
		const handleEnded = (ended) => {
			if ((ended?.id || ended?._id || ended?.streamId) === streamId) setStream((prev) => prev ? {
				...prev,
				...ended,
				status: "ENDED",
				broadcastPublished: false,
				broadcastPhase: "BROADCAST_ENDED",
				score: ended.score ?? (prev.score && prev.score.matchStatus === "Live" ? {
					...prev.score,
					matchStatus: "Completed"
				} : prev.score)
			} : ended);
		};
		const handleDeleted = (deleted) => {
			if ((deleted?.id || deleted?._id || deleted?.streamId) === streamId) {
				setStream(null);
				setErrorStatus(404);
				setError("This match stream was removed.");
			}
		};
		const handleProviderChanged = (payload) => {
			if (payload?.streamId !== streamId) return;
			setSwitchingBanner(true);
			setStream((prev) => prev ? {
				...prev,
				streamingProvider: payload.activeStreamingProvider || payload.toProvider,
				activeStreamingProvider: payload.activeStreamingProvider || payload.toProvider,
				youtubeVideoId: payload.youtubeVideoId || prev.youtubeVideoId,
				mediamtxPlaybackUrl: payload.mediamtxPlaybackUrl ?? prev.mediamtxPlaybackUrl,
				mediamtxWebrtcUrl: payload.mediamtxWebrtcUrl ?? prev.mediamtxWebrtcUrl
			} : prev);
			window.setTimeout(() => setSwitchingBanner(false), 3500);
		};
		const handleViewerUpdate = (payload) => {
			if ((payload?.streamId || payload?.targetId) !== streamId) return;
			setStream((prev) => prev ? {
				...prev,
				activeViewers: payload.viewers,
				viewerCountVisibility: payload.visibility || prev.viewerCountVisibility
			} : prev);
		};
		const handleHealthUpdated = (payload) => {
			if (payload?.streamId !== streamId) return;
			setStream((prev) => prev ? {
				...prev,
				mediamtxPublishStatus: payload.mediamtxPublishStatus ?? prev.mediamtxPublishStatus,
				youtubeStreamStatus: payload.youtubeStreamStatus ?? prev.youtubeStreamStatus,
				streamHealth: payload.streamHealth ?? prev.streamHealth
			} : prev);
		};
		const handleOverlayConfigUpdated = (payload) => {
			if (payload?.streamId !== streamId) return;
			setStream((prev) => {
				if (!prev) return prev;
				const incomingCfg = payload.overlayConfig ? {
					...payload.overlayConfig,
					...typeof payload.version === "number" && !payload.overlayConfig.version ? { version: payload.version } : {},
					...payload.serverNowIso && !payload.overlayConfig.updatedAt ? { updatedAt: payload.serverNowIso } : {}
				} : void 0;
				if (incomingCfg && !isIncomingOverlayConfigNewer(prev.overlayConfig, incomingCfg)) return prev;
				return {
					...prev,
					...incomingCfg ? { overlayConfig: pickFresherOverlayConfig(prev.overlayConfig, incomingCfg) } : {},
					...typeof payload.showScoreboardOnYoutube === "boolean" ? { showScoreboardOnYoutube: payload.showScoreboardOnYoutube } : {}
				};
			});
		};
		let hasConnectedOnce = socket.connected;
		const handleConnect = () => {
			if (hasConnectedOnce) fetchStreamRef.current();
			hasConnectedOnce = true;
		};
		const handleVisibility = () => {
			if (typeof document !== "undefined" && document.visibilityState === "visible") fetchStreamRef.current();
		};
		socket.on("live:updated", handleUpdated);
		socket.on("live:started", handleUpdated);
		socket.on("live:ended", handleEnded);
		socket.on("live:deleted", handleDeleted);
		socket.on("overlay:config_updated", handleOverlayConfigUpdated);
		socket.on("streaming_provider_changed", handleProviderChanged);
		socket.on("mediamtx:status_changed", handleHealthUpdated);
		socket.on("stream:health_updated", handleHealthUpdated);
		socket.on("stream:viewers", handleViewerUpdate);
		socket.on("viewer:count_updated", handleViewerUpdate);
		socket.on("connect", handleConnect);
		if (typeof document !== "undefined") document.addEventListener("visibilitychange", handleVisibility);
		return () => {
			socket.off("live:updated", handleUpdated);
			socket.off("live:started", handleUpdated);
			socket.off("live:ended", handleEnded);
			socket.off("live:deleted", handleDeleted);
			socket.off("overlay:config_updated", handleOverlayConfigUpdated);
			socket.off("streaming_provider_changed", handleProviderChanged);
			socket.off("mediamtx:status_changed", handleHealthUpdated);
			socket.off("stream:health_updated", handleHealthUpdated);
			socket.off("stream:viewers", handleViewerUpdate);
			socket.off("viewer:count_updated", handleViewerUpdate);
			socket.off("connect", handleConnect);
			if (typeof document !== "undefined") document.removeEventListener("visibilitychange", handleVisibility);
		};
	}, [streamId]);
	return {
		stream,
		setStream,
		loading,
		error,
		errorStatus,
		notFound: errorStatus === 404,
		clearError,
		switchingBanner,
		refetch: fetchStream
	};
}
// src/components/scoreboard/ScoreboardSummary.tsx
var import_jsx_runtime = require_jsx_runtime();
function formatClock(mins, secs) {
	const m = Math.max(0, Math.floor(mins || 0));
	const s = Math.max(0, Math.floor(secs || 0));
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
var ScoreboardSummary = (0, import_react.memo)(function ScoreboardSummary({ stream, score, variant = "detail", fullWidthMobile = false, className = "" }) {
	const sportType = score?.sportType || stream.gameName || "Other";
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const scoreA = score?.teamAScore ?? 0;
	const scoreB = score?.teamBScore ?? 0;
	const rawDetails = score?.sportSpecificDetails || {};
	const isCompact = variant === "compact";
	const cricketCreaseForFlash = sportType === "Cricket" ? getCricketCreaseSummary(rawDetails, teamA, teamB) : null;
	const playerFlash = usePlayerChangeFlash(cricketCreaseForFlash?.batsman1?.name, cricketCreaseForFlash?.batsman2?.name, cricketCreaseForFlash?.bowler?.name);
	const resultBanner = score?.resultStatus && score.resultStatus !== "NOT_DECLARED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-2.5 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-4 h-4 text-emerald-700 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "truncate",
			children: [score.resultDescription || `${score.winnerTeamName} won`, score.mvpPlayerName ? ` · POTM: ${score.mvpPlayerName}` : ""]
		})]
	}) : null;
	const renderCricketSummary = () => {
		const details = normalizeCricketDetails(rawDetails);
		const chase = computeCricketChaseState(details, teamA, teamB);
		const crease = getCricketCreaseSummary(rawDetails, teamA, teamB);
		const isBattingA = details.battingTeam !== "B";
		const runsA = details.teamARuns ?? scoreA;
		const runsB = details.teamBRuns ?? scoreB;
		const wktsA = details.teamAWickets ?? 0;
		const wktsB = details.teamBWickets ?? 0;
		const ballsA = details.teamABalls ?? 0;
		const ballsB = details.teamBBalls ?? 0;
		const activeExtras = isBattingA ? details.extrasA : details.extrasB;
		const extrasTotal = getTotalExtras(activeExtras);
		const currentOverBalls = getCurrentOverBalls(details);
		const hasBatters = Boolean(crease.batsman1 || crease.batsman2);
		const hasBowler = Boolean(crease.bowler);
		const chaseLine = chase.isInningsBreak || chase.isSecondInnings || chase.isMatchCompleted ? chase.chaseSummaryText : details.tossWinner ? `${details.tossWinner === "A" ? teamA : teamB} won the toss & chose to ${details.tossDecision === "BOWL" ? "bowl" : "bat"}` : chase.chaseSummaryText;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg border p-3 sm:p-3.5 flex sm:block items-center justify-between gap-3 ${isBattingA && !chase.isInningsBreak && !chase.isMatchCompleted ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-900 border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 text-xs sm:text-xs min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-semibold text-sm sm:text-xs truncate",
								children: [
									teamA,
									" ",
									details.teamAShortName ? `(${details.teamAShortName})` : ""
								]
							}), isBattingA && !chase.isInningsBreak && !chase.isMatchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase tracking-wider text-emerald-400 shrink-0",
								children: "BAT"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:mt-1 flex items-baseline gap-2 font-mono tabular-nums shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xl sm:text-2xl font-bold",
								children: [
									runsA,
									"/",
									wktsA
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `text-xs ${isBattingA && !chase.isInningsBreak && !chase.isMatchCompleted ? "text-slate-300" : "text-slate-500"}`,
								children: [
									"(",
									formatCricketOvers(ballsA),
									" ov)"
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg border p-3 sm:p-3.5 flex sm:block items-center justify-between gap-3 ${!isBattingA && !chase.isInningsBreak && !chase.isMatchCompleted ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-900 border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 text-xs sm:text-xs min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-semibold text-sm sm:text-xs truncate",
								children: [
									teamB,
									" ",
									details.teamBShortName ? `(${details.teamBShortName})` : ""
								]
							}), !isBattingA && !chase.isInningsBreak && !chase.isMatchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase tracking-wider text-emerald-400 shrink-0",
								children: "BAT"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:mt-1 flex items-baseline gap-2 font-mono tabular-nums shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xl sm:text-2xl font-bold",
								children: [
									runsB,
									"/",
									wktsB
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `text-xs ${!isBattingA && !chase.isInningsBreak && !chase.isMatchCompleted ? "text-slate-300" : "text-slate-500"}`,
								children: [
									"(",
									formatCricketOvers(ballsB),
									" ov)"
								]
							})]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `flex flex-wrap items-center justify-between gap-2 text-xs border rounded-lg px-3 py-2 ${chase.isInningsBreak ? "bg-orange-50 border-orange-200 text-orange-950" : chase.isMatchCompleted ? "bg-emerald-50 border-emerald-200 text-emerald-950" : "bg-slate-50 border-slate-200 text-slate-800"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold",
						children: chaseLine
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3 font-mono tabular-nums text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["CRR ", chase.crr] }),
							chase.rrr !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-orange-700 font-semibold",
								children: ["RRR ", chase.rrr]
							}),
							chase.target > 0 && !chase.isMatchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-semibold text-slate-800",
								children: ["Target ", chase.target]
							}),
							!isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Extras ", extrasTotal] })
						]
					})]
				}),
				!isCompact && (hasBatters || hasBowler || currentOverBalls.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 gap-3 pt-1",
					children: [(hasBatters || hasBowler) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-lg border border-slate-200 p-3 bg-white space-y-2 text-xs",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `grid grid-cols-1 ${hasBatters && hasBowler ? "sm:grid-cols-2" : ""} gap-3`,
							children: [hasBatters && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-slate-500 font-semibold uppercase tracking-wider text-[10px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "On Crease" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono",
										children: "R (B) · SR"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [crease.batsman1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `truncate font-semibold text-[#EA580C] ${playerFlash.strikerFlash ? "ml-player-change" : ""}`,
											children: [crease.batsman1.name, crease.batsman1.onStrike ? "*" : ""]
										}, `s-${playerFlash.strikerAnimKey}`), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono tabular-nums text-slate-900 shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: crease.batsman1.runs }),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-slate-500",
													children: [
														"(",
														crease.batsman1.balls,
														") · ",
														crease.batsman1.strikeRate
													]
												})
											]
										})]
									}), crease.batsman2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `truncate font-semibold text-slate-800 ${playerFlash.nonStrikerFlash ? "ml-player-change" : ""}`,
											children: [crease.batsman2.name, crease.batsman2.onStrike ? "*" : ""]
										}, `ns-${playerFlash.nonStrikerAnimKey}`), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono tabular-nums text-slate-900 shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: crease.batsman2.runs }),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-slate-500",
													children: [
														"(",
														crease.batsman2.balls,
														") · ",
														crease.batsman2.strikeRate
													]
												})
											]
										})]
									})]
								})]
							}), hasBowler && crease.bowler && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `space-y-1 ${hasBatters ? "sm:border-l sm:border-slate-100 sm:pl-3" : ""}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-slate-500 font-semibold uppercase tracking-wider text-[10px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Bowling" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono",
										children: "O-M-R-W · Econ"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `truncate font-semibold text-slate-900 ${playerFlash.bowlerFlash ? "ml-player-change" : ""}`,
										children: crease.bowler.name
									}, `bw-${playerFlash.bowlerAnimKey}`), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums text-slate-800 shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
												crease.bowler.overs,
												"-",
												crease.bowler.maidens,
												"-",
												crease.bowler.runsConceded,
												"-",
												crease.bowler.wickets
											] }),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-500",
												children: ["· ", crease.bowler.economy]
											})
										]
									})]
								})]
							})]
						})
					}), currentOverBalls.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-slate-200 p-3 bg-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5",
							children: "Current Over"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center gap-1.5",
							children: currentOverBalls.map((ball, idx) => {
								const isWkt = ball.includes("W") && !ball.startsWith("Wd");
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex items-center justify-center min-w-[26px] h-[26px] px-1.5 rounded font-mono text-[11px] font-bold tabular-nums ${isWkt ? "bg-red-600 text-white" : ball === "4" || ball === "6" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-800 border border-slate-200"}`,
									children: ball
								}, `${ball}-${idx}`);
							})
						})]
					})]
				}),
				details.isSuperOver && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-amber-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-sans font-bold uppercase tracking-wider text-[11px]",
						children: "Super Over"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						teamA,
						": ",
						details.superOverTeamARuns,
						"/",
						details.superOverTeamAWickets,
						" · ",
						teamB,
						":",
						" ",
						details.superOverTeamBRuns,
						"/",
						details.superOverTeamBWickets
					] })]
				})
			]
		});
	};
	const renderKabaddiSummary = () => {
		const details = normalizeKabaddiDetails(rawDetails);
		const eff = computeEffectiveKabaddiClock(details);
		const statRows = [
			{
				label: "Raid Points",
				a: details.teamA.raidPoints,
				b: details.teamB.raidPoints
			},
			{
				label: "Tackle Points",
				a: details.teamA.tacklePoints,
				b: details.teamB.tacklePoints
			},
			{
				label: "Bonus Points",
				a: details.teamA.bonusPoints,
				b: details.teamB.bonusPoints
			},
			{
				label: "All-Out / ST",
				a: `${details.teamA.allOutPoints} (${details.teamA.superTackles})`,
				b: `${details.teamB.allOutPoints} (${details.teamB.superTackles})`
			}
		];
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:grid sm:grid-cols-3 sm:items-center gap-2.5 sm:gap-2 rounded-lg bg-slate-900 text-white p-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between sm:hidden pb-2 border-b border-white/10",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-amber-400",
								children: details.clock.halfLabel || details.half
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-sm font-semibold tabular-nums text-slate-200",
								children: eff.formattedClock
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex sm:block items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
									children: teamA
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] sm:text-[10px] font-mono text-emerald-300",
									children: [
										details.playersOnCourtA,
										"/",
										details.rules.playersPerSide,
										" on mat"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-2xl font-bold tabular-nums shrink-0 sm:mt-0.5",
								children: scoreA
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hidden sm:block text-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-amber-400",
								children: details.clock.halfLabel || details.half
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-sm font-semibold tabular-nums text-slate-200 mt-0.5",
								children: eff.formattedClock
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex sm:block items-center justify-between gap-3 sm:text-right border-t border-white/10 pt-2 sm:border-t-0 sm:pt-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
									children: teamB
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] sm:text-[10px] font-mono text-emerald-300",
									children: [
										details.playersOnCourtB,
										"/",
										details.rules.playersPerSide,
										" on mat"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-2xl font-bold tabular-nums shrink-0 sm:mt-0.5",
								children: scoreB
							})]
						})
					]
				}),
				details.superRaidNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-900 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-4 h-4 text-sky-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: details.superRaidNote })]
				}),
				!isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
					children: statRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-slate-200 bg-slate-50 px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-500",
							children: row.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 font-mono text-sm font-bold tabular-nums text-slate-900",
							children: [
								row.a,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 font-normal",
									children: "vs"
								}),
								" ",
								row.b
							]
						})]
					}, row.label))
				}),
				details.isTieBreaker && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between text-xs font-semibold text-amber-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "5-Raid Tie Breaker" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono tabular-nums",
						children: [
							details.tieBreakerScoreA,
							" - ",
							details.tieBreakerScoreB
						]
					})]
				})
			]
		});
	};
	const renderFootballSummary = () => {
		const details = {
			...createInitialFootballDetails(),
			...rawDetails
		};
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:grid sm:grid-cols-3 sm:items-center gap-2.5 sm:gap-2 rounded-lg bg-slate-900 text-white p-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between sm:hidden pb-2 border-b border-white/10",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-emerald-400",
								children: details.half
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono text-sm font-semibold tabular-nums text-slate-200",
								children: [formatClock(details.timerMinutes, details.timerSeconds), details.extraTimeMinutes > 0 ? ` +${details.extraTimeMinutes}'` : ""]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex sm:block items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
								children: teamA
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-2xl font-bold tabular-nums shrink-0",
								children: scoreA
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hidden sm:block text-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-emerald-400",
								children: details.half
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono text-sm font-semibold tabular-nums text-slate-200 mt-0.5",
								children: [formatClock(details.timerMinutes, details.timerSeconds), details.extraTimeMinutes > 0 ? ` +${details.extraTimeMinutes}'` : ""]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex sm:block items-center justify-between gap-3 sm:text-right border-t border-white/10 pt-2 sm:border-t-0 sm:pt-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
								children: teamB
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-2xl font-bold tabular-nums shrink-0",
								children: scoreB
							})]
						})
					]
				}),
				!isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-medium text-slate-700 truncate",
							children: [teamA, " Cards"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono tabular-nums font-semibold text-slate-900",
							children: [
								"Y:",
								details.teamAYellowCards || 0,
								" · R:",
								details.teamARedCards || 0
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-medium text-slate-700 truncate",
							children: [teamB, " Cards"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono tabular-nums font-semibold text-slate-900",
							children: [
								"Y:",
								details.teamBYellowCards || 0,
								" · R:",
								details.teamBRedCards || 0
							]
						})]
					})]
				}),
				(details.half === "Penalties" || (details.teamAPenalties || 0) > 0 || (details.teamBPenalties || 0) > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between text-xs font-semibold text-amber-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Penalty Shootout" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono tabular-nums",
						children: [
							details.teamAPenalties || 0,
							" - ",
							details.teamBPenalties || 0
						]
					})]
				})
			]
		});
	};
	const renderVolleyballSummary = () => {
		const details = normalizeVolleyballDetails(rawDetails);
		const setScores = details.setScores;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:grid sm:grid-cols-3 sm:items-center gap-2.5 sm:gap-2 rounded-lg bg-slate-900 text-white p-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between sm:hidden pb-2 border-b border-white/10",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-bold uppercase tracking-wider text-amber-400",
							children: [
								"Set ",
								details.currentSet,
								"/",
								details.bestOfSets
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-300",
							children: details.matchCompleted ? "Match Final" : details.advantageTeam ? `ADV ${details.advantageTeam === "A" ? teamA : teamB}` : details.isDeuce ? "DEUCE" : `Best of ${details.bestOfSets}`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex sm:block items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
							children: [
								teamA,
								" ",
								details.servingTeam === "A" && !details.matchCompleted ? "●" : "",
								details.advantageTeam === "A" && !details.matchCompleted ? " · ADV" : ""
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-baseline gap-2 font-mono tabular-nums sm:mt-0.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-2xl font-bold",
								children: scoreA
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-slate-400",
								children: [
									"(",
									details.teamASetsWon,
									"/",
									details.winningThreshold,
									" sets)"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden sm:block text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-bold uppercase tracking-wider text-amber-400",
							children: [
								"Set ",
								details.currentSet,
								"/",
								details.bestOfSets
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-300 mt-0.5",
							children: details.matchCompleted ? "Match Final" : details.advantageTeam ? `ADV ${details.advantageTeam === "A" ? teamA : teamB}` : details.isDeuce ? "DEUCE" : `Best of ${details.bestOfSets}`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex sm:block items-center justify-between gap-3 sm:text-right border-t border-white/10 pt-2 sm:border-t-0 sm:pt-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
							children: [
								details.advantageTeam === "B" && !details.matchCompleted ? "ADV · " : "",
								details.servingTeam === "B" && !details.matchCompleted ? "● " : "",
								teamB
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-baseline sm:justify-end gap-2 font-mono tabular-nums sm:mt-0.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-slate-400",
								children: [
									"(",
									details.teamBSetsWon,
									"/",
									details.winningThreshold,
									" sets)"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-2xl font-bold",
								children: scoreB
							})]
						})]
					})
				]
			}), !isCompact && setScores.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-semibold uppercase tracking-wider text-slate-500",
					children: "Set History"
				}), setScores.map((set, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "px-2.5 py-1 rounded border border-slate-200 bg-slate-50 font-mono text-xs font-semibold tabular-nums text-slate-800",
					children: [
						"S",
						set.set ?? idx + 1,
						": ",
						set.teamA,
						"-",
						set.teamB
					]
				}, `set-${set.set ?? idx}`))]
			})]
		});
	};
	const renderGenericSummary = () => {
		const periodLabel = typeof rawDetails.periodLabel === "string" ? rawDetails.periodLabel : "";
		const notes = typeof rawDetails.notes === "string" ? rawDetails.notes : "";
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:grid sm:grid-cols-3 sm:items-center gap-2.5 sm:gap-2 rounded-lg bg-slate-900 text-white p-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "sm:hidden pb-2 border-b border-white/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-bold uppercase tracking-wider text-emerald-400",
							children: periodLabel || score?.matchStatus || "Match Score"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex sm:block items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
							children: teamA
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-bold tabular-nums shrink-0",
							children: scoreA
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden sm:block text-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-bold uppercase tracking-wider text-emerald-400",
							children: periodLabel || score?.matchStatus || "Match Score"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex sm:block items-center justify-between gap-3 sm:text-right border-t border-white/10 pt-2 sm:border-t-0 sm:pt-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm sm:text-xs font-semibold sm:font-normal text-white sm:text-slate-300 truncate",
							children: teamB
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-bold tabular-nums shrink-0",
							children: scoreB
						})]
					})
				]
			}), !isCompact && notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2",
				children: notes
			})]
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": `${sportType} Scoreboard Summary`,
		className: `bg-white border-slate-200 ${fullWidthMobile ? "border-y lg:border rounded-none lg:rounded-xl" : "border rounded-xl"} ${isCompact ? "p-3" : "px-3.5 py-4 sm:p-5"} ${className}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 mb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [
						sportType === "Cricket" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { className: "w-4 h-4 text-emerald-600 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4 text-slate-700 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
							className: "font-display text-sm font-bold text-slate-900 truncate",
							children: [sportType, " Scoreboard Summary"]
						}),
						stream.roundName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-slate-500 truncate hidden sm:inline",
							children: ["· ", stream.roundName]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [score?.lastUpdatedAt && !isCompact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono tabular-nums",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), new Date(score.lastUpdatedAt).toLocaleTimeString([], {
							hour: "2-digit",
							minute: "2-digit"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchStatusBadge, {
						stream,
						score,
						compact: isCompact
					})]
				})]
			}),
			sportType === "Cricket" ? renderCricketSummary() : sportType === "Kabaddi" ? renderKabaddiSummary() : sportType === "Football" ? renderFootballSummary() : sportType === "Volleyball" ? renderVolleyballSummary() : renderGenericSummary(),
			resultBanner
		]
	});
});
// src/components/scoreboard/CricketScorecardPanel.tsx
var CricketScorecardPanel = (0, import_react.memo)(function CricketScorecardPanel({ stream, score, players = [], lineupPlayers, compact = false, fullWidthMobile = false }) {
	const details = normalizeCricketDetails(score?.sportSpecificDetails || {});
	const teamAName = stream.teamAName || "Team A";
	const teamBName = stream.teamBName || "Team B";
	const card1 = deriveCricketInningsScorecard(details, 1, teamAName, teamBName);
	const card2 = deriveCricketInningsScorecard(details, 2, teamAName, teamBName);
	const chase = computeCricketChaseState(details, teamAName, teamBName);
	const hasSecondInningsData = details.innings === 2 || Boolean(details.innings2Started) || card2.balls > 0 || card2.runs > 0 || card2.wickets > 0 || card2.batting.length > 0;
	const [selectedInnings, setSelectedInnings] = (0, import_react.useState)(details.innings === 2 && hasSecondInningsData ? 2 : 1);
	const [showOversBreakdown, setShowOversBreakdown] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (details.innings === 2 && hasSecondInningsData) setSelectedInnings(2);
	}, [details.innings, hasSecondInningsData]);
	const activeCard = selectedInnings === 2 && hasSecondInningsData ? card2 : card1;
	const roster = (0, import_react.useMemo)(() => {
		const combinedDb = [...players];
		const pushIfDb = (arr, teamSide) => {
			if (!Array.isArray(arr)) return;
			for (const item of arr) if ("teamSide" in item) combinedDb.push({
				id: item.dbPlayerId || item.id,
				name: item.name,
				teamId: teamSide === "A" ? stream.teamAId : stream.teamBId,
				sportType: "Cricket",
				role: item.position || "",
				position: item.position || "",
				jerseyNumber: item.jerseyNumber ?? null,
				avatarUrl: "",
				createdAt: ""
			});
			else combinedDb.push({
				...item,
				teamId: item.teamId || (teamSide === "A" ? stream.teamAId : stream.teamBId) || null
			});
		};
		pushIfDb(lineupPlayers?.teamA, "A");
		pushIfDb(lineupPlayers?.teamB, "B");
		return mergeMatchRoster(stream, combinedDb);
	}, [
		stream,
		players,
		lineupPlayers
	]);
	const battingSideRoster = activeCard.battingTeam === "A" ? roster.teamA : roster.teamB;
	const bowlingSideRoster = activeCard.bowlingTeam === "A" ? roster.teamA : roster.teamB;
	const battedSet = new Set(activeCard.batting.map((b) => b.name.trim().toLowerCase()));
	const yetToBat = battingSideRoster.filter((p) => !battedSet.has(p.name.trim().toLowerCase()));
	const bowledSet = new Set(activeCard.bowling.map((bw) => bw.name.trim().toLowerCase()));
	const remainingBowlers = bowlingSideRoster.filter((p) => !bowledSet.has(p.name.trim().toLowerCase()));
	const currentBowlerLower = (details.bowler || "").trim().toLowerCase();
	const isCurrentInningsActive = details.innings === activeCard.innings && details.matchPhase !== "COMPLETED" && !(activeCard.innings === 1 && details.innings1Completed);
	const cardShellClass = fullWidthMobile ? "bg-white border-y sm:border border-slate-200 rounded-none sm:rounded-xl overflow-hidden" : "bg-white border border-slate-200 rounded-xl overflow-hidden";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3.5 sm:space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `${fullWidthMobile ? "rounded-none sm:rounded-lg border-y sm:border" : "rounded-lg border"} px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${chase.isInningsBreak ? "bg-orange-50 border-orange-200 text-orange-950" : chase.isMatchCompleted ? "bg-emerald-50 border-emerald-200 text-emerald-950" : "bg-slate-50 border-slate-200 text-slate-800"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "font-semibold",
					children: chase.chaseSummaryText
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3 font-mono tabular-nums text-[11px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["CRR: ", chase.crr] }),
						chase.rrr !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-orange-700 font-semibold",
							children: ["RRR: ", chase.rrr]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Overs: ", chase.configuredOvers] })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `flex flex-wrap items-center justify-between gap-2 ${fullWidthMobile ? "px-3 sm:px-0" : ""}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 gap-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSelectedInnings(1),
						className: `min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors text-center truncate ${selectedInnings === 1 ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`,
						children: [
							"1st · ",
							card1.battingTeamName,
							" (",
							card1.runs,
							"/",
							card1.wickets,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !hasSecondInningsData,
						onClick: () => setSelectedInnings(2),
						className: `min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-50 text-center truncate ${selectedInnings === 2 ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`,
						children: [
							"2nd · ",
							card2.battingTeamName,
							" ",
							hasSecondInningsData ? `(${card2.runs}/${card2.wickets})` : "(Yet to start)"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setShowOversBreakdown((v) => !v),
					className: "min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50",
					children: showOversBreakdown ? "Hide Over-by-Over" : `Over-by-Over (${activeCard.oversSummary.length})`
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: cardShellClass,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs font-bold text-slate-900 uppercase tracking-wide truncate",
							children: [activeCard.battingTeamName, " Batting"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs sm:text-sm font-mono font-bold tabular-nums text-slate-900 shrink-0",
							children: [
								activeCard.runs,
								"/",
								activeCard.wickets,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-slate-500 font-normal",
									children: [
										"(",
										activeCard.oversText,
										" ov · RR ",
										activeCard.runRate,
										")"
									]
								})
							]
						})]
					}),
					activeCard.batting.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-4 text-xs text-slate-500 text-center",
						children: "No batter deliveries recorded yet for this innings. Set batter names or record deliveries to populate the batting card."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-[13px] sm:text-xs text-left",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-slate-200 text-[11px] text-slate-500 uppercase bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 pl-3 pr-1.5 sm:px-3 font-semibold",
										children: "Batter"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "R"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "B"
									}),
									!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "4s"
									}),
									!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "6s"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 pl-1.5 pr-3 sm:px-3 text-right font-semibold whitespace-nowrap",
										children: "SR"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: activeCard.batting.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: b.onStrike ? "bg-orange-50/40" : "",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-2.5 pl-3 pr-1.5 sm:px-3 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "font-semibold text-slate-900 leading-snug",
												children: [b.name, b.onStrike && !b.isOut && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-orange-600 font-bold ml-0.5",
													children: "*"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] text-slate-500 leading-snug",
												children: b.dismissalText
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-1.5 sm:px-2 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap",
											children: b.runs
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-1.5 sm:px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap",
											children: b.balls
										}),
										!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-1.5 sm:px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap",
											children: b.fours
										}),
										!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-1.5 sm:px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap",
											children: b.sixes
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 pl-1.5 pr-3 sm:px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap",
											children: b.strikeRate
										})
									]
								}, b.name))
							})]
						})
					}),
					yetToBat.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3.5 py-2.5 bg-white border-t border-slate-100 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-slate-700 mr-2",
							children: activeCard.batting.length === 0 ? "Squad:" : "Yet to bat:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-600 leading-relaxed",
							children: yetToBat.map((p, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 mx-1.5",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium text-slate-800",
									children: [p.jerseyNumber != null ? `#${p.jerseyNumber} ` : "", p.name]
								}),
								p.position ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] text-slate-500",
									children: [
										" (",
										p.position,
										")"
									]
								}) : null
							] }, p.id || p.name))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3.5 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-slate-600",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-800",
									children: "Extras:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-bold text-slate-900",
									children: activeCard.extras.total
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-slate-500",
									children: [
										"(wd ",
										activeCard.extras.wides,
										", nb ",
										activeCard.extras.noBalls,
										", b ",
										activeCard.extras.byes,
										", lb ",
										activeCard.extras.legByes,
										activeCard.extras.penaltyRuns > 0 ? `, p ${activeCard.extras.penaltyRuns}` : "",
										")"
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "font-semibold text-slate-900 font-mono tabular-nums",
							children: [
								"Total: ",
								activeCard.runs,
								"/",
								activeCard.wickets,
								" (",
								activeCard.oversText,
								" ov)"
							]
						})]
					})
				]
			}),
			activeCard.fallOfWickets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `${fullWidthMobile ? "bg-white border-y sm:border border-slate-200 rounded-none sm:rounded-xl" : "bg-white border border-slate-200 rounded-xl"} p-3.5 space-y-2`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
					children: "Fall of Wickets"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2 text-xs",
					children: activeCard.fallOfWickets.map((fow) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "font-mono tabular-nums",
							children: fow.scoreText
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"(",
							fow.batterName,
							", ",
							fow.oversText,
							" ov)"
						] })]
					}, `${fow.wicketNumber}-${fow.batterName}`))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: cardShellClass,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-900 uppercase tracking-wide",
						children: [activeCard.bowlingTeamName, " Bowling"]
					}),
					activeCard.bowling.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-4 text-xs text-slate-500 text-center",
						children: "No bowler spells recorded yet for this innings."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-[13px] sm:text-xs text-left",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-slate-200 text-[11px] text-slate-500 uppercase bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 pl-3 pr-1.5 sm:px-3 font-semibold",
										children: "Bowler"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "O"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "M"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "R"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-1.5 sm:px-2 text-right font-semibold whitespace-nowrap",
										children: "W"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 pl-1.5 pr-3 sm:px-3 text-right font-semibold whitespace-nowrap",
										children: "Econ"
									}),
									!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "hidden sm:table-cell py-2 px-2 text-right font-semibold whitespace-nowrap",
										children: "0s"
									}),
									!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "hidden sm:table-cell py-2 px-2 text-right font-semibold whitespace-nowrap",
										children: "4s"
									}),
									!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "hidden sm:table-cell py-2 px-3 text-right font-semibold whitespace-nowrap",
										children: "6s"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: activeCard.bowling.map((bw) => {
									const isActiveBowler = isCurrentInningsActive && currentBowlerLower && bw.name.trim().toLowerCase() === currentBowlerLower;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: isActiveBowler ? "bg-sky-50/60" : "",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2.5 pl-3 pr-1.5 sm:px-3 font-semibold text-slate-900 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "leading-snug",
													children: [bw.name, isActiveBowler && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "ml-1 text-[10px] font-bold uppercase text-sky-700",
														children: "(Bowling)"
													})]
												}), !compact && (bw.dotBalls > 0 || bw.foursConceded > 0 || bw.sixesConceded > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "sm:hidden text-[10px] font-mono font-normal text-slate-500 mt-0.5",
													children: [
														"0s:",
														bw.dotBalls,
														" · 4s:",
														bw.foursConceded,
														" · 6s:",
														bw.sixesConceded
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-1.5 sm:px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap",
												children: bw.overs
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-1.5 sm:px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap",
												children: bw.maidens
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-1.5 sm:px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap",
												children: bw.runsConceded
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-1.5 sm:px-2 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap",
												children: bw.wickets
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 pl-1.5 pr-3 sm:px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap",
												children: bw.economy
											}),
											!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "hidden sm:table-cell py-2 px-2 text-right font-mono tabular-nums text-slate-500",
												children: bw.dotBalls
											}),
											!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "hidden sm:table-cell py-2 px-2 text-right font-mono tabular-nums text-slate-500",
												children: bw.foursConceded
											}),
											!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "hidden sm:table-cell py-2 px-3 text-right font-mono tabular-nums text-slate-500",
												children: bw.sixesConceded
											})
										]
									}, bw.name);
								})
							})]
						})
					}),
					remainingBowlers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-3.5 py-2.5 bg-slate-50/70 border-t border-slate-100 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-slate-700 mr-2",
							children: activeCard.bowling.length === 0 ? "Bowling squad:" : "Did not bowl:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-600 leading-relaxed",
							children: remainingBowlers.map((p, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 mx-1.5",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium text-slate-800",
									children: [p.jerseyNumber != null ? `#${p.jerseyNumber} ` : "", p.name]
								}),
								p.position ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] text-slate-500",
									children: [
										" (",
										p.position,
										")"
									]
								}) : null
							] }, p.id || p.name))
						})]
					})
				]
			}),
			showOversBreakdown && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `${fullWidthMobile ? "bg-white border-y sm:border border-slate-200 rounded-none sm:rounded-xl" : "bg-white border border-slate-200 rounded-xl"} p-3.5 space-y-2.5`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
					children: "Over-by-Over Breakdown"
				}), activeCard.oversSummary.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: "No completed or active overs yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: activeCard.oversSummary.map((ov) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-semibold text-slate-800",
								children: [
									"Over ",
									ov.overNumber,
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-normal text-slate-500",
										children: [
											"(",
											ov.bowler,
											")"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap items-center gap-1 font-mono tabular-nums",
								children: ov.balls.map((b, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex items-center justify-center min-w-[24px] h-6 px-1 rounded text-[11px] font-bold ${b.includes("W") && !b.startsWith("Wd") ? "bg-red-600 text-white" : b === "4" || b === "6" ? "bg-emerald-600 text-white" : "bg-white border border-slate-200 text-slate-800"}`,
									children: b
								}, `${ov.overNumber}-${idx}`))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-mono font-bold tabular-nums text-slate-900",
								children: [
									ov.runsInOver,
									" runs · ",
									ov.cumulativeScore
								]
							})
						]
					}, ov.overNumber))
				})]
			})
		]
	});
});
// src/components/broadcast/BroadcastScoreboard.tsx
function useScoreChangePulse(primaryA, primaryB) {
	const prevRef = (0, import_react.useRef)({
		a: primaryA,
		b: primaryB
	});
	const [pulseA, setPulseA] = (0, import_react.useState)(false);
	const [pulseB, setPulseB] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		let tA;
		let tB;
		if (prevRef.current.a !== primaryA) {
			prevRef.current.a = primaryA;
			setPulseA(true);
			tA = window.setTimeout(() => setPulseA(false), 480);
		}
		if (prevRef.current.b !== primaryB) {
			prevRef.current.b = primaryB;
			setPulseB(true);
			tB = window.setTimeout(() => setPulseB(false), 480);
		}
		return () => {
			if (tA) window.clearTimeout(tA);
			if (tB) window.clearTimeout(tB);
		};
	}, [primaryA, primaryB]);
	return {
		pulseA,
		pulseB
	};
}
function useAutoPortraitDetect(explicitMode) {
	const [autoPortrait, setAutoPortrait] = (0, import_react.useState)(() => typeof window !== "undefined" ? window.innerWidth < 768 && window.innerHeight > window.innerWidth : false);
	(0, import_react.useEffect)(() => {
		if (explicitMode !== "auto" || typeof window === "undefined") return;
		const sync = () => {
			setAutoPortrait(window.innerWidth < 768 && window.innerHeight > window.innerWidth);
		};
		sync();
		window.addEventListener("resize", sync);
		window.addEventListener("orientationchange", sync);
		return () => {
			window.removeEventListener("resize", sync);
			window.removeEventListener("orientationchange", sync);
		};
	}, [explicitMode]);
	if (explicitMode === "portrait") return true;
	if (explicitMode === "landscape") return false;
	return autoPortrait;
}
var BroadcastScoreboard = (0, import_react.memo)(function BroadcastScoreboard({ broadcast, compact = false, layoutMode = "auto", hideSubStrip = false, className = "", activeEventItem = null, isEventExiting = false, eventPhase, overlayConfig }) {
	const cfg = normalizeOverlayConfig(overlayConfig || broadcast.raw?.overlayConfig);
	const envLogo = useEnvBrandLogo();
	const logoUrl = resolveBrandLogoUrl(cfg, envLogo);
	const [logoFailed, setLogoFailed] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setLogoFailed(false);
	}, [logoUrl]);
	const isPortrait = useAutoPortraitDetect(layoutMode);
	const { pulseA, pulseB } = useScoreChangePulse(broadcast.teamA.primaryText, broadcast.teamB.primaryText);
	const takeoverEnabled = shouldShowScoreboardTakeover(cfg);
	const resolvedEventPhase = eventPhase ?? (activeEventItem ? isEventExiting ? "event_exit" : "event_active" : "idle");
	const isScoreboardHiddenBelow = takeoverEnabled && (resolvedEventPhase === "scoreboard_exit" || resolvedEventPhase === "event_active" || resolvedEventPhase === "event_exit");
	const scoreboardSlideStyle = {
		transform: isScoreboardHiddenBelow ? "translate3d(0, 110%, 0)" : "translate3d(0, 0%, 0)",
		opacity: isScoreboardHiddenBelow ? 0 : 1,
		transition: resolvedEventPhase === "scoreboard_exit" ? "transform 280ms cubic-bezier(0.4, 0, 1, 1), opacity 210ms ease-in" : resolvedEventPhase === "scoreboard_enter" ? "transform 300ms cubic-bezier(0.16, 1, 0.3, 1), opacity 230ms ease-out" : "transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 210ms ease-out",
		willChange: "transform, opacity"
	};
	if (compact) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": `${broadcast.sport} Live Scoreboard`,
		"data-scoreboard-layout": isPortrait ? "portrait" : "landscape",
		className: `relative w-full rounded-none overflow-hidden text-white ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: scoreboardSlideStyle,
			className: "relative w-full bg-[#0A1120]/95 backdrop-blur-md border-y border-slate-700/85 shadow-2xl overflow-hidden",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 px-2.5 py-0.5 bg-slate-950/95 border-b border-slate-800/90",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 min-w-0",
					children: [
						cfg.showBrandLogo && logoUrl && !logoFailed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: logoUrl,
							alt: "Broadcast Logo",
							referrerPolicy: "no-referrer",
							onError: () => setLogoFailed(true),
							style: {
								height: "14px",
								opacity: cfg.brandLogoOpacity
							},
							className: "w-auto object-contain shrink-0"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center gap-1 rounded px-1.5 py-[1px] bg-[#EA580C]/20 border border-[#EA580C]/45 shrink-0",
							children: [broadcast.centerMeta.isLive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-[9px] font-extrabold uppercase tracking-wider text-orange-300",
								children: broadcast.centerMeta.statusLabel
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold text-slate-300 truncate",
							children: broadcast.centerMeta.periodLabel || broadcast.sport
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: broadcast.centerMeta.timerOrClock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono text-[11px] font-bold tabular-nums text-white",
						children: broadcast.centerMeta.timerOrClock
					}) : broadcast.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[9px] font-display font-bold uppercase tracking-wider text-slate-400 truncate max-w-[120px]",
						children: broadcast.tournamentName
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "divide-y divide-white/10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-gradient-to-r from-[#0B3B8C] via-[#102E6B] to-[#0E1F47] px-2.5 py-1 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: broadcast.teamA.name,
							logoUrl: broadcast.teamA.logoUrl,
							size: "sm"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-xs font-bold tracking-tight text-white truncate",
								children: broadcast.teamA.name
							}), broadcast.teamA.badgeText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "inline-flex px-1 py-[1px] rounded bg-white/15 text-[8px] font-bold uppercase tracking-wider text-amber-300 shrink-0",
								children: broadcast.teamA.badgeText
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline gap-1.5 shrink-0",
						children: [broadcast.teamA.secondaryText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-[10px] text-blue-200/90 tabular-nums",
							children: broadcast.teamA.secondaryText
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `font-display text-base font-extrabold text-white tabular-nums leading-none ${pulseA ? "ml-score-pulse" : ""}`,
							children: broadcast.teamA.primaryText
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-gradient-to-r from-[#991B1B] via-[#7A1822] to-[#3B1221] px-2.5 py-1 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: broadcast.teamB.name,
							logoUrl: broadcast.teamB.logoUrl,
							size: "sm"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-xs font-bold tracking-tight text-white truncate",
								children: broadcast.teamB.name
							}), broadcast.teamB.badgeText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "inline-flex px-1 py-[1px] rounded bg-white/15 text-[8px] font-bold uppercase tracking-wider text-amber-300 shrink-0",
								children: broadcast.teamB.badgeText
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline gap-1.5 shrink-0",
						children: [broadcast.teamB.secondaryText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-[10px] text-red-100/90 tabular-nums",
							children: broadcast.teamB.secondaryText
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `font-display text-base font-extrabold text-white tabular-nums leading-none ${pulseB ? "ml-score-pulse" : ""}`,
							children: broadcast.teamB.primaryText
						})]
					})]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardEventTakeoverOverlay, {
			activeItem: activeEventItem,
			isExiting: isEventExiting,
			phase: resolvedEventPhase,
			overlayConfig: cfg,
			compact: true,
			isPortrait
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": `${broadcast.sport} Live Scoreboard`,
		"data-scoreboard-layout": isPortrait ? "portrait" : "landscape",
		className: `relative w-full rounded-none lg:rounded-xl overflow-hidden text-white ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: scoreboardSlideStyle,
			className: "relative w-full bg-[#0A1120] border-y lg:border border-slate-700/85 rounded-none lg:rounded-xl shadow-2xl overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2.5 px-3.5 py-2 bg-slate-950 border-b border-slate-800/90",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [
							cfg.showBrandLogo && logoUrl && !logoFailed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: logoUrl,
								alt: "Broadcast Logo",
								referrerPolicy: "no-referrer",
								onError: () => setLogoFailed(true),
								style: {
									height: `${Math.max(18, Math.min(26, Math.round(cfg.brandLogoSize * .3)))}px`,
									opacity: cfg.brandLogoOpacity
								},
								className: "w-auto object-contain shrink-0"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5 rounded px-2 py-0.5 bg-[#EA580C]/20 border border-[#EA580C]/45 shrink-0",
								children: [broadcast.centerMeta.isLive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-[10px] font-extrabold uppercase tracking-wider text-orange-300",
									children: broadcast.centerMeta.statusLabel
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-300 truncate",
								children: broadcast.centerMeta.periodLabel || broadcast.sport
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2 shrink-0",
						children: broadcast.centerMeta.timerOrClock ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-sm font-bold tabular-nums text-white",
							children: broadcast.centerMeta.timerOrClock
						}) : broadcast.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-display font-bold uppercase tracking-wider text-slate-400 truncate max-w-[180px]",
							children: broadcast.tournamentName
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "divide-y divide-white/10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-gradient-to-r from-[#0B3B8C] via-[#102E6B] to-[#0E1F47] px-3.5 py-3 flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: broadcast.teamA.name,
								logoUrl: broadcast.teamA.logoUrl,
								size: "md"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-display text-[15px] font-bold tracking-tight text-white truncate",
										children: broadcast.teamA.name
									}), broadcast.teamA.badgeText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "inline-flex px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0",
										children: broadcast.teamA.badgeText
									})]
								}), broadcast.teamA.playerLine && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-blue-100/95 truncate mt-0.5",
									children: broadcast.teamA.playerLine
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `block font-display text-2xl font-extrabold text-white tabular-nums leading-none ${pulseA ? "ml-score-pulse" : ""}`,
								children: broadcast.teamA.primaryText
							}), broadcast.teamA.secondaryText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-xs text-blue-200/95 tabular-nums mt-1",
								children: broadcast.teamA.secondaryText
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-gradient-to-r from-[#991B1B] via-[#7A1822] to-[#3B1221] px-3.5 py-3 flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: broadcast.teamB.name,
								logoUrl: broadcast.teamB.logoUrl,
								size: "md"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-display text-[15px] font-bold tracking-tight text-white truncate",
										children: broadcast.teamB.name
									}), broadcast.teamB.badgeText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "inline-flex px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0",
										children: broadcast.teamB.badgeText
									})]
								}), broadcast.teamB.playerLine && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-red-100/95 truncate mt-0.5",
									children: broadcast.teamB.playerLine
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `block font-display text-2xl font-extrabold text-white tabular-nums leading-none ${pulseB ? "ml-score-pulse" : ""}`,
								children: broadcast.teamB.primaryText
							}), broadcast.teamB.secondaryText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-xs text-red-100/95 tabular-nums mt-1",
								children: broadcast.teamB.secondaryText
							})]
						})]
					})]
				}),
				!hideSubStrip && broadcast.subStripItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2 bg-slate-950/90 border-t border-slate-800/90 text-xs",
					children: broadcast.subStripItems.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-slate-400 font-semibold uppercase text-[10px]",
							children: [item.label, ":"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `font-mono font-bold tabular-nums ${item.accent === "red" ? "text-red-300" : item.accent === "emerald" ? "text-emerald-300" : item.accent === "orange" ? "text-orange-300" : item.accent === "blue" ? "text-sky-300" : "text-white"}`,
							children: item.value
						})]
					}, `${item.label}-${idx}`))
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardEventTakeoverOverlay, {
			activeItem: activeEventItem,
			isExiting: isEventExiting,
			phase: resolvedEventPhase,
			overlayConfig: cfg,
			compact: false,
			isPortrait
		})]
	});
});
// src/utils/commentaryFeed.ts
function normalizeCommentaryCategory(value) {
	const upper = String(value || "").trim().toUpperCase();
	if (upper === "HIGHLIGHT" || upper === "HIGHLIGHTS") return "HIGHLIGHT";
	if (upper === "UPDATE" || upper === "UPDATES" || upper === "MATCH_UPDATE") return "UPDATE";
	return "COMMENTARY";
}
function formatCommentaryCategoryLabel(category) {
	switch (category) {
		case "HIGHLIGHT": return "Highlight";
		case "UPDATE": return "Match Update";
		default: return "Commentary";
	}
}
function formatCommentaryTime(isoOrDate) {
	if (!isoOrDate) return "--:--";
	const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
	if (Number.isNaN(date.getTime())) return "--:--";
	return date.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	});
}
function formatCommentaryScoreSnapshot(scoreObj) {
	if (!scoreObj || typeof scoreObj !== "object") return "";
	const sport = String(scoreObj.sportType || "").trim();
	const details = scoreObj.sportSpecificDetails;
	if (sport === "Cricket" && details && typeof details === "object") {
		const battingTeam = details.battingTeam === "B" ? "B" : "A";
		if (typeof details.teamARuns === "number" || typeof details.teamBRuns === "number") {
			const runs = battingTeam === "B" ? Number(details.teamBRuns ?? 0) : Number(details.teamARuns ?? 0);
			const wickets = battingTeam === "B" ? Number(details.teamBWickets ?? 0) : Number(details.teamAWickets ?? 0);
			const balls = battingTeam === "B" ? Number(details.teamBBalls ?? 0) : Number(details.teamABalls ?? 0);
			return `${runs}/${wickets}${balls > 0 ? ` (${Math.floor(balls / 6)}.${balls % 6} ov)` : ""}`;
		}
		const inningsIdx = details.currentInnings === 2 || details.innings === 2 ? 2 : 1;
		const inningsList = Array.isArray(details.innings) ? details.innings : [];
		const activeInnings = inningsList.find((inn) => inn?.inningsNumber === inningsIdx) || inningsList[inningsList.length - 1];
		if (activeInnings) return `${Number(activeInnings.runs) || 0}/${Number(activeInnings.wickets) || 0}${activeInnings.overs ? ` (${activeInnings.overs} ov)` : ""}`;
	}
	const a = Number(scoreObj.teamAScore ?? 0);
	const b = Number(scoreObj.teamBScore ?? 0);
	if (!Number.isFinite(a) || !Number.isFinite(b)) return "";
	return `${a} - ${b}`;
}
function extractCommentaryFeedEntries(history = [], filter = "ALL") {
	if (!Array.isArray(history) || history.length === 0) return [];
	const sorted = [...history].filter((item) => item && item.entryType === "COMMENTARY" && !item.reverted).sort((a, b) => {
		const ta = new Date(a.createdAt || 0).getTime();
		return new Date(b.createdAt || 0).getTime() - ta;
	});
	const entries = [];
	for (const item of sorted) {
		const category = normalizeCommentaryCategory(typeof item.details?.commentaryCategory === "string" && item.details.commentaryCategory || item.eventType || "COMMENTARY");
		if (filter !== "ALL" && category !== filter) continue;
		const text = String(item.action || "").trim();
		if (!text) continue;
		const authorFromObj = item.updatedBy && typeof item.updatedBy === "object" ? item.updatedBy.name : void 0;
		const authorFromDetails = typeof item.details?.authorName === "string" ? item.details.authorName : void 0;
		const authorName = (authorFromObj || authorFromDetails || "Broadcaster").trim();
		const scoreSnapshot = (typeof item.details?.scoreSnapshotText === "string" ? item.details.scoreSnapshotText : "") || formatCommentaryScoreSnapshot(item.updatedScore);
		entries.push({
			id: item._id,
			category,
			categoryLabel: formatCommentaryCategoryLabel(category),
			text,
			authorName,
			createdAt: item.createdAt,
			formattedTime: formatCommentaryTime(item.createdAt),
			scoreSnapshot
		});
	}
	return entries;
}
// src/components/scoreboard/kabaddi/KabaddiWinnerScreen.tsx
function formatDuration(startIso, endIso) {
	if (!startIso || !endIso) return "";
	const diffMs = Math.max(0, new Date(endIso).getTime() - new Date(startIso).getTime());
	const mins = Math.floor(diffMs / 6e4);
	const secs = Math.floor(diffMs % 6e4 / 1e3);
	return `${mins}m ${String(secs).padStart(2, "0")}s`;
}
function pickLeader(playersA, playersB, teamAName, teamBName, metric) {
	const sorted = [...playersA.map((p) => ({
		...p,
		teamName: teamAName
	})), ...playersB.map((p) => ({
		...p,
		teamName: teamBName
	}))].sort((a, b) => (b.stats[metric] || 0) - (a.stats[metric] || 0));
	return sorted[0] && sorted[0].stats[metric] > 0 ? sorted[0] : null;
}
function KabaddiWinnerScreen({ open = true, onClose, onReopenMatch, stream, score, details, inline = false }) {
	if (!inline && !open) return null;
	const teamAName = stream.teamAName || "Team A";
	const teamBName = stream.teamBName || "Team B";
	const scoreA = score?.teamAScore ?? 0;
	const scoreB = score?.teamBScore ?? 0;
	const isTie = score?.resultStatus === "TIE" || score?.resultStatus === "DRAW";
	const isForfeit = Boolean(details.forfeitTeam);
	const winnerSide = score?.winnerTeamId && stream.teamAId && score.winnerTeamId === stream.teamAId ? "A" : score?.winnerTeamId && stream.teamBId && score.winnerTeamId === stream.teamBId ? "B" : details.forfeitTeam === "A" ? "B" : details.forfeitTeam === "B" ? "A" : details.goldenRaidWinner ? details.goldenRaidWinner : scoreA > scoreB ? "A" : scoreB > scoreA ? "B" : "";
	const winnerName = score?.winnerTeamName || (winnerSide === "A" ? teamAName : winnerSide === "B" ? teamBName : "");
	const winnerLogo = winnerSide === "A" ? stream.teamALogo : winnerSide === "B" ? stream.teamBLogo : "";
	const duration = formatDuration(details.clock.matchStartedAtIso, details.clock.matchEndedAtIso);
	const topRaider = pickLeader(details.courtPlayersA, details.courtPlayersB, teamAName, teamBName, "raidPoints");
	const topDefender = pickLeader(details.courtPlayersA, details.courtPlayersB, teamAName, teamBName, "tacklePoints");
	const cardBody = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-slate-950 text-white border border-amber-500/40 rounded-2xl overflow-hidden shadow-2xl w-full max-w-2xl",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-5 py-4 bg-gradient-to-r from-amber-600/25 via-orange-600/20 to-amber-600/25 border-b border-amber-500/30 flex items-center justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2.5 min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-5 h-5 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] font-bold uppercase tracking-wider text-amber-300 truncate",
						children: [stream.tournamentName ? `${stream.tournamentName}` : "MaidanLive Kabaddi Final Result", stream.roundName ? ` · ${stream.roundName}` : ""]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-display text-lg font-extrabold text-white truncate",
						children: isTie ? "Match Tied" : isForfeit ? "Match Decided by Forfeit" : "Official Match Winner"
					})]
				})]
			}), onClose && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onClose,
				"aria-label": "Close Winner Screen",
				className: "min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-white",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-5 sm:p-6 space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center text-center space-y-2",
					children: [!isTie && winnerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: winnerName,
							logoUrl: winnerLogo,
							size: "lg"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-2xl sm:text-3xl font-black text-amber-300",
							children: winnerName
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-emerald-300",
						children: score?.resultDescription || (isTie ? `Scores tied ${scoreA} – ${scoreB}` : `${winnerName} won ${score?.winningMargin ? `by ${score.winningMargin}` : ""}`)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-3 items-center gap-3 p-4 rounded-xl bg-slate-900 border border-slate-800",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: teamAName,
								logoUrl: stream.teamALogo,
								size: "sm"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-sm truncate",
								children: teamAName
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center font-mono tabular-nums",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-2xl sm:text-3xl font-black",
								children: [
									scoreA,
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-600",
										children: "–"
									}),
									" ",
									scoreB
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] uppercase tracking-wider text-slate-400",
								children: details.isTieBreaker ? `Tie-Breaker ${details.tieBreakerScoreA}-${details.tieBreakerScoreB}` : "Final Score"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-sm truncate text-right",
								children: teamBName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: teamBName,
								logoUrl: stream.teamBLogo,
								size: "sm"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "inline-flex items-center gap-1.5 text-slate-400 font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5 text-sky-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Match Duration" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono font-bold text-white text-sm",
								children: duration || `${details.rules.halfDurationMinutes * details.rules.halvesCount} mins regulation`
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "inline-flex items-center gap-1.5 text-slate-400 font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Top Raider" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-bold text-white text-sm truncate",
								children: topRaider ? `${topRaider.name} (${topRaider.stats.raidPoints} pts)` : "Match Totals Logged"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "inline-flex items-center gap-1.5 text-slate-400 font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Top Defender" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-bold text-white text-sm truncate",
								children: topDefender ? `${topDefender.name} (${topDefender.stats.tacklePoints} pts)` : "Match Totals Logged"
							})]
						})
					]
				}),
				(onClose || onReopenMatch) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap justify-end gap-2",
					children: [onReopenMatch && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void onReopenMatch(),
						className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-xs uppercase tracking-wider",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OPEN MATCH AGAIN" })]
					}), onClose && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[42px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-600 text-white font-bold text-xs uppercase tracking-wider",
						children: "Return to Scoreboard"
					})]
				})
			]
		})]
	});
	if (inline) return cardBody;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Kabaddi Official Winner Screen",
		className: "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto",
		children: cardBody
	});
}
export { BroadcastScoreboard as a, useLiveStream as c, normalizeCommentaryCategory as i, extractCommentaryFeedEntries as n, CricketScorecardPanel as o, formatCommentaryCategoryLabel as r, ScoreboardSummary as s, KabaddiWinnerScreen as t };
