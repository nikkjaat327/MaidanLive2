import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Pi as BadgeCheck, Q as SlidersHorizontal, Tr as Ellipsis, a as X, at as Shield, bn as Lock, ei as CirclePlay, h as Users, ht as Search, jn as LayoutGrid, li as Check, lt as Share2, mn as MapPin, ot as ShieldCheck, ri as CircleCheck, wi as Bookmark, wt as RefreshCw, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { n as scrollTabIntoSmartView } from "./smartTabScroll-CW_gIuob.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { A as EmptyState, Ar as OfflineState, Ct as engagementService, F as ImagePlaceholder, L as SportGlyph, Ot as useStreamsListQuery, R as formatCompactCount, Tt as useTournamentsListQuery, V as renderCardSportGlyph, Vt as TeamAvatar, a as buildPlayerRegistrationRedirectPath, c as isPlayerIdRequiredApiError, d as Modal, it as useTeamsListQuery, j as CardGridSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, nt as useMyTeamsQuery, ot as useMyPlayerSummaryQuery, s as hasCompletedPlayerId } from "./index-qbwMYAnc.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { r as getSportSquadLimits } from "./sportPositions-DW12TgEn.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
// src/assets/images/teams_squad_hero_1797837694804.jpg
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var teams_squad_hero_1797837694804_default = "/assets/teams_squad_hero_1797837694804-Lg4qdt1K.jpg";
// src/pages/customer/TeamsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
var FEATURED_SPORTS = [
	"Cricket",
	"Kabaddi",
	"Football",
	"Volleyball"
];
function isTeamVerified(team) {
	return Boolean(team.tournamentId || team.hasStartingLineup);
}
function getInitialTab(tabParam, hasUser) {
	if (tabParam === "verified") return "verified";
	if (tabParam === "following") return "following";
	if (tabParam === "my-teams" && hasUser) return "my-teams";
	return "all";
}
function TeamsPage() {
	const isOnline = useOnlineStatus();
	const { customerUser, updateCustomerUser } = useAuth();
	const { t, language } = useLanguage();
	const isHi = language === "hi";
	const { isDarkArena } = useCustomerTheme();
	const { customerScope } = useViewerScope();
	const qc = useQueryClient();
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const [activeTab, setActiveTab] = (0, import_react.useState)(() => getInitialTab(searchParams.get("tab"), Boolean(customerUser)));
	const [search, setSearch] = (0, import_react.useState)("");
	const [sportFilter, setSportFilter] = (0, import_react.useState)("");
	const [cityFilter, setCityFilter] = (0, import_react.useState)("");
	const [availabilityFilter, setAvailabilityFilter] = (0, import_react.useState)("");
	const [lineupOnly, setLineupOnly] = (0, import_react.useState)(false);
	const [filterModalOpen, setFilterModalOpen] = (0, import_react.useState)(false);
	const [moreSportsExpanded, setMoreSportsExpanded] = (0, import_react.useState)(false);
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const [copiedTeamId, setCopiedTeamId] = (0, import_react.useState)(null);
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const [createModalOpen, setCreateModalOpen] = (0, import_react.useState)(false);
	const [creatingTeam, setCreatingTeam] = (0, import_react.useState)(false);
	const [createDraft, setCreateDraft] = (0, import_react.useState)({
		name: "",
		shortName: "",
		sportType: "Cricket",
		city: "",
		captainName: "",
		bio: ""
	});
	const allTeamsQuery = useTeamsListQuery();
	const tournamentsQuery = useTournamentsListQuery();
	const streamsQuery = useStreamsListQuery();
	const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
	const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const playerSummary = playerSummaryQuery.data ?? null;
	const allTeams = allTeamsQuery.data || [];
	const tournamentsCount = (tournamentsQuery.data || []).length;
	const liveMatchesCount = (0, import_react.useMemo)(() => (streamsQuery.data || []).filter((s) => s.status === "LIVE").length, [streamsQuery.data]);
	const loading = allTeamsQuery.isPending && !allTeamsQuery.data;
	const myTeams = customerUser ? myTeamsQuery.data?.teams || [] : [];
	const myTeamsLoading = Boolean(customerUser) && myTeamsQuery.isPending && !myTeamsQuery.data;
	(0, import_react.useEffect)(() => {
		const tabParam = searchParams.get("tab");
		if (tabParam === "my-teams") setActiveTab("my-teams");
		else if (tabParam === "verified") setActiveTab("verified");
		else if (tabParam === "following") setActiveTab("following");
		else if (!tabParam) setActiveTab("all");
		if (searchParams.get("create") === "1") {
			if (!customerUser) {
				navigate("/login");
				return;
			}
			if (playerSummaryQuery.isPending) return;
			if (!hasCompletedPlayerId(playerSummary)) {
				navigate(buildPlayerRegistrationRedirectPath("/teams?create=1", "team-create"), { replace: true });
				return;
			}
			setCreateDraft((prev) => ({
				...prev,
				captainName: prev.captainName || customerUser.name || ""
			}));
			setCreateModalOpen(true);
			const next = new URLSearchParams(searchParams);
			next.delete("create");
			setSearchParams(next, { replace: true });
		}
	}, [
		searchParams,
		customerUser,
		playerSummaryQuery.isPending,
		playerSummary,
		navigate,
		setSearchParams
	]);
	const error = mutationError || (allTeamsQuery.isError ? extractApiError(allTeamsQuery.error, "Unable to load teams.") : myTeamsQuery.isError ? extractApiError(myTeamsQuery.error, "Unable to load your teams.") : null);
	const loadTeams = (0, import_react.useCallback)(() => {
		setMutationError(null);
		allTeamsQuery.refetch();
	}, [allTeamsQuery]);
	useScrollRestoration(`teams:${activeTab}:${sportFilter}`, { ready: !loading });
	function switchTab(next) {
		setActiveTab(next);
		if (next === "all") setSearchParams({}, { replace: true });
		else setSearchParams({ tab: next }, { replace: true });
	}
	const extraSports = (0, import_react.useMemo)(() => {
		const featuredSet = new Set(FEATURED_SPORTS);
		const extras = /* @__PURE__ */ new Set();
		for (const sp of SPORT_OPTIONS) if (!featuredSet.has(sp)) extras.add(sp);
		for (const team of allTeams) {
			const sp = team.sportType?.trim();
			if (sp && !featuredSet.has(sp)) extras.add(sp);
		}
		return Array.from(extras);
	}, [allTeams]);
	const cityOptions = (0, import_react.useMemo)(() => {
		const set = /* @__PURE__ */ new Set();
		for (const team of allTeams) if (team.city?.trim()) set.add(team.city.trim());
		return Array.from(set).sort((a, b) => a.localeCompare(b));
	}, [allTeams]);
	const followedIds = (0, import_react.useMemo)(() => new Set(customerUser?.followedTeamIds || []), [customerUser?.followedTeamIds]);
	const filteredTeams = (0, import_react.useMemo)(() => {
		const q = search.trim().toLowerCase();
		return allTeams.filter((team) => {
			if (sportFilter && team.sportType !== sportFilter) return false;
			if (cityFilter && (team.city || "").trim().toLowerCase() !== cityFilter.toLowerCase()) return false;
			if (lineupOnly && !team.hasStartingLineup) return false;
			const count = team.playerCount ?? 0;
			const maxSquad = team.maxSquadSize ?? getSportSquadLimits(team.sportType).maxSquadSize;
			const slotsLeft = team.slotsAvailable ?? Math.max(0, maxSquad - count);
			if (availabilityFilter === "trials" && !team.recruitingOpen) return false;
			if (availabilityFilter === "open-slots" && slotsLeft <= 0) return false;
			if (availabilityFilter === "full" && slotsLeft > 0) return false;
			if (q) {
				const tourName = typeof team.tournamentId === "object" && team.tournamentId ? team.tournamentId.name : "";
				if (!`${team.name} ${team.shortName || ""} ${team.city || ""} ${team.sportType || ""} ${team.captainName || ""} ${tourName}`.toLowerCase().includes(q)) return false;
			}
			return true;
		});
	}, [
		allTeams,
		search,
		sportFilter,
		cityFilter,
		availabilityFilter,
		lineupOnly
	]);
	const verifiedTeams = (0, import_react.useMemo)(() => filteredTeams.filter((team) => isTeamVerified(team)), [filteredTeams]);
	const followingTeams = (0, import_react.useMemo)(() => filteredTeams.filter((team) => followedIds.has(team.id)), [filteredTeams, followedIds]);
	const activeModalFilterCount = [
		cityFilter,
		availabilityFilter,
		lineupOnly ? "1" : ""
	].filter(Boolean).length;
	const resetModalFilters = () => {
		setCityFilter("");
		setAvailabilityFilter("");
		setLineupOnly(false);
	};
	async function handleCreateTeamSubmit(e) {
		e.preventDefault();
		if (!createDraft.name.trim()) return;
		try {
			setCreatingTeam(true);
			setMutationError(null);
			const res = await communityService.createMyTeam({
				name: createDraft.name.trim(),
				shortName: createDraft.shortName.trim().toUpperCase() || void 0,
				sportType: createDraft.sportType,
				city: createDraft.city.trim() || void 0,
				captainName: createDraft.captainName.trim() || void 0,
				bio: createDraft.bio.trim() || void 0
			});
			setCreateModalOpen(false);
			setCreateDraft({
				name: "",
				shortName: "",
				sportType: "Cricket",
				city: "",
				captainName: customerUser?.name || "",
				bio: ""
			});
			await Promise.all([qc.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) }), qc.invalidateQueries({ queryKey: ["teams", "list"] })]);
			if (res?.team?.id) navigate(`/teams/${res.team.id}`);
		} catch (err) {
			if (isPlayerIdRequiredApiError(err)) {
				setCreateModalOpen(false);
				navigate(buildPlayerRegistrationRedirectPath("/teams?create=1", "team-create"));
				return;
			}
			setMutationError(extractApiError(err, isHi ? "अभी टीम नहीं बन सकी। कृपया पुनः प्रयास करें।" : "Unable to create team right now."));
		} finally {
			setCreatingTeam(false);
		}
	}
	async function handleFollowToggle(e, team) {
		e.preventDefault();
		e.stopPropagation();
		if (!customerUser) {
			navigate("/login?next=%2Fteams");
			return;
		}
		if (busyId === team.id) return;
		const prevFollowedIds = customerUser.followedTeamIds || [];
		const isFollowing = followedIds.has(team.id);
		const nextFollowedIds = isFollowing ? prevFollowedIds.filter((id) => id !== team.id) : prevFollowedIds.includes(team.id) ? prevFollowedIds : [...prevFollowedIds, team.id];
		const previousCache = qc.getQueriesData({ queryKey: ["teams", "list"] });
		const delta = isFollowing ? -1 : 1;
		setMutationError(null);
		updateCustomerUser({
			...customerUser,
			followedTeamIds: nextFollowedIds
		});
		qc.setQueriesData({ queryKey: ["teams", "list"] }, (old) => Array.isArray(old) ? old.map((tm) => tm.id === team.id ? {
			...tm,
			followersCount: Math.max(0, (tm.followersCount || 0) + delta)
		} : tm) : old);
		try {
			setBusyId(team.id);
			const res = isFollowing ? await engagementService.unfollowTeam(team.id) : await engagementService.followTeam(team.id);
			updateCustomerUser({
				...customerUser,
				followedTeamIds: res.followedTeamIds
			});
			qc.setQueriesData({ queryKey: ["teams", "list"] }, (old) => Array.isArray(old) ? old.map((tm) => tm.id === team.id ? {
				...tm,
				followersCount: res.followersCount
			} : tm) : old);
			qc.invalidateQueries({ queryKey: ["following"] });
		} catch (err) {
			updateCustomerUser({
				...customerUser,
				followedTeamIds: prevFollowedIds
			});
			for (const [key, data] of previousCache) qc.setQueryData(key, data);
			setMutationError(extractApiError(err, isHi ? "फ़ॉलो स्थिति अपडेट नहीं हो सकी। कृपया पुनः प्रयास करें।" : "Unable to update follow status."));
		} finally {
			setBusyId(null);
		}
	}
	async function handleQuickShareTeam(e, team) {
		e.preventDefault();
		e.stopPropagation();
		const url = `${window.location.origin}/teams/${team.id}`;
		const shareTitle = `${team.name} · MaidanLive`;
		try {
			if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
				await navigator.share({
					title: shareTitle,
					text: `${team.name} (${team.sportType})`,
					url
				});
				return;
			}
		} catch {}
		try {
			if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(url);
				setCopiedTeamId(team.id);
				window.setTimeout(() => {
					setCopiedTeamId((prev) => prev === team.id ? null : prev);
				}, 2e3);
			}
		} catch {}
	}
	const displayedTeams = activeTab === "verified" ? verifiedTeams : activeTab === "following" ? followingTeams : filteredTeams;
	const surfaceCard = isDarkArena ? "bg-[#111827] border-white/10 text-slate-100" : "bg-white border-slate-200 text-slate-900";
	const renderTeamCard = (team, idx) => {
		const tourName = typeof team.tournamentId === "object" && team.tournamentId ? team.tournamentId.name : "";
		const isFollowed = followedIds.has(team.id);
		const verified = isTeamVerified(team);
		const isFeatured = idx === 0;
		const playerCount = team.playerCount ?? 0;
		const maxSquad = team.maxSquadSize ?? getSportSquadLimits(team.sportType).maxSquadSize;
		const secondTag = team.shortName ? team.shortName : tourName ? tourName : `${playerCount}/${maxSquad}`;
		const thirdTag = team.recruitingOpen ? isHi ? "ट्रायल्स खुले" : "Open Trials" : team.hasStartingLineup ? isHi ? "लाइनअप जारी" : "Lineup Set" : isHi ? "क्लब" : "Club";
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `group rounded-2xl border p-2.5 sm:p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${isFeatured ? isDarkArena ? "bg-[#111827] border-[#FF6B00]/80 shadow-lg shadow-orange-600/15" : "bg-white border-[#FF6B00]/65 shadow-sm hover:shadow-md" : isDarkArena ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/50 shadow-lg shadow-black/25" : "bg-white border-slate-200/90 hover:border-[#FF6B00]/45 shadow-sm hover:shadow-md"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-2.5 sm:gap-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: `/teams/${team.id}`,
					className: `w-14 h-14 sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden border bg-[#0B1020] shrink-0 ${isDarkArena ? "border-white/10" : "border-slate-200/70"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
						src: team.logoUrl,
						alt: team.name,
						variant: "team",
						className: "w-full h-full object-cover"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1 space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/teams/${team.id}`,
								className: "inline-flex items-center gap-1.5 min-w-0 max-w-full",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: `font-display text-[15px] sm:text-base font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: team.name
								}), verified && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, {
									"aria-label": isHi ? "सत्यापित टीम" : "Verified squad",
									className: "w-4 h-4 text-[#FF6B00] shrink-0 fill-[#FF6B00]/15"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `inline-flex items-center gap-1 text-xs truncate max-w-full ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: team.city ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: team.city
								})] }) : team.captainName ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "truncate",
									children: [
										isHi ? "कप्तान:" : "Capt.",
										" ",
										team.captainName
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: team.sportType })
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-0.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": copiedTeamId === team.id ? isHi ? "लिंक कॉपी हुआ" : "Link copied" : isHi ? "टीम शेयर करें" : "Share team",
								title: copiedTeamId === team.id ? isHi ? "कॉपी हो गया!" : "Copied!" : isHi ? "शेयर करें" : "Share",
								onClick: (e) => void handleQuickShareTeam(e, team),
								className: `w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all active:scale-95 ${copiedTeamId === team.id ? isDarkArena ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-50 text-emerald-700" : isDarkArena ? "text-slate-400 hover:text-white hover:bg-white/10" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`,
								children: copiedTeamId === team.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": isFollowed,
								"aria-label": isFollowed ? isHi ? "अनफ़ॉलो करें" : "Unfollow team" : isHi ? "टीम फ़ॉलो करें" : "Follow team",
								title: isFollowed ? isHi ? "फ़ॉलोइंग" : "Following" : isHi ? "फ़ॉलो करें" : "Follow",
								onClick: (e) => void handleFollowToggle(e, team),
								className: `w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all active:scale-95 ${isFollowed ? isDarkArena ? "bg-[#FF6B00]/20 text-[#FF8A33]" : "bg-orange-50 text-[#FF6B00]" : isDarkArena ? "text-slate-400 hover:text-white hover:bg-white/10" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: `w-[17px] h-[17px] ${isFollowed ? "fill-current" : ""}` })
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 pt-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-1.5 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold border ${isDarkArena ? "bg-white/5 border-white/10 text-slate-200" : "bg-slate-50 border-slate-200 text-slate-700"}`,
									children: [renderCardSportGlyph(team.sportType), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: team.sportType })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] sm:text-[11px] font-semibold border max-w-[120px] truncate ${isDarkArena ? "bg-white/5 border-white/10 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3 h-3 shrink-0 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: secondTag
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `hidden xs:inline-flex sm:inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] sm:text-[11px] font-semibold border ${team.recruitingOpen ? isDarkArena ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-700" : isDarkArena ? "bg-white/5 border-white/10 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: thirdTag })]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/teams/${team.id}`,
							className: `min-h-[34px] px-3 py-1 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-all active:scale-95 ${isDarkArena ? "bg-[#FF6B00]/12 border-[#FF6B00]/50 text-[#FF8A33] hover:bg-[#FF6B00] hover:text-white" : "bg-orange-50/70 border-[#FF6B00]/55 text-[#EA580C] hover:bg-[#FF6B00] hover:text-white hover:border-[#FF6B00]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "टीम देखें" : "View Team" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3 h-3" })]
						})]
					})]
				})]
			})
		}, team.id);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] min-h-[186px] sm:min-h-[228px] flex items-center shadow-lg",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: teams_squad_hero_1797837694804_default,
						alt: isHi ? "MaidanLive किट में खिलाड़ियों की टीम" : "Athletes wearing MaidanLive team kits",
						referrerPolicy: "no-referrer",
						className: "absolute inset-0 w-full h-full object-cover object-right sm:object-[80%_18%]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute inset-0 pointer-events-none",
						style: { background: "linear-gradient(90deg, rgba(11,16,32,0.97) 0%, rgba(11,16,32,0.90) 36%, rgba(11,16,32,0.48) 58%, rgba(11,16,32,0.08) 100%)" }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-10 w-full p-4 sm:p-7 max-w-xl space-y-2 sm:space-y-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("teams.badge", "Squads & Clubs") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.06]",
								children: t("teams.title", "Teams")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-sm text-slate-300 leading-relaxed max-w-[260px] sm:max-w-sm",
								children: t("teams.subtitle", "Registered squads and clubs competing across MaidanLive broadcasts.")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-2 pt-1.5 max-w-[340px] sm:max-w-[390px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 flex items-center gap-2 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-[#FF8A33] shrink-0 hidden sm:block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono tabular-nums text-sm sm:text-base font-extrabold text-white leading-tight truncate",
												children: formatCompactCount(allTeams.length)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] text-slate-300 truncate leading-tight",
												children: isHi ? "टीमें" : "Teams"
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 flex items-center gap-2 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-[#FF8A33] shrink-0 hidden sm:block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono tabular-nums text-sm sm:text-base font-extrabold text-white leading-tight truncate",
												children: formatCompactCount(tournamentsCount)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] text-slate-300 truncate leading-tight",
												children: isHi ? "टूर्नामेंट" : "Tournaments"
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 flex items-center gap-2 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "w-4 h-4 text-[#FF8A33] shrink-0 hidden sm:block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono tabular-nums text-sm sm:text-base font-extrabold text-white leading-tight truncate",
												children: formatCompactCount(liveMatchesCount)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] text-slate-300 truncate leading-tight",
												children: isHi ? "लाइव मैच" : "Live Matches"
											})]
										})]
									})
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "search",
							value: search,
							onChange: (e) => setSearch(e.target.value),
							placeholder: isHi ? "नाम, शहर या खेल से टीम खोजें..." : "Search teams by name, city or sport...",
							"aria-label": isHi ? "नाम, शहर या खेल से टीम खोजें" : "Search teams by name, city or sport",
							className: `w-full min-h-[44px] pl-10 pr-9 rounded-full border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#111827] border-white/10 text-white placeholder:text-slate-400" : "bg-[#F3F5F8] border-slate-200/80 text-slate-900 placeholder:text-slate-400"}`
						}),
						search && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setSearch(""),
							"aria-label": isHi ? "खोज साफ़ करें" : "Clear search",
							className: `absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${isDarkArena ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-700"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setFilterModalOpen(true),
					className: `relative min-h-[44px] px-3.5 sm:px-4 rounded-full border text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition-all active:scale-95 ${activeModalFilterCount > 0 ? isDarkArena ? "bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00] text-[#EA580C]" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-200 hover:border-white/25" : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 shadow-xs"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "फ़िल्टर" : "Filter" }),
						activeModalFilterCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold font-mono inline-flex items-center justify-center leading-none",
							children: activeModalFilterCount
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-0.5 scroll-smooth touch-pan-x",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: (e) => {
							setSportFilter("");
							scrollTabIntoSmartView(e.currentTarget);
						},
						className: `min-w-[82px] sm:min-w-[96px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${sportFilter === "" ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-bold leading-none whitespace-nowrap",
							children: isHi ? "सभी" : "All Sports"
						})]
					}),
					FEATURED_SPORTS.map((sport) => {
						const active = sportFilter === sport;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: (e) => {
								setSportFilter(active ? "" : sport);
								scrollTabIntoSmartView(e.currentTarget);
							},
							className: `min-w-[78px] sm:min-w-[92px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${active ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SportGlyph, {
								sport,
								className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold leading-none whitespace-nowrap",
								children: sport
							})]
						}, sport);
					}),
					moreSportsExpanded && extraSports.map((sport) => {
						const active = sportFilter === sport;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: (e) => {
								setSportFilter(active ? "" : sport);
								scrollTabIntoSmartView(e.currentTarget);
							},
							className: `min-w-[78px] sm:min-w-[92px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${active ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold leading-none whitespace-nowrap",
								children: sport === "Other" ? isHi ? "अन्य" : "Other" : sport
							})]
						}, sport);
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-expanded": moreSportsExpanded,
						onClick: (e) => {
							setMoreSportsExpanded((v) => !v);
							scrollTabIntoSmartView(e.currentTarget);
						},
						className: `min-w-[78px] sm:min-w-[92px] flex-1 max-w-[144px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${!moreSportsExpanded && extraSports.includes(sportFilter) ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
						children: [moreSportsExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-bold leading-none whitespace-nowrap",
							children: moreSportsExpanded ? isHi ? "कम" : "Less" : !moreSportsExpanded && extraSports.includes(sportFilter) ? sportFilter === "Other" ? isHi ? "अन्य" : "Other" : sportFilter : isHi ? "अधिक" : "More"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				"aria-label": isHi ? "टीम श्रेणियां" : "Team views",
				className: `flex items-center justify-between border-b overflow-x-auto no-scrollbar scroll-smooth touch-pan-x ${isDarkArena ? "border-white/10" : "border-slate-200"}`,
				children: [
					{
						id: "all",
						label: `${t("teams.allTeams", "All Teams")} (${filteredTeams.length})`,
						icon: null
					},
					{
						id: "verified",
						label: isHi ? "सत्यापित" : "Verified",
						icon: ShieldCheck
					},
					{
						id: "my-teams",
						label: isHi ? "मेरी टीमें" : "My Teams",
						icon: Users
					},
					{
						id: "following",
						label: isHi ? "फ़ॉलोइंग" : "Following",
						icon: Bookmark
					}
				].map((tab) => {
					const isActive = activeTab === tab.id;
					const Icon = tab.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: (e) => {
							switchTab(tab.id);
							scrollTabIntoSmartView(e.currentTarget);
						},
						className: `relative flex-1 min-w-fit min-h-[44px] px-2.5 sm:px-4 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors ${isActive ? isDarkArena ? "text-white" : "text-slate-900" : isDarkArena ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-800"}`,
						children: [
							Icon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular-nums",
								children: tab.label
							}),
							isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								className: "absolute bottom-0 inset-x-1 sm:inset-x-3 h-[3px] rounded-t-full bg-[#FF6B00]"
							})
						]
					}, tab.id);
				})
			}),
			activeModalFilterCount > 0 && activeTab !== "my-teams" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 text-xs",
				children: [
					cityFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setCityFilter(""),
						className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold ${isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33]" : "bg-orange-50 border-orange-200 text-[#EA580C]"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: cityFilter }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3 h-3" })
						]
					}),
					availabilityFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setAvailabilityFilter(""),
						className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold ${isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33]" : "bg-orange-50 border-orange-200 text-[#EA580C]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: availabilityFilter === "trials" ? isHi ? "ट्रायल्स खुले" : "Open for Trials" : availabilityFilter === "open-slots" ? isHi ? "स्लॉट खाली" : "Slots Open" : isHi ? "टीम पूरी" : "Squad Full" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3 h-3" })]
					}),
					lineupOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setLineupOnly(false),
						className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold ${isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33]" : "bg-orange-50 border-orange-200 text-[#EA580C]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइनअप प्रकाशित" : "Lineup Published" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3 h-3" })]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setMutationError(null)
			}),
			(allTeamsQuery.isError || myTeamsQuery.isError) && (allTeams.length > 0 || myTeams.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: `flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${isDarkArena ? "bg-red-500/10 border-red-400/30 text-red-200" : "bg-red-50 border-red-200 text-red-800"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "min-w-0 truncate",
					children: isHi ? "ताज़ा टीम डेटा लोड नहीं हुआ — पुराना डेटा दिख रहा है।" : "Could not refresh teams — showing cached list."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setMutationError(null);
						if (allTeamsQuery.isError) allTeamsQuery.refetch();
						if (myTeamsQuery.isError) myTeamsQuery.refetch();
					},
					className: `shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition active:scale-95 ${isDarkArena ? "bg-red-500/20 text-red-100 hover:bg-red-500/30" : "bg-white border border-red-200 text-red-700 hover:bg-red-100"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पुनः प्रयास" : "Retry" })]
				})]
			}),
			activeTab === "my-teams" ? !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-2xl border p-6 sm:p-8 text-center space-y-4 ${surfaceCard}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-12 h-12 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mx-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1 max-w-sm mx-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-extrabold",
							children: isHi ? "अपनी टीमें देखें" : "View Your Teams"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-xs sm:text-sm ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: isHi ? "अपनी बनाई हुई टीमें और स्क्वाड देखने के लिए साइन इन करें।" : "Sign in to manage squads you created or joined on MaidanLive."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login?next=%2Fteams%3Ftab%3Dmy-teams",
							className: "min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors",
							children: isHi ? "साइन इन करें" : "Sign In"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/register?next=%2Fteams%3Ftab%3Dmy-teams",
							className: `min-h-[42px] px-5 py-2 rounded-full border text-xs sm:text-sm font-bold inline-flex items-center transition-colors ${isDarkArena ? "border-white/20 text-white hover:bg-white/10" : "border-slate-300 text-slate-800 hover:bg-slate-50"}`,
							children: isHi ? "खाता बनाएं" : "Create Account"
						})]
					})
				]
			}) : myTeamsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 3 }) : myTeams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "teams",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-6 h-6" }),
				title: isHi ? "अभी तक कोई टीम नहीं" : "No teams yet",
				description: isHi ? "अपनी टीम बनाने के लिए नेविगेशन बार में + बटन दबाएं या टीम आमंत्रण स्वीकार करें।" : "Tap + in the navigation bar to create your own squad, or accept a team invite once your Player ID is complete."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${isDarkArena ? "bg-gradient-to-r from-[#0F172A] via-[#111827] to-[#1E1B4B]/50 border-white/10" : "bg-gradient-to-r from-slate-950 via-[#0F172A] to-slate-900 border-slate-800 text-white"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-widest text-[#FF6B00]",
								children: isHi ? "टीम कमांड सेंटर" : "Team Command Center"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-lg sm:text-xl font-black text-white",
								children: [
									isHi ? "आपकी टीमें" : "My Teams",
									" (",
									myTeams.length,
									")"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-300",
								children: isHi ? "स्क्वाड, प्लेइंग इलेवन, जर्सी और शेयर कार्ड मैनेज करने के लिए टीम चुनें।" : "Manage squads, starting lineups, player photos, jerseys & share cards."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-3.5 py-2 rounded-xl bg-white/8 border border-white/10 text-center min-w-[76px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-lg font-black text-white tabular-nums",
								children: myTeams.length
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-semibold uppercase tracking-wide text-slate-300",
								children: isHi ? "टीमें" : "Teams"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-3.5 py-2 rounded-xl bg-white/8 border border-white/10 text-center min-w-[76px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-lg font-black text-emerald-300 tabular-nums",
								children: myTeams.filter((t) => Boolean(t.hasStartingLineup)).length
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-semibold uppercase tracking-wide text-slate-300",
								children: isHi ? "लाइनअप रेडी" : "Lineup Ready"
							})]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 gap-4",
					children: myTeams.map((team) => {
						const maxSquad = team.maxSquadSize ?? getSportSquadLimits(team.sportType).maxSquadSize;
						const currentSquad = Math.max(team.playerCount ?? 0, team.memberCount ?? 0);
						const fillPct = maxSquad > 0 ? Math.min(100, Math.round(currentSquad / maxSquad * 100)) : 0;
						const isCaptain = team.myRoleInTeam === "CAPTAIN";
						const isLeadRole = [
							"CAPTAIN",
							"VICE_CAPTAIN",
							"MANAGER",
							"COACH"
						].includes(String(team.myRoleInTeam || ""));
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/teams/${team.id}`,
							className: `group relative overflow-hidden rounded-3xl border flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${isDarkArena ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/55 shadow-xl shadow-black/35" : "bg-white border-slate-200/90 hover:border-[#FF6B00]/50 shadow-sm hover:shadow-xl"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative h-20 bg-gradient-to-br from-slate-950 via-[#0F172A] to-slate-900 px-4 pt-3.5 overflow-hidden",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full bg-[#FF6B00]/25 blur-2xl" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-[#FF6B00]/60 via-amber-400/30 to-transparent" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-2.5 py-0.5 rounded-full bg-white/12 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-orange-200",
											children: [team.sportType, team.shortName ? ` · ${team.shortName}` : ""]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0 border ${isCaptain ? "bg-amber-400/20 border-amber-300/45 text-amber-200" : isLeadRole ? "bg-sky-400/20 border-sky-300/40 text-sky-200" : "bg-emerald-400/20 border-emerald-300/40 text-emerald-200"}`,
											children: String(team.myRoleInTeam || "PLAYER").replace(/_/g, " ")
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-4 pb-4 -mt-8 relative flex flex-col gap-3.5 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-end gap-3.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `shrink-0 rounded-2xl p-0.5 ring-2 shadow-md ${isDarkArena ? "bg-[#111827] ring-[#FF6B00]/50" : "bg-white ring-white"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												name: team.name,
												logoUrl: team.logoUrl,
												size: "lg",
												variant: "team",
												fallbackMode: "placeholder"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1 pb-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: `font-display text-lg font-black truncate group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-slate-900"}`,
												children: team.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs mt-0.5",
												children: [team.city && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-1 truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: team.city })]
												}), team.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 text-[#FF6B00] font-semibold truncate",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: team.tournamentName })]
												})]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${team.hasStartingLineup ? isDarkArena ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25" : "bg-emerald-50 text-emerald-700 border border-emerald-200" : isDarkArena ? "bg-white/6 text-slate-300 border border-white/10" : "bg-slate-100 text-slate-600 border border-slate-200"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: team.hasStartingLineup ? `${team.lineupLabel || "Lineup"} · ${team.lineupCount || 0}` : isHi ? "लाइनअप पेंडिंग" : "Lineup pending" })]
										}), team.recruitingOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isDarkArena ? "bg-[#FF6B00]/15 text-orange-300 border border-[#FF6B00]/30" : "bg-orange-50 text-[#EA580C] border border-orange-200"}`,
											children: isHi ? "ट्रायल ओपन" : "Trials Open"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-[11px] font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: isDarkArena ? "text-slate-400" : "text-slate-500",
												children: isHi ? "स्क्वाड क्षमता" : "Squad Capacity"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `tabular-nums font-bold ${currentSquad >= maxSquad ? "text-red-500" : isDarkArena ? "text-white" : "text-slate-900"}`,
												children: [
													currentSquad,
													"/",
													maxSquad
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `h-1.5 w-full rounded-full overflow-hidden ${isDarkArena ? "bg-white/10" : "bg-slate-100"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `h-full rounded-full transition-all duration-300 ${currentSquad >= maxSquad ? "bg-red-500" : fillPct >= 80 ? "bg-amber-500" : "bg-gradient-to-r from-[#FF6B00] to-emerald-500"}`,
												style: { width: `${fillPct}%` }
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `flex items-center justify-between pt-3 mt-auto border-t ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2.5 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex -space-x-2 overflow-hidden",
												children: team.membersPreview.slice(0, 4).map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													title: m.name,
													className: `relative w-7 h-7 rounded-full ring-2 overflow-hidden shrink-0 ${isDarkArena ? "ring-[#111827]" : "ring-white"}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
														src: m.avatarUrl,
														name: m.name || "P",
														alt: m.name,
														variant: "avatar",
														maxWidth: 64,
														showSkeleton: false,
														className: "w-full h-full rounded-full text-[10px] font-bold",
														fallbackClassName: "bg-[#111827] text-white"
													})
												}, m.userId))
											}), typeof team.followersCount === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `text-[11px] font-semibold tabular-nums truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
												children: [
													formatCompactCount(team.followersCount),
													" ",
													isHi ? "फ़ॉलोअर" : "fans"
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-3 py-1.5 rounded-full bg-[#FF6B00] group-hover:bg-[#EA580C] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isLeadRole ? isHi ? "मैनेज करें" : "Manage" : isHi ? "देखें" : "Open" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3 h-3" })]
										})]
									})
								]
							})]
						}, team.id);
					})
				})]
			}) : activeTab === "following" && !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-2xl border p-6 sm:p-8 text-center space-y-4 ${surfaceCard}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-12 h-12 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mx-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1 max-w-sm mx-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-extrabold",
							children: isHi ? "फ़ॉलो की गई टीमें" : "Followed Teams"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-xs sm:text-sm ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: isHi ? "अपनी पसंदीदा टीमों को बुकमार्क व फ़ॉलो करने के लिए साइन इन करें।" : "Sign in to bookmark and follow squads for live match updates."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/login?next=%2Fteams%3Ftab%3Dfollowing",
						className: "min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors",
						children: isHi ? "साइन इन करें" : "Sign In"
					})
				]
			}) : loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 6 }) : !isOnline && allTeams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: loadTeams }) : error && allTeams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: loadTeams
			}) : displayedTeams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "teams",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-6 h-6" }),
				title: activeTab === "following" ? isHi ? "अभी कोई फ़ॉलो की गई टीम नहीं" : "No followed teams yet" : activeTab === "verified" ? isHi ? "कोई सत्यापित टीम नहीं मिली" : "No verified teams found" : isHi ? "कोई टीम नहीं मिली" : "No teams found",
				description: activeTab === "following" ? isHi ? "किसी भी टीम पर बुकमार्क आइकन दबाकर उसे यहां सेव करें।" : "Tap the bookmark icon on any team card to pin it here." : isHi ? "अपना खोज शब्द या फ़िल्टर बदलकर देखें।" : "Try clearing your search or filter to view registered squads."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-3.5",
				children: displayedTeams.map((team, idx) => renderTeamCard(team, idx))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: filterModalOpen,
				onClose: () => setFilterModalOpen(false),
				title: isHi ? "टीम फ़िल्टर करें" : "Filter Teams",
				subtitle: isHi ? "शहर, उपलब्धता और लाइनअप के आधार पर टीमें खोजें" : "Narrow squads by city, availability, and published lineup",
				maxWidthClass: "max-w-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "teams-city-filter",
								className: `block text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "शहर" : "City"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								id: "teams-city-filter",
								value: cityFilter,
								onChange: (e) => setCityFilter(e.target.value),
								className: `w-full min-h-[44px] px-3.5 py-2 text-sm font-medium border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${isDarkArena ? "bg-[#0B111D] border-white/15 text-white" : "bg-white border-slate-200 text-slate-800"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: isHi ? "सभी शहर" : "All Cities"
								}), cityOptions.map((city) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: city,
									children: city
								}, city))]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "स्क्वाड उपलब्धता" : "Squad Availability"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 gap-2",
								children: [
									{
										value: "",
										label: isHi ? "सभी टीमें" : "All Squads"
									},
									{
										value: "trials",
										label: isHi ? "ट्रायल्स के लिए खुली" : "Open for Trials"
									},
									{
										value: "open-slots",
										label: isHi ? "स्लॉट खाली हैं" : "Slots Available"
									},
									{
										value: "full",
										label: isHi ? "स्क्वाड पूरा" : "Squad Full"
									}
								].map((opt) => {
									const selected = availabilityFilter === opt.value;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setAvailabilityFilter(opt.value),
										className: `min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold flex items-center justify-between transition-all active:scale-[0.99] ${selected ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF9B52] font-bold shadow-xs" : "bg-orange-50 border-[#FF6B00] text-[#EA580C] font-bold shadow-xs" : isDarkArena ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/20" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label }), selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0 text-[#FF6B00]" })]
									}, opt.value || "all");
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": lineupOnly,
							onClick: () => setLineupOnly((v) => !v),
							className: `w-full min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold flex items-center justify-between transition-all active:scale-[0.99] ${lineupOnly ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF9B52] font-bold shadow-xs" : "bg-orange-50 border-[#FF6B00] text-[#EA580C] font-bold shadow-xs" : isDarkArena ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "केवल प्रकाशित लाइनअप" : "Published Lineup Only" }), lineupOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0 text-[#FF6B00]" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `flex items-center justify-between gap-2.5 pt-3 border-t ${isDarkArena ? "border-white/10" : "border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: resetModalFilters,
								className: `min-h-[42px] px-4 py-2 text-xs font-bold border rounded-xl transition-all active:scale-[.97] ${isDarkArena ? "text-slate-200 bg-white/10 hover:bg-white/15 border-white/10" : "text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200"}`,
								children: isHi ? "रीसेट करें" : "Reset"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setFilterModalOpen(false),
								className: "min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-[#FF6B00] hover:bg-[#EA580C] rounded-xl shadow-md shadow-orange-600/20 transition-all active:scale-[.97]",
								children: isHi ? `परिणाम देखें (${filteredTeams.length})` : `Show ${filteredTeams.length} Teams`
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: createModalOpen,
				onClose: () => setCreateModalOpen(false),
				title: isHi ? "नई टीम बनाएं" : "Create New Team",
				subtitle: isHi ? "अपना स्क्वाड बनाएं, सत्यापित खिलाड़ियों को जोड़ें और टूर्नामेंट में पंजीकरण करें।" : "Build your squad, invite verified players, and register for tournaments.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreateTeamSubmit,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
									children: isHi ? "टीम का नाम *" : "Team Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									minLength: 2,
									maxLength: 120,
									value: createDraft.name,
									onChange: (e) => setCreateDraft((d) => ({
										...d,
										name: e.target.value
									})),
									placeholder: isHi ? "उदा. रामपुर स्ट्राइकर्स" : "e.g. Rampur Strikers",
									className: `w-full min-h-[44px] px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500" : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"}`
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
								children: isHi ? "खेल *" : "Sport *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: createDraft.sportType,
								onChange: (e) => setCreateDraft((d) => ({
									...d,
									sportType: e.target.value
								})),
								className: `w-full min-h-[44px] px-3 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${isDarkArena ? "bg-[#0B111D] border-white/15 text-white" : "bg-slate-50 border-slate-200 text-slate-900"}`,
								children: SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: sp,
									children: sp
								}, sp))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
								children: isHi ? "शॉर्ट कोड (वैकल्पिक)" : "Short Code (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 8,
								value: createDraft.shortName,
								onChange: (e) => setCreateDraft((d) => ({
									...d,
									shortName: e.target.value.toUpperCase()
								})),
								placeholder: isHi ? "उदा. RPS" : "e.g. RPS",
								className: `w-full min-h-[44px] px-3.5 py-2 text-sm font-mono uppercase border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500" : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"}`
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
								children: isHi ? "शहर / गांव" : "City / Village"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 100,
								value: createDraft.city,
								onChange: (e) => setCreateDraft((d) => ({
									...d,
									city: e.target.value
								})),
								placeholder: isHi ? "उदा. मेरठ" : "e.g. Meerut",
								className: `w-full min-h-[44px] px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500" : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"}`
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
								children: isHi ? "कप्तान का नाम" : "Captain Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 120,
								value: createDraft.captainName,
								onChange: (e) => setCreateDraft((d) => ({
									...d,
									captainName: e.target.value
								})),
								placeholder: isHi ? "कप्तान का पूरा नाम" : "Captain full name",
								className: `w-full min-h-[44px] px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500" : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"}`
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
									children: isHi ? "टीम परिचय (वैकल्पिक)" : "Team Bio (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 3,
									maxLength: 600,
									value: createDraft.bio,
									onChange: (e) => setCreateDraft((d) => ({
										...d,
										bio: e.target.value
									})),
									placeholder: isHi ? "अपनी टीम, होम ग्राउंड या खेलने की शैली के बारे में बताएं..." : "Tell players about your squad, home ground, or playing style...",
									className: `w-full px-3.5 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#0B111D] border-white/15 text-white placeholder:text-slate-500" : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400"}`
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setCreateModalOpen(false),
							className: `min-h-[42px] px-4 py-2 rounded-xl border text-xs font-bold transition-all active:scale-[.97] ${isDarkArena ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
							children: isHi ? "रद्द करें" : "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: creatingTeam || createDraft.name.trim().length < 2,
							className: "min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-lg shadow-orange-600/20 disabled:opacity-60 transition-all active:scale-[.97]",
							children: creatingTeam ? isHi ? "बन रही है..." : "Creating..." : isHi ? "टीम बनाएं" : "Create Team"
						})]
					})]
				})
			})
		]
	});
}
export { TeamsPage };
