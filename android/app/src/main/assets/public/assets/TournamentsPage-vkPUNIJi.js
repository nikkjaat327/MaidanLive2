import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cr as ExternalLink, D as Trophy, Di as Bell, Dt as Radio, Mt as Play, Oi as BellRing, Q as SlidersHorizontal, Tr as Ellipsis, Wr as Clock, Xr as CircleX, a as X, bn as Lock, fi as ChartColumn, h as Users, hi as Calendar, ht as Search, jn as LayoutGrid, mn as MapPin, oi as ChevronRight, ri as CircleCheck, wt as RefreshCw, xr as Eye, zi as ArrowRight, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { n as scrollTabIntoSmartView } from "./smartTabScroll-CW_gIuob.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { u as buildTournamentUrl } from "./shareUrl-DbZ8Pzn8.js";
import { n as computeDateDrivenTournamentStatus, r as safeExternalUrl } from "./TournamentGalleryUploadField-CVWU_HkX.js";
import { $ as lookupLocalCoords, A as EmptyState, Ar as OfflineState, E as ShareContentModal, F as ImagePlaceholder, G as useNearMePreference, H as isNearMeActivePref, J as extractCoordsFromMapsUrl, K as useNearMeRanked, L as SportGlyph, Ot as useStreamsListQuery, Q as isValidLatLng, R as formatCompactCount, Tt as useTournamentsListQuery, U as matchesPreferredCity, V as renderCardSportGlyph, X as formatDistanceKm, Z as geocodePlaceAsync, a as buildPlayerRegistrationRedirectPath, d as Modal, ht as useFollowingFeedQuery, j as CardGridSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, ot as useMyPlayerSummaryQuery, q as calculateDistanceKm, s as hasCompletedPlayerId, z as formatTournamentDateRange } from "./index-DPk2Ckn0.js";
import { t as ShareButton } from "./ShareButton-Bz8DaFLJ.js";
import { t as PaymentProofViewerModal } from "./PaymentProofViewerModal-DJ4frm3Y.js";
import { t as ApplyTournamentModal } from "./ApplyTournamentModal-QzcXhf6L.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { r as resolveStreamThumbnailUrl } from "./youtube-9rLgtghM.js";
import { u as useMatchReminders } from "./imageOptimize-CM4IdrI7.js";
// src/assets/images/tournaments_trophy_hero_1797836384801.jpg
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var tournaments_trophy_hero_1797836384801_default = "/assets/tournaments_trophy_hero_1797836384801-BQjRqUv-.jpg";
// src/pages/customer/TournamentsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
var FEATURED_SPORTS = [
	"Cricket",
	"Kabaddi",
	"Football",
	"Volleyball"
];
function extractTournamentIdFromStream(stream) {
	const ref = stream.tournamentId;
	if (!ref) return "";
	if (typeof ref === "string") return ref;
	if (typeof ref === "object") {
		const obj = ref;
		return obj._id ? String(obj._id) : obj.id ? String(obj.id) : "";
	}
	return "";
}
function getHeroInitialTab(tabParam) {
	if (tabParam === "my-applications" || tabParam === "my-tournaments") return "my-tournaments";
	if (tabParam === "following") return "following";
	if (tabParam === "completed" || tabParam === "results") return "completed";
	return "all";
}
function TournamentsPage() {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const { isDarkArena } = useCustomerTheme();
	const { isTournamentReminded, toggleTournamentReminder } = useMatchReminders();
	const isOnline = useOnlineStatus();
	const { customerUser } = useAuth();
	const { customerScope, isCustomer } = useViewerScope();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const playerSummary = playerSummaryQuery.data ?? null;
	const [activeTab, setActiveTab] = (0, import_react.useState)(() => getHeroInitialTab(searchParams.get("tab")));
	const [expandLiveGrid, setExpandLiveGrid] = (0, import_react.useState)(false);
	const [showAllUpcoming, setShowAllUpcoming] = (0, import_react.useState)(false);
	const [moreSportsExpanded, setMoreSportsExpanded] = (0, import_react.useState)(false);
	const tournamentsQuery = useTournamentsListQuery();
	const streamsQuery = useStreamsListQuery();
	const followingQuery = useFollowingFeedQuery(isCustomer);
	const myApplicationsQuery = useQuery({
		queryKey: [
			"userPrivate",
			"tournamentApplications",
			customerScope
		],
		queryFn: () => platformOpsService.listMyTournamentApplications(),
		enabled: isCustomer,
		staleTime: CACHE_POLICIES.tournaments.staleTime,
		gcTime: CACHE_POLICIES.tournaments.gcTime
	});
	const tournaments = tournamentsQuery.data || [];
	const streams = streamsQuery.data || [];
	const followedTournaments = isCustomer ? followingQuery.data?.tournaments || [] : [];
	const myApplications = isCustomer ? myApplicationsQuery.data || [] : [];
	const loading = tournamentsQuery.isLoading && tournaments.length === 0;
	const appsLoading = myApplicationsQuery.isLoading && myApplications.length === 0;
	const followingLoading = followingQuery.isLoading && followedTournaments.length === 0;
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const queryError = error || (tournamentsQuery.isError ? extractApiError(tournamentsQuery.error, isHi ? "टूर्नामेंट लोड नहीं हो पाए।" : "Unable to load tournaments.") : null) || (myApplicationsQuery.isError ? extractApiError(myApplicationsQuery.error, isHi ? "आपके टूर्नामेंट आवेदन लोड नहीं हो पाए।" : "Unable to load your tournament applications.") : null);
	useScrollRestoration("tournaments", { ready: !loading && !appsLoading });
	const [searchTerm, setSearchTerm] = (0, import_react.useState)("");
	const [searchCoords, setSearchCoords] = (0, import_react.useState)(null);
	const [sportFilter, setSportFilter] = (0, import_react.useState)("");
	const [regFilter, setRegFilter] = (0, import_react.useState)("");
	const [filterModalOpen, setFilterModalOpen] = (0, import_react.useState)(false);
	const [chatShareTarget, setChatShareTarget] = (0, import_react.useState)(null);
	const nearMePref = useNearMePreference();
	const isNearMeActive = isNearMeActivePref(nearMePref);
	const [applyModalOpen, setApplyModalOpen] = (0, import_react.useState)(false);
	const [editingApplication, setEditingApplication] = (0, import_react.useState)(null);
	const [statusModalTarget, setStatusModalTarget] = (0, import_react.useState)(null);
	const [statusMode, setStatusMode] = (0, import_react.useState)("AUTO");
	const [statusValue, setStatusValue] = (0, import_react.useState)("UPCOMING");
	const [statusReason, setStatusReason] = (0, import_react.useState)("");
	const [savingStatus, setSavingStatus] = (0, import_react.useState)(false);
	const [docPreview, setDocPreview] = (0, import_react.useState)(null);
	const highlightId = searchParams.get("highlight") || "";
	const loadPublicTournaments = (0, import_react.useCallback)(async () => {
		await tournamentsQuery.refetch();
	}, [tournamentsQuery]);
	const extraSports = (0, import_react.useMemo)(() => {
		const featuredSet = new Set(FEATURED_SPORTS);
		const extras = /* @__PURE__ */ new Set();
		for (const sp of SPORT_OPTIONS) if (!featuredSet.has(sp)) extras.add(sp);
		for (const t of tournaments) {
			const sp = t.sportType?.trim();
			if (sp && !featuredSet.has(sp)) extras.add(sp);
		}
		for (const t of followedTournaments) {
			const sp = t.sportType?.trim();
			if (sp && !featuredSet.has(sp)) extras.add(sp);
		}
		return Array.from(extras);
	}, [tournaments, followedTournaments]);
	(0, import_react.useEffect)(() => {
		const tabParam = searchParams.get("tab");
		if (tabParam === "my-applications" || tabParam === "my-tournaments") setActiveTab("my-tournaments");
		else if (tabParam === "following") setActiveTab("following");
		else if (tabParam === "completed" || tabParam === "results") setActiveTab("completed");
		else if (!tabParam) setActiveTab("all");
		if (searchParams.get("apply") === "1") {
			if (!customerUser) {
				navigate("/login");
				return;
			}
			if (playerSummaryQuery.isPending) return;
			if (!hasCompletedPlayerId(playerSummary)) {
				navigate(buildPlayerRegistrationRedirectPath("/tournaments?apply=1", "tournament-create"), { replace: true });
				return;
			}
			setEditingApplication(null);
			setApplyModalOpen(true);
			const next = new URLSearchParams(searchParams);
			next.delete("apply");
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
	(0, import_react.useEffect)(() => {
		const socket = getSocketClient();
		const invalidateTournaments = () => {
			queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot });
			if (customerUser) queryClient.invalidateQueries({ queryKey: [
				"userPrivate",
				"tournamentApplications",
				customerScope
			] });
		};
		socket.on("tournament:updated", invalidateTournaments);
		const onNotif = (ev) => {
			if (!customerUser) return;
			const detail = ev.detail;
			if (detail?.portal !== "customer" || !detail.notification) return;
			const t = detail.notification.type;
			if (t === "TOURNAMENT_APPLICATION_APPROVED" || t === "TOURNAMENT_APPLICATION_UNDER_REVIEW" || t === "TOURNAMENT_APPLICATION_REJECTED" || t === "TOURNAMENT_FEE_REFUNDED" || t === "TOURNAMENT_PUBLISHED") invalidateTournaments();
		};
		window.addEventListener("maidanlive:notification", onNotif);
		return () => {
			socket.off("tournament:updated", invalidateTournaments);
			window.removeEventListener("maidanlive:notification", onNotif);
		};
	}, [
		customerUser,
		customerScope,
		queryClient
	]);
	(0, import_react.useEffect)(() => {
		const clean = searchTerm.trim();
		if (clean.length < 3) {
			setSearchCoords(null);
			return;
		}
		const local = lookupLocalCoords(clean);
		if (local) {
			setSearchCoords(local);
			return;
		}
		let cancelled = false;
		const timer = window.setTimeout(() => {
			geocodePlaceAsync(clean).then((coords) => {
				if (!cancelled) setSearchCoords(coords);
			});
		}, 350);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [searchTerm]);
	const isOrganizerOfTournament = (0, import_react.useCallback)((t) => {
		if (!t || !customerUser?.id) return false;
		const uid = String(customerUser.id);
		const extractRefId = (val) => {
			if (!val) return "";
			if (typeof val === "object") {
				const obj = val;
				return obj._id ? String(obj._id) : obj.id ? String(obj.id) : "";
			}
			return String(val);
		};
		return [
			t.publisherUserId,
			t.applicantUserId,
			t.createdBy
		].map(extractRefId).filter(Boolean).includes(uid);
	}, [customerUser?.id]);
	const openOrganizerStatusModal = (app) => {
		if (!isOrganizerOfTournament(app)) return;
		setStatusModalTarget(app);
		setStatusMode(app.statusOverrideMode || "AUTO");
		setStatusValue(app.status);
		setStatusReason(app.statusOverrideReason || "");
	};
	const handleSaveOrganizerStatus = async (e) => {
		e.preventDefault();
		if (!statusModalTarget || !isOrganizerOfTournament(statusModalTarget)) return;
		if (statusMode === "MANUAL" && statusReason.trim().length < 3) {
			setError("Please enter a reason (at least 3 characters) when overriding tournament status.");
			return;
		}
		try {
			setSavingStatus(true);
			setError(null);
			const updated = await entityService.updateTournamentStatus(statusModalTarget.id, {
				mode: statusMode,
				status: statusMode === "MANUAL" ? statusValue : void 0,
				reason: statusReason.trim() || (statusMode === "AUTO" ? "Restored automatic date-based schedule" : "")
			}, "customer");
			setStatusModalTarget(null);
			setSuccess(`Updated "${updated.name}" status to ${updated.status} (${updated.statusOverrideMode || statusMode}).`);
			await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot }), queryClient.invalidateQueries({ queryKey: [
				"userPrivate",
				"tournamentApplications",
				customerScope
			] })]);
		} catch (err) {
			setError(extractApiError(err, "Failed to update tournament status."));
		} finally {
			setSavingStatus(false);
		}
	};
	const switchTab = (nextTab) => {
		setActiveTab(nextTab);
		const next = new URLSearchParams(searchParams);
		if (nextTab === "all") {
			next.delete("tab");
			next.delete("highlight");
		} else if (nextTab === "my-tournaments") next.set("tab", "my-applications");
		else {
			next.set("tab", nextTab);
			next.delete("highlight");
		}
		setSearchParams(next, { replace: true });
	};
	const scrollToSection = (sectionId) => {
		if (activeTab !== "all") {
			switchTab("all");
			window.setTimeout(() => {
				document.getElementById(sectionId)?.scrollIntoView({
					behavior: "smooth",
					block: "start"
				});
			}, 80);
		} else document.getElementById(sectionId)?.scrollIntoView({
			behavior: "smooth",
			block: "start"
		});
	};
	const liveStreamInfoByTournament = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const s of streams) {
			if (s.status !== "LIVE") continue;
			const tid = extractTournamentIdFromStream(s);
			if (!tid) continue;
			const existing = map.get(tid);
			const viewers = s.viewerCountVisibility === "public" && typeof s.activeViewers === "number" ? s.activeViewers : 0;
			const stage = s.roundName?.trim() || (s.teamAName && s.teamBName ? `${s.teamAName} vs ${s.teamBName}` : s.matchTitle?.trim()) || "Live Match";
			const thumb = resolveStreamThumbnailUrl(s) || "";
			if (!existing) map.set(tid, {
				stream: s,
				totalViewers: Number.isFinite(viewers) ? viewers : 0,
				stageLabel: stage,
				coverUrl: thumb
			});
			else {
				existing.totalViewers += Number.isFinite(viewers) ? viewers : 0;
				if (!existing.coverUrl && thumb) existing.coverUrl = thumb;
			}
		}
		return map;
	}, [streams]);
	const filterTournamentsList = (0, import_react.useCallback)((source) => {
		const q = searchTerm.trim().toLowerCase();
		const rows = source.map((t) => {
			let locDist = null;
			if (searchCoords) {
				const targetCoords = isValidLatLng(t.latitude, t.longitude) ? {
					lat: t.latitude,
					lng: t.longitude
				} : extractCoordsFromMapsUrl(t.googleMapsUrl) || lookupLocalCoords(t.location);
				if (targetCoords) locDist = calculateDistanceKm(searchCoords, targetCoords);
			}
			return {
				t,
				locDist
			};
		}).filter(({ t, locDist }) => {
			if (sportFilter && t.sportType !== sportFilter) return false;
			if (regFilter === "open" && !(t.registrationOpen && t.status !== "COMPLETED")) return false;
			if (regFilter === "closed" && t.registrationOpen && t.status !== "COMPLETED") return false;
			if (q) {
				if (!`${t.name} ${t.location || ""} ${t.organizerName || ""} ${t.sportType || ""}`.toLowerCase().includes(q) && !(locDist !== null && locDist <= 60)) return false;
			}
			return true;
		});
		if (q && searchCoords && !isNearMeActive) rows.sort((a, b) => {
			const aExact = (a.t.location || "").toLowerCase().includes(q) ? 0 : 1;
			const bExact = (b.t.location || "").toLowerCase().includes(q) ? 0 : 1;
			if (aExact !== bExact) return aExact - bExact;
			if (a.locDist !== null && b.locDist !== null) return a.locDist - b.locDist;
			return 0;
		});
		return rows.map((r) => r.t);
	}, [
		searchTerm,
		searchCoords,
		sportFilter,
		regFilter,
		isNearMeActive
	]);
	const filteredPublicBase = (0, import_react.useMemo)(() => filterTournamentsList(tournaments), [filterTournamentsList, tournaments]);
	const filteredFollowingBase = (0, import_react.useMemo)(() => filterTournamentsList(followedTournaments), [filterTournamentsList, followedTournaments]);
	const rankedPublic = useNearMeRanked(filteredPublicBase, nearMePref, (t) => ({
		lat: t.latitude,
		lng: t.longitude,
		googleMapsUrl: t.googleMapsUrl,
		locationText: t.location
	})).ranked;
	const liveTournaments = (0, import_react.useMemo)(() => rankedPublic.filter(({ item }) => item.status === "ONGOING" || liveStreamInfoByTournament.has(item.id)), [rankedPublic, liveStreamInfoByTournament]);
	const upcomingTournaments = (0, import_react.useMemo)(() => rankedPublic.filter(({ item }) => item.status === "UPCOMING" && !liveStreamInfoByTournament.has(item.id)).sort((a, b) => {
		return (a.item.startDate ? new Date(a.item.startDate).getTime() : Number.MAX_SAFE_INTEGER) - (b.item.startDate ? new Date(b.item.startDate).getTime() : Number.MAX_SAFE_INTEGER);
	}), [rankedPublic, liveStreamInfoByTournament]);
	const completedTournaments = (0, import_react.useMemo)(() => rankedPublic.filter(({ item }) => item.status === "COMPLETED"), [rankedPublic]);
	const visibleUpcoming = showAllUpcoming ? upcomingTournaments : upcomingTournaments.slice(0, 6);
	const activeFilterCount = regFilter ? 1 : 0;
	const resetAllFilters = () => {
		setSearchTerm("");
		setSearchCoords(null);
		setSportFilter("");
		setRegFilter("");
	};
	const pendingAppsCount = myApplications.filter((a) => a.approvalStatus === "PENDING_VERIFICATION" || a.approvalStatus === "UNDER_REVIEW").length;
	const surfaceCard = isDarkArena ? "bg-[#111827] border-white/10 text-slate-100" : "bg-white border-slate-200 text-slate-900";
	const renderTournamentRowCard = (t, distanceKm, options) => {
		const reminded = isTournamentReminded(t.id);
		const teamCount = t.teamIds?.length || 0;
		const datesLabel = formatTournamentDateRange(t.startDate, t.endDate, isHi ? "तिथि जल्द" : "Dates TBA");
		const distanceBadge = distanceKm !== null ? isHi ? `${formatDistanceKm(distanceKm)} दूर` : `${formatDistanceKm(distanceKm)} away` : nearMePref.city && matchesPreferredCity(t.location, nearMePref.city) ? isHi ? "आपके पास" : "Near You" : "";
		const shareUrl = buildTournamentUrl(t.id);
		const firstPrizeSummary = t.prizes?.first?.amount?.trim() || t.prizes?.first?.label?.trim() || t.prizeMoney?.trim() || "";
		const startCountdownLabel = (() => {
			if (options?.isCompleted || t.status === "COMPLETED" || t.status === "ONGOING") return "";
			if (!t.startDate) return "";
			const sd = new Date(t.startDate);
			if (Number.isNaN(sd.getTime())) return "";
			const now = /* @__PURE__ */ new Date();
			const startDay = new Date(sd.getFullYear(), sd.getMonth(), sd.getDate()).getTime();
			const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
			const diffDays = Math.round((startDay - today) / 864e5);
			if (diffDays === 0) return isHi ? "आज" : "Today";
			if (diffDays === 1) return isHi ? "कल" : "Tomorrow";
			if (diffDays > 1 && diffDays <= 14) return isHi ? `${diffDays} दिन में` : `In ${diffDays}d`;
			return "";
		})();
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `group rounded-2xl border p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3.5 transition-all duration-200 hover:-translate-y-0.5 ${isDarkArena ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/50 shadow-lg shadow-black/25" : "bg-white border-slate-200/90 hover:border-[#FF6B00]/45 shadow-sm hover:shadow-md"}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: `/tournaments/${t.id}`,
				className: "flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-xl overflow-hidden border bg-[#0B1020] shrink-0 ${isDarkArena ? "border-white/10" : "border-slate-200/60"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
						src: t.logoUrl || t.galleryImages?.[0],
						alt: t.name,
						variant: "tournament",
						className: "w-full h-full object-cover"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1 space-y-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: `font-display text-sm sm:text-[15px] font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: t.name
								}),
								t.registrationOpen && t.status !== "COMPLETED" && !options?.isCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `hidden sm:inline-flex items-center text-[10px] font-bold shrink-0 ${isDarkArena ? "text-emerald-400" : "text-emerald-700"}`,
									children: ["· ", isHi ? "पंजीकरण खुला" : "Open"]
								}),
								startCountdownLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 tabular-nums ${isDarkArena ? "bg-[#FF6B00]/20 text-[#FF9B52]" : "bg-orange-50 text-[#EA580C]"}`,
									children: startCountdownLabel
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] sm:text-xs ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 font-semibold",
								children: [renderCardSportGlyph(t.sportType), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.sportType })]
							}), t.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 min-w-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 text-slate-400 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-[140px] sm:max-w-[210px]",
										children: t.location
									}),
									distanceBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `font-semibold tabular-nums shrink-0 ${isDarkArena ? "text-emerald-400" : "text-emerald-600"}`,
										children: ["· ", distanceBadge]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] sm:text-[11.5px] tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: datesLabel })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: teamCount > 0 ? isHi ? `${teamCount} टीमें` : `${teamCount} Team${teamCount === 1 ? "" : "s"}` : isHi ? "ओपन एंट्री" : "Open Entry" })]
								}),
								options?.isCompleted && firstPrizeSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 text-[#FF6B00] font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-[140px]",
										children: firstPrizeSummary
									})]
								})
							]
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center gap-1.5 shrink-0",
				children: options?.isCompleted || t.status === "COMPLETED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareButton, {
					variant: "card-icon",
					iconLabel: isHi ? "शेयर" : "Share",
					title: t.name,
					text: `${t.sportType} Tournament on MaidanLive`,
					url: shareUrl,
					onSendInChat: () => setChatShareTarget(t),
					shareCard: {
						type: "TOURNAMENT",
						title: t.name,
						sport: t.sportType,
						format: t.format,
						status: t.status,
						season: t.season,
						location: t.location,
						datesText: datesLabel,
						prizeMoney: t.prizeMoney,
						prizes: t.prizes,
						teamCount,
						logoUrl: t.logoUrl,
						shareUrl
					}
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: `/tournaments/${t.id}`,
					"aria-label": isHi ? "परिणाम देखें" : "View results",
					className: `w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${isDarkArena ? "bg-white/5 border-white/10 text-slate-300 hover:text-white hover:border-white/25" : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4" })
				})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareButton, {
					variant: "card-icon",
					iconLabel: isHi ? "शेयर" : "Share",
					title: t.name,
					text: `${t.sportType} Tournament on MaidanLive`,
					url: shareUrl,
					onSendInChat: () => setChatShareTarget(t),
					shareCard: {
						type: "TOURNAMENT",
						title: t.name,
						sport: t.sportType,
						format: t.format,
						status: t.status,
						season: t.season,
						location: t.location,
						datesText: datesLabel,
						prizeMoney: t.prizeMoney,
						prizes: t.prizes,
						teamCount,
						logoUrl: t.logoUrl,
						shareUrl
					}
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": reminded,
					"aria-label": reminded ? isHi ? "रिमाइंडर चालू है" : "Reminder enabled" : isHi ? "रिमाइंडर सेट करें" : "Remind me",
					title: reminded ? isHi ? "अलर्ट चालू" : "Alert On" : isHi ? "शुरू होने पर याद दिलाएं" : "Notify me before start",
					onClick: (e) => {
						e.preventDefault();
						e.stopPropagation();
						toggleTournamentReminder({
							id: t.id,
							name: t.name,
							sportType: t.sportType,
							startDate: t.startDate
						});
					},
					className: `w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center border transition-all active:scale-95 ${reminded ? isDarkArena ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300" : "bg-emerald-50 border-emerald-300 text-emerald-700" : isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF8A33] hover:bg-[#FF6B00]/25" : "bg-orange-50 border-orange-200/80 text-[#FF6B00] hover:bg-orange-100"}`,
					children: reminded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-4 h-4" })
				})] })
			})]
		}, t.id);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] min-h-[188px] sm:min-h-[228px] flex items-center shadow-lg",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: tournaments_trophy_hero_1797836384801_default,
						alt: isHi ? "टूर्नामेंट ट्रॉफी बैनर" : "Championship trophy banner",
						referrerPolicy: "no-referrer",
						className: "absolute inset-0 w-full h-full object-cover object-right sm:object-[78%_center]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute inset-0 pointer-events-none",
						style: { background: "linear-gradient(90deg, rgba(11,16,32,0.98) 0%, rgba(11,16,32,0.92) 38%, rgba(11,16,32,0.55) 62%, rgba(11,16,32,0.12) 100%)" }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-10 w-full p-5 sm:p-7 max-w-lg space-y-2.5 sm:space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF8A33]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रतिस्पर्धा" : "Compete" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.08] text-balance",
								children: isHi ? "टूर्नामेंट" : "Tournaments"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xs sm:max-w-sm",
								children: isHi ? "MaidanLive पर सत्यापित टूर्नामेंट, लाइव मैच और फ़िक्सचर देखें।" : "Explore verified tournaments, live matches, and schedules across MaidanLive."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-nowrap items-center gap-1.5 sm:gap-2 pt-1 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: (e) => {
											scrollTabIntoSmartView(e.currentTarget);
											scrollToSection("upcoming-tournaments-section");
										},
										className: "min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#131A2D]/85 hover:bg-[#1C2540] border border-white/15 backdrop-blur-sm text-[11px] sm:text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5 text-[#FF8A33] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "आगामी" : "Upcoming" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: (e) => {
											scrollTabIntoSmartView(e.currentTarget);
											scrollToSection("live-tournaments-section");
										},
										className: "min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#131A2D]/85 hover:bg-[#1C2540] border border-white/15 backdrop-blur-sm text-[11px] sm:text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 text-red-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव" : "Live" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: (e) => {
											scrollTabIntoSmartView(e.currentTarget);
											switchTab("completed");
										},
										className: `min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full border backdrop-blur-sm text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95 ${activeTab === "completed" ? "bg-[#FF6B00] border-[#FF6B00] text-white" : "bg-[#131A2D]/85 hover:bg-[#1C2540] border-white/15 text-white"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: `w-3.5 h-3.5 shrink-0 ${activeTab === "completed" ? "text-white" : "text-[#FF8A33]"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "परिणाम" : "Results" })]
									})
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				"aria-label": isHi ? "टूर्नामेंट श्रेणियां" : "Tournament views",
				className: `flex items-center justify-between border-b overflow-x-auto no-scrollbar scroll-smooth touch-pan-x ${isDarkArena ? "border-white/10" : "border-slate-200"}`,
				children: [
					{
						id: "all",
						label: isHi ? "सभी" : "All"
					},
					{
						id: "my-tournaments",
						label: isHi ? "मेरे टूर्नामेंट" : "My Tournaments",
						badge: pendingAppsCount > 0 ? pendingAppsCount : 0
					},
					{
						id: "following",
						label: isHi ? "फ़ॉलोइंग" : "Following"
					},
					{
						id: "completed",
						label: isHi ? "समाप्त" : "Completed"
					}
				].map((tab) => {
					const isActive = activeTab === tab.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: (e) => {
							switchTab(tab.id);
							scrollTabIntoSmartView(e.currentTarget);
						},
						className: `relative flex-1 min-w-fit min-h-[44px] px-3 sm:px-5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors ${isActive ? isDarkArena ? "text-white" : "text-slate-900" : isDarkArena ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-800"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label }),
							tab.badge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold font-mono inline-flex items-center justify-center leading-none",
								children: tab.badge
							}) : null,
							isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								className: "absolute bottom-0 inset-x-2 sm:inset-x-4 h-[3px] rounded-t-full bg-[#FF6B00]"
							})
						]
					}, tab.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: queryError,
				onDismiss: () => setError(null)
			}),
			(tournamentsQuery.isError || myApplicationsQuery.isError) && (tournaments.length > 0 || myApplications.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: `flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${isDarkArena ? "bg-red-500/10 border-red-400/30 text-red-200" : "bg-red-50 border-red-200 text-red-800"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "min-w-0 truncate",
					children: tournamentsQuery.isError ? isHi ? "ताज़ा टूर्नामेंट डेटा लोड नहीं हुआ — पुराना डेटा दिख रहा है।" : "Could not refresh tournaments — showing cached list." : isHi ? "ताज़ा आवेदन डेटा लोड नहीं हुआ।" : "Could not refresh your applications."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setError(null);
						if (tournamentsQuery.isError) tournamentsQuery.refetch();
						if (myApplicationsQuery.isError) myApplicationsQuery.refetch();
					},
					className: `shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition active:scale-95 ${isDarkArena ? "bg-red-500/20 text-red-100 hover:bg-red-500/30" : "bg-white border border-red-200 text-red-700 hover:bg-red-100"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पुनः प्रयास" : "Retry" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: success,
				onDismiss: () => setSuccess(null)
			}),
			activeTab === "my-tournaments" ? !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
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
							children: isHi ? "अपने टूर्नामेंट देखें" : "View Your Tournaments"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-xs sm:text-sm ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: isHi ? "अपने बनाए हुए टूर्नामेंट और आवेदन की स्थिति देखने के लिए साइन इन करें।" : "Sign in to manage tournaments you created and track application approvals."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login?next=%2Ftournaments%3Ftab%3Dmy-applications",
							className: "min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors",
							children: isHi ? "साइन इन करें" : "Sign In"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/register?next=%2Ftournaments%3Ftab%3Dmy-applications",
							className: `min-h-[42px] px-5 py-2 rounded-full border text-xs sm:text-sm font-bold inline-flex items-center transition-colors ${isDarkArena ? "border-white/20 text-white hover:bg-white/10" : "border-slate-300 text-slate-800 hover:bg-slate-50"}`,
							children: isHi ? "खाता बनाएं" : "Create Account"
						})]
					})
				]
			}) : appsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 3 }) : myApplications.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
				title: isHi ? "अभी तक कोई टूर्नामेंट आवेदन नहीं है" : "No tournament applications yet",
				description: isHi ? "टूर्नामेंट बनाने के लिए नेविगेशन बार में + बटन दबाएं और यहां अनुमोदन व जमा अपडेट ट्रैक करें।" : "Tap + in the navigation bar to create a tournament and track approval & deposit updates here."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4",
				children: myApplications.map((app) => {
					const isHighlighted = highlightId === app.id;
					const status = app.approvalStatus || "PENDING_VERIFICATION";
					const safeAadhaarDrive = safeExternalUrl(app.aadhaarDriveLink);
					const safeProofLink = safeExternalUrl(app.creationFeeProofLink);
					const aadhaarFileId = app.aadhaarDocFileId || app.aadhaarDocMeta?.fileId;
					const feeProofFileId = app.creationFeeProofFileId || app.creationFeeProofMeta?.fileId;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-2xl border p-4 sm:p-5 space-y-4 transition-all shadow-sm hover:shadow-lg ${surfaceCard} ${isHighlighted ? "border-[#FF6B00] ring-2 ring-orange-200" : isDarkArena ? "hover:border-white/20" : "hover:border-slate-300"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold uppercase text-[#FF6B00]",
												children: app.sportType
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												className: "text-slate-400",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `inline-flex items-center gap-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 shrink-0" }), app.location]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												className: "text-slate-400",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-500 tabular-nums inline-flex items-center gap-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 shrink-0" }),
													isHi ? "सबमिट:" : "Submitted",
													" ",
													new Date(app.createdAt).toLocaleDateString()
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-lg font-bold leading-snug",
										children: app.name
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 shrink-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `px-2 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 ${isDarkArena ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-700"}`,
											children: [
												app.status,
												" ·",
												" ",
												app.statusOverrideMode === "MANUAL" ? isHi ? "मैन्युअल" : "Manual" : isHi ? "ऑटो तिथियां" : "Auto Dates"
											]
										}),
										status === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${isDarkArena ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-800"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्वीकृत और लाइव" : "Approved & Live" })]
										}),
										status === "PENDING_VERIFICATION" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${isDarkArena ? "bg-amber-500/15 border-amber-400/30 text-amber-300" : "bg-amber-50 border-amber-200 text-amber-900"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सत्यापन लंबित" : "Pending Verification" })]
										}),
										status === "UNDER_REVIEW" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${isDarkArena ? "bg-indigo-500/15 border-indigo-400/30 text-indigo-300" : "bg-indigo-50 border-indigo-200 text-indigo-800"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "समीक्षाधीन" : "Under Review" })]
										}),
										status === "REJECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${isDarkArena ? "bg-red-500/15 border-red-400/30 text-red-300" : "bg-red-50 border-red-200 text-red-800"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अस्वीकृत" : "Rejected" })]
										})
									]
								})]
							}),
							app.reviewNotes && status !== "REJECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-3 rounded-xl border text-xs ${isDarkArena ? "bg-indigo-500/10 border-indigo-400/30 text-indigo-200" : "bg-indigo-50 border-indigo-200 text-indigo-900"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-bold",
									children: isHi ? "एडमिन समीक्षा नोट्स:" : "Admin Review Notes:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5",
									children: app.reviewNotes
								})]
							}),
							app.statusOverrideMode === "MANUAL" && app.statusOverrideReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-3 rounded-xl border text-xs ${isDarkArena ? "bg-amber-500/10 border-amber-400/30 text-amber-200" : "bg-amber-50 border-amber-200 text-amber-900"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold",
										children: isHi ? "मैन्युअल स्थिति कारण:" : "Manual Status Override Reason:"
									}),
									" ",
									app.statusOverrideReason
								]
							}),
							status === "REJECTED" && app.rejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `p-3 rounded-xl border text-xs ${isDarkArena ? "bg-red-500/10 border-red-400/30 text-red-200" : "bg-red-50 border-red-200 text-red-800"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-bold",
									children: isHi ? "एडमिन अस्वीकृति कारण:" : "Admin Rejection Reason:"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5",
									children: app.rejectionReason
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border rounded-xl p-3.5 ${isDarkArena ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-500 font-medium",
										children: isHi ? "संपर्क फ़ोन" : "Contact Phone"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold mt-0.5 tabular-nums",
										children: app.applicantPhone || "—"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-500 font-medium",
										children: isHi ? "आधार सत्यापन" : "Aadhaar Verification"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-1 flex flex-wrap items-center gap-2",
										children: aadhaarFileId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setDocPreview({
												title: `${isHi ? "आधार सत्यापन" : "Aadhaar Verification"} · ${app.name}`,
												fileUrlPath: `/v1/documents/${aadhaarFileId}`,
												fileName: app.aadhaarDocMeta?.fileName || "aadhaar-document",
												mimeTypeHint: app.aadhaarDocMeta?.mimeType || ""
											}),
											className: `inline-flex items-center gap-1 text-xs font-semibold hover:underline ${isDarkArena ? "text-blue-400" : "text-blue-600"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अपलोड आधार देखें" : "View Uploaded Aadhaar" })]
										}) : safeAadhaarDrive ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: safeAadhaarDrive,
											target: "_blank",
											rel: "noopener noreferrer",
											className: `inline-flex items-center gap-1 text-xs font-semibold hover:underline ${isDarkArena ? "text-blue-400" : "text-blue-600"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "Drive लिंक खोलें" : "Open Drive Link" })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500",
											children: "—"
										})
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-500 font-medium",
										children: isHi ? "सत्यापन शुल्क व रिफंड" : "Verification Fee & Refund"
									}), (app.creationFeeAmount || 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-0.5 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-semibold tabular-nums",
												children: [
													app.creationFeeCurrency || "INR",
													" ",
													app.creationFeeAmount,
													" ·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: isDarkArena ? "text-emerald-400" : "text-emerald-600",
														children: isHi ? "100% वापसी योग्य" : "100% Refundable"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-500",
												children: [
													isHi ? "रिफंड स्थिति:" : "Refund Status:",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold",
														children: (app.creationFeeRefundStatus || "HELD").replace(/_/g, " ")
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [feeProofFileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setDocPreview({
														title: `${isHi ? "भुगतान प्रमाण" : "Payment Proof"} · ${app.name}`,
														fileUrlPath: `/v1/documents/${feeProofFileId}`,
														fileName: app.creationFeeProofMeta?.fileName || "payment-proof",
														mimeTypeHint: app.creationFeeProofMeta?.mimeType || ""
													}),
													className: `inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${isDarkArena ? "text-blue-400" : "text-blue-600"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रमाण देखें" : "View Proof" })]
												}), safeProofLink && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: safeProofLink,
													target: "_blank",
													rel: "noopener noreferrer",
													className: `inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${isDarkArena ? "text-blue-400" : "text-blue-600"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रमाण लिंक" : "Proof Link" })]
												})]
											})
										]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-medium mt-0.5",
										children: isHi ? "कोई शुल्क नहीं" : "No fee required"
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-end gap-2 pt-1",
								children: [
									app.hasPendingPostApprovalEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold mr-auto",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "बदलाव एडमिन स्वीकृति के लिए लंबित" : "Edit Pending Admin Approval" })]
									}),
									status === "APPROVED" && isOrganizerOfTournament(app) && app.status === "UPCOMING" && (!app.startDate || new Date(app.startDate).getTime() > Date.now()) && (app.postApprovalEditCount || 0) < 1 && !app.hasPendingPostApprovalEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setEditingApplication(app);
											setApplyModalOpen(true);
										},
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-orange-300 bg-orange-50 text-[#EA580C] hover:bg-orange-100 transition-all active:scale-[.97]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "1-बार बदलाव करें" : "1-Time Pre-Start Edit" })]
									}),
									status === "APPROVED" && isOrganizerOfTournament(app) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openOrganizerStatusModal(app),
										className: `min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all active:scale-[.97] ${isDarkArena ? "border-indigo-400/35 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25" : "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्थिति बदलें" : "Change Status" })]
									}),
									status !== "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setEditingApplication(app);
											setApplyModalOpen(true);
										},
										className: `min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all active:scale-[.97] ${isDarkArena ? "border-white/15 bg-white/5 text-slate-100 hover:bg-white/10" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: status === "REJECTED" ? isHi ? "संपादित कर पुनः सबमिट करें" : "Edit & Resubmit" : isHi ? "आवेदन संपादित करें" : "Edit Application" })]
									}),
									status === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/tournaments/${app.id}`,
										className: `min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all active:scale-[.97] shadow-md ${isDarkArena ? "bg-[#FF6B00] text-white hover:bg-[#EA580C] shadow-orange-600/20" : "bg-slate-900 text-white hover:bg-slate-800 shadow-slate-950/20"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पब्लिक पेज खोलें" : "Open Public Page" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
									})
								]
							})
						]
					}, app.id);
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative flex-1 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "search",
									value: searchTerm,
									onChange: (e) => setSearchTerm(e.target.value),
									placeholder: isHi ? "टूर्नामेंट, आयोजक या शहर खोजें..." : "Search tournaments, organizers, city...",
									"aria-label": isHi ? "टूर्नामेंट, आयोजक या शहर खोजें" : "Search tournaments, organizers, city",
									className: `w-full min-h-[44px] pl-10 pr-9 rounded-full border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#111827] border-white/10 text-white placeholder:text-slate-400" : "bg-[#F3F5F8] border-slate-200/80 text-slate-900 placeholder:text-slate-400"}`
								}),
								searchTerm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setSearchTerm(""),
									"aria-label": isHi ? "खोज साफ़ करें" : "Clear search",
									className: `absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${isDarkArena ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-700"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setFilterModalOpen(true),
							"aria-label": isHi ? "पंजीकरण फ़िल्टर खोलें" : "Open filters",
							title: isHi ? "पंजीकरण स्थिति फ़िल्टर" : "Registration filter",
							className: `relative w-11 h-11 rounded-full border flex items-center justify-center shrink-0 transition-all active:scale-95 ${activeFilterCount > 0 ? isDarkArena ? "bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00] text-[#EA580C]" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-200 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4" }), activeFilterCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								className: "absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF6B00]"
							})]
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
								className: `min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${sportFilter === "" ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-bold leading-none whitespace-nowrap",
									children: isHi ? "सभी" : "All"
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
									className: `min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${active ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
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
									className: `min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${active ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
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
								className: `min-w-[76px] sm:min-w-[92px] flex-1 max-w-[140px] shrink-0 min-h-[58px] sm:min-h-[66px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${!moreSportsExpanded && extraSports.includes(sportFilter) ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/70 text-[#EA580C] shadow-xs" : isDarkArena ? "bg-[#111827] border-white/10 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
								children: [moreSportsExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { className: "w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-bold leading-none whitespace-nowrap",
									children: moreSportsExpanded ? isHi ? "कम" : "Less" : !moreSportsExpanded && extraSports.includes(sportFilter) ? sportFilter === "Other" ? isHi ? "अन्य" : "Other" : sportFilter : isHi ? "अधिक" : "More"
								})]
							})
						]
					}),
					(regFilter || isNearMeActive) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 text-xs",
						children: [regFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setRegFilter(""),
							className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold transition-colors ${isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF8A33] hover:bg-[#FF6B00]/25" : "bg-orange-50 border-orange-200 text-[#EA580C] hover:bg-orange-100"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: regFilter === "open" ? isHi ? "पंजीकरण खुला" : "Registration Open" : isHi ? "पंजीकरण बंद" : "Registration Closed" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3 h-3" })]
						}), isNearMeActive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-semibold ${isDarkArena ? "bg-white/5 border-white/10 text-slate-300" : "bg-slate-100 border-slate-200 text-slate-600"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "नज़दीक से दूर" : "Near to far" })]
						})]
					}),
					activeTab === "following" ? !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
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
									children: isHi ? "फ़ॉलो किए गए टूर्नामेंट" : "Followed Tournaments"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-xs sm:text-sm ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: isHi ? "अपने पसंदीदा टूर्नामेंट और लाइव अपडेट देखने के लिए साइन इन करें।" : "Sign in to see tournaments you follow and never miss a match."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/login?next=%2Ftournaments%3Ftab%3Dfollowing",
								className: "min-h-[42px] px-5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center transition-colors",
								children: isHi ? "साइन इन करें" : "Sign In"
							})
						]
					}) : followingLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 3 }) : filteredFollowingBase.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						variant: "tournaments",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
						title: followedTournaments.length === 0 ? isHi ? "अभी कोई फ़ॉलो किया गया टूर्नामेंट नहीं" : "No followed tournaments yet" : isHi ? "फ़िल्टर से कोई टूर्नामेंट नहीं मिला" : "No followed tournaments match your filters",
						description: followedTournaments.length === 0 ? isHi ? "किसी भी टूर्नामेंट को खोलकर फ़ॉलो करें ताकि वह यहाँ दिखे।" : "Open any tournament and tap Follow to keep it pinned right here." : isHi ? "अपना खोज शब्द या फ़िल्टर बदलकर देखें।" : "Try clearing your search, sport, or registration filter."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-3.5",
						children: filteredFollowingBase.map((t) => renderTournamentRowCard(t, null, { isCompleted: t.status === "COMPLETED" }))
					}) : activeTab === "completed" ? loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 4 }) : !isOnline && tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void loadPublicTournaments() }) : queryError && tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
						message: queryError,
						onRetry: () => void loadPublicTournaments()
					}) : completedTournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						variant: "tournaments",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
						title: isHi ? "कोई समाप्त टूर्नामेंट नहीं मिला" : "No completed tournaments found",
						description: isHi ? "खोज या खेल फ़िल्टर बदलकर देखें।" : "Try adjusting your search or sport filter to view completed results."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-between gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: `font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									isHi ? "समाप्त टूर्नामेंट" : "Completed Tournaments",
									" (",
									completedTournaments.length,
									")"
								] })]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-3.5",
							children: completedTournaments.map(({ item: t, distanceKm }) => renderTournamentRowCard(t, distanceKm, { isCompleted: true }))
						})]
					}) : loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 4 }) : !isOnline && tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void loadPublicTournaments() }) : queryError && tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
						message: queryError,
						onRetry: () => void loadPublicTournaments()
					}) : liveTournaments.length === 0 && upcomingTournaments.length === 0 && completedTournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						variant: "tournaments",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
						title: tournaments.length === 0 ? isHi ? "अभी कोई टूर्नामेंट नहीं बना है" : "No tournaments created yet" : isHi ? "कोई मिलता-जुलता टूर्नामेंट नहीं मिला" : "No matching tournaments",
						description: tournaments.length === 0 ? isHi ? "MaidanLive पर सत्यापित और प्रकाशित टूर्नामेंट यहाँ दिखेंगे।" : "Tournaments verified and published on MaidanLive will appear here." : isHi ? "अपना खोज शब्द, शहर, खेल या पंजीकरण फ़िल्टर बदलकर देखें।" : "Try adjusting your search, city, sport, or registration filter."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							id: "live-tournaments-section",
							className: "scroll-mt-20 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: `font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4 text-red-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "tabular-nums",
										children: [
											isHi ? "लाइव टूर्नामेंट" : "Live Tournaments",
											" (",
											liveTournaments.length,
											")"
										]
									})]
								}), liveTournaments.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setExpandLiveGrid((v) => !v),
									className: "text-xs sm:text-sm font-bold text-[#FF6B00] hover:text-[#EA580C] inline-flex items-center gap-1 whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: expandLiveGrid ? isHi ? "कम दिखाएं" : "Show Less" : isHi ? "सभी देखें" : "See All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
								})]
							}), liveTournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `rounded-2xl border p-4 text-xs sm:text-sm ${isDarkArena ? "bg-[#111827] border-white/10 text-slate-400" : "bg-white border-slate-200 text-slate-500"}`,
								children: isHi ? "अभी कोई लाइव टूर्नामेंट नहीं चल रहा है। आगामी टूर्नामेंट नीचे देखें।" : "No tournaments are live right now. Check upcoming tournaments below."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: expandLiveGrid ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5" : "flex overflow-x-auto no-scrollbar gap-3.5 pb-1 snap-x snap-mandatory",
								children: liveTournaments.map(({ item: t, distanceKm }, idx) => {
									const liveInfo = liveStreamInfoByTournament.get(t.id);
									const viewerCount = liveInfo && liveInfo.totalViewers > 0 ? liveInfo.totalViewers : (t.followersCount || 0) > 0 ? t.followersCount || 0 : 0;
									const backdropUrl = liveInfo?.coverUrl || t.galleryImages?.[0] || "";
									const teamCount = t.teamIds?.length || 0;
									const stageText = liveInfo?.stageLabel || (isHi ? "लाइव जारी" : "Live Action");
									const isFeatured = idx === 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/tournaments/${t.id}`,
										className: `group relative rounded-2xl overflow-hidden bg-[#0B1020] min-h-[178px] sm:min-h-[188px] flex flex-col justify-between p-3 snap-start transition-transform duration-200 hover:-translate-y-0.5 ${expandLiveGrid ? "w-full" : "w-[82vw] max-w-[330px] sm:w-[340px] shrink-0"} ${isFeatured ? "border-2 border-[#FF6B00] shadow-lg shadow-orange-600/20" : "border border-white/15 shadow-md"}`,
										children: [
											backdropUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: backdropUrl,
												alt: t.name,
												referrerPolicy: "no-referrer",
												className: "absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												"aria-hidden": "true",
												className: "absolute inset-0 bg-gradient-to-br from-[#0F2440] via-[#0B1528] to-[#0A0E1A]"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												"aria-hidden": "true",
												className: "absolute inset-0 bg-gradient-to-t from-[#060912]/95 via-[#091120]/65 to-[#060912]/45"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative z-10 flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-600 text-white text-[10.5px] font-extrabold tracking-wide shadow",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-2.5 h-2.5 fill-current" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव" : "LIVE" })]
												}), viewerCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 text-white text-[10.5px] font-bold tabular-nums",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3 text-slate-200" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatCompactCount(viewerCount) })]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative z-10 flex items-center gap-3 my-2.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-white/20 bg-[#0B1020]/90 shrink-0 shadow-md",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
															src: t.logoUrl,
															alt: t.name,
															variant: "tournament",
															className: "w-full h-full object-cover"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0 flex-1 space-y-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "font-display text-sm sm:text-base font-extrabold text-white truncate leading-tight",
															children: t.name
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-200",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "inline-flex items-center gap-1 font-semibold",
																	children: [renderCardSportGlyph(t.sportType), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.sportType })]
																}),
																t.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "inline-flex items-center gap-1 min-w-0 text-slate-300",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "truncate max-w-[125px]",
																		children: t.location
																	})]
																}),
																distanceKm !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-emerald-300 font-semibold tabular-nums",
																	children: formatDistanceKm(distanceKm)
																})
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "w-7 h-7 rounded-full bg-black/45 border border-white/20 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4" })
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative z-10 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-white",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1.5 min-w-0 truncate",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															"aria-hidden": "true",
															className: "w-2 h-2 rounded-full bg-red-500 shrink-0"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "truncate",
															children: stageText
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														className: "w-px h-3.5 bg-white/20 shrink-0"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1.5 shrink-0 tabular-nums",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 text-[#FF8A33]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: teamCount > 0 ? `${teamCount} ${isHi ? "टीमें" : "Teams"}` : isHi ? "ओपन" : "Open" })]
													})
												]
											})
										]
									}, t.id);
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							id: "upcoming-tournaments-section",
							className: "scroll-mt-20 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: `font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "tabular-nums",
										children: [
											isHi ? "आगामी टूर्नामेंट" : "Upcoming Tournaments",
											" (",
											upcomingTournaments.length,
											")"
										]
									})]
								}), upcomingTournaments.length > 6 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowAllUpcoming((v) => !v),
									className: "text-xs sm:text-sm font-bold text-[#FF6B00] hover:text-[#EA580C] inline-flex items-center gap-1 whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAllUpcoming ? isHi ? "कम दिखाएं" : "Show Less" : isHi ? "सभी देखें" : "See All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
								})]
							}), upcomingTournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `rounded-2xl border p-4 text-xs sm:text-sm ${isDarkArena ? "bg-[#111827] border-white/10 text-slate-400" : "bg-white border-slate-200 text-slate-500"}`,
								children: isHi ? "कोई आगामी टूर्नामेंट नहीं मिला।" : "No upcoming tournaments match your current search or filter."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3.5",
								children: visibleUpcoming.map(({ item: t, distanceKm }) => renderTournamentRowCard(t, distanceKm))
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApplyTournamentModal, {
				open: applyModalOpen,
				onClose: () => {
					setApplyModalOpen(false);
					setEditingApplication(null);
				},
				initialApplication: editingApplication,
				mode: editingApplication?.approvalStatus === "APPROVED" ? "post_approval_edit" : editingApplication ? "edit" : "create",
				draftUserId: customerUser?.id || "anon",
				defaultApplicantName: customerUser?.name || "",
				defaultApplicantPhone: customerUser?.phone || "",
				onPlayerIdRequired: () => {
					navigate(buildPlayerRegistrationRedirectPath("/tournaments?apply=1", "tournament-create"));
				},
				onSuccess: (_created, msg) => {
					setSuccess(msg);
					queryClient.invalidateQueries({ queryKey: [
						"userPrivate",
						"tournamentApplications",
						customerScope
					] });
					switchTab("my-tournaments");
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: filterModalOpen,
				onClose: () => setFilterModalOpen(false),
				title: isHi ? "टूर्नामेंट फ़िल्टर" : "Filter Tournaments",
				subtitle: isHi ? "पंजीकरण स्थिति के आधार पर फ़िल्टर करें" : "Filter tournaments by registration state",
				maxWidthClass: "max-w-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: isHi ? "टीम पंजीकरण स्थिति" : "Registration State"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 gap-2",
							children: [
								{
									value: "",
									label: isHi ? "सभी पंजीकरण स्थितियां" : "All Registration States"
								},
								{
									value: "open",
									label: isHi ? "पंजीकरण खुला" : "Registration Open"
								},
								{
									value: "closed",
									label: isHi ? "पंजीकरण बंद" : "Registration Closed"
								}
							].map((opt) => {
								const selected = regFilter === opt.value;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setRegFilter(opt.value),
									className: `min-h-[46px] px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-between transition-all active:scale-[0.99] ${selected ? isDarkArena ? "bg-[#FF6B00]/18 border-[#FF6B00] text-[#FF9B52] font-bold shadow-xs" : "bg-orange-50 border-[#FF6B00] text-[#EA580C] font-bold shadow-xs" : isDarkArena ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/20" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label }), selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0 text-[#FF6B00]" })]
								}, opt.value || "all");
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center justify-between gap-2.5 pt-3 border-t ${isDarkArena ? "border-white/10" : "border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: resetAllFilters,
							className: `min-h-[42px] px-4 py-2 text-xs font-bold border rounded-xl transition-all active:scale-[.97] ${isDarkArena ? "text-slate-200 bg-white/10 hover:bg-white/15 border-white/10" : "text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200"}`,
							children: isHi ? "रीसेट करें" : "Reset"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setFilterModalOpen(false),
							className: "min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-[#FF6B00] hover:bg-[#EA580C] rounded-xl shadow-md shadow-orange-600/20 transition-all active:scale-[.97]",
							children: isHi ? `परिणाम देखें (${rankedPublic.length})` : `Show ${rankedPublic.length} Results`
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(statusModalTarget && isOrganizerOfTournament(statusModalTarget)),
				onClose: () => setStatusModalTarget(null),
				title: `${isHi ? "आयोजक स्थिति नियंत्रण" : "Organizer Status Control"} · ${statusModalTarget?.name || ""}`,
				subtitle: isHi ? "तिथियों के अनुसार स्थिति स्वतः अपडेट होती है, या स्पष्ट कारण के साथ मैन्युअल रूप से बदलें।" : "Status updates automatically by dates, or override manually with a clear reason.",
				maxWidthClass: "max-w-lg",
				children: statusModalTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveOrganizerStatus,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-3 rounded-xl border text-xs space-y-1.5 ${isDarkArena ? "bg-white/5 border-white/10 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-700"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold",
									children: isHi ? "निर्धारित तिथियां:" : "Schedule Dates:"
								}),
								" ",
								statusModalTarget.startDate ? new Date(statusModalTarget.startDate).toLocaleDateString() : isHi ? "प्रारंभ तिथि नहीं" : "No start date",
								" ",
								statusModalTarget.endDate ? `– ${new Date(statusModalTarget.endDate).toLocaleDateString()}` : ""
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold",
									children: isHi ? "तिथि-आधारित स्थिति:" : "Date-Computed Status:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: computeDateDrivenTournamentStatus(statusModalTarget.startDate, statusModalTarget.endDate) || (isHi ? "पर्याप्त तिथियां नहीं (वर्तमान बनी रहेगी)" : "Not enough dates (keeps current)")
								})
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStatusMode("AUTO"),
								className: `min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${statusMode === "AUTO" ? isDarkArena ? "bg-white text-slate-950 border-white shadow-md" : "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-950/20" : isDarkArena ? "bg-white/5 text-slate-200 border-white/10 hover:bg-white/10" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "ऑटो (तिथि अनुसार)" : "Auto (By Dates)" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStatusMode("MANUAL"),
								className: `min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${statusMode === "MANUAL" ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white border-transparent shadow-lg shadow-orange-600/20" : isDarkArena ? "bg-white/5 text-slate-200 border-white/10 hover:bg-white/10" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मैन्युअल बदलाव" : "Manual Override" })]
							})]
						}),
						statusMode === "MANUAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
							children: isHi ? "नई स्थिति *" : "New Status *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: statusValue,
							onChange: (e) => setStatusValue(e.target.value),
							className: `w-full min-h-[44px] px-3 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${isDarkArena ? "border-white/15 bg-[#0B111D] text-white" : "border-slate-200 bg-slate-50 text-slate-900"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "UPCOMING",
									children: isHi ? "आगामी (UPCOMING)" : "UPCOMING"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ONGOING",
									children: isHi ? "लाइव / जारी (ONGOING)" : "ONGOING (Running)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "COMPLETED",
									children: isHi ? "समाप्त (COMPLETED)" : "COMPLETED"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: `block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
							children: statusMode === "MANUAL" ? isHi ? "बदलाव का कारण *" : "Reason for Change *" : isHi ? "नोट (वैकल्पिक)" : "Note (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							required: statusMode === "MANUAL",
							value: statusReason,
							onChange: (e) => setStatusReason(e.target.value),
							placeholder: statusMode === "MANUAL" ? isHi ? "उदा. बारिश के कारण स्थगित, या फ़ाइनल समय बदला" : "e.g. Postponed due to rain, or finals rescheduled" : isHi ? "उदा. स्वचालित तिथि-आधारित शेड्यूल फिर से शुरू" : "e.g. Resuming automatic date-based schedule",
							className: `w-full px-3 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${isDarkArena ? "border-white/15 bg-[#0B111D] text-white placeholder:text-slate-500" : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400"}`
						})] }),
						statusModalTarget.statusHistory && statusModalTarget.statusHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `space-y-1.5 max-h-32 overflow-y-auto border-t pt-3 ${isDarkArena ? "border-white/10" : "border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "हालिया स्थिति इतिहास" : "Recent Status History"
							}), statusModalTarget.statusHistory.slice().reverse().slice(0, 4).map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `text-[11px] border rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 ${isDarkArena ? "bg-white/5 border-white/10 text-slate-200" : "bg-slate-50 border-slate-200 text-slate-700"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-w-0 truncate",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: h.status }),
										" (",
										h.mode,
										") · ",
										h.reason
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 shrink-0",
									children: new Date(h.changedAt).toLocaleDateString()
								})]
							}, `${h.changedAt}-${i}`))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setStatusModalTarget(null),
								className: `min-h-[42px] px-4 py-2 text-xs font-bold border rounded-xl transition-all active:scale-[.97] ${isDarkArena ? "text-slate-200 bg-white/5 border-white/15 hover:bg-white/10" : "text-slate-700 bg-white border-slate-300 hover:bg-slate-50"}`,
								children: isHi ? "रद्द करें" : "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingStatus,
								className: "min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#FF6B00] to-[#EA580C] rounded-xl hover:opacity-95 shadow-lg shadow-orange-600/20 disabled:opacity-50 transition-all active:scale-[.97]",
								children: savingStatus ? isHi ? "सहेजा जा रहा है..." : "Saving..." : isHi ? "स्थिति सहेजें" : "Save Status"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentProofViewerModal, {
				open: Boolean(docPreview),
				onClose: () => setDocPreview(null),
				title: docPreview?.title || "Document Preview",
				fileUrlPath: docPreview?.fileUrlPath || "",
				fileName: docPreview?.fileName,
				mimeTypeHint: docPreview?.mimeTypeHint,
				portal: "customer"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareContentModal, {
				open: Boolean(chatShareTarget),
				onClose: () => setChatShareTarget(null),
				payload: chatShareTarget ? {
					mode: "tournament",
					tournamentId: chatShareTarget.id,
					name: chatShareTarget.name,
					sportType: chatShareTarget.sportType
				} : null
			})
		]
	});
}
export { TournamentsPage };
