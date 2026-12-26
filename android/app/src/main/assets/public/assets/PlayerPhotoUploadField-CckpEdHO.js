import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, j as Trash2, mi as Camera, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { k as pickNativeImageAsFile } from "./index-DPk2Ckn0.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/utils/imageCompression.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var ALLOWED_IMAGE_MIME = /* @__PURE__ */ new Set([
	"image/jpeg",
	"image/jpg",
	"image/png",
	"image/webp"
]);
var ALLOWED_IMAGE_EXT = [
	".jpg",
	".jpeg",
	".png",
	".webp"
];
var MAX_INPUT_BYTES = 0xf00000;
var MAX_DIMENSION = 800;
function getExt(name) {
	const idx = name.lastIndexOf(".");
	return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}
function loadHtmlImage(file) {
	return new Promise((resolve, reject) => {
		const objectUrl = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => {
			URL.revokeObjectURL(objectUrl);
			resolve(img);
		};
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			reject(/* @__PURE__ */ new Error("Could not decode this image file. Please select a valid JPG, PNG, or WebP photo."));
		};
		img.src = objectUrl;
	});
}
function canvasToBlob(canvas, mimeType, quality) {
	return new Promise((resolve) => {
		canvas.toBlob((blob) => resolve(blob), mimeType, quality);
	});
}
async function compressPlayerPhoto(file) {
	const mime = (file.type || "").toLowerCase().trim();
	const ext = getExt(file.name || "");
	if ((!mime || !ALLOWED_IMAGE_MIME.has(mime)) && !ALLOWED_IMAGE_EXT.includes(ext)) throw new Error("Player photo must be a JPG, PNG, or WebP image.");
	if (file.size <= 0) throw new Error("Selected image file is empty.");
	if (file.size > MAX_INPUT_BYTES) throw new Error("Selected image is too large (max 15 MB before compression).");
	let width = 0;
	let height = 0;
	let drawSource = null;
	let bitmap = null;
	try {
		if (typeof createImageBitmap === "function") {
			bitmap = await createImageBitmap(file);
			width = bitmap.width;
			height = bitmap.height;
			drawSource = bitmap;
		} else {
			const img = await loadHtmlImage(file);
			width = img.naturalWidth || img.width;
			height = img.naturalHeight || img.height;
			drawSource = img;
		}
	} catch {
		const img = await loadHtmlImage(file);
		width = img.naturalWidth || img.width;
		height = img.naturalHeight || img.height;
		drawSource = img;
	}
	if (!drawSource || width <= 0 || height <= 0) {
		if (bitmap) bitmap.close();
		throw new Error("Invalid image dimensions.");
	}
	const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
	const targetWidth = Math.max(1, Math.round(width * scale));
	const targetHeight = Math.max(1, Math.round(height * scale));
	const canvas = document.createElement("canvas");
	canvas.width = targetWidth;
	canvas.height = targetHeight;
	const ctx = canvas.getContext("2d");
	if (!ctx) {
		if (bitmap) bitmap.close();
		throw new Error("Image compression is unavailable in this browser.");
	}
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);
	if (bitmap) bitmap.close();
	let blob = await canvasToBlob(canvas, "image/webp", .82);
	let outMime = "image/webp";
	let outExt = "webp";
	if (!blob || blob.type !== "image/webp") {
		blob = await canvasToBlob(canvas, "image/jpeg", .85);
		outMime = "image/jpeg";
		outExt = "jpg";
	}
	if (!blob) throw new Error("Failed to encode compressed player photo.");
	const baseName = (file.name || "player").replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 48) || "player";
	const compressedFile = new File([blob], `${baseName}.${outExt}`, {
		type: outMime,
		lastModified: Date.now()
	});
	return {
		file: compressedFile,
		previewUrl: URL.createObjectURL(compressedFile),
		width: targetWidth,
		height: targetHeight
	};
}
// src/components/common/PlayerPhotoUploadField.tsx
var import_jsx_runtime = require_jsx_runtime();
function PlayerPhotoUploadField({ playerName = "", avatarUrl = "", portal = "customer", compact = false, onChange }) {
	const inputRef = (0, import_react.useRef)(null);
	const lastFileRef = (0, import_react.useRef)(null);
	const [localPreview, setLocalPreview] = (0, import_react.useState)("");
	const [stage, setStage] = (0, import_react.useState)("idle");
	const [progress, setProgress] = (0, import_react.useState)(0);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		return () => {
			if (localPreview) URL.revokeObjectURL(localPreview);
		};
	}, [localPreview]);
	async function processAndUpload(rawFile) {
		lastFileRef.current = rawFile;
		setError(null);
		setProgress(0);
		setStage("compressing");
		let previewUrl = "";
		try {
			const compressed = await compressPlayerPhoto(rawFile);
			previewUrl = compressed.previewUrl;
			setLocalPreview((prev) => {
				if (prev) URL.revokeObjectURL(prev);
				return compressed.previewUrl;
			});
			setStage("uploading");
			const uploaded = await platformOpsService.uploadPlayerPhoto(compressed.file, (pct) => setProgress(pct), portal);
			onChange({
				avatarUrl: uploaded.url,
				avatarPublicId: uploaded.publicId
			});
			setLocalPreview((prev) => {
				if (prev) URL.revokeObjectURL(prev);
				return "";
			});
			setStage("idle");
		} catch (err) {
			if (previewUrl) setLocalPreview((prev) => {
				if (prev && prev !== previewUrl) URL.revokeObjectURL(prev);
				return "";
			});
			setStage("idle");
			setError(err instanceof Error && !("isAxiosError" in err) ? err.message : extractApiError(err, "Failed to upload player photo."));
		}
	}
	function handleFileSelected(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		processAndUpload(file);
	}
	function handleRemove() {
		lastFileRef.current = null;
		setError(null);
		setLocalPreview((prev) => {
			if (prev) URL.revokeObjectURL(prev);
			return "";
		});
		onChange({
			avatarUrl: "",
			avatarPublicId: ""
		});
	}
	async function handlePickTrigger() {
		if (Capacitor.isNativePlatform()) try {
			setError(null);
			const file = await pickNativeImageAsFile({
				source: "PROMPT",
				quality: 88,
				fileNamePrefix: "player-photo"
			});
			if (file) await processAndUpload(file);
			return;
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to capture or select photo.");
			return;
		}
		inputRef.current?.click();
	}
	const displayUrl = localPreview || avatarUrl;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-2.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					ref: inputRef,
					type: "file",
					accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
					onChange: handleFileSelected,
					className: "hidden"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
					src: displayUrl,
					name: playerName,
					alt: playerName ? `${playerName} photo` : "Player photo",
					variant: "avatar",
					allowTransientBlob: Boolean(localPreview),
					showSkeleton: false,
					className: `${compact ? "w-9 h-9 text-[11px]" : "w-11 h-11 text-xs"} rounded-full border border-slate-300 bg-white shrink-0`,
					fallbackClassName: "bg-slate-200 text-slate-600 font-bold"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: stage !== "idle",
							onClick: () => void handlePickTrigger(),
							className: "min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50",
							children: [stage !== "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-[#EA580C]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stage === "compressing" ? "Compressing..." : stage === "uploading" ? `Uploading ${progress}%` : displayUrl ? "Replace Photo" : "Upload Photo (Optional)" })]
						}),
						displayUrl && stage === "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleRemove,
							className: "min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-red-200 bg-red-50/70 text-[11px] font-semibold text-red-600 hover:bg-red-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Remove" })]
						}),
						error && lastFileRef.current && stage === "idle" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => lastFileRef.current && void processAndUpload(lastFileRef.current),
							className: "min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 text-[11px] font-semibold text-amber-800 hover:bg-amber-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Retry" })]
						})
					]
				})
			]
		}), error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-[11px] font-medium text-red-600",
			children: error
		})]
	});
}
export { PlayerPhotoUploadField as t };
