import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Fi as Award, cn as MessageCircle, fi as ChartColumn, g as User, ki as BellPlus, li as Check } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { Ar as OfflineState, Ct as engagementService, M as DetailPageSkeleton, Nr as usePullToRefresh, Vt as TeamAvatar, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, st as usePlayerDetailQuery } from "./index-DPk2Ckn0.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as ShareButton } from "./ShareButton-Bz8DaFLJ.js";
import { a as buildPlayerUrl } from "./shareUrl-DbZ8Pzn8.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/pages/customer/PlayerDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PlayerDetailPage() {
	const { id } = useParams();
	const navigate = useNavigate();
	const isOnline = useOnlineStatus();
	const { customerUser, updateCustomerUser } = useAuth();
	const { t } = useLanguage();
	const qc = useQueryClient();
	const playerQuery = usePlayerDetailQuery(id);
	const player = playerQuery.data?.player || null;
	const totals = playerQuery.data?.totals || {};
	const matchStats = playerQuery.data?.matchStats || [];
	const loading = playerQuery.isPending && !playerQuery.data;
	const [followBusy, setFollowBusy] = (0, import_react.useState)(false);
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const [errorDismissed, setErrorDismissed] = (0, import_react.useState)(false);
	const error = mutationError || (!errorDismissed && playerQuery.isError ? extractApiError(playerQuery.error, "Unable to load player profile.") : null);
	const loadPlayerProfile = (0, import_react.useCallback)(async () => {
		setErrorDismissed(false);
		await playerQuery.refetch();
	}, [playerQuery]);
	usePullToRefresh(loadPlayerProfile);
	useScrollRestoration(id ? `player_detail:${id}` : void 0, { ready: !loading });
	async function handleToggleFollow() {
		if (!player) return;
		if (!customerUser) {
			setMutationError("Sign in to follow this player and receive match alerts.");
			return;
		}
		const isFollowing = (customerUser.followedPlayerIds || []).includes(player.id);
		try {
			setFollowBusy(true);
			setMutationError(null);
			const res = isFollowing ? await engagementService.unfollowPlayer(player.id) : await engagementService.followPlayer(player.id);
			updateCustomerUser({
				...customerUser,
				followedPlayerIds: res.followedPlayerIds
			});
			if (id) qc.setQueryData(queryKeys.playerDetail(id), (old) => old?.player ? {
				...old,
				player: {
					...old.player,
					followersCount: res.followersCount
				}
			} : old);
			qc.invalidateQueries({ queryKey: queryKeys.playersRoot });
			qc.invalidateQueries({ queryKey: ["following"] });
		} catch (err) {
			setMutationError(extractApiError(err, "Failed to update player follow status."));
		} finally {
			setFollowBusy(false);
		}
	}
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPageSkeleton, {})
	});
	if (!player) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4",
		children: !isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void loadPlayerProfile() }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
			title: t("players.unavailable", "Player unavailable"),
			message: error || "Player not found.",
			onRetry: () => void loadPlayerProfile()
		})
	});
	const teamObj = typeof player.teamId === "object" && player.teamId ? player.teamId : null;
	const isFollowing = Boolean(customerUser?.followedPlayerIds?.includes(player.id));
	const statSummaryCards = player.sportType === "Cricket" ? [
		{
			label: "Matches",
			val: totals.matches || 0
		},
		{
			label: "Runs",
			val: totals.runs || 0
		},
		{
			label: "Wickets",
			val: totals.wickets || 0
		},
		{
			label: "MVP Awards",
			val: totals.mvpAwards || 0
		}
	] : player.sportType === "Kabaddi" ? [
		{
			label: "Matches",
			val: totals.matches || 0
		},
		{
			label: "Raid Points",
			val: totals.raidPoints || 0
		},
		{
			label: "Tackle Points",
			val: totals.tacklePoints || 0
		},
		{
			label: "MVP Awards",
			val: totals.mvpAwards || 0
		}
	] : player.sportType === "Football" ? [
		{
			label: "Matches",
			val: totals.matches || 0
		},
		{
			label: "Goals",
			val: totals.goals || 0
		},
		{
			label: "Assists",
			val: totals.assists || 0
		},
		{
			label: "MVP Awards",
			val: totals.mvpAwards || 0
		}
	] : [
		{
			label: "Matches",
			val: totals.matches || 0
		},
		{
			label: "Attack Pts",
			val: totals.attackPoints || 0
		},
		{
			label: "Blocks & Aces",
			val: (totals.blockPoints || 0) + (totals.serveAces || 0)
		},
		{
			label: "MVP Awards",
			val: totals.mvpAwards || 0
		}
	];
	const mvpMatches = matchStats.filter((st) => st.isMvp);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => {
					setMutationError(null);
					setErrorDismissed(true);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: player.name,
						logoUrl: player.avatarUrl,
						size: "lg",
						variant: "player",
						fallbackMode: "initials"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 text-xs text-slate-500",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-900",
										children: player.sportType
									}),
									player.role && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: player.role })] }),
									player.jerseyNumber !== null && player.jerseyNumber !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-bold text-slate-800",
										children: ["#", player.jerseyNumber]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums",
										children: [
											player.followersCount || 0,
											" follower",
											(player.followersCount || 0) === 1 ? "" : "s"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
								children: player.name
							}),
							teamObj && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/teams/${teamObj._id}`,
								className: "inline-block text-sm font-semibold text-emerald-700 hover:underline",
								children: teamObj.name
							}),
							(player.battingStyle || player.bowlingStyle) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: [player.battingStyle, player.bowlingStyle].filter(Boolean).join(" · ")
							}),
							player.bio && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-slate-600 pt-1 max-w-xl",
								children: player.bio
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2.5 shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: followBusy,
							onClick: handleToggleFollow,
							className: `min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${isFollowing ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-slate-900 text-white hover:bg-slate-800"}`,
							children: [isFollowing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellPlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isFollowing ? "Following Player" : "Follow Player" })]
						}),
						(player.username || player.userId) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: player.username ? `/u/${encodeURIComponent(player.username)}` : `/users/${encodeURIComponent(player.userId || "")}`,
							className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-xs font-bold transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Profile" })]
						}),
						player.userId && player.userId !== customerUser?.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => navigate(customerUser ? `/messages?userId=${encodeURIComponent(player.userId || "")}` : "/login"),
							className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Chat" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareButton, {
							title: player.name,
							text: `View ${player.name}'s stats on MaidanLive`,
							url: buildPlayerUrl(player.id),
							shareCard: {
								type: "PLAYER_AWARD",
								playerName: player.name,
								sport: player.sportType,
								teamName: teamObj?.name,
								role: player.role,
								jerseyNumber: player.jerseyNumber,
								avatarUrl: player.avatarUrl,
								mvpAwards: totals.mvpAwards || 0,
								stats: statSummaryCards.map((c) => ({
									label: c.label,
									value: c.val
								})),
								shareUrl: buildPlayerUrl(player.id)
							}
						})
					]
				})]
			}),
			matchStats.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-6 text-center space-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "w-6 h-6 text-slate-400 mx-auto" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-slate-800",
						children: "No verified match statistics recorded yet"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "Statistics appear here automatically once scorers record verified match events or match stat sheets."
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
					children: statSummaryCards.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: c.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums",
							children: c.val
						})]
					}, c.label))
				}),
				mvpMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-bold text-amber-900 inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-4 h-4 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Player of the Match Honours (",
							mvpMatches.length,
							")"
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: mvpMatches.map((st) => {
							const streamObj = typeof st.liveStreamId === "object" && st.liveStreamId ? st.liveStreamId : null;
							const streamId = streamObj?._id || st.liveStreamId;
							const title = streamObj?.matchTitle || [streamObj?.teamAName, streamObj?.teamBName].filter(Boolean).join(" vs ") || "Match";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/live/${streamId}`,
								className: "px-3 py-1.5 rounded-lg bg-white border border-amber-200 text-xs font-semibold text-amber-950 hover:border-amber-400",
								children: title
							}, st._id || st.id);
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 border-b border-slate-200 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-bold text-slate-900",
							children: "Match-by-Match History"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 border-b border-slate-200 text-slate-600 uppercase",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-2.5",
										children: "Match"
									}),
									player.sportType === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Runs"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Wkts"
									})] }),
									player.sportType === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Raid Pts"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Tackle Pts"
									})] }),
									player.sportType === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Goals"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Assists"
									})] }),
									player.sportType === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Attacks"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right",
										children: "Blocks / Aces"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-2.5 text-right",
										children: "MVP"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: matchStats.map((st) => {
									const streamObj = typeof st.liveStreamId === "object" && st.liveStreamId ? st.liveStreamId : null;
									const streamId = streamObj?._id || st.liveStreamId;
									const title = streamObj?.matchTitle || [streamObj?.teamAName, streamObj?.teamBName].filter(Boolean).join(" vs ") || "Match";
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-2.5 font-semibold",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/live/${streamId}`,
													className: "text-slate-900 hover:text-emerald-700",
													children: title
												})
											}),
											player.sportType === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: st.runs
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: st.wickets
											})] }),
											player.sportType === "Kabaddi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: st.raidPoints
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: st.tacklePoints
											})] }),
											player.sportType === "Football" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: st.goals
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: st.assists
											})] }),
											player.sportType === "Volleyball" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: st.attackPoints
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2.5 text-right font-mono",
												children: [
													st.blockPoints,
													" / ",
													st.serveAces
												]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-2.5 text-right font-mono",
												children: st.isMvp ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-amber-600 font-bold",
													children: "YES"
												}) : "—"
											})
										]
									}, st._id || st.id);
								})
							})]
						})
					})]
				})
			] })
		]
	});
}
export { PlayerDetailPage };
