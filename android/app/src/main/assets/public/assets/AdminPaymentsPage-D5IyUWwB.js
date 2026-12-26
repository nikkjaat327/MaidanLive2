import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Gn as History, Nr as CreditCard, Wr as Clock, Xr as CircleX, ot as ShieldCheck, ri as CircleCheck, wt as RefreshCw, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, P as TableSkeleton, d as Modal, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as PaymentProofViewerModal } from "./PaymentProofViewerModal-DJ4frm3Y.js";
import { n as notifyAdminPendingChanged } from "./adminPendingEvents-Cv0pL-kx.js";
import { t as useAdminPendingCounts } from "./useAdminPendingCounts-CDB0G5j8.js";
// src/pages/admin/AdminPaymentsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var PAYMENT_STATUS_FILTERS = [
	"ALL",
	"PROOF_SUBMITTED",
	"UNDER_VERIFICATION",
	"PAYMENT_APPROVED",
	"PAYMENT_REJECTED",
	"PAYMENT_PENDING"
];
function AdminPaymentsPage() {
	const [searchParams] = useSearchParams();
	const highlightedRegId = searchParams.get("registrationId") || "";
	const [payments, setPayments] = (0, import_react.useState)([]);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const pendingCounts = useAdminPendingCounts();
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [viewerTarget, setViewerTarget] = (0, import_react.useState)(null);
	const [rejectTarget, setRejectTarget] = (0, import_react.useState)(null);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const [processingId, setProcessingId] = (0, import_react.useState)(null);
	const [historyTarget, setHistoryTarget] = (0, import_react.useState)(null);
	const loadPayments = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const list = await platformOpsService.listAdminPayments(statusFilter !== "ALL" ? { paymentStatus: statusFilter } : void 0);
			setPayments(list);
		} catch (err) {
			setError(extractApiError(err, "Failed to load payment verification queue."));
		} finally {
			setLoading(false);
		}
	}, [statusFilter]);
	(0, import_react.useEffect)(() => {
		loadPayments();
	}, [loadPayments]);
	async function handleVerify(reg, decision) {
		try {
			setProcessingId(reg.id);
			setError(null);
			const res = await platformOpsService.verifyAdminPayment(reg.id, { decision });
			setSuccess(res.message);
			await loadPayments();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to update payment status."));
		} finally {
			setProcessingId(null);
		}
	}
	async function handleRejectSubmit(e) {
		e.preventDefault();
		if (!rejectTarget) return;
		if (!rejectReason.trim()) {
			setError("Please enter a mandatory rejection reason so the captain knows what to correct.");
			return;
		}
		try {
			setProcessingId(rejectTarget.id);
			setError(null);
			const res = await platformOpsService.verifyAdminPayment(rejectTarget.id, {
				decision: "REJECT",
				rejectionReason: rejectReason.trim()
			});
			setSuccess(res.message);
			setRejectTarget(null);
			setRejectReason("");
			await loadPayments();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to reject payment proof."));
		} finally {
			setProcessingId(null);
		}
	}
	async function handleRefundChange(reg, refundStatus) {
		try {
			setProcessingId(reg.id);
			setError(null);
			await platformOpsService.updateDepositRefundStatus(reg.id, { refundStatus });
			setSuccess(`Updated ${reg.teamName} deposit refund status to ${refundStatus.replace(/_/g, " ")}.`);
			await loadPayments();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to update deposit refund status."));
		} finally {
			setProcessingId(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Payment & Security Deposit Verification"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Inspect protected payment proofs, approve or reject team payments, and manage refundable security deposits."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: loadPayments,
					className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white text-slate-700 rounded-lg hover:bg-slate-50 self-start sm:self-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Refresh Queue" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center gap-1.5 flex-wrap",
				children: PAYMENT_STATUS_FILTERS.map((st) => {
					const tabPending = st === "ALL" ? pendingCounts?.payments || 0 : st === "PROOF_SUBMITTED" ? pendingCounts?.paymentsBreakdown?.proofSubmitted || 0 : st === "UNDER_VERIFICATION" ? pendingCounts?.paymentsBreakdown?.underVerification || 0 : 0;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setStatusFilter(st),
						className: `min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${statusFilter === st ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
						children: [
							tabPending > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${statusFilter === st ? "bg-white" : "bg-[#EA580C]"}` }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: st === "ALL" ? "All Payments" : st.replace(/_/g, " ") }),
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : payments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-6 h-6" }),
				title: "No payment records match this filter",
				description: "Captains registering for tournaments with Entry Fees or Refundable Security Deposits will appear here."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: payments.map((reg) => {
					const tournamentTitle = typeof reg.tournamentId === "object" && reg.tournamentId ? reg.tournamentId.name : reg.tournament?.name || "Tournament";
					const isDeposit = reg.paymentType === "SECURITY_DEPOSIT";
					const pStatus = reg.paymentStatus || "PAYMENT_PENDING";
					const isHighlighted = highlightedRegId === reg.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `bg-white rounded-xl p-4 sm:p-5 border transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${isHighlighted ? "border-[#EA580C] ring-2 ring-orange-200" : "border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2 py-0.5 rounded font-semibold ${pStatus === "PAYMENT_APPROVED" ? "bg-emerald-100 text-emerald-800" : pStatus === "PAYMENT_REJECTED" ? "bg-red-100 text-red-800" : pStatus === "PROOF_SUBMITTED" || pStatus === "UNDER_VERIFICATION" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"}`,
											children: pStatus.replace(/_/g, " ")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `px-2 py-0.5 rounded font-semibold ${isDeposit ? "bg-indigo-100 text-indigo-800" : "bg-slate-100 text-slate-700"}`,
											children: [
												isDeposit ? "Refundable Security Deposit" : "Entry Fee",
												" · ₹",
												reg.feeAmount
											]
										}),
										isDeposit && reg.refundStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-2 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200",
											children: ["Refund: ", reg.refundStatus.replace(/_/g, " ")]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-700",
											children: tournamentTitle
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-base font-bold text-slate-900",
									children: [
										reg.teamName,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-normal text-slate-500",
											children: [
												"(Team Status: ",
												reg.status.replace(/_/g, " "),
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
										reg.paymentSubmittedAt ? ` · Submitted ${new Date(reg.paymentSubmittedAt).toLocaleString()}` : " · Proof not uploaded yet"
									]
								}),
								reg.paymentReferenceNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-600",
									children: ["Reference / UTR Note: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono",
										children: reg.paymentReferenceNote
									})]
								}),
								reg.paymentRejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-medium text-red-700",
									children: ["Rejection Reason: ", reg.paymentRejectionReason]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 shrink-0",
							children: [
								reg.paymentProofMeta?.fileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setViewerTarget(reg),
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Inspect Proof" })]
								}),
								reg.paymentProofMeta?.fileId && pStatus === "PROOF_SUBMITTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: processingId === reg.id,
									onClick: () => handleVerify(reg, "UNDER_VERIFICATION"),
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mark Reviewing" })]
								}),
								reg.paymentProofMeta?.fileId && pStatus !== "PAYMENT_APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: processingId === reg.id,
									onClick: () => handleVerify(reg, "APPROVE"),
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Approve Payment" })]
								}),
								pStatus !== "PAYMENT_REJECTED" && pStatus !== "PAYMENT_APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: processingId === reg.id,
									onClick: () => {
										setRejectTarget(reg);
										setRejectReason("");
									},
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reject" })]
								}),
								isDeposit && pStatus === "PAYMENT_APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": "Deposit refund status",
									disabled: processingId === reg.id,
									value: reg.refundStatus || "HELD",
									onChange: (e) => handleRefundChange(reg, e.target.value),
									className: "min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "HELD",
											children: "Deposit Held"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "REFUND_INITIATED",
											children: "Refund Initiated"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "REFUNDED",
											children: "Deposit Refunded"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "FORFEITED",
											children: "Deposit Forfeited"
										})
									]
								}),
								(reg.paymentHistory || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setHistoryTarget(reg),
									className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "History" })]
								})
							]
						})]
					}, reg.id);
				})
			}),
			viewerTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentProofViewerModal, {
				open: Boolean(viewerTarget),
				onClose: () => setViewerTarget(null),
				title: `Payment Proof · ${viewerTarget.teamName}`,
				fileUrlPath: `/v1/payments/${viewerTarget.id}/proof`,
				fileName: viewerTarget.paymentProofMeta?.fileName || `${viewerTarget.teamName}-payment`,
				mimeTypeHint: viewerTarget.paymentProofMeta?.mimeType || "",
				portal: "admin"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(rejectTarget),
				onClose: () => setRejectTarget(null),
				title: `Reject Payment · ${rejectTarget?.teamName || ""}`,
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleRejectSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: "Specify why this payment screenshot or receipt cannot be approved. The captain will receive this feedback and can re-upload a corrected proof."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Rejection Reason *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							required: true,
							rows: 3,
							value: rejectReason,
							onChange: (e) => setRejectReason(e.target.value),
							placeholder: "e.g. Transaction reference mismatch / blurry receipt image / partial amount",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setRejectTarget(null),
								className: "min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: Boolean(processingId),
								className: "min-h-[34px] px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50",
								children: "Confirm Rejection"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(historyTarget),
				onClose: () => setHistoryTarget(null),
				title: `Payment & Deposit Timeline · ${historyTarget?.teamName || ""}`,
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2.5 max-h-[60vh] overflow-y-auto",
					children: (historyTarget?.paymentHistory || []).map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-bold text-slate-900 inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-[#EA580C]" }), item.action.replace(/_/g, " ")]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500",
									children: new Date(item.timestamp).toLocaleString()
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-slate-600",
								children: [
									"By ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: item.actorName || "System" }),
									" · Status:",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: item.status.replace(/_/g, " ")
									})
								]
							}),
							item.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-slate-700 italic",
								children: item.notes
							})
						]
					}, idx))
				})
			})
		]
	});
}
export { AdminPaymentsPage };
