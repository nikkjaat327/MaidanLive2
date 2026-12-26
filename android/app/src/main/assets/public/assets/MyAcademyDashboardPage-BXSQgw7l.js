import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cr as ExternalLink, M as ToggleRight, N as ToggleLeft, Wr as Clock, Xr as CircleX, cn as MessageCircle, h as Users, hi as Calendar, ht as Search, mt as Send, ot as ShieldCheck, ri as CircleCheck, v as UserMinus, xi as Building2, xr as Eye, y as UserPlus, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { Mt as academyService, Vt as TeamAvatar, bt as useMyEnquiriesQuery, d as Modal, jt as FeedbackBanner, vt as useMyAcademiesQuery } from "./index-DPk2Ckn0.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
// src/pages/customer/MyAcademyDashboardPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function sortThreadsByLatest(list) {
	return [...list].sort((a, b) => new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime());
}
function upsertSortedThread(list, incoming) {
	return sortThreadsByLatest([incoming, ...list.filter((t) => t.id !== incoming.id)]);
}
function MyAcademyDashboardPage() {
	const { customerUser } = useAuth();
	const { t } = useLanguage();
	const { customerScope } = useViewerScope();
	const queryClient = useQueryClient();
	const [searchParams, setSearchParams] = useSearchParams();
	const initialTabParam = searchParams.get("tab");
	const academyIdParam = searchParams.get("academyId");
	const threadParam = searchParams.get("thread");
	const myAcademiesQuery = useMyAcademiesQuery(Boolean(customerUser));
	const myEnquiriesQuery = useMyEnquiriesQuery(Boolean(customerUser));
	const [tab, setTab] = (0, import_react.useState)(initialTabParam === "enquiries" || Boolean(threadParam) ? "enquiries" : initialTabParam === "connections" ? "connections" : "academies");
	const [selectedConnAcademyId, setSelectedConnAcademyId] = (0, import_react.useState)(academyIdParam || "");
	const [connData, setConnData] = (0, import_react.useState)(null);
	const [connLoading, setConnLoading] = (0, import_react.useState)(false);
	const [connActionBusy, setConnActionBusy] = (0, import_react.useState)(false);
	const [playerSearchQ, setPlayerSearchQ] = (0, import_react.useState)("");
	const [playerSearchResults, setPlayerSearchResults] = (0, import_react.useState)([]);
	const [searchingPlayers, setSearchingPlayers] = (0, import_react.useState)(false);
	const [inviteRole, setInviteRole] = (0, import_react.useState)("PLAYER");
	const [inviteMessage, setInviteMessage] = (0, import_react.useState)("");
	const [rejectTarget, setRejectTarget] = (0, import_react.useState)(null);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const [removeTarget, setRemoveTarget] = (0, import_react.useState)(null);
	const [removeReason, setRemoveReason] = (0, import_react.useState)("");
	const [academies, setAcademies] = (0, import_react.useState)(() => myAcademiesQuery.data || []);
	const [receivedThreads, setReceivedThreads] = (0, import_react.useState)(() => sortThreadsByLatest(myEnquiriesQuery.data?.receivedThreads || []));
	const [sentThreads, setSentThreads] = (0, import_react.useState)(() => sortThreadsByLatest(myEnquiriesQuery.data?.sentThreads || []));
	const hasCachedInitial = Boolean(myAcademiesQuery.data && myEnquiriesQuery.data);
	const [loading, setLoading] = (0, import_react.useState)(Boolean(customerUser) && !hasCachedInitial);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	useScrollRestoration("my-academy-dashboard", { ready: !loading });
	const [enquiryFilter, setEnquiryFilter] = (0, import_react.useState)("ALL");
	const [activeThread, setActiveThread] = (0, import_react.useState)(null);
	const [threadMessages, setThreadMessages] = (0, import_react.useState)([]);
	const [replyInput, setReplyInput] = (0, import_react.useState)("");
	const [sendingReply, setSendingReply] = (0, import_react.useState)(false);
	const [trialBusy, setTrialBusy] = (0, import_react.useState)(false);
	const [rescheduleMode, setRescheduleMode] = (0, import_react.useState)(false);
	const [rescheduleDate, setRescheduleDate] = (0, import_react.useState)("");
	const [rescheduleSlot, setRescheduleSlot] = (0, import_react.useState)("");
	const [rescheduleNote, setRescheduleNote] = (0, import_react.useState)("");
	const msgEndRef = (0, import_react.useRef)(null);
	const activeThreadRef = (0, import_react.useRef)(null);
	activeThreadRef.current = activeThread;
	const customerIdRef = (0, import_react.useRef)(customerUser?.id);
	customerIdRef.current = customerUser?.id;
	const openThread = (0, import_react.useCallback)(async (thread) => {
		setActiveThread(thread);
		try {
			const res = await academyService.getEnquiryMessages(thread.id);
			const latestThread = res.thread || thread;
			const uid = customerIdRef.current;
			const isOwnerThread = Boolean(uid && latestThread.academyOwnerUserId === uid);
			const clearedThread = {
				...latestThread,
				...isOwnerThread ? { unreadForOwner: 0 } : { unreadForEnquirer: 0 }
			};
			setActiveThread(clearedThread);
			setThreadMessages(res.messages || []);
			await academyService.markEnquiryRead(thread.id).catch(() => {});
			if (isOwnerThread) setReceivedThreads((prev) => upsertSortedThread(prev, clearedThread));
			else setSentThreads((prev) => upsertSortedThread(prev, clearedThread));
			window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
		} catch (err) {
			setError(extractApiError(err, "Unable to load conversation."));
		}
	}, []);
	(0, import_react.useEffect)(() => {
		if (myAcademiesQuery.data) setAcademies(myAcademiesQuery.data);
	}, [myAcademiesQuery.data]);
	(0, import_react.useEffect)(() => {
		if (myEnquiriesQuery.data) {
			setReceivedThreads(sortThreadsByLatest(myEnquiriesQuery.data.receivedThreads || []));
			setSentThreads(sortThreadsByLatest(myEnquiriesQuery.data.sentThreads || []));
		}
	}, [myEnquiriesQuery.data]);
	(0, import_react.useCallback)(async () => {
		if (!customerUser) {
			setLoading(false);
			return;
		}
		if (!myAcademiesQuery.data || !myEnquiriesQuery.data) setLoading(true);
		try {
			const [acRes, enqRes] = await Promise.all([myAcademiesQuery.refetch(), myEnquiriesQuery.refetch()]);
			if (acRes.data) setAcademies(acRes.data);
			if (enqRes.data) {
				setReceivedThreads(sortThreadsByLatest(enqRes.data.receivedThreads || []));
				setSentThreads(sortThreadsByLatest(enqRes.data.sentThreads || []));
			}
		} catch (err) {
			setError(extractApiError(err, "Unable to load My Academy dashboard."));
		} finally {
			setLoading(false);
		}
	}, [
		customerUser,
		myAcademiesQuery,
		myEnquiriesQuery
	]);
	(0, import_react.useEffect)(() => {
		if (!customerUser) {
			setLoading(false);
			return;
		}
		if (myAcademiesQuery.data && myEnquiriesQuery.data) {
			setLoading(false);
			return;
		}
		if (!myAcademiesQuery.isLoading && !myEnquiriesQuery.isLoading) setLoading(false);
	}, [
		customerUser,
		myAcademiesQuery.data,
		myEnquiriesQuery.data,
		myAcademiesQuery.isLoading,
		myEnquiriesQuery.isLoading
	]);
	(0, import_react.useEffect)(() => {
		if (initialTabParam === "enquiries" || threadParam) setTab("enquiries");
		else if (initialTabParam === "connections") setTab("connections");
		else if (initialTabParam === "academies") setTab("academies");
		if (academyIdParam) setSelectedConnAcademyId(academyIdParam);
	}, [
		initialTabParam,
		threadParam,
		academyIdParam
	]);
	(0, import_react.useEffect)(() => {
		if (!selectedConnAcademyId && academies.length > 0) setSelectedConnAcademyId(academies[0].id);
	}, [academies, selectedConnAcademyId]);
	const loadAcademyConnections = (0, import_react.useCallback)(async (targetAcademyId) => {
		if (!targetAcademyId || !customerUser) return;
		setConnLoading(true);
		try {
			const res = await academyService.getAcademyConnections(targetAcademyId);
			setConnData(res);
		} catch (err) {
			setError(extractApiError(err, "Unable to load academy connections."));
		} finally {
			setConnLoading(false);
		}
	}, [customerUser]);
	(0, import_react.useEffect)(() => {
		if (tab === "connections" && selectedConnAcademyId) loadAcademyConnections(selectedConnAcademyId);
	}, [
		tab,
		selectedConnAcademyId,
		loadAcademyConnections
	]);
	(0, import_react.useEffect)(() => {
		if (!customerUser || loading || !threadParam) return;
		if (activeThreadRef.current?.id === threadParam) return;
		const match = receivedThreads.find((t) => t.id === threadParam) || sentThreads.find((t) => t.id === threadParam);
		if (match) openThread(match);
		else academyService.getEnquiryMessages(threadParam).then((res) => {
			if (res.thread) openThread(res.thread);
		}).catch(() => {});
	}, [
		customerUser,
		loading,
		threadParam,
		receivedThreads,
		sentThreads,
		openThread
	]);
	(0, import_react.useEffect)(() => {
		if (!customerUser || !activeThread?.id) return;
		const threadId = activeThread.id;
		const socket = getSocketClient();
		let disposed = false;
		const joinThreadRoom = () => {
			authService.ensureFreshCustomerToken().then((freshToken) => {
				if (disposed) return;
				const tok = freshToken || authService.getCustomerToken();
				if (tok) socket.emit("enquiry:join", {
					token: tok,
					threadId
				});
			});
		};
		const resyncActiveThread = () => {
			academyService.getEnquiryMessages(threadId).then((res) => {
				if (disposed || activeThreadRef.current?.id !== threadId) return;
				setThreadMessages(res.messages || []);
				academyService.markEnquiryRead(threadId).catch(() => {});
			}).catch(() => {});
		};
		joinThreadRoom();
		const onSocketReconnect = () => {
			joinThreadRoom();
			resyncActiveThread();
		};
		const onVisibility = () => {
			if (document.visibilityState === "visible") {
				joinThreadRoom();
				resyncActiveThread();
			}
		};
		socket.on("connect", onSocketReconnect);
		socket.io?.on?.("reconnect", onSocketReconnect);
		document.addEventListener("visibilitychange", onVisibility);
		return () => {
			disposed = true;
			socket.off("connect", onSocketReconnect);
			socket.io?.off?.("reconnect", onSocketReconnect);
			document.removeEventListener("visibilitychange", onVisibility);
			socket.emit("enquiry:leave", { threadId });
		};
	}, [customerUser?.id, activeThread?.id]);
	(0, import_react.useEffect)(() => {
		const syncThreadSummary = (incomingThread) => {
			const uid = customerIdRef.current;
			const isOpen = activeThreadRef.current?.id === incomingThread.id;
			const isOwnerThread = Boolean(uid && incomingThread.academyOwnerUserId === uid);
			const patched = isOpen ? {
				...incomingThread,
				...isOwnerThread ? { unreadForOwner: 0 } : { unreadForEnquirer: 0 }
			} : incomingThread;
			if (isOwnerThread) setReceivedThreads((prev) => upsertSortedThread(prev, patched));
			else if (!uid || incomingThread.enquirerUserId === uid) setSentThreads((prev) => upsertSortedThread(prev, patched));
			if (isOpen) setActiveThread(patched);
		};
		const onEnquiry = (ev) => {
			const detail = ev.detail;
			if (!detail) return;
			if (detail.thread) syncThreadSummary(detail.thread);
			const openThreadObj = activeThreadRef.current;
			if (openThreadObj && detail.threadId === openThreadObj.id && detail.message) {
				setThreadMessages((prev) => prev.some((m) => m.id === detail.message.id) ? prev : [...prev, detail.message]);
				if (detail.message.senderUserId !== customerIdRef.current) {
					academyService.markEnquiryRead(openThreadObj.id).catch(() => {});
					window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
				}
			}
		};
		const onEnquiryRead = (ev) => {
			const detail = ev.detail;
			if (detail?.thread) syncThreadSummary(detail.thread);
		};
		const socket = getSocketClient();
		const resyncListOnConnect = () => {
			if (!customerIdRef.current) return;
			academyService.listMyEnquiries().then((enq) => {
				setReceivedThreads(sortThreadsByLatest(enq.receivedThreads || []));
				setSentThreads(sortThreadsByLatest(enq.sentThreads || []));
			}).catch(() => {});
		};
		window.addEventListener("maidanlive:enquiry-message", onEnquiry);
		window.addEventListener("maidanlive:enquiry-read", onEnquiryRead);
		socket.io?.on?.("reconnect", resyncListOnConnect);
		return () => {
			window.removeEventListener("maidanlive:enquiry-message", onEnquiry);
			window.removeEventListener("maidanlive:enquiry-read", onEnquiryRead);
			socket.io?.off?.("reconnect", resyncListOnConnect);
		};
	}, []);
	const allThreads = (0, import_react.useMemo)(() => {
		const byId = /* @__PURE__ */ new Map();
		for (const th of [...receivedThreads, ...sentThreads]) byId.set(th.id, th);
		return sortThreadsByLatest(Array.from(byId.values()));
	}, [receivedThreads, sentThreads]);
	(0, import_react.useEffect)(() => {
		if (activeThread) setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
	}, [threadMessages, activeThread?.id]);
	if (!customerUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-xl mx-auto px-4 py-12 text-center space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
			className: "font-display text-2xl font-bold text-slate-900",
			children: t("auth.signInRequired", "Sign in Required")
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/login",
			className: "inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold",
			children: t("nav.signIn", "Sign In")
		})]
	});
	const handleToggleAdmission = async (ac) => {
		setError(null);
		try {
			const res = await academyService.toggleAdmission(ac.id, !ac.admissionOpen);
			setAcademies((prev) => prev.map((item) => item.id === ac.id ? {
				...item,
				admissionOpen: res.admissionOpen
			} : item));
			queryClient.invalidateQueries({ queryKey: queryKeys.myAcademies(customerScope) });
			queryClient.invalidateQueries({ queryKey: queryKeys.academiesRoot });
			setSuccess(`${ac.name} admissions marked ${res.admissionOpen ? "OPEN" : "CLOSED"}.`);
		} catch (err) {
			setError(extractApiError(err, "Unable to toggle admission status."));
		}
	};
	const handleSendReply = async (e) => {
		e.preventDefault();
		if (!activeThread || !replyInput.trim()) return;
		setSendingReply(true);
		try {
			const res = await academyService.sendEnquiryMessage(activeThread.id, replyInput.trim());
			setThreadMessages((prev) => prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]);
			if (res.thread) {
				const isOwnerThread = res.thread.academyOwnerUserId === customerUser.id;
				const patched = {
					...res.thread,
					...isOwnerThread ? { unreadForOwner: 0 } : { unreadForEnquirer: 0 }
				};
				setActiveThread(patched);
				if (isOwnerThread) setReceivedThreads((prev) => upsertSortedThread(prev, patched));
				else setSentThreads((prev) => upsertSortedThread(prev, patched));
			}
			setReplyInput("");
			queryClient.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
		} catch (err) {
			setError(extractApiError(err, "Unable to send reply."));
		} finally {
			setSendingReply(false);
		}
	};
	const handleUpdateTrialStatus = async (status) => {
		if (!activeThread) return;
		setTrialBusy(true);
		setError(null);
		try {
			const res = await academyService.updateTrialBookingStatus(activeThread.id, {
				status,
				...status === "RESCHEDULED" ? {
					preferredDate: rescheduleDate || activeThread.trialBooking?.preferredDate,
					preferredSlot: rescheduleSlot || activeThread.trialBooking?.preferredSlot,
					note: rescheduleNote.trim() || void 0
				} : { note: rescheduleNote.trim() || void 0 }
			});
			if (res.message) setThreadMessages((prev) => prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]);
			if (res.thread) {
				const patched = {
					...res.thread,
					unreadForOwner: 0
				};
				setActiveThread(patched);
				setReceivedThreads((prev) => upsertSortedThread(prev, patched));
			}
			setRescheduleMode(false);
			setRescheduleNote("");
			setSuccess(status === "CONFIRMED" ? "Trial session slot confirmed and athlete notified." : "New trial slot suggestion sent to athlete.");
			queryClient.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
		} catch (err) {
			setError(extractApiError(err, "Unable to update trial slot status."));
		} finally {
			setTrialBusy(false);
		}
	};
	const totalUnreadInbox = allThreads.reduce((s, t) => {
		return s + (t.academyOwnerUserId === customerUser.id ? t.unreadForOwner || 0 : t.unreadForEnquirer || 0);
	}, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: t("academy.dashboardTitle", "My Academy Dashboard")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-0.5",
					children: "Manage admission open/closed status, update details, and reply live to student enquiries."
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "inline-flex flex-wrap rounded-xl bg-slate-100 p-1 gap-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setTab("academies");
							setSearchParams({}, { replace: true });
						},
						className: `inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${tab === "academies" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"My Academies (",
							academies.length,
							")"
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setTab("connections");
							setSearchParams(selectedConnAcademyId ? {
								tab: "connections",
								academyId: selectedConnAcademyId
							} : { tab: "connections" }, { replace: true });
						},
						className: `inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${tab === "connections" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Connections & Roster" }),
							(connData?.incomingRequests.length || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold tabular-nums",
								children: connData?.incomingRequests.length
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setTab("enquiries");
							setSearchParams({ tab: "enquiries" }, { replace: true });
						},
						className: `inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${tab === "enquiries" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-4 h-4" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enquiry Inbox" }),
							totalUnreadInbox > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold tabular-nums",
								children: totalUnreadInbox
							})
						]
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-56 rounded-2xl bg-slate-100 animate-pulse" }) : tab === "academies" ? academies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-10 h-10 text-slate-400 mx-auto" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-bold text-slate-900",
						children: "No Academies Found"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-500",
						children: "You do not own any academy listings on this account."
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4",
				children: academies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col md:flex-row md:items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2.5 py-0.5 rounded-full text-xs font-bold ${ac.approvalStatus === "APPROVED" ? "bg-emerald-100 text-emerald-800" : ac.approvalStatus === "REJECTED" || ac.approvalStatus === "SUSPENDED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`,
											children: ac.approvalStatus.replace(/_/g, " ")
										}),
										ac.hasPendingReverification && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3" }), "Updates Pending Admin Approval (Live Listing Intact)"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }),
												ac.viewsCount || 0,
												" views"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-xl font-bold text-slate-900",
									children: ac.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500",
									children: [
										ac.city,
										", ",
										ac.state,
										" · ",
										ac.images?.length || 0,
										" photos ·",
										" ",
										ac.enquiryStats?.total || 0,
										" enquiries"
									]
								}),
								(ac.rejectionReason || ac.infoRequestReason || ac.suspensionReason) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5",
									children: ["Reviewer Note: ", ac.suspensionReason || ac.rejectionReason || ac.infoRequestReason]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => handleToggleAdmission(ac),
									className: `inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border ${ac.admissionOpen ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-slate-100 border-slate-300 text-slate-700"}`,
									children: [ac.admissionOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToggleRight, { className: "w-4 h-4 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToggleLeft, { className: "w-4 h-4 text-slate-500" }), ac.admissionOpen ? "Admission Open" : "Admission Closed"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setSelectedConnAcademyId(ac.id);
										setTab("connections");
										setSearchParams({
											tab: "connections",
											academyId: ac.id
										}, { replace: true });
									},
									className: "inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4" }), "Connections"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/academies/${ac.id}/edit`,
									className: "inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-4 h-4" }), "Edit All Details"]
								}),
								ac.approvalStatus === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/academies/${ac.id}`,
									className: "inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-4 h-4" }), "Public Page"]
								})
							]
						})]
					})
				}, ac.id))
			}) : tab === "connections" ? academies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-10 h-10 text-slate-400 mx-auto" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-bold text-slate-900",
						children: "No Academies Linked"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-500",
						children: "You do not have an owned sports academy listing to manage here."
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-xs font-bold uppercase tracking-wide text-slate-500",
							children: "Managing Academy"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: selectedConnAcademyId,
							onChange: (e) => {
								const nextId = e.target.value;
								setSelectedConnAcademyId(nextId);
								setSearchParams({
									tab: "connections",
									academyId: nextId
								}, { replace: true });
							},
							className: "min-h-[40px] px-3 py-1.5 text-sm font-bold text-slate-900 border border-slate-300 rounded-xl bg-white",
							children: academies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: ac.id,
								children: [
									ac.name,
									" (",
									ac.city,
									")"
								]
							}, ac.id))
						})]
					}), connData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-semibold",
							children: ["Your Role: ", connData.myRole || "OWNER"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold",
							children: ["Policy: ", connData.affiliationMode === "SINGLE" ? "Single Academy" : "Multiple Academies"]
						})]
					})]
				}), connLoading || !connData ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-48 rounded-2xl bg-slate-100 animate-pulse" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "bg-white border border-slate-200 rounded-2xl p-5 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-between gap-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: [
										"Incoming Player Requests (",
										connData.incomingRequests.length,
										")"
									]
								})
							}), connData.incomingRequests.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "No pending join requests from players right now."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3",
								children: connData.incomingRequests.map((reqItem) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border border-slate-200 rounded-xl p-3.5 space-y-2.5 bg-slate-50/70",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												logoUrl: resolveApiMediaUrl(reqItem.playerPhotoUrl),
												name: reqItem.playerName || "Player",
												size: "sm",
												variant: "player",
												fallbackMode: "initials"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold text-sm text-slate-900 truncate",
														children: reqItem.playerName
													}), reqItem.isVerifiedPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-[11px] text-slate-500 flex flex-wrap gap-2",
													children: [reqItem.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono font-semibold text-emerald-700",
														children: reqItem.uniquePlayerId
													}), (reqItem.playerCity || reqItem.playerState) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: [reqItem.playerCity, reqItem.playerState].filter(Boolean).join(", ") })]
												})]
											})]
										}),
										reqItem.message && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2",
											children: [
												"“",
												reqItem.message,
												"”"
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: connActionBusy,
													onClick: async () => {
														setConnActionBusy(true);
														setError(null);
														try {
															await academyService.respondToConnectionRequest(reqItem.id, "ACCEPT");
															setSuccess(`${reqItem.playerName} is now connected to your academy.`);
															await loadAcademyConnections(selectedConnAcademyId);
														} catch (err) {
															setError(extractApiError(err, "Unable to approve player connection request."));
														} finally {
															setConnActionBusy(false);
														}
													},
													className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), "Accept"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: connActionBusy,
													onClick: () => {
														setRejectReason("");
														setRejectTarget(reqItem);
													},
													className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" }), "Reject"]
												}),
												(reqItem.uniquePlayerId || reqItem.playerProfileId) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/players/${encodeURIComponent(reqItem.uniquePlayerId || reqItem.playerProfileId || "")}`,
													className: "ml-auto text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline",
													children: "View Player Card →"
												})
											]
										})
									]
								}, reqItem.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "bg-white border border-slate-200 rounded-2xl p-5 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-display text-lg font-bold text-slate-900 flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-5 h-5 text-[#EA580C]" }), "Invite Player by ID or Name"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: playerSearchQ,
											onChange: (e) => setPlayerSearchQ(e.target.value),
											onKeyDown: (e) => {
												if (e.key === "Enter") {
													e.preventDefault();
													if (playerSearchQ.trim().length >= 2) {
														setSearchingPlayers(true);
														academyService.searchPlayersForAcademy(playerSearchQ.trim()).then((list) => setPlayerSearchResults(list)).catch((err) => setError(extractApiError(err, "Search failed."))).finally(() => setSearchingPlayers(false));
													}
												}
											},
											placeholder: "MLP-0000001 or player name...",
											className: "w-full min-h-[40px] pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: searchingPlayers || playerSearchQ.trim().length < 2,
										onClick: () => {
											setSearchingPlayers(true);
											academyService.searchPlayersForAcademy(playerSearchQ.trim()).then((list) => setPlayerSearchResults(list)).catch((err) => setError(extractApiError(err, "Player search failed."))).finally(() => setSearchingPlayers(false));
										},
										className: "min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50",
										children: searchingPlayers ? "Searching..." : "Search Players"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: inviteRole,
										onChange: (e) => setInviteRole(e.target.value),
										className: "min-h-[38px] px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "PLAYER",
												children: "Invite as Player"
											}),
											(connData.myRole === "OWNER" || connData.myRole === "MANAGER") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "COACH",
												children: "Invite as Coach"
											}),
											connData.myRole === "OWNER" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MANAGER",
												children: "Invite as Manager"
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										maxLength: 200,
										value: inviteMessage,
										onChange: (e) => setInviteMessage(e.target.value),
										placeholder: "Optional invitation note...",
										className: "min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
									})]
								}),
								playerSearchResults.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-56 overflow-y-auto",
									children: playerSearchResults.map((pl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2.5 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												logoUrl: resolveApiMediaUrl(pl.profilePhotoUrl),
												name: pl.fullName,
												size: "sm",
												variant: "player",
												fallbackMode: "initials"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-bold text-xs text-slate-900 truncate",
													children: pl.fullName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-[11px] text-slate-500 font-mono",
													children: [pl.uniquePlayerId, pl.city ? ` · ${pl.city}` : ""]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: connActionBusy,
											onClick: async () => {
												setConnActionBusy(true);
												setError(null);
												try {
													await academyService.invitePlayerToAcademy(selectedConnAcademyId, {
														playerProfileId: pl.playerProfileId,
														uniquePlayerId: pl.uniquePlayerId,
														requestedRole: inviteRole,
														message: inviteMessage.trim() || void 0
													});
													setSuccess(`Invitation sent to ${pl.fullName} (${pl.uniquePlayerId}).`);
													setInviteMessage("");
													await loadAcademyConnections(selectedConnAcademyId);
												} catch (err) {
													setError(extractApiError(err, "Unable to send academy invitation."));
												} finally {
													setConnActionBusy(false);
												}
											},
											className: "px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold shrink-0 disabled:opacity-50",
											children: "Invite"
										})]
									}, pl.playerProfileId))
								}),
								connData.outgoingInvitations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-2 border-t border-slate-100 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs font-bold text-slate-700",
										children: [
											"Pending Outgoing Invitations (",
											connData.outgoingInvitations.length,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-1.5",
										children: connData.outgoingInvitations.map((inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 text-xs bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "truncate font-medium text-slate-800",
												children: [
													inv.playerName,
													" ",
													inv.uniquePlayerId ? `(${inv.uniquePlayerId})` : "",
													" ·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: inv.requestedRole })
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: connActionBusy,
												onClick: async () => {
													setConnActionBusy(true);
													try {
														await academyService.cancelConnectionRequest(inv.id);
														setSuccess("Invitation cancelled.");
														await loadAcademyConnections(selectedConnAcademyId);
													} catch (err) {
														setError(extractApiError(err, "Unable to cancel invitation."));
													} finally {
														setConnActionBusy(false);
													}
												},
												className: "text-red-700 font-bold hover:underline shrink-0",
												children: "Cancel"
											})]
										}, inv.id))
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "font-display text-lg font-bold text-slate-900",
								children: [
									"Connected Academy Roster (",
									connData.members.length,
									")"
								]
							}), connData.members.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "No connected members yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100",
								children: connData.members.map((m) => {
									const canOwnerChangeRole = connData.myRole === "OWNER" && !m.isOwner;
									const canRemoveMember = !m.isOwner && (connData.myRole === "OWNER" || connData.myRole === "MANAGER" && m.roleInAcademy === "PLAYER");
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												logoUrl: resolveApiMediaUrl(m.profilePhotoUrl),
												name: m.fullName || "Member",
												size: "sm",
												variant: "player",
												fallbackMode: "initials"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-1.5 flex-wrap",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-bold text-sm text-slate-900 truncate",
															children: m.fullName
														}),
														m.isVerifiedPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold",
															children: m.roleInAcademy
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-xs text-slate-500 flex flex-wrap gap-2 mt-0.5",
													children: [m.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/players/${encodeURIComponent(m.uniquePlayerId)}`,
														className: "font-mono font-semibold text-emerald-700 hover:underline",
														children: m.uniquePlayerId
													}), m.joinedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Joined",
														" ",
														new Date(m.joinedAt).toLocaleDateString("en-IN", {
															day: "2-digit",
															month: "short",
															year: "numeric"
														})
													] })]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2 shrink-0",
											children: [canOwnerChangeRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": `Change role for ${m.fullName}`,
												disabled: connActionBusy,
												value: m.roleInAcademy,
												onChange: async (e) => {
													const nextRole = e.target.value;
													setConnActionBusy(true);
													setError(null);
													try {
														await academyService.updateMemberRole(selectedConnAcademyId, m.userId, nextRole);
														setSuccess(`${m.fullName} role updated to ${nextRole}.`);
														await loadAcademyConnections(selectedConnAcademyId);
													} catch (err) {
														setError(extractApiError(err, "Unable to update member role."));
													} finally {
														setConnActionBusy(false);
													}
												},
												className: "min-h-[36px] px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-lg bg-white",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "PLAYER",
														children: "Player"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "COACH",
														children: "Coach"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "MANAGER",
														children: "Manager"
													})
												]
											}), canRemoveMember && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: connActionBusy,
												onClick: () => {
													setRemoveReason("");
													setRemoveTarget(m);
												},
												className: "inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-3.5 h-3.5" }), "Remove"]
											})]
										})]
									}, m.id);
								})
							})]
						}),
						connData.history.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-base font-bold text-slate-900",
								children: "Connection & Removal History"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 text-xs",
								children: connData.history.slice(0, 15).map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2.5 flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold text-slate-800",
											children: h.playerName
										}),
										" ",
										h.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-slate-500",
											children: [
												"(",
												h.uniquePlayerId,
												")"
											]
										}),
										" ",
										"·",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-700",
											children: h.status
										}),
										h.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-slate-600",
											children: [" — ", h.reason]
										})
									] }), h.timestamp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-400",
										children: new Date(h.timestamp).toLocaleDateString("en-IN")
									})]
								}, h.id))
							})]
						})
					]
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col max-h-[580px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 border-b border-slate-100 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "font-bold text-sm text-slate-900",
							children: [
								"Admission & Trial Inbox (",
								allThreads.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-1.5 text-xs",
							children: [
								{
									key: "ALL",
									label: "All"
								},
								{
									key: "TRIALS",
									label: `Trials (${allThreads.filter((t) => t.enquiryKind === "TRIAL_BOOKING").length})`
								},
								{
									key: "GENERAL",
									label: "General"
								}
							].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEnquiryFilter(item.key),
								className: `min-h-[34px] px-2.5 py-1 rounded-lg font-semibold transition-colors ${enquiryFilter === item.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`,
								children: item.label
							}, item.key))
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 overflow-y-auto divide-y divide-slate-100",
						children: (() => {
							const visibleThreads = allThreads.filter((t) => {
								if (enquiryFilter === "TRIALS") return t.enquiryKind === "TRIAL_BOOKING";
								if (enquiryFilter === "GENERAL") return t.enquiryKind !== "TRIAL_BOOKING";
								return true;
							});
							if (visibleThreads.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-6 text-center text-xs text-slate-500",
								children: "No matching threads in this view."
							});
							return visibleThreads.map((th) => {
								const isOwnerThread = th.academyOwnerUserId === customerUser.id;
								const unread = isOwnerThread ? th.unreadForOwner : th.unreadForEnquirer;
								const active = activeThread?.id === th.id;
								const isTrial = th.enquiryKind === "TRIAL_BOOKING" && th.trialBooking;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setRescheduleMode(false);
										setSearchParams({
											tab: "enquiries",
											thread: th.id
										}, { replace: true });
										openThread(th);
									},
									className: `w-full text-left p-4 transition-colors ${active ? "bg-orange-50" : "hover:bg-slate-50"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-sm text-slate-900 truncate",
												children: isOwnerThread ? th.enquirerName : th.academyName
											}), unread > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums",
												children: unread
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] text-emerald-700 font-semibold truncate",
											children: isTrial ? `Trial · ${th.trialBooking.sportName} · ${th.trialBooking.preferredDate} (${th.trialBooking.status})` : `${th.academyName}${th.sportInterest ? ` · ${th.sportInterest}` : ""}`
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 truncate mt-1",
											children: th.lastMessagePreview
										})
									]
								}, th.id);
							});
						})()
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col h-[580px]",
					children: !activeThread ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 flex flex-col items-center justify-center text-slate-400 text-sm gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-8 h-8" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Select a student or academy enquiry thread to view & reply live" })]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pb-3 border-b border-slate-100 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-between gap-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-slate-900",
									children: activeThread.academyOwnerUserId === customerUser.id ? activeThread.enquirerName : activeThread.academyName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-slate-500",
									children: [
										activeThread.academyName,
										activeThread.sportInterest ? ` · Sport: ${activeThread.sportInterest}` : "",
										activeThread.ageGroup ? ` · Age: ${activeThread.ageGroup}` : ""
									]
								})] })
							}), activeThread.enquiryKind === "TRIAL_BOOKING" && activeThread.trialBooking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5 font-bold text-slate-900",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5 text-[#EA580C]" }),
												"Trial Session · ",
												activeThread.trialBooking.sportName
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `font-bold tabular-nums ${activeThread.trialBooking.status === "CONFIRMED" ? "text-emerald-700" : activeThread.trialBooking.status === "RESCHEDULED" ? "text-amber-700" : "text-[#EA580C]"}`,
											children: activeThread.trialBooking.status
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-slate-600 tabular-nums",
										children: [
											activeThread.trialBooking.preferredDate,
											" · ",
											activeThread.trialBooking.preferredSlot,
											" ·",
											" ",
											activeThread.trialBooking.experienceLevel
										]
									}),
									activeThread.academyOwnerUserId === customerUser.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 pt-1",
										children: [activeThread.trialBooking.status !== "CONFIRMED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: trialBusy,
											onClick: () => handleUpdateTrialStatus("CONFIRMED"),
											className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Confirm Trial Slot" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: trialBusy,
											onClick: () => {
												setRescheduleDate(activeThread.trialBooking?.preferredDate || "");
												setRescheduleSlot(activeThread.trialBooking?.preferredSlot || "");
												setRescheduleMode((v) => !v);
											},
											className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: rescheduleMode ? "Cancel Reschedule" : "Suggest Another Time" })]
										})]
									}), rescheduleMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "date",
												value: rescheduleDate,
												onChange: (e) => setRescheduleDate(e.target.value),
												className: "min-h-[38px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs tabular-nums"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: rescheduleSlot,
												onChange: (e) => setRescheduleSlot(e.target.value),
												placeholder: "e.g. Evening 5:30 PM",
												className: "min-h-[38px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: trialBusy,
												onClick: () => handleUpdateTrialStatus("RESCHEDULED"),
												className: "min-h-[38px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold disabled:opacity-50",
												children: trialBusy ? "Saving..." : "Send New Slot"
											})
										]
									})] })
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 overflow-y-auto py-4 space-y-3",
							children: [threadMessages.map((msg) => {
								const isMine = msg.senderUserId === customerUser.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `flex flex-col max-w-[80%] ${isMine ? "ml-auto items-end" : "mr-auto items-start"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `px-3.5 py-2.5 rounded-2xl text-sm ${isMine ? "bg-slate-900 text-white rounded-br-xs" : "bg-slate-100 text-slate-900 rounded-bl-xs"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] opacity-70 font-semibold mb-0.5",
											children: msg.senderName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "whitespace-pre-wrap",
											children: msg.message
										})]
									})
								}, msg.id);
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: msgEndRef })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSendReply,
							className: "pt-3 border-t border-slate-100 flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: replyInput,
								onChange: (e) => setReplyInput(e.target.value),
								placeholder: "Type a real-time reply...",
								className: "flex-1 min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: sendingReply || !replyInput.trim(),
								className: "min-h-[42px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }), "Reply"]
							})]
						})
					] })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(rejectTarget),
				onClose: () => !connActionBusy && setRejectTarget(null),
				title: "Reject Player Connection Request",
				subtitle: rejectTarget ? `${rejectTarget.playerName} (${rejectTarget.uniquePlayerId || ""})` : "",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: async (e) => {
						e.preventDefault();
						if (!rejectTarget) return;
						setConnActionBusy(true);
						setError(null);
						try {
							await academyService.respondToConnectionRequest(rejectTarget.id, "REJECT", rejectReason.trim() || void 0);
							setSuccess(`Connection request from ${rejectTarget.playerName} declined.`);
							setRejectTarget(null);
							await loadAcademyConnections(selectedConnAcademyId);
						} catch (err) {
							setError(extractApiError(err, "Unable to reject request."));
						} finally {
							setConnActionBusy(false);
						}
					},
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Reason (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						maxLength: 350,
						value: rejectReason,
						onChange: (e) => setRejectReason(e.target.value),
						placeholder: "e.g. Batch currently full, please apply next season...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: connActionBusy,
							onClick: () => setRejectTarget(null),
							className: "px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: connActionBusy,
							className: "px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50",
							children: connActionBusy ? "Declining..." : "Confirm Reject"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(removeTarget),
				onClose: () => !connActionBusy && setRemoveTarget(null),
				title: "Remove Member from Academy",
				subtitle: removeTarget ? `${removeTarget.fullName} · ${removeTarget.roleInAcademy}` : "",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: async (e) => {
						e.preventDefault();
						if (!removeTarget || removeReason.trim().length < 3) return;
						setConnActionBusy(true);
						setError(null);
						try {
							await academyService.removeAcademyMember(selectedConnAcademyId, removeTarget.userId, removeReason.trim());
							setSuccess(`${removeTarget.fullName} was removed from the academy. Match stats remain preserved.`);
							setRemoveTarget(null);
							await loadAcademyConnections(selectedConnAcademyId);
						} catch (err) {
							setError(extractApiError(err, "Unable to remove member."));
						} finally {
							setConnActionBusy(false);
						}
					},
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: "Removing a member unlinks this academy from their Player ID card while preserving all historical match stats and achievements."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Removal Reason (Required) *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							required: true,
							minLength: 3,
							maxLength: 350,
							value: removeReason,
							onChange: (e) => setRemoveReason(e.target.value),
							placeholder: "Explain why this member is being removed...",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: connActionBusy,
								onClick: () => setRemoveTarget(null),
								className: "px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: connActionBusy || removeReason.trim().length < 3,
								className: "px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50",
								children: connActionBusy ? "Removing..." : "Confirm Remove"
							})]
						})
					]
				})
			})
		]
	});
}
export { MyAcademyDashboardPage };
