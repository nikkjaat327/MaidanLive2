import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Ln as KeyRound, j as Trash2, ot as ShieldCheck } from "./icons-vendor-BrH_wgPl.js";
import { l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { P as TableSkeleton, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/pages/admin/AdminPermissionsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminPermissionsPage() {
	const { adminUser } = useAuth();
	const isSuperOrAdmin = adminUser?.role === "SUPER_ADMIN" || adminUser?.role === "ADMIN";
	const isSuperAdmin = adminUser?.role === "SUPER_ADMIN";
	const [policy, setPolicy] = (0, import_react.useState)({
		enforceAdmin2FA: false,
		maxFailedLoginAttempts: 5,
		lockoutMinutes: 15,
		providerSwitchGraceSeconds: 15,
		requirePlayerAdminApproval: false,
		academyAffiliationMode: "MULTIPLE"
	});
	const [maxFailedInput, setMaxFailedInput] = (0, import_react.useState)("5");
	const [lockoutInput, setLockoutInput] = (0, import_react.useState)("15");
	const [graceInput, setGraceInput] = (0, import_react.useState)("15");
	const [availablePermissions, setAvailablePermissions] = (0, import_react.useState)([]);
	const [assignments, setAssignments] = (0, import_react.useState)([]);
	const [users, setUsers] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [savingPolicy, setSavingPolicy] = (0, import_react.useState)(false);
	const [creatingAssignment, setCreatingAssignment] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [userId, setUserId] = (0, import_react.useState)("");
	const [role, setRole] = (0, import_react.useState)("SCORER");
	const [scopeType, setScopeType] = (0, import_react.useState)("global");
	const [scopeId, setScopeId] = (0, import_react.useState)("");
	const [selectedPerms, setSelectedPerms] = (0, import_react.useState)([]);
	const loadAll = (0, import_react.useCallback)(async () => {
		if (!isSuperOrAdmin) {
			setLoading(false);
			return;
		}
		try {
			setError(null);
			const [policyRes, assignmentList, userList] = await Promise.all([
				authService.getSecurityPolicy(),
				authService.listRoleAssignments().catch(() => []),
				entityService.listUsers().catch(() => [])
			]);
			setPolicy(policyRes.policy);
			setMaxFailedInput(String(policyRes.policy.maxFailedLoginAttempts ?? 5));
			setLockoutInput(String(policyRes.policy.lockoutMinutes ?? 15));
			setGraceInput(String(policyRes.policy.providerSwitchGraceSeconds ?? 15));
			setAvailablePermissions(policyRes.availablePermissions || []);
			setAssignments(assignmentList);
			setUsers(userList);
		} catch (err) {
			setError(extractApiError(err, "Failed to load permissions & security policy."));
		} finally {
			setLoading(false);
		}
	}, [isSuperOrAdmin]);
	(0, import_react.useEffect)(() => {
		loadAll();
	}, [loadAll]);
	if (!isSuperOrAdmin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600",
		children: "Only Administrators can view and manage security policies and scoped role assignments."
	});
	async function handleSavePolicy(e) {
		e.preventDefault();
		try {
			setSavingPolicy(true);
			setError(null);
			const nextPolicy = {
				...policy,
				maxFailedLoginAttempts: Math.max(3, Math.min(20, Number(maxFailedInput) || 5)),
				lockoutMinutes: Math.max(1, Math.min(1440, Number(lockoutInput) || 15)),
				providerSwitchGraceSeconds: Math.max(5, Math.min(120, Number(graceInput) || 15))
			};
			const updated = await authService.updateSecurityPolicy(nextPolicy);
			setPolicy(updated);
			setMaxFailedInput(String(updated.maxFailedLoginAttempts ?? 5));
			setLockoutInput(String(updated.lockoutMinutes ?? 15));
			setGraceInput(String(updated.providerSwitchGraceSeconds ?? 15));
			setSuccess("Platform security policy updated.");
		} catch (err) {
			setError(extractApiError(err, "Failed to save security policy."));
		} finally {
			setSavingPolicy(false);
		}
	}
	function togglePerm(p) {
		setSelectedPerms((prev) => prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]);
	}
	async function handleCreateAssignment(e) {
		e.preventDefault();
		if (!userId) return;
		try {
			setCreatingAssignment(true);
			setError(null);
			await authService.createRoleAssignment({
				userId,
				role,
				scopeType,
				scopeId: scopeId.trim() || void 0,
				permissions: selectedPerms
			});
			setScopeId("");
			setSelectedPerms([]);
			setSuccess("Scoped role assignment created.");
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to create role assignment."));
		} finally {
			setCreatingAssignment(false);
		}
	}
	async function handleDeleteAssignment(id) {
		try {
			setError(null);
			await authService.deleteRoleAssignment(id);
			setSuccess("Role assignment removed.");
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to delete role assignment."));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
				children: "Permissions & Security Policy"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-slate-500 mt-1",
				children: "Configure authentication lockout thresholds, 2FA enforcement, and granular tournament/match permission scopes."
			})] }),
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSavePolicy,
					className: "bg-white border border-slate-200 rounded-xl p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-bold text-slate-900",
								children: "Authentication & Broadcast Policy"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: policy.enforceAdmin2FA,
								onChange: (e) => setPolicy((p) => ({
									...p,
									enforceAdmin2FA: e.target.checked
								})),
								className: "mt-0.5 w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: "Enforce TOTP 2FA for Staff Accounts"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-500 mt-0.5",
									children: "Requires administrators, organizers, and scorers to enable authenticator 2FA."
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: Boolean(policy.requirePlayerAdminApproval),
								onChange: (e) => setPolicy((p) => ({
									...p,
									requirePlayerAdminApproval: e.target.checked
								})),
								className: "mt-0.5 w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: "Require Admin Approval for Player IDs"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-500 mt-0.5",
									children: "When OFF (default), Player IDs are generated immediately upon registration and Aadhaar/ID docs only control the Verified badge. When ON, new registrations wait for admin approval."
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-900",
								children: "Player Academy Affiliation Policy"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: policy.academyAffiliationMode === "SINGLE" ? "SINGLE" : "MULTIPLE",
								onChange: (e) => setPolicy((p) => ({
									...p,
									academyAffiliationMode: e.target.value
								})),
								className: "w-full min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "MULTIPLE",
									children: "Allow Multiple Academy Affiliations per Player (Default)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SINGLE",
									children: "Restrict to Single Active Academy Affiliation"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Max Failed Logins"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 3,
									max: 20,
									value: maxFailedInput,
									onChange: (e) => setMaxFailedInput(e.target.value),
									placeholder: "e.g., 5",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Lockout (Minutes)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									max: 1440,
									value: lockoutInput,
									onChange: (e) => setLockoutInput(e.target.value),
									placeholder: "e.g., 15",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Switch Grace (sec)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 5,
									max: 120,
									value: graceInput,
									onChange: (e) => setGraceInput(e.target.value),
									placeholder: "e.g., 15",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
								})] })
							]
						}),
						policy.updatedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-slate-500",
							children: [
								"Last updated ",
								new Date(policy.updatedAt).toLocaleString(),
								policy.updatedByName ? ` by ${policy.updatedByName}` : ""
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: savingPolicy,
							className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
							children: savingPolicy ? "Saving..." : "Save Security Policy"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200 rounded-xl p-5 space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-5 h-5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-slate-900",
							children: "Assign Scoped Permissions"
						})]
					}), !isSuperAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "Only Super Admins can create or remove scoped role assignments. You can view active scopes below."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCreateAssignment,
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Staff User"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										required: true,
										value: userId,
										onChange: (e) => setUserId(e.target.value),
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Select user..."
										}), users.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: u.id,
											children: [
												u.name,
												" (",
												u.role,
												")"
											]
										}, u.id))]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Scope Type"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: scopeType,
										onChange: (e) => setScopeType(e.target.value),
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "global",
												children: "Global"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "tournament",
												children: "Tournament ID"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "match",
												children: "Match / Stream ID"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "team",
												children: "Team ID"
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Role Label"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: role,
										onChange: (e) => setRole(e.target.value),
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "BROADCASTER",
												children: "BROADCASTER"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "SCORER",
												children: "SCORER"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MODERATOR",
												children: "MODERATOR"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "TOURNAMENT_ORGANIZER",
												children: "TOURNAMENT_ORGANIZER"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ADMIN",
												children: "ADMIN"
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: ["Target Resource ID ", scopeType === "global" ? "(Optional)" : "*"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: scopeId,
										onChange: (e) => setScopeId(e.target.value),
										placeholder: scopeType === "global" ? "Leave empty for global" : "Object ID",
										className: "w-full min-h-[40px] px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-600 mb-1.5",
								children: "Granular Permissions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-2.5 border border-slate-200 rounded-lg bg-slate-50",
								children: availablePermissions.map((perm) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 text-xs text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: selectedPerms.includes(perm),
										onChange: () => togglePerm(perm),
										className: "w-3.5 h-3.5 rounded border-slate-300"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[11px] truncate",
										children: perm
									})]
								}, perm))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: creatingAssignment || !userId,
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: creatingAssignment ? "Assigning..." : "Add Scoped Assignment" })]
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-4 border-b border-slate-200 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-bold text-slate-900",
						children: "Active Scoped Role Assignments"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-mono text-slate-500",
						children: [assignments.length, " active"]
					})]
				}), assignments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-6 text-sm text-slate-500",
					children: "No custom scoped role assignments configured yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "User"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Scope"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Permissions"
							}),
							isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-xs",
						children: assignments.map((a) => {
							const userObj = typeof a.userId === "object" && a.userId ? a.userId : null;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-900",
											children: userObj?.name || "User"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500",
											children: userObj?.email || a.userId
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-800",
												children: a.role
											}),
											" ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-slate-600",
												children: [a.scopeType, a.scopeId ? `:${a.scopeId}` : ""]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 font-mono text-[11px] text-slate-600",
										children: (a.permissions || []).join(", ") || "None"
									}),
									isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-right",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleDeleteAssignment(a.id || a._id),
											className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Remove" })]
										})
									})
								]
							}, a.id || a._id);
						})
					})]
				})]
			})
		]
	});
}
export { AdminPermissionsPage };
