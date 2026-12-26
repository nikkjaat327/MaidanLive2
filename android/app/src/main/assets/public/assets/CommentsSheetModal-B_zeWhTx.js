import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { m as require_react_dom, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, Cn as LoaderCircle, Fr as CornerDownRight, a as X, j as Trash2, mt as Send } from "./icons-vendor-BrH_wgPl.js";
import { n as useBaseQuery, r as QueryObserver } from "./useQuery-D7AyWc7o.js";
import { d as hasPreviousPage, u as hasNextPage } from "./queryKeys-soaF7rxF.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as hapticLight } from "./haptics-DdpXvzSq.js";
// node_modules/@tanstack/query-core/build/modern/infiniteQueryObserver.js
/**
* An `InfiniteQueryObserver` extends `QueryObserver` to observe and switch
* between infinite queries. It augments the base `QueryObserverResult` with
* infinite-query-specific fields and methods, such as `hasNextPage` and
* `fetchNextPage`, and is the primitive that framework adapters (e.g.
* `useInfiniteQuery`) build their hooks on top of.
* @example
* ```ts
* const observer = new InfiniteQueryObserver(queryClient, {
*   queryKey: ['projects'],
*   queryFn: ({ pageParam }) => fetchProjects(pageParam),
*   initialPageParam: 0,
*   getNextPageParam: (lastPage) => lastPage.nextCursor,
* })
*
* const unsubscribe = observer.subscribe((result) => console.log(result))
* ```
*/
var InfiniteQueryObserver = class extends QueryObserver {
	constructor(client, options) {
		super(client, options);
	}
	bindMethods() {
		super.bindMethods();
		this.fetchNextPage = this.fetchNextPage.bind(this);
		this.fetchPreviousPage = this.fetchPreviousPage.bind(this);
	}
	/**
	* Updates the observer's options. Behaves the same as
	* `QueryObserver.setOptions`, additionally marking the options as
	* belonging to an infinite query before delegating to the base
	* implementation.
	* @param options - The new infinite query observer options.
	*/
	setOptions(options) {
		options._type = "infinite";
		super.setOptions(options);
	}
	/**
	* The infinite-query counterpart of {@link QueryObserver#getOptimisticResult}, marking the
	* options as an infinite query before delegating to it. Called by framework adapters (e.g.
	* `useInfiniteQuery`) ahead of subscribing, to compute the current `InfiniteQueryObserverResult`
	* synchronously.
	* @param options - The defaulted infinite query observer options to compute the result for.
	* @returns The result for the given options.
	*/
	getOptimisticResult(options) {
		options._type = "infinite";
		return super.getOptimisticResult(options);
	}
	/**
	* Fetches the next page of the infinite query and returns a promise that
	* resolves with the resulting `InfiniteQueryObserverResult`. The page
	* param used for the fetch is determined by `getNextPageParam`, which
	* receives the current pages/page params and whose result also determines
	* `hasNextPage`.
	* @param options - Set `cancelRefetch` to `false` to ignore the call while a fetch is running,
	* and `throwOnError` to `true` to reject when the fetch fails.
	* @returns A promise that resolves with the result after the next page is fetched. With
	* `cancelRefetch: false`, a running fetch is reused instead, so the next page may not be fetched.
	* @see {@link InfiniteQueryObserver#fetchPreviousPage}
	* @example
	* ```ts
	* const { hasNextPage } = observer.getCurrentResult()
	*
	* if (hasNextPage) {
	*   await observer.fetchNextPage()
	* }
	* ```
	*/
	fetchNextPage(options) {
		return this.fetch({
			...options,
			meta: { fetchMore: { direction: "forward" } }
		});
	}
	/**
	* Fetches the previous page of the infinite query and returns a promise
	* that resolves with the resulting `InfiniteQueryObserverResult`. The page
	* param used for the fetch is determined by `getPreviousPageParam`, which
	* receives the current pages/page params and whose result also determines
	* `hasPreviousPage`.
	* @param options - Set `cancelRefetch` to `false` to ignore the call while a fetch is running,
	* and `throwOnError` to `true` to reject when the fetch fails.
	* @returns A promise that resolves with the result after the previous page is fetched. With
	* `cancelRefetch: false`, a running fetch is reused instead, so the previous page may not be fetched.
	* @see {@link InfiniteQueryObserver#fetchNextPage}
	* @example
	* ```ts
	* const { hasPreviousPage } = observer.getCurrentResult()
	*
	* if (hasPreviousPage) {
	*   await observer.fetchPreviousPage()
	* }
	* ```
	*/
	fetchPreviousPage(options) {
		return this.fetch({
			...options,
			meta: { fetchMore: { direction: "backward" } }
		});
	}
	createResult(query, options) {
		const { state } = query;
		const parentResult = super.createResult(query, options);
		const { isFetching, isRefetching, isError, isRefetchError } = parentResult;
		const fetchDirection = state.fetchMeta?.fetchMore?.direction;
		const isFetchNextPageError = isError && fetchDirection === "forward";
		const isFetchingNextPage = isFetching && fetchDirection === "forward";
		const isFetchPreviousPageError = isError && fetchDirection === "backward";
		const isFetchingPreviousPage = isFetching && fetchDirection === "backward";
		return {
			...parentResult,
			fetchNextPage: this.fetchNextPage,
			fetchPreviousPage: this.fetchPreviousPage,
			hasNextPage: hasNextPage(options, state.data),
			hasPreviousPage: hasPreviousPage(options, state.data),
			isFetchNextPageError,
			isFetchingNextPage,
			isFetchPreviousPageError,
			isFetchingPreviousPage,
			isRefetchError: isRefetchError && !isFetchNextPageError && !isFetchPreviousPageError,
			isRefetching: isRefetching && !isFetchingNextPage && !isFetchingPreviousPage
		};
	}
};
// node_modules/@tanstack/react-query/build/modern/useInfiniteQuery.js
function useInfiniteQuery(options, queryClient) {
	return useBaseQuery(options, InfiniteQueryObserver, queryClient);
}
// src/components/community/CommentsSheetModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_react_dom = /* @__PURE__ */ __toESM(require_react_dom(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatTimeAgo(iso) {
	const diffMs = Date.now() - new Date(iso).getTime();
	const min = Math.floor(diffMs / 6e4);
	if (min < 1) return "Just now";
	if (min < 60) return `${min}m`;
	const hrs = Math.floor(min / 60);
	if (hrs < 24) return `${hrs}h`;
	return `${Math.floor(hrs / 24)}d`;
}
function CommentsSheetModal({ open, postId, postAuthorId, onClose, onCommentsCountChange }) {
	const { customerUser } = useAuth();
	const [comments, setComments] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [text, setText] = (0, import_react.useState)("");
	const [replyTo, setReplyTo] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [dragY, setDragY] = (0, import_react.useState)(0);
	const [draggingSheet, setDraggingSheet] = (0, import_react.useState)(false);
	const sheetDragRef = (0, import_react.useRef)({
		active: false,
		pointerId: null,
		startY: 0,
		startTime: 0,
		lastDy: 0
	});
	(0, import_react.useEffect)(() => {
		if (!open) {
			setDragY(0);
			setDraggingSheet(false);
			sheetDragRef.current.active = false;
		}
	}, [open]);
	(0, import_react.useEffect)(() => {
		if (!open || !postId) return;
		let cancelled = false;
		setLoading(true);
		setError(null);
		communityService.listComments(postId).then((list) => {
			if (!cancelled) setComments(list);
		}).catch((err) => {
			if (!cancelled) setError(extractApiError(err, "Unable to load comments."));
		}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		return () => {
			cancelled = true;
		};
	}, [open, postId]);
	if (!open) return null;
	async function handleSubmit(e) {
		e.preventDefault();
		if (!customerUser || !text.trim()) return;
		const trimmed = text.trim();
		const replySnapshot = replyTo;
		const tempId = `tmp_comment_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
		const prevCount = comments.length;
		const optimisticComment = {
			id: tempId,
			postId,
			userId: customerUser.id,
			author: {
				id: customerUser.id,
				name: customerUser.name,
				username: customerUser.username || "",
				avatarUrl: customerUser.avatarUrl || ""
			},
			parentCommentId: replySnapshot?.id || null,
			text: trimmed,
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		setError(null);
		setText("");
		setReplyTo(null);
		hapticLight();
		setComments((prev) => [...prev, optimisticComment]);
		onCommentsCountChange?.(prevCount + 1);
		try {
			const res = await communityService.addComment(postId, {
				text: trimmed,
				parentCommentId: replySnapshot?.id || null
			});
			setComments((prev) => prev.some((c) => c.id === res.comment.id) ? prev.filter((c) => c.id !== tempId) : prev.map((c) => c.id === tempId ? res.comment : c));
			onCommentsCountChange?.(res.commentsCount);
		} catch (err) {
			setComments((prev) => prev.filter((c) => c.id !== tempId));
			onCommentsCountChange?.(prevCount);
			setText(trimmed);
			setReplyTo(replySnapshot);
			setError(extractApiError(err, "Failed to post comment."));
		}
	}
	async function handleDelete(commentId) {
		try {
			const res = await communityService.deleteComment(postId, commentId);
			setComments((prev) => prev.filter((c) => c.id !== commentId));
			onCommentsCountChange?.(res.commentsCount);
		} catch (err) {
			setError(extractApiError(err, "Unable to delete comment."));
		}
	}
	const rootComments = comments.filter((c) => !c.parentCommentId);
	const repliesByParent = /* @__PURE__ */ new Map();
	for (const c of comments) if (c.parentCommentId) {
		const arr = repliesByParent.get(c.parentCommentId) || [];
		arr.push(c);
		repliesByParent.set(c.parentCommentId, arr);
	}
	const renderComment = (c, isReply = false) => {
		const canDelete = customerUser && (customerUser.id === c.userId || customerUser.id === postAuthorId || [
			"SUPER_ADMIN",
			"ADMIN",
			"MODERATOR"
		].includes(customerUser.role));
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: isReply ? "ml-9 mt-2.5 pl-3 border-l-2 border-slate-100" : "",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
					src: c.author?.avatarUrl,
					name: c.author?.name || "U",
					alt: c.author?.name || "Member",
					variant: "avatar",
					maxWidth: 96,
					showSkeleton: false,
					className: "w-8 h-8 rounded-full shrink-0 text-xs font-bold",
					fallbackClassName: "bg-slate-200 text-slate-600"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 flex-wrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: c.author?.username ? `/u/${c.author.username}` : `/users/${c.userId}`,
								onClick: onClose,
								className: "text-xs font-bold text-slate-900 hover:underline",
								children: c.author?.username ? `@${c.author.username}` : c.author?.name || "Member"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-slate-400",
								children: formatTimeAgo(c.createdAt)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-800 mt-0.5 break-words",
							children: c.text
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 mt-1",
							children: [customerUser && !isReply && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									const handle = c.author?.username ? `@${c.author.username}` : c.author?.name || "member";
									setReplyTo({
										id: c.id,
										label: handle
									});
									if (c.author?.username && !text.startsWith(`@${c.author.username}`)) setText(`@${c.author.username} `);
								},
								className: "text-[11px] font-semibold text-slate-500 hover:text-slate-800",
								children: "Reply"
							}), canDelete && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => handleDelete(c.id),
								className: "inline-flex items-center gap-1 text-[11px] font-medium text-red-500 hover:text-red-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
							})]
						})
					]
				})]
			}), (repliesByParent.get(c.id) || []).map((r) => renderComment(r, true))]
		}, c.id);
	};
	function handleHeaderPointerDown(e) {
		if (e.pointerType === "mouse" && e.button !== 0) return;
		if (e.target?.closest("button")) return;
		sheetDragRef.current = {
			active: true,
			pointerId: e.pointerId,
			startY: e.clientY,
			startTime: performance.now(),
			lastDy: 0
		};
		setDraggingSheet(true);
		try {
			e.currentTarget.setPointerCapture(e.pointerId);
		} catch {}
	}
	function handleHeaderPointerMove(e) {
		const st = sheetDragRef.current;
		if (!st.active || st.pointerId !== e.pointerId) return;
		const dy = Math.max(0, e.clientY - st.startY);
		st.lastDy = dy;
		setDragY(dy);
	}
	function handleHeaderPointerEnd(e, cancelled = false) {
		const st = sheetDragRef.current;
		if (!st.active || st.pointerId !== e.pointerId) return;
		st.active = false;
		st.pointerId = null;
		setDraggingSheet(false);
		try {
			if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
		} catch {}
		const elapsed = Math.max(16, performance.now() - st.startTime);
		const velocity = st.lastDy / elapsed;
		setDragY(0);
		if (!cancelled && (st.lastDy >= 90 || st.lastDy >= 36 && velocity >= .48)) onClose();
	}
	if (typeof document === "undefined") return null;
	return (0, import_react_dom.createPortal)(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		onClick: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		className: "fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : void 0,
				transition: draggingSheet ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)"
			},
			className: "w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] will-change-transform",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					onPointerDown: handleHeaderPointerDown,
					onPointerMove: handleHeaderPointerMove,
					onPointerUp: (e) => handleHeaderPointerEnd(e, false),
					onPointerCancel: (e) => handleHeaderPointerEnd(e, true),
					style: { touchAction: "none" },
					className: "border-b border-slate-200 select-none cursor-grab active:cursor-grabbing",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "sm:hidden flex justify-center pt-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-10 h-1 rounded-full bg-slate-300",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
							className: "font-display font-bold text-slate-900 text-base",
							children: [
								"Comments (",
								comments.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							"aria-label": "Close comments",
							className: "min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-4 space-y-4",
					children: [error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2",
						children: error
					}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-center py-8",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-[#EA580C]" })
					}) : comments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-500 text-center py-8",
						children: "No comments yet. Start the conversation!"
					}) : rootComments.map((c) => renderComment(c, false))]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 border-t border-slate-200 bg-slate-50 rounded-b-2xl safe-pb",
					children: [replyTo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-xs text-slate-600 mb-2 px-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CornerDownRight, { className: "w-3.5 h-3.5 text-[#EA580C]" }),
								"Replying to ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: replyTo.label })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setReplyTo(null),
							className: "text-slate-400 hover:text-slate-700 font-semibold",
							children: "Cancel"
						})]
					}), customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: text,
							onChange: (e) => setText(e.target.value),
							maxLength: 800,
							placeholder: "Write a comment or tag @username...",
							className: "flex-1 min-h-[42px] px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: !text.trim(),
							"aria-label": "Send comment",
							className: "min-h-[42px] min-w-[44px] px-3.5 rounded-xl bg-[#EA580C] text-white font-semibold text-sm inline-flex items-center justify-center hover:bg-orange-700 active:scale-95 transition disabled:opacity-50",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" })
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-center py-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login",
							onClick: onClose,
							className: "text-sm font-semibold text-[#EA580C] hover:underline",
							children: "Sign in to add a comment"
						})
					})]
				})
			]
		})
	}), document.body);
}
export { useInfiniteQuery as n, CommentsSheetModal as t };
