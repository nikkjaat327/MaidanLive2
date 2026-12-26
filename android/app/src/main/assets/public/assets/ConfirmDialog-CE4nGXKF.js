import { Cn as LoaderCircle, O as TriangleAlert } from "./icons-vendor-BrH_wgPl.js";
import { d as Modal } from "./index-qbwMYAnc.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/common/ConfirmDialog.tsx
var import_jsx_runtime = require_jsx_runtime();
function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", variant = "danger", loading = false, error = null }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title,
		maxWidthClass: "max-w-md",
		zIndexClass: "z-[110]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${variant === "danger" ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-5 h-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-600 leading-relaxed",
						children: message
					})]
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700",
					children: error
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						disabled: loading,
						className: "min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap",
						children: cancelLabel
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onConfirm,
						disabled: loading,
						className: `min-h-[44px] px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center gap-2 disabled:opacity-60 ${variant === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-slate-900 hover:bg-slate-800"}`,
						children: [loading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loading ? "Processing..." : confirmLabel })]
					})]
				})
			]
		})
	});
}
export { ConfirmDialog as t };
