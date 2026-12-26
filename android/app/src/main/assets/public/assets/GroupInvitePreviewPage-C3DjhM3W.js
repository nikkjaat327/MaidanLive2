import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, Ir as Copy, Wr as Clock, h as Users, li as Check, ot as ShieldCheck, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/pages/customer/GroupInvitePreviewPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function GroupInvitePreviewPage() {
	const { token = "" } = useParams();
	const navigate = useNavigate();
	const { customerUser, customerLoading } = useAuth();
	const { t } = useLanguage();
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [joining, setJoining] = (0, import_react.useState)(false);
	const [pendingApproval, setPendingApproval] = (0, import_react.useState)(false);
	const [copied, setCopied] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (customerLoading || !token) return;
		let cancelled = false;
		setLoading(true);
		setError(null);
		communityService.previewGroupInviteLink(token, Boolean(customerUser)).then((group) => {
			if (cancelled) return;
			setPreview(group);
			setPendingApproval(Boolean(group.isPendingApproval));
		}).catch((err) => {
			if (!cancelled) setError(extractApiError(err, "This group invite link is invalid or has expired."));
		}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		return () => {
			cancelled = true;
		};
	}, [
		token,
		customerUser?.id,
		customerLoading
	]);
	async function handleJoin() {
		if (!token || joining) return;
		setJoining(true);
		setError(null);
		try {
			const res = await communityService.joinGroupViaLink(token);
			if (res.status === "JOINED" && res.conversation) {
				navigate(`/messages/${encodeURIComponent(res.conversation.id)}`, { replace: true });
				return;
			}
			if (res.status === "PENDING_APPROVAL") setPendingApproval(true);
		} catch (err) {
			setError(extractApiError(err, "Could not join this group."));
		} finally {
			setJoining(false);
		}
	}
	async function handleCopyLink() {
		try {
			await navigator.clipboard?.writeText(window.location.href);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2e3);
		} catch {}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-lg mx-auto px-4 py-8 space-y-4",
		children: loading || customerLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "bg-white border border-slate-200 rounded-2xl p-10 flex justify-center",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-[#EA580C]" })
		}) : !preview ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-2xl p-7 text-center space-y-3 shadow-xs",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-6 h-6" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display font-bold text-base text-slate-900",
					children: t("invite.groupUnavailable", "Group Invite Unavailable")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: error || "This invite link may have been reset by a group admin."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/messages",
					className: "inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold",
					children: t("invite.goToInbox", "Go to Inbox")
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center text-center space-y-3",
					children: [
						preview.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
							src: preview.avatarUrl,
							name: preview.name,
							alt: preview.name,
							variant: "team",
							maxWidth: 192,
							showSkeleton: false,
							className: "w-20 h-20 rounded-full border-2 border-orange-200 shadow-sm font-display font-extrabold text-2xl",
							fallbackClassName: "bg-slate-900 text-white"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-20 h-20 rounded-full bg-slate-900 text-white font-display font-extrabold text-2xl flex items-center justify-center overflow-hidden border-2 border-orange-200 shadow-sm",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-8 h-8 text-orange-300" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#EA580C] text-[10px] font-bold uppercase tracking-wider",
									children: "MaidanLive Group Invite"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "font-display font-extrabold text-xl text-slate-900",
									children: preview.name
								}),
								preview.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600 max-w-sm mx-auto leading-relaxed",
									children: preview.description
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									preview.memberCount,
									" ",
									preview.memberCount === 1 ? "member" : "members"
								] })]
							}), preview.requireAdminApproval && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Admin Approval Required" })]
							})]
						})
					]
				}),
				preview.membersPreview.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-slate-100 flex items-center justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex -space-x-2",
						children: preview.membersPreview.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							title: m.name,
							className: "w-8 h-8 rounded-full border-2 border-white overflow-hidden shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
								src: m.avatarUrl,
								name: m.name,
								alt: m.name,
								variant: "avatar",
								maxWidth: 96,
								showSkeleton: false,
								className: "w-full h-full rounded-full text-[10px] font-bold",
								fallbackClassName: "bg-slate-900 text-white"
							})
						}, m.id))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] text-slate-500 truncate max-w-[220px]",
						children: [preview.membersPreview.map((m) => m.name.split(" ")[0]).join(", "), preview.memberCount > preview.membersPreview.length ? ` +${preview.memberCount - preview.membersPreview.length} more` : ""]
					})]
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium",
					children: error
				}),
				!customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: `/login?next=${encodeURIComponent(`/messages/group-invite/${token}`)}`,
					className: "w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold flex items-center justify-center",
					children: "Sign In to Join Group"
				}) : preview.isMember ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: joining,
					onClick: handleJoin,
					className: "w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2",
					children: [joining ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Group Chat" })]
				}) : pendingApproval ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-bold text-amber-900 inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Join Request Sent" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-amber-800",
						children: "Waiting for a group admin to approve your request. You will be notified as soon as you are added."
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: joining,
					onClick: handleJoin,
					className: "w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60",
					children: [joining && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: preview.requireAdminApproval && !preview.isInvited ? "Request to Join Group" : "Accept & Join Group" })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pt-2 border-t border-slate-100 flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleCopyLink,
						className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900",
						children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copied ? "Invite Link Copied" : "Copy Invite Link" })]
					})
				})
			]
		})
	});
}
export { GroupInvitePreviewPage };
