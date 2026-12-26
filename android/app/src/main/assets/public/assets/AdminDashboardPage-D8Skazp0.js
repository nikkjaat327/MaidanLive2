import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Dt as Radio, Fi as Award, Gr as Clock3, J as Sparkles, Jr as ClipboardCheck, Q as SlidersHorizontal, Qi as Activity, Ri as ArrowUpRight, b as UserCheck, h as Users, oi as ChevronRight, ot as ShieldCheck, q as SquarePlay, qn as HeartPulse, ri as CircleCheck, vi as CalendarDays, xi as Building2, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { N as ListSkeleton, Nr as usePullToRefresh, Vt as TeamAvatar, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { r as useAdminDashboardQuery } from "./useAdminQueries-2YMXyKtF.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
// src/components/admin/AdminQuickStatsWidget.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatTournamentStatusLabel(status) {
	switch (String(status || "").toUpperCase()) {
		case "ONGOING": return "Ongoing";
		case "UPCOMING": return "Upcoming";
		case "COMPLETED": return "Completed";
		default: return status || "Active";
	}
}
function AdminQuickStatsWidget({ quickStats, loading = false, fallbackTeamsCount = 0, fallbackTournamentsCount = 0 }) {
	const [filter, setFilter] = (0, import_react.useState)("ALL");
	const activeRegs = quickStats?.activeTournamentRegistrationsCount ?? 0;
	const pendingRegs = quickStats?.pendingRegistrationsCount ?? 0;
	const approvedRegs = quickStats?.approvedRegistrationsCount ?? 0;
	const openTournaments = quickStats?.openRegistrationTournamentsCount ?? 0;
	const activeTournaments = quickStats?.activeTournamentsCount ?? fallbackTournamentsCount;
	const participatingTeams = quickStats?.totalParticipatingTeams ?? 0;
	const activeParticipatingTeams = quickStats?.activeParticipatingTeamsCount ?? 0;
	const clubTeamsCount = quickStats?.totalRegisteredTeams ?? fallbackTeamsCount;
	const rows = quickStats?.activeTournamentSummaries ?? [];
	const filteredRows = (0, import_react.useMemo)(() => {
		if (filter === "PENDING") return rows.filter((r) => r.pendingCount > 0);
		if (filter === "OPEN") return rows.filter((r) => r.registrationOpen);
		return rows;
	}, [rows, filter]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Quick Stats",
		className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-bold text-slate-900",
						children: "Quick Stats"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: "Active tournament registrations and participating teams across live events."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/registrations",
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardCheck, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Registration Queue" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/teams",
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 text-slate-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Teams" })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 border-t border-slate-200",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-5 space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 text-xs font-medium text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Active Tournament Registrations" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono tabular-nums text-slate-400",
								children: loading ? "—" : `${activeTournaments} active tournament${activeTournaments === 1 ? "" : "s"}`
							})]
						}),
						loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-8 w-24 bg-slate-100 rounded animate-pulse" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900",
							children: activeRegs
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono tabular-nums",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: pendingRegs > 0 ? "font-semibold text-amber-700" : "",
									children: ["Pending Review: ", loading ? "—" : pendingRegs]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									className: "text-slate-300",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-emerald-700",
									children: ["Approved: ", loading ? "—" : approvedRegs]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									className: "text-slate-300",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Open Reg: ", loading ? "—" : openTournaments] })
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-5 space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 text-xs font-medium text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Participating Teams" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono tabular-nums text-slate-400",
								children: loading ? "—" : `${clubTeamsCount} total club team${clubTeamsCount === 1 ? "" : "s"}`
							})]
						}),
						loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-8 w-24 bg-slate-100 rounded animate-pulse" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#EA580C]",
							children: participatingTeams
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono tabular-nums",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["In Active Tournaments: ", loading ? "—" : activeParticipatingTeams] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									className: "text-slate-300",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["All Club Rosters: ", loading ? "—" : clubTeamsCount] })
							]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-t border-slate-200",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-3 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 border-b border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-semibold text-slate-700",
						children: "Active Tournaments Breakdown"
					}), rows.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "tablist",
						"aria-label": "Filter active tournaments",
						className: "flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg",
						children: [
							{
								id: "ALL",
								label: "All Active"
							},
							{
								id: "PENDING",
								label: "Pending Review"
							},
							{
								id: "OPEN",
								label: "Reg Open"
							}
						].map((tab) => {
							const active = filter === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								role: "tab",
								"aria-selected": active,
								onClick: () => setFilter(tab.id),
								className: `px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${active ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
								children: tab.label
							}, tab.id);
						})
					})]
				}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-4 space-y-2 animate-pulse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-10 bg-slate-100 rounded-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-10 bg-slate-100 rounded-lg" })]
				}) : filteredRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: rows.length === 0 ? "No active tournaments found yet. Launch a tournament to start collecting team registrations." : "No active tournaments match the selected filter." }), rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/tournaments",
						className: "min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Tournaments" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3.5 h-3.5" })]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100",
					children: filteredRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: `/admin/registrations?tournamentId=${row.id}`,
						className: "px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-900 truncate",
								children: row.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.sportType }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTournamentStatusLabel(row.status) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.registrationOpen ? "Registration Open" : "Registration Closed" })
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-slate-700",
									children: ["Regs: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-900",
										children: row.totalRegistrations
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: row.pendingCount > 0 ? "text-amber-700 font-semibold" : "text-slate-500",
									children: ["Pending: ", row.pendingCount]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-slate-700",
									children: ["Teams: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-[#EA580C]",
										children: row.participatingTeamsCount
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-4 h-4 text-slate-400" })
							]
						})]
					}, row.id))
				})]
			})
		]
	});
}
// src/components/admin/AdminRecentPlayerRegistrationsTable.tsx
function getStatusMeta(status) {
	const normalized = String(status || "").toUpperCase();
	if (normalized === "APPROVED") return {
		label: "Approved",
		dotClass: "bg-emerald-600",
		textClass: "text-emerald-700"
	};
	if (normalized === "REJECTED") return {
		label: "Rejected",
		dotClass: "bg-red-600",
		textClass: "text-red-700"
	};
	if (normalized === "ADDITIONAL_INFO_REQUIRED") return {
		label: "Info Required",
		dotClass: "bg-amber-600",
		textClass: "text-amber-700"
	};
	if (normalized === "UNDER_REVIEW") return {
		label: "Under Review",
		dotClass: "bg-sky-600",
		textClass: "text-sky-700"
	};
	return {
		label: "Pending Verification",
		dotClass: "bg-amber-600",
		textClass: "text-amber-700"
	};
}
function formatSubmittedDate(isoString) {
	if (!isoString) return "—";
	const parsed = new Date(isoString);
	if (Number.isNaN(parsed.getTime())) return "—";
	return parsed.toLocaleDateString(void 0, {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function AdminRecentPlayerRegistrationsTable({ rows = [], loading = false }) {
	const entries = rows.slice(0, 5);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Recent Player Registrations",
		className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base font-bold text-slate-900",
						children: "Recent Player Registrations"
					}), !loading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-slate-500 font-mono tabular-nums",
						children: ["Last ", entries.length]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 mt-0.5",
					children: "Latest 5 athlete registration entries for quick verification access."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/admin/player-registrations",
				className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-[#EA580C]" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View All Registrations" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3.5 h-3.5 text-slate-400" })
				]
			})]
		}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "p-4 space-y-2.5 animate-pulse",
			children: [
				0,
				1,
				2,
				3,
				4
			].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-11 bg-slate-100 rounded-lg" }, idx))
		}) : entries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "No player registration entries found yet. New athlete KYC & Player ID submissions will appear here." }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/admin/player-registrations",
				className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Verification Queue" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3.5 h-3.5" })]
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "md:hidden divide-y divide-slate-100",
			children: entries.map((row) => {
				const statusMeta = getStatusMeta(row.approvalStatus);
				const location = [row.city, row.state].filter(Boolean).join(", ") || "Location —";
				const sportsLabel = row.sports.length > 0 ? row.sports.join(", ") : "No sport listed";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-4 space-y-3 hover:bg-slate-50 transition-colors",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: row.fullName,
									logoUrl: resolveApiMediaUrl(row.profilePhotoUrl),
									size: "sm"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-slate-900 truncate",
										children: row.fullName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500 font-mono tabular-nums truncate",
										children: [row.uniquePlayerId || "Pending ID", row.lastUpdatedFieldsCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-amber-700 font-semibold",
											children: [
												" ",
												"· Updated (",
												row.lastUpdatedFieldsCount,
												")"
											]
										})]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusMeta.textClass}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: statusMeta.label })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "truncate",
								children: [
									sportsLabel,
									" · ",
									location
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono tabular-nums text-slate-400 shrink-0",
								children: formatSubmittedDate(row.submittedAt)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/admin/player-registrations/${row.id}`,
							className: "w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Inspect & Verify" })]
						})
					]
				}, row.id);
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hidden md:block overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					className: "bg-slate-50/80 border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "py-2.5 px-5 font-semibold",
							children: "Player"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "py-2.5 px-4 font-semibold",
							children: "Sport & City"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "py-2.5 px-4 font-semibold",
							children: "Status"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "py-2.5 px-4 font-semibold text-right",
							children: "Submitted"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "py-2.5 px-5 font-semibold text-right",
							children: "Verify"
						})
					] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
					className: "divide-y divide-slate-100",
					children: entries.map((row) => {
						const statusMeta = getStatusMeta(row.approvalStatus);
						const location = [row.city, row.state].filter(Boolean).join(", ") || "—";
						const sportsLabel = row.sports.length > 0 ? row.sports.join(", ") : "—";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "hover:bg-slate-50 transition-colors",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
											name: row.fullName,
											logoUrl: resolveApiMediaUrl(row.profilePhotoUrl),
											size: "sm"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-900 truncate",
												children: row.fullName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: row.uniquePlayerId ? "text-emerald-700 font-semibold" : "",
													children: row.uniquePlayerId || "Pending ID"
												}), row.lastUpdatedFieldsCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													className: "text-slate-300",
													children: "·"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-amber-700 font-semibold",
													children: [
														row.lastUpdatedFieldsCount,
														" field edit",
														row.lastUpdatedFieldsCount === 1 ? "" : "s"
													]
												})] })]
											})]
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-xs text-slate-600 max-w-[260px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-medium text-slate-800 truncate",
										children: sportsLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-500 truncate mt-0.5",
										children: location
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${statusMeta.textClass}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: statusMeta.label })]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 text-right text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap",
									children: formatSubmittedDate(row.submittedAt)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-5 text-right",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/admin/player-registrations/${row.id}`,
										className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Inspect" })]
									})
								})
							]
						}, row.id);
					})
				})]
			})
		})] })]
	});
}
// src/pages/admin/AdminDashboardPage.tsx
function AdminDashboardPage() {
	const { adminId } = useViewerScope();
	const queryClient = useQueryClient();
	const dashboardQuery = useAdminDashboardQuery(adminId, Boolean(adminId));
	const stats = dashboardQuery.data?.stats ?? null;
	const activity = dashboardQuery.data?.recentActivity ?? [];
	const recentPlayerRegistrations = dashboardQuery.data?.recentPlayerRegistrations ?? dashboardQuery.data?.stats?.recentPlayerRegistrations ?? [];
	const loading = dashboardQuery.isLoading && !dashboardQuery.data;
	const [dismissedError, setDismissedError] = (0, import_react.useState)(false);
	const error = !dismissedError && dashboardQuery.isError ? extractApiError(dashboardQuery.error, "Failed to load dashboard statistics.") : null;
	const setError = (0, import_react.useCallback)((val) => {
		if (val === null) setDismissedError(true);
	}, []);
	const loadStats = (0, import_react.useCallback)(async () => {
		if (!adminId) return;
		setDismissedError(false);
		await queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboard(adminId) });
	}, [adminId, queryClient]);
	usePullToRefresh(loadStats);
	useScrollRestoration("admin-dashboard", { ready: !loading });
	const cards = [
		{
			label: "Total Streams",
			value: stats?.totalStreams ?? 0,
			icon: Radio,
			iconBg: "bg-slate-100",
			iconColor: "text-slate-600",
			valueColor: "text-slate-900"
		},
		{
			label: "Currently Live",
			value: stats?.liveStreams ?? 0,
			icon: Activity,
			iconBg: "bg-red-50",
			iconColor: "text-red-600",
			valueColor: "text-red-600",
			live: true
		},
		{
			label: "Ended Streams",
			value: stats?.endedStreams ?? 0,
			icon: Radio,
			iconBg: "bg-slate-100",
			iconColor: "text-slate-500",
			valueColor: "text-slate-800"
		},
		{
			label: "Published Replays",
			value: stats?.publishedReplays ?? 0,
			icon: SquarePlay,
			iconBg: "bg-emerald-50",
			iconColor: "text-emerald-600",
			valueColor: "text-emerald-700"
		},
		{
			label: "Tournaments",
			value: stats?.tournamentsCount ?? 0,
			icon: Trophy,
			iconBg: "bg-orange-50",
			iconColor: "text-orange-600",
			valueColor: "text-slate-900"
		},
		{
			label: "Teams",
			value: stats?.teamsCount ?? 0,
			icon: Users,
			iconBg: "bg-blue-50",
			iconColor: "text-blue-600",
			valueColor: "text-slate-900"
		},
		{
			label: "Players",
			value: stats?.playersCount ?? 0,
			icon: UserCheck,
			iconBg: "bg-indigo-50",
			iconColor: "text-indigo-600",
			valueColor: "text-slate-900"
		},
		{
			label: "Upcoming Streams",
			value: stats?.upcomingStreams ?? 0,
			icon: CalendarDays,
			iconBg: "bg-amber-50",
			iconColor: "text-amber-600",
			valueColor: "text-slate-900"
		}
	];
	const quickActions = [
		{
			to: "/admin/tournaments",
			label: "Create Tournament",
			desc: "Launch and manage tournaments",
			icon: Trophy,
			tone: "text-orange-600",
			bg: "bg-orange-50"
		},
		{
			to: "/admin/live-streams",
			label: "Broadcasts & Streams",
			desc: "Schedule and manage live feeds",
			icon: Radio,
			tone: "text-red-600",
			bg: "bg-red-50"
		},
		{
			to: "/admin/scoreboard",
			label: "Live Score Console",
			desc: "Update scores and commentary",
			icon: SlidersHorizontal,
			tone: "text-emerald-600",
			bg: "bg-emerald-50"
		},
		{
			to: "/admin/match-health",
			label: "Match Health Monitor",
			desc: "Monitor stream and scorer status",
			icon: HeartPulse,
			tone: "text-rose-600",
			bg: "bg-rose-50"
		},
		{
			to: "/admin/registrations",
			label: "Registration Queue",
			desc: "Review team registrations",
			icon: ClipboardCheck,
			tone: "text-amber-600",
			bg: "bg-amber-50"
		},
		{
			to: "/admin/teams",
			label: "Teams & Squads",
			desc: "Manage clubs and team rosters",
			icon: Users,
			tone: "text-sky-600",
			bg: "bg-sky-50"
		},
		{
			to: "/admin/players",
			label: "Players & Eligibility",
			desc: "Manage player profiles and eligibility",
			icon: UserCheck,
			tone: "text-indigo-600",
			bg: "bg-indigo-50"
		},
		{
			to: "/admin/player-registrations",
			label: "Player ID Approvals",
			desc: "Verify athlete IDs and documents",
			icon: ShieldCheck,
			tone: "text-orange-600",
			bg: "bg-orange-50"
		},
		{
			to: "/admin/academies",
			label: "Sports Academies",
			desc: "Review and manage academies",
			icon: Building2,
			tone: "text-blue-600",
			bg: "bg-blue-50"
		},
		{
			to: "/admin/sponsors",
			label: "Sponsors & Overlays",
			desc: "Manage sponsor banners and overlays",
			icon: Award,
			tone: "text-purple-600",
			bg: "bg-purple-50"
		},
		{
			to: "/broadcast/overlay?section=events",
			label: "Event Animations",
			desc: "Configure broadcast animations and styles",
			icon: Sparkles,
			tone: "text-cyan-600",
			bg: "bg-cyan-50",
			pro: true
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-full space-y-6 sm:space-y-7 pb-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 mb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-1.5 w-1.5 rounded-full bg-orange-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600",
								children: "MaidanLive Administration"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900",
							children: "Broadcast Overview"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-500 mt-1.5 max-w-2xl",
							children: "Manage tournaments, live broadcasts, scoreboards and participating teams from one place."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/scoreboard",
						className: "flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4" }), "Live Score Control"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/live-streams",
						className: "flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 shadow-sm shadow-red-200 transition-all",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4" }),
							"Manage Live Streams",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-4 h-4" })
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminQuickStatsWidget, {
				quickStats: stats?.quickStats,
				loading,
				fallbackTeamsCount: stats?.teamsCount ?? 0,
				fallbackTournamentsCount: stats?.tournamentsCount ?? 0
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-bold text-slate-900",
						children: "Platform Statistics"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: "Overview of your broadcasting platform"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5" }), "Dashboard metrics"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3",
					children: cards.map((card) => {
						const Icon = card.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `group relative overflow-hidden rounded-2xl border bg-white p-3.5 sm:p-5 transition-all duration-200 hover:shadow-md ${card.live ? "border-red-100 hover:border-red-200" : "border-slate-200 hover:border-slate-300"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `flex h-9 w-9 items-center justify-center rounded-xl ${card.iconBg}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `h-4 w-4 ${card.iconColor}` })
										}),
										card.live && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" }), "LIVE"]
										}),
										!card.live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "h-4 w-4 text-slate-300 transition-colors group-hover:text-slate-500" })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs sm:text-sm font-medium text-slate-500",
										children: card.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${card.valueColor}`,
										children: loading ? "—" : card.value.toLocaleString()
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-bold text-slate-900",
						children: "Recent Player Registrations"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: "Latest athlete registration activity"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/player-registrations",
						className: "inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 whitespace-nowrap",
						children: ["View all", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5" })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white border border-slate-200 rounded-2xl overflow-hidden",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminRecentPlayerRegistrationsTable, {
						rows: recentPlayerRegistrations,
						loading
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-bold text-slate-900",
						children: "Quick Operations"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: "Access your administration tools"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-medium text-slate-400",
						children: [quickActions.length, " tools"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3",
					children: quickActions.map((act) => {
						const Icon = act.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: act.to,
							className: "group relative flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:border-orange-200 hover:shadow-md hover:shadow-slate-200/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${act.bg} transition-transform duration-200 group-hover:scale-105`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `h-5 w-5 ${act.tone}` })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center flex-wrap gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-bold text-slate-800 group-hover:text-orange-700 transition-colors",
											children: act.label
										}), act.pro && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "rounded-md bg-gradient-to-r from-cyan-50 to-blue-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-cyan-700",
											children: "Pro"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs leading-relaxed text-slate-500",
										children: act.desc
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-orange-500" })
							]
						}, act.to);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "overflow-hidden rounded-2xl border border-slate-200 bg-white",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock3, { className: "h-4 w-4 text-slate-600" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-bold text-slate-900",
								children: "Recent Admin Activity"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: "Latest administrative actions"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600",
							children: [activity.length, " events"]
						})]
					}),
					loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListSkeleton, { count: 4 })
					}) : activity.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center justify-center px-5 py-12 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-5 w-5 text-slate-400" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "mt-3 text-sm font-semibold text-slate-800",
								children: "No activity yet"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 max-w-xs text-xs leading-relaxed text-slate-500",
								children: "Administrative actions will appear here when you start managing tournaments and broadcasts."
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-slate-100",
						children: activity.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 text-slate-500" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm font-semibold text-slate-800",
										children: [
											item.action,
											" ",
											item.details && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-normal text-slate-500",
												children: ["· ", item.details]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-500",
										children: [
											item.actorName,
											" (",
											item.actorRole,
											")",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300",
												children: "•"
											}),
											item.resourceType
										]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "pl-11 text-[11px] font-medium tabular-nums text-slate-400 sm:pl-0 sm:text-right",
								children: new Date(item.createdAt).toLocaleString()
							})]
						}, item._id))
					}),
					activity.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-t border-slate-100 bg-slate-50/50 px-5 py-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-400",
							children: "Showing recent administrative activity"
						})
					})
				]
			})
		]
	});
}
export { AdminDashboardPage };
