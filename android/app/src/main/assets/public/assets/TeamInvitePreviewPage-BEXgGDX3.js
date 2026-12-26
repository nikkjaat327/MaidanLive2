import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, O as TriangleAlert, Pi as BadgeCheck, Wr as Clock, Xr as CircleX, b as UserCheck, h as Users, ot as ShieldCheck, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, f as useSearchParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { Vt as TeamAvatar, a as buildPlayerRegistrationRedirectPath, c as isPlayerIdRequiredApiError, jt as FeedbackBanner, ot as useMyPlayerSummaryQuery, s as hasCompletedPlayerId } from "./index-DPk2Ckn0.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/pages/customer/TeamInvitePreviewPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function TeamInvitePreviewPage() {
	const { token = "" } = useParams();
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const viaQr = searchParams.get("qr") === "1";
	const { customerUser } = useAuth();
	const { t } = useLanguage();
	const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const playerIdComplete = hasCompletedPlayerId(playerSummaryQuery.data);
	const currentInvitePath = `/teams/invite/${token}${viaQr ? "?qr=1" : ""}`;
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [actionResult, setActionResult] = (0, import_react.useState)(null);
	const loadPreview = (0, import_react.useCallback)(async () => {
		if (!token) return;
		setLoading(true);
		setError(null);
		try {
			const data = await communityService.previewTeamInvite(token, Boolean(customerUser));
			setPreview(data);
		} catch (err) {
			setError(extractApiError(err, "Unable to load this team invitation."));
		} finally {
			setLoading(false);
		}
	}, [token, customerUser]);
	(0, import_react.useEffect)(() => {
		loadPreview();
	}, [loadPreview]);
	async function handleRespond(action) {
		if (!token || !customerUser) return;
		if (action === "JOIN" && !playerSummaryQuery.isPending && !playerIdComplete) {
			navigate(buildPlayerRegistrationRedirectPath(currentInvitePath, "team-join"));
			return;
		}
		try {
			setSubmitting(true);
			setError(null);
			const res = await communityService.respondToTeamInvite(token, action, viaQr);
			setActionResult({
				status: res.status,
				teamId: res.teamId
			});
			await loadPreview();
		} catch (err) {
			if (isPlayerIdRequiredApiError(err)) {
				navigate(buildPlayerRegistrationRedirectPath(currentInvitePath, "team-join"));
				return;
			}
			setError(extractApiError(err, "Unable to process your response."));
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
			type: "error",
			message: error,
			onDismiss: () => setError(null)
		}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-2xl p-6 space-y-4 animate-pulse",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 bg-slate-200 rounded-xl w-3/4" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-24 bg-slate-200 rounded-xl" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-11 bg-slate-200 rounded-xl" })
			]
		}) : !preview ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-10 h-10 text-amber-500 mx-auto" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-xl font-bold text-slate-900",
					children: t("invite.teamUnavailable", "Team Invite Unavailable")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-600",
					children: error || "This team invite link is invalid, revoked, or has expired."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/teams",
					className: "inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold",
					children: t("invite.browseTeams", "Browse Teams")
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-slate-900 text-white px-6 py-6 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
						name: preview.team.name,
						logoUrl: preview.team.logoUrl,
						size: "lg"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1 space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 text-xs text-slate-300",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-amber-400",
										children: preview.team.sportType
									}),
									preview.team.shortName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono",
										children: ["· ", preview.team.shortName]
									}),
									preview.team.city && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["· ", preview.team.city] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-2xl font-bold text-white leading-tight",
								children: preview.team.name
							}),
							preview.team.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-emerald-300 font-medium",
								children: preview.team.tournamentName
							})
						]
					})]
				}), preview.invitedBy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-xs text-slate-300 pt-2 border-t border-white/10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-4 h-4 text-emerald-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Invited by",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-white",
							children: preview.invitedBy.name
						}),
						preview.invitedBy.username ? ` (@${preview.invitedBy.username})` : ""
					] })]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-6 space-y-6",
				children: [
					preview.team.bio && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-600 leading-relaxed",
						children: preview.team.bio
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-slate-50 border border-slate-200 rounded-xl p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-500",
									children: "Squad Members"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-lg font-bold text-slate-900 mt-0.5",
									children: preview.members.length
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-slate-50 border border-slate-200 rounded-xl p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-500",
									children: "Captain"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900 mt-0.5 truncate",
									children: preview.team.captainName || preview.invitedBy?.name || "Assigned"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-slate-50 border border-slate-200 rounded-xl p-3 col-span-2 sm:col-span-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-500",
									children: "Join Mode"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-semibold text-slate-900 mt-0.5 flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: preview.invite.inviteType === "DIRECT_USER" || !preview.invite.requiresCaptainApproval ? "Direct Join" : "Captain Approval" })]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-sm font-bold text-slate-900 flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Current Squad (",
									preview.members.length,
									")"
								] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/teams/${preview.team.id}`,
								className: "text-xs font-semibold text-[#EA580C] hover:underline",
								children: "Open Full Team Page"
							})]
						}), preview.members.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3",
							children: "No squad players added yet."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
							children: preview.members.slice(0, 8).map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: m.name,
									logoUrl: m.avatarUrl,
									size: "sm"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-slate-900 truncate",
											children: m.name
										}), m.isVerifiedPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500 truncate",
										children: [m.roleInTeam, m.username ? ` · @${m.username}` : ""]
									})]
								})]
							}, m.userId))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-4 border-t border-slate-200 space-y-3",
						children: actionResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-emerald-900 font-semibold text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-5 h-5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: actionResult.status === "JOINED" || actionResult.status === "ALREADY_MEMBER" ? `You are now part of ${preview.team.name}!` : actionResult.status === "REQUESTED" ? `Join request sent to ${preview.team.name}'s captain.` : `You declined the invitation to ${preview.team.name}.` })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/teams/${preview.team.id}`,
									className: "inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold",
									children: "View Team Squad"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/teams?tab=my-teams",
									className: "inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold",
									children: "Go to My Teams"
								})]
							})]
						}) : preview.viewerMembership?.status === "APPROVED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-sm font-semibold text-emerald-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-5 h-5 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"You are already an approved ",
									preview.viewerMembership.roleInTeam,
									" in this team."
								] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/teams/${preview.team.id}`,
								className: "inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-emerald-700 text-white text-xs font-semibold shrink-0",
								children: "Open Team"
							})]
						}) : preview.viewerMembership?.status === "PENDING_REQUEST" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-sm text-amber-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-5 h-5 text-amber-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Your request to join ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: preview.team.name }),
								" is awaiting captain approval."
							] })]
						}) : !preview.isValid ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-sm text-red-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-5 h-5 text-red-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: preview.invalidReason || "This team invitation is no longer active." })]
						}) : preview.isWrongUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900",
							children: "This direct team invitation was sent to another player account. Sign in with the invited account to accept or decline it."
						}) : !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700",
								children: [
									"Sign in to accept this invitation and join ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: preview.team.name }),
									"."
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/login?redirect=${encodeURIComponent(currentInvitePath)}`,
								className: "inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold",
								children: "Sign In to Join Team"
							})]
						}) : !playerSummaryQuery.isPending && !playerIdComplete ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 rounded-xl bg-orange-50 border border-orange-200 text-xs sm:text-sm text-orange-950",
								children: [
									"Complete your Verified Player ID before joining ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: preview.team.name }),
									"."
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: buildPlayerRegistrationRedirectPath(currentInvitePath, "team-join"),
									className: "inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold",
									children: "Complete Player ID to Join"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: submitting,
									onClick: () => handleRespond("DECLINE"),
									className: "min-h-[44px] px-5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60",
									children: submitting ? "Processing..." : "Decline Invite"
								})]
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: submitting,
								onClick: () => handleRespond("JOIN"),
								className: "min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold disabled:opacity-60",
								children: submitting ? "Joining..." : preview.invite.inviteType === "LINK_OR_QR" && preview.invite.requiresCaptainApproval ? "Request to Join Team" : "Accept & Join Team"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: submitting,
								onClick: () => handleRespond("DECLINE"),
								className: "min-h-[44px] px-5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60",
								children: submitting ? "Processing..." : "Decline Invite"
							})]
						})
					})
				]
			})]
		})]
	});
}
export { TeamInvitePreviewPage };
