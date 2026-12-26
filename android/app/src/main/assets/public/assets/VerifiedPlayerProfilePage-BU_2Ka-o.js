import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Fi as Award, Ir as Copy, It as Phone, J as Sparkles, Kn as Heart, Ot as QrCode, Pi as BadgeCheck, Si as Briefcase, _r as Film, at as Shield, cn as MessageCircle, fi as ChartColumn, fn as Medal, g as User, h as Users, hi as Calendar, hn as Mail, li as Check, lt as Share2, mn as MapPin, mt as Send, nr as GraduationCap, oi as ChevronRight, ot as ShieldCheck, ri as CircleCheck, vi as CalendarDays, xi as Building2, y as UserPlus } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { Ar as OfflineState, E as ShareContentModal, M as DetailPageSkeleton, Qt as require_browser, d as Modal, jr as ErrorState, kt as useOnlineStatus, lt as useVerifiedPlayerDetailQuery, u as InvitePlayerToTeamModal } from "./index-DPk2Ckn0.js";
import { n as scrollTabIntoSmartView } from "./smartTabScroll-CW_gIuob.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as VideoThumbnail } from "./VideoThumbnail-DYxrY-8E.js";
import { t as profile_stadium_banner_1797852696116_default } from "./profile_stadium_banner_1797852696116-DsGV8oZJ.js";
import { n as SportCardBackdrop, t as SharePlayerProfileModal } from "./SharePlayerProfileModal-K5p9cmUj.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { t as reelService } from "./reelService-Bt2W9BTb.js";
import { f as buildVerifiedPlayerUrl } from "./shareUrl-DbZ8Pzn8.js";
// src/pages/customer/VerifiedPlayerProfilePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatShortDate(raw) {
	if (!raw) return "—";
	const d = new Date(raw);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleDateString("en-GB", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function getInitials(name) {
	return name.trim().charAt(0).toUpperCase() || "P";
}
var EMPTY_CARD_STATS = {
	summary: {
		tournamentsCount: 0,
		matchesCount: 0,
		mvpAwards: 0,
		runs: 0,
		wickets: 0,
		raidPoints: 0,
		tacklePoints: 0,
		goals: 0,
		assists: 0,
		attackPoints: 0,
		blockPoints: 0
	},
	cricket: {
		matches: 0,
		runs: 0,
		ballsFaced: 0,
		fours: 0,
		sixes: 0,
		highestScore: 0,
		battingAverage: 0,
		strikeRate: 0,
		wickets: 0,
		oversBowledBalls: 0,
		runsConceded: 0,
		bowlingAverage: 0,
		economy: 0,
		bestBowling: "—",
		catches: 0
	},
	kabaddi: {
		matches: 0,
		raidPoints: 0,
		tacklePoints: 0,
		bonusPoints: 0,
		superRaids: 0,
		superTackles: 0,
		totalPoints: 0
	},
	football: {
		matches: 0,
		goals: 0,
		assists: 0,
		saves: 0,
		yellowCards: 0,
		redCards: 0
	},
	volleyball: {
		matches: 0,
		attackPoints: 0,
		blockPoints: 0,
		serveAces: 0
	},
	matchHistory: [],
	tournaments: []
};
function VerifiedPlayerProfilePage() {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const navigate = useNavigate();
	const { customerUser } = useAuth();
	const { identifier = "" } = useParams();
	const isOnline = useOnlineStatus();
	const playerQuery = useVerifiedPlayerDetailQuery(identifier);
	const player = playerQuery.data || null;
	const loading = playerQuery.isLoading && !player;
	const error = playerQuery.isError ? extractApiError(playerQuery.error, isHi ? "खिलाड़ी प्रोफ़ाइल नहीं मिली।" : "Player profile not found.") : null;
	const [activeTab, setActiveTab] = (0, import_react.useState)("overview");
	const [careerFilter, setCareerFilter] = (0, import_react.useState)("ALL");
	const [copiedId, setCopiedId] = (0, import_react.useState)(false);
	const [qrDataUrl, setQrDataUrl] = (0, import_react.useState)("");
	const [qrModalOpen, setQrModalOpen] = (0, import_react.useState)(false);
	const [shareOpen, setShareOpen] = (0, import_react.useState)(false);
	const [chatShareOpen, setChatShareOpen] = (0, import_react.useState)(false);
	const [inviteOpen, setInviteOpen] = (0, import_react.useState)(false);
	const [followStatus, setFollowStatus] = (0, import_react.useState)("NONE");
	const [followersCount, setFollowersCount] = (0, import_react.useState)(0);
	const [followBusy, setFollowBusy] = (0, import_react.useState)(false);
	const [followError, setFollowError] = (0, import_react.useState)(null);
	const playerReelsQuery = useQuery({
		queryKey: [
			"reels",
			"playerShowcase",
			player?.userId || ""
		],
		queryFn: () => reelService.listReels({
			authorId: player.userId,
			limit: 6
		}, Boolean(customerUser)),
		enabled: Boolean(player?.userId),
		staleTime: CACHE_POLICIES.communityFeed.staleTime
	});
	useScrollRestoration(`verified-player-${identifier}`, { ready: !loading });
	(0, import_react.useEffect)(() => {
		if (!player) return;
		setFollowStatus(player.followStatus || "NONE");
		setFollowersCount(Number(player.followersCount || 0));
	}, [player]);
	const publicUrl = (0, import_react.useMemo)(() => {
		if (!player) return "";
		return buildVerifiedPlayerUrl(player.uniquePlayerId || player.id);
	}, [player]);
	(0, import_react.useEffect)(() => {
		if (!publicUrl) return;
		let cancelled = false;
		import_browser.toDataURL(publicUrl, {
			width: 240,
			margin: 1,
			color: {
				dark: "#0F172A",
				light: "#FFFFFF"
			}
		}).then((url) => {
			if (!cancelled) setQrDataUrl(url);
		}).catch(() => {
			if (!cancelled) setQrDataUrl("");
		});
		return () => {
			cancelled = true;
		};
	}, [publicUrl]);
	const cardStats = player?.cardStats || EMPTY_CARD_STATS;
	const primarySport = player?.sports?.[0];
	const primarySportKey = (primarySport?.sportName || "").toLowerCase();
	const sportFilterOptions = (0, import_react.useMemo)(() => {
		const registered = (player?.sports || []).map((s) => s.sportName).filter(Boolean);
		const played = [
			cardStats.cricket.matches > 0 ? "Cricket" : "",
			cardStats.kabaddi.matches > 0 ? "Kabaddi" : "",
			cardStats.football.matches > 0 ? "Football" : "",
			cardStats.volleyball.matches > 0 ? "Volleyball" : ""
		].filter(Boolean);
		return Array.from(/* @__PURE__ */ new Set([...registered, ...played]));
	}, [player?.sports, cardStats]);
	const effectiveCareerSport = (0, import_react.useMemo)(() => {
		if (careerFilter !== "ALL") return careerFilter.toLowerCase();
		if (cardStats.cricket.matches > 0 || primarySportKey.includes("cricket")) return "cricket";
		if (cardStats.kabaddi.matches > 0 || primarySportKey.includes("kabaddi")) return "kabaddi";
		if (cardStats.football.matches > 0 || primarySportKey.includes("football")) return "football";
		if (cardStats.volleyball.matches > 0 || primarySportKey.includes("volleyball")) return "volleyball";
		return "cricket";
	}, [
		careerFilter,
		cardStats,
		primarySportKey
	]);
	const heroKpis = (0, import_react.useMemo)(() => {
		const base = [{
			label: isHi ? "टूर्नामेंट" : "Tournaments",
			value: cardStats.summary.tournamentsCount,
			icon: Trophy,
			accent: "text-amber-300",
			borderGlow: "border-amber-400/30",
			iconBg: "bg-amber-500/15"
		}, {
			label: isHi ? "मैच" : "Matches",
			value: cardStats.summary.matchesCount,
			icon: ChartColumn,
			accent: "text-sky-300",
			borderGlow: "border-sky-400/30",
			iconBg: "bg-sky-500/15"
		}];
		if (primarySportKey.includes("kabaddi")) return [
			...base,
			{
				label: isHi ? "रेड पॉइंट्स" : "Raid Pts",
				value: cardStats.kabaddi.raidPoints,
				icon: Sparkles,
				accent: "text-purple-300",
				borderGlow: "border-indigo-400/30",
				iconBg: "bg-indigo-500/15"
			},
			{
				label: isHi ? "टैकल पॉइंट्स" : "Tackle Pts",
				value: cardStats.kabaddi.tacklePoints,
				icon: ShieldCheck,
				accent: "text-emerald-300",
				borderGlow: "border-emerald-400/30",
				iconBg: "bg-emerald-500/15"
			}
		];
		if (primarySportKey.includes("football")) return [
			...base,
			{
				label: isHi ? "गोल" : "Goals",
				value: cardStats.football.goals,
				icon: Sparkles,
				accent: "text-purple-300",
				borderGlow: "border-indigo-400/30",
				iconBg: "bg-indigo-500/15"
			},
			{
				label: isHi ? "असिस्ट" : "Assists",
				value: cardStats.football.assists,
				icon: Award,
				accent: "text-emerald-300",
				borderGlow: "border-emerald-400/30",
				iconBg: "bg-emerald-500/15"
			}
		];
		if (primarySportKey.includes("volleyball")) return [
			...base,
			{
				label: isHi ? "अटैक पॉइंट्स" : "Attack Pts",
				value: cardStats.volleyball.attackPoints,
				icon: Sparkles,
				accent: "text-purple-300",
				borderGlow: "border-indigo-400/30",
				iconBg: "bg-indigo-500/15"
			},
			{
				label: isHi ? "ब्लॉक पॉइंट्स" : "Block Pts",
				value: cardStats.volleyball.blockPoints,
				icon: ShieldCheck,
				accent: "text-emerald-300",
				borderGlow: "border-emerald-400/30",
				iconBg: "bg-emerald-500/15"
			}
		];
		return [
			...base,
			{
				label: isHi ? "रन" : "Runs",
				value: cardStats.cricket.runs || cardStats.summary.runs,
				icon: Sparkles,
				accent: "text-purple-300",
				borderGlow: "border-indigo-400/30",
				iconBg: "bg-indigo-500/15"
			},
			{
				label: isHi ? "विकेट" : "Wickets",
				value: cardStats.cricket.wickets || cardStats.summary.wickets,
				icon: Award,
				accent: "text-emerald-300",
				borderGlow: "border-emerald-400/30",
				iconBg: "bg-emerald-500/15"
			}
		];
	}, [
		cardStats,
		primarySportKey,
		isHi
	]);
	const handleCopyPlayerId = async () => {
		const code = player?.uniquePlayerId || player?.id;
		if (!code) return;
		try {
			await navigator.clipboard.writeText(code);
			setCopiedId(true);
			setTimeout(() => setCopiedId(false), 1800);
		} catch {}
	};
	const handleToggleFollow = async () => {
		if (!player?.userId) return;
		if (!customerUser) {
			navigate("/login");
			return;
		}
		setFollowBusy(true);
		setFollowError(null);
		try {
			const res = await communityService.toggleFollowUser(player.userId);
			setFollowStatus(res.followStatus);
			setFollowersCount(Number(res.followersCount ?? followersCount));
		} catch (err) {
			setFollowError(extractApiError(err, "Could not update follow status."));
		} finally {
			setFollowBusy(false);
		}
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-8 py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPageSkeleton, {})
	});
	if (error || !player) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5",
		children: !isOnline && !player ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => void playerQuery.refetch() }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
			title: isHi ? "प्रोफ़ाइल उपलब्ध नहीं है" : "Player profile unavailable",
			message: error || (isHi ? "खिलाड़ी प्रोफ़ाइल नहीं मिली।" : "Player profile not found."),
			onRetry: () => void playerQuery.refetch()
		})
	});
	const isOwnCard = Boolean(customerUser?.id && player.userId && customerUser.id === player.userId);
	const avatarSrc = resolveApiMediaUrl(player.profilePhotoUrl);
	const locationText = [player.city, player.state].filter(Boolean).join(", ") || player.country;
	const joinedLabel = formatShortDate(player.joinedAt || player.approvedAt);
	const tabs = [
		{
			id: "overview",
			label: isHi ? "सारांश" : "Overview",
			icon: User
		},
		{
			id: "stats",
			label: isHi ? "आंकड़े" : "Stats",
			icon: ChartColumn
		},
		{
			id: "matches",
			label: isHi ? "मैच" : "Matches",
			icon: CalendarDays
		},
		{
			id: "tournaments",
			label: isHi ? "टूर्नामेंट" : "Tournaments",
			icon: Trophy
		},
		{
			id: "academies",
			label: isHi ? "अकादमियां" : "Academies",
			icon: GraduationCap
		},
		{
			id: "achievements",
			label: isHi ? "उपलब्धियां" : "Awards",
			icon: Medal
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-4 sm:space-y-5 pb-24",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"aria-hidden": "true",
				className: "pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-indigo-500/10 via-transparent to-transparent"
			}),
			isOwnCard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center justify-end gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/my-player-id",
					className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-[11px] font-bold min-h-[36px] shadow-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "आईडी प्रबंधित करें" : "Manage ID" })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-3xl overflow-hidden shadow-xl shadow-slate-950/10 border border-slate-200 bg-white",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "relative overflow-hidden bg-[#0A1426] text-white px-3.5 pt-4 pb-4 sm:px-6 sm:pt-5 sm:pb-6 space-y-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: profile_stadium_banner_1797852696116_default,
							alt: "",
							"aria-hidden": "true",
							className: "pointer-events-none absolute inset-x-0 top-0 h-60 sm:h-64 w-full object-cover object-right opacity-85"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": "true",
							className: "pointer-events-none absolute inset-0 bg-gradient-to-r from-[#081224] via-[#0B172E]/80 to-transparent"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": "true",
							className: "pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#081224]/30 via-transparent to-[#0A1426]"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": "true",
							className: "pointer-events-none absolute -top-10 -right-12 w-64 h-64 rounded-full bg-amber-500/20 blur-3xl"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-amber-400 leading-tight",
									children: isHi ? "आधिकारिक प्लेयर कार्ड" : "Official Player Card"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs sm:text-sm font-semibold text-white/95 truncate mt-0.5",
									children: primarySport ? [primarySport.playingRole || primarySport.playingPosition, player.sports.map((s) => s.sportName).filter(Boolean).join(" / ")].filter(Boolean).join(" · ") : isHi ? "पंजीकृत खिलाड़ी" : "Registered Athlete"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 shrink-0",
								children: [
									(player.username || player.userId) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: player.username ? `/u/${encodeURIComponent(player.username)}` : `/users/${encodeURIComponent(player.userId || "")}`,
										"aria-label": isHi ? "सोशल प्रोफ़ाइल देखें" : "View social profile",
										className: "inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-white text-xs font-bold backdrop-blur-sm transition-all active:scale-[.96] whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रोफ़ाइल" : "Profile" })]
									}),
									!isOwnCard && player.userId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: followBusy,
										onClick: () => void handleToggleFollow(),
										"aria-label": followStatus === "ACCEPTED" ? "Following player" : "Follow player",
										className: `w-9 h-9 rounded-xl border backdrop-blur-sm flex items-center justify-center transition-all active:scale-[.95] cursor-pointer ${followStatus === "ACCEPTED" ? "bg-rose-500/25 border-rose-400/60 text-rose-200" : "bg-white/15 border-white/20 text-white hover:bg-white/25"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: `w-4 h-4 ${followStatus === "ACCEPTED" ? "fill-rose-400" : ""}` })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setShareOpen(true),
										"aria-label": "Share player profile",
										className: "w-9 h-9 rounded-xl bg-white/15 border border-white/20 backdrop-blur-sm hover:bg-white/25 flex items-center justify-center transition-all active:scale-[.95] cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setQrModalOpen(true),
										"aria-label": "Show player QR code",
										className: "w-9 h-9 rounded-xl bg-white/15 border border-white/20 backdrop-blur-sm hover:bg-white/25 flex items-center justify-center transition-all active:scale-[.95] cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-4 h-4" })
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative overflow-hidden rounded-[22px] border border-emerald-400/40 shadow-[0_14px_34px_rgba(0,0,0,0.45)] bg-[#022619]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SportCardBackdrop, { sports: player.sports }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative p-3.5 sm:p-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-3.5 sm:gap-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-[82px] h-[82px] sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.4)] bg-emerald-950/60 flex items-center justify-center",
											children: avatarSrc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: avatarSrc,
												alt: player.fullName,
												className: "w-full h-full object-cover object-top"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-display text-3xl sm:text-4xl font-extrabold text-white select-none",
												children: getInitials(player.fullName)
											})
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 min-w-0 space-y-2",
										children: [
											player.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => void handleCopyPlayerId(),
												className: "inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#063A27]/85 border border-emerald-400/60 text-white font-mono text-[11px] sm:text-xs font-extrabold tabular-nums hover:bg-[#084C33]/90 transition-colors cursor-pointer backdrop-blur-sm",
												title: isHi ? "प्लेयर आईडी कॉपी करें" : "Copy Player ID",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5 text-emerald-400 shrink-0" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: player.uniquePlayerId }),
													copiedId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-300 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5 text-emerald-100/80 shrink-0" })
												]
											}) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#052E1F]/85 border border-emerald-300/25 text-[11px] sm:text-xs font-bold text-white backdrop-blur-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Briefcase, { className: "w-3.5 h-3.5 text-amber-400 shrink-0" }), player.hasVerificationBadge ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-amber-300",
													children: isHi ? "सत्यापित खिलाड़ी" : "Verified"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सक्रिय आईडी" : "Active ID" })]
											}) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
												className: "font-display text-xl sm:text-3xl font-extrabold tracking-tight text-white break-words leading-tight drop-shadow-sm inline-flex flex-wrap items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: player.fullName }), player.hasVerificationBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, {
													className: "w-5 h-5 sm:w-6 sm:h-6 text-white fill-[#FF6B00] shrink-0",
													"aria-label": "Verified Player"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: [
													player.sports.map((sp, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#053726]/85 border border-emerald-300/35 text-white text-[11px] font-bold backdrop-blur-sm",
														children: sp.sportName
													}, sp.id || `${sp.sportName}-${idx}`)),
													primarySport?.jerseyNumber && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center px-2 py-0.5 rounded-md bg-white/15 border border-white/15 text-amber-300 font-mono text-[11px] font-extrabold tabular-nums",
														children: ["#", primarySport.jerseyNumber]
													}),
													player.availabilityStatus && player.availabilityStatus !== "NONE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-300/60 text-emerald-100 text-[11px] font-semibold backdrop-blur-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: player.availabilityStatus === "OPEN_TO_JOIN" ? isHi ? "जुड़ने को उपलब्ध" : "Open to Join" : isHi ? "ट्रायल्स की तलाश" : "Looking for Trials" })]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-emerald-50/95 pt-0.5",
												children: [
													locationText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-emerald-200 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: locationText })]
													}),
													!player.isMinor && typeof player.ageYears === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 tabular-nums",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, { className: "w-3.5 h-3.5 text-emerald-200 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `आयु: ${player.ageYears}` : `Age: ${player.ageYears}` })]
													}),
													player.isMinor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/25 border border-sky-300/40 text-sky-100 text-[10px] font-semibold",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: player.ageGroupLabel })]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px] sm:text-xs text-emerald-50/95 flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5 text-emerald-200 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `शामिल: ${joinedLabel}` : `Joined: ${joinedLabel}` })]
											})
										]
									})]
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "relative grid grid-cols-2 lg:grid-cols-4 gap-2.5",
							children: heroKpis.map((kpi) => {
								const Icon = kpi.icon;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-2xl bg-[#0C1933]/95 border ${kpi.borderGlow} px-3.5 py-3 flex items-center gap-3 shadow-sm`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `w-10 h-10 rounded-full ${kpi.iconBg} flex items-center justify-center shrink-0 ${kpi.accent}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-[18px] h-[18px]" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-display text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums",
											children: kpi.value.toLocaleString()
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] sm:text-xs text-slate-300 truncate",
											children: kpi.label
										})]
									})]
								}, kpi.label);
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-slate-50/70 px-3.5 py-4 sm:px-6 sm:py-6 space-y-4 sm:space-y-5",
					children: [
						player.isMinor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5 text-[11px] sm:text-xs text-sky-900 flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4 text-sky-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "नाबालिग सुरक्षा सक्रिय: सार्वजनिक युवा प्रोफ़ाइल पर संपर्क नंबर, ईमेल और सटीक आयु स्वतः छिपाए जाते हैं।" : "Minor Protection Active: Contact details and exact age are automatically hidden on public youth profiles." })]
						}),
						followError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700",
							children: followError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "bg-white border border-slate-200 rounded-2xl p-1 shadow-sm overflow-x-auto no-scrollbar scroll-smooth touch-pan-x",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1 min-w-max",
								children: tabs.map((tab) => {
									const Icon = tab.icon;
									const active = activeTab === tab.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "tab",
										"aria-selected": active,
										onClick: (e) => {
											setActiveTab(tab.id);
											scrollTabIntoSmartView(e.currentTarget);
										},
										className: `inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-[.97] ${active ? "bg-[#4F46E5] text-white shadow-md shadow-indigo-600/20" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label })]
									}, tab.id);
								})
							})
						}),
						activeTab === "overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "w-4 h-4" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-sm sm:text-base font-bold text-slate-900",
												children: isHi ? "खिलाड़ी विवरण" : "Player Details"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
											className: "divide-y divide-slate-100 text-xs sm:text-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
														className: "text-slate-500",
														children: isHi ? "खेलने की भूमिका" : "Playing Role"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right",
														children: primarySport?.playingRole || primarySport?.playingPosition || "Athlete"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
														className: "text-slate-500",
														children: isHi ? "मुख्य खेल" : "Primary Sport"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right",
														children: primarySport?.sportName || "—"
													})]
												}),
												primarySport?.battingStyle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
														className: "text-slate-500",
														children: isHi ? "बल्लेबाज़ी शैली" : "Batting Style"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right",
														children: primarySport.battingStyle
													})]
												}),
												primarySport?.bowlingStyle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
														className: "text-slate-500",
														children: isHi ? "गेंदबाज़ी शैली" : "Bowling Style"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right",
														children: primarySport.bowlingStyle
													})]
												}),
												primarySport?.preferredFoot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
														className: "text-slate-500",
														children: isHi ? "पसंदीदा पैर" : "Preferred Foot"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right",
														children: primarySport.preferredFoot
													})]
												}),
												primarySport?.experienceLevel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
														className: "text-slate-500",
														children: isHi ? "अनुभव स्तर" : "Experience Level"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right",
														children: primarySport.experienceLevel
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
														className: "text-slate-500",
														children: isHi ? "स्थान" : "Location"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right",
														children: [
															player.city,
															player.state,
															player.country
														].filter(Boolean).join(", ")
													})]
												}),
												player.email && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dt", {
														className: "text-slate-500 inline-flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "w-3 h-3" }), isHi ? "ईमेल" : "Email"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-semibold text-slate-900 text-right break-all",
														children: player.email
													})]
												}),
												player.mobileNumber && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "py-2 flex items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dt", {
														className: "text-slate-500 inline-flex items-center gap-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "w-3 h-3" }), isHi ? "फ़ोन" : "Phone"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
														className: "font-mono font-semibold text-slate-900 text-right tabular-nums",
														children: player.mobileNumber
													})]
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-display text-sm sm:text-base font-bold text-slate-900",
													children: isHi ? "करियर आंकड़े" : "Career Stats"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": isHi ? "खेल के अनुसार आंकड़े फ़िल्टर करें" : "Filter career stats by sport",
												value: careerFilter,
												onChange: (e) => setCareerFilter(e.target.value),
												className: "min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ALL",
													children: isHi ? "सभी मैच" : "All Matches"
												}), sportFilterOptions.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: sp,
													children: sp
												}, sp))]
											})]
										}), effectiveCareerSport.includes("kabaddi") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-3 gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "रेड" : "Raid Pts"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.kabaddi.raidPoints
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "टैकल" : "Tackle Pts"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.kabaddi.tacklePoints
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "मैच" : "Matches"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.kabaddi.matches
													})]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-sky-50/90 border border-sky-100 px-3 py-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[11px] font-bold text-indigo-700 mb-0.5",
													children: isHi ? "रेडिंग" : "Raiding"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Total",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.kabaddi.totalPoints
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Bonus",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.kabaddi.bonusPoints
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Super Raids",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.kabaddi.superRaids
															})
														] })
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-emerald-50/90 border border-emerald-100 px-3 py-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[11px] font-bold text-emerald-700 mb-0.5",
													children: isHi ? "डिफेंस" : "Defense"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Tackles",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "text-slate-900",
															children: cardStats.kabaddi.tacklePoints
														})
													] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Super Tackles",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "text-slate-900",
															children: cardStats.kabaddi.superTackles
														})
													] })]
												})]
											})]
										})] }) : effectiveCareerSport.includes("football") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-3 gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "गोल" : "Goals"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.football.goals
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "असिस्ट" : "Assists"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.football.assists
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "मैच" : "Matches"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.football.matches
													})]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-sky-50/90 border border-sky-100 px-3 py-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] font-bold text-indigo-700 mb-0.5",
												children: isHi ? "आक्रमण और रक्षा" : "Attack & Goalkeeping"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Saves",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "text-slate-900",
															children: cardStats.football.saves
														})
													] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Yellow",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "text-slate-900",
															children: cardStats.football.yellowCards
														})
													] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Red",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "text-slate-900",
															children: cardStats.football.redCards
														})
													] })
												]
											})]
										})] }) : effectiveCareerSport.includes("volleyball") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-3 gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "अटैक" : "Attack"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.volleyball.attackPoints
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "ब्लॉक" : "Block"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.volleyball.blockPoints
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "मैच" : "Matches"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.volleyball.matches
													})]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-emerald-50/90 border border-emerald-100 px-3 py-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] font-bold text-emerald-700 mb-0.5",
												children: isHi ? "सर्विस" : "Serving"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px] text-slate-600 tabular-nums",
												children: [
													"Serve Aces",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-slate-900",
														children: cardStats.volleyball.serveAces
													})
												]
											})]
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-3 gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "रन" : "Runs"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.cricket.runs.toLocaleString()
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "विकेट" : "Wickets"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.cricket.wickets
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "text-[10px] font-semibold text-slate-500",
														children: isHi ? "मैच" : "Matches"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5",
														children: cardStats.cricket.matches || cardStats.summary.matchesCount
													})]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-sky-50/90 border border-sky-100 px-3 py-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[11px] font-bold text-indigo-700 mb-0.5",
													children: isHi ? "बल्लेबाज़ी" : "Batting"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Avg",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.cricket.battingAverage
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"SR",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.cricket.strikeRate
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"HS",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.cricket.highestScore
															})
														] })
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-emerald-50/90 border border-emerald-100 px-3 py-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[11px] font-bold text-emerald-700 mb-0.5",
													children: isHi ? "गेंदबाज़ी" : "Bowling"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Avg",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.cricket.bowlingAverage
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Econ",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.cricket.economy
															})
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"BBI",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: cardStats.cricket.bestBowling
															})
														] })
													]
												})]
											})]
										})] })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "w-4 h-4" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
													className: "font-display text-sm sm:text-base font-bold text-slate-900",
													children: [
														isHi ? "अकादमियां" : "Academies",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-slate-400 font-semibold text-xs",
															children: [
																"(",
																player.linkedAcademies.length,
																")"
															]
														})
													]
												})]
											}), player.linkedAcademies.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setActiveTab("academies"),
												className: "text-[11px] font-bold text-[#4F46E5] hover:underline",
												children: isHi ? "सभी" : "View all"
											})]
										}), player.linkedAcademies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 py-1",
											children: isHi ? "अभी कोई अकादमी संबद्ध नहीं है।" : "No academy affiliations linked yet."
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "space-y-2",
											children: player.linkedAcademies.slice(0, 3).map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/academies/${ac.id}`,
												className: "flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200/80 hover:border-indigo-300 hover:bg-slate-50/70 transition-colors",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 overflow-hidden flex items-center justify-center shrink-0",
														children: ac.logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
															src: resolveApiMediaUrl(ac.logoUrl),
															alt: ac.name,
															loading: "lazy",
															decoding: "async",
															className: "w-full h-full object-cover"
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-4 h-4 text-indigo-600" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0 flex-1",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-bold text-xs text-slate-900 truncate",
																children: ac.name
															}), ac.isVerified !== false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px] text-slate-500 truncate",
															children: ac.joinedAt ? `${isHi ? "शामिल" : "Joined"}: ${formatShortDate(ac.joinedAt)}` : [ac.city, ac.state].filter(Boolean).join(", ")
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" })
												]
											}, ac.id))
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Medal, { className: "w-4 h-4" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-display text-sm sm:text-base font-bold text-slate-900",
													children: isHi ? "उपलब्धियां" : "Achievements"
												})]
											}), player.verifiedAchievements.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setActiveTab("achievements"),
												className: "text-[11px] font-bold text-[#4F46E5] hover:underline",
												children: isHi ? "सभी" : "View all"
											})]
										}), player.verifiedAchievements.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 py-1",
											children: isHi ? "इस प्रोफ़ाइल पर अभी तक कोई सत्यापित उपलब्धि प्रकाशित नहीं है।" : "No verified achievements published yet."
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "space-y-2",
											children: player.verifiedAchievements.slice(0, 3).map((ach) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0 flex-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-bold text-xs text-slate-900 truncate",
														children: ach.title
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "text-[11px] text-slate-500 truncate",
														children: [
															ach.level,
															" · ",
															ach.sportName,
															" ·",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "tabular-nums",
																children: ach.year
															})
														]
													})]
												})]
											}, ach.id))
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "w-7 h-7 rounded-lg bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-4 h-4" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
												className: "font-display text-sm sm:text-base font-bold text-slate-900",
												children: [isHi ? "स्किल रील्स" : "Skill Reels", playerReelsQuery.data?.reels?.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-slate-400 font-semibold ml-1 text-xs tabular-nums",
													children: [
														"(",
														playerReelsQuery.data.reels.length,
														")"
													]
												}) : null]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: "/skills",
											className: "text-[11px] font-bold text-[#FF6B00] hover:underline",
											children: isHi ? "सभी देखें →" : "Explore →"
										})]
									}), playerReelsQuery.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-3 sm:grid-cols-6 gap-2",
										children: Array.from({ length: 3 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aspect-[9/16] rounded-xl bg-slate-100 animate-pulse" }, idx))
									}) : (playerReelsQuery.data?.reels || []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 py-1",
										children: isHi ? "इस खिलाड़ी द्वारा अभी तक कोई स्किल वीडियो अपलोड नहीं किया गया है।" : "No skill highlight reels uploaded yet."
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-3 sm:grid-cols-6 gap-2",
										children: (playerReelsQuery.data?.reels || []).map((reel) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/skills/${reel.id}`,
											className: "group relative aspect-[9/16] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 hover:border-[#FF6B00] transition-all",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VideoThumbnail, {
													videoUrl: reel.playbackUrl || reel.dataSaverUrl,
													thumbnailUrl: reel.thumbnailUrl,
													alt: reel.caption || `${player.fullName} skill clip`,
													maxWidth: 480,
													className: "w-full h-full",
													imgClassName: "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300",
													fallbackClassName: "bg-slate-900 text-slate-400"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "absolute inset-x-1.5 bottom-1.5 text-white",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[10px] font-bold truncate",
														children: reel.skillTag || reel.sportType || "Skill"
													})
												})
											]
										}, reel.id))
									})]
								})
							]
						}),
						activeTab === "stats" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3.5",
								children: player.sports.map((sp, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 shadow-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-display text-base font-bold text-slate-900",
											children: sp.sportName
										}), sp.jerseyNumber && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[11px] font-bold tabular-nums",
											children: ["#", sp.jerseyNumber]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
										className: "grid grid-cols-2 gap-2.5 text-xs",
										children: [
											sp.playingRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: "Role"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-800",
												children: sp.playingRole
											})] }),
											sp.playingPosition && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: "Position"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-800",
												children: sp.playingPosition
											})] }),
											sp.battingStyle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: "Batting"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-800",
												children: sp.battingStyle
											})] }),
											sp.bowlingStyle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: "Bowling"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-800",
												children: sp.bowlingStyle
											})] }),
											sp.preferredFoot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: "Foot"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-800",
												children: sp.preferredFoot
											})] }),
											sp.experienceLevel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: "Experience"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-800",
												children: sp.experienceLevel
											})] })
										]
									})]
								}, `${sp.sportName}-${idx}`))
							}), (() => {
								const sportNamesLower = player.sports.map((s) => (s.sportName || "").toLowerCase());
								const showCricket = sportNamesLower.some((s) => s.includes("cricket")) || cardStats.cricket.matches > 0;
								const showKabaddi = sportNamesLower.some((s) => s.includes("kabaddi")) || cardStats.kabaddi.matches > 0;
								const showFootball = sportNamesLower.some((s) => s.includes("football")) || cardStats.football.matches > 0;
								const showVolleyball = sportNamesLower.some((s) => s.includes("volleyball")) || cardStats.volleyball.matches > 0;
								if (!showCricket && !showKabaddi && !showFootball && !showVolleyball) return null;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-2 gap-3.5",
									children: [showCricket && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2 shadow-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-display text-sm font-bold text-slate-900",
												children: isHi ? "क्रिकेट आँकड़े" : "Cricket Totals"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-600 tabular-nums leading-relaxed",
												children: [
													"Matches: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.matches }),
													" ",
													"· Runs: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.runs }),
													" · Avg:",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.battingAverage }),
													" · SR: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.strikeRate }),
													" · HS: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.highestScore })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-600 tabular-nums leading-relaxed",
												children: [
													"Wickets: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.wickets }),
													" ",
													"· Bowl Avg:",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.bowlingAverage }),
													" · Econ: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.economy }),
													" · BBI: ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.bestBowling }),
													" ",
													"· Catches:",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: cardStats.cricket.catches })
												]
											})
										]
									}), (showKabaddi || showFootball || showVolleyball) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2 shadow-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
												className: "font-display text-sm font-bold text-slate-900",
												children: [
													[
														showKabaddi ? "Kabaddi" : "",
														showFootball ? "Football" : "",
														showVolleyball ? "Volleyball" : ""
													].filter(Boolean).join(", "),
													" ",
													isHi ? "आँकड़े" : "Totals"
												]
											}),
											showKabaddi && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-600 tabular-nums",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Kabaddi:" }),
													" ",
													cardStats.kabaddi.matches,
													"M ·",
													" ",
													cardStats.kabaddi.raidPoints,
													" Raid ·",
													" ",
													cardStats.kabaddi.tacklePoints,
													" Tackle ·",
													" ",
													cardStats.kabaddi.superRaids,
													" Super Raids"
												]
											}),
											showFootball && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-600 tabular-nums",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Football:" }),
													" ",
													cardStats.football.matches,
													"M ·",
													" ",
													cardStats.football.goals,
													" Goals ·",
													" ",
													cardStats.football.assists,
													" Assists ·",
													" ",
													cardStats.football.saves,
													" Saves"
												]
											}),
											showVolleyball && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-600 tabular-nums",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Volleyball:" }),
													" ",
													cardStats.volleyball.matches,
													"M ·",
													" ",
													cardStats.volleyball.attackPoints,
													" Attack ·",
													" ",
													cardStats.volleyball.blockPoints,
													" Block ·",
													" ",
													cardStats.volleyball.serveAces,
													" Aces"
												]
											})
										]
									})]
								});
							})()]
						}),
						activeTab === "matches" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm sm:text-base font-bold text-slate-900",
								children: isHi ? `मैच इतिहास (${cardStats.matchHistory.length})` : `Match History (${cardStats.matchHistory.length})`
							}), cardStats.matchHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-3",
								children: isHi ? "अभी तक कोई रिकॉर्ड किया गया मैच उपलब्ध नहीं है।" : "No recorded match performances yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100",
								children: cardStats.matchHistory.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/match/${m.matchId}`,
									className: "py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 hover:bg-slate-50 px-2 rounded-xl transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-xs sm:text-sm text-slate-900",
													children: m.matchTitle || `${m.teamAName} vs ${m.teamBName}`
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold",
													children: m.sportType
												}),
												m.isMvp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold",
													children: "★ MVP"
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500 mt-0.5",
											children: [
												m.tournamentName,
												formatShortDate(m.matchDate),
												m.resultDescription
											].filter(Boolean).join(" · ")
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[11px] font-bold text-indigo-700 tabular-nums shrink-0",
										children: m.performanceSummary || m.status
									})]
								}, m.matchId))
							})]
						}),
						activeTab === "tournaments" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm sm:text-base font-bold text-slate-900",
								children: isHi ? `टूर्नामेंट (${cardStats.tournaments.length})` : `Tournaments (${cardStats.tournaments.length})`
							}), cardStats.tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-3",
								children: isHi ? "अभी तक किसी टूर्नामेंट में भागीदारी दर्ज नहीं है।" : "No tournament participations recorded yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3",
								children: cardStats.tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/tournaments/${t.id}`,
									className: "border border-slate-200/90 rounded-xl p-3 flex items-center gap-3 hover:border-indigo-300 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 overflow-hidden",
											children: t.logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: resolveApiMediaUrl(t.logoUrl),
												alt: t.name,
												loading: "lazy",
												decoding: "async",
												className: "w-full h-full object-cover"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-bold text-xs text-slate-900 truncate",
												children: t.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px] text-slate-500 truncate",
												children: [
													t.sportType,
													t.teamName ? ` · Team: ${t.teamName}` : "",
													t.location ? ` · ${t.location}` : ""
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold shrink-0",
											children: t.status
										})
									]
								}, t.id))
							})]
						}),
						activeTab === "academies" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm sm:text-base font-bold text-slate-900",
								children: isHi ? `अकादमी संबद्धताएं (${player.linkedAcademies.length})` : `Academy Affiliations (${player.linkedAcademies.length})`
							}), player.linkedAcademies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-3",
								children: isHi ? "कोई अकादमी संबद्ध नहीं है।" : "No academy affiliations linked."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3",
								children: player.linkedAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/academies/${ac.id}`,
									className: "border border-slate-200/90 rounded-xl p-3 flex items-center gap-3 hover:border-indigo-300 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 overflow-hidden",
											children: ac.logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: resolveApiMediaUrl(ac.logoUrl),
												alt: ac.name,
												loading: "lazy",
												decoding: "async",
												className: "w-full h-full object-cover"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-4 h-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-xs text-slate-900 truncate",
													children: ac.name
												}), ac.isVerified !== false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px] text-slate-500 truncate",
												children: [[ac.city, ac.state].filter(Boolean).join(", "), ac.joinedAt ? ` · Joined ${formatShortDate(ac.joinedAt)}` : ""]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" })
									]
								}, ac.id))
							})]
						}),
						activeTab === "achievements" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-sm sm:text-base font-bold text-slate-900",
									children: isHi ? `सत्यापित उपलब्धियां (${player.verifiedAchievements.length})` : `Verified Achievements (${player.verifiedAchievements.length})`
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500",
									children: isHi ? "MaidanLive द्वारा प्रमाणित" : "Proof-verified"
								})]
							}), player.verifiedAchievements.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-3",
								children: isHi ? "अभी तक कोई सत्यापित उपलब्धि प्रकाशित नहीं है।" : "No verified achievements have been published yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3",
								children: player.verifiedAchievements.map((ach) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border border-amber-200 bg-amber-50/40 rounded-xl p-3 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3 h-3" }), ach.level]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 tabular-nums",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3 h-3" }), ach.year]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-bold text-slate-900 text-xs",
											children: ach.title
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] font-medium text-slate-600",
											children: [ach.sportName, ach.organizationOrTournament ? ` · ${ach.organizationOrTournament}` : ""]
										}),
										ach.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500 leading-relaxed",
											children: ach.description
										})
									]
								}, ach.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-2 flex flex-wrap items-center justify-center gap-2",
							children: [
								!isOwnCard && (player.userId || player.uniquePlayerId) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setInviteOpen(true),
									className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all active:scale-[.97]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "टीम में आमंत्रित करें" : "Invite to Team" })]
								}),
								!isOwnCard && player.userId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: followBusy,
									onClick: () => void handleToggleFollow(),
									className: `min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all active:scale-[.97] ${followStatus === "ACCEPTED" ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100" : followStatus === "PENDING" ? "bg-amber-50 border-amber-300 text-amber-800" : "bg-indigo-50 border-indigo-200 text-[#4F46E5] hover:bg-indigo-100"}`,
									children: [followStatus === "ACCEPTED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "फ़ॉलो कर रहे हैं" : "Following" })] }) : followStatus === "PENDING" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अनुरोध भेजा गया" : "Requested" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "फ़ॉलो करें" : "Follow" })] }), followersCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono opacity-80 tabular-nums",
										children: [
											"(",
											followersCount,
											")"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShareOpen(true),
									"aria-label": isHi ? "प्रोफ़ाइल शेयर करें" : "Share Profile",
									className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-all active:scale-[.97]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4 text-[#4F46E5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden sm:inline",
										children: isHi ? "शेयर करें" : "Share"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setQrModalOpen(true),
									"aria-label": isHi ? "QR देखें" : "View QR",
									className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-all active:scale-[.97]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-4 h-4 text-[#4F46E5]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden sm:inline",
										children: isHi ? "QR" : "QR"
									})]
								}),
								!isOwnCard && player.userId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => navigate(customerUser ? `/messages?userId=${encodeURIComponent(player.userId || "")}` : "/login"),
									className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-md shadow-orange-600/20 transition-all active:scale-[.97]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "चैट" : "Chat" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setChatShareOpen(true),
									className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-50 border border-orange-200 hover:bg-orange-100 text-[#EA580C] text-xs font-bold transition-all active:scale-[.97]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "चैट में भेजें" : "Send in Chat" })]
								})
							]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: qrModalOpen,
				onClose: () => setQrModalOpen(false),
				title: isHi ? "डिजिटल प्लेयर कार्ड QR कोड" : "Digital Player Card QR Code",
				subtitle: player.uniquePlayerId || player.fullName,
				maxWidthClass: "max-w-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center text-center space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "bg-white border border-slate-200 rounded-2xl p-4 shadow-sm",
							children: qrDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: qrDataUrl,
								alt: "Player QR Code",
								className: "w-52 h-52 object-contain"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-24 h-24 text-slate-400" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-bold text-slate-900 text-sm",
									children: player.fullName
								}),
								player.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-xs font-bold text-indigo-700 tabular-nums",
									children: player.uniquePlayerId
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500 break-all",
									children: publicUrl
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setQrModalOpen(false);
								setShareOpen(true);
							},
							className: "w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-indigo-700 text-white text-xs font-bold transition-all active:scale-[.97]",
							children: isHi ? "पूर्ण कार्ड डाउनलोड / शेयर करें" : "Download / Share Full Card"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SharePlayerProfileModal, {
				open: shareOpen,
				onClose: () => setShareOpen(false),
				player
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareContentModal, {
				open: chatShareOpen,
				onClose: () => setChatShareOpen(false),
				payload: {
					mode: "player",
					playerProfileId: player.id,
					uniquePlayerId: player.uniquePlayerId || player.id,
					fullName: player.fullName
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvitePlayerToTeamModal, {
				open: inviteOpen,
				player: {
					userId: player.userId,
					uniquePlayerId: player.uniquePlayerId,
					name: player.fullName,
					avatarUrl: avatarSrc,
					sportHint: primarySport?.sportName,
					city: locationText
				},
				onClose: () => setInviteOpen(false)
			})
		]
	});
}
export { VerifiedPlayerProfilePage };
