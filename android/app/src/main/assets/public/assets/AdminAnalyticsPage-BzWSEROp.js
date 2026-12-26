import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Dt as Radio, E as Tv, Qi as Activity, Ri as ArrowUpRight, Rn as Info, Wr as Clock, oi as ChevronRight, q as SquarePlay, wt as RefreshCw, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { a as Bar, d as ResponsiveContainer, i as XAxis, n as BarChart, r as YAxis, s as CartesianGrid, u as Tooltip } from "./ui-vendor-BJa1GZWm.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, P as TableSkeleton, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
// src/pages/admin/AdminAnalyticsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatWatchDuration(seconds) {
	const s = Math.max(0, Math.floor(seconds || 0));
	const hrs = Math.floor(s / 3600);
	const mins = Math.floor(s % 3600 / 60);
	const rem = s % 60;
	if (hrs > 0) return `${hrs}h ${mins}m`;
	if (mins > 0) return `${mins}m ${rem}s`;
	return `${rem}s`;
}
function formatNumber(value) {
	return (value ?? 0).toLocaleString();
}
function getStatusStyle(status) {
	const normalized = status?.toLowerCase() || "";
	if (normalized === "live" || normalized === "active") return {
		bg: "bg-red-50",
		text: "text-red-600",
		dot: "bg-red-500",
		label: status
	};
	if (normalized === "ended" || normalized === "completed") return {
		bg: "bg-emerald-50",
		text: "text-emerald-700",
		dot: "bg-emerald-500",
		label: status
	};
	if (normalized === "upcoming" || normalized === "scheduled") return {
		bg: "bg-amber-50",
		text: "text-amber-700",
		dot: "bg-amber-500",
		label: status
	};
	return {
		bg: "bg-slate-100",
		text: "text-slate-600",
		dot: "bg-slate-400",
		label: status || "Unknown"
	};
}
function AdminAnalyticsPage() {
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [refreshing, setRefreshing] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const loadAnalytics = (0, import_react.useCallback)(async (isRefresh = false) => {
		try {
			if (isRefresh) setRefreshing(true);
			setError(null);
			const res = await platformOpsService.getAdminAnalytics();
			setData(res);
		} catch (err) {
			setError(extractApiError(err, "Failed to load platform viewer analytics."));
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadAnalytics();
	}, [loadAnalytics]);
	const summary = data?.summary;
	const perMatch = data?.perMatch || [];
	const chartData = perMatch.slice(0, 10).map((m) => ({
		name: m.matchTitle.length > 18 ? `${m.matchTitle.slice(0, 16)}…` : m.matchTitle,
		liveViews: m.totalViews,
		replayViews: m.replayViews
	}));
	const summaryCards = [
		{
			label: "Active Socket Viewers",
			value: summary?.totalActiveSocketViewers ?? 0,
			icon: Radio,
			color: "text-red-600",
			bg: "bg-red-50",
			live: true
		},
		{
			label: "Total Platform Views",
			value: summary?.totalPlatformViews ?? 0,
			icon: Eye,
			color: "text-emerald-600",
			bg: "bg-emerald-50"
		},
		{
			label: "Total Replay Views",
			value: summary?.totalReplayViews ?? 0,
			icon: SquarePlay,
			color: "text-blue-600",
			bg: "bg-blue-50"
		},
		{
			label: "Tracked Watch Time",
			value: summary ? formatWatchDuration(summary.totalWatchSeconds) : "0s",
			icon: Clock,
			color: "text-amber-600",
			bg: "bg-amber-50",
			duration: true
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 sm:space-y-7 pb-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-orange-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600",
								children: "MaidanLive Administration"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900",
							children: "Viewer Analytics"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-500 mt-1.5 max-w-2xl",
							children: "Monitor live spectators, platform views, replay performance and watch-time across your matches."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => loadAnalytics(true),
					disabled: refreshing,
					className: "min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 transition-all",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-4 h-4 ${refreshing ? "animate-spin" : ""}` }), refreshing ? "Refreshing..." : "Refresh Analytics"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			summary?.sourceNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "h-4 w-4 text-emerald-400" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-bold text-white mb-1",
						children: "Analytics Information"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs leading-relaxed text-slate-300",
						children: summary.sourceNote
					})]
				})]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : !summary ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-6 h-6" }),
				title: "No analytics data available",
				description: "Session analytics populate automatically when viewers open match pages."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-slate-900",
							children: "Platform Performance"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mt-0.5",
							children: "Overall viewer engagement metrics"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-medium text-slate-400",
							children: "All matches"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 lg:grid-cols-4 gap-3",
						children: summaryCards.map((card) => {
							const Icon = card.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `group relative overflow-hidden rounded-2xl border bg-white p-3.5 sm:p-5 transition-all hover:shadow-md ${card.live ? "border-red-100 hover:border-red-200" : "border-slate-200 hover:border-slate-300"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `flex h-9 w-9 items-center justify-center rounded-xl ${card.bg}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `h-4 w-4 ${card.color}` })
										}), card.live ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" }), "LIVE"]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "h-4 w-4 text-slate-300 group-hover:text-slate-500" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs sm:text-sm font-medium text-slate-500 leading-snug",
											children: card.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `mt-1 font-display font-extrabold tracking-tight tabular-nums text-2xl sm:text-3xl ${card.live ? "text-red-600" : "text-slate-900"}`,
											children: card.duration ? card.value : formatNumber(card.value)
										})]
									}),
									card.live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "absolute bottom-0 left-0 h-[3px] w-full bg-red-100",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-full w-1/3 bg-red-500 rounded-r-full" })
									})
								]
							}, card.label);
						})
					})]
				}),
				chartData.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-5 w-5 text-emerald-600" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold text-slate-900",
								children: "Views & Replays by Match"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: [
									"Top ",
									chartData.length,
									" matches by recorded views"
								]
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-sm bg-emerald-600" }), "Total Views"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2.5 w-2.5 rounded-sm bg-blue-600" }), "Replay Views"]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-3 sm:p-5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full h-[280px] sm:h-[320px] min-w-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
								width: "100%",
								height: "100%",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
									data: chartData,
									margin: {
										top: 12,
										right: 12,
										left: -12,
										bottom: 5
									},
									barGap: 4,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
											strokeDasharray: "3 3",
											stroke: "#e2e8f0",
											vertical: false
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
											dataKey: "name",
											tick: {
												fontSize: 10,
												fill: "#64748b"
											},
											axisLine: { stroke: "#e2e8f0" },
											tickLine: false,
											interval: 0
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
											allowDecimals: false,
											tick: {
												fontSize: 11,
												fill: "#64748b"
											},
											axisLine: false,
											tickLine: false
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
											cursor: { fill: "#f8fafc" },
											contentStyle: {
												borderRadius: "12px",
												border: "1px solid #e2e8f0",
												boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
												fontSize: "12px"
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
											dataKey: "liveViews",
											name: "Total Views",
											fill: "#059669",
											radius: [
												5,
												5,
												0,
												0
											],
											maxBarSize: 34
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
											dataKey: "replayViews",
											name: "Replay Views",
											fill: "#2563eb",
											radius: [
												5,
												5,
												0,
												0
											],
											maxBarSize: 34
										})
									]
								})
							})
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-slate-900",
							children: "Match-wise Analytics"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mt-0.5",
							children: "Detailed viewer performance for each stream"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600",
							children: [perMatch.length, " matches"]
						})]
					}), perMatch.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-slate-200 bg-white p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-6 h-6" }),
							title: "No per-match sessions recorded yet",
							description: "Views and watch-time metrics will appear here as spectators open live streams or replays."
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full min-w-[950px] text-left border-collapse",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide font-bold text-slate-500",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Match"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Live Now"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Platform Views"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Unique Sessions"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Replay Views"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Watch Time"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-3.5 px-4",
											children: "Action"
										})
									]
								}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-100 text-sm",
									children: perMatch.map((m) => {
										const status = getStatusStyle(m.status);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "group transition-colors hover:bg-slate-50/80",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-[170px]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-bold text-slate-800",
															children: m.matchTitle
														}), m.gameName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "mt-1 text-xs text-slate-500",
															children: m.gameName
														})]
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${status.bg} ${status.text}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-1.5 w-1.5 rounded-full ${status.dot} ${status.label.toLowerCase() === "live" ? "animate-pulse" : ""}` }), status.label]
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1.5 font-mono font-bold tabular-nums text-red-600",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-3.5 w-3.5" }), formatNumber(m.liveSocketViewers)]
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4 font-mono font-bold tabular-nums text-slate-900",
													children: formatNumber(m.totalViews)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4 font-mono tabular-nums text-slate-600",
													children: formatNumber(m.uniqueSessions)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4 font-mono font-semibold tabular-nums text-blue-700",
													children: formatNumber(m.replayViews)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4 font-mono tabular-nums text-xs text-slate-600",
													children: formatWatchDuration(m.totalWatchSeconds)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-4 px-4",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/admin/scoreboard/${m.streamId}`,
														title: "Open match scoreboard",
														"aria-label": `Open scoreboard for ${m.matchTitle}`,
														className: "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
													})
												})
											]
										}, m.streamId);
									})
								})]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-slate-500",
								children: [
									"Showing all ",
									perMatch.length,
									" recorded matches"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "h-3.5 w-3.5" }), "MaidanLive Analytics"]
							})]
						})]
					})]
				})
			] })
		]
	});
}
export { AdminAnalyticsPage };
