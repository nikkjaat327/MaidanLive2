const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/communityService-Df31C-LT.js","assets/rolldown-runtime-IU03mCrw.js","assets/httpClient-DDeKIgOY.js","assets/dist-CFkD9yQB.js"])))=>i.map(i=>d[i]);
import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cn as LoaderCircle, Cr as ExternalLink, Pi as BadgeCheck, bt as RotateCcw, h as Users, j as Trash2, st as ShieldAlert, xr as Eye, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { T as axios, p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { A as EmptyState, P as TableSkeleton, Tt as useTournamentsListQuery, Vt as TeamAvatar, d as Modal, it as useTeamsListQuery, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CIjgxyrO.js";
import { t as UpdatedFieldsDiffPanel } from "./UpdatedFieldsDiffPanel-DSJjn3aN.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { r as __vitePreload } from "./maidanNativePlugin-DM3P7zRJ.js";
// src/pages/admin/AdminTeamsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminTeamsPage() {
	const { scope } = useViewerScope();
	const queryClient = useQueryClient();
	const teamsQuery = useTeamsListQuery({ includeUnderReview: true });
	const tournamentsQuery = useTournamentsListQuery();
	const teams = teamsQuery.data ?? [];
	const tournaments = tournamentsQuery.data ?? [];
	const loading = teamsQuery.isLoading && !teamsQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (teamsQuery.isError ? extractApiError(teamsQuery.error, "Failed to load teams.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [name, setName] = (0, import_react.useState)("");
	const [shortName, setShortName] = (0, import_react.useState)("");
	const [logoUrl, setLogoUrl] = (0, import_react.useState)("");
	const [sportType, setSportType] = (0, import_react.useState)("Cricket");
	const [city, setCity] = (0, import_react.useState)("");
	const [captainName, setCaptainName] = (0, import_react.useState)("");
	const [tournamentId, setTournamentId] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [reviewBusyId, setReviewBusyId] = (0, import_react.useState)(null);
	const [archiveHistoryTarget, setArchiveHistoryTarget] = (0, import_react.useState)(null);
	const [playersModalTeam, setPlayersModalTeam] = (0, import_react.useState)(null);
	const [teamPlayers, setTeamPlayers] = (0, import_react.useState)([]);
	const [loadingTeamPlayers, setLoadingTeamPlayers] = (0, import_react.useState)(false);
	const loadData = (0, import_react.useCallback)(async () => {
		await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.teamsRoot }), queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot })]);
	}, [queryClient]);
	useScrollRestoration("admin-teams", { ready: !loading });
	function openCreate() {
		setEditing(null);
		setName("");
		setShortName("");
		setLogoUrl("");
		setSportType("Cricket");
		setCity("");
		setCaptainName("");
		setTournamentId("");
		setModalOpen(true);
	}
	function openEdit(team) {
		setEditing(team);
		setName(team.name);
		setShortName(team.shortName || "");
		setLogoUrl(team.logoUrl || "");
		setSportType(team.sportType);
		setCity(team.city || "");
		setCaptainName(team.captainName || "");
		setTournamentId(typeof team.tournamentId === "object" && team.tournamentId ? team.tournamentId._id : team.tournamentId || "");
		setModalOpen(true);
	}
	async function handleSave(e) {
		e.preventDefault();
		try {
			setSaving(true);
			setError(null);
			const payload = {
				name: name.trim(),
				shortName: shortName.trim(),
				logoUrl: logoUrl.trim(),
				sportType,
				city: city.trim(),
				captainName: captainName.trim(),
				tournamentId: tournamentId || null
			};
			if (editing) {
				await entityService.updateTeam(editing.id, payload);
				setSuccess("Team updated.");
			} else {
				await entityService.createTeam(payload);
				setSuccess("Team created.");
			}
			setModalOpen(false);
			await loadData();
		} catch (err) {
			setError(extractApiError(err, "Failed to save team."));
		} finally {
			setSaving(false);
		}
	}
	async function openTeamPlayers(team) {
		setPlayersModalTeam(team);
		const cacheKey = queryKeys.teamDetail(team.id, scope);
		const cached = queryClient.getQueryData(cacheKey);
		if (cached) {
			setTeamPlayers(cached.players || []);
			setLoadingTeamPlayers(false);
		} else {
			setTeamPlayers([]);
			setLoadingTeamPlayers(true);
		}
		try {
			const profile = await queryClient.fetchQuery({
				queryKey: cacheKey,
				queryFn: () => entityService.getTeamProfile(team.id),
				staleTime: CACHE_POLICIES.teams.staleTime,
				gcTime: CACHE_POLICIES.teams.gcTime
			});
			setTeamPlayers(profile.players || []);
		} catch (err) {
			if (!cached) {
				setPlayersModalTeam(null);
				setError(extractApiError(err, "Failed to load team players."));
			}
		} finally {
			setLoadingTeamPlayers(false);
		}
	}
	async function handleDelete() {
		if (!deleteTarget) return;
		const target = deleteTarget;
		try {
			setDeleting(true);
			setError(null);
			await entityService.deleteTeam(target.id);
			setDeleteTarget(null);
			setSuccess("Team deleted.");
			await loadData();
		} catch (err) {
			setDeleteTarget(null);
			if (axios.isAxiosError(err) && err.response?.status === 404) {
				setSuccess("Team was already removed. List refreshed.");
				await loadData();
			} else if (axios.isAxiosError(err) && err.response?.status === 409 && err.response?.data?.canArchive) setArchiveHistoryTarget(target);
			else setError(extractApiError(err, "Failed to delete team."));
		} finally {
			setDeleting(false);
		}
	}
	async function handleArchiveHistoryTeam() {
		if (!archiveHistoryTarget) return;
		try {
			setDeleting(true);
			setError(null);
			const { communityService } = await __vitePreload(async () => {
				const { communityService } = await import("./communityService-Df31C-LT.js").then((n) => n.n);
				return { communityService };
			}, __vite__mapDeps([0,1,2,3]));
			await communityService.archiveTeam(archiveHistoryTarget.id, "Archived by admin to preserve match history");
			setArchiveHistoryTarget(null);
			setSuccess("Team archived safely with all match & tournament history preserved.");
			await loadData();
		} catch (err) {
			setArchiveHistoryTarget(null);
			setError(extractApiError(err, "Failed to archive team."));
		} finally {
			setDeleting(false);
		}
	}
	async function handleToggleUnderReview(t) {
		const nextStatus = t.status === "UNDER_REVIEW" ? "ACTIVE" : "UNDER_REVIEW";
		try {
			setReviewBusyId(t.id);
			setError(null);
			await entityService.setTeamReviewStatus(t.id, nextStatus);
			setSuccess(nextStatus === "UNDER_REVIEW" ? `"${t.name}" marked Under Review and hidden from public pages.` : `"${t.name}" restored to Active and visible publicly.`);
			await loadData();
		} catch (err) {
			setError(extractApiError(err, "Failed to update team review status."));
		} finally {
			setReviewBusyId(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Teams"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Create and manage clubs and squads available for quick selection on live streams."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Team" })]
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : teams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-6 h-6" }),
				title: "No teams in database",
				description: "Add teams so broadcasters can pick them directly when starting streams.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg",
					children: "Create First Team"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3 md:hidden",
					children: teams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-2xl p-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openTeamPlayers(t),
								className: "flex items-center gap-3 text-left min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: t.name,
									logoUrl: t.logoUrl,
									size: "sm"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-bold text-slate-900 truncate",
										children: t.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-slate-500",
										children: [
											t.sportType,
											" ",
											t.city ? `· ${t.city}` : "",
											" ",
											t.captainName ? `· Capt: ${t.captainName}` : ""
										]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-end gap-1 shrink-0",
								children: [t.status === "UNDER_REVIEW" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[10px] font-bold",
									children: "Under Review"
								}), (t.lastUpdatedFields?.length || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold",
									children: [
										"Updated (",
										t.lastUpdatedFields.length,
										")"
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openTeamPlayers(t),
									className: "min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.playerCount ?? 0 })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: reviewBusyId === t.id,
									onClick: () => handleToggleUnderReview(t),
									className: `min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold disabled:opacity-60 ${t.status === "UNDER_REVIEW" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-indigo-50 text-indigo-700 border border-indigo-200"}`,
									children: [reviewBusyId === t.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : t.status === "UNDER_REVIEW" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.status === "UNDER_REVIEW" ? "Restore" : "Under Review" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openEdit(t),
									className: "min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setDeleteTarget(t),
									className: "min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
								})
							]
						})]
					}, `m-${t.id}`))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden md:block bg-white border border-slate-200 rounded-xl overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left border-collapse",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Team"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Sport"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Players"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "City"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4",
									children: "Captain"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "py-3 px-4 text-right",
									children: "Actions"
								})
							]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100 text-sm",
							children: teams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openTeamPlayers(t),
											className: "flex items-center gap-3 text-left group",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												name: t.name,
												logoUrl: t.logoUrl,
												size: "sm"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-900 group-hover:text-[#EA580C] group-hover:underline",
														children: t.name
													}),
													t.shortName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs font-mono text-slate-500",
														children: [
															"(",
															t.shortName,
															")"
														]
													}),
													t.status === "UNDER_REVIEW" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[10px] font-bold",
														children: "Under Review"
													}),
													(t.lastUpdatedFields?.length || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold",
														children: [
															"Updated (",
															t.lastUpdatedFields.length,
															")"
														]
													})
												]
											})]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-slate-600",
										children: t.sportType
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openTeamPlayers(t),
											className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-50 hover:text-[#EA580C] text-xs font-semibold text-slate-700 transition-colors",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: t.playerCount ?? 0
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Players" })
											]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-slate-600",
										children: t.city || "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-slate-600",
										children: t.captainName || "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-right whitespace-nowrap",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: reviewBusyId === t.id,
												onClick: () => handleToggleUnderReview(t),
												className: `inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md mr-1 disabled:opacity-60 ${t.status === "UNDER_REVIEW" ? "text-emerald-700 hover:bg-emerald-50" : "text-indigo-700 hover:bg-indigo-50"}`,
												children: [reviewBusyId === t.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : t.status === "UNDER_REVIEW" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.status === "UNDER_REVIEW" ? "Restore" : "Under Review" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => openEdit(t),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setDeleteTarget(t),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
											})
										]
									})
								]
							}, t.id))
						})]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: modalOpen,
				onClose: () => setModalOpen(false),
				title: editing ? "Edit Team" : "Create Team",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSave,
					className: "space-y-4",
					children: [
						editing?.lastUpdatedFields && editing.lastUpdatedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
							diffs: editing.lastUpdatedFields,
							title: "Recent Team Field Updates",
							updatedAt: editing.lastUpdatedAt,
							accent: "sky",
							maxVisibleDefault: 5
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Team Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: name,
									onChange: (e) => setName(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Short Code (e.g. ROY)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									maxLength: 12,
									value: shortName,
									onChange: (e) => setShortName(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
									children: "Tournament (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: tournamentId,
									onChange: (e) => setTournamentId(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "None"
									}), tournaments.map((tour) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: tour.id,
										children: tour.name
									}, tour.id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "City / Ground"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: city,
									onChange: (e) => setCity(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Captain Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: captainName,
									onChange: (e) => setCaptainName(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Logo URL (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "url",
							value: logoUrl,
							onChange: (e) => setLogoUrl(e.target.value),
							placeholder: "https://...",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setModalOpen(false),
								className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: saving,
								className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: [saving && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving..." : "Save Team" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(playersModalTeam),
				onClose: () => setPlayersModalTeam(null),
				title: `Squad Roster · ${playersModalTeam?.name || ""}`,
				subtitle: `${teamPlayers.length} player${teamPlayers.length === 1 ? "" : "s"} registered`,
				maxWidthClass: "max-w-2xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [loadingTeamPlayers ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 3 }) : teamPlayers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-6 text-center text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl",
						children: "No players linked to this team yet. You can assign players from the Players & Eligibility page."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1",
						children: teamPlayers.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/players/${p.id}`,
							className: "flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:border-[#EA580C] transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: p.name,
								logoUrl: p.avatarUrl,
								size: "sm"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-sm text-slate-900 truncate",
											children: p.name
										}),
										p.isVerified && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" }),
										p.isMinor && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5 text-amber-600 shrink-0" })
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 truncate",
									children: [
										p.role || p.position,
										p.jerseyNumber !== null && p.jerseyNumber !== void 0 ? `#${p.jerseyNumber}` : "",
										p.sportType
									].filter(Boolean).join(" · ")
								})]
							})]
						}, p.id))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100",
						children: [playersModalTeam && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/teams/${playersModalTeam.id}`,
							className: "inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C] hover:underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Public Team Page" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPlayersModalTeam(null),
							className: "min-h-[34px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Close"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteTarget),
				onClose: () => setDeleteTarget(null),
				onConfirm: handleDelete,
				loading: deleting,
				title: "Delete Team",
				message: `Delete "${deleteTarget?.name}" from database? Players on this team will become unassigned.`,
				confirmLabel: "Delete"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(archiveHistoryTarget),
				onClose: () => setArchiveHistoryTarget(null),
				onConfirm: handleArchiveHistoryTeam,
				loading: deleting,
				title: "Archive Team Instead?",
				message: `"${archiveHistoryTarget?.name}" has recorded matches, fixtures, or tournament registrations and cannot be permanently deleted. Archive this team to hide it from active tournament selection while preserving history?`,
				confirmLabel: "Archive Team"
			})
		]
	});
}
export { AdminTeamsPage };
