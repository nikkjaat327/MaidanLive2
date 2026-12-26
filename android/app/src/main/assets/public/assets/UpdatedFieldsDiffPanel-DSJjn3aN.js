import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, J as Sparkles, ai as ChevronUp, ci as ChevronDown, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/common/UpdatedFieldsDiffPanel.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ACCENT_STYLES = {
	sky: {
		wrapper: "bg-sky-50/80 border-sky-200",
		header: "text-sky-950",
		badge: "bg-sky-600 text-white",
		icon: "text-sky-700"
	},
	amber: {
		wrapper: "bg-amber-50/80 border-amber-200",
		header: "text-amber-950",
		badge: "bg-amber-600 text-white",
		icon: "text-amber-700"
	},
	orange: {
		wrapper: "bg-orange-50/80 border-orange-200",
		header: "text-orange-950",
		badge: "bg-[#EA580C] text-white",
		icon: "text-[#EA580C]"
	}
};
function UpdatedFieldsDiffPanel({ diffs, title = "Updated Fields to Verify", subtitle, updatedAt, accent = "sky", maxVisibleDefault = 12 }) {
	const [expanded, setExpanded] = (0, import_react.useState)(false);
	const list = Array.isArray(diffs) ? diffs.filter((d) => d && (d.label || d.field)) : [];
	if (list.length === 0) return null;
	const tone = ACCENT_STYLES[accent];
	const visible = expanded ? list : list.slice(0, maxVisibleDefault);
	const hiddenCount = list.length - visible.length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `border rounded-2xl p-3.5 sm:p-4 space-y-3 ${tone.wrapper}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-0.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex flex-wrap items-center gap-2 text-sm font-bold ${tone.header}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: `w-4 h-4 shrink-0 ${tone.icon}` }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: title }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${tone.badge}`,
								children: [
									list.length,
									" ",
									list.length === 1 ? "Field" : "Fields",
									" Updated"
								]
							})
						]
					}), subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-600",
						children: subtitle
					})]
				}), updatedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[11px] text-slate-500 tabular-nums shrink-0",
					children: ["Updated ", new Date(updatedAt).toLocaleString()]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2.5",
				children: visible.map((diff, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-white border border-slate-200/90 rounded-xl p-3 space-y-2 shadow-2xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-1.5 min-w-0",
							children: [diff.category && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wide",
								children: diff.category
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs sm:text-sm font-bold text-slate-900 break-words",
								children: diff.label || diff.field
							})]
						}), diff.updatedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] text-slate-400 tabular-nums",
							children: new Date(diff.updatedAt).toLocaleDateString()
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch sm:items-center gap-2 text-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-rose-50/70 border border-rose-200/80 rounded-lg px-2.5 py-2 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] font-bold uppercase tracking-wide text-rose-700 mb-0.5",
									children: "Previous"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-slate-700 break-words whitespace-pre-wrap line-through decoration-rose-400/70",
									children: diff.before || "—"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden sm:flex items-center justify-center text-slate-400",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-emerald-50/80 border border-emerald-200 rounded-lg px-2.5 py-2 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] font-bold uppercase tracking-wide text-emerald-700 mb-0.5",
									children: "Updated To"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-semibold text-emerald-950 break-words whitespace-pre-wrap",
									children: diff.after || "—"
								})]
							})
						]
					})]
				}, `${diff.field}-${idx}`))
			}),
			list.length > maxVisibleDefault && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => setExpanded((v) => !v),
				className: "w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50",
				children: expanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Show Fewer Updated Fields" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Show ",
					hiddenCount,
					" More Updated Field",
					hiddenCount === 1 ? "" : "s"
				] })] })
			})
		]
	});
}
export { UpdatedFieldsDiffPanel as t };
