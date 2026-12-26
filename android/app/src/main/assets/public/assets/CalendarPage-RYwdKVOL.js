import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, hi as Calendar, sr as Funnel, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { _ as setCachedViewerData, h as getCachedViewerData, i as retainFeedRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { A as EmptyState, Ar as OfflineState, Nr as usePullToRefresh, Ot as useStreamsListQuery, Tt as useTournamentsListQuery, in as resolveMatchStatus, j as CardGridSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, rn as STANDARD_MATCH_STATUSES } from "./index-qbwMYAnc.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { t as hapticLight } from "./haptics-DdpXvzSq.js";
import { t as StreamCard } from "./StreamCard-CGwALmun.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/pages/customer/CalendarPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function toLocalDateKey(d) {
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function CalendarPage() {
	const isOnline = useOnlineStatus();
	const { isDarkArena } = useCustomerTheme();
	const { t } = useLanguage();
	const [dateTab, setDateTab] = (0, import_react.useState)("all");
	const [customDate, setCustomDate] = (0, import_react.useState)(() => toLocalDateKey(/* @__PURE__ */ new Date()));
	const [sportFilter, setSportFilter] = (0, import_react.useState)("");
	const [tournamentFilter, setTournamentFilter] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("");
	const [errorDismissed, setErrorDismissed] = (0, import_react.useState)(false);
	const cachedStreams = (0, import_react.useMemo)(() => getCachedViewerData("calendar_streams_v1", 3e5) || getCachedViewerData("live_streams_list_v1", 3e5), []);
	const cachedTournaments = (0, import_react.useMemo)(() => getCachedViewerData("calendar_tournaments_v1", 6e5), []);
	const streamsQuery = useStreamsListQuery({ limit: 100 });
	const tournamentsQuery = useTournamentsListQuery();
	(0, import_react.useEffect)(() => {
		if (streamsQuery.data) setCachedViewerData("calendar_streams_v1", streamsQuery.data);
	}, [streamsQuery.data]);
	(0, import_react.useEffect)(() => {
		if (tournamentsQuery.data) setCachedViewerData("calendar_tournaments_v1", tournamentsQuery.data);
	}, [tournamentsQuery.data]);
	const streams = streamsQuery.data || cachedStreams || [];
	const tournaments = tournamentsQuery.data || cachedTournaments || [];
	const loading = streamsQuery.isPending && !streams.length && !streamsQuery.data;
	const error = !errorDismissed && streamsQuery.isError ? extractApiError(streamsQuery.error, "Unable to load match schedule.") : null;
	const loadCalendar = (0, import_react.useCallback)(async () => {
		setErrorDismissed(false);
		await Promise.all([streamsQuery.refetch(), tournamentsQuery.refetch()]);
	}, [streamsQuery, tournamentsQuery]);
	usePullToRefresh(loadCalendar);
	useScrollRestoration(`calendar:${dateTab}:${sportFilter}:${statusFilter}`, { ready: !loading });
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
	const filteredStreams = (0, import_react.useMemo)(() => {
		const now = /* @__PURE__ */ new Date();
		const todayKey = toLocalDateKey(now);
		const tomorrow = new Date(now);
		tomorrow.setDate(now.getDate() + 1);
		const tomorrowKey = toLocalDateKey(tomorrow);
		const weekendKeys = /* @__PURE__ */ new Set();
		for (let i = 0; i < 7; i++) {
			const candidate = new Date(now);
			candidate.setDate(now.getDate() + i);
			const dayOfWeek = candidate.getDay();
			if (dayOfWeek === 0 || dayOfWeek === 6) weekendKeys.add(toLocalDateKey(candidate));
			if (weekendKeys.size >= 2 && dayOfWeek === 0) break;
		}
		return streams.filter((s) => {
			if (sportFilter && s.gameName !== sportFilter) return false;
			if (tournamentFilter && String(s.tournamentId || "") !== tournamentFilter) return false;
			const stdStatus = resolveMatchStatus(s, s.score || null);
			if (statusFilter && stdStatus !== statusFilter) return false;
			const dateSrc = s.matchDate || s.startedAt || s.createdAt;
			const parsed = dateSrc ? new Date(dateSrc) : null;
			const key = parsed && !Number.isNaN(parsed.getTime()) ? toLocalDateKey(parsed) : "";
			if (dateTab === "today") return key === todayKey || s.status === "LIVE";
			if (dateTab === "tomorrow") return key === tomorrowKey;
			if (dateTab === "weekend") return Boolean(key && weekendKeys.has(key));
			if (dateTab === "upcoming") return stdStatus === "UPCOMING" || stdStatus === "LIVE" || Boolean(parsed && parsed >= now);
			if (dateTab === "custom") return key === customDate;
			return true;
		}).sort((a, b) => {
			const ta = new Date(a.matchDate || a.startedAt || a.createdAt).getTime();
			return new Date(b.matchDate || b.startedAt || b.createdAt).getTime() - ta;
		});
	}, [
		streams,
		dateTab,
		customDate,
		sportFilter,
		tournamentFilter,
		statusFilter
	]);
	const hasActiveFilters = Boolean(sportFilter || tournamentFilter || statusFilter || dateTab !== "all");
	const resetAllFilters = () => {
		hapticLight();
		setSportFilter("");
		setTournamentFilter("");
		setStatusFilter("");
		setDateTab("all");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-3 sm:px-6 lg:px-[2em] py-3.5 sm:py-6 pb-24 space-y-4 sm:space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: `font-display text-xl sm:text-3xl font-bold tracking-tight inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-5 h-5 sm:w-6 sm:h-6 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("calendar.title", "Match Calendar & Schedule") })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: `text-xs sm:text-sm mt-0.5 sm:mt-1 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
				children: t("calendar.subtitle", "Browse live, upcoming, and scheduled matches by day, sport, or tournament.")
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setErrorDismissed(true)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5",
				children: [[
					{
						id: "all",
						label: t("calendar.allDates", "All Dates")
					},
					{
						id: "today",
						label: t("calendar.today", "Today")
					},
					{
						id: "tomorrow",
						label: t("calendar.tomorrow", "Tomorrow")
					},
					{
						id: "weekend",
						label: t("calendar.weekend", "This Weekend")
					},
					{
						id: "upcoming",
						label: t("calendar.upcoming", "Upcoming")
					},
					{
						id: "custom",
						label: t("calendar.pickDate", "Pick Date")
					}
				].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": dateTab === tab.id,
					onClick: () => {
						hapticLight();
						setDateTab(tab.id);
					},
					className: `min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${dateTab === tab.id ? "bg-[#FF6B00] text-white border-[#FF6B00]" : isDarkArena ? "bg-[#121927] text-slate-200 border-white/10 hover:bg-white/10" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
					children: tab.label
				}, tab.id)), dateTab === "custom" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "date",
					value: customDate,
					onChange: (e) => setCustomDate(e.target.value),
					"aria-label": "Choose schedule date",
					className: `min-h-[38px] px-3 py-1.5 text-xs border rounded-xl shrink-0 ${isDarkArena ? "bg-[#121927] border-white/15 text-white [color-scheme:dark]" : "bg-white border-slate-300 text-slate-900"}`
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `border rounded-xl p-3 sm:p-3.5 flex flex-wrap items-center gap-2.5 sm:gap-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: `inline-flex items-center gap-1.5 text-xs font-bold ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Filter:" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: sportFilter,
						onChange: (e) => setSportFilter(e.target.value),
						"aria-label": "Filter by sport",
						className: `min-h-[38px] px-3 py-1.5 text-xs border rounded-lg ${isDarkArena ? "bg-[#0B111E] border-white/15 text-slate-100" : "bg-slate-50 border-slate-300 text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All Sports"
						}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: sp,
							children: sp
						}, sp))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: tournamentFilter,
						onChange: (e) => setTournamentFilter(e.target.value),
						"aria-label": "Filter by tournament",
						className: `min-h-[38px] px-3 py-1.5 text-xs border rounded-lg max-w-[200px] sm:max-w-[220px] ${isDarkArena ? "bg-[#0B111E] border-white/15 text-slate-100" : "bg-slate-50 border-slate-300 text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All Tournaments"
						}), tournaments.map((tr) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: tr.id,
							children: tr.name
						}, tr.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: statusFilter,
						onChange: (e) => setStatusFilter(e.target.value),
						"aria-label": "Filter by match status",
						className: `min-h-[38px] px-3 py-1.5 text-xs border rounded-lg ${isDarkArena ? "bg-[#0B111E] border-white/15 text-slate-100" : "bg-slate-50 border-slate-300 text-slate-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All Match Statuses"
						}), STANDARD_MATCH_STATUSES.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: st,
							children: st
						}, st))]
					}),
					tournamentsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void tournamentsQuery.refetch(),
						className: `inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${isDarkArena ? "border-amber-400/30 bg-amber-500/10 text-amber-300" : "border-amber-200 bg-amber-50 text-amber-800"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Retry tournaments" })]
					}),
					hasActiveFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: resetAllFilters,
						className: "text-xs font-semibold text-[#FF6B00] hover:underline ml-auto cursor-pointer",
						children: "Reset Filters"
					})
				]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 6 }) : !isOnline && streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void loadCalendar() }) : error && streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: () => void loadCalendar()
			}) : filteredStreams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "matches",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-6 h-6" }),
				title: "No matches match your schedule filters",
				description: "Try switching the date range or clearing the sport/tournament filters.",
				action: hasActiveFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: resetAllFilters,
					className: "min-h-[42px] px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer",
					children: "Reset Filters"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/live",
					className: "min-h-[42px] inline-flex items-center px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C]",
					children: "Browse Live Matches"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5",
				children: filteredStreams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamCard, {
					stream: s,
					to: `/live/${s.id}`
				}, s.id))
			})
		]
	});
}
export { CalendarPage };
