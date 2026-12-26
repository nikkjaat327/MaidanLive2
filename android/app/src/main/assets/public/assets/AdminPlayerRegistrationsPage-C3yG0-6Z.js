import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, at as Shield, ht as Search, ot as ShieldCheck, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { a as useAdminPlayerProfilesQuery } from "./useAdminQueries-opNF4hvK.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { A as EmptyState, P as TableSkeleton, Vt as TeamAvatar, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
// src/pages/admin/AdminPlayerRegistrationsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminPlayerRegistrationsPage() {
	const { adminId } = useViewerScope();
	const [statusTab, setStatusTab] = (0, import_react.useState)("PENDING");
	const [search, setSearch] = (0, import_react.useState)("");
	const profilesQuery = useAdminPlayerProfilesQuery(adminId, statusTab, search);
	const profiles = profilesQuery.data?.profiles ?? [];
	const counts = profilesQuery.data?.counts ?? {
		all: 0,
		pending: 0,
		approved: 0,
		verifiedBadge: 0,
		rejected: 0,
		infoRequired: 0
	};
	const loading = profilesQuery.isLoading && !profilesQuery.data;
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (profilesQuery.isError) setError(extractApiError(profilesQuery.error, "Unable to load player registrations."));
		else if (profilesQuery.data) setError(null);
	}, [
		profilesQuery.isError,
		profilesQuery.error,
		profilesQuery.data
	]);
	useScrollRestoration(`admin-player-regs-${statusTab}`, { ready: !loading });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold text-slate-900",
					children: "Player Registrations & Player ID Verification"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Review athlete profiles, inspect Aadhaar / Govt ID and achievement certificates together, and manage Verified Badges."
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1",
					children: [
						{
							id: "PENDING",
							label: "Pending Docs",
							count: counts.pending,
							showDot: counts.pending > 0
						},
						{
							id: "VERIFIED_BADGE",
							label: "Verified Badge",
							count: counts.verifiedBadge ?? 0,
							showDot: false
						},
						{
							id: "APPROVED",
							label: "Active IDs",
							count: counts.approved,
							showDot: false
						},
						{
							id: "INFO_REQUIRED",
							label: "Info Required",
							count: counts.infoRequired,
							showDot: counts.infoRequired > 0
						},
						{
							id: "REJECTED",
							label: "Rejected",
							count: counts.rejected,
							showDot: false
						},
						{
							id: "ALL",
							label: "All",
							count: counts.all,
							showDot: false
						}
					].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": statusTab === tab.id,
						onClick: () => setStatusTab(tab.id),
						className: `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${statusTab === tab.id ? "bg-[#EA580C] text-white" : "text-slate-600 hover:bg-slate-100"}`,
						children: [
							tab.showDot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${statusTab === tab.id ? "bg-white" : "bg-[#EA580C]"}` }),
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
					}, tab.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						placeholder: "Search name, city, or MLP-ID...",
						className: "min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-64"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			profilesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-start",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => void profilesQuery.refetch(),
					className: "px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer",
					children: "Retry Loading Queue"
				})
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 6 }) : profiles.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-6 h-6" }),
				title: "No player registrations in this queue",
				description: "Switch status filter or wait for new athlete submissions."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3 md:hidden",
					children: profiles.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-2xl p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
										name: p.fullName,
										logoUrl: resolveApiMediaUrl(p.profilePhotoUrl),
										size: "sm",
										variant: "player"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-bold text-slate-900 truncate",
											children: p.fullName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-xs text-slate-500",
											children: [
												p.uniquePlayerId || p.mobileNumber,
												" · ",
												p.city,
												", ",
												p.state
											]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${p.approvalStatus === "APPROVED" ? "bg-emerald-100 text-emerald-800" : p.approvalStatus === "REJECTED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`,
									children: p.approvalStatus.replace(/_/g, " ")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5 text-[11px]",
								children: [
									p.identityVerificationStatus === "PENDING" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 font-bold",
										children: "ID Doc Pending"
									}),
									p.identityVerificationStatus === "VERIFIED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold",
										children: "ID Verified ✓"
									}),
									p.hasVerificationBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold",
										children: "Badge Active ✓"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-bold",
										children: p.identityVerificationStatus === "VERIFIED" ? p.achievementsSummary.pending > 0 ? "Cert Pending" : "Needs Certificate" : p.achievementsSummary.verified > 0 ? "Needs ID Verify" : p.achievementsSummary.total > 0 || p.hasIdentityDoc ? "Pending Review" : "0/2 Docs"
									}),
									p.hasUnverifiedUpdates && (p.lastUpdatedFieldsCount || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold",
										children: [
											"Doc Updated (",
											p.lastUpdatedFieldsCount,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-600",
										children: p.sports.join(", ") || "No sports"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/admin/player-registrations/${p.id}`,
								className: "w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }), "Inspect & Verify"]
							})
						]
					}, `m-${p.id}`))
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
										children: "Player"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Sports"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Location"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "ID Check"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-3 px-4",
										children: "Achievements"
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
								children: profiles.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: p.fullName,
													logoUrl: resolveApiMediaUrl(p.profilePhotoUrl),
													size: "sm",
													variant: "player"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "font-bold text-slate-900 flex flex-wrap items-center gap-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "truncate",
																children: p.fullName
															}),
															p.hasUnverifiedUpdates && (p.lastUpdatedFieldsCount || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold",
																children: [
																	"Doc Updated (",
																	p.lastUpdatedFieldsCount,
																	")"
																]
															}),
															p.isMinor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																title: "Minor athlete",
																className: "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-2.5 h-2.5" }), "Minor"]
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-xs text-slate-500",
														children: p.uniquePlayerId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono font-bold text-emerald-700",
															children: p.uniquePlayerId
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.mobileNumber })
													})]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs text-slate-700",
											children: p.sports.join(", ") || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4 text-xs text-slate-600",
											children: [
												p.city,
												", ",
												p.state
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-xs font-mono text-slate-700",
											children: p.verificationMethod === "AADHAAR" ? p.aadhaarMasked || "Masked" : p.verificationMethod
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-3 px-4 text-xs tabular-nums",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-emerald-700",
													children: p.achievementsSummary.verified
												}),
												" verified /",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-amber-700",
													children: p.achievementsSummary.pending
												}),
												" pending"
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${p.approvalStatus === "APPROVED" ? "bg-emerald-100 text-emerald-800" : p.approvalStatus === "REJECTED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`,
														children: p.approvalStatus.replace(/_/g, " ")
													}),
													p.identityVerificationStatus === "PENDING" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-bold",
														children: "ID Pending"
													}),
													p.identityVerificationStatus === "VERIFIED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold",
														children: "ID ✓"
													}),
													p.hasVerificationBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold",
														children: "Badge ✓"
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-block px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold",
														children: p.identityVerificationStatus === "VERIFIED" ? p.achievementsSummary.pending > 0 ? "Cert Pending" : "Cert Missing" : p.achievementsSummary.verified > 0 ? "ID Pending" : p.achievementsSummary.total > 0 || p.hasIdentityDoc ? "Pending" : "0/2 Docs"
													})
												]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-3 px-4 text-right",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/admin/player-registrations/${p.id}`,
												className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), "Inspect & Verify"]
											})
										})
									]
								}, p.id))
							})]
						})
					})
				})]
			})
		]
	});
}
export { AdminPlayerRegistrationsPage };
