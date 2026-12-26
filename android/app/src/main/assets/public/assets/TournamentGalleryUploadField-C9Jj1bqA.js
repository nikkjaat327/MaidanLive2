import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { O as pickNativeGalleryImagesAsFiles, dt as playerProfileService, k as pickNativeImageAsFile } from "./index-qbwMYAnc.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, Cn as LoaderCircle, Vn as ImagePlus, j as Trash2, mi as Camera } from "./icons-vendor-BrH_wgPl.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { i as normalizeImageFileForUpload } from "./mediaProcessing-BWzO9SPc.js";
// src/utils/safeUrl.ts
function safeExternalUrl(raw) {
	const trimmed = (raw || "").trim();
	if (!trimmed) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol === "https:" || parsed.protocol === "http:") return trimmed;
		return null;
	} catch {
		return null;
	}
}
// src/utils/tournamentStatus.ts
function toCalendarYmd(value) {
	if (!value) return null;
	if (typeof value === "string") {
		const trimmed = value.trim();
		if (!trimmed) return null;
		const ymdMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
		if (ymdMatch) return ymdMatch[1];
		const parsed = new Date(trimmed);
		if (Number.isNaN(parsed.getTime())) return null;
		return parsed.toISOString().slice(0, 10);
	}
	if (value instanceof Date) {
		if (Number.isNaN(value.getTime())) return null;
		return value.toISOString().slice(0, 10);
	}
	return null;
}
/**
* Computes the automatic lifecycle status ('UPCOMING' | 'ONGOING' | 'COMPLETED')
* from tournament start/end dates. Returns null if no valid dates are configured.
*/
function computeDateDrivenTournamentStatus(startDate, endDate, now = /* @__PURE__ */ new Date()) {
	const startYmd = toCalendarYmd(startDate);
	const endYmd = toCalendarYmd(endDate);
	if (!startYmd && !endYmd) return null;
	const todayYmd = now.toISOString().slice(0, 10);
	if (endYmd && todayYmd > endYmd) return "COMPLETED";
	if (startYmd && todayYmd < startYmd) return "UPCOMING";
	return "ONGOING";
}
// src/components/common/TournamentGalleryUploadField.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function TournamentGalleryUploadField({ images, onChange, portal = "customer", maxCount = 3 }) {
	const inputId = (0, import_react.useId)();
	const inputRef = (0, import_react.useRef)(null);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [uploadError, setUploadError] = (0, import_react.useState)(null);
	const safeImages = Array.isArray(images) ? images.slice(0, maxCount) : [];
	const remaining = Math.max(0, maxCount - safeImages.length);
	async function uploadRawFiles(fileList) {
		if (fileList.length === 0) return;
		if (remaining <= 0) {
			setUploadError(`You can upload up to ${maxCount} tournament photos.`);
			return;
		}
		const toUpload = fileList.slice(0, remaining);
		setUploadError(null);
		setUploading(true);
		try {
			const uploadedUrls = [];
			for (const rawFile of toUpload) {
				if (!rawFile.type.startsWith("image/") && !/\.(heic|heif|jpg|jpeg|png|webp|avif)$/i.test(rawFile.name)) throw new Error("Please choose JPG, PNG, WebP, or HEIC image files only.");
				const prepared = await normalizeImageFileForUpload(rawFile, 1400, .86);
				const res = await playerProfileService.uploadPublicImage(prepared, "TOURNAMENT_IMAGE", portal);
				if (res.url) uploadedUrls.push(res.url);
			}
			onChange(Array.from(/* @__PURE__ */ new Set([...safeImages, ...uploadedUrls])).slice(0, maxCount));
			if (fileList.length > toUpload.length) setUploadError(`Added ${toUpload.length} photo(s). Maximum ${maxCount} tournament photos allowed.`);
		} catch (err) {
			setUploadError(extractApiError(err, "Unable to upload selected tournament image."));
		} finally {
			setUploading(false);
		}
	}
	async function handleFilesSelected(e) {
		const fileList = e.target.files ? Array.from(e.target.files) : [];
		e.target.value = "";
		await uploadRawFiles(fileList);
	}
	async function handleNativePick(mode) {
		if (remaining <= 0 || uploading) return;
		setUploadError(null);
		try {
			if (mode === "CAMERA") {
				const file = await pickNativeImageAsFile({
					source: "CAMERA",
					quality: 86,
					fileNamePrefix: "tournament"
				});
				if (file) await uploadRawFiles([file]);
			} else {
				const files = await pickNativeGalleryImagesAsFiles({
					limit: remaining,
					quality: 86,
					fileNamePrefix: "tournament"
				});
				if (files.length > 0) await uploadRawFiles(files);
			}
		} catch (err) {
			setUploadError(err instanceof Error ? err.message : "Unable to access camera or gallery.");
		}
	}
	function handleRemove(idx) {
		setUploadError(null);
		onChange(safeImages.filter((_, i) => i !== idx));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					htmlFor: inputId,
					className: "block text-xs font-bold text-slate-800",
					children: [
						"Tournament Photos (Optional · Max ",
						maxCount,
						")"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] text-slate-500 mt-0.5",
					children: "Upload ground, trophy, or poster photos. Displays with auto-scroll & full-size preview."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] font-mono font-semibold text-slate-600 tabular-nums",
							children: [
								safeImages.length,
								" / ",
								maxCount
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: inputRef,
							id: inputId,
							type: "file",
							multiple: true,
							accept: "image/jpeg,image/png,image/webp,image/heic,image/heif",
							onChange: handleFilesSelected,
							disabled: uploading || remaining <= 0,
							className: "hidden"
						}),
						Capacitor.isNativePlatform() && remaining > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: uploading || remaining <= 0,
							onClick: () => void handleNativePick("CAMERA"),
							className: "min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Camera" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: uploading || remaining <= 0,
							onClick: () => Capacitor.isNativePlatform() ? void handleNativePick("PHOTOS") : inputRef.current?.click(),
							className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50",
							children: [uploading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploading ? "Uploading..." : remaining <= 0 ? "Max 3 Uploaded" : "Upload Photos" })]
						})
					]
				})]
			}),
			uploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5",
				children: uploadError
			}),
			safeImages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-3 gap-2.5",
				children: safeImages.map((url, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-900 group",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
						src: url,
						alt: `Tournament photo ${idx + 1}`,
						variant: "tournament",
						fallbackMode: "icon",
						maxWidth: 480,
						className: "w-full h-full",
						imgClassName: "w-full h-full object-cover"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => handleRemove(idx),
						"aria-label": `Remove tournament photo ${idx + 1}`,
						className: "absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600/90 hover:bg-red-700 text-white inline-flex items-center justify-center shadow-sm",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
					})]
				}, `${url}_${idx}`))
			})
		]
	});
}
export { computeDateDrivenTournamentStatus as n, safeExternalUrl as r, TournamentGalleryUploadField as t };
