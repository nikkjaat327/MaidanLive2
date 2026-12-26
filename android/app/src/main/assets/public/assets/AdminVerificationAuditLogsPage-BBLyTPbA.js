import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, ai as ChevronUp, ci as ChevronDown, ht as Search, ot as ShieldCheck } from "./icons-vendor-BrH_wgPl.js";
import { A as EmptyState, Mt as academyService, P as TableSkeleton, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as UpdatedFieldsDiffPanel } from "./UpdatedFieldsDiffPanel-DSJjn3aN.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/pages/admin/AdminVerificationAuditLogsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminVerificationAuditLogsPage() {
	const [entityType, setEntityType] = (0, import_react.useState)("ALL");
	const [search, setSearch] = (0, import_react.useState)("");
	const [logs, setLogs] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [expandedLogIds, setExpandedLogIds] = (0, import_react.useState)({});
	const loadLogs = (0, import_react.useCallback)(async () => {
		setLoading(true);
		setError(null);
		try {
			const list = await academyService.adminListVerificationAuditLogs({
				entityType,
				...search.trim() ? { search: search.trim() } : {},
				limit: 150
			});
			setLogs(list);
		} catch (err) {
			setError(extractApiError(err, "Unable to load verification audit logs."));
		} finally {
			setLoading(false);
		}
	}, [entityType, search]);
	(0, import_react.useEffect)(() => {
		loadLogs();
	}, [loadLogs]);
	const toggleExpand = (id) => {
		setExpandedLogIds((prev) => ({
			...prev,
			[id]: !prev[id]
		}));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold text-slate-900",
				children: "Verification & Update Audit Logs"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-slate-500 mt-1",
				children: "Immutable log of all player, tournament organiser, academy, and team updates, approvals, and restricted ID document views."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col lg:flex-row lg:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1.5",
					children: [
						{
							id: "ALL",
							label: "All Events"
						},
						{
							id: "PLAYER_PROFILE",
							label: "Players"
						},
						{
							id: "PLAYER_ACHIEVEMENT",
							label: "Achievements"
						},
						{
							id: "ACADEMY",
							label: "Academies"
						},
						{
							id: "TOURNAMENT_ORGANISER",
							label: "Tournament Organisers"
						},
						{
							id: "TEAM",
							label: "Teams"
						},
						{
							id: "RESTRICTED_DOC",
							label: "Restricted Docs"
						}
					].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-pressed": entityType === tab.id,
						onClick: () => setEntityType(tab.id),
						className: `min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${entityType === tab.id ? "bg-[#EA580C] text-white" : "text-slate-600 hover:bg-slate-100"}`,
						children: tab.label
					}, tab.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						placeholder: "Filter by actor, action, or remarks...",
						className: "min-h-[44px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-full lg:w-72"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 8 }) : logs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-6 h-6" }),
				title: "No audit events found",
				description: "Verification decisions, entity updates, and restricted document accesses will appear here automatically."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3 md:hidden",
					children: logs.map((log) => {
						const changedFields = Array.isArray(log.metadata?.changedFields) ? log.metadata.changedFields : [];
						const isExpanded = Boolean(expandedLogIds[log.id]);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-bold",
										children: log.entityType
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-slate-500 tabular-nums",
										children: new Date(log.createdAt).toLocaleString()
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-sm text-slate-900",
									children: log.action
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-slate-600",
									children: [
										"By ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-800",
											children: log.actorName
										}),
										" (",
										log.actorRole,
										")"
									]
								}),
								(log.previousStatus || log.newStatus) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs font-mono text-slate-600",
									children: [
										log.previousStatus || "—",
										" → ",
										log.newStatus || "—"
									]
								}),
								log.remarks && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs text-slate-700",
									children: log.remarks
								}),
								changedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2 pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => toggleExpand(log.id),
										className: "w-full min-h-[44px] inline-flex items-center justify-between px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											changedFields.length,
											" Updated Field",
											changedFields.length === 1 ? "" : "s"
										] }), isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4" })]
									}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
										diffs: changedFields,
										title: "Changed Fields Recorded",
										accent: "sky"
									})]
								})
							]
						}, `m-${log.id}`);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 border-b border-slate-200 text-left uppercase text-slate-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Timestamp"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Entity"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Action"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Actor"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Transition"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Updated Fields / Remarks"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: logs.map((log) => {
									const changedFields = Array.isArray(log.metadata?.changedFields) ? log.metadata.changedFields : [];
									const isExpanded = Boolean(expandedLogIds[log.id]);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 px-4 text-slate-500 whitespace-nowrap tabular-nums",
												children: new Date(log.createdAt).toLocaleString()
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 px-4",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold",
													children: log.entityType
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-3 px-4 font-bold text-slate-900",
												children: log.action
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3 px-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-slate-800",
														children: log.actorName
													}),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-slate-400",
														children: [
															"(",
															log.actorRole,
															")"
														]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3 px-4 font-mono text-slate-600",
												children: [
													log.previousStatus || "—",
													" → ",
													log.newStatus || "—"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-3 px-4 text-slate-600 max-w-md space-y-1.5",
												children: [log.remarks && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "break-words",
													children: log.remarks
												}), changedFields.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-1.5",
													children: [
														changedFields.slice(0, 3).map((cf, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900 text-[10px] font-semibold",
															children: cf.label
														}, `${cf.field}-${idx}`)),
														changedFields.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-[10px] text-slate-500 font-semibold",
															children: [
																"+",
																changedFields.length - 3,
																" more"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => toggleExpand(log.id),
															className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isExpanded ? "Hide Diffs" : "View Diffs" }), isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3 h-3" })]
														})
													]
												}) : !log.remarks && "—"]
											})
										]
									}, log.id), isExpanded && changedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
										className: "bg-slate-50/70",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											colSpan: 6,
											className: "p-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
												diffs: changedFields,
												title: `Field Changes — ${log.action}`,
												accent: "sky"
											})
										})
									}, `${log.id}-diffs`)] });
								})
							})]
						})
					})
				})]
			})
		]
	});
}
export { AdminVerificationAuditLogsPage };
