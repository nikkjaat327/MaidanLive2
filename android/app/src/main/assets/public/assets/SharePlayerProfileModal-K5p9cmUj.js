import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { Qt as require_browser, d as Modal, w as player_card_kabaddi_1797860701866_default } from "./index-DPk2Ckn0.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, Ir as Copy, Or as Download, Ot as QrCode, li as Check, lt as Share2, ot as ShieldCheck } from "./icons-vendor-BrH_wgPl.js";
import { y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { a as shareNativeOrWeb, n as saveBase64OrDataUrl, t as openExternalUrl } from "./fileAndShareService-YtZAx3M0.js";
import { f as buildVerifiedPlayerUrl } from "./shareUrl-DbZ8Pzn8.js";
import { t as player_card_cricket_1797860700148_default } from "./player_card_cricket_1797860700148-BXYQBQqS.js";
import { n as player_card_volleyball_clean_1797860811151_default, t as player_card_football_clean_1797860812873_default } from "./player_card_football_clean_1797860812873-CstiKYI7.js";
// src/components/players/SportCardBackdrop.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ARTWORK_MAP = {
	kabaddi: player_card_kabaddi_1797860701866_default,
	cricket: player_card_cricket_1797860700148_default,
	football: player_card_football_clean_1797860812873_default,
	volleyball: player_card_volleyball_clean_1797860811151_default
};
function resolveArtworkKey(sportName) {
	const s = sportName.toLowerCase();
	if (s.includes("kabaddi")) return "kabaddi";
	if (s.includes("volley")) return "volleyball";
	if (s.includes("football") || s.includes("soccer")) return "football";
	if (s.includes("cricket")) return "cricket";
	return null;
}
function ExtraSportGlyph({ sportName, className = "" }) {
	const s = sportName.toLowerCase();
	if (s.includes("badminton")) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 64 64",
		fill: "currentColor",
		"aria-hidden": "true",
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "32",
			cy: "50",
			r: "6"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M26 44L14 14l10 6 8-10 8 10 10-6-12 30H26z" })]
	});
	if (s.includes("basket")) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 64 64",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "4",
		"aria-hidden": "true",
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "32",
			cy: "32",
			r: "22"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10 32h44M32 10v44M16 16c8 8 8 24 0 32M48 16c-8 8-8 24 0 32" })]
	});
	if (s.includes("hockey")) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 64 64",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "5",
		strokeLinecap: "round",
		"aria-hidden": "true",
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M44 10L24 48c-2 4-8 6-12 2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "48",
			cy: "48",
			r: "6",
			fill: "currentColor",
			stroke: "none"
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 64 64",
		fill: "currentColor",
		"aria-hidden": "true",
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "32",
			cy: "16",
			r: "8"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M20 56l6-18-6-8 12-8 12 8-6 8 6 18h-7l-5-14-5 14h-7z" })]
	});
}
var SportCardBackdrop = (0, import_react.memo)(function SportCardBackdrop({ sports, fallbackSport }) {
	const { artworkKeys, extraSports } = (0, import_react.useMemo)(() => {
		const names = sports.map((s) => String(s.sportName || "").trim()).filter(Boolean);
		if (names.length === 0 && fallbackSport) names.push(fallbackSport.trim());
		const keys = [];
		const extras = [];
		const seenExtras = /* @__PURE__ */ new Set();
		for (const n of names) {
			const k = resolveArtworkKey(n);
			if (k) {
				if (!keys.includes(k)) keys.push(k);
			} else {
				const lk = n.toLowerCase();
				if (!seenExtras.has(lk)) {
					seenExtras.add(lk);
					extras.push(n);
				}
			}
		}
		return {
			artworkKeys: keys,
			extraSports: extras
		};
	}, [sports, fallbackSport]);
	const primaryKey = artworkKeys[0] || null;
	const secondaryKeys = artworkKeys.slice(1);
	const isMulti = secondaryKeys.length > 0 || extraSports.length > 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"aria-hidden": "true",
		className: "pointer-events-none absolute inset-0 overflow-hidden",
		children: [
			primaryKey ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: ARTWORK_MAP[primaryKey],
				alt: "",
				className: `absolute inset-0 w-full h-full object-cover ${isMulti ? "object-[108%_center]" : "object-right"}`
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute inset-0",
				style: { background: "radial-gradient(circle at 82% 45%, #10b981 0%, #059669 32%, #064e3b 72%, #022c22 100%)" },
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 600 260",
					preserveAspectRatio: "none",
					className: "absolute inset-x-0 bottom-0 h-28 w-full opacity-35",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M0,180 C150,120 300,230 600,150 L600,260 L0,260 Z",
						fill: "rgba(52,211,153,0.45)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M0,210 C200,150 400,250 600,185 L600,260 L0,260 Z",
						fill: "rgba(110,231,183,0.28)"
					})]
				})
			}),
			secondaryKeys.map((key, idx) => {
				const rightOffsets = [
					"right-[22%]",
					"right-[40%]",
					"right-[56%]"
				];
				const widths = [
					"w-[58%]",
					"w-[50%]",
					"w-[44%]"
				];
				const rightClass = rightOffsets[idx] || "right-[30%]";
				const widthClass = widths[idx] || "w-[48%]";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: ARTWORK_MAP[key],
					alt: "",
					style: {
						WebkitMaskImage: "linear-gradient(to left, transparent 0%, black 22%, black 72%, transparent 100%)",
						maskImage: "linear-gradient(to left, transparent 0%, black 22%, black 72%, transparent 100%)"
					},
					className: `absolute inset-y-0 ${rightClass} ${widthClass} h-full object-cover object-right mix-blend-multiply opacity-75`
				}, key);
			}),
			extraSports.slice(0, primaryKey ? 2 : 3).map((sportName, idx) => {
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExtraSportGlyph, {
					sportName,
					className: `absolute text-[#022417]/60 ${primaryKey ? idx === 0 ? "right-[28%] bottom-5 w-20 h-20 sm:w-24 sm:h-24" : "right-[48%] bottom-5 w-16 h-16 sm:w-20 sm:h-20" : idx === 0 ? "right-5 top-1/2 -translate-y-1/2 w-28 h-28 sm:w-36 sm:h-36" : idx === 1 ? "right-[30%] bottom-5 w-20 h-20 sm:w-24 sm:h-24" : "right-[50%] bottom-6 w-16 h-16 sm:w-20 sm:h-20"}`
				}, sportName);
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-r from-[#022417]/88 via-[#033221]/45 to-transparent" })
		]
	});
});
// src/components/players/SharePlayerProfileModal.tsx
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var CARD_W = 1200;
var CARD_H = 1090;
var NAVY = "#0F223D";
var NAVY_DARK = "#0B162B";
var NAVY_BADGE = "#3D4F69";
var ORANGE = "#FF6B00";
var ORANGE_SOFT = "#FFEEDE";
var ORANGE_PILL = "#FFD9B3";
var SLATE = "#5C6C80";
var BORDER = "#E3E9F0";
var GREEN = "#16A34A";
function loadImage(src) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => resolve(img);
		img.onerror = () => reject(/* @__PURE__ */ new Error("Image load error"));
		img.src = src;
	});
}
function drawRoundedRect(ctx, x, y, w, h, r) {
	const radius = Math.min(r, w / 2, h / 2);
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.lineTo(x + w - radius, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
	ctx.lineTo(x + w, y + h - radius);
	ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
	ctx.lineTo(x + radius, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
	ctx.lineTo(x, y + radius);
	ctx.quadraticCurveTo(x, y, x + radius, y);
	ctx.closePath();
}
function drawCoverImage(ctx, img, dx, dy, dw, dh, focalY = .25) {
	const iw = img.naturalWidth || img.width;
	const ih = img.naturalHeight || img.height;
	if (!iw || !ih) return;
	const scale = Math.max(dw / iw, dh / ih);
	const sw = dw / scale;
	const sh = dh / scale;
	const sx = (iw - sw) / 2;
	const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * focalY));
	ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}
