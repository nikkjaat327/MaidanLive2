import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, $t as MonitorPlay, D as Trophy, Dt as Radio, Gr as Clock3, Q as SlidersHorizontal, Qi as Activity, at as Shield, bn as Lock, f as Video, h as Users, mi as Camera, ni as CircleDot, o as Wifi, oi as ChevronRight, ri as CircleCheck, s as WifiOff, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as obsStudioService } from "./obsStudioService-ijHJN0cB.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, Ar as OfflineState, Nr as usePullToRefresh, P as TableSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus } from "./index-DPk2Ckn0.js";
// src/pages/broadcaster/BroadcasterDashboardPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function MatchRowCard({ item, completed = false }) {
	const obsConnected = item.obsConnectionStatus === "CONNECTED";
	const statusStyles = item.status === "LIVE" ? "bg-red-500/10 text-red-400 border-red-500/30" : item.status === "UPCOMING" ? "bg-amber-500/10 text-amber-400 border-amber-500/30" : "bg-slate-800 text-slate-400 border-slate-700";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "group overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30] transition-all duration-200 hover:border-slate-700 hover:shadow-xl hover:shadow-black/10",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-start justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${statusStyles}`,
									children: [item.status === "LIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" }), item.status]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${obsConnected ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-slate-800 text-slate-400 border-slate-700"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-1.5 w-1.5 rounded-full ${obsConnected ? "bg-emerald-400" : "bg-slate-500"}` }),
										"OBS ",
										item.obsConnectionStatus
									]
								}),
								item.obsStreamActive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-3 w-3" }), "ON AIR"]
								}),
								item.adminOverrideLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 rounded-lg border border-red-800/60 bg-red-950/40 px-2.5 py-1 text-[10px] font-bold text-red-300",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-3 w-3" }), "OVERRIDE LOCK"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500",
							children: item.tournamentName || item.gameName || "Standalone Match"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base sm:text-lg font-bold text-white leading-snug break-words",
							children: item.matchTitle
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-3.5 w-3.5 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-200",
											children: item.connectedCameraCount
										}),
										" / ",
										item.totalCameraCount,
										" cameras"
									] })]
								}),
								item.activeObsScene && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorPlay, { className: "h-3.5 w-3.5 text-blue-400" }),
										"Scene:",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-200",
											children: item.activeObsScene
										})
									]
								}),
								item.activeControllerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-3.5 w-3.5 text-emerald-400" }),
										"Controller:",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-200",
											children: item.activeControllerName
										})
									]
								}),
								item.matchDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock3, { className: "h-3.5 w-3.5" }), new Date(item.matchDate).toLocaleString(void 0, {
										month: "short",
										day: "numeric",
										hour: "2-digit",
										minute: "2-digit"
									})]
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: `/broadcaster/control-room/${item.id}`,
					className: "hidden sm:inline-flex shrink-0 items-center justify-center gap-2 min-h-10 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-orange-950/20 transition-all hover:bg-orange-500 hover:shadow-orange-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C30]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "h-4 w-4" }),
						"Open Control Room",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 border-t border-slate-800 pt-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Camera Connectivity" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-slate-300",
						children: [item.connectedCameraCount, " connected"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex h-1.5 overflow-hidden rounded-full bg-slate-800",
					children: item.totalCameraCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-full bg-emerald-500 transition-all",
						style: { width: `${Math.min(100, item.connectedCameraCount / item.totalCameraCount * 100)}%` }
					})
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "border-t border-slate-800 bg-slate-950/30 p-3 sm:hidden",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: `/broadcaster/control-room/${item.id}`,
				className: "flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-orange-500",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "h-4 w-4" }),
					"Open Broadcast Control Room",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
				]
			})
		})]
	});
}
function BroadcasterDashboardPage() {
	const isOnline = useOnlineStatus();
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [refreshing, setRefreshing] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const loadDashboard = (0, import_react.useCallback)(async (quiet = false) => {
		try {
			if (!quiet) setLoading(true);
			else setRefreshing(true);
			setError(null);
			const res = await obsStudioService.getBroadcasterDashboard();
			setData(res);
		} catch (err) {
			setError(extractApiError(err, "Failed to load Broadcaster Dashboard."));
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadDashboard(false);
	}, [loadDashboard]);
	const refreshBroadcasterDashboard = (0, import_react.useCallback)(async () => {
		await loadDashboard(true);
	}, [loadDashboard]);
	usePullToRefresh(refreshBroadcasterDashboard);
	const liveMatches = (data?.matches || []).filter((m) => m.status === "LIVE");
	const upcomingMatches = (data?.matches || []).filter((m) => m.status === "UPCOMING");
	const completedMatches = (data?.matches || []).filter((m) => m.status === "ENDED").slice(0, 12);
	const metrics = data ? [
		{
			label: "Assigned Tournaments",
			value: data.summary.assignedTournaments,
			description: data.scope.allAccess ? "Full organizational access" : `${data.summary.authorizedMatchIdsCount} authorized matches`,
			icon: Trophy,
			color: "text-orange-400",
			bg: "bg-orange-500/10"
		},
		{
			label: "Live Matches",
			value: data.summary.liveMatches,
			description: `${data.summary.upcomingMatches} upcoming · ${data.summary.completedMatches} completed`,
			icon: Radio,
			color: "text-red-400",
			bg: "bg-red-500/10",
			live: true
		},
		{
			label: "OBS Connections",
			value: data.summary.connectedObsCount,
			description: "Verified OBS Studio sessions",
			icon: MonitorPlay,
			color: "text-emerald-400",
			bg: "bg-emerald-500/10"
		},
		{
			label: "Connected Cameras",
			value: data.summary.connectedCamerasTotal,
			description: "Across authorized matches",
			icon: Camera,
			color: "text-blue-400",
			bg: "bg-blue-500/10"
		}
	] : [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-full space-y-6 sm:space-y-7 pb-8 text-slate-100",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#17243B] via-[#111C30] to-[#0F172A] p-4 sm:p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-3 flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 rounded-full border border-orange-500/20 bg-orange-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-orange-400",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-3 w-3" }), "Broadcaster Workspace"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${isOnline ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400" : "border-red-500/20 bg-red-500/10 text-red-400"}`,
									children: [isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "h-3 w-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "h-3 w-3" }), isOnline ? "Internet Connected" : "Offline"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white",
								children: "Broadcast Command Center"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-400",
								children: "Manage your assigned matches, monitor OBS Studio, check camera connections and access your live production control rooms."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => loadDashboard(true),
						disabled: refreshing || loading,
						className: "relative inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-bold text-white transition-all hover:border-slate-600 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `h-4 w-4 ${refreshing ? "animate-spin" : ""}` }), refreshing ? "Refreshing..." : "Refresh Dashboard"]
					})]
				})]
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 lg:grid-cols-4 gap-3",
					children: Array.from({ length: 4 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-32 animate-pulse rounded-2xl border border-slate-800 bg-[#111C30]" }, i))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 5 })]
			}) : !data ? !isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, {
				onRetry: () => loadDashboard(false),
				className: "!bg-[#0F172A] !border-slate-800 [&_h3]:!text-white [&_p]:!text-slate-400"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				title: "Unable to load Broadcaster Dashboard",
				message: error || "Please try again in a moment.",
				onRetry: () => loadDashboard(false),
				className: "!bg-[#0F172A] !border-red-900/50 [&_h3]:!text-white [&_p]:!text-slate-400"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-white",
							children: "Production Overview"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-500",
							children: "Your current broadcasting statistics"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold uppercase tracking-wider text-slate-500",
							children: "Overview"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 lg:grid-cols-4 gap-3",
						children: metrics.map((metric) => {
							const Icon = metric.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "group relative overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30] p-3.5 sm:p-5 transition-all hover:border-slate-700 hover:bg-[#152239]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `flex h-10 w-10 items-center justify-center rounded-xl ${metric.bg}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `h-5 w-5 ${metric.color}` })
									}), metric.live && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 rounded-full bg-red-500/10 px-2 py-1 text-[9px] font-bold text-red-400",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" }), "LIVE"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-slate-400",
											children: metric.label
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${metric.live ? "text-red-400" : "text-white"}`,
											children: metric.value.toLocaleString()
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-[10px] sm:text-[11px] leading-relaxed text-slate-500",
											children: metric.description
										})
									]
								})]
							}, metric.label);
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 p-4 sm:px-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-5 w-5 text-red-400" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold text-white",
								children: "Live Production Status"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-500",
								children: "Current OBS and match activity"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex w-fit items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-[10px] font-bold text-red-400",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleDot, { className: "h-3 w-3" }),
								data.activeSessions.length,
								" ACTIVE SESSIONS"
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-800",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-semibold uppercase tracking-wider text-slate-500",
									children: "Live Matches"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-xl font-bold text-red-400 tabular-nums",
									children: data.summary.liveMatches
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-semibold uppercase tracking-wider text-slate-500",
									children: "Upcoming"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-xl font-bold text-amber-400 tabular-nums",
									children: data.summary.upcomingMatches
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-semibold uppercase tracking-wider text-slate-500",
									children: "OBS Connected"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-xl font-bold text-emerald-400 tabular-nums",
									children: data.summary.connectedObsCount
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-semibold uppercase tracking-wider text-slate-500",
									children: "Active Cameras"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-xl font-bold text-blue-400 tabular-nums",
									children: data.summary.connectedCamerasTotal
								})]
							})
						]
					})]
				}),
				data.activeSessions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "flex items-center gap-2 text-base font-bold text-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 rounded-full bg-red-500 animate-pulse" }), "Active Broadcast Sessions"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-500",
							children: "Broadcast sessions currently active"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs font-bold text-red-400",
							children: [data.activeSessions.length, " Active"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-3",
						children: data.activeSessions.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchRowCard, { item }, `sess-${item.id}`))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "flex items-center gap-2 text-base font-bold text-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "h-4 w-4 text-orange-400" }), "Assigned Broadcasts"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-500",
							children: "Live and upcoming matches available to control"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-[10px] font-semibold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "rounded-lg bg-red-500/10 px-2.5 py-1.5 text-red-400",
								children: [liveMatches.length, " Live"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-amber-400",
								children: [upcomingMatches.length, " Upcoming"]
							})]
						})]
					}), liveMatches.length === 0 && upcomingMatches.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-slate-800 bg-[#111C30] p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							variant: "matches",
							title: "No live or upcoming assigned matches",
							description: data.scope.allAccess ? "Create a match stream in Admin → Broadcasts to start producing with OBS." : "Ask a Tournament Organizer or Admin to assign you to a tournament or upcoming match.",
							className: "!bg-[#0F172A] !border-slate-800 [&_h3]:!text-white [&_p]:!text-slate-400"
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-3",
						children: [...liveMatches, ...upcomingMatches].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchRowCard, { item }, item.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 xl:grid-cols-12 gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "xl:col-span-7 overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-3 border-b border-slate-800 p-4 sm:px-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "h-4 w-4 text-orange-400" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-sm font-bold text-white",
										children: "Assigned Tournaments"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-xs text-slate-500",
										children: "Your tournament access"
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-300",
									children: data.tournaments.length
								})]
							}),
							data.tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-400",
									children: "No tournament assignments on record."
								})
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full min-w-[480px] text-left text-xs border-collapse",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: "Tournament"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-3",
												children: "Sport"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-3",
												children: "Status"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3 text-right",
												children: "Matches"
											})
										]
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-800/70",
										children: data.tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "transition-colors hover:bg-slate-800/40",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-4 py-3.5 font-semibold text-white",
													children: t.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-3.5 text-slate-400",
													children: t.sportType
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-3.5",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-flex rounded-md bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-300",
														children: t.status
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-4 py-3.5 text-right font-mono font-bold tabular-nums text-white",
													children: t.matchCount
												})
											]
										}, t.id))
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "border-t border-slate-800 px-4 py-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] text-slate-500",
									children: "Tournament access is managed by your administrator."
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "xl:col-span-5 overflow-hidden rounded-2xl border border-slate-800 bg-[#111C30]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 border-b border-slate-800 p-4 sm:px-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "h-4 w-4 text-emerald-400" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold text-white",
								children: "Broadcast Permissions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-500",
								children: "Your assigned access and privileges"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4",
							children: data.scope.allAccess ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-bold text-emerald-300",
										children: "Full Broadcast Access"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-2 text-xs leading-relaxed text-slate-400",
									children: "Your administrative role grants broadcast supervision access across all matches."
								})]
							}) : data.assignments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs leading-relaxed text-slate-400",
								children: "No direct BroadcastAssignment entries recorded yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "max-h-80 space-y-2.5 overflow-y-auto pr-1",
								children: data.assignments.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-800 bg-slate-950/40 p-3.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-bold uppercase tracking-wide text-white",
												children: [a.scopeType, " Scope"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `rounded-md px-2 py-1 text-[9px] font-bold ${a.status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-400" : a.status === "SUSPENDED" ? "bg-amber-500/10 text-amber-400" : "bg-red-500/10 text-red-400"}`,
												children: a.status
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500",
												children: "Permissions"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap gap-1.5",
												children: (a.permissions || []).length > 0 ? a.permissions.map((permission) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-medium text-slate-300",
													children: permission
												}, permission)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] text-slate-400",
													children: "Standard"
												})
											})]
										}),
										a.assignedByName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-3 border-t border-slate-800 pt-2 text-[10px] text-slate-500",
											children: ["Assigned by ", a.assignedByName]
										})
									]
								}, a.id))
							})
						})]
					})]
				}),
				completedMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "flex items-center gap-2 text-base font-bold text-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 text-emerald-400" }), "Recently Completed Broadcasts"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-500",
							children: "Your recent broadcast history"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-400",
							children: completedMatches.length
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-3",
						children: completedMatches.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchRowCard, {
							item,
							completed: true
						}, `done-${item.id}`))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-slate-800 pt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] text-slate-500",
						children: "MaidanLive Broadcast Management"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-[10px] text-slate-500",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-3.5 w-3.5 text-emerald-500" }), "Dashboard data loaded successfully"]
					})]
				})
			] })
		]
	});
}
export { BroadcasterDashboardPage };
