import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Di as Bell, Oi as BellRing, bn as Lock, st as ShieldAlert, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { F as ImagePlaceholder, I as MatchStatusBadge, Vt as TeamAvatar, X as formatDistanceKm } from "./index-DPk2Ckn0.js";
import { t as ShareButton } from "./ShareButton-Bz8DaFLJ.js";
import { t as MatchPredictionCard } from "./MatchPredictionCard-CoUgnaEc.js";
import { c as formatCricketOvers, g as normalizeCricketDetails, i as computeCricketChaseState, u as getCricketCreaseSummary } from "./cricketScoring-C4pU0HTA.js";
import { i as buildMatchUrl } from "./shareUrl-DbZ8Pzn8.js";
import { f as useSpoilerFreeMode, u as useMatchReminders } from "./imageOptimize-CM4IdrI7.js";
import { r as resolveStreamThumbnailUrl } from "./youtube-9rLgtghM.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
// src/components/streaming/StreamCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var StreamCard = (0, import_react.memo)(function StreamCard({ stream, to, onSelect, useReplayThumbnail = false, showShare = true, distanceKm = null }) {
	const [scorePulseKey, setScorePulseKey] = (0, import_react.useState)(0);
	const [revealedSpoiler, setRevealedSpoiler] = (0, import_react.useState)(false);
	const prevScoreSigRef = (0, import_react.useRef)("");
	const { spoilerFree } = useSpoilerFreeMode();
	const { isReminded, toggleReminder } = useMatchReminders();
	const { isDarkArena } = useCustomerTheme();
	const isReplay = useReplayThumbnail || Boolean(stream.replayPublished && stream.status === "ENDED");
	const spoilerProtected = spoilerFree && !revealedSpoiler && (isReplay || stream.status === "ENDED");
	const isUpcoming = stream.status === "UPCOMING";
	const reminded = isReminded(stream.id);
	const thumbUrl = resolveStreamThumbnailUrl(stream, Boolean(useReplayThumbnail || isReplay));
	const isLocked = Boolean(stream.playbackLocked);
	const hasTeams = Boolean(stream.teamAName || stream.teamBName);
	const displayTitle = stream.matchTitle || (stream.teamAName && stream.teamBName ? `${stream.teamAName} vs ${stream.teamBName}` : stream.teamAName || stream.teamBName || "Live Sports Broadcast");
	const metaParts = [
		stream.gameName || null,
		stream.tournamentName || null,
		stream.location || null
	].filter(Boolean);
	const score = stream.score;
	const isCricket = score?.sportType === "Cricket";
	const cricketDetails = isCricket ? score?.sportSpecificDetails : null;
	const cricketCrease = isCricket && cricketDetails ? getCricketCreaseSummary(cricketDetails, stream.teamAName || "Team A", stream.teamBName || "Team B") : null;
	const hasCricketCrease = Boolean(cricketCrease && (cricketCrease.batsman1 || cricketCrease.batsman2 || cricketCrease.bowler));
	const teamAScoreText = isCricket && cricketDetails ? `${cricketDetails.teamARuns ?? score?.teamAScore ?? 0}/${cricketDetails.teamAWickets ?? 0}` : String(score?.teamAScore ?? 0);
	const teamBScoreText = isCricket && cricketDetails ? `${cricketDetails.teamBRuns ?? score?.teamBScore ?? 0}/${cricketDetails.teamBWickets ?? 0}` : String(score?.teamBScore ?? 0);
	const teamASec = isCricket && cricketDetails ? `${formatCricketOvers(cricketDetails.teamABalls ?? 0)} ov` : void 0;
	const teamBSec = isCricket && cricketDetails ? `${formatCricketOvers(cricketDetails.teamBBalls ?? 0)} ov` : void 0;
	const scoreSig = score ? `${teamAScoreText}|${teamBScoreText}` : "";
	(0, import_react.useEffect)(() => {
		if (!scoreSig) return;
		if (prevScoreSigRef.current && prevScoreSigRef.current !== scoreSig) setScorePulseKey((k) => k + 1);
		prevScoreSigRef.current = scoreSig;
	}, [scoreSig]);
	const canonicalUrl = buildMatchUrl(stream.id, useReplayThumbnail);
	const hasResult = Boolean(score?.resultStatus && score.resultStatus !== "NOT_DECLARED");
	const shareCardPayload = isReplay ? {
		type: "REPLAY",
		title: displayTitle,
		sport: stream.gameName || "Sports",
		tournamentName: stream.tournamentName || void 0,
		resultText: hasResult ? score?.resultDescription || score?.winnerTeamName : void 0,
		winnerName: score?.winnerTeamName || void 0,
		teamAName: stream.teamAName || "Team A",
		teamBName: stream.teamBName || "Team B",
		teamAScore: teamAScoreText,
		teamBScore: teamBScoreText,
		teamASecondary: teamASec,
		teamBSecondary: teamBSec,
		teamALogo: stream.teamALogo,
		teamBLogo: stream.teamBLogo,
		shareUrl: canonicalUrl
	} : hasResult ? {
		type: "MATCH_RESULT",
		title: displayTitle,
		sport: stream.gameName || "Sports",
		tournamentName: stream.tournamentName || void 0,
		resultText: score?.resultDescription || score?.winnerTeamName || "Match Completed",
		winnerName: score?.winnerTeamName || void 0,
		mvpName: score?.mvpPlayerName || void 0,
		teamAName: stream.teamAName || "Team A",
		teamBName: stream.teamBName || "Team B",
		teamAScore: teamAScoreText,
		teamBScore: teamBScoreText,
		teamASecondary: teamASec,
		teamBSecondary: teamBSec,
		teamALogo: stream.teamALogo,
		teamBLogo: stream.teamBLogo,
		shareUrl: canonicalUrl
	} : stream.status === "UPCOMING" && (!score || score.teamAScore === 0 && score.teamBScore === 0) ? {
		type: "UPCOMING_MATCH",
		title: displayTitle,
		sport: stream.gameName || "Sports",
		tournamentName: stream.tournamentName || void 0,
		scheduledText: stream.matchDate ? new Date(stream.matchDate).toLocaleString() : "Upcoming Fixture",
		venueName: stream.location || void 0,
		teamAName: stream.teamAName || "Team A",
		teamBName: stream.teamBName || "Team B",
		teamALogo: stream.teamALogo,
		teamBLogo: stream.teamBLogo,
		shareUrl: canonicalUrl
	} : {
		type: "LIVE_SCORE",
		title: displayTitle,
		sport: stream.gameName || "Sports",
		tournamentName: stream.tournamentName || void 0,
		statusLabel: score?.matchStatus || stream.status || "LIVE",
		teamAName: stream.teamAName || "Team A",
		teamBName: stream.teamBName || "Team B",
		teamAScore: teamAScoreText,
		teamBScore: teamBScoreText,
		teamASecondary: teamASec,
		teamBSecondary: teamBSec,
		teamALogo: stream.teamALogo,
		teamBLogo: stream.teamBLogo,
		venueName: stream.location || void 0,
		shareUrl: canonicalUrl
	};
	let matchContextPill = null;
	if (!spoilerProtected && !hasResult && score) {
		if (isCricket && cricketDetails) {
			const chase = computeCricketChaseState(normalizeCricketDetails(cricketDetails), stream.teamAName || "Team A", stream.teamBName || "Team B");
			if (chase.target > 0 && !chase.isMatchCompleted) matchContextPill = `${chase.chaseSummaryText}${chase.rrr !== null ? ` · RRR ${chase.rrr}` : ""}`;
			else if (chase.isInningsBreak) matchContextPill = `Innings Break · Target ${chase.target}`;
			else if (stream.status === "LIVE") matchContextPill = `CRR ${chase.crr} · ${cricketDetails.battingTeam === "B" ? stream.teamBName || "Team B" : stream.teamAName || "Team A"} batting`;
		} else if (score.sportType === "Kabaddi" && score.sportSpecificDetails) {
			const kd = score.sportSpecificDetails;
			const halfLabel = kd.clock?.halfLabel || kd.half || "";
			const raiderSide = kd.activeRaidingTeam === "A" ? stream.teamAName : kd.activeRaidingTeam === "B" ? stream.teamBName : "";
			matchContextPill = [halfLabel, raiderSide ? `Raid: ${raiderSide}` : ""].filter(Boolean).join(" · ") || null;
		} else if (score.sportType === "Football" && score.sportSpecificDetails) {
			const fd = score.sportSpecificDetails;
			const mins = String(fd.timerMinutes ?? 0).padStart(2, "0");
			const secs = String(fd.timerSeconds ?? 0).padStart(2, "0");
			matchContextPill = [fd.half || "Live", `${mins}:${secs}`].filter(Boolean).join(" · ");
		} else if (score.sportType === "Volleyball" && score.sportSpecificDetails) {
			const vd = score.sportSpecificDetails;
			matchContextPill = `Sets ${vd.teamASetsWon ?? 0}-${vd.teamBSetsWon ?? 0} · Set ${vd.currentSet ?? 1}/${vd.bestOfSets ?? 3}`;
		} else if (score.matchStatus && score.matchStatus !== "Live") matchContextPill = score.matchStatus;
	}
	const showWatchingPill = typeof stream.activeViewers === "number" && stream.viewerCountVisibility === "public";
	const statusBorderClass = stream.status === "LIVE" ? "border-l-4 border-l-red-500" : stream.status === "UPCOMING" ? "border-l-4 border-l-amber-400" : "";
	const showPredictionCard = !useReplayThumbnail && stream.status !== "ENDED" && Boolean(stream.teamAName && stream.teamBName) && !spoilerProtected;
	const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "group flex flex-col flex-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative aspect-video bg-[#111827] overflow-hidden",
			children: [
				isLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#111827] text-slate-300",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "h-10 w-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4.5 h-4.5 text-[#EA580C]" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold text-slate-300",
						children: "Sign in as Player to watch"
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
					src: thumbUrl,
					alt: displayTitle,
					variant: "video",
					className: "w-full h-full",
					imgClassName: "w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute top-3 left-3 flex items-center gap-2",
					children: [useReplayThumbnail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "inline-flex items-center px-2.5 py-0.5 rounded bg-slate-900/90 text-slate-100 text-[11px] font-bold uppercase tracking-wider border border-white/15",
						children: "REPLAY"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchStatusBadge, {
						stream,
						score,
						dark: true,
						compact: true
					}), (stream.activeStreamingProvider || stream.streamingProvider) === "mediamtx" && stream.status === "LIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "inline-flex items-center px-2 py-0.5 rounded bg-slate-950/90 text-orange-300 text-[10px] font-bold uppercase tracking-wider",
						children: "DIRECT"
					})]
				}),
				showWatchingPill && !showShare && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute top-3 right-3 px-2 py-0.5 rounded-md bg-slate-950/85 text-white font-mono text-[11px] font-semibold tabular-nums",
					children: [stream.activeViewers, " watching"]
				}),
				score && !spoilerProtected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-mono tabular-nums ${scorePulseKey > 0 ? "ml-score-pulse" : ""}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-semibold truncate",
						children: [
							stream.teamAName || "Team A",
							":",
							" ",
							isCricket && cricketDetails ? `${cricketDetails.teamARuns ?? score.teamAScore}/${cricketDetails.teamAWickets ?? 0} (${formatCricketOvers(cricketDetails.teamABalls ?? 0)})` : score.teamAScore
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-semibold truncate ml-2",
						children: [
							stream.teamBName || "Team B",
							":",
							" ",
							isCricket && cricketDetails ? `${cricketDetails.teamBRuns ?? score.teamBScore}/${cricketDetails.teamBWickets ?? 0} (${formatCricketOvers(cricketDetails.teamBBalls ?? 0)})` : score.teamBScore
						]
					})]
				}, scorePulseKey),
				spoilerProtected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "absolute bottom-3 left-3 right-3 flex items-center justify-between text-white/90 text-[11px] font-semibold",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Spoiler-Free · Score hidden" })]
					})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				(metaParts.length > 0 || distanceKm !== null) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-1.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
					children: [metaParts.map((part, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-2",
						children: [idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: part })]
					}, idx)), distanceKm !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: `px-1.5 py-0.5 rounded border text-[10px] font-bold font-mono tabular-nums shrink-0 ${isDarkArena ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-700"}`,
						children: [formatDistanceKm(distanceKm), " away"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: `text-[15px] sm:text-base font-semibold leading-snug line-clamp-2 group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-slate-900"}`,
					children: displayTitle
				}),
				spoilerProtected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `mt-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${isDarkArena ? "bg-white/5 border-white/10 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Result & final score masked" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold text-[#FF6B00]",
						children: "Tap Reveal"
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [score?.resultStatus && score.resultStatus !== "NOT_DECLARED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `mt-2 inline-flex items-center gap-1.5 text-xs font-semibold ${isDarkArena ? "text-amber-300" : "text-amber-800"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: `w-3.5 h-3.5 shrink-0 ${isDarkArena ? "text-amber-400" : "text-amber-600"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: score.resultDescription || score.winnerTeamName
					})]
				}), matchContextPill && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `mt-2 px-2.5 py-1 rounded-md border text-[11px] font-semibold truncate ${isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF9B54]" : "bg-orange-50/90 border-orange-200/80 text-[#C2410C]"}`,
					children: matchContextPill
				})] }),
				!spoilerProtected && hasCricketCrease && cricketCrease && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `mt-2.5 rounded-lg border px-2.5 py-1.5 text-[11px] space-y-1 ${isDarkArena ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200/80"}`,
					children: [(cricketCrease.batsman1 || cricketCrease.batsman2) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex flex-wrap items-center gap-x-2.5 gap-y-0.5 ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-[10px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: "Bat"
							}),
							cricketCrease.batsman1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `font-mono tabular-nums font-semibold ${isDarkArena ? "text-white" : "text-slate-900"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-sans text-[#FF6B00]",
										children: [cricketCrease.batsman1.name, "*"]
									}),
									" ",
									cricketCrease.batsman1.runs,
									" (",
									cricketCrease.batsman1.balls,
									")"
								]
							}),
							cricketCrease.batsman2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `font-mono tabular-nums ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-sans font-medium",
										children: cricketCrease.batsman2.name
									}),
									" ",
									cricketCrease.batsman2.runs,
									" (",
									cricketCrease.batsman2.balls,
									")"
								]
							})
						]
					}), cricketCrease.bowler && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center justify-between gap-2 ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-[10px] font-bold uppercase tracking-wider shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: "Bowl"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `font-medium truncate ${isDarkArena ? "text-slate-100" : "text-slate-800"}`,
								children: cricketCrease.bowler.name
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `font-mono tabular-nums shrink-0 ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
							children: [
								cricketCrease.bowler.overs,
								"-",
								cricketCrease.bowler.maidens,
								"-",
								cricketCrease.bowler.runsConceded,
								"-",
								cricketCrease.bowler.wickets
							]
						})]
					})]
				})
			] }), hasTeams && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `flex items-center justify-between gap-2 pt-2 border-t ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: stream.teamAName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: stream.teamAName,
							logoUrl: stream.teamALogo,
							size: "sm"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `text-xs font-medium truncate ${isDarkArena ? "text-slate-200" : "text-slate-700"}`,
							children: stream.teamAName
						})] })
					}),
					stream.teamAName && stream.teamBName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `text-xs font-medium shrink-0 ${isDarkArena ? "text-slate-500" : "text-slate-400"}`,
						children: "vs"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2 min-w-0 justify-end",
						children: stream.teamBName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `text-xs font-medium truncate ${isDarkArena ? "text-slate-200" : "text-slate-700"}`,
							children: stream.teamBName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: stream.teamBName,
							logoUrl: stream.teamBLogo,
							size: "sm"
						})] })
					})
				]
			})]
		})]
	});
	const shareOverlay = showShare || isUpcoming || spoilerProtected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "absolute top-3 right-3 z-10 flex items-center gap-1.5",
		children: [
			showWatchingPill && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "pointer-events-none px-2 py-0.5 rounded-md bg-slate-950/85 text-white font-mono text-[11px] font-semibold tabular-nums",
				children: [stream.activeViewers, " watching"]
			}),
			spoilerProtected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: (e) => {
					e.preventDefault();
					e.stopPropagation();
					setRevealedSpoiler(true);
				},
				"aria-label": "Reveal hidden score",
				title: "Reveal final score for this match",
				className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/92 hover:bg-slate-900 border border-white/20 text-white text-[11px] font-semibold",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reveal" })]
			}),
			isUpcoming && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: (e) => {
					e.preventDefault();
					e.stopPropagation();
					toggleReminder(stream);
				},
				"aria-pressed": reminded,
				"aria-label": reminded ? "Remove match start reminder" : "Set match start reminder",
				title: reminded ? "Match alert active" : "Notify me when match starts",
				className: `min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${reminded ? "bg-[#EA580C] border-orange-400 text-white" : "bg-slate-950/90 hover:bg-slate-900 border-white/20 text-white"}`,
				children: [reminded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden sm:inline",
					children: reminded ? "Alert On" : "Remind"
				})]
			}),
			showShare && !spoilerProtected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareButton, {
				variant: "card-icon",
				title: displayTitle,
				text: `${stream.gameName || "Sports"} on MaidanLive`,
				url: canonicalUrl,
				shareCard: shareCardPayload
			})
		]
	}) : null;
	const cardShellClass = `relative h-full border rounded-xl overflow-hidden transition-colors flex flex-col ${isDarkArena ? "bg-[#121927] border-white/10 hover:border-white/20" : "bg-white border-slate-200 hover:border-slate-300"} ${statusBorderClass}`;
	if (to) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cardShellClass,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to,
				className: "flex flex-col flex-1 focus-visible:outline-2 focus-visible:outline-emerald-600",
				children: content
			}),
			showPredictionCard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchPredictionCard, {
				stream,
				compact: true
			}),
			shareOverlay
		]
	});
	if (onSelect) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cardShellClass,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onSelect,
				className: "flex flex-col flex-1 w-full text-left focus-visible:outline-2 focus-visible:outline-emerald-600",
				children: content
			}),
			showPredictionCard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchPredictionCard, {
				stream,
				compact: true
			}),
			shareOverlay
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cardShellClass,
		children: [
			content,
			showPredictionCard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchPredictionCard, {
				stream,
				compact: true
			}),
			shareOverlay
		]
	});
});
export { StreamCard as t };
