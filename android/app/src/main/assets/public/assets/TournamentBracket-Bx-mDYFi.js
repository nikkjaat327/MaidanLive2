import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { D as Trophy, Dt as Radio, hi as Calendar } from "./icons-vendor-BrH_wgPl.js";
// src/components/tournaments/TournamentBracket.tsx
var import_jsx_runtime = require_jsx_runtime();
function TournamentBracket({ fixtures, highlightTeamName }) {
	if (fixtures.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-8 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500",
		children: "No bracket fixtures have been scheduled for this tournament yet."
	});
	const normalizedHighlight = (highlightTeamName || "").trim().toLowerCase();
	const roundMap = /* @__PURE__ */ new Map();
	for (const fx of fixtures) {
		const existing = roundMap.get(fx.roundNumber);
		if (existing) existing.items.push(fx);
		else roundMap.set(fx.roundNumber, {
			roundName: fx.roundName || `Round ${fx.roundNumber}`,
			items: [fx]
		});
	}
	const rounds = Array.from(roundMap.entries()).sort((a, b) => a[0] - b[0]).map(([roundNumber, val]) => ({
		roundNumber,
		roundName: val.roundName,
		items: val.items.sort((a, b) => a.matchNumber - b.matchNumber)
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 overflow-x-auto",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-start gap-6 min-w-max",
			children: rounds.map((round) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-72 shrink-0 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-3 py-2 rounded-lg bg-slate-900 text-white flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-bold uppercase tracking-wider",
						children: round.roundName
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono text-[11px] text-slate-300 tabular-nums",
						children: [
							round.items.length,
							" match",
							round.items.length === 1 ? "" : "es"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: round.items.map((fx) => {
						const streamObj = typeof fx.liveStreamId === "object" && fx.liveStreamId ? fx.liveStreamId : null;
						const streamId = streamObj ? streamObj.id || streamObj._id : fx.liveStreamId;
						const winnerA = fx.resultConfirmed && fx.winnerTeamId && fx.winnerTeamId === fx.teamAId;
						const winnerB = fx.resultConfirmed && fx.winnerTeamId && fx.winnerTeamId === fx.teamBId;
						const matchesA = Boolean(normalizedHighlight) && (fx.teamAName || "").trim().toLowerCase() === normalizedHighlight;
						const matchesB = Boolean(normalizedHighlight) && (fx.teamBName || "").trim().toLowerCase() === normalizedHighlight;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-xl border p-3 space-y-2 transition-colors ${matchesA || matchesB ? "border-[#EA580C] bg-orange-50/40 ring-1 ring-[#EA580C]/25" : fx.status === "LIVE" ? "border-red-300 bg-red-50/40" : fx.isBye ? "border-dashed border-slate-300 bg-slate-50/70" : "border-slate-200 bg-white"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2 text-[11px] text-slate-500",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-semibold",
										children: [
											"Match #",
											fx.matchNumber,
											fx.groupName ? ` · ${fx.groupName}` : ""
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-1.5 py-0.5 rounded font-semibold uppercase ${fx.status === "LIVE" ? "bg-red-600 text-white" : fx.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" : fx.status === "BYE" ? "bg-slate-200 text-slate-700" : "bg-slate-100 text-slate-700"}`,
										children: fx.status
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs border ${matchesA ? "bg-orange-100/70 border-[#EA580C]/50 font-bold text-slate-900" : winnerA ? "bg-emerald-50 border-emerald-300 font-bold text-emerald-950" : "bg-slate-50 border-slate-100 text-slate-800 font-medium"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: fx.teamAName || "TBD"
										}), winnerA && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-amber-500 shrink-0" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs border ${matchesB ? "bg-orange-100/70 border-[#EA580C]/50 font-bold text-slate-900" : winnerB ? "bg-emerald-50 border-emerald-300 font-bold text-emerald-950" : "bg-slate-50 border-slate-100 text-slate-800 font-medium"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: fx.teamBName || (fx.isBye ? "BYE" : "TBD")
										}), winnerB && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-amber-500 shrink-0" })]
									})]
								}),
								fx.resultSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-semibold text-emerald-800",
									children: fx.resultSummary
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px] text-slate-500",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 truncate",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3 h-3 shrink-0" }), fx.scheduledAt ? new Date(fx.scheduledAt).toLocaleDateString() : fx.location || "TBD"]
									}), streamId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/live/${streamId}`,
										className: "inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-900 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Watch" })]
									})]
								})
							]
						}, fx.id);
					})
				})]
			}, round.roundNumber))
		})
	});
}
export { TournamentBracket as t };
