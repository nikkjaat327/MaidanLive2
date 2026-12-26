import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, D as Trophy, Dt as Radio, Nr as CreditCard, Si as Briefcase } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, P as TableSkeleton, d as Modal, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
// src/pages/admin/AdminOrganizerMonetizationPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminOrganizerMonetizationPage() {
	const { adminUser } = useAuth();
	const isSuperOrAdmin = adminUser?.role === "SUPER_ADMIN" || adminUser?.role === "ADMIN";
	const [tournaments, setTournaments] = (0, import_react.useState)([]);
	const [streams, setStreams] = (0, import_react.useState)([]);
	const [plans, setPlans] = (0, import_react.useState)([]);
	const [subscriptions, setSubscriptions] = (0, import_react.useState)([]);
	const [revenueRecords, setRevenueRecords] = (0, import_react.useState)([]);
	const [totalRevenue, setTotalRevenue] = (0, import_react.useState)(0);
	const [staffUsers, setStaffUsers] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [planOpen, setPlanOpen] = (0, import_react.useState)(false);
	const [planCode, setPlanCode] = (0, import_react.useState)("");
	const [planName, setPlanName] = (0, import_react.useState)("");
	const [planPrice, setPlanPrice] = (0, import_react.useState)("0");
	const [planCurrency, setPlanCurrency] = (0, import_react.useState)("INR");
	const [planMaxStreams, setPlanMaxStreams] = (0, import_react.useState)("5");
	const [planMaxTours, setPlanMaxTours] = (0, import_react.useState)("5");
	const [planFeatures, setPlanFeatures] = (0, import_react.useState)("");
	const [savingPlan, setSavingPlan] = (0, import_react.useState)(false);
	const [subOpen, setSubOpen] = (0, import_react.useState)(false);
	const [subUserId, setSubUserId] = (0, import_react.useState)("");
	const [subPlanId, setSubPlanId] = (0, import_react.useState)("");
	const [subStatus, setSubStatus] = (0, import_react.useState)("ACTIVE");
	const [subNotes, setSubNotes] = (0, import_react.useState)("");
	const [savingSub, setSavingSub] = (0, import_react.useState)(false);
	const [revOpen, setRevOpen] = (0, import_react.useState)(false);
	const [revOrganizerId, setRevOrganizerId] = (0, import_react.useState)("");
	const [revTournamentId, setRevTournamentId] = (0, import_react.useState)("");
	const [revSourceType, setRevSourceType] = (0, import_react.useState)("SPONSORSHIP");
	const [revDescription, setRevDescription] = (0, import_react.useState)("");
	const [revAmount, setRevAmount] = (0, import_react.useState)("0");
	const [revCurrency, setRevCurrency] = (0, import_react.useState)("INR");
	const [revStatus, setRevStatus] = (0, import_react.useState)("PAID");
	const [revRef, setRevRef] = (0, import_react.useState)("");
	const [savingRev, setSavingRev] = (0, import_react.useState)(false);
	const loadAll = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const overview = await platformOpsService.getOrganizerOverview();
			setTournaments(overview.tournaments || []);
			setStreams(overview.streams || []);
			setPlans(overview.plans || []);
			setSubscriptions(overview.subscriptions || []);
			setRevenueRecords(overview.revenueRecords || []);
			setTotalRevenue(overview.totalRevenue || 0);
			if (adminUser?.role === "SUPER_ADMIN") {
				const users = await entityService.listUsers().catch(() => []);
				setStaffUsers(users);
			}
		} catch (err) {
			setError(extractApiError(err, "Failed to load organizer workspace."));
		} finally {
			setLoading(false);
		}
	}, [adminUser?.role]);
	(0, import_react.useEffect)(() => {
		loadAll();
	}, [loadAll]);
	async function handleCreatePlan(e) {
		e.preventDefault();
		try {
			setSavingPlan(true);
			setError(null);
			await platformOpsService.createSubscriptionPlan({
				code: planCode.trim().toUpperCase(),
				name: planName.trim(),
				monthlyPrice: Math.max(0, Number(planPrice) || 0),
				currency: planCurrency.trim() || "INR",
				maxActiveStreams: Math.max(1, Number(planMaxStreams) || 5),
				maxTournaments: Math.max(1, Number(planMaxTours) || 5),
				features: planFeatures.split(/\n|,/).map((f) => f.trim()).filter(Boolean)
			});
			setPlanOpen(false);
			setPlanCode("");
			setPlanName("");
			setPlanFeatures("");
			setSuccess("Subscription plan saved.");
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to create subscription plan."));
		} finally {
			setSavingPlan(false);
		}
	}
	async function handleAssignSubscription(e) {
		e.preventDefault();
		if (!subUserId || !subPlanId) return;
		try {
			setSavingSub(true);
			setError(null);
			await platformOpsService.assignOrganizerSubscription({
				organizerUserId: subUserId,
				planId: subPlanId,
				status: subStatus,
				notes: subNotes.trim()
			});
			setSubOpen(false);
			setSuccess("Organizer subscription updated.");
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to assign subscription."));
		} finally {
			setSavingSub(false);
		}
	}
	async function handleCreateRevenue(e) {
		e.preventDefault();
		try {
			setSavingRev(true);
			setError(null);
			await platformOpsService.createRevenueRecord({
				organizerUserId: revOrganizerId || adminUser?.id,
				tournamentId: revTournamentId || null,
				sourceType: revSourceType,
				description: revDescription.trim(),
				amount: Math.max(0, Number(revAmount) || 0),
				currency: revCurrency.trim() || "INR",
				status: revStatus,
				referenceNumber: revRef.trim()
			});
			setRevOpen(false);
			setRevDescription("");
			setRevRef("");
			setSuccess("Revenue ledger entry recorded.");
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to record revenue."));
		} finally {
			setSavingRev(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Organizer Workspace & Monetization"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Manage owned tournaments, broadcasts, organizer subscription plans, and verified revenue ledger records."
				})] }), isSuperOrAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setPlanOpen(true),
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Plan" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: plans.length === 0,
							onClick: () => {
								setSubUserId(staffUsers[0]?.id || adminUser?.id || "");
								setSubPlanId(plans[0]?.id || "");
								setSubOpen(true);
							},
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Assign Plan" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								setRevOrganizerId(adminUser?.id || "");
								setRevOpen(true);
							},
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Record Revenue" })]
						})
					]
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 lg:grid-cols-4 gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: "Managed Tournaments"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1",
								children: tournaments.length
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: "Managed Broadcasts"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1",
								children: streams.length
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: "Active Subscriptions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1",
								children: subscriptions.filter((s) => s.status === "ACTIVE").length
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: "Recorded Revenue"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1",
								children: totalRevenue.toLocaleString()
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "text-sm font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Workspace Tournaments & Broadcasts" })]
						}), tournaments.length === 0 && streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Briefcase, { className: "w-5 h-5" }),
							title: "No tournaments or streams in workspace",
							description: "Create a tournament or launch a stream to manage it from this hub."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 text-xs",
							children: [tournaments.slice(0, 6).map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2.5 rounded-lg border border-slate-100 bg-slate-50 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: t.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-slate-500",
									children: [
										t.sportType,
										" · ",
										t.status
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/admin/tournaments/${t.id}/fixtures`,
									className: "font-semibold text-emerald-700 hover:underline shrink-0",
									children: "Manage Fixtures"
								})]
							}, t.id)), streams.slice(0, 4).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2.5 rounded-lg border border-slate-100 bg-white flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center gap-2 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 text-red-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-900 truncate",
										children: s.matchTitle || `${s.teamAName} vs ${s.teamBName}` || s.youtubeVideoId
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/admin/scoreboard/${s.id}`,
									className: "font-semibold text-slate-700 hover:underline shrink-0",
									children: "Scoreboard"
								})]
							}, s.id))]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-xl p-4 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-sm font-bold text-slate-900 inline-flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-4 h-4 text-slate-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Subscription Plans & Organizer Tiers" })]
							}),
							plans.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-4 text-center",
								children: "No subscription plans defined yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: plans.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-bold text-slate-900",
												children: p.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-xs font-semibold text-emerald-700",
												children: [
													p.currency,
													" ",
													p.monthlyPrice,
													"/mo"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500",
											children: [
												"Max ",
												p.maxActiveStreams,
												" active streams · ",
												p.maxTournaments,
												" tournaments"
											]
										}),
										p.features.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-600",
											children: p.features.join(" · ")
										})
									]
								}, p.id))
							}),
							subscriptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-2 border-t border-slate-100 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-xs font-semibold text-slate-600 uppercase",
									children: "Assigned Subscriptions"
								}), subscriptions.map((sub) => {
									const org = typeof sub.organizerUserId === "object" ? sub.organizerUserId : null;
									const pl = typeof sub.planId === "object" ? sub.planId : null;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-900",
											children: org?.name || "Organizer"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-slate-500",
											children: [" · ", pl?.name || "Plan"]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold",
											children: sub.status
										})]
									}, sub.id);
								})]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 border-b border-slate-200 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-bold text-slate-900",
							children: "Revenue Ledger"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-slate-500 font-mono",
							children: [
								revenueRecords.length,
								" record",
								revenueRecords.length === 1 ? "" : "s"
							]
						})]
					}), revenueRecords.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-6 text-center text-xs text-slate-500",
						children: "No verified revenue records logged yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left border-collapse text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4",
										children: "Date"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4",
										children: "Source"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4",
										children: "Description"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4",
										children: "Reference"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4",
										children: "Status"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-4 text-right",
										children: "Amount"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: revenueRecords.map((rec) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-4 font-mono text-slate-500",
											children: new Date(rec.recordedAt).toLocaleDateString()
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-4 font-semibold text-slate-800",
											children: rec.sourceType
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-4 text-slate-700",
											children: rec.description || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-4 font-mono text-slate-500",
											children: rec.referenceNumber || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-4 font-semibold",
											children: rec.status
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-2.5 px-4 text-right font-mono font-bold text-slate-900",
											children: [
												rec.currency,
												" ",
												rec.amount.toLocaleString()
											]
										})
									]
								}, rec.id))
							})]
						})
					})]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: planOpen,
				onClose: () => setPlanOpen(false),
				title: "Create Subscription Plan",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreatePlan,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Plan Code *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: planCode,
									onChange: (e) => setPlanCode(e.target.value),
									placeholder: "PRO_ORGANIZER",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Plan Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: planName,
									onChange: (e) => setPlanName(e.target.value),
									placeholder: "Pro Organizer",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Monthly Price"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									value: planPrice,
									onChange: (e) => setPlanPrice(e.target.value),
									placeholder: "e.g., 999",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Currency"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: planCurrency,
									onChange: (e) => setPlanCurrency(e.target.value),
									placeholder: "INR",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Max Active Streams"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									value: planMaxStreams,
									onChange: (e) => setPlanMaxStreams(e.target.value),
									placeholder: "e.g., 5",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Max Tournaments"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									value: planMaxTours,
									onChange: (e) => setPlanMaxTours(e.target.value),
									placeholder: "e.g., 10",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Features (comma or line separated)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							value: planFeatures,
							onChange: (e) => setPlanFeatures(e.target.value),
							placeholder: "Custom sponsor overlays, Bracket generator, Analytics",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setPlanOpen(false),
								className: "min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingPlan,
								className: "min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg",
								children: savingPlan ? "Saving..." : "Create Plan"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: subOpen,
				onClose: () => setSubOpen(false),
				title: "Assign Organizer Subscription",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAssignSubscription,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Organizer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: subUserId,
							onChange: (e) => setSubUserId(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: staffUsers.length > 0 ? staffUsers.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: u.id,
								children: [
									u.name,
									" (",
									u.role,
									")"
								]
							}, u.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: adminUser?.id || "",
								children: adminUser?.name
							})
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Plan"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: subPlanId,
							onChange: (e) => setSubPlanId(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: plans.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: p.id,
								children: [
									p.name,
									" (",
									p.currency,
									" ",
									p.monthlyPrice,
									"/mo)"
								]
							}, p.id))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Status"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: subStatus,
							onChange: (e) => setSubStatus(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ACTIVE",
									children: "ACTIVE"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "PENDING",
									children: "PENDING"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "EXPIRED",
									children: "EXPIRED"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "CANCELLED",
									children: "CANCELLED"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Notes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: subNotes,
							onChange: (e) => setSubNotes(e.target.value),
							placeholder: "Optional payment or billing notes...",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSubOpen(false),
								className: "min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingSub,
								className: "min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg",
								children: savingSub ? "Saving..." : "Assign Subscription"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: revOpen,
				onClose: () => setRevOpen(false),
				title: "Record Verified Revenue",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreateRevenue,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Source Type"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: revSourceType,
								onChange: (e) => setRevSourceType(e.target.value),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SPONSORSHIP",
										children: "SPONSORSHIP"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SUBSCRIPTION",
										children: "SUBSCRIPTION"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "REGISTRATION",
										children: "REGISTRATION"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "OTHER",
										children: "OTHER"
									})
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Status"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: revStatus,
								onChange: (e) => setRevStatus(e.target.value),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "PAID",
										children: "PAID"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "RECORDED",
										children: "RECORDED"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "REFUNDED",
										children: "REFUNDED"
									})
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Amount *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								required: true,
								value: revAmount,
								onChange: (e) => setRevAmount(e.target.value),
								placeholder: "e.g., 1500",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Currency"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: revCurrency,
								onChange: (e) => setRevCurrency(e.target.value),
								placeholder: "INR",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Tournament (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: revTournamentId,
									onChange: (e) => setRevTournamentId(e.target.value),
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "None"
									}), tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: t.id,
										children: t.name
									}, t.id))]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Description"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: revDescription,
									onChange: (e) => setRevDescription(e.target.value),
									placeholder: "e.g. Title sponsor invoice #104",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Reference Number (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: revRef,
									onChange: (e) => setRevRef(e.target.value),
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setRevOpen(false),
							className: "min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: savingRev,
							className: "min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg",
							children: savingRev ? "Recording..." : "Record Entry"
						})]
					})]
				})
			})
		]
	});
}
export { AdminOrganizerMonetizationPage };
