import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Gn as History, Wr as Clock, ht as Search, mn as MapPin, ot as ShieldCheck, xi as Building2, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { t as useAdminAcademiesQuery } from "./useAdminQueries-opNF4hvK.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { A as EmptyState, P as TableSkeleton, Vt as TeamAvatar, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
// src/pages/admin/AdminAcademyManagementPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var VALID_STATUS_FILTERS = /* @__PURE__ */ new Set([
	"ALL",
	"PENDING",
	"PENDING_APPROVAL",
	"UNDER_REVIEW",
	"INFO_REQUIRED",
	"PENDING_UPDATES",
	"APPROVED",
	"REJECTED",
	"SUSPENDED"
]);
function normalizeStatusParam(raw) {
	const upper = String(raw || "").trim().toUpperCase();
	if (upper === "ADDITIONAL_INFO_REQUIRED") return "INFO_REQUIRED";
	if (VALID_STATUS_FILTERS.has(upper)) return upper;
	return "PENDING";
}
function statusBadgeClass(status) {
	switch (status) {
		case "APPROVED": return "bg-emerald-100 text-emerald-800";
		case "REJECTED": return "bg-red-100 text-red-800";
		case "SUSPENDED": return "bg-slate-200 text-slate-800";
		case "UNDER_REVIEW": return "bg-sky-100 text-sky-800";
		default: return "bg-amber-100 text-amber-800";
	}
}
function AdminAcademyManagementPage() {
	const { adminId } = useViewerScope();
	const [searchParams, setSearchParams] = useSearchParams();
	const statusTab = normalizeStatusParam(searchParams.get("status"));
	const [search, setSearch] = (0, import_react.useState)("");
	const academiesQuery = useAdminAcademiesQuery(adminId, statusTab, search);
	const academies = academiesQuery.data?.academies ?? [];
	const counts = academiesQuery.data?.counts ?? {
		all: 0,
		pending: 0,
		pendingApproval: 0,
		underReview: 0,
		infoRequired: 0,
		approved: 0,
		rejected: 0,
		suspended: 0,
		pendingUpdates: 0
	};
	const loading = academiesQuery.isLoading && !academiesQuery.data;
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (academiesQuery.isError) setError(extractApiError(academiesQuery.error, "Unable to load academy registrations."));
		else if (academiesQuery.data) setError(null);
	}, [
		academiesQuery.isError,
		academiesQuery.error,
		academiesQuery.data
	]);
	const handleSelectStatus = (nextStatus) => {
		const next = new URLSearchParams(searchParams);
		if (nextStatus === "PENDING") next.delete("status");
		else next.set("status", nextStatus);
		setSearchParams(next, { replace: true });
	};
	useScrollRestoration(`admin-academies-${statusTab}`, { ready: !loading });
	const filterTabs = [
		{
			id: "PENDING",
			label: "Pending Queue",
			count: counts.pending
		},
		{
			id: "PENDING_APPROVAL",
			label: "New",
			count: counts.pendingApproval
		},
		{
			id: "UNDER_REVIEW",
			label: "Under Review",
			count: counts.underReview
		},
		{
			id: "INFO_REQUIRED",
			label: "Info Required",
			count: counts.infoRequired
		},
		{
			id: "PENDING_UPDATES",
			label: "Pending Edits",
			count: counts.pendingUpdates
		},
		{
			id: "APPROVED",
			label: "Approved",
			count: counts.approved
		},
		{
			id: "REJECTED",
			label: "Rejected",
			count: counts.rejected
		},
		{
			id: "SUSPENDED",
			label: "Suspended",
			count: counts.suspended
		},
		{
			id: "ALL",
			label: "All",
			count: counts.all
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold text-slate-900",
					children: "Sports Academy Verification & Management"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Review academy listings, verify owner identity documents, and approve profile updates before publishing."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/admin/verification-audit-logs",
					className: "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap hover:bg-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-4 h-4" }), "Verification Audit Logs"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1",
					children: filterTabs.map((tab) => {
						const showDot = (tab.id === "PENDING" || tab.id === "PENDING_APPROVAL" || tab.id === "UNDER_REVIEW" || tab.id === "INFO_REQUIRED" || tab.id === "PENDING_UPDATES") && tab.count > 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": statusTab === tab.id,
							onClick: () => handleSelectStatus(tab.id),
							className: `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${statusTab === tab.id ? "bg-[#EA580C] text-white" : "text-slate-600 hover:bg-slate-100"}`,
							children: [
								showDot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${statusTab === tab.id ? "bg-white" : "bg-[#EA580C]"}` }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono opacity-80 tabular-nums",
									children: [
										"(",
										tab.count,
										")"
									]
								})
							]
						}, tab.id);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						placeholder: "Search academy, owner, city, sport...",
						className: "min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-64"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 6 }) : academies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-6 h-6" }),
				title: "No academies in this queue",
				description: "Switch status filter or wait for new sports academy registrations."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3 md:hidden",
					children: academies.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-2xl p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
										name: a.name,
										logoUrl: resolveApiMediaUrl(a.logoUrl || a.coverImageUrl),
										size: "sm"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-bold text-slate-900 truncate",
											children: a.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-xs text-slate-500 truncate",
											children: [
												a.ownerManagerName,
												" · ",
												a.city,
												", ",
												a.state
											]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeClass(a.approvalStatus)}`,
									children: a.approvalStatus.replace(/_/g, " ")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5 text-[11px]",
								children: [
									a.hasPendingReverification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 font-bold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), "Pending Edits"]
									}),
									(a.lastUpdatedFieldsCount || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold",
										children: [
											"Updated (",
											a.lastUpdatedFieldsCount,
											" fields)"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-600",
										children: a.sports.join(", ") || "No sports"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/admin/academies/${a.id}`,
								className: "w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }), "Inspect & Review"]
							})
						]
					}, `m-${a.id}`))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Academy"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Owner / Contact"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Location"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Sports"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Owner ID"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Status"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4 text-right",
										children: "Action"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: academies.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: a.name,
													logoUrl: resolveApiMediaUrl(a.logoUrl || a.coverImageUrl),
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "font-bold text-slate-900 flex flex-wrap items-center gap-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "truncate",
																children: a.name
															}),
															a.hasPendingReverification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-2.5 h-2.5" }), "Edits Pending"]
															}),
															(a.lastUpdatedFieldsCount || 0) > 0 && !a.hasPendingReverification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold",
																children: [
																	"Updated (",
																	a.lastUpdatedFieldsCount,
																	")"
																]
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "text-xs text-slate-500",
														children: [
															a.imagesCount,
															" gallery photos ·",
															" ",
															a.admissionOpen ? "Admissions Open" : "Admissions Closed"
														]
													})]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-semibold text-slate-900",
												children: a.ownerManagerName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-mono text-slate-500",
												children: a.contactMobile
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }),
													a.city,
													", ",
													a.state
												]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs text-slate-700",
											children: a.sports.join(", ") || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs font-mono text-slate-700",
											children: a.verificationMethod === "AADHAAR" ? a.aadhaarMasked || "Masked" : a.alternativeIdMasked || a.verificationMethod || "Verified"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeClass(a.approvalStatus)}`,
												children: a.approvalStatus.replace(/_/g, " ")
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-right",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/admin/academies/${a.id}`,
												className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), "Inspect & Review"]
											})
										})
									]
								}, a.id))
							})]
						})
					})
				})]
			})
		]
	});
}
export { AdminAcademyManagementPage };
