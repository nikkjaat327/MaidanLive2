import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Si as Briefcase, Wr as Clock, a as X, b as UserCheck, h as Users, hr as Flame, ht as Search, mn as MapPin, xi as Building2 } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, Ar as OfflineState, F as ImagePlaceholder, N as ListSkeleton, Nr as usePullToRefresh, Vt as TeamAvatar, gt as useGlobalSearchQuery, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, n as useDebounce } from "./index-DPk2Ckn0.js";
import { t as StreamCard } from "./StreamCard-BW90C5FV.js";
import { i as retainFeedRoom, n as retainCommunityRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
// src/pages/customer/SearchPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var RECENT_SEARCHES_KEY = "maidanlive_recent_searches";
function readRecentSearches() {
	try {
		const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : [];
	} catch {
		return [];
	}
}
function saveRecentSearch(term) {
	const clean = term.trim();
	if (!clean) return readRecentSearches();
	const next = [clean, ...readRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
	try {
		localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
	} catch {}
	return next;
}
function SearchPage() {
	const isOnline = useOnlineStatus();
	const { t } = useLanguage();
	const { customerUser } = useAuth();
	const { scope } = useViewerScope();
	const queryClient = useQueryClient();
	const [searchParams, setSearchParams] = useSearchParams();
	const initialQ = searchParams.get("q") || "";
	const [queryInput, setQueryInput] = (0, import_react.useState)(initialQ);
	const [activeQuery, setActiveQuery] = (0, import_react.useState)(initialQ.trim());
	const [activeTab, setActiveTab] = (0, import_react.useState)("all");
	const [recentSearches, setRecentSearches] = (0, import_react.useState)(() => readRecentSearches());
	const lastSyncedQueryRef = (0, import_react.useRef)(initialQ.trim());
	const debouncedInput = useDebounce(queryInput, 300);
	const searchQuery = useGlobalSearchQuery(activeQuery, activeTab, activeQuery.trim().length >= 1);
	const results = activeQuery.trim() ? searchQuery.data ?? null : null;
	const loading = Boolean(activeQuery.trim()) && searchQuery.isLoading && !results;
	const error = searchQuery.isError ? extractApiError(searchQuery.error, "Search failed. Please try again.") : null;
	useScrollRestoration("search", { ready: !loading });
	(0, import_react.useEffect)(() => {
		if (searchQuery.data && activeQuery.trim()) setRecentSearches(saveRecentSearch(activeQuery.trim()));
	}, [searchQuery.data, activeQuery]);
	(0, import_react.useEffect)(() => {
		const qParam = (searchParams.get("q") || "").trim();
		if (qParam !== lastSyncedQueryRef.current) {
			lastSyncedQueryRef.current = qParam;
			setQueryInput(qParam);
		}
	}, [searchParams]);
	(0, import_react.useEffect)(() => {
		const trimmed = debouncedInput.trim();
		setActiveQuery(trimmed);
		if (trimmed !== lastSyncedQueryRef.current) {
			lastSyncedQueryRef.current = trimmed;
			if (trimmed) setSearchParams({ q: trimmed }, { replace: true });
			else setSearchParams({}, { replace: true });
		}
	}, [debouncedInput, setSearchParams]);
	const refreshSearch = (0, import_react.useCallback)(async () => {
		if (!activeQuery.trim()) return;
		await searchQuery.refetch();
	}, [activeQuery, searchQuery]);
	usePullToRefresh(refreshSearch);
	(0, import_react.useEffect)(() => retainCommunityRoom(), []);
	(0, import_react.useEffect)(() => {
		const releaseFeed = retainFeedRoom();
		const socket = getSocketClient();
		const currentSearchKey = queryKeys.search(activeQuery.trim(), activeTab, scope);
		const handleStreamUpdated = (payload) => {
			const updated = payload?.stream || payload;
			const targetId = updated?.id || payload?.streamId;
			if (!targetId) return;
			queryClient.setQueryData(currentSearchKey, (prev) => {
				if (!prev) return prev;
				return {
					...prev,
					matches: prev.matches.map((m) => m.id === targetId ? {
						...m,
						...typeof updated === "object" ? updated : {},
						id: targetId
					} : m)
				};
			});
		};
		const handleStreamEnded = (payload) => {
			const targetId = payload?.streamId || payload?.stream?.id || payload?.id;
			if (!targetId) return;
			queryClient.setQueryData(currentSearchKey, (prev) => {
				if (!prev) return prev;
				return {
					...prev,
					matches: prev.matches.map((m) => m.id === targetId ? {
						...m,
						...payload?.stream && typeof payload.stream === "object" ? payload.stream : {},
						id: targetId,
						status: "ENDED",
						broadcastPublished: false,
						broadcastPhase: "BROADCAST_ENDED",
						score: payload?.score ? {
							...m.score,
							...payload.score,
							matchStatus: "Completed"
						} : m.score ? {
							...m.score,
							matchStatus: "Completed"
						} : m.score
					} : m)
				};
			});
		};
		const handleStreamDeleted = (payload) => {
			const targetId = payload?.streamId || payload?.id;
			if (!targetId) return;
			queryClient.setQueryData(currentSearchKey, (prev) => prev ? {
				...prev,
				matches: prev.matches.filter((m) => m.id !== targetId)
			} : prev);
		};
		const handleScoreUpdated = (payload) => {
			if (!payload?.streamId || !payload.score) return;
			queryClient.setQueryData(currentSearchKey, (prev) => {
				if (!prev) return prev;
				return {
					...prev,
					matches: prev.matches.map((m) => m.id === payload.streamId ? {
						...m,
						score: payload.score
					} : m)
				};
			});
		};
		const handleFollowChanged = (payload) => {
			const myId = customerUser?.id;
			if (!myId || !payload) return;
			const targetId = payload.targetUserId || payload.followingUserId;
			const followerId = payload.followerUserId;
			const nextStatus = payload.followStatus || (payload.following ? "ACCEPTED" : "NONE");
			queryClient.setQueryData(currentSearchKey, (prev) => {
				if (!prev?.users?.length) return prev;
				return {
					...prev,
					users: prev.users.map((u) => {
						if (followerId === myId && targetId === u.id) {
							const isFollowedByMe = nextStatus === "ACCEPTED";
							return {
								...u,
								followStatus: nextStatus,
								isFollowedByMe,
								isMutual: isFollowedByMe && Boolean(u.followsMe)
							};
						}
						if (targetId === myId && followerId === u.id) {
							const followsMe = nextStatus === "ACCEPTED";
							return {
								...u,
								followsMe,
								isMutual: Boolean(u.isFollowedByMe) && followsMe
							};
						}
						return u;
					})
				};
			});
		};
		socket.on("live:updated", handleStreamUpdated);
		socket.on("live:started", handleStreamUpdated);
		socket.on("live:ended", handleStreamEnded);
		socket.on("live:deleted", handleStreamDeleted);
		socket.on("score:updated", handleScoreUpdated);
		socket.on("community:follow-changed", handleFollowChanged);
		return () => {
			socket.off("live:updated", handleStreamUpdated);
			socket.off("live:started", handleStreamUpdated);
			socket.off("live:ended", handleStreamEnded);
			socket.off("live:deleted", handleStreamDeleted);
			socket.off("score:updated", handleScoreUpdated);
			socket.off("community:follow-changed", handleFollowChanged);
			releaseFeed();
		};
	}, [
		customerUser?.id,
		activeQuery,
		activeTab,
		scope,
		queryClient
	]);
	function handleSubmit(e) {
		e.preventDefault();
		const trimmed = queryInput.trim();
		lastSyncedQueryRef.current = trimmed;
		if (!trimmed) {
			setSearchParams({});
			setActiveQuery("");
			return;
		}
		setActiveQuery(trimmed);
		setSearchParams({ q: trimmed });
	}
	function handleSelectQuick(term) {
		const trimmed = term.trim();
		lastSyncedQueryRef.current = trimmed;
		setQueryInput(trimmed);
		setActiveQuery(trimmed);
		setSearchParams({ q: trimmed });
	}
	function handleClearRecent() {
		try {
			localStorage.removeItem(RECENT_SEARCHES_KEY);
		} catch {}
		setRecentSearches([]);
	}
	const totalCount = results ? results.matches.length + results.tournaments.length + results.teams.length + results.players.length + results.venues.length + results.organizers.length + (results.users?.length ?? 0) + (results.academies?.length ?? 0) + (results.posts?.length ?? 0) : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
						children: t("search.title")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-500",
						children: t("search.subtitle")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						className: "flex flex-col sm:flex-row gap-2.5 max-w-2xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								value: queryInput,
								onChange: (e) => setQueryInput(e.target.value),
								placeholder: t("search.placeholder"),
								className: "w-full min-h-[46px] pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "min-h-[46px] px-6 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap",
							children: t("nav.search")
						})]
					}),
					recentSearches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 pt-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-semibold text-slate-500 inline-flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("search.recent") })]
							}),
							recentSearches.map((term) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleSelectQuick(term),
								className: "min-h-[34px] px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-[#EA580C] hover:text-[#EA580C] transition-colors",
								children: term
							}, term)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleClearRecent,
								"aria-label": "Clear recent searches",
								className: "min-h-[34px] px-2 text-xs font-medium text-slate-500 hover:text-slate-700 inline-flex items-center gap-1 ml-1 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common.clear") })]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error
			}),
			activeQuery && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center gap-2 overflow-x-auto no-scrollbar pb-1",
				children: [
					{
						id: "all",
						label: t("search.allResults")
					},
					{
						id: "users",
						label: `People (${results?.users?.length ?? 0})`
					},
					{
						id: "matches",
						label: `Matches (${results?.matches.length ?? 0})`
					},
					{
						id: "tournaments",
						label: `${t("nav.tournaments")} (${results?.tournaments.length ?? 0})`
					},
					{
						id: "teams",
						label: `${t("nav.teams")} (${results?.teams.length ?? 0})`
					},
					{
						id: "players",
						label: `${t("nav.players")} (${results?.players.length ?? 0})`
					},
					{
						id: "academies",
						label: `${t("nav.academies")} (${results?.academies?.length ?? 0})`
					},
					{
						id: "posts",
						label: `${t("nav.updates")} (${results?.posts?.length ?? 0})`
					},
					{
						id: "venues",
						label: `Venues (${results?.venues.length ?? 0})`
					},
					{
						id: "organizers",
						label: `Organizers (${results?.organizers.length ?? 0})`
					}
				].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": activeTab === tab.id,
					onClick: () => setActiveTab(tab.id),
					className: `min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${activeTab === tab.id ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
					children: tab.label
				}, tab.id))
			}),
			!activeQuery ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "matches",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-6 h-6" }),
				title: t("search.emptyTitle"),
				description: t("search.emptyDesc")
			}) : loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListSkeleton, { count: 5 }) : !isOnline && !results ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void refreshSearch() }) : error && !results ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: () => void refreshSearch()
			}) : results && totalCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "matches",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-6 h-6" }),
				title: `No results for "${activeQuery}"`,
				description: "Try a shorter keyword, team name, sport, or venue city."
			}) : results && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-8",
				children: [
					(results.users?.length ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-5 h-5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"People & Athletes (",
								results.users.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.users.map((u) => {
								const isMutual = Boolean(u.isMutual || u.isFollowedByMe && u.followsMe);
								const isFollowed = Boolean(u.isFollowedByMe || u.followStatus === "ACCEPTED");
								const isRequested = !isFollowed && u.followStatus === "PENDING";
								const badgeLabel = isMutual ? "Mutual" : isFollowed ? "Followed" : isRequested ? "Requested" : u.followsMe ? "Follows you" : null;
								const badgeCls = isMutual ? "bg-emerald-50 text-emerald-700 border-emerald-200" : isFollowed ? "bg-slate-100 text-slate-700 border-slate-200" : isRequested ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-sky-50 text-sky-700 border-sky-200";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: u.username ? `/u/${encodeURIComponent(u.username)}` : `/users/${u.id}`,
									className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3 hover:border-orange-300 transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
											name: u.name,
											logoUrl: u.avatarUrl,
											variant: "player",
											fallbackMode: "initials"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-900 truncate",
													children: u.name
												}),
												u.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs font-mono text-[#EA580C] truncate",
													children: ["@", u.username]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500 truncate",
													children: [u.favoriteSport, u.city].filter(Boolean).join(" · ") || "MaidanLive Member"
												})
											]
										})]
									}), badgeLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badgeCls}`,
										children: badgeLabel
									})]
								}, u.id);
							})
						})]
					}),
					results.matches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900",
							children: [
								"Matches (",
								results.matches.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
							children: results.matches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamCard, {
								stream: m,
								to: `/live/${m.id}`
							}, m.id))
						})]
					}),
					results.tournaments.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-5 h-5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Tournaments (",
								results.tournaments.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/tournaments/${t.id}`,
								className: "bg-white border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition-colors flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
									src: t.logoUrl,
									alt: t.name,
									variant: "tournament",
									className: "w-11 h-11 rounded-lg border border-slate-200 shrink-0"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 text-xs text-slate-500",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-[#EA580C] uppercase",
													children: t.sportType
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													children: "·"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.status })
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display font-bold text-slate-900 truncate",
											children: t.name
										}),
										t.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-500 inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: t.location
											})]
										})
									]
								})]
							}, t.id))
						})]
					}),
					results.teams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-5 h-5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Teams (",
								results.teams.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/teams/${tm.id}`,
								className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-emerald-400 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: tm.name,
									logoUrl: tm.logoUrl,
									variant: "team",
									fallbackMode: "placeholder"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: tm.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 truncate",
										children: [tm.sportType, tm.city].filter(Boolean).join(" · ")
									})]
								})]
							}, tm.id))
						})]
					}),
					results.players.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-5 h-5 text-sky-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Players (",
								results.players.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.players.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/players/${p.id}`,
								className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-sky-400 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: p.name,
									logoUrl: p.avatarUrl,
									variant: "player",
									fallbackMode: "initials"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: p.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 truncate",
										children: [p.sportType, p.role].filter(Boolean).join(" · ")
									})]
								})]
							}, p.id))
						})]
					}),
					results.venues.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-5 h-5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Venues & Grounds (",
								results.venues.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.venues.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-white border border-slate-200 rounded-xl p-4 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: v.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: [
										v.address,
										v.city,
										v.state
									].filter(Boolean).join(", ")
								})]
							}, v.id))
						})]
					}),
					results.organizers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Briefcase, { className: "w-5 h-5 text-slate-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Organizers (",
								results.organizers.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.organizers.map((org) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: org.latestTournamentId ? `/tournaments/${org.latestTournamentId}` : "/tournaments",
								className: "bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-300 transition-colors space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: org.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500",
									children: [
										org.tournamentCount,
										" tournament",
										org.tournamentCount === 1 ? "" : "s",
										org.sports.length > 0 ? ` · ${org.sports.join(", ")}` : ""
									]
								})]
							}, org.name))
						})]
					}),
					(results.academies?.length ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-5 h-5 text-sky-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Academies (",
								results.academies.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.academies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/academies/${ac.id}`,
								className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-sky-300 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: ac.name,
									logoUrl: ac.logoUrl
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: ac.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 truncate",
										children: [
											ac.city,
											ac.state,
											ac.admissionOpen ? "Admissions Open" : ""
										].filter(Boolean).join(" · ")
									})]
								})]
							}, ac.id))
						})]
					}),
					(results.posts?.length ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-lg font-bold text-slate-900 inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { className: "w-5 h-5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Updates (",
								results.posts.length,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: results.posts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/updates/${p.id}`,
								className: "bg-white border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition-colors space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase text-[#EA580C]",
									children: p.sportType || p.category
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-800 line-clamp-3",
									children: p.caption || "Sports Update"
								})]
							}, p.id))
						})]
					})
				]
			})
		]
	});
}
export { SearchPage };
