import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Ln as KeyRound, at as Shield, bn as Lock, ht as Search, j as Trash2, ot as ShieldCheck, xn as LockOpen, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { Ot as useStreamsListQuery, P as TableSkeleton, d as Modal, i as ROLE_LABELS, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CE4nGXKF.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { u as useAdminUsersQuery } from "./useAdminQueries-opNF4hvK.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/pages/admin/AdminUsersPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminUsersPage() {
	const { adminUser } = useAuth();
	const { adminId } = useViewerScope();
	const queryClient = useQueryClient();
	const isSuperOrAdmin = adminUser?.role === "SUPER_ADMIN" || adminUser?.role === "ADMIN";
	const isSuperAdmin = adminUser?.role === "SUPER_ADMIN";
	const usersQuery = useAdminUsersQuery(adminId, isSuperOrAdmin);
	const streamsQuery = useStreamsListQuery(void 0, isSuperOrAdmin);
	const users = usersQuery.data ?? [];
	const streams = streamsQuery.data ?? [];
	const [roleFilter, setRoleFilter] = (0, import_react.useState)("");
	const [search, setSearch] = (0, import_react.useState)("");
	const loading = isSuperOrAdmin && usersQuery.isLoading && !usersQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (usersQuery.isError ? extractApiError(usersQuery.error, "Failed to load users.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [name, setName] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [role, setRole] = (0, import_react.useState)("SCORER");
	const [permissions, setPermissions] = (0, import_react.useState)({
		manageStreams: false,
		manageScores: true,
		manageTournaments: false,
		manageTeams: false,
		managePlayers: false,
		moderateChat: false,
		manageSponsors: false,
		manageVenues: false,
		declareResults: false
	});
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [editUser, setEditUser] = (0, import_react.useState)(null);
	const [editRole, setEditRole] = (0, import_react.useState)("SCORER");
	const [editPerms, setEditPerms] = (0, import_react.useState)({
		manageStreams: false,
		manageScores: true,
		manageTournaments: false,
		manageTeams: false,
		managePlayers: false,
		moderateChat: false,
		manageSponsors: false,
		manageVenues: false,
		declareResults: false
	});
	const [editGranular, setEditGranular] = (0, import_react.useState)("");
	const [editAssignedStreams, setEditAssignedStreams] = (0, import_react.useState)([]);
	const [editNewPassword, setEditNewPassword] = (0, import_react.useState)("");
	const [updatingUser, setUpdatingUser] = (0, import_react.useState)(false);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const loadUsers = (0, import_react.useCallback)(async () => {
		if (!isSuperOrAdmin || !adminId) return;
		await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers(adminId) }), queryClient.invalidateQueries({ queryKey: queryKeys.matchesRoot })]);
	}, [
		isSuperOrAdmin,
		adminId,
		queryClient
	]);
	useScrollRestoration("admin-users", { ready: !loading });
	if (!isSuperOrAdmin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600",
		children: "Only Super Admins and Admins can view and manage user accounts and RBAC roles."
	});
	function handleRolePreset(nextRole) {
		setRole(nextRole);
		if (nextRole === "SUPER_ADMIN" || nextRole === "ADMIN") setPermissions({
			manageStreams: true,
			manageScores: true,
			manageTournaments: true,
			manageTeams: true,
			managePlayers: true,
			moderateChat: true,
			manageSponsors: true,
			manageVenues: true,
			declareResults: true
		});
		else if (nextRole === "TOURNAMENT_ORGANIZER") setPermissions({
			manageStreams: true,
			manageScores: true,
			manageTournaments: true,
			manageTeams: true,
			managePlayers: true,
			moderateChat: true,
			manageSponsors: true,
			manageVenues: true,
			declareResults: true
		});
		else if (nextRole === "BROADCASTER") setPermissions({
			manageStreams: true,
			manageScores: false,
			manageTournaments: false,
			manageTeams: false,
			managePlayers: false,
			moderateChat: false,
			manageSponsors: false,
			manageVenues: false,
			declareResults: false
		});
		else if (nextRole === "MODERATOR") setPermissions({
			manageStreams: false,
			manageScores: false,
			manageTournaments: false,
			manageTeams: false,
			managePlayers: false,
			moderateChat: true,
			manageSponsors: false,
			manageVenues: false,
			declareResults: false
		});
		else if (nextRole === "CAPTAIN") setPermissions({
			manageStreams: false,
			manageScores: false,
			manageTournaments: false,
			manageTeams: false,
			managePlayers: false,
			moderateChat: false,
			manageSponsors: false,
			manageVenues: false,
			declareResults: false
		});
		else setPermissions({
			manageStreams: false,
			manageScores: true,
			manageTournaments: false,
			manageTeams: false,
			managePlayers: false,
			moderateChat: false,
			manageSponsors: false,
			manageVenues: false,
			declareResults: false
		});
	}
	function openEditUserModal(u) {
		setEditUser(u);
		setEditRole(u.role);
		setEditPerms({
			manageStreams: Boolean(u.permissions?.manageStreams),
			manageScores: Boolean(u.permissions?.manageScores),
			manageTournaments: Boolean(u.permissions?.manageTournaments),
			manageTeams: Boolean(u.permissions?.manageTeams),
			managePlayers: Boolean(u.permissions?.managePlayers),
			moderateChat: Boolean(u.permissions?.moderateChat),
			manageSponsors: Boolean(u.permissions?.manageSponsors),
			manageVenues: Boolean(u.permissions?.manageVenues),
			declareResults: Boolean(u.permissions?.declareResults)
		});
		setEditGranular((u.granularPermissions || []).join(", "));
		setEditAssignedStreams(u.assignedStreamIds || []);
		setEditNewPassword("");
	}
	async function handleSaveEditUser(e) {
		e.preventDefault();
		if (!editUser) return;
		try {
			setUpdatingUser(true);
			setError(null);
			const granularList = editGranular.split(",").map((s) => s.trim()).filter(Boolean);
			const payload = {
				role: editRole,
				permissions: editPerms,
				granularPermissions: granularList,
				assignedStreamIds: editAssignedStreams
			};
			if (editNewPassword.trim().length >= 6) payload.newPassword = editNewPassword.trim();
			await entityService.updateUser(editUser.id, payload);
			setEditUser(null);
			setSuccess(`Updated account & permissions for ${editUser.email}.`);
			await loadUsers();
		} catch (err) {
			setError(extractApiError(err, "Failed to update user account."));
		} finally {
			setUpdatingUser(false);
		}
	}
	async function handleCreate(e) {
		e.preventDefault();
		try {
			setSaving(true);
			setError(null);
			await entityService.createUser({
				name: name.trim(),
				email: email.trim(),
				password,
				role,
				permissions
			});
			setModalOpen(false);
			setName("");
			setEmail("");
			setPassword("");
			setSuccess("Administrative user created.");
			await loadUsers();
		} catch (err) {
			setError(extractApiError(err, "Failed to create user."));
		} finally {
			setSaving(false);
		}
	}
	async function toggleActive(u) {
		try {
			setError(null);
			await entityService.updateUser(u.id, { isActive: !u.isActive });
			setSuccess(`Updated active status for ${u.email}.`);
			await loadUsers();
		} catch (err) {
			setError(extractApiError(err, "Failed to update user status."));
		}
	}
	async function handleUnlockUser(u) {
		try {
			setError(null);
			await entityService.updateUser(u.id, { unlockAccount: true });
			setSuccess(`Unlocked account and reset failed attempts for ${u.email}.`);
			await loadUsers();
		} catch (err) {
			setError(extractApiError(err, "Failed to unlock account."));
		}
	}
	async function handleDelete() {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			await entityService.deleteUser(deleteTarget.id);
			setDeleteTarget(null);
			setSuccess("User deleted.");
			await loadUsers();
		} catch (err) {
			setError(extractApiError(err, "Failed to delete user."));
		} finally {
			setDeleting(false);
		}
	}
	const q = search.trim().toLowerCase();
	const filteredUsers = users.filter((u) => {
		if (roleFilter && u.role !== roleFilter) return false;
		if (!q) return true;
		return `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(q);
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Users & Role Permissions"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Manage staff, members, 2FA enrollment, lockouts, and stream-level scoring permissions."
				})] }), isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setModalOpen(true),
					className: "min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 whitespace-nowrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Create Staff Account" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row items-stretch sm:items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1 max-w-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						placeholder: "Search name or email...",
						className: "w-full min-h-[40px] pl-9 pr-3 text-sm border border-slate-300 rounded-lg bg-white"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: roleFilter,
					onChange: (e) => setRoleFilter(e.target.value),
					className: "min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All Roles"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "SUPER_ADMIN",
							children: "Super Admin"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "ADMIN",
							children: "Admin"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "TOURNAMENT_ORGANIZER",
							children: "Tournament Organizer"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "BROADCASTER",
							children: "Broadcaster"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "MODERATOR",
							children: "Moderator"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "SCORER",
							children: "Scorer"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "CAPTAIN",
							children: "Member (Legacy Captain)"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "SPECTATOR",
							children: "Member"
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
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
								children: "Role & Security"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Permissions"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Status"
							}),
							isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: filteredUsers.map((u) => {
							const isLocked = Boolean(u.lockedUntil) && new Date(u.lockedUntil).getTime() > Date.now();
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-medium text-slate-900",
											children: u.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: u.email
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "inline-flex items-center gap-1.5 font-medium text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ROLE_LABELS[u.role] || u.role })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap gap-1.5 mt-1",
											children: [u.totpEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3 h-3" }), "2FA"]
											}), isLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }), "Locked"]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-xs text-slate-600",
										children: [u.role === "SUPER_ADMIN" ? "Full Access" : u.role === "SPECTATOR" || u.role === "CAPTAIN" ? "Team, Tournament & Viewing Portal" : [
											u.permissions?.manageStreams && "Streams",
											u.permissions?.manageScores && "Scores",
											u.permissions?.manageTournaments && "Tournaments",
											u.permissions?.manageTeams && "Teams",
											u.permissions?.managePlayers && "Players",
											u.permissions?.moderateChat && "Chat Mod",
											u.permissions?.manageSponsors && "Sponsors",
											u.permissions?.manageVenues && "Venues",
											u.permissions?.declareResults && "Results"
										].filter(Boolean).join(", ") || "None", (u.granularPermissions || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-mono text-[10px] text-[#EA580C] mt-0.5",
											children: ["+ ", u.granularPermissions.join(", ")]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs font-semibold",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: u.isActive ? "text-emerald-600" : "text-red-600",
											children: u.isActive ? "Active" : "Suspended"
										})
									}),
									isSuperAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-right whitespace-nowrap",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => openEditUserModal(u),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
											}),
											isLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleUnlockUser(u),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 rounded-md mr-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Unlock" })]
											}),
											u.id !== adminUser?.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => toggleActive(u),
												className: "px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
												children: u.isActive ? "Suspend" : "Activate"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setDeleteTarget(u),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
											})] })
										]
									})
								]
							}, u.id);
						})
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: modalOpen,
				onClose: () => setModalOpen(false),
				title: "Create Staff Account",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreate,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Full Name *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							value: name,
							onChange: (e) => setName(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Email *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "email",
							required: true,
							value: email,
							onChange: (e) => setEmail(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Password *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							required: true,
							minLength: 6,
							value: password,
							onChange: (e) => setPassword(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Role"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: role,
							onChange: (e) => handleRolePreset(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SCORER",
									children: "Scorer"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "BROADCASTER",
									children: "Broadcaster"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "MODERATOR",
									children: "Moderator"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "TOURNAMENT_ORGANIZER",
									children: "Tournament Organizer"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ADMIN",
									children: "Admin"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SUPER_ADMIN",
									children: "Super Admin"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SPECTATOR",
									children: "Member"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-2 border-t border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-700",
								children: "Module Permissions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2 text-sm",
								children: [
									["manageStreams", "Manage Streams"],
									["manageScores", "Update Scores"],
									["manageTournaments", "Manage Tournaments"],
									["manageTeams", "Manage Teams"],
									["managePlayers", "Manage Players"],
									["moderateChat", "Moderate Chat"],
									["manageSponsors", "Manage Sponsors"],
									["manageVenues", "Manage Venues"],
									["declareResults", "Declare Results"]
								].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: Boolean(permissions[key]),
										onChange: (e) => setPermissions((p) => ({
											...p,
											[key]: e.target.checked
										})),
										className: "w-4 h-4 rounded border-slate-300"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
								}, key))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setModalOpen(false),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: saving,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: saving ? "Creating..." : "Create Account"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(editUser),
				onClose: () => setEditUser(null),
				title: `Edit Account: ${editUser?.name || ""}`,
				subtitle: editUser?.email,
				maxWidthClass: "max-w-2xl",
				children: editUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveEditUser,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Role"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: editRole,
								onChange: (e) => setEditRole(e.target.value),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SCORER",
										children: "Scorer"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "BROADCASTER",
										children: "Broadcaster"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "MODERATOR",
										children: "Moderator"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "TOURNAMENT_ORGANIZER",
										children: "Tournament Organizer"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ADMIN",
										children: "Admin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SUPER_ADMIN",
										children: "Super Admin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CAPTAIN",
										children: "Member (Legacy Captain)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SPECTATOR",
										children: "Member"
									})
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Reset Password (Optional, min 6 chars)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									minLength: 6,
									value: editNewPassword,
									onChange: (e) => setEditNewPassword(e.target.value),
									placeholder: "Leave blank to keep existing",
									className: "w-full min-h-[40px] pl-8 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})]
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-2 border-t border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-700",
								children: "Module Permissions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs",
								children: [
									["manageStreams", "Manage Streams"],
									["manageScores", "Update Scores"],
									["manageTournaments", "Manage Tournaments"],
									["manageTeams", "Manage Teams"],
									["managePlayers", "Manage Players"],
									["moderateChat", "Moderate Chat"],
									["manageSponsors", "Manage Sponsors"],
									["manageVenues", "Manage Venues"],
									["declareResults", "Declare Results"]
								].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: Boolean(editPerms[key]),
										onChange: (e) => setEditPerms((p) => ({
											...p,
											[key]: e.target.checked
										})),
										className: "w-3.5 h-3.5 rounded border-slate-300"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
								}, key))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Granular Permission Overrides (comma-separated, e.g. matches:manage_stream)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: editGranular,
							onChange: (e) => setEditGranular(e.target.value),
							placeholder: "matches:manage_stream, scores:update",
							className: "w-full min-h-[40px] px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
						})] }),
						streams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1.5",
							children: "Assigned Broadcast Streams (for Scorer scope)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 border border-slate-200 rounded-lg bg-slate-50",
							children: streams.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs text-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: editAssignedStreams.includes(st.id),
									onChange: () => setEditAssignedStreams((prev) => prev.includes(st.id) ? prev.filter((item) => item !== st.id) : [...prev, st.id]),
									className: "w-3.5 h-3.5 rounded border-slate-300"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: st.matchTitle || `${st.teamAName} vs ${st.teamBName}` || st.id
								})]
							}, st.id))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEditUser(null),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: updatingUser,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: updatingUser ? "Saving..." : "Save Changes"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteTarget),
				onClose: () => setDeleteTarget(null),
				onConfirm: handleDelete,
				loading: deleting,
				title: "Delete User Account",
				message: `Permanently remove "${deleteTarget?.email}"?`,
				confirmLabel: "Delete"
			})
		]
	});
}
export { AdminUsersPage };
