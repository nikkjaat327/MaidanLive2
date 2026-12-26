import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, hr as Flame, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { Ct as engagementService } from "./index-qbwMYAnc.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
// src/components/streaming/MatchPredictionCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function MatchPredictionCard({ stream, initialPoll, compact = false }) {
	const { customerUser } = useAuth();
	const { isDarkArena } = useCustomerTheme();
	const [poll, setPoll] = (0, import_react.useState)(() => initialPoll ?? stream.predictionPoll ?? null);
	const [votingOptionId, setVotingOptionId] = (0, import_react.useState)(null);
	const [authRequiredPrompt, setAuthRequiredPrompt] = (0, import_react.useState)(false);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (initialPoll !== void 0) setPoll(initialPoll);
		else if (stream.predictionPoll !== void 0) setPoll(stream.predictionPoll ?? null);
	}, [initialPoll, stream.predictionPoll]);
	(0, import_react.useEffect)(() => {
		const socket = getSocketClient();
		const handlePollUpdated = (payload) => {
			if (!payload?.poll) return;
			if (!(payload.streamId === stream.id || payload.poll.liveStreamId === stream.id) || !payload.poll.isPredictionPoll) return;
			setPoll((prev) => ({
				...payload.poll,
				userVotedOptionId: payload.poll.userVotedOptionId ?? prev?.userVotedOptionId ?? null
			}));
		};
		socket.on("poll:updated", handlePollUpdated);
		return () => {
			socket.off("poll:updated", handlePollUpdated);
		};
	}, [stream.id]);
	const options = (0, import_react.useMemo)(() => {
		if (poll?.options && poll.options.length >= 2) return poll.options.slice(0, 2);
		return [{
			id: "opt_team_a",
			label: stream.teamAName || "Team A",
			votes: 0
		}, {
			id: "opt_team_b",
			label: stream.teamBName || "Team B",
			votes: 0
		}];
	}, [
		poll,
		stream.teamAName,
		stream.teamBName
	]);
	if (!stream.teamAName && !stream.teamBName) return null;
	const totalVotes = poll?.totalVotes ?? options.reduce((acc, opt) => acc + (opt.votes || 0), 0);
	const userVotedId = poll?.userVotedOptionId || null;
	const isClosed = poll?.status === "CLOSED" || stream.status === "ENDED";
	const showResults = Boolean(userVotedId || isClosed || totalVotes > 0);
	async function handleVote(idx, optionId) {
		if (isClosed || userVotedId || votingOptionId) return;
		if (!customerUser) {
			setAuthRequiredPrompt(true);
			setErrorMsg(null);
			return;
		}
		try {
			setVotingOptionId(optionId);
			setErrorMsg(null);
			setAuthRequiredPrompt(false);
			const side = idx === 0 ? "A" : "B";
			const updated = await engagementService.votePredictionPoll(stream.id, { ...poll?.id ? { optionId } : { side } });
			setPoll(updated);
		} catch (err) {
			const status = err?.response?.status;
			if (status === 401) setAuthRequiredPrompt(true);
			else if (status === 409) try {
				const fresh = await engagementService.getPredictionPoll(stream.id);
				if (fresh) setPoll(fresh);
			} catch {}
			else setErrorMsg(extractApiError(err, "Unable to record prediction right now."));
		} finally {
			setVotingOptionId(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: compact ? `border-t px-3.5 sm:px-4 py-2.5 sm:py-3 space-y-2 ${isDarkArena ? "border-white/10 bg-[#0D1420]" : "border-slate-100 bg-slate-50/70"}` : `border rounded-xl p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
		onClick: (e) => e.stopPropagation(),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: `inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-[#FF8A33]" : "text-[#C2410C]"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Who Will Win?" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: `text-[11px] font-mono tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
					children: [
						totalVotes,
						" vote",
						totalVotes === 1 ? "" : "s",
						isClosed ? " · Closed" : ""
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-2",
				children: options.map((opt, idx) => {
					const pct = totalVotes > 0 ? Math.round((opt.votes || 0) / totalVotes * 100) : 0;
					const isPicked = userVotedId === opt.id;
					const isVoting = votingOptionId === opt.id;
					const disabled = Boolean(userVotedId || isClosed || votingOptionId);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled,
						onClick: (e) => {
							e.preventDefault();
							e.stopPropagation();
							handleVote(idx, opt.id);
						},
						"aria-pressed": isPicked,
						className: `relative overflow-hidden min-h-[40px] px-2.5 py-2 rounded-lg border text-left transition-colors ${isPicked ? isDarkArena ? "border-[#FF6B00] bg-[#FF6B00]/15 text-white" : "border-[#EA580C] bg-orange-50 text-slate-900" : disabled ? isDarkArena ? "border-white/10 bg-white/5 text-slate-200" : "border-slate-200 bg-white text-slate-700" : isDarkArena ? "border-white/15 bg-white/5 hover:border-[#FF6B00] hover:bg-[#FF6B00]/10 text-white cursor-pointer" : "border-slate-200 bg-white hover:border-[#EA580C] hover:bg-orange-50/40 text-slate-900 cursor-pointer"}`,
						children: [showResults && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `absolute inset-y-0 left-0 transition-all duration-300 ${isPicked ? isDarkArena ? "bg-[#FF6B00]/25" : "bg-orange-200/60" : isDarkArena ? "bg-white/10" : "bg-slate-200/55"}`,
							style: { width: `${pct}%` }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative z-10 flex items-center justify-between gap-1.5 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-semibold truncate inline-flex items-center gap-1 min-w-0",
								children: [
									isVoting && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin text-[#FF6B00] shrink-0" }),
									isPicked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: opt.label
									})
								]
							}), showResults && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `font-mono text-[11px] font-bold tabular-nums shrink-0 ${isDarkArena ? "text-slate-100" : "text-slate-700"}`,
								children: [pct, "%"]
							})]
						})]
					}, opt.id);
				})
			}),
			authRequiredPrompt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `flex items-center justify-between gap-2 text-[11px] pt-0.5 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign in to lock in your prediction" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: `/login?next=${encodeURIComponent(`/live/${stream.id}`)}`,
					onClick: (e) => e.stopPropagation(),
					className: "font-bold text-[#FF6B00] hover:underline shrink-0",
					children: "Sign In →"
				})]
			}),
			errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: `text-[11px] ${isDarkArena ? "text-red-300" : "text-red-600"}`,
				children: errorMsg
			})
		]
	});
}
export { MatchPredictionCard as t };
