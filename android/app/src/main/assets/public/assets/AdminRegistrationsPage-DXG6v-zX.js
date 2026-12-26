import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Gn as History, Jr as ClipboardCheck, Nr as CreditCard, Pi as BadgeCheck, Xr as CircleX, bn as Lock, h as Users, ri as CircleCheck, st as ShieldAlert, vr as FileText, wt as RefreshCw, xn as LockOpen, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, P as TableSkeleton, Vt as TeamAvatar, d as Modal, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { t as PaymentProofViewerModal } from "./PaymentProofViewerModal-C6mtbJcF.js";
import { t as UpdatedFieldsDiffPanel } from "./UpdatedFieldsDiffPanel-DSJjn3aN.js";
import { n as notifyAdminPendingChanged } from "./adminPendingEvents-Cv0pL-kx.js";
import { t as useAdminPendingCounts } from "./useAdminPendingCounts-CDB0G5j8.js";
// src/pages/admin/AdminRegistrationsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminRegistrationsPage() {
	const [searchParams] = useSearchParams();
	const initialStatus = searchParams.get("status") || "ALL";
	const highlightedId = searchParams.get("highlight") || "";
	const [registrations, setRegistrations] = (0, import_react.useState)([]);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)(initialStatus);
	const pendingCounts = useAdminPendingCounts();
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [decision, setDecision] = (0, import_react.useState)("APPROVED");
	const [reviewNotes, setReviewNotes] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [viewerDoc, setViewerDoc] = (0, import_react.useState)(null);
	const [lockModalReg, setLockModalReg] = (0, import_react.useState)(null);
	const [lockReason, setLockReason] = (0, import_react.useState)("");
	const [lockBusy, setLockBusy] = (0, import_react.useState)(false);
	const [replaceTarget, setReplaceTarget] = (0, import_react.useState)(null);
	const [replaceIncoming, setReplaceIncoming] = (0, import_react.useState)({
		name: "",
		role: "",
		jerseyNumber: null,
		dateOfBirth: "",
		isMinor: false,
		uniquePlayerId: "",
		phone: "",
		sourceType: "MANUAL"
	});
	const [replaceReason, setReplaceReason] = (0, import_react.useState)("");
	const [replaceBusy, setReplaceBusy] = (0, import_react.useState)(false);
	const [replaceError, setReplaceError] = (0, import_react.useState)(null);
	const loadRegistrations = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const list = await platformOpsService.listAdminRegistrations(statusFilter !== "ALL" ? { status: statusFilter } : void 0);
			setRegistrations(list);
		} catch (err) {
			setError(extractApiError(err, "Failed to load tournament registrations."));
		} finally {
			setLoading(false);
		}
	}, [statusFilter]);
	(0, import_react.useEffect)(() => {
		loadRegistrations();
	}, [loadRegistrations]);
	function openReview(reg, initialDecision) {
		setSelected(reg);
		const requiresPay = (reg.paymentType === "ENTRY_FEE" || reg.paymentType === "SECURITY_DEPOSIT" || reg.feeAmount > 0) && reg.paymentStatus !== "PAYMENT_APPROVED";
		setDecision(requiresPay && initialDecision === "APPROVED" ? "REJECTED" : initialDecision);
		setReviewNotes(reg.reviewNotes || "");
	}
	async function handleReviewSubmit(e) {
		e.preventDefault();
		if (!selected) return;
		try {
			setSubmitting(true);
			setError(null);
			await platformOpsService.reviewAdminRegistration(selected.id, {
				decision,
				reviewNotes: reviewNotes.trim()
			});
			setSuccess(decision === "APPROVED" ? `Approved "${selected.teamName}". Team & players synced into tournament.` : `Rejected registration for "${selected.teamName}".`);
			setSelected(null);
			await loadRegistrations();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to submit registration review."));
		} finally {
			setSubmitting(false);
		}
	}
	function resolveRegTournamentId(reg) {
		if (typeof reg.tournamentId === "object" && reg.tournamentId) return reg.tournamentId.id || reg.tournamentId._id || "";
		return String(reg.tournamentId || "");
	}
	async function handleToggleRegLock(e) {
		e.preventDefault();
		if (!lockModalReg) return;
		const tId = resolveRegTournamentId(lockModalReg);
		if (!tId) return;
		if (lockReason.trim().length < 3) {
			setError("Please enter a reason (at least 3 characters) to change roster lock state.");
			return;
		}
		try {
			setLockBusy(true);
			setError(null);
			const nextLocked = !lockModalReg.rosterLocked;
			await platformOpsService.setRegistrationRosterLock(tId, lockModalReg.id, {
				rosterLocked: nextLocked,
				reason: lockReason.trim()
			}, "admin");
			setSuccess(nextLocked ? `Locked roster for "${lockModalReg.teamName}".` : `Unlocked roster for "${lockModalReg.teamName}".`);
			setLockModalReg(null);
			setLockReason("");
			await loadRegistrations();
		} catch (err) {
			setError(extractApiError(err, "Failed to update roster lock state."));
		} finally {
			setLockBusy(false);
		}
	}
	async function handleAdminReplacePlayer(e) {
		e.preventDefault();
		if (!replaceTarget) return;
		const tId = resolveRegTournamentId(replaceTarget.reg);
		if (!tId) return;
		setReplaceError(null);
		if (!replaceIncoming.name.trim()) {
			setReplaceError("Replacement player name is required.");
			return;
		}
		if (replaceReason.trim().length < 3) {
			setReplaceError("Please provide a reason (at least 3 characters) for player replacement.");
			return;
		}
		try {
			setReplaceBusy(true);
			const res = await platformOpsService.replaceRegistrationPlayer(tId, replaceTarget.reg.id, {
				outgoingIndex: replaceTarget.outgoingIndex,
				incomingPlayer: {
					...replaceIncoming,
					name: replaceIncoming.name.trim(),
					uniquePlayerId: replaceIncoming.uniquePlayerId?.trim().toUpperCase() || "",
					sourceType: replaceIncoming.uniquePlayerId?.trim() ? "PLAYER_ID" : "MANUAL"
				},
				reason: replaceReason.trim()
			}, "admin");
			setSuccess(`Replaced player on "${replaceTarget.reg.teamName}".`);
			if (selected && selected.id === replaceTarget.reg.id) setSelected(res.registration);
			setReplaceTarget(null);
			setReplaceReason("");
			await loadRegistrations();
		} catch (err) {
			setReplaceError(extractApiError(err, "Failed to replace player on roster."));
		} finally {
			setReplaceBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Captain Registration Queue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Review team registrations, edited teams awaiting reapproval, payment status, and verification documents."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto",
					children: [
						"ALL",
						"PENDING",
						"PENDING_REAPPROVAL",
						"APPROVED",
						"REJECTED",
						"WITHDRAWN"
					].map((st) => {
						const tabPending = st === "ALL" ? pendingCounts?.registrations || 0 : st === "PENDING" ? pendingCounts?.registrationsBreakdown?.pending || 0 : st === "PENDING_REAPPROVAL" ? pendingCounts?.registrationsBreakdown?.pendingReapproval || 0 : 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setStatusFilter(st),
							className: `min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${statusFilter === st ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
							children: [
								tabPending > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${statusFilter === st ? "bg-white" : "bg-[#EA580C]"}` }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: st.replace(/_/g, " ") }),
								tabPending > 0 && st !== "ALL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-[10px] opacity-85",
									children: [
										"(",
										tabPending,
										")"
									]
								})
							]
						}, st);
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : registrations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardCheck, { className: "w-6 h-6" }),
				title: "No registrations in this queue",
				description: "Captain-submitted tournament team registrations will appear here for organizer review."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: registrations.map((reg) => {
					const tournamentTitle = typeof reg.tournamentId === "object" && reg.tournamentId ? reg.tournamentId.name : reg.tournament?.name || "Tournament";
					const minorCount = (reg.roster || []).filter((r) => r.isMinor).length;
					const requiresPayment = reg.paymentType === "ENTRY_FEE" || reg.paymentType === "SECURITY_DEPOSIT" || reg.feeAmount > 0;
					const paymentApproved = !requiresPayment || reg.paymentStatus === "PAYMENT_APPROVED";
					const isHighlighted = highlightedId === reg.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `bg-white rounded-xl p-4 sm:p-5 border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${isHighlighted ? "border-[#EA580C] ring-2 ring-orange-200" : "border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2 py-0.5 rounded font-semibold ${reg.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" : reg.status === "PENDING_REAPPROVAL" ? "bg-orange-100 text-orange-800" : reg.status === "PENDING" ? "bg-amber-100 text-amber-800" : reg.status === "REJECTED" ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700"}`,
											children: reg.status.replace(/_/g, " ")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-700",
											children: tournamentTitle
										}),
										requiresPayment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500",
											children: "·"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${paymentApproved ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-800 border border-amber-200"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												reg.paymentType === "SECURITY_DEPOSIT" ? "Deposit" : "Fee",
												" ₹",
												reg.feeAmount,
												":",
												" ",
												(reg.paymentStatus || "PAYMENT_PENDING").replace(/_/g, " ")
											] })]
										})] }),
										(reg.lastUpdatedFields?.length || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-bold",
											children: [
												"Updated (",
												reg.lastUpdatedFields.length,
												" ",
												reg.lastUpdatedFields.length === 1 ? "field" : "fields",
												")"
											]
										}),
										(reg.editCount || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Post-approval edits: ",
												reg.editCount,
												"/",
												reg.maxEditsAfterApproval || 2
											] })]
										}),
										minorCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-semibold",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3 h-3" }),
												minorCount,
												" Minor",
												minorCount === 1 ? "" : "s",
												" (<18)"
											]
										}),
										reg.rosterLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }), "Roster Locked"]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-base font-bold text-slate-900",
									children: [
										reg.teamName,
										" ",
										reg.teamShortName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-mono text-slate-500",
											children: [
												"(",
												reg.teamShortName,
												")"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-600",
									children: [
										"Captain: ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: reg.captainName }),
										reg.captainPhone ? ` · ${reg.captainPhone}` : "",
										reg.captainEmail ? ` · ${reg.captainEmail}` : "",
										reg.city ? ` · ${reg.city}` : "",
										" ·",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3" }),
												" ",
												(reg.roster || []).length,
												" players"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-3",
									children: [
										reg.verificationDocMeta?.fileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setViewerDoc({
												title: `Verification Document · ${reg.teamName}`,
												urlPath: `/v1/documents/${reg.verificationDocMeta.fileId}`,
												fileName: reg.verificationDocMeta.fileName,
												mimeType: reg.verificationDocMeta.mimeType
											}),
											className: "inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Inspect Document (",
												reg.verificationDocMeta.fileName,
												")"
											] })]
										}),
										!reg.verificationDocMeta?.fileId && reg.verificationDocUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: reg.verificationDocUrl,
											target: "_blank",
											rel: "noreferrer",
											className: "inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Inspect Document Link" })]
										}),
										reg.paymentProofMeta?.fileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setViewerDoc({
												title: `Payment Proof · ${reg.teamName}`,
												urlPath: `/v1/payments/${reg.id}/proof`,
												fileName: reg.paymentProofMeta.fileName,
												mimeType: reg.paymentProofMeta.mimeType
											}),
											className: "inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Payment Proof" })]
										})
									]
								}),
								reg.reviewNotes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500 italic",
									children: ["Review note: ", reg.reviewNotes]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0",
							children: [
								requiresPayment && !paymentApproved && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/admin/payments?registrationId=${reg.id}`,
									className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Verify Payment First" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openReview(reg, "APPROVED"),
									className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reg.status === "PENDING_REAPPROVAL" ? "Inspect & Reapprove" : reg.status === "PENDING" ? "Inspect & Approve" : "Inspect / Update" })]
								}),
								(reg.status === "PENDING" || reg.status === "PENDING_REAPPROVAL") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openReview(reg, "REJECTED"),
									className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reject" })]
								}),
								reg.status !== "WITHDRAWN" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setLockModalReg(reg);
										setLockReason("");
									},
									className: `min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border ${reg.rosterLocked ? "text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100" : "text-slate-800 bg-slate-50 border-slate-300 hover:bg-slate-100"}`,
									children: reg.rosterLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Unlock Roster" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lock Roster" })] })
								})
							]
						})]
					}, reg.id);
				})
			}),
			viewerDoc && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentProofViewerModal, {
				open: Boolean(viewerDoc),
				onClose: () => setViewerDoc(null),
				title: viewerDoc.title,
				fileUrlPath: viewerDoc.urlPath,
				fileName: viewerDoc.fileName,
				mimeTypeHint: viewerDoc.mimeType,
				portal: "admin"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(selected),
				onClose: () => setSelected(null),
				title: `Review Registration: ${selected?.teamName || ""}`,
				subtitle: "Only organizers & admins can view verification documents, payment status, and edit history.",
				maxWidthClass: "max-w-2xl",
				children: selected && (() => {
					const needsPayment = (selected.paymentType === "ENTRY_FEE" || selected.paymentType === "SECURITY_DEPOSIT" || selected.feeAmount > 0) && selected.paymentStatus !== "PAYMENT_APPROVED";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleReviewSubmit,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Captain:" }),
										" ",
										selected.captainName,
										" (",
										selected.captainPhone || "No phone",
										" ·",
										" ",
										selected.captainEmail || "No email",
										")"
									] }),
									selected.verificationDocMeta?.fileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Verification Doc:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setViewerDoc({
												title: `Verification Doc · ${selected.teamName}`,
												urlPath: `/v1/documents/${selected.verificationDocMeta.fileId}`,
												fileName: selected.verificationDocMeta.fileName,
												mimeType: selected.verificationDocMeta.mimeType
											}),
											className: "text-[#EA580C] font-semibold underline",
											children: ["Open ", selected.verificationDocMeta.fileName]
										})]
									}),
									selected.verificationNotes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Captain Notes:" }),
										" ",
										selected.verificationNotes
									] }),
									needsPayment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-medium flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"Payment approval required before team approval (Current:",
											" ",
											(selected.paymentStatus || "PAYMENT_PENDING").replace(/_/g, " "),
											")."
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: `/admin/payments?registrationId=${selected.id}`,
											className: "text-xs font-bold text-[#EA580C] underline",
											children: "Go to Payment Verification →"
										})]
									})
								]
							}),
							selected.lastUpdatedFields && selected.lastUpdatedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
								diffs: selected.lastUpdatedFields,
								title: "Updated Team & Roster Fields to Verify",
								subtitle: "Exact changes submitted by the captain since previous review.",
								updatedAt: selected.lastUpdatedAt,
								accent: "orange",
								maxVisibleDefault: 6
							}),
							(selected.editHistory || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
								className: "text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5",
								children: [
									"Post-Approval Edit History (",
									selected.editCount || 0,
									"/",
									selected.maxEditsAfterApproval || 2,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2 max-h-64 overflow-y-auto pr-1",
								children: (selected.editHistory || []).map((ed, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-xl bg-orange-50/70 border border-orange-200 text-xs space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 font-semibold text-slate-900",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Edit #",
												ed.editNumber,
												" by ",
												ed.editedByName
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] text-slate-500",
												children: new Date(ed.editedAt).toLocaleString()
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-700",
											children: ed.changesSummary
										}),
										Array.isArray(ed.changedFields) && ed.changedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
											diffs: ed.changedFields,
											title: `Edit #${ed.editNumber} Detailed Diffs`,
											accent: "amber",
											maxVisibleDefault: 4
										})
									]
								}, i))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
								className: "text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2",
								children: [
									"Submitted Roster (",
									(selected.roster || []).length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "max-h-52 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100",
								children: (selected.roster || []).map((player, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
											name: player.name,
											logoUrl: player.avatarUrl,
											size: "sm"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-slate-900",
														children: player.name
													}),
													player.jerseyNumber != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-slate-500",
														children: ["#", player.jerseyNumber]
													}),
													player.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-bold",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3 h-3" }), player.uniquePlayerId]
													}),
													player.role && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-slate-500",
														children: ["· ", player.role]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-slate-500",
												children: ["DOB: ", player.dateOfBirth || "—"]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 shrink-0",
										children: [player.isMinor ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-right",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-block px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-semibold",
												children: ["Minor · Consent ", player.guardianConsent ? "Signed" : "Missing"]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px] text-slate-500 mt-0.5",
												children: [
													"Guardian: ",
													player.guardianName || "—",
													" (",
													player.guardianPhone || "—",
													")"
												]
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium",
											children: "Adult (18+)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												setReplaceTarget({
													reg: selected,
													outgoingIndex: idx
												});
												setReplaceIncoming({
													name: "",
													role: player.role || "",
													jerseyNumber: player.jerseyNumber ?? null,
													dateOfBirth: "",
													isMinor: false,
													uniquePlayerId: "",
													phone: "",
													sourceType: "MANUAL"
												});
												setReplaceReason("");
												setReplaceError(null);
											},
											className: "min-h-[28px] inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Replace" })]
										})]
									})]
								}, idx))
							})] }),
							selected.rosterLockHistory && selected.rosterLockHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
								className: "text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5",
								children: [
									"Roster Lock & Replacement Audit (",
									selected.rosterLockHistory.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-1.5 max-h-36 overflow-y-auto pr-1",
								children: selected.rosterLockHistory.slice().reverse().map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-700",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-900",
												children: item.action.replace(/_/g, " ")
											}),
											item.replacedOutName && item.replacedInName ? ` (${item.replacedOutName} → ${item.replacedInName})` : "",
											" · ",
											item.reason,
											" — ",
											item.actorName
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-400",
										children: new Date(item.timestamp).toLocaleString()
									})]
								}, idx))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Decision"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex gap-2",
								children: ["APPROVED", "REJECTED"].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: opt === "APPROVED" && needsPayment,
									onClick: () => setDecision(opt),
									className: `flex-1 min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg border disabled:opacity-45 ${decision === opt ? opt === "APPROVED" ? "bg-emerald-600 text-white border-emerald-600" : "bg-red-600 text-white border-red-600" : "bg-white text-slate-700 border-slate-300"}`,
									children: opt === "APPROVED" ? selected.status === "PENDING_REAPPROVAL" ? "Reapprove & Sync Team" : "Approve & Add Team" : "Reject Registration"
								}, opt))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Review Notes (Visible to Captain)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: reviewNotes,
								onChange: (e) => setReviewNotes(e.target.value),
								placeholder: "Optional feedback, ID check remarks, or rejection reason...",
								className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setSelected(null),
									className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: submitting || decision === "APPROVED" && needsPayment,
									className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
									children: submitting ? "Saving..." : "Submit Review"
								})]
							})
						]
					});
				})()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(lockModalReg),
				onClose: () => setLockModalReg(null),
				title: `${lockModalReg?.rosterLocked ? "Unlock" : "Lock"} Team Roster · ${lockModalReg?.teamName || ""}`,
				subtitle: "Locking prevents captain edits to this tournament roster. Only admins or organizers can unlock or replace players.",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleToggleRegLock,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Reason * (Required for audit trail)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						required: true,
						minLength: 3,
						value: lockReason,
						onChange: (e) => setLockReason(e.target.value),
						placeholder: "e.g. Squad finalized before knockout fixtures",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLockModalReg(null),
							className: "min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: lockBusy,
							className: "min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
							children: lockBusy ? "Saving..." : lockModalReg?.rosterLocked ? "Confirm Unlock Roster" : "Confirm Lock Roster"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(replaceTarget),
				onClose: () => setReplaceTarget(null),
				title: `Replace Player · ${replaceTarget?.reg.teamName || ""}`,
				subtitle: replaceTarget ? `Replacing: ${replaceTarget.reg.roster?.[replaceTarget.outgoingIndex]?.name || "Player"}` : void 0,
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAdminReplacePlayer,
					className: "space-y-3.5",
					children: [
						replaceError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: "error",
							message: replaceError,
							onDismiss: () => setReplaceError(null)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Incoming Player Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: replaceIncoming.name,
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										name: e.target.value
									})),
									placeholder: "Full name",
									className: "w-full min-h-[36px] px-2.5 text-xs border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Player ID (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: replaceIncoming.uniquePlayerId || "",
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										uniquePlayerId: e.target.value.toUpperCase()
									})),
									placeholder: "e.g. MLP100458",
									className: "w-full min-h-[36px] px-2.5 text-xs font-mono uppercase border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Role / Position"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: replaceIncoming.role,
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										role: e.target.value
									})),
									className: "w-full min-h-[36px] px-2.5 text-xs border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Jersey #"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 999,
									value: replaceIncoming.jerseyNumber ?? "",
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										jerseyNumber: e.target.value !== "" ? Number(e.target.value) : null
									})),
									className: "w-full min-h-[36px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Replacement Reason * (Audit log & captain notification)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							required: true,
							minLength: 3,
							value: replaceReason,
							onChange: (e) => setReplaceReason(e.target.value),
							placeholder: "e.g. Injury replacement approved prior to quarter-final",
							className: "w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReplaceTarget(null),
								className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: replaceBusy,
								className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 disabled:opacity-50",
								children: replaceBusy ? "Replacing..." : "Confirm Player Replacement"
							})]
						})
					]
				})
			})
		]
	});
}
export { AdminRegistrationsPage };
