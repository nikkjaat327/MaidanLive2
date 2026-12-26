import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, $t as MonitorPlay, Cr as ExternalLink, Dt as Radio, Gr as Clock3, O as TriangleAlert, Q as SlidersHorizontal, Qi as Activity, h as Users, nt as Signal, o as Wifi, ot as ShieldCheck, qn as HeartPulse, ri as CircleCheck, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, I as MatchStatusBadge, P as TableSkeleton, in as resolveMatchStatus, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
// src/pages/admin/AdminMatchHealthPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminMatchHealthPage() {
	const [matches, setMatches] = (0, import_react.useState)([]);
	const [generatedAt, setGeneratedAt] = (0, import_react.useState)(null);
	const [liveCount, setLiveCount] = (0, import_react.useState)(0);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [refreshing, setRefreshing] = (0, import_react.useState)(false);
	const [verifyingId, setVerifyingId] = (0, import_react.useState)(null);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const loadHealth = (0, import_react.useCallback)(async () => {
		try {
			setRefreshing(true);
			setError(null);
			const res = await platformOpsService.getMatchHealthOverview();
			setMatches(res.matches || []);
			setGeneratedAt(res.generatedAt || null);
			setLiveCount(res.liveCount || 0);
		} catch (err) {
			setError(extractApiError(err, "Failed to load match health diagnostics."));
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadHealth();
	}, [loadHealth]);
	async function handleVerify(item) {
		try {
			setVerifyingId(item.id);
			setError(null);
			setSuccess(null);
			const res = await liveStreamService.verifyStreamHealth(item.id, item.activeStreamingProvider);
			setSuccess(`${item.matchTitle}: ${res.provider.toUpperCase()} is ${res.ok ? "healthy" : "offline"} (${res.message})`);
			await loadHealth();
		} catch (err) {
			setError(extractApiError(err, "Unable to verify stream health."));
		} finally {
			setVerifyingId(null);
		}
	}
	const healthyCount = matches.filter((m) => m.healthGrade === "Healthy").length;
	const degradedOrOfflineCount = matches.filter((m) => m.healthGrade === "Degraded" || m.healthGrade === "Offline").length;
	const visibleMatches = matches.filter((m) => {
		if (statusFilter === "LIVE") return m.status === "LIVE";
		if (statusFilter === "DEGRADED") return m.healthGrade === "Degraded" || m.healthGrade === "Offline";
		return true;
	});
	const gradeStyles = (grade) => {
		switch (grade) {
			case "Healthy": return {
				bg: "bg-emerald-50",
				text: "text-emerald-700",
				border: "border-emerald-200",
				dot: "bg-emerald-500",
				icon: CircleCheck
			};
			case "Degraded": return {
				bg: "bg-amber-50",
				text: "text-amber-700",
				border: "border-amber-200",
				dot: "bg-amber-500",
				icon: TriangleAlert
			};
			case "Offline": return {
				bg: "bg-red-50",
				text: "text-red-700",
				border: "border-red-200",
				dot: "bg-red-500",
				icon: TriangleAlert
			};
			default: return {
				bg: "bg-slate-100",
				text: "text-slate-600",
				border: "border-slate-200",
				dot: "bg-slate-400",
				icon: Activity
			};
		}
	};
	const summaryCards = [
		{
			label: "Tracked Matches",
			value: matches.length,
			icon: MonitorPlay,
			color: "text-slate-700",
			bg: "bg-slate-100"
		},
		{
			label: "Live Broadcasts",
			value: liveCount,
			icon: Radio,
			color: "text-red-600",
			bg: "bg-red-50",
			live: true
		},
		{
			label: "Healthy Feeds",
			value: healthyCount,
			icon: CircleCheck,
			color: "text-emerald-600",
			bg: "bg-emerald-50"
		},
		{
			label: "Needs Attention",
			value: degradedOrOfflineCount,
			icon: TriangleAlert,
			color: "text-amber-600",
			bg: "bg-amber-50"
		}
	];
	const filters = [
		{
			id: "ALL",
			label: "All Matches",
			count: matches.length
		},
		{
			id: "LIVE",
			label: "Live Only",
			count: liveCount
		},
		{
			id: "DEGRADED",
			label: "Needs Attention",
			count: degradedOrOfflineCount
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
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
							className: "font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeartPulse, { className: "w-7 h-7 text-orange-600" }), "Match Health Monitor"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-500 mt-1.5 max-w-2xl",
							children: "Monitor live broadcast connections, stream health, scorer assignments and match activity."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: loadHealth,
					disabled: refreshing,
					className: "min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 transition-all",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-4 h-4 ${refreshing ? "animate-spin" : ""}` }), refreshing ? "Refreshing..." : "Refresh Diagnostics"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			success && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: success,
				onDismiss: () => setSuccess(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-slate-900",
							children: "Broadcast Overview"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mt-0.5",
							children: "Current stream health across all tracked matches"
						})] }), generatedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock3, { className: "w-3.5 h-3.5" }),
								"Checked ",
								new Date(generatedAt).toLocaleTimeString()
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 lg:grid-cols-4 gap-3",
						children: summaryCards.map((card) => {
							const Icon = card.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `relative overflow-hidden rounded-2xl border bg-white p-3.5 sm:p-5 transition-all hover:shadow-md ${card.live ? "border-red-100" : "border-slate-200"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `flex h-9 w-9 items-center justify-center rounded-xl ${card.bg}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `h-4 w-4 ${card.color}` })
									}), card.live && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" }), "LIVE"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs sm:text-sm font-medium text-slate-500",
										children: card.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${card.live ? "text-red-600" : "text-slate-900"}`,
										children: loading ? "—" : card.value.toLocaleString()
									})]
								})]
							}, card.label);
						})
					}),
					generatedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex sm:hidden items-center gap-1.5 text-[11px] text-slate-400",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock3, { className: "w-3.5 h-3.5" }),
							"Last checked: ",
							new Date(generatedAt).toLocaleString()
						]
					})
				]
			}),
			!loading && matches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-9 w-9 items-center justify-center rounded-xl bg-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "h-4 w-4 text-emerald-600" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold text-emerald-800",
						children: "Healthy Connections"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-emerald-700 mt-0.5",
						children: [healthyCount, " feeds currently marked healthy"]
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/60 p-3.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-9 w-9 items-center justify-center rounded-xl bg-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Signal, { className: "h-4 w-4 text-amber-600" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold text-amber-800",
						children: "Attention Required"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-amber-700 mt-0.5",
						children: [degradedOrOfflineCount, " feeds need inspection"]
					})] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-bold text-slate-900",
						children: "Match Diagnostics"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: "Inspect individual broadcast and scorer status"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0",
						children: filters.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setStatusFilter(tab.id),
							className: `inline-flex shrink-0 items-center gap-2 min-h-[38px] px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${statusFilter === tab.id ? "bg-slate-900 text-white border-slate-900 shadow-sm" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`,
							children: [tab.label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `rounded-md px-1.5 py-0.5 text-[10px] ${statusFilter === tab.id ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500"}`,
								children: tab.count
							})]
						}, tab.id))
					})]
				}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 5 }) : visibleMatches.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-slate-200 bg-white p-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-6 h-6" }),
						title: "No matches in this filter",
						description: "Create or start a live broadcast to inspect stream health and scorer sync telemetry."
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden xl:block overflow-hidden rounded-2xl border border-slate-200 bg-white",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full min-w-[1000px] text-left border-collapse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider font-bold text-slate-500",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-4 px-4",
										children: "Match"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-4 px-3",
										children: "Status"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-4 px-3",
										children: "Provider & Health"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-4 px-3",
										children: "Scorers"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-4 px-3 text-right",
										children: "Viewers"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-4 px-4 text-right",
										children: "Actions"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: visibleMatches.map((m) => {
									const grade = gradeStyles(m.healthGrade);
									const GradeIcon = grade.icon;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "group transition-colors hover:bg-slate-50/80",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-4 px-4",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-bold text-slate-900",
													children: m.matchTitle
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-1 text-xs text-slate-500",
													children: [m.sport, m.tournamentName ? ` · ${m.tournamentName}` : ""]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-4 px-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchStatusBadge, {
													status: resolveMatchStatus({ status: m.status }, { matchStatus: m.matchStatus }),
													compact: true
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-4 px-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1.5 text-xs font-bold uppercase text-slate-700",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 text-orange-600" }), m.activeStreamingProvider]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: `inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold ${grade.bg} ${grade.text} ${grade.border}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradeIcon, { className: "h-3 w-3" }), m.healthGrade]
													})]
												}), m.streamHealth?.detail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1.5 max-w-[230px] truncate text-[11px] text-slate-500",
													children: m.streamHealth.detail
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-4 px-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs text-slate-700",
													children: [
														"Primary:",
														" ",
														m.authorizedScorer?.name || "Any Scorer"
													]
												}), m.backupScorer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-1 text-xs text-slate-400",
													children: ["Backup: ", m.backupScorer.name]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-4 px-3 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1.5 font-mono font-bold tabular-nums text-slate-800",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-3.5 w-3.5 text-slate-400" }), m.activeSocketViewers]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-4 px-4",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-end gap-1.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: verifyingId === m.id,
															onClick: () => handleVerify(m),
															className: "inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 disabled:opacity-50 transition-all",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: `h-3.5 w-3.5 text-emerald-600 ${verifyingId === m.id ? "animate-pulse" : ""}` }), verifyingId === m.id ? "Checking..." : "Verify"]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
															to: `/admin/scoreboard/${m.id}`,
															className: "inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-all",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "h-3.5 w-3.5" }), "Score"]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/live/${m.id}`,
															title: "Open public Match Center",
															"aria-label": `Open ${m.matchTitle} Match Center`,
															className: "inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-4 w-4" })
														})
													]
												})
											})
										]
									}, m.id);
								})
							})]
						})
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 xl:hidden gap-3",
					children: visibleMatches.map((m) => {
						const grade = gradeStyles(m.healthGrade);
						const GradeIcon = grade.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:shadow-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-bold text-slate-900 leading-snug",
												children: m.matchTitle
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-1 text-xs text-slate-500",
												children: [m.sport, m.tournamentName ? ` · ${m.tournamentName}` : ""]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchStatusBadge, {
											status: resolveMatchStatus({ status: m.status }, { matchStatus: m.matchStatus }),
											compact: true
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-bold uppercase tracking-wide text-slate-400",
												children: "Stream Provider"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-1 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-3.5 w-3.5 text-orange-600" }), m.activeStreamingProvider]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold ${grade.bg} ${grade.text} ${grade.border}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradeIcon, { className: "h-3.5 w-3.5" }), m.healthGrade]
										})]
									}),
									m.streamHealth?.detail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs leading-relaxed text-slate-500",
										children: m.streamHealth.detail
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-semibold uppercase tracking-wide text-slate-400",
											children: "Live Viewers"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 flex items-center gap-1.5 text-lg font-bold font-mono tabular-nums text-slate-900",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4 text-slate-400" }), m.activeSocketViewers]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] font-semibold uppercase tracking-wide text-slate-400",
													children: "Primary Scorer"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 truncate text-xs font-semibold text-slate-800",
													children: m.authorizedScorer?.name || "Any Scorer"
												}),
												m.backupScorer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-1 truncate text-[10px] text-slate-400",
													children: ["Backup: ", m.backupScorer.name]
												})
											]
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 border-t border-slate-100 bg-slate-50/60 p-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: verifyingId === m.id,
										onClick: () => handleVerify(m),
										className: "inline-flex flex-1 min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:border-emerald-200 hover:bg-emerald-50 disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: `h-3.5 w-3.5 text-emerald-600 ${verifyingId === m.id ? "animate-pulse" : ""}` }), verifyingId === m.id ? "Checking..." : "Verify"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/admin/scoreboard/${m.id}`,
										className: "inline-flex flex-1 min-h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-2 text-xs font-semibold text-white hover:bg-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "h-3.5 w-3.5" }), "Score"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: `/live/${m.id}`,
										title: "Open public Match Center",
										"aria-label": `Open ${m.matchTitle} Match Center`,
										className: "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-4 w-4" })
									})
								]
							})]
						}, m.id);
					})
				})] })]
			})
		]
	});
}
export { AdminMatchHealthPage };
