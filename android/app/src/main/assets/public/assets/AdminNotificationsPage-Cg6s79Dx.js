import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cr as ExternalLink, Di as Bell, j as Trash2, li as Check, ui as CheckCheck } from "./icons-vendor-BrH_wgPl.js";
import { t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { o as resolveNotificationTarget, t as useAuth } from "./useAuth-GOldhoGN.js";
import { A as EmptyState, P as TableSkeleton, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
// src/pages/admin/AdminNotificationsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function isNotFoundError(err) {
	if (!err || typeof err !== "object" || !("response" in err)) return false;
	return err.response?.status === 404;
}
function AdminNotificationsPage() {
	const navigate = useNavigate();
	const { refreshAdminNotifications } = useAuth();
	const [notifications, setNotifications] = (0, import_react.useState)([]);
	const [filterTab, setFilterTab] = (0, import_react.useState)("all");
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const deletedIdsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const inFlightDeleteIdsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const loadRequestIdRef = (0, import_react.useRef)(0);
	const loadNotifications = (0, import_react.useCallback)(async () => {
		const reqId = ++loadRequestIdRef.current;
		try {
			setError(null);
			const res = await platformOpsService.listNotifications("admin");
			if (reqId !== loadRequestIdRef.current) return;
			const filtered = (res.notifications || []).filter((n) => !deletedIdsRef.current.has(String(n.id)));
			setNotifications(filtered);
			refreshAdminNotifications();
		} catch (err) {
			if (reqId !== loadRequestIdRef.current) return;
			setError(extractApiError(err, "Failed to load admin notifications."));
		} finally {
			if (reqId === loadRequestIdRef.current) setLoading(false);
		}
	}, [refreshAdminNotifications]);
	(0, import_react.useEffect)(() => {
		loadNotifications();
	}, [loadNotifications]);
	(0, import_react.useEffect)(() => {
		const socket = getSocketClient();
		const onDeleted = (payload) => {
			const deletedId = payload?.id ? String(payload.id) : "";
			if (!deletedId) return;
			deletedIdsRef.current.add(deletedId);
			setNotifications((prev) => prev.filter((n) => String(n.id) !== deletedId));
			refreshAdminNotifications();
		};
		socket.on("notification:deleted", onDeleted);
		return () => {
			socket.off("notification:deleted", onDeleted);
		};
	}, [refreshAdminNotifications]);
	async function handleMarkRead(id) {
		try {
			await platformOpsService.markNotificationRead(id, "admin");
			setNotifications((prev) => prev.map((n) => String(n.id) === String(id) ? {
				...n,
				isRead: true
			} : n));
			refreshAdminNotifications();
		} catch (err) {
			if (isNotFoundError(err)) {
				const targetId = String(id);
				deletedIdsRef.current.add(targetId);
				setNotifications((prev) => prev.filter((n) => String(n.id) !== targetId));
				refreshAdminNotifications();
				return;
			}
			setError(extractApiError(err, "Unable to mark notification as read."));
		}
	}
	async function handleReadAll() {
		try {
			await platformOpsService.markAllNotificationsRead("admin");
			setNotifications((prev) => prev.map((n) => ({
				...n,
				isRead: true
			})));
			refreshAdminNotifications();
		} catch (err) {
			setError(extractApiError(err, "Unable to mark all notifications as read."));
		}
	}
	async function handleDelete(id) {
		const targetId = String(id);
		if (inFlightDeleteIdsRef.current.has(targetId)) return;
		const index = notifications.findIndex((n) => String(n.id) === targetId);
		if (index === -1) return;
		const removedItem = notifications[index];
		inFlightDeleteIdsRef.current.add(targetId);
		deletedIdsRef.current.add(targetId);
		loadRequestIdRef.current += 1;
		setError(null);
		setNotifications((prev) => prev.filter((n) => String(n.id) !== targetId));
		try {
			await platformOpsService.deleteNotification(targetId, "admin");
			refreshAdminNotifications();
		} catch (err) {
			if (isNotFoundError(err)) {
				refreshAdminNotifications();
				return;
			}
			deletedIdsRef.current.delete(targetId);
			setNotifications((prev) => {
				if (prev.some((n) => String(n.id) === targetId)) return prev;
				const next = [...prev];
				next.splice(Math.min(index, next.length), 0, removedItem);
				return next;
			});
			setError(extractApiError(err, "Unable to delete notification."));
		} finally {
			inFlightDeleteIdsRef.current.delete(targetId);
		}
	}
	function handleClick(n) {
		if (!n.isRead) {
			setNotifications((prev) => prev.map((item) => item.id === n.id ? {
				...item,
				isRead: true
			} : item));
			platformOpsService.markNotificationRead(n.id, "admin").then(() => refreshAdminNotifications()).catch(() => {});
		}
		navigate(resolveNotificationTarget(n, "admin"));
	}
	const unreadCount = notifications.filter((n) => !n.isRead).length;
	const visible = notifications.filter((n) => {
		if (filterTab === "unread") return !n.isRead;
		if (filterTab === "read") return n.isRead;
		return true;
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Admin & Organizer Notifications"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Team registrations, approved-team edit requests awaiting reapproval, and payment proof alerts."
				})] }), unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: handleReadAll,
					className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Read All (",
						unreadCount,
						")"
					] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center gap-1.5 flex-wrap",
				children: [
					{
						id: "all",
						label: `All (${notifications.length})`
					},
					{
						id: "unread",
						label: `Unread (${unreadCount})`
					},
					{
						id: "read",
						label: `Read (${notifications.length - unreadCount})`
					}
				].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setFilterTab(tab.id),
					className: `min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${filterTab === tab.id ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
					children: tab.label
				}, tab.id))
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-6 h-6" }),
				title: "No notifications",
				description: "Operational alerts for captain registrations, team edits, and payment uploads appear here."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden",
				children: visible.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					onClick: () => handleClick(n),
					role: "button",
					tabIndex: 0,
					onKeyDown: (e) => {
						if (e.key === "Enter" || e.key === " ") {
							e.preventDefault();
							handleClick(n);
						}
					},
					className: `p-4 flex items-start justify-between gap-3 cursor-pointer transition-colors hover:bg-slate-50 ${!n.isRead ? "bg-orange-50/45" : "bg-white"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 space-y-1 flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [!n.isRead && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-2 h-2 rounded-full bg-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-slate-900",
									children: n.title
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: n.message
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 text-[11px] text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: new Date(n.createdAt).toLocaleString() }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 text-[#EA580C] font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Queue" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 shrink-0",
						onClick: (e) => e.stopPropagation(),
						children: [!n.isRead && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleMarkRead(n.id),
							className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Read" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => handleDelete(n.id),
							"aria-label": "Delete notification",
							className: "min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
						})]
					})]
				}, n.id))
			})
		]
	});
}
export { AdminNotificationsPage };
