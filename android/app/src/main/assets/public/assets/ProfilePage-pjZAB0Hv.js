import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, $n as Grid3x3, Cn as LoaderCircle, D as Trophy, Fn as Languages, Kn as Heart, Ni as Ban, Oi as BellRing, Pi as BadgeCheck, Q as SlidersHorizontal, Rt as Pencil, Sr as EyeOff, Un as IdCard, W as Sun, Wi as Archive, Xt as Moon, _r as Film, a as X, b as UserCheck, ci as ChevronDown, dt as Settings, g as User, h as Users, j as Trash2, li as Check, lt as Share2, nr as GraduationCap, oi as ChevronRight, ot as ShieldCheck, ri as CircleCheck, un as Megaphone, vn as LogOut, wi as Bookmark, wt as RefreshCw, xi as Building2, xr as Eye, y as UserPlus, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { a as Navigate, f as useSearchParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { t as profile_stadium_banner_1797852696116_default } from "./profile_stadium_banner_1797852696116-DsGV8oZJ.js";
import { a as unsubscribeFromWebPush, c as useScrollRestoration, i as subscribeToWebPush, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { Ct as engagementService, M as DetailPageSkeleton, Mt as academyService, Vt as TeamAvatar, _ as useSavedCollections, g as MediaLightboxModal, it as useTeamsListQuery, jt as FeedbackBanner, nt as useMyTeamsQuery, ot as useMyPlayerSummaryQuery, yt as useMyAcademySummaryQuery } from "./index-qbwMYAnc.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { t as EditAccountProfileModal } from "./EditAccountProfileModal-BMd7mkH8.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { n as useFollowRequestsQuery, t as useBlockedUsersQuery } from "./useUserQueries-CSlmDIDl.js";
import { a as shareNativeOrWeb } from "./fileAndShareService-YtZAx3M0.js";
import { d as buildUserProfileUrl } from "./shareUrl-DbZ8Pzn8.js";
import { t as AppPermissionsPanel } from "./AppPermissionsPanel-BCwOtVG0.js";
import { f as useSpoilerFreeMode } from "./imageOptimize-CM4IdrI7.js";
// src/components/profile/AlertPreferencesPanel.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_PREFS = {
	matchStart: true,
	matchLive: true,
	matchDelayed: true,
	matchResumed: true,
	followedTeams: true,
	favoritePlayers: true,
	scoreUpdates: false,
	matchResults: true,
	tournamentUpdates: true,
	browserPushEnabled: true,
	socialFollows: true,
	socialLikes: true,
	socialComments: true,
	socialMentions: true,
	followedUserPosts: true,
	teamInvites: true,
	directMessages: true
};
var ALERT_CATEGORIES = [
	{
		id: "matches",
		titleEn: "Match Alerts",
		titleHi: "मैच अलर्ट",
		icon: Trophy,
		tintLight: "bg-[#FFF0E3] text-[#FF6B00]",
		tintDark: "bg-[#FF6B00]/15 text-[#FF8A3D]",
		items: [
			{
				key: "matchLive",
				labelEn: "Followed match goes LIVE",
				labelHi: "फ़ॉलो किया गया मैच लाइव होने पर"
			},
			{
				key: "matchStart",
				labelEn: "Upcoming match scheduled",
				labelHi: "आगामी मैच निर्धारित होने पर"
			},
			{
				key: "matchDelayed",
				labelEn: "Match delayed / weather alerts",
				labelHi: "मैच देरी / मौसम अलर्ट"
			},
			{
				key: "matchResumed",
				labelEn: "Match resumed alerts",
				labelHi: "मैच फिर शुरू होने का अलर्ट"
			},
			{
				key: "matchResults",
				labelEn: "Official match results",
				labelHi: "आधिकारिक मैच परिणाम"
			},
			{
				key: "scoreUpdates",
				labelEn: "Live score updates",
				labelHi: "लाइव स्कोर अपडेट"
			}
		]
	},
	{
		id: "teams",
		titleEn: "Teams & Players",
		titleHi: "टीम और खिलाड़ी",
		icon: Users,
		tintLight: "bg-[#E7FBEF] text-[#059669]",
		tintDark: "bg-emerald-500/15 text-emerald-300",
		items: [
			{
				key: "followedTeams",
				labelEn: "Followed team updates",
				labelHi: "फ़ॉलो की गई टीम के अपडेट"
			},
			{
				key: "favoritePlayers",
				labelEn: "Followed player updates",
				labelHi: "फ़ॉलो किए गए खिलाड़ी के अपडेट"
			},
			{
				key: "teamInvites",
				labelEn: "Team squad invites and requests",
				labelHi: "टीम स्क्वाड आमंत्रण और अनुरोध"
			}
		]
	},
	{
		id: "tournament",
		titleEn: "Tournament & Announcements",
		titleHi: "टूर्नामेंट और घोषणाएं",
		icon: Megaphone,
		tintLight: "bg-[#EEF2FF] text-[#4F46E5]",
		tintDark: "bg-indigo-500/15 text-indigo-300",
		items: [{
			key: "tournamentUpdates",
			labelEn: "Tournament announcements & official updates",
			labelHi: "टूर्नामेंट घोषणाएं और आधिकारिक अपडेट"
		}]
	},
	{
		id: "social",
		titleEn: "Social & Activity",
		titleHi: "सोशल और गतिविधि",
		icon: Heart,
		tintLight: "bg-[#FFEBF0] text-[#E11D48]",
		tintDark: "bg-rose-500/15 text-rose-300",
		items: [
			{
				key: "socialFollows",
				labelEn: "New followers and follow-backs",
				labelHi: "नए फ़ॉलोअर्स और फ़ॉलो-बैक"
			},
			{
				key: "followedUserPosts",
				labelEn: "New updates from people you follow",
				labelHi: "जिन लोगों को आप फ़ॉलो करते हैं उनके नए अपडेट"
			},
			{
				key: "socialComments",
				labelEn: "Comments and replies on your posts",
				labelHi: "आपकी पोस्ट पर कमेंट्स और रिप्लाई"
			},
			{
				key: "socialMentions",
				labelEn: "@username mentions",
				labelHi: "@username मेंशन"
			},
			{
				key: "socialLikes",
				labelEn: "Likes on your updates",
				labelHi: "आपके अपडेट पर लाइक्स"
			}
		]
	},
	{
		id: "push",
		titleEn: "Push & Background Alerts",
		titleHi: "पुश और बैकग्राउंड अलर्ट",
		icon: BellRing,
		tintLight: "bg-[#F2ECFF] text-[#6D28D9]",
		tintDark: "bg-violet-500/15 text-violet-300",
		items: [{
			key: "browserPushEnabled",
			labelEn: "Background push alerts (match start and DMs)",
			labelHi: "बैकग्राउंड पुश अलर्ट (मैच शुरुआत और डीएम)"
		}]
	}
];
function AlertPreferencesPanel({ isDarkArena, isHi, onError, onSuccess }) {
	const { customerUser, updateCustomerUser } = useAuth();
	const [prefs, setPrefs] = (0, import_react.useState)({
		...DEFAULT_PREFS,
		...customerUser?.notificationPreferences || {}
	});
	const prefsRef = (0, import_react.useRef)(prefs);
	prefsRef.current = prefs;
	const [openCategories, setOpenCategories] = (0, import_react.useState)({
		matches: false,
		teams: false,
		tournament: false,
		social: false,
		push: false
	});
	const [localError, setLocalError] = (0, import_react.useState)(null);
	const saveQueueRef = (0, import_react.useRef)(Promise.resolve());
	const customerUserRef = (0, import_react.useRef)(customerUser);
	customerUserRef.current = customerUser;
	(0, import_react.useEffect)(() => {
		if (customerUser?.notificationPreferences) {
			const merged = {
				...DEFAULT_PREFS,
				...customerUser.notificationPreferences
			};
			prefsRef.current = merged;
			setPrefs(merged);
		}
	}, [customerUser?.notificationPreferences]);
	function toggleCategory(id) {
		setOpenCategories((prev) => ({
			...prev,
			[id]: !prev[id]
		}));
	}
	function handleTogglePreference(key) {
		if (!customerUserRef.current) return;
		const prevValue = Boolean(prefsRef.current[key]);
		const nextValue = !prevValue;
		const optimisticPrefs = {
			...prefsRef.current,
			[key]: nextValue
		};
		setLocalError(null);
		prefsRef.current = optimisticPrefs;
		setPrefs(optimisticPrefs);
		saveQueueRef.current = saveQueueRef.current.then(async () => {
			if (key === "browserPushEnabled") {
				if (nextValue) {
					const pushRes = await subscribeToWebPush();
					if (!pushRes.ok) throw new Error(pushRes.reason || "Push notifications could not be enabled.");
				} else await unsubscribeFromWebPush().catch(() => {});
			}
			const payloadToSave = {
				...prefsRef.current,
				[key]: nextValue
			};
			const saved = await platformOpsService.updateNotificationPreferences(payloadToSave);
			const merged = {
				...DEFAULT_PREFS,
				...saved
			};
			prefsRef.current = merged;
			setPrefs(merged);
			if (customerUserRef.current) updateCustomerUser({
				...customerUserRef.current,
				notificationPreferences: saved
			});
			onSuccess?.(key === "browserPushEnabled" ? nextValue ? isHi ? "पुश नोटिफिकेशन चालू किए गए।" : "Push notifications enabled." : isHi ? "पुश नोटिफिकेशन बंद किए गए।" : "Push notifications disabled." : isHi ? "अलर्ट प्राथमिकता सहेजी गई।" : "Alert preference saved.");
		}).catch((err) => {
			const reverted = {
				...prefsRef.current,
				[key]: prevValue
			};
			prefsRef.current = reverted;
			setPrefs(reverted);
			const msg = extractApiError(err, "Failed to save alert preference.");
			setLocalError(msg);
			onError?.(msg);
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2 pt-2",
		children: [localError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			role: "alert",
			className: `text-[11.5px] font-medium px-3 py-2 rounded-xl border ${isDarkArena ? "bg-red-500/10 border-red-500/25 text-red-300" : "bg-red-50 border-red-200 text-red-600"}`,
			children: localError
		}), ALERT_CATEGORIES.map((cat) => {
			const Icon = cat.icon;
			const isOpen = openCategories[cat.id];
			const enabledCount = cat.items.filter((i) => Boolean(prefs[i.key])).length;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-[16px] overflow-hidden transition-colors ${isDarkArena ? "bg-white/[0.04] border border-white/[0.07]" : "bg-[#F7F9FC]"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => toggleCategory(cat.id),
					"aria-expanded": isOpen,
					className: `w-full px-3 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors ${isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-100/70"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 ${isDarkArena ? cat.tintDark : cat.tintLight}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-[17px] h-[17px]" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[13.5px] font-semibold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
								children: isHi ? cat.titleHi : cat.titleEn
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `text-[11px] tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [
									enabledCount,
									"/",
									cat.items.length,
									" ",
									isHi ? "चालू" : "enabled"
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-4 h-4 shrink-0 transition-transform duration-250 motion-reduce:transition-none ${isOpen ? "rotate-180" : "rotate-0"} ${isDarkArena ? "text-slate-400" : "text-slate-500"}` })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `grid transition-all duration-250 ease-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `px-3 pb-2.5 pt-1 space-y-1 border-t ${isDarkArena ? "border-white/[0.07]" : "border-slate-200/60"}`,
							children: cat.items.map((item) => {
								const checked = Boolean(prefs[item.key]);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onClick: () => handleTogglePreference(item.key),
									role: "switch",
									tabIndex: 0,
									"aria-checked": checked,
									onKeyDown: (e) => {
										if (e.key === "Enter" || e.key === " ") {
											e.preventDefault();
											handleTogglePreference(item.key);
										}
									},
									className: `flex items-center justify-between gap-3 py-2 px-1 rounded-lg cursor-pointer transition-colors ${isDarkArena ? "hover:bg-white/[0.03]" : "hover:bg-white/70"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-[12.5px] leading-snug font-medium ${isDarkArena ? "text-slate-200" : "text-slate-700"}`,
										children: isHi ? item.labelHi : item.labelEn
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										className: `relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full p-[2px] transition-colors duration-200 motion-reduce:transition-none ${checked ? "bg-[#FF6B00]" : isDarkArena ? "bg-slate-600" : "bg-[#CBD5E1]"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `pointer-events-none inline-block h-[20px] w-[20px] rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${checked ? "translate-x-[18px]" : "translate-x-0"}` })
									})]
								}, item.key);
							})
						})
					})
				})]
			}, cat.id);
		})]
	});
}
// src/components/profile/SavedItemsModal.tsx
function getPostThumbUrl(post) {
	const first = post.mediaItems?.[0];
	if (!first) return "";
	if (first.type === "video") return first.thumbnailUrl || "";
	return first.url || first.thumbnailUrl || "";
}
function isClipPost(post, collection) {
	if (collection === "Match Clips" || collection === "Drills") return true;
	if (post.category === "MATCH_MEDIA") return true;
	return Boolean(post.mediaItems?.some((m) => m.type === "video"));
}
function SavedItemsModal({ open, isDarkArena, isHi, onClose }) {
	const { customerUser, updateCustomerUser } = useAuth();
	const queryClient = useQueryClient();
	const [activeTab, setActiveTab] = (0, import_react.useState)("all");
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const { collections } = useSavedCollections(customerUser?.id);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setActiveTab("all");
	}, [open]);
	const savedPostsQuery = useQuery({
		queryKey: [
			"savedHub",
			"posts",
			customerUser?.id || "guest"
		],
		queryFn: () => communityService.listPosts({
			savedOnly: true,
			limit: 60
		}, true),
		enabled: open && Boolean(customerUser),
		staleTime: 15e3
	});
	const academyBookmarkIdsQuery = useQuery({
		queryKey: [
			"savedHub",
			"academyIds",
			customerUser?.id || "guest"
		],
		queryFn: () => academyService.getMyBookmarks(),
		enabled: open && Boolean(customerUser),
		staleTime: 15e3
	});
	const savedAcademiesQuery = useQuery({
		queryKey: [
			"savedHub",
			"academies",
			customerUser?.id || "guest",
			(academyBookmarkIdsQuery.data || []).join(",")
		],
		queryFn: async () => {
			const ids = academyBookmarkIdsQuery.data || [];
			if (ids.length === 0) return [];
			return (await Promise.allSettled(ids.slice(0, 30).map((aid) => academyService.getAcademyDetail(aid)))).filter((r) => r.status === "fulfilled").map((r) => r.value);
		},
		enabled: open && Boolean(customerUser) && Array.isArray(academyBookmarkIdsQuery.data),
		staleTime: 15e3
	});
	const allTeamsQuery = useTeamsListQuery(void 0, open && Boolean(customerUser));
	const savedPosts = savedPostsQuery.data?.posts || [];
	const savedAcademies = savedAcademiesQuery.data || [];
	const followedTeamIds = (0, import_react.useMemo)(() => new Set(customerUser?.followedTeamIds || []), [customerUser?.followedTeamIds]);
	const savedTeams = (0, import_react.useMemo)(() => (allTeamsQuery.data || []).filter((t) => followedTeamIds.has(t.id)), [allTeamsQuery.data, followedTeamIds]);
	const clipPosts = (0, import_react.useMemo)(() => savedPosts.filter((p) => isClipPost(p, collections[p.id])), [savedPosts, collections]);
	const tournamentPosts = (0, import_react.useMemo)(() => savedPosts.filter((p) => collections[p.id] === "Tournaments" || Boolean(p.linkedTournament) || p.category === "TOURNAMENT_ANNOUNCEMENT"), [savedPosts, collections]);
	const regularPosts = (0, import_react.useMemo)(() => savedPosts.filter((p) => !isClipPost(p, collections[p.id]) && collections[p.id] !== "Tournaments" && !p.linkedTournament && p.category !== "TOURNAMENT_ANNOUNCEMENT"), [savedPosts, collections]);
	const totalCount = savedPosts.length + savedAcademies.length + savedTeams.length;
	const isLoading = savedPostsQuery.isLoading || academyBookmarkIdsQuery.isLoading || Boolean(academyBookmarkIdsQuery.data?.length) && savedAcademiesQuery.isLoading;
	const tabs = [
		{
			id: "all",
			label: isHi ? "सभी" : "All",
			count: totalCount,
			icon: Grid3x3
		},
		{
			id: "posts",
			label: isHi ? "पोस्ट" : "Posts",
			count: regularPosts.length,
			icon: Bookmark
		},
		{
			id: "clips",
			label: isHi ? "रील्स/क्लिप्स" : "Clips",
			count: clipPosts.length,
			icon: Film
		},
		{
			id: "tournaments",
			label: isHi ? "टूर्नामेंट" : "Tournaments",
			count: tournamentPosts.length,
			icon: Trophy
		},
		{
			id: "academies",
			label: isHi ? "अकादमी" : "Academies",
			count: savedAcademies.length,
			icon: Building2
		},
		{
			id: "teams",
			label: isHi ? "टीम्स" : "Teams",
			count: savedTeams.length,
			icon: Users
		}
	];
	async function handleUnsavePost(postId) {
		setBusyId(`post:${postId}`);
		try {
			await communityService.toggleBookmark(postId);
			await queryClient.invalidateQueries({ queryKey: ["savedHub"] });
			await queryClient.invalidateQueries({ queryKey: ["community"] });
		} finally {
			setBusyId(null);
		}
	}
	async function handleUnsaveAcademy(academyId) {
		setBusyId(`academy:${academyId}`);
		try {
			await academyService.toggleBookmark(academyId);
			await queryClient.invalidateQueries({ queryKey: ["savedHub"] });
			await queryClient.invalidateQueries({ queryKey: ["academyBookmarks"] });
		} finally {
			setBusyId(null);
		}
	}
	async function handleUnsaveTeam(teamId) {
		setBusyId(`team:${teamId}`);
		try {
			const res = await engagementService.unfollowTeam(teamId);
			if (customerUser) updateCustomerUser({
				...customerUser,
				followedTeamIds: res.followedTeamIds
			});
			await Promise.all([queryClient.invalidateQueries({ queryKey: ["teams"] }), queryClient.invalidateQueries({ queryKey: ["savedHub"] })]);
		} finally {
			setBusyId(null);
		}
	}
	if (!open) return null;
	const displayedPosts = activeTab === "all" ? savedPosts : activeTab === "posts" ? regularPosts : activeTab === "clips" ? clipPosts : activeTab === "tournaments" ? tournamentPosts : [];
	const showAcademies = activeTab === "all" || activeTab === "academies";
	const showTeams = activeTab === "all" || activeTab === "teams";
	const hasVisibleItems = displayedPosts.length > 0 || showAcademies && savedAcademies.length > 0 || showTeams && savedTeams.length > 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		onClick: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		className: "fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden ${isDarkArena ? "bg-[#0E1420] border-white/10 text-white" : "bg-white border-slate-200 text-[#0B162B]"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `px-5 py-4 border-b flex items-center justify-between shrink-0 ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-9 h-9 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "w-[18px] h-[18px] fill-[#FF6B00]" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display font-extrabold text-base leading-tight",
							children: isHi ? "सेव किया गया" : "Saved"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[11px] ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: isHi ? `${totalCount} आइटम सेव किए गए` : `${totalCount} saved item${totalCount === 1 ? "" : "s"}`
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "Close saved items",
						className: `w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition ${isDarkArena ? "hover:bg-white/10 text-slate-300" : "hover:bg-slate-100 text-slate-600"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `px-4 py-2.5 border-b flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
					children: tabs.map((tab) => {
						const active = activeTab === tab.id;
						const Icon = tab.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setActiveTab(tab.id),
							className: `min-h-[34px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${active ? "bg-[#FF6B00] text-white shadow-sm shadow-orange-500/25" : isDarkArena ? "bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10" : "bg-slate-100/80 text-slate-700 hover:bg-slate-200/80"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label }),
								tab.count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${active ? "bg-white/25 text-white" : isDarkArena ? "bg-white/10 text-slate-300" : "bg-white text-slate-600"}`,
									children: tab.count
								})
							]
						}, tab.id);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 overflow-y-auto p-4 space-y-5",
					children: isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center justify-center py-14",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-[#FF6B00]" })
					}) : !hasVisibleItems ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-12 text-center space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${isDarkArena ? "bg-white/5 text-slate-400" : "bg-orange-50 text-[#FF6B00]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "w-6 h-6" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-bold",
								children: isHi ? "इस कैटेगरी में कुछ भी सेव नहीं है" : "Nothing saved here yet"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-xs max-w-xs mx-auto ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "पोस्ट, क्लिप्स, अकादमी या टीम पर बुकमार्क आइकन दबाएं ताकि वे यहाँ दिखें।" : "Tap the bookmark icon on posts, clips, academies, or teams to keep them organized here."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: activeTab === "academies" ? "/academies" : activeTab === "teams" ? "/teams" : "/updates",
								onClick: onClose,
								className: "inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C]",
								children: activeTab === "academies" ? isHi ? "अकादमी देखें" : "Explore Academies" : activeTab === "teams" ? isHi ? "टीम्स देखें" : "Explore Teams" : isHi ? "अपडेट्स देखें" : "Explore Updates"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						displayedPosts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [activeTab === "all" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: `text-xs font-extrabold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [
									isHi ? "पोस्ट्स व क्लिप्स" : "Posts & Clips",
									" (",
									displayedPosts.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-2",
								children: displayedPosts.map((post) => {
									const thumb = getPostThumbUrl(post);
									const isClip = isClipPost(post, collections[post.id]);
									const busy = busyId === `post:${post.id}`;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `group relative aspect-square rounded-2xl overflow-hidden border ${isDarkArena ? "bg-[#141A26] border-white/10" : "bg-slate-100 border-slate-200/70"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/updates/${encodeURIComponent(post.id)}`,
											onClick: onClose,
											className: "block w-full h-full",
											children: [
												thumb ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
													src: thumb,
													alt: post.caption || "Saved post",
													variant: "post",
													maxWidth: 320,
													className: "w-full h-full",
													imgClassName: "w-full h-full object-cover"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "w-full h-full p-2.5 flex flex-col justify-between bg-gradient-to-br from-orange-50 to-amber-50 text-[#0B162B]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[10px] font-bold uppercase text-[#FF6B00]",
														children: post.category.replace(/_/g, " ")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-semibold line-clamp-3 leading-snug",
														children: post.caption || post.author?.name || "Saved update"
													})]
												}),
												isClip && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-bold inline-flex items-center gap-0.5",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-2.5 h-2.5" })
												}),
												collections[post.id] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute bottom-2 left-2 right-2 truncate px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[9px] font-semibold",
													children: collections[post.id]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy,
											onClick: (e) => {
												e.stopPropagation();
												handleUnsavePost(post.id);
											},
											"aria-label": "Remove from saved",
											className: "absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-[#FF6B00] shadow-xs flex items-center justify-center hover:bg-white cursor-pointer disabled:opacity-50",
											children: busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "w-3.5 h-3.5 fill-[#FF6B00]" })
										})]
									}, post.id);
								})
							})]
						}),
						showAcademies && savedAcademies.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [activeTab === "all" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: `text-xs font-extrabold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [
									isHi ? "सेव की गई अकादमी" : "Academies",
									" (",
									savedAcademies.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
								children: savedAcademies.map((ac) => {
									const acId = ac.id || ac._id;
									const busy = busyId === `academy:${acId}`;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `rounded-2xl border p-2.5 flex items-center gap-3 ${isDarkArena ? "bg-[#141A26] border-white/10" : "bg-[#F8FAFC] border-slate-200/70"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/academies/${encodeURIComponent(acId)}`,
											onClick: onClose,
											className: "flex items-center gap-3 min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-slate-900",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
													src: ac.coverImageUrl || ac.logoUrl,
													alt: ac.name,
													name: ac.name,
													variant: "team",
													maxWidth: 128,
													className: "w-full h-full"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-bold truncate",
													children: ac.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `text-[11px] truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: [ac.city, ac.state].filter(Boolean).join(", ") || "Sports Academy"
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy,
											onClick: () => void handleUnsaveAcademy(acId),
											"aria-label": "Remove saved academy",
											className: "w-8 h-8 rounded-lg bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0 hover:bg-orange-100 cursor-pointer disabled:opacity-50",
											children: busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "w-4 h-4 fill-[#FF6B00]" })
										})]
									}, acId);
								})
							})]
						}),
						showTeams && savedTeams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [activeTab === "all" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: `text-xs font-extrabold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [
									isHi ? "सेव की गई टीम्स" : "Teams",
									" (",
									savedTeams.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
								children: savedTeams.map((team) => {
									const busy = busyId === `team:${team.id}`;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `rounded-2xl border p-2.5 flex items-center gap-3 ${isDarkArena ? "bg-[#141A26] border-white/10" : "bg-[#F8FAFC] border-slate-200/70"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/teams/${encodeURIComponent(team.id)}`,
											onClick: onClose,
											className: "flex items-center gap-3 min-w-0 flex-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												name: team.name,
												logoUrl: team.logoUrl,
												size: "sm",
												variant: "team",
												fallbackMode: "placeholder"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-bold truncate",
													children: team.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `text-[11px] truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: team.sportType || "Team"
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busy,
											onClick: () => void handleUnsaveTeam(team.id),
											"aria-label": "Remove saved team",
											className: "w-8 h-8 rounded-lg bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0 hover:bg-orange-100 cursor-pointer disabled:opacity-50",
											children: busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "w-4 h-4 fill-[#FF6B00]" })
										})]
									}, team.id);
								})
							})]
						})
					] })
				})
			]
		})
	});
}
// src/pages/customer/ProfilePage.tsx
function ProfilePage() {
	const { customerUser, customerLoading, refreshCustomer, logoutCustomer } = useAuth();
	const { language, setLanguage, t } = useLanguage();
	const { isDarkArena, setTheme } = useCustomerTheme();
	const { spoilerFree, toggleSpoilerFree } = useSpoilerFreeMode();
	const isHi = language === "hi";
	const { customerScope } = useViewerScope();
	const queryClient = useQueryClient();
	useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const [editModalOpen, setEditModalOpen] = (0, import_react.useState)(false);
	const [savedModalOpen, setSavedModalOpen] = (0, import_react.useState)(false);
	const [avatarLightboxOpen, setAvatarLightboxOpen] = (0, import_react.useState)(false);
	const [alertPrefsOpen, setAlertPrefsOpen] = (0, import_react.useState)(false);
	const [appearanceOpen, setAppearanceOpen] = (0, import_react.useState)(false);
	const [permissionsOpen, setPermissionsOpen] = (0, import_react.useState)(false);
	const [teamActionBusyId, setTeamActionBusyId] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const academySummaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
	const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
	const myTournamentAppsQuery = useQuery({
		queryKey: [
			"userPrivate",
			"tournamentApplications",
			customerScope
		],
		queryFn: () => platformOpsService.listMyTournamentApplications(),
		enabled: Boolean(customerUser),
		staleTime: CACHE_POLICIES.tournaments.staleTime,
		gcTime: CACHE_POLICIES.tournaments.gcTime
	});
	const followRequestsQuery = useFollowRequestsQuery(Boolean(customerUser));
	const blockedUsersQuery = useBlockedUsersQuery(Boolean(customerUser));
	const allTeamsQuery = useTeamsListQuery(void 0, Boolean(customerUser && (customerUser.followedTeamIds?.length ?? 0) > 0));
	const savedPostsCountQuery = useQuery({
		queryKey: [
			"savedHub",
			"postsCount",
			customerScope
		],
		queryFn: () => communityService.listPosts({
			savedOnly: true,
			limit: 1
		}, true),
		enabled: Boolean(customerUser),
		staleTime: 0,
		refetchOnMount: "always"
	});
	const savedAcademiesCountQuery = useQuery({
		queryKey: [
			"savedHub",
			"academyIds",
			customerUser?.id || "guest"
		],
		queryFn: () => academyService.getMyBookmarks(),
		enabled: Boolean(customerUser),
		staleTime: 0,
		refetchOnMount: "always"
	});
	const validFollowedTeamsCount = (() => {
		const ids = customerUser?.followedTeamIds || [];
		if (ids.length === 0) return 0;
		const idSet = new Set(ids);
		const activeTeams = allTeamsQuery.data;
		if (!activeTeams) return 0;
		return activeTeams.filter((t) => idSet.has(t.id)).length;
	})();
	const totalSavedCount = (savedPostsCountQuery.data?.total ?? 0) + (savedAcademiesCountQuery.data?.length ?? 0) + validFollowedTeamsCount;
	const playerSummary = playerSummaryQuery.data ?? null;
	const academySummary = academySummaryQuery.data ? {
		ownedCount: academySummaryQuery.data.ownedCount,
		unreadEnquiries: academySummaryQuery.data.unreadEnquiries
	} : null;
	const hasCreatedTournament = (myTournamentAppsQuery.data || []).length > 0;
	const hasCreatedTeam = (myTeamsQuery.data?.teams || []).some((t) => Boolean(t.isCreator || t.joinedVia === "CREATOR"));
	const hasCreatedAcademy = (academySummary?.ownedCount || 0) > 0;
	const followRequests = followRequestsQuery.data || [];
	const blockedUsers = blockedUsersQuery.data || [];
	const archivedTeams = (myTeamsQuery.data?.archivedTeams || []).filter((t) => t.myPermissions?.editTeam || [
		"CAPTAIN",
		"MANAGER",
		"COACH"
	].includes(String(t.myRoleInTeam || "")));
	const deletedTeams = (myTeamsQuery.data?.deletedTeams || []).filter((t) => t.myPermissions?.editTeam || [
		"CAPTAIN",
		"MANAGER",
		"COACH"
	].includes(String(t.myRoleInTeam || "")));
	useScrollRestoration("profile", { ready: !customerLoading });
	(0, import_react.useEffect)(() => {
		if (searchParams.get("edit") === "1" && customerUser) {
			setEditModalOpen(true);
			const next = new URLSearchParams(searchParams);
			next.delete("edit");
			setSearchParams(next, { replace: true });
		}
	}, [
		searchParams,
		setSearchParams,
		customerUser
	]);
	if (customerLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-8 py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPageSkeleton, {})
	});
	if (!customerUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/login",
		replace: true
	});
	async function handleShareMyProfile() {
		if (!customerUser) return;
		const url = buildUserProfileUrl(customerUser.username, customerUser.id);
		if (await shareNativeOrWeb({
			title: `${customerUser.name} on MaidanLive`,
			text: `Check out ${customerUser.name}'s sports profile on MaidanLive`,
			url
		}) === "copied") setSuccess("Profile link copied to clipboard.");
	}
	async function handleRespondFollowReq(followerUserId, action) {
		const queryKey = queryKeys.followRequests(customerScope);
		const previous = queryClient.getQueryData(queryKey);
		queryClient.setQueryData(queryKey, (prev) => prev ? prev.filter((r) => r.userId !== followerUserId) : prev);
		setError(null);
		try {
			await communityService.respondFollowRequest(followerUserId, action);
			queryClient.invalidateQueries({ queryKey: ["userProfile"] });
			refreshCustomer();
		} catch (err) {
			if (previous !== void 0) queryClient.setQueryData(queryKey, previous);
			else queryClient.invalidateQueries({ queryKey });
			setError(extractApiError(err, "Unable to update follow request."));
		}
	}
	async function handleUnblock(userId) {
		const queryKey = queryKeys.blockedUsers(customerScope);
		const previous = queryClient.getQueryData(queryKey);
		queryClient.setQueryData(queryKey, (prev) => prev ? prev.filter((u) => u.id !== userId) : prev);
		setError(null);
		try {
			await communityService.toggleBlockUser(userId);
			queryClient.invalidateQueries({ queryKey: ["userProfile"] });
		} catch (err) {
			if (previous !== void 0) queryClient.setQueryData(queryKey, previous);
			else queryClient.invalidateQueries({ queryKey });
			setError(extractApiError(err, "Unable to unblock user."));
		}
	}
	async function handleUnarchiveTeam(teamId, teamName) {
		try {
			setTeamActionBusyId(teamId);
			setError(null);
			await communityService.unarchiveTeam(teamId);
			setSuccess(`${teamName} unarchived and restored to active teams.`);
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			queryClient.invalidateQueries({ queryKey: ["teamsList"] });
			queryClient.invalidateQueries({ queryKey: ["teamDetail"] });
		} catch (err) {
			setError(extractApiError(err, "Unable to unarchive team."));
		} finally {
			setTeamActionBusyId(null);
		}
	}
	async function handleRestoreDeletedTeam(teamId, teamName) {
		try {
			setTeamActionBusyId(teamId);
			setError(null);
			await communityService.restoreTeam(teamId);
			setSuccess(`${teamName} restored successfully.`);
			queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
			queryClient.invalidateQueries({ queryKey: ["teamsList"] });
			queryClient.invalidateQueries({ queryKey: ["teamDetail"] });
		} catch (err) {
			setError(extractApiError(err, "Unable to restore team."));
		} finally {
			setTeamActionBusyId(null);
		}
	}
	const publicProfileLink = customerUser.username ? `/u/${encodeURIComponent(customerUser.username)}` : `/users/${customerUser.id}`;
	const surface = isDarkArena ? "bg-[#121927] border-white/10 text-slate-100" : "bg-white border-slate-200 text-slate-900";
	const muted = isDarkArena ? "text-slate-400" : "text-slate-500";
	const subtleCard = isDarkArena ? "bg-[#0E1320] border-white/10" : "bg-slate-50 border-slate-200";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full max-w-3xl lg:max-w-4xl mx-auto px-3 sm:px-5 lg:px-6 py-3 sm:py-4 space-y-2.5 sm:space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative overflow-hidden rounded-[22px] sm:rounded-[26px] bg-[#0B162B] shadow-[0_8px_28px_rgba(11,22,43,0.18)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: profile_stadium_banner_1797852696116_default,
						alt: "",
						"aria-hidden": "true",
						className: "pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B162B]/90 via-[#0B162B]/65 to-[#4A1E04]/30"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						"aria-hidden": "true",
						className: "pointer-events-none select-none absolute inset-x-0 bottom-1 sm:bottom-0 flex items-center justify-center font-display font-black uppercase tracking-[0.2em] text-white/[0.08] text-[clamp(2.1rem,9.5vw,4.75rem)] leading-none whitespace-nowrap",
						children: "MAIDANLIVE"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-10 p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4",
						children: [customerUser.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setAvatarLightboxOpen(true),
							"aria-label": "View profile photo",
							title: "View profile photo",
							className: "group relative w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-full overflow-hidden border-2 border-white/25 shadow-[0_6px_20px_rgba(0,0,0,0.3)] shrink-0 hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
								src: customerUser.avatarUrl,
								name: customerUser.name,
								alt: customerUser.name,
								variant: "avatar",
								maxWidth: 180,
								showSkeleton: false,
								className: "w-full h-full rounded-full font-extrabold text-xl",
								fallbackClassName: "bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
							src: null,
							name: customerUser.name,
							alt: customerUser.name,
							variant: "avatar",
							showSkeleton: false,
							className: "w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-full shadow-[0_6px_22px_rgba(255,107,0,0.38)] shrink-0 font-extrabold text-[28px] tracking-tight",
							fallbackClassName: "bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
											className: "font-display text-[19px] sm:text-[22px] font-extrabold text-white tracking-tight truncate leading-tight",
											children: customerUser.name
										}), playerSummary?.hasVerificationBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, {
											className: "w-[18px] h-[18px] sm:w-5 sm:h-5 text-emerald-400 fill-emerald-500/20 shrink-0",
											"aria-label": isHi ? "सत्यापित खिलाड़ी" : "Verified Player"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[12.5px] sm:text-[13.5px] text-slate-200/85 mt-0.5 truncate",
										children: customerUser.username ? `@${customerUser.username}` : customerUser.email
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5 shrink-0 pt-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setEditModalOpen(true),
										"aria-label": "Edit profile",
										title: "Edit profile",
										className: "w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] border border-white/25 bg-white/10 hover:bg-white/20 backdrop-blur-xs text-white transition-all active:scale-[.95] cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-4 h-4" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: handleShareMyProfile,
										"aria-label": "Share profile",
										title: "Share profile",
										className: "w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] border border-white/25 bg-white/10 hover:bg-white/20 backdrop-blur-xs text-white transition-all active:scale-[.95] cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" })
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: publicProfileLink,
									className: "min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF4EA] hover:bg-white text-[#C2410C] text-[12.5px] sm:text-[13px] font-bold shadow-sm transition-all active:scale-[.97] whitespace-nowrap",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "w-3.5 h-3.5" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मेरी प्रोफ़ाइल" : "My Profile" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })
									]
								})
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: success,
				onDismiss: () => setSuccess(null)
			}),
			followRequests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-2xl p-4 sm:p-5 shadow-sm space-y-3 border ${surface}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-8 h-8 rounded-lg bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display font-bold text-sm sm:text-base",
						children: ["Pending Follow Requests", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "ml-1.5 text-xs font-semibold text-[#EA580C]",
							children: [
								"(",
								followRequests.length,
								")"
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: followRequests.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center justify-between gap-3 p-2.5 rounded-xl border ${subtleCard}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: req.username ? `/u/${encodeURIComponent(req.username)}` : `/users/${req.userId}`,
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
								src: req.avatarUrl,
								name: req.name,
								alt: req.name,
								variant: "avatar",
								maxWidth: 96,
								showSkeleton: false,
								className: "w-9 h-9 rounded-full shrink-0 text-xs font-bold",
								fallbackClassName: "bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold truncate",
									children: req.name
								}), req.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-[11px] font-mono truncate ${muted}`,
									children: ["@", req.username]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => handleRespondFollowReq(req.userId, "ACCEPT"),
								className: "min-h-[36px] px-3 rounded-lg bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1 shadow-md shadow-orange-600/20 transition-all active:scale-[.97]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Accept" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleRespondFollowReq(req.userId, "REJECT"),
								className: `min-h-[36px] px-3 rounded-lg border text-xs font-semibold transition-all active:scale-[.97] ${isDarkArena ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`,
								children: "Decline"
							})]
						})]
					}, req.userId))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5 sm:space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSavedModalOpen(true),
						className: `w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 active:scale-[.99] text-left cursor-pointer ${isDarkArena ? "bg-[#121927] border-white/10 hover:bg-white/[0.06]" : "bg-white border-slate-100/90 hover:bg-slate-50/70 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A3D]" : "bg-[#FFF0E3] text-[#FF6B00]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "w-5 h-5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
									children: isHi ? "सेव किया गया" : "Saved"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[12px] leading-snug truncate mt-0.5 ${muted}`,
									children: isHi ? "आपके सेव किए गए पोस्ट, रील्स, हाइलाइट्स और बहुत कुछ।" : "Your saved posts, reels, highlights and more."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `min-w-[26px] h-[22px] px-2 rounded-full inline-flex items-center justify-center text-[11.5px] font-extrabold tabular-nums ${isDarkArena ? "bg-[#FF6B00]/20 text-[#FF8A3D]" : "bg-[#FFF0E3] text-[#FF6B00]"}`,
								"aria-label": `${totalSavedCount} saved items`,
								children: totalSavedCount
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: `w-5 h-5 shrink-0 ${muted}` })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A3D]" : "bg-[#FFF0E3] text-[#FF6B00]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-5 h-5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
									children: isHi ? "टूर्नामेंट आवेदन" : "Tournament Applications"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`,
									children: hasCreatedTournament ? isHi ? `${myTournamentAppsQuery.data?.length} आवेदन · सत्यापन और रिफंड अपडेट।` : `Track, verify and get refund updates (${myTournamentAppsQuery.data?.length}).` : isHi ? "ट्रैक करें, सत्यापित करें और रिफंड अपडेट पाएं।" : "Track, verify and get refund updates."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/tournaments?tab=my-applications",
							"aria-label": isHi ? "टूर्नामेंट आवेदन देखें" : "Applications",
							title: isHi ? "टूर्नामेंट आवेदन देखें" : "Applications",
							className: `w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] shrink-0 ${isDarkArena ? "bg-white/10 text-white hover:bg-white/15" : "bg-[#EFF3F8] text-[#0B162B] hover:bg-[#E2E8F0]"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-emerald-500/15 text-emerald-300" : "bg-[#E7FBEF] text-[#059669]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-5 h-5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
									children: isHi ? "मेरी टीम्स और आमंत्रण" : "My Teams & Squad Invites"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`,
									children: hasCreatedTeam ? isHi ? `${myTeamsQuery.data?.teams?.length || 1} टीमों और आमंत्रणों को प्रबंधित करें।` : `View and manage ${myTeamsQuery.data?.teams?.length || 1} squad(s) & invites.` : isHi ? "टीम आमंत्रण देखें और प्रबंधित करें।" : "View and manage team invitations."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/teams?tab=my-teams",
							"aria-label": isHi ? "मेरी टीम्स" : "My Teams",
							title: isHi ? "मेरी टीम्स" : "My Teams",
							className: "w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] shadow-sm shadow-orange-500/20 transition-all active:scale-[.95] bg-gradient-to-r from-[#FF7A1A] to-[#FF5E00] hover:brightness-105 text-white shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-emerald-500/15 text-emerald-300" : "bg-[#E7FBEF] text-[#059669]"}`,
								children: playerSummary?.isApproved ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-5 h-5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
									children: playerSummary?.isApproved ? playerSummary?.hasVerificationBadge ? isHi ? "सत्यापित खिलाड़ी आईडी" : "Verified Player ID" : isHi ? "प्लेयर आईडी" : "Player ID" : isHi ? "खिलाड़ी के रूप में जुड़ें" : "Register as a Player"
								}), playerSummary?.isApproved && playerSummary.uniquePlayerId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11.5px] font-semibold tabular-nums max-w-full ${isDarkArena ? "bg-white/10 text-slate-200" : "bg-[#F1F5F9] text-[#334155]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "whitespace-nowrap",
										children: playerSummary.uniquePlayerId
									}), playerSummary.hasVerificationBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-[#16A34A] shrink-0" })]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`,
									children: playerSummary?.hasProfile ? `Status: ${playerSummary.approvalStatus?.replace(/_/g, " ")}` : isHi ? "अपना MLP आईडी और QR कार्ड प्राप्त करें।" : "Get your MLP ID & verified QR card."
								})]
							})]
						}), playerSummary?.isApproved ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/my-player-id",
								"aria-label": isHi ? "मेरी प्लेयर आईडी" : "My Player ID",
								title: isHi ? "मेरी प्लेयर आईडी" : "My Player ID",
								className: `w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] ${isDarkArena ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30" : "bg-[#E7FBEF] text-[#15803D] hover:bg-[#D1FAE5]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IdCard, { className: "w-4 h-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/players/register",
								"aria-label": isHi ? "प्लेयर प्रोफ़ाइल संपादित करें" : "Edit Player Profile",
								title: isHi ? "प्लेयर प्रोफ़ाइल संपादित करें" : "Edit Player Profile",
								className: `w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] border transition-all active:scale-[.95] ${isDarkArena ? "bg-white/5 border-white/15 text-slate-100 hover:bg-white/10" : "bg-white border-slate-200 text-[#0B162B] hover:bg-slate-50"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-4 h-4" })
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/players/register",
							"aria-label": playerSummary?.hasProfile ? isHi ? "प्लेयर प्रोफ़ाइल संपादित करें" : "Edit Player Profile" : isHi ? "रजिस्टर करें" : "Register",
							title: playerSummary?.hasProfile ? isHi ? "प्लेयर प्रोफ़ाइल संपादित करें" : "Edit Player Profile" : isHi ? "रजिस्टर करें" : "Register",
							className: `w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] shrink-0 ${isDarkArena ? "bg-white/10 text-white hover:bg-white/15" : "bg-[#EFF3F8] text-[#0B162B] hover:bg-[#E2E8F0]"}`,
							children: playerSummary?.hasProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `w-full rounded-[20px] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 border transition-all duration-200 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-indigo-500/15 text-indigo-300" : "bg-[#EEF2FF] text-[#4F46E5]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "w-5 h-5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
									children: isHi ? "स्पोर्ट्स अकादमी पोर्टल" : "Sports Academy Portal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[12px] leading-snug mt-0.5 line-clamp-2 ${muted}`,
									children: hasCreatedAcademy ? isHi ? `${academySummary?.ownedCount} लिस्टिंग प्रबंधित${academySummary?.unreadEnquiries ? ` · ${academySummary.unreadEnquiries} नई पूछताछ` : ""}` : `Managing ${academySummary?.ownedCount} listing(s)${academySummary?.unreadEnquiries ? ` · ${academySummary.unreadEnquiries} unread` : ""}.` : isHi ? "सत्यापित अकादमियां देखें और प्रशिक्षण के लिए जुड़ें।" : "Explore verified academies and register for training."
								})]
							})]
						}), hasCreatedAcademy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/my-academy",
							"aria-label": isHi ? "मेरी अकादमी" : "My Academy",
							title: isHi ? "मेरी अकादमी" : "My Academy",
							className: "w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] shadow-sm shadow-orange-500/20 transition-all active:scale-[.95] bg-gradient-to-r from-[#FF7A1A] to-[#FF5E00] text-white shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/academies",
							"aria-label": isHi ? "अकादमी देखें" : "Explore Academies",
							title: isHi ? "अकादमी देखें" : "Explore Academies",
							className: `w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-[12px] transition-all active:scale-[.95] shrink-0 ${isDarkArena ? "bg-white/15 text-white hover:bg-white/20" : "bg-[#0B162B] text-white hover:bg-[#162642]"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": isHi ? "अलर्ट प्राथमिकताएँ" : "Alert Preferences",
				className: `rounded-[20px] border overflow-hidden ${isDarkArena ? "bg-[#121927] border-white/10 shadow-sm" : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setAlertPrefsOpen((v) => !v),
					"aria-expanded": alertPrefsOpen,
					"aria-controls": "alert-preferences-panel",
					className: `w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 text-left transition-colors cursor-pointer ${isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A3D]" : "bg-[#FFF0E3] text-[#FF6B00]"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "w-5 h-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
								children: isHi ? "अलर्ट प्राथमिकताएँ" : "Alert Preferences"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[12px] leading-snug truncate mt-0.5 ${muted}`,
								children: isHi ? "चुनें कि आप कौन-से अपडेट प्राप्त करना चाहते हैं।" : "Choose what updates you want to receive."
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-5 h-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${alertPrefsOpen ? "rotate-180" : "rotate-0"} ${muted}` })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					id: "alert-preferences-panel",
					className: `grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${alertPrefsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `px-3 sm:px-4 pb-3.5 pt-2.5 border-t ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertPreferencesPanel, {
								isDarkArena,
								isHi,
								onError: (msg) => setError(msg),
								onSuccess: (msg) => {
									setSuccess(msg);
									window.setTimeout(() => setSuccess(null), 2e3);
								}
							})
						})
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": isHi ? "थीम और भाषा" : "Appearance and Language",
				className: `rounded-[20px] border overflow-hidden ${isDarkArena ? "bg-[#121927] border-white/10 shadow-sm" : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setAppearanceOpen((v) => !v),
					"aria-expanded": appearanceOpen,
					"aria-controls": "appearance-language-panel",
					className: `w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 text-left transition-colors cursor-pointer ${isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A3D]" : "bg-[#FFF0E3] text-[#FF6B00]"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-5 h-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
								children: isHi ? "थीम और भाषा" : "Appearance & Language"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[12px] leading-snug truncate mt-0.5 ${muted}`,
								children: isHi ? "थीम, भाषा और स्पॉइलर-फ़्री मोड।" : "Theme, language and spoiler-free mode."
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-5 h-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${appearanceOpen ? "rotate-180" : "rotate-0"} ${muted}` })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					id: "appearance-language-panel",
					className: `grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${appearanceOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `px-3 sm:px-4 pb-3.5 pt-2.5 space-y-2.5 border-t ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-[16px] p-3 flex items-center justify-between gap-2.5 ${isDarkArena ? "bg-white/[0.04] border border-white/[0.07]" : "bg-[#F7F9FC]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A3D]" : "bg-[#FFF0E3] text-[#FF6B00]"}`,
											children: isDarkArena ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-5 h-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-5 h-5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[14px] font-bold tracking-tight truncate",
												children: isHi ? "थीम" : "Theme"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `text-[11.5px] leading-snug ${muted}`,
												children: isHi ? "अपना ऐप लुक चुनें" : "Choose your app appearance"
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "switch",
										"aria-checked": isDarkArena,
										"aria-label": isDarkArena ? isHi ? "लाइट थीम चालू करें" : "Switch to light theme" : isHi ? "डार्क थीम चालू करें" : "Switch to dark theme",
										title: isDarkArena ? isHi ? "लाइट थीम" : "Switch to Light" : isHi ? "डार्क थीम" : "Switch to Dark",
										onClick: () => setTheme(isDarkArena ? "light" : "dark"),
										className: `relative inline-flex h-[36px] w-[68px] shrink-0 cursor-pointer items-center rounded-[12px] p-1 transition-colors active:scale-[.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 ${isDarkArena ? "bg-[#080C16] border border-white/10" : "bg-white border border-slate-100/90 shadow-[0_1px_4px_rgba(15,23,42,0.06)]"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												className: `pointer-events-none absolute top-1 left-1 h-[26px] w-[28px] rounded-[8px] bg-[#FF6B00] shadow-sm shadow-orange-500/25 transition-transform duration-200 motion-reduce:transition-none ease-out ${isDarkArena ? "translate-x-[30px]" : "translate-x-0"}`
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `relative z-10 flex h-full w-1/2 items-center justify-center transition-colors ${!isDarkArena ? "text-white" : "text-slate-400"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-3.5 h-3.5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `relative z-10 flex h-full w-1/2 items-center justify-center transition-colors ${isDarkArena ? "text-white" : "text-[#0B162B]/65"}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-3.5 h-3.5" })
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-[16px] p-3 flex items-center justify-between gap-2.5 ${isDarkArena ? "bg-white/[0.04] border border-white/[0.07]" : "bg-[#F7F9FC]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-sky-500/15 text-sky-300" : "bg-[#E8F4FF] text-[#0284C7]"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Languages, { className: "w-5 h-5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[14px] font-bold tracking-tight truncate",
												children: isHi ? "भाषा" : "Language"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `text-[11.5px] leading-snug ${muted}`,
												children: isHi ? "अपनी पसंदीदा भाषा चुनें" : "Select your preferred language"
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "switch",
										"aria-checked": language === "hi",
										"aria-label": language === "en" ? "हिंदी भाषा चुनें" : "Switch language to English",
										title: language === "en" ? "Switch to Hindi (हि)" : "Switch to English (EN)",
										onClick: () => setLanguage(language === "en" ? "hi" : "en"),
										className: `relative inline-flex h-[36px] w-[72px] shrink-0 cursor-pointer items-center rounded-[12px] p-1 transition-colors active:scale-[.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 ${isDarkArena ? "bg-[#080C16] border border-white/10" : "bg-white border border-slate-100/90 shadow-[0_1px_4px_rgba(15,23,42,0.06)]"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												className: `pointer-events-none absolute top-1 left-1 h-[26px] w-[30px] rounded-[8px] bg-[#FF6B00] shadow-sm shadow-orange-500/25 transition-transform duration-200 motion-reduce:transition-none ease-out ${language === "hi" ? "translate-x-[32px]" : "translate-x-0"}`
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `relative z-10 flex h-full w-1/2 items-center justify-center text-[11px] font-bold transition-colors ${language === "en" ? "text-white" : isDarkArena ? "text-slate-400" : "text-[#0B162B]/65"}`,
												children: "EN"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `relative z-10 flex h-full w-1/2 items-center justify-center text-[11.5px] font-bold transition-colors ${language === "hi" ? "text-white" : isDarkArena ? "text-slate-400" : "text-[#0B162B]/65"}`,
												children: "हि"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-[16px] p-3 flex items-center justify-between gap-2.5 ${isDarkArena ? "bg-white/[0.04] border border-white/[0.07]" : "bg-[#F7F9FC]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `h-10 w-10 rounded-[13px] flex items-center justify-center shrink-0 transition-colors ${spoilerFree ? isDarkArena ? "bg-violet-500/25 text-violet-300" : "bg-[#EDE9FE] text-[#6D28D9]" : isDarkArena ? "bg-violet-500/15 text-violet-300" : "bg-[#F2ECFF] text-[#6D28D9]"}`,
											children: spoilerFree ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-5 h-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-5 h-5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[14px] font-bold tracking-tight truncate",
												children: t("replays.spoilerFree", "Spoiler-Free")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `text-[11.5px] leading-snug ${muted}`,
												children: t("replays.spoilerFreeDesc", "Hide scores on completed matches & replays")
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										role: "switch",
										"aria-checked": spoilerFree,
										"aria-label": t("replays.spoilerFree", "Spoiler-Free"),
										onClick: toggleSpoilerFree,
										className: `relative inline-flex h-[28px] w-[48px] shrink-0 cursor-pointer items-center rounded-full p-[3px] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 ${spoilerFree ? "bg-[#1CA32D]" : isDarkArena ? "bg-slate-600" : "bg-[#CBD5E1]"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${spoilerFree ? "translate-x-[20px]" : "translate-x-0"}` })
									})]
								})
							]
						})
					})
				})]
			}),
			blockedUsers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm border ${surface}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display font-bold text-sm sm:text-base",
						children: ["Blocked Accounts", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "ml-1.5 text-xs font-semibold text-red-600",
							children: [
								"(",
								blockedUsers.length,
								")"
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: blockedUsers.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center justify-between gap-3 p-2.5 rounded-xl border ${subtleCard}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold truncate",
								children: u.name
							}), u.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `text-[11px] font-mono ${muted}`,
								children: ["@", u.username]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => handleUnblock(u.id),
							className: `min-h-[36px] px-3 rounded-lg border text-xs font-semibold transition-all active:scale-[.97] ${isDarkArena ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`,
							children: "Unblock"
						})]
					}, u.id))
				})]
			}),
			archivedTeams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm border ${surface}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display font-bold text-sm sm:text-base",
						children: ["Archived Teams", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "ml-1.5 text-xs font-semibold text-slate-500",
							children: [
								"(",
								archivedTeams.length,
								")"
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: archivedTeams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center justify-between gap-3 p-2.5 rounded-xl border ${subtleCard}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/teams/${t.id}`,
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: t.name,
								logoUrl: t.logoUrl,
								size: "sm",
								variant: "team",
								fallbackMode: "placeholder"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold truncate",
									children: t.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-[11px] truncate ${muted}`,
									children: [
										t.sportType,
										" · ",
										t.myRoleInTeam.replace("_", " ")
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: teamActionBusyId === t.id,
							onClick: () => void handleUnarchiveTeam(t.id, t.name),
							className: `min-h-[36px] px-3 rounded-lg text-xs font-bold shrink-0 transition-all active:scale-[.97] disabled:opacity-60 ${isDarkArena ? "bg-white/10 text-white hover:bg-white/15" : "bg-slate-900 text-white hover:bg-slate-800"}`,
							children: teamActionBusyId === t.id ? "Updating..." : "Unarchive"
						})]
					}, t.id))
				})]
			}),
			deletedTeams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm border ${isDarkArena ? "bg-[#121927] border-red-500/25" : "bg-white border-red-200/80"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display font-bold text-sm sm:text-base",
							children: ["Deleted Teams", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ml-1.5 text-xs font-semibold text-red-600",
								children: [
									"(",
									deletedTeams.length,
									")"
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] text-red-600 font-semibold px-2 py-1 rounded-md bg-red-50 border border-red-200",
						children: "Auto-deletes after 7 days"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: deletedTeams.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center justify-between gap-3 p-2.5 rounded-xl border ${isDarkArena ? "bg-red-500/5 border-red-500/20" : "bg-red-50/60 border-red-200/80"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/teams/${t.id}`,
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: t.name,
								logoUrl: t.logoUrl,
								size: "sm",
								variant: "team",
								fallbackMode: "placeholder"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold truncate",
									children: t.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-[11px] truncate ${muted}`,
									children: [
										t.sportType,
										" · ",
										t.myRoleInTeam.replace("_", " "),
										" ·",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-red-600 font-semibold",
											children: [t.daysRemaining ?? 7, "d left"]
										})
									]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: teamActionBusyId === t.id,
							onClick: () => void handleRestoreDeletedTeam(t.id, t.name),
							className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-[.97] disabled:opacity-60 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: teamActionBusyId === t.id ? "Restoring..." : "Restore" })]
						})]
					}, t.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-[20px] border overflow-hidden ${isDarkArena ? "bg-[#121927] border-white/10 shadow-sm" : "bg-white border-slate-100/90 shadow-[0_3px_14px_rgba(15,23,42,0.04)]"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setPermissionsOpen((v) => !v),
					"aria-expanded": permissionsOpen,
					"aria-controls": "app-permissions-panel",
					className: `w-full flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 text-left transition-colors cursor-pointer ${isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-violet-500/15 text-violet-300" : "bg-[#F2ECFF] text-[#6D28D9]"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
								children: isHi ? "ऐप और डिवाइस अनुमतियाँ" : "App & Device Permissions"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[12px] leading-snug truncate mt-0.5 ${muted}`,
								children: isHi ? "नोटिफिकेशन, लोकेशन, कैमरा और माइक्रोफ़ोन" : "Notifications, location, camera & microphone"
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-5 h-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${permissionsOpen ? "rotate-180" : "rotate-0"} ${muted}` })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					id: "app-permissions-panel",
					className: `grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${permissionsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `px-3 sm:px-4 pb-3.5 pt-2 border-t ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppPermissionsPanel, { portal: "customer" })
						})
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pt-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: logoutCustomer,
					className: `w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-[15px] font-bold border rounded-[18px] transition-all cursor-pointer active:scale-[.98] ${isDarkArena ? "text-red-300 bg-red-500/10 border-red-500/30 hover:bg-red-500/20" : "text-[#DC2626] bg-[#FFF5F5] border-[#FECACA] hover:bg-[#FEE2E2] shadow-[0_2px_10px_rgba(220,38,38,0.06)]"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-[18px] h-[18px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "साइन आउट" : "Sign Out" })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SavedItemsModal, {
				open: savedModalOpen,
				isDarkArena,
				isHi,
				onClose: () => setSavedModalOpen(false)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditAccountProfileModal, {
				open: editModalOpen,
				onClose: () => setEditModalOpen(false),
				onSaved: (msg) => {
					setSuccess(msg);
					queryClient.invalidateQueries({ queryKey: ["userProfile"] });
					queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaLightboxModal, {
				open: avatarLightboxOpen && Boolean(customerUser.avatarUrl),
				items: customerUser.avatarUrl ? [{
					url: customerUser.avatarUrl,
					caption: customerUser.name
				}] : [],
				title: customerUser.name,
				onClose: () => setAvatarLightboxOpen(false)
			})
		]
	});
}
export { ProfilePage };
