import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Ni as Ban, Sr as EyeOff, an as MessageSquareWarning, d as Volume2, di as ChartNoAxesColumn, gr as Flag, j as Trash2, ri as CircleCheck, st as ShieldAlert, yr as FileCheck2 } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { A as EmptyState, Ct as engagementService, P as TableSkeleton, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { a as resolveVideoPosterUrl } from "./mediaProcessing-BWzO9SPc.js";
import { n as retainCommunityRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { a as setStickyMatchId, i as resolveStickyOrPreferredMatch, o as subscribeStickyMatchId, r as getStickyMatchId } from "./activeMatchSelection-C0xs_aRD.js";
import { n as notifyAdminPendingChanged } from "./adminPendingEvents-Cv0pL-kx.js";
import { t as useAdminPendingCounts } from "./useAdminPendingCounts-CDB0G5j8.js";
// src/pages/admin/AdminModerationPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminModerationPage() {
	const [flaggedMessages, setFlaggedMessages] = (0, import_react.useState)([]);
	const [recentMessages, setRecentMessages] = (0, import_react.useState)([]);
	const [mutedUsers, setMutedUsers] = (0, import_react.useState)([]);
	const [streams, setStreams] = (0, import_react.useState)([]);
	const [selectedStreamId, setSelectedStreamId] = (0, import_react.useState)(() => getStickyMatchId());
	const [polls, setPolls] = (0, import_react.useState)([]);
	const [question, setQuestion] = (0, import_react.useState)("");
	const [optionsText, setOptionsText] = (0, import_react.useState)("Team A\nTeam B");
	const [creatingPoll, setCreatingPoll] = (0, import_react.useState)(false);
	const [socialReports, setSocialReports] = (0, import_react.useState)([]);
	const [socialStatusFilter, setSocialStatusFilter] = (0, import_react.useState)("OPEN");
	const [socialBusyId, setSocialBusyId] = (0, import_react.useState)(null);
	const pendingCounts = useAdminPendingCounts();
	const [socialPosts, setSocialPosts] = (0, import_react.useState)([]);
	const [socialHuddles, setSocialHuddles] = (0, import_react.useState)([]);
	const [contentTab, setContentTab] = (0, import_react.useState)("posts");
	const [postBusyId, setPostBusyId] = (0, import_react.useState)(null);
	const [confirmDeleteItem, setConfirmDeleteItem] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const loadModeration = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const [queue, allStreams] = await Promise.all([engagementService.getChatModerationQueue(), liveStreamService.listStreams()]);
			setFlaggedMessages(queue.flaggedMessages || []);
			setRecentMessages(queue.recentMessages || []);
			setMutedUsers(queue.mutedUsers || []);
			setStreams(allStreams);
			if (allStreams.length > 0) setSelectedStreamId((prev) => {
				const resolved = resolveStickyOrPreferredMatch(prev && allStreams.some((s) => s.id === prev) ? prev : void 0, allStreams);
				if (resolved) setStickyMatchId(resolved);
				return resolved;
			});
		} catch (err) {
			setError(extractApiError(err, "Failed to load chat moderation queue."));
		} finally {
			setLoading(false);
		}
	}, []);
	const loadPolls = (0, import_react.useCallback)(async (streamId) => {
		if (!streamId) return;
		try {
			const list = await engagementService.listPolls(streamId);
			setPolls(list);
		} catch (err) {
			setError(extractApiError(err, "Failed to load live polls."));
		}
	}, []);
	const loadSocialReports = (0, import_react.useCallback)(async (statusFilter = socialStatusFilter) => {
		try {
			const list = await communityService.listAdminSocialReports({ status: statusFilter });
			setSocialReports(list);
		} catch {}
	}, [socialStatusFilter]);
	const loadSocialContent = (0, import_react.useCallback)(async () => {
		try {
			const [postsList, huddlesList] = await Promise.all([communityService.listAdminSocialPosts("ALL"), communityService.listAdminSocialHuddles()]);
			setSocialPosts(postsList);
			setSocialHuddles(huddlesList);
		} catch {}
	}, []);
	(0, import_react.useEffect)(() => {
		loadModeration();
	}, [loadModeration]);
	(0, import_react.useEffect)(() => {
		loadSocialReports(socialStatusFilter);
	}, [socialStatusFilter, loadSocialReports]);
	(0, import_react.useEffect)(() => {
		loadSocialContent();
	}, [loadSocialContent]);
	(0, import_react.useEffect)(() => {
		const releaseCommunity = retainCommunityRoom();
		const socket = getSocketClient();
		const onFeedUpdated = () => {
			loadSocialContent();
		};
		socket.on("community:post:approved", onFeedUpdated);
		socket.on("community:post:deleted", onFeedUpdated);
		socket.on("community:huddle:new", onFeedUpdated);
		socket.on("community:huddle:deleted", onFeedUpdated);
		return () => {
			releaseCommunity();
			socket.off("community:post:approved", onFeedUpdated);
			socket.off("community:post:deleted", onFeedUpdated);
			socket.off("community:huddle:new", onFeedUpdated);
			socket.off("community:huddle:deleted", onFeedUpdated);
		};
	}, [loadSocialContent]);
	(0, import_react.useEffect)(() => {
		return subscribeStickyMatchId((nextId) => {
			if (nextId && streams.some((s) => s.id === nextId)) setSelectedStreamId(nextId);
		});
	}, [streams]);
	(0, import_react.useEffect)(() => {
		if (selectedStreamId) loadPolls(selectedStreamId);
	}, [selectedStreamId, loadPolls]);
	async function handleDeleteAdminPost(postId) {
		try {
			setPostBusyId(postId);
			setError(null);
			await communityService.deleteAdminSocialPost(postId);
			setConfirmDeleteItem(null);
			setSocialPosts((prev) => prev.filter((p) => p.id !== postId));
			setSuccess("Community post deleted.");
		} catch (err) {
			setError(extractApiError(err, "Failed to delete community post."));
		} finally {
			setPostBusyId(null);
		}
	}
	async function handleDeleteAdminHuddle(huddleId) {
		try {
			setPostBusyId(huddleId);
			setError(null);
			await communityService.deleteAdminSocialHuddle(huddleId);
			setConfirmDeleteItem(null);
			setSocialHuddles((prev) => prev.filter((h) => h.id !== huddleId));
			setSuccess("Community huddle deleted.");
		} catch (err) {
			setError(extractApiError(err, "Failed to delete community huddle."));
		} finally {
			setPostBusyId(null);
		}
	}
	async function handleSocialAction(reportId, action) {
		try {
			setSocialBusyId(reportId);
			setError(null);
			await communityService.actionAdminSocialReport(reportId, {
				action,
				...action === "SUSPEND_USER" ? { suspendDays: 7 } : {}
			});
			setSuccess(`Community report updated (${action.replace(/_/g, " ")}).`);
			await loadSocialReports(socialStatusFilter);
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to apply moderation action."));
		} finally {
			setSocialBusyId(null);
		}
	}
	async function handleDeleteMessage(id) {
		try {
			await engagementService.deleteChatMessage(id);
			setSuccess("Chat message deleted.");
			await loadModeration();
			notifyAdminPendingChanged();
		} catch (err) {
			setError(extractApiError(err, "Failed to delete message."));
		}
	}
	async function handleMuteUser(userId, minutes) {
		try {
			await engagementService.muteChatUser(userId, {
				minutes,
				reason: "Chat moderation action"
			});
			setSuccess(`User muted for ${minutes} minutes.`);
			await loadModeration();
		} catch (err) {
			setError(extractApiError(err, "Failed to mute user."));
		}
	}
	async function handleUnmuteUser(userId) {
		try {
			await engagementService.muteChatUser(userId, { unmute: true });
			setSuccess("User unmuted.");
			await loadModeration();
		} catch (err) {
			setError(extractApiError(err, "Failed to unmute user."));
		}
	}
	async function handleCreatePoll(e) {
		e.preventDefault();
		if (!selectedStreamId || !question.trim()) return;
		const options = optionsText.split(/\n|,/).map((s) => s.trim()).filter(Boolean);
		if (options.length < 2) {
			setError("Provide at least 2 poll options.");
			return;
		}
		try {
			setCreatingPoll(true);
			setError(null);
			await engagementService.createPoll(selectedStreamId, {
				question: question.trim(),
				options
			});
			setQuestion("");
			setSuccess("Live poll published to match viewers.");
			await loadPolls(selectedStreamId);
		} catch (err) {
			setError(extractApiError(err, "Failed to create poll."));
		} finally {
			setCreatingPoll(false);
		}
	}
	async function handleClosePoll(pollId) {
		try {
			await engagementService.closePoll(pollId);
			setSuccess("Poll closed.");
			await loadPolls(selectedStreamId);
		} catch (err) {
			setError(extractApiError(err, "Failed to close poll."));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
				children: "Chat Moderation & Live Polls"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-slate-500 mt-1",
				children: "Review flagged live chat messages, mute abusive accounts, and launch or close real-time audience polls."
			})] }),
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-between",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-sm font-bold text-slate-900 inline-flex items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquareWarning, { className: "w-4 h-4 text-red-600" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"Flagged Messages (",
											flaggedMessages.length,
											")"
										] }),
										flaggedMessages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "w-2 h-2 rounded-full bg-[#EA580C] animate-pulse",
											"aria-label": "Unresolved flagged chat messages"
										})
									]
								})
							}), flaggedMessages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-4 text-center",
								children: "No reported chat messages in queue."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 max-h-72 overflow-y-auto",
								children: flaggedMessages.map((msg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2.5 flex items-start justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900",
												children: msg.userName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-mono text-[10px]",
												children: [
													msg.reportedCount || 1,
													" report",
													(msg.reportedCount || 1) === 1 ? "" : "s"
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-700 mt-0.5 break-words",
											children: msg.message
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleMuteUser(msg.userId, 30),
											className: "px-2 py-1 rounded bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold",
											title: "Mute 30 mins",
											children: "Mute 30m"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleDeleteMessage(msg.id),
											className: "p-1.5 text-red-600 hover:bg-red-50 rounded",
											title: "Delete message",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})]
									})]
								}, msg.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-sm font-bold text-slate-900 inline-flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-4 h-4 text-slate-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Muted Users (",
									mutedUsers.length,
									")"
								] })]
							}), mutedUsers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-3 text-center",
								children: "No users currently muted."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 text-xs",
								children: mutedUsers.map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-900 truncate",
											children: u.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-slate-500 truncate",
											children: [u.email, u.chatMutedUntil ? ` · Until ${new Date(u.chatMutedUntil).toLocaleString()}` : ""]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleUnmuteUser(u.id),
										className: "inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Unmute" })]
									})]
								}, u.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "bg-white border border-slate-200 rounded-xl p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-sm font-bold text-slate-900",
								children: [
									"Recent Chat Activity (",
									recentMessages.length,
									")"
								]
							}), recentMessages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-3 text-center",
								children: "No recent messages."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 max-h-64 overflow-y-auto text-xs",
								children: recentMessages.map((msg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2 flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-slate-900",
											children: [msg.userName, ": "]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-700 break-words",
											children: msg.message
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: `/live/${msg.liveStreamId}`,
											className: "px-2 py-0.5 text-[11px] text-emerald-700 hover:underline",
											children: "Match"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleDeleteMessage(msg.id),
											className: "p-1 text-red-600 hover:bg-red-50 rounded",
											title: "Delete message",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})]
									})]
								}, msg.id))
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-xl p-4 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-between",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-sm font-bold text-slate-900 inline-flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartNoAxesColumn, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Live Match Polls" })]
							})
						}), streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							title: "No streams available",
							description: "Start a stream to create live fan prediction polls."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-600 mb-1",
								children: "Target Broadcast"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: selectedStreamId,
								onChange: (e) => {
									const next = e.target.value;
									setSelectedStreamId(next);
									setStickyMatchId(next);
								},
								className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: s.id,
									children: [
										"[",
										s.status,
										"] ",
										s.matchTitle || `${s.teamAName} vs ${s.teamBName}` || s.youtubeVideoId
									]
								}, s.id))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: handleCreatePoll,
								className: "space-y-3 pt-2 border-t border-slate-100",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Poll Question *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: question,
										onChange: (e) => setQuestion(e.target.value),
										placeholder: "Who will win today's match?",
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Options (one per line or comma-separated)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 3,
										value: optionsText,
										onChange: (e) => setOptionsText(e.target.value),
										className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "submit",
										disabled: creatingPoll,
										className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: creatingPoll ? "Launching..." : "Launch Live Poll" })]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2.5 pt-2 border-t border-slate-100",
								children: polls.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 text-center py-3",
									children: "No polls for this match yet."
								}) : polls.map((poll) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-semibold text-slate-900",
												children: poll.question
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${poll.status === "OPEN" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`,
												children: poll.status
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "space-y-1 text-xs",
											children: poll.options.map((opt) => {
												const pct = poll.totalVotes > 0 ? Math.round(opt.votes / poll.totalVotes * 100) : 0;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-700",
														children: opt.label
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono tabular-nums text-slate-600",
														children: [
															opt.votes,
															" (",
															pct,
															"%)"
														]
													})]
												}, opt.id);
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between pt-1 text-[11px] text-slate-500",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono",
												children: [poll.totalVotes, " total votes"]
											}), poll.status === "OPEN" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleClosePoll(poll.id),
												className: "inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-red-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Close Poll" })]
											})]
										})
									]
								}, poll.id))
							})
						] })]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "text-base font-bold text-slate-900 inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileCheck2, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Community Posts & Huddles" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: "All community posts and 24h huddles go live immediately. Newest items appear at the top."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setContentTab("posts"),
							className: `min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-bold transition-colors ${contentTab === "posts" ? "bg-[#EA580C] text-white shadow-xs" : "text-slate-700 hover:bg-white/70"}`,
							children: [
								"Posts (",
								socialPosts.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setContentTab("huddles"),
							className: `min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-bold transition-colors ${contentTab === "huddles" ? "bg-[#EA580C] text-white shadow-xs" : "text-slate-700 hover:bg-white/70"}`,
							children: [
								"Huddles (",
								socialHuddles.length,
								")"
							]
						})]
					})]
				}), contentTab === "posts" ? socialPosts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 py-6 text-center",
					children: "No community posts published yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1",
					children: socialPosts.map((post) => {
						const entityLabel = post.linkedTournament ? `Tournament: ${post.linkedTournament.name}` : post.linkedAcademy ? `Academy: ${post.linkedAcademy.name}` : post.linkedTeam ? `Team: ${post.linkedTeam.name}` : post.linkedPlayer ? `Player: ${post.linkedPlayer.name}` : "";
						const isConfirming = confirmDeleteItem?.type === "post" && confirmDeleteItem.id === post.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-3.5 flex flex-col lg:flex-row lg:items-start justify-between gap-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-2 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-slate-900",
												children: post.author?.name || "Community User"
											}),
											post.author?.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-500",
												children: ["@", post.author.username]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase",
												children: post.category.replace(/_/g, " ")
											}),
											post.sportType && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold text-[10px]",
												children: post.sportType
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: new Date(post.createdAt).toLocaleString()
											})
										]
									}),
									post.caption && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 break-words whitespace-pre-line",
										children: post.caption
									}),
									entityLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] font-semibold text-[#EA580C]",
										children: ["Linked ", entityLabel]
									}),
									post.mediaItems && post.mediaItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap gap-2",
										children: post.mediaItems.map((m, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-20 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shrink-0",
											children: m.type === "video" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
												src: resolveApiMediaUrl(m.url),
												poster: resolveVideoPosterUrl(m.url, m.thumbnailUrl) || void 0,
												playsInline: true,
												preload: "metadata",
												controls: true,
												className: "w-full h-full object-cover"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
												src: m.url,
												alt: "Post attachment",
												variant: "post",
												maxWidth: 160,
												showRetryButton: true,
												className: "w-full h-full"
											})
										}, `${post.id}-media-${idx}`))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 text-[11px] text-slate-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [post.likesCount, " likes"] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [post.commentsCount, " comments"] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [post.sharesCount, " shares"] })
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap items-center gap-1.5 shrink-0",
								children: isConfirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: postBusyId === post.id,
									onClick: () => handleDeleteAdminPost(post.id),
									className: "min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50",
									children: "Confirm Delete"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setConfirmDeleteItem(null),
									className: "min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold",
									children: "Cancel"
								})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: postBusyId === post.id,
									onClick: () => setConfirmDeleteItem({
										type: "post",
										id: post.id
									}),
									className: "min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
								})
							})]
						}, post.id);
					})
				}) : socialHuddles.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 py-6 text-center",
					children: "No community huddles posted yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1",
					children: socialHuddles.map((huddle) => {
						const isExpired = huddle.expiresAt ? new Date(huddle.expiresAt).getTime() <= Date.now() : false;
						const isConfirming = confirmDeleteItem?.type === "huddle" && confirmDeleteItem.id === huddle.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-3.5 flex flex-col lg:flex-row lg:items-start justify-between gap-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3 min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-16 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shrink-0 flex items-center justify-center",
									children: huddle.mediaType === "video" && huddle.mediaUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
										src: resolveApiMediaUrl(huddle.mediaUrl),
										poster: resolveVideoPosterUrl(huddle.mediaUrl, huddle.thumbnailUrl) || void 0,
										playsInline: true,
										preload: "metadata",
										muted: true,
										controls: true,
										className: "w-full h-full object-cover"
									}) : huddle.mediaType === "image" && huddle.mediaUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
										src: huddle.mediaUrl,
										alt: "Huddle attachment",
										variant: "post",
										maxWidth: 160,
										showRetryButton: true,
										className: "w-full h-full"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-full h-full bg-gradient-to-br from-orange-600 to-slate-900 p-1.5 flex items-center justify-center text-center text-[9px] font-bold text-white leading-tight line-clamp-4",
										children: huddle.textCard?.text || huddle.caption || "Text Huddle"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-1.5 flex-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-slate-900",
													children: huddle.author?.name || "Community User"
												}),
												huddle.author?.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-slate-500",
													children: ["@", huddle.author.username]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase",
													children: huddle.mediaType
												}),
												huddle.sportType && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold text-[10px]",
													children: huddle.sportType
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `px-2 py-0.5 rounded font-bold text-[10px] ${isExpired ? "bg-slate-100 text-slate-500" : "bg-emerald-100 text-emerald-800"}`,
													children: isExpired ? "EXPIRED" : "ACTIVE 24H"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-400",
													children: new Date(huddle.createdAt).toLocaleString()
												})
											]
										}),
										(huddle.caption || huddle.textCard?.text) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 break-words",
											children: huddle.caption || huddle.textCard?.text
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 text-[11px] text-slate-500",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [huddle.viewsCount, " views"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Privacy: ", huddle.privacy] })]
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap items-center gap-1.5 shrink-0",
								children: isConfirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: postBusyId === huddle.id,
									onClick: () => handleDeleteAdminHuddle(huddle.id),
									className: "min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50",
									children: "Confirm Delete"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setConfirmDeleteItem(null),
									className: "min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold",
									children: "Cancel"
								})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: postBusyId === huddle.id,
									onClick: () => setConfirmDeleteItem({
										type: "huddle",
										id: huddle.id
									}),
									className: "min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
								})
							})]
						}, huddle.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "text-base font-bold text-slate-900 inline-flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-4 h-4 text-red-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Community & Social Reports Queue (",
							socialReports.length,
							")"
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: "Review flagged Updates, Huddles, profiles, and explicitly reported DM messages. Private DMs are never exposed unless flagged by a participant."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1.5 flex-wrap",
						children: [
							"OPEN",
							"RESOLVED",
							"DISMISSED",
							"ALL"
						].map((st) => {
							const openSocialCount = st === "OPEN" ? pendingCounts?.moderationBreakdown?.socialReportsOpen || 0 : 0;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setSocialStatusFilter(st),
								className: `min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${socialStatusFilter === st ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
								children: [
									openSocialCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#EA580C] shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: st }),
									openSocialCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-[10px] opacity-80",
										children: [
											"(",
											openSocialCount,
											")"
										]
									})
								]
							}, st);
						})
					})]
				}), socialReports.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-slate-500 py-6 text-center",
					children: [
						"No ",
						socialStatusFilter === "ALL" ? "" : socialStatusFilter.toLowerCase(),
						" community reports found."
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100",
					children: socialReports.map((rep) => {
						const snap = rep.contextSnapshot || {};
						const previewText = snap.captionPreview || snap.commentPreview || snap.messagePreview || snap.bioPreview || snap.userName || "";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-1 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded bg-slate-900 text-white font-bold uppercase text-[10px]",
												children: rep.targetType.replace(/_/g, " ")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-2 py-0.5 rounded bg-red-100 text-red-800 font-semibold text-[10px]",
												children: rep.reason
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-2 py-0.5 rounded font-semibold text-[10px] ${rep.status === "OPEN" ? "bg-amber-100 text-amber-800" : rep.status === "RESOLVED" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`,
												children: rep.status
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: new Date(rep.createdAt).toLocaleString()
											})
										]
									}),
									previewText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 break-words",
										children: [
											"“",
											String(previewText),
											"”"
										]
									}),
									rep.details && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-800",
												children: "Reporter note:"
											}),
											" ",
											rep.details
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-3 text-[11px] text-slate-500",
										children: [
											rep.reporter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Reported by: ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: rep.reporter.name }),
												rep.reporter.username ? ` (@${rep.reporter.username})` : ""
											] }),
											rep.reportedUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Account: ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: rep.reportedUser.name }),
												rep.reportedUser.username ? ` (@${rep.reportedUser.username})` : "",
												rep.reportedUser.warningCount > 0 ? ` · ${rep.reportedUser.warningCount} warning(s)` : ""
											] }),
											rep.actionTaken && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-emerald-700 font-semibold",
												children: ["Action: ", rep.actionTaken]
											})
										]
									})
								]
							}), rep.status === "OPEN" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5 shrink-0",
								children: [
									[
										"post",
										"comment",
										"huddle"
									].includes(rep.targetType) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: socialBusyId === rep.id,
										onClick: () => handleSocialAction(rep.id, "HIDE_CONTENT"),
										className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hide" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: socialBusyId === rep.id,
										onClick: () => handleSocialAction(rep.id, "DELETE_CONTENT"),
										className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
									})] }),
									rep.reportedUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: socialBusyId === rep.id,
										onClick: () => handleSocialAction(rep.id, "WARN_USER"),
										className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 font-semibold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Warn" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: socialBusyId === rep.id,
										onClick: () => handleSocialAction(rep.id, "SUSPEND_USER"),
										className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Suspend 7d" })]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: socialBusyId === rep.id,
										onClick: () => handleSocialAction(rep.id, "DISMISS"),
										className: "min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold",
										children: "Dismiss"
									})
								]
							})]
						}, rep.id);
					})
				})]
			})
		]
	});
}
export { AdminModerationPage };
