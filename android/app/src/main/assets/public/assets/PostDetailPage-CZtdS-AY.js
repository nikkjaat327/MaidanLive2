import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, O as TriangleAlert, li as Check, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as retainCommunityRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { E as ShareContentModal, Mr as useUndoToast, T as PostCard, b as ReportContentModal, v as usePostDetailQuery, x as CreatePostModal } from "./index-DPk2Ckn0.js";
import { t as CommentsSheetModal } from "./CommentsSheetModal-B_zeWhTx.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
// src/pages/customer/PostDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PostDetailPage() {
	const { postId = "" } = useParams();
	const navigate = useNavigate();
	const { customerUser } = useAuth();
	const { customerScope } = useViewerScope();
	const queryClient = useQueryClient();
	const { showUndoToast } = useUndoToast();
	const { t, language } = useLanguage();
	const isHi = language === "hi";
	const { isDarkArena } = useCustomerTheme();
	const postQuery = usePostDetailQuery(postId);
	const post = postQuery.data ?? null;
	const loading = postQuery.isLoading && !post;
	const [deletedError, setDeletedError] = (0, import_react.useState)(null);
	const error = deletedError || (postQuery.isError ? extractApiError(postQuery.error, isHi ? "पोस्ट नहीं मिली या उपलब्ध नहीं है।" : "Post not found or unavailable.") : null);
	const setPost = (updater) => {
		queryClient.setQueryData(queryKeys.postDetail(postId, customerScope), (curr) => {
			return (typeof updater === "function" ? updater(curr ?? null) : updater) ?? void 0;
		});
	};
	useScrollRestoration(`post-detail-${postId}`, { ready: !loading });
	const [commentsOpen, setCommentsOpen] = (0, import_react.useState)(false);
	const [editOpen, setEditOpen] = (0, import_react.useState)(false);
	const [sharingPost, setSharingPost] = (0, import_react.useState)(null);
	const [reportTarget, setReportTarget] = (0, import_react.useState)(null);
	const [toastMsg, setToastMsg] = (0, import_react.useState)(null);
	function showToast(msg) {
		setToastMsg(msg);
		window.setTimeout(() => setToastMsg((c) => c === msg ? null : c), 2500);
	}
	(0, import_react.useEffect)(() => {
		setDeletedError(null);
	}, [postId]);
	(0, import_react.useEffect)(() => {
		if (!postId) return;
		const releaseCommunity = retainCommunityRoom();
		const socket = getSocketClient();
		const postKey = queryKeys.postDetail(postId, customerScope);
		const onFollowChanged = (payload) => {
			if (!customerUser) return;
			const targetId = payload?.targetUserId || payload?.followingUserId;
			if (!targetId || payload.followerUserId !== customerUser.id) return;
			const isFollowing = payload.followStatus ? payload.followStatus === "ACCEPTED" : Boolean(payload.following);
			queryClient.setQueryData(postKey, (curr) => curr && curr.authorUserId === targetId && curr.author ? {
				...curr,
				author: {
					...curr.author,
					isFollowedByMe: isFollowing
				}
			} : curr);
		};
		const onPostLiked = (payload) => {
			if (payload?.postId === postId && typeof payload.likesCount === "number") queryClient.setQueryData(postKey, (curr) => curr ? {
				...curr,
				likesCount: payload.likesCount
			} : curr);
		};
		const onPostCommented = (payload) => {
			if (payload?.postId === postId && typeof payload.commentsCount === "number") queryClient.setQueryData(postKey, (curr) => curr ? {
				...curr,
				commentsCount: payload.commentsCount
			} : curr);
		};
		const onPostShared = (payload) => {
			if (payload?.postId === postId && typeof payload.sharesCount === "number") queryClient.setQueryData(postKey, (curr) => curr ? {
				...curr,
				sharesCount: payload.sharesCount
			} : curr);
		};
		const onPostDeleted = (payload) => {
			if (payload?.postId === postId) {
				setDeletedError(isHi ? "यह अपडेट हटा दिया गया है।" : "This update was deleted.");
				queryClient.removeQueries({
					queryKey: postKey,
					exact: true
				});
			}
		};
		socket.on("community:follow-changed", onFollowChanged);
		socket.on("community:post:liked", onPostLiked);
		socket.on("community:post:commented", onPostCommented);
		socket.on("community:post:shared", onPostShared);
		socket.on("community:post:deleted", onPostDeleted);
		return () => {
			releaseCommunity();
			socket.off("community:follow-changed", onFollowChanged);
			socket.off("community:post:liked", onPostLiked);
			socket.off("community:post:commented", onPostCommented);
			socket.off("community:post:shared", onPostShared);
			socket.off("community:post:deleted", onPostDeleted);
		};
	}, [
		postId,
		customerUser?.id,
		customerScope,
		queryClient
	]);
	async function handleToggleLike(id) {
		if (!customerUser || !post) {
			showToast(isHi ? "अपडेट पसंद करने के लिए साइन इन करें।" : "Please sign in to like updates.");
			return;
		}
		const res = await communityService.toggleLike(id).catch(() => null);
		if (res) {
			setPost((p) => p ? {
				...p,
				likedByMe: res.liked,
				likesCount: res.likesCount
			} : p);
			queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
		}
	}
	async function handleToggleBookmark(id) {
		if (!customerUser || !post) {
			showToast(isHi ? "अपडेट सेव करने के लिए साइन इन करें।" : "Please sign in to save updates.");
			return;
		}
		const res = await communityService.toggleBookmark(id).catch(() => null);
		if (res) {
			setPost((p) => p ? {
				...p,
				bookmarkedByMe: res.bookmarked,
				bookmarksCount: res.bookmarksCount
			} : p);
			queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
			queryClient.invalidateQueries({ queryKey: ["savedHub"] });
			if (res.bookmarked) showToast(isHi ? "बुकमार्क में सेव हो गया।" : "Saved to bookmarks.");
			else showUndoToast({
				message: isHi ? "बुकमार्क से हटा दिया गया।" : "Removed from bookmarks.",
				onUndo: async () => {
					await handleToggleBookmark(id);
				}
			});
		}
	}
	function handleShare(p) {
		setSharingPost(p);
	}
	async function handleFollowAuthor(authorUserId) {
		if (!customerUser || !post) {
			showToast(isHi ? "खिलाड़ी को फ़ॉलो करने के लिए साइन इन करें।" : "Please sign in to follow users.");
			return;
		}
		try {
			const res = await communityService.toggleFollowUser(authorUserId);
			const isNowFollowing = res.followStatus === "ACCEPTED";
			setPost((curr) => curr && curr.author ? {
				...curr,
				author: {
					...curr.author,
					isFollowedByMe: isNowFollowing
				}
			} : curr);
			queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
			showToast(res.followStatus === "ACCEPTED" ? isHi ? "खिलाड़ी को फ़ॉलो कर लिया।" : "Following athlete." : res.followStatus === "PENDING" ? isHi ? "फ़ॉलो अनुरोध भेजा गया।" : "Follow request sent." : isHi ? "अनफ़ॉलो कर दिया गया।" : "Unfollowed.");
		} catch (err) {
			showToast(extractApiError(err, isHi ? "फ़ॉलो स्थिति अपडेट नहीं हो सकी।" : "Unable to update follow status."));
		}
	}
	async function handleDelete(p) {
		try {
			await communityService.deletePost(p.id);
			queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
			navigate("/updates", { replace: true });
		} catch (err) {
			showToast(extractApiError(err, isHi ? "पोस्ट हटाई नहीं जा सकी।" : "Unable to delete post."));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-2xl mx-auto px-0 sm:px-4 py-2.5 sm:py-5 space-y-2.5 sm:space-y-3",
		children: [loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `mx-3 sm:mx-0 border rounded-2xl p-10 flex justify-center ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-[#F97316]" })
		}) : error || !post ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `mx-3 sm:mx-0 border rounded-2xl p-6 sm:p-8 text-center space-y-3.5 ${isDarkArena ? "bg-[#121927] border-white/10 text-white" : "bg-white border-slate-200 text-slate-900"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-9 h-9 text-[#F97316] mx-auto" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: `text-sm font-semibold ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
					children: error || (isHi ? "अपडेट नहीं मिला।" : "Update not found.")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-center gap-2",
					children: [!deletedError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void postQuery.refetch(),
						className: `min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${isDarkArena ? "border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]" : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पुनः प्रयास करें" : "Retry" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/updates",
						className: "min-h-[38px] inline-flex items-center px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold",
						children: isHi ? "अपडेट फ़ीड पर जाएं" : "Go to Updates Feed"
					})]
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PostCard, {
				post,
				onToggleLike: handleToggleLike,
				onToggleBookmark: handleToggleBookmark,
				onOpenComments: () => setCommentsOpen(true),
				onShare: handleShare,
				onFollowAuthor: handleFollowAuthor,
				onEdit: () => setEditOpen(true),
				onDelete: handleDelete,
				onReport: (p) => setReportTarget({
					targetType: "post",
					targetId: p.id,
					label: isHi ? "अपडेट" : "Update"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreatePostModal, {
				open: editOpen,
				editingPost: post,
				onClose: () => setEditOpen(false),
				onSaved: (saved) => setPost(saved)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommentsSheetModal, {
				open: commentsOpen,
				postId: post.id,
				postAuthorId: post.authorUserId,
				onClose: () => setCommentsOpen(false),
				onCommentsCountChange: (count) => setPost((curr) => curr ? {
					...curr,
					commentsCount: count
				} : curr)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareContentModal, {
				open: Boolean(sharingPost),
				payload: sharingPost ? {
					mode: "post",
					post: sharingPost
				} : null,
				onClose: () => setSharingPost(null),
				onShared: (info) => {
					if (typeof info?.sharesCount === "number") setPost((curr) => curr ? {
						...curr,
						sharesCount: info.sharesCount
					} : curr);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportContentModal, {
				target: reportTarget,
				onClose: () => setReportTarget(null),
				onSubmitted: (msg) => showToast(msg)
			})
		] }), toastMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			role: "status",
			className: `fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-white text-xs font-semibold shadow-xl flex items-center gap-2 border ${isDarkArena ? "bg-[#172133] border-white/15" : "bg-slate-900 border-transparent"}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toastMsg })]
		})]
	});
}
export { PostDetailPage };
