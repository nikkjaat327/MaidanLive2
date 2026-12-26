import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, Fi as Award, Gn as History, Xr as CircleX, at as Shield, bn as Lock, ii as CircleAlert, ot as ShieldCheck, ri as CircleCheck, vr as FileText, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { P as TableSkeleton, Vt as TeamAvatar, d as Modal, dt as playerProfileService, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { i as useAdminPlayerProfileDetailQuery } from "./useAdminQueries-2YMXyKtF.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { t as UpdatedFieldsDiffPanel } from "./UpdatedFieldsDiffPanel-DSJjn3aN.js";
import { n as notifyAdminPendingChanged } from "./adminPendingEvents-Cv0pL-kx.js";
// src/pages/admin/AdminPlayerVerificationDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminPlayerVerificationDetailPage() {
	const { id = "" } = useParams();
	const { adminId } = useViewerScope();
	const queryClient = useQueryClient();
	const detailQuery = useAdminPlayerProfileDetailQuery(adminId, id);
	const profile = detailQuery.data?.profile ?? null;
	const sports = detailQuery.data?.sports ?? [];
	const achievements = detailQuery.data?.achievements ?? [];
	const auditLogs = detailQuery.data?.auditLogs ?? [];
	const loading = detailQuery.isLoading && !detailQuery.data;
	const [remarks, setRemarks] = (0, import_react.useState)("");
	const remarksDirtyRef = (0, import_react.useRef)(false);
	const [submittingDecision, setSubmittingDecision] = (0, import_react.useState)(null);
	const submitting = Boolean(submittingDecision);
	const [achBusyKey, setAchBusyKey] = (0, import_react.useState)(null);
	const [achRemarks, setAchRemarks] = (0, import_react.useState)({});
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (detailQuery.isError ? extractApiError(detailQuery.error, "Unable to load player verification details.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [docPreview, setDocPreview] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		remarksDirtyRef.current = false;
	}, [id]);
	(0, import_react.useEffect)(() => {
		if (profile && !remarksDirtyRef.current) setRemarks(profile.adminRemarks || "");
	}, [profile]);
	const loadDetail = (0, import_react.useCallback)(async () => {
		if (!id) return;
		await Promise.all([
			...adminId ? [queryClient.invalidateQueries({ queryKey: queryKeys.adminPlayerProfileDetail(adminId, id) })] : [],
			queryClient.invalidateQueries({ queryKey: queryKeys.adminRoot }),
			queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot })
		]);
	}, [
		adminId,
		id,
		queryClient
	]);
	useScrollRestoration(`admin-player-detail-${id}`, { ready: !loading });
	const handleOpenIdentityDoc = async () => {
		if (!profile) return;
		setError(null);
		try {
			const relUrl = await playerProfileService.adminGetIdentityDocPreviewUrl(profile.id);
			setDocPreview({
				title: `Identity Verification Document — ${profile.fullName}`,
				url: resolveApiMediaUrl(relUrl),
				mimeType: profile.identityVerification.identityDocMimeType || "application/pdf"
			});
		} catch (err) {
			setError(extractApiError(err, "Unable to open restricted identity document."));
		}
	};
	const handleOpenAchievementProof = async (ach) => {
		const achId = ach.id || ach._id;
		if (!achId) return;
		setError(null);
		try {
			const relUrl = await playerProfileService.adminGetAchievementProofPreviewUrl(achId);
			setDocPreview({
				title: `Achievement Proof — ${ach.title}`,
				url: resolveApiMediaUrl(relUrl),
				mimeType: ach.proofMimeType || "application/pdf"
			});
		} catch (err) {
			setError(extractApiError(err, "Unable to open achievement proof document."));
		}
	};
	const handleProfileDecision = async (decision) => {
		if (!profile) return;
		if ((decision === "REJECT" || decision === "REQUEST_INFO") && !remarks.trim()) {
			setError("Please enter reviewer remarks explaining rejection or required changes.");
			return;
		}
		setSubmittingDecision(decision);
		setError(null);
		try {
			const res = await playerProfileService.adminReviewPlayerProfile(profile.id, decision, remarks.trim());
			remarksDirtyRef.current = false;
			setSuccess(decision === "APPROVE" ? `Player Approved! Official Player ID: ${res.profile?.uniquePlayerId || ""}` : `Player status updated (${decision.replace(/_/g, " ")}).`);
			await loadDetail();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to process review decision."));
		} finally {
			setSubmittingDecision(null);
		}
	};
	const handleVerifyAchievement = async (ach, status) => {
		const achId = ach.id || ach._id;
		if (!achId) return;
		const note = (achRemarks[achId] || "").trim();
		if ((status === "REJECTED" || status === "ADDITIONAL_INFO_REQUIRED") && !note) {
			setError("Please enter remarks for rejecting or requesting info on this achievement.");
			return;
		}
		const key = `${achId}:${status}`;
		setAchBusyKey(key);
		setError(null);
		try {
			await playerProfileService.adminVerifyAchievement(achId, status, note);
			setSuccess(`Achievement "${ach.title}" marked ${status.replace(/_/g, " ")}.`);
			await loadDetail();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to update achievement verification."));
		} finally {
			setAchBusyKey(null);
		}
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 6 });
	if (!profile) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
			type: "error",
			message: error || "Player profile not found."
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: () => void detailQuery.refetch(),
			className: "px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer",
			children: "Retry Loading"
		})]
	});
	const hasIdDoc = Boolean(profile.identityVerification?.verificationMethod !== "NONE" && (profile.identityVerification?.hasIdentityDoc || profile.identityVerification?.identityDocName));
	const idVerified = profile.identityVerification?.status === "VERIFIED" && hasIdDoc;
	const hasAchCert = achievements.some((a) => Boolean(a.proofFileId));
	const verifiedAchCount = achievements.filter((a) => a.verificationStatus === "VERIFIED" && Boolean(a.proofFileId)).length;
	const badgeActive = idVerified && verifiedAchCount > 0;
	const docsUploadedCount = (hasIdDoc ? 1 : 0) + (hasAchCert ? 1 : 0);
	const idStatus = profile.identityVerification?.status || "NOT_SUBMITTED";
	const idRefText = profile.identityVerification.aadhaarMasked || `${profile.identityVerification.alternativeIdType || ""} ${profile.identityVerification.alternativeIdMasked || ""}`.trim();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			profile.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center justify-end gap-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-mono text-xs font-bold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4" }), profile.uniquePlayerId]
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
			profile.hasUnverifiedUpdates && profile.lastUpdatedFields && profile.lastUpdatedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
				diffs: profile.lastUpdatedFields,
				title: "Updated Documents & Fields Pending Approval",
				subtitle: "These changes include verification document updates requiring admin approval.",
				updatedAt: profile.lastUpdatedAt,
				accent: "amber"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-3 gap-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: profile.fullName,
								logoUrl: resolveApiMediaUrl(profile.profilePhotoUrl),
								size: "lg",
								variant: "player"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
											className: "font-display text-2xl font-bold text-slate-900",
											children: profile.fullName
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold",
											children: profile.approvalStatus.replace(/_/g, " ")
										}),
										profile.isMinor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5" }), "Minor Athlete"]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500 mt-1",
									children: [
										"DOB: ",
										profile.dateOfBirth?.slice(0, 10),
										" · ",
										profile.gender,
										" · ",
										profile.city,
										", ",
										profile.state,
										", ",
										profile.country
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: "Mobile"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "font-mono font-semibold text-slate-900",
									children: profile.mobileNumber
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: "Email"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "font-medium text-slate-900",
									children: profile.email || "—"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: "Address (Private)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "text-slate-700",
									children: profile.fullAddress || "—"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: "Emergency Contact"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "text-slate-700",
									children: profile.emergencyContact || "—"
								})] })
							]
						}),
						profile.isMinor && profile.minorProtection && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-sky-50 border border-sky-200 rounded-xl p-4 text-xs space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-sky-950",
									children: "Guardian Verification Details"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									"Guardian: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: profile.minorProtection.guardianName }),
									" (",
									profile.minorProtection.guardianRelation,
									")"
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									"Guardian Mobile: ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "font-mono",
										children: profile.minorProtection.guardianMobile
									}),
									" · Consent:",
									" ",
									profile.minorProtection.guardianConsentAccepted ? "Accepted" : "Missing"
								] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-bold text-sm text-slate-900 mb-2",
							children: [
								"Sports Profiles (",
								sports.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: sports.map((sp, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border border-slate-200 rounded-xl p-3 text-xs space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-slate-900",
									children: sp.sportName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-slate-600",
									children: [
										sp.playingRole,
										sp.playingPosition,
										sp.battingStyle,
										sp.bowlingStyle,
										sp.jerseyNumber ? `#${sp.jerseyNumber}` : ""
									].filter(Boolean).join(" · ") || "Standard"
								})]
							}, i))
						})] })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200 rounded-2xl p-5 space-y-4 self-start",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-bold text-slate-900",
							children: "Verification Decision"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Reviewer Remarks / Rejection / Info Reason"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 4,
							value: remarks,
							onChange: (e) => {
								remarksDirtyRef.current = true;
								setRemarks(e.target.value);
							},
							placeholder: "Add verification notes or reason for player...",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleProfileDecision("APPROVE"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50",
									children: [submittingDecision === "APPROVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0" }), profile.identityVerification.hasIdentityDoc ? "Verify Identity Doc & Approve" : "Approve Player Profile"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleProfileDecision("UNDER_REVIEW"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50",
									children: [submittingDecision === "UNDER_REVIEW" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), "Mark Under Review"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleProfileDecision("REQUEST_INFO"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50",
									children: [submittingDecision === "REQUEST_INFO" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-3.5 h-3.5 shrink-0" }), "Request Additional Info"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleProfileDecision("REJECT"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50",
									children: [submittingDecision === "REJECT" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5 shrink-0" }), "Reject Registration"]
								})
							]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: `bg-white rounded-2xl border p-5 sm:p-6 space-y-5 ${badgeActive ? "border-emerald-200" : "border-slate-200"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${badgeActive ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-lg font-bold text-slate-900",
								children: [
									"Verification Documents (",
									docsUploadedCount,
									"/2 Uploaded)"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: "Both Aadhaar / Govt ID and at least 1 Achievement Certificate must be uploaded and approved to activate the Verified Badge."
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${docsUploadedCount === 2 ? "bg-sky-100 text-sky-900" : "bg-amber-50 border border-amber-200 text-amber-900"}`,
								children: docsUploadedCount === 2 ? "Both Docs Uploaded" : docsUploadedCount === 1 ? "1 Document Missing" : "Both Docs Missing"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap ${badgeActive ? "bg-emerald-600 text-white" : "bg-slate-100 border border-slate-200 text-slate-700"}`,
								children: badgeActive ? "Badge Active ✓" : "Badge Locked"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-xl border p-4 space-y-3 ${!hasIdDoc ? "bg-amber-50/60 border-dashed border-amber-300" : idVerified ? "bg-emerald-50/50 border-emerald-200" : "bg-slate-50/80 border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: `w-4 h-4 shrink-0 ${!hasIdDoc ? "text-amber-600" : idVerified ? "text-emerald-700" : "text-slate-600"}` }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
										className: "text-sm font-extrabold text-slate-900",
										children: ["1. Aadhaar / Government ID", profile.identityVerification.verificationMethod && profile.identityVerification.verificationMethod !== "NONE" ? ` (${profile.identityVerification.verificationMethod})` : ""]
									}),
									idVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold",
										children: "Verified ✓"
									}) : hasIdDoc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded-full text-[11px] font-bold ${idStatus === "REJECTED" ? "bg-red-100 text-red-800" : idStatus === "INFO_REQUIRED" ? "bg-amber-100 text-amber-900" : "bg-sky-100 text-sky-900"}`,
										children: idStatus === "PENDING" ? "Pending Review" : idStatus.replace(/_/g, " ")
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold",
										children: "Missing"
									})
								]
							}), hasIdDoc && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleOpenIdentityDoc,
								className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), "View Restricted ID Doc"]
							})]
						}), hasIdDoc ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								"Reference:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono text-slate-900",
									children: idRefText || "—"
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "truncate",
								children: [
									"Document:",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-800",
										children: profile.identityVerification.identityDocName || "Uploaded"
									}),
									" ",
									"· Access is audit-logged"
								]
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-amber-900 font-medium",
							children: "Missing — Player has not uploaded an Aadhaar or Government ID document yet."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-xl border p-4 space-y-3 ${!hasAchCert ? "bg-amber-50/60 border-dashed border-amber-300" : verifiedAchCount > 0 ? "bg-emerald-50/50 border-emerald-200" : "bg-slate-50/80 border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: `w-4 h-4 shrink-0 ${!hasAchCert ? "text-amber-600" : verifiedAchCount > 0 ? "text-emerald-700" : "text-amber-600"}` }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
										className: "text-sm font-extrabold text-slate-900",
										children: [
											"2. Achievement Certificate (",
											achievements.length,
											")"
										]
									}),
									verifiedAchCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold",
										children: [verifiedAchCount, " Verified ✓"]
									}) : hasAchCert ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[11px] font-bold",
										children: "Pending Review"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold",
										children: "Missing"
									})
								]
							})
						}), achievements.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-amber-900 font-medium",
							children: "Missing — No achievement certificate uploaded yet. Both documents are required for the Verified Badge and before appearing in the Pending Docs queue."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2.5",
							children: achievements.map((ach) => {
								const achId = ach.id || ach._id || "";
								const hasProof = Boolean(ach.proofFileId);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1 flex-1 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold",
														children: ach.level
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `px-2 py-0.5 rounded text-[11px] font-bold ${ach.verificationStatus === "VERIFIED" ? "bg-emerald-100 text-emerald-800" : ach.verificationStatus === "REJECTED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`,
														children: (ach.verificationStatus || "PENDING").replace(/_/g, " ")
													}),
													!hasProof && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold",
														children: "Proof Missing"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-bold text-sm text-slate-900",
												children: ach.title
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-xs text-slate-600 truncate",
												children: [
													ach.sportName,
													" · ",
													ach.year,
													" · ",
													ach.organizationOrTournament || "Tournament",
													" · Proof: ",
													ach.proofFileName || "Not attached"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											hasProof && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleOpenAchievementProof(ach),
												className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-3.5 h-3.5" }), "Preview Proof"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: achRemarks[achId] || "",
												onChange: (e) => setAchRemarks((prev) => ({
													...prev,
													[achId]: e.target.value
												})),
												placeholder: "Remarks...",
												className: "min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-36 sm:w-40"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: Boolean(achBusyKey?.startsWith(`${achId}:`)),
												onClick: () => handleVerifyAchievement(ach, "VERIFIED"),
												className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60",
												children: [achBusyKey === `${achId}:VERIFIED` && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), "Verify"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: Boolean(achBusyKey?.startsWith(`${achId}:`)),
												onClick: () => handleVerifyAchievement(ach, "ADDITIONAL_INFO_REQUIRED"),
												className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold cursor-pointer disabled:opacity-60",
												children: [achBusyKey === `${achId}:ADDITIONAL_INFO_REQUIRED` && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), "Ask Info"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: Boolean(achBusyKey?.startsWith(`${achId}:`)),
												onClick: () => handleVerifyAchievement(ach, "REJECTED"),
												className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 text-xs font-semibold cursor-pointer disabled:opacity-60",
												children: [achBusyKey === `${achId}:REJECTED` && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), "Reject"]
											})
										]
									})]
								}, achId);
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-white border border-slate-200 rounded-2xl p-6 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-lg font-bold text-slate-900 flex items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-5 h-5 text-slate-500" }),
							"Profile Change & Verification History (",
							auditLogs.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-medium text-slate-500",
						children: "Non-document edits require no approval and are logged with timestamps."
					})]
				}), auditLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: "No changes or review events recorded yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: auditLogs.map((log) => {
						const meta = log.metadata || {};
						const changedFields = Array.isArray(meta.changedFields) ? meta.changedFields : [];
						const changeType = String(meta.changeType || "");
						const isDetailEdit = changeType === "DETAIL_EDIT" || log.action === "PLAYER_DETAILS_UPDATED";
						const isDocChange = changeType === "DOCUMENT_UPDATE" || log.action === "PLAYER_DOCUMENTS_UPDATED" || log.action === "IDENTITY_DATA_PURGED_BY_USER";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5 space-y-2.5 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-900",
												children: log.action.replace(/_/g, " ")
											}),
											isDetailEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-bold",
												children: "Detail Edit · No Approval"
											}),
											isDocChange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold",
												children: "Document Change · Approval Required"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-500",
												children: [
													"by ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-slate-700",
														children: log.actorName
													}),
													" (",
													log.actorRole,
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 tabular-nums shrink-0 font-medium",
										children: new Date(log.createdAt).toLocaleString()
									})]
								}),
								log.remarks && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-700 leading-relaxed",
									children: log.remarks
								}),
								changedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
									diffs: changedFields,
									title: `${changedFields.length} Field${changedFields.length === 1 ? "" : "s"} Changed`,
									accent: isDocChange ? "amber" : "sky",
									maxVisibleDefault: 6
								})
							]
						}, log.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(docPreview),
				onClose: () => setDocPreview(null),
				title: docPreview?.title || "Restricted Document Preview",
				subtitle: "Short-lived audit-logged preview token",
				maxWidthClass: "max-w-3xl",
				children: docPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: docPreview.mimeType.startsWith("image/") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: docPreview.url,
						alt: docPreview.title,
						className: "w-full max-h-[68vh] object-contain rounded-lg border border-slate-200 bg-slate-50"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
						src: docPreview.url,
						title: docPreview.title,
						className: "w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
					})
				})
			})
		]
	});
}
export { AdminPlayerVerificationDetailPage };
