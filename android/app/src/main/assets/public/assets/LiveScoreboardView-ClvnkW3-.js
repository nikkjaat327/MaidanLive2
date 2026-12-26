import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Wr as Clock } from "./icons-vendor-BrH_wgPl.js";
import { Vt as TeamAvatar } from "./index-qbwMYAnc.js";
import { c as formatCricketOvers, d as getCurrentOverBalls, g as normalizeCricketDetails, i as computeCricketChaseState, p as getTotalExtras, u as getCricketCreaseSummary } from "./cricketScoring-C4pU0HTA.js";
import { f as normalizeKabaddiDetails, r as createInitialFootballDetails, s as computeEffectiveKabaddiClock, t as KabaddiAnimations } from "./KabaddiAnimations-BRNSeMJ_.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { c as normalizeVolleyballDetails } from "./volleyballScoring-CIjS47Ym.js";
import { t as usePlayerChangeFlash } from "./usePlayerChangeFlash-BJTf0fIf.js";
// src/components/scoreboard/kabaddi/KabaddiCourtDots.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var STATUS_RANK = {
	ON_COURT: 0,
	OUT: 1,
	INJURED: 2,
	SUSPENDED: 3,
	DISQUALIFIED: 4,
	BENCH: 5
};
function KabaddiCourtDots({ players, maxPlayers = 7, teamName, side = "A", compact = false, showNames = false, showNumbers = false, onSelectPlayer }) {
	const displayList = [...players.filter((p) => p.status !== "BENCH").slice(0, Math.max(maxPlayers, players.length))].sort((a, b) => {
		const diff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
		return side === "B" ? -diff : diff;
	});
	const activeCount = players.filter((p) => p.status === "ON_COURT").length;
	const counterEl = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `font-mono tabular-nums text-[11px] font-bold text-slate-300 ${side === "B" ? "mr-1" : "ml-1"}`,
		children: [
			activeCount,
			"/",
			maxPlayers
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `flex flex-wrap items-center gap-1.5 ${side === "B" ? "justify-end" : "justify-start"}`,
			"aria-label": `${teamName} players on court: ${activeCount} active`,
			children: [
				side === "B" && counterEl,
				displayList.map((p, idx) => {
					const isOnCourt = p.status === "ON_COURT";
					const isInjured = p.status === "INJURED";
					const isSuspended = p.status === "SUSPENDED";
					const isDisqualified = p.status === "DISQUALIFIED";
					const dotClass = isOnCourt ? "bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_0_8px_rgba(16,185,129,0.45)]" : isDisqualified ? "bg-red-700/80 border-red-400 text-white" : isSuspended || isInjured ? "bg-amber-500/80 border-amber-300 text-slate-950" : "bg-slate-700 border-slate-500 text-slate-300";
					const label = `${p.name}${p.jerseyNumber ? ` (#${p.jerseyNumber})` : ""} — ${p.status.replace("_", " ")}`;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: !onSelectPlayer,
						onClick: () => onSelectPlayer?.(p),
						title: label,
						className: `inline-flex items-center justify-center rounded-full border font-mono font-bold transition-transform ${compact ? "w-4 h-4 text-[9px]" : "w-6 h-6 text-[10px]"} ${dotClass} ${onSelectPlayer ? "cursor-pointer hover:scale-110" : "cursor-default"}`,
						children: showNumbers && p.jerseyNumber ? p.jerseyNumber : ""
					}, p.playerId || idx);
				}),
				side !== "B" && counterEl
			]
		}), showNames && displayList.length > 0 && !compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `flex flex-wrap gap-1 text-[10px] text-slate-400 ${side === "B" ? "justify-end" : "justify-start"}`,
			children: displayList.slice(0, maxPlayers).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: `px-1.5 py-0.5 rounded border ${p.status === "ON_COURT" ? "border-emerald-800/70 bg-emerald-950/40 text-emerald-300" : "border-slate-800 bg-slate-900/60 text-slate-500 line-through"}`,
				children: [showNumbers && p.jerseyNumber ? `#${p.jerseyNumber} ` : "", p.name]
			}, p.playerId))
		})]
	});
}
// src/components/scoreboard/LiveScoreboardView.tsx
var LiveScoreboardView = (0, import_react.memo)(function LiveScoreboardView({ stream, score, socketConnected, resyncing = false }) {
	const sport = score?.sportType || stream.gameName || "Other";
	const teamA = stream.teamAName || "Team A";
	const teamB = stream.teamBName || "Team B";
	const details = score?.sportSpecificDetails || {};
	const updatedTimeStr = score?.lastUpdatedAt ? new Date(score.lastUpdatedAt).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	}) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Live Scoreboard",
		className: "bg-slate-950 text-white rounded-xl border border-slate-800 overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-slate-900 border-b border-slate-800 text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-slate-300",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-white",
							children: sport
						}),
						score?.matchStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-emerald-400 font-medium",
							children: score.matchStatus
						})] }),
						typeof socketConnected === "boolean" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: !socketConnected || resyncing ? "text-amber-400" : "text-emerald-400",
							children: !socketConnected ? "Reconnecting..." : resyncing ? "Syncing latest score..." : "Live Sync Active"
						})] })
					]
				}), updatedTimeStr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 text-slate-400 font-mono tabular-nums",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Updated ", updatedTimeStr] })]
				})]
			}),
			score?.resultStatus && score.resultStatus !== "NOT_DECLARED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-4 sm:px-5 py-2.5 bg-amber-400 text-slate-950 flex flex-wrap items-center justify-between gap-2 text-xs font-bold",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "uppercase tracking-wide",
							children: score.resultStatus === "DECLARED" ? "Official Winner:" : score.resultStatus === "DRAW" ? "Match Drawn:" : score.resultStatus === "TIE" ? "Match Tied:" : "No Result:"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: score.resultDescription || score.winnerTeamName })
					]
				}), score.declaredAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[11px] font-semibold opacity-80",
					children: ["Declared ", new Date(score.declaredAt).toLocaleTimeString()]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-4 sm:p-5",
				children: sport === "Cricket" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CricketBoard, {
					teamA,
					teamB,
					logoA: stream.teamALogo,
					logoB: stream.teamBLogo,
					details: normalizeCricketDetails(details)
				}) : sport === "Kabaddi" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiBoard, {
					streamId: stream.id,
					teamA,
					teamB,
					logoA: stream.teamALogo,
					logoB: stream.teamBLogo,
					scoreA: score?.teamAScore ?? 0,
					scoreB: score?.teamBScore ?? 0,
					details: normalizeKabaddiDetails(details)
				}) : sport === "Football" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FootballBoard, {
					teamA,
					teamB,
					logoA: stream.teamALogo,
					logoB: stream.teamBLogo,
					scoreA: score?.teamAScore ?? 0,
					scoreB: score?.teamBScore ?? 0,
					details: {
						...createInitialFootballDetails(),
						...details
					}
				}) : sport === "Volleyball" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolleyballBoard, {
					teamA,
					teamB,
					logoA: stream.teamALogo,
					logoB: stream.teamBLogo,
					scoreA: score?.teamAScore ?? 0,
					scoreB: score?.teamBScore ?? 0,
					details: normalizeVolleyballDetails(details)
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GenericBoard, {
					teamA,
					teamB,
					logoA: stream.teamALogo,
					logoB: stream.teamBLogo,
					scoreA: score?.teamAScore ?? 0,
					scoreB: score?.teamBScore ?? 0,
					periodLabel: typeof details.periodLabel === "string" ? details.periodLabel : "",
					notes: typeof details.notes === "string" ? details.notes : ""
				})
			})
		]
	});
});
function useScoreDeltaPulse(sigA, sigB) {
	const prevRef = (0, import_react.useRef)({
		a: sigA,
		b: sigB
	});
	const [pulseA, setPulseA] = (0, import_react.useState)(false);
	const [pulseB, setPulseB] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		let tA;
		let tB;
		if (prevRef.current.a !== sigA) {
			prevRef.current.a = sigA;
			setPulseA(true);
			tA = window.setTimeout(() => setPulseA(false), 950);
		}
		if (prevRef.current.b !== sigB) {
			prevRef.current.b = sigB;
			setPulseB(true);
			tB = window.setTimeout(() => setPulseB(false), 950);
		}
		return () => {
			if (tA) window.clearTimeout(tA);
			if (tB) window.clearTimeout(tB);
		};
	}, [sigA, sigB]);
	return {
		pulseA,
		pulseB
	};
}
function CricketBoard({ teamA, teamB, logoA, logoB, details }) {
	const { pulseA, pulseB } = useScoreDeltaPulse(`${details.teamARuns}/${details.teamAWickets}`, `${details.teamBRuns}/${details.teamBWickets}`);
	const chase = computeCricketChaseState(details, teamA, teamB);
	const crease = getCricketCreaseSummary(details, teamA, teamB);
	const flash = usePlayerChangeFlash(crease.batsman1?.name, crease.batsman2?.name, crease.bowler?.name);
	const isBattingA = details.battingTeam === "A";
	const activeExtras = isBattingA ? details.extrasA : details.extrasB;
	const activePlay = !chase.isInningsBreak && !chase.isMatchCompleted;
	const currentOverBalls = getCurrentOverBalls(details);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `p-3.5 rounded-lg border transition-all duration-300 ${pulseA ? "bg-emerald-950/35 border-emerald-400 ring-1 ring-emerald-400/70" : isBattingA && activePlay ? "bg-slate-900 border-emerald-500/60" : "bg-slate-900/50 border-slate-800"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: teamA,
								logoUrl: logoA,
								size: "sm"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-white truncate",
									children: teamA
								}), isBattingA && activePlay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-emerald-400 font-medium",
									children: ["Batting · Inn ", details.innings]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right font-mono tabular-nums shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `text-2xl font-bold text-white leading-none ${pulseA ? "obs-score-pop text-emerald-300" : ""}`,
								children: [
									details.teamARuns,
									"/",
									details.teamAWickets
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-400 mt-1",
								children: [formatCricketOvers(details.teamABalls), " ov"]
							})]
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `p-3.5 rounded-lg border transition-all duration-300 ${pulseB ? "bg-emerald-950/35 border-emerald-400 ring-1 ring-emerald-400/70" : !isBattingA && activePlay ? "bg-slate-900 border-emerald-500/60" : "bg-slate-900/50 border-slate-800"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: teamB,
								logoUrl: logoB,
								size: "sm"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-white truncate",
									children: teamB
								}), !isBattingA && activePlay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-emerald-400 font-medium",
									children: ["Batting · Inn ", details.innings]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right font-mono tabular-nums shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `text-2xl font-bold text-white leading-none ${pulseB ? "obs-score-pop text-emerald-300" : ""}`,
								children: [
									details.teamBRuns,
									"/",
									details.teamBWickets
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-400 mt-1",
								children: [formatCricketOvers(details.teamBBalls), " ov"]
							})]
						})]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `px-3.5 py-2.5 rounded-lg border text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${chase.isInningsBreak ? "bg-orange-500/15 border-orange-400/30 text-orange-200" : chase.isMatchCompleted ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-200" : "bg-slate-900 border-slate-800 text-slate-200"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: chase.chaseSummaryText }), chase.target > 0 && !chase.isMatchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-mono tabular-nums text-amber-300",
					children: ["Target: ", chase.target]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-slate-800 text-xs font-mono tabular-nums text-slate-300",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["CRR: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "text-white",
						children: chase.crr
					})] }),
					chase.rrr !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["RRR: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "text-amber-400",
						children: chase.rrr
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Overs Limit: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "text-white",
						children: chase.configuredOvers
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Extras: ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-white",
							children: getTotalExtras(activeExtras)
						}),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-slate-400",
							children: [
								"(Wd ",
								activeExtras?.wides || 0,
								", Nb ",
								activeExtras?.noBalls || 0,
								", B ",
								activeExtras?.byes || 0,
								", Lb ",
								activeExtras?.legByes || 0,
								")"
							]
						})
					] })
				]
			}),
			(crease.batsman1 || crease.batsman2 || crease.bowler) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800/80",
				children: [(crease.batsman1 || crease.batsman2) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex flex-wrap items-center gap-x-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Batters:" }),
						crease.batsman1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
							className: "text-white font-mono tabular-nums",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `font-sans text-orange-300 inline-block ${flash.strikerFlash ? "ml-player-change" : ""}`,
									children: [crease.batsman1.name, "*"]
								}, `s-${flash.strikerAnimKey}`),
								" ",
								crease.batsman1.runs,
								" (",
								crease.batsman1.balls,
								")"
							]
						}),
						crease.batsman1 && crease.batsman2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-500",
							children: "&"
						}),
						crease.batsman2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
							className: "text-white font-mono tabular-nums",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-sans inline-block ${flash.nonStrikerFlash ? "ml-player-change" : ""}`,
									children: crease.batsman2.name
								}, `ns-${flash.nonStrikerAnimKey}`),
								" ",
								crease.batsman2.runs,
								" (",
								crease.batsman2.balls,
								")"
							]
						})
					]
				}), crease.bowler && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Bowler:",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
						className: "text-white font-mono tabular-nums",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `font-sans text-sky-300 inline-block ${flash.bowlerFlash ? "ml-player-change" : ""}`,
								children: crease.bowler.name
							}, `bw-${flash.bowlerAnimKey}`),
							" ",
							crease.bowler.overs,
							"-",
							crease.bowler.maidens,
							"-",
							crease.bowler.runsConceded,
							"-",
							crease.bowler.wickets
						]
					})
				] })]
			}),
			details.isSuperOver && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs font-mono tabular-nums text-amber-200",
				children: [
					"Super Over: ",
					teamA,
					" ",
					details.superOverTeamARuns,
					"/",
					details.superOverTeamAWickets,
					" · ",
					teamB,
					" ",
					details.superOverTeamBRuns,
					"/",
					details.superOverTeamBWickets
				]
			}),
			currentOverBalls.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 pt-2 border-t border-slate-800/80 overflow-x-auto",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-slate-400 shrink-0",
					children: "This Over:"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1.5 font-mono text-xs tabular-nums",
					children: currentOverBalls.map((ball, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `min-w-[28px] h-7 px-1.5 rounded flex items-center justify-center font-semibold ${ball.includes("W") && !ball.startsWith("Wd") ? "bg-red-600 text-white" : ball === "4" || ball === "6" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-200"}`,
						children: ball
					}, `${ball}-${i}`))
				})]
			})
		]
	});
}
function KabaddiBoard({ streamId, teamA, teamB, logoA, logoB, scoreA, scoreB, details }) {
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const isClockTicking = Boolean(!details.matchCompleted && (details.clock.status === "RUNNING" || details.clock.status === "EXTRA_TIME" || details.clock.status === "BREAK" || details.clock.raidRunning || details.clock.timeoutActive || details.doOrDie.active || details.lastAllOut?.triggeredAtIso && Date.now() - Date.parse(details.lastAllOut.triggeredAtIso) <= (details.rules.allOutBannerDurationSec || 5) * 1e3));
	(0, import_react.useEffect)(() => {
		if (!isClockTicking) return;
		setNowMs(Date.now());
		const id = window.setInterval(() => setNowMs(Date.now()), 500);
		return () => window.clearInterval(id);
	}, [isClockTicking]);
	const eff = computeEffectiveKabaddiClock(details, nowMs);
	const vis = details.viewerDisplaySettings;
	const { pulseA, pulseB } = useScoreDeltaPulse(scoreA, scoreB);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiAnimations, {
				streamId,
				teamAName: teamA,
				teamBName: teamB,
				doOrDie: details.doOrDie,
				doOrDieVisible: eff.doOrDieVisible,
				doOrDieRemainingSec: eff.doOrDieRemainingSec,
				lastAllOut: details.lastAllOut,
				allOutDurationSec: details.rules.allOutBannerDurationSec,
				timeoutActive: details.clock.timeoutActive,
				timeoutTeam: details.clock.timeoutTeam,
				timeoutRemainingSec: eff.timeoutRemainingSec,
				displaySettings: vis,
				compact: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-3 items-center gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [vis.showTeamLogos && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: teamA,
							logoUrl: logoA
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [vis.showTeamNames && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm sm:text-base font-semibold truncate",
								children: teamA
							}), details.activeRaidingTeam === "A" && !details.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-bold uppercase tracking-wider text-orange-400",
								children: "Raiding"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-center font-mono tabular-nums",
						children: [vis.showScores && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-3xl sm:text-4xl font-bold tracking-tight inline-flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-block transition-colors ${pulseA ? "obs-score-pop text-emerald-300" : ""}`,
									children: scoreA
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-600",
									children: "-"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-block transition-colors ${pulseB ? "obs-score-pop text-emerald-300" : ""}`,
									children: scoreB
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs text-emerald-400 mt-1 flex items-center justify-center gap-1.5 flex-wrap",
							children: [
								vis.showHalf && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: details.clock.halfLabel || details.half }),
								vis.showMatchTimer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["· ", eff.formattedClock] }),
								vis.showRaidTimer && details.clock.raidTimerEnabled && !details.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-orange-300 font-bold",
									children: [
										"· Raid ",
										String(eff.raidRemainingSec).padStart(2, "0"),
										"s"
									]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 text-right",
							children: [vis.showTeamNames && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm sm:text-base font-semibold truncate",
								children: teamB
							}), details.activeRaidingTeam === "B" && !details.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-bold uppercase tracking-wider text-orange-400",
								children: "Raiding"
							})]
						}), vis.showTeamLogos && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: teamB,
							logoUrl: logoB
						})]
					})
				]
			}),
			vis.showPlayersOnCourtDots && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiCourtDots, {
					players: details.courtPlayersA,
					maxPlayers: details.rules.playersPerSide,
					teamName: teamA,
					side: "A",
					compact: true,
					showNames: vis.showPlayerNames,
					showNumbers: vis.showJerseyNumbers
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "sm:flex sm:justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiCourtDots, {
						players: details.courtPlayersB,
						maxPlayers: details.rules.playersPerSide,
						teamName: teamB,
						side: "B",
						compact: true,
						showNames: vis.showPlayerNames,
						showNumbers: vis.showJerseyNumbers
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs font-mono tabular-nums text-slate-300",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-400 font-sans font-medium",
							children: [teamA, " Breakdown"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Raid: ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamA.raidPoints
							}),
							" · Tackle:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamA.tacklePoints
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Bonus: ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamA.bonusPoints
							}),
							" · All-Out:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamA.allOutPoints
							}),
							" · Super Tackle:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamA.superTackles
							})
						] })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1 text-right",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-slate-400 font-sans font-medium",
							children: [teamB, " Breakdown"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Raid: ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamB.raidPoints
							}),
							" · Tackle:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamB.tacklePoints
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							"Bonus: ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamB.bonusPoints
							}),
							" · All-Out:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamB.allOutPoints
							}),
							" · Super Tackle:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-white",
								children: details.teamB.superTackles
							})
						] })
					]
				})]
			}),
			(details.superRaidNote || details.isTieBreaker) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2",
				children: [details.superRaidNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-semibold",
					children: details.superRaidNote
				}), details.isTieBreaker && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-mono tabular-nums font-semibold",
					children: [
						"Tie-Breaker: ",
						teamA,
						" ",
						details.tieBreakerScoreA,
						" - ",
						details.tieBreakerScoreB,
						" ",
						teamB
					]
				})]
			})
		]
	});
}
function FootballBoard({ teamA, teamB, logoA, logoB, scoreA, scoreB, details }) {
	const timer = `${String(details.timerMinutes).padStart(2, "0")}:${String(details.timerSeconds).padStart(2, "0")}`;
	const { pulseA, pulseB } = useScoreDeltaPulse(scoreA, scoreB);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-3 items-center gap-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: teamA,
						logoUrl: logoA
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm sm:text-base font-semibold truncate",
							children: teamA
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-400 font-mono tabular-nums",
							children: [
								"YC ",
								details.teamAYellowCards,
								" · RC ",
								details.teamARedCards
							]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center font-mono tabular-nums",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-3xl sm:text-4xl font-bold tracking-tight inline-flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-block transition-colors ${pulseA ? "obs-score-pop text-emerald-300" : ""}`,
									children: scoreA
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-600",
									children: "-"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-block transition-colors ${pulseB ? "obs-score-pop text-emerald-300" : ""}`,
									children: scoreB
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs text-emerald-400 mt-1",
							children: [
								details.half,
								" · ",
								timer,
								details.extraTimeMinutes > 0 ? ` (+${details.extraTimeMinutes}')` : ""
							]
						}),
						(details.teamAPenalties > 0 || details.teamBPenalties > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs text-amber-400 mt-0.5",
							children: [
								"Pens: ",
								details.teamAPenalties,
								" - ",
								details.teamBPenalties
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 text-right",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm sm:text-base font-semibold truncate",
							children: teamB
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-400 font-mono tabular-nums",
							children: [
								"YC ",
								details.teamBYellowCards,
								" · RC ",
								details.teamBRedCards
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: teamB,
						logoUrl: logoB
					})]
				})
			]
		})
	});
}
function VolleyballBoard({ teamA, teamB, logoA, logoB, scoreA, scoreB, details }) {
	const { pulseA, pulseB } = useScoreDeltaPulse(scoreA, scoreB);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-3 items-center gap-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: teamA,
						logoUrl: logoA
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm sm:text-base font-semibold truncate",
							children: [
								teamA,
								details.servingTeam === "A" && !details.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-amber-400 ml-1.5 font-medium",
									children: "· Serving"
								}),
								details.advantageTeam === "A" && !details.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-emerald-300 ml-1.5 font-bold",
									children: "· ADV"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-emerald-400 font-mono tabular-nums",
							children: [
								"Sets Won: ",
								details.teamASetsWon,
								"/",
								details.winningThreshold
							]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center font-mono tabular-nums",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-3xl sm:text-4xl font-bold tracking-tight inline-flex items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-block transition-colors ${pulseA ? "obs-score-pop text-emerald-300" : ""}`,
								children: scoreA
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-600",
								children: "-"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-block transition-colors ${pulseB ? "obs-score-pop text-emerald-300" : ""}`,
								children: scoreB
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-xs text-slate-300 mt-1",
						children: [
							"Set ",
							details.currentSet,
							"/",
							details.bestOfSets,
							details.bestOfSets > 1 && details.currentSet === details.bestOfSets ? " · Decider" : "",
							details.isDeuce && !details.advantageTeam && !details.matchCompleted ? " · DEUCE" : "",
							details.advantageTeam && !details.matchCompleted ? ` · ADV ${details.advantageTeam === "A" ? teamA : teamB}` : ""
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 text-right",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm sm:text-base font-semibold truncate",
							children: [
								details.advantageTeam === "B" && !details.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-emerald-300 mr-1.5 font-bold",
									children: "ADV ·"
								}),
								details.servingTeam === "B" && !details.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-amber-400 mr-1.5 font-medium",
									children: "Serving ·"
								}),
								teamB
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-emerald-400 font-mono tabular-nums",
							children: [
								"Sets Won: ",
								details.teamBSetsWon,
								"/",
								details.winningThreshold
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: teamB,
						logoUrl: logoB
					})]
				})
			]
		}), Array.isArray(details.setScores) && details.setScores.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-3 pt-3 border-t border-slate-800 text-xs font-mono tabular-nums text-slate-300",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-slate-400 font-sans",
				children: "Set Scores:"
			}), details.setScores.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: `px-2 py-1 rounded ${s.set === details.currentSet ? "bg-slate-800 text-white" : "text-slate-400"}`,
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
		})]
	});
}
function GenericBoard({ teamA, teamB, logoA, logoB, scoreA, scoreB, periodLabel, notes }) {
	const { pulseA, pulseB } = useScoreDeltaPulse(scoreA, scoreB);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-3 items-center gap-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: teamA,
						logoUrl: logoA
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm sm:text-base font-semibold truncate",
						children: teamA
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center font-mono tabular-nums",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-3xl sm:text-4xl font-bold tracking-tight inline-flex items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-block transition-colors ${pulseA ? "obs-score-pop text-emerald-300" : ""}`,
								children: scoreA
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-600",
								children: "-"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-block transition-colors ${pulseB ? "obs-score-pop text-emerald-300" : ""}`,
								children: scoreB
							})
						]
					}), periodLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-emerald-400 mt-1",
						children: periodLabel
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm sm:text-base font-semibold truncate text-right",
						children: teamB
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: teamB,
						logoUrl: logoB
					})]
				})
			]
		}), notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-slate-300 pt-2 border-t border-slate-800",
			children: notes
		})]
	});
}
export { KabaddiCourtDots as n, LiveScoreboardView as t };
