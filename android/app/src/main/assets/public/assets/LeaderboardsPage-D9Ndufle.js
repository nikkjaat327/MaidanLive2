import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Fi as Award, G as Star, V as Target, at as Shield, fi as ChartColumn, g as User, h as Users, hi as Calendar, r as Zap, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { A as EmptyState, Ar as OfflineState, P as TableSkeleton, Tt as useTournamentsListQuery, V as renderCardSportGlyph, _t as useLeaderboardsQuery, it as useTeamsListQuery, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus } from "./index-qbwMYAnc.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
// src/assets/images/leaderboards_trophy_hero_1797838694792.jpg
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var leaderboards_trophy_hero_1797838694792_default = "/assets/leaderboards_trophy_hero_1797838694792-C3WZAqjT.jpg";
// src/pages/customer/LeaderboardsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
var METRICS_BY_SPORT = {
	Cricket: [
		{
			key: "runs",
			label: "Most Runs",
			labelHi: "सर्वाधिक रन",
			unit: "Runs",
			unitHi: "रन",
			icon: ChartColumn
		},
		{
			key: "wickets",
			label: "Most Wickets",
			labelHi: "सर्वाधिक विकेट",
			unit: "Wickets",
			unitHi: "विकेट",
			icon: Target
		},
		{
			key: "mvpAwards",
			label: "MVP",
			labelHi: "MVP",
			unit: "MVP",
			unitHi: "MVP",
			icon: Star
		},
		{
			key: "matches",
			label: "Matches",
			labelHi: "मैच",
			unit: "Matches",
			unitHi: "मैच",
			icon: Calendar
		}
	],
	Kabaddi: [
		{
			key: "totalKabaddiPoints",
			label: "Total Pts",
			labelHi: "कुल अंक",
			unit: "Pts",
			unitHi: "अंक",
			icon: ChartColumn
		},
		{
			key: "raidPoints",
			label: "Raid Pts",
			labelHi: "रेड अंक",
			unit: "Raid",
			unitHi: "रेड",
			icon: Zap
		},
		{
			key: "tacklePoints",
			label: "Tackle Pts",
			labelHi: "टैकल अंक",
			unit: "Tackle",
			unitHi: "टैकल",
			icon: Shield
		},
		{
			key: "mvpAwards",
			label: "MVP",
			labelHi: "MVP",
			unit: "MVP",
			unitHi: "MVP",
			icon: Star
		}
	],
	Football: [
		{
			key: "goals",
			label: "Most Goals",
			labelHi: "सर्वाधिक गोल",
			unit: "Goals",
			unitHi: "गोल",
			icon: ChartColumn
		},
		{
			key: "assists",
			label: "Assists",
			labelHi: "असिस्ट",
			unit: "Assists",
			unitHi: "असिस्ट",
			icon: Users
		},
		{
			key: "mvpAwards",
			label: "MVP",
			labelHi: "MVP",
			unit: "MVP",
			unitHi: "MVP",
			icon: Star
		},
		{
			key: "matches",
			label: "Matches",
			labelHi: "मैच",
			unit: "Matches",
			unitHi: "मैच",
			icon: Calendar
		}
	],
	Volleyball: [
		{
			key: "attackPoints",
			label: "Attack Pts",
			labelHi: "अटैक अंक",
			unit: "Pts",
			unitHi: "अंक",
			icon: ChartColumn
		},
		{
			key: "blockPoints",
			label: "Blocks",
			labelHi: "ब्लॉक्स",
			unit: "Blocks",
			unitHi: "ब्लॉक",
			icon: Shield
		},
		{
			key: "serveAces",
			label: "Aces",
			labelHi: "एस",
			unit: "Aces",
			unitHi: "एस",
			icon: Zap
		},
		{
			key: "mvpAwards",
			label: "MVP",
			labelHi: "MVP",
			unit: "MVP",
			unitHi: "MVP",
			icon: Star
		}
	]
};
function CrownBadge({ rank }) {
	const fill = rank === 1 ? "#F5B82E" : rank === 2 ? "#B5C0CE" : "#C97D45";
	const stroke = rank === 1 ? "#D99214" : rank === 2 ? "#8D9BAE" : "#A25C2A";
	const textColor = rank === 1 ? "#FFFFFF" : rank === 2 ? "#FFFFFF" : "#FFFFFF";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-10 h-9 flex items-center justify-center shrink-0",
		"aria-label": `Rank ${rank}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: "0 0 40 34",
			className: "w-10 h-9 drop-shadow-xs",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
					d: "M5 27L2 10L12 17L20 6L28 17L38 10L35 27Z",
					fill,
					stroke,
					strokeWidth: "1.4",
					strokeLinejoin: "round"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "5",
					y: "27",
					width: "30",
					height: "4.5",
					rx: "2",
					fill,
					stroke,
					strokeWidth: "1.2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "2",
					cy: "8.5",
					r: "2.2",
					fill,
					stroke,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "20",
					cy: "4.2",
					r: "2.4",
					fill,
					stroke,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "38",
					cy: "8.5",
					r: "2.2",
					fill,
					stroke,
					strokeWidth: "1"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "absolute top-[11px] font-display text-xs font-extrabold leading-none",
			style: { color: textColor },
			children: rank
		})]
	});
}
function LaurelWreath({ rank }) {
	const color = rank === 1 ? "#E0A519" : rank === 2 ? "#94A3B8" : "#B86E38";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 44 36",
		className: "w-9 h-8 sm:w-10 sm:h-9 shrink-0",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
			fill: color,
			opacity: "0.92",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "9",
					cy: "11",
					rx: "4.2",
					ry: "2",
					transform: "rotate(-40 9 11)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "7",
					cy: "17.5",
					rx: "4.2",
					ry: "2",
					transform: "rotate(-12 7 17.5)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "9",
					cy: "24",
					rx: "4.2",
					ry: "2",
					transform: "rotate(24 9 24)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "14.5",
					cy: "29",
					rx: "4.2",
					ry: "2",
					transform: "rotate(42 14.5 29)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "35",
					cy: "11",
					rx: "4.2",
					ry: "2",
					transform: "rotate(40 35 11)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "37",
					cy: "17.5",
					rx: "4.2",
					ry: "2",
					transform: "rotate(12 37 17.5)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "35",
					cy: "24",
					rx: "4.2",
					ry: "2",
					transform: "rotate(-24 35 24)"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
					cx: "29.5",
					cy: "29",
					rx: "4.2",
					ry: "2",
					transform: "rotate(-42 29.5 29)"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M15 30c3.5 3 10.5 3 14 0",
			fill: "none",
			stroke: color,
			strokeWidth: "1.6",
			strokeLinecap: "round"
		})]
	});
}
function getMetricValue(row, key) {
	return Number(row[key] ?? 0);
}
function LeaderboardsPage() {
	const isOnline = useOnlineStatus();
	const { language } = useLanguage();
	const isHi = language === "hi";
	const { isDarkArena } = useCustomerTheme();
	const [boardMode, setBoardMode] = (0, import_react.useState)("players");
	const [sportType, setSportType] = (0, import_react.useState)("Cricket");
	const [tournamentId, setTournamentId] = (0, import_react.useState)("");
	const [activeMetric, setActiveMetric] = (0, import_react.useState)("runs");
	const [showAll, setShowAll] = (0, import_react.useState)(false);
	const [errorDismissed, setErrorDismissed] = (0, import_react.useState)(false);
	const tournamentsQuery = useTournamentsListQuery();
	const teamsQuery = useTeamsListQuery();
	const tournaments = tournamentsQuery.data || [];
	const allTeams = teamsQuery.data || [];
	const leaderboardsQuery = useLeaderboardsQuery({
		sportType,
		...tournamentId ? { tournamentId } : {}
	});
	const metricOptions = (0, import_react.useMemo)(() => METRICS_BY_SPORT[sportType] || METRICS_BY_SPORT.Cricket, [sportType]);
	(0, import_react.useEffect)(() => {
		const first = (METRICS_BY_SPORT[sportType] || METRICS_BY_SPORT.Cricket)[0];
		setActiveMetric(first.key);
		setShowAll(false);
	}, [sportType]);
	const activeMetricConfig = (0, import_react.useMemo)(() => metricOptions.find((m) => m.key === activeMetric) || metricOptions[0], [metricOptions, activeMetric]);
	const entries = leaderboardsQuery.data?.entries || [];
	const insufficientData = Boolean(leaderboardsQuery.data?.insufficientData);
	const infoMessage = leaderboardsQuery.data?.message;
	const loading = leaderboardsQuery.isPending && !leaderboardsQuery.data;
	const error = !errorDismissed && leaderboardsQuery.isError ? extractApiError(leaderboardsQuery.error, isHi ? "लीडरबोर्ड लोड नहीं हो सका।" : "Failed to load leaderboards.") : null;
	useScrollRestoration(`leaderboards:${boardMode}:${sportType}:${tournamentId}:${activeMetric}`, { ready: !loading });
	const loadLeaderboards = () => {
		setErrorDismissed(false);
		leaderboardsQuery.refetch();
	};
	const teamMetaMap = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const tm of allTeams) map.set(tm.id, {
			logoUrl: tm.logoUrl || "",
			city: tm.city || ""
		});
		return map;
	}, [allTeams]);
	const sortedPlayers = (0, import_react.useMemo)(() => [...entries].sort((a, b) => {
		const diff = getMetricValue(b, activeMetricConfig.key) - getMetricValue(a, activeMetricConfig.key);
		if (diff !== 0) return diff;
		return (b.mvpAwards || 0) - (a.mvpAwards || 0);
	}), [entries, activeMetricConfig.key]);
	const sortedTeams = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const entry of entries) {
			const tKey = entry.teamId || entry.teamName?.trim() || "unassigned";
			const meta = entry.teamId ? teamMetaMap.get(entry.teamId) : void 0;
			const existing = map.get(tKey);
			if (!existing) map.set(tKey, {
				key: tKey,
				teamId: entry.teamId || null,
				teamName: entry.teamName || (isHi ? "अन्य टीम" : "Independent Squad"),
				logoUrl: meta?.logoUrl || "",
				city: meta?.city || "",
				playersCount: 1,
				matches: entry.matches || 0,
				runs: entry.runs || 0,
				wickets: entry.wickets || 0,
				totalKabaddiPoints: entry.totalKabaddiPoints || 0,
				raidPoints: entry.raidPoints || 0,
				tacklePoints: entry.tacklePoints || 0,
				goals: entry.goals || 0,
				assists: entry.assists || 0,
				attackPoints: entry.attackPoints || 0,
				blockPoints: entry.blockPoints || 0,
				serveAces: entry.serveAces || 0,
				mvpAwards: entry.mvpAwards || 0
			});
			else {
				existing.playersCount += 1;
				existing.matches = Math.max(existing.matches, entry.matches || 0);
				existing.runs += entry.runs || 0;
				existing.wickets += entry.wickets || 0;
				existing.totalKabaddiPoints += entry.totalKabaddiPoints || 0;
				existing.raidPoints += entry.raidPoints || 0;
				existing.tacklePoints += entry.tacklePoints || 0;
				existing.goals += entry.goals || 0;
				existing.assists += entry.assists || 0;
				existing.attackPoints += entry.attackPoints || 0;
				existing.blockPoints += entry.blockPoints || 0;
				existing.serveAces += entry.serveAces || 0;
				existing.mvpAwards += entry.mvpAwards || 0;
			}
		}
		return Array.from(map.values()).sort((a, b) => {
			const diff = getMetricValue(b, activeMetricConfig.key) - getMetricValue(a, activeMetricConfig.key);
			if (diff !== 0) return diff;
			return b.mvpAwards - a.mvpAwards;
		});
	}, [
		entries,
		teamMetaMap,
		activeMetricConfig.key,
		isHi
	]);
	const totalListLength = boardMode === "players" ? sortedPlayers.length : sortedTeams.length;
	const visiblePlayers = showAll ? sortedPlayers : sortedPlayers.slice(0, 5);
	const visibleTeams = showAll ? sortedTeams : sortedTeams.slice(0, 5);
	const getPodiumSurface = (rank) => {
		if (rank === 1) return isDarkArena ? "bg-[#F5B82E]/12 border-[#F5B82E]/35" : "bg-[#FEF7DF] border-[#F5DFA0]";
		if (rank === 2) return isDarkArena ? "bg-slate-400/12 border-slate-400/30" : "bg-[#F2F5F9] border-[#DDE4EE]";
		if (rank === 3) return isDarkArena ? "bg-[#C97D45]/14 border-[#C97D45]/35" : "bg-[#FBF0E6] border-[#F0D4BC]";
		return isDarkArena ? "bg-[#111827] border-white/10" : "bg-white border-slate-200/80";
	};
	const ActiveHeadingIcon = activeMetricConfig.icon;
	const metricLabel = isHi ? activeMetricConfig.labelHi : activeMetricConfig.label;
	const metricUnit = isHi ? activeMetricConfig.unitHi : activeMetricConfig.unit;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-4 sm:space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] min-h-[175px] sm:min-h-[210px] flex items-center shadow-lg",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: leaderboards_trophy_hero_1797838694792_default,
						alt: isHi ? "MaidanLive लीडरबोर्ड ट्रॉफी" : "MaidanLive championship leaderboard trophy",
						referrerPolicy: "no-referrer",
						className: "absolute inset-0 w-full h-full object-cover object-right sm:object-[80%_center]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute inset-0 pointer-events-none",
						style: { background: "linear-gradient(90deg, rgba(11,16,32,0.97) 0%, rgba(11,16,32,0.90) 40%, rgba(11,16,32,0.48) 64%, rgba(11,16,32,0.08) 100%)" }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-10 w-full p-5 sm:p-7 max-w-md space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-[#F5B82E]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#F5B82E]",
									children: "MAIDAN"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#FF6B00]",
									children: "LIVE"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-3xl sm:text-4xl font-extrabold italic tracking-tight text-white leading-[1.05]",
								children: isHi ? "लीडरबोर्ड" : "Leaderboards"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-sm text-slate-300 leading-relaxed max-w-[240px] sm:max-w-xs",
								children: isHi ? "सत्यापित मैच आंकड़ों के आधार पर आधिकारिक खिलाड़ी और टीम रैंकिंग।" : "Official player and team rankings based on verified match statistics and events."
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-full border p-1 grid grid-cols-2 gap-1 shadow-xs ${isDarkArena ? "bg-[#111827] border-white/10" : "bg-white border-slate-200/90"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setBoardMode("players");
						setShowAll(false);
					},
					className: `min-h-[42px] px-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-[0.99] ${boardMode === "players" ? "bg-[#FF6B00] text-white shadow-md shadow-orange-600/25" : isDarkArena ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: isHi ? "खिलाड़ी रैंकिंग" : "Player Leaderboard"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setBoardMode("teams");
						setShowAll(false);
					},
					className: `min-h-[42px] px-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-[0.99] ${boardMode === "teams" ? "bg-[#FF6B00] text-white shadow-md shadow-orange-600/25" : isDarkArena ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: isHi ? "टीम रैंकिंग" : "Team Leaderboard"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `relative rounded-full border px-3 flex items-center gap-2 min-h-[44px] ${isDarkArena ? "bg-[#111827] border-white/10 text-white" : "bg-white border-slate-200 text-slate-900 shadow-xs"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "shrink-0",
						children: renderCardSportGlyph(sportType)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						value: sportType,
						onChange: (e) => setSportType(e.target.value),
						"aria-label": isHi ? "खेल चुनें" : "Filter leaderboard by sport",
						className: "w-full min-w-0 bg-transparent text-xs sm:text-sm font-bold focus:outline-none cursor-pointer pr-1",
						children: SPORT_OPTIONS.filter((s) => s !== "Other").map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: sp,
							className: "text-slate-900 bg-white",
							children: sp
						}, sp))
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `relative rounded-full border px-3 flex items-center gap-2 min-h-[44px] ${isDarkArena ? "bg-[#111827] border-white/10 text-white" : "bg-white border-slate-200 text-slate-900 shadow-xs"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: `w-4 h-4 shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: tournamentId,
						onChange: (e) => setTournamentId(e.target.value),
						"aria-label": isHi ? "टूर्नामेंट चुनें" : "Filter leaderboard by tournament",
						className: "w-full min-w-0 bg-transparent text-xs sm:text-sm font-bold focus:outline-none cursor-pointer truncate pr-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							className: "text-slate-900 bg-white",
							children: isHi ? "सभी टूर्नामेंट" : "All Tournaments"
						}), tournaments.map((tr) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: tr.id,
							className: "text-slate-900 bg-white",
							children: tr.name
						}, tr.id))]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-4 gap-2 sm:gap-2.5",
				children: metricOptions.map((metric) => {
					const active = activeMetricConfig.key === metric.key;
					const Icon = metric.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setActiveMetric(metric.key),
						className: `min-h-[60px] sm:min-h-[66px] px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 ${active ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10.5px] sm:text-xs font-bold leading-none truncate max-w-full",
							children: isHi ? metric.labelHi : metric.label
						})]
					}, metric.key);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setErrorDismissed(true)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 6 }) : !isOnline && totalListLength === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: loadLeaderboards }) : error && totalListLength === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: loadLeaderboards
			}) : insufficientData || totalListLength === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "matches",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-6 h-6" }),
				title: isHi ? "अभी कोई सत्यापित आंकड़े उपलब्ध नहीं" : "No verified stats available yet",
				description: infoMessage || (isHi ? "इस खेल या टूर्नामेंट के सत्यापित मैच आंकड़े दर्ज होने पर रैंकिंग यहाँ दिखेगी।" : "Leaderboards stay hidden until verified player match statistics are recorded for this sport or tournament.")
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: `font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 min-w-0 ${isDarkArena ? "text-white" : "text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActiveHeadingIcon, { className: "w-4 h-4 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: boardMode === "players" ? isHi ? `शीर्ष खिलाड़ी – ${metricLabel}` : `Top Players – ${metricLabel}` : isHi ? `शीर्ष टीमें – ${metricLabel}` : `Top Teams – ${metricLabel}`
						})]
					}), totalListLength > 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowAll((v) => !v),
						className: "text-xs sm:text-sm font-bold text-[#FF6B00] hover:text-[#EA580C] inline-flex items-center gap-1 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAll ? isHi ? "शीर्ष 5" : "Top 5" : isHi ? "सभी देखें" : "View All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: boardMode === "players" ? visiblePlayers.map((entry, idx) => {
						const rank = idx + 1;
						const isPodium = rank <= 3;
						const value = getMetricValue(entry, activeMetricConfig.key);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/players/${entry.playerId}`,
							className: `group rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-3 sm:gap-3.5 transition-all duration-150 hover:-translate-y-0.5 ${isPodium ? `border ${getPodiumSurface(rank)}` : isDarkArena ? "bg-[#111827] border border-white/10 hover:border-[#FF6B00]/45" : "bg-white border border-slate-100 hover:border-[#FF6B00]/40 hover:shadow-xs"}`,
							children: [
								isPodium ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CrownBadge, { rank }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `w-9 h-9 rounded-lg flex items-center justify-center font-mono tabular-nums text-xs sm:text-sm font-extrabold shrink-0 ${isDarkArena ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-600"}`,
									children: rank
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `rounded-full overflow-hidden shrink-0 border-2 ${isPodium ? "w-11 h-11 sm:w-12 sm:h-12 border-white shadow-xs" : isDarkArena ? "w-10 h-10 border-white/10" : "w-10 h-10 border-slate-100"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
										src: entry.avatarUrl,
										name: entry.playerName,
										alt: entry.playerName,
										variant: "avatar",
										maxWidth: 96,
										showSkeleton: false,
										className: "w-full h-full object-cover",
										fallbackClassName: "bg-[#111827] text-white font-display font-bold text-xs"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-display text-sm sm:text-[15px] font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: entry.playerName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-xs truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: entry.teamName || sportType
									})]
								}),
								isPodium ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 sm:gap-3 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `font-mono tabular-nums text-lg sm:text-xl font-extrabold leading-none ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: value
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[10.5px] font-semibold mt-0.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
											children: metricUnit
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LaurelWreath, { rank })]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-baseline gap-1.5 shrink-0 pr-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-mono tabular-nums text-sm sm:text-base font-extrabold ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: value
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-medium ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: metricUnit
									})]
								})
							]
						}, entry.playerId);
					}) : visibleTeams.map((team, idx) => {
						const rank = idx + 1;
						const isPodium = rank <= 3;
						const value = getMetricValue(team, activeMetricConfig.key);
						const subtitle = [team.city, isHi ? `${team.playersCount} खिलाड़ी` : `${team.playersCount} player${team.playersCount === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
						const cardBody = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							isPodium ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CrownBadge, { rank }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-9 h-9 rounded-lg flex items-center justify-center font-mono tabular-nums text-xs sm:text-sm font-extrabold shrink-0 ${isDarkArena ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-600"}`,
								children: rank
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `rounded-full overflow-hidden shrink-0 border-2 bg-[#0B1020] ${isPodium ? "w-11 h-11 sm:w-12 sm:h-12 border-white shadow-xs" : isDarkArena ? "w-10 h-10 border-white/10" : "w-10 h-10 border-slate-100"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: team.logoUrl,
									name: team.teamName,
									alt: team.teamName,
									variant: "team",
									maxWidth: 96,
									showSkeleton: false,
									className: "w-full h-full object-cover",
									fallbackClassName: "bg-[#111827] text-white font-display font-bold text-xs"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `font-display text-sm sm:text-[15px] font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: team.teamName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-xs truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: subtitle
								})]
							}),
							isPodium ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 sm:gap-3 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-right",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-mono tabular-nums text-lg sm:text-xl font-extrabold leading-none ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: value
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[10.5px] font-semibold mt-0.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: metricUnit
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LaurelWreath, { rank })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-baseline gap-1.5 shrink-0 pr-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-mono tabular-nums text-sm sm:text-base font-extrabold ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: value
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-xs font-medium ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: metricUnit
								})]
							})
						] });
						const rowClasses = `group rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-3 sm:gap-3.5 transition-all duration-150 ${isPodium ? `border ${getPodiumSurface(rank)}` : isDarkArena ? "bg-[#111827] border border-white/10" : "bg-white border border-slate-100"} ${team.teamId ? "hover:-translate-y-0.5 hover:border-[#FF6B00]/45" : ""}`;
						return team.teamId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: `/teams/${team.teamId}`,
							className: rowClasses,
							children: cardBody
						}, team.key) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: rowClasses,
							children: cardBody
						}, team.key);
					})
				})]
			})
		]
	});
}
export { LeaderboardsPage };
