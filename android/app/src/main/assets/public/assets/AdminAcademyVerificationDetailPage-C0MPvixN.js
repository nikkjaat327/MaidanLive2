import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, Cr as ExternalLink, Fi as Award, Gn as History, Ni as Ban, Wr as Clock, Xr as CircleX, a as X, bn as Lock, bt as RotateCcw, gr as Flag, h as Users, ii as CircleAlert, mn as MapPin, ri as CircleCheck, xr as Eye, zn as IndianRupee } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { Mt as academyService, P as TableSkeleton, d as Modal, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { t as buildAcademyMapUrl } from "./mapLink-8yATPT85.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { n as useAdminAcademyDetailQuery } from "./useAdminQueries-opNF4hvK.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { t as UpdatedFieldsDiffPanel } from "./UpdatedFieldsDiffPanel-DSJjn3aN.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { n as notifyAdminPendingChanged } from "./adminPendingEvents-Cv0pL-kx.js";
// src/pages/admin/AdminAcademyVerificationDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminAcademyVerificationDetailPage() {
	const { id = "" } = useParams();
	const { adminId } = useViewerScope();
	const queryClient = useQueryClient();
	const detailQuery = useAdminAcademyDetailQuery(adminId, id);
	const academy = detailQuery.data?.academy ?? null;
	const auditLogs = detailQuery.data?.auditLogs ?? [];
	const loading = detailQuery.isLoading && !detailQuery.data;
	const [remarks, setRemarks] = (0, import_react.useState)("");
	const remarksDirtyRef = (0, import_react.useRef)(false);
	const [submittingDecision, setSubmittingDecision] = (0, import_react.useState)(null);
	const submitting = Boolean(submittingDecision);
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (detailQuery.isError ? extractApiError(detailQuery.error, "Unable to load academy details.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [docPreviewUrl, setDocPreviewUrl] = (0, import_react.useState)(null);
	const [lightboxImgUrl, setLightboxImgUrl] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		remarksDirtyRef.current = false;
	}, [id]);
	(0, import_react.useEffect)(() => {
		if (academy && !remarksDirtyRef.current) setRemarks(academy.adminRemarks || "");
	}, [academy]);
	const loadDetail = (0, import_react.useCallback)(async () => {
		if (!id) return;
		await Promise.all([
			...adminId ? [queryClient.invalidateQueries({ queryKey: queryKeys.adminAcademyDetail(adminId, id) })] : [],
			queryClient.invalidateQueries({ queryKey: queryKeys.adminRoot }),
			queryClient.invalidateQueries({ queryKey: queryKeys.academiesRoot })
		]);
	}, [
		adminId,
		id,
		queryClient
	]);
	useScrollRestoration(`admin-academy-detail-${id}`, { ready: !loading });
	const handleOpenOwnerDoc = async () => {
		if (!academy) return;
		setError(null);
		try {
			const rel = await academyService.adminGetIdentityDocPreviewUrl(academy.id);
			setDocPreviewUrl(resolveApiMediaUrl(rel));
		} catch (err) {
			setError(extractApiError(err, "Unable to open restricted owner identity document."));
		}
	};
	const handleDecision = async (decision) => {
		if (!academy) return;
		if ((decision === "REJECT" || decision === "REJECT_UPDATES" || decision === "REQUEST_INFO" || decision === "SUSPEND") && !remarks.trim()) {
			setError("Please enter reviewer remarks for rejecting, suspending, or requesting info.");
			return;
		}
		setSubmittingDecision(decision);
		setError(null);
		try {
			await academyService.adminReviewAcademy(academy.id, decision, remarks.trim());
			remarksDirtyRef.current = false;
			setSuccess(`Academy decision applied (${decision.replace(/_/g, " ")}).`);
			await loadDetail();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to process academy decision."));
		} finally {
			setSubmittingDecision(null);
		}
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 6 });
	if (!academy) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
			type: "error",
			message: error || "Academy not found."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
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
			(() => {
				const pendingObj = academy.pendingUpdates || {};
				const pendingDiffs = Array.isArray(pendingObj.changedFields) ? pendingObj.changedFields : [];
				const fallbackDiffs = Array.isArray(academy.lastUpdatedFields) ? academy.lastUpdatedFields : [];
				const activeDiffs = pendingDiffs.length > 0 ? pendingDiffs : fallbackDiffs;
				if (academy.hasPendingReverification && academy.pendingUpdates) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [activeDiffs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
						diffs: activeDiffs,
						title: "Pending Owner Updates Awaiting Admin Approval",
						subtitle: "Compare previous live values with newly submitted edits before publishing.",
						updatedAt: pendingObj.requestedAt || academy.lastUpdatedAt,
						accent: "sky"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-sm font-bold text-sky-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-sky-700" }), "Pending Owner Updates Awaiting Admin Approval"]
							}), pendingObj.requestedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] text-sky-700 tabular-nums",
								children: ["Submitted ", new Date(pendingObj.requestedAt).toLocaleString()]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs",
							children: Object.entries(pendingObj).filter(([k]) => ![
								"requestedAt",
								"identityVerificationUpdate",
								"changedFields"
							].includes(k)).map(([key, val]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white border border-sky-200 rounded-lg p-2.5 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-sky-900 uppercase tracking-wide text-[10px]",
									children: key
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-slate-800 break-words",
									children: typeof val === "object" && val !== null ? JSON.stringify(val) : String(val)
								})]
							}, key))
						})]
					}), Array.isArray(pendingObj.images) && pendingObj.images.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs font-bold text-sky-950",
							children: [
								"Updated Gallery Preview (",
								pendingObj.images.length,
								" photos)"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: pendingObj.images.map((img, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setLightboxImgUrl(resolveApiMediaUrl(img.url)),
								className: "w-20 h-14 rounded-lg overflow-hidden border border-sky-300 bg-white",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: img.url,
									alt: `${academy.name} updated photo ${idx + 1}`,
									variant: "academy",
									maxWidth: 240,
									className: "w-full h-full"
								})
							}, idx))
						})]
					})]
				});
				if (fallbackDiffs.length > 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
					diffs: fallbackDiffs,
					title: "Recently Updated Fields by Academy Owner",
					subtitle: "Exact changes submitted since previous review.",
					updatedAt: academy.lastUpdatedAt,
					accent: "amber"
				});
				return null;
			})(),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-3 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-2xl font-bold text-slate-900",
								children: academy.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: buildAcademyMapUrl(academy),
								target: "_blank",
								rel: "noopener noreferrer",
								className: "inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#EA580C] hover:underline mt-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										academy.fullAddress,
										", ",
										academy.city,
										", ",
										academy.state,
										", ",
										academy.country
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3 shrink-0" })
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold",
								children: academy.approvalStatus.replace(/_/g, " ")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-700",
							children: academy.description || "No description provided."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-xs text-slate-500",
								children: "Owner / Manager"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "font-semibold text-slate-900",
								children: academy.ownerManagerName
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "text-xs text-slate-500",
								children: "Contact"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
								className: "font-mono text-slate-900",
								children: [
									academy.contactMobile,
									" ",
									academy.contactEmail ? `· ${academy.contactEmail}` : ""
								]
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-bold text-sm text-slate-900",
								children: [
									"Academy Gallery (",
									academy.images?.length || 0,
									"/5)"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 gap-3",
								children: (academy.images || []).map((img, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setLightboxImgUrl(resolveApiMediaUrl(img.url)),
									className: "aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100 block cursor-zoom-in",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
										src: img.url,
										alt: `${academy.name} ${i + 1}`,
										variant: "academy",
										maxWidth: 640,
										showRetryButton: true,
										className: "w-full h-full"
									})
								}, i))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-bold text-sm text-slate-900 flex items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "w-4 h-4 text-emerald-600" }),
										"Sports Programs & Game-Wise Fees (",
										academy.sports?.length || 0,
										")"
									]
								}),
								academy.feeDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex flex-wrap gap-x-4 gap-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-slate-800",
										children: [
											"General Fee (",
											academy.feeDetails.feeDisplayMode,
											"):"
										]
									}), academy.feeDetails.feeDisplayMode === "contact" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-600",
										children: "Contact Academy"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										academy.feeDetails.admissionFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Admission: ₹", academy.feeDetails.admissionFee] }),
										academy.feeDetails.monthlyFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Monthly: ₹", academy.feeDetails.monthlyFee] }),
										academy.feeDetails.quarterlyFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Quarterly: ₹", academy.feeDetails.quarterlyFee] }),
										academy.feeDetails.annualFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Annual: ₹", academy.feeDetails.annualFee] })
									] })]
								}),
								(academy.sports || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: (academy.sports || []).map((sp, i) => {
										const batchOut = [];
										for (const b of sp.genderBatches || []) {
											const s = String(b || "").trim();
											if (s === "Mixed" || s === "All") batchOut.push("Boys", "Girls");
											else if (s) batchOut.push(s);
										}
										const cleanBatches = Array.from(new Set(batchOut));
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-bold text-slate-900",
													children: sp.sportName
												}),
												sp.ageGroups?.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-600",
													children: ["Ages: ", sp.ageGroups.join(", ")]
												}),
												cleanBatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-600",
													children: ["Batches: ", cleanBatches.join(", ")]
												}),
												sp.skillLevels?.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-600",
													children: ["Levels: ", sp.skillLevels.join(", ")]
												}),
												(sp.trainingDays || sp.trainingTimings) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-slate-600",
													children: ["Schedule: ", [sp.trainingDays, sp.trainingTimings].filter(Boolean).join(" · ")]
												}),
												sp.feeMode && sp.feeMode !== "inherit" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "pt-1 border-t border-slate-200 font-semibold text-emerald-800",
													children: sp.feeMode === "contact" ? "Game Fee: Contact Academy" : [
														sp.admissionFee != null ? `Adm ₹${sp.admissionFee}` : "",
														sp.monthlyFee != null ? `₹${sp.monthlyFee}/mo` : "",
														sp.quarterlyFee != null ? `₹${sp.quarterlyFee}/qtr` : "",
														sp.annualFee != null ? `₹${sp.annualFee}/yr` : ""
													].filter(Boolean).join(" · ") || "Custom fee"
												})
											]
										}, i);
									})
								})
							]
						}),
						(academy.coaches || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-bold text-sm text-slate-900 flex items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-emerald-600" }),
									"Coaching Staff (",
									academy.coaches?.length || 0,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: (academy.coaches || []).map((c, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start gap-3 text-xs",
									children: [c.photoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setLightboxImgUrl(resolveApiMediaUrl(c.photoUrl)),
										className: "w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shrink-0 cursor-zoom-in",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
											src: c.photoUrl,
											alt: c.name,
											name: c.name,
											variant: "player",
											maxWidth: 160,
											className: "w-full h-full"
										})
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-12 h-12 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center font-bold shrink-0",
										children: (c.name || "C").trim().charAt(0).toUpperCase()
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-bold text-slate-900 truncate",
												children: c.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-semibold text-emerald-700",
												children: [c.role || "Coach", c.sportName].filter(Boolean).join(" · ")
											}),
											(c.experienceYears != null || c.qualifications) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-slate-600",
												children: [c.experienceYears != null ? `${c.experienceYears} yrs exp` : "", c.qualifications || ""].filter(Boolean).join(" · ")
											}),
											c.achievements && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start gap-1 text-amber-800 font-medium",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: c.achievements })]
											})
										]
									})]
								}, idx))
							})]
						}),
						academy.identityVerification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "font-bold text-slate-900 flex items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 text-emerald-700" }),
										"Owner Identity (",
										academy.identityVerification.verificationMethod,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-mono text-slate-700",
									children: academy.identityVerification.aadhaarMasked || `${academy.identityVerification.alternativeIdType || ""} ${academy.identityVerification.alternativeIdMasked || ""}`
								})]
							}), academy.identityVerification.hasIdentityDoc && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleOpenOwnerDoc,
								className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), "View Restricted Owner Doc"]
							})]
						}),
						academy.reports && academy.reports.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-red-50 border border-red-200 rounded-xl p-4 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-bold text-xs text-red-900 flex items-center gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-3.5 h-3.5" }),
									"User Reports (",
									academy.reports.length,
									")"
								]
							}), academy.reports.map((rep) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs text-red-900 bg-white/80 rounded-lg p-2.5 border border-red-200",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: rep.reason }),
									" — ",
									rep.details || "No extra details"
								]
							}, rep.id))]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200 rounded-2xl p-5 space-y-4 self-start",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-bold text-slate-900",
							children: "Academy Moderation"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Reviewer Remarks"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 4,
							value: remarks,
							onChange: (e) => {
								remarksDirtyRef.current = true;
								setRemarks(e.target.value);
							},
							placeholder: "Enter approval notes, required changes, or suspension reason...",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								academy.hasPendingReverification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("APPROVE_UPDATES"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60",
									children: [submittingDecision === "APPROVE_UPDATES" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0" }), "Approve & Publish Updates"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("REJECT_UPDATES"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60",
									children: [submittingDecision === "REJECT_UPDATES" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5 shrink-0" }), "Reject Pending Updates"]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("APPROVE"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60",
									children: [submittingDecision === "APPROVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0" }), "Approve Academy"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("UNDER_REVIEW"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60",
									children: [submittingDecision === "UNDER_REVIEW" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5 shrink-0" }), "Mark Under Review"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("REQUEST_INFO"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60",
									children: [submittingDecision === "REQUEST_INFO" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-3.5 h-3.5 shrink-0" }), "Request Info"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("REJECT"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60",
									children: [submittingDecision === "REJECT" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5 shrink-0" }), "Reject Academy"]
								}),
								academy.approvalStatus === "SUSPENDED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("RESTORE"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60",
									children: [submittingDecision === "RESTORE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 shrink-0" }), "Restore Suspended Academy"]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleDecision("SUSPEND"),
									className: "w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-red-100 text-slate-700 hover:text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60",
									children: [submittingDecision === "SUSPEND" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3.5 h-3.5 shrink-0" }), "Suspend Listing"]
								})
							]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-white border border-slate-200 rounded-2xl p-6 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "font-display text-lg font-bold text-slate-900 flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-5 h-5 text-slate-500" }),
						"Audit History (",
						auditLogs.length,
						")"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100 text-xs",
					children: auditLogs.map((log) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-2.5 flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: log.action }),
							" by ",
							log.actorName,
							" (",
							log.actorRole,
							")",
							log.remarks ? ` — "${log.remarks}"` : ""
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-400 tabular-nums",
							children: new Date(log.createdAt).toLocaleString()
						})]
					}, log.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(docPreviewUrl),
				onClose: () => setDocPreviewUrl(null),
				title: `Restricted Owner Identity Document — ${academy.name}`,
				subtitle: academy.identityVerification?.identityDocName || "Audit-logged short-lived document viewer",
				maxWidthClass: "max-w-3xl",
				children: docPreviewUrl && (() => {
					const mime = String(academy.identityVerification?.identityDocMimeType || "").toLowerCase();
					const docName = String(academy.identityVerification?.identityDocName || "").toLowerCase();
					const isImage = mime.startsWith("image/") || !mime.includes("pdf") && /\.(jpg|jpeg|png|webp|gif)$/i.test(docName);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [isImage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: docPreviewUrl,
							alt: "Owner identity document",
							className: "max-h-[68vh] w-auto mx-auto rounded-lg border border-slate-200 object-contain bg-slate-50"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
							src: docPreviewUrl,
							title: "Owner ID Document",
							className: "w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: `${docPreviewUrl}${docPreviewUrl.includes("?") ? "&" : "?"}download=1`,
								className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold",
								children: "Download Document"
							})
						})]
					});
				})()
			}),
			lightboxImgUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "dialog",
				"aria-modal": "true",
				className: "fixed inset-0 z-[95] bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4",
				onClick: () => setLightboxImgUrl(null),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setLightboxImgUrl(null),
					"aria-label": "Close image preview",
					className: "absolute top-4 right-4 w-10 h-10 rounded-full bg-white text-slate-900 hover:bg-slate-100 flex items-center justify-center shadow-lg",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
					src: lightboxImgUrl,
					alt: academy.name,
					variant: "academy",
					fallbackMode: "icon",
					loading: "eager",
					maxWidth: 1600,
					showRetryButton: true,
					onClick: (e) => e.stopPropagation(),
					className: "flex items-center justify-center rounded-xl",
					imgClassName: "max-w-[94vw] max-h-[86vh] rounded-xl object-contain shadow-2xl"
				})]
			})
		]
	});
}
export { AdminAcademyVerificationDetailPage };
