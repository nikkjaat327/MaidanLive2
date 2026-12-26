import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, J as Sparkles, Rn as Info, h as Users, j as Trash2, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as CRICKET_OVER_PRESETS } from "./cricketScoring-C4pU0HTA.js";
import { c as normalizeVolleyballDetails, l as validateVolleyballRules, t as VOLLEYBALL_SET_PRESETS } from "./volleyballScoring-CIjS47Ym.js";
import { a as sanitizeDraftPlayersClient, n as getSportPositions } from "./sportPositions-DW12TgEn.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { Lt as offlineScoreQueue, d as Modal, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/broadcast/MatchSetupFormModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function MatchSetupFormModal({ open, onClose, mode = "create", initialStream = null, teams: providedTeams, tournaments: providedTournaments, venues: providedVenues, onInitialized, onUpdated }) {
	const [teams, setTeams] = (0, import_react.useState)(providedTeams || []);
	const [tournaments, setTournaments] = (0, import_react.useState)(providedTournaments || []);
	const [venues, setVenues] = (0, import_react.useState)(providedVenues || []);
	const [gameName, setGameName] = (0, import_react.useState)("");
	const [matchTitle, setMatchTitle] = (0, import_react.useState)("");
	const [teamAId, setTeamAId] = (0, import_react.useState)("");
	const [teamBId, setTeamBId] = (0, import_react.useState)("");
	const [teamAName, setTeamAName] = (0, import_react.useState)("");
	const [teamBName, setTeamBName] = (0, import_react.useState)("");
	const [teamALogo, setTeamALogo] = (0, import_react.useState)("");
	const [teamBLogo, setTeamBLogo] = (0, import_react.useState)("");
	const [tournamentId, setTournamentId] = (0, import_react.useState)("");
	const [tournamentName, setTournamentName] = (0, import_react.useState)("");
	const [venueId, setVenueId] = (0, import_react.useState)("");
	const [location, setLocation] = (0, import_react.useState)("");
	const [matchDate, setMatchDate] = (0, import_react.useState)("");
	const [matchDescription, setMatchDescription] = (0, import_react.useState)("");
	const [scoreboardPosition, setScoreboardPosition] = (0, import_react.useState)("BOTTOM");
	const [viewerCountVisibility, setViewerCountVisibility] = (0, import_react.useState)("public");
	const [scoreboardVisibleByDefault, setScoreboardVisibleByDefault] = (0, import_react.useState)(true);
	const [showScoreboardOnYoutube, setShowScoreboardOnYoutube] = (0, import_react.useState)(true);
	const [chatEnabled, setChatEnabled] = (0, import_react.useState)(true);
	const [highlightsEnabled, setHighlightsEnabled] = (0, import_react.useState)(true);
	const [oversLimit, setOversLimit] = (0, import_react.useState)("20");
	const [playersPerSide, setPlayersPerSide] = (0, import_react.useState)("11");
	const [vbBestOfSets, setVbBestOfSets] = (0, import_react.useState)("5");
	const [vbPointsPerSet, setVbPointsPerSet] = (0, import_react.useState)("25");
	const [vbMinMargin, setVbMinMargin] = (0, import_react.useState)("2");
	const [vbFinalSetPoints, setVbFinalSetPoints] = (0, import_react.useState)("15");
	const [vbFinalSetMinMargin, setVbFinalSetMinMargin] = (0, import_react.useState)("2");
	const [vbAutoCompleteSets, setVbAutoCompleteSets] = (0, import_react.useState)(true);
	const [vbAllowManualWinner, setVbAllowManualWinner] = (0, import_react.useState)(true);
	const [vbAllowMatchReopen, setVbAllowMatchReopen] = (0, import_react.useState)(true);
	const [teamAPlayers, setTeamAPlayers] = (0, import_react.useState)([]);
	const [teamBPlayers, setTeamBPlayers] = (0, import_react.useState)([]);
	const [customPosKeys, setCustomPosKeys] = (0, import_react.useState)({});
	const [importingRosterSide, setImportingRosterSide] = (0, import_react.useState)(null);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (providedTeams) setTeams(providedTeams);
	}, [providedTeams]);
	(0, import_react.useEffect)(() => {
		if (providedTournaments) setTournaments(providedTournaments);
	}, [providedTournaments]);
	(0, import_react.useEffect)(() => {
		if (providedVenues) setVenues(providedVenues);
	}, [providedVenues]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		if (!providedTeams) entityService.listTeams().then(setTeams).catch(() => {});
		if (!providedTournaments) entityService.listTournaments().then(setTournaments).catch(() => {});
		if (!providedVenues) platformOpsService.listVenues().then(setVenues).catch(() => {});
	}, [
		open,
		providedTeams,
		providedTournaments,
		providedVenues
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setError(null);
		if (mode === "edit" && initialStream) {
			setGameName(initialStream.gameName || "");
			setMatchTitle(initialStream.matchTitle || "");
			setTeamAId(initialStream.teamAId || "");
			setTeamBId(initialStream.teamBId || "");
			setTeamAName(initialStream.teamAName || "");
			setTeamBName(initialStream.teamBName || "");
			setTeamALogo(initialStream.teamALogo || "");
			setTeamBLogo(initialStream.teamBLogo || "");
			setTournamentId(initialStream.tournamentId || "");
			setTournamentName(initialStream.tournamentName || "");
			setVenueId(typeof initialStream.venueId === "object" && initialStream.venueId ? initialStream.venueId.id || initialStream.venueId._id || "" : initialStream.venueId || "");
			setLocation(initialStream.location || "");
			setMatchDate(initialStream.matchDate ? initialStream.matchDate.slice(0, 10) : "");
			setMatchDescription(initialStream.matchDescription || "");
			setScoreboardPosition(initialStream.scoreboardPosition || "BOTTOM");
			setViewerCountVisibility(initialStream.viewerCountVisibility || "public");
			setScoreboardVisibleByDefault(initialStream.scoreboardVisibleByDefault ?? true);
			setShowScoreboardOnYoutube(initialStream.showScoreboardOnYoutube ?? true);
			setChatEnabled(initialStream.chatEnabled ?? true);
			setHighlightsEnabled(initialStream.highlightsEnabled ?? true);
			const crkDetails = initialStream.score?.sportSpecificDetails || {};
			setOversLimit(String(crkDetails.oversLimit || 20));
			setPlayersPerSide(String(crkDetails.playersPerSide || 11));
			const vbNorm = normalizeVolleyballDetails(initialStream.score?.sportSpecificDetails);
			setVbBestOfSets(String(vbNorm.rules.bestOfSets));
			setVbPointsPerSet(String(vbNorm.rules.pointsPerSet));
			setVbMinMargin(String(vbNorm.rules.minMargin));
			setVbFinalSetPoints(String(vbNorm.rules.finalSetPoints));
			setVbFinalSetMinMargin(String(vbNorm.rules.finalSetMinMargin));
			setVbAutoCompleteSets(vbNorm.rules.autoCompleteSets);
			setVbAllowManualWinner(vbNorm.rules.allowManualWinnerDeclaration);
			setVbAllowMatchReopen(vbNorm.rules.allowMatchReopen);
			setTeamAPlayers(Array.isArray(initialStream.teamAPlayers) ? initialStream.teamAPlayers.map((p) => ({ ...p })) : []);
			setTeamBPlayers(Array.isArray(initialStream.teamBPlayers) ? initialStream.teamBPlayers.map((p) => ({ ...p })) : []);
			setCustomPosKeys({});
		} else {
			setGameName("");
			setMatchTitle("");
			setTeamAId("");
			setTeamBId("");
			setTeamAName("");
			setTeamBName("");
			setTeamALogo("");
			setTeamBLogo("");
			setTournamentId("");
			setTournamentName("");
			setVenueId("");
			setLocation("");
			setMatchDate("");
			setMatchDescription("");
			setScoreboardPosition("BOTTOM");
			setViewerCountVisibility("public");
			setScoreboardVisibleByDefault(true);
			setShowScoreboardOnYoutube(true);
			setChatEnabled(true);
			setHighlightsEnabled(true);
			setOversLimit("20");
			setPlayersPerSide("11");
			setVbBestOfSets("5");
			setVbPointsPerSet("25");
			setVbMinMargin("2");
			setVbFinalSetPoints("15");
			setVbFinalSetMinMargin("2");
			setVbAutoCompleteSets(true);
			setVbAllowManualWinner(true);
			setVbAllowMatchReopen(true);
			setTeamAPlayers([]);
			setTeamBPlayers([]);
			setCustomPosKeys({});
		}
	}, [
		open,
		mode,
		initialStream
	]);
	const positionPresets = getSportPositions(gameName);
	function addDraftPlayer(side) {
		(side === "A" ? setTeamAPlayers : setTeamBPlayers)((prev) => [...prev, {
			id: `draft_${side}_${Date.now()}_${prev.length}`,
			name: "",
			position: ""
		}]);
	}
	function updateDraftPlayer(side, index, patch) {
		(side === "A" ? setTeamAPlayers : setTeamBPlayers)((prev) => prev.map((row, idx) => idx === index ? {
			...row,
			...patch
		} : row));
	}
	function removeDraftPlayer(side, index) {
		(side === "A" ? setTeamAPlayers : setTeamBPlayers)((prev) => prev.filter((_, idx) => idx !== index));
	}
	async function importSavedTeamPlayers(side, selectedTeamId) {
		if (!selectedTeamId) return;
		try {
			setImportingRosterSide(side);
			const list = await entityService.listPlayers({ teamId: selectedTeamId });
			(side === "A" ? setTeamAPlayers : setTeamBPlayers)((prev) => {
				const existingNames = new Set(prev.map((p) => p.name.trim().toLowerCase()).filter(Boolean));
				const cleanedPrev = prev.filter((p) => p.name.trim().length > 0);
				const imported = list.filter((p) => p.name && !existingNames.has(p.name.trim().toLowerCase())).map((p) => ({
					id: p.id || p._id,
					name: p.name,
					position: p.position || p.role || "",
					jerseyNumber: p.jerseyNumber ?? null
				}));
				return [...cleanedPrev, ...imported].slice(0, 30);
			});
		} catch {} finally {
			setImportingRosterSide(null);
		}
	}
	async function handleSubmit(e) {
		e.preventDefault();
		try {
			setSubmitting(true);
			setError(null);
			let vbRulesPayload;
			if (gameName === "Volleyball") {
				const vbValidated = validateVolleyballRules({
					bestOfSets: Number(vbBestOfSets),
					pointsPerSet: Number(vbPointsPerSet),
					minMargin: Number(vbMinMargin),
					finalSetPoints: Number(vbFinalSetPoints),
					finalSetMinMargin: Number(vbFinalSetMinMargin),
					autoCompleteSets: vbAutoCompleteSets,
					allowManualWinnerDeclaration: vbAllowManualWinner,
					allowMatchReopen: vbAllowMatchReopen
				});
				if (!vbValidated.valid) {
					setError(vbValidated.error || "Please enter valid Volleyball rules.");
					setSubmitting(false);
					return;
				}
				vbRulesPayload = vbValidated.rules;
			}
			const payload = {
				gameName,
				matchTitle: matchTitle.trim(),
				teamAId: teamAId || null,
				teamBId: teamBId || null,
				teamAName: teamAName.trim(),
				teamBName: teamBName.trim(),
				teamALogo: teamALogo.trim(),
				teamBLogo: teamBLogo.trim(),
				teamAPlayers: sanitizeDraftPlayersClient(teamAPlayers),
				teamBPlayers: sanitizeDraftPlayersClient(teamBPlayers),
				tournamentId: tournamentId || null,
				tournamentName: tournamentName.trim(),
				venueId: venueId || null,
				location: location.trim(),
				matchDate: matchDate || null,
				matchDescription: matchDescription.trim(),
				scoreboardPosition,
				viewerCountVisibility,
				scoreboardVisibleByDefault,
				showScoreboardOnYoutube,
				chatEnabled,
				highlightsEnabled,
				...gameName === "Cricket" ? {
					oversLimit: Math.max(1, Math.min(90, Math.floor(Number(oversLimit) || 20))),
					playersPerSide: Math.max(2, Math.min(15, Math.floor(Number(playersPerSide) || 11)))
				} : {},
				...gameName === "Volleyball" && vbRulesPayload ? {
					bestOfSets: Number(vbBestOfSets),
					volleyballRules: vbRulesPayload
				} : {}
			};
			if (mode === "edit" && initialStream) {
				const updated = await liveStreamService.updateStream(initialStream.id, payload);
				onClose();
				await onUpdated?.(updated);
			} else {
				const res = await liveStreamService.initializeMatch(payload);
				if (res.stream?.id) await offlineScoreQueue.clearStream(res.stream.id).catch(() => {});
				onClose();
				await onInitialized?.(res.stream);
			}
		} catch (err) {
			setError(extractApiError(err, mode === "edit" ? "Failed to update match setup." : "Failed to initialize match session."));
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: mode === "edit" ? "Step 1 — Edit Match Setup" : "Step 1 — New Match Setup",
		subtitle: mode === "edit" ? "Update match metadata, teams, scoreboard layout, and viewer privacy without interrupting OBS or YouTube." : "Configure match teams, format, and viewer privacy first. You will connect YouTube Live and activate playback inside the Control Room.",
		maxWidthClass: "max-w-3xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: error,
					onDismiss: () => setError(null)
				}),
				mode === "create" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs text-sky-900",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "w-4 h-4 text-sky-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: "No YouTube URL required yet — Initialize Match keeps the broadcast unpublished"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sky-800/90 leading-relaxed",
							children: [
								"Clicking ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Initialize Match" }),
								" creates a fresh prepared match session, resets any previous match's scoreboard state, and makes the Scorer Console + OBS Browser Source Overlay ready while staying hidden from players until you connect YouTube and click ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Activate Broadcast" }),
								"."
							]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Sport / Game Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: gameName,
							onChange: (e) => setGameName(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Not specified"
							}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: sp,
								children: sp
							}, sp))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Match Title"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: matchTitle,
							onChange: (e) => setMatchTitle(e.target.value),
							placeholder: "e.g. Semi-Final 1 · Tigers vs Royals",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						gameName === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-2 p-3.5 rounded-xl bg-orange-50/60 border border-orange-200 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold text-slate-900",
										children: "Cricket Format Configuration (Overs & Squad Size)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono text-orange-800 font-semibold",
										children: [
											Math.max(1, Math.min(90, Number(oversLimit) || 20)),
											" Overs ·",
											" ",
											Math.max(2, Math.min(15, Number(playersPerSide) || 11)),
											"/side"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: CRICKET_OVER_PRESETS.map((ov) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": Number(oversLimit) === ov,
										onClick: () => setOversLimit(String(ov)),
										className: `px-2.5 py-1 rounded-md text-xs font-mono font-semibold border transition-colors ${Number(oversLimit) === ov ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
										children: [ov, " ov"]
									}, ov))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-medium text-slate-600 mb-1",
										children: "Match Overs Limit (1–90)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										max: 90,
										value: oversLimit,
										onChange: (e) => setOversLimit(e.target.value),
										placeholder: "e.g., 20",
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-medium text-slate-600 mb-1",
										children: "Players per Side (2–15)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 2,
										max: 15,
										value: playersPerSide,
										onChange: (e) => setPlayersPerSide(e.target.value),
										placeholder: "e.g., 11",
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
									})] })]
								})
							]
						}),
						gameName === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-2 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold text-slate-900",
										children: "Volleyball Format & Match Rules"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono text-amber-900 font-semibold",
										children: [
											"Best of ",
											Math.max(1, Number(vbBestOfSets) || 5),
											" · Win Threshold:",
											" ",
											Math.ceil(Math.max(1, Number(vbBestOfSets) || 5) / 2),
											" set",
											Math.ceil(Math.max(1, Number(vbBestOfSets) || 5) / 2) === 1 ? "" : "s"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5",
									children: [VOLLEYBALL_SET_PRESETS.map((bo) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-pressed": Number(vbBestOfSets) === bo,
										onClick: () => setVbBestOfSets(String(bo)),
										className: `px-2.5 py-1 rounded-md text-xs font-mono font-semibold border transition-colors whitespace-nowrap ${Number(vbBestOfSets) === bo ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
										children: ["Best of ", bo]
									}, bo)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 ml-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Custom (Odd 1–15):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 1,
											max: 15,
											step: 2,
											value: vbBestOfSets,
											onChange: (e) => setVbBestOfSets(e.target.value),
											placeholder: "e.g., 5",
											className: "w-16 min-h-[30px] px-2 py-0.5 text-xs font-mono border border-slate-300 rounded bg-white"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-slate-600 mb-1",
											children: "Points / Set"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 5,
											max: 99,
											value: vbPointsPerSet,
											onChange: (e) => setVbPointsPerSet(e.target.value),
											placeholder: "e.g., 25",
											className: "w-full min-h-[38px] px-2.5 py-1 text-sm font-mono border border-slate-300 rounded-lg bg-white"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-slate-600 mb-1",
											children: "Min Margin"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 1,
											max: 10,
											value: vbMinMargin,
											onChange: (e) => setVbMinMargin(e.target.value),
											placeholder: "e.g., 2",
											className: "w-full min-h-[38px] px-2.5 py-1 text-sm font-mono border border-slate-300 rounded-lg bg-white"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-slate-600 mb-1",
											children: "Final Set Points"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 5,
											max: 99,
											value: vbFinalSetPoints,
											onChange: (e) => setVbFinalSetPoints(e.target.value),
											placeholder: "e.g., 15",
											className: "w-full min-h-[38px] px-2.5 py-1 text-sm font-mono border border-slate-300 rounded-lg bg-white"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-medium text-slate-600 mb-1",
											children: "Final Margin"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 1,
											max: 10,
											value: vbFinalSetMinMargin,
											onChange: (e) => setVbFinalSetMinMargin(e.target.value),
											placeholder: "e.g., 2",
											className: "w-full min-h-[38px] px-2.5 py-1 text-sm font-mono border border-slate-300 rounded-lg bg-white"
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-4 pt-1 text-xs text-slate-700",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1.5 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: vbAutoCompleteSets,
												onChange: (e) => setVbAutoCompleteSets(e.target.checked),
												className: "w-3.5 h-3.5 rounded border-slate-300 text-slate-900"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-complete set on target + margin" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1.5 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: vbAllowManualWinner,
												onChange: (e) => setVbAllowManualWinner(e.target.checked),
												className: "w-3.5 h-3.5 rounded border-slate-300 text-slate-900"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Allow manual winner anytime" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1.5 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: vbAllowMatchReopen,
												onChange: (e) => setVbAllowMatchReopen(e.target.checked),
												className: "w-3.5 h-3.5 rounded border-slate-300 text-slate-900"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Allow reopen after completion" })]
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600",
									children: "Team A (Select DB Team or Enter Manually)"
								}),
								teams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: teamAId,
									onChange: (e) => {
										const id = e.target.value;
										setTeamAId(id);
										const found = teams.find((t) => t.id === id);
										if (found) {
											setTeamAName(found.name);
											setTeamALogo(found.logoUrl || "");
										}
									},
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Manual entry / None"
									}), teams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: t.id,
										children: [
											t.name,
											" (",
											t.sportType,
											")"
										]
									}, t.id))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: teamAName,
									onChange: (e) => setTeamAName(e.target.value),
									placeholder: "Team A name",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: teamALogo,
									onChange: (e) => setTeamALogo(e.target.value),
									placeholder: "Team A logo URL (optional)",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600",
									children: "Team B (Select DB Team or Enter Manually)"
								}),
								teams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: teamBId,
									onChange: (e) => {
										const id = e.target.value;
										setTeamBId(id);
										const found = teams.find((t) => t.id === id);
										if (found) {
											setTeamBName(found.name);
											setTeamBLogo(found.logoUrl || "");
										}
									},
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Manual entry / None"
									}), teams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: t.id,
										children: [
											t.name,
											" (",
											t.sportType,
											")"
										]
									}, t.id))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: teamBName,
									onChange: (e) => setTeamBName(e.target.value),
									placeholder: "Team B name",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: teamBLogo,
									onChange: (e) => setTeamBLogo(e.target.value),
									placeholder: "Team B logo URL (optional)",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Tournament (Optional)"
							}),
							tournaments.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: tournamentId,
								onChange: (e) => {
									const id = e.target.value;
									setTournamentId(id);
									const found = tournaments.find((t) => t.id === id);
									if (found) setTournamentName(found.name);
								},
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white mb-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Manual entry / None"
								}), tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: t.id,
									children: t.name
								}, t.id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: tournamentName,
								onChange: (e) => setTournamentName(e.target.value),
								placeholder: "Tournament name (optional)",
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								venues.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Saved Venue (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: venueId,
									onChange: (e) => {
										const id = e.target.value;
										setVenueId(id);
										const v = venues.find((item) => item.id === id);
										if (v && !location.trim()) setLocation([v.name, v.city].filter(Boolean).join(", "));
									},
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Manual location / None"
									}), venues.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: v.id,
										children: [
											v.name,
											" ",
											v.city ? `(${v.city})` : ""
										]
									}, v.id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Location / Ground"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: location,
									onChange: (e) => setLocation(e.target.value),
									placeholder: "Stadium or ground name",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-600 mb-1",
									children: "Match Date"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: matchDate,
									onChange: (e) => setMatchDate(e.target.value),
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})] })
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-medium text-slate-600 mb-1",
					children: "Match Description"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					rows: 2,
					value: matchDescription,
					onChange: (e) => setMatchDescription(e.target.value),
					placeholder: "Optional match context, pitch notes, or stage details",
					className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-slate-200 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-bold text-slate-800 inline-flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Team Players & Positions (Optional — All Sports)" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500 mt-0.5",
							children: "Add players and positions now to pick them from dropdowns while live scoring. Nothing here is required to draft or start the match."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-mono text-slate-500",
							children: gameName ? `${gameName} positions` : "General positions"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-3",
						children: [{
							side: "A",
							title: teamAName.trim() || "Team A",
							selectedTeamId: teamAId,
							list: teamAPlayers
						}, {
							side: "B",
							title: teamBName.trim() || "Team B",
							selectedTeamId: teamBId,
							list: teamBPlayers
						}].map((teamBox) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "min-w-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-bold text-slate-900 truncate",
										children: [
											teamBox.title,
											" Squad (",
											teamBox.list.filter((p) => p.name.trim()).length,
											")"
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [teamBox.selectedTeamId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: importingRosterSide === teamBox.side,
										onClick: () => importSavedTeamPlayers(teamBox.side, teamBox.selectedTeamId),
										className: "min-h-[30px] px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-50",
										children: importingRosterSide === teamBox.side ? "Loading..." : "Import DB Squad"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => addDraftPlayer(teamBox.side),
										className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-slate-900 rounded-md hover:bg-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Player" })]
									})]
								})]
							}), teamBox.list.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-slate-500 py-1.5",
								children: [
									"No players added yet (optional). Click ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Add Player" }),
									" to list squad members."
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2 max-h-56 overflow-y-auto pr-0.5",
								children: teamBox.list.map((player, idx) => {
									const rowKey = `${teamBox.side}_${idx}`;
									const curPos = player.position || "";
									const isPresetPos = !curPos || positionPresets.includes(curPos);
									const showCustomPos = Boolean(customPosKeys[rowKey]) || !isPresetPos;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-12 gap-1.5 items-center",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: player.name,
												onChange: (e) => updateDraftPlayer(teamBox.side, idx, { name: e.target.value }),
												placeholder: `Player ${idx + 1} name`,
												"aria-label": `${teamBox.title} Player ${idx + 1} name`,
												className: "col-span-6 min-h-[36px] px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg"
											}),
											!showCustomPos ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: curPos,
												"aria-label": `${teamBox.title} Player ${idx + 1} position`,
												onChange: (e) => {
													const val = e.target.value;
													if (val === "__CUSTOM__") {
														setCustomPosKeys((prev) => ({
															...prev,
															[rowKey]: true
														}));
														return;
													}
													updateDraftPlayer(teamBox.side, idx, { position: val });
												},
												className: "col-span-5 min-h-[36px] px-2 py-1 text-xs bg-white border border-slate-300 rounded-lg",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "",
														children: "Position (Opt.)"
													}),
													positionPresets.map((pos) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: pos,
														children: pos
													}, pos)),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "__CUSTOM__",
														children: "Custom position..."
													})
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "col-span-5 flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: curPos,
													onChange: (e) => updateDraftPlayer(teamBox.side, idx, { position: e.target.value }),
													placeholder: "Position",
													"aria-label": `${teamBox.title} Player ${idx + 1} custom position`,
													className: "w-full min-h-[36px] px-2 py-1 text-xs bg-white border border-slate-300 rounded-lg"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setCustomPosKeys((prev) => ({
															...prev,
															[rowKey]: false
														}));
														if (curPos && !positionPresets.includes(curPos)) updateDraftPlayer(teamBox.side, idx, { position: "" });
													},
													title: "Use preset positions",
													className: "min-h-[36px] px-1.5 text-[10px] font-semibold bg-white border border-slate-300 rounded-lg text-slate-600",
													children: "List"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => removeDraftPlayer(teamBox.side, idx),
												"aria-label": `Remove ${player.name || `player ${idx + 1}`}`,
												className: "col-span-1 min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
											})
										]
									}, rowKey);
								})
							})]
						}, teamBox.side))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Default Scoreboard Overlay Position"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: scoreboardPosition,
							onChange: (e) => setScoreboardPosition(e.target.value),
							className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "BOTTOM",
									children: "Bottom Strip"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "TOP",
									children: "Top Strip"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "LEFT",
									children: "Left Corner"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "RIGHT",
									children: "Right Corner"
								})
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 mb-1",
							children: "Viewer Count Visibility"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: viewerCountVisibility,
							onChange: (e) => setViewerCountVisibility(e.target.value),
							className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "public",
									children: "Public (Visible on Player Portal)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "admin_only",
									children: "Admin Only (Hidden from Public)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "hidden",
									children: "Hidden Everywhere"
								})
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col justify-center gap-2.5 pt-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex flex-col gap-1 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-800 cursor-pointer hover:bg-slate-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: showScoreboardOnYoutube,
										onChange: (e) => setShowScoreboardOnYoutube(e.target.checked),
										className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: "Scoreboard on YouTube (OBS Overlay)"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500 pl-6 leading-snug",
									children: showScoreboardOnYoutube ? "Checked: Scoreboard appears on YouTube Live (via OBS) and MaidanLive." : "Unchecked: Clean YouTube video — scoreboard appears only inside MaidanLive embedded video."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: scoreboardVisibleByDefault,
									onChange: (e) => setScoreboardVisibleByDefault(e.target.checked),
									className: "w-4 h-4 rounded border-slate-300 text-emerald-600"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Show TV broadcast scoreboard by default" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: chatEnabled,
									onChange: (e) => setChatEnabled(e.target.checked),
									className: "w-4 h-4 rounded border-slate-300 text-emerald-600"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enable Live Match Chat" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: highlightsEnabled,
									onChange: (e) => setHighlightsEnabled(e.target.checked),
									className: "w-4 h-4 rounded border-slate-300 text-emerald-600"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enable Timestamped Highlights" })]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "submit",
						disabled: submitting,
						className: "min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
						children: [mode === "edit" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitting ? mode === "edit" ? "Saving..." : "Initializing..." : mode === "edit" ? "Save Match Metadata" : "Initialize Match (Unpublished)" })]
					})]
				})
			]
		})
	});
}
export { MatchSetupFormModal as t };
