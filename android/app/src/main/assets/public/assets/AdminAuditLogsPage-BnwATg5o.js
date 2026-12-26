import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, ai as ChevronUp, ci as ChevronDown, ht as Search, qr as ClipboardList } from "./icons-vendor-BrH_wgPl.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, P as TableSkeleton, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/pages/admin/AdminAuditLogsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminAuditLogsPage() {
	const [logs, setLogs] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [search, setSearch] = (0, import_react.useState)("");
	const [resourceType, setResourceType] = (0, import_react.useState)("");
	const [actionFilter, setActionFilter] = (0, import_react.useState)("");
	const [expandedId, setExpandedId] = (0, import_react.useState)(null);
	const loadLogs = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const data = await entityService.getActivityLogs({
				search: search.trim() || void 0,
				resourceType: resourceType || void 0,
				action: actionFilter.trim() || void 0,
				limit: 120
			});
			setLogs(data);
		} catch (err) {
			setError(extractApiError(err, "Failed to load audit logs."));
		} finally {
			setLoading(false);
		}
	}, [
		search,
		resourceType,
		actionFilter
	]);
	(0, import_react.useEffect)(() => {
		loadLogs();
	}, [loadLogs]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
				children: "Administrative Audit Logs"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-slate-500 mt-1",
				children: "Immutable trail of administrative actions, score corrections, fixture edits, and moderation actions with before/after value snapshots."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: search,
							onChange: (e) => setSearch(e.target.value),
							placeholder: "Search actor, details, or action...",
							className: "w-full min-h-[40px] pl-9 pr-3 text-sm border border-slate-300 rounded-lg"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: resourceType,
						onChange: (e) => setResourceType(e.target.value),
						className: "min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "All Resource Types"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "LiveStream",
								children: "LiveStream"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "LiveScore",
								children: "LiveScore"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Tournament",
								children: "Tournament"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Fixture",
								children: "Fixture"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Team",
								children: "Team"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Player",
								children: "Player"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Venue",
								children: "Venue"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "Sponsor",
								children: "Sponsor"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "ChatMessage",
								children: "ChatMessage"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "MatchReport",
								children: "MatchReport"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "User",
								children: "User"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: actionFilter,
						onChange: (e) => setActionFilter(e.target.value),
						placeholder: "Filter by action (e.g. SCORE_CORRECTION)",
						className: "min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 6 }) : logs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "w-6 h-6" }),
				title: "No matching audit log entries",
				description: "Administrative actions, score corrections, and moderation events will be logged here."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Timestamp"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Actor"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Action"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Resource"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Details"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Diff"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-xs",
						children: logs.map((log) => {
							const hasDiff = Boolean(log.previousValue || log.newValue);
							const expanded = expandedId === log._id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 font-mono text-slate-500 whitespace-nowrap",
										children: new Date(log.createdAt).toLocaleString()
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-semibold text-slate-900",
											children: log.actorName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] text-slate-500",
											children: log.actorRole
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 font-mono font-semibold text-slate-800",
										children: log.action
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-slate-600",
										children: log.resourceType
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-slate-700 max-w-md",
										children: log.details || "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-right",
										children: hasDiff ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setExpandedId(expanded ? null : log._id),
											className: "inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: expanded ? "Hide" : "Inspect" }), expanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5" })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-400",
											children: "—"
										})
									})
								]
							}, log._id), expanded && hasDiff && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
								className: "bg-slate-50/80",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									colSpan: 6,
									className: "p-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 md:grid-cols-2 gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-semibold text-slate-500 uppercase mb-1",
											children: "Previous Value"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
											className: "p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono overflow-x-auto max-h-48",
											children: log.previousValue ? JSON.stringify(log.previousValue, null, 2) : "null"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-semibold text-slate-500 uppercase mb-1",
											children: "New Value"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
											className: "p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono overflow-x-auto max-h-48",
											children: log.newValue ? JSON.stringify(log.newValue, null, 2) : "null"
										})] })]
									})
								})
							}, `${log._id}-diff`)] });
						})
					})]
				})
			})
		]
	});
}
export { AdminAuditLogsPage };
