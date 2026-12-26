import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Pi as BadgeCheck, b as UserCheck, h as Users, ht as Search, j as Trash2, st as ShieldAlert, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { T as axios, p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { A as EmptyState, P as TableSkeleton, Vt as TeamAvatar, ct as usePlayersListQuery, d as Modal, it as useTeamsListQuery, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CE4nGXKF.js";
import { t as PlayerPhotoUploadField } from "./PlayerPhotoUploadField-6tRVn3JN.js";
import { n as getEntityId, r as resolveTeamId } from "./dedupe-BJFKg7vu.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
// src/pages/admin/AdminPlayersPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function computeIsMinor(dob) {
	if (!dob) return false;
	const parsed = new Date(dob);
	if (isNaN(parsed.getTime())) return false;
	return (Date.now() - parsed.getTime()) / 315576e5 < 18;
}
function AdminPlayersPage() {
	const queryClient = useQueryClient();
	const playersQuery = usePlayersListQuery();
	const teamsQuery = useTeamsListQuery();
	const players = playersQuery.data ?? [];
	const teams = teamsQuery.data ?? [];
	const loading = playersQuery.isLoading && !playersQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (playersQuery.isError ? extractApiError(playersQuery.error, "Failed to load players.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [name, setName] = (0, import_react.useState)("");
	const [teamId, setTeamId] = (0, import_react.useState)("");
	const [sportType, setSportType] = (0, import_react.useState)("Cricket");
	const [role, setRole] = (0, import_react.useState)("");
	const [jerseyNumber, setJerseyNumber] = (0, import_react.useState)("");
	const [dateOfBirth, setDateOfBirth] = (0, import_react.useState)("");
	const [isVerified, setIsVerified] = (0, import_react.useState)(false);
	const [avatarUrl, setAvatarUrl] = (0, import_react.useState)("");
	const [avatarPublicId, setAvatarPublicId] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [searchTerm, setSearchTerm] = (0, import_react.useState)("");
	const [teamFilter, setTeamFilter] = (0, import_react.useState)("");
	const loadData = (0, import_react.useCallback)(async () => {
		await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot }), queryClient.invalidateQueries({ queryKey: queryKeys.teamsRoot })]);
	}, [queryClient]);
	useScrollRestoration("admin-players", { ready: !loading });
	function openCreate() {
		setEditing(null);
		setName("");
		setTeamId("");
		setSportType("Cricket");
		setRole("");
		setJerseyNumber("");
		setDateOfBirth("");
		setIsVerified(false);
		setAvatarUrl("");
		setAvatarPublicId("");
		setModalOpen(true);
	}
	function openEdit(player) {
		setEditing(player);
		setName(player.name);
		setTeamId(resolveTeamId(player.teamId));
		setSportType(player.sportType);
		setRole(player.role || "");
		setJerseyNumber(player.jerseyNumber !== null && player.jerseyNumber !== void 0 ? String(player.jerseyNumber) : "");
		setDateOfBirth(player.dateOfBirth ? player.dateOfBirth.slice(0, 10) : "");
		setIsVerified(Boolean(player.isVerified));
		setAvatarUrl(player.avatarUrl || "");
		setAvatarPublicId(player.avatarPublicId || "");
		setModalOpen(true);
	}
	async function handleSave(e) {
		e.preventDefault();
		try {
			setSaving(true);
			setError(null);
			const payload = {
				name: name.trim(),
				teamId: teamId || null,
				sportType,
				role: role.trim(),
				jerseyNumber: jerseyNumber !== "" ? Number(jerseyNumber) : null,
				dateOfBirth: dateOfBirth || "",
				isMinor: computeIsMinor(dateOfBirth),
				isVerified,
				avatarUrl: avatarUrl.trim(),
				avatarPublicId: avatarUrl.trim() ? avatarPublicId : ""
			};
			if (editing) {
				await entityService.updatePlayer(editing.id, payload);
				setSuccess("Player updated.");
			} else {
				await entityService.createPlayer(payload);
				setSuccess("Player added.");
			}
			setModalOpen(false);
			await loadData();
		} catch (err) {
			setError(extractApiError(err, "Failed to save player."));
		} finally {
			setSaving(false);
		}
	}
	async function handleToggleVerify(player) {
		try {
			setError(null);
			await platformOpsService.verifyPlayer(player.id, !player.isVerified);
			setSuccess(!player.isVerified ? `Verified player "${player.name}".` : `Removed verification from "${player.name}".`);
			await loadData();
		} catch (err) {
			setError(extractApiError(err, "Failed to update verification status."));
		}
	}
	async function handleDelete() {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			setError(null);
			await entityService.deletePlayer(deleteTarget.id);
			setDeleteTarget(null);
			setSuccess("Player deleted.");
			await loadData();
		} catch (err) {
			setDeleteTarget(null);
			if (axios.isAxiosError(err) && err.response?.status === 404) {
				setSuccess("Player was already removed. List refreshed.");
				await loadData();
			} else setError(extractApiError(err, "Failed to delete player."));
		} finally {
			setDeleting(false);
		}
	}
	const dobMinor = computeIsMinor(dateOfBirth);
	const uniquePlayers = (0, import_react.useMemo)(() => {
		const seenIds = /* @__PURE__ */ new Set();
		const list = [];
		for (const p of players) {
			const pid = getEntityId(p);
			if (pid) {
				if (seenIds.has(pid)) continue;
				seenIds.add(pid);
			}
			list.push(p);
		}
		return list;
	}, [players]);
	const filteredPlayers = (0, import_react.useMemo)(() => {
		const q = searchTerm.trim().toLowerCase();
		const seenIds = /* @__PURE__ */ new Set();
		return uniquePlayers.filter((p) => {
			const pid = getEntityId(p);
			if (pid) {
				if (seenIds.has(pid)) return false;
				seenIds.add(pid);
			}
			const pTeamId = resolveTeamId(p.teamId);
			if (teamFilter === "__unassigned__" && pTeamId) return false;
			if (teamFilter && teamFilter !== "__unassigned__" && pTeamId !== teamFilter) return false;
			if (!q) return true;
			const teamName = typeof p.teamId === "object" && p.teamId ? p.teamId.name.toLowerCase() : "";
			return p.name.toLowerCase().includes(q) || (p.role || "").toLowerCase().includes(q) || teamName.includes(q);
		});
	}, [
		uniquePlayers,
		searchTerm,
		teamFilter
	]);
	const teamCountMap = (0, import_react.useMemo)(() => {
		const counts = /* @__PURE__ */ new Map();
		for (const p of uniquePlayers) {
			const pTeamId = resolveTeamId(p.teamId);
			if (pTeamId) counts.set(pTeamId, (counts.get(pTeamId) || 0) + 1);
		}
		return counts;
	}, [uniquePlayers]);
	const totalPlayers = uniquePlayers.length;
	const assignedCount = uniquePlayers.filter((p) => Boolean(resolveTeamId(p.teamId))).length;
	const verifiedCount = uniquePlayers.filter((p) => p.isVerified).length;
	const minorCount = uniquePlayers.filter((p) => p.isMinor).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Players & Eligibility"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Manage athlete rosters, age/minor status (<18), and organizer verification badges."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 whitespace-nowrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Player" })]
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 lg:grid-cols-4 gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs font-medium text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Players" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-[#EA580C]" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums",
							children: totalPlayers
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs font-medium text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Assigned to Teams" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-4 h-4 text-blue-600" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums",
							children: assignedCount
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs font-medium text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Verified Athletes" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-4 h-4 text-emerald-600" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums",
							children: verifiedCount
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs font-medium text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Minors (<18)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-4 h-4 text-amber-600" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-bold text-amber-700 mt-1 tabular-nums",
							children: minorCount
						})]
					})
				]
			}),
			players.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: searchTerm,
							onChange: (e) => setSearchTerm(e.target.value),
							placeholder: "Search player, role, or team...",
							className: "min-h-[38px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-56 sm:w-64"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: teamFilter,
						onChange: (e) => setTeamFilter(e.target.value),
						className: "min-h-[38px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: "",
								children: [
									"All Teams (",
									totalPlayers,
									")"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "__unassigned__",
								children: "Unassigned Players"
							}),
							teams.map((tm) => {
								const tid = getEntityId(tm);
								const count = teamCountMap.get(tid) || 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: tid,
									children: [
										tm.name,
										" (",
										count,
										")"
									]
								}, tid);
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs font-mono text-slate-500",
					children: [
						"Showing ",
						filteredPlayers.length,
						" of ",
						totalPlayers,
						" players"
					]
				})]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : players.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-6 h-6" }),
				title: "No players registered",
				description: "Add athletes and link them to teams.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg",
					children: "Add First Player"
				})
			}) : filteredPlayers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-6 h-6" }),
				title: "No matching players",
				description: "Try clearing your team filter or search query."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Player"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Team"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Sport / Role"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Eligibility"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Jersey"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: filteredPlayers.map((p) => {
							const pid = getEntityId(p);
							const teamObj = typeof p.teamId === "object" && p.teamId ? p.teamId : null;
							const resolvedTid = resolveTeamId(p.teamId);
							const teamName = teamObj ? teamObj.name : "Unassigned";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 font-medium text-slate-900",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												name: p.name,
												logoUrl: p.avatarUrl,
												size: "sm"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/players/${pid}`,
													className: "hover:text-[#EA580C] hover:underline",
													children: p.name
												}), p.isVerified && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													title: "Verified Athlete",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-4 h-4 text-emerald-600 shrink-0" })
												})]
											}), p.dateOfBirth && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px] font-mono text-slate-400",
												children: ["DOB: ", p.dateOfBirth.slice(0, 10)]
											})] })]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-slate-600",
										children: teamObj && resolvedTid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: `/teams/${resolvedTid}`,
											className: "font-medium text-slate-800 hover:text-[#EA580C] hover:underline",
											children: teamName
										}) : teamName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: p.sportType }), p.role && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs text-slate-400",
											children: p.role
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5",
											children: [p.isMinor ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3 h-3" }), "Minor (<18)"]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium",
												children: "Standard"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleToggleVerify(p),
												className: `px-2 py-0.5 rounded font-semibold transition-colors ${p.isVerified ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
												children: p.isVerified ? "Verified" : "Verify"
											})]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 font-mono tabular-nums text-slate-600",
										children: p.jerseyNumber !== null && p.jerseyNumber !== void 0 ? `#${p.jerseyNumber}` : "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-right whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openEdit(p),
											className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setDeleteTarget(p),
											className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
										})]
									})
								]
							}, pid);
						})
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: modalOpen,
				onClose: () => setModalOpen(false),
				title: editing ? "Edit Player" : "Add Player",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSave,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Player Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: name,
									onChange: (e) => setName(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Team"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: teamId,
									onChange: (e) => setTeamId(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Unassigned"
									}), teams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: t.id,
										children: t.name
									}, t.id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Sport"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: sportType,
									onChange: (e) => setSportType(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: sp,
										children: sp
									}, sp))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Role / Position"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: role,
									onChange: (e) => setRole(e.target.value),
									placeholder: "e.g. Batsman, Raider, Striker",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "Date of Birth (Optional)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: dateOfBirth,
										onChange: (e) => setDateOfBirth(e.target.value),
										className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
									}),
									dateOfBirth && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[11px] mt-1 font-semibold ${dobMinor ? "text-orange-600" : "text-emerald-600"}`,
										children: dobMinor ? "Auto-detected: Minor (<18 years)" : "Auto-detected: Adult (18+)"
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Jersey Number"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 999,
									value: jerseyNumber,
									onChange: (e) => setJerseyNumber(e.target.value),
									placeholder: "e.g., 18",
									className: "w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700",
										children: "Player Photo (Optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPhotoUploadField, {
										playerName: name,
										avatarUrl,
										avatarPublicId,
										portal: "admin",
										onChange: ({ avatarUrl: nextUrl, avatarPublicId: nextPid }) => {
											setAvatarUrl(nextUrl);
											setAvatarPublicId(nextPid);
										}
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: isVerified,
								onChange: (e) => setIsVerified(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-emerald-600"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mark athlete ID & eligibility as Organizer Verified" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setModalOpen(false),
								className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: saving,
								className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: saving ? "Saving..." : "Save Player"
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
				title: "Delete Player",
				message: `Delete "${deleteTarget?.name}" from database?`,
				confirmLabel: "Delete"
			})
		]
	});
}
export { AdminPlayersPage };
