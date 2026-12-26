import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $ as SlidersVertical, $i as require_react, Ar as Crown, At as Plus, Cn as LoaderCircle, D as Trophy, Dt as Radio, Er as EllipsisVertical, Gn as History, Ir as Copy, Kt as Network, Mt as Play, Ni as Ban, O as TriangleAlert, On as Link2, Or as Download, Ot as QrCode, Pi as BadgeCheck, Vi as ArrowLeft, Wi as Archive, Wr as Clock, a as X, at as Shield, bn as Lock, h as Users, ht as Search, j as Trash2, jn as LayoutGrid, ki as BellPlus, li as Check, lt as Share2, mi as Camera, mn as MapPin, oi as ChevronRight, un as Megaphone, v as UserMinus, vn as LogOut, vr as FileText, wn as List, wt as RefreshCw, y as UserPlus, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { Ar as OfflineState, At as recentlyWatchedStore, Ct as engagementService, M as DetailPageSkeleton, Nr as usePullToRefresh, Qt as require_browser, Vt as TeamAvatar, a as buildPlayerRegistrationRedirectPath, c as isPlayerIdRequiredApiError, d as Modal, f as getLineupBlueprintForSport, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, m as mergeLineupWithBlueprint, nt as useMyTeamsQuery, ot as useMyPlayerSummaryQuery, rt as useTeamDetailQuery, s as hasCompletedPlayerId } from "./index-DPk2Ckn0.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { g as pickFresherScore, i as retainFeedRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { r as getSportSquadLimits } from "./sportPositions-DW12TgEn.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { a as shareNativeOrWeb, n as saveBase64OrDataUrl } from "./fileAndShareService-YtZAx3M0.js";
import { c as buildTeamInviteUrl, l as buildTeamUrl } from "./shareUrl-DbZ8Pzn8.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/components/teams/TeamLineupBoard.tsx
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function TeamLineupBoard({ teamId, teamName: _teamName, sportType, startingLineup, rosterOptions, canEdit, onShareLineupCard, onSaved }) {
	const { isDarkArena } = useCustomerTheme();
	const blueprint = (0, import_react.useMemo)(() => getLineupBlueprintForSport(sportType), [sportType]);
	const [editing, setEditing] = (0, import_react.useState)(false);
	const [viewMode, setViewMode] = (0, import_react.useState)("lineup");
	const [formationLabel, setFormationLabel] = (0, import_react.useState)(startingLineup?.formationLabel || blueprint.formationLabel);
	const [slots, setSlots] = (0, import_react.useState)(() => mergeLineupWithBlueprint(sportType, startingLineup?.slots).slots);
	const [activeSlotKey, setActiveSlotKey] = (0, import_react.useState)(null);
	const [customPlayerName, setCustomPlayerName] = (0, import_react.useState)("");
	const [customJersey, setCustomJersey] = (0, import_react.useState)("");
	const [customPositionLabel, setCustomPositionLabel] = (0, import_react.useState)("");
	const [customAvatarUrl, setCustomAvatarUrl] = (0, import_react.useState)("");
	const [uploadingAvatar, setUploadingAvatar] = (0, import_react.useState)(false);
	const fileInputRef = (0, import_react.useRef)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (editing) return;
		const merged = mergeLineupWithBlueprint(sportType, startingLineup?.slots);
		setFormationLabel(startingLineup?.formationLabel || merged.formationLabel);
		setSlots(merged.slots);
	}, [
		sportType,
		startingLineup,
		editing
	]);
	const filledCount = (0, import_react.useMemo)(() => slots.filter((s) => Boolean(s.playerName?.trim())).length, [slots]);
	const rowsGrouped = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const sl of slots) {
			const arr = map.get(sl.row) || [];
			arr.push(sl);
			map.set(sl.row, arr);
		}
		return Array.from(map.entries()).sort((a, b) => a[0] - b[0]).map(([, list]) => list.sort((x, y) => x.col - y.col));
	}, [slots]);
	const captainSlot = (0, import_react.useMemo)(() => slots.find((s) => s.isCaptain && s.playerName?.trim()) || null, [slots]);
	const rowFormationCode = (0, import_react.useMemo)(() => {
		if (rowsGrouped.length === 0) return `${filledCount} - 0`;
		return rowsGrouped.map((r) => r.filter((s) => Boolean(s.playerName?.trim())).length).join(" - ");
	}, [rowsGrouped, filledCount]);
	const activeSlot = slots.find((s) => s.slotKey === activeSlotKey) || null;
	function openSlotEditor(slot) {
		if (!editing) return;
		setActiveSlotKey(slot.slotKey);
		setCustomPlayerName(slot.playerName || "");
		setCustomJersey(slot.jerseyNumber !== null && slot.jerseyNumber !== void 0 ? String(slot.jerseyNumber) : "");
		setCustomPositionLabel(slot.positionLabel || "");
		setCustomAvatarUrl(slot.avatarUrl || "");
		setErrorMsg(null);
	}
	function clearDraft() {
		setCustomPlayerName("");
		setCustomJersey("");
		setCustomPositionLabel("");
		setCustomAvatarUrl("");
	}
	function assignPlayerToSlot(slotKey, option) {
		setSlots((prev) => prev.map((s) => {
			if (s.slotKey !== slotKey) return s;
			if (!option) return {
				...s,
				membershipId: "",
				playerId: "",
				playerName: "",
				jerseyNumber: null,
				avatarUrl: "",
				isCaptain: false,
				isKeeper: false
			};
			return {
				...s,
				membershipId: option.membershipId || "",
				playerId: option.playerId || "",
				playerName: option.name,
				jerseyNumber: option.jerseyNumber ?? null,
				avatarUrl: option.avatarUrl || ""
			};
		}));
		setActiveSlotKey(null);
		clearDraft();
	}
	function applyCustomDraftToSlot() {
		if (!activeSlot) return;
		const trimmedName = customPlayerName.trim();
		if (!trimmedName) return;
		const jerseyRaw = customJersey.trim() !== "" ? Number(customJersey.trim()) : null;
		if (jerseyRaw !== null && (!Number.isFinite(jerseyRaw) || jerseyRaw < 0 || jerseyRaw > 999)) {
			setErrorMsg("Jersey number must be between 0 and 999.");
			return;
		}
		const parsedJersey = jerseyRaw !== null ? Math.floor(jerseyRaw) : null;
		setErrorMsg(null);
		setSlots((prev) => prev.map((s) => {
			if (s.slotKey !== activeSlot.slotKey) return s;
			const nameUnchanged = s.playerName.trim().toLowerCase() === trimmedName.toLowerCase();
			return {
				...s,
				positionLabel: customPositionLabel.trim() || s.positionLabel,
				playerName: trimmedName,
				jerseyNumber: parsedJersey,
				avatarUrl: customAvatarUrl.trim(),
				playerId: nameUnchanged ? s.playerId : "",
				membershipId: nameUnchanged ? s.membershipId : ""
			};
		}));
		setActiveSlotKey(null);
		clearDraft();
	}
	async function handleAvatarUpload(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			setErrorMsg("Please select an image file (JPG, PNG, WebP).");
			return;
		}
		if (file.size > 6291456) {
			setErrorMsg("Player image must be under 6 MB.");
			return;
		}
		try {
			setUploadingAvatar(true);
			setErrorMsg(null);
			const uploaded = await communityService.uploadMedia(file, "avatar");
			setCustomAvatarUrl(uploaded.url);
		} catch (err) {
			setErrorMsg(extractApiError(err, "Failed to upload player photo."));
		} finally {
			setUploadingAvatar(false);
		}
	}
	function toggleSlotBadge(slotKey, field) {
		setSlots((prev) => prev.map((s) => {
			if (s.slotKey === slotKey) return {
				...s,
				[field]: !s[field]
			};
			return field === "isCaptain" ? {
				...s,
				isCaptain: false
			} : s;
		}));
	}
	function autoFillFromRoster() {
		if (rosterOptions.length === 0) return;
		setSlots((prev) => prev.map((slot, idx) => {
			const candidate = rosterOptions[idx];
			if (!candidate) return slot;
			return {
				...slot,
				membershipId: candidate.membershipId || "",
				playerId: candidate.playerId || "",
				playerName: candidate.name,
				jerseyNumber: candidate.jerseyNumber ?? null,
				avatarUrl: candidate.avatarUrl || ""
			};
		}));
	}
	async function handleSave() {
		try {
			setSaving(true);
			setErrorMsg(null);
			const res = await communityService.saveTeamLineup(teamId, {
				formationLabel: formationLabel.trim() || blueprint.formationLabel,
				slots
			});
			setEditing(false);
			setActiveSlotKey(null);
			clearDraft();
			onSaved({
				startingLineup: res.startingLineup,
				players: res.players,
				squadLimits: res.squadLimits,
				syncedPlayersCount: res.syncedPlayersCount
			});
		} catch (err) {
			setErrorMsg(extractApiError(err, "Unable to save starting lineup."));
		} finally {
			setSaving(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: `rounded-[24px] border p-4 sm:p-5 space-y-4 ${isDarkArena ? "bg-[#111726] border-white/10 text-white" : "bg-white border-slate-200/80 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.06)]"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/20 text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-5 h-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: `font-display text-lg sm:text-xl font-extrabold leading-tight ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
							children: "Starting Lineup & Formation"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: `text-xs mt-0.5 tabular-nums truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: [
								formationLabel,
								" · ",
								sportType,
								" · ",
								filledCount,
								"/",
								slots.length,
								" positions assigned"
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [filledCount > 0 && !editing && onShareLineupCard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onShareLineupCard,
						title: "Share Lineup Card",
						"aria-label": "Share Lineup Card",
						className: `min-h-[34px] w-[34px] inline-flex items-center justify-center rounded-xl border transition active:scale-95 ${isDarkArena ? "border-white/15 bg-white/5 hover:bg-white/10 text-orange-300" : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#EA580C]"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5" })
					}), canEdit && !editing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setViewMode("lineup");
							setEditing(true);
						},
						className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold text-[#FF6B00] hover:bg-[#FF6B00]/10 transition active:scale-95 cursor-pointer",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: filledCount > 0 ? "Edit Lineup" : "Build" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5" })
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setViewMode("lineup"),
					className: `min-h-[42px] rounded-xl text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${viewMode === "lineup" ? "bg-gradient-to-r from-[#FF7B00] to-[#FF5500] text-white shadow-[0_6px_16px_rgba(255,107,0,0.28)]" : isDarkArena ? "bg-white/6 border border-white/10 text-slate-300 hover:bg-white/10" : "bg-[#F1F5F9] text-[#0F172A] hover:bg-slate-200/80"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lineup" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setViewMode("formation"),
					className: `min-h-[42px] rounded-xl text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${viewMode === "formation" ? "bg-gradient-to-r from-[#FF7B00] to-[#FF5500] text-white shadow-[0_6px_16px_rgba(255,107,0,0.28)]" : isDarkArena ? "bg-white/6 border border-white/10 text-slate-300 hover:bg-white/10" : "bg-[#F1F5F9] text-[#0F172A] hover:bg-slate-200/80"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Network, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Formation" })]
				})]
			}),
			errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700",
				children: errorMsg
			}),
			editing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border ${isDarkArena ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 flex-1 min-w-[200px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: formationLabel,
						onChange: (e) => setFormationLabel(e.target.value),
						placeholder: "Formation name (e.g. Starting 7)...",
						maxLength: 60,
						className: `min-h-[40px] px-3 rounded-lg border text-xs font-semibold flex-1 min-w-[160px] ${isDarkArena ? "border-white/15 bg-[#171E2E] text-white placeholder:text-slate-400" : "border-slate-300 bg-white text-slate-900"}`
					}), rosterOptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: autoFillFromRoster,
						className: `min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold ${isDarkArena ? "border-white/15 bg-[#171E2E] text-slate-200 hover:bg-white/10" : "border-slate-300 bg-white hover:bg-slate-100 text-slate-700"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-fill from Squad" })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setEditing(false);
							setActiveSlotKey(null);
							clearDraft();
							const merged = mergeLineupWithBlueprint(sportType, startingLineup?.slots);
							setSlots(merged.slots);
							setFormationLabel(startingLineup?.formationLabel || merged.formationLabel);
						},
						className: `min-h-[40px] px-3 rounded-lg border text-xs font-semibold ${isDarkArena ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"}`,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: saving || uploadingAvatar,
						onClick: handleSave,
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#FF6B00] hover:bg-[#EA580C] disabled:opacity-50 text-white text-xs font-bold",
						children: [saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving…" : "Save & Sync Squad" })]
					})]
				})]
			}),
			viewMode === "lineup" || editing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative rounded-2xl bg-gradient-to-b from-[#081529] via-[#0B1C36] to-[#071224] border border-[#1E3354] p-3 sm:p-5 overflow-hidden shadow-inner",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-2.5 sm:inset-3 rounded-xl border border-[#FF6B00]/45" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-y-3 left-1/2 -translate-x-1/2 border-l border-white/10" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 border-t border-white/10" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-[#FF6B00]/25" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-28 rounded-full bg-[#FF6B00]/12 blur-2xl" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "relative space-y-2.5 sm:space-y-3.5",
						children: rowsGrouped.map((rowSlots, rowIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-stretch justify-center gap-2 sm:gap-2.5",
							children: rowSlots.map((slot, slotIdx) => {
								const isSelected = activeSlotKey === slot.slotKey;
								const filled = Boolean(slot.playerName?.trim());
								const accentGreen = (rowIdx + slotIdx) % 2 === 1;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !editing,
									onClick: () => openSlotEditor(slot),
									className: `min-h-[96px] min-w-[74px] sm:min-w-[116px] max-w-[152px] flex-1 px-2 py-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 backdrop-blur-xs ${isSelected ? "border-[#FF8A33] bg-[#0F2442] ring-2 ring-[#FF6B00]/65" : filled ? "border-white/15 bg-[#0D1E37]/88 hover:bg-[#132949]" : editing ? "border-dashed border-white/30 bg-white/6 hover:bg-white/12" : "border-white/12 bg-[#0A182D]/70"} ${editing ? "cursor-pointer active:scale-95" : "cursor-default"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded-md text-[8.5px] sm:text-[9px] font-extrabold uppercase tracking-wider leading-tight truncate max-w-full ${accentGreen ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/25" : "bg-white/10 text-slate-200 border border-white/12"}`,
										children: slot.positionLabel
									}), filled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `w-10 h-10 rounded-full overflow-hidden ring-2 ${slot.isCaptain ? "ring-[#FF6B00]" : "ring-white/25"} bg-[#1E293B]`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
												src: slot.avatarUrl,
												name: slot.playerName,
												alt: slot.playerName,
												variant: "avatar",
												maxWidth: 96,
												showSkeleton: false,
												className: "w-full h-full object-cover rounded-full text-sm font-black",
												fallbackClassName: accentGreen && !slot.isCaptain ? "bg-[#0F172A] text-white" : "bg-[#FF6B00] text-white"
											})
										}), slot.jerseyNumber !== null && slot.jerseyNumber !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "absolute -bottom-1 -right-2 px-1 py-0.2 rounded-full bg-[#060E1E] border border-white/30 text-[8.5px] font-mono font-bold text-orange-300 tabular-nums leading-tight",
											children: ["#", slot.jerseyNumber]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-center gap-1 max-w-full mt-0.5",
										children: [
											slot.isCaptain && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-3 h-3 text-[#FF9B3D] fill-[#FF9B3D] shrink-0" }),
											slot.isKeeper && !slot.isCaptain && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3 h-3 text-sky-300 shrink-0" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-bold text-white truncate max-w-[100px]",
												children: slot.playerName
											})
										]
									})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-[10.5px] font-medium text-white/55",
										children: editing ? "+ Add" : "Open"
									})]
								}, slot.slotKey);
							})
						}, rowIdx))
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `rounded-2xl border p-3.5 sm:p-4 space-y-3 ${isDarkArena ? "bg-[#0A1324] border-white/10" : "bg-[#F8FAFC] border-slate-200/80"}`,
				children: rowsGrouped.map((rowSlots, idx) => {
					const rowFilled = rowSlots.filter((s) => Boolean(s.playerName?.trim())).length;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Line ", idx + 1] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "tabular-nums text-[#FF6B00]",
								children: [
									rowFilled,
									"/",
									rowSlots.length,
									" Assigned"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
							children: rowSlots.map((slot) => {
								const filled = Boolean(slot.playerName?.trim());
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 ${isDarkArena ? "bg-[#111B30] border-white/10" : "bg-white border-slate-200/90"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-8 h-8 rounded-full overflow-hidden shrink-0 bg-[#0B172F]",
											children: filled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
												src: slot.avatarUrl,
												name: slot.playerName,
												alt: slot.playerName,
												variant: "avatar",
												maxWidth: 72,
												showSkeleton: false,
												className: "w-full h-full object-cover rounded-full text-xs font-bold",
												fallbackClassName: "bg-[#FF6B00] text-white"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-400",
												children: "--"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: `text-xs font-bold truncate flex items-center gap-1 ${isDarkArena ? "text-white" : "text-slate-900"}`,
												children: [slot.isCaptain && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-3 h-3 text-[#FF9B3D] fill-[#FF9B3D] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "truncate",
													children: filled ? slot.playerName : "Unassigned"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10.5px] text-slate-500 truncate",
												children: slot.positionLabel
											})]
										})]
									}), slot.jerseyNumber != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "px-2 py-0.5 rounded-md bg-slate-900 text-orange-300 text-[10px] font-mono font-bold tabular-nums shrink-0",
										children: ["#", slot.jerseyNumber]
									})]
								}, slot.slotKey);
							})
						})]
					}, idx);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `pt-2 border-t flex flex-wrap items-center justify-between gap-3 ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-4 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Network, { className: `w-4 h-4 shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-600"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-medium text-slate-500 leading-none",
								children: "Formation"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-xs font-extrabold tabular-nums mt-0.5 ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
								children: rowFormationCode
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `w-px h-7 ${isDarkArena ? "bg-white/10" : "bg-slate-200"}` }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: `w-4 h-4 shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-600"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-medium text-slate-500 leading-none",
									children: "Captain"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-xs font-extrabold mt-0.5 flex items-center gap-1 truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-3 h-3 text-[#FF9B3D] fill-[#FF9B3D] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: captainSlot?.playerName || "Not set"
									})]
								})]
							})]
						})
					]
				}), canEdit && !editing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setViewMode("lineup");
						setEditing(true);
					},
					className: `min-h-[34px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border text-xs font-bold transition active:scale-95 cursor-pointer ${isDarkArena ? "border-white/15 bg-white/6 hover:bg-white/12 text-white" : "border-slate-200 bg-white hover:bg-slate-50 text-[#0B172F] shadow-2xs"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(editing && activeSlot),
				onClose: () => {
					setActiveSlotKey(null);
					clearDraft();
				},
				title: activeSlot ? activeSlot.playerName ? `Edit ${activeSlot.positionLabel}` : `Assign ${activeSlot.positionLabel}` : "Edit Position",
				subtitle: "Tap a player from squad below or enter/update details manually.",
				maxWidthClass: "max-w-lg",
				children: activeSlot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						activeSlot.playerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => toggleSlotBadge(activeSlot.slotKey, "isCaptain"),
									className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold border transition cursor-pointer ${activeSlot.isCaptain ? "bg-[#FF6B00] text-white border-[#FF6B00]" : isDarkArena ? "bg-white/6 text-slate-200 border-white/15 hover:bg-white/12" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: `w-3.5 h-3.5 ${activeSlot.isCaptain ? "fill-white" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeSlot.isCaptain ? "Captain (C)" : "Mark Captain" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => toggleSlotBadge(activeSlot.slotKey, "isKeeper"),
									className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold border transition cursor-pointer ${activeSlot.isKeeper ? "bg-sky-600 text-white border-sky-600" : isDarkArena ? "bg-white/6 text-slate-200 border-white/15 hover:bg-white/12" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeSlot.isKeeper ? "WK / GK Selected" : "Mark WK / GK" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => assignPlayerToSlot(activeSlot.slotKey, null),
									className: `min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg text-xs font-bold border transition cursor-pointer ${isDarkArena ? "border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20" : "border-red-200 bg-white text-red-600 hover:bg-red-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Clear Slot" })]
								})
							]
						}),
						rosterOptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: "Select from Squad"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `text-[10.5px] font-semibold tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: [rosterOptions.length, " players"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-start gap-3 overflow-x-auto flex-nowrap pb-1.5 -mx-1 px-1 scrollbar-none",
								children: rosterOptions.map((opt) => {
									const isAssignedHere = Boolean(opt.playerId) && opt.playerId === activeSlot.playerId || Boolean(activeSlot.playerName?.trim()) && opt.name.trim().toLowerCase() === activeSlot.playerName.trim().toLowerCase();
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => assignPlayerToSlot(activeSlot.slotKey, opt),
										className: "group flex flex-col items-center gap-1 w-[68px] shrink-0 text-center cursor-pointer active:scale-95 transition-transform",
										title: opt.name,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `w-14 h-14 rounded-full p-[2.5px] transition-all ${isAssignedHere ? "bg-gradient-to-tr from-[#FF5500] via-[#FF7B00] to-amber-400 shadow-[0_0_0_2px_rgba(255,107,0,0.22)]" : "bg-gradient-to-tr from-[#FF6B00]/70 via-orange-400/50 to-slate-400/40 group-hover:from-[#FF5500] group-hover:to-amber-400"}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: `w-full h-full rounded-full overflow-hidden p-[2px] ${isDarkArena ? "bg-[#111827]" : "bg-white"}`,
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
															src: opt.avatarUrl,
															name: opt.name,
															alt: opt.name,
															variant: "avatar",
															maxWidth: 96,
															showSkeleton: false,
															className: "w-full h-full object-cover rounded-full text-sm font-extrabold",
															fallbackClassName: isAssignedHere ? "bg-[#FF6B00] text-white" : "bg-[#0B172F] text-white"
														})
													})
												}),
												isAssignedHere ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white text-white flex items-center justify-center shadow-xs",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3 stroke-[3]" })
												}) : null,
												opt.jerseyNumber != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full bg-[#060E1E] border border-white/80 text-[8.5px] font-mono font-bold text-orange-300 tabular-nums leading-tight",
													children: ["#", opt.jerseyNumber]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `text-[11px] font-bold leading-tight truncate max-w-full mt-0.5 ${isAssignedHere ? "text-[#FF6B00]" : isDarkArena ? "text-slate-100 group-hover:text-orange-300" : "text-slate-800 group-hover:text-[#FF6B00]"}`,
											children: opt.name.split(" ")[0]
										})]
									}, opt.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `pt-3.5 border-t space-y-3 ${isDarkArena ? "border-white/10" : "border-slate-200"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: "Or Add / Edit Details Manually"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 sm:flex-col sm:items-center shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `relative w-14 h-14 rounded-2xl overflow-hidden border shadow-xs ${isDarkArena ? "border-white/15 bg-white/5" : "border-slate-300 bg-white"}`,
											children: [customAvatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: resolveApiMediaUrl(customAvatarUrl) || customAvatarUrl,
												alt: "Player preview",
												className: "w-full h-full object-cover"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-full h-full bg-slate-900 text-white flex items-center justify-center font-display text-xl font-extrabold",
												children: (customPlayerName.trim().charAt(0) || "?").toUpperCase()
											}), uploadingAvatar && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "absolute inset-0 bg-slate-950/60 flex items-center justify-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 text-white animate-spin" })
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													ref: fileInputRef,
													type: "file",
													accept: "image/*",
													className: "hidden",
													onChange: handleAvatarUpload
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: uploadingAvatar,
													onClick: () => fileInputRef.current?.click(),
													className: `min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${isDarkArena ? "border-white/15 bg-white/6 hover:bg-white/12 text-slate-200" : "border-slate-300 bg-white hover:bg-slate-50 text-slate-700"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3 h-3 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: customAvatarUrl ? "Change" : "Photo" })]
												}),
												customAvatarUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setCustomAvatarUrl(""),
													className: "min-h-[32px] px-2 rounded-lg text-[11px] font-bold text-red-500 hover:bg-red-500/10 cursor-pointer",
													"aria-label": "Remove photo",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: `block text-[11px] font-semibold mb-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
													children: "Player Name *"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: customPlayerName,
													onChange: (e) => setCustomPlayerName(e.target.value),
													placeholder: "Enter player name",
													maxLength: 80,
													className: `w-full min-h-[42px] px-3 rounded-lg border text-xs font-semibold ${isDarkArena ? "border-white/15 bg-[#0C1425] text-white placeholder:text-slate-500" : "border-slate-300 bg-white text-slate-900"}`
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: `block text-[11px] font-semibold mb-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
												children: "Jersey No. (Optional)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												max: 999,
												value: customJersey,
												onChange: (e) => setCustomJersey(e.target.value),
												placeholder: "e.g. 18",
												className: `w-full min-h-[42px] px-3 rounded-lg border text-xs font-semibold tabular-nums ${isDarkArena ? "border-white/15 bg-[#0C1425] text-white placeholder:text-slate-500" : "border-slate-300 bg-white text-slate-900"}`
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: `block text-[11px] font-semibold mb-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
												children: "Position Label (Optional)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: customPositionLabel,
												onChange: (e) => setCustomPositionLabel(e.target.value),
												placeholder: "e.g. Opener / Raider",
												maxLength: 50,
												className: `w-full min-h-[42px] px-3 rounded-lg border text-xs font-semibold ${isDarkArena ? "border-white/15 bg-[#0C1425] text-white placeholder:text-slate-500" : "border-slate-300 bg-white text-slate-900"}`
											})] })
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-end gap-2 pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setActiveSlotKey(null);
											clearDraft();
										},
										className: `min-h-[42px] px-4 rounded-xl border text-xs font-bold cursor-pointer ${isDarkArena ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`,
										children: "Cancel"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: !customPlayerName.trim() || uploadingAvatar,
										onClick: applyCustomDraftToSlot,
										className: "min-h-[42px] px-5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer",
										children: activeSlot.playerName ? "Update Slot" : "Assign Player"
									})]
								})
							]
						})
					]
				})
			})
		]
	});
}
// src/components/teams/TeamShareCardModal.tsx
var AVATAR_PALETTE = [
	"#EA580C",
	"#0284C7",
	"#059669",
	"#7C3AED",
	"#DC2626",
	"#0D9488",
	"#D97706",
	"#4F46E5"
];
function getInitialColor(name) {
	const s = (name || "P").trim();
	let hash = 0;
	for (let i = 0; i < s.length; i += 1) hash = hash * 31 + s.charCodeAt(i) >>> 0;
	return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}
function getInitialLetter(name) {
	const ch = (name || "").trim().charAt(0);
	return ch ? ch.toUpperCase() : "P";
}
function roundRect(ctx, x, y, w, h, r) {
	const radius = Math.min(r, w / 2, h / 2);
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.arcTo(x + w, y, x + w, y + h, radius);
	ctx.arcTo(x + w, y + h, x, y + h, radius);
	ctx.arcTo(x, y + h, x, y, radius);
	ctx.arcTo(x, y, x + w, y, radius);
	ctx.closePath();
}
function loadSafeImage(url) {
	if (!url || !url.trim()) return Promise.resolve(null);
	return new Promise((resolve) => {
		const img = new Image();
		let settled = false;
		const done = (result) => {
			if (settled) return;
			settled = true;
			resolve(result);
		};
		const timer = window.setTimeout(() => done(null), 4500);
		img.crossOrigin = "anonymous";
		img.onload = () => {
			window.clearTimeout(timer);
			done(img);
		};
		img.onerror = () => {
			window.clearTimeout(timer);
			done(null);
		};
		try {
			img.src = url;
		} catch {
			window.clearTimeout(timer);
			done(null);
		}
	});
}
function truncateText(ctx, text, maxWidth) {
	const clean = (text || "").trim();
	if (!clean) return "";
	if (ctx.measureText(clean).width <= maxWidth) return clean;
	let out = clean;
	while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
	return `${out}…`;
}
function drawCircleAvatar(ctx, cx, cy, radius, name, img, ringColor) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
	ctx.fillStyle = ringColor;
	ctx.fill();
	ctx.beginPath();
	ctx.arc(cx, cy, radius, 0, Math.PI * 2);
	ctx.closePath();
	ctx.clip();
	if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
		const side = Math.min(img.naturalWidth, img.naturalHeight);
		const sx = (img.naturalWidth - side) / 2;
		const sy = (img.naturalHeight - side) / 2;
		ctx.drawImage(img, sx, sy, side, side, cx - radius, cy - radius, radius * 2, radius * 2);
	} else {
		ctx.fillStyle = getInitialColor(name);
		ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
		ctx.fillStyle = "#FFFFFF";
		ctx.font = `800 ${Math.round(radius * .92)}px Inter, system-ui, -apple-system, sans-serif`;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(getInitialLetter(name), cx, cy + 1);
	}
	ctx.restore();
}
function TeamShareCardModal({ open, onClose, initialMode, teamId, teamName, shortName, sportType, city, captainName, teamLogoUrl, formationLabel, squadPlayers, lineupPlayers }) {
	const [mode, setMode] = (0, import_react.useState)(initialMode);
	const [rendering, setRendering] = (0, import_react.useState)(false);
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)("");
	const [copiedLink, setCopiedLink] = (0, import_react.useState)(false);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const canvasRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (open) {
			setMode(initialMode);
			setFeedback(null);
			setCopiedLink(false);
		}
	}, [open, initialMode]);
	const activePlayers = (0, import_react.useMemo)(() => mode === "lineup" ? lineupPlayers : squadPlayers, [
		mode,
		lineupPlayers,
		squadPlayers
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		let cancelled = false;
		async function renderCard() {
			setRendering(true);
			try {
				const W = 1080;
				const padX = 56;
				const cols = 2;
				const gapY = 18;
				const cardH = 112;
				const cardW = 944 / cols;
				const headerH = 290;
				const rows = Math.max(1, Math.ceil(activePlayers.length / cols));
				const gridH = activePlayers.length > 0 ? rows * cardH + (rows - 1) * gapY : 180;
				const footerH = 104;
				const H = 386 + gridH + footerH;
				const canvas = canvasRef.current || document.createElement("canvas");
				canvasRef.current = canvas;
				canvas.width = W;
				canvas.height = H;
				const ctx = canvas.getContext("2d");
				if (!ctx) return;
				const [logoImg, playerImgs] = await Promise.all([loadSafeImage(teamLogoUrl), Promise.all(activePlayers.map((p) => loadSafeImage(p.avatarUrl)))]);
				if (cancelled) return;
				const bgGrad = ctx.createLinearGradient(0, 0, W, H);
				bgGrad.addColorStop(0, "#070B14");
				bgGrad.addColorStop(.5, "#0F172A");
				bgGrad.addColorStop(1, "#090E1A");
				ctx.fillStyle = bgGrad;
				ctx.fillRect(0, 0, W, H);
				const glow1 = ctx.createRadialGradient(W * .9, 60, 20, W * .9, 60, 420);
				glow1.addColorStop(0, "rgba(255, 107, 0, 0.28)");
				glow1.addColorStop(1, "rgba(255, 107, 0, 0)");
				ctx.fillStyle = glow1;
				ctx.fillRect(0, 0, W, 500);
				const glow2 = ctx.createRadialGradient(100, H - 80, 20, 100, H - 80, 420);
				glow2.addColorStop(0, mode === "lineup" ? "rgba(16, 185, 129, 0.20)" : "rgba(56, 189, 248, 0.16)");
				glow2.addColorStop(1, "rgba(16, 185, 129, 0)");
				ctx.fillStyle = glow2;
				ctx.fillRect(0, H - 520, W, 520);
				roundRect(ctx, 24, 24, 1032, H - 48, 30);
				ctx.strokeStyle = "rgba(255,255,255,0.12)";
				ctx.lineWidth = 2;
				ctx.stroke();
				const stripeGrad = ctx.createLinearGradient(24, 24, 1056, 24);
				stripeGrad.addColorStop(0, "#FF6B00");
				stripeGrad.addColorStop(.6, "#F59E0B");
				stripeGrad.addColorStop(1, mode === "lineup" ? "#10B981" : "#38BDF8");
				ctx.save();
				roundRect(ctx, 24, 24, 1032, 10, 5);
				ctx.fillStyle = stripeGrad;
				ctx.fill();
				ctx.restore();
				ctx.textAlign = "right";
				ctx.textBaseline = "middle";
				ctx.fillStyle = "#FF6B00";
				ctx.font = "800 22px Inter, system-ui, -apple-system, sans-serif";
				ctx.fillText("MAIDANLIVE", 1024, 78);
				ctx.fillStyle = "rgba(255,255,255,0.48)";
				ctx.font = "600 15px Inter, system-ui, -apple-system, sans-serif";
				ctx.fillText(mode === "lineup" ? "MATCHDAY LINEUP CARD" : "OFFICIAL SQUAD CARD", 1024, 104);
				drawCircleAvatar(ctx, 120, 172, 60, teamName, logoImg, "rgba(255,107,0,0.65)");
				ctx.textAlign = "left";
				const chipText = `${sportType.toUpperCase()}${shortName ? ` · ${shortName.toUpperCase()}` : ""}`;
				ctx.font = "800 16px Inter, system-ui, -apple-system, sans-serif";
				const chipW = Math.min(460, ctx.measureText(chipText).width + 32);
				roundRect(ctx, 206, 104, chipW, 34, 17);
				ctx.fillStyle = "rgba(255,107,0,0.18)";
				ctx.fill();
				ctx.strokeStyle = "rgba(255,107,0,0.45)";
				ctx.lineWidth = 1.5;
				ctx.stroke();
				ctx.fillStyle = "#FDBA74";
				ctx.textBaseline = "middle";
				ctx.fillText(truncateText(ctx, chipText, chipW - 24), 222, 121);
				ctx.fillStyle = "#FFFFFF";
				ctx.font = "900 48px Inter, system-ui, -apple-system, sans-serif";
				ctx.fillText(truncateText(ctx, teamName, 808), 206, 178);
				const metaParts = [
					city ? city : "",
					captainName ? `Capt: ${captainName}` : "",
					mode === "lineup" ? `${formationLabel || "Starting Lineup"} · ${activePlayers.length} Players` : `Full Squad · ${activePlayers.length} Players`
				].filter(Boolean);
				ctx.fillStyle = "rgba(226,232,240,0.82)";
				ctx.font = "600 20px Inter, system-ui, -apple-system, sans-serif";
				ctx.fillText(truncateText(ctx, metaParts.join("  •  "), 808), 206, 224);
				ctx.strokeStyle = "rgba(255,255,255,0.12)";
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.moveTo(padX, headerH);
				ctx.lineTo(1024, headerH);
				ctx.stroke();
				ctx.textAlign = "left";
				ctx.fillStyle = "#FFFFFF";
				ctx.font = "800 26px Inter, system-ui, -apple-system, sans-serif";
				ctx.fillText(mode === "lineup" ? `${formationLabel || "Starting Lineup"} (${activePlayers.length})` : `Full Squad Roster (${activePlayers.length})`, padX, 344);
				ctx.textAlign = "right";
				ctx.fillStyle = mode === "lineup" ? "#6EE7B7" : "#7DD3FC";
				ctx.font = "700 18px Inter, system-ui, -apple-system, sans-serif";
				ctx.fillText(mode === "lineup" ? "PLAYING XI / STARTING LINEUP" : "ALL SQUAD MEMBERS", 1024, 344);
				const gridTop = 386;
				if (activePlayers.length === 0) {
					roundRect(ctx, padX, gridTop, 968, 160, 22);
					ctx.fillStyle = "rgba(255,255,255,0.04)";
					ctx.fill();
					ctx.strokeStyle = "rgba(255,255,255,0.12)";
					ctx.stroke();
					ctx.textAlign = "center";
					ctx.fillStyle = "rgba(226,232,240,0.68)";
					ctx.font = "600 22px Inter, system-ui, -apple-system, sans-serif";
					ctx.fillText(mode === "lineup" ? "No lineup players assigned yet." : "No squad players added yet.", W / 2, 468);
				} else activePlayers.forEach((p, idx) => {
					const col = idx % cols;
					const row = Math.floor(idx / cols);
					const x = padX + col * 496;
					const y = gridTop + row * 130;
					roundRect(ctx, x, y, cardW, cardH, 20);
					ctx.fillStyle = p.isCaptain ? "rgba(245, 158, 11, 0.12)" : "rgba(255, 255, 255, 0.055)";
					ctx.fill();
					ctx.strokeStyle = p.isCaptain ? "rgba(251, 191, 36, 0.45)" : "rgba(255, 255, 255, 0.10)";
					ctx.lineWidth = 1.5;
					ctx.stroke();
					drawCircleAvatar(ctx, x + 52, y + cardH / 2, 34, p.name, playerImgs[idx], p.isCaptain ? "rgba(251,191,36,0.85)" : p.isKeeper ? "rgba(56,189,248,0.8)" : "rgba(255,255,255,0.22)");
					const hasJersey = p.jerseyNumber !== null && p.jerseyNumber !== void 0;
					if (hasJersey) {
						const jText = `#${p.jerseyNumber}`;
						ctx.font = "800 18px ui-monospace, SFMono-Regular, Menlo, monospace";
						const jw = Math.max(54, ctx.measureText(jText).width + 20);
						const jx = x + cardW - jw - 16;
						const jy = y + 18;
						roundRect(ctx, jx, jy, jw, 30, 10);
						ctx.fillStyle = "rgba(255,107,0,0.20)";
						ctx.fill();
						ctx.strokeStyle = "rgba(255,107,0,0.45)";
						ctx.lineWidth = 1;
						ctx.stroke();
						ctx.textAlign = "center";
						ctx.textBaseline = "middle";
						ctx.fillStyle = "#FED7AA";
						ctx.fillText(jText, jx + jw / 2, jy + 15);
					}
					const textStartX = x + 102;
					const maxNameW = 370 - (hasJersey ? 94 : 20);
					ctx.textAlign = "left";
					ctx.textBaseline = "middle";
					ctx.fillStyle = "#FFFFFF";
					ctx.font = "800 24px Inter, system-ui, -apple-system, sans-serif";
					const displayName = truncateText(ctx, p.name, maxNameW);
					ctx.fillText(displayName, textStartX, y + 40);
					const posLabel = (p.position || "").trim() || sportType;
					ctx.fillStyle = "rgba(203,213,225,0.82)";
					ctx.font = "600 18px Inter, system-ui, -apple-system, sans-serif";
					ctx.fillText(truncateText(ctx, posLabel, 284), textStartX, y + 74);
					if (p.isCaptain || p.isKeeper) {
						const badgeTxt = p.isCaptain ? "C" : "WK/GK";
						ctx.font = "800 13px Inter, system-ui, -apple-system, sans-serif";
						const bw = p.isCaptain ? 28 : 54;
						const bx = x + cardW - bw - 16;
						const by = y + cardH - 38;
						roundRect(ctx, bx, by, bw, 22, 6);
						ctx.fillStyle = p.isCaptain ? "#F59E0B" : "#0284C7";
						ctx.fill();
						ctx.textAlign = "center";
						ctx.textBaseline = "middle";
						ctx.fillStyle = "#FFFFFF";
						ctx.fillText(badgeTxt, bx + bw / 2, by + 11);
					}
				});
				const footY = H - footerH;
				ctx.strokeStyle = "rgba(255,255,255,0.10)";
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.moveTo(padX, footY + 14);
				ctx.lineTo(1024, footY + 14);
				ctx.stroke();
				ctx.textAlign = "left";
				ctx.textBaseline = "middle";
				ctx.fillStyle = "rgba(226,232,240,0.68)";
				ctx.font = "600 17px Inter, system-ui, -apple-system, sans-serif";
				ctx.fillText(`Shared via MaidanLive · ${teamName}`, padX, footY + 52);
				ctx.textAlign = "right";
				ctx.fillStyle = "#FF6B00";
				ctx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
				ctx.fillText(buildTeamUrl(teamId).replace(/^https?:\/\//, ""), 1024, footY + 52);
				const dataUrl = canvas.toDataURL("image/png");
				if (!cancelled) setPreviewUrl(dataUrl);
			} catch (err) {
				console.warn("[TeamShareCardModal] Canvas render failed:", err);
			} finally {
				if (!cancelled) setRendering(false);
			}
		}
		renderCard();
		return () => {
			cancelled = true;
		};
	}, [
		open,
		mode,
		teamId,
		teamName,
		shortName,
		sportType,
		city,
		captainName,
		teamLogoUrl,
		formationLabel,
		activePlayers
	]);
	const fileSlug = `${teamName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "team"}-${mode === "lineup" ? "lineup" : "squad"}.png`;
	async function handleDownloadPng() {
		if (!previewUrl) return;
		try {
			await saveBase64OrDataUrl({
				dataUrlOrBase64: previewUrl,
				fileName: fileSlug,
				mimeType: "image/png"
			});
			setFeedback("Card image saved!");
			setTimeout(() => setFeedback(null), 2200);
		} catch {
			const a = document.createElement("a");
			a.href = previewUrl;
			a.download = fileSlug;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			setFeedback("Card downloaded!");
			setTimeout(() => setFeedback(null), 2200);
		}
	}
	async function handleShareCard() {
		const shareUrl = buildTeamUrl(teamId);
		const title = `${teamName} — ${mode === "lineup" ? formationLabel || "Starting Lineup" : "Full Squad"}`;
		let fileToShare;
		if (previewUrl) try {
			const blob = await (await fetch(previewUrl)).blob();
			fileToShare = new File([blob], fileSlug, { type: "image/png" });
		} catch {
			fileToShare = void 0;
		}
		const lines = activePlayers.map((p, i) => {
			const jersey = p.jerseyNumber != null ? ` #${p.jerseyNumber}` : "";
			const pos = p.position ? ` — ${p.position}` : "";
			const badge = p.isCaptain ? " (C)" : p.isKeeper ? " (WK/GK)" : "";
			return `${i + 1}. ${p.name}${jersey}${badge}${pos}`;
		});
		const outcome = await shareNativeOrWeb({
			title,
			text: [
				title,
				lines.join("\n"),
				"",
				shareUrl
			].join("\n"),
			url: shareUrl,
			...fileToShare ? { files: [fileToShare] } : {}
		});
		if (outcome !== "cancelled") {
			setFeedback(outcome === "copied" ? "Link copied to clipboard!" : "Share sheet opened!");
			setTimeout(() => setFeedback(null), 2200);
		}
	}
	async function handleCopyLink() {
		const url = buildTeamUrl(teamId);
		try {
			await navigator.clipboard.writeText(url);
			setCopiedLink(true);
			setTimeout(() => setCopiedLink(false), 2e3);
		} catch {
			setFeedback("Unable to copy link");
			setTimeout(() => setFeedback(null), 2e3);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: mode === "lineup" ? "Share Starting Lineup Card" : "Share Full Squad Card",
		maxWidthClass: "max-w-2xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setMode("squad"),
						className: `min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${mode === "squad" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Full Squad (",
							squadPlayers.length,
							")"
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setMode("lineup"),
						className: `min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${mode === "lineup" ? "bg-[#EA580C] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Lineup Only (",
							lineupPlayers.length,
							")"
						] })]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 min-h-[240px] flex items-center justify-center",
					children: [rendering && !previewUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center gap-2 text-slate-300 py-14",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-semibold",
							children: "Generating share card…"
						})]
					}), previewUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: previewUrl,
						alt: `${teamName} ${mode} share card`,
						className: `w-full h-auto max-h-[58vh] object-contain transition-opacity ${rendering ? "opacity-60" : "opacity-100"}`
					})]
				}),
				feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-center",
					children: feedback
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-end gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleCopyLink,
							className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700",
							children: [copiedLink ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedLink ? "Link Copied" : "Copy Link" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !previewUrl || rendering,
							onClick: handleDownloadPng,
							className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download PNG" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !previewUrl || rendering,
							onClick: handleShareCard,
							className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Share Card" })]
						})
					]
				})
			]
		})
	});
}
// src/assets/images/team_squad_banner_1798087397764.jpg
var team_squad_banner_1798087397764_default = "/assets/team_squad_banner_1798087397764-CWXCgcPf.jpg";
// src/pages/customer/TeamDetailPage.tsx
function formatRelativeAgo(iso) {
	if (!iso) return "";
	const ts = typeof iso === "string" ? new Date(iso).getTime() : iso.getTime();
	if (!Number.isFinite(ts)) return "";
	const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1e3));
	if (diffSec < 60) return "just now";
	const diffMin = Math.floor(diffSec / 60);
	if (diffMin < 60) return `${diffMin}m ago`;
	const diffHr = Math.floor(diffMin / 60);
	if (diffHr < 24) return `${diffHr}h ago`;
	const diffDay = Math.floor(diffHr / 24);
	if (diffDay < 30) return `${diffDay}d ago`;
	return new Date(ts).toLocaleDateString();
}
function TeamDetailPage() {
	const { id } = useParams();
	const navigate = useNavigate();
	const isOnline = useOnlineStatus();
	const { customerUser, updateCustomerUser } = useAuth();
	const { isDarkArena } = useCustomerTheme();
	const { t } = useLanguage();
	const { scope, customerScope } = useViewerScope();
	const queryClient = useQueryClient();
	const teamDetailQuery = useTeamDetailQuery(id);
	const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
	const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const playerSummary = playerSummaryQuery.data ?? null;
	const playerIdComplete = hasCompletedPlayerId(playerSummary);
	const rosterQuery = useQuery({
		queryKey: queryKeys.teamRoster(id || "", customerScope),
		queryFn: () => communityService.getTeamRosterManagement(id, Boolean(customerUser)),
		enabled: Boolean(id),
		staleTime: CACHE_POLICIES.teams.staleTime,
		gcTime: CACHE_POLICIES.teams.gcTime
	});
	const [team, setTeam] = (0, import_react.useState)(() => teamDetailQuery.data?.team ?? null);
	const [players, setPlayers] = (0, import_react.useState)(() => teamDetailQuery.data?.players ?? []);
	const [streams, setStreams] = (0, import_react.useState)(() => teamDetailQuery.data?.streams ?? []);
	const [fixtures, setFixtures] = (0, import_react.useState)(() => teamDetailQuery.data?.fixtures ?? []);
	const [record, setRecord] = (0, import_react.useState)(() => teamDetailQuery.data?.record ?? {
		played: 0,
		won: 0,
		lost: 0,
		drawn: 0
	});
	const [rosterMgmt, setRosterMgmt] = (0, import_react.useState)(() => rosterQuery.data ?? null);
	const [candidateQuery, setCandidateQuery] = (0, import_react.useState)("");
	const [candidates, setCandidates] = (0, import_react.useState)([]);
	const [searchingCandidates, setSearchingCandidates] = (0, import_react.useState)(false);
	const [inviteBusyId, setInviteBusyId] = (0, import_react.useState)(null);
	const [requireApproval, setRequireApproval] = (0, import_react.useState)(false);
	const [creatingLink, setCreatingLink] = (0, import_react.useState)(false);
	const [qrInvite, setQrInvite] = (0, import_react.useState)(null);
	const [copiedId, setCopiedId] = (0, import_react.useState)(null);
	const [confirmLeaveOpen, setConfirmLeaveOpen] = (0, import_react.useState)(false);
	const [leaveReason, setLeaveReason] = (0, import_react.useState)("");
	const [removeModalTarget, setRemoveModalTarget] = (0, import_react.useState)(null);
	const [removeReason, setRemoveReason] = (0, import_react.useState)("");
	const [blockModalTarget, setBlockModalTarget] = (0, import_react.useState)(null);
	const [blockReason, setBlockReason] = (0, import_react.useState)("");
	const [permModalTarget, setPermModalTarget] = (0, import_react.useState)(null);
	const [permDraft, setPermDraft] = (0, import_react.useState)({
		editTeam: false,
		invitePlayers: false,
		removePlayers: false,
		transferCaptain: false,
		lockRoster: false
	});
	const [transferModalOpen, setTransferModalOpen] = (0, import_react.useState)(false);
	const [transferTargetUid, setTransferTargetUid] = (0, import_react.useState)("");
	const [transferDemoteRole, setTransferDemoteRole] = (0, import_react.useState)("VICE_CAPTAIN");
	const [transferReason, setTransferReason] = (0, import_react.useState)("");
	const [editTeamModalOpen, setEditTeamModalOpen] = (0, import_react.useState)(false);
	const [editTeamDraft, setEditTeamDraft] = (0, import_react.useState)({
		name: "",
		shortName: "",
		city: "",
		bio: ""
	});
	const [archiveModalOpen, setArchiveModalOpen] = (0, import_react.useState)(false);
	const [archiveReason, setArchiveReason] = (0, import_react.useState)("");
	const [deleteModalOpen, setDeleteModalOpen] = (0, import_react.useState)(false);
	const [deleteReason, setDeleteReason] = (0, import_react.useState)("");
	const [mgmtActionBusy, setMgmtActionBusy] = (0, import_react.useState)(false);
	const [activityItems, setActivityItems] = (0, import_react.useState)([]);
	const [blockedUsers, setBlockedUsers] = (0, import_react.useState)([]);
	const [shareCardOpen, setShareCardOpen] = (0, import_react.useState)(false);
	const [shareCardMode, setShareCardMode] = (0, import_react.useState)("squad");
	const [playerModalOpen, setPlayerModalOpen] = (0, import_react.useState)(false);
	const [editingPlayer, setEditingPlayer] = (0, import_react.useState)(null);
	const [playerDraft, setPlayerDraft] = (0, import_react.useState)({
		name: "",
		position: "",
		jerseyNumber: "",
		avatarUrl: "",
		avatarPublicId: ""
	});
	const [uploadingPlayerPhoto, setUploadingPlayerPhoto] = (0, import_react.useState)(false);
	const [savingPlayer, setSavingPlayer] = (0, import_react.useState)(false);
	const [playerModalError, setPlayerModalError] = (0, import_react.useState)(null);
	const [deletePlayerTarget, setDeletePlayerTarget] = (0, import_react.useState)(null);
	const [deletingPlayer, setDeletingPlayer] = (0, import_react.useState)(false);
	const [showBlocksPanel, setShowBlocksPanel] = (0, import_react.useState)(false);
	const [activeTab, setActiveTab] = (0, import_react.useState)("squad");
	const [rosterViewMode, setRosterViewMode] = (0, import_react.useState)("cards");
	const [headerMenuOpen, setHeaderMenuOpen] = (0, import_react.useState)(false);
	const [inviteModalOpen, setInviteModalOpen] = (0, import_react.useState)(false);
	const [showAllPending, setShowAllPending] = (0, import_react.useState)(false);
	const [showAllMatches, setShowAllMatches] = (0, import_react.useState)(false);
	const [resendBusyId, setResendBusyId] = (0, import_react.useState)(null);
	const [inviteRole, setInviteRole] = (0, import_react.useState)("PLAYER");
	const [roleBusyId, setRoleBusyId] = (0, import_react.useState)(null);
	const [followBusy, setFollowBusy] = (0, import_react.useState)(false);
	const [joinBusy, setJoinBusy] = (0, import_react.useState)(false);
	const [joinModalOpen, setJoinModalOpen] = (0, import_react.useState)(false);
	const [joinMessage, setJoinMessage] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(() => !teamDetailQuery.data?.team);
	const [error, setError] = (0, import_react.useState)(null);
	const [notice, setNotice] = (0, import_react.useState)(null);
	const [recruitmentModalOpen, setRecruitmentModalOpen] = (0, import_react.useState)(false);
	const [recruitingDraft, setRecruitingDraft] = (0, import_react.useState)({
		recruitingOpen: false,
		recruitingNote: "",
		recruitingRolesText: ""
	});
	const [savingRecruitment, setSavingRecruitment] = (0, import_react.useState)(false);
	useScrollRestoration(`team-detail-${id || ""}`, { ready: !loading });
	(0, import_react.useEffect)(() => {
		const res = teamDetailQuery.data;
		if (!res) return;
		setTeam(res.team);
		setPlayers(res.players || []);
		setStreams((prev) => {
			if (!prev.length) return res.streams || [];
			const prevMap = new Map(prev.map((s) => [s.id || s._id, s]));
			return (res.streams || []).map((nextStream) => {
				const existing = prevMap.get(nextStream.id || nextStream._id);
				if (!existing) return nextStream;
				return {
					...nextStream,
					score: pickFresherScore(existing.score || null, nextStream.score || null) ?? nextStream.score
				};
			});
		});
		setFixtures(res.fixtures || []);
		setRecord(res.record || {
			played: 0,
			won: 0,
			lost: 0,
			drawn: 0
		});
		setLoading(false);
		if (res.team) recentlyWatchedStore.recordTeam({
			id: res.team.id,
			name: res.team.name,
			sportType: res.team.sportType,
			logoUrl: res.team.logoUrl
		});
	}, [teamDetailQuery.data, teamDetailQuery.dataUpdatedAt]);
	(0, import_react.useEffect)(() => {
		if (rosterQuery.data) setRosterMgmt(rosterQuery.data);
	}, [rosterQuery.data]);
	(0, import_react.useEffect)(() => {
		if (teamDetailQuery.isError && !teamDetailQuery.data) {
			setError(extractApiError(teamDetailQuery.error, "Unable to load team profile."));
			setLoading(false);
		} else if (!teamDetailQuery.isLoading) setLoading(false);
	}, [
		teamDetailQuery.isError,
		teamDetailQuery.isLoading,
		teamDetailQuery.error,
		teamDetailQuery.data
	]);
	const loadGovernanceExtras = (0, import_react.useCallback)(async () => {
		if (!id || !customerUser) return;
		communityService.getTeamActivity(id, 40).then(setActivityItems).catch(() => {});
		if (showBlocksPanel && rosterMgmt?.isCaptainOrManager) communityService.listTeamBlocks(id).then(setBlockedUsers).catch(() => {});
	}, [
		id,
		customerUser,
		showBlocksPanel,
		rosterMgmt?.isCaptainOrManager
	]);
	(0, import_react.useEffect)(() => {
		loadGovernanceExtras();
	}, [loadGovernanceExtras]);
	const loadRosterMgmt = (0, import_react.useCallback)(async () => {
		if (!id) return;
		await queryClient.invalidateQueries({ queryKey: queryKeys.teamRoster(id, customerScope) });
	}, [
		id,
		queryClient,
		customerScope
	]);
	const loadTeamProfile = (0, import_react.useCallback)(async (_quiet = false) => {
		if (!id) return;
		await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) }), queryClient.invalidateQueries({ queryKey: queryKeys.teamRoster(id, customerScope) })]);
		loadGovernanceExtras();
	}, [
		id,
		queryClient,
		scope,
		customerScope,
		loadGovernanceExtras
	]);
	usePullToRefresh(() => loadTeamProfile(true));
	(0, import_react.useEffect)(() => {
		if (!id || !rosterMgmt?.isCaptainOrManager) return;
		const q = candidateQuery.trim();
		if (!q) {
			setCandidates([]);
			return;
		}
		const timer = window.setTimeout(() => {
			setSearchingCandidates(true);
			communityService.searchTeamInviteCandidates(id, q).then((list) => setCandidates(list)).catch(() => setCandidates([])).finally(() => setSearchingCandidates(false));
		}, 260);
		return () => window.clearTimeout(timer);
	}, [
		id,
		candidateQuery,
		rosterMgmt?.isCaptainOrManager
	]);
	(0, import_react.useEffect)(() => {
		if (!id) return;
		const socket = getSocketClient();
		const releaseFeed = retainFeedRoom();
		const matchStreamId = (s, targetId) => Boolean(targetId && (s.id === targetId || s._id === targetId));
		const handleUpdated = (updated) => {
			const targetId = updated?.id || updated?._id || updated?.streamId;
			if (!targetId) return;
			setStreams((prev) => prev.map((s) => matchStreamId(s, targetId) ? {
				...s,
				...updated,
				score: updated.score ?? s.score
			} : s));
		};
		const handleEnded = (ended) => {
			const targetId = ended?.id || ended?._id || ended?.streamId;
			if (!targetId) return;
			setStreams((prev) => prev.map((s) => matchStreamId(s, targetId) ? {
				...s,
				...ended,
				status: "ENDED",
				broadcastPublished: false,
				broadcastPhase: "BROADCAST_ENDED",
				score: ended.score ?? (s.score && s.score.matchStatus === "Live" ? {
					...s.score,
					matchStatus: "Completed"
				} : s.score)
			} : s));
		};
		const handleDeleted = (deleted) => {
			const targetId = deleted?.id || deleted?._id || deleted?.streamId;
			if (!targetId) return;
			setStreams((prev) => prev.filter((s) => !matchStreamId(s, targetId)));
		};
		const handleScoreUpdated = (payload) => {
			if (!payload?.streamId || !payload?.score) return;
			setStreams((prev) => prev.map((s) => matchStreamId(s, payload.streamId) ? {
				...s,
				score: payload.score
			} : s));
		};
		let hasConnectedOnce = socket.connected;
		const handleConnect = () => {
			if (hasConnectedOnce) loadTeamProfile(true);
			hasConnectedOnce = true;
		};
		socket.on("connect", handleConnect);
		socket.on("live:started", handleUpdated);
		socket.on("live:updated", handleUpdated);
		socket.on("live:ended", handleEnded);
		socket.on("live:deleted", handleDeleted);
		socket.on("score:updated", handleScoreUpdated);
		return () => {
			releaseFeed();
			socket.off("connect", handleConnect);
			socket.off("live:started", handleUpdated);
			socket.off("live:updated", handleUpdated);
			socket.off("live:ended", handleEnded);
			socket.off("live:deleted", handleDeleted);
			socket.off("score:updated", handleScoreUpdated);
		};
	}, [id, loadTeamProfile]);
	async function handleToggleFollow() {
		if (!team) return;
		if (!customerUser) {
			setError("Sign in to follow this team and receive match alerts.");
			return;
		}
		const isFollowing = (customerUser.followedTeamIds || []).includes(team.id);
		try {
			setFollowBusy(true);
			const res = isFollowing ? await engagementService.unfollowTeam(team.id) : await engagementService.followTeam(team.id);
			updateCustomerUser({
				...customerUser,
				followedTeamIds: res.followedTeamIds
			});
			setTeam((prev) => prev ? {
				...prev,
				followersCount: res.followersCount
			} : prev);
			queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
		} catch (err) {
			setError(extractApiError(err, "Failed to update follow status."));
		} finally {
			setFollowBusy(false);
		}
	}
	function buildAbsoluteInviteUrl(invitePath, viaQr = false) {
		return buildTeamInviteUrl(invitePath, viaQr);
	}
	async function handleInviteCandidate(candidate) {
		if (!id) return;
		try {
			setInviteBusyId(candidate.userId);
			setError(null);
			const res = await communityService.inviteUserToTeam(id, {
				targetUserId: candidate.userId,
				roleInTeam: inviteRole
			});
			setCandidates((prev) => prev.map((c) => c.userId === candidate.userId ? {
				...c,
				membershipStatus: "INVITED"
			} : c));
			setNotice(res.warning ? `Invitation sent to ${candidate.name} (${res.warning})` : `Invitation sent to ${candidate.name} as ${inviteRole.replace("_", " ")}.`);
			await loadRosterMgmt();
		} catch (err) {
			setError(extractApiError(err, "Failed to send invitation."));
		} finally {
			setInviteBusyId(null);
		}
	}
	async function handleResendInvite(inviteId) {
		if (!id) return;
		try {
			setResendBusyId(inviteId);
			setError(null);
			await communityService.resendTeamInvite(id, inviteId);
			setNotice("Invitation re-sent and extended for 7 days without duplicating records.");
			await loadRosterMgmt();
		} catch (err) {
			setError(extractApiError(err, "Failed to resend invitation."));
		} finally {
			setResendBusyId(null);
		}
	}
	async function handleGenerateInviteLink(openQrAfter = false) {
		if (!id) return;
		try {
			setCreatingLink(true);
			setError(null);
			const inv = await communityService.createTeamInviteLink(id, {
				requiresCaptainApproval: requireApproval,
				expiresInDays: 14
			});
			setNotice("Shareable team invite link created.");
			await loadRosterMgmt();
			if (openQrAfter) await handleShowQr(inv);
		} catch (err) {
			setError(extractApiError(err, "Failed to create team invite link."));
		} finally {
			setCreatingLink(false);
		}
	}
	async function handleShowQr(inv) {
		try {
			const fullUrl = buildAbsoluteInviteUrl(inv.inviteUrl, true);
			const dataUrl = await import_browser.toDataURL(fullUrl, {
				width: 320,
				margin: 2,
				color: {
					dark: "#0f172a",
					light: "#ffffff"
				}
			});
			setQrInvite({
				invite: inv,
				dataUrl,
				fullUrl
			});
		} catch {
			setError("Could not generate QR code for this invite link.");
		}
	}
	async function handleDownloadQr() {
		if (!qrInvite || !team) return;
		const fileName = `${team.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-invite-qr.png`;
		try {
			const saved = await saveBase64OrDataUrl({
				dataUrlOrBase64: qrInvite.dataUrl,
				fileName,
				mimeType: "image/png"
			});
			if (saved.saved) setNotice(`QR invite saved (${saved.locationLabel}).`);
		} catch {
			setError("Unable to save QR invite image.");
		}
	}
	async function handleShareQr() {
		if (!qrInvite || !team) return;
		let files;
		try {
			const blob = await (await fetch(qrInvite.dataUrl)).blob();
			files = [new File([blob], "team-invite-qr.png", { type: "image/png" })];
		} catch {
			files = void 0;
		}
		if (await shareNativeOrWeb({
			title: `Join ${team.name} on MaidanLive`,
			text: `Scan or open this invite to review and join ${team.name}`,
			url: qrInvite.fullUrl,
			files
		}) === "copied") {
			setCopiedId(qrInvite.invite.id);
			setNotice("Invite link copied to clipboard.");
			window.setTimeout(() => setCopiedId(null), 2e3);
		}
	}
	async function handleCopyInviteUrl(inviteId, fullUrl) {
		try {
			await navigator.clipboard.writeText(fullUrl);
			setCopiedId(inviteId);
			setNotice("Invite link copied to clipboard.");
			window.setTimeout(() => setCopiedId(null), 2e3);
		} catch {
			setError("Unable to copy link. Copy it manually from the box.");
		}
	}
	async function handleShareInviteUrl(fullUrl) {
		if (!team) return;
		if (await shareNativeOrWeb({
			title: `Join ${team.name} on MaidanLive`,
			text: `Review and join ${team.name} (${team.sportType}) on MaidanLive:`,
			url: fullUrl
		}) === "copied") {
			setCopiedId("share-fallback");
			setNotice("Invite link copied to clipboard.");
			window.setTimeout(() => setCopiedId(null), 2e3);
		}
	}
	async function handleRevokeInvite(inviteId) {
		if (!id) return;
		try {
			await communityService.revokeTeamInvite(id, inviteId);
			if (qrInvite?.invite.id === inviteId) setQrInvite(null);
			setNotice("Invite link revoked.");
			await loadRosterMgmt();
		} catch (err) {
			setError(extractApiError(err, "Failed to revoke invite."));
		}
	}
	function handleOpenJoinTeam() {
		if (!id) return;
		if (!customerUser) {
			navigate(`/login?redirect=${encodeURIComponent(`/teams/${id}`)}`);
			return;
		}
		if (!playerSummaryQuery.isPending && !playerIdComplete) {
			navigate(buildPlayerRegistrationRedirectPath(`/teams/${id}`, "team-join"));
			return;
		}
		setJoinModalOpen(true);
	}
	async function handleSubmitJoinRequest(e) {
		e.preventDefault();
		if (!id) return;
		try {
			setJoinBusy(true);
			setError(null);
			const res = await communityService.requestToJoinTeam(id, joinMessage);
			setJoinModalOpen(false);
			setJoinMessage("");
			setNotice(res.message || "Join request sent to the team captain.");
			await Promise.all([loadTeamProfile(true), queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) })]);
		} catch (err) {
			if (isPlayerIdRequiredApiError(err)) {
				setJoinModalOpen(false);
				navigate(buildPlayerRegistrationRedirectPath(`/teams/${id}`, "team-join"));
				return;
			}
			setError(extractApiError(err, "Failed to submit join request."));
		} finally {
			setJoinBusy(false);
		}
	}
	async function handleCancelJoinRequest() {
		if (!id) return;
		try {
			setJoinBusy(true);
			setError(null);
			await communityService.cancelTeamJoinRequest(id);
			setNotice("Join request cancelled.");
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to cancel join request."));
		} finally {
			setJoinBusy(false);
		}
	}
	async function handleMembershipAction(membershipId, action, reason) {
		if (!id) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.updateTeamMembership(id, membershipId, {
				action,
				...reason ? { reason } : {}
			});
			setRemoveModalTarget(null);
			setRemoveReason("");
			setNotice(action === "APPROVE" ? "Player approved into squad!" : action === "REJECT" ? "Join request declined." : "Member removed from active squad.");
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to update squad membership."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleRoleChange(membershipId, roleInTeam) {
		if (!id) return;
		try {
			setRoleBusyId(membershipId);
			setError(null);
			await communityService.updateTeamMembership(id, membershipId, {
				action: "SET_ROLE",
				roleInTeam
			});
			setNotice(`Updated member role to ${roleInTeam.replace("_", " ")}.`);
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to update member role."));
		} finally {
			setRoleBusyId(null);
		}
	}
	async function handleSavePermissions(e) {
		e.preventDefault();
		if (!id || !permModalTarget) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.updateTeamMemberPermissions(id, permModalTarget.id, permDraft);
			setPermModalTarget(null);
			setNotice(`Updated granular permissions for ${permModalTarget.name}.`);
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to update member permissions."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleBlockMemberSubmit(e) {
		e.preventDefault();
		if (!id || !blockModalTarget || blockReason.trim().length < 3) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.blockTeamUser(id, {
				userId: blockModalTarget.userId,
				reason: blockReason.trim()
			});
			setBlockModalTarget(null);
			setBlockReason("");
			setNotice(`${blockModalTarget.name} has been blocked from ${team?.name || "this team"}.`);
			setShowBlocksPanel(true);
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to block user."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleUnblockUser(userId) {
		if (!id) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.unblockTeamUser(id, userId, "Unblocked by team management");
			setNotice("User unblocked.");
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to unblock user."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleTransferCaptain(e) {
		e.preventDefault();
		if (!id || !transferTargetUid) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.transferTeamCaptain(id, {
				targetUserId: transferTargetUid,
				demoteToRole: transferDemoteRole,
				reason: transferReason.trim() || void 0
			});
			setTransferModalOpen(false);
			setTransferTargetUid("");
			setTransferReason("");
			setNotice("Team captaincy transferred successfully.");
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to transfer captaincy."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleSaveTeamDetails(e) {
		e.preventDefault();
		if (!id || !editTeamDraft.name.trim()) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.updateTeamDetails(id, {
				name: editTeamDraft.name.trim(),
				shortName: editTeamDraft.shortName.trim(),
				city: editTeamDraft.city.trim(),
				bio: editTeamDraft.bio.trim()
			});
			setEditTeamModalOpen(false);
			setNotice("Team details updated.");
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to update team details."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleSaveRecruitment(e) {
		e.preventDefault();
		if (!id) return;
		try {
			setSavingRecruitment(true);
			setError(null);
			const roles = recruitingDraft.recruitingRolesText.split(",").map((r) => r.trim()).filter(Boolean).slice(0, 8);
			const res = await communityService.updateTeamRecruitment(id, {
				recruitingOpen: recruitingDraft.recruitingOpen,
				recruitingNote: recruitingDraft.recruitingNote.trim(),
				recruitingRoles: roles
			});
			setTeam((prev) => prev ? {
				...prev,
				recruitingOpen: res.recruitingOpen,
				recruitingNote: res.recruitingNote,
				recruitingRoles: res.recruitingRoles
			} : prev);
			setRecruitmentModalOpen(false);
			setNotice(res.recruitingOpen ? "Team marked Open for Trials and listed in recruiting searches." : "Team trials recruitment closed.");
			queryClient.invalidateQueries({ queryKey: ["teams", "list"] });
			queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) });
		} catch (err) {
			setError(extractApiError(err, "Unable to update team trial recruitment settings."));
		} finally {
			setSavingRecruitment(false);
		}
	}
	async function handleArchiveToggle() {
		if (!id || !team) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			if (rosterMgmt?.teamStatus === "ARCHIVED" || team.status === "ARCHIVED") {
				await communityService.unarchiveTeam(id);
				setNotice("Team restored to active status.");
			} else {
				await communityService.archiveTeam(id, archiveReason.trim() || void 0);
				setArchiveModalOpen(false);
				setArchiveReason("");
				setNotice("Team archived safely. You can unarchive it anytime from your Profile.");
			}
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			queryClient.invalidateQueries({ queryKey: ["teamsList"] });
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to update team archive state."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleDeleteTeam() {
		if (!id || !team) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.deleteTeam(id, deleteReason.trim() || void 0);
			setDeleteModalOpen(false);
			setDeleteReason("");
			setNotice("Team moved to Deleted Teams. Coach, Manager, or Captain can restore it within 7 days.");
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			queryClient.invalidateQueries({ queryKey: ["teamsList"] });
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to delete team."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleRestoreTeam() {
		if (!id || !team) return;
		try {
			setMgmtActionBusy(true);
			setError(null);
			await communityService.restoreTeam(id);
			setNotice("Team restored successfully.");
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			queryClient.invalidateQueries({ queryKey: ["teamsList"] });
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Failed to restore team."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	async function handleLeaveTeam(e) {
		e.preventDefault();
		if (!id) return;
		if (leaveReason.trim().length < 3) {
			setError("Please provide a reason (at least 3 characters) before leaving.");
			return;
		}
		try {
			setMgmtActionBusy(true);
			await communityService.leaveTeam(id, leaveReason.trim());
			setConfirmLeaveOpen(false);
			setLeaveReason("");
			setNotice("You left this team. Your historical match records remain preserved.");
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			await loadTeamProfile(true);
		} catch (err) {
			setError(extractApiError(err, "Unable to leave team."));
		} finally {
			setMgmtActionBusy(false);
		}
	}
	function openAddSquadPlayerModal() {
		setEditingPlayer(null);
		setPlayerDraft({
			name: "",
			position: "",
			jerseyNumber: "",
			avatarUrl: "",
			avatarPublicId: ""
		});
		setPlayerModalError(null);
		setPlayerModalOpen(true);
	}
	function openEditSquadPlayerModal(p) {
		setEditingPlayer(p);
		setPlayerDraft({
			name: p.name || "",
			position: p.position || p.role || "",
			jerseyNumber: p.jerseyNumber !== null && p.jerseyNumber !== void 0 ? String(p.jerseyNumber) : "",
			avatarUrl: p.avatarUrl || "",
			avatarPublicId: p.avatarPublicId || ""
		});
		setPlayerModalError(null);
		setPlayerModalOpen(true);
	}
	async function handleSquadPlayerPhotoUpload(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			setPlayerModalError("Please choose an image file (JPG, PNG, WebP).");
			return;
		}
		if (file.size > 6291456) {
			setPlayerModalError("Image must be smaller than 6 MB.");
			return;
		}
		try {
			setUploadingPlayerPhoto(true);
			setPlayerModalError(null);
			const uploaded = await communityService.uploadMedia(file, "avatar");
			setPlayerDraft((prev) => ({
				...prev,
				avatarUrl: uploaded.url,
				avatarPublicId: uploaded.publicId || ""
			}));
		} catch (err) {
			setPlayerModalError(extractApiError(err, "Failed to upload player photo."));
		} finally {
			setUploadingPlayerPhoto(false);
		}
	}
	async function handleSaveSquadPlayer(e) {
		e.preventDefault();
		if (!id) return;
		const trimmedName = playerDraft.name.trim();
		if (trimmedName.length < 2) {
			setPlayerModalError("Please enter a valid player name (at least 2 characters).");
			return;
		}
		const jrRaw = playerDraft.jerseyNumber.trim() !== "" ? Number(playerDraft.jerseyNumber.trim()) : null;
		if (jrRaw !== null && (!Number.isFinite(jrRaw) || jrRaw < 0 || jrRaw > 999)) {
			setPlayerModalError("Jersey number must be between 0 and 999.");
			return;
		}
		const parsedJersey = jrRaw !== null ? Math.floor(jrRaw) : null;
		try {
			setSavingPlayer(true);
			setPlayerModalError(null);
			if (editingPlayer) {
				const res = await communityService.updateTeamSquadPlayer(id, editingPlayer.id, {
					name: trimmedName,
					position: playerDraft.position.trim(),
					jerseyNumber: parsedJersey,
					avatarUrl: playerDraft.avatarUrl,
					avatarPublicId: playerDraft.avatarPublicId
				});
				setPlayers((prev) => prev.map((pl) => pl.id === res.player.id ? res.player : pl));
				if (res.startingLineup) setTeam((prev) => prev ? {
					...prev,
					startingLineup: res.startingLineup
				} : prev);
				setRosterMgmt((prev) => prev ? {
					...prev,
					squadLimits: res.squadLimits
				} : prev);
				setNotice(`${res.player.name} updated in Squad Roster.`);
			} else {
				const res = await communityService.addTeamSquadPlayer(id, {
					name: trimmedName,
					position: playerDraft.position.trim(),
					jerseyNumber: parsedJersey,
					avatarUrl: playerDraft.avatarUrl,
					avatarPublicId: playerDraft.avatarPublicId
				});
				setPlayers((prev) => [...prev, res.player]);
				setRosterMgmt((prev) => prev ? {
					...prev,
					squadLimits: res.squadLimits
				} : prev);
				setNotice(`${res.player.name} added to Squad Roster.`);
			}
			setPlayerModalOpen(false);
			queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) });
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			queryClient.invalidateQueries({ queryKey: ["teams", "list"] });
		} catch (err) {
			setPlayerModalError(extractApiError(err, "Could not save squad player."));
		} finally {
			setSavingPlayer(false);
		}
	}
	async function handleConfirmDeleteSquadPlayer() {
		if (!id || !deletePlayerTarget) return;
		try {
			setDeletingPlayer(true);
			const res = await communityService.deleteTeamSquadPlayer(id, deletePlayerTarget.id);
			setPlayers((prev) => prev.filter((pl) => pl.id !== deletePlayerTarget.id));
			if (res.startingLineup) setTeam((prev) => prev ? {
				...prev,
				startingLineup: res.startingLineup
			} : prev);
			setRosterMgmt((prev) => prev ? {
				...prev,
				squadLimits: res.squadLimits
			} : prev);
			setNotice(`${deletePlayerTarget.name} removed from squad.`);
			setDeletePlayerTarget(null);
			queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) });
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			queryClient.invalidateQueries({ queryKey: ["teams", "list"] });
		} catch (err) {
			setError(extractApiError(err, "Unable to remove squad player."));
		} finally {
			setDeletingPlayer(false);
		}
	}
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPageSkeleton, {})
	});
	if (!team) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4",
		children: !isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void loadTeamProfile(false) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
			title: t("teams.unavailable", "Team unavailable"),
			message: error || "Team not found.",
			onRetry: () => void loadTeamProfile(false)
		})
	});
	const isFollowing = Boolean(customerUser?.followedTeamIds?.includes(team.id));
	const tourObj = typeof team.tournamentId === "object" && team.tournamentId ? team.tournamentId : null;
	const connectedMembers = rosterMgmt?.members || [];
	const isApprovedMember = rosterMgmt?.myMembership?.status === "APPROVED";
	const isCreator = Boolean(rosterMgmt?.myMembership?.isCreator);
	const hasCreatedTeam = Boolean(customerUser && (myTeamsQuery.data?.teams || []).some((t) => Boolean(t.isCreator || t.joinedVia === "CREATOR")));
	const fallbackLimits = getSportSquadLimits(team.sportType);
	const currentSquadCount = rosterMgmt?.squadLimits?.currentCount ?? team.squadLimits?.currentCount ?? Math.max(players.length, connectedMembers.length, team.playerCount ?? 0);
	const maxSquadSize = rosterMgmt?.squadLimits?.maxSquadSize ?? team.maxSquadSize ?? team.squadLimits?.maxSquadSize ?? fallbackLimits.maxSquadSize;
	const playingOnField = rosterMgmt?.squadLimits?.playingOnField ?? team.squadLimits?.playingOnField ?? fallbackLimits.playingOnField;
	const slotsAvailable = Math.max(0, maxSquadSize - currentSquadCount);
	const isSquadFull = slotsAvailable === 0;
	const squadFillPercent = maxSquadSize > 0 ? Math.min(100, Math.round(currentSquadCount / maxSquadSize * 100)) : 0;
	const canManageSquad = Boolean((rosterMgmt?.myPermissions?.editTeam || rosterMgmt?.myPermissions?.transferCaptain || rosterMgmt?.isCaptainOrManager) && rosterMgmt?.teamStatus !== "DELETED" && team.status !== "DELETED");
	const canRemoveSquad = Boolean((rosterMgmt?.myPermissions?.removePlayers || rosterMgmt?.myPermissions?.editTeam || rosterMgmt?.isCaptainOrManager) && rosterMgmt?.teamStatus !== "DELETED" && team.status !== "DELETED");
	const lineupBadgeByPlayerId = /* @__PURE__ */ new Map();
	const lineupBadgeByName = /* @__PURE__ */ new Map();
	for (const sl of team.startingLineup?.slots || []) {
		if (!sl.playerName?.trim()) continue;
		const info = {
			isCaptain: Boolean(sl.isCaptain),
			isKeeper: Boolean(sl.isKeeper)
		};
		if (sl.playerId) lineupBadgeByPlayerId.set(String(sl.playerId), info);
		lineupBadgeByName.set(sl.playerName.trim().toLowerCase(), info);
	}
	const shareSquadPlayers = (() => {
		const seen = /* @__PURE__ */ new Set();
		const out = [];
		for (const p of players) {
			const key = p.name.trim().toLowerCase();
			if (!key || seen.has(key)) continue;
			seen.add(key);
			const badge = lineupBadgeByPlayerId.get(p.id) || lineupBadgeByName.get(key);
			out.push({
				id: p.id,
				name: p.name,
				position: p.position || p.role || "",
				jerseyNumber: p.jerseyNumber ?? null,
				avatarUrl: p.avatarUrl || "",
				isCaptain: badge?.isCaptain,
				isKeeper: badge?.isKeeper
			});
		}
		for (const m of connectedMembers) {
			const key = m.name.trim().toLowerCase();
			if (!key || seen.has(key)) continue;
			seen.add(key);
			const badge = lineupBadgeByName.get(key);
			out.push({
				id: `mem_${m.id}`,
				name: m.name,
				position: m.roleInTeam.replace(/_/g, " "),
				jerseyNumber: null,
				avatarUrl: m.avatarUrl || "",
				isCaptain: badge?.isCaptain || m.roleInTeam === "CAPTAIN",
				isKeeper: badge?.isKeeper
			});
		}
		for (const sl of team.startingLineup?.slots || []) {
			const key = (sl.playerName || "").trim().toLowerCase();
			if (!key || seen.has(key)) continue;
			seen.add(key);
			out.push({
				id: `slot_${sl.slotKey}`,
				name: sl.playerName.trim(),
				position: sl.positionLabel || "",
				jerseyNumber: sl.jerseyNumber ?? null,
				avatarUrl: sl.avatarUrl || "",
				isCaptain: Boolean(sl.isCaptain),
				isKeeper: Boolean(sl.isKeeper)
			});
		}
		return out;
	})();
	const shareLineupPlayers = (team.startingLineup?.slots || []).filter((sl) => Boolean(sl.playerName?.trim())).map((sl) => ({
		id: sl.playerId || `slot_${sl.slotKey}`,
		name: sl.playerName.trim(),
		position: sl.positionLabel || "",
		jerseyNumber: sl.jerseyNumber ?? null,
		avatarUrl: sl.avatarUrl || "",
		isCaptain: Boolean(sl.isCaptain),
		isKeeper: Boolean(sl.isKeeper)
	}));
	const surfaceCardClass = isDarkArena ? "bg-[#111726] border-white/10 text-white" : "bg-white border-slate-200/80 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.06)]";
	const myRoleLabel = String(rosterMgmt?.myMembership?.roleInTeam || "").replace(/_/g, " ");
	const captainMember = connectedMembers.find((m) => m.roleInTeam === "CAPTAIN") || null;
	const captainDisplayName = team.captainName || captainMember?.name || "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5",
		children: [
			(hasCreatedTeam || isCreator) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center justify-end gap-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/teams?tab=my-teams",
					className: "inline-flex items-center gap-1 text-xs sm:text-[13px] font-bold text-[#FF6B00] hover:underline",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "My Teams" })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: notice,
				onDismiss: () => setNotice(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#060E1F] via-[#0B1830] to-[#081226] border border-[#1E3354]/80 p-5 sm:p-7 text-white shadow-[0_14px_38px_rgba(6,14,31,0.28)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: team_squad_banner_1798087397764_default,
						alt: "",
						"aria-hidden": "true",
						className: "pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-right opacity-[0.18] mix-blend-screen"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060E1F] via-[#0B1830]/70 to-transparent"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "pointer-events-none absolute -top-10 -left-16 w-48 h-24 rotate-[-32deg] bg-gradient-to-r from-[#FF6B00]/55 via-[#FF8C24]/25 to-transparent blur-[1px]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "pointer-events-none absolute top-14 -left-10 w-24 h-1.5 rotate-[-32deg] bg-[#FF6B00]/70 rounded-full"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "pointer-events-none absolute -bottom-10 -right-10 w-64 h-28 rotate-[-32deg] bg-gradient-to-l from-[#FF6B00]/65 via-[#FF7B00]/28 to-transparent blur-[2px]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "pointer-events-none absolute bottom-12 right-2 w-24 h-1 rotate-[-32deg] bg-[#FF8C24]/65 rounded-full"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-4 sm:gap-5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "shrink-0 w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-2xl ring-2 ring-[#FF6B00] bg-[#111E36]/95 overflow-hidden flex items-center justify-center shadow-[0_0_20px_rgba(255,107,0,0.22)]",
								children: team.logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: team.name,
									logoUrl: team.logoUrl,
									size: "lg",
									variant: "team",
									fallbackMode: "placeholder"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1B2B4B] to-[#0D182D] border border-white/10 rounded-2xl",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-7 h-7 sm:w-8 sm:h-8 text-[#F59E0B]" })
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5 min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-1.5 text-[10.5px]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2.5 py-0.5 rounded-full bg-[#FF6B00]/22 border border-[#FF6B00]/55 text-[#FFAD66] font-extrabold uppercase tracking-wider",
												children: team.sportType
											}),
											team.shortName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2.5 py-0.5 rounded-full bg-white/12 border border-white/15 text-slate-100 font-mono font-bold",
												children: team.shortName
											}),
											team.city && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2.5 py-0.5 rounded-full bg-white/10 border border-white/12 text-slate-200 font-semibold",
												children: team.city
											}),
											isApprovedMember && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 font-extrabold uppercase tracking-wide",
												children: myRoleLabel || "MEMBER"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "font-display text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight",
										children: team.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-200",
										children: [
											captainDisplayName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5 font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: captainDisplayName })]
											}),
											captainDisplayName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-white/30",
												children: "|"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 font-medium tabular-nums text-slate-300",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													team.followersCount || 0,
													" Follower",
													(team.followersCount || 0) === 1 ? "" : "s"
												] })]
											}),
											tourObj && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-white/30",
												children: "|"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: `/tournaments/${tourObj._id}`,
												className: "text-emerald-300 font-semibold hover:underline truncate max-w-[180px]",
												children: tourObj.name
											})] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-1.5 max-w-md space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-[11px] font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-200",
												children: [
													"Squad Capacity - ",
													playingOnField,
													" Playing"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `tabular-nums font-extrabold ${isSquadFull ? "text-red-300" : "text-[#34D399]"}`,
												children: [
													currentSquadCount,
													"/",
													maxSquadSize,
													" ",
													isSquadFull ? "(Full)" : `(${slotsAvailable} open)`
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "h-2 w-full rounded-full bg-white/12 overflow-hidden",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `h-full rounded-full transition-all duration-300 ${isSquadFull ? "bg-red-400" : "bg-gradient-to-r from-[#FF6B00] to-[#FF9B3D]"}`,
												style: { width: `${squadFillPercent}%` }
											})
										})]
									}),
									team.bio && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-300/90 pt-1 max-w-2xl leading-relaxed",
										children: team.bio
									})
								]
							})]
						}), (() => {
							const isLeader = Boolean(rosterMgmt?.myPermissions?.editTeam || rosterMgmt?.myPermissions?.transferCaptain || [
								"CAPTAIN",
								"MANAGER",
								"COACH"
							].includes(String(rosterMgmt?.myMembership?.roleInTeam || "")));
							const isDeleted = rosterMgmt?.teamStatus === "DELETED" || team.status === "DELETED";
							const isArchived = rosterMgmt?.teamStatus === "ARCHIVED" || team.status === "ARCHIVED";
							const canTransferCaptain = Boolean(rosterMgmt?.myPermissions?.transferCaptain && !isDeleted && connectedMembers.length > 1);
							const hasMoreMenu = isLeader || canTransferCaptain;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-1 flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: followBusy,
										onClick: handleToggleFollow,
										className: `min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-[13px] font-bold whitespace-nowrap transition active:scale-95 cursor-pointer ${isFollowing ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] text-white shadow-[0_6px_18px_rgba(255,107,0,0.32)]"}`,
										children: [isFollowing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellPlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isFollowing ? "Following" : "Follow" })]
									}),
									!isApprovedMember && rosterMgmt?.teamStatus !== "ARCHIVED" && rosterMgmt?.teamStatus !== "DELETED" && team.status !== "ARCHIVED" && team.status !== "DELETED" && (rosterMgmt?.myMembership?.status === "PENDING_REQUEST" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: joinBusy,
										onClick: () => void handleCancelJoinRequest(),
										className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 hover:bg-amber-200 text-xs font-bold whitespace-nowrap disabled:opacity-60 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: joinBusy ? "Cancelling..." : "Pending · Cancel" })
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isSquadFull || joinBusy,
										onClick: handleOpenJoinTeam,
										title: isSquadFull ? "Squad is currently full" : "Request to join this squad",
										className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSquadFull ? "Squad Full" : "Join Team" })]
									})),
									isApprovedMember && !isCreator && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: Boolean(rosterMgmt?.isMyRosterLocked),
										onClick: () => setConfirmLeaveOpen(true),
										title: rosterMgmt?.isMyRosterLocked ? "Roster is locked in an active tournament" : "Leave this team",
										className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/20 bg-white/10 text-slate-100 hover:bg-white/20 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
										children: [rosterMgmt?.isMyRosterLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 text-amber-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: rosterMgmt?.isMyRosterLocked ? "Roster Locked" : "Leave" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 ml-auto sm:ml-0",
										children: [
											isLeader && !isDeleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setEditTeamDraft({
														name: team.name,
														shortName: team.shortName || "",
														city: team.city || "",
														bio: team.bio || ""
													});
													setEditTeamModalOpen(true);
												},
												"aria-label": "Edit Team",
												title: "Edit Team",
												className: "h-[40px] w-[40px] inline-flex items-center justify-center rounded-xl bg-white text-[#0F172A] hover:bg-slate-100 shadow-sm transition active:scale-95 shrink-0 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-4 h-4" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setShareCardMode("squad");
													setShareCardOpen(true);
												},
												"aria-label": "Share Team",
												title: "Share Team",
												className: "h-[40px] w-[40px] inline-flex items-center justify-center rounded-xl bg-[#162238]/90 hover:bg-[#1E2E4A] border border-white/18 text-white shadow-sm transition active:scale-95 shrink-0 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" })
											}),
											hasMoreMenu && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setHeaderMenuOpen((open) => !open),
													"aria-label": "More team options",
													"aria-expanded": headerMenuOpen,
													title: "More options",
													className: "h-[40px] w-[40px] inline-flex items-center justify-center rounded-xl bg-[#162238]/90 hover:bg-[#1E2E4A] border border-white/18 text-white shadow-sm transition active:scale-95 shrink-0 cursor-pointer",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, { className: "w-4 h-4" })
												}), headerMenuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "fixed inset-0 z-30",
													onClick: () => setHeaderMenuOpen(false)
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: `absolute right-0 top-[46px] z-40 w-52 rounded-2xl border p-1.5 shadow-xl space-y-0.5 ${isDarkArena ? "bg-[#11192B] border-white/15 text-slate-100" : "bg-white border-slate-200 text-slate-800"}`,
													children: [
														isLeader && !isDeleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setHeaderMenuOpen(false);
																setRecruitingDraft({
																	recruitingOpen: Boolean(team.recruitingOpen),
																	recruitingNote: team.recruitingNote || "",
																	recruitingRolesText: (team.recruitingRoles || []).join(", ")
																});
																setRecruitmentModalOpen(true);
															},
															className: `w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold text-left transition cursor-pointer ${isDarkArena ? "hover:bg-white/10" : "hover:bg-slate-100"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: `w-4 h-4 shrink-0 ${team.recruitingOpen ? "text-emerald-500" : "text-[#FF6B00]"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: team.recruitingOpen ? "Trials Open (Edit)" : "Open Trials" })]
														}),
														canTransferCaptain && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setHeaderMenuOpen(false);
																setTransferModalOpen(true);
															},
															className: `w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold text-left transition cursor-pointer ${isDarkArena ? "hover:bg-white/10" : "hover:bg-slate-100"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-4 h-4 text-amber-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Transfer Captain" })]
														}),
														isLeader && !isDeleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setHeaderMenuOpen(false);
																if (isArchived) handleArchiveToggle();
																else setArchiveModalOpen(true);
															},
															className: `w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold text-left transition cursor-pointer ${isDarkArena ? "hover:bg-white/10" : "hover:bg-slate-100"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "w-4 h-4 text-slate-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isArchived ? "Unarchive Team" : "Archive Team" })]
														}),
														isLeader && isDeleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: mgmtActionBusy,
															onClick: () => {
																setHeaderMenuOpen(false);
																handleRestoreTeam();
															},
															className: "w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold text-left text-emerald-600 hover:bg-emerald-50 disabled:opacity-60 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mgmtActionBusy ? "Restoring..." : "Restore Team" })]
														}),
														isLeader && !isDeleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `my-1 border-t ${isDarkArena ? "border-white/10" : "border-slate-100"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																setHeaderMenuOpen(false);
																setDeleteModalOpen(true);
															},
															className: `w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold text-left text-red-600 transition cursor-pointer ${isDarkArena ? "hover:bg-red-500/15" : "hover:bg-red-50"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete Team" })]
														})] })
													]
												})] })]
											})
										]
									})
								]
							});
						})()]
					})
				]
			}),
			team.recruitingOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-900",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-4 h-4 text-emerald-700 shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open for Squad Trials" }),
							(team.recruitingRoles || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-medium text-emerald-800",
								children: ["· Needed: ", (team.recruitingRoles || []).join(", ")]
							})
						]
					}), team.recruitingNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-emerald-900/90",
						children: team.recruitingNote
					})]
				}), !isApprovedMember && rosterMgmt?.teamStatus !== "ARCHIVED" && rosterMgmt?.teamStatus !== "DELETED" && team.status !== "ARCHIVED" && team.status !== "DELETED" && rosterMgmt?.myMembership?.status !== "PENDING_REQUEST" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: isSquadFull || joinBusy,
					onClick: () => {
						setJoinMessage(`Applying for ${team.name} squad trial${team.recruitingRoles?.length ? ` (${team.recruitingRoles[0]})` : ""}.`);
						handleOpenJoinTeam();
					},
					className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSquadFull ? "Squad Full" : "Apply for Trial" })]
				})]
			}),
			(rosterMgmt?.teamStatus === "DELETED" || team.status === "DELETED") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-5 h-5 text-red-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"This team is in ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Deleted Teams" }),
						" and will be permanently removed after the 7-day recovery window."
					] })]
				}), (rosterMgmt?.myPermissions?.editTeam || rosterMgmt?.myPermissions?.transferCaptain || [
					"CAPTAIN",
					"MANAGER",
					"COACH"
				].includes(String(rosterMgmt?.myMembership?.roleInTeam || ""))) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: mgmtActionBusy,
					onClick: () => void handleRestoreTeam(),
					className: "min-h-[34px] px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60",
					children: mgmtActionBusy ? "Restoring..." : "Restore Team"
				})]
			}),
			(rosterMgmt?.teamStatus === "ARCHIVED" || team.status === "ARCHIVED") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-slate-100 border border-slate-300 rounded-xl p-4 flex items-center gap-3 text-sm text-slate-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "w-5 h-5 text-slate-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"This team is currently ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Archived" }),
					". Match & tournament records remain preserved, and it is hidden from active tournament selection."
				] })]
			}),
			rosterMgmt?.isTeamRosterLocked && (rosterMgmt.lockedTournaments?.length || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-xs sm:text-sm text-amber-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5 text-amber-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Locked tournament roster active for:",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: rosterMgmt.lockedTournaments.map((t) => t.tournamentName).join(", ") }),
					". Players on locked rosters cannot leave until the organizer unlocks or approves a replacement."
				] })]
			}),
			confirmLeaveOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleLeaveTeam,
				className: "bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-amber-950",
					children: [
						"Leave ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: team.name }),
						"? Your historical match records stay preserved, and captains/managers will be notified with your reason."
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						required: true,
						minLength: 3,
						maxLength: 300,
						value: leaveReason,
						onChange: (e) => setLeaveReason(e.target.value),
						placeholder: "Reason for leaving (required, min 3 chars)...",
						className: "flex-1 min-h-[40px] px-3 py-2 text-xs bg-white border border-amber-300 rounded-lg"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mgmtActionBusy || leaveReason.trim().length < 3,
							className: "min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-60",
							children: mgmtActionBusy ? "Leaving..." : "Confirm Leave"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setConfirmLeaveOpen(false);
								setLeaveReason("");
							},
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold",
							children: "Cancel"
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: joinModalOpen,
				onClose: () => setJoinModalOpen(false),
				title: `Request to Join ${team.name}`,
				subtitle: "Send an optional introduction note for the team captain/manager.",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmitJoinRequest,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Message to Captain (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						maxLength: 300,
						value: joinMessage,
						onChange: (e) => setJoinMessage(e.target.value),
						placeholder: "e.g. Right-arm fast bowler, playing club level...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setJoinModalOpen(false),
							className: "min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: joinBusy,
							className: "min-h-[44px] px-5 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60",
							children: joinBusy ? "Sending..." : "Send Join Request"
						})]
					})]
				})
			}),
			rosterMgmt?.isCaptainOrManager && rosterMgmt.pendingRequests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: `rounded-2xl border overflow-hidden ${isDarkArena ? "border-[#FF6B00]/40 bg-[#1A1A26]" : "border-[#FF6B00]/30 bg-orange-50/40"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `px-4 py-3 flex items-center justify-between gap-2 border-b ${isDarkArena ? "border-white/10" : "border-[#FF6B00]/15"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-[#FF6B00] animate-pulse shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: `font-display text-sm sm:text-[15px] font-extrabold truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
								children: [
									"Pending Join Requests (",
									rosterMgmt.pendingRequests.length,
									")"
								]
							})]
						}), rosterMgmt.pendingRequests.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowAllPending((v) => !v),
							className: "text-xs font-bold text-[#FF6B00] inline-flex items-center gap-0.5 shrink-0 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAllPending ? "Show Less" : "View All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5" })]
						})]
					}),
					isSquadFull && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-2 bg-red-50 text-[11px] font-semibold text-red-700 border-b border-red-100",
						children: [
							"Squad full (",
							currentSquadCount,
							"/",
							maxSquadSize,
							") — remove a member to approve more"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-[#FF6B00]/12"}`,
						children: (showAllPending ? rosterMgmt.pendingRequests : rosterMgmt.pendingRequests.slice(0, 3)).map((req, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-10 h-10 rounded-full overflow-hidden shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
										name: req.name,
										logoUrl: req.avatarUrl,
										size: "sm",
										fallbackClassName: idx % 2 === 1 ? "bg-[#0B172F] text-white" : "bg-[#FF6B00] text-white"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[13px] font-bold truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
											children: req.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500 truncate",
											children: [req.username ? `@${req.username}` : "Requested to join", req.joinedAt ? ` · ${formatRelativeAgo(req.joinedAt)}` : ""]
										}),
										req.requestMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500 mt-0.5 line-clamp-1 italic",
											children: [
												"“",
												req.requestMessage,
												"”"
											]
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 shrink-0 pl-[52px] sm:pl-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: isSquadFull,
									onClick: () => handleMembershipAction(req.id, "APPROVE"),
									className: "min-h-[34px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 hover:bg-emerald-100 text-[11.5px] font-bold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Approve" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => handleMembershipAction(req.id, "REJECT"),
									className: "min-h-[34px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 hover:bg-rose-100 text-[11.5px] font-bold cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reject" })]
								})]
							})]
						}, req.id))
					})
				]
			}),
			(() => {
				const linkedStreamSet = new Set(streams.map((s) => String(s.id)));
				const unlinkedFixturesCount = fixtures.filter((fx) => {
					const lid = typeof fx.liveStreamId === "object" && fx.liveStreamId ? String(fx.liveStreamId._id || fx.liveStreamId.id || "") : fx.liveStreamId ? String(fx.liveStreamId) : "";
					return !lid || !linkedStreamSet.has(lid);
				}).length;
				const matchesTabCount = streams.length + unlinkedFixturesCount;
				const tabs = [
					{
						key: "squad",
						label: "Squad",
						count: players.length
					},
					{
						key: "lineup",
						label: "Lineup"
					},
					{
						key: "matches",
						label: "Matches",
						count: matchesTabCount
					}
				];
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "tablist",
					"aria-label": "Team sections",
					className: `grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border ${isDarkArena ? "bg-[#0F172A] border-white/10" : "bg-slate-100/90 border-slate-200/80"}`,
					children: tabs.map((tab) => {
						const active = activeTab === tab.key;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							role: "tab",
							"aria-selected": active,
							onClick: () => setActiveTab(tab.key),
							className: `min-h-[42px] px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-extrabold transition cursor-pointer ${active ? "bg-[#FF6B00] text-white shadow-[0_6px_16px_rgba(255,107,0,0.28)]" : isDarkArena ? "text-slate-300 hover:bg-white/6 hover:text-white" : "text-slate-600 hover:bg-white/80 hover:text-[#0B172F]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label }), typeof tab.count === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none ${active ? "bg-white/22 text-white" : isDarkArena ? "bg-white/10 text-slate-300" : "bg-slate-200/80 text-slate-600"}`,
								children: tab.count
							})]
						}, tab.key);
					})
				});
			})(),
			rosterMgmt?.isCaptainOrManager && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: inviteModalOpen,
				onClose: () => setInviteModalOpen(false),
				title: `Invite Players · ${team.name}`,
				subtitle: "Share an invite link, generate a QR code, or invite registered players directly.",
				maxWidthClass: "max-w-xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: creatingLink,
								onClick: () => handleGenerateInviteLink(false),
								className: "min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] text-white text-xs sm:text-[13px] font-bold shadow-[0_6px_16px_rgba(255,107,0,0.28)] disabled:opacity-60 transition active:scale-95 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: creatingLink ? "Generating..." : "Create Invite Link" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: creatingLink,
								onClick: () => handleGenerateInviteLink(true),
								className: "min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B172F] text-xs sm:text-[13px] font-bold disabled:opacity-60 transition active:scale-95 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Generate QR Code" })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs text-slate-600 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: requireApproval,
								onChange: (e) => setRequireApproval(e.target.checked),
								className: "rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Require captain approval before player joins via link/QR" })]
						}),
						rosterMgmt.activeInvites.filter((i) => i.inviteType === "LINK_OR_QR").length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2 pt-1",
							children: rosterMgmt.activeInvites.filter((i) => i.inviteType === "LINK_OR_QR").slice(0, 4).map((inv) => {
								const fullUrl = buildAbsoluteInviteUrl(inv.inviteUrl, false);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-[11px] truncate text-slate-700",
											children: fullUrl
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500 mt-0.5",
											children: [
												inv.requiresCaptainApproval ? "Requires Approval" : "Instant Join",
												" ·",
												" ",
												inv.usesCount || 0,
												" use",
												(inv.usesCount || 0) === 1 ? "" : "s"
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleCopyInviteUrl(inv.id, fullUrl),
												className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedId === inv.id ? "Copied" : "Copy" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleShareInviteUrl(fullUrl),
												className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer",
												title: "Share Invite Link",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleShowQr(inv),
												className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-100 cursor-pointer",
												title: "Show QR Code",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "QR" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleRevokeInvite(inv.id),
												className: "min-h-[34px] inline-flex items-center px-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer",
												title: "Revoke Invite",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
											})
										]
									})]
								}, inv.id);
							})
						}),
						qrInvite && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: qrInvite.dataUrl,
								alt: `Invite QR code for ${team.name}`,
								className: "w-36 h-36 rounded-xl bg-white p-2 border border-slate-200 shrink-0"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5 text-center sm:text-left min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
										className: "font-display text-sm font-bold text-slate-900",
										children: ["Scan to Join ", team.name]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 mt-0.5",
										children: "Players open the team preview and choose Join or Decline."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-[11px] text-slate-500 truncate mt-1",
										children: qrInvite.fullUrl
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-center sm:justify-start gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: handleDownloadQr,
											className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download QR" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: handleShareQr,
											className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#FF6B00] text-white text-xs font-semibold cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Share QR" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setQrInvite(null),
											className: "min-h-[36px] px-3 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-200/70 cursor-pointer",
											children: "Close"
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-slate-200 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold text-slate-800",
										children: "Invite by @username, Name, or Player ID"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: inviteRole,
										onChange: (e) => setInviteRole(e.target.value),
										"aria-label": "Role for invite",
										className: "min-h-[32px] px-2 text-[11px] border border-slate-300 rounded-lg font-semibold bg-slate-50 text-slate-700",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "PLAYER",
												children: "Invite as Player"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "COACH",
												children: "Invite as Coach"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MANAGER",
												children: "Invite as Manager"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "VICE_CAPTAIN",
												children: "Invite as Vice Captain"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "OTHER_MANAGEMENT",
												children: "Invite as Other Management"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "CAPTAIN",
												children: "Invite as Captain"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: candidateQuery,
										onChange: (e) => setCandidateQuery(e.target.value),
										placeholder: "Search @username, player name, or MLP-...",
										className: "w-full min-h-[42px] pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-200 bg-slate-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/35"
									})]
								}),
								searchingCandidates ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: "Searching registered players..."
								}) : candidates.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-56 overflow-y-auto",
									children: candidates.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 flex items-center justify-between gap-3 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2.5 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												name: c.name,
												logoUrl: c.avatarUrl,
												size: "sm"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-1 flex-wrap",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold truncate text-slate-900",
															children: c.name
														}),
														c.isVerifiedPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3.5 h-3.5 text-emerald-500 shrink-0" }),
														c.hasPlayerId === false && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-2.5 h-2.5" }), "No Player ID"]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[11px] text-slate-500 truncate",
													children: [c.username ? `@${c.username}` : "No username", c.uniquePlayerId ? ` · ${c.uniquePlayerId}` : ""]
												})]
											})]
										}), c.isBlocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-1 rounded bg-red-100 text-red-800 font-semibold shrink-0",
											children: "Blocked"
										}) : c.membershipStatus === "APPROVED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-semibold shrink-0",
											children: "In Squad"
										}) : c.membershipStatus === "INVITED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-1 rounded bg-amber-100 text-amber-800 font-semibold shrink-0",
											children: "Invited"
										}) : c.membershipStatus === "PENDING_REQUEST" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-semibold shrink-0",
											children: "Pending"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: inviteBusyId === c.userId || isSquadFull,
											onClick: () => handleInviteCandidate(c),
											className: "min-h-[34px] px-3 rounded-lg bg-[#FF6B00] text-white font-bold hover:bg-[#EA580C] shrink-0 disabled:opacity-60 cursor-pointer",
											children: inviteBusyId === c.userId ? "Sending..." : isSquadFull ? "Full" : "Invite"
										})]
									}, c.userId))
								}) : candidateQuery.trim() ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: "No matching players found."
								}) : null
							]
						}),
						rosterMgmt.activeInvites.filter((i) => i.inviteType === "DIRECT_USER").length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-2 border-t border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "text-xs font-bold uppercase tracking-wide text-slate-600",
								children: [
									"Pending Direct Invitations (",
									rosterMgmt.activeInvites.filter((i) => i.inviteType === "DIRECT_USER").length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: rosterMgmt.activeInvites.filter((i) => i.inviteType === "DIRECT_USER").map((inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold truncate text-slate-900",
											children: inv.targetUser?.name || "Invited Player"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500",
											children: [inv.targetUser?.username ? `@${inv.targetUser.username} · ` : "", inv.expiresAt ? `Expires ${new Date(inv.expiresAt).toLocaleDateString()}` : "7-day expiry"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: resendBusyId === inv.id,
											onClick: () => handleResendInvite(inv.id),
											className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 disabled:opacity-60 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: resendBusyId === inv.id ? "Sending..." : "Resend" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleRevokeInvite(inv.id),
											className: "min-h-[32px] px-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer",
											title: "Revoke Invite",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})]
									})]
								}, inv.id))
							})]
						})
					]
				})
			}),
			activeTab === "squad" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [
					(canManageSquad || rosterMgmt?.isCaptainOrManager) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2.5",
						children: [canManageSquad && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: isSquadFull,
							onClick: openAddSquadPlayerModal,
							className: `min-h-[46px] inline-flex items-center justify-center gap-2 px-4 rounded-2xl bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-extrabold shadow-[0_6px_18px_rgba(255,107,0,0.28)] transition active:scale-[0.98] cursor-pointer ${!rosterMgmt?.isCaptainOrManager ? "col-span-2" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4.5 h-4.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSquadFull ? "Squad Full" : "Add Player" })]
						}), rosterMgmt?.isCaptainOrManager && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setInviteModalOpen(true),
							className: `min-h-[46px] inline-flex items-center justify-center gap-2 px-4 rounded-2xl text-sm font-extrabold border transition active:scale-[0.98] cursor-pointer ${isDarkArena ? "bg-[#17233B] border-white/15 text-white hover:bg-[#1E2E4D]" : "bg-[#0B172F] border-[#0B172F] text-white hover:bg-[#15264A] shadow-[0_6px_18px_rgba(11,23,47,0.18)]"} ${!canManageSquad ? "col-span-2" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-4.5 h-4.5 text-[#FF9124]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Invite / QR" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: `rounded-3xl border p-4 sm:p-5 space-y-4 ${surfaceCardClass}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-5 h-5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: `font-display text-lg sm:text-xl font-extrabold truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
										children: [
											"Squad Roster (",
											players.length,
											")"
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500 mt-0.5 tabular-nums",
									children: [
										currentSquadCount,
										"/",
										maxSquadSize,
										" filled · ",
										isSquadFull ? "Full" : `${slotsAvailable} open`
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [shareSquadPlayers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setShareCardMode("squad");
										setShareCardOpen(true);
									},
									"aria-label": "Share squad card",
									title: "Share squad card",
									className: `min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${isDarkArena ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden sm:inline",
										children: "Share"
									})]
								}), players.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "group",
									"aria-label": "Roster layout",
									className: `inline-flex items-center p-0.5 rounded-xl border ${isDarkArena ? "bg-white/5 border-white/10" : "bg-slate-100 border-slate-200/80"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setRosterViewMode("cards"),
										"aria-pressed": rosterViewMode === "cards",
										className: `min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${rosterViewMode === "cards" ? isDarkArena ? "bg-[#FF6B00] text-white" : "bg-white text-[#0B172F] shadow-xs" : isDarkArena ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-[#0B172F]"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cards" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setRosterViewMode("list"),
										"aria-pressed": rosterViewMode === "list",
										className: `min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${rosterViewMode === "list" ? isDarkArena ? "bg-[#FF6B00] text-white" : "bg-white text-[#0B172F] shadow-xs" : isDarkArena ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-[#0B172F]"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(List, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "List" })]
									})]
								})]
							})]
						}), players.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-7 rounded-2xl border border-dashed text-center space-y-3 ${isDarkArena ? "border-white/15 bg-white/5" : "border-slate-300 bg-slate-50/70"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `w-11 h-11 rounded-2xl border flex items-center justify-center mx-auto ${isDarkArena ? "bg-white/10 border-white/15 text-slate-300" : "bg-white border-slate-200 text-slate-400"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-5 h-5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-sm font-bold ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
										children: "No squad players yet"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 max-w-sm mx-auto",
										children: "Tap Add Player above to add teammates with jersey number, position & photo, or build your Starting Lineup."
									})]
								}),
								canManageSquad && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: openAddSquadPlayerModal,
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add First Player" })]
								})
							]
						}) : rosterViewMode === "cards" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3",
							children: players.map((p, idx) => {
								const badge = lineupBadgeByPlayerId.get(p.id) || lineupBadgeByName.get(p.name.trim().toLowerCase());
								const isCapt = Boolean(badge?.isCaptain) || Boolean(captainDisplayName) && p.name.trim().toLowerCase() === captainDisplayName.trim().toLowerCase();
								const jerseyLabel = p.jerseyNumber !== null && p.jerseyNumber !== void 0 ? `#${p.jerseyNumber}` : `#${idx + 1}`;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `group relative rounded-2xl p-2 pb-3 flex flex-col items-center text-center transition ${isCapt ? isDarkArena ? "border-2 border-[#FF6B00] bg-orange-500/10" : "border-2 border-[#FF6B00] bg-orange-50/40 shadow-[0_4px_14px_rgba(255,107,0,0.12)]" : isDarkArena ? "border border-white/10 bg-white/5 hover:border-white/25" : "border border-slate-200/80 bg-white hover:border-[#FF6B00]/40"}`,
									children: [canManageSquad && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.preventDefault();
											e.stopPropagation();
											openEditSquadPlayerModal(p);
										},
										"aria-label": `Edit ${p.name}`,
										title: `Edit ${p.name}`,
										className: `absolute top-1.5 left-1.5 z-20 w-8 h-8 rounded-full inline-flex items-center justify-center border shadow-xs transition active:scale-95 cursor-pointer ${isDarkArena ? "bg-[#0B1220]/90 border-white/20 text-slate-100 hover:bg-[#FF6B00] hover:border-[#FF6B00] hover:text-white" : "bg-white/95 border-slate-200 text-slate-700 hover:bg-[#FF6B00] hover:border-[#FF6B00] hover:text-white"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/players/${p.id}`,
										className: "w-full flex flex-col items-center text-center",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative w-full aspect-square mb-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-full h-full rounded-xl overflow-hidden bg-slate-100",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
															name: p.name,
															logoUrl: p.avatarUrl,
															size: "lg",
															variant: "player",
															className: "w-full h-full rounded-xl border-0",
															fallbackClassName: idx % 2 === 1 ? "bg-[#0B172F] text-white font-display text-2xl" : "bg-[#FF6B00] text-white font-display text-2xl"
														})
													}),
													isCapt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FF6B00] border-2 border-white text-white flex items-center justify-center shadow-sm",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-3 h-3 fill-white" })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[10px] font-extrabold whitespace-nowrap shadow-xs",
														children: "Captain"
													})] }),
													badge?.isKeeper && !isCapt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-extrabold whitespace-nowrap",
														children: "Keeper"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `text-[13px] font-extrabold leading-tight truncate w-full px-1 group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
												children: p.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-semibold text-slate-500 mt-0.5 truncate w-full px-1 tabular-nums",
												children: [jerseyLabel, p.position || p.role].filter(Boolean).join(" · ")
											})
										]
									})]
								}, p.id);
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `rounded-2xl border divide-y overflow-hidden ${isDarkArena ? "border-white/10 divide-white/10 bg-[#0C1425]" : "border-slate-200 divide-slate-100 bg-white"}`,
							children: players.map((p, idx) => {
								const badge = lineupBadgeByPlayerId.get(p.id) || lineupBadgeByName.get(p.name.trim().toLowerCase());
								const isCapt = Boolean(badge?.isCaptain) || Boolean(captainDisplayName) && p.name.trim().toLowerCase() === captainDisplayName.trim().toLowerCase();
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-3.5 py-3 flex items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/players/${p.id}`,
										className: "flex items-center gap-3 min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-11 h-11 rounded-xl overflow-hidden",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: p.name,
													logoUrl: p.avatarUrl,
													variant: "player",
													className: "w-full h-full rounded-xl border-0",
													fallbackClassName: idx % 2 === 1 ? "bg-[#0B172F] text-white font-display" : "bg-[#FF6B00] text-white font-display"
												})
											}), p.jerseyNumber !== null && p.jerseyNumber !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "absolute -bottom-1 -right-1.5 px-1.5 py-0.2 rounded-full bg-[#0B172F] text-orange-300 border border-white text-[9px] font-mono font-bold tabular-nums leading-tight",
												children: ["#", p.jerseyNumber]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 min-w-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: `font-bold text-sm truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
														children: p.name
													}),
													p.isVerified && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" }),
													isCapt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-1.5 py-0.2 rounded bg-[#FF6B00] text-white text-[9px] font-black shrink-0",
														children: "C"
													}),
													badge?.isKeeper && !isCapt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-1.5 py-0.2 rounded bg-sky-600 text-white text-[9px] font-black shrink-0",
														children: "WK"
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500 truncate mt-0.5",
												children: [p.position || p.role, p.jerseyNumber !== null && p.jerseyNumber !== void 0 ? `Jersey #${p.jerseyNumber}` : ""].filter(Boolean).join(" · ") || p.sportType
											})]
										})]
									}), canManageSquad && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openEditSquadPlayerModal(p),
										"aria-label": `Edit ${p.name}`,
										title: "Edit player",
										className: `min-h-[34px] px-2.5 rounded-xl border inline-flex items-center gap-1 text-xs font-bold shrink-0 transition cursor-pointer ${isDarkArena ? "border-white/15 bg-white/5 text-slate-200 hover:bg-[#FF6B00] hover:border-[#FF6B00] hover:text-white" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-[#FF6B00] hover:border-[#FF6B00] hover:text-white"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
									})]
								}, p.id);
							})
						})]
					}),
					connectedMembers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						id: "connected-squad-section",
						className: `rounded-3xl border overflow-hidden ${surfaceCardClass}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `px-4 sm:px-5 py-4 flex flex-wrap items-start sm:items-center justify-between gap-2.5 border-b ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: `font-display text-lg font-extrabold leading-tight ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
										children: [
											"App Members (",
											connectedMembers.length,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 mt-0.5 leading-snug",
										children: "Joined teammates with linked MaidanLive accounts"
									})]
								}), rosterMgmt?.isCaptainOrManager && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setShowBlocksPanel((prev) => !prev),
									className: `min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-bold shrink-0 transition cursor-pointer ${showBlocksPanel ? "bg-[#0B172F] text-white border-[#0B172F]" : isDarkArena ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Blocked (",
										rosterMgmt.blockedCount ?? blockedUsers.length,
										")"
									] })
								})]
							}),
							showBlocksPanel && rosterMgmt?.isCaptainOrManager && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `px-4 sm:px-5 py-3.5 border-b space-y-2.5 ${isDarkArena ? "bg-amber-500/5 border-white/10" : "bg-amber-50/50 border-slate-100"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-xs font-extrabold uppercase tracking-wider ${isDarkArena ? "text-amber-300" : "text-amber-800"}`,
										children: "Blocked Users"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShowBlocksPanel(false),
										className: "text-[11px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer",
										children: "Close"
									})]
								}), blockedUsers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: "No blocked users on this team."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2",
									children: blockedUsers.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `rounded-xl border px-3 py-2.5 flex items-center justify-between gap-3 ${isDarkArena ? "bg-[#0C1425] border-white/10" : "bg-white border-amber-200/70"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: `text-xs font-bold truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
												children: [b.user?.name || "User", b.user?.username ? ` · @${b.user.username}` : ""]
											}), b.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 truncate mt-0.5",
												children: b.reason
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: mgmtActionBusy,
											onClick: () => void handleUnblockUser(b.blockedUserId),
											className: `min-h-[32px] px-3 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-50 ${isDarkArena ? "border-white/15 text-slate-200 hover:bg-white/10" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"}`,
											children: "Unblock"
										})]
									}, b.id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
								children: connectedMembers.map((m, idx) => {
									const isCaptRow = m.roleInTeam === "CAPTAIN";
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: m.username ? `/u/${m.username}` : `/users/${m.userId}`,
											className: "flex items-center gap-3 min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative shrink-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `w-10 h-10 rounded-full overflow-hidden ring-2 ${isCaptRow ? "ring-[#FF6B00]" : "ring-transparent"}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
														name: m.name,
														logoUrl: m.avatarUrl,
														size: "sm",
														variant: "player",
														className: "w-full h-full rounded-full border-0",
														fallbackClassName: idx % 2 === 1 ? "bg-[#0B172F] text-white font-display" : "bg-[#FF6B00] text-white font-display"
													})
												}), isCaptRow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FF6B00] border-2 border-white text-white flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, { className: "w-2.5 h-2.5 fill-white" })
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-1.5 min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: `text-[14px] font-bold leading-snug break-words ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
														children: m.name
													}), m.isVerifiedPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-4 h-4 text-emerald-500 shrink-0" })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[11.5px] font-semibold text-slate-500 uppercase tracking-wide mt-0.5",
													children: [m.roleInTeam.replace(/_/g, " "), m.username ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "normal-case font-medium",
														children: [" · @", m.username]
													}) : null]
												})]
											})]
										}), rosterMgmt?.isCaptainOrManager && !m.isCreator && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pl-[52px] sm:pl-0 shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": `Role for ${m.name}`,
												disabled: roleBusyId === m.id,
												value: m.roleInTeam,
												onChange: (e) => handleRoleChange(m.id, e.target.value),
												className: `min-h-[36px] flex-1 sm:flex-none min-w-[126px] px-2.5 text-xs border rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${isDarkArena ? "bg-white/10 border-white/15 text-white" : "bg-slate-50 border-slate-200 text-slate-800"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "PLAYER",
														children: "Player"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "COACH",
														children: "Coach"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "MANAGER",
														children: "Manager"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "VICE_CAPTAIN",
														children: "Vice Capt"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "OTHER_MANAGEMENT",
														children: "Other Mgmt"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "CAPTAIN",
														children: "Captain"
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 shrink-0",
												children: [(rosterMgmt.myPermissions?.transferCaptain || rosterMgmt.myPermissions?.editTeam) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setPermModalTarget(m);
														setPermDraft(m.permissions || {
															editTeam: false,
															invitePlayers: false,
															removePlayers: false,
															transferCaptain: false,
															lockRoster: false
														});
													},
													className: `w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition cursor-pointer ${isDarkArena ? "border-white/15 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10" : "border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50"}`,
													title: "Member permissions",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-3.5 h-3.5" })
												}), rosterMgmt.myPermissions?.removePlayers && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setBlockModalTarget(m);
														setBlockReason("");
													},
													className: `w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition cursor-pointer ${isDarkArena ? "border-white/15 bg-white/5 text-slate-300 hover:text-amber-300 hover:bg-amber-500/15" : "border-slate-200 bg-white text-slate-500 hover:text-amber-700 hover:bg-amber-50 hover:border-amber-200"}`,
													title: "Block user from team",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3.5 h-3.5" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setRemoveModalTarget(m);
														setRemoveReason("");
													},
													className: `w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition cursor-pointer ${isDarkArena ? "border-white/15 bg-white/5 text-slate-300 hover:text-red-300 hover:bg-red-500/15" : "border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200"}`,
													title: "Remove from squad",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
												})] })]
											})]
										})]
									}, m.id);
								})
							})
						]
					})
				]
			}),
			activeTab === "lineup" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamLineupBoard, {
				teamId: team.id,
				teamName: team.name,
				sportType: team.sportType,
				startingLineup: team.startingLineup,
				rosterOptions: (() => {
					const seen = /* @__PURE__ */ new Set();
					const list = [];
					for (const p of players) {
						const key = p.name.trim().toLowerCase();
						if (!key || seen.has(key)) continue;
						seen.add(key);
						list.push({
							id: `player_${p.id}`,
							playerId: p.id,
							name: p.name,
							jerseyNumber: p.jerseyNumber,
							roleLabel: p.position || p.role,
							avatarUrl: p.avatarUrl || ""
						});
					}
					for (const m of connectedMembers) {
						const key = m.name.trim().toLowerCase();
						if (!key || seen.has(key)) continue;
						seen.add(key);
						list.push({
							id: `member_${m.id}`,
							membershipId: m.id,
							name: m.name,
							roleLabel: m.roleInTeam.replace(/_/g, " "),
							avatarUrl: m.avatarUrl || ""
						});
					}
					return list;
				})(),
				canEdit: Boolean(rosterMgmt?.isCaptainOrManager || rosterMgmt?.myPermissions?.editTeam || rosterMgmt?.myPermissions?.transferCaptain),
				onShareLineupCard: () => {
					setShareCardMode("lineup");
					setShareCardOpen(true);
				},
				onSaved: (res) => {
					setTeam((prev) => prev ? {
						...prev,
						startingLineup: res.startingLineup,
						hasStartingLineup: true
					} : prev);
					if (Array.isArray(res.players)) setPlayers(res.players);
					if (res.squadLimits) setRosterMgmt((prev) => prev ? {
						...prev,
						squadLimits: res.squadLimits
					} : prev);
					const added = res.syncedPlayersCount?.created || 0;
					setNotice(added > 0 ? `Starting lineup saved & ${added} player${added === 1 ? "" : "s"} auto-added to Squad!` : "Starting lineup saved & synced with Squad.");
					queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(team.id, scope) });
					queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
					queryClient.invalidateQueries({ queryKey: ["teams", "list"] });
				}
			}),
			activeTab === "matches" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [
					record.played > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
						children: [
							{
								label: "Confirmed Matches",
								val: record.played
							},
							{
								label: "Won",
								val: record.won
							},
							{
								label: "Lost",
								val: record.lost
							},
							{
								label: "Draw / Tie",
								val: record.drawn
							}
						].map((stat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-2xl border p-4 text-center ${surfaceCardClass}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: stat.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `font-mono text-2xl font-black mt-1 tabular-nums ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
								children: stat.val
							})]
						}, stat.label))
					}),
					(() => {
						const seenStreamIds = /* @__PURE__ */ new Set();
						const combinedMatches = [];
						for (const s of streams) {
							seenStreamIds.add(String(s.id));
							const dtRaw = s.startedAt || s.matchDate || "";
							const dtLabel = dtRaw ? new Date(dtRaw).toLocaleString(void 0, {
								month: "short",
								day: "numeric",
								hour: "numeric",
								minute: "2-digit"
							}) : "Match Broadcast";
							combinedMatches.push({
								key: `stream_${s.id}`,
								sport: (s.gameName || team.sportType || "Match").trim(),
								teamAName: s.teamAName || team.name,
								teamALogo: s.teamALogo,
								teamBName: s.teamBName || "Opponent",
								teamBLogo: s.teamBLogo,
								dateLabel: dtLabel,
								locationLabel: s.location || team.city || "Venue TBD",
								isLive: s.status === "LIVE",
								streamId: s.id,
								statusLabel: s.status === "LIVE" ? "Live" : "Watch"
							});
						}
						for (const fx of fixtures) {
							const linkedStreamId = typeof fx.liveStreamId === "object" && fx.liveStreamId ? String(fx.liveStreamId._id || fx.liveStreamId.id || "") : fx.liveStreamId ? String(fx.liveStreamId) : "";
							if (linkedStreamId && seenStreamIds.has(linkedStreamId)) continue;
							const dtLabel = fx.scheduledAt ? new Date(fx.scheduledAt).toLocaleString(void 0, {
								month: "short",
								day: "numeric",
								hour: "numeric",
								minute: "2-digit"
							}) : fx.roundName || `Round ${fx.roundNumber}`;
							combinedMatches.push({
								key: `fixture_${fx.id}`,
								sport: (team.sportType || "Match").trim(),
								teamAName: fx.teamAName || "TBD",
								teamALogo: fx.teamALogo,
								teamBName: fx.teamBName || "TBD",
								teamBLogo: fx.teamBLogo,
								dateLabel: dtLabel,
								locationLabel: fx.location || team.city || "Venue TBD",
								isLive: fx.status === "LIVE",
								streamId: linkedStreamId || void 0,
								statusLabel: fx.status === "LIVE" ? "Live" : linkedStreamId ? "Watch" : fx.status || "Scheduled"
							});
						}
						const visibleMatches = showAllMatches ? combinedMatches : combinedMatches.slice(0, 3);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: `rounded-3xl border overflow-hidden ${isDarkArena ? "bg-[#111726] border-white/10 text-white" : "bg-white border-slate-200/80 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.06)]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-[#0B172F] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2.5 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-5 h-5 text-[#FFB020] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "font-display text-base sm:text-lg font-extrabold text-white truncate",
										children: [
											"Matches & Broadcasts (",
											combinedMatches.length,
											")"
										]
									})]
								}), combinedMatches.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowAllMatches((prev) => !prev),
									className: "inline-flex items-center gap-0.5 text-xs font-extrabold text-white hover:text-[#FF9124] shrink-0 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAllMatches ? "Show Less" : "View All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: `w-4 h-4 text-[#FF9124] transition-transform ${showAllMatches ? "rotate-90" : ""}` })]
								})]
							}), combinedMatches.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-6 text-center text-xs sm:text-sm text-slate-500",
								children: "No live, upcoming, or archived matches linked to this team yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
								children: visibleMatches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-4 sm:px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 min-w-0 flex-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#0B172F] border border-white/10 text-white flex flex-col items-center justify-center shrink-0 gap-1 px-1 text-center",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4.5 h-4.5 text-white/95" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[9.5px] font-extrabold leading-none truncate max-w-full capitalize",
													children: m.sport.toLowerCase().slice(0, 9)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `hidden sm:block w-px h-10 shrink-0 ${isDarkArena ? "bg-white/10" : "bg-slate-200"}` }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 flex-1 space-y-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center flex-wrap gap-1.5 min-w-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-1.5 min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-6 h-6 rounded-full overflow-hidden shrink-0",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
																	name: m.teamAName,
																	logoUrl: m.teamALogo,
																	size: "xs",
																	className: "w-full h-full rounded-full border border-slate-200/70",
																	fallbackClassName: "bg-[#0B172F] text-white text-[9px] font-bold"
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `text-xs sm:text-[13px] font-extrabold truncate max-w-[115px] sm:max-w-[150px] ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
																children: m.teamAName
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "px-1.5 py-0.5 rounded-md bg-[#FF6B00] text-white text-[9.5px] font-black leading-none shrink-0",
															children: "VS"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-1.5 min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "w-6 h-6 rounded-full overflow-hidden shrink-0",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
																	name: m.teamBName,
																	logoUrl: m.teamBLogo,
																	size: "xs",
																	className: "w-full h-full rounded-full border border-slate-200/70",
																	fallbackClassName: "bg-[#FF6B00] text-white text-[9px] font-bold"
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `text-xs sm:text-[13px] font-extrabold truncate max-w-[115px] sm:max-w-[150px] ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
																children: m.teamBName
															})]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: m.dateLabel })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 truncate",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "truncate max-w-[160px]",
															children: m.locationLabel
														})]
													})]
												})]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "shrink-0 ml-auto",
										children: m.streamId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/live/${m.streamId}`,
											className: m.isLive ? "min-h-[36px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-extrabold shadow-xs transition active:scale-95" : `min-h-[36px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border text-xs font-extrabold transition active:scale-95 ${isDarkArena ? "border-white/20 bg-white/5 text-white hover:bg-white/10" : "border-slate-300 bg-white text-[#0B172F] hover:border-[#FF6B00]"}`,
											children: [m.isLive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: m.isLive ? "Live" : "Watch" })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-flex items-center px-3 py-1.5 rounded-xl text-[11px] font-bold border ${isDarkArena ? "border-white/15 bg-white/5 text-slate-300" : "border-slate-200 bg-slate-50 text-slate-600"}`,
											children: m.statusLabel
										})
									})]
								}, m.key))
							})]
						});
					})(),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "relative rounded-3xl overflow-hidden h-[132px] sm:h-[164px] bg-[#0B172F] shadow-[0_10px_28px_rgba(11,23,47,0.18)]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: team_squad_banner_1798087397764_default,
								alt: "",
								className: "w-full h-full object-cover object-right select-none pointer-events-none"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-r from-[#070E1F] via-[#0B172F]/90 via-52% to-transparent" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative z-10 h-full flex flex-col justify-center px-5 sm:px-8 max-w-[75%]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-display italic font-black uppercase text-xl sm:text-3xl leading-[1.06] tracking-tight text-white",
										children: "STAY CONNECTED"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-display italic font-black uppercase text-xl sm:text-3xl leading-[1.06] tracking-tight text-[#FF9124]",
										children: "WITH YOUR SQUAD"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 text-xs sm:text-sm italic font-medium text-slate-200/90",
										children: "Play · Share · Support"
									})
								]
							})
						]
					})
				]
			}),
			(activityItems.length > 0 || rosterMgmt?.isCaptainOrManager) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: `rounded-[24px] border overflow-hidden ${surfaceCardClass}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 border-b ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/20 text-[#FF6B00] flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-4.5 h-4.5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: `font-display text-base sm:text-lg font-extrabold truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
							children: "Team Activity Log"
						})]
					}), activityItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums shrink-0 ${isDarkArena ? "bg-white/10 text-slate-300" : "bg-slate-100 text-slate-600"}`,
						children: activityItems.length
					})]
				}), activityItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-5 text-xs text-slate-500",
					children: "No recorded team activity yet. Invites, approvals, and lineup updates will appear here."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `max-h-[320px] sm:max-h-[360px] overflow-y-auto overscroll-auto divide-y ${isDarkArena ? "divide-white/8" : "divide-slate-100"}`,
					children: activityItems.map((act) => {
						const actionLower = act.actionType.toLowerCase();
						const isJoin = actionLower.includes("join") || actionLower.includes("approve") || actionLower.includes("add");
						const isLeave = actionLower.includes("leave") || actionLower.includes("remove") || actionLower.includes("reject") || actionLower.includes("block");
						const isCapacity = actionLower.includes("capacity") || actionLower.includes("squad") || actionLower.includes("update");
						const isLineup = actionLower.includes("lineup") || actionLower.includes("schedule") || actionLower.includes("edit");
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-4 sm:px-5 py-3 flex items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "relative shrink-0",
									children: isCapacity ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 rounded-full bg-orange-50 text-[#FF6B00] border border-orange-100 flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4.5 h-4.5" })
									}) : isLineup ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 rounded-full bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-4.5 h-4.5" })
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-10 h-10 rounded-full overflow-hidden",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
											name: act.actorName || "Team",
											size: "sm",
											fallbackClassName: isLeave ? "bg-[#0B172F] text-white" : "bg-[#FF6B00] text-white"
										})
									}), (isJoin || isLeave) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full border-2 border-white flex items-center justify-center text-white ${isJoin ? "bg-emerald-500" : "bg-[#FF6B00]"}`,
										children: isJoin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-2.5 h-2.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-2.5 h-2.5" })
									})] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `text-xs sm:text-[13px] font-bold truncate ${isDarkArena ? "text-white" : "text-[#0B172F]"}`,
										children: [act.actorName, act.targetName ? ` · ${act.targetName}` : ""]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500 truncate",
										children: [act.actionType.replace(/_/g, " ").toLowerCase(), act.reason ? ` — ${act.reason}` : ""]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1 shrink-0 text-[11px] font-medium text-slate-400 tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatRelativeAgo(act.createdAt) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5 text-slate-300" })]
							})]
						}, act.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(removeModalTarget),
				onClose: () => setRemoveModalTarget(null),
				title: `Remove ${removeModalTarget?.name || "Member"}`,
				subtitle: "Provide a clear reason. The player will receive a notification and their past match stats stay preserved.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (removeModalTarget && removeReason.trim().length >= 3) handleMembershipAction(removeModalTarget.id, "REMOVE", removeReason.trim());
					},
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Removal Reason *"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						required: true,
						minLength: 3,
						maxLength: 300,
						rows: 3,
						value: removeReason,
						onChange: (e) => setRemoveReason(e.target.value),
						placeholder: "e.g. Unavailable for the upcoming league stage...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setRemoveModalTarget(null),
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mgmtActionBusy || removeReason.trim().length < 3,
							className: "min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-60",
							children: mgmtActionBusy ? "Removing..." : "Remove Player"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(blockModalTarget),
				onClose: () => setBlockModalTarget(null),
				title: `Block ${blockModalTarget?.name || "User"}`,
				subtitle: "Blocked users are removed from the squad and cannot rejoin or request to join until unblocked.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleBlockMemberSubmit,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Block Reason *"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						required: true,
						minLength: 3,
						maxLength: 300,
						rows: 3,
						value: blockReason,
						onChange: (e) => setBlockReason(e.target.value),
						placeholder: "Reason for blocking from team...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setBlockModalTarget(null),
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mgmtActionBusy || blockReason.trim().length < 3,
							className: "min-h-[40px] px-4 rounded-lg bg-red-700 text-white text-xs font-semibold disabled:opacity-60",
							children: mgmtActionBusy ? "Blocking..." : "Confirm Block"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(permModalTarget),
				onClose: () => setPermModalTarget(null),
				title: `Permissions · ${permModalTarget?.name || ""}`,
				subtitle: `Role: ${permModalTarget?.roleInTeam?.replace("_", " ") || ""}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSavePermissions,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2.5 text-sm",
						children: [
							["editTeam", "Edit team details & archive status"],
							["invitePlayers", "Invite players & approve/reject join requests"],
							["removePlayers", "Remove players & block/unblock users"],
							["lockRoster", "Manage tournament roster selections"],
							["transferCaptain", "Transfer team captaincy"]
						].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-medium text-slate-800",
								children: label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: Boolean(permDraft[key]),
								onChange: (e) => setPermDraft((prev) => ({
									...prev,
									[key]: e.target.checked
								})),
								className: "rounded border-slate-300 text-[#EA580C] focus:ring-[#EA580C]"
							})]
						}, key))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPermModalTarget(null),
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mgmtActionBusy,
							className: "min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-60",
							children: mgmtActionBusy ? "Saving..." : "Save Permissions"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: transferModalOpen,
				onClose: () => setTransferModalOpen(false),
				title: "Transfer Team Captaincy",
				subtitle: "Select an active squad member to become the new Captain.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleTransferCaptain,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "New Captain *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							required: true,
							value: transferTargetUid,
							onChange: (e) => setTransferTargetUid(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Select approved member..."
							}), connectedMembers.filter((m) => m.userId !== customerUser?.id).map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: m.userId,
								children: [
									m.name,
									" (",
									m.roleInTeam.replace("_", " "),
									")"
								]
							}, m.userId))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Your Role After Transfer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: transferDemoteRole,
							onChange: (e) => setTransferDemoteRole(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "VICE_CAPTAIN",
									children: "Vice Captain"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "MANAGER",
									children: "Manager"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "PLAYER",
									children: "Player"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Note (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 300,
							value: transferReason,
							onChange: (e) => setTransferReason(e.target.value),
							placeholder: "Optional note...",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTransferModalOpen(false),
								className: "min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: mgmtActionBusy || !transferTargetUid,
								className: "min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white text-xs font-semibold disabled:opacity-60",
								children: mgmtActionBusy ? "Transferring..." : "Confirm Transfer"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: editTeamModalOpen,
				onClose: () => setEditTeamModalOpen(false),
				title: "Edit Team Details",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveTeamDetails,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Team Name *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: editTeamDraft.name,
								onChange: (e) => setEditTeamDraft((d) => ({
									...d,
									name: e.target.value
								})),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Short Code"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 12,
								value: editTeamDraft.shortName,
								onChange: (e) => setEditTeamDraft((d) => ({
									...d,
									shortName: e.target.value.toUpperCase()
								})),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono uppercase"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "City"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 100,
							value: editTeamDraft.city,
							onChange: (e) => setEditTeamDraft((d) => ({
								...d,
								city: e.target.value
							})),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Bio"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							maxLength: 600,
							value: editTeamDraft.bio,
							onChange: (e) => setEditTeamDraft((d) => ({
								...d,
								bio: e.target.value
							})),
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEditTeamModalOpen(false),
								className: "min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: mgmtActionBusy || !editTeamDraft.name.trim(),
								className: "min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-60",
								children: mgmtActionBusy ? "Saving..." : "Save Changes"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: archiveModalOpen,
				onClose: () => setArchiveModalOpen(false),
				title: `Archive ${team.name}?`,
				subtitle: "Archiving hides the team from active tournament registration while keeping all historical matches, stats, and tournament records intact.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						maxLength: 300,
						value: archiveReason,
						onChange: (e) => setArchiveReason(e.target.value),
						placeholder: "Optional archive reason...",
						className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setArchiveModalOpen(false),
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: mgmtActionBusy,
							onClick: () => void handleArchiveToggle(),
							className: "min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-60",
							children: mgmtActionBusy ? "Archiving..." : "Archive"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: deleteModalOpen,
				onClose: () => setDeleteModalOpen(false),
				title: `Delete ${team.name}?`,
				subtitle: "Deleted teams are moved to Deleted Teams for 7 days and automatically deleted permanently after 7 days. Coach, Manager, or Captain can restore it anytime within 7 days from Profile.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						maxLength: 300,
						value: deleteReason,
						onChange: (e) => setDeleteReason(e.target.value),
						placeholder: "Optional delete reason...",
						className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setDeleteModalOpen(false),
							className: "min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: mgmtActionBusy,
							onClick: () => void handleDeleteTeam(),
							className: "min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60",
							children: mgmtActionBusy ? "Deleting..." : "Delete Team"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: recruitmentModalOpen,
				onClose: () => setRecruitmentModalOpen(false),
				title: `Trials & Recruitment · ${team.name}`,
				subtitle: "Advertise open squad slots so verified athletes searching for teams can apply.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveRecruitment,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: recruitingDraft.recruitingOpen,
								onChange: (e) => setRecruitingDraft((d) => ({
									...d,
									recruitingOpen: e.target.checked
								})),
								className: "rounded border-slate-300 text-[#EA580C] focus:ring-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-semibold text-slate-900",
								children: "Mark team as Open for Trials / Recruiting"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Roles / Positions Needed (comma-separated)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 200,
							value: recruitingDraft.recruitingRolesText,
							onChange: (e) => setRecruitingDraft((d) => ({
								...d,
								recruitingRolesText: e.target.value
							})),
							placeholder: "e.g. Fast Bowler, Wicketkeeper, All-Rounder",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Trial Ground & Schedule Note (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							maxLength: 280,
							value: recruitingDraft.recruitingNote,
							onChange: (e) => setRecruitingDraft((d) => ({
								...d,
								recruitingNote: e.target.value
							})),
							placeholder: "e.g. Sunday morning nets at 7 AM, District Stadium ground.",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setRecruitmentModalOpen(false),
								className: "min-h-[44px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingRecruitment,
								className: "min-h-[44px] px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60",
								children: savingRecruitment ? "Saving…" : "Save Trial Settings"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: playerModalOpen,
				onClose: () => {
					if (!savingPlayer && !uploadingPlayerPhoto) setPlayerModalOpen(false);
				},
				title: editingPlayer ? "Edit Squad Player" : "Add Squad Player",
				subtitle: "Only player name is required. Position, jersey number, and photo are optional.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveSquadPlayer,
					className: "space-y-4",
					children: [
						playerModalError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700",
							children: playerModalError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative w-16 h-16 rounded-2xl overflow-hidden border border-slate-300 bg-slate-900 shrink-0",
								children: [playerDraft.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: resolveApiMediaUrl(playerDraft.avatarUrl) || playerDraft.avatarUrl,
									alt: "Player preview",
									className: "w-full h-full object-cover"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full h-full flex items-center justify-center font-display text-2xl font-black text-white",
									children: (playerDraft.name.trim().charAt(0) || "?").toUpperCase()
								}), uploadingPlayerPhoto && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "absolute inset-0 bg-slate-950/65 flex items-center justify-center",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-5 h-5 text-white animate-spin" })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5 min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold text-slate-900",
										children: "Player Photo (Optional)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: "Without a photo, the player's first letter shows cleanly on cards & share exports."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5 text-[#EA580C]" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: playerDraft.avatarUrl ? "Change Photo" : "Upload Photo" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "file",
													accept: "image/*",
													disabled: uploadingPlayerPhoto,
													onChange: handleSquadPlayerPhotoUpload,
													className: "sr-only"
												})
											]
										}), playerDraft.avatarUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setPlayerDraft((prev) => ({
												...prev,
												avatarUrl: "",
												avatarPublicId: ""
											})),
											className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Remove" })]
										})]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-bold text-slate-700 mb-1",
							children: "Player Name *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							maxLength: 120,
							value: playerDraft.name,
							onChange: (e) => setPlayerDraft((prev) => ({
								...prev,
								name: e.target.value
							})),
							placeholder: "e.g. Rohit Sharma",
							className: "w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-bold text-slate-700 mb-1",
								children: "Position / Role (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 80,
								value: playerDraft.position,
								onChange: (e) => setPlayerDraft((prev) => ({
									...prev,
									position: e.target.value
								})),
								placeholder: "e.g. All-Rounder, Raider",
								className: "w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-bold text-slate-700 mb-1",
								children: "Jersey No. (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: 999,
								value: playerDraft.jerseyNumber,
								onChange: (e) => setPlayerDraft((prev) => ({
									...prev,
									jerseyNumber: e.target.value
								})),
								placeholder: "e.g. 45",
								className: "w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100",
							children: [editingPlayer && canRemoveSquad ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: savingPlayer || uploadingPlayerPhoto,
								onClick: () => {
									const target = editingPlayer;
									setPlayerModalOpen(false);
									setDeletePlayerTarget(target);
								},
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold disabled:opacity-60 transition cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Remove" })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: savingPlayer || uploadingPlayerPhoto,
									onClick: () => setPlayerModalOpen(false),
									className: "min-h-[42px] px-4 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "submit",
									disabled: savingPlayer || uploadingPlayerPhoto,
									className: "min-h-[42px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer",
									children: [savingPlayer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingPlayer ? "Saving…" : editingPlayer ? "Save Changes" : "Add to Squad" })]
								})]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(deletePlayerTarget),
				onClose: () => {
					if (!deletingPlayer) setDeletePlayerTarget(null);
				},
				title: "Remove Squad Player?",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-slate-600",
						children: [
							"Remove ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-bold text-slate-900",
								children: deletePlayerTarget?.name
							}),
							" from",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-slate-900",
								children: team.name
							}),
							"? If assigned in the starting lineup, that slot will also be cleared."
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: deletingPlayer,
							onClick: () => setDeletePlayerTarget(null),
							className: "min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-bold text-slate-700",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: deletingPlayer,
							onClick: handleConfirmDeleteSquadPlayer,
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold",
							children: [deletingPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: deletingPlayer ? "Removing…" : "Remove Player" })]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamShareCardModal, {
				open: shareCardOpen,
				onClose: () => setShareCardOpen(false),
				initialMode: shareCardMode,
				teamId: team.id,
				teamName: team.name,
				shortName: team.shortName,
				sportType: team.sportType,
				city: team.city,
				captainName: team.captainName,
				teamLogoUrl: team.logoUrl,
				formationLabel: team.startingLineup?.formationLabel || "Starting Lineup",
				squadPlayers: shareSquadPlayers,
				lineupPlayers: shareLineupPlayers
			})
		]
	});
}
export { TeamDetailPage };
