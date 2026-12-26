import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { Qt as require_browser } from "./index-DPk2Ckn0.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, Ar as Crown, D as Trophy, Di as Bell, Dt as Radio, E as Tv, F as Ticket, Fi as Award, G as Star, H as Tag, I as ThumbsUp, It as Phone, J as Sparkles, Kn as Heart, Lt as Percent, Ot as QrCode, Rr as Compass, V as Target, Wr as Clock, ar as Gift, at as Shield, d as Volume2, ei as CirclePlay, f as Video, h as Users, hi as Calendar, hr as Flame, k as TrendingUp, mi as Camera, mn as MapPin, oi as ChevronRight, r as Zap, ri as CircleCheck, rt as ShoppingBag, tr as Globe, un as Megaphone, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { x as getPublicWebOrigin } from "./httpClient-DDeKIgOY.js";
// src/components/obsGraphics/graphicsStyleUtils.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var ANIMATION_KEYFRAME_MAP = {
	none: "",
	"fade-in": "mlGfxFadeIn",
	"fade-out": "mlGfxFadeOut",
	"slide-left": "mlGfxSlideLeft",
	"slide-right": "mlGfxSlideRight",
	"slide-top": "mlGfxSlideTop",
	"slide-bottom": "mlGfxSlideBottom",
	"slide-out-left": "mlGfxSlideOutLeft",
	"slide-out-right": "mlGfxSlideOutRight",
	"slide-out-top": "mlGfxSlideOutTop",
	"slide-out-bottom": "mlGfxSlideOutBottom",
	"zoom-in": "mlGfxZoomIn",
	"zoom-out": "mlGfxZoomOut",
	"pop-in": "mlGfxPopIn",
	"pop-out": "mlGfxPopOut",
	bounce: "mlGfxBounce",
	"bounce-in": "mlGfxBounceIn",
	"rotate-in": "mlGfxRotateIn",
	"rotate-out": "mlGfxRotateOut",
	"flip-in": "mlGfxFlipIn",
	"blur-in": "mlGfxBlurIn",
	"blur-out": "mlGfxBlurOut",
	pulse: "mlGfxPulse",
	float: "mlGfxFloat",
	glow: "mlGfxGlow",
	blink: "mlGfxBlink",
	shake: "mlGfxShake",
	"rotate-loop": "mlGfxRotateLoop",
	marquee: "mlGfxMarquee"
};
var CONTINUOUS_ONLY_STYLES = /* @__PURE__ */ new Set([
	"pulse",
	"bounce",
	"float",
	"glow",
	"blink",
	"shake",
	"rotate-loop",
	"marquee"
]);
function isSafeGraphicsUrl(raw) {
	if (!raw || typeof raw !== "string") return false;
	const trimmed = raw.trim();
	if (!trimmed) return false;
	const lower = trimmed.toLowerCase();
	if (lower.startsWith("javascript:") || lower.startsWith("vbscript:") || lower.startsWith("data:text/")) return false;
	return trimmed.startsWith("/") || lower.startsWith("https://") || lower.startsWith("http://");
}
function resolveQrTargetUrl(el, context) {
	const origin = getPublicWebOrigin();
	const custom = el.qrUrl?.trim();
	const targetId = el.qrTargetId?.trim();
	switch (el.qrLinkType) {
		case "match": {
			const id = targetId || context?.matchId;
			if (id) return `${origin}/live/${encodeURIComponent(id)}`;
			break;
		}
		case "tournament":
		case "registration": {
			const id = targetId || context?.tournamentId;
			if (id) return `${origin}/tournaments/${encodeURIComponent(id)}`;
			break;
		}
		case "team": if (targetId) return `${origin}/teams/${encodeURIComponent(targetId)}`;
	}
	if (custom && isSafeGraphicsUrl(custom)) return custom;
	if (context?.matchId) return `${origin}/live/${encodeURIComponent(context.matchId)}`;
	return origin;
}
function formatLinearGradient(grad, fallback = "transparent") {
	if (!grad?.enabled) return fallback;
	const angle = Math.round(Number(grad.angle ?? 135));
	if (Array.isArray(grad.stops) && grad.stops.length >= 2) return `linear-gradient(${angle}deg, ${[...grad.stops].sort((a, b) => a.position - b.position).map((s) => `${s.color} ${s.position}%`).join(", ")})`;
	return `linear-gradient(${angle}deg, ${grad.from || "#0f172a"}, ${grad.to || "#1e293b"})`;
}
function applyColorOpacity(color, opacity = 1) {
	const raw = (color || "transparent").trim();
	if (raw === "transparent" || opacity >= .999) return raw;
	const clamped = Math.max(0, Math.min(1, opacity));
	if (raw.startsWith("#")) {
		let hex = raw.slice(1);
		if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
		if (hex.length >= 6) {
			const r = parseInt(hex.slice(0, 2), 16);
			const g = parseInt(hex.slice(2, 4), 16);
			const b = parseInt(hex.slice(4, 6), 16);
			const existingA = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
			if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return `rgba(${r}, ${g}, ${b}, ${Number((clamped * existingA).toFixed(3))})`;
		}
	}
	const rgbMatch = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(raw);
	if (rgbMatch) {
		const r = Number(rgbMatch[1]);
		const g = Number(rgbMatch[2]);
		const b = Number(rgbMatch[3]);
		const a = rgbMatch[4] !== void 0 ? Number(rgbMatch[4]) : 1;
		return `rgba(${r}, ${g}, ${b}, ${Number((clamped * a).toFixed(3))})`;
	}
	return raw;
}
function hexFromColor(color, fallback = "#ffffff") {
	const raw = (color || "").trim();
	if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
	if (/^#[0-9a-fA-F]{8}$/.test(raw)) return `#${raw.slice(1, 7).toLowerCase()}`;
	if (/^#[0-9a-fA-F]{3}$/.test(raw)) return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toLowerCase();
	const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(raw);
	if (m) {
		const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
		return `#${toHex(Number(m[1]))}${toHex(Number(m[2]))}${toHex(Number(m[3]))}`;
	}
	return fallback;
}
function rgbFromColor(color) {
	const hex = hexFromColor(color, "#0f172a");
	return {
		r: parseInt(hex.slice(1, 3), 16) || 0,
		g: parseInt(hex.slice(3, 5), 16) || 0,
		b: parseInt(hex.slice(5, 7), 16) || 0
	};
}
function getImageMaskStyles(mask, crop) {
	if (Boolean(crop && (crop.top > 0 || crop.right > 0 || crop.bottom > 0 || crop.left > 0)) && crop) return { clipPath: `inset(${crop.top}% ${crop.right}% ${crop.bottom}% ${crop.left}%)` };
	switch (mask) {
		case "circle": return { clipPath: "circle(50% at 50% 50%)" };
		case "rounded": return { borderRadius: 20 };
		case "pill": return { borderRadius: 9999 };
		case "diamond": return { clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" };
		case "hexagon": return { clipPath: "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0% 50%)" };
		case "diagonal": return { clipPath: "polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)" };
		default: return {};
	}
}
function getAnchorTransformOrigin(anchor) {
	switch (anchor) {
		case "top-left": return "top left";
		case "top-right": return "top right";
		case "bottom-left": return "bottom left";
		case "bottom-right": return "bottom right";
		default: return "center center";
	}
}
function speedMultiplier(speed) {
	if (speed === "slow") return 1.5;
	if (speed === "fast") return .62;
	return 1;
}
function buildSlotContainerAnimationStyle(opts) {
	const styleKey = opts.exiting ? opts.exitAnimation || "fade-out" : opts.entryAnimation || "fade-in";
	const keyframe = ANIMATION_KEYFRAME_MAP[styleKey] || "";
	if (!keyframe) return {};
	const isLoop = !opts.exiting && CONTINUOUS_ONLY_STYLES.has(styleKey);
	const durationMs = opts.exiting ? 320 : isLoop ? 1800 : 420;
	const easing = styleKey === "pop-in" || styleKey === "bounce-in" ? "cubic-bezier(0.22, 1, 0.36, 1)" : styleKey === "marquee" || styleKey === "rotate-loop" ? "linear" : "cubic-bezier(0.16, 1, 0.3, 1)";
	return {
		animationName: keyframe,
		animationDuration: `${durationMs}ms`,
		animationTimingFunction: easing,
		animationIterationCount: isLoop ? "infinite" : "1",
		animationFillMode: "both",
		animationPlayState: opts.paused ? "paused" : "running"
	};
}
function buildElementAnimationStyle(animation, opts) {
	if (!animation) return {};
	const activeStyle = opts?.exiting ? animation.exitStyle || "fade-out" : animation.style || "none";
	const keyframe = ANIMATION_KEYFRAME_MAP[activeStyle] || "";
	if (!keyframe) return {};
	const baseDuration = opts?.exiting ? Math.max(100, Math.min(15e3, Number(animation.exitDurationMs) || 340)) : Math.max(100, Math.min(15e3, Number(animation.durationMs) || 420));
	const scaledDuration = Math.round(baseDuration * speedMultiplier(animation.speed));
	const delayMs = opts?.exiting || opts?.disableDelay ? 0 : Math.max(0, Number(animation.delayMs) || 0) + Math.max(0, Number(animation.startTimeMs) || 0);
	const isLegacyLoopStyle = !opts?.exiting && CONTINUOUS_ONLY_STYLES.has(activeStyle);
	const repeat = !opts?.exiting && (isLegacyLoopStyle || Boolean(animation.loop) || animation.endBehavior === "loop") ? "infinite" : typeof animation.repeatCount === "number" && animation.repeatCount > 1 ? String(animation.repeatCount) : "1";
	const direction = animation.direction === "reverse" || animation.direction === "alternate" ? animation.direction : "normal";
	const effectiveDuration = activeStyle === "marquee" && scaledDuration < 2500 ? 6e3 : scaledDuration;
	const timing = animation.easing && animation.easing.trim() ? animation.easing : activeStyle === "marquee" || activeStyle === "rotate-loop" ? "linear" : "cubic-bezier(0.16, 1, 0.3, 1)";
	return {
		animationName: keyframe,
		animationDuration: `${effectiveDuration}ms`,
		animationDelay: `${delayMs}ms`,
		animationTimingFunction: timing,
		animationDirection: direction,
		animationIterationCount: repeat,
		animationFillMode: "both",
		animationPlayState: opts?.paused ? "paused" : "running"
	};
}
function buildContinuousAnimationStyle(animation, opts) {
	if (!animation || opts?.exiting) return {};
	const contStyle = animation.continuousStyle;
	if (!contStyle || contStyle === "none") return {};
	const keyframe = ANIMATION_KEYFRAME_MAP[contStyle] || "";
	if (!keyframe) return {};
	const intensityScale = animation.intensity === "subtle" ? 1.35 : animation.intensity === "strong" ? .68 : 1;
	const durationMs = Math.round((contStyle === "marquee" ? 6500 : contStyle === "rotate-loop" ? 4500 : contStyle === "blink" ? 1200 : 2200) * speedMultiplier(animation.speed) * intensityScale);
	const entryOffsetMs = animation.startTrigger === "continuous" ? Math.max(0, Number(animation.startTimeMs) || 0) : Math.max(0, Number(animation.delayMs) || 0) + Math.max(0, Number(animation.startTimeMs) || 0) + (animation.style && animation.style !== "none" ? Math.max(150, Number(animation.durationMs) || 420) : 0);
	return {
		animationName: keyframe,
		animationDuration: `${durationMs}ms`,
		animationDelay: `${entryOffsetMs}ms`,
		animationTimingFunction: contStyle === "marquee" || contStyle === "rotate-loop" ? "linear" : "ease-in-out",
		animationIterationCount: typeof animation.repeatCount === "number" && animation.repeatCount > 0 && !animation.loop ? String(animation.repeatCount) : "infinite",
		animationFillMode: "none",
		animationPlayState: opts?.paused ? "paused" : "running"
	};
}
function formatSlotRemainingLabel(durationSeconds, expiresAt, pausedRemainingMs, nowMs = Date.now()) {
	if (!durationSeconds || durationSeconds <= 0) return "Permanent";
	let remainingMs = typeof pausedRemainingMs === "number" && pausedRemainingMs >= 0 ? pausedRemainingMs : expiresAt ? Math.max(0, new Date(expiresAt).getTime() - nowMs) : durationSeconds * 1e3;
	if (!Number.isFinite(remainingMs)) remainingMs = 0;
	const totalSec = Math.ceil(remainingMs / 1e3);
	if (totalSec <= 0) return "Ending...";
	const mins = Math.floor(totalSec / 60);
	const secs = totalSec % 60;
	return mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs}s`;
}
// src/components/obsGraphics/GraphicsQrCode.tsx
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var import_jsx_runtime = require_jsx_runtime();
var GraphicsQrCode = import_react.memo(({ element, matchId, tournamentId }) => {
	const targetUrl = resolveQrTargetUrl(element, {
		matchId,
		tournamentId
	});
	const fgColor = element.qrFgColor || "#0f172a";
	const bgColor = element.qrBgColor || "#ffffff";
	const hasCenterLogo = Boolean(element.qrCenterLogoUrl && isSafeGraphicsUrl(element.qrCenterLogoUrl));
	const logoSizePct = Math.min(35, Math.max(10, Number(element.qrCenterLogoSizePct) || 22));
	const [dataUrl, setDataUrl] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		import_browser.toDataURL(targetUrl, {
			width: 320,
			margin: 1,
			errorCorrectionLevel: hasCenterLogo ? "H" : "M",
			color: {
				dark: fgColor.startsWith("#") ? fgColor : "#0f172a",
				light: bgColor.startsWith("#") ? bgColor : "#ffffff"
			}
		}).then((url) => {
			if (!cancelled) setDataUrl(url);
		}).catch(() => {
			if (!cancelled) setDataUrl("");
		});
		return () => {
			cancelled = true;
		};
	}, [
		targetUrl,
		fgColor,
		bgColor,
		hasCenterLogo
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full h-full flex flex-col items-center justify-center gap-1.5 select-none",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative flex-1 w-full min-h-0 flex items-center justify-center rounded-md overflow-hidden",
			style: { backgroundColor: bgColor },
			children: [dataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: dataUrl,
				alt: element.qrCaption || "Broadcast QR Code",
				className: "w-full h-full object-contain",
				draggable: false
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-10 h-10 text-slate-500" }), hasCenterLogo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute rounded bg-white p-0.5 shadow-sm flex items-center justify-center overflow-hidden",
				style: {
					width: `${logoSizePct}%`,
					height: `${logoSizePct}%`
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: element.qrCenterLogoUrl,
					alt: "QR Logo",
					className: "w-full h-full object-contain",
					draggable: false
				})
			})]
		}), element.qrCaption && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "w-full text-center font-bold tracking-wider uppercase truncate leading-tight shrink-0",
			style: {
				color: element.qrCaptionColor || "#ffffff",
				fontSize: Math.max(10, Math.round(Math.min(element.width, element.height) * .085))
			},
			children: element.qrCaption
		})]
	});
});
GraphicsQrCode.displayName = "GraphicsQrCode";
// src/components/obsGraphics/GraphicsIconRenderer.tsx
var BROADCAST_ICON_OPTIONS = [
	{
		id: "trophy",
		label: "Trophy",
		Icon: Trophy
	},
	{
		id: "star",
		label: "Star",
		Icon: Star
	},
	{
		id: "zap",
		label: "Bolt",
		Icon: Zap
	},
	{
		id: "flame",
		label: "Flame",
		Icon: Flame
	},
	{
		id: "shield",
		label: "Shield",
		Icon: Shield
	},
	{
		id: "award",
		label: "Award",
		Icon: Award
	},
	{
		id: "crown",
		label: "Crown",
		Icon: Crown
	},
	{
		id: "target",
		label: "Target",
		Icon: Target
	},
	{
		id: "sparkles",
		label: "Sparkles",
		Icon: Sparkles
	},
	{
		id: "radio",
		label: "Live Radio",
		Icon: Radio
	},
	{
		id: "tv",
		label: "Broadcast TV",
		Icon: Tv
	},
	{
		id: "video",
		label: "Camera",
		Icon: Video
	},
	{
		id: "megaphone",
		label: "Promo",
		Icon: Megaphone
	},
	{
		id: "ticket",
		label: "Ticket",
		Icon: Ticket
	},
	{
		id: "tag",
		label: "Offer Tag",
		Icon: Tag
	},
	{
		id: "percent",
		label: "Discount %",
		Icon: Percent
	},
	{
		id: "shopping-bag",
		label: "Shop",
		Icon: ShoppingBag
	},
	{
		id: "gift",
		label: "Gift",
		Icon: Gift
	},
	{
		id: "clock",
		label: "Clock",
		Icon: Clock
	},
	{
		id: "calendar",
		label: "Schedule",
		Icon: Calendar
	},
	{
		id: "map-pin",
		label: "Location",
		Icon: MapPin
	},
	{
		id: "phone",
		label: "Phone",
		Icon: Phone
	},
	{
		id: "globe",
		label: "Website",
		Icon: Globe
	},
	{
		id: "qr-code",
		label: "QR Scan",
		Icon: QrCode
	},
	{
		id: "arrow-right",
		label: "Arrow",
		Icon: ArrowRight
	},
	{
		id: "chevron-right",
		label: "Chevron",
		Icon: ChevronRight
	},
	{
		id: "check-circle",
		label: "Verified",
		Icon: CircleCheck
	},
	{
		id: "play-circle",
		label: "Play",
		Icon: CirclePlay
	},
	{
		id: "heart",
		label: "Heart",
		Icon: Heart
	},
	{
		id: "thumbs-up",
		label: "Like",
		Icon: ThumbsUp
	},
	{
		id: "users",
		label: "Team",
		Icon: Users
	},
	{
		id: "trending-up",
		label: "Trending",
		Icon: TrendingUp
	},
	{
		id: "volume-2",
		label: "Audio",
		Icon: Volume2
	},
	{
		id: "bell",
		label: "Alert",
		Icon: Bell
	},
	{
		id: "camera",
		label: "Photo",
		Icon: Camera
	},
	{
		id: "compass",
		label: "Explore",
		Icon: Compass
	}
];
var ICON_MAP = new Map(BROADCAST_ICON_OPTIONS.map((item) => [item.id, item.Icon]));
var GraphicsIconRenderer = import_react.memo(({ iconName = "trophy", color = "#ffffff", strokeWidth = 2 }) => {
	const Icon = ICON_MAP.get(iconName) || Trophy;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
		className: "w-full h-full",
		style: { color },
		strokeWidth
	});
});
GraphicsIconRenderer.displayName = "GraphicsIconRenderer";
// src/components/obsGraphics/ObsGraphicsLayer.tsx
var GraphicElementContent = import_react.memo(({ element, matchId, tournamentId, isEditorPlaceholder }) => {
	const hasGradient = Boolean(element.gradient?.enabled);
	const bgAlpha = typeof element.backgroundOpacity === "number" ? element.backgroundOpacity : 1;
	const solidBg = applyColorOpacity(element.backgroundColor || "transparent", bgAlpha);
	const background = hasGradient ? formatLinearGradient(element.gradient, solidBg) : solidBg;
	const borderRadius = element.type === "shape" && (element.shapeKind === "circle" || element.shapeKind === "ellipse") ? 9999 : element.borderRadius ?? 0;
	const boxShadow = element.shadowEnabled ? `${element.shadowOffsetX ?? 0}px ${element.shadowOffsetY ?? 6}px ${element.shadowBlur ?? 16}px ${element.shadowColor || "rgba(0,0,0,0.45)"}` : void 0;
	const bStyle = element.borderStyle || "solid";
	const commonContainerStyle = {
		width: "100%",
		height: "100%",
		background,
		borderRadius,
		border: element.borderWidth && element.borderWidth > 0 ? `${element.borderWidth}px ${bStyle} ${element.borderColor || "#ffffff"}` : element.type === "shape" && (element.shapeKind === "line" || element.shapeKind === "divider") && element.strokeWidth && element.strokeWidth > 0 ? `${element.strokeWidth}px ${bStyle} ${element.borderColor || element.backgroundColor || "#ea580c"}` : void 0,
		boxShadow,
		paddingLeft: element.paddingX || 0,
		paddingRight: element.paddingX || 0,
		paddingTop: element.paddingY || 0,
		paddingBottom: element.paddingY || 0,
		marginTop: element.marginTop || 0,
		marginRight: element.marginRight || 0,
		marginBottom: element.marginBottom || 0,
		marginLeft: element.marginLeft || 0,
		overflow: "hidden",
		boxSizing: "border-box"
	};
	if (element.type === "shape") {
		if (element.shapeKind === "line" || element.shapeKind === "divider") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: {
			width: "100%",
			height: "100%",
			background: hasGradient ? formatLinearGradient(element.gradient, "#ea580c") : solidBg !== "transparent" ? solidBg : "#ea580c",
			borderRadius: 9999,
			boxShadow
		} });
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: commonContainerStyle });
	}
	if (element.type === "icon") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		style: {
			...commonContainerStyle,
			display: "flex",
			alignItems: "center",
			justifyContent: "center"
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicsIconRenderer, {
			iconName: element.iconName || "trophy",
			color: element.iconColor || "#ffffff",
			strokeWidth: element.iconStrokeWidth ?? 2
		})
	});
	if (element.type === "text") {
		const textGrad = element.gradientText?.enabled ? formatLinearGradient(element.gradientText, "#ffffff") : null;
		const decorations = [];
		if (element.underline) decorations.push("underline");
		if (element.strikethrough) decorations.push("line-through");
		const computedTextShadow = element.textShadow || (element.textShadowBlur && element.textShadowBlur > 0 ? `${element.textShadowX ?? 0}px ${element.textShadowY ?? 2}px ${element.textShadowBlur}px ${element.textShadowColor || "rgba(0,0,0,0.65)"}` : void 0);
		const textStyle = {
			fontFamily: element.fontFamily || "\"Outfit\", sans-serif",
			fontSize: element.fontSize || 28,
			fontWeight: element.fontWeight || "700",
			fontStyle: element.italic ? "italic" : "normal",
			textDecoration: decorations.length > 0 ? decorations.join(" ") : "none",
			textAlign: element.textAlign || "center",
			textTransform: element.textTransform || "none",
			direction: element.textDirection || "ltr",
			letterSpacing: typeof element.letterSpacing === "number" ? `${element.letterSpacing}px` : void 0,
			lineHeight: element.lineHeight || 1.2,
			whiteSpace: element.wordWrap === false ? "nowrap" : "pre-wrap",
			wordBreak: element.wordWrap === false ? "normal" : "break-word",
			WebkitTextStroke: element.textOutlineWidth && element.textOutlineWidth > 0 ? `${element.textOutlineWidth}px ${element.textOutlineColor || "#000000"}` : void 0,
			textShadow: computedTextShadow,
			...textGrad ? {
				backgroundImage: textGrad,
				WebkitBackgroundClip: "text",
				WebkitTextFillColor: "transparent"
			} : { color: element.fontColor || "#ffffff" }
		};
		const justifyContent = element.textAlign === "left" ? "flex-start" : element.textAlign === "right" ? "flex-end" : "center";
		const alignItems = element.verticalAlign === "top" ? "flex-start" : element.verticalAlign === "bottom" ? "flex-end" : "center";
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			style: {
				...commonContainerStyle,
				display: "flex",
				alignItems,
				justifyContent
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "w-full",
				style: textStyle,
				children: element.text || ""
			})
		});
	}
	if (element.type === "qr") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		style: commonContainerStyle,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicsQrCode, {
			element,
			matchId,
			tournamentId
		})
	});
	const safeSrc = isSafeGraphicsUrl(element.src) ? element.src : "";
	const maskStyle = getImageMaskStyles(element.imageMask, element.crop);
	const flipTransform = element.flipX || element.flipY ? `scale(${element.flipX ? -1 : 1}, ${element.flipY ? -1 : 1})` : void 0;
	const objectPosition = element.imageAlign === "top" ? "center top" : element.imageAlign === "bottom" ? "center bottom" : element.imageAlign === "left" ? "left center" : element.imageAlign === "right" ? "right center" : "center center";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		style: {
			...commonContainerStyle,
			display: "flex",
			alignItems: "center",
			justifyContent: "center"
		},
		children: safeSrc ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: safeSrc,
			alt: element.layerName || "Broadcast graphic",
			draggable: false,
			className: "w-full h-full select-none",
			style: {
				objectFit: element.objectFit || "contain",
				objectPosition,
				transform: flipTransform,
				...maskStyle
			}
		}) : isEditorPlaceholder ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full h-full flex flex-col items-center justify-center text-center border border-dashed border-slate-500/70 rounded-lg bg-slate-900/60 px-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
				children: element.type === "logo" ? "Sponsor Logo" : "Image Asset"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[10px] text-slate-400 mt-0.5",
				children: "Upload or pick from Asset Library"
			})]
		}) : null
	});
});
GraphicElementContent.displayName = "GraphicElementContent";
var ObsGraphicsLayer = import_react.memo(({ graphicsState, activeSlotsOverride, animationsPausedOverride, canvasWidth = 1920, canvasHeight = 1080, matchId, tournamentId, className = "", previewPhase, timelinePlayheadMs = null }) => {
	const rawSlots = activeSlotsOverride ?? graphicsState?.activeSlots ?? [];
	const paused = animationsPausedOverride !== void 0 ? animationsPausedOverride : Boolean(graphicsState?.animationsPaused);
	const needsClockTick = (0, import_react.useMemo)(() => rawSlots.some((s) => s.visible && (s.durationSeconds > 0 && Boolean(s.expiresAt) || (s.elements || []).some((el) => (el.animation?.startTimeMs || 0) > 0 || typeof el.animation?.endTimeMs === "number" && el.animation.endTimeMs > 0))), [rawSlots]);
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		if (!needsClockTick || paused || timelinePlayheadMs !== null) return;
		setNowMs(Date.now());
		const id = window.setInterval(() => {
			setNowMs(Date.now());
		}, 200);
		return () => window.clearInterval(id);
	}, [
		needsClockTick,
		paused,
		timelinePlayheadMs
	]);
	const visibleSlots = (0, import_react.useMemo)(() => {
		return rawSlots.filter((slot) => {
			if (!slot.visible) return false;
			if (paused || timelinePlayheadMs !== null) return true;
			if (slot.durationSeconds > 0 && slot.expiresAt) {
				const exp = new Date(slot.expiresAt).getTime();
				if (Number.isFinite(exp) && nowMs > exp + 360) return false;
			}
			return true;
		});
	}, [
		rawSlots,
		paused,
		nowMs,
		timelinePlayheadMs
	]);
	if (visibleSlots.length === 0) return null;
	const effectiveMatchId = matchId || graphicsState?.matchId;
	const effectiveTournamentId = tournamentId ?? graphicsState?.tournamentId;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `absolute inset-0 pointer-events-none overflow-hidden z-30 ${className}`,
		"aria-hidden": "true",
		children: visibleSlots.map((slot) => {
			const slotW = slot.canvasWidth || 1920;
			const slotH = slot.canvasHeight || 1080;
			const scaleX = canvasWidth / slotW;
			const scaleY = canvasHeight / slotH;
			const expMs = slot.durationSeconds > 0 && slot.expiresAt ? new Date(slot.expiresAt).getTime() : null;
			const slotExiting = previewPhase === "exit" || !paused && timelinePlayheadMs === null && expMs !== null && Number.isFinite(expMs) && nowMs >= expMs - 340;
			const slotAnimStyle = buildSlotContainerAnimationStyle({
				entryAnimation: slot.entryAnimation,
				exitAnimation: slot.exitAnimation,
				exiting: slotExiting,
				paused
			});
			const groupMap = /* @__PURE__ */ new Map();
			for (const g of slot.groups || []) groupMap.set(g.groupId, g);
			const slotElapsedMs = timelinePlayheadMs !== null ? timelinePlayheadMs : slot.startedAt ? Math.max(0, nowMs - new Date(slot.startedAt).getTime()) : 0;
			const sortedElements = [...slot.elements || []].filter((el) => {
				if (el.visible === false) return false;
				const grp = el.groupId ? groupMap.get(el.groupId) : void 0;
				if (grp && grp.visible === false) return false;
				const startMs = Math.max(0, Number(el.animation?.startTimeMs) || 0);
				const endMs = typeof el.animation?.endTimeMs === "number" && el.animation.endTimeMs > 0 ? el.animation.endTimeMs : null;
				if (timelinePlayheadMs !== null) {
					if (timelinePlayheadMs < startMs) return false;
					if (endMs !== null && timelinePlayheadMs > endMs + 340) return false;
				} else if (needsClockTick && !paused) {
					if (startMs > 0 && slotElapsedMs < startMs) return false;
					if (endMs !== null && slotElapsedMs > endMs + 340) return false;
				}
				return true;
			}).sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute top-0 left-0",
				style: {
					width: slotW,
					height: slotH,
					transform: `scale(${scaleX}, ${scaleY})`,
					transformOrigin: "top left",
					...slotAnimStyle
				},
				children: sortedElements.map((el) => {
					const grp = el.groupId ? groupMap.get(el.groupId) : void 0;
					const grpOpacity = typeof grp?.opacity === "number" ? grp.opacity : 1;
					const combinedOpacity = (typeof el.opacity === "number" ? el.opacity : 1) * grpOpacity;
					const endMs = typeof el.animation?.endTimeMs === "number" && el.animation.endTimeMs > 0 ? el.animation.endTimeMs : null;
					const elExiting = slotExiting || endMs !== null && slotElapsedMs >= endMs - (el.animation?.exitDurationMs || 340);
					const effectiveAnim = grp?.animation && el.animation?.style === "none" ? {
						...el.animation,
						...grp.animation
					} : el.animation;
					const entryExitAnim = buildElementAnimationStyle(effectiveAnim, {
						paused,
						exiting: elExiting,
						disableDelay: timelinePlayheadMs !== null
					});
					const contAnim = buildContinuousAnimationStyle(effectiveAnim, {
						paused,
						exiting: elExiting
					});
					const rot = el.rotation || 0;
					const sx = el.scaleX ?? 1;
					const sy = el.scaleY ?? 1;
					const staticTransform = rot !== 0 || sx !== 1 || sy !== 1 ? `rotate(${rot}deg) scale(${sx}, ${sy})` : void 0;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: {
							position: "absolute",
							left: el.x,
							top: el.y,
							width: el.width,
							height: el.height,
							zIndex: el.zIndex || 1,
							opacity: combinedOpacity,
							transform: staticTransform,
							transformOrigin: getAnchorTransformOrigin(el.anchorPoint)
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full h-full",
							style: entryExitAnim,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-full h-full",
								style: contAnim,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicElementContent, {
									element: el,
									matchId: effectiveMatchId,
									tournamentId: effectiveTournamentId
								})
							})
						})
					}, el.id);
				})
			}, slot.instanceId);
		})
	});
});
ObsGraphicsLayer.displayName = "ObsGraphicsLayer";
var ScaledGraphicsPreviewFrame = ({ children, canvasWidth = 1920, canvasHeight = 1080, className = "" }) => {
	const hostRef = import_react.useRef(null);
	const [scale, setScale] = (0, import_react.useState)(.4);
	(0, import_react.useEffect)(() => {
		const el = hostRef.current;
		if (!el) return;
		const measure = () => {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) setScale(Math.min(rect.width / canvasWidth, rect.height / canvasHeight));
		};
		measure();
		if (typeof ResizeObserver !== "undefined") {
			const ro = new ResizeObserver(measure);
			ro.observe(el);
			return () => ro.disconnect();
		}
		window.addEventListener("resize", measure);
		return () => window.removeEventListener("resize", measure);
	}, [canvasWidth, canvasHeight]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: hostRef,
		className: `relative overflow-hidden flex items-center justify-center ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "relative shrink-0 overflow-hidden",
			style: {
				width: canvasWidth,
				height: canvasHeight,
				transform: `scale(${scale})`,
				transformOrigin: "center center"
			},
			children
		})
	});
};
var LAYOUT_METADATA = {
	SINGLE: {
		label: "Single Full Camera",
		shortLabel: "Single",
		minCameras: 1,
		recommendedCameras: "1 camera",
		description: "Full 1920×1080 program feed from a single active camera.",
		defaultSceneName: "CAM FULL"
	},
	SPLIT_2_H: {
		label: "Split (2 Cameras)",
		shortLabel: "Split (2)",
		minCameras: 2,
		recommendedCameras: "2 cameras",
		description: "Dual side-by-side 50/50 split view (e.g., Bowler End + Batsman End).",
		defaultSceneName: "SPLIT 2 SIDE"
	},
	SPLIT_2_V: {
		label: "2-Camera Stacked Split",
		shortLabel: "2 Split (V)",
		minCameras: 2,
		recommendedCameras: "2 cameras",
		description: "Top and bottom dual stacked widescreen feeds.",
		defaultSceneName: "SPLIT 2 STACKED"
	},
	SPLIT_3: {
		label: "Triple (3 Cameras)",
		shortLabel: "Triple (3)",
		minCameras: 3,
		recommendedCameras: "3 cameras",
		description: "Main left feed (2/3 width) with 2 stacked secondary feeds on the right.",
		defaultSceneName: "SPLIT 3 VIEW"
	},
	GRID_4: {
		label: "Quad (4 Cameras)",
		shortLabel: "Quad (4)",
		minCameras: 4,
		recommendedCameras: "4 cameras",
		description: "Symmetric 2×2 quad wall across the 1920×1080 broadcast frame.",
		defaultSceneName: "GRID 4 QUAD"
	},
	GRID_5: {
		label: "5-Cam (5 Cameras)",
		shortLabel: "5-Cam",
		minCameras: 5,
		recommendedCameras: "5 cameras",
		description: "Balanced 5-camera showcase: 2 primary feeds on top, 3 angles along bottom.",
		defaultSceneName: "GRID 5 CAM"
	},
	GRID_6: {
		label: "6-Cam (6 Cameras)",
		shortLabel: "6-Cam",
		minCameras: 6,
		recommendedCameras: "6 cameras",
		description: "Full 3×2 6-camera broadcast wall across the 1920×1080 frame.",
		defaultSceneName: "GRID 6 CAM"
	},
	GRID_8: {
		label: "8-Cam (8 Cameras)",
		shortLabel: "8-Cam",
		minCameras: 8,
		recommendedCameras: "8 cameras",
		description: "Compact 4×2 8-camera broadcast wall across the 1920×1080 frame.",
		defaultSceneName: "GRID 8 CAM"
	},
	PIP: {
		label: "Picture-in-Picture (PiP)",
		shortLabel: "PiP",
		minCameras: 2,
		recommendedCameras: "2 cameras",
		description: "Fullscreen primary camera with an adjustable corner inset camera.",
		defaultSceneName: "PIP OVERLAY"
	},
	MAIN_PLUS_SECONDARY: {
		label: "Main Camera + Secondary Strip",
		shortLabel: "Main + N",
		minCameras: 2,
		recommendedCameras: "2–8 cameras",
		description: "Large primary feed with all selected secondary cameras tiled along the right rail.",
		defaultSceneName: "MAIN + SECONDARY"
	},
	DYNAMIC_GRID: {
		label: "Dynamic Multi-Camera Grid",
		shortLabel: "N-Cam Grid",
		minCameras: 1,
		recommendedCameras: "Any N cameras",
		description: "Automatically balances rows and columns for 2–8 cameras.",
		defaultSceneName: "MULTI CAM GRID"
	},
	SPORT_BROADCAST: {
		label: "Sport Broadcast + Scoreboard",
		shortLabel: "Sport Broadcast",
		minCameras: 1,
		recommendedCameras: "1–8 cameras",
		description: "Live sport production scene combining camera feed(s) with MaidanLive scoreboard.",
		defaultSceneName: "SPORT BROADCAST"
	}
};
function getLayoutSlotCount(layoutType, availableCount = 1) {
	switch (layoutType) {
		case "SINGLE": return 1;
		case "SPLIT_2_H":
		case "SPLIT_2_V":
		case "PIP": return 2;
		case "SPLIT_3": return 3;
		case "GRID_4": return 4;
		case "GRID_5": return 5;
		case "GRID_6": return 6;
		case "GRID_8": return 8;
		default: return Math.max(1, Math.min(8, availableCount || 1));
	}
}
function computeObsLayoutBoxes(layoutType, cameraIds, mainCameraId = "", canvasWidth = 1920, canvasHeight = 1080, options = {}) {
	const uniqueIds = Array.from(new Set(cameraIds.filter(Boolean))).slice(0, 8);
	if (uniqueIds.length === 0) return [];
	if (layoutType === "SINGLE") return [{
		cameraId: mainCameraId && uniqueIds.includes(mainCameraId) ? mainCameraId : uniqueIds[0],
		slotIndex: 0,
		role: "main",
		x: 0,
		y: 0,
		width: canvasWidth,
		height: canvasHeight
	}];
	if (layoutType === "PIP") {
		const primary = mainCameraId && uniqueIds.includes(mainCameraId) ? mainCameraId : uniqueIds[0];
		const secondary = uniqueIds.find((id) => id !== primary);
		if (!secondary) return [{
			cameraId: primary,
			slotIndex: 0,
			role: "main",
			x: 0,
			y: 0,
			width: canvasWidth,
			height: canvasHeight
		}];
		const sizeRatioMap = {
			small: .22,
			medium: .28,
			large: .34
		};
		const pipSize = options.pipSize || "medium";
		const pipPosition = options.pipPosition || "bottom-right";
		const widthRatio = sizeRatioMap[pipSize] ?? .28;
		const insetW = Math.round(canvasWidth * widthRatio);
		const insetH = Math.round(insetW * 9 / 16);
		const marginX = Math.round(canvasWidth * .025);
		const topMargin = Math.round(canvasHeight * .044);
		const bottomMargin = Math.round(canvasHeight * .125);
		const x = pipPosition.endsWith("right") ? canvasWidth - insetW - marginX : marginX;
		const y = pipPosition.startsWith("bottom") ? canvasHeight - insetH - bottomMargin : topMargin;
		return [{
			cameraId: primary,
			slotIndex: 0,
			role: "main",
			x: 0,
			y: 0,
			width: canvasWidth,
			height: canvasHeight
		}, {
			cameraId: secondary,
			slotIndex: 1,
			role: "secondary",
			x,
			y,
			width: insetW,
			height: insetH
		}];
	}
	if (layoutType === "SPLIT_2_H" && uniqueIds.length >= 2) {
		const halfW = Math.floor(canvasWidth / 2);
		return uniqueIds.slice(0, 2).map((camId, idx) => ({
			cameraId: camId,
			slotIndex: idx,
			role: idx === 0 ? "main" : "secondary",
			x: idx * halfW,
			y: 0,
			width: idx === 1 ? canvasWidth - halfW : halfW,
			height: canvasHeight
		}));
	}
	if (layoutType === "SPLIT_2_V" && uniqueIds.length >= 2) {
		const halfH = Math.floor(canvasHeight / 2);
		return uniqueIds.slice(0, 2).map((camId, idx) => ({
			cameraId: camId,
			slotIndex: idx,
			role: idx === 0 ? "main" : "secondary",
			x: 0,
			y: idx * halfH,
			width: canvasWidth,
			height: idx === 1 ? canvasHeight - halfH : halfH
		}));
	}
	if (layoutType === "SPLIT_3" && uniqueIds.length >= 3) {
		const tripleIds = uniqueIds.slice(0, 3);
		const primary = mainCameraId && tripleIds.includes(mainCameraId) ? mainCameraId : tripleIds[0];
		const secondaries = tripleIds.filter((id) => id !== primary);
		const mainW = Math.round(canvasWidth * .6667);
		const sideW = canvasWidth - mainW;
		const sideH = Math.floor(canvasHeight / 2);
		return [
			{
				cameraId: primary,
				slotIndex: 0,
				role: "main",
				x: 0,
				y: 0,
				width: mainW,
				height: canvasHeight
			},
			{
				cameraId: secondaries[0],
				slotIndex: 1,
				role: "secondary",
				x: mainW,
				y: 0,
				width: sideW,
				height: sideH
			},
			{
				cameraId: secondaries[1],
				slotIndex: 2,
				role: "secondary",
				x: mainW,
				y: sideH,
				width: sideW,
				height: canvasHeight - sideH
			}
		];
	}
	if (layoutType === "GRID_4" && uniqueIds.length >= 4) {
		const w = Math.floor(canvasWidth / 2);
		const h = Math.floor(canvasHeight / 2);
		return uniqueIds.slice(0, 4).map((camId, idx) => {
			const col = idx % 2;
			const row = Math.floor(idx / 2);
			return {
				cameraId: camId,
				slotIndex: idx,
				role: "grid",
				x: col * w,
				y: row * h,
				width: col === 1 ? canvasWidth - w : w,
				height: row === 1 ? canvasHeight - h : h
			};
		});
	}
	if (layoutType === "GRID_5" && uniqueIds.length >= 5) {
		const five = uniqueIds.slice(0, 5);
		const topW = Math.floor(canvasWidth / 2);
		const topH = Math.floor(canvasHeight / 2);
		const botW = Math.floor(canvasWidth / 3);
		const botH = canvasHeight - topH;
		return [
			{
				cameraId: five[0],
				slotIndex: 0,
				role: "main",
				x: 0,
				y: 0,
				width: topW,
				height: topH
			},
			{
				cameraId: five[1],
				slotIndex: 1,
				role: "secondary",
				x: topW,
				y: 0,
				width: canvasWidth - topW,
				height: topH
			},
			{
				cameraId: five[2],
				slotIndex: 2,
				role: "grid",
				x: 0,
				y: topH,
				width: botW,
				height: botH
			},
			{
				cameraId: five[3],
				slotIndex: 3,
				role: "grid",
				x: botW,
				y: topH,
				width: botW,
				height: botH
			},
			{
				cameraId: five[4],
				slotIndex: 4,
				role: "grid",
				x: botW * 2,
				y: topH,
				width: canvasWidth - botW * 2,
				height: botH
			}
		];
	}
	if (layoutType === "GRID_6" && uniqueIds.length >= 6) {
		const six = uniqueIds.slice(0, 6);
		const colW = Math.floor(canvasWidth / 3);
		const rowH = Math.floor(canvasHeight / 2);
		return six.map((camId, idx) => {
			const col = idx % 3;
			const row = Math.floor(idx / 3);
			return {
				cameraId: camId,
				slotIndex: idx,
				role: "grid",
				x: col * colW,
				y: row * rowH,
				width: col === 2 ? canvasWidth - colW * 2 : colW,
				height: row === 1 ? canvasHeight - rowH : rowH
			};
		});
	}
	if (layoutType === "GRID_8" && uniqueIds.length >= 8) {
		const eight = uniqueIds.slice(0, 8);
		const colW = Math.floor(canvasWidth / 4);
		const rowH = Math.floor(canvasHeight / 2);
		return eight.map((camId, idx) => {
			const col = idx % 4;
			const row = Math.floor(idx / 4);
			return {
				cameraId: camId,
				slotIndex: idx,
				role: "grid",
				x: col * colW,
				y: row * rowH,
				width: col === 3 ? canvasWidth - colW * 3 : colW,
				height: row === 1 ? canvasHeight - rowH : rowH
			};
		});
	}
	if (layoutType === "MAIN_PLUS_SECONDARY" || layoutType === "SPORT_BROADCAST" && uniqueIds.length >= 2) {
		const primary = mainCameraId && uniqueIds.includes(mainCameraId) ? mainCameraId : uniqueIds[0];
		const secondaries = uniqueIds.filter((id) => id !== primary);
		if (secondaries.length === 0) return [{
			cameraId: primary,
			slotIndex: 0,
			role: "main",
			x: 0,
			y: 0,
			width: canvasWidth,
			height: canvasHeight
		}];
		const mainRatio = secondaries.length > 4 ? .62 : .72;
		const mainW = Math.round(canvasWidth * mainRatio);
		const sideAreaW = canvasWidth - mainW;
		const sideCols = secondaries.length > 4 ? 2 : 1;
		const sideRows = Math.ceil(secondaries.length / sideCols);
		const tileW = Math.floor(sideAreaW / sideCols);
		const tileH = Math.floor(canvasHeight / sideRows);
		const boxes = [{
			cameraId: primary,
			slotIndex: 0,
			role: "main",
			x: 0,
			y: 0,
			width: mainW,
			height: canvasHeight
		}];
		secondaries.forEach((camId, idx) => {
			const col = idx % sideCols;
			const row = Math.floor(idx / sideCols);
			boxes.push({
				cameraId: camId,
				slotIndex: idx + 1,
				role: "secondary",
				x: mainW + col * tileW,
				y: row * tileH,
				width: col === sideCols - 1 ? sideAreaW - col * tileW : tileW,
				height: row === sideRows - 1 ? canvasHeight - row * tileH : tileH
			});
		});
		return boxes;
	}
	if (layoutType === "SPORT_BROADCAST") return [{
		cameraId: mainCameraId && uniqueIds.includes(mainCameraId) ? mainCameraId : uniqueIds[0],
		slotIndex: 0,
		role: "main",
		x: 0,
		y: 0,
		width: canvasWidth,
		height: canvasHeight
	}];
	const count = uniqueIds.length;
	const cols = Math.ceil(Math.sqrt(count));
	const rows = Math.ceil(count / cols);
	const cellW = Math.floor(canvasWidth / cols);
	const cellH = Math.floor(canvasHeight / rows);
	return uniqueIds.map((camId, idx) => {
		const col = idx % cols;
		const row = Math.floor(idx / cols);
		return {
			cameraId: camId,
			slotIndex: idx,
			role: "grid",
			x: col * cellW,
			y: row * cellH,
			width: col === cols - 1 ? canvasWidth - col * cellW : cellW,
			height: row === rows - 1 ? canvasHeight - row * cellH : cellH
		};
	});
}
function mergeAxisIntervals(entries) {
	const byCoord = /* @__PURE__ */ new Map();
	for (const item of entries) {
		if (item.end <= item.start) continue;
		const snapped = Math.round(item.coord);
		let matchedKey = null;
		for (const key of byCoord.keys()) if (Math.abs(key - snapped) <= 2) {
			matchedKey = key;
			break;
		}
		const targetKey = matchedKey !== null ? matchedKey : snapped;
		const bucket = byCoord.get(targetKey) || [];
		bucket.push({
			start: Math.round(item.start),
			end: Math.round(item.end)
		});
		byCoord.set(targetKey, bucket);
	}
	const merged = [];
	for (const [coord, intervals] of byCoord.entries()) {
		const sorted = [...intervals].sort((a, b) => a.start - b.start);
		let current = { ...sorted[0] };
		for (let i = 1; i < sorted.length; i++) {
			const next = sorted[i];
			if (next.start <= current.end + 2) current.end = Math.max(current.end, next.end);
			else {
				merged.push({
					coord,
					start: current.start,
					end: current.end
				});
				current = { ...next };
			}
		}
		merged.push({
			coord,
			start: current.start,
			end: current.end
		});
	}
	return merged;
}
/**
* Computes crisp internal split borders / separators for multi-camera OBS compositions.
* Always returns [] when fullscreen SINGLE camera is active.
*/
function computeObsLayoutBorderSegments(layoutType, boxes, canvasWidth = 1920, canvasHeight = 1080) {
	if (layoutType === "SINGLE" || boxes.length <= 1) return [];
	if (layoutType === "PIP") {
		const secondary = boxes.find((b) => b.role === "secondary") || boxes[1];
		if (!secondary) return [];
		return [{
			id: "pip-frame",
			x: secondary.x,
			y: secondary.y,
			width: secondary.width,
			height: secondary.height,
			orientation: "box"
		}];
	}
	const rawVertical = [];
	const rawHorizontal = [];
	for (const box of boxes) {
		const left = box.x;
		const right = box.x + box.width;
		const top = box.y;
		const bottom = box.y + box.height;
		if (left > 2 && left < canvasWidth - 2) rawVertical.push({
			coord: left,
			start: top,
			end: bottom
		});
		if (right > 2 && right < canvasWidth - 2) rawVertical.push({
			coord: right,
			start: top,
			end: bottom
		});
		if (top > 2 && top < canvasHeight - 2) rawHorizontal.push({
			coord: top,
			start: left,
			end: right
		});
		if (bottom > 2 && bottom < canvasHeight - 2) rawHorizontal.push({
			coord: bottom,
			start: left,
			end: right
		});
	}
	const mergedVertical = mergeAxisIntervals(rawVertical);
	const mergedHorizontal = mergeAxisIntervals(rawHorizontal);
	const segments = [];
	mergedVertical.forEach((seg, idx) => {
		segments.push({
			id: `v-${idx}-${seg.coord}`,
			x: seg.coord,
			y: seg.start,
			width: 2,
			height: seg.end - seg.start,
			orientation: "vertical"
		});
	});
	mergedHorizontal.forEach((seg, idx) => {
		segments.push({
			id: `h-${idx}-${seg.coord}`,
			x: seg.start,
			y: seg.coord,
			width: seg.end - seg.start,
			height: 2,
			orientation: "horizontal"
		});
	});
	return segments;
}
export { GraphicElementContent as a, BROADCAST_ICON_OPTIONS as c, hexFromColor as d, isSafeGraphicsUrl as f, getLayoutSlotCount as i, formatSlotRemainingLabel as l, computeObsLayoutBorderSegments as n, ObsGraphicsLayer as o, rgbFromColor as p, computeObsLayoutBoxes as r, ScaledGraphicsPreviewFrame as s, LAYOUT_METADATA as t, getAnchorTransformOrigin as u };
