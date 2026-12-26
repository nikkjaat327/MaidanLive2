import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Di as Bell, Dt as Radio, Kn as Heart, a as X, b as UserCheck, h as Users, hi as Calendar, mn as MapPin } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { A as EmptyState, Ar as OfflineState, Ct as engagementService, F as ImagePlaceholder, Nr as usePullToRefresh, Vt as TeamAvatar, ht as useFollowingFeedQuery, j as CardGridSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus } from "./index-qbwMYAnc.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { i as retainFeedRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as StreamCard } from "./StreamCard-CGwALmun.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/pages/customer/FollowingPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function FollowingPage() {
	const isOnline = useOnlineStatus();
	const { customerUser, customerLoading, updateCustomerUser } = useAuth();
	const { t } = useLanguage();
	const { customerScope } = useViewerScope();
	const queryClient = useQueryClient();
	const feedQuery = useFollowingFeedQuery(Boolean(customerUser));
	const feedData = feedQuery.data;
	const teams = feedData?.teams || [];
	const players = feedData?.players || [];
	const tournaments = feedData?.tournaments || [];
	const liveMatches = feedData?.liveMatches || [];
	const upcomingMatches = feedData?.upcomingMatches || [];
	const recentResults = feedData?.recentResults || [];
	const loading = Boolean(customerUser) && feedQuery.isLoading && !feedData;
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const lastSyncAtRef = (0, import_react.useRef)(0);
	const queryError = error || (feedQuery.isError ? extractApiError(feedQuery.error, "Failed to load your favorites feed.") : null);
	useScrollRestoration("following", { ready: !customerLoading && !loading });
	const loadFeed = (0, import_react.useCallback)(async (_quiet = false) => {
		if (!customerUser) return;
		lastSyncAtRef.current = Date.now();
		await feedQuery.refetch();
	}, [customerUser, feedQuery]);
	usePullToRefresh(() => loadFeed(true));
	(0, import_react.useEffect)(() => {
		if (feedData) lastSyncAtRef.current = Date.now();
	}, [feedData]);
	(0, import_react.useEffect)(() => {
		if (!customerUser) return;
		const socket = getSocketClient();
		const releaseFeed = retainFeedRoom();
		const feedKey = queryKeys.followingFeed(customerScope);
		const matchStreamId = (s, targetId) => Boolean(targetId && (s.id === targetId || s._id === targetId));
		const handleEnded = (ended) => {
			const targetId = ended?.id || ended?._id || ended?.streamId;
			if (!targetId) return;
			queryClient.setQueryData(feedKey, (prev) => {
				if (!prev) return prev;
				let capturedItem = null;
				const nextLive = (prev.liveMatches || []).filter((s) => {
					if (matchStreamId(s, targetId)) {
						capturedItem = s;
						return false;
					}
					return true;
				});
				const nextUpcoming = (prev.upcomingMatches || []).filter((s) => {
					if (matchStreamId(s, targetId)) {
						if (!capturedItem) capturedItem = s;
						return false;
					}
					return true;
				});
				const applyPatch = (base) => ({
					...base,
					...ended,
					status: "ENDED",
					broadcastPublished: false,
					broadcastPhase: "BROADCAST_ENDED",
					score: ended.score ?? (base.score && base.score.matchStatus === "Live" ? {
						...base.score,
						matchStatus: "Completed"
					} : base.score)
				});
				const prevRecent = prev.recentResults || [];
				const nextRecent = prevRecent.some((s) => matchStreamId(s, targetId)) ? prevRecent.map((s) => matchStreamId(s, targetId) ? applyPatch(s) : s) : capturedItem ? [applyPatch(capturedItem), ...prevRecent] : prevRecent;
				return {
					...prev,
					liveMatches: nextLive,
					upcomingMatches: nextUpcoming,
					recentResults: nextRecent
				};
			});
		};
		const handleUpdated = (updated) => {
			const targetId = updated?.id || updated?._id || updated?.streamId;
			if (!targetId) return;
			const patch = (s) => matchStreamId(s, targetId) ? {
				...s,
				...updated,
				score: updated.score ?? s.score
			} : s;
			queryClient.setQueryData(feedKey, (prev) => prev ? {
				...prev,
				liveMatches: (prev.liveMatches || []).map(patch),
				upcomingMatches: (prev.upcomingMatches || []).map(patch),
				recentResults: (prev.recentResults || []).map(patch)
			} : prev);
		};
		const handleStarted = (started) => {
			const targetId = started?.id || started?._id || started?.streamId;
			if (!targetId) {
				queryClient.invalidateQueries({ queryKey: feedKey });
				return;
			}
			queryClient.setQueryData(feedKey, (prev) => prev ? {
				...prev,
				upcomingMatches: (prev.upcomingMatches || []).filter((s) => !matchStreamId(s, targetId))
			} : prev);
			queryClient.invalidateQueries({ queryKey: feedKey });
		};
		const handleDeleted = (deleted) => {
			const targetId = deleted?.id || deleted?._id || deleted?.streamId;
			if (!targetId) return;
			queryClient.setQueryData(feedKey, (prev) => prev ? {
				...prev,
				liveMatches: (prev.liveMatches || []).filter((s) => !matchStreamId(s, targetId)),
				upcomingMatches: (prev.upcomingMatches || []).filter((s) => !matchStreamId(s, targetId)),
				recentResults: (prev.recentResults || []).filter((s) => !matchStreamId(s, targetId))
			} : prev);
		};
		const updateScore = (payload) => {
			if (!payload?.streamId || !payload?.score) return;
			const patch = (s) => matchStreamId(s, payload.streamId) ? {
				...s,
				score: payload.score
			} : s;
			queryClient.setQueryData(feedKey, (prev) => prev ? {
				...prev,
				liveMatches: (prev.liveMatches || []).map(patch),
				upcomingMatches: (prev.upcomingMatches || []).map(patch),
				recentResults: (prev.recentResults || []).map(patch)
			} : prev);
		};
		let hasConnectedOnce = socket.connected;
		const handleConnect = () => {
			if (hasConnectedOnce) loadFeed(true);
			hasConnectedOnce = true;
		};
		const handleVisibility = () => {
			if (typeof document !== "undefined" && document.visibilityState === "visible" && Date.now() - lastSyncAtRef.current > 2500) loadFeed(true);
		};
		socket.on("connect", handleConnect);
		socket.on("live:started", handleStarted);
		socket.on("live:updated", handleUpdated);
		socket.on("live:ended", handleEnded);
		socket.on("live:deleted", handleDeleted);
		socket.on("score:updated", updateScore);
		socket.on("match:result:declared", updateScore);
		socket.on("match:result:updated", updateScore);
		if (typeof document !== "undefined") document.addEventListener("visibilitychange", handleVisibility);
		return () => {
			releaseFeed();
			socket.off("connect", handleConnect);
			socket.off("live:started", handleStarted);
			socket.off("live:updated", handleUpdated);
			socket.off("live:ended", handleEnded);
			socket.off("live:deleted", handleDeleted);
			socket.off("score:updated", updateScore);
			socket.off("match:result:declared", updateScore);
			socket.off("match:result:updated", updateScore);
			if (typeof document !== "undefined") document.removeEventListener("visibilitychange", handleVisibility);
		};
	}, [
		customerUser,
		customerScope,
		queryClient,
		loadFeed
	]);
	async function handleUnfollowTeam(teamId) {
		if (!customerUser) return;
		try {
			setBusyId(teamId);
			const res = await engagementService.unfollowTeam(teamId);
			updateCustomerUser({
				...customerUser,
				followedTeamIds: res.followedTeamIds
			});
			queryClient.setQueryData(queryKeys.followingFeed(customerScope), (prev) => prev ? {
				...prev,
				teams: prev.teams.filter((t) => t.id !== teamId)
			} : prev);
			queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
		} catch (err) {
			setError(extractApiError(err, "Unable to unfollow team."));
		} finally {
			setBusyId(null);
		}
	}
	async function handleUnfollowPlayer(playerId) {
		if (!customerUser) return;
		try {
			setBusyId(playerId);
			const res = await engagementService.unfollowPlayer(playerId);
			updateCustomerUser({
				...customerUser,
				followedPlayerIds: res.followedPlayerIds
			});
			queryClient.setQueryData(queryKeys.followingFeed(customerScope), (prev) => prev ? {
				...prev,
				players: prev.players.filter((p) => p.id !== playerId)
			} : prev);
			queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
		} catch (err) {
			setError(extractApiError(err, "Unable to unfollow player."));
		} finally {
			setBusyId(null);
		}
	}
	async function handleUnfollowTournament(tournamentId) {
		if (!customerUser) return;
		try {
			setBusyId(tournamentId);
			const res = await engagementService.unfollowTournament(tournamentId);
			updateCustomerUser({
				...customerUser,
				followedTournamentIds: res.followedTournamentIds
			});
			queryClient.setQueryData(queryKeys.followingFeed(customerScope), (prev) => prev ? {
				...prev,
				tournaments: prev.tournaments.filter((t) => t.id !== tournamentId)
			} : prev);
			queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
		} catch (err) {
			setError(extractApiError(err, "Unable to unfollow tournament."));
		} finally {
			setBusyId(null);
		}
	}
	if (customerLoading || loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 6 })
	});
	if (!customerUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-2xl mx-auto px-4 sm:px-6 py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-6 h-6" }),
			title: t("following.signInTitle", "Sign in for My Favorites"),
			description: "Follow your favorite local teams, players, and tournaments to get a personalized hub of live streams, schedules, and results.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/login",
				className: "min-h-[42px] inline-flex items-center px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800",
				children: t("nav.signIn", "Sign In")
			})
		})
	});
	const hasAnyFollowed = teams.length > 0 || players.length > 0 || tournaments.length > 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900 inline-flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "w-6 h-6 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("following.title", "My Favorites & Following") })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: t("following.subtitle", "Matches, stats, and schedules for your followed teams, players, and tournaments.")
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/teams",
							className: "min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("nav.teams", "Teams") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/players",
							className: "min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("nav.players", "Players") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/tournaments",
							className: "min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("nav.tournaments", "Tournaments") })]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: queryError,
				onDismiss: () => setError(null)
			}),
			!isOnline && !hasAnyFollowed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void loadFeed(false) }) : queryError && !hasAnyFollowed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: queryError,
				onRetry: () => void loadFeed(false)
			}) : !hasAnyFollowed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "teams",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "w-6 h-6" }),
				title: t("following.emptyTitle", "You aren't following any teams, players, or tournaments yet"),
				description: "Tap Follow on any team, player profile, or tournament page to build your personalized sports feed.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/tournaments",
						className: "min-h-[42px] inline-flex items-center px-4 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-orange-700",
						children: "Explore Tournaments"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/teams",
						className: "min-h-[42px] inline-flex items-center px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800",
						children: "Explore Teams"
					})]
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				teams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "text-sm font-bold uppercase tracking-wider text-slate-500",
						children: [
							"Followed Teams (",
							teams.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-3",
						children: teams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl px-3.5 py-2 inline-flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/teams/${t.id}`,
								className: "inline-flex items-center gap-2.5 hover:text-[#EA580C]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: t.name,
									logoUrl: t.logoUrl,
									size: "sm",
									variant: "team",
									fallbackMode: "placeholder"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-semibold text-slate-900",
									children: t.name
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busyId === t.id,
								onClick: () => handleUnfollowTeam(t.id),
								"aria-label": `Unfollow ${t.name}`,
								className: "p-1 text-slate-400 hover:text-red-600 rounded",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
							})]
						}, t.id))
					})]
				}),
				players.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "text-sm font-bold uppercase tracking-wider text-slate-500",
						children: [
							"Followed Players (",
							players.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-3",
						children: players.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl px-3.5 py-2 inline-flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/players/${p.id}`,
								className: "inline-flex items-center gap-2.5 hover:text-[#EA580C]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: p.name,
									logoUrl: p.avatarUrl,
									size: "sm",
									variant: "player",
									fallbackMode: "initials"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-semibold text-slate-900 block leading-tight",
									children: p.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500",
									children: p.sportType
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busyId === p.id,
								onClick: () => handleUnfollowPlayer(p.id),
								"aria-label": `Unfollow ${p.name}`,
								className: "p-1 text-slate-400 hover:text-red-600 rounded",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
							})]
						}, p.id))
					})]
				}),
				tournaments.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "text-sm font-bold uppercase tracking-wider text-slate-500",
						children: [
							"Followed Tournaments (",
							tournaments.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3",
						children: tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-3.5 flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/tournaments/${t.id}`,
								className: "min-w-0 flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
									src: t.logoUrl,
									alt: t.name,
									variant: "tournament",
									className: "w-10 h-10 rounded-lg border border-slate-200 shrink-0"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] font-bold uppercase text-[#EA580C]",
											children: [
												t.sportType,
												" · ",
												t.status
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-sm text-slate-900 truncate",
											children: t.name
										}),
										t.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-500 inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: t.location
											})]
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busyId === t.id,
								onClick: () => handleUnfollowTournament(t.id),
								"aria-label": `Unfollow ${t.name}`,
								className: "p-1.5 text-slate-400 hover:text-red-600 rounded shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
							})]
						}, t.id))
					})]
				}),
				liveMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-xl font-bold text-slate-900 inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-5 h-5 text-red-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Live Now" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
						children: liveMatches.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamCard, {
							stream: s,
							to: `/live/${s.id}`
						}, s.id))
					})]
				}),
				upcomingMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-xl font-bold text-slate-900 inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-5 h-5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Upcoming Matches" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
						children: upcomingMatches.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamCard, {
							stream: s,
							to: `/live/${s.id}`
						}, s.id))
					})]
				}),
				recentResults.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-xl font-bold text-slate-900 inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-5 h-5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Recent Matches & Results" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
						children: recentResults.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamCard, {
							stream: s,
							to: `/live/${s.id}`
						}, s.id))
					})]
				})
			] })
		]
	});
}
export { FollowingPage };
