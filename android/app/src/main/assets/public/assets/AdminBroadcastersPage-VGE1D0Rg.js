import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Dt as Radio, Q as SlidersHorizontal, _ as UserX, at as Shield, b as UserCheck, qr as ClipboardList, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as obsStudioService } from "./obsStudioService-ijHJN0cB.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { P as TableSkeleton, d as Modal, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
// src/pages/admin/AdminBroadcastersPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var BROADCASTER_PERM_OPTIONS = [
	{
		key: "broadcast:control",
		label: "Control Scenes & Cameras"
	},
	{
		key: "broadcast:manage_cameras",
		label: "Add / Edit / Disconnect Cameras"
	},
	{
		key: "broadcast:manage_overlays",
		label: "Manage Scoreboard Overlays"
	},
	{
		key: "broadcast:stream_control",
		label: "Start / Stop OBS Stream"
	},
	{
		key: "broadcast:record_control",
		label: "Start / Stop OBS Recording"
	}
];
function AdminBroadcastersPage() {
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [assignOpen, setAssignOpen] = (0, import_react.useState)(false);
	const [targetUserId, setTargetUserId] = (0, import_react.useState)("");
	const [scopeType, setScopeType] = (0, import_react.useState)("tournament");
	const [tournamentId, setTournamentId] = (0, import_react.useState)("");
	const [matchId, setMatchId] = (0, import_react.useState)("");
	const [selectedPerms, setSelectedPerms] = (0, import_react.useState)(BROADCASTER_PERM_OPTIONS.map((p) => p.key));
	const [notes, setNotes] = (0, import_react.useState)("");
	const [promoteToBroadcaster, setPromoteToBroadcaster] = (0, import_react.useState)(true);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [updatingId, setUpdatingId] = (0, import_react.useState)(null);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const loadData = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const res = await obsStudioService.listBroadcasters();
			setData(res);
		} catch (err) {
			setError(extractApiError(err, "Failed to load broadcaster assignments."));
		} finally {
			setLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadData();
	}, [loadData]);
	function togglePerm(perm) {
		setSelectedPerms((prev) => prev.includes(perm) ? prev.filter((item) => item !== perm) : [...prev, perm]);
	}
	async function handleAssign(e) {
		e.preventDefault();
		if (!targetUserId) return;
		try {
			setSubmitting(true);
			setError(null);
			await obsStudioService.assignBroadcaster({
				userId: targetUserId,
				scopeType,
				...scopeType === "tournament" ? { tournamentId } : { matchId },
				permissions: selectedPerms,
				notes: notes.trim(),
				promoteToBroadcaster
			});
			setAssignOpen(false);
			setNotes("");
			setSuccess("Broadcaster assigned cleanly.");
			await loadData();
		} catch (err) {
			setError(extractApiError(err, "Failed to assign broadcaster."));
		} finally {
			setSubmitting(false);
		}
	}
	async function handleStatusChange(assignmentId, status, revokeReason) {
		try {
			setUpdatingId(assignmentId);
			setError(null);
			await obsStudioService.updateBroadcasterAssignment(assignmentId, {
				status,
				...revokeReason ? { revokeReason } : {}
			});
			setSuccess(`Assignment updated to ${status}.`);
			await loadData();
		} catch (err) {
			setError(extractApiError(err, "Failed to update broadcaster assignment status."));
		} finally {
			setUpdatingId(null);
		}
	}
	const visibleAssignments = (data?.assignments || []).filter((a) => statusFilter === "ALL" ? true : a.status === statusFilter);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Broadcaster Team & Production Assignments"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Assign dedicated Broadcasters to entire tournaments or specific matches without granting unrelated admin or scoring permissions."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: loadData,
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Refresh" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setAssignOpen(true),
						className: "min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Assign Broadcaster" })]
					})]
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 5 }) : !data ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-base font-bold text-slate-900 flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Monitored Broadcast Sessions (",
								data.activeSessions.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/broadcaster/dashboard",
							className: "text-xs font-semibold text-[#EA580C] hover:underline",
							children: "Open Broadcaster Hub"
						})]
					}), data.activeSessions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "No OBS profiles initialized yet for your matches."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3",
						children: data.activeSessions.map((sess) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2 text-[11px] font-mono",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `px-2 py-0.5 rounded font-bold ${sess.connectionStatus === "CONNECTED" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`,
										children: ["OBS ", sess.connectionStatus]
									}), sess.obsStreamActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded bg-red-600 text-white font-bold",
										children: "STREAMING"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-slate-900 mt-1.5 truncate",
									children: sess.matchTitle
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-mono text-slate-600 mt-0.5",
									children: [
										sess.onlineCameraCount,
										"/",
										sess.totalCameraCount,
										" cameras online · Scene:",
										" ",
										sess.activeObsScene || "—"
									]
								}),
								sess.activeControllerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-slate-500 mt-0.5",
									children: ["Active controller: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: sess.activeControllerName })]
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/broadcaster/control-room/${sess.matchId}`,
								className: "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Control Room" })]
							})]
						}, sess.matchId))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-base font-bold text-slate-900",
								children: [
									"Broadcaster Assignments & History (",
									visibleAssignments.length,
									")"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: statusFilter,
							onChange: (e) => setStatusFilter(e.target.value),
							className: "min-h-[36px] px-3 text-xs border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL",
									children: "All Statuses"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ACTIVE",
									children: "ACTIVE"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SUSPENDED",
									children: "SUSPENDED"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "REVOKED",
									children: "REVOKED"
								})
							]
						})]
					}), visibleAssignments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-6 text-xs text-slate-500",
						children: "No broadcaster assignments match this filter yet. Click “Assign Broadcaster” to assign a user."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 uppercase",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Broadcaster"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Scope"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Permissions"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Status"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Assigned By"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4 text-right",
										children: "Actions"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: visibleAssignments.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-900",
												children: a.userName || "User"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: a.userEmail
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-bold uppercase text-slate-700",
												children: a.scopeType
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-600 mt-0.5",
												children: a.scopeType === "tournament" ? a.tournamentName || a.tournamentId : a.matchTitle || a.matchId
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 font-mono text-[11px] text-slate-600 max-w-xs",
											children: (a.permissions || []).join(", ")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2 py-0.5 rounded font-mono text-[10px] font-bold ${a.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : a.status === "SUSPENDED" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`,
												children: a.status
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4 text-slate-600",
											children: [a.assignedByName || "—", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] text-slate-400",
												children: new Date(a.createdAt).toLocaleDateString()
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-right whitespace-nowrap",
											children: a.status === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: updatingId === a.id,
													onClick: () => handleStatusChange(a.id, "SUSPENDED"),
													className: "px-2.5 py-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100",
													children: "Suspend"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: updatingId === a.id,
													onClick: () => handleStatusChange(a.id, "REVOKED", "Revoked by organizer/admin"),
													className: "inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Revoke" })]
												})]
											}) : a.status === "SUSPENDED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: updatingId === a.id,
													onClick: () => handleStatusChange(a.id, "ACTIVE"),
													className: "px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100",
													children: "Reactivate"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: updatingId === a.id,
													onClick: () => handleStatusChange(a.id, "REVOKED", "Revoked while suspended"),
													className: "px-2.5 py-1 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100",
													children: "Revoke"
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] text-slate-400 font-mono",
												children: "Revoked (Archived)"
											})
										})
									]
								}, a.id))
							})]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 text-sm text-slate-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-slate-900",
								children: "Broadcast Production Activity:"
							}),
							" ",
							data.recentAuditLogs.length,
							" recent events recorded",
							data.recentAuditLogs[0] ? ` · Latest: ${data.recentAuditLogs[0].actionType} (${new Date(data.recentAuditLogs[0].timestamp).toLocaleString()})` : ""
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/admin/audit-logs",
						className: "text-xs font-bold text-[#EA580C] hover:underline whitespace-nowrap",
						children: "View Full Audit Logs →"
					})]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: assignOpen,
				onClose: () => setAssignOpen(false),
				title: "Assign Broadcaster",
				subtitle: "Grant scoped broadcast production access to a tournament or individual match.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAssign,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Select Registered User *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							required: true,
							value: targetUserId,
							onChange: (e) => setTargetUserId(e.target.value),
							className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Choose user..."
							}), (data?.candidates || []).map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: c.id,
								children: [
									c.name,
									" (",
									c.email,
									") — ",
									c.role
								]
							}, c.id))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Assignment Scope"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: scopeType,
								onChange: (e) => setScopeType(e.target.value),
								className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "tournament",
									children: "Entire Tournament"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "match",
									children: "Specific Match"
								})]
							})] }), scopeType === "tournament" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Tournament *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								required: true,
								value: tournamentId,
								onChange: (e) => setTournamentId(e.target.value),
								className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Select tournament..."
								}), (data?.tournaments || []).map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: t.id,
									children: [
										t.name,
										" (",
										t.status,
										")"
									]
								}, t.id))]
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Match *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								required: true,
								value: matchId,
								onChange: (e) => setMatchId(e.target.value),
								className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Select match..."
								}), (data?.matches || []).map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: m.id,
									children: [
										"[",
										m.status,
										"] ",
										m.matchTitle
									]
								}, m.id))]
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-slate-700 mb-1.5",
							children: "Broadcast Capabilities"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 gap-1.5 p-3 rounded-lg border border-slate-200 bg-slate-50",
							children: BROADCASTER_PERM_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs text-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: selectedPerms.includes(opt.key),
									onChange: () => togglePerm(opt.key),
									className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label })]
							}, opt.key))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: promoteToBroadcaster,
								onChange: (e) => setPromoteToBroadcaster(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Set user role to ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "BROADCASTER" }),
								" if currently Player / Captain / Moderator"
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Production Notes (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: notes,
							onChange: (e) => setNotes(e.target.value),
							placeholder: "e.g. Ground A primary camera & OBS director",
							className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2 border-t border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAssignOpen(false),
								className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: submitting || !targetUserId,
								className: "min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitting ? "Assigning..." : "Confirm Assignment" })]
							})]
						})
					]
				})
			})
		]
	});
}
export { AdminBroadcastersPage };
