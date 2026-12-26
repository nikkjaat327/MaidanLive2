import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cr as ExternalLink, D as Trophy, Dt as Radio, J as Sparkles, On as Link2, hi as Calendar, ir as GitBranch, j as Trash2, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { t as tournamentWorkflowService } from "./tournamentWorkflowService-DvORvg8u.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as TournamentBracket } from "./TournamentBracket-Bx-mDYFi.js";
import { A as EmptyState, P as TableSkeleton, d as Modal, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CE4nGXKF.js";
// src/pages/admin/AdminFixturesPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminFixturesPage() {
	const { id: routeTournamentId } = useParams();
	const navigate = useNavigate();
	const [tournaments, setTournaments] = (0, import_react.useState)([]);
	const [selectedId, setSelectedId] = (0, import_react.useState)(routeTournamentId || "");
	const [fixtures, setFixtures] = (0, import_react.useState)([]);
	const [standings, setStandings] = (0, import_react.useState)([]);
	const [teams, setTeams] = (0, import_react.useState)([]);
	const [venues, setVenues] = (0, import_react.useState)([]);
	const [streams, setStreams] = (0, import_react.useState)([]);
	const [viewTab, setViewTab] = (0, import_react.useState)("LIST");
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [loadingDetails, setLoadingDetails] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [genOpen, setGenOpen] = (0, import_react.useState)(false);
	const [genFormat, setGenFormat] = (0, import_react.useState)("KNOCKOUT");
	const [genTeamIds, setGenTeamIds] = (0, import_react.useState)([]);
	const [genGroupCount, setGenGroupCount] = (0, import_react.useState)("2");
	const [genReplace, setGenReplace] = (0, import_react.useState)(false);
	const [generating, setGenerating] = (0, import_react.useState)(false);
	const [createOpen, setCreateOpen] = (0, import_react.useState)(false);
	const [roundNumber, setRoundNumber] = (0, import_react.useState)("1");
	const [roundName, setRoundName] = (0, import_react.useState)("Round 1");
	const [groupName, setGroupName] = (0, import_react.useState)("");
	const [matchFormat, setMatchFormat] = (0, import_react.useState)("");
	const [matchNumber, setMatchNumber] = (0, import_react.useState)("1");
	const [teamAId, setTeamAId] = (0, import_react.useState)("");
	const [teamBId, setTeamBId] = (0, import_react.useState)("");
	const [venueId, setVenueId] = (0, import_react.useState)("");
	const [location, setLocation] = (0, import_react.useState)("");
	const [scheduledAt, setScheduledAt] = (0, import_react.useState)("");
	const [savingFixture, setSavingFixture] = (0, import_react.useState)(false);
	const [editTarget, setEditTarget] = (0, import_react.useState)(null);
	const [editRoundNumber, setEditRoundNumber] = (0, import_react.useState)("1");
	const [editMatchNumber, setEditMatchNumber] = (0, import_react.useState)("1");
	const [editRoundName, setEditRoundName] = (0, import_react.useState)("");
	const [editGroupName, setEditGroupName] = (0, import_react.useState)("");
	const [editMatchFormat, setEditMatchFormat] = (0, import_react.useState)("");
	const [editTeamAId, setEditTeamAId] = (0, import_react.useState)("");
	const [editTeamBId, setEditTeamBId] = (0, import_react.useState)("");
	const [editVenueId, setEditVenueId] = (0, import_react.useState)("");
	const [editLocation, setEditLocation] = (0, import_react.useState)("");
	const [editScheduledAt, setEditScheduledAt] = (0, import_react.useState)("");
	const [editStatus, setEditStatus] = (0, import_react.useState)("SCHEDULED");
	const [updatingFixture, setUpdatingFixture] = (0, import_react.useState)(false);
	const [linkTarget, setLinkTarget] = (0, import_react.useState)(null);
	const [linkStreamId, setLinkStreamId] = (0, import_react.useState)("");
	const [linkYoutubeInput, setLinkYoutubeInput] = (0, import_react.useState)("");
	const [linkStatus, setLinkStatus] = (0, import_react.useState)("UPCOMING");
	const [linking, setLinking] = (0, import_react.useState)(false);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const loadBase = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const [allTours, allTeams, allVenues, allStreams] = await Promise.all([
				entityService.listTournaments(),
				entityService.listTeams(),
				platformOpsService.listVenues().catch(() => []),
				liveStreamService.listStreams()
			]);
			setTournaments(allTours);
			setTeams(allTeams);
			setVenues(allVenues);
			setStreams(allStreams);
			if (routeTournamentId) setSelectedId(routeTournamentId);
			else if (allTours.length > 0 && !selectedId) setSelectedId(allTours[0].id);
		} catch (err) {
			setError(extractApiError(err, "Failed to load tournament metadata."));
		} finally {
			setLoading(false);
		}
	}, [routeTournamentId, selectedId]);
	const loadTournamentFixtures = (0, import_react.useCallback)(async (tid) => {
		if (!tid) return;
		try {
			setLoadingDetails(true);
			setError(null);
			const [fxList, table] = await Promise.all([tournamentWorkflowService.listFixtures(tid), tournamentWorkflowService.getStandings(tid)]);
			setFixtures(fxList);
			setStandings(table);
		} catch (err) {
			setError(extractApiError(err, "Failed to load fixtures and standings."));
		} finally {
			setLoadingDetails(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadBase();
	}, [loadBase]);
	(0, import_react.useEffect)(() => {
		if (routeTournamentId && routeTournamentId !== selectedId) setSelectedId(routeTournamentId);
	}, [routeTournamentId, selectedId]);
	(0, import_react.useEffect)(() => {
		if (selectedId) loadTournamentFixtures(selectedId);
	}, [selectedId, loadTournamentFixtures]);
	const selectedTournament = tournaments.find((t) => t.id === selectedId) || null;
	const tournamentTeams = teams.filter((tm) => {
		return (typeof tm.tournamentId === "object" && tm.tournamentId ? tm.tournamentId._id : tm.tournamentId) === selectedId || (selectedTournament?.teamIds || []).includes(tm.id);
	});
	const eligibleTeams = tournamentTeams.length >= 2 ? tournamentTeams : teams;
	function openGenerateModal() {
		if (!selectedTournament) return;
		setGenFormat(selectedTournament.format || "KNOCKOUT");
		const preselected = eligibleTeams.map((t) => t.id);
		setGenTeamIds(preselected);
		setGenGroupCount(String(selectedTournament.groupCount || 2));
		setGenReplace(false);
		setGenOpen(true);
	}
	function toLocalDatetimeInput(iso) {
		if (!iso) return "";
		const d = new Date(iso);
		if (isNaN(d.getTime())) return "";
		const pad = (n) => String(n).padStart(2, "0");
		return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
	}
	function openCreateModal() {
		setRoundNumber("1");
		setRoundName("Round 1");
		setGroupName("");
		setMatchFormat("");
		setMatchNumber(String(fixtures.length + 1));
		setTeamAId("");
		setTeamBId("");
		setVenueId("");
		setLocation(selectedTournament?.location || "");
		setScheduledAt("");
		setCreateOpen(true);
	}
	function openEditModal(fx) {
		setEditTarget(fx);
		setEditRoundNumber(String(fx.roundNumber || 1));
		setEditMatchNumber(String(fx.matchNumber || 1));
		setEditRoundName(fx.roundName || "");
		setEditGroupName(fx.groupName || "");
		setEditMatchFormat(fx.matchFormat || "");
		setEditTeamAId(fx.teamAId ? String(fx.teamAId) : "");
		setEditTeamBId(fx.teamBId ? String(fx.teamBId) : "");
		setEditVenueId(typeof fx.venueId === "object" && fx.venueId ? fx.venueId.id || fx.venueId._id || "" : fx.venueId || "");
		setEditLocation(fx.location || "");
		setEditScheduledAt(toLocalDatetimeInput(fx.scheduledAt));
		setEditStatus(fx.status || "SCHEDULED");
	}
	async function handleGenerate(e) {
		e.preventDefault();
		if (!selectedId) return;
		if (genTeamIds.length < 2) {
			setError("Select at least 2 teams to generate fixtures.");
			return;
		}
		try {
			setGenerating(true);
			setError(null);
			await tournamentWorkflowService.generateFixtures(selectedId, {
				format: genFormat,
				teamIds: genTeamIds,
				groupCount: Math.max(1, Number(genGroupCount) || 2),
				replaceExisting: genReplace
			});
			setGenOpen(false);
			setSuccess("Fixtures and bracket slots generated in MongoDB.");
			await loadTournamentFixtures(selectedId);
		} catch (err) {
			setError(extractApiError(err, "Failed to generate fixtures."));
		} finally {
			setGenerating(false);
		}
	}
	async function handleCreateFixture(e) {
		e.preventDefault();
		if (!selectedId) return;
		try {
			setSavingFixture(true);
			setError(null);
			const tA = teams.find((t) => t.id === teamAId);
			const tB = teams.find((t) => t.id === teamBId);
			await tournamentWorkflowService.createFixture(selectedId, {
				roundNumber: Math.max(1, Number(roundNumber) || 1),
				roundName: roundName.trim() || `Round ${roundNumber}`,
				groupName: groupName.trim(),
				matchFormat: matchFormat.trim(),
				matchNumber: Math.max(1, Number(matchNumber) || 1),
				teamAId: teamAId || null,
				teamBId: teamBId || null,
				teamAName: tA?.name || "TBD",
				teamBName: tB?.name || "TBD",
				venueId: venueId || null,
				location: location.trim(),
				scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null
			});
			setCreateOpen(false);
			setSuccess("Fixture scheduled.");
			await loadTournamentFixtures(selectedId);
		} catch (err) {
			setError(extractApiError(err, "Failed to create fixture."));
		} finally {
			setSavingFixture(false);
		}
	}
	async function handleUpdateFixture(e) {
		e.preventDefault();
		if (!editTarget) return;
		if (editTeamAId && editTeamBId && editTeamAId === editTeamBId) {
			setError("Team A and Team B cannot be the same team.");
			return;
		}
		try {
			setUpdatingFixture(true);
			setError(null);
			const tA = teams.find((t) => t.id === editTeamAId);
			const tB = teams.find((t) => t.id === editTeamBId);
			await tournamentWorkflowService.updateFixture(editTarget.id, {
				roundNumber: Math.max(1, Number(editRoundNumber) || 1),
				matchNumber: Math.max(1, Number(editMatchNumber) || 1),
				roundName: editRoundName.trim() || `Round ${editRoundNumber}`,
				groupName: editGroupName.trim(),
				matchFormat: editMatchFormat.trim(),
				teamAId: editTeamAId || null,
				teamBId: editTeamBId || null,
				teamAName: tA?.name || "TBD",
				teamBName: tB?.name || "TBD",
				venueId: editVenueId || null,
				location: editLocation.trim(),
				scheduledAt: editScheduledAt ? new Date(editScheduledAt).toISOString() : null,
				status: editStatus
			});
			setEditTarget(null);
			setSuccess("Fixture updated and affected teams notified.");
			await loadTournamentFixtures(selectedId);
		} catch (err) {
			setError(extractApiError(err, "Failed to update fixture."));
		} finally {
			setUpdatingFixture(false);
		}
	}
	async function handleLinkStream(e) {
		e.preventDefault();
		if (!linkTarget) return;
		if (!linkStreamId && !linkYoutubeInput.trim()) {
			setError("Select an existing live stream or enter a YouTube Video ID / URL to create one.");
			return;
		}
		try {
			setLinking(true);
			setError(null);
			await tournamentWorkflowService.linkStream(linkTarget.id, {
				liveStreamId: linkStreamId || void 0,
				youtubeInput: linkYoutubeInput.trim() || void 0,
				status: linkStatus
			});
			setLinkTarget(null);
			setLinkStreamId("");
			setLinkYoutubeInput("");
			setSuccess("Live stream linked to fixture.");
			await Promise.all([loadBase(), loadTournamentFixtures(selectedId)]);
		} catch (err) {
			setError(extractApiError(err, "Failed to link stream to fixture."));
		} finally {
			setLinking(false);
		}
	}
	async function handleDeleteFixture() {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			await tournamentWorkflowService.deleteFixture(deleteTarget.id);
			setDeleteTarget(null);
			setSuccess("Fixture removed.");
			await loadTournamentFixtures(selectedId);
		} catch (err) {
			setError(extractApiError(err, "Failed to delete fixture."));
		} finally {
			setDeleting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Fixtures, Brackets & Standings"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Generate knockout brackets or group/league schedules, link live streams, and review points tables."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: selectedId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: openGenerateModal,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-Generate" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: openCreateModal,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Fixture" })]
					})] })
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
				title: "No tournaments found",
				description: "Create a tournament first before generating brackets and match fixtures.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/admin/tournaments",
					className: "min-h-[42px] inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg",
					children: "Go to Tournaments"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-xs font-semibold text-slate-600 whitespace-nowrap",
							children: "Tournament:"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: selectedId,
							onChange: (e) => {
								const next = e.target.value;
								setSelectedId(next);
								navigate(`/admin/tournaments/${next}/fixtures`);
							},
							className: "flex-1 max-w-md min-h-[40px] px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-lg bg-white",
							children: tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: t.id,
								children: [
									t.name,
									" (",
									t.sportType,
									" · ",
									(t.format || "KNOCKOUT").replace(/_/g, " "),
									")"
								]
							}, t.id))
						}),
						selectedId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/tournaments/${selectedId}`,
							className: "inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Public Page" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" })]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0",
					children: [
						["LIST", "Fixtures List"],
						["BRACKET", "Bracket View"],
						["STANDINGS", "Points Table"]
					].map(([tab, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setViewTab(tab),
						className: `min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${viewTab === tab ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
						children: label
					}, tab))
				})]
			}), loadingDetails ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : viewTab === "BRACKET" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TournamentBracket, { fixtures }) : viewTab === "STANDINGS" ? standings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
				title: "No standings data yet",
				description: "Standings calculate automatically from confirmed match results."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "#"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Team"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Group"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 font-mono",
								children: "P"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 font-mono",
								children: "W"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 font-mono",
								children: "L"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 font-mono",
								children: "D/T"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 font-mono",
								children: "Pts"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 font-mono",
								children: "Diff / NRR"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: standings.map((row, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "hover:bg-slate-50",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-mono text-slate-500",
									children: idx + 1
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-semibold text-slate-900",
									children: row.teamName
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 text-xs text-slate-500",
									children: row.groupName || "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-mono tabular-nums",
									children: row.played
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-mono tabular-nums text-emerald-700 font-semibold",
									children: row.won
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-mono tabular-nums text-red-600",
									children: row.lost
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-mono tabular-nums",
									children: row.drawn + row.tied
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-mono tabular-nums font-bold text-slate-900",
									children: row.points
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 font-mono tabular-nums text-xs text-slate-600",
									children: row.netRunRate !== null && row.netRunRate !== void 0 ? `NRR ${row.netRunRate >= 0 ? "+" : ""}${row.netRunRate.toFixed(3)}` : `${row.scoreDiff >= 0 ? "+" : ""}${row.scoreDiff}`
								})
							]
						}, row.teamId))
					})]
				})
			}) : fixtures.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "w-6 h-6" }),
				title: "No fixtures created yet",
				description: "Use Auto-Generate to build knockout or league fixtures from participating teams, or add a single fixture manually."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Match"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Teams"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Schedule / Venue"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Status / Result"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: fixtures.map((fx) => {
							const streamObj = typeof fx.liveStreamId === "object" && fx.liveStreamId ? fx.liveStreamId : null;
							const linkedStreamId = streamObj ? streamObj.id || streamObj._id : fx.liveStreamId;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-semibold text-slate-900",
											children: fx.roundName || `Round ${fx.roundNumber}`
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-xs text-slate-500 font-mono",
											children: [
												"Match #",
												fx.matchNumber,
												fx.groupName ? ` · ${fx.groupName}` : "",
												fx.matchFormat ? ` · ${fx.matchFormat}` : ""
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 font-medium text-slate-900",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: fx.teamAName || "TBD" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-slate-400",
												children: "vs"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: fx.teamBName || (fx.isBye ? "BYE" : "TBD") })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-xs text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fx.scheduledAt ? new Date(fx.scheduledAt).toLocaleString() : "Unscheduled" })]
										}), fx.location && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-500 mt-0.5",
											children: fx.location
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-block px-2 py-0.5 rounded font-semibold ${fx.status === "LIVE" ? "bg-red-100 text-red-700" : fx.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`,
											children: fx.status
										}), fx.resultSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-emerald-800 font-medium mt-1",
											children: fx.resultSummary
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-right whitespace-nowrap",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => openEditModal(fx),
												className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-md mr-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit Fixture" })]
											}),
											linkedStreamId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/admin/scoreboard/${linkedStreamId}`,
												className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 rounded-md mr-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Scoreboard" })]
											}) : !fx.isBye && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setLinkTarget(fx);
													setLinkStreamId("");
													setLinkYoutubeInput("");
												},
												className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-md mr-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Link Stream" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setDeleteTarget(fx),
												className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
											})
										]
									})
								]
							}, fx.id);
						})
					})]
				})
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: genOpen,
				onClose: () => setGenOpen(false),
				title: "Auto-Generate Fixtures & Bracket",
				subtitle: "Creates structured match slots in MongoDB and links next-round knockout progression automatically.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleGenerate,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Format"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: genFormat,
								onChange: (e) => setGenFormat(e.target.value),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "KNOCKOUT",
										children: "Knockout Bracket"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "LEAGUE",
										children: "League / Round-Robin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "GROUP_STAGE",
										children: "Group Stage"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "GROUP_KNOCKOUT",
										children: "Group Stage + Knockout"
									})
								]
							})] }), (genFormat === "GROUP_STAGE" || genFormat === "GROUP_KNOCKOUT") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Number of Groups"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								max: 8,
								value: genGroupCount,
								onChange: (e) => setGenGroupCount(e.target.value),
								placeholder: "e.g., 2",
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1.5",
							children: [
								"Select Teams (",
								genTeamIds.length,
								" selected)"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-3 border border-slate-200 rounded-lg bg-slate-50",
							children: eligibleTeams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs text-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: genTeamIds.includes(tm.id),
									onChange: () => setGenTeamIds((prev) => prev.includes(tm.id) ? prev.filter((x) => x !== tm.id) : [...prev, tm.id]),
									className: "w-3.5 h-3.5 rounded border-slate-300"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: tm.name
								})]
							}, tm.id))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: genReplace,
								onChange: (e) => setGenReplace(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-red-600"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Replace existing fixtures for this tournament" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setGenOpen(false),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: generating || genTeamIds.length < 2,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50",
								children: generating ? "Generating..." : "Generate Fixtures"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: createOpen,
				onClose: () => setCreateOpen(false),
				title: "Schedule Manual Fixture",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreateFixture,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Round #"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								value: roundNumber,
								onChange: (e) => setRoundNumber(e.target.value),
								placeholder: "e.g., 1",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Match #"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								value: matchNumber,
								onChange: (e) => setMatchNumber(e.target.value),
								placeholder: "e.g., 1",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Round Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: roundName,
								onChange: (e) => setRoundName(e.target.value),
								placeholder: "Quarter Final",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Group (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: groupName,
								onChange: (e) => setGroupName(e.target.value),
								placeholder: "Group A",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Team A"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: teamAId,
								onChange: (e) => setTeamAId(e.target.value),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "TBD"
								}), teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: tm.id,
									children: tm.name
								}, tm.id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Team B"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: teamBId,
								onChange: (e) => setTeamBId(e.target.value),
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "TBD"
								}), teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: tm.id,
									children: tm.name
								}, tm.id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Venue"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: venueId,
								onChange: (e) => {
									const id = e.target.value;
									setVenueId(id);
									const found = venues.find((v) => v.id === id);
									if (found) setLocation([found.name, found.city].filter(Boolean).join(", "));
								},
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Manual location"
								}), venues.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: v.id,
									children: v.name
								}, v.id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Location"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: location,
								onChange: (e) => setLocation(e.target.value),
								placeholder: "e.g., Main Ground, Jaipur",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Scheduled Date & Time"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "datetime-local",
									value: scheduledAt,
									onChange: (e) => setScheduledAt(e.target.value),
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Match Format (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: matchFormat,
									onChange: (e) => setMatchFormat(e.target.value),
									placeholder: "e.g. T20, 10 Overs, Best of 3 Sets, 20m x 2",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setCreateOpen(false),
							className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: savingFixture,
							className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
							children: savingFixture ? "Saving..." : "Create Fixture"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(editTarget),
				onClose: () => setEditTarget(null),
				title: `Edit Fixture · Match #${editTarget?.matchNumber || ""}`,
				subtitle: "Changes automatically update linked streams, schedules, and notify affected teams.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleUpdateFixture,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Round #"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								value: editRoundNumber,
								onChange: (e) => setEditRoundNumber(e.target.value),
								placeholder: "e.g., 1",
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Match #"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								value: editMatchNumber,
								onChange: (e) => setEditMatchNumber(e.target.value),
								placeholder: "e.g., 1",
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Round Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: editRoundName,
								onChange: (e) => setEditRoundName(e.target.value),
								placeholder: "Quarter Final",
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Group"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: editGroupName,
								onChange: (e) => setEditGroupName(e.target.value),
								placeholder: "Group A",
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Team A"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: editTeamAId,
								onChange: (e) => setEditTeamAId(e.target.value),
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "TBD"
								}), teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: tm.id,
									children: tm.name
								}, tm.id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Team B"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: editTeamBId,
								onChange: (e) => setEditTeamBId(e.target.value),
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "TBD"
								}), teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: tm.id,
									children: tm.name
								}, tm.id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Venue"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: editVenueId,
								onChange: (e) => {
									const id = e.target.value;
									setEditVenueId(id);
									const found = venues.find((v) => v.id === id);
									if (found) setEditLocation([found.name, found.city].filter(Boolean).join(", "));
								},
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Manual location"
								}), venues.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: v.id,
									children: v.name
								}, v.id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Location"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: editLocation,
								onChange: (e) => setEditLocation(e.target.value),
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Match Date & Time"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "datetime-local",
								value: editScheduledAt,
								onChange: (e) => setEditScheduledAt(e.target.value),
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Match Format"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: editMatchFormat,
								onChange: (e) => setEditMatchFormat(e.target.value),
								placeholder: "e.g. 15 Overs, Best of 3",
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Fixture Status"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: editStatus,
									onChange: (e) => setEditStatus(e.target.value),
									className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "SCHEDULED",
											children: "SCHEDULED"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "LIVE",
											children: "LIVE"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "COMPLETED",
											children: "COMPLETED"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BYE",
											children: "BYE"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "CANCELLED",
											children: "CANCELLED"
										})
									]
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setEditTarget(null),
							className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: updatingFixture,
							className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
							children: updatingFixture ? "Updating..." : "Save Changes"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(linkTarget),
				onClose: () => setLinkTarget(null),
				title: "Link Live Stream to Fixture",
				subtitle: linkTarget ? `${linkTarget.teamAName || "TBD"} vs ${linkTarget.teamBName || "TBD"}` : "",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleLinkStream,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Select Existing Stream (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: linkStreamId,
							onChange: (e) => setLinkStreamId(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "-- Or create a new stream below --"
							}), streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: s.id,
								children: [
									"[",
									s.status,
									"] ",
									s.matchTitle || `${s.teamAName} vs ${s.teamBName}` || s.youtubeVideoId
								]
							}, s.id))]
						})] }),
						!linkStreamId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Or Enter YouTube Video ID / URL to Launch New Stream"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: linkYoutubeInput,
							onChange: (e) => setLinkYoutubeInput(e.target.value),
							placeholder: "e.g. dQw4w9WgXcQ or https://youtube.com/live/...",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Initial Stream Status"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: linkStatus,
							onChange: (e) => setLinkStatus(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "UPCOMING",
								children: "UPCOMING"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "LIVE",
								children: "LIVE"
							})]
						})] })] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setLinkTarget(null),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: linking,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: linking ? "Linking..." : "Link Stream"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteTarget),
				onClose: () => setDeleteTarget(null),
				onConfirm: handleDeleteFixture,
				loading: deleting,
				title: "Delete Fixture",
				message: `Remove Match #${deleteTarget?.matchNumber} (${deleteTarget?.teamAName} vs ${deleteTarget?.teamBName})?`,
				confirmLabel: "Delete"
			})
		]
	});
}
export { AdminFixturesPage };