function formatDateShort(raw) {
	if (!raw) return "";
	const str = String(raw).trim();
	if (!str) return "";
	const d = /^\d{4}-\d{2}-\d{2}$/.test(str) ? /* @__PURE__ */ new Date(`${str}T00:00:00`) : new Date(str);
	if (Number.isNaN(d.getTime())) return str;
	return `${String(d.getDate()).padStart(2, "0")} ${d.toLocaleString("en-US", { month: "short" })} ${d.getFullYear()}`;
}
function fitFontText(ctx, text, maxWidth, weight, startSize, minSize, family = "Inter, system-ui, -apple-system, sans-serif") {
	let size = startSize;
	while (size >= minSize) {
		ctx.font = `${weight} ${size}px ${family}`;
		if (ctx.measureText(text).width <= maxWidth) return {
			size,
			text
		};
		size -= 2;
	}
	ctx.font = `${weight} ${minSize}px ${family}`;
	let trimmed = text;
	while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) trimmed = trimmed.slice(0, -1);
	return {
		size: minSize,
		text: trimmed === text ? text : `${trimmed}…`
	};
}
function drawOrangeCircleIcon(ctx, cx, cy, r, bgColor = ORANGE_SOFT) {
	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fillStyle = bgColor;
	ctx.fill();
	ctx.restore();
}
function drawIdBadgeIcon(ctx, x, y, s) {
	ctx.save();
	ctx.strokeStyle = "#FFFFFF";
	ctx.lineWidth = 3;
	drawRoundedRect(ctx, x, y, s, s, 6);
	ctx.stroke();
	ctx.fillStyle = "#FFFFFF";
	ctx.beginPath();
	ctx.arc(x + s / 2, y + s * .38, s * .16, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(x + s / 2, y + s * .86, s * .28, Math.PI * 1.15, Math.PI * 1.85);
	ctx.fill();
	ctx.restore();
}
function drawVerifiedOrangeBadge(ctx, cx, cy, r) {
	ctx.save();
	const lobes = 10;
	ctx.beginPath();
	for (let i = 0; i <= 20; i++) {
		const angle = i * Math.PI / lobes - Math.PI / 2;
		const rad = i % 2 === 0 ? r : r * .84;
		const px = cx + Math.cos(angle) * rad;
		const py = cy + Math.sin(angle) * rad;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.fillStyle = ORANGE;
	ctx.fill();
	ctx.strokeStyle = "#FFFFFF";
	ctx.lineWidth = r * .22;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.beginPath();
	ctx.moveTo(cx - r * .36, cy + r * .02);
	ctx.lineTo(cx - r * .1, cy + r * .28);
	ctx.lineTo(cx + r * .38, cy - r * .24);
	ctx.stroke();
	ctx.restore();
}
function drawUserIcon(ctx, cx, cy, s, color) {
	ctx.save();
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.arc(cx, cy - s * .22, s * .24, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(cx - s * .42, cy + s * .46);
	ctx.quadraticCurveTo(cx - s * .42, cy + s * .08, cx, cy + s * .08);
	ctx.quadraticCurveTo(cx + s * .42, cy + s * .08, cx + s * .42, cy + s * .46);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}
function drawCalendarIcon(ctx, x, y, s, color) {
	ctx.save();
	ctx.strokeStyle = color;
	ctx.lineWidth = 3.2;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	drawRoundedRect(ctx, x, y + s * .15, s, s * .85, 6);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x + s * .28, y);
	ctx.lineTo(x + s * .28, y + s * .24);
	ctx.moveTo(x + s * .72, y);
	ctx.lineTo(x + s * .72, y + s * .24);
	ctx.moveTo(x, y + s * .44);
	ctx.lineTo(x + s, y + s * .44);
	ctx.stroke();
	ctx.restore();
}
function drawGenderIcon(ctx, cx, cy, s, color, gender = "") {
	ctx.save();
	ctx.strokeStyle = color;
	ctx.lineWidth = 3.2;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	const r = s * .28;
	const g = gender.trim().toLowerCase();
	const isFemale = g === "female" || g === "woman" || g === "girl" || g === "f";
	const isMale = g === "male" || g === "man" || g === "boy" || g === "m";
	if (isFemale) {
		const ccx = cx;
		const ccy = cy - s * .12;
		ctx.beginPath();
		ctx.arc(ccx, ccy, r, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(ccx, ccy + r);
		ctx.lineTo(ccx, ccy + r * 2.15);
		ctx.moveTo(ccx - r * .55, ccy + r * 1.62);
		ctx.lineTo(ccx + r * .55, ccy + r * 1.62);
		ctx.stroke();
	} else if (isMale) {
		const ccx = cx - s * .08;
		const ccy = cy + s * .08;
		ctx.beginPath();
		ctx.arc(ccx, ccy, r, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(ccx + r * .7, ccy - r * .7);
		ctx.lineTo(ccx + r * 1.65, ccy - r * 1.65);
		ctx.moveTo(ccx + r * 1.1, ccy - r * 1.65);
		ctx.lineTo(ccx + r * 1.65, ccy - r * 1.65);
		ctx.lineTo(ccx + r * 1.65, ccy - r * 1.1);
		ctx.stroke();
	} else {
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(cx + r * .7, cy - r * .7);
		ctx.lineTo(cx + r * 1.55, cy - r * 1.55);
		ctx.moveTo(cx + r * 1.05, cy - r * 1.55);
		ctx.lineTo(cx + r * 1.55, cy - r * 1.55);
		ctx.lineTo(cx + r * 1.55, cy - r * 1.05);
		ctx.moveTo(cx, cy + r);
		ctx.lineTo(cx, cy + r * 1.9);
		ctx.moveTo(cx - r * .45, cy + r * 1.5);
		ctx.lineTo(cx + r * .45, cy + r * 1.5);
		ctx.stroke();
	}
	ctx.restore();
}
function drawPinIcon(ctx, cx, cy, s, color) {
	ctx.save();
	ctx.strokeStyle = color;
	ctx.lineWidth = 3.2;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.beginPath();
	ctx.arc(cx, cy - s * .14, s * .34, Math.PI, 0, false);
	ctx.quadraticCurveTo(cx + s * .34, cy + s * .2, cx, cy + s * .48);
	ctx.quadraticCurveTo(cx - s * .34, cy + s * .2, cx - s * .34, cy - s * .14);
	ctx.closePath();
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(cx, cy - s * .14, s * .12, 0, Math.PI * 2);
	ctx.stroke();
	ctx.restore();
}
function drawSportBallIcon(ctx, cx, cy, r, sportName) {
	ctx.save();
	ctx.strokeStyle = ORANGE;
	ctx.fillStyle = ORANGE;
	ctx.lineWidth = 3;
	const s = sportName.toLowerCase();
	if (s.includes("kabaddi")) {
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(cx + r * .14, cy - r * .36, r * .18, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.moveTo(cx - r * .45, cy + r * .04);
		ctx.lineTo(cx + r * .08, cy - r * .06);
		ctx.lineTo(cx + r * .52, cy + r * .16);
		ctx.moveTo(cx + r * .05, cy - r * .04);
		ctx.lineTo(cx - r * .24, cy + r * .48);
		ctx.moveTo(cx + r * .05, cy + r * .06);
		ctx.lineTo(cx + r * .36, cy + r * .52);
		ctx.stroke();
	} else if (s.includes("badminton")) {
		ctx.beginPath();
		ctx.arc(cx, cy + r * .52, r * .24, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.moveTo(cx - r * .2, cy + r * .36);
		ctx.lineTo(cx - r * .62, cy - r * .56);
		ctx.lineTo(cx, cy - r * .32);
		ctx.lineTo(cx + r * .62, cy - r * .56);
		ctx.lineTo(cx + r * .2, cy + r * .36);
		ctx.closePath();
		ctx.stroke();
	} else if (s.includes("cricket")) {
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(cx - r * .4, cy, r * .9, -.75, .75);
		ctx.stroke();
		ctx.setLineDash([3, 3]);
		ctx.beginPath();
		ctx.arc(cx + r * .35, cy, r * .9, Math.PI - .75, Math.PI + .75);
		ctx.stroke();
		ctx.setLineDash([]);
	} else if (s.includes("volley")) {
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(cx - r, cy);
		ctx.quadraticCurveTo(cx, cy - r * .5, cx + r, cy);
		ctx.moveTo(cx, cy - r);
		ctx.quadraticCurveTo(cx + r * .4, cy, cx - r * .3, cy + r * .95);
		ctx.stroke();
	} else if (s.includes("basket")) {
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo(cx - r, cy);
		ctx.lineTo(cx + r, cy);
		ctx.moveTo(cx, cy - r);
		ctx.lineTo(cx, cy + r);
		ctx.stroke();
	} else if (s.includes("hockey")) {
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.moveTo(cx + r * .4, cy - r * .8);
		ctx.lineTo(cx - r * .28, cy + r * .55);
		ctx.quadraticCurveTo(cx - r * .5, cy + r * .85, cx - r * .8, cy + r * .5);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(cx + r * .48, cy + r * .55, r * .22, 0, Math.PI * 2);
		ctx.fill();
	} else {
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.stroke();
		const pr = r * .42;
		ctx.beginPath();
		for (let i = 0; i < 5; i++) {
			const a = i * 2 * Math.PI / 5 - Math.PI / 2;
			const px = cx + Math.cos(a) * pr;
			const py = cy + Math.sin(a) * pr;
			if (i === 0) ctx.moveTo(px, py);
			else ctx.lineTo(px, py);
		}
		ctx.closePath();
		ctx.stroke();
		for (let i = 0; i < 5; i++) {
			const a = i * 2 * Math.PI / 5 - Math.PI / 2;
			ctx.beginPath();
			ctx.moveTo(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr);
			ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
			ctx.stroke();
		}
	}
	ctx.restore();
}
function drawJerseyIcon(ctx, cx, cy, s) {
	ctx.save();
	ctx.strokeStyle = ORANGE;
	ctx.lineWidth = 3;
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	const w = s * .52;
	ctx.beginPath();
	ctx.moveTo(cx - w * .35, cy - s * .42);
	ctx.quadraticCurveTo(cx, cy - s * .2, cx + w * .35, cy - s * .42);
	ctx.lineTo(cx + w * .95, cy - s * .2);
	ctx.lineTo(cx + w * .72, cy + s * .08);
	ctx.lineTo(cx + w * .5, cy - s * .04);
	ctx.lineTo(cx + w * .5, cy + s * .44);
	ctx.lineTo(cx - w * .5, cy + s * .44);
	ctx.lineTo(cx - w * .5, cy - s * .04);
	ctx.lineTo(cx - w * .72, cy + s * .08);
	ctx.lineTo(cx - w * .95, cy - s * .2);
	ctx.closePath();
	ctx.stroke();
	ctx.restore();
}
function drawCleatIcon(ctx, cx, cy, s) {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(-.42);
	ctx.strokeStyle = ORANGE;
	ctx.lineWidth = 3;
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	ctx.beginPath();
	ctx.moveTo(-s * .46, s * .16);
	ctx.lineTo(s * .48, s * .16);
	ctx.quadraticCurveTo(s * .54, s * .02, s * .34, -s * .06);
	ctx.lineTo(s * .04, -s * .18);
	ctx.lineTo(-s * .12, -s * .34);
	ctx.lineTo(-s * .36, -s * .24);
	ctx.lineTo(-s * .46, s * .16);
	ctx.closePath();
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(-s * .34, s * .16);
	ctx.lineTo(-s * .34, s * .28);
	ctx.moveTo(-s * .08, s * .16);
	ctx.lineTo(-s * .08, s * .28);
	ctx.moveTo(s * .24, s * .16);
	ctx.lineTo(s * .24, s * .28);
	ctx.stroke();
	ctx.restore();
}
function drawVerticalArrowIcon(ctx, cx, cy, s) {
	ctx.save();
	ctx.strokeStyle = ORANGE;
	ctx.lineWidth = 3.2;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	const h = s * .44;
	ctx.beginPath();
	ctx.moveTo(cx, cy - h);
	ctx.lineTo(cx, cy + h);
	ctx.moveTo(cx - s * .22, cy - h + s * .2);
	ctx.lineTo(cx, cy - h);
	ctx.lineTo(cx + s * .22, cy - h + s * .2);
	ctx.moveTo(cx - s * .22, cy + h - s * .2);
	ctx.lineTo(cx, cy + h);
	ctx.lineTo(cx + s * .22, cy + h - s * .2);
	ctx.stroke();
	ctx.restore();
}
function drawScaleWeightIcon(ctx, x, y, s) {
	ctx.save();
	ctx.strokeStyle = ORANGE;
	ctx.lineWidth = 3;
	drawRoundedRect(ctx, x, y, s, s, 8);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(x + s / 2, y + s * .36, s * .22, Math.PI * 1.15, Math.PI * 1.85);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(x + s / 2, y + s * .36);
	ctx.lineTo(x + s * .62, y + s * .24);
	ctx.stroke();
	ctx.restore();
}
function drawGreenShieldIcon(ctx, cx, cy, s, color, showCheck = true) {
	ctx.save();
	ctx.strokeStyle = color;
	ctx.lineWidth = 4;
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	ctx.beginPath();
	ctx.moveTo(cx, cy - s * .5);
	ctx.lineTo(cx + s * .44, cy - s * .32);
	ctx.lineTo(cx + s * .42, cy + s * .08);
	ctx.quadraticCurveTo(cx + s * .32, cy + s * .4, cx, cy + s * .54);
	ctx.quadraticCurveTo(cx - s * .32, cy + s * .4, cx - s * .42, cy + s * .08);
	ctx.lineTo(cx - s * .44, cy - s * .32);
	ctx.closePath();
	ctx.stroke();
	if (showCheck) {
		ctx.beginPath();
		ctx.moveTo(cx - s * .18, cy + s * .02);
		ctx.lineTo(cx - s * .03, cy + s * .17);
		ctx.lineTo(cx + s * .22, cy - s * .12);
		ctx.stroke();
	} else {
		ctx.beginPath();
		ctx.moveTo(cx - s * .16, cy - s * .02);
		ctx.lineTo(cx + s * .16, cy - s * .02);
		ctx.moveTo(cx - s * .11, cy + s * .12);
		ctx.lineTo(cx + s * .11, cy + s * .12);
		ctx.stroke();
	}
	ctx.restore();
}
function drawSingleSportWatermark(ctx, sportName, cx, cy, scale = 1, alpha = .14) {
	const s = sportName.toLowerCase();
	const color = `rgba(100, 116, 139, ${alpha})`;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.scale(scale, scale);
	ctx.fillStyle = color;
	ctx.strokeStyle = color;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	if (s.includes("cricket")) {
		ctx.beginPath();
		ctx.arc(0, -68, 13, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 16;
		ctx.beginPath();
		ctx.moveTo(-2, -50);
		ctx.lineTo(-8, 0);
		ctx.stroke();
		ctx.lineWidth = 10;
		ctx.beginPath();
		ctx.moveTo(-4, -40);
		ctx.lineTo(-34, -22);
		ctx.lineTo(-18, -2);
		ctx.moveTo(2, -40);
		ctx.lineTo(28, -24);
		ctx.lineTo(14, -6);
		ctx.stroke();
		ctx.lineWidth = 11;
		ctx.beginPath();
		ctx.moveTo(16, -6);
		ctx.lineTo(52, -54);
		ctx.stroke();
		ctx.lineWidth = 13;
		ctx.beginPath();
		ctx.moveTo(-10, 2);
		ctx.lineTo(-28, 38);
		ctx.lineTo(-26, 68);
		ctx.moveTo(-4, 2);
		ctx.lineTo(14, 34);
		ctx.lineTo(22, 68);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(-48, -42, 9, 0, Math.PI * 2);
		ctx.fill();
	} else if (s.includes("kabaddi")) {
		ctx.beginPath();
		ctx.arc(20, -48, 13, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 16;
		ctx.beginPath();
		ctx.moveTo(12, -32);
		ctx.lineTo(-18, 6);
		ctx.stroke();
		ctx.lineWidth = 10;
		ctx.beginPath();
		ctx.moveTo(8, -26);
		ctx.lineTo(48, -16);
		ctx.lineTo(66, -4);
		ctx.moveTo(2, -24);
		ctx.lineTo(-36, -26);
		ctx.lineTo(-56, -12);
		ctx.stroke();
		ctx.lineWidth = 13;
		ctx.beginPath();
		ctx.moveTo(-18, 8);
		ctx.lineTo(-48, 34);
		ctx.lineTo(-64, 62);
		ctx.moveTo(-12, 8);
		ctx.lineTo(24, 32);
		ctx.lineTo(38, 64);
		ctx.stroke();
	} else if (s.includes("volley")) {
		ctx.beginPath();
		ctx.arc(-2, -62, 13, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 16;
		ctx.beginPath();
		ctx.moveTo(-4, -44);
		ctx.lineTo(-2, 8);
		ctx.stroke();
		ctx.lineWidth = 10;
		ctx.beginPath();
		ctx.moveTo(-6, -34);
		ctx.lineTo(-34, -56);
		ctx.moveTo(0, -34);
		ctx.lineTo(26, -68);
		ctx.lineTo(32, -88);
		ctx.stroke();
		ctx.lineWidth = 13;
		ctx.beginPath();
		ctx.moveTo(-4, 10);
		ctx.lineTo(-26, 42);
		ctx.lineTo(-18, 66);
		ctx.moveTo(2, 10);
		ctx.lineTo(18, 38);
		ctx.lineTo(28, 64);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(44, -84, 14, 0, Math.PI * 2);
		ctx.fill();
	} else if (s.includes("badminton")) {
		ctx.beginPath();
		ctx.arc(-6, -62, 13, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 15;
		ctx.beginPath();
		ctx.moveTo(-6, -44);
		ctx.lineTo(-4, 6);
		ctx.stroke();
		ctx.lineWidth = 10;
		ctx.beginPath();
		ctx.moveTo(-8, -34);
		ctx.lineTo(-34, -18);
		ctx.moveTo(-2, -34);
		ctx.lineTo(24, -58);
		ctx.stroke();
		ctx.lineWidth = 5;
		ctx.beginPath();
		ctx.moveTo(24, -58);
		ctx.lineTo(42, -76);
		ctx.stroke();
		ctx.beginPath();
		ctx.ellipse(52, -86, 12, 16, -.7, 0, Math.PI * 2);
		ctx.stroke();
		ctx.lineWidth = 13;
		ctx.beginPath();
		ctx.moveTo(-6, 8);
		ctx.lineTo(-28, 42);
		ctx.lineTo(-34, 66);
		ctx.moveTo(-2, 8);
		ctx.lineTo(22, 36);
		ctx.lineTo(30, 66);
		ctx.stroke();
	} else if (s.includes("football") || s.includes("soccer")) {
		ctx.beginPath();
		ctx.arc(8, -76, 14, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 18;
		ctx.beginPath();
		ctx.moveTo(2, -56);
		ctx.lineTo(-14, -4);
		ctx.stroke();
		ctx.lineWidth = 11;
		ctx.beginPath();
		ctx.moveTo(-2, -46);
		ctx.lineTo(-42, -32);
		ctx.lineTo(-64, -14);
		ctx.moveTo(4, -46);
		ctx.lineTo(38, -26);
		ctx.lineTo(58, -32);
		ctx.stroke();
		ctx.lineWidth = 14;
		ctx.beginPath();
		ctx.moveTo(-14, -2);
		ctx.lineTo(-48, 28);
		ctx.lineTo(-66, 56);
		ctx.moveTo(-10, -2);
		ctx.lineTo(14, 34);
		ctx.lineTo(4, 68);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(46, 54, 15, 0, Math.PI * 2);
		ctx.fill();
	} else {
		ctx.beginPath();
		ctx.arc(10, -68, 13, 0, Math.PI * 2);
		ctx.fill();
		ctx.lineWidth = 16;
		ctx.beginPath();
		ctx.moveTo(6, -50);
		ctx.lineTo(-10, -2);
		ctx.stroke();
		ctx.lineWidth = 10;
		ctx.beginPath();
		ctx.moveTo(2, -42);
		ctx.lineTo(-32, -26);
		ctx.lineTo(-46, -8);
		ctx.moveTo(4, -42);
		ctx.lineTo(32, -24);
		ctx.lineTo(48, -38);
		ctx.stroke();
		ctx.lineWidth = 13;
		ctx.beginPath();
		ctx.moveTo(-12, 0);
		ctx.lineTo(-42, 32);
		ctx.lineTo(-56, 62);
		ctx.moveTo(-8, 0);
		ctx.lineTo(22, 30);
		ctx.lineTo(32, 64);
		ctx.stroke();
	}
	ctx.restore();
}
function drawAthleteWatermark(ctx, cx, cy, sportNames) {
	const uniqueSports = Array.from(new Set(sportNames.map((s) => s.trim()).filter(Boolean))).slice(0, 3);
	if (uniqueSports.length <= 1) {
		drawSingleSportWatermark(ctx, uniqueSports[0] || "Athlete", cx, cy, 1, .14);
		return;
	}
	if (uniqueSports.length === 2) {
		drawSingleSportWatermark(ctx, uniqueSports[0], cx + 36, cy + 6, .84, .15);
		drawSingleSportWatermark(ctx, uniqueSports[1], cx - 56, cy + 8, .72, .1);
		return;
	}
	drawSingleSportWatermark(ctx, uniqueSports[0], cx + 48, cy + 8, .76, .15);
	drawSingleSportWatermark(ctx, uniqueSports[1], cx - 22, cy + 12, .66, .11);
	drawSingleSportWatermark(ctx, uniqueSports[2], cx - 84, cy + 14, .58, .08);
}
function SharePlayerProfileModal({ open, onClose, player, ownerDateOfBirth }) {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const [selectedSport, setSelectedSport] = (0, import_react.useState)("OVERALL");
	const [qrDataUrl, setQrDataUrl] = (0, import_react.useState)("");
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [rendering, setRendering] = (0, import_react.useState)(false);
	const canvasRef = (0, import_react.useRef)(null);
	const shareUrl = (0, import_react.useMemo)(() => {
		if (!player) return "";
		return buildVerifiedPlayerUrl(player.uniquePlayerId || player.id);
	}, [player]);
	const sportTabs = (0, import_react.useMemo)(() => {
		if (!player) return ["OVERALL"];
		return ["OVERALL", ...Array.from(new Set(player.sports.map((s) => s.sportName).filter(Boolean)))];
	}, [player]);
	(0, import_react.useEffect)(() => {
		if (open) {
			setSelectedSport("OVERALL");
			setCopied(false);
		}
	}, [open, player?.id]);
	(0, import_react.useEffect)(() => {
		if (!open || !shareUrl) return;
		import_browser.toDataURL(shareUrl, {
			width: 320,
			margin: 1,
			errorCorrectionLevel: "H",
			color: {
				dark: NAVY_DARK,
				light: "#FFFFFF"
			}
		}).then((url) => setQrDataUrl(url)).catch(() => setQrDataUrl(""));
	}, [open, shareUrl]);
	(0, import_react.useEffect)(() => {
		if (!open || !player || !canvasRef.current) return;
		let cancelled = false;
		const renderCard = async () => {
			setRendering(true);
			const canvas = canvasRef.current;
			if (!canvas) return;
			const ctx = canvas.getContext("2d");
			if (!ctx) return;
			canvas.width = CARD_W;
			canvas.height = CARD_H;
			const activeSportObj = selectedSport === "OVERALL" ? player.sports[0] : player.sports.find((s) => s.sportName === selectedSport) || player.sports[0];
			const primarySportName = activeSportObj?.sportName || "Athlete";
			const jerseyNo = activeSportObj?.jerseyNumber ? String(activeSportObj.jerseyNumber).trim() : "";
			const positionText = activeSportObj?.playingPosition || activeSportObj?.playingRole || "";
			const extraDetails = activeSportObj?.additionalDetails || {};
			const rawHeight = extraDetails.height || extraDetails.heightCm;
			const rawWeight = extraDetails.weight || extraDetails.weightKg;
			const rawPlayingSince = extraDetails.playingSince || extraDetails.sinceYear;
			const issuedSource = player.approvedAt || player.joinedAt || null;
			const issuedFormatted = formatDateShort(issuedSource);
			const issuedYear = issuedSource && !Number.isNaN(new Date(issuedSource).getTime()) ? String(new Date(issuedSource).getFullYear()) : "";
			const attr1 = rawHeight ? {
				label: "Height",
				value: /cm|ft|in/i.test(String(rawHeight)) ? String(rawHeight) : `${rawHeight} cm`,
				icon: "height"
			} : activeSportObj?.battingStyle ? {
				label: "Batting",
				value: activeSportObj.battingStyle,
				icon: "height"
			} : activeSportObj?.preferredFoot ? {
				label: "Foot",
				value: activeSportObj.preferredFoot,
				icon: "height"
			} : activeSportObj?.experienceLevel ? {
				label: "Level",
				value: activeSportObj.experienceLevel,
				icon: "height"
			} : {
				label: "Age Group",
				value: player.isMinor ? "Minor" : player.ageYears ? `${player.ageYears} yrs` : "Senior",
				icon: "height"
			};
			const attr2 = rawWeight ? {
				label: "Weight",
				value: /kg|lb/i.test(String(rawWeight)) ? String(rawWeight) : `${rawWeight} kg`,
				icon: "weight"
			} : activeSportObj?.bowlingStyle ? {
				label: "Bowling",
				value: activeSportObj.bowlingStyle,
				icon: "weight"
			} : player.verifiedAchievements.length > 0 ? {
				label: "Achievements",
				value: `${player.verifiedAchievements.length} Verified`,
				icon: "weight"
			} : {
				label: "Sports",
				value: `${Math.max(1, player.sports.length)} Active`,
				icon: "weight"
			};
			const isVerifiedBadge = Boolean(player.hasVerificationBadge);
			const attr3 = rawPlayingSince ? {
				label: "Playing Since",
				value: String(rawPlayingSince),
				icon: "calendar"
			} : issuedYear ? {
				label: "Member Since",
				value: issuedYear,
				icon: "calendar"
			} : {
				label: "Status",
				value: isVerifiedBadge ? "Verified" : "Active ID",
				icon: "calendar"
			};
			ctx.clearRect(0, 0, CARD_W, CARD_H);
			ctx.save();
			drawRoundedRect(ctx, 3, 3, 1194, 1084, 42);
			ctx.clip();
			const bgGrad = ctx.createLinearGradient(0, 0, 0, CARD_H);
			bgGrad.addColorStop(0, "#FFFFFF");
			bgGrad.addColorStop(.75, "#FCFDFF");
			bgGrad.addColorStop(1, "#F4F7FA");
			ctx.fillStyle = bgGrad;
			ctx.fillRect(0, 0, CARD_W, CARD_H);
			ctx.save();
			ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
			ctx.lineWidth = 24;
			ctx.beginPath();
			ctx.moveTo(0, 1010);
			ctx.quadraticCurveTo(CARD_W * .52, 920, CARD_W, 980);
			ctx.stroke();
			ctx.lineWidth = 10;
			ctx.beginPath();
			ctx.moveTo(0, 1048);
			ctx.quadraticCurveTo(CARD_W * .55, 960, CARD_W, 1018);
			ctx.stroke();
			ctx.restore();
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(765, 0);
			ctx.bezierCurveTo(645, 72, 540, 154, 345, 134);
			ctx.bezierCurveTo(180, 118, 86, 158, 0, 265);
			ctx.closePath();
			ctx.fillStyle = ORANGE;
			ctx.fill();
			ctx.restore();
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(705, 0);
			ctx.bezierCurveTo(585, 86, 480, 145, 315, 128);
			ctx.bezierCurveTo(155, 112, 70, 132, 0, 210);
			ctx.closePath();
			const topGrad = ctx.createLinearGradient(0, 0, 680, 160);
			topGrad.addColorStop(0, "#0C1B33");
			topGrad.addColorStop(1, "#1B3152");
			ctx.fillStyle = topGrad;
			ctx.fill();
			ctx.restore();
			const [logoImg, photoImg, emblemImg, qrImg] = await Promise.all([
				loadImage("/brand-logo-white.png").catch(() => null),
				player.profilePhotoUrl ? loadImage(resolveApiMediaUrl(player.profilePhotoUrl)).catch(() => null) : Promise.resolve(null),
				loadImage("/favicon.png").catch(() => null),
				qrDataUrl ? loadImage(qrDataUrl).catch(() => null) : Promise.resolve(null)
			]);
			if (cancelled) return;
			let wordmarkX = 60;
			if (logoImg) {
				const lh = 86;
				const lw = Math.round((logoImg.naturalWidth || 1) / (logoImg.naturalHeight || 1) * lh);
				ctx.drawImage(logoImg, 54, 18, Math.min(lw, 118), lh);
				wordmarkX = 54 + Math.min(lw, 118) + 14;
			}
			ctx.textBaseline = "middle";
			ctx.textAlign = "left";
			ctx.font = "900 44px Inter, system-ui, -apple-system, sans-serif";
			ctx.fillStyle = "#FFFFFF";
			ctx.fillText("MAIDAN", wordmarkX, 68);
			const maidanW = ctx.measureText("MAIDAN").width;
			ctx.fillStyle = ORANGE;
			ctx.fillText("LIVE", wordmarkX + maidanW + 2, 68);
			drawRoundedRect(ctx, 758, 48, 398, 74, 37);
			ctx.fillStyle = NAVY_BADGE;
			ctx.fill();
			drawIdBadgeIcon(ctx, 796, 68, 34);
			ctx.fillStyle = "#FFFFFF";
			ctx.font = "800 28px Inter, system-ui, -apple-system, sans-serif";
			ctx.textBaseline = "middle";
			ctx.fillText("PLAYER ID CARD", 850, 86);
			const photoX = 44;
			const photoY = 178;
			const photoW = 276;
			const photoH = 340;
			ctx.save();
			ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
			ctx.shadowBlur = 24;
			ctx.shadowOffsetY = 8;
			drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 30);
			ctx.fillStyle = "#FFFFFF";
			ctx.fill();
			ctx.restore();
			ctx.save();
			drawRoundedRect(ctx, 50, 184, 264, 328, 24);
			ctx.clip();
			if (photoImg) drawCoverImage(ctx, photoImg, 50, 184, 264, 328, .22);
			else {
				const pGrad = ctx.createLinearGradient(photoX, photoY, 320, 518);
				pGrad.addColorStop(0, NAVY);
				pGrad.addColorStop(1, "#1E3A5F");
				ctx.fillStyle = pGrad;
				ctx.fillRect(50, 184, 264, 328);
				ctx.fillStyle = "#FFFFFF";
				ctx.font = "800 96px Inter, system-ui, sans-serif";
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.fillText((player.fullName || "P").trim().charAt(0).toUpperCase(), 182, 348);
			}
			ctx.restore();
			drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 30);
			ctx.strokeStyle = "#FFFFFF";
			ctx.lineWidth = 6;
			ctx.stroke();
			const qrBoxSize = 188;
			const qrBoxX = 968;
			const qrBoxY = 178;
			ctx.save();
			ctx.shadowColor = "rgba(15, 23, 42, 0.08)";
			ctx.shadowBlur = 16;
			ctx.shadowOffsetY = 4;
			drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 26);
			ctx.fillStyle = "#FFFFFF";
			ctx.fill();
			ctx.restore();
			drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 26);
			ctx.strokeStyle = "#CBD5E1";
			ctx.lineWidth = 2;
			ctx.stroke();
			if (qrImg) {
				ctx.drawImage(qrImg, 982, 192, 160, 160);
				if (emblemImg) {
					const eSize = 38;
					const ex = 1043;
					const ey = 253;
					drawRoundedRect(ctx, 1040, 250, 44, 44, 8);
					ctx.fillStyle = "#FFFFFF";
					ctx.fill();
					ctx.drawImage(emblemImg, ex, ey, eSize, eSize);
				}
			}
			ctx.fillStyle = "#334155";
			ctx.font = "700 22px Inter, system-ui, sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "top";
			ctx.fillText("Scan & Verify", 1062, 380);
			const infoX = 356;
			const nameMaxW = 612 - (isVerifiedBadge ? 64 : 20);
			ctx.textAlign = "left";
			ctx.textBaseline = "alphabetic";
			const nameFit = fitFontText(ctx, player.fullName || "Player", Math.max(220, nameMaxW), "800", 50, 32);
			ctx.fillStyle = NAVY_DARK;
			ctx.fillText(nameFit.text, infoX, 258);
			if (isVerifiedBadge) drawVerifiedOrangeBadge(ctx, infoX + ctx.measureText(nameFit.text).width + 32, 241, 22);
			const idLabel = `Player ID: ${player.uniquePlayerId || "PENDING"}`;
			ctx.font = "700 26px Inter, system-ui, sans-serif";
			const idTextW = ctx.measureText(idLabel).width;
			drawRoundedRect(ctx, infoX, 286, Math.min(idTextW + 84, 594), 54, 27);
			ctx.fillStyle = ORANGE_SOFT;
			ctx.fill();
			drawUserIcon(ctx, 390, 313, 26, ORANGE);
			ctx.fillStyle = NAVY_DARK;
			ctx.textBaseline = "middle";
			ctx.font = "700 25px Inter, system-ui, sans-serif";
			ctx.fillText(idLabel, 416, 314);
			const dobLabel = ownerDateOfBirth ? "DOB" : "Age";
			const dobValue = ownerDateOfBirth ? formatDateShort(ownerDateOfBirth) : player.ageYears ? `${player.ageYears} yrs` : player.isMinor ? "Minor" : "Senior";
			const genderValue = player.gender || "—";
			const locationValue = player.privacySettings.showCity && (player.city || player.country) ? [player.city, player.country || "India"].filter(Boolean).join(", ") : player.country || "India";
			ctx.strokeStyle = BORDER;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(604, 420);
			ctx.lineTo(604, 480);
			ctx.moveTo(828, 420);
			ctx.lineTo(828, 480);
			ctx.stroke();
			drawCalendarIcon(ctx, 360, 428, 34, ORANGE);
			ctx.textAlign = "left";
			ctx.textBaseline = "alphabetic";
			ctx.fillStyle = SLATE;
			ctx.font = "600 21px Inter, system-ui, sans-serif";
			ctx.fillText(dobLabel, 408, 442);
			const dobFit = fitFontText(ctx, dobValue, 184, "800", 25, 19);
			ctx.fillStyle = NAVY_DARK;
			ctx.fillText(dobFit.text, 408, 474);
			drawGenderIcon(ctx, 644, 448, 36, ORANGE, genderValue);
			ctx.fillStyle = SLATE;
			ctx.font = "600 21px Inter, system-ui, sans-serif";
			ctx.fillText("Gender", 676, 442);
			const gFit = fitFontText(ctx, genderValue, 140, "800", 25, 19);
			ctx.fillStyle = NAVY_DARK;
			ctx.fillText(gFit.text, 676, 474);
			drawPinIcon(ctx, 868, 448, 36, ORANGE);
			ctx.fillStyle = SLATE;
			ctx.font = "600 21px Inter, system-ui, sans-serif";
			ctx.fillText("Location", 900, 442);
			const locFit = fitFontText(ctx, locationValue, 252, "800", 25, 19);
			ctx.fillStyle = NAVY_DARK;
			ctx.fillText(locFit.text, 900, 474);
			const card1X = 36;
			const card1Y = 562;
			const card1W = 1128;
			const card1H = 148;
			ctx.save();
			ctx.shadowColor = "rgba(15, 23, 42, 0.045)";
			ctx.shadowBlur = 18;
			ctx.shadowOffsetY = 4;
			drawRoundedRect(ctx, card1X, card1Y, card1W, card1H, 26);
			ctx.fillStyle = "rgba(255,255,255,0.96)";
			ctx.fill();
			ctx.restore();
			drawRoundedRect(ctx, card1X, card1Y, card1W, card1H, 26);
			ctx.strokeStyle = BORDER;
			ctx.lineWidth = 2;
			ctx.stroke();
			const c1Div1 = 453.36;
			const c1Div2 = 791.76;
			ctx.strokeStyle = BORDER;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(c1Div1, 590);
			ctx.lineTo(c1Div1, 682);
			ctx.moveTo(c1Div2, 590);
			ctx.lineTo(c1Div2, 682);
			ctx.stroke();
			const spCircleX = 122;
			const midY1 = 636;
			drawOrangeCircleIcon(ctx, spCircleX, midY1, 44);
			drawSportBallIcon(ctx, spCircleX, midY1, 22, primarySportName);
			ctx.fillStyle = SLATE;
			ctx.font = "600 22px Inter, system-ui, sans-serif";
			ctx.textBaseline = "alphabetic";
			ctx.fillText("Primary Sport", 186, 620);
			const spFit = fitFontText(ctx, primarySportName, 237.36, "800", 29, 20);
			const spPillW = ctx.measureText(spFit.text).width + 52;
			drawRoundedRect(ctx, 180, 634, Math.min(spPillW, 255.36), 48, 24);
			ctx.fillStyle = ORANGE_PILL;
			ctx.fill();
			ctx.fillStyle = NAVY_DARK;
			ctx.textBaseline = "middle";
			ctx.fillText(spFit.text, 206, 658);
			const jrCircleX = 533.36;
			drawOrangeCircleIcon(ctx, jrCircleX, midY1, 44);
			drawJerseyIcon(ctx, jrCircleX, midY1, 40);
			ctx.textBaseline = "alphabetic";
			ctx.fillStyle = SLATE;
			ctx.font = "600 22px Inter, system-ui, sans-serif";
			ctx.fillText("Jersey No.", 597.36, 626);
			ctx.fillStyle = NAVY_DARK;
			ctx.font = "800 32px Inter, system-ui, sans-serif";
			ctx.fillText(jerseyNo || "—", 597.36, 666);
			const posCircleX = 869.76;
			drawOrangeCircleIcon(ctx, posCircleX, midY1, 44);
			drawCleatIcon(ctx, posCircleX, midY1, 42);
			ctx.textBaseline = "alphabetic";
			ctx.fillStyle = SLATE;
			ctx.font = "600 22px Inter, system-ui, sans-serif";
			const posLabel = activeSportObj?.playingPosition ? "Position" : activeSportObj?.playingRole ? "Role" : "Position";
			ctx.fillText(posLabel, 933.76, 626);
			const posFit = fitFontText(ctx, positionText || "—", 218.24, "800", 30, 20);
			ctx.fillStyle = NAVY_DARK;
			ctx.fillText(posFit.text, 933.76, 666);
			drawAthleteWatermark(ctx, 1035, 816, selectedSport === "OVERALL" ? player.sports.map((s) => s.sportName).filter(Boolean) : [primarySportName]);
			const card2X = 36;
			const card2Y = 746;
			const card2W = 876;
			const card2H = 122;
			ctx.save();
			ctx.shadowColor = "rgba(15, 23, 42, 0.045)";
			ctx.shadowBlur = 16;
			ctx.shadowOffsetY = 4;
			drawRoundedRect(ctx, card2X, card2Y, card2W, card2H, 24);
			ctx.fillStyle = "rgba(255,255,255,0.96)";
			ctx.fill();
			ctx.restore();
			drawRoundedRect(ctx, card2X, card2Y, card2W, card2H, 24);
			ctx.strokeStyle = BORDER;
			ctx.lineWidth = 2;
			ctx.stroke();
			const attrs = [
				attr1,
				attr2,
				attr3
			];
			const cellW = card2W / 3;
			ctx.strokeStyle = BORDER;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(328, 770);
			ctx.lineTo(328, 844);
			ctx.moveTo(620, 770);
			ctx.lineTo(620, 844);
			ctx.stroke();
			attrs.forEach((attr, idx) => {
				const cx = card2X + cellW * idx;
				const midY = 807;
				if (attr.icon === "height") drawVerticalArrowIcon(ctx, cx + 56, midY, 42);
				else if (attr.icon === "weight") drawScaleWeightIcon(ctx, cx + 36, 786, 42);
				else drawCalendarIcon(ctx, cx + 36, 786, 42, ORANGE);
				ctx.textAlign = "left";
				ctx.textBaseline = "alphabetic";
				ctx.fillStyle = SLATE;
				ctx.font = "600 21px Inter, system-ui, sans-serif";
				ctx.fillText(attr.label, cx + 96, 799);
				const valFit = fitFontText(ctx, attr.value, 182, "800", 28, 19);
				ctx.fillStyle = NAVY_DARK;
				ctx.fillText(valFit.text, cx + 96, 835);
			});
			drawGreenShieldIcon(ctx, 74, 948, 56, isVerifiedBadge ? GREEN : "#64748B", isVerifiedBadge);
			ctx.textAlign = "left";
			ctx.textBaseline = "alphabetic";
			ctx.fillStyle = NAVY_DARK;
			ctx.font = "800 30px Inter, system-ui, sans-serif";
			ctx.fillText(isVerifiedBadge ? "Verified Player" : "Active Player ID", 124, 944);
			ctx.fillStyle = SLATE;
			ctx.font = "600 22px Inter, system-ui, sans-serif";
			ctx.fillText(isVerifiedBadge ? "This player is registered and verified on MaidanLive." : "This player is registered on MaidanLive.", 124, 980);
			if (issuedFormatted) {
				ctx.textAlign = "right";
				ctx.fillStyle = "#334155";
				ctx.font = "700 23px Inter, system-ui, sans-serif";
				ctx.fillText(`Issued On: ${issuedFormatted}`, 1156, 976);
			}
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(0, 994);
			ctx.bezierCurveTo(190, 1072, 420, 1100, 620, 1068);
			ctx.bezierCurveTo(860, 1030, 1060, 1004, CARD_W, 968);
			ctx.lineTo(CARD_W, CARD_H);
			ctx.lineTo(0, CARD_H);
			ctx.closePath();
			ctx.fillStyle = ORANGE;
			ctx.fill();
			ctx.beginPath();
			ctx.moveTo(580, CARD_H);
			ctx.bezierCurveTo(790, 1072, 1010, 1050, CARD_W, 1018);
			ctx.lineTo(CARD_W, CARD_H);
			ctx.closePath();
			ctx.fillStyle = NAVY;
			ctx.fill();
			ctx.restore();
			ctx.restore();
			const borderGrad = ctx.createLinearGradient(0, 0, 0, CARD_H);
			borderGrad.addColorStop(0, "rgba(255, 107, 0, 0.45)");
			borderGrad.addColorStop(.5, "rgba(203, 213, 225, 0.85)");
			borderGrad.addColorStop(1, "rgba(255, 107, 0, 0.65)");
			drawRoundedRect(ctx, 3, 3, 1194, 1084, 42);
			ctx.strokeStyle = borderGrad;
			ctx.lineWidth = 4;
			ctx.stroke();
			if (!cancelled) setRendering(false);
		};
		renderCard();
		return () => {
			cancelled = true;
		};
	}, [
		open,
		player,
		selectedSport,
		qrDataUrl,
		shareUrl,
		ownerDateOfBirth
	]);
	if (!player) return null;
	const handleDownload = async () => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		await saveBase64OrDataUrl({
			dataUrlOrBase64: canvas.toDataURL("image/png"),
			fileName: `MaidanLive-${player.uniquePlayerId || player.id}-${selectedSport}.png`,
			mimeType: "image/png"
		}).catch(() => {});
	};
	const handleCopyLink = async () => {
		try {
			await navigator.clipboard.writeText(shareUrl);
			setCopied(true);
			setTimeout(() => setCopied(false), 2e3);
		} catch {}
	};
	const handleWhatsAppShare = () => {
		const text = `Check out ${player.fullName}'s Official Verified MaidanLive Player ID (${player.uniquePlayerId || ""}): ${shareUrl}`;
		openExternalUrl(`https://wa.me/?text=${encodeURIComponent(text)}`);
	};
	const handleNativeShare = async () => {
		const canvas = canvasRef.current;
		let files;
		if (canvas) {
			const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
			if (blob) files = [new File([blob], `MaidanLive-${player.uniquePlayerId || "PlayerCard"}.png`, { type: "image/png" })];
		}
		if (await shareNativeOrWeb({
			title: `${player.fullName} — MaidanLive Player ID`,
			text: player.hasVerificationBadge ? `Verified Player Profile (${player.uniquePlayerId || ""})` : `MaidanLive Player ID (${player.uniquePlayerId || ""})`,
			url: shareUrl,
			files
		}) === "copied") {
			setCopied(true);
			setTimeout(() => setCopied(false), 2e3);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: isHi ? "आधिकारिक प्लेयर ID कार्ड शेयर करें" : "Share Official Player ID Card",
		subtitle: isHi ? "स्कैन करने योग्य QR सत्यापन और सुरक्षित गोपनीयता के साथ खेल-आधारित कार्ड" : "Official MaidanLive Player ID card with scannable QR verification",
		maxWidthClass: "max-w-4xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [sportTabs.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: sportTabs.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": selectedSport === tab,
					onClick: () => setSelectedSport(tab),
					className: `px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${selectedSport === tab ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
					children: tab === "OVERALL" ? isHi ? "समग्र मल्टी-स्पोर्ट ID" : "Primary ID Card" : isHi ? `${tab} कार्ड` : `${tab} Card`
				}, tab))
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-[1fr_250px] gap-5 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-slate-100 rounded-2xl p-3 sm:p-4 flex items-center justify-center border border-slate-200",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
						ref: canvasRef,
						className: "w-full max-w-[540px] h-auto rounded-2xl shadow-lg"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-900 space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4 text-emerald-600" }), isHi ? "गोपनीयता सुरक्षित" : "Privacy Protected"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-emerald-800/90 leading-relaxed",
								children: isHi ? "कार्ड पर केवल आपकी सेव की गई जानकारी और सत्यापित स्टेटस दिखता है। आधार और निजी दस्तावेज़ कभी साझा नहीं होते।" : "Cards render strictly from saved profile details. Aadhaar and private documents are never exposed."
							})]
						}),
						qrDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col items-center text-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: qrDataUrl,
								alt: isHi ? "खिलाड़ी सत्यापन QR कोड" : "Player verification QR code",
								className: "w-28 h-28 rounded-lg border border-slate-100"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-3.5 h-3.5" }), isHi ? "सीधा सत्यापन QR" : "Direct Verification QR"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleDownload,
									disabled: rendering,
									className: "w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "PNG कार्ड डाउनलोड करें" : "Download PNG Card" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleNativeShare,
									className: "w-full min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "कार्ड शेयर करें" : "Share Card" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleWhatsAppShare,
									className: "w-full min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "WhatsApp पर शेयर करें" : "Share on WhatsApp" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleCopyLink,
									className: "w-full min-h-[40px] px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors",
									children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copied ? isHi ? "पब्लिक लिंक कॉपी हुआ!" : "Copied Public Link!" : isHi ? "पब्लिक प्रोफ़ाइल लिंक कॉपी करें" : "Copy Public Profile Link" })]
								})
							]
						})
					]
				})]
			})]
		})
	});
}
export { SportCardBackdrop as n, SharePlayerProfileModal as t };
