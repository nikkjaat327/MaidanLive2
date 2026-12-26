import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cr as ExternalLink, gr as Flag, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, P as TableSkeleton, d as Modal, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { n as notifyAdminPendingChanged } from "./adminPendingEvents-Cv0pL-kx.js";
import { t as useAdminPendingCounts } from "./useAdminPendingCounts-CDB0G5j8.js";
// src/pages/admin/AdminReportsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var REPORT_STATUSES = [
	"OPEN",
	"IN_REVIEW",
	"RESOLVED",
	"DISMISSED"
];
function AdminReportsPage() {
	const [reports, setReports] = (0, import_react.useState)([]);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("");
	const pendingCounts = useAdminPendingCounts();
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [selectedReport, setSelectedReport] = (0, import_react.useState)(null);
	const [nextStatus, setNextStatus] = (0, import_react.useState)("IN_REVIEW");
	const [resolutionNotes, setResolutionNotes] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const loadReports = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const list = await platformOpsService.listAdminReports(statusFilter || void 0);
			setReports(list);
		} catch (err) {
			setError(extractApiError(err, "Failed to load issue reports."));
		} finally {
			setLoading(false);
		}
	}, [statusFilter]);
	(0, import_react.useEffect)(() => {
		loadReports();
	}, [loadReports]);
	function openTriageModal(rep) {
		setSelectedReport(rep);
		setNextStatus(rep.status === "OPEN" ? "IN_REVIEW" : rep.status);
		setResolutionNotes(rep.resolutionNotes || "");
	}
	async function handleSaveTriage(e) {
		e.preventDefault();
		if (!selectedReport) return;
		try {
			setSaving(true);
			setError(null);
			await platformOpsService.updateAdminReport(selectedReport.id, {
				status: nextStatus,
				resolutionNotes: resolutionNotes.trim()
			});
			setSelectedReport(null);
			setSuccess("Issue report updated.");
			await loadReports();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to update report."));
		} finally {
			setSaving(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Viewer Issue Reports"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Triage stream playback outages, wrong score alerts, audio issues, and chat abuse reports submitted by viewers."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1",
					children: ["", ...REPORT_STATUSES].map((st) => {
						const count = st === "" ? pendingCounts?.reports || 0 : st === "OPEN" ? pendingCounts?.reportsBreakdown?.open || 0 : st === "IN_REVIEW" ? pendingCounts?.reportsBreakdown?.inReview || 0 : 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setStatusFilter(st),
							className: `min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${statusFilter === st ? "bg-[#EA580C] text-white" : "text-slate-600 hover:bg-slate-100"}`,
							children: [
								count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${statusFilter === st ? "bg-white" : "bg-[#EA580C]"}` }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: st ? st.replace(/_/g, " ") : "All Statuses" }),
								count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-[10px] opacity-85",
									children: [
										"(",
										count,
										")"
									]
								})
							]
						}, st || "ALL");
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: success,
				onDismiss: () => setSuccess(null)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : reports.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-6 h-6" }),
				title: "No issue reports found",
				description: statusFilter ? `No reports currently marked as ${statusFilter.replace(/_/g, " ")}.` : "Viewer-submitted stream or score issue reports will appear here."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Category & Stream"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Description"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Reporter"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: reports.map((rep) => {
							const streamObj = typeof rep.liveStreamId === "object" && rep.liveStreamId ? rep.liveStreamId : rep.stream;
							const streamId = typeof rep.liveStreamId === "object" && rep.liveStreamId ? rep.liveStreamId._id : rep.stream?.id || String(rep.liveStreamId || "");
							const streamLabel = streamObj?.matchTitle || (streamObj?.teamAName && streamObj?.teamBName ? `${streamObj.teamAName} vs ${streamObj.teamBName}` : "Match Stream");
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50 align-top",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "inline-block px-2 py-0.5 rounded bg-red-50 text-red-700 font-semibold text-[11px]",
												children: rep.category.replace(/_/g, " ")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mt-1 text-xs font-medium text-slate-900",
												children: streamLabel
											}),
											streamId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/admin/scoreboard/${streamId}`,
												className: "inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline mt-0.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Score Control" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-xs text-slate-700 max-w-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "break-words",
											children: rep.description
										}), rep.resolutionNotes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-emerald-800 bg-emerald-50 px-2 py-1 rounded",
											children: ["Resolution: ", rep.resolutionNotes]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-xs text-slate-600",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-medium text-slate-800",
												children: rep.reporterName || "Viewer"
											}),
											rep.reporterEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-slate-500",
												children: rep.reporterEmail
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] text-slate-400 mt-0.5",
												children: new Date(rep.createdAt).toLocaleString()
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-block px-2 py-0.5 rounded font-semibold ${rep.status === "RESOLVED" ? "bg-emerald-100 text-emerald-800" : rep.status === "IN_REVIEW" ? "bg-amber-100 text-amber-800" : rep.status === "DISMISSED" ? "bg-slate-200 text-slate-600" : "bg-red-100 text-red-700"}`,
											children: rep.status.replace(/_/g, " ")
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-right whitespace-nowrap",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openTriageModal(rep),
											className: "inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Triage" })]
										})
									})
								]
							}, rep.id);
						})
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(selectedReport),
				onClose: () => setSelectedReport(null),
				title: "Triage Viewer Issue Report",
				children: selectedReport && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveTriage,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-semibold text-slate-900",
								children: ["Category: ", selectedReport.category.replace(/_/g, " ")]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-slate-700",
								children: selectedReport.description
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Status"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: nextStatus,
							onChange: (e) => setNextStatus(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: REPORT_STATUSES.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: st,
								children: st.replace(/_/g, " ")
							}, st))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Resolution Notes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							value: resolutionNotes,
							onChange: (e) => setResolutionNotes(e.target.value),
							placeholder: "Describe what action was taken (e.g., corrected score, verified stream link)...",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSelectedReport(null),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: saving,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: saving ? "Saving..." : "Update Report"
							})]
						})
					]
				})
			})
		]
	});
}
export { AdminReportsPage };
