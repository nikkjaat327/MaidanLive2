import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cr as ExternalLink, J as Sparkles } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { A as EmptyState, Ct as engagementService, P as TableSkeleton, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as MatchHighlightsManager } from "./MatchHighlightsManager-Dw-JfUWA.js";
import { a as setStickyMatchId, i as resolveStickyOrPreferredMatch, o as subscribeStickyMatchId, r as getStickyMatchId } from "./activeMatchSelection-C0xs_aRD.js";
// src/pages/admin/AdminHighlightsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminHighlightsPage() {
	const [streams, setStreams] = (0, import_react.useState)([]);
	const [selectedId, setSelectedId] = (0, import_react.useState)(() => getStickyMatchId());
	const [highlights, setHighlights] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const loadStreams = (0, import_react.useCallback)(async () => {
		try {
			setError(null);
			const list = await liveStreamService.listStreams();
			setStreams(list);
			if (list.length > 0) setSelectedId((prev) => {
				const resolved = resolveStickyOrPreferredMatch(prev && list.some((s) => s.id === prev) ? prev : void 0, list);
				if (resolved) setStickyMatchId(resolved);
				return resolved;
			});
		} catch (err) {
			setError(extractApiError(err, "Failed to load streams."));
		} finally {
			setLoading(false);
		}
	}, []);
	const loadHighlights = (0, import_react.useCallback)(async (streamId) => {
		if (!streamId) return;
		try {
			const list = await engagementService.listHighlights(streamId);
			setHighlights(list);
		} catch (err) {
			setError(extractApiError(err, "Failed to load highlights."));
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadStreams();
	}, [loadStreams]);
	(0, import_react.useEffect)(() => {
		return subscribeStickyMatchId((nextId) => {
			if (nextId && streams.some((s) => s.id === nextId)) setSelectedId(nextId);
		});
	}, [streams]);
	(0, import_react.useEffect)(() => {
		if (selectedId) loadHighlights(selectedId);
	}, [selectedId, loadHighlights]);
	const selectedStream = streams.find((s) => s.id === selectedId) || null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
				children: "Match Highlights Manager"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-slate-500 mt-1",
				children: "Tag timestamped key moments (Six, Wicket, Goal, Super Raid, Match Point) so viewers can jump straight to the exact video second."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-6 h-6" }),
				title: "No broadcasts available",
				description: "Start or schedule a live stream first to tag key video highlight timestamps."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 flex flex-col sm:flex-row sm:items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "text-xs font-semibold text-slate-600 whitespace-nowrap",
							children: "Select Match Broadcast:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: selectedId,
							onChange: (e) => {
								const next = e.target.value;
								setSelectedId(next);
								setStickyMatchId(next);
							},
							className: "flex-1 max-w-xl min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: s.id,
								children: [
									"[",
									s.status,
									"] ",
									s.matchTitle || `${s.teamAName} vs ${s.teamBName}` || s.youtubeVideoId
								]
							}, s.id))
						})]
					}), selectedStream && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: `/admin/scoreboard/${selectedStream.id}`,
							className: "font-semibold text-slate-700 hover:text-slate-900",
							children: "Open Score Control"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/live/${selectedStream.id}`,
							className: "inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Watch Page" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" })]
						})]
					})]
				}), selectedStream && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchHighlightsManager, {
					streamId: selectedStream.id,
					highlights,
					onRefresh: () => loadHighlights(selectedStream.id)
				})]
			})
		]
	});
}
export { AdminHighlightsPage };
