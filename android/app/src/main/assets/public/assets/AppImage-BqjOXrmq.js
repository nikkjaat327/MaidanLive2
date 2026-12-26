import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, D as Trophy, Hn as ImageOff, at as Shield, g as User, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { i as PLACEHOLDER_ASSETS, t as useEnvAssets } from "./useEnvAssets-DVi7RE78.js";
import { y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { i as optimizeThumbnailImageUrl, l as useLowDataMode, n as buildImageSrcSet, t as buildCloudinaryBlurPlaceholderUrl } from "./imageOptimize-CM4IdrI7.js";
import { a as markImageLoaded, c as withImageRetryParam, i as markImageFailed, r as isImageKnownFailed, t as getCachedImageEntry } from "./imageCache-BtfK9BUu.js";
import { n as getNextYouTubeThumbnailFallback } from "./youtube-9rLgtghM.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/common/AppImage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getDefaultMaxWidth(variant) {
	switch (variant) {
		case "avatar": return 160;
		case "player":
		case "team": return 240;
		case "academy":
		case "tournament": return 720;
		default: return 960;
	}
}
function mapPlaceholderVariant(variant) {
	switch (variant) {
		case "player": return "player";
		case "team": return "team";
		case "tournament": return "tournament";
		case "video": return "video";
		case "academy": return "tournament";
		default: return null;
	}
}
function computeInitials(raw, singleLetter = false) {
	const clean = String(raw || "").trim();
	if (!clean) return "";
	if (singleLetter) {
		const cleaned = clean.replace(/^[^\p{L}\p{N}]+/gu, "");
		return (Array.from(cleaned || clean)[0] || "").toUpperCase();
	}
	const letterParts = clean.split(/\s+/).map((part) => part.replace(/^[^\p{L}\p{N}]+/gu, "")).filter(Boolean);
	if (letterParts.length > 0) return letterParts.slice(0, 2).map((part) => (Array.from(part)[0] || "").toUpperCase()).join("");
	return Array.from(clean).filter((ch) => ch.trim().length > 0).slice(0, 1).join("").toUpperCase();
}
function AppImage({ src, alt, name, variant = "generic", fallbackMode = "auto", singleInitial = false, className = "", imgClassName = "w-full h-full object-cover", fallbackClassName = "", loading = "lazy", maxWidth, srcSetWidths, allowTransientBlob = false, maxRetries = 2, showRetryButton = false, showSkeleton = variant !== "avatar", draggable = false, fetchPriority, onClick, onDoubleClick, onLoadSuccess, onLoadError }) {
	const { placeholderAssets } = useEnvAssets();
	const { lowDataMode } = useLowDataMode();
	const rawWidth = maxWidth ?? getDefaultMaxWidth(variant);
	const effectiveWidth = lowDataMode ? Math.min(rawWidth, 480) : rawWidth;
	const qualityOpt = lowDataMode ? "auto:eco" : void 0;
	const resolvedBaseUrl = (0, import_react.useMemo)(() => resolveApiMediaUrl(src, { allowTransientBlob }), [src, allowTransientBlob]);
	const optimizedUrl = (0, import_react.useMemo)(() => optimizeThumbnailImageUrl(resolvedBaseUrl, effectiveWidth, { quality: qualityOpt }), [
		resolvedBaseUrl,
		effectiveWidth,
		qualityOpt
	]);
	const lqipUrl = (0, import_react.useMemo)(() => buildCloudinaryBlurPlaceholderUrl(resolvedBaseUrl), [resolvedBaseUrl]);
	const srcSet = (0, import_react.useMemo)(() => {
		if (!srcSetWidths || srcSetWidths.length <= 1) return void 0;
		const cappedWidths = lowDataMode ? srcSetWidths.filter((w) => w <= 480) : srcSetWidths;
		return cappedWidths.length > 1 ? buildImageSrcSet(resolvedBaseUrl, cappedWidths, { quality: qualityOpt }) : void 0;
	}, [
		resolvedBaseUrl,
		srcSetWidths,
		lowDataMode,
		qualityOpt
	]);
	const cachedAlreadyLoaded = (0, import_react.useMemo)(() => {
		if (!optimizedUrl) return false;
		return getCachedImageEntry(optimizedUrl)?.status === "loaded";
	}, [optimizedUrl]);
	const cachedAlreadyFailed = (0, import_react.useMemo)(() => {
		if (!optimizedUrl) return false;
		return isImageKnownFailed(optimizedUrl);
	}, [optimizedUrl]);
	const effectiveMaxRetries = Boolean(optimizedUrl && (optimizedUrl.includes("/api/community/media/files/") || optimizedUrl.includes("/api/community/media/thumbnail/"))) ? 0 : maxRetries;
	const [retryCount, setRetryCount] = (0, import_react.useState)(0);
	const [ytFallbackUrl, setYtFallbackUrl] = (0, import_react.useState)("");
	const [loaded, setLoaded] = (0, import_react.useState)(cachedAlreadyLoaded);
	const [exhausted, setExhausted] = (0, import_react.useState)(cachedAlreadyFailed);
	const [manualNonce, setManualNonce] = (0, import_react.useState)(0);
	const [envFallbackFailed, setEnvFallbackFailed] = (0, import_react.useState)(false);
	const retryTimerRef = (0, import_react.useRef)(null);
	const imgRef = (0, import_react.useRef)(null);
	const reportedLoadSrcRef = (0, import_react.useRef)("");
	(0, import_react.useEffect)(() => {
		if (retryTimerRef.current) {
			window.clearTimeout(retryTimerRef.current);
			retryTimerRef.current = null;
		}
		reportedLoadSrcRef.current = "";
		setRetryCount(0);
		setYtFallbackUrl("");
		setExhausted(Boolean(optimizedUrl && isImageKnownFailed(optimizedUrl)));
		setLoaded(Boolean(optimizedUrl && getCachedImageEntry(optimizedUrl)?.status === "loaded"));
	}, [optimizedUrl]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
		};
	}, []);
	const attemptNumber = retryCount + manualNonce * (maxRetries + 1);
	const baseActiveUrl = ytFallbackUrl || optimizedUrl;
	const activeSrc = (0, import_react.useMemo)(() => {
		if (!baseActiveUrl) return "";
		return attemptNumber > 0 ? withImageRetryParam(baseActiveUrl, attemptNumber) : baseActiveUrl;
	}, [baseActiveUrl, attemptNumber]);
	const placeholderKey = mapPlaceholderVariant(variant);
	const envPlaceholder = placeholderKey ? placeholderAssets[placeholderKey] : "";
	const bundledPlaceholder = placeholderKey ? PLACEHOLDER_ASSETS[placeholderKey] : "";
	const effectiveFallbackMode = (0, import_react.useMemo)(() => {
		if (fallbackMode !== "auto") return fallbackMode;
		if (variant === "avatar" || variant === "team" || variant === "player") return "initials";
		if (placeholderKey) return "placeholder";
		return "icon";
	}, [
		fallbackMode,
		variant,
		placeholderKey
	]);
	const initials = computeInitials(name || alt, singleInitial || variant === "player" || variant === "avatar");
	function handleImgLoad(e) {
		const img = e.currentTarget;
		if (optimizedUrl) markImageLoaded(optimizedUrl, {
			width: img.naturalWidth,
			height: img.naturalHeight
		});
		reportedLoadSrcRef.current = activeSrc;
		setLoaded(true);
		setExhausted(false);
		onLoadSuccess?.({
			width: img.naturalWidth,
			height: img.naturalHeight
		});
	}
	(0, import_react.useEffect)(() => {
		const img = imgRef.current;
		if (!activeSrc || !img || reportedLoadSrcRef.current === activeSrc) return;
		if (img.complete && img.naturalWidth > 0) {
			if (optimizedUrl) markImageLoaded(optimizedUrl, {
				width: img.naturalWidth,
				height: img.naturalHeight
			});
			reportedLoadSrcRef.current = activeSrc;
			setLoaded(true);
			setExhausted(false);
			onLoadSuccess?.({
				width: img.naturalWidth,
				height: img.naturalHeight
			});
		}
	}, [activeSrc, optimizedUrl]);
	function handleImgError() {
		const nextYt = getNextYouTubeThumbnailFallback(baseActiveUrl);
		if (nextYt) {
			setRetryCount(0);
			setYtFallbackUrl(nextYt);
			return;
		}
		if (retryCount < effectiveMaxRetries && optimizedUrl && !optimizedUrl.startsWith("data:") && !optimizedUrl.startsWith("blob:")) {
			const delayMs = retryCount === 0 ? 350 : 950;
			if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
			retryTimerRef.current = window.setTimeout(() => {
				setRetryCount((prev) => prev + 1);
			}, delayMs);
			return;
		}
		if (optimizedUrl) markImageFailed(optimizedUrl);
		setExhausted(true);
		onLoadError?.();
	}
	function handleManualRetry(e) {
		e.stopPropagation();
		setExhausted(false);
		setLoaded(false);
		setRetryCount(0);
		setManualNonce((n) => n + 1);
	}
	if (!activeSrc || exhausted) {
		if (effectiveFallbackMode === "placeholder" && placeholderKey) {
			const placeholderSrc = !envFallbackFailed && envPlaceholder ? envPlaceholder : bundledPlaceholder;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				onClick,
				onDoubleClick,
				className: `relative overflow-hidden flex items-center justify-center bg-[#111827] ${className} ${fallbackClassName}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: placeholderSrc,
					alt,
					loading,
					decoding: "async",
					referrerPolicy: "no-referrer",
					draggable,
					onError: () => {
						if (placeholderSrc !== bundledPlaceholder) setEnvFallbackFailed(true);
					},
					className: "w-full h-full object-contain select-none opacity-85"
				}), showRetryButton && activeSrc && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: handleManualRetry,
					className: "absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold hover:bg-black",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Retry" })]
				})]
			});
		}
		if (effectiveFallbackMode === "initials") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"aria-label": alt,
			onClick,
			onDoubleClick,
			className: `relative overflow-hidden flex items-center justify-center font-bold select-none shrink-0 ${fallbackClassName ? "" : variant === "avatar" ? "bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white" : "bg-[#111827] text-white"} ${className} ${fallbackClassName}`,
			children: initials ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "leading-none tracking-tight",
				children: initials
			}) : variant === "team" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-1/2 h-1/2 opacity-80" }) : variant === "tournament" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-1/2 h-1/2 opacity-80" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: "w-1/2 h-1/2 opacity-85" })
		});
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"aria-label": alt,
			onClick,
			onDoubleClick,
			className: `relative overflow-hidden flex flex-col items-center justify-center gap-1.5 bg-slate-900 text-slate-400 select-none ${className} ${fallbackClassName}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageOff, { className: "w-6 h-6 opacity-70" }), showRetryButton && activeSrc && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: handleManualRetry,
				className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tap to retry" })]
			})]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		onClick,
		onDoubleClick,
		className: `relative overflow-hidden ${className}`,
		children: [
			!loaded && lqipUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: lqipUrl,
				alt: "",
				"aria-hidden": "true",
				decoding: "async",
				referrerPolicy: "no-referrer",
				draggable: false,
				className: "absolute inset-0 w-full h-full object-cover scale-105 blur-md opacity-70 pointer-events-none"
			}),
			!loaded && showSkeleton && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"aria-hidden": "true",
				className: "absolute inset-0 bg-slate-200/80 dark:bg-slate-800/70 animate-pulse pointer-events-none"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				ref: imgRef,
				src: activeSrc,
				srcSet: attemptNumber === 0 ? srcSet : void 0,
				alt,
				loading,
				decoding: "async",
				referrerPolicy: "no-referrer",
				draggable,
				...fetchPriority ? { fetchPriority } : {},
				onLoad: handleImgLoad,
				onError: handleImgError,
				className: `${imgClassName} transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`
			})
		]
	});
}
export { AppImage as t };
