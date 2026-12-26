import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, Ti as BookmarkPlus, Wr as Clock, j as Trash2, ri as CircleCheck, un as Megaphone, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { Ct as engagementService } from "./index-DPk2Ckn0.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
// src/components/scoreboard/MatchHighlightsManager.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatTimestamp(seconds) {
	const s = Math.max(0, Math.floor(seconds || 0));
	const hrs = Math.floor(s / 3600);
	const mins = Math.floor(s % 3600 / 60);
	const rem = s % 60;
	if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
	return `${mins}:${String(rem).padStart(2, "0")}`;
}
function MatchHighlightsManager({ streamId, highlights, onRefresh }) {
	const [eventType, setEventType] = (0, import_react.useState)("Key Moment");
	const [minutes, setMinutes] = (0, import_react.useState)("0");
	const [seconds, setSeconds] = (0, import_react.useState)("0");
	const [description, setDescription] = (0, import_react.useState)("");
	const [playerName, setPlayerName] = (0, import_react.useState)("");
	const [teamSide, setTeamSide] = (0, import_react.useState)("");
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [publishingId, setPublishingId] = (0, import_react.useState)(null);
	const [publishNotice, setPublishNotice] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	async function handleSubmit(e) {
		e.preventDefault();
		const totalSeconds = Math.max(0, (Number(minutes) || 0) * 60 + (Number(seconds) || 0));
		try {
			setSaving(true);
			setError(null);
			if (editingId) await engagementService.updateHighlight(editingId, {
				eventType: eventType.trim() || "Key Moment",
				videoTimestampSeconds: totalSeconds,
				description: description.trim(),
				playerName: playerName.trim(),
				teamSide
			});
			else await engagementService.createHighlight(streamId, {
				eventType: eventType.trim() || "Key Moment",
				videoTimestampSeconds: totalSeconds,
				description: description.trim(),
				playerName: playerName.trim(),
				teamSide
			});
			setEditingId(null);
			setDescription("");
			setPlayerName("");
			onRefresh();
		} catch (err) {
			setError(extractApiError(err, "Failed to save highlight marker."));
		} finally {
			setSaving(false);
		}
	}
	function startEdit(h) {
		setEditingId(h.id);
		setEventType(h.eventType);
		setMinutes(String(Math.floor(h.videoTimestampSeconds / 60)));
		setSeconds(String(h.videoTimestampSeconds % 60));
		setDescription(h.description || "");
		setPlayerName(h.playerName || "");
		setTeamSide(h.teamSide || "");
	}
	async function handleDelete(id) {
		try {
			await engagementService.deleteHighlight(id);
			onRefresh();
		} catch (err) {
			setError(extractApiError(err, "Failed to delete highlight."));
		}
	}
	async function handlePublishToUpdates(h) {
		try {
			setPublishingId(h.id);
			setError(null);
			setPublishNotice(null);
			const res = await engagementService.publishHighlightToCommunity(h.id);
			setPublishNotice(res.alreadyPublished ? `Already published to Community Updates (${h.eventType}).` : `"${h.eventType}" highlight posted live to Community Updates.`);
			onRefresh();
		} catch (err) {
			setError(extractApiError(err, "Failed to post highlight to Community Updates."));
		} finally {
			setPublishingId(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-white border border-slate-200 rounded-xl p-4 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
					className: "text-sm font-semibold text-slate-900 inline-flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookmarkPlus, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Match Highlights & Key Timestamp Markers" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-xs text-slate-500 font-mono tabular-nums",
					children: [
						highlights.length,
						" marker",
						highlights.length === 1 ? "" : "s"
					]
				})]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700",
				children: error
			}),
			publishNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: publishNotice }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setPublishNotice(null),
					className: "text-emerald-700 font-semibold hover:underline",
					children: "Dismiss"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-[11px] text-slate-500 mb-1",
							children: "Highlight Type"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: eventType,
							onChange: (e) => setEventType(e.target.value),
							placeholder: "e.g. Six, Wicket, Super Raid, Goal",
							className: "w-full min-h-[38px] px-2.5 text-xs border border-slate-300 rounded-lg"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Video Time (MM:SS)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								value: minutes,
								onChange: (e) => setMinutes(e.target.value),
								className: "w-1/2 min-h-[38px] px-2 font-mono text-xs border border-slate-300 rounded-lg"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ":" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: 59,
								value: seconds,
								onChange: (e) => setSeconds(e.target.value),
								className: "w-1/2 min-h-[38px] px-2 font-mono text-xs border border-slate-300 rounded-lg"
							})
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Player (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: playerName,
						onChange: (e) => setPlayerName(e.target.value),
						placeholder: "Player name",
						className: "w-full min-h-[38px] px-2.5 text-xs border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] text-slate-500 mb-1",
						children: "Description"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: description,
						onChange: (e) => setDescription(e.target.value),
						placeholder: "Short moment note",
						className: "w-full min-h-[38px] px-2.5 text-xs border border-slate-300 rounded-lg"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: saving,
						className: "min-h-[38px] px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold",
						children: editingId ? "Update" : "Mark Moment"
					})
				]
			}),
			highlights.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-slate-100 max-h-60 overflow-y-auto border border-slate-100 rounded-lg",
				children: highlights.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex items-center gap-2 flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[11px] shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 text-emerald-400" }), formatTimestamp(h.videoTimestampSeconds)]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-slate-900",
								children: h.eventType
							}),
							h.playerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-slate-600",
								children: ["· ", h.playerName]
							}),
							h.description && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-slate-500 truncate",
								children: ["— ", h.description]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 shrink-0",
						children: [
							h.publishedPostId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: `/updates/${h.publishedPostId}`,
								className: "min-h-[28px] inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-100",
								title: "View published highlight post in Updates",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Posted ✓" })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: publishingId === h.id,
								onClick: () => void handlePublishToUpdates(h),
								className: "min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-orange-50 border border-orange-200 text-[#C2410C] hover:bg-[#EA580C] hover:text-white text-[11px] font-semibold transition-colors disabled:opacity-50 cursor-pointer",
								title: "Publish highlight card directly to Community Updates feed",
								children: [publishingId === h.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: publishingId === h.id ? "Posting..." : "Post to Updates" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => startEdit(h),
								className: "p-1.5 text-slate-500 hover:text-slate-900 rounded",
								title: "Edit highlight",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleDelete(h.id),
								className: "p-1.5 text-slate-500 hover:text-red-600 rounded",
								title: "Delete highlight",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
							})
						]
					})]
				}, h.id))
			})
		]
	});
}
export { formatTimestamp as n, MatchHighlightsManager as t };
