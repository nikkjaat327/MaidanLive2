import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cr as ExternalLink, D as Trophy, Di as Bell, Kn as Heart, Nn as Layers, Tr as Ellipsis, cn as MessageCircle, h as Users, hi as Calendar, j as Trash2, li as Check, ui as CheckCheck, un as Megaphone, y as UserPlus, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { n as scrollTabIntoSmartView } from "./smartTabScroll-CW_gIuob.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, d as getNotificationId, f as isNotificationDeleted, m as unmarkNotificationDeleted, o as resolveNotificationTarget, p as markNotificationDeleted, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { A as EmptyState, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { r as useNotificationsQuery } from "./useUserQueries-CSlmDIDl.js";
// src/pages/customer/NotificationsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function isNotFoundError(err) {
	if (!err || typeof err !== "object" || !("response" in err)) return false;
	return err.response?.status === 404;
}
function classifyNotificationCategory(n) {
	const type = String(n.type || "").toUpperCase();
	const entity = String(n.entityType || "").toUpperCase();
	const text = `${n.title || ""} ${n.message || ""}`.toLowerCase();
	if (type.includes("TOURNAMENT") || type.includes("ROSTER_") || type.includes("BRACKET") || type.includes("FIXTURE") || entity === "TOURNAMENT") return "tournament";
	if (type.includes("TEAM") || type.includes("SQUAD") || type.includes("GROUP_INVITE") || type.includes("GROUP_JOIN") || type.includes("PLAYER_ID") || type.includes("PLAYER_VERIF") || type.includes("ACADEMY") || type.includes("APPROVAL_CELEBRATION") || entity === "TEAM" || entity === "PLAYER" || entity === "ACADEMY") return "teams";
	if (type.includes("MATCH") || type.includes("LIVE") || type.includes("SCORE") || type.includes("STREAM") || entity === "MATCH" || entity === "STREAM" || text.includes("match is live") || text.includes("upcoming match")) return "matches";
	if (type.includes("LIKE") || type.includes("COMMENT") || type.includes("REPLY") || type.includes("FOLLOW") || type.includes("MENTION") || type.includes("POST") || type.includes("REEL") || type.includes("SKILL") || entity === "POST" || entity === "REEL" || entity === "USER") return "social";
	return "social";
}
function getNotificationVisual(n) {
	const type = String(n.type || "").toUpperCase();
	const title = String(n.title || "").toLowerCase();
	const text = `${n.title || ""} ${n.message || ""}`.toLowerCase();
	if (type.includes("DELAY") || type.includes("WEATHER") || type.includes("RAIN") || type.includes("RESUM") || type.includes("ANNOUNCEMENT") || type.includes("BROADCAST") || type.includes("ADMIN_ALERT") || text.includes("weather") || text.includes("delay") || text.includes("heavy rain") || text.includes("match resumed")) return {
		icon: Megaphone,
		bgLight: "bg-[#DCFCE7]",
		textLight: "text-[#16A34A]",
		bgDark: "bg-emerald-500/20",
		textDark: "text-emerald-300"
	};
	if (type.includes("LIKE") || title.includes("liked")) return {
		icon: Heart,
		bgLight: "bg-[#FFE8EE]",
		textLight: "text-[#E11D48]",
		bgDark: "bg-rose-500/20",
		textDark: "text-rose-300"
	};
	const cat = classifyNotificationCategory(n);
	if (cat === "tournament") return {
		icon: Calendar,
		bgLight: "bg-[#E0F2FE]",
		textLight: "text-[#0284C7]",
		bgDark: "bg-sky-500/20",
		textDark: "text-sky-300"
	};
	if (cat === "teams") return {
		icon: Users,
		bgLight: "bg-[#F3E8FF]",
		textLight: "text-[#7C3AED]",
		bgDark: "bg-purple-500/20",
		textDark: "text-purple-300"
	};
	if (cat === "matches") return {
		icon: Trophy,
		bgLight: "bg-[#FFF0E3]",
		textLight: "text-[#FF6B00]",
		bgDark: "bg-[#FF6B00]/20",
		textDark: "text-[#FF8A3D]"
	};
	if (type.includes("FOLLOW")) return {
		icon: UserPlus,
		bgLight: "bg-[#EEF2FF]",
		textLight: "text-[#4F46E5]",
		bgDark: "bg-indigo-500/20",
		textDark: "text-indigo-300"
	};
	if (cat === "social" || type.includes("COMMENT") || type.includes("REPLY") || type.includes("MENTION")) return {
		icon: MessageCircle,
		bgLight: "bg-[#FFE8EE]",
		textLight: "text-[#E11D48]",
		bgDark: "bg-rose-500/20",
		textDark: "text-rose-300"
	};
	return {
		icon: Bell,
		bgLight: "bg-[#FFF0E3]",
		textLight: "text-[#FF6B00]",
		bgDark: "bg-[#FF6B00]/20",
		textDark: "text-[#FF8A3D]"
	};
}
function formatNotifTimestamp(iso) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return `${date.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	})} · ${date.toLocaleTimeString("en-US", {
		hour: "2-digit",
		minute: "2-digit",
		hour12: true
	})}`;
}
function NotificationsPage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { customerScope } = useViewerScope();
	const { language, t } = useLanguage();
	const { isDarkArena } = useCustomerTheme();
	const isHi = language === "hi";
	const { customerUser, customerLoading, refreshNotifications, adjustUnreadNotifications, setUnreadNotificationsCount } = useAuth();
	const [category, setCategory] = (0, import_react.useState)("all");
	const [showAll, setShowAll] = (0, import_react.useState)(false);
	const [openMenuId, setOpenMenuId] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const inFlightReadIdsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const inFlightDeleteIdsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const menuContainerRef = (0, import_react.useRef)(null);
	const notifKey = queryKeys.notifications("customer", customerScope);
	const notifQuery = useNotificationsQuery("customer", Boolean(customerUser));
	const notifications = (0, import_react.useMemo)(() => (notifQuery.data?.notifications || []).filter((n) => n.type !== "DIRECT_MESSAGE" && !isNotificationDeleted(getNotificationId(n))), [notifQuery.data?.notifications]);
	const loading = Boolean(customerUser) && notifQuery.isLoading && !notifQuery.data;
	const queryError = error || (notifQuery.isError ? extractApiError(notifQuery.error, "Failed to load notifications.") : null);
	useScrollRestoration("notifications", { ready: !customerLoading && !loading });
	const latestNotifSnapshotRef = (0, import_react.useRef)({
		hasUser: Boolean(customerUser),
		notifications,
		notifKey,
		queryClient,
		setUnreadNotificationsCount
	});
	latestNotifSnapshotRef.current = {
		hasUser: Boolean(customerUser),
		notifications,
		notifKey,
		queryClient,
		setUnreadNotificationsCount
	};
	const hasLeftPageRef = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		hasLeftPageRef.current = false;
		if (!customerUser) return;
		setUnreadNotificationsCount(0);
		return () => {
			queueMicrotask(() => {
				if (typeof window !== "undefined" && window.location.pathname.startsWith("/notifications")) return;
				hasLeftPageRef.current = true;
				const snap = latestNotifSnapshotRef.current;
				if (!snap.hasUser) return;
				const cached = snap.queryClient.getQueryData(snap.notifKey);
				if (!((cached?.notifications || snap.notifications).some((n) => !n.isRead && n.type !== "DIRECT_MESSAGE") || typeof cached?.unreadCount === "number" && cached.unreadCount > 0)) return;
				snap.queryClient.cancelQueries({ queryKey: snap.notifKey });
				snap.queryClient.setQueryData(snap.notifKey, (prev) => prev ? {
					...prev,
					unreadCount: 0,
					notifications: (prev.notifications || []).map((n) => n.type === "DIRECT_MESSAGE" ? n : {
						...n,
						isRead: true
					})
				} : prev);
				snap.setUnreadNotificationsCount(0);
				platformOpsService.markAllNotificationsRead("customer").then((res) => {
					if (typeof res?.unreadCount === "number") snap.setUnreadNotificationsCount(res.unreadCount);
				}).catch(() => {});
			});
		};
	}, [customerUser, setUnreadNotificationsCount]);
	(0, import_react.useEffect)(() => {
		if (!openMenuId) return;
		const handleOutside = (e) => {
			if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) setOpenMenuId(null);
		};
		const handleEsc = (e) => {
			if (e.key === "Escape") setOpenMenuId(null);
		};
		document.addEventListener("mousedown", handleOutside);
		document.addEventListener("keydown", handleEsc);
		return () => {
			document.removeEventListener("mousedown", handleOutside);
			document.removeEventListener("keydown", handleEsc);
		};
	}, [openMenuId]);
	const showTransientError = (msg) => {
		setError(msg);
	};
	function handleMarkRead(id) {
		const target = notifications.find((item) => String(item.id) === String(id));
		if (!target || target.isRead || inFlightReadIdsRef.current.has(id)) return;
		inFlightReadIdsRef.current.add(id);
		setOpenMenuId(null);
		setError(null);
		queryClient.cancelQueries({ queryKey: notifKey });
		queryClient.setQueryData(notifKey, (prev) => {
			if (!prev) return prev;
			const nextList = (prev.notifications || []).map((n) => String(n.id) === String(id) ? {
				...n,
				isRead: true
			} : n);
			const nextUnread = Math.max(0, typeof prev.unreadCount === "number" ? prev.unreadCount - 1 : nextList.filter((n) => !n.isRead && n.type !== "DIRECT_MESSAGE").length);
			return {
				...prev,
				notifications: nextList,
				unreadCount: nextUnread
			};
		});
		adjustUnreadNotifications(-1);
		platformOpsService.markNotificationRead(id, "customer").then((res) => {
			if (hasLeftPageRef.current) return;
			if (typeof res?.unreadCount === "number") queryClient.setQueryData(notifKey, (prev) => prev ? {
				...prev,
				unreadCount: res.unreadCount
			} : prev);
		}).catch((err) => {
			if (isNotFoundError(err)) {
				const targetId = String(id);
				markNotificationDeleted(targetId);
				queryClient.cancelQueries({ queryKey: ["notifications"] });
				queryClient.setQueriesData({ queryKey: ["notifications"] }, (prev) => {
					if (!prev) return prev;
					const nextList = (prev.notifications || []).filter((n) => getNotificationId(n) !== targetId);
					return {
						...prev,
						notifications: nextList
					};
				});
				return;
			}
			queryClient.setQueryData(notifKey, (prev) => {
				if (!prev) return prev;
				const restored = (prev.notifications || []).map((n) => String(n.id) === String(id) ? {
					...n,
					isRead: false
				} : n);
				const nextUnread = typeof prev.unreadCount === "number" ? prev.unreadCount + 1 : restored.filter((n) => !n.isRead && n.type !== "DIRECT_MESSAGE").length;
				return {
					...prev,
					notifications: restored,
					unreadCount: nextUnread
				};
			});
			adjustUnreadNotifications(1);
			showTransientError(extractApiError(err, "Unable to mark notification as read."));
		}).finally(() => {
			inFlightReadIdsRef.current.delete(id);
		});
	}
	function handleNotificationClick(n) {
		setOpenMenuId(null);
		if (!n.isRead && !inFlightReadIdsRef.current.has(n.id)) handleMarkRead(n.id);
		const target = resolveNotificationTarget(n, "customer");
		navigate(target);
	}
	async function handleMarkAllRead() {
		const unreadItems = notifications.filter((n) => !n.isRead);
		if (unreadItems.length === 0) return;
		const previousData = queryClient.getQueryData(notifKey);
		const prevUnreadDelta = unreadItems.length;
		setError(null);
		queryClient.cancelQueries({ queryKey: notifKey });
		queryClient.setQueryData(notifKey, (prev) => prev ? {
			...prev,
			unreadCount: 0,
			notifications: (prev.notifications || []).map((n) => ({
				...n,
				isRead: true
			}))
		} : prev);
		adjustUnreadNotifications(-prevUnreadDelta);
		try {
			const res = await platformOpsService.markAllNotificationsRead("customer");
			if (typeof res?.unreadCount === "number") setUnreadNotificationsCount(res.unreadCount);
			else refreshNotifications();
			setSuccess(isHi ? "सभी सूचनाएं पढ़ी हुई मार्क की गईं।" : "All notifications marked as read.");
			window.setTimeout(() => setSuccess(null), 2e3);
		} catch (err) {
			if (previousData) queryClient.setQueryData(notifKey, previousData);
			adjustUnreadNotifications(prevUnreadDelta);
			showTransientError(extractApiError(err, "Unable to mark notifications as read."));
		}
	}
	function handleDeleteNotification(id) {
		const targetId = String(id);
		if (inFlightDeleteIdsRef.current.has(targetId)) return;
		const list = queryClient.getQueryData(notifKey)?.notifications || notifications;
		const index = list.findIndex((n) => getNotificationId(n) === targetId);
		const removedItem = index !== -1 ? list[index] : notifications.find((n) => getNotificationId(n) === targetId);
		if (!removedItem) return;
		inFlightDeleteIdsRef.current.add(targetId);
		markNotificationDeleted(targetId);
		setOpenMenuId(null);
		setError(null);
		queryClient.cancelQueries({ queryKey: ["notifications"] });
		queryClient.setQueriesData({ queryKey: ["notifications"] }, (prev) => {
			if (!prev) return prev;
			const nextList = (prev.notifications || []).filter((n) => getNotificationId(n) !== targetId);
			const nextUnread = removedItem.isRead ? prev.unreadCount : Math.max(0, (prev.unreadCount ?? 1) - 1);
			return {
				...prev,
				notifications: nextList,
				unreadCount: nextUnread
			};
		});
		if (!removedItem.isRead) adjustUnreadNotifications(-1);
		platformOpsService.deleteNotification(targetId, "customer").then((res) => {
			queryClient.setQueriesData({ queryKey: ["notifications"] }, (prev) => prev ? {
				...prev,
				notifications: (prev.notifications || []).filter((n) => getNotificationId(n) !== targetId),
				unreadCount: typeof res?.unreadCount === "number" ? res.unreadCount : prev.unreadCount
			} : prev);
			if (typeof res?.unreadCount === "number") setUnreadNotificationsCount(res.unreadCount);
		}).catch((err) => {
			if (isNotFoundError(err)) {
				markNotificationDeleted(targetId);
				queryClient.setQueriesData({ queryKey: ["notifications"] }, (prev) => {
					if (!prev) return prev;
					const nextList = (prev.notifications || []).filter((n) => getNotificationId(n) !== targetId);
					return {
						...prev,
						notifications: nextList
					};
				});
				return;
			}
			unmarkNotificationDeleted(targetId);
			queryClient.setQueryData(notifKey, (prev) => {
				if (!prev) return {
					notifications: [removedItem],
					unreadCount: removedItem.isRead ? 0 : 1
				};
				if ((prev.notifications || []).some((n) => getNotificationId(n) === targetId)) return prev;
				const nextList = [...prev.notifications || []];
				const insertAt = Math.min(index === -1 ? nextList.length : index, nextList.length);
				nextList.splice(insertAt, 0, removedItem);
				const nextUnread = removedItem.isRead ? prev.unreadCount : (prev.unreadCount ?? 0) + 1;
				return {
					...prev,
					notifications: nextList,
					unreadCount: nextUnread
				};
			});
			if (!removedItem.isRead) adjustUnreadNotifications(1);
			showTransientError(extractApiError(err, "Could not delete notification. It has been restored."));
		}).finally(() => {
			inFlightDeleteIdsRef.current.delete(targetId);
		});
	}
	const unreadCount = notifications.filter((n) => !n.isRead).length;
	const filteredNotifications = (0, import_react.useMemo)(() => {
		if (category === "all") return notifications;
		return notifications.filter((n) => classifyNotificationCategory(n) === category);
	}, [notifications, category]);
	const visibleNotifications = (0, import_react.useMemo)(() => {
		if (showAll) return filteredNotifications;
		return filteredNotifications.slice(0, 10);
	}, [filteredNotifications, showAll]);
	const categoryTabs = [
		{
			id: "all",
			label: isHi ? "सभी" : "All",
			icon: Layers
		},
		{
			id: "matches",
			label: isHi ? "मैच" : "Matches",
			icon: Trophy
		},
		{
			id: "teams",
			label: isHi ? "टीम और ID" : "Teams & IDs",
			icon: Users
		},
		{
			id: "social",
			label: isHi ? "सोशल" : "Social",
			icon: MessageCircle
		},
		{
			id: "tournament",
			label: isHi ? "टूर्नामेंट" : "Tournament",
			icon: Calendar
		}
	];
	const surface = isDarkArena ? "bg-[#121927] border-white/10 text-slate-100" : "bg-white border-slate-100 text-[#0B162B] shadow-[0_4px_20px_rgba(15,23,42,0.05)]";
	const muted = isDarkArena ? "text-slate-400" : "text-slate-500";
	if (customerLoading && !customerUser || loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full max-w-3xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-11 h-11 rounded-[14px] bg-orange-100/70 dark:bg-white/10 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-5 w-40 rounded bg-slate-200 dark:bg-white/10 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-60 rounded bg-slate-100 dark:bg-white/5 animate-pulse" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex gap-2 overflow-hidden",
				children: [
					0,
					1,
					2,
					3,
					4
				].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-[64px] w-[76px] shrink-0 rounded-[16px] bg-slate-100 dark:bg-white/5 animate-pulse" }, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `rounded-[22px] border p-4 space-y-3 ${surface}`,
				children: [
					0,
					1,
					2
				].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-11 h-11 rounded-[14px] bg-slate-100 dark:bg-white/10 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-3/4 rounded bg-slate-100 dark:bg-white/10 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-1/2 rounded bg-slate-100 dark:bg-white/5 animate-pulse" })]
					})]
				}, i))
			})
		]
	});
	if (!customerUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-2xl mx-auto px-4 sm:px-6 py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-6 h-6" }),
			title: "Sign in for match notifications",
			description: "Receive live kickoff alerts, match delay notices, and updates from teams, players, and tournaments you follow.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/login?next=/notifications",
				className: "min-h-[42px] inline-flex items-center px-5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-bold transition-colors",
				children: "Sign In"
			})
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full max-w-3xl lg:max-w-4xl mx-auto px-3.5 sm:px-6 py-3.5 sm:py-5 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A3D]" : "bg-[#FFF0E3] text-[#FF6B00]"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-5 h-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: `font-sans text-[20px] sm:text-[22px] font-extrabold tracking-tight leading-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
							children: t("notifications.title", "Notifications")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[12px] sm:text-[13px] truncate mt-0.5 ${muted}`,
							children: isHi ? "रीयल-टाइम मैच, टीम और गतिविधि अलर्ट।" : "Real-time match, team, and activity alerts."
						})]
					})]
				}), unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => void handleMarkAllRead(),
					title: isHi ? "सभी पढ़ें" : "Mark all as read",
					className: `min-h-[34px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11.5px] font-bold shrink-0 transition-all active:scale-[.96] cursor-pointer ${isDarkArena ? "bg-white/10 text-white hover:bg-white/15" : "bg-[#FFF0E3] text-[#EA580C] hover:bg-[#FFE3C7]"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "w-3.5 h-3.5" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline",
							children: isHi ? "सभी पढ़ें" : "Mark all read"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: unreadCount
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: queryError,
				onDismiss: () => setError(null)
			}),
			success && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: success,
				onDismiss: () => setSuccess(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "tablist",
				"aria-label": "Notification categories",
				className: "flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1 scroll-smooth touch-pan-x",
				children: categoryTabs.map((tab) => {
					const Icon = tab.icon;
					const isActive = category === tab.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": isActive,
						onClick: (e) => {
							setCategory(tab.id);
							setOpenMenuId(null);
							scrollTabIntoSmartView(e.currentTarget);
						},
						className: `flex-1 shrink-0 min-w-[88px] sm:min-w-[96px] rounded-[16px] px-3 py-2.5 border flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-[.97] cursor-pointer whitespace-nowrap ${isActive ? isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/55 text-[#FF8A3D]" : "bg-[#FFF4EA] border-[#FFB87A] text-[#EA580C] shadow-[0_2px_10px_rgba(255,107,0,0.08)]" : isDarkArena ? "bg-[#121927] border-white/10 text-slate-300 hover:bg-white/5" : "bg-white border-slate-200/80 text-[#334155] hover:bg-slate-50 shadow-[0_1px_4px_rgba(15,23,42,0.03)]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-[18px] h-[18px] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] sm:text-[11.5px] font-semibold leading-none",
							children: tab.label
						})]
					}, tab.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Recent Notifications",
				className: `rounded-[22px] border overflow-visible ${surface}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `px-4 py-3.5 flex items-center justify-between gap-2 border-b ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: `text-[15px] font-bold tracking-tight ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
						children: isHi ? "हाल की सूचनाएं" : "Recent Notifications"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							if (category !== "all") {
								setCategory("all");
								setShowAll(true);
							} else setShowAll((v) => !v);
						},
						className: "inline-flex items-center gap-1 text-[12.5px] font-bold text-[#FF6B00] hover:text-[#EA580C] transition-colors cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAll && category === "all" ? isHi ? "कम देखें" : "Show Less" : isHi ? "सभी देखें" : "View All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
					})]
				}), visibleNotifications.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-8 sm:p-10 text-center space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${isDarkArena ? "bg-white/5 text-slate-400" : "bg-slate-100 text-slate-400"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-5 h-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-sm font-semibold ${isDarkArena ? "text-slate-200" : "text-slate-700"}`,
							children: isHi ? "कोई सूचना नहीं है" : "No notifications here"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-xs ${muted}`,
							children: category === "all" ? isHi ? "लाइव अलर्ट पाने के लिए टीम, खिलाड़ी या टूर्नामेंट फॉलो करें।" : "Follow teams, players, or tournaments to get live alerts." : isHi ? "इस श्रेणी में अभी कोई सूचना नहीं है।" : "No alerts in this category yet."
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: menuContainerRef,
					className: `divide-y ${isDarkArena ? "divide-white/[0.07]" : "divide-slate-100"}`,
					children: visibleNotifications.map((n, idx) => {
						const visual = getNotificationVisual(n);
						const Icon = visual.icon;
						const isMenuOpen = openMenuId === n.id;
						const isFirst = idx === 0;
						const isLast = idx === visibleNotifications.length - 1;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							onClick: () => handleNotificationClick(n),
							role: "button",
							tabIndex: 0,
							onKeyDown: (e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									handleNotificationClick(n);
								}
							},
							className: `relative px-3.5 sm:px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors duration-200 ${isLast ? "rounded-b-[22px]" : ""} ${!n.isRead ? isDarkArena ? "bg-[#FF6B00]/[0.09] hover:bg-[#FF6B00]/[0.14]" : "bg-[#FFF8F2] hover:bg-[#FFF2E5]" : isDarkArena ? "bg-transparent hover:bg-white/[0.04]" : "bg-white hover:bg-slate-50/70"} ${isFirst ? "" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3 min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 ${isDarkArena ? `${visual.bgDark} ${visual.textDark}` : `${visual.bgLight} ${visual.textLight}`}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-5 h-5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5 min-w-0",
											children: [!n.isRead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-label": "Unread",
												className: "w-2 h-2 rounded-full bg-[#FF6B00] shrink-0 transition-opacity duration-200"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `text-[13.5px] sm:text-[14px] font-bold tracking-tight truncate ${isDarkArena ? "text-white" : "text-[#0B162B]"}`,
												children: n.title
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[12px] leading-snug line-clamp-2 mt-0.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
											children: n.message
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `mt-1 inline-flex items-center gap-1.5 text-[11px] tabular-nums ${muted}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatNotifTimestamp(n.createdAt) })]
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1 shrink-0",
								onClick: (e) => e.stopPropagation(),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleNotificationClick(n),
									"aria-label": isHi ? "सूचना खोलें" : "Open notification",
									title: isHi ? "खोलें" : "Open",
									className: `w-9 h-9 rounded-[12px] inline-flex items-center justify-center transition-all active:scale-95 cursor-pointer ${isDarkArena ? "bg-[#FF6B00]/15 text-[#FF8A3D] hover:bg-[#FF6B00]/25" : "bg-[#FFF0E3] text-[#FF6B00] hover:bg-[#FFE3C7]"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-4 h-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setOpenMenuId((prev) => prev === n.id ? null : n.id),
										"aria-label": isHi ? "और विकल्प" : "More options",
										"aria-expanded": isMenuOpen,
										title: isHi ? "विकल्प" : "More options",
										className: `w-8 h-9 rounded-[10px] inline-flex items-center justify-center transition-colors cursor-pointer ${isDarkArena ? "text-slate-400 hover:bg-white/10 hover:text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { className: "w-4 h-4" })
									}), isMenuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										role: "menu",
										className: `absolute right-0 top-full mt-1 w-40 rounded-xl border shadow-lg py-1 z-30 ${isDarkArena ? "bg-[#161F31] border-white/15 text-slate-100" : "bg-white border-slate-200 text-slate-800"}`,
										children: [
											!n.isRead && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												role: "menuitem",
												onClick: () => handleMarkRead(n.id),
												className: `w-full px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${isDarkArena ? "hover:bg-white/10" : "hover:bg-slate-50"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पढ़ा मार्क करें" : "Mark as read" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												role: "menuitem",
												onClick: () => handleNotificationClick(n),
												className: `w-full px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${isDarkArena ? "hover:bg-white/10" : "hover:bg-slate-50"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "खोलें" : "Open" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												role: "menuitem",
												onClick: () => handleDeleteNotification(n.id),
												className: `w-full px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 text-red-600 transition-colors cursor-pointer ${isDarkArena ? "text-red-400 hover:bg-red-500/15" : "hover:bg-red-50"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "हटाएं" : "Delete" })]
											})
										]
									})]
								})]
							})]
						}, n.id);
					})
				})]
			})
		]
	});
}
export { NotificationsPage };
