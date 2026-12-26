import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, Cr as ExternalLink, Or as Download, bt as RotateCcw, n as ZoomIn, t as ZoomOut, vr as FileText } from "./icons-vendor-BrH_wgPl.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { d as Modal } from "./index-DPk2Ckn0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { r as saveBlobDownload } from "./fileAndShareService-YtZAx3M0.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/common/PaymentProofViewerModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PaymentProofViewerModal({ open, onClose, title, fileUrlPath, fileName = "uploaded-document", mimeTypeHint = "", portal }) {
	const [objectUrl, setObjectUrl] = (0, import_react.useState)("");
	const [mimeType, setMimeType] = (0, import_react.useState)(mimeTypeHint);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)("");
	const [zoom, setZoom] = (0, import_react.useState)(1);
	(0, import_react.useEffect)(() => {
		if (!open || !fileUrlPath) return;
		let active = true;
		let createdUrl = "";
		setLoading(true);
		setError("");
		setZoom(1);
		setMimeType(mimeTypeHint);
		platformOpsService.fetchProtectedFileBlob(fileUrlPath, portal).then((res) => {
			if (!active) {
				URL.revokeObjectURL(res.objectUrl);
				return;
			}
			createdUrl = res.objectUrl;
			setObjectUrl(res.objectUrl);
			setMimeType(res.mimeType || mimeTypeHint);
		}).catch((err) => {
			if (active) setError(err?.response?.data?.message || "Unable to load protected document preview.");
		}).finally(() => {
			if (active) setLoading(false);
		});
		return () => {
			active = false;
			if (createdUrl) URL.revokeObjectURL(createdUrl);
			setObjectUrl("");
		};
	}, [
		open,
		fileUrlPath,
		portal,
		mimeTypeHint
	]);
	const [savedLabel, setSavedLabel] = (0, import_react.useState)("");
	const handleDownload = async () => {
		setSavedLabel("");
		try {
			const res = await platformOpsService.fetchProtectedFileBlob(`${fileUrlPath}${fileUrlPath.includes("?") ? "&" : "?"}download=1`, portal);
			const saved = await saveBlobDownload(res.blob, fileName);
			URL.revokeObjectURL(res.objectUrl);
			if (Capacitor.isNativePlatform() && saved.saved) setSavedLabel(`Saved to ${saved.locationLabel}`);
		} catch {
			setError("Unable to download file right now.");
		}
	};
	const lowerName = fileName.toLowerCase();
	const normalizedMime = (mimeType || "").toLowerCase();
	const isPdf = normalizedMime.includes("pdf") || lowerName.endsWith(".pdf");
	const isImage = !isPdf && (normalizedMime.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(lowerName));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title,
		subtitle: fileName,
		maxWidthClass: "max-w-5xl",
		zIndexClass: "z-[120]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-medium text-slate-700 truncate max-w-[220px] sm:max-w-[360px]",
							children: fileName
						}), normalizedMime && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-200/70 text-[10px] font-mono text-slate-600",
							children: normalizedMime
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: [
							isImage && objectUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setZoom((z) => Math.max(.5, Number((z - .25).toFixed(2)))),
									className: "min-h-[32px] px-2 py-1 text-xs font-semibold rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1",
									title: "Zoom out",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomOut, { className: "w-3.5 h-3.5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono font-semibold text-slate-700 px-1.5 min-w-[46px] text-center",
									children: [Math.round(zoom * 100), "%"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setZoom((z) => Math.min(3, Number((z + .25).toFixed(2)))),
									className: "min-h-[32px] px-2 py-1 text-xs font-semibold rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1",
									title: "Zoom in",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomIn, { className: "w-3.5 h-3.5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setZoom(1),
									className: "min-h-[32px] px-2 py-1 text-xs font-semibold rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1",
									title: "Reset zoom",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" })
								})
							] }),
							objectUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: objectUrl,
								target: "_blank",
								rel: "noopener noreferrer",
								className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open in New Tab" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleDownload,
								className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-[#0F172A] text-white hover:bg-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download" })]
							})
						]
					})]
				}),
				savedLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5",
					children: savedLabel
				}),
				loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-20 flex items-center justify-center gap-2 text-xs text-slate-500",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-5 h-5 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading protected file..." })]
				}) : error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-6 text-center rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700",
					children: error
				}) : isImage && objectUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-slate-950 rounded-xl p-3 sm:p-4 max-h-[72vh] overflow-auto flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: objectUrl,
						alt: fileName,
						style: {
							transform: `scale(${zoom})`,
							transformOrigin: "center center"
						},
						className: "max-w-full max-h-[66vh] object-contain transition-transform duration-150 rounded shadow-lg"
					})
				}) : isPdf && objectUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
					src: objectUrl,
					title: fileName,
					className: "w-full h-[68vh] sm:h-[74vh] rounded-xl border border-slate-200 bg-white"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-10 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-10 h-10 text-slate-400 mx-auto" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-slate-800",
									children: fileName
								}),
								normalizedMime && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-mono text-slate-500",
									children: normalizedMime
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: "Inline preview is unavailable for this file format. Use Download or Open in New Tab to inspect it."
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center justify-center gap-2 pt-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleDownload,
								className: "min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0F172A] text-white hover:bg-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download File" })]
							})
						})
					]
				})
			]
		})
	});
}
export { PaymentProofViewerModal as t };
