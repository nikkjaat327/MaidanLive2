import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Di as Bell, Dt as Radio, Gn as History, Mt as Play, Oi as BellRing, Q as SlidersHorizontal, Tr as Ellipsis, Wr as Clock, a as X, bn as Lock, hi as Calendar, ht as Search, li as Check, lt as Share2, mn as MapPin, wt as RefreshCw, xr as Eye, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as scrollTabIntoSmartView } from "./smartTabScroll-CW_gIuob.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as live_broadcasts_hero_branded_1798034995121_default } from "./live_broadcasts_hero_branded_1798034995121-DXEYSKxt.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { _ as setCachedViewerData, h as getCachedViewerData, i as retainFeedRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { A as EmptyState, Ar as OfflineState, B as getHeroScoreParts, F as ImagePlaceholder, G as useNearMePreference, H as isNearMeActivePref, K as useNearMeRanked, Nr as usePullToRefresh, Ot as useStreamsListQuery, R as formatCompactCount, Vt as TeamAvatar, j as CardGridSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus } from "./index-qbwMYAnc.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { r as resolveStreamThumbnailUrl } from "./youtube-9rLgtghM.js";
import { d as usePreferredSport, u as useMatchReminders } from "./imageOptimize-CM4IdrI7.js";
// src/pages/customer/LiveStreamsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getShortTeamCode(name, fallback = "TM") {
	const cleaned = (name || "").trim();
	if (!cleaned) return fallback;
	const words = cleaned.split(/\s+/).filter(Boolean);
	if (words.length >= 2 && cleaned.length > 6) return words.slice(0, 3).map((w) => w[0]?.toUpperCase() || "").join("");
	return cleaned.slice(0, 4).toUpperCase();
}
var QUICK_SPORTS = [
	"Cricket",
	"Kabaddi",
	"Football",
	"Volleyball"
];
function getDateParts(iso, isHi = false) {
	if (!iso) return {
		day: "--",
		month: isHi ? "तय नहीं" : "TBA",
		tag: isHi ? "जल्द" : "Soon",
		isToday: false,
		countdown: "",
		time: isHi ? "समय जल्द" : "TBA"
	};
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return {
		day: "--",
		month: isHi ? "तय नहीं" : "TBA",
		tag: isHi ? "जल्द" : "Soon",
		isToday: false,
		countdown: "",
		time: isHi ? "समय जल्द" : "TBA"
	};
	const now = /* @__PURE__ */ new Date();
	const isToday = d.toDateString() === now.toDateString();
	const tomorrow = new Date(now);
	tomorrow.setDate(now.getDate() + 1);
	const isTomorrow = d.toDateString() === tomorrow.toDateString();
	const tag = isToday ? isHi ? "आज" : "Today" : isTomorrow ? isHi ? "कल" : "Tomorrow" : d.toLocaleDateString(isHi ? "hi-IN" : void 0, { weekday: "short" });
	let countdown = "";
	const diffMs = d.getTime() - now.getTime();
	if (diffMs > 0 && diffMs <= 864e5) {
		const totalMins = Math.round(diffMs / 6e4);
		const hrs = Math.floor(totalMins / 60);
		const mins = totalMins % 60;
		if (totalMins <= 5) countdown = isHi ? "अभी शुरू" : "Starting";
		else if (hrs === 0) countdown = isHi ? `${mins} मि में` : `In ${mins}m`;
		else if (mins === 0) countdown = isHi ? `${hrs} घं में` : `In ${hrs}h`;
		else countdown = isHi ? `${hrs}घं ${mins}मि में` : `In ${hrs}h ${mins}m`;
	}
	return {
		day: String(d.getDate()),
		month: d.toLocaleDateString(isHi ? "hi-IN" : void 0, { month: "short" }),
		tag,
		isToday,
		countdown,
		time: d.toLocaleTimeString(isHi ? "hi-IN" : void 0, {
			hour: "numeric",
			minute: "2-digit"
		})
	};
}
function LiveStreamsPage() {
	const isOnline = useOnlineStatus();
	const { t, language } = useLanguage();
	const isHi = language === "hi";
	const { isDarkArena } = useCustomerTheme();
	const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
	const isAuthenticated = Boolean(customerUser || adminUser);
	const authLoading = customerLoading || adminLoading;
	const cachedStreams = (0, import_react.useMemo)(() => getCachedViewerData("live_streams_list_v1"), []);
	const { preferredSport, setPreferredSport } = usePreferredSport();
	const { isReminded, toggleReminder } = useMatchReminders();
	const sportFilter = preferredSport || "ALL";
	const setSportFilter = (next) => setPreferredSport(next);
	const [search, setSearch] = (0, import_react.useState)("");
	const [filterOpen, setFilterOpen] = (0, import_react.useState)(false);
	const [searchParams] = useSearchParams();
	const initialViewParam = searchParams.get("view");
	const [heroView, setHeroView] = (0, import_react.useState)(initialViewParam === "live" ? "LIVE" : initialViewParam === "upcoming" ? "UPCOMING" : "ALL");
	const [expandLiveGrid, setExpandLiveGrid] = (0, import_react.useState)(false);
	const [showAllUpcoming, setShowAllUpcoming] = (0, import_react.useState)(initialViewParam === "upcoming");
	const [copiedStreamId, setCopiedStreamId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const viewParam = searchParams.get("view");
		if (viewParam === "live") setHeroView("LIVE");
		else if (viewParam === "upcoming") {
			setHeroView("UPCOMING");
			setShowAllUpcoming(true);
		}
	}, [searchParams]);
	const nearMePref = useNearMePreference();
	const isNearMeActive = isNearMeActivePref(nearMePref);
	const [errorDismissed, setErrorDismissed] = (0, import_react.useState)(false);
	const streamsQuery = useStreamsListQuery();
	const streams = streamsQuery.data || cachedStreams || [];
	const loading = streamsQuery.isPending && streams.length === 0;
	const error = !errorDismissed && streamsQuery.isError && streams.length === 0 ? extractApiError(streamsQuery.error, isHi ? "लाइव स्ट्रीम लोड नहीं हो सकी।" : "Failed to load live streams.") : null;
	(0, import_react.useEffect)(() => {
		if (streamsQuery.data) setCachedViewerData("live_streams_list_v1", streamsQuery.data);
	}, [streamsQuery.data]);
	const fetchStreams = (0, import_react.useCallback)(async () => {
		setErrorDismissed(false);
		await streamsQuery.refetch();
	}, [streamsQuery]);
	usePullToRefresh(fetchStreams);
	useScrollRestoration(`live_streams:${sportFilter}:${heroView}`, { ready: !loading });
	(0, import_react.useEffect)(() => {
		if (!filterOpen) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape") setFilterOpen(false);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [filterOpen]);
	(0, import_react.useEffect)(() => {
		const socket = getSocketClient();
		const releaseFeed = retainFeedRoom();
		let hasConnectedOnce = socket.connected;
		const handleConnect = () => {
			if (hasConnectedOnce) streamsQuery.refetch();
			hasConnectedOnce = true;
		};
		socket.on("connect", handleConnect);
		return () => {
			releaseFeed();
			socket.off("connect", handleConnect);
		};
	}, [streamsQuery]);
	const matchesSearchAndSport = (0, import_react.useCallback)((s) => {
		if (sportFilter !== "ALL" && s.gameName !== sportFilter) return false;
		if (search.trim()) {
			const q = search.toLowerCase();
			if (![
				s.matchTitle,
				s.teamAName,
				s.teamBName,
				s.tournamentName,
				s.location,
				s.gameName
			].join(" ").toLowerCase().includes(q)) return false;
		}
		return true;
	}, [sportFilter, search]);
	const getStreamGeoTarget = (0, import_react.useCallback)((s) => {
		const venueObj = typeof s.venueId === "object" && s.venueId ? s.venueId : null;
		return {
			lat: venueObj?.latitude ?? null,
			lng: venueObj?.longitude ?? null,
			locationText: s.location || (venueObj ? `${venueObj.name} ${venueObj.city}` : "")
		};
	}, []);
	const liveBase = (0, import_react.useMemo)(() => streams.filter((s) => s.status === "LIVE" && matchesSearchAndSport(s)), [streams, matchesSearchAndSport]);
	const upcomingBase = (0, import_react.useMemo)(() => streams.filter((s) => s.status === "UPCOMING" && matchesSearchAndSport(s)).sort((a, b) => {
		return (a.matchDate ? new Date(a.matchDate).getTime() : Number.MAX_SAFE_INTEGER) - (b.matchDate ? new Date(b.matchDate).getTime() : Number.MAX_SAFE_INTEGER);
	}), [streams, matchesSearchAndSport]);
	const liveEntries = useNearMeRanked(liveBase, nearMePref, getStreamGeoTarget).ranked;
	const upcomingEntries = useNearMeRanked(upcomingBase, nearMePref, getStreamGeoTarget).ranked;
	const upcomingTodayEntries = (0, import_react.useMemo)(() => {
		const todayStr = (/* @__PURE__ */ new Date()).toDateString();
		return upcomingEntries.filter(({ item }) => {
			if (!item.matchDate) return false;
			const d = new Date(item.matchDate);
			return !Number.isNaN(d.getTime()) && d.toDateString() === todayStr;
		});
	}, [upcomingEntries]);
	const visibleUpcomingEntries = showAllUpcoming ? upcomingEntries : upcomingTodayEntries.length > 0 ? upcomingTodayEntries : upcomingEntries.slice(0, 5);
	const upcomingHeadingLabel = !showAllUpcoming && upcomingTodayEntries.length > 0 ? `${t("home.upcomingToday", "Upcoming Today")} (${upcomingTodayEntries.length})` : `${t("live.upcoming", "Upcoming")} (${upcomingEntries.length})`;
	const showLiveSection = heroView === "ALL" || heroView === "LIVE";
	const showUpcomingSection = heroView === "ALL" || heroView === "UPCOMING";
	const scrollToSection = (id) => {
		window.setTimeout(() => {
			document.getElementById(id)?.scrollIntoView({
				behavior: "smooth",
				block: "start"
			});
		}, 60);
	};
	const handleQuickShareStream = async (e, stream) => {
		e.preventDefault();
		e.stopPropagation();
		const url = `${window.location.origin}/live/${stream.id}`;
		const title = stream.matchTitle || `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`;
		try {
			if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
				await navigator.share({
					title,
					text: `${title} · MaidanLive`,
					url
				});
				return;
			}
		} catch {}
		try {
			if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(url);
				setCopiedStreamId(stream.id);
				window.setTimeout(() => {
					setCopiedStreamId((prev) => prev === stream.id ? null : prev);
				}, 2e3);
			}
		} catch {}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] text-white shadow-lg shadow-slate-950/15 min-h-[180px] sm:min-h-[216px] flex items-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: live_broadcasts_hero_branded_1798034995121_default,
						alt: "MaidanLive broadcast camera operator filming a stadium match under floodlights",
						decoding: "async",
						fetchPriority: "high",
						referrerPolicy: "no-referrer",
						className: "absolute inset-0 w-full h-full object-cover object-right sm:object-[80%_center]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute inset-0",
						style: { background: "linear-gradient(90deg, #0B1020 0%, #0B1020 38%, rgba(11,16,32,0.72) 58%, rgba(11,16,32,0.06) 100%)" }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-t from-[#0B1020]/75 via-transparent to-[#0B1020]/25" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative w-full px-4 py-4 sm:px-6 sm:py-5 flex flex-col justify-between gap-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "max-w-[74%] sm:max-w-md space-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#EF4444]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 animate-pulse shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("live.liveCoverage", "Live Coverage") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
									className: "font-display text-[1.5rem] sm:text-3xl lg:text-[2.2rem] font-extrabold tracking-tight leading-[1.06]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-white block",
										children: isHi ? "लाइव और आगामी" : "Live & Scheduled"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#FF6B00] block",
										children: isHi ? "प्रसारण" : "Broadcasts"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] sm:text-sm text-slate-200/90 leading-snug max-w-[260px] sm:max-w-sm",
									children: t("live.subtitle", "Tap any stream to watch the live feed with instant score updates.")
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x pb-0.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: (e) => {
										setHeroView((prev) => prev === "LIVE" ? "ALL" : "LIVE");
										scrollTabIntoSmartView(e.currentTarget);
										scrollToSection("live-now-section");
									},
									"aria-pressed": heroView === "LIVE",
									className: `min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-[.97] ${heroView === "LIVE" ? "bg-red-600/35 border-red-400 text-white" : "bg-[#0F172A]/85 border-white/15 text-white hover:bg-white/15"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-4 h-3 rounded-[4px] bg-[#EF4444] inline-flex items-center justify-center shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-2.5 h-2.5 fill-white text-white ml-[1px]" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव मैच" : "Live Matches" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: (e) => {
										setHeroView((prev) => prev === "UPCOMING" ? "ALL" : "UPCOMING");
										setShowAllUpcoming(true);
										scrollTabIntoSmartView(e.currentTarget);
										scrollToSection("upcoming-section");
									},
									"aria-pressed": heroView === "UPCOMING",
									className: `min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-[.97] ${heroView === "UPCOMING" ? "bg-[#FF6B00]/35 border-[#FF6B00] text-white" : "bg-[#0F172A]/85 border-white/15 text-white hover:bg-white/15"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "शेड्यूल" : "Scheduled" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/replays",
									className: "min-h-[36px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#0F172A]/85 border border-white/15 px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap shrink-0 hover:bg-white/15 transition-all active:scale-[.97]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "रीप्ले" : "Replays" })]
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative flex-1 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								value: search,
								onChange: (e) => setSearch(e.target.value),
								placeholder: isHi ? "टीम, मैच, टूर्नामेंट या स्थान खोजें..." : "Search teams, match, tournament or location...",
								className: `w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm border rounded-full shadow-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#121927] border-white/15 text-white placeholder:text-slate-400" : "bg-white border-slate-200/90 text-slate-900 placeholder:text-slate-400"}`
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setFilterOpen(true),
							"aria-haspopup": "dialog",
							"aria-expanded": filterOpen,
							"aria-label": sportFilter !== "ALL" ? `${t("updates.filter", "Filter")}: ${sportFilter}` : t("updates.filter", "Filter"),
							title: sportFilter !== "ALL" ? `${t("updates.filter", "Filter")}: ${sportFilter}` : t("updates.filter", "Filter"),
							className: `min-h-[42px] min-w-[42px] h-[42px] w-[42px] rounded-2xl border inline-flex items-center justify-center shrink-0 shadow-xs cursor-pointer transition-all active:scale-[.97] ${sportFilter !== "ALL" ? "bg-[#FF6B00] border-[#FF6B00] text-white" : isDarkArena ? "bg-[#121927] border-white/15 text-slate-100 hover:bg-white/10" : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4 shrink-0" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x pb-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": sportFilter === "ALL",
								onClick: (e) => {
									setSportFilter("ALL");
									scrollTabIntoSmartView(e.currentTarget);
								},
								className: `min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 ${sportFilter === "ALL" ? "bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs" : isDarkArena ? "bg-[#121927] border-white/12 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
								children: isHi ? "सभी खेल" : "All Sports"
							}),
							QUICK_SPORTS.map((sp) => {
								const active = sportFilter === sp;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: (e) => {
										setSportFilter(active ? "ALL" : sp);
										scrollTabIntoSmartView(e.currentTarget);
									},
									className: `min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 ${active ? "bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs" : isDarkArena ? "bg-[#121927] border-white/12 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
									children: sp
								}, sp);
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: (e) => {
									scrollTabIntoSmartView(e.currentTarget);
									setFilterOpen(true);
								},
								className: `min-h-[34px] px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer transition-all active:scale-95 ${sportFilter !== "ALL" && !QUICK_SPORTS.includes(sportFilter) ? "bg-[#FF6B00] border-[#FF6B00] text-white" : isDarkArena ? "bg-[#121927] border-white/12 text-slate-300 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sportFilter !== "ALL" && !QUICK_SPORTS.includes(sportFilter) ? sportFilter : isHi ? "अधिक" : "More" })]
							})
						]
					}),
					(isNearMeActive || heroView !== "ALL") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [heroView !== "ALL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setHeroView("ALL"),
							className: `inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer ${isDarkArena ? "bg-white/10 text-slate-200 border border-white/15" : "bg-slate-100 text-slate-700 border border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: heroView === "LIVE" ? isHi ? "लाइव मैच" : "Live Matches" : isHi ? "शेड्यूल" : "Scheduled" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3 h-3" })]
						}), isNearMeActive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `text-[11px] font-semibold rounded-full px-2.5 py-1 whitespace-nowrap border ${isDarkArena ? "text-[#FF8A33] bg-[#FF6B00]/15 border-[#FF6B00]/30" : "text-[#C2410C] bg-orange-50 border-orange-200/80"}`,
							children: [isHi ? "पास से दूर" : "Near to far", nearMePref.radiusKm ? ` · ${nearMePref.radiusKm} km` : ""]
						})]
					})
				]
			}),
			!authLoading && !isAuthenticated && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative overflow-hidden rounded-2xl bg-[#0E1320] text-white px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border border-white/10 shadow-md shadow-slate-950/15",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FF6B00]/10 via-transparent to-[#FF6B00]/10"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex items-center gap-3 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/30 text-[#FF8A33] flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs sm:text-sm text-slate-100 leading-snug",
							children: isHi ? "लाइव स्ट्रीम, मैच हाइलाइट्स और पूरे रीप्ले देखने के लिए साइन इन करें।" : "Sign in to watch live streams, match highlights, and full replays."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex items-center gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login?next=%2Flive",
							className: "min-h-[36px] inline-flex items-center justify-center px-4 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold shadow-sm transition-all active:scale-[.97]",
							children: t("nav.signIn", "Sign In")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/register?next=%2Flive",
							className: "min-h-[36px] inline-flex items-center justify-center px-4 py-1.5 rounded-xl bg-white/10 border border-white/25 text-white text-xs font-bold hover:bg-white/20 transition-all active:scale-[.97]",
							children: t("auth.createAccount", "Create Account")
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setErrorDismissed(true)
			}),
			streamsQuery.isError && streams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: `flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${isDarkArena ? "bg-red-500/10 border-red-400/30 text-red-200" : "bg-red-50 border-red-200 text-red-800"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "min-w-0 truncate",
					children: isHi ? "ताज़ा मैच डेटा लोड नहीं हुआ — पुराना डेटा दिख रहा है।" : "Could not refresh live matches — showing cached feed."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => void fetchStreams(),
					className: `shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition active:scale-95 ${isDarkArena ? "bg-red-500/20 text-red-100 hover:bg-red-500/30" : "bg-white border border-red-200 text-red-700 hover:bg-red-100"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पुनः प्रयास" : "Retry" })]
				})]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 6 }) : !isOnline && streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void fetchStreams() }) : error && streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: () => void fetchStreams()
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [showLiveSection && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "live-now-section",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: `font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-[18px] h-[18px] text-[#EF4444] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							t("live.liveNow", "Live Now"),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "tabular-nums",
								children: [
									"(",
									liveEntries.length,
									")"
								]
							})
						] })]
					}), liveEntries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setExpandLiveGrid((prev) => !prev),
						className: "inline-flex items-center gap-1 min-h-[34px] text-xs sm:text-sm font-bold text-[#FF6B00] hover:underline whitespace-nowrap cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: expandLiveGrid ? isHi ? "कम दिखाएं" : "Show Less" : t("home.seeAll", "See All") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
					})]
				}), liveEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					variant: "matches",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-6 h-6" }),
					title: t("home.noLiveTitle", "No live matches right now"),
					description: sportFilter !== "ALL" || search.trim() ? t("home.noLiveSportDesc", "No live matches match your filter right now. Clear it to view all live broadcasts.") : t("home.noLiveDesc", "Check upcoming scheduled matches below or watch recent replays."),
					action: sportFilter !== "ALL" || search.trim() ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setSportFilter("ALL");
							setSearch("");
						},
						className: "min-h-[40px] px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer",
						children: t("common.allSports", "All Sports")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/replays",
						className: `min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold ${isDarkArena ? "bg-white/10 hover:bg-white/15 text-white" : "bg-slate-900 hover:bg-slate-800 text-white"}`,
						children: t("home.browseReplays", "Browse Replays")
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: expandLiveGrid ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" : "flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x md:grid md:grid-cols-3 md:overflow-visible",
					children: liveEntries.map(({ item: stream }, idx) => {
						const thumbUrl = resolveStreamThumbnailUrl(stream, false);
						const scoreParts = getHeroScoreParts(stream, { yetToBatLabel: t("home.yetToBat", "Yet to bat") });
						const showViewers = typeof stream.activeViewers === "number" && stream.viewerCountVisibility === "public";
						const cardTitle = stream.tournamentName || stream.matchTitle || `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`;
						const subMeta = [stream.gameName, stream.location].filter(Boolean).join(" · ");
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/live/${stream.id}`,
							className: `relative rounded-2xl overflow-hidden bg-[#111827] aspect-[16/11] group block shadow-sm snap-start ${expandLiveGrid ? "w-full" : "w-[74vw] min-w-[260px] max-w-[320px] md:w-auto md:min-w-0 md:max-w-none shrink-0"} ${idx === 0 ? "ring-2 ring-[#FF6B00]/80" : isDarkArena ? "border border-white/10" : "border border-slate-200/60"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
									src: thumbUrl,
									alt: cardTitle,
									variant: "video",
									className: "w-full h-full",
									imgClassName: "w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/35 to-[#070B14]/25" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EF4444] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-2.5 h-2.5 fill-white" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("broadcast.live", "LIVE") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [showViewers && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-xs text-white font-mono text-[10px] font-bold tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3 text-slate-200" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatCompactCount(stream.activeViewers) })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": copiedStreamId === stream.id ? isHi ? "लिंक कॉपी हुआ" : "Link copied" : isHi ? "मैच शेयर करें" : "Share match",
											onClick: (e) => void handleQuickShareStream(e, stream),
											className: `w-7 h-7 rounded-full backdrop-blur-xs flex items-center justify-center transition active:scale-95 ${copiedStreamId === stream.id ? "bg-emerald-600 text-white" : "bg-black/65 text-white hover:bg-black/85"}`,
											children: copiedStreamId === stream.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5" })
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "absolute bottom-2.5 left-2.5 right-2.5 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-[#0B111D]/88 backdrop-blur-md border border-white/15 rounded-xl px-2 py-1.5 flex items-center justify-between gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 min-w-0 flex-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
														name: stream.teamAName || "Team A",
														logoUrl: stream.teamALogo,
														size: "xs"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] font-extrabold text-white truncate",
														children: getShortTeamCode(stream.teamAName, "TMA")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono tabular-nums text-[11px] font-extrabold text-white leading-none shrink-0",
														children: scoreParts.teamAText
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[9.5px] font-bold uppercase text-slate-400 shrink-0",
												children: "vs"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-end gap-1.5 min-w-0 flex-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono tabular-nums text-[11px] font-extrabold text-white leading-none shrink-0",
														children: scoreParts.teamBText
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] font-extrabold text-white truncate",
														children: getShortTeamCode(stream.teamBName, "TMB")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
														name: stream.teamBName || "Team B",
														logoUrl: stream.teamBLogo,
														size: "xs"
													})
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-0.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display text-xs sm:text-[13px] font-extrabold text-white truncate leading-tight",
											children: cardTitle
										}), subMeta && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "inline-flex items-center gap-1 text-[10.5px] text-slate-300 truncate max-w-full",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 shrink-0 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: subMeta
											})]
										})]
									})]
								})
							]
						}, stream.id);
					})
				})]
			}), showUpcomingSection && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "upcoming-section",
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: `font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-[18px] h-[18px] text-[#EF4444] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: upcomingHeadingLabel })]
					}), upcomingEntries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowAllUpcoming((prev) => !prev),
						className: "inline-flex items-center gap-1 min-h-[34px] text-xs sm:text-sm font-bold text-[#FF6B00] hover:underline whitespace-nowrap cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAllUpcoming ? isHi ? "सिर्फ़ आज" : "Today Only" : t("home.seeAll", "See All") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
					})]
				}), visibleUpcomingEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-6 h-6" }),
					title: t("home.noUpcomingTitle", "No upcoming streams scheduled"),
					description: t("home.noUpcomingDesc", "Upcoming fixtures scheduled by organizers will appear here before kickoff or toss.")
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3",
					children: visibleUpcomingEntries.map(({ item: stream }) => {
						const dp = getDateParts(stream.matchDate, isHi);
						const reminded = isReminded(stream.id);
						const cardTitle = stream.tournamentName || stream.matchTitle || `${stream.teamAName || "Team A"} vs ${stream.teamBName || "Team B"}`;
						const subMeta = [stream.gameName, stream.location].filter(Boolean).join(" · ");
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/live/${stream.id}`,
							className: `rounded-2xl border p-2.5 sm:p-3 flex items-stretch gap-2.5 sm:gap-3 shadow-xs transition-all hover:shadow-md ${isDarkArena ? "bg-[#121927] border-white/10 hover:border-[#FF6B00]/40" : "bg-white border-slate-200/90 hover:border-orange-300"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `w-[58px] shrink-0 rounded-xl border flex flex-col items-center justify-center py-2 px-1 gap-0.5 ${isDarkArena ? "bg-[#0B111D] border-white/10" : "bg-slate-50 border-slate-100"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-display text-lg font-extrabold leading-none tabular-nums ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: dp.day
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-[10.5px] font-semibold leading-none ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: dp.month
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `mt-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold leading-none ${dp.isToday ? "bg-[#FF6B00] text-white" : isDarkArena ? "bg-white/10 text-slate-300" : "bg-slate-200/80 text-slate-600"}`,
										children: dp.tag
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1 flex flex-col justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: `font-display text-sm sm:text-[15px] font-extrabold truncate leading-tight ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: cardTitle
										}), subMeta && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: `inline-flex items-center gap-1 text-[11px] truncate max-w-full mt-0.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: subMeta
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col items-end gap-1 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap shrink-0 tabular-nums ${isDarkArena ? "bg-red-500/15 text-red-300" : "bg-red-50 text-red-600"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: dp.time })]
										}), dp.countdown && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold whitespace-nowrap tabular-nums ${isDarkArena ? "bg-[#FF6B00]/20 text-[#FF9B52]" : "bg-orange-50 text-[#EA580C]"}`,
											children: dp.countdown
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: stream.teamAName || "Team A",
													logoUrl: stream.teamALogo,
													size: "xs"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[11px] sm:text-xs font-bold truncate max-w-[78px] sm:max-w-[110px] ${isDarkArena ? "text-slate-100" : "text-slate-900"}`,
													children: stream.teamAName || "Team A"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase shrink-0 ${isDarkArena ? "bg-white/10 text-slate-300" : "bg-slate-100 text-slate-600"}`,
												children: "VS"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: stream.teamBName || "Team B",
													logoUrl: stream.teamBLogo,
													size: "xs"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[11px] sm:text-xs font-bold truncate max-w-[78px] sm:max-w-[110px] ${isDarkArena ? "text-slate-100" : "text-slate-900"}`,
													children: stream.teamBName || "Team B"
												})]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": copiedStreamId === stream.id ? isHi ? "लिंक कॉपी हुआ" : "Link copied" : isHi ? "मैच शेयर करें" : "Share match",
											title: copiedStreamId === stream.id ? isHi ? "कॉपी हो गया!" : "Copied!" : isHi ? "शेयर करें" : "Share",
											onClick: (e) => void handleQuickShareStream(e, stream),
											className: `min-h-[32px] w-[32px] rounded-xl border inline-flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-[.96] ${copiedStreamId === stream.id ? isDarkArena ? "bg-emerald-500/20 border-emerald-400/35 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-700" : isDarkArena ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"}`,
											children: copiedStreamId === stream.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"aria-pressed": reminded,
											onClick: (e) => {
												e.preventDefault();
												e.stopPropagation();
												toggleReminder(stream);
											},
											className: `min-h-[32px] px-2.5 py-1 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-all active:scale-[.96] whitespace-nowrap ${reminded ? "bg-[#FF6B00] border-[#FF6B00] text-white" : isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF8A33] hover:bg-[#FF6B00]/25" : "bg-orange-50 border-orange-200/80 text-[#EA580C] hover:bg-orange-100"}`,
											children: [reminded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "w-3 h-3 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reminded ? t("home.reminded", "Reminded") : t("home.remindMe", "Remind Me") })]
										})]
									})]
								})]
							})]
						}, stream.id);
					})
				})]
			})] }),
			filterOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "dialog",
				"aria-modal": "true",
				"aria-label": t("updates.sport", "Sport"),
				onClick: (e) => {
					if (e.target === e.currentTarget) setFilterOpen(false);
				},
				className: "fixed inset-0 z-50 bg-slate-950/70 flex items-end sm:items-center justify-center p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col max-h-[85vh] overflow-hidden ${isDarkArena ? "bg-[#121927] border-white/10 text-white" : "bg-white border-slate-200 text-slate-900"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `shrink-0 flex items-center justify-between gap-2 px-5 py-4 border-b ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "font-display font-bold text-base",
									children: [
										t("updates.sport", "Sport"),
										" · ",
										t("updates.filter", "Filter")
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setFilterOpen(false),
								"aria-label": isHi ? "फ़िल्टर मोडल बंद करें" : "Close filter modal",
								className: `min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center cursor-pointer ${isDarkArena ? "text-slate-300 hover:bg-white/10" : "text-slate-500 hover:bg-slate-100"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex-1 min-h-0 overflow-y-auto px-5 py-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": sportFilter === "ALL",
									onClick: () => {
										setSportFilter("ALL");
										setFilterOpen(false);
									},
									className: `min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer ${sportFilter === "ALL" ? "bg-[#FF6B00] border-[#FF6B00] text-white" : isDarkArena ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}`,
									children: t("common.allSports", "All Sports")
								}), SPORT_OPTIONS.map((sp) => {
									const active = sportFilter === sp;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-pressed": active,
										onClick: () => {
											setSportFilter(sp);
											setFilterOpen(false);
										},
										className: `min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition cursor-pointer ${active ? "bg-[#FF6B00] border-[#FF6B00] text-white" : isDarkArena ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}`,
										children: sp
									}, sp);
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t flex items-center justify-end gap-2 ${isDarkArena ? "border-white/10 bg-[#0E1522]" : "border-slate-100 bg-slate-50/70"}`,
							children: [sportFilter !== "ALL" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setSportFilter("ALL");
									setFilterOpen(false);
								},
								className: `min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${isDarkArena ? "bg-white/10 text-slate-100 hover:bg-white/15" : "bg-slate-200/80 text-slate-800 hover:bg-slate-300/80"}`,
								children: t("updates.reset", "Reset")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setFilterOpen(false),
								className: "min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] text-white hover:bg-[#EA580C] cursor-pointer",
								children: t("common.done", "Done")
							})]
						})
					]
				})
			})
		]
	});
}
export { LiveStreamsPage };
