import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Pi as BadgeCheck, Wr as Clock, b as UserCheck, ci as ChevronDown, h as Users, hi as Calendar, ht as Search, mn as MapPin, ot as ShieldCheck, tr as Globe, y as UserPlus, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { A as EmptyState, Ar as OfflineState, G as useNearMePreference, H as isNearMeActivePref, K as useNearMeRanked, V as renderCardSportGlyph, X as formatDistanceKm, at as useMyPlayerProfileQuery, ct as usePlayersListQuery, j as CardGridSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, ot as useMyPlayerSummaryQuery, ut as useVerifiedPlayersListQuery } from "./index-DPk2Ckn0.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
// src/assets/images/players_directory_hero_kits_1798035061729.jpg
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var players_directory_hero_kits_1798035061729_default = "/assets/players_directory_hero_kits_1798035061729-Cm6zSELH.jpg";
// src/pages/customer/PlayersPage.tsx
var import_jsx_runtime = require_jsx_runtime();
function formatStatCount(n) {
	if (!Number.isFinite(n) || n <= 0) return "0";
	if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K+`;
	return n.toLocaleString();
}
function PlayersPage() {
	const isOnline = useOnlineStatus();
	const { customerUser } = useAuth();
	const { t } = useLanguage();
	const { isDarkArena } = useCustomerTheme();
	const [activeTab, setActiveTab] = (0, import_react.useState)("all");
	const [verifiedSearch, setVerifiedSearch] = (0, import_react.useState)("");
	const [verifiedSport, setVerifiedSport] = (0, import_react.useState)("");
	const [verifiedCity, setVerifiedCity] = (0, import_react.useState)("");
	const [verifiedAvailability, setVerifiedAvailability] = (0, import_react.useState)("");
	const [knownCities, setKnownCities] = (0, import_react.useState)([]);
	const [search, setSearch] = (0, import_react.useState)("");
	const [sportFilter, setSportFilter] = (0, import_react.useState)("");
	const [dismissedError, setDismissedError] = (0, import_react.useState)(false);
	const nearMePref = useNearMePreference();
	const isNearMeActive = isNearMeActivePref(nearMePref);
	const summaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const mySummary = customerUser && summaryQuery.data ? {
		hasProfile: summaryQuery.data.hasProfile,
		isApproved: summaryQuery.data.isApproved,
		approvalStatus: summaryQuery.data.approvalStatus,
		uniquePlayerId: summaryQuery.data.uniquePlayerId,
		fullName: summaryQuery.data.fullName,
		profilePhotoUrl: summaryQuery.data.profilePhotoUrl,
		hasVerificationBadge: summaryQuery.data.hasVerificationBadge
	} : null;
	const myProfileQuery = useMyPlayerProfileQuery(Boolean(customerUser && mySummary?.hasProfile));
	const myProfile = customerUser ? myProfileQuery.data?.profile || null : null;
	const mySports = customerUser ? myProfileQuery.data?.sports || [] : [];
	const myDisplayName = myProfile?.fullName || mySummary?.fullName || customerUser?.name || "My Player ID";
	const myDisplayPhoto = resolveApiMediaUrl(myProfile?.profilePhotoUrl || mySummary?.profilePhotoUrl || "");
	const myDisplayId = myProfile?.uniquePlayerId || mySummary?.uniquePlayerId || null;
	const myPrimarySport = mySports[0]?.sportName || "";
	const myLocationLabel = [myProfile?.city, myProfile?.state].filter(Boolean).join(", ");
	const myStatus = myProfile?.approvalStatus || mySummary?.approvalStatus || null;
	const myIsApproved = myStatus === "APPROVED" || Boolean(mySummary?.isApproved);
	const myHasVerificationBadge = Boolean(myProfile?.hasVerificationBadge ?? mySummary?.hasVerificationBadge);
	const myIsIdActive = Boolean(myDisplayId && myStatus !== "REJECTED");
	const directoryQuery = useVerifiedPlayersListQuery({
		...verifiedSearch.trim() ? { search: verifiedSearch.trim() } : {},
		...verifiedSport ? { sport: verifiedSport } : {},
		...verifiedCity.trim() ? { city: verifiedCity.trim() } : {},
		...verifiedAvailability ? { availability: verifiedAvailability } : {},
		...activeTab === "verified" ? { verifiedOnly: true } : {},
		limit: isNearMeActive ? 48 : 36
	});
	const rosterQuery = usePlayersListQuery({
		...sportFilter ? { sportType: sportFilter } : {},
		...search.trim() ? { search: search.trim() } : {}
	});
	const rawDirectoryPlayers = directoryQuery.data?.players || [];
	(0, import_react.useEffect)(() => {
		if (!rawDirectoryPlayers.length) return;
		setKnownCities((prev) => {
			const next = new Set(prev);
			let changed = false;
			for (const vp of rawDirectoryPlayers) {
				const city = (vp.city || "").trim();
				if (city && !next.has(city)) {
					next.add(city);
					changed = true;
				}
			}
			return changed ? Array.from(next).sort((a, b) => a.localeCompare(b)) : prev;
		});
	}, [rawDirectoryPlayers]);
	const directoryPlayers = rawDirectoryPlayers.filter((vp) => {
		if (customerUser?.id && vp.userId && vp.userId === customerUser.id) return false;
		if (mySummary?.uniquePlayerId && vp.uniquePlayerId && vp.uniquePlayerId.toUpperCase() === mySummary.uniquePlayerId.toUpperCase()) return false;
		if (activeTab === "verified" && !vp.hasVerificationBadge) return false;
		return true;
	});
	const isSelfInRawList = rawDirectoryPlayers.length > directoryPlayers.length && rawDirectoryPlayers.some((vp) => customerUser?.id && vp.userId && vp.userId === customerUser.id || mySummary?.uniquePlayerId && vp.uniquePlayerId && vp.uniquePlayerId.toUpperCase() === mySummary.uniquePlayerId.toUpperCase());
	const rankedDirectoryEntries = useNearMeRanked(directoryPlayers, nearMePref, (vp) => ({ locationText: [vp.city, vp.state].filter(Boolean).join(", ") })).ranked;
	const hasMyProfile = Boolean(customerUser && mySummary?.hasProfile);
	const myCardMatchesFilters = (0, import_react.useMemo)(() => {
		if (!hasMyProfile) return false;
		const q = verifiedSearch.trim().toLowerCase();
		if (q) {
			if (![
				myDisplayName,
				myDisplayId || "",
				myLocationLabel,
				...mySports.map((s) => s.sportName || "")
			].join(" ").toLowerCase().includes(q)) return false;
		}
		if (verifiedSport) {
			const sportLower = verifiedSport.toLowerCase();
			if (!mySports.some((s) => (s.sportName || "").toLowerCase() === sportLower)) return false;
		}
		if (verifiedCity.trim()) {
			const cityLower = verifiedCity.trim().toLowerCase();
			if ((myProfile?.city || "").trim().toLowerCase() !== cityLower) return false;
		}
		if (verifiedAvailability) {
			const avail = myProfile?.availabilityStatus || "NONE";
			if (verifiedAvailability === "AVAILABLE") {
				if (avail === "NONE") return false;
			} else if (avail !== verifiedAvailability) return false;
		}
		return true;
	}, [
		hasMyProfile,
		verifiedSearch,
		verifiedSport,
		verifiedCity,
		verifiedAvailability,
		myDisplayName,
		myDisplayId,
		myLocationLabel,
		mySports,
		myProfile?.city,
		myProfile?.availabilityStatus
	]);
	const showMyCardInActiveTab = activeTab === "all" ? myCardMatchesFilters : activeTab === "verified" ? myCardMatchesFilters && myHasVerificationBadge : false;
	const serverAllProfilesTotal = directoryQuery.data?.allProfilesTotal ?? directoryQuery.data?.total ?? 0;
	const serverVerifiedTotal = directoryQuery.data?.verifiedTotal ?? 0;
	const selfAccountedInAll = Boolean(directoryQuery.data?.selfInAllProfilesTotal) || isSelfInRawList;
	const selfAccountedInVerified = Boolean(directoryQuery.data?.selfInVerifiedTotal) || isSelfInRawList && myHasVerificationBadge;
	const allProfilesCount = serverAllProfilesTotal + (hasMyProfile && !selfAccountedInAll ? 1 : 0);
	const verifiedBadgeCount = serverVerifiedTotal + (hasMyProfile && myHasVerificationBadge && !selfAccountedInVerified ? 1 : 0);
	const verifiedLoading = directoryQuery.isPending && !directoryQuery.data;
	const players = rosterQuery.data || [];
	const loading = rosterQuery.isPending && !rosterQuery.data;
	const totalAthletesCount = allProfilesCount + players.length;
	const sportsCount = (0, import_react.useMemo)(() => {
		const unique = new Set(SPORT_OPTIONS);
		for (const vp of rawDirectoryPlayers) for (const sp of vp.sports || []) if (sp.sportName) unique.add(sp.sportName);
		for (const pl of players) if (pl.sportType) unique.add(pl.sportType);
		return unique.size;
	}, [rawDirectoryPlayers, players]);
	const error = dismissedError ? null : directoryQuery.isError ? extractApiError(directoryQuery.error, "Unable to load players.") : rosterQuery.isError ? extractApiError(rosterQuery.error, "Unable to load players.") : null;
	const setError = (val) => setDismissedError(val === null);
	useScrollRestoration(`players:${activeTab}:${verifiedSport}:${sportFilter}`, { ready: activeTab !== "rosters" ? !verifiedLoading : !loading });
	const activeSearchValue = activeTab !== "rosters" ? verifiedSearch : search;
	const handleSearchChange = (value) => {
		if (activeTab !== "rosters") setVerifiedSearch(value);
		else setSearch(value);
	};
	const selectSurface = isDarkArena ? "bg-[#121927] border-white/15 text-slate-100 hover:border-white/25" : "bg-white border-slate-200/90 text-slate-800 hover:border-slate-300";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] text-white shadow-lg shadow-slate-950/15 min-h-[188px] sm:min-h-[214px] flex items-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: players_directory_hero_kits_1798035061729_default,
						alt: "Indian athletes wearing MaidanLive kits under stadium floodlights",
						referrerPolicy: "no-referrer",
						className: "absolute inset-0 w-full h-full object-cover object-right sm:object-[78%_28%]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute inset-0",
						style: { background: "linear-gradient(90deg, #0B1020 0%, rgba(11,16,32,0.92) 34%, rgba(11,16,32,0.55) 54%, rgba(11,16,32,0.04) 100%)" }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-t from-[#0B1020]/70 via-transparent to-[#0B1020]/20" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative w-full px-4 py-4 sm:px-6 sm:py-5 flex flex-col justify-between gap-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "max-w-[70%] sm:max-w-lg space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#FF6B00]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("players.badge", "Athlete Directory") })]
									}), mySummary?.isApproved && mySummary.uniquePlayerId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/my-player-id",
										className: "inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 hover:text-emerald-200 underline-offset-2 hover:underline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mySummary.uniquePlayerId })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/players/register",
										className: "inline-flex items-center gap-1 text-[10px] font-bold text-orange-200 hover:text-white underline-offset-2 hover:underline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mySummary?.hasProfile ? t("players.manageCta", "Manage Profile") : t("players.registerCta", "Register") })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "font-display text-[1.6rem] sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.08] text-white",
									children: t("players.title", "Players Directory")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] sm:text-sm text-slate-200/90 leading-snug max-w-[260px] sm:max-w-md",
									children: t("players.subtitle", "Discover verified MaidanLive Player IDs and participating match roster athletes.")
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 sm:gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center gap-2 rounded-xl bg-[#0F172A]/65 border border-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "leading-tight",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display text-xs sm:text-sm font-extrabold text-white tabular-nums",
											children: formatStatCount(totalAthletesCount)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[9.5px] sm:text-[10px] text-slate-300 font-medium",
											children: "Players"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center gap-2 rounded-xl bg-[#0F172A]/65 border border-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "leading-tight",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display text-xs sm:text-sm font-extrabold text-white tabular-nums",
											children: formatStatCount(verifiedBadgeCount)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[9.5px] sm:text-[10px] text-slate-300 font-medium",
											children: "Verified"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center gap-2 rounded-xl bg-[#0F172A]/65 border border-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "leading-tight",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-display text-xs sm:text-sm font-extrabold text-white tabular-nums",
											children: [sportsCount, "+"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[9.5px] sm:text-[10px] text-slate-300 font-medium",
											children: "Sports"
										})]
									})]
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "tablist",
				"aria-label": "Players Directory views",
				className: `grid grid-cols-3 p-1 rounded-full border shadow-sm w-full ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200/90"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": activeTab === "all",
						onClick: () => setActiveTab("all"),
						className: `min-h-[40px] w-full px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.98] cursor-pointer min-w-0 ${activeTab === "all" ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/20" : isDarkArena ? "text-slate-200 hover:text-white" : "text-slate-800 hover:text-slate-950"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: "All Players"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-1.5 sm:px-2 py-0.5 rounded-full font-mono text-[10px] sm:text-[11px] font-bold leading-none tabular-nums shrink-0 ${activeTab === "all" ? "bg-white text-[#EA580C]" : isDarkArena ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-600"}`,
								children: allProfilesCount.toLocaleString()
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": activeTab === "verified",
						onClick: () => setActiveTab("verified"),
						className: `min-h-[40px] w-full px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.98] cursor-pointer min-w-0 ${activeTab === "verified" ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/20" : isDarkArena ? "text-slate-200 hover:text-white" : "text-slate-800 hover:text-slate-950"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: "Verified"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-1.5 sm:px-2 py-0.5 rounded-full font-mono text-[10px] sm:text-[11px] font-bold leading-none tabular-nums shrink-0 ${activeTab === "verified" ? "bg-white text-[#EA580C]" : isDarkArena ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-600"}`,
								children: verifiedBadgeCount.toLocaleString()
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": activeTab === "rosters",
						onClick: () => setActiveTab("rosters"),
						className: `min-h-[40px] w-full px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.98] cursor-pointer min-w-0 ${activeTab === "rosters" ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/20" : isDarkArena ? "text-slate-200 hover:text-white" : "text-slate-800 hover:text-slate-950"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: "Rosters"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-1.5 sm:px-2 py-0.5 rounded-full font-mono text-[10px] sm:text-[11px] font-bold leading-none tabular-nums shrink-0 ${activeTab === "rosters" ? "bg-white text-[#EA580C]" : isDarkArena ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-600"}`,
								children: players.length.toLocaleString()
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative w-full",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "search",
					value: activeSearchValue,
					onChange: (e) => handleSearchChange(e.target.value),
					placeholder: "Search by name, MLP ID or team...",
					className: `w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm border rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#121927] border-white/15 text-white placeholder:text-slate-400" : "bg-white border-slate-200/90 text-slate-900 placeholder:text-slate-400"}`
				})]
			}),
			activeTab !== "rosters" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-3 gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: verifiedSport,
								onChange: (e) => setVerifiedSport(e.target.value),
								"aria-label": "Filter by sport",
								className: `w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-[11px] sm:text-xs font-semibold border rounded-xl shadow-xs truncate focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "All Sports"
								}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: sp,
									children: sp
								}, sp))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: verifiedCity,
								onChange: (e) => setVerifiedCity(e.target.value),
								"aria-label": "Filter by city",
								className: `w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-[11px] sm:text-xs font-semibold border rounded-xl shadow-xs truncate focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "All Cities"
								}), knownCities.map((city) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: city,
									children: city
								}, city))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: verifiedAvailability,
								onChange: (e) => setVerifiedAvailability(e.target.value),
								"aria-label": "Filter by player availability",
								className: `w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-[11px] sm:text-xs font-semibold border rounded-xl shadow-xs truncate focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "All Availability"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "AVAILABLE",
										children: "Available"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "OPEN_TO_JOIN",
										children: "Open to Join"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "LOOKING_FOR_TRIALS",
										children: "Trials"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" })
						]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: sportFilter,
							onChange: (e) => setSportFilter(e.target.value),
							"aria-label": "Filter by sport",
							className: `w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-xs font-semibold border rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "All Sports"
							}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: sp,
								children: sp
							}, sp))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" })
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			activeTab !== "rosters" ? verifiedLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 6 }) : !isOnline && rankedDirectoryEntries.length === 0 && !showMyCardInActiveTab ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => setVerifiedSearch((s) => s) }) : error && rankedDirectoryEntries.length === 0 && !showMyCardInActiveTab ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: () => setVerifiedSearch((s) => s)
			}) : rankedDirectoryEntries.length === 0 && !showMyCardInActiveTab ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "teams",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-6 h-6" }),
				title: activeTab === "verified" ? "No verified badge players yet" : "No players matched",
				description: activeTab === "verified" ? "Players receive the verification badge after both their ID document and achievement certificate are approved by Admin." : "Adjust your search or city filters — or register to get your instant MaidanLive Player ID.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/players/register",
					className: "inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-lg shadow-orange-600/20",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }), "Register as a Player"]
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-3",
				children: [showMyCardInActiveTab && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/my-player-id",
					className: `group w-full min-w-0 overflow-hidden rounded-2xl border p-3 flex items-center gap-3 transition-all duration-200 shadow-[0_2px_10px_rgba(15,23,42,0.06)] ${isDarkArena ? "bg-gradient-to-r from-[#132033] via-[#121927] to-[#1A1A26] border-[#FF6B00]/50 hover:border-[#FF6B00]/80" : "bg-gradient-to-r from-orange-50/90 via-white to-emerald-50/40 border-[#FF6B00]/45 hover:border-[#FF6B00]/80 hover:shadow-md"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden shrink-0 ring-2 ${myHasVerificationBadge ? "ring-emerald-500/60" : "ring-[#FF6B00]/40"} ${isDarkArena ? "bg-slate-800" : "bg-slate-100"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
								src: myDisplayPhoto,
								name: myDisplayName,
								alt: myDisplayName,
								variant: "avatar",
								maxWidth: 180,
								showSkeleton: false,
								className: "w-full h-full rounded-xl object-cover font-bold text-lg",
								fallbackClassName: "bg-gradient-to-br from-[#FF6B00] to-[#EA580C] text-white"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1 space-y-0.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#FF6B00]",
										children: t("players.myPlayerId", "You")
									}), myHasVerificationBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${isDarkArena ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-800"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("players.statusApproved", "Verified") })]
									}) : myIsIdActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${isDarkArena ? "bg-white/10 text-slate-300" : "bg-slate-100 text-slate-600"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Active ID" })
									}) : myStatus ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${myStatus === "REJECTED" ? isDarkArena ? "bg-red-500/20 text-red-300" : "bg-red-100 text-red-700" : isDarkArena ? "bg-amber-500/20 text-amber-300" : "bg-amber-100 text-amber-800"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: myStatus.replace(/_/g, " ") })]
									}) : null]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: `font-display text-[15px] sm:text-base font-extrabold truncate leading-tight ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: myDisplayName
									}), myHasVerificationBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, {
										className: "w-4 h-4 text-white fill-[#FF6B00] shrink-0",
										"aria-label": "Verified Player"
									})]
								}),
								myDisplayId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `font-mono text-[11.5px] font-bold tabular-nums truncate ${isDarkArena ? "text-emerald-300" : "text-emerald-700"}`,
									children: myDisplayId
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[11px] font-medium truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: myStatus === "REJECTED" ? "Tap to review & resubmit" : "ID active"
								}),
								(myPrimarySport || myLocationLabel) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `flex items-center gap-2 text-[11.5px] min-w-0 pt-0.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
									children: [
										myPrimarySport && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 font-semibold shrink-0",
											children: [renderCardSportGlyph(myPrimarySport), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: isDarkArena ? "text-slate-100" : "text-slate-800",
												children: myPrimarySport
											})]
										}),
										myPrimarySport && myLocationLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: isDarkArena ? "text-white/20" : "text-slate-300",
											"aria-hidden": "true",
											children: "|"
										}),
										myLocationLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 min-w-0 truncate",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 text-slate-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate",
												children: myLocationLabel
											})]
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 shadow-sm shadow-orange-600/20 group-hover:brightness-110 transition",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: myIsApproved || myIsIdActive ? "View ID" : "Open" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5 shrink-0" })]
						})
					]
				}), rankedDirectoryEntries.map(({ item: vp, distanceKm }) => {
					const playerTargetId = vp.uniquePlayerId || vp.id;
					const locLabel = [vp.city, vp.state].filter(Boolean).join(", ");
					const primarySport = vp.sports[0]?.sportName || "";
					const profileUrl = `/players/id/${encodeURIComponent(playerTargetId)}`;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: profileUrl,
						className: `group w-full min-w-0 overflow-hidden rounded-2xl border p-3 flex items-center gap-3 transition-all duration-200 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ${isDarkArena ? "bg-[#121927] border-white/10 hover:border-[#FF6B00]/50" : "bg-white border-orange-100/90 hover:border-orange-300 hover:shadow-md"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden shrink-0 bg-slate-100 ring-1 ring-black/5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: resolveApiMediaUrl(vp.profilePhotoUrl),
									name: vp.fullName,
									alt: vp.fullName,
									variant: "avatar",
									maxWidth: 180,
									showSkeleton: false,
									className: "w-full h-full rounded-xl object-cover font-bold text-lg",
									fallbackClassName: "bg-slate-800 text-white"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1 space-y-0.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: `font-display text-[15px] sm:text-base font-extrabold truncate leading-tight ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: vp.fullName
										}), vp.hasVerificationBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, {
											className: "w-4 h-4 text-white fill-[#FF6B00] shrink-0",
											"aria-label": "Verified Player"
										})]
									}),
									vp.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-mono text-[11.5px] font-medium tabular-nums truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: vp.uniquePlayerId
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `flex items-center gap-2 text-[11.5px] min-w-0 pt-0.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
										children: [
											primarySport && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 font-semibold shrink-0",
												children: [renderCardSportGlyph(primarySport), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: isDarkArena ? "text-slate-100" : "text-slate-800",
													children: primarySport
												})]
											}),
											primarySport && locLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: isDarkArena ? "text-white/20" : "text-slate-300",
												"aria-hidden": "true",
												children: "|"
											}),
											locLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 min-w-0 truncate",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 text-slate-400 shrink-0" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "truncate",
														children: locLabel
													}),
													distanceKm !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono font-bold text-[#FF6B00] shrink-0 tabular-nums",
														children: ["· ", formatDistanceKm(distanceKm)]
													})
												]
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A33] group-hover:bg-[#FF6B00] group-hover:text-white" : "bg-orange-50 text-[#EA580C] group-hover:bg-[#FF6B00] group-hover:text-white"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Profile" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5 shrink-0" })]
							})
						]
					}, vp.id);
				})]
			}) : loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 6 }) : !isOnline && players.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => setSearch((s) => s) }) : error && players.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: () => setSearch((s) => s)
			}) : players.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "teams",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-6 h-6" }),
				title: "No roster players found",
				description: "Try clearing your filter or check back once rosters are published."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-3",
				children: players.map((player) => {
					const teamName = typeof player.teamId === "object" && player.teamId ? player.teamId.name : "";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: `/players/${player.id}`,
						className: `group w-full min-w-0 overflow-hidden rounded-2xl border p-3 flex items-center gap-3 transition-all duration-200 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ${isDarkArena ? "bg-[#121927] border-white/10 hover:border-[#FF6B00]/50" : "bg-white border-orange-100/90 hover:border-orange-300 hover:shadow-md"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden shrink-0 bg-slate-100 ring-1 ring-black/5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: player.avatarUrl,
									name: player.name,
									alt: player.name,
									variant: "avatar",
									maxWidth: 180,
									showSkeleton: false,
									className: "w-full h-full rounded-xl object-cover font-bold text-lg",
									fallbackClassName: "bg-slate-800 text-white"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1 space-y-0.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: `font-display text-[15px] sm:text-base font-extrabold truncate leading-tight ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: player.name
									}),
									player.jerseyNumber !== null && player.jerseyNumber !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `font-mono text-[11.5px] font-medium tabular-nums truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: [
											"#",
											player.jerseyNumber,
											player.role ? ` · ${player.role}` : ""
										]
									}) : player.role ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[11.5px] font-medium truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: player.role
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `flex items-center gap-2 text-[11.5px] min-w-0 pt-0.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 font-semibold shrink-0",
											children: [renderCardSportGlyph(player.sportType), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: isDarkArena ? "text-slate-100" : "text-slate-800",
												children: player.sportType
											})]
										}), teamName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: isDarkArena ? "text-white/20" : "text-slate-300",
											"aria-hidden": "true",
											children: "|"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: teamName
										})] })]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A33] group-hover:bg-[#FF6B00] group-hover:text-white" : "bg-orange-50 text-[#EA580C] group-hover:bg-[#FF6B00] group-hover:text-white"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Profile" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5 shrink-0" })]
							})
						]
					}, player.id);
				})
			})
		]
	});
}
export { PlayersPage };
