import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, $n as Grid3x3, At as Plus, Bn as Image$1, Bt as Pause, C as Ungroup, Dt as Radio, G as Star, Ir as Copy, J as Sparkles, Ji as AlignEndVertical, K as Square, Ki as AlignStartVertical, Kr as ClipboardPaste, Li as ArrowUp, Lr as CopyPlus, Mt as Play, Nn as Layers, Ot as QrCode, Sr as EyeOff, T as Type, Ti as BookmarkPlus, Tt as Redo2, Ui as ArrowDown, Vi as ArrowLeft, Vn as ImagePlus, Wr as Clock, Xi as AlignCenterVertical, Yi as AlignEndHorizontal, Yr as Circle, Zi as AlignCenterHorizontal, Zn as Group, _n as Magnet, _t as Save, a as X, at as Shield, bn as Lock, bt as RotateCcw, dn as Maximize, fr as FlipVertical, j as Trash2, jr as Crosshair, kn as LayoutTemplate, l as WandSparkles, lr as Folder, n as ZoomIn, pn as Maximize2, pr as FlipHorizontal, qi as AlignStartHorizontal, t as ZoomOut, ut as Shapes, w as Undo2, wt as RefreshCw, x as Upload, xn as LockOpen, xr as Eye, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { t as ClearableNumberInput } from "./ClearableNumberInput-9sl_8Yau.js";
import { t as broadcastGraphicsService } from "./broadcastGraphicsService-se5n3j8f.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { a as GRAPHICS_EASING_OPTIONS, c as GRAPHICS_FONT_FAMILIES, d as createDefaultElement, f as makeElementId, i as GRAPHICS_DURATION_PRESETS, l as GRAPHICS_LAYOUT_PRESETS, n as BROADCAST_GRAPHICS_TEMPLATES, o as GRAPHICS_ENTRY_ANIMATIONS, r as GRAPHICS_CONTINUOUS_ANIMATIONS, s as GRAPHICS_EXIT_ANIMATIONS, u as GRAPHICS_RESOLUTION_PRESETS } from "./AdminObsBroadcastStudioPage-PNvj8Fza.js";
import { a as GraphicElementContent, c as BROADCAST_ICON_OPTIONS, d as hexFromColor, f as isSafeGraphicsUrl, o as ObsGraphicsLayer, p as rgbFromColor, s as ScaledGraphicsPreviewFrame, u as getAnchorTransformOrigin } from "./obsLayoutGeometry-DF9mZPei.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CIjgxyrO.js";
import { d as Modal } from "./index-DPk2Ckn0.js";
// src/components/obsGraphics/canvasThumbnail.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function drawRoundedRect(ctx, x, y, w, h, r) {
	const radius = Math.max(0, Math.min(r, w / 2, h / 2));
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
function loadImageQuick(src) {
	return new Promise((resolve) => {
		if (!isSafeGraphicsUrl(src)) {
			resolve(null);
			return;
		}
		const img = new Image();
		img.crossOrigin = "anonymous";
		const timer = window.setTimeout(() => resolve(null), 1200);
		img.onload = () => {
			window.clearTimeout(timer);
			resolve(img);
		};
		img.onerror = () => {
			window.clearTimeout(timer);
			resolve(null);
		};
		img.src = src;
	});
}
/**
* Generates a compact PNG/WebP thumbnail data URL (<90KB to satisfy backend sanitizer)
* depicting the exact composition of elements for Saved Ads Library cards.
*/
async function generateDesignThumbnailDataUrl(elements, canvasWidth = 1920, canvasHeight = 1080) {
	try {
		const thumbW = canvasWidth >= canvasHeight ? 320 : 180;
		const thumbH = canvasWidth >= canvasHeight ? 180 : 320;
		const scaleX = thumbW / Math.max(1, canvasWidth);
		const scaleY = thumbH / Math.max(1, canvasHeight);
		const canvas = document.createElement("canvas");
		canvas.width = thumbW;
		canvas.height = thumbH;
		const ctx = canvas.getContext("2d");
		if (!ctx) return "";
		const bgGrad = ctx.createLinearGradient(0, 0, thumbW, thumbH);
		bgGrad.addColorStop(0, "#090d16");
		bgGrad.addColorStop(1, "#111c2d");
		ctx.fillStyle = bgGrad;
		ctx.fillRect(0, 0, thumbW, thumbH);
		ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
		ctx.lineWidth = 1;
		ctx.strokeRect(10, 10, thumbW - 20, thumbH - 20);
		const sorted = [...elements].filter((el) => el.visible !== false).sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
		const imageMap = /* @__PURE__ */ new Map();
		await Promise.all(sorted.filter((el) => (el.type === "image" || el.type === "logo") && el.src).slice(0, 6).map(async (el) => {
			const loaded = await loadImageQuick(el.src || "");
			if (loaded) imageMap.set(el.id, loaded);
		}));
		for (const el of sorted) {
			const x = el.x * scaleX;
			const y = el.y * scaleY;
			const w = Math.max(4, el.width * scaleX);
			const h = Math.max(2, el.height * scaleY);
			const r = el.type === "shape" && el.shapeKind === "circle" ? Math.min(w, h) / 2 : (el.borderRadius || 0) * scaleX;
			ctx.save();
			ctx.globalAlpha = typeof el.opacity === "number" ? el.opacity : 1;
			if (el.gradient?.enabled) {
				const g = ctx.createLinearGradient(x, y, x + w, y + h);
				g.addColorStop(0, el.gradient.from || "#0f172a");
				g.addColorStop(1, el.gradient.to || "#1e293b");
				ctx.fillStyle = g;
				drawRoundedRect(ctx, x, y, w, h, r);
				ctx.fill();
			} else if (el.backgroundColor && el.backgroundColor !== "transparent") {
				ctx.fillStyle = el.backgroundColor;
				drawRoundedRect(ctx, x, y, w, h, r);
				ctx.fill();
			}
			if (el.borderWidth && el.borderWidth > 0) {
				ctx.strokeStyle = el.borderColor || "#ea580c";
				ctx.lineWidth = Math.max(1, el.borderWidth * scaleX);
				drawRoundedRect(ctx, x, y, w, h, r);
				ctx.stroke();
			}
			if ((el.type === "image" || el.type === "logo") && imageMap.has(el.id)) {
				const img = imageMap.get(el.id);
				try {
					ctx.drawImage(img, x, y, w, h);
				} catch {
					ctx.fillStyle = "rgba(234, 88, 12, 0.28)";
					drawRoundedRect(ctx, x, y, w, h, r);
					ctx.fill();
				}
			} else if (el.type === "qr") {
				ctx.fillStyle = el.qrBgColor || "#ffffff";
				drawRoundedRect(ctx, x + 2, y + 2, Math.max(4, w - 4), Math.max(4, h - 4), 2);
				ctx.fill();
				ctx.fillStyle = el.qrFgColor || "#0f172a";
				const cell = Math.max(2, Math.min(w, h) * .18);
				ctx.fillRect(x + 4, y + 4, cell, cell);
				ctx.fillRect(x + w - cell - 4, y + 4, cell, cell);
				ctx.fillRect(x + 4, y + h - cell - 4, cell, cell);
			} else if (el.type === "text" && el.text) {
				const fontPx = Math.max(6, Math.round((el.fontSize || 24) * scaleY));
				ctx.fillStyle = el.fontColor || "#ffffff";
				ctx.font = `700 ${fontPx}px sans-serif`;
				ctx.textBaseline = "middle";
				ctx.textAlign = el.textAlign === "left" ? "left" : el.textAlign === "right" ? "right" : "center";
				const tx = el.textAlign === "left" ? x + 4 : el.textAlign === "right" ? x + w - 4 : x + w / 2;
				ctx.fillText(el.text.slice(0, 34), tx, y + h / 2, Math.max(8, w - 8));
			}
			ctx.restore();
		}
		const webp = canvas.toDataURL("image/webp", .72);
		if (webp.startsWith("data:image/webp") && webp.length <= 85e3) return webp;
		const png = canvas.toDataURL("image/png");
		return png.length <= 85e3 ? png : "";
	} catch {
		return "";
	}
}
// src/components/obsGraphics/GraphicsCanvas.tsx
var import_jsx_runtime = require_jsx_runtime();
var GraphicsCanvas = ({ canvasWidth, canvasHeight, elements, groups = [], selectedIds, matchId, tournamentId, previewBg, customBgUrl, showGrid, gridSpacing = 20, snapToGrid, showSafeMargins, showScoreboardSafeZone, zoomMode, timelinePlayheadMs = null, onChangePreviewBg, onChangeShowGrid, onChangeGridSpacing, onChangeSnapToGrid, onChangeShowSafeMargins, onChangeShowScoreboardSafeZone, onChangeZoomMode, onUploadCustomBg, onSelectElements, onElementsLiveChange, onElementsCommit, onUndo, onRedo, onCopySelected, onPasteClipboard, onDuplicateSelected, onDeleteSelected }) => {
	const viewportRef = (0, import_react.useRef)(null);
	const stageRef = (0, import_react.useRef)(null);
	const bgFileInputRef = (0, import_react.useRef)(null);
	const [fitScale, setFitScale] = (0, import_react.useState)(.42);
	const [activeGuides, setActiveGuides] = (0, import_react.useState)({});
	const [marqueeRect, setMarqueeRect] = (0, import_react.useState)(null);
	const marqueeRectRef = (0, import_react.useRef)(null);
	const dragSessionRef = (0, import_react.useRef)(null);
	const latestElementsRef = (0, import_react.useRef)(elements);
	latestElementsRef.current = elements;
	const groupMap = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const g of groups) map.set(g.groupId, g);
		return map;
	}, [groups]);
	const isEffectivelyLocked = (0, import_react.useCallback)((el) => {
		const grp = el.groupId ? groupMap.get(el.groupId) : void 0;
		return Boolean(el.locked || grp?.locked);
	}, [groupMap]);
	const isEffectivelyVisible = (0, import_react.useCallback)((el) => {
		if (el.visible === false) return false;
		const grp = el.groupId ? groupMap.get(el.groupId) : void 0;
		if (grp && grp.visible === false) return false;
		if (timelinePlayheadMs !== null) {
			const start = Math.max(0, Number(el.animation?.startTimeMs) || 0);
			const end = typeof el.animation?.endTimeMs === "number" && el.animation.endTimeMs > 0 ? el.animation.endTimeMs : null;
			if (timelinePlayheadMs < start) return false;
			if (end !== null && timelinePlayheadMs > end) return false;
		}
		return true;
	}, [groupMap, timelinePlayheadMs]);
	(0, import_react.useEffect)(() => {
		const el = viewportRef.current;
		if (!el) return;
		const measure = () => {
			const rect = el.getBoundingClientRect();
			const availW = Math.max(200, rect.width - 40);
			const availH = Math.max(160, rect.height - 40);
			setFitScale(Math.min(1, availW / canvasWidth, availH / canvasHeight));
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
	const effectiveScale = zoomMode === "fit" ? fitScale : zoomMode;
	const snapValue = (0, import_react.useCallback)((val) => {
		if (!snapToGrid) return Math.round(val);
		const step = Math.max(5, gridSpacing);
		return Math.round(val / step) * step;
	}, [snapToGrid, gridSpacing]);
	(0, import_react.useEffect)(() => {
		const onKeyDown = (e) => {
			const tag = e.target?.tagName?.toLowerCase();
			if (tag === "input" || tag === "textarea" || tag === "select") return;
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				if (e.shiftKey) onRedo();
				else onUndo();
				return;
			}
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
				e.preventDefault();
				onRedo();
				return;
			}
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
				if (selectedIds.length > 0 && onCopySelected) {
					e.preventDefault();
					onCopySelected();
				}
				return;
			}
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v") {
				if (onPasteClipboard) {
					e.preventDefault();
					onPasteClipboard();
				}
				return;
			}
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
				if (selectedIds.length > 0) {
					e.preventDefault();
					onDuplicateSelected();
				}
				return;
			}
			if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length > 0) {
				e.preventDefault();
				onDeleteSelected();
				return;
			}
			if (e.key === "Escape" && selectedIds.length > 0) {
				onSelectElements([]);
				return;
			}
			if ([
				"ArrowLeft",
				"ArrowRight",
				"ArrowUp",
				"ArrowDown"
			].includes(e.key) && selectedIds.length > 0) {
				e.preventDefault();
				const step = e.shiftKey ? 10 : 1;
				const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
				const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
				onElementsCommit(latestElementsRef.current.map((el) => selectedIds.includes(el.id) && !isEffectivelyLocked(el) ? {
					...el,
					x: el.x + dx,
					y: el.y + dy
				} : el), "Nudge");
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		selectedIds,
		onUndo,
		onRedo,
		onCopySelected,
		onPasteClipboard,
		onDuplicateSelected,
		onDeleteSelected,
		onElementsCommit,
		onSelectElements,
		isEffectivelyLocked
	]);
	(0, import_react.useEffect)(() => {
		const onMouseMove = (e) => {
			const session = dragSessionRef.current;
			if (!session) return;
			if (session.kind === "marquee" && stageRef.current) {
				const rect = stageRef.current.getBoundingClientRect();
				const curX = Math.max(0, Math.min(canvasWidth, (e.clientX - rect.left) / effectiveScale));
				const curY = Math.max(0, Math.min(canvasHeight, (e.clientY - rect.top) / effectiveScale));
				const sx = session.startCanvasX ?? curX;
				const sy = session.startCanvasY ?? curY;
				const box = {
					x: Math.min(sx, curX),
					y: Math.min(sy, curY),
					width: Math.abs(curX - sx),
					height: Math.abs(curY - sy)
				};
				marqueeRectRef.current = box;
				setMarqueeRect(box);
				return;
			}
			const dx = (e.clientX - session.startClientX) / effectiveScale;
			const dy = (e.clientY - session.startClientY) / effectiveScale;
			if (session.kind === "move") {
				const primaryOrig = session.originMap[session.primaryId];
				if (!primaryOrig) return;
				let nextPrimaryX = snapValue(primaryOrig.x + dx);
				let nextPrimaryY = snapValue(primaryOrig.y + dy);
				const guides = {};
				const snapTargetsX = [
					0,
					canvasWidth / 2,
					canvasWidth
				];
				const snapTargetsY = [
					0,
					canvasHeight / 2,
					canvasHeight
				];
				for (const other of latestElementsRef.current) {
					if (session.activeIds.includes(other.id) || other.visible === false) continue;
					snapTargetsX.push(other.x, other.x + other.width / 2, other.x + other.width);
					snapTargetsY.push(other.y, other.y + other.height / 2, other.y + other.height);
				}
				const pLeft = nextPrimaryX;
				const pCenterX = nextPrimaryX + primaryOrig.width / 2;
				const pRight = nextPrimaryX + primaryOrig.width;
				let snappedX = false;
				for (const tx of snapTargetsX) {
					if (Math.abs(pCenterX - tx) <= 8) {
						nextPrimaryX = Math.round(tx - primaryOrig.width / 2);
						guides.x = tx;
						snappedX = true;
						break;
					}
					if (Math.abs(pLeft - tx) <= 7) {
						nextPrimaryX = Math.round(tx);
						guides.x = tx;
						snappedX = true;
						break;
					}
					if (Math.abs(pRight - tx) <= 7) {
						nextPrimaryX = Math.round(tx - primaryOrig.width);
						guides.x = tx;
						snappedX = true;
						break;
					}
				}
				if (!snappedX) guides.x = void 0;
				const pTop = nextPrimaryY;
				const pCenterY = nextPrimaryY + primaryOrig.height / 2;
				const pBottom = nextPrimaryY + primaryOrig.height;
				for (const ty of snapTargetsY) {
					if (Math.abs(pCenterY - ty) <= 8) {
						nextPrimaryY = Math.round(ty - primaryOrig.height / 2);
						guides.y = ty;
						break;
					}
					if (Math.abs(pTop - ty) <= 7) {
						nextPrimaryY = Math.round(ty);
						guides.y = ty;
						break;
					}
					if (Math.abs(pBottom - ty) <= 7) {
						nextPrimaryY = Math.round(ty - primaryOrig.height);
						guides.y = ty;
						break;
					}
				}
				setActiveGuides(guides);
				const appliedDx = nextPrimaryX - primaryOrig.x;
				const appliedDy = nextPrimaryY - primaryOrig.y;
				onElementsLiveChange(latestElementsRef.current.map((el) => {
					if (!session.activeIds.includes(el.id) || isEffectivelyLocked(el)) return el;
					const o = session.originMap[el.id];
					if (!o) return el;
					return {
						...el,
						x: Math.round(o.x + appliedDx),
						y: Math.round(o.y + appliedDy)
					};
				}));
				return;
			}
			if (session.kind === "group_resize" && session.handle && session.groupBoxOrigin) {
				const gb = session.groupBoxOrigin;
				let { x, y, width, height } = gb;
				const h = session.handle;
				const minBox = 24;
				if (h.includes("e")) width = Math.max(minBox, snapValue(gb.width + dx));
				if (h.includes("s")) height = Math.max(minBox, snapValue(gb.height + dy));
				if (h.includes("w")) {
					const newX = snapValue(gb.x + dx);
					const newW = gb.x + gb.width - newX;
					if (newW >= minBox) {
						x = newX;
						width = newW;
					}
				}
				if (h.includes("n")) {
					const newY = snapValue(gb.y + dy);
					const newH = gb.y + gb.height - newY;
					if (newH >= minBox) {
						y = newY;
						height = newH;
					}
				}
				const scaleX = width / Math.max(1, gb.width);
				const scaleY = height / Math.max(1, gb.height);
				onElementsLiveChange(latestElementsRef.current.map((el) => {
					if (!session.activeIds.includes(el.id) || isEffectivelyLocked(el)) return el;
					const orig = session.originMap[el.id];
					if (!orig) return el;
					return {
						...el,
						x: Math.round(x + (orig.x - gb.x) * scaleX),
						y: Math.round(y + (orig.y - gb.y) * scaleY),
						width: Math.max(8, Math.round(orig.width * scaleX)),
						height: Math.max(4, Math.round(orig.height * scaleY))
					};
				}));
				return;
			}
			if (session.kind === "resize" && session.handle) {
				const orig = session.originMap[session.primaryId];
				const targetEl = latestElementsRef.current.find((i) => i.id === session.primaryId);
				if (!orig || !targetEl || isEffectivelyLocked(targetEl)) return;
				let { x, y, width, height } = orig;
				const h = session.handle;
				const minW = 24;
				const minH = 4;
				if (h.includes("e")) width = Math.max(minW, snapValue(orig.width + dx));
				if (h.includes("s")) height = Math.max(minH, snapValue(orig.height + dy));
				if (h.includes("w")) {
					const newX = snapValue(orig.x + dx);
					const newW = orig.x + orig.width - newX;
					if (newW >= minW) {
						x = newX;
						width = newW;
					}
				}
				if (h.includes("n")) {
					const newY = snapValue(orig.y + dy);
					const newH = orig.y + orig.height - newY;
					if (newH >= minH) {
						y = newY;
						height = newH;
					}
				}
				if ((targetEl.lockAspectRatio || e.shiftKey) && orig.height > 0 && orig.width > 0) {
					const ratio = orig.width / orig.height;
					if (h === "e" || h === "w") height = Math.max(minH, Math.round(width / ratio));
					else if (h === "n" || h === "s") width = Math.max(minW, Math.round(height * ratio));
					else {
						height = Math.max(minH, Math.round(width / ratio));
						if (h.includes("n")) y = orig.y + orig.height - height;
					}
				}
				onElementsLiveChange(latestElementsRef.current.map((el) => el.id === session.primaryId ? {
					...el,
					x: Math.round(x),
					y: Math.round(y),
					width: Math.round(width),
					height: Math.round(height)
				} : el));
				return;
			}
			if (session.kind === "rotate") {
				const orig = session.originMap[session.primaryId];
				if (!orig) return;
				const nextRot = Math.round(((orig.rotation + dx * .5) % 360 + 360) % 360);
				const normalizedRot = nextRot > 180 ? nextRot - 360 : nextRot;
				onElementsLiveChange(latestElementsRef.current.map((el) => el.id === session.primaryId && !isEffectivelyLocked(el) ? {
					...el,
					rotation: normalizedRot
				} : el));
			}
		};
		const onMouseUp = () => {
			const session = dragSessionRef.current;
			if (!session) return;
			dragSessionRef.current = null;
			setActiveGuides({});
			if (session.kind === "marquee") {
				const box = marqueeRectRef.current;
				marqueeRectRef.current = null;
				setMarqueeRect(null);
				if (box && (box.width > 6 || box.height > 6)) {
					const hitIds = latestElementsRef.current.filter((el) => {
						if (!isEffectivelyVisible(el)) return false;
						const overlapX = el.x < box.x + box.width && el.x + el.width > box.x;
						const overlapY = el.y < box.y + box.height && el.y + el.height > box.y;
						return overlapX && overlapY;
					}).map((el) => el.id);
					if (session.shiftAdditive) onSelectElements(Array.from(/* @__PURE__ */ new Set([...selectedIds, ...hitIds])));
					else onSelectElements(hitIds);
				} else if (!session.shiftAdditive) onSelectElements([]);
				return;
			}
			onElementsCommit(latestElementsRef.current, session.kind);
		};
		window.addEventListener("mousemove", onMouseMove);
		window.addEventListener("mouseup", onMouseUp);
		return () => {
			window.removeEventListener("mousemove", onMouseMove);
			window.removeEventListener("mouseup", onMouseUp);
		};
	}, [
		effectiveScale,
		snapValue,
		canvasWidth,
		canvasHeight,
		onElementsLiveChange,
		onElementsCommit,
		onSelectElements,
		selectedIds,
		isEffectivelyLocked,
		isEffectivelyVisible
	]);
	const startMarqueeSelection = (e) => {
		if (e.button !== 0 || !stageRef.current) return;
		const rect = stageRef.current.getBoundingClientRect();
		const cx = Math.max(0, Math.min(canvasWidth, (e.clientX - rect.left) / effectiveScale));
		const cy = Math.max(0, Math.min(canvasHeight, (e.clientY - rect.top) / effectiveScale));
		dragSessionRef.current = {
			kind: "marquee",
			startClientX: e.clientX,
			startClientY: e.clientY,
			startCanvasX: cx,
			startCanvasY: cy,
			shiftAdditive: e.shiftKey,
			originMap: {},
			activeIds: [],
			primaryId: ""
		};
		const initial = {
			x: cx,
			y: cy,
			width: 0,
			height: 0
		};
		marqueeRectRef.current = initial;
		setMarqueeRect(initial);
	};
	const startDragMove = (e, el) => {
		e.stopPropagation();
		const isShift = e.shiftKey;
		let nextSelected;
		if (isShift) nextSelected = selectedIds.includes(el.id) ? selectedIds.filter((id) => id !== el.id) : [...selectedIds, el.id];
		else if (el.groupId) nextSelected = elements.filter((item) => item.groupId === el.groupId).map((i) => i.id);
		else if (selectedIds.includes(el.id)) nextSelected = selectedIds;
		else nextSelected = [el.id];
		onSelectElements(nextSelected);
		if (isEffectivelyLocked(el)) return;
		const originMap = {};
		for (const item of elements) if (nextSelected.includes(item.id)) originMap[item.id] = {
			x: item.x,
			y: item.y,
			width: item.width,
			height: item.height,
			rotation: item.rotation || 0
		};
		dragSessionRef.current = {
			kind: "move",
			startClientX: e.clientX,
			startClientY: e.clientY,
			originMap,
			activeIds: nextSelected,
			primaryId: el.id
		};
	};
	const startHandleDrag = (e, el, handle) => {
		e.stopPropagation();
		if (isEffectivelyLocked(el)) return;
		dragSessionRef.current = {
			kind: handle === "rotate" ? "rotate" : "resize",
			handle,
			startClientX: e.clientX,
			startClientY: e.clientY,
			originMap: { [el.id]: {
				x: el.x,
				y: el.y,
				width: el.width,
				height: el.height,
				rotation: el.rotation || 0
			} },
			activeIds: [el.id],
			primaryId: el.id
		};
	};
	const multiSelectionBox = (0, import_react.useMemo)(() => {
		if (selectedIds.length <= 1) return null;
		const selectedItems = elements.filter((el) => selectedIds.includes(el.id) && isEffectivelyVisible(el));
		if (selectedItems.length <= 1) return null;
		let minX = 1e400;
		let minY = 1e400;
		let maxX = -1e400;
		let maxY = -1e400;
		for (const el of selectedItems) {
			minX = Math.min(minX, el.x);
			minY = Math.min(minY, el.y);
			maxX = Math.max(maxX, el.x + el.width);
			maxY = Math.max(maxY, el.y + el.height);
		}
		const anyUnlocked = selectedItems.some((el) => !isEffectivelyLocked(el));
		return {
			x: minX,
			y: minY,
			width: Math.max(8, maxX - minX),
			height: Math.max(4, maxY - minY),
			anyUnlocked
		};
	}, [
		elements,
		selectedIds,
		isEffectivelyVisible,
		isEffectivelyLocked
	]);
	const startGroupResizeDrag = (e, handle) => {
		e.stopPropagation();
		if (!multiSelectionBox || !multiSelectionBox.anyUnlocked) return;
		const originMap = {};
		for (const el of elements) if (selectedIds.includes(el.id)) originMap[el.id] = {
			x: el.x,
			y: el.y,
			width: el.width,
			height: el.height,
			rotation: el.rotation || 0
		};
		dragSessionRef.current = {
			kind: "group_resize",
			handle,
			startClientX: e.clientX,
			startClientY: e.clientY,
			originMap,
			groupBoxOrigin: {
				x: multiSelectionBox.x,
				y: multiSelectionBox.y,
				width: multiSelectionBox.width,
				height: multiSelectionBox.height
			},
			activeIds: selectedIds,
			primaryId: selectedIds[0]
		};
	};
	const sortedElements = (0, import_react.useMemo)(() => [...elements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)), [elements]);
	const safeCustomBg = customBgUrl && isSafeGraphicsUrl(customBgUrl) ? customBgUrl : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col h-full rounded-xl border border-slate-800 bg-[#090d16] overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-3 py-2 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1",
							children: "Stage:"
						}),
						[
							{
								id: "stadium",
								label: "Stadium"
							},
							{
								id: "turf",
								label: "Turf"
							},
							{
								id: "checkerboard",
								label: "Transparent"
							}
						].map((bg) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onChangePreviewBg(bg.id),
							className: `px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${previewBg === bg.id ? "bg-[#EA580C] text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`,
							children: bg.label
						}, bg.id)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => bgFileInputRef.current?.click(),
							className: `inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${previewBg === "custom" ? "bg-[#EA580C] text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image$1, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Frame" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: bgFileInputRef,
							type: "file",
							accept: "image/png,image/jpeg,image/webp",
							className: "hidden",
							onChange: (e) => {
								const file = e.target.files?.[0];
								if (file) onUploadCustomBg(file);
								e.target.value = "";
							}
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onChangeShowGrid(!showGrid),
							title: "Toggle Alignment Grid",
							className: `inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${showGrid ? "bg-slate-700 text-white" : "bg-slate-800 text-slate-400"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Grid3x3, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grid" })]
						}),
						onChangeGridSpacing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							"aria-label": "Grid Spacing",
							value: gridSpacing,
							onChange: (e) => onChangeGridSpacing(Number(e.target.value)),
							className: "px-1.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 10,
									children: "10px"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 20,
									children: "20px"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 40,
									children: "40px"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: 50,
									children: "50px"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onChangeSnapToGrid(!snapToGrid),
							title: "Snap movement & sizing to grid",
							className: `inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${snapToGrid ? "bg-slate-700 text-white" : "bg-slate-800 text-slate-400"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Magnet, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Snap" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onChangeShowSafeMargins(!showSafeMargins),
							title: "Show Broadcast Title & Action Safe Margins",
							className: `inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${showSafeMargins ? "bg-slate-700 text-white" : "bg-slate-800 text-slate-400"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Safe" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onChangeShowScoreboardSafeZone(!showScoreboardSafeZone),
							title: "Show Scoreboard Bar Reference Zone",
							className: `inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${showScoreboardSafeZone ? "bg-slate-700 text-white" : "bg-slate-800 text-slate-400"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Score Zone" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-px bg-slate-700 mx-0.5" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onChangeZoomMode(Math.max(.2, Number((effectiveScale - .1).toFixed(2)))),
							className: "p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300",
							title: "Zoom Out",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomOut, { className: "w-3.5 h-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onChangeZoomMode("fit"),
							className: `px-2 py-1 rounded text-[11px] font-mono tabular-nums ${zoomMode === "fit" ? "bg-[#EA580C] text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`,
							title: "Fit Canvas to Screen",
							children: zoomMode === "fit" ? "FIT" : `${Math.round(effectiveScale * 100)}%`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onChangeZoomMode(Math.min(1.5, Number((effectiveScale + .1).toFixed(2)))),
							className: "p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300",
							title: "Zoom In",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomIn, { className: "w-3.5 h-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onChangeZoomMode("fit"),
							className: "p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300",
							title: "Reset Zoom to Fit",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" })
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				ref: viewportRef,
				onMouseDown: (e) => {
					if (e.target === viewportRef.current) onSelectElements([]);
				},
				className: "flex-1 min-h-[380px] lg:min-h-[520px] overflow-auto flex items-center justify-center p-5 bg-[#050811] select-none relative",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					style: {
						width: Math.round(canvasWidth * effectiveScale),
						height: Math.round(canvasHeight * effectiveScale)
					},
					className: "relative shrink-0 shadow-2xl border border-slate-700/80",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: stageRef,
						"data-no-pull-refresh": "true",
						onMouseDown: startMarqueeSelection,
						className: `relative overflow-hidden ${previewBg === "checkerboard" ? "obs-checkerboard" : "bg-slate-950"}`,
						style: {
							width: canvasWidth,
							height: canvasHeight,
							transform: `scale(${effectiveScale})`,
							transformOrigin: "top left"
						},
						children: [
							previewBg === "stadium" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute inset-0 pointer-events-none",
								style: { background: "radial-gradient(ellipse at 25% 15%, rgba(251,191,36,0.22), transparent 45%), radial-gradient(ellipse at 75% 15%, rgba(56,189,248,0.18), transparent 45%), linear-gradient(180deg, #090d16 0%, #0f172a 48%, #064e3b 72%, #022c22 100%)" }
							}),
							previewBg === "turf" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute inset-0 pointer-events-none",
								style: { background: "repeating-linear-gradient(90deg, rgba(16,185,129,0.08) 0px, rgba(16,185,129,0.08) 120px, rgba(5,150,105,0.12) 120px, rgba(5,150,105,0.12) 240px), linear-gradient(180deg, #065f46 0%, #064e3b 65%, #022c22 100%)" }
							}),
							previewBg === "custom" && safeCustomBg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: safeCustomBg,
								alt: "Custom Stage Frame",
								className: "absolute inset-0 w-full h-full object-cover pointer-events-none"
							}),
							showGrid && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute inset-0 pointer-events-none",
								style: {
									backgroundImage: "linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.07) 1px, transparent 1px)",
									backgroundSize: `${gridSpacing * 2}px ${gridSpacing * 2}px`
								}
							}),
							showSafeMargins && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute border border-dashed border-sky-400/45 pointer-events-none",
								style: {
									left: Math.round(canvasWidth * .035),
									top: Math.round(canvasHeight * .035),
									right: Math.round(canvasWidth * .035),
									bottom: Math.round(canvasHeight * .035)
								}
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute border border-dashed border-amber-400/50 pointer-events-none",
								style: {
									left: Math.round(canvasWidth * .05),
									top: Math.round(canvasHeight * .05),
									right: Math.round(canvasWidth * .05),
									bottom: Math.round(canvasHeight * .05)
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute top-1 left-2 text-[14px] font-mono font-bold text-amber-300/80 uppercase tracking-wider",
									children: "Title Safe Zone (90%)"
								})
							})] }),
							showScoreboardSafeZone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute border-2 border-dashed border-orange-500/60 bg-orange-500/10 rounded-xl pointer-events-none flex items-center justify-center",
								style: {
									left: Math.round(canvasWidth * .2),
									bottom: 24,
									width: Math.round(canvasWidth * .6),
									height: 112
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[18px] font-bold uppercase tracking-widest text-orange-300",
									children: "MaidanLive Scoreboard Safe Zone"
								})
							}),
							activeGuides.x !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute top-0 bottom-0 w-[2px] bg-[#EA580C] pointer-events-none z-50",
								style: { left: activeGuides.x }
							}),
							activeGuides.y !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute left-0 right-0 h-[2px] bg-[#EA580C] pointer-events-none z-50",
								style: { top: activeGuides.y }
							}),
							sortedElements.map((el) => {
								if (!isEffectivelyVisible(el)) return null;
								const isSelected = selectedIds.includes(el.id);
								const isSingleSelected = selectedIds.length === 1 && selectedIds[0] === el.id;
								const locked = isEffectivelyLocked(el);
								const grp = el.groupId ? groupMap.get(el.groupId) : void 0;
								const combinedOpacity = (typeof el.opacity === "number" ? el.opacity : 1) * (typeof grp?.opacity === "number" ? grp.opacity : 1);
								const rot = el.rotation || 0;
								const sx = el.scaleX ?? 1;
								const sy = el.scaleY ?? 1;
								const transformStr = rot !== 0 || sx !== 1 || sy !== 1 ? `rotate(${rot}deg) scale(${sx}, ${sy})` : void 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onMouseDown: (e) => startDragMove(e, el),
									onClick: (e) => e.stopPropagation(),
									style: {
										position: "absolute",
										left: el.x,
										top: el.y,
										width: el.width,
										height: el.height,
										zIndex: el.zIndex || 1,
										opacity: combinedOpacity,
										transform: transformStr,
										transformOrigin: getAnchorTransformOrigin(el.anchorPoint),
										cursor: locked ? "not-allowed" : "move"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicElementContent, {
										element: el,
										matchId,
										tournamentId,
										isEditorPlaceholder: true
									}), isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `absolute inset-0 pointer-events-none border-2 ${locked ? "border-amber-400" : selectedIds.length > 1 ? "border-sky-400" : "border-[#EA580C]"}`,
										children: [isSingleSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "absolute -top-7 left-0 px-2 py-0.5 rounded bg-[#EA580C] text-white text-[14px] font-mono font-bold whitespace-nowrap shadow",
											children: [
												el.layerName,
												" (",
												el.width,
												"×",
												el.height,
												")"
											]
										}), isSingleSelected && !locked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [[
											{
												id: "nw",
												cls: "-top-2 -left-2 cursor-nwse-resize"
											},
											{
												id: "n",
												cls: "-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize"
											},
											{
												id: "ne",
												cls: "-top-2 -right-2 cursor-nesw-resize"
											},
											{
												id: "e",
												cls: "top-1/2 -right-2 -translate-y-1/2 cursor-ew-resize"
											},
											{
												id: "se",
												cls: "-bottom-2 -right-2 cursor-nwse-resize"
											},
											{
												id: "s",
												cls: "-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize"
											},
											{
												id: "sw",
												cls: "-bottom-2 -left-2 cursor-nesw-resize"
											},
											{
												id: "w",
												cls: "top-1/2 -left-2 -translate-y-1/2 cursor-ew-resize"
											}
										].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											onMouseDown: (e) => startHandleDrag(e, el, h.id),
											className: `pointer-events-auto absolute w-4 h-4 rounded-sm bg-white border-2 border-[#EA580C] shadow ${h.cls}`
										}, h.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											onMouseDown: (e) => startHandleDrag(e, el, "rotate"),
											title: "Drag horizontally to rotate",
											className: "pointer-events-auto absolute -top-10 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-2 border-sky-500 shadow cursor-grab flex items-center justify-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "w-3 h-3 text-sky-600" })
										})] })]
									})]
								}, el.id);
							}),
							multiSelectionBox && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute pointer-events-none border-2 border-dashed border-[#EA580C] z-[9990]",
								style: {
									left: multiSelectionBox.x,
									top: multiSelectionBox.y,
									width: multiSelectionBox.width,
									height: multiSelectionBox.height
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "absolute -top-7 left-0 px-2 py-0.5 rounded bg-slate-900 border border-[#EA580C] text-white text-[14px] font-mono font-bold whitespace-nowrap shadow",
									children: [
										"Selection (",
										selectedIds.length,
										" items · ",
										Math.round(multiSelectionBox.width),
										"×",
										Math.round(multiSelectionBox.height),
										")"
									]
								}), multiSelectionBox.anyUnlocked && [
									{
										id: "nw",
										cls: "-top-2 -left-2 cursor-nwse-resize"
									},
									{
										id: "n",
										cls: "-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize"
									},
									{
										id: "ne",
										cls: "-top-2 -right-2 cursor-nesw-resize"
									},
									{
										id: "e",
										cls: "top-1/2 -right-2 -translate-y-1/2 cursor-ew-resize"
									},
									{
										id: "se",
										cls: "-bottom-2 -right-2 cursor-nwse-resize"
									},
									{
										id: "s",
										cls: "-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize"
									},
									{
										id: "sw",
										cls: "-bottom-2 -left-2 cursor-nesw-resize"
									},
									{
										id: "w",
										cls: "top-1/2 -left-2 -translate-y-1/2 cursor-ew-resize"
									}
								].map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									onMouseDown: (e) => startGroupResizeDrag(e, h.id),
									className: `pointer-events-auto absolute w-4 h-4 rounded-sm bg-white border-2 border-[#EA580C] shadow ${h.cls}`
								}, h.id))]
							}),
							marqueeRect && (marqueeRect.width > 3 || marqueeRect.height > 3) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute pointer-events-none border-2 border-[#EA580C] bg-[#EA580C]/15 z-[9995]",
								style: {
									left: marqueeRect.x,
									top: marqueeRect.y,
									width: marqueeRect.width,
									height: marqueeRect.height
								}
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-3 py-1.5 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Canvas: ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
						className: "text-slate-200",
						children: [
							canvasWidth,
							"×",
							canvasHeight
						]
					}),
					" · Layers:",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: "text-slate-200",
						children: elements.length
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Drag empty canvas to box-select · Arrows Nudge (Shift=10px) · Ctrl+C/V Copy/Paste · Ctrl+D Duplicate · Del Delete" })]
			})
		]
	});
};
// src/components/obsGraphics/GraphicsLayersPanel.tsx
function elementIcon(type) {
	switch (type) {
		case "text": return Type;
		case "image":
		case "logo": return Image$1;
		case "qr": return QrCode;
		case "icon": return Sparkles;
		default: return Shapes;
	}
}
var GraphicsLayersPanel = ({ elements, groups = [], selectedIds, onSelect, onUpdateElements, onUpdateGroups, onDuplicateIds, onDeleteIds }) => {
	const [renamingId, setRenamingId] = (0, import_react.useState)(null);
	const [renameDraft, setRenameDraft] = (0, import_react.useState)("");
	const [renamingGroupId, setRenamingGroupId] = (0, import_react.useState)(null);
	const [groupRenameDraft, setGroupRenameDraft] = (0, import_react.useState)("");
	const layersDescending = (0, import_react.useMemo)(() => [...elements].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0)), [elements]);
	const activeGroupIds = (0, import_react.useMemo)(() => {
		const ids = /* @__PURE__ */ new Set();
		for (const el of elements) if (el.groupId) ids.add(el.groupId);
		return Array.from(ids);
	}, [elements]);
	const resolvedGroups = (0, import_react.useMemo)(() => {
		const byId = new Map(groups.map((g) => [g.groupId, g]));
		return activeGroupIds.map((gid, index) => {
			return byId.get(gid) || {
				groupId: gid,
				name: `Group ${index + 1}`,
				opacity: 1,
				locked: false,
				visible: true,
				animation: {}
			};
		});
	}, [groups, activeGroupIds]);
	const selectedHasGroup = (0, import_react.useMemo)(() => selectedIds.some((id) => {
		const el = elements.find((item) => item.id === id);
		return Boolean(el?.groupId);
	}), [elements, selectedIds]);
	const moveLayerZ = (id, direction) => {
		const orderedAsc = [...elements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
		const idx = orderedAsc.findIndex((e) => e.id === id);
		if (idx === -1) return;
		const swapIdx = direction === "up" ? idx + 1 : idx - 1;
		if (swapIdx < 0 || swapIdx >= orderedAsc.length) return;
		const [moved] = orderedAsc.splice(idx, 1);
		orderedAsc.splice(swapIdx, 0, moved);
		onUpdateElements(orderedAsc.map((el, i) => ({
			...el,
			zIndex: i + 1
		})), "Reorder layer");
	};
	const handleGroupSelected = () => {
		if (selectedIds.length < 2) return;
		const gid = `grp_${Date.now().toString(36)}`;
		onUpdateElements(elements.map((el) => selectedIds.includes(el.id) ? {
			...el,
			groupId: gid
		} : el), "Group layers");
		if (onUpdateGroups) onUpdateGroups([...resolvedGroups, {
			groupId: gid,
			name: `Group ${resolvedGroups.length + 1}`,
			opacity: 1,
			locked: false,
			visible: true,
			animation: {}
		}]);
	};
	const handleUngroupSelected = () => {
		const groupIdsToRemove = new Set(elements.filter((el) => selectedIds.includes(el.id) && el.groupId).map((el) => el.groupId));
		if (groupIdsToRemove.size === 0) return;
		onUpdateElements(elements.map((el) => el.groupId && groupIdsToRemove.has(el.groupId) ? {
			...el,
			groupId: void 0
		} : el), "Ungroup layers");
		if (onUpdateGroups) onUpdateGroups(resolvedGroups.filter((g) => !groupIdsToRemove.has(g.groupId)));
	};
	const updateGroupMeta = (groupId, patch) => {
		if (!onUpdateGroups) return;
		onUpdateGroups(resolvedGroups.map((g) => g.groupId === groupId ? {
			...g,
			...patch
		} : g));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Layers (",
						elements.length,
						")"
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: selectedIds.length < 2,
						onClick: handleGroupSelected,
						title: "Group selected layers (Shift-click or drag-box to select multiple)",
						className: "px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Group, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Group" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !selectedHasGroup,
						onClick: handleUngroupSelected,
						title: "Ungroup selected layers",
						className: "px-2 py-1 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ungroup, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Ungroup" })]
					})]
				})]
			}),
			resolvedGroups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1.5 border-b border-slate-200 pb-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
					children: [
						"Groups (",
						resolvedGroups.length,
						")"
					]
				}), resolvedGroups.map((grp) => {
					const memberIds = elements.filter((e) => e.groupId === grp.groupId).map((e) => e.id);
					const allSelected = memberIds.length > 0 && memberIds.every((id) => selectedIds.includes(id));
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `p-2 rounded-lg border text-xs space-y-2 ${allSelected ? "border-[#EA580C] bg-orange-50/60" : "border-slate-200 bg-slate-50"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => onSelect(memberIds),
								className: "flex items-center gap-1.5 min-w-0 flex-1 text-left",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Folder, { className: "w-3.5 h-3.5 text-sky-600 shrink-0" }), renamingGroupId === grp.groupId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									autoFocus: true,
									value: groupRenameDraft,
									onClick: (e) => e.stopPropagation(),
									onChange: (e) => setGroupRenameDraft(e.target.value),
									onBlur: () => {
										updateGroupMeta(grp.groupId, { name: groupRenameDraft.trim() || grp.name });
										setRenamingGroupId(null);
									},
									onKeyDown: (e) => {
										if (e.key === "Enter") e.currentTarget.blur();
									},
									className: "flex-1 min-w-0 px-1.5 py-0.5 text-xs border border-[#EA580C] rounded bg-white"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-bold text-slate-900 truncate",
									children: [
										grp.name,
										" (",
										memberIds.length,
										")"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-0.5 shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setRenamingGroupId(grp.groupId);
											setGroupRenameDraft(grp.name);
										},
										title: "Rename group",
										className: "p-1 text-slate-400 hover:text-slate-700",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => updateGroupMeta(grp.groupId, { visible: grp.visible === false }),
										title: grp.visible === false ? "Show group" : "Hide group",
										className: `p-1 ${grp.visible === false ? "text-red-500" : "text-slate-600"}`,
										children: grp.visible === false ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => updateGroupMeta(grp.groupId, { locked: !grp.locked }),
										title: grp.locked ? "Unlock group" : "Lock group",
										className: `p-1 ${grp.locked ? "text-amber-600" : "text-slate-400 hover:text-slate-700"}`,
										children: grp.locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3 h-3" })
									})
								]
							})]
						}), onUpdateGroups && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-1.5 text-[10px]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "col-span-2 flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500 font-semibold w-16 shrink-0",
										children: [
											"Opacity ",
											Math.round((grp.opacity ?? 1) * 100),
											"%"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 0,
										max: 1,
										step: .05,
										value: grp.opacity ?? 1,
										onChange: (e) => updateGroupMeta(grp.groupId, { opacity: Number(e.target.value) }),
										className: "flex-1 accent-[#EA580C]"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": `${grp.name} Entry Animation`,
									value: grp.animation?.style || "none",
									onChange: (e) => updateGroupMeta(grp.groupId, { animation: {
										...grp.animation || {},
										style: e.target.value
									} }),
									className: "px-1.5 py-1 rounded border border-slate-200 bg-white text-[10px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "none",
										children: "Grp Entry: Element"
									}), GRAPHICS_ENTRY_ANIMATIONS.filter((a) => a.id !== "none").map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: a.id,
										children: ["Entry: ", a.label]
									}, a.id))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": `${grp.name} Exit Animation`,
									value: grp.animation?.exitStyle || "none",
									onChange: (e) => updateGroupMeta(grp.groupId, { animation: {
										...grp.animation || {},
										exitStyle: e.target.value
									} }),
									className: "px-1.5 py-1 rounded border border-slate-200 bg-white text-[10px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "none",
										children: "Grp Exit: Element"
									}), GRAPHICS_EXIT_ANIMATIONS.filter((a) => a.id !== "none").map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: a.id,
										children: ["Exit: ", a.label]
									}, a.id))]
								})
							]
						})]
					}, grp.groupId);
				})]
			}),
			layersDescending.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-500 py-4 text-center border border-dashed border-slate-300 rounded-lg",
				children: "No layers yet. Add Text, Image, Logo, QR Code, Icon, or Shape above."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-1.5 max-h-[340px] overflow-y-auto pr-0.5",
				children: layersDescending.map((el, idx) => {
					const Icon = elementIcon(el.type);
					const selected = selectedIds.includes(el.id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						onClick: (e) => {
							if (e.shiftKey || e.ctrlKey || e.metaKey) onSelect(selected ? selectedIds.filter((id) => id !== el.id) : [...selectedIds, el.id]);
							else onSelect([el.id]);
						},
						className: `p-2 rounded-lg border text-xs cursor-pointer transition-colors ${selected ? "border-[#EA580C] bg-orange-50/70" : "border-slate-200 bg-white hover:bg-slate-50"}`,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }),
									renamingId === el.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										autoFocus: true,
										value: renameDraft,
										onClick: (e) => e.stopPropagation(),
										onChange: (e) => setRenameDraft(e.target.value),
										onBlur: () => {
											onUpdateElements(elements.map((item) => item.id === el.id ? {
												...item,
												layerName: renameDraft.trim() || item.layerName
											} : item), "Rename layer");
											setRenamingId(null);
										},
										onKeyDown: (e) => {
											if (e.key === "Enter") e.currentTarget.blur();
										},
										className: "flex-1 min-w-0 px-1.5 py-0.5 text-xs border border-[#EA580C] rounded bg-white"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-900 truncate",
										onDoubleClick: (e) => {
											e.stopPropagation();
											setRenamingId(el.id);
											setRenameDraft(el.layerName);
										},
										children: el.layerName
									}),
									el.groupId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-mono text-sky-700 shrink-0",
										children: "· Grp"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-0.5 shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.stopPropagation();
											setRenamingId(el.id);
											setRenameDraft(el.layerName);
										},
										title: "Rename layer",
										className: "p-1 text-slate-400 hover:text-slate-700",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: idx === 0,
										onClick: (e) => {
											e.stopPropagation();
											moveLayerZ(el.id, "up");
										},
										title: "Bring Forward",
										className: "p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: idx === layersDescending.length - 1,
										onClick: (e) => {
											e.stopPropagation();
											moveLayerZ(el.id, "down");
										},
										title: "Send Backward",
										className: "p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.stopPropagation();
											onUpdateElements(elements.map((item) => item.id === el.id ? {
												...item,
												visible: !item.visible
											} : item), "Toggle visibility");
										},
										title: el.visible ? "Hide layer" : "Show layer",
										className: `p-1 ${el.visible ? "text-slate-600 hover:text-slate-900" : "text-red-500"}`,
										children: el.visible ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.stopPropagation();
											onUpdateElements(elements.map((item) => item.id === el.id ? {
												...item,
												locked: !item.locked
											} : item), "Toggle lock");
										},
										title: el.locked ? "Unlock layer" : "Lock layer",
										className: `p-1 ${el.locked ? "text-amber-600" : "text-slate-400 hover:text-slate-700"}`,
										children: el.locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.stopPropagation();
											onDuplicateIds([el.id]);
										},
										title: "Duplicate layer",
										className: "p-1 text-slate-400 hover:text-slate-700",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: (e) => {
											e.stopPropagation();
											onDeleteIds([el.id]);
										},
										title: "Delete layer",
										className: "p-1 text-slate-400 hover:text-red-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" })
									})
								]
							})]
						})
					}, el.id);
				})
			})
		]
	});
};
// src/components/obsGraphics/GraphicsPropertiesPanel.tsx
var ColorHexRgbField = ({ label, value, onChange, allowTransparent = false }) => {
	const safeHex = hexFromColor(value, "#ffffff");
	const rgb = rgbFromColor(safeHex);
	const isTransparent = value === "transparent";
	const setRgbChannel = (ch, num) => {
		const clamped = Math.max(0, Math.min(255, Math.round(num) || 0));
		const next = {
			...rgb,
			[ch]: clamped
		};
		const toHex = (n) => n.toString(16).padStart(2, "0");
		onChange(`#${toHex(next.r)}${toHex(next.g)}${toHex(next.b)}`);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[10px] font-semibold text-slate-600",
				children: label
			}), allowTransparent && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onChange("transparent"),
				className: `px-1.5 py-0.5 text-[10px] rounded border ${isTransparent ? "bg-slate-900 text-white border-slate-900" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`,
				children: "None"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "color",
					value: safeHex,
					onChange: (e) => onChange(e.target.value),
					className: "w-7 h-7 rounded cursor-pointer border border-slate-300 shrink-0"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					value: isTransparent ? "transparent" : safeHex,
					onChange: (e) => {
						const v = e.target.value.trim();
						if (/^#[0-9a-fA-F]{6}$/.test(v) || v === "transparent") onChange(v);
					},
					className: "w-20 min-h-[28px] px-1.5 font-mono text-[11px] border border-slate-300 rounded bg-white",
					placeholder: "#ffffff"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-0.5 flex-1",
					children: [
						"r",
						"g",
						"b"
					].map((ch) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						max: 255,
						"aria-label": `${label} ${ch.toUpperCase()}`,
						value: rgb[ch],
						onChange: (e) => setRgbChannel(ch, Number(e.target.value)),
						className: "w-full min-h-[28px] px-1 text-center font-mono tabular-nums text-[10px] border border-slate-300 rounded bg-white"
					}, ch))
				})
			]
		})]
	});
};
var GradientEditorBlock = ({ label, gradient, defaultFrom, defaultTo, defaultAngle = 135, onChange }) => {
	const enabled = Boolean(gradient?.enabled);
	const from = gradient?.from || defaultFrom;
	const to = gradient?.to || defaultTo;
	const angle = gradient?.angle ?? defaultAngle;
	const stops = Array.isArray(gradient?.stops) && gradient.stops.length >= 2 ? gradient.stops : [{
		color: from,
		position: 0
	}, {
		color: to,
		position: 100
	}];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1.5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
			className: "flex items-center gap-2 text-[11px]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "checkbox",
				checked: enabled,
				onChange: (e) => onChange({
					enabled: e.target.checked,
					from,
					to,
					angle,
					stops
				}),
				className: "rounded border-slate-300 text-[#EA580C]"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold text-slate-700",
				children: label
			})]
		}), enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-2 rounded-lg border border-slate-200 bg-slate-50 space-y-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-600",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Angle (°)" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						max: 360,
						value: angle,
						onChange: (e) => onChange({
							enabled: true,
							from,
							to,
							angle: Math.max(0, Math.min(360, Number(e.target.value) || 0)),
							stops
						}),
						className: "w-14 min-h-[26px] px-1.5 font-mono border border-slate-300 rounded bg-white"
					})]
				}), stops.length < 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onChange({
						enabled: true,
						from,
						to,
						angle,
						stops: [...stops, {
							color: "#ea580c",
							position: 50
						}]
					}),
					className: "inline-flex items-center gap-0.5 px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[10px] font-semibold text-slate-700",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Stop" })]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-1",
				children: stops.map((st, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "color",
							value: hexFromColor(st.color, "#0f172a"),
							onChange: (e) => {
								const nextStops = stops.map((item, i) => i === idx ? {
									...item,
									color: e.target.value
								} : item);
								onChange({
									enabled: true,
									from: nextStops[0]?.color || from,
									to: nextStops[nextStops.length - 1]?.color || to,
									angle,
									stops: nextStops
								});
							},
							className: "w-6 h-6 rounded border border-slate-300"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 100,
							value: st.position,
							onChange: (e) => {
								const pos = Math.max(0, Math.min(100, Number(e.target.value) || 0));
								const nextStops = stops.map((item, i) => i === idx ? {
									...item,
									position: pos
								} : item);
								onChange({
									enabled: true,
									from,
									to,
									angle,
									stops: nextStops
								});
							},
							className: "w-14 min-h-[26px] px-1.5 font-mono text-[11px] border border-slate-300 rounded bg-white"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] text-slate-400",
							children: "%"
						}),
						stops.length > 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								const nextStops = stops.filter((_, i) => i !== idx);
								onChange({
									enabled: true,
									from: nextStops[0]?.color || from,
									to: nextStops[nextStops.length - 1]?.color || to,
									angle,
									stops: nextStops
								});
							},
							className: "p-1 text-slate-400 hover:text-red-600 ml-auto",
							title: "Remove stop",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" })
						})
					]
				}, idx))
			})]
		})]
	});
};
var GraphicsPropertiesPanel = ({ elements, selectedIds, canvasWidth, canvasHeight, onUpdateElement, onUpdateElementsBatch, onOpenAssetPickerForElement, onDeleteSelected }) => {
	const selected = elements.find((e) => e.id === selectedIds[0]) || null;
	const alignSelected = (mode) => {
		const targets = elements.filter((el) => selectedIds.includes(el.id) && !el.locked);
		if (targets.length === 0) return;
		if (mode === "distH" && targets.length >= 3) {
			const sorted = [...targets].sort((a, b) => a.x - b.x);
			const minX = sorted[0].x;
			const step = (sorted[sorted.length - 1].x - minX) / (sorted.length - 1);
			const map = new Map(sorted.map((item, idx) => [item.id, Math.round(minX + idx * step)]));
			onUpdateElementsBatch(elements.map((el) => map.has(el.id) ? {
				...el,
				x: map.get(el.id)
			} : el), "Distribute horizontally");
			return;
		}
		if (mode === "distV" && targets.length >= 3) {
			const sorted = [...targets].sort((a, b) => a.y - b.y);
			const minY = sorted[0].y;
			const step = (sorted[sorted.length - 1].y - minY) / (sorted.length - 1);
			const map = new Map(sorted.map((item, idx) => [item.id, Math.round(minY + idx * step)]));
			onUpdateElementsBatch(elements.map((el) => map.has(el.id) ? {
				...el,
				y: map.get(el.id)
			} : el), "Distribute vertically");
			return;
		}
		onUpdateElementsBatch(elements.map((el) => {
			if (!selectedIds.includes(el.id) || el.locked) return el;
			switch (mode) {
				case "left": return {
					...el,
					x: 48
				};
				case "centerH": return {
					...el,
					x: Math.round((canvasWidth - el.width) / 2)
				};
				case "right": return {
					...el,
					x: canvasWidth - el.width - 48
				};
				case "top": return {
					...el,
					y: 40
				};
				case "middleV": return {
					...el,
					y: Math.round((canvasHeight - el.height) / 2)
				};
				case "bottom": return {
					...el,
					y: canvasHeight - el.height - 40
				};
				default: return el;
			}
		}), `Align ${mode}`);
	};
	if (!selected) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-slate-200 bg-white p-5 text-center space-y-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-7 h-7 text-slate-400 mx-auto" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-bold text-slate-900",
				children: "No Element Selected"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[11px] text-slate-500",
				children: "Click any graphic or drag a selection box on the canvas to edit coordinates, typography, image masks, icons, gradients, or timeline animations."
			})
		]
	});
	const update = (patch) => onUpdateElement(selected.id, patch, true);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-slate-200 bg-white p-3.5 space-y-4 max-h-[760px] overflow-y-auto",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-bold text-slate-900 truncate",
						children: selected.layerName
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[10px] font-mono uppercase text-slate-500",
						children: [
							selected.type,
							" · z:",
							selected.zIndex,
							selectedIds.length > 1 ? ` · (${selectedIds.length} selected)` : ""
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => update({ locked: !selected.locked }),
						title: selected.locked ? "Unlock element" : "Lock element",
						className: `p-1.5 rounded-lg border ${selected.locked ? "border-amber-300 bg-amber-50 text-amber-700" : "border-slate-200 text-slate-500 hover:text-slate-900"}`,
						children: selected.locked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onDeleteSelected,
						className: "p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200",
						title: "Delete selected element",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
						children: "Canvas Alignment"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-6 gap-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => alignSelected("left"),
								title: "Align Left Safe Edge",
								className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignStartVertical, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => alignSelected("centerH"),
								title: "Center Horizontally",
								className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignCenterVertical, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => alignSelected("right"),
								title: "Align Right Safe Edge",
								className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignEndVertical, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => alignSelected("top"),
								title: "Align Top Safe Edge",
								className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignStartHorizontal, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => alignSelected("middleV"),
								title: "Center Vertically",
								className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignCenterHorizontal, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => alignSelected("bottom"),
								title: "Align Bottom Safe Edge",
								className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 flex justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignEndHorizontal, { className: "w-3.5 h-3.5" })
							})
						]
					}),
					selectedIds.length >= 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-1.5 pt-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => alignSelected("distH"),
							className: "py-1 rounded border border-slate-200 text-[10px] font-semibold hover:bg-slate-50",
							children: "Distribute H"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => alignSelected("distV"),
							className: "py-1 rounded border border-slate-200 text-[10px] font-semibold hover:bg-slate-50",
							children: "Distribute V"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 border-t border-slate-200 pt-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
							children: "Position, Size & Transform"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: Boolean(selected.lockAspectRatio),
								onChange: (e) => update({ lockAspectRatio: e.target.checked }),
								className: "rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lock Ratio" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2 text-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "X (px)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: selected.x,
									onChange: (e) => update({ x: Math.round(Number(e.target.value) || 0) }),
									className: "w-full min-h-[30px] px-2 font-mono tabular-nums border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Y (px)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: selected.y,
									onChange: (e) => update({ y: Math.round(Number(e.target.value) || 0) }),
									className: "w-full min-h-[30px] px-2 font-mono tabular-nums border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Width"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 8,
									max: 3840,
									value: selected.width,
									onChange: (e) => {
										const nextW = Math.max(8, Math.round(Number(e.target.value) || 8));
										if (selected.lockAspectRatio && selected.width > 0) {
											const ratio = selected.height / selected.width;
											update({
												width: nextW,
												height: Math.max(4, Math.round(nextW * ratio))
											});
										} else update({ width: nextW });
									},
									className: "w-full min-h-[30px] px-2 font-mono tabular-nums border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Height"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 2,
									max: 3840,
									value: selected.height,
									onChange: (e) => {
										const nextH = Math.max(2, Math.round(Number(e.target.value) || 2));
										if (selected.lockAspectRatio && selected.height > 0) {
											const ratio = selected.width / selected.height;
											update({
												height: nextH,
												width: Math.max(8, Math.round(nextH * ratio))
											});
										} else update({ height: nextH });
									},
									className: "w-full min-h-[30px] px-2 font-mono tabular-nums border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Rotation (°)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: -360,
									max: 360,
									value: selected.rotation || 0,
									onChange: (e) => update({ rotation: Math.round(Number(e.target.value) || 0) }),
									className: "w-full min-h-[30px] px-2 font-mono tabular-nums border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: [
										"Opacity (",
										Math.round((selected.opacity ?? 1) * 100),
										"%)"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 1,
									step: .05,
									value: selected.opacity ?? 1,
									onChange: (e) => update({ opacity: Number(e.target.value) }),
									className: "w-full accent-[#EA580C] mt-1.5"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Scale X / Y"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: .05,
										min: .1,
										max: 4,
										value: selected.scaleX ?? 1,
										onChange: (e) => update({ scaleX: Math.max(.1, Number(e.target.value) || 1) }),
										className: "w-1/2 min-h-[28px] px-1.5 font-mono tabular-nums border border-slate-300 rounded"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: .05,
										min: .1,
										max: 4,
										value: selected.scaleY ?? 1,
										onChange: (e) => update({ scaleY: Math.max(.1, Number(e.target.value) || 1) }),
										className: "w-1/2 min-h-[28px] px-1.5 font-mono tabular-nums border border-slate-300 rounded"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Transform Origin"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.anchorPoint || "center",
									onChange: (e) => update({ anchorPoint: e.target.value }),
									className: "w-full min-h-[28px] px-1.5 border border-slate-300 rounded bg-white text-[11px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "center",
											children: "Center"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "top-left",
											children: "Top Left"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "top-right",
											children: "Top Right"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "bottom-left",
											children: "Bottom Left"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "bottom-right",
											children: "Bottom Right"
										})
									]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-1.5 text-xs pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "Padding H / V"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 200,
									value: selected.paddingX ?? 0,
									onChange: (e) => update({ paddingX: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-1/2 min-h-[28px] px-1.5 font-mono border border-slate-300 rounded",
									placeholder: "X"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 200,
									value: selected.paddingY ?? 0,
									onChange: (e) => update({ paddingY: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-1/2 min-h-[28px] px-1.5 font-mono border border-slate-300 rounded",
									placeholder: "Y"
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "Margin T / B"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: -100,
									max: 200,
									value: selected.marginTop ?? 0,
									onChange: (e) => update({ marginTop: Number(e.target.value) || 0 }),
									className: "w-1/2 min-h-[28px] px-1.5 font-mono border border-slate-300 rounded",
									placeholder: "T"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: -100,
									max: 200,
									value: selected.marginBottom ?? 0,
									onChange: (e) => update({ marginBottom: Number(e.target.value) || 0 }),
									className: "w-1/2 min-h-[28px] px-1.5 font-mono border border-slate-300 rounded",
									placeholder: "B"
								})]
							})]
						})]
					})
				]
			}),
			selected.type === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5 border-t border-slate-200 pt-3 text-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
						children: "Advanced Typography"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 2,
						value: selected.text || "",
						onChange: (e) => update({ text: e.target.value }),
						className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg",
						placeholder: "Enter sponsor text or promotional message..."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						value: selected.fontFamily || GRAPHICS_FONT_FAMILIES[0].id,
						onChange: (e) => update({ fontFamily: e.target.value }),
						className: "w-full min-h-[32px] px-2 text-xs border border-slate-300 rounded bg-white",
						children: GRAPHICS_FONT_FAMILIES.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: f.id,
							children: f.label
						}, f.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Size"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 10,
									max: 240,
									value: selected.fontSize || 28,
									onChange: (e) => update({ fontSize: Math.max(10, Number(e.target.value) || 28) }),
									className: "w-full min-h-[30px] px-2 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Weight"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.fontWeight || "700",
									onChange: (e) => update({ fontWeight: e.target.value }),
									className: "w-full min-h-[30px] px-1.5 border border-slate-300 rounded bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "300",
											children: "Light"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "400",
											children: "Regular"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "500",
											children: "Medium"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "600",
											children: "SemiBold"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "700",
											children: "Bold"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "800",
											children: "ExtraBold"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "900",
											children: "Black"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Case"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.textTransform || "none",
									onChange: (e) => update({ textTransform: e.target.value }),
									className: "w-full min-h-[30px] px-1.5 border border-slate-300 rounded bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "none",
											children: "Normal"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "uppercase",
											children: "UPPER"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "lowercase",
											children: "lower"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "capitalize",
											children: "Title"
										})
									]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "H-Align"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.textAlign || "center",
									onChange: (e) => update({ textAlign: e.target.value }),
									className: "w-full min-h-[28px] px-1.5 border border-slate-300 rounded bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "left",
											children: "Left"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "center",
											children: "Center"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "right",
											children: "Right"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "V-Align"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.verticalAlign || "middle",
									onChange: (e) => update({ verticalAlign: e.target.value }),
									className: "w-full min-h-[28px] px-1.5 border border-slate-300 rounded bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "top",
											children: "Top"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "middle",
											children: "Middle"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "bottom",
											children: "Bottom"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Dir"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.textDirection || "ltr",
									onChange: (e) => update({ textDirection: e.target.value }),
									className: "w-full min-h-[28px] px-1.5 border border-slate-300 rounded bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ltr",
										children: "LTR"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "rtl",
										children: "RTL"
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => update({ italic: !selected.italic }),
								className: `px-2.5 py-1 rounded border text-[11px] font-serif italic ${selected.italic ? "bg-[#EA580C] text-white border-[#EA580C]" : "border-slate-300"}`,
								title: "Italic",
								children: "I"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => update({ underline: !selected.underline }),
								className: `px-2.5 py-1 rounded border text-[11px] underline ${selected.underline ? "bg-[#EA580C] text-white border-[#EA580C]" : "border-slate-300"}`,
								title: "Underline",
								children: "U"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => update({ strikethrough: !selected.strikethrough }),
								className: `px-2.5 py-1 rounded border text-[11px] line-through ${selected.strikethrough ? "bg-[#EA580C] text-white border-[#EA580C]" : "border-slate-300"}`,
								title: "Strikethrough",
								children: "S"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-1 text-[11px] ml-auto",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: selected.wordWrap !== false,
									onChange: (e) => update({ wordWrap: e.target.checked }),
									className: "rounded border-slate-300 text-[#EA580C]"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Wrap Text" })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColorHexRgbField, {
						label: "Text Color",
						value: selected.fontColor || "#ffffff",
						onChange: (nextHex) => update({ fontColor: nextHex })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradientEditorBlock, {
						label: "Gradient Text Fill",
						gradient: selected.gradientText,
						defaultFrom: "#ffffff",
						defaultTo: "#fb923c",
						defaultAngle: 90,
						onChange: (nextGrad) => update({ gradientText: nextGrad })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Spacing"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: .5,
									value: selected.letterSpacing || 0,
									onChange: (e) => update({ letterSpacing: Number(e.target.value) || 0 }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Line H"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: .1,
									min: .8,
									max: 3,
									value: selected.lineHeight || 1.2,
									onChange: (e) => update({ lineHeight: Number(e.target.value) || 1.2 }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Outline W"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 12,
									value: selected.textOutlineWidth || 0,
									onChange: (e) => update({ textOutlineWidth: Number(e.target.value) || 0 }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							})
						]
					}),
					(selected.textOutlineWidth || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColorHexRgbField, {
						label: "Outline Color",
						value: selected.textOutlineColor || "#000000",
						onChange: (nextHex) => update({ textOutlineColor: nextHex })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-4 gap-1.5 pt-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "TxtSh X"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: selected.textShadowX ?? 0,
									onChange: (e) => update({ textShadowX: Number(e.target.value) || 0 }),
									className: "w-full min-h-[26px] px-1 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "TxtSh Y"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: selected.textShadowY ?? 2,
									onChange: (e) => update({ textShadowY: Number(e.target.value) || 0 }),
									className: "w-full min-h-[26px] px-1 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "TxtSh Blur"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 40,
									value: selected.textShadowBlur ?? 0,
									onChange: (e) => update({ textShadowBlur: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-full min-h-[26px] px-1 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "Color"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "color",
									value: hexFromColor(selected.textShadowColor, "#000000"),
									onChange: (e) => update({ textShadowColor: e.target.value }),
									className: "w-full h-[26px] rounded border border-slate-300"
								})]
							})
						]
					})
				]
			}),
			(selected.type === "image" || selected.type === "logo") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5 border-t border-slate-200 pt-3 text-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
							children: selected.type === "logo" ? "Sponsor Logo" : "Image, Mask & Crop"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onOpenAssetPickerForElement(selected.id),
							className: "inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: selected.src ? "Replace Image" : "Pick / Upload" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "Fit Mode"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: selected.objectFit || "contain",
								onChange: (e) => update({ objectFit: e.target.value }),
								className: "w-full min-h-[30px] px-2 border border-slate-300 rounded bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "contain",
										children: "Contain"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "cover",
										children: "Cover Fill"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "fill",
										children: "Stretch"
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "Image Align"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: selected.imageAlign || "center",
								onChange: (e) => update({ imageAlign: e.target.value }),
								className: "w-full min-h-[30px] px-2 border border-slate-300 rounded bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "center",
										children: "Center"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "top",
										children: "Top"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "bottom",
										children: "Bottom"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "left",
										children: "Left"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "right",
										children: "Right"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "col-span-1 space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Mask Shape"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.imageMask || "none",
									onChange: (e) => update({ imageMask: e.target.value }),
									className: "w-full min-h-[30px] px-1.5 border border-slate-300 rounded bg-white text-[11px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "none",
											children: "None"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "rounded",
											children: "Rounded"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "circle",
											children: "Circle"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "pill",
											children: "Pill"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "diamond",
											children: "Diamond"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "hexagon",
											children: "Hexagon"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "diagonal",
											children: "Diagonal"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => update({ flipX: !selected.flipX }),
								className: `mt-4 min-h-[30px] inline-flex items-center justify-center gap-1 rounded border text-[11px] font-semibold ${selected.flipX ? "bg-[#EA580C] text-white border-[#EA580C]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Flip H" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => update({ flipY: !selected.flipY }),
								className: `mt-4 min-h-[30px] inline-flex items-center justify-center gap-1 rounded border text-[11px] font-semibold ${selected.flipY ? "bg-[#EA580C] text-white border-[#EA580C]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipVertical, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Flip V" })]
							})
						]
					}),
					selected.type === "logo" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold text-slate-500",
							children: "Corner Snap Preset"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: selected.logoPreset || "custom",
							onChange: (e) => {
								const preset = e.target.value;
								const patch = { logoPreset: preset };
								if (preset === "top-left") Object.assign(patch, {
									x: 48,
									y: 44
								});
								if (preset === "top-right") Object.assign(patch, {
									x: canvasWidth - selected.width - 48,
									y: 44
								});
								if (preset === "bottom-left") Object.assign(patch, {
									x: 48,
									y: canvasHeight - selected.height - 44
								});
								if (preset === "bottom-right") Object.assign(patch, {
									x: canvasWidth - selected.width - 48,
									y: canvasHeight - selected.height - 44
								});
								update(patch);
							},
							className: "w-full min-h-[30px] px-2 border border-slate-300 rounded bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "custom",
									children: "Custom Position"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "top-left",
									children: "Top Left"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "top-right",
									children: "Top Right"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "bottom-left",
									children: "Bottom Left"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "bottom-right",
									children: "Bottom Right"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "floating",
									children: "Floating Corner"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] font-semibold text-slate-500 block mb-1",
						children: "Crop Edges (%)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-4 gap-1.5",
						children: [
							"top",
							"right",
							"bottom",
							"left"
						].map((side) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[9px] uppercase text-slate-400",
								children: side
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: 45,
								value: selected.crop?.[side] ?? 0,
								onChange: (e) => update({ crop: {
									top: selected.crop?.top ?? 0,
									right: selected.crop?.right ?? 0,
									bottom: selected.crop?.bottom ?? 0,
									left: selected.crop?.left ?? 0,
									[side]: Math.min(45, Math.max(0, Number(e.target.value) || 0))
								} }),
								className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
							})]
						}, side))
					})] })
				]
			}),
			selected.type === "icon" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5 border-t border-slate-200 pt-3 text-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
						children: "Broadcast Vector Icon"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-6 gap-1 max-h-40 overflow-y-auto p-1.5 rounded-lg border border-slate-200 bg-slate-50",
						children: BROADCAST_ICON_OPTIONS.map((item) => {
							const IconComp = item.Icon;
							const active = (selected.iconName || "trophy") === item.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => update({ iconName: item.id }),
								title: item.label,
								className: `p-1.5 rounded flex items-center justify-center border transition-colors ${active ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconComp, { className: "w-4 h-4" })
							}, item.id);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColorHexRgbField, {
						label: "Icon Color",
						value: selected.iconColor || "#ffffff",
						onChange: (nextHex) => update({ iconColor: nextHex })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[10px] font-semibold text-slate-500",
							children: [
								"Stroke Width (",
								selected.iconStrokeWidth ?? 2,
								"px)"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 1,
							max: 3.5,
							step: .25,
							value: selected.iconStrokeWidth ?? 2,
							onChange: (e) => update({ iconStrokeWidth: Number(e.target.value) }),
							className: "w-full accent-[#EA580C]"
						})]
					})
				]
			}),
			selected.type === "qr" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 border-t border-slate-200 pt-3 text-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
						children: "QR Code Target & Branding"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: selected.qrLinkType || "sponsor",
						onChange: (e) => update({ qrLinkType: e.target.value }),
						className: "w-full min-h-[32px] px-2 border border-slate-300 rounded bg-white",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "sponsor",
								children: "Sponsor Website URL"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "match",
								children: "Current Live Match Link"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "tournament",
								children: "Tournament Page Link"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "team",
								children: "Team Profile Link"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "registration",
								children: "Tournament Registration Link"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "custom",
								children: "Custom URL"
							})
						]
					}),
					(selected.qrLinkType === "sponsor" || selected.qrLinkType === "custom" || !selected.qrLinkType) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "url",
						value: selected.qrUrl || "",
						onChange: (e) => update({ qrUrl: e.target.value }),
						placeholder: "https://sponsor-website.com",
						className: "w-full min-h-[32px] px-2.5 text-xs font-mono border border-slate-300 rounded"
					}),
					(selected.qrLinkType === "team" || selected.qrLinkType === "tournament" || selected.qrLinkType === "match") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: selected.qrTargetId || "",
						onChange: (e) => update({ qrTargetId: e.target.value }),
						placeholder: "Optional target ID (defaults to current match/tournament)",
						className: "w-full min-h-[30px] px-2.5 text-xs font-mono border border-slate-300 rounded"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: selected.qrCaption || "",
						onChange: (e) => update({ qrCaption: e.target.value }),
						placeholder: "QR Caption (e.g. SCAN NOW)",
						className: "w-full min-h-[30px] px-2.5 text-xs border border-slate-300 rounded"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-1 text-[11px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "FG" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "color",
									value: selected.qrFgColor || "#0f172a",
									onChange: (e) => update({ qrFgColor: e.target.value }),
									className: "w-6 h-6 rounded border border-slate-300"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-1 text-[11px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "BG" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "color",
									value: selected.qrBgColor || "#ffffff",
									onChange: (e) => update({ qrBgColor: e.target.value }),
									className: "w-6 h-6 rounded border border-slate-300"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-1 text-[11px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Caption" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "color",
									value: selected.qrCaptionColor || "#ffffff",
									onChange: (e) => update({ qrCaptionColor: e.target.value }),
									className: "w-6 h-6 rounded border border-slate-300"
								})]
							})
						]
					})
				]
			}),
			selected.type === "shape" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 border-t border-slate-200 pt-3 text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
					children: "Shape Geometry"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: selected.shapeKind || "rounded_rect",
					onChange: (e) => {
						const kind = e.target.value;
						update({
							shapeKind: kind,
							borderRadius: kind === "circle" || kind === "ellipse" ? 9999 : kind === "rectangle" ? 0 : 16
						});
					},
					className: "w-full min-h-[30px] px-2 border border-slate-300 rounded bg-white",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "rectangle",
							children: "Rectangle"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "rounded_rect",
							children: "Rounded Rectangle"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "circle",
							children: "Circle / Badge"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "ellipse",
							children: "Ellipse / Oval"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "container",
							children: "Glass Container"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "line",
							children: "Accent Line"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "divider",
							children: "Divider Bar"
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5 border-t border-slate-200 pt-3 text-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
						children: "Fill, Gradient, Border & Shadow"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColorHexRgbField, {
						label: "Background Fill",
						value: selected.backgroundColor || "transparent",
						onChange: (nextHex) => update({ backgroundColor: nextHex }),
						allowTransparent: true
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[10px] font-semibold text-slate-500",
							children: [
								"Background Opacity (",
								Math.round((selected.backgroundOpacity ?? 1) * 100),
								"%)"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "range",
							min: 0,
							max: 1,
							step: .05,
							value: selected.backgroundOpacity ?? 1,
							onChange: (e) => update({ backgroundOpacity: Number(e.target.value) }),
							className: "w-full accent-[#EA580C]"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GradientEditorBlock, {
						label: "Gradient Background",
						gradient: selected.gradient,
						defaultFrom: "#0f172a",
						defaultTo: "#1e293b",
						defaultAngle: 135,
						onChange: (nextGrad) => update({ gradient: nextGrad })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Border W"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 32,
									value: selected.borderWidth || 0,
									onChange: (e) => update({ borderWidth: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Style"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.borderStyle || "solid",
									onChange: (e) => update({ borderStyle: e.target.value }),
									className: "w-full min-h-[28px] px-1 border border-slate-300 rounded bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "solid",
											children: "Solid"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "dashed",
											children: "Dashed"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "dotted",
											children: "Dotted"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Radius"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 9999,
									value: selected.borderRadius || 0,
									onChange: (e) => update({ borderRadius: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							})
						]
					}),
					(selected.borderWidth || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColorHexRgbField, {
						label: "Border Color",
						value: selected.borderColor || "#ea580c",
						onChange: (nextHex) => update({ borderColor: nextHex })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: Boolean(selected.shadowEnabled),
							onChange: (e) => update({ shadowEnabled: e.target.checked }),
							className: "rounded border-slate-300 text-[#EA580C]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Drop Shadow" })]
					}),
					selected.shadowEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-4 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "Off X"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: selected.shadowOffsetX ?? 0,
									onChange: (e) => update({ shadowOffsetX: Number(e.target.value) || 0 }),
									className: "w-full min-h-[26px] px-1 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "Off Y"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: selected.shadowOffsetY ?? 6,
									onChange: (e) => update({ shadowOffsetY: Number(e.target.value) || 0 }),
									className: "w-full min-h-[26px] px-1 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "Blur"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 80,
									value: selected.shadowBlur ?? 18,
									onChange: (e) => update({ shadowBlur: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-full min-h-[26px] px-1 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-slate-500",
									children: "Color"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "color",
									value: hexFromColor(selected.shadowColor, "#000000"),
									onChange: (e) => update({ shadowColor: e.target.value }),
									className: "w-full h-[26px] rounded border border-slate-300"
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 border-t border-slate-200 pt-3 text-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3 h-3 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Motion, Transitions & Timing" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "Entry Transition"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: selected.animation?.style || "fade-in",
								onChange: (e) => update({ animation: {
									...selected.animation,
									style: e.target.value
								} }),
								className: "w-full min-h-[30px] px-1.5 border border-slate-300 rounded bg-white",
								children: GRAPHICS_ENTRY_ANIMATIONS.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: a.id,
									children: a.label
								}, a.id))
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "Exit Transition"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: selected.animation?.exitStyle || "fade-out",
								onChange: (e) => update({ animation: {
									...selected.animation,
									exitStyle: e.target.value
								} }),
								className: "w-full min-h-[30px] px-1.5 border border-slate-300 rounded bg-white",
								children: GRAPHICS_EXIT_ANIMATIONS.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: a.id,
									children: a.label
								}, a.id))
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-semibold text-slate-500",
							children: "Continuous Ambient Motion"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: selected.animation?.continuousStyle || "none",
							onChange: (e) => {
								const val = e.target.value;
								update({ animation: {
									...selected.animation,
									continuousStyle: val,
									loop: val !== "none"
								} });
							},
							className: "w-full min-h-[30px] px-1.5 border border-slate-300 rounded bg-white",
							children: GRAPHICS_CONTINUOUS_ANIMATIONS.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: a.id,
								children: a.label
							}, a.id))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Entry (ms)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 100,
									max: 15e3,
									step: 50,
									value: selected.animation?.durationMs ?? 420,
									onChange: (e) => update({ animation: {
										...selected.animation,
										durationMs: Math.max(100, Number(e.target.value) || 420)
									} }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Exit (ms)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 100,
									max: 15e3,
									step: 50,
									value: selected.animation?.exitDurationMs ?? 340,
									onChange: (e) => update({ animation: {
										...selected.animation,
										exitDurationMs: Math.max(100, Number(e.target.value) || 340)
									} }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Delay (ms)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 15e3,
									step: 50,
									value: selected.animation?.delayMs ?? 0,
									onChange: (e) => update({ animation: {
										...selected.animation,
										delayMs: Math.max(0, Number(e.target.value) || 0)
									} }),
									className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Easing Curve"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: selected.animation?.easing || "cubic-bezier(0.16, 1, 0.3, 1)",
									onChange: (e) => update({ animation: {
										...selected.animation,
										easing: e.target.value
									} }),
									className: "w-full min-h-[28px] px-1.5 border border-slate-300 rounded bg-white text-[11px]",
									children: GRAPHICS_EASING_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold text-slate-500",
									children: "Intensity"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selected.animation?.intensity || "medium",
									onChange: (e) => update({ animation: {
										...selected.animation,
										intensity: e.target.value
									} }),
									className: "w-full min-h-[28px] px-1.5 border border-slate-300 rounded bg-white text-[11px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "subtle",
											children: "Subtle"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "medium",
											children: "Medium"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "strong",
											children: "Strong"
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: selected.animation?.speed || "normal",
								onChange: (e) => update({ animation: {
									...selected.animation,
									speed: e.target.value
								} }),
								className: "min-h-[28px] px-1.5 border border-slate-300 rounded bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "slow",
										children: "Speed: Slow"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "normal",
										children: "Speed: Normal"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "fast",
										children: "Speed: Fast"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: selected.animation?.direction || "normal",
								onChange: (e) => update({ animation: {
									...selected.animation,
									direction: e.target.value
								} }),
								className: "min-h-[28px] px-1.5 border border-slate-300 rounded bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "normal",
										children: "Dir: Normal"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "reverse",
										children: "Dir: Reverse"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "alternate",
										children: "Dir: Alternate"
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "Start At (ms)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								step: 100,
								value: selected.animation?.startTimeMs ?? 0,
								onChange: (e) => update({ animation: {
									...selected.animation,
									startTimeMs: Math.max(0, Number(e.target.value) || 0)
								} }),
								className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-semibold text-slate-500",
								children: "End At (ms)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								step: 100,
								value: selected.animation?.endTimeMs ?? "",
								placeholder: "Ad End",
								onChange: (e) => {
									const raw = e.target.value.trim();
									update({ animation: {
										...selected.animation,
										endTimeMs: raw ? Math.max(0, Number(raw) || 0) : null
									} });
								},
								className: "w-full min-h-[28px] px-1.5 font-mono border border-slate-300 rounded"
							})]
						})]
					})
				]
			})
		]
	});
};
// src/components/obsGraphics/GraphicsTimelinePanel.tsx
var GraphicsTimelinePanel = ({ elements, selectedIds, totalDurationSeconds, playheadMs, isPlaying, onSelectElements, onChangeTotalDurationSeconds, onChangePlayheadMs, onTogglePlay, onStopPlayback, onReplayPlayback, onElementsLiveChange, onElementsCommit }) => {
	const totalMs = Math.max(1e3, (totalDurationSeconds || 10) * 1e3);
	const trackAreaRef = (0, import_react.useRef)(null);
	const dragRef = (0, import_react.useRef)(null);
	const latestElementsRef = (0, import_react.useRef)(elements);
	latestElementsRef.current = elements;
	const sortedAsc = (0, import_react.useMemo)(() => [...elements].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0)), [elements]);
	(0, import_react.useEffect)(() => {
		const onMove = (e) => {
			const s = dragRef.current;
			if (!s) return;
			const dxPx = e.clientX - s.startClientX;
			const dMs = Math.round(dxPx / Math.max(1, s.trackWidthPx) * totalMs / 50) * 50;
			onElementsLiveChange(latestElementsRef.current.map((el) => {
				if (el.id !== s.elementId) return el;
				let nextStart = s.originStartMs;
				let nextEnd = s.originEndMs;
				if (s.mode === "move") {
					const span = Math.max(200, s.originEndMs - s.originStartMs);
					nextStart = Math.max(0, Math.min(totalMs - 200, s.originStartMs + dMs));
					nextEnd = Math.min(totalMs, nextStart + span);
				} else if (s.mode === "start") nextStart = Math.max(0, Math.min(s.originEndMs - 200, s.originStartMs + dMs));
				else if (s.mode === "end") nextEnd = Math.max(s.originStartMs + 200, Math.min(totalMs, s.originEndMs + dMs));
				return {
					...el,
					animation: {
						...el.animation,
						startTimeMs: nextStart,
						endTimeMs: nextEnd >= totalMs ? null : nextEnd
					}
				};
			}));
		};
		const onUp = () => {
			if (!dragRef.current) return;
			dragRef.current = null;
			onElementsCommit(latestElementsRef.current);
		};
		window.addEventListener("mousemove", onMove);
		window.addEventListener("mouseup", onUp);
		return () => {
			window.removeEventListener("mousemove", onMove);
			window.removeEventListener("mouseup", onUp);
		};
	}, [
		totalMs,
		onElementsLiveChange,
		onElementsCommit
	]);
	const handleRulerScrub = (e) => {
		if (!trackAreaRef.current) return;
		const rect = trackAreaRef.current.getBoundingClientRect();
		const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
		onChangePlayheadMs(Math.round(ratio * totalMs / 50) * 50);
	};
	const handleAutoStagger = () => {
		const ordered = [...elements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
		const step = Math.min(350, Math.floor(totalMs / Math.max(2, ordered.length + 1)));
		const map = /* @__PURE__ */ new Map();
		ordered.forEach((el, idx) => map.set(el.id, idx * step));
		onElementsCommit(elements.map((el) => ({
			...el,
			animation: {
				...el.animation,
				startTimeMs: map.get(el.id) ?? 0
			}
		})));
	};
	const tickMarks = (0, import_react.useMemo)(() => {
		const secs = Math.max(1, Math.round(totalMs / 1e3));
		const step = secs > 30 ? 5 : secs > 14 ? 2 : 1;
		const list = [];
		for (let s = 0; s <= secs; s += step) list.push(s);
		return list;
	}, [totalMs]);
	const currentSecLabel = ((playheadMs ?? 0) / 1e3).toFixed(2);
	const totalSecLabel = (totalMs / 1e3).toFixed(1);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl border border-slate-800 bg-[#0b1120] text-slate-200 overflow-hidden",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-display font-bold text-white uppercase tracking-wide flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Motion Timeline" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1 ml-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onTogglePlay,
								className: "px-2.5 py-1 rounded bg-[#EA580C] hover:bg-orange-600 text-white font-bold inline-flex items-center gap-1",
								children: [isPlaying ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isPlaying ? "Pause" : "Play" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onReplayPlayback,
								className: "px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1",
								title: "Replay from 0.00s",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Replay" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onStopPlayback,
								className: "px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold inline-flex items-center gap-1",
								title: "Stop & Reset Playhead",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Stop" })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono tabular-nums text-[11px] text-emerald-300 px-2 py-0.5 rounded bg-slate-950 border border-slate-800",
						children: [
							currentSecLabel,
							"s / ",
							totalSecLabel,
							"s"
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "inline-flex items-center gap-1.5 text-[11px] text-slate-300",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Timeline Span (s):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
							min: 2,
							max: 120,
							integer: true,
							fallbackValue: 10,
							value: totalDurationSeconds,
							onNumberChange: onChangeTotalDurationSeconds,
							placeholder: "10",
							className: "w-14 px-1.5 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleAutoStagger,
						className: "px-2.5 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-white inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "w-3 h-3 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-Stagger" })]
					}),
					playheadMs !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onChangePlayheadMs(null),
						className: "px-2 py-1 rounded border border-slate-700 text-[11px] text-slate-300 hover:text-white",
						children: "Exit Scrub"
					})
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "p-3 overflow-x-auto",
			"data-no-pull-refresh": "true",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-[640px] space-y-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-44 shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400",
						children: "Layer Track"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: trackAreaRef,
						onClick: handleRulerScrub,
						className: "flex-1 relative h-6 rounded bg-slate-950 border border-slate-800 cursor-pointer select-none",
						children: [tickMarks.map((s) => {
							const leftPct = Math.min(100, s * 1e3 / totalMs * 100);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute top-0 bottom-0 border-l border-slate-700/80 pl-1 text-[10px] font-mono tabular-nums text-slate-400 flex items-center",
								style: { left: `${leftPct}%` },
								children: [s, "s"]
							}, s);
						}), playheadMs !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute top-0 bottom-0 w-0.5 bg-[#EA580C] z-20 pointer-events-none",
							style: { left: `${Math.min(100, playheadMs / totalMs * 100)}%` }
						})]
					})]
				}), sortedAsc.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 py-3 text-center",
					children: "Add elements to configure per-layer entry/exit timing bars."
				}) : sortedAsc.map((el) => {
					const startMs = Math.max(0, Math.min(totalMs - 200, el.animation?.startTimeMs || 0));
					const endMs = typeof el.animation?.endTimeMs === "number" && el.animation.endTimeMs > 0 ? Math.min(totalMs, el.animation.endTimeMs) : totalMs;
					const leftPct = startMs / totalMs * 100;
					const widthPct = Math.max(4, (endMs - startMs) / totalMs * 100);
					const isSelected = selectedIds.includes(el.id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: () => onSelectElements([el.id]),
						className: `flex items-center gap-2 py-0.5 rounded ${isSelected ? "bg-slate-800/70" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "w-44 shrink-0 px-2 flex items-center justify-between gap-1 text-[11px] truncate",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold text-slate-200 truncate",
								children: el.layerName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-[10px] text-slate-400 shrink-0 tabular-nums",
								children: [
									(startMs / 1e3).toFixed(1),
									"–",
									(endMs / 1e3).toFixed(1),
									"s"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 relative h-6 rounded bg-slate-900/90 border border-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								onMouseDown: (e) => {
									e.stopPropagation();
									const w = trackAreaRef.current?.getBoundingClientRect().width || 600;
									dragRef.current = {
										elementId: el.id,
										mode: "move",
										startClientX: e.clientX,
										originStartMs: startMs,
										originEndMs: endMs,
										trackWidthPx: w
									};
								},
								className: `absolute top-0.5 bottom-0.5 rounded flex items-center justify-between px-1.5 cursor-grab active:cursor-grabbing ${isSelected ? "bg-[#EA580C] text-white" : "bg-sky-600/80 hover:bg-sky-600 text-white"}`,
								style: {
									left: `${leftPct}%`,
									width: `${widthPct}%`
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										onMouseDown: (e) => {
											e.stopPropagation();
											const w = trackAreaRef.current?.getBoundingClientRect().width || 600;
											dragRef.current = {
												elementId: el.id,
												mode: "start",
												startClientX: e.clientX,
												originStartMs: startMs,
												originEndMs: endMs,
												trackWidthPx: w
											};
										},
										title: "Drag to change start time",
										className: "w-1.5 h-3.5 rounded-sm bg-white/75 cursor-ew-resize shrink-0"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-mono truncate px-1 flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-2.5 h-2.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: el.animation?.style || "none" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										onMouseDown: (e) => {
											e.stopPropagation();
											const w = trackAreaRef.current?.getBoundingClientRect().width || 600;
											dragRef.current = {
												elementId: el.id,
												mode: "end",
												startClientX: e.clientX,
												originStartMs: startMs,
												originEndMs: endMs,
												trackWidthPx: w
											};
										},
										title: "Drag to change end time",
										className: "w-1.5 h-3.5 rounded-sm bg-white/75 cursor-ew-resize shrink-0"
									})
								]
							}), playheadMs !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute top-0 bottom-0 w-0.5 bg-[#EA580C] z-20 pointer-events-none",
								style: { left: `${Math.min(100, playheadMs / totalMs * 100)}%` }
							})]
						})]
					}, el.id);
				})]
			})
		})]
	});
};
// src/components/obsGraphics/GraphicsStudioEditor.tsx
function cloneElements(els) {
	return els.map((e) => ({
		...e,
		...e.crop ? { crop: { ...e.crop } } : {},
		...e.gradient ? { gradient: {
			...e.gradient,
			...e.gradient.stops ? { stops: e.gradient.stops.map((s) => ({ ...s })) } : {}
		} } : {},
		...e.gradientText ? { gradientText: {
			...e.gradientText,
			...e.gradientText.stops ? { stops: e.gradientText.stops.map((s) => ({ ...s })) } : {}
		} } : {},
		animation: { ...e.animation }
	}));
}
async function optimizeImageBeforeUpload(file) {
	if (![
		"image/png",
		"image/jpeg",
		"image/webp"
	].includes(file.type)) return {
		file,
		width: 0,
		height: 0
	};
	return new Promise((resolve) => {
		const objectUrl = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => {
			const origW = img.naturalWidth || 0;
			const origH = img.naturalHeight || 0;
			const maxDim = 1920;
			if (origW <= maxDim && origH <= maxDim && file.size <= 18e5) {
				URL.revokeObjectURL(objectUrl);
				resolve({
					file,
					width: origW,
					height: origH
				});
				return;
			}
			const scale = Math.min(1, maxDim / Math.max(origW, origH, 1));
			const targetW = Math.max(1, Math.round(origW * scale));
			const targetH = Math.max(1, Math.round(origH * scale));
			const canvas = document.createElement("canvas");
			canvas.width = targetW;
			canvas.height = targetH;
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				URL.revokeObjectURL(objectUrl);
				resolve({
					file,
					width: origW,
					height: origH
				});
				return;
			}
			ctx.drawImage(img, 0, 0, targetW, targetH);
			const outputMime = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
			canvas.toBlob((blob) => {
				URL.revokeObjectURL(objectUrl);
				if (!blob || blob.size >= file.size) {
					resolve({
						file,
						width: origW,
						height: origH
					});
					return;
				}
				const ext = outputMime === "image/jpeg" ? ".jpg" : ".webp";
				const cleanBase = file.name.replace(/\.[^.]+$/, "");
				resolve({
					file: new File([blob], `${cleanBase}${ext}`, { type: outputMime }),
					width: targetW,
					height: targetH
				});
			}, outputMime, .9);
		};
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			resolve({
				file,
				width: 0,
				height: 0
			});
		};
		img.src = objectUrl;
	});
}
var GraphicsStudioEditor = ({ matchId, tournamentId, initialDesign, graphicsState, designs, sponsors, obsConnected, bridgeOnline, socketConnected, onBackToLibrary, onRefreshDesigns, onGraphicsStateChange, onNotifySuccess, onNotifyError }) => {
	const [designId, setDesignId] = (0, import_react.useState)(initialDesign?.id || null);
	const [designName, setDesignName] = (0, import_react.useState)(initialDesign?.name || "New Broadcast Sponsor Graphic");
	const [designType, setDesignType] = (0, import_react.useState)(initialDesign?.designType || "banner");
	const [scope, setScope] = (0, import_react.useState)(initialDesign?.scope || (tournamentId ? "tournament" : "match"));
	const [layoutPreset, setLayoutPreset] = (0, import_react.useState)(initialDesign?.layoutPreset || "bottom_banner");
	const [canvasWidth, setCanvasWidth] = (0, import_react.useState)(initialDesign?.canvasWidth || 1920);
	const [canvasHeight, setCanvasHeight] = (0, import_react.useState)(initialDesign?.canvasHeight || 1080);
	const [entryAnimation, setEntryAnimation] = (0, import_react.useState)(initialDesign?.entryAnimation || "slide-bottom");
	const [exitAnimation, setExitAnimation] = (0, import_react.useState)(initialDesign?.exitAnimation || "fade-out");
	const [defaultDurationSeconds, setDefaultDurationSeconds] = (0, import_react.useState)(initialDesign?.defaultDurationSeconds ?? 10);
	const [timelineEnabled, setTimelineEnabled] = (0, import_react.useState)(initialDesign?.timelineEnabled ?? false);
	const [totalDurationSeconds, setTotalDurationSeconds] = (0, import_react.useState)(initialDesign?.totalDurationSeconds ?? 10);
	const [groups, setGroups] = (0, import_react.useState)(initialDesign?.groups || []);
	const initialElements = (0, import_react.useMemo)(() => initialDesign?.elements?.length ? cloneElements(initialDesign.elements) : cloneElements(BROADCAST_GRAPHICS_TEMPLATES[0].elements), [initialDesign]);
	const [elements, setElements] = (0, import_react.useState)(initialElements);
	const [history, setHistory] = (0, import_react.useState)([initialElements]);
	const [historyIndex, setHistoryIndex] = (0, import_react.useState)(0);
	const [selectedIds, setSelectedIds] = (0, import_react.useState)(initialElements[0] ? [initialElements[0].id] : []);
	const [clipboardElements, setClipboardElements] = (0, import_react.useState)([]);
	const [leftTab, setLeftTab] = (0, import_react.useState)("elements");
	const [previewBg, setPreviewBg] = (0, import_react.useState)("stadium");
	const [customBgUrl, setCustomBgUrl] = (0, import_react.useState)("");
	const [showGrid, setShowGrid] = (0, import_react.useState)(true);
	const [gridSpacing, setGridSpacing] = (0, import_react.useState)(20);
	const [snapToGrid, setSnapToGrid] = (0, import_react.useState)(true);
	const [showSafeMargins, setShowSafeMargins] = (0, import_react.useState)(true);
	const [showScoreboardSafeZone, setShowScoreboardSafeZone] = (0, import_react.useState)(true);
	const [zoomMode, setZoomMode] = (0, import_react.useState)("fit");
	const [assets, setAssets] = (0, import_react.useState)([]);
	const [loadingAssets, setLoadingAssets] = (0, import_react.useState)(false);
	const [uploadingAsset, setUploadingAsset] = (0, import_react.useState)(false);
	const [pickerTargetElementId, setPickerTargetElementId] = (0, import_react.useState)(null);
	const [deleteAssetTarget, setDeleteAssetTarget] = (0, import_react.useState)(null);
	const [deletingAsset, setDeletingAsset] = (0, import_react.useState)(false);
	const assetUploadRef = (0, import_react.useRef)(null);
	const replaceAssetInputRef = (0, import_react.useRef)(null);
	const replaceAssetIdRef = (0, import_react.useRef)(null);
	const [savingDesign, setSavingDesign] = (0, import_react.useState)(false);
	const [pushingLive, setPushingLive] = (0, import_react.useState)(false);
	const [livePreviewOpen, setLivePreviewOpen] = (0, import_react.useState)(false);
	const [fullscreenStage, setFullscreenStage] = (0, import_react.useState)(false);
	const [previewReplayKey, setPreviewReplayKey] = (0, import_react.useState)(0);
	const [previewPhase, setPreviewPhase] = (0, import_react.useState)("full");
	const [previewPlaying, setPreviewPlaying] = (0, import_react.useState)(false);
	const [playheadMs, setPlayheadMs] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!previewPlaying) return;
		const totalMs = Math.max(1e3, totalDurationSeconds * 1e3);
		const id = window.setInterval(() => {
			setPlayheadMs((prev) => {
				const next = (prev ?? 0) + 50;
				if (next >= totalMs) {
					setPreviewPlaying(false);
					return totalMs;
				}
				return next;
			});
		}, 50);
		return () => window.clearInterval(id);
	}, [previewPlaying, totalDurationSeconds]);
	const loadAssets = (0, import_react.useCallback)(async () => {
		try {
			setLoadingAssets(true);
			const list = await broadcastGraphicsService.listAssets({
				matchId,
				tournamentId: tournamentId || void 0
			});
			setAssets(list);
		} catch {} finally {
			setLoadingAssets(false);
		}
	}, [matchId, tournamentId]);
	(0, import_react.useEffect)(() => {
		loadAssets();
	}, [loadAssets]);
	const commitElements = (0, import_react.useCallback)((next) => {
		const cloned = cloneElements(next);
		setElements(cloned);
		setHistory((prev) => {
			const updated = [...prev.slice(0, historyIndex + 1), cloned].slice(-40);
			setHistoryIndex(updated.length - 1);
			return updated;
		});
	}, [historyIndex]);
	const handleUndo = (0, import_react.useCallback)(() => {
		if (historyIndex <= 0) return;
		const targetIdx = historyIndex - 1;
		setHistoryIndex(targetIdx);
		setElements(cloneElements(history[targetIdx]));
	}, [history, historyIndex]);
	const handleRedo = (0, import_react.useCallback)(() => {
		if (historyIndex >= history.length - 1) return;
		const targetIdx = historyIndex + 1;
		setHistoryIndex(targetIdx);
		setElements(cloneElements(history[targetIdx]));
	}, [history, historyIndex]);
	const updateElement = (0, import_react.useCallback)((id, patch, commit = true) => {
		const next = elements.map((el) => el.id === id ? {
			...el,
			...patch
		} : el);
		if (commit) commitElements(next);
		else setElements(next);
	}, [elements, commitElements]);
	const addElement = (type, opts) => {
		const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex || 0), 0);
		const newEl = createDefaultElement(type, {
			canvasWidth,
			canvasHeight,
			zIndex: maxZ + 1,
			shapeKind: opts?.shapeKind,
			src: opts?.src,
			iconName: opts?.iconName,
			layerName: opts?.layerName,
			matchId,
			tournamentId: tournamentId || void 0
		});
		commitElements([...elements, newEl]);
		setSelectedIds([newEl.id]);
	};
	const handleCopySelected = (0, import_react.useCallback)(() => {
		if (!selectedIds.length) return;
		const picked = elements.filter((el) => selectedIds.includes(el.id));
		if (picked.length > 0) setClipboardElements(cloneElements(picked));
	}, [elements, selectedIds]);
	const handlePasteClipboard = (0, import_react.useCallback)(() => {
		if (!clipboardElements.length) return;
		const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex || 0), 0);
		const pasted = clipboardElements.map((el, idx) => ({
			...cloneElements([el])[0],
			id: makeElementId(el.type),
			layerName: `${el.layerName} Copy`,
			groupId: void 0,
			x: el.x + 28,
			y: el.y + 28,
			zIndex: maxZ + idx + 1
		}));
		commitElements([...elements, ...pasted]);
		setSelectedIds(pasted.map((p) => p.id));
	}, [
		clipboardElements,
		elements,
		commitElements
	]);
	const duplicateIds = (0, import_react.useCallback)((ids) => {
		if (!ids.length) return;
		const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex || 0), 0);
		const copies = [];
		elements.forEach((el) => {
			if (ids.includes(el.id)) copies.push({
				...cloneElements([el])[0],
				id: makeElementId(el.type),
				layerName: `${el.layerName} Copy`,
				groupId: void 0,
				x: el.x + 24,
				y: el.y + 24,
				zIndex: maxZ + copies.length + 1
			});
		});
		if (copies.length > 0) {
			commitElements([...elements, ...copies]);
			setSelectedIds(copies.map((c) => c.id));
		}
	}, [elements, commitElements]);
	const deleteIds = (0, import_react.useCallback)((ids) => {
		if (!ids.length) return;
		const remaining = elements.filter((el) => !ids.includes(el.id));
		commitElements(remaining);
		setSelectedIds(remaining[0] ? [remaining[0].id] : []);
	}, [elements, commitElements]);
	const applyLayoutPreset = (presetId) => {
		setLayoutPreset(presetId);
		const meta = GRAPHICS_LAYOUT_PRESETS.find((p) => p.id === presetId);
		if (!meta || elements.length === 0) return;
		const targetRect = meta.rect(canvasWidth, canvasHeight);
		let minX = 1e400;
		let minY = 1e400;
		let maxX = -1e400;
		let maxY = -1e400;
		for (const el of elements) {
			minX = Math.min(minX, el.x);
			minY = Math.min(minY, el.y);
			maxX = Math.max(maxX, el.x + el.width);
			maxY = Math.max(maxY, el.y + el.height);
		}
		const curW = Math.max(1, maxX - minX);
		const curH = Math.max(1, maxY - minY);
		const scaleX = targetRect.width / curW;
		const scaleY = targetRect.height / curH;
		const next = elements.map((el) => ({
			...el,
			x: Math.round(targetRect.x + (el.x - minX) * scaleX),
			y: Math.round(targetRect.y + (el.y - minY) * scaleY),
			width: Math.max(20, Math.round(el.width * scaleX)),
			height: Math.max(4, Math.round(el.height * scaleY))
		}));
		commitElements(next);
		onNotifySuccess(`Applied "${meta.label}" layout composition.`);
	};
	const loadTemplate = (tpl) => {
		const cloned = cloneElements(tpl.elements).map((el) => ({
			...el,
			id: makeElementId(el.type)
		}));
		setDesignName(tpl.name);
		setDesignType(tpl.designType);
		setLayoutPreset(tpl.layoutPreset);
		setDefaultDurationSeconds(tpl.defaultDurationSeconds);
		setEntryAnimation(tpl.entryAnimation);
		setExitAnimation(tpl.exitAnimation);
		setCanvasWidth(tpl.canvasWidth || 1920);
		setCanvasHeight(tpl.canvasHeight || 1080);
		setGroups(tpl.groups || []);
		if (typeof tpl.timelineEnabled === "boolean") setTimelineEnabled(tpl.timelineEnabled);
		if (typeof tpl.totalDurationSeconds === "number") setTotalDurationSeconds(tpl.totalDurationSeconds);
		commitElements(cloned);
		setSelectedIds(cloned[0] ? [cloned[0].id] : []);
		onNotifySuccess(`Loaded template "${tpl.name}".`);
	};
	const handleUploadAssetFile = async (rawFile, targetElementId) => {
		try {
			setUploadingAsset(true);
			const { file, width, height } = await optimizeImageBeforeUpload(rawFile);
			const uploaded = await broadcastGraphicsService.uploadAsset({
				file,
				name: file.name.replace(/\.[^.]+$/, ""),
				assetType: targetElementId ? "logo" : "promo",
				scope,
				matchId,
				tournamentId: tournamentId || void 0,
				width: width || void 0,
				height: height || void 0
			});
			await loadAssets();
			if (targetElementId) {
				updateElement(targetElementId, {
					src: uploaded.url,
					assetId: uploaded.id
				}, true);
				setPickerTargetElementId(null);
				onNotifySuccess("Image replaced while preserving element size & position.");
			} else {
				addElement("image", {
					src: uploaded.url,
					layerName: uploaded.name
				});
				onNotifySuccess(`Uploaded "${uploaded.name}" and added to canvas.`);
			}
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to upload image asset."));
		} finally {
			setUploadingAsset(false);
		}
	};
	const handleUploadCustomBackground = async (rawFile) => {
		try {
			setUploadingAsset(true);
			const { file, width, height } = await optimizeImageBeforeUpload(rawFile);
			const uploaded = await broadcastGraphicsService.uploadAsset({
				file,
				name: `Stage BG: ${file.name}`,
				assetType: "background",
				scope,
				matchId,
				tournamentId: tournamentId || void 0,
				width: width || void 0,
				height: height || void 0
			});
			setCustomBgUrl(uploaded.url);
			setPreviewBg("custom");
			await loadAssets();
			onNotifySuccess("Uploaded custom preview stage background frame.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to upload stage background frame."));
		} finally {
			setUploadingAsset(false);
		}
	};
	const handleReplaceExistingAssetFile = async (assetId, rawFile) => {
		try {
			setUploadingAsset(true);
			const { file, width, height } = await optimizeImageBeforeUpload(rawFile);
			const updated = await broadcastGraphicsService.replaceAsset(assetId, file, {
				width: width || void 0,
				height: height || void 0
			});
			await loadAssets();
			if (elements.some((el) => el.assetId === assetId)) commitElements(elements.map((el) => el.assetId === assetId ? {
				...el,
				src: updated.url
			} : el));
			onNotifySuccess("Asset image replaced seamlessly.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to replace asset."));
		} finally {
			setUploadingAsset(false);
		}
	};
	const handleDeleteAsset = async () => {
		if (!deleteAssetTarget) return;
		try {
			setDeletingAsset(true);
			await broadcastGraphicsService.deleteAsset(deleteAssetTarget.id);
			setDeleteAssetTarget(null);
			await loadAssets();
			onNotifySuccess("Asset removed from library.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to delete asset."));
		} finally {
			setDeletingAsset(false);
		}
	};
	const handleSaveDesign = async (mode) => {
		try {
			setSavingDesign(true);
			const thumbnailDataUrl = await generateDesignThumbnailDataUrl(elements, canvasWidth, canvasHeight);
			const payload = {
				name: mode === "save_new" ? `${designName.trim() || "Graphic"} (Copy)` : mode === "save_template" ? `${designName.trim() || "Graphic"} Template` : designName.trim() || "Untitled Broadcast Graphic",
				designType,
				isTemplate: mode === "save_template",
				scope,
				tournamentId: scope === "global" ? null : tournamentId || null,
				matchId: scope === "match" ? matchId : null,
				canvasWidth,
				canvasHeight,
				layoutPreset,
				elements,
				groups,
				entryAnimation,
				exitAnimation,
				defaultDurationSeconds,
				timelineEnabled,
				totalDurationSeconds,
				thumbnailDataUrl
			};
			let saved;
			if (mode === "save" && designId) saved = await broadcastGraphicsService.updateDesign(designId, payload);
			else {
				saved = await broadcastGraphicsService.saveDesign(payload);
				if (mode !== "save_template") setDesignId(saved.id);
			}
			await onRefreshDesigns();
			onNotifySuccess(mode === "save_template" ? `Saved "${saved.name}" as a reusable template.` : `Saved "${saved.name}" to Broadcast Ads Library.`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to save broadcast graphic."));
		} finally {
			setSavingDesign(false);
		}
	};
	const handleApplyLive = async () => {
		try {
			setPushingLive(true);
			onGraphicsStateChange(await broadcastGraphicsService.applyLive(matchId, {
				designId,
				name: designName.trim() || "Live Broadcast Graphic",
				canvasWidth,
				canvasHeight,
				elements,
				groups,
				entryAnimation,
				exitAnimation,
				durationSeconds: defaultDurationSeconds,
				overlapPolicy: graphicsState?.overlapPolicy
			}));
			onNotifySuccess(`Applied "${designName}" LIVE to OBS Broadcast (${defaultDurationSeconds === 0 ? "Permanent" : `${defaultDurationSeconds}s`}).`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to apply graphics live."));
		} finally {
			setPushingLive(false);
		}
	};
	const handleHideLive = async () => {
		try {
			onGraphicsStateChange(await broadcastGraphicsService.hideLive(matchId));
			onNotifySuccess("Hid latest live graphic from OBS broadcast.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to hide live graphic."));
		}
	};
	const handleClearLive = async () => {
		try {
			onGraphicsStateChange(await broadcastGraphicsService.clearLive(matchId));
			onNotifySuccess("Cleared all active graphics from OBS broadcast.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to clear live graphics."));
		}
	};
	const handlePauseToggle = async () => {
		try {
			onGraphicsStateChange(await broadcastGraphicsService.pauseAnimations(matchId, !graphicsState?.animationsPaused));
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to pause/resume animations."));
		}
	};
	const activeSlots = graphicsState?.activeSlots || [];
	const simulatedSlot = (0, import_react.useMemo)(() => [{
		instanceId: `sim_${previewReplayKey}_${previewPhase}`,
		designId,
		name: designName,
		canvasWidth,
		canvasHeight,
		elements,
		groups,
		entryAnimation,
		exitAnimation,
		durationSeconds: 0,
		startedAt: (/* @__PURE__ */ new Date()).toISOString(),
		expiresAt: null,
		visible: true,
		triggerSource: "live_edit"
	}], [
		previewReplayKey,
		previewPhase,
		designId,
		designName,
		canvasWidth,
		canvasHeight,
		elements,
		groups,
		entryAnimation,
		exitAnimation
	]);
	const customSavedTemplates = (0, import_react.useMemo)(() => designs.filter((d) => d.isTemplate), [designs]);
	const openIsolatedPreview = (phase) => {
		setPreviewPhase(phase);
		setPreviewReplayKey((k) => k + 1);
		setPreviewPlaying(phase === "full");
		if (phase === "full") setPlayheadMs(0);
		else setPlayheadMs(null);
		setLivePreviewOpen(true);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2.5 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onBackToLibrary,
								className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Saved Ads Library" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: designName,
								onChange: (e) => setDesignName(e.target.value),
								placeholder: "Graphic Title (e.g. Hydration Partner Banner)",
								className: "min-h-[36px] px-3 text-sm font-bold text-slate-900 border border-slate-300 rounded-lg bg-white w-60 sm:w-72"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["OBS: ", obsConnected ? "Connected" : "Standby"] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Bridge: ", bridgeOnline ? "Online" : "Offline"] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Socket: ", socketConnected ? "Synced" : "Reconnecting"] })
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: historyIndex <= 0,
								onClick: handleUndo,
								title: "Undo (Ctrl+Z)",
								className: "min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center gap-1 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Undo" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: historyIndex >= history.length - 1,
								onClick: handleRedo,
								title: "Redo (Ctrl+Y)",
								className: "min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center gap-1 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Redo2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Redo" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: selectedIds.length === 0,
								onClick: handleCopySelected,
								title: "Copy Selected (Ctrl+C)",
								className: "min-h-[34px] px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center gap-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: clipboardElements.length === 0,
								onClick: handlePasteClipboard,
								title: "Paste (Ctrl+V)",
								className: "min-h-[34px] px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-35 inline-flex items-center gap-1",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardPaste, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setTimelineEnabled((v) => !v),
								title: "Toggle Timeline Sequencing Mode (Simple Mode vs Timeline)",
								className: `min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${timelineEnabled ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: timelineEnabled ? "Timeline: On" : "Simple Mode" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openIsolatedPreview("full"),
								className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Preview Studio" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: savingDesign || elements.length === 0,
								onClick: () => handleSaveDesign("save"),
								className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white disabled:opacity-45 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingDesign ? "Saving..." : designId ? "Save Changes" : "Save Ad" })]
							}),
							designId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: savingDesign,
								onClick: () => handleSaveDesign("save_new"),
								className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopyPlus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save As New" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: savingDesign || elements.length === 0,
								onClick: () => handleSaveDesign("save_template"),
								className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookmarkPlus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save Template" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: pushingLive || elements.length === 0,
								onClick: handleApplyLive,
								className: "min-h-[34px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white shadow-xs disabled:opacity-45 whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pushingLive ? "Applying..." : "APPLY LIVE" })]
							}),
							activeSlots.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handlePauseToggle,
									className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-amber-50 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0",
									children: graphicsState?.animationsPaused ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Resume Live" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pause Live" })] })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleHideLive,
									className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold text-white whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hide Live" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleClearLive,
									className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Clear (",
										activeSlots.length,
										")"
									] })]
								})
							] })
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-200 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase text-slate-500",
								children: "Resolution"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: `${canvasWidth}x${canvasHeight}`,
								onChange: (e) => {
									const found = GRAPHICS_RESOLUTION_PRESETS.find((r) => r.id === e.target.value);
									if (found) {
										setCanvasWidth(found.width);
										setCanvasHeight(found.height);
									}
								},
								className: "w-full min-h-[32px] px-2 border border-slate-300 rounded-md bg-white font-semibold",
								children: GRAPHICS_RESOLUTION_PRESETS.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: r.id,
									children: r.label
								}, r.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase text-slate-500",
								children: "Layout Position Preset"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: layoutPreset,
								onChange: (e) => applyLayoutPreset(e.target.value),
								className: "w-full min-h-[32px] px-2 border border-slate-300 rounded-md bg-white font-semibold",
								children: GRAPHICS_LAYOUT_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: p.id,
									children: p.label
								}, p.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase text-slate-500",
								children: "Ad Category & Scope"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: designType,
									onChange: (e) => setDesignType(e.target.value),
									className: "flex-1 min-h-[32px] px-1.5 border border-slate-300 rounded-md bg-white font-semibold",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "banner",
											children: "Banner"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "lower_third",
											children: "Lower Third"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "logo",
											children: "Logo"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "qr",
											children: "QR Promo"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "side_ad",
											children: "Side Ad"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "full_banner",
											children: "Full Bar"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "event_promo",
											children: "Event Slate"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "custom",
											children: "Custom"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: scope,
									onChange: (e) => setScope(e.target.value),
									className: "w-24 min-h-[32px] px-1.5 border border-slate-300 rounded-md bg-white font-semibold",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "match",
											children: "Match"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "tournament",
											children: "Tournament"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "global",
											children: "Global"
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase text-slate-500",
								children: "Default Duration"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: GRAPHICS_DURATION_PRESETS.some((p) => p.seconds === defaultDurationSeconds) ? String(defaultDurationSeconds) : "custom",
									onChange: (e) => {
										if (e.target.value !== "custom") setDefaultDurationSeconds(Number(e.target.value));
									},
									className: "flex-1 min-h-[32px] px-1.5 border border-slate-300 rounded-md bg-white font-semibold",
									children: [GRAPHICS_DURATION_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: String(p.seconds),
										children: p.label
									}, p.seconds)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "custom",
										children: "Custom"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
									min: 0,
									max: 3600,
									integer: true,
									fallbackValue: 0,
									value: defaultDurationSeconds,
									onNumberChange: setDefaultDurationSeconds,
									placeholder: "sec",
									title: "Seconds (0 = Permanent)",
									className: "w-14 min-h-[32px] px-1.5 font-mono tabular-nums border border-slate-300 rounded-md"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase text-slate-500",
								children: "Slot Entry Motion"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: entryAnimation,
								onChange: (e) => setEntryAnimation(e.target.value),
								className: "w-full min-h-[32px] px-2 border border-slate-300 rounded-md bg-white font-semibold",
								children: GRAPHICS_ENTRY_ANIMATIONS.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: a.id,
									children: a.label
								}, a.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase text-slate-500",
								children: "Slot Exit Motion"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: exitAnimation,
								onChange: (e) => setExitAnimation(e.target.value),
								className: "w-full min-h-[32px] px-2 border border-slate-300 rounded-md bg-white font-semibold",
								children: GRAPHICS_EXIT_ANIMATIONS.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: a.id,
									children: a.label
								}, a.id))
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-4 items-start",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "lg:col-span-3 rounded-xl border border-slate-200 bg-white p-3 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg text-[11px] font-bold",
								children: [
									{
										id: "elements",
										label: "Add",
										icon: Plus
									},
									{
										id: "templates",
										label: "Presets",
										icon: LayoutTemplate
									},
									{
										id: "assets",
										label: "Assets",
										icon: Image$1
									},
									{
										id: "layers",
										label: "Layers",
										icon: Layers
									}
								].map((t) => {
									const Icon = t.icon;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setLeftTab(t.id),
										className: `py-1.5 px-1 rounded-md flex flex-col items-center gap-0.5 transition-colors ${leftTab === t.id ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.label })]
									}, t.id);
								})
							}),
							leftTab === "elements" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
										children: "Insert Elements"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-1.5 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("text"),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Type, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Text" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("image"),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image$1, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Image Ad" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("logo"),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sponsor Logo" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("qr"),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "QR Code" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("icon", { iconName: "trophy" }),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Vector Icon" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("shape", { shapeKind: "rounded_rect" }),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shapes, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Card Box" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("shape", { shapeKind: "ellipse" }),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Circle / Oval" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("shape", { shapeKind: "container" }),
												className: "min-h-[38px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Container" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => addElement("shape", { shapeKind: "line" }),
												className: "col-span-2 min-h-[36px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 font-semibold text-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Divider / Accent Line" })]
											})
										]
									})]
								}), sponsors.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5 border-t border-slate-200 pt-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
										children: [
											"Quick Insert Match Sponsors (",
											sponsors.length,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-1.5 max-h-44 overflow-y-auto",
										children: sponsors.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												if (sp.logoUrl) addElement("logo", {
													src: sp.logoUrl,
													layerName: sp.name
												});
												else addElement("text", { layerName: sp.name });
											},
											className: "w-full flex items-center gap-2 p-2 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 text-left text-xs",
											children: [
												sp.logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: sp.logoUrl,
													alt: sp.name,
													className: "w-7 h-7 rounded object-contain bg-slate-100 border border-slate-200 shrink-0"
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-7 h-7 rounded bg-slate-200 flex items-center justify-center text-[10px] font-bold shrink-0",
													children: sp.name.slice(0, 2).toUpperCase()
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0 flex-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-bold text-slate-900 truncate",
														children: sp.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[10px] text-slate-500 truncate",
														children: sp.sponsorshipType
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" })
											]
										}, sp.id))
									})]
								})]
							}),
							leftTab === "templates" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 max-h-[540px] overflow-y-auto pr-0.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
										children: [
											"Built-In Broadcast Templates (",
											BROADCAST_GRAPHICS_TEMPLATES.length,
											")"
										]
									}),
									BROADCAST_GRAPHICS_TEMPLATES.map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => loadTemplate(tpl),
										className: "w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-bold text-slate-900",
												children: tpl.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] font-mono text-slate-500 tabular-nums",
												children: tpl.defaultDurationSeconds === 0 ? "Perm" : `${tpl.defaultDurationSeconds}s`
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500 line-clamp-2",
											children: tpl.description
										})]
									}, tpl.templateId)),
									customSavedTemplates.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider text-slate-500 pt-2",
										children: [
											"Custom Saved Templates (",
											customSavedTemplates.length,
											")"
										]
									}), customSavedTemplates.map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => loadTemplate(tpl),
										className: "w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-bold text-slate-900 block truncate",
											children: tpl.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] text-slate-500",
											children: [
												tpl.elements.length,
												" layers · ",
												tpl.canvasWidth,
												"×",
												tpl.canvasHeight
											]
										})]
									}, tpl.id))] })
								]
							}),
							leftTab === "assets" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploadingAsset,
											onClick: () => assetUploadRef.current?.click(),
											className: "flex-1 min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingAsset ? "Optimizing & Uploading..." : "Upload Image" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => loadAssets(),
											className: "min-h-[34px] px-2.5 rounded-lg border border-slate-300 hover:bg-slate-50",
											title: "Refresh Assets",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${loadingAssets ? "animate-spin" : ""}` })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: assetUploadRef,
										type: "file",
										accept: "image/png,image/jpeg,image/webp",
										className: "hidden",
										onChange: (e) => {
											const f = e.target.files?.[0];
											if (f) handleUploadAssetFile(f);
											e.target.value = "";
										}
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: replaceAssetInputRef,
										type: "file",
										accept: "image/png,image/jpeg,image/webp",
										className: "hidden",
										onChange: (e) => {
											const f = e.target.files?.[0];
											const id = replaceAssetIdRef.current;
											if (f && id) handleReplaceExistingAssetFile(id, f);
											replaceAssetIdRef.current = null;
											e.target.value = "";
										}
									}),
									assets.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 text-center py-6 border border-dashed border-slate-300 rounded-lg",
										children: "Upload sponsor logos, transparent banners, or promo artwork (auto-resized up to 1920px, max 5 MB)."
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-2 gap-2 max-h-[440px] overflow-y-auto pr-0.5",
										children: assets.map((asset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg border border-slate-200 bg-slate-50 p-1.5 space-y-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "aspect-video rounded bg-slate-900 overflow-hidden flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
														src: asset.url,
														alt: asset.name,
														className: "w-full h-full object-contain"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-semibold text-slate-900 truncate",
													title: asset.name,
													children: asset.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => addElement("image", {
																src: asset.url,
																layerName: asset.name
															}),
															className: "flex-1 py-1 rounded bg-slate-900 text-white text-[10px] font-bold hover:bg-slate-800",
															children: "Insert"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => {
																replaceAssetIdRef.current = asset.id;
																replaceAssetInputRef.current?.click();
															},
															title: "Replace asset image",
															className: "p-1 rounded border border-slate-300 bg-white text-slate-600 hover:text-slate-900",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" })
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setDeleteAssetTarget(asset),
															title: "Delete asset",
															className: "p-1 rounded border border-slate-300 bg-white text-slate-500 hover:text-red-600",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" })
														})
													]
												})
											]
										}, asset.id))
									})
								]
							}),
							leftTab === "layers" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicsLayersPanel, {
								elements,
								groups,
								selectedIds,
								onSelect: setSelectedIds,
								onUpdateElements: (next) => commitElements(next),
								onUpdateGroups: setGroups,
								onDuplicateIds: duplicateIds,
								onDeleteIds: deleteIds
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
						className: "lg:col-span-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicsCanvas, {
							canvasWidth,
							canvasHeight,
							elements,
							groups,
							selectedIds,
							matchId,
							tournamentId,
							previewBg,
							customBgUrl,
							showGrid,
							gridSpacing,
							snapToGrid,
							showSafeMargins,
							showScoreboardSafeZone,
							zoomMode,
							timelinePlayheadMs: timelineEnabled ? playheadMs : null,
							onChangePreviewBg: setPreviewBg,
							onChangeShowGrid: setShowGrid,
							onChangeGridSpacing: setGridSpacing,
							onChangeSnapToGrid: setSnapToGrid,
							onChangeShowSafeMargins: setShowSafeMargins,
							onChangeShowScoreboardSafeZone: setShowScoreboardSafeZone,
							onChangeZoomMode: setZoomMode,
							onUploadCustomBg: handleUploadCustomBackground,
							onSelectElements: setSelectedIds,
							onElementsLiveChange: setElements,
							onElementsCommit: (next) => commitElements(next),
							onUndo: handleUndo,
							onRedo: handleRedo,
							onCopySelected: handleCopySelected,
							onPasteClipboard: handlePasteClipboard,
							onDuplicateSelected: () => duplicateIds(selectedIds),
							onDeleteSelected: () => deleteIds(selectedIds)
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
						className: "lg:col-span-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicsPropertiesPanel, {
							elements,
							selectedIds,
							canvasWidth,
							canvasHeight,
							onUpdateElement: updateElement,
							onUpdateElementsBatch: (next) => commitElements(next),
							onOpenAssetPickerForElement: (id) => setPickerTargetElementId(id),
							onDeleteSelected: () => deleteIds(selectedIds)
						})
					})
				]
			}),
			timelineEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraphicsTimelinePanel, {
				elements,
				selectedIds,
				totalDurationSeconds,
				playheadMs,
				isPlaying: previewPlaying,
				onSelectElements: setSelectedIds,
				onChangeTotalDurationSeconds: setTotalDurationSeconds,
				onChangePlayheadMs: (ms) => {
					setPreviewPlaying(false);
					setPlayheadMs(ms);
				},
				onTogglePlay: () => {
					if (playheadMs === null || playheadMs >= totalDurationSeconds * 1e3) setPlayheadMs(0);
					setPreviewPlaying((p) => !p);
				},
				onStopPlayback: () => {
					setPreviewPlaying(false);
					setPlayheadMs(null);
				},
				onReplayPlayback: () => {
					setPlayheadMs(0);
					setPreviewPlaying(true);
				},
				onElementsLiveChange: setElements,
				onElementsCommit: (next) => commitElements(next)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(pickerTargetElementId),
				onClose: () => setPickerTargetElementId(null),
				title: "Select or Upload Image Asset",
				subtitle: "Replaces the image inside the selected graphic element while keeping its exact size, coordinates, and animation intact.",
				maxWidthClass: "max-w-2xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingAsset ? "Optimizing & Uploading..." : "Upload New Image File" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "file",
							accept: "image/png,image/jpeg,image/webp",
							className: "hidden",
							onChange: (e) => {
								const f = e.target.files?.[0];
								if (f && pickerTargetElementId) handleUploadAssetFile(f, pickerTargetElementId);
								e.target.value = "";
							}
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto",
						children: assets.map((asset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								if (pickerTargetElementId) {
									updateElement(pickerTargetElementId, {
										src: asset.url,
										assetId: asset.id
									}, true);
									setPickerTargetElementId(null);
								}
							},
							className: "p-2 rounded-lg border border-slate-200 hover:border-[#EA580C] text-left space-y-1 bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "aspect-video rounded bg-slate-900 overflow-hidden flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: asset.url,
									alt: asset.name,
									className: "w-full h-full object-contain"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-900 truncate",
								children: asset.name
							})]
						}, asset.id))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: livePreviewOpen,
				onClose: () => {
					setPreviewPlaying(false);
					setLivePreviewOpen(false);
					setFullscreenStage(false);
				},
				title: `Isolated Animation Preview · ${designName}`,
				subtitle: "Preview entry, continuous loop, timeline sequence, and exit transitions safely before pushing live to OBS.",
				maxWidthClass: fullscreenStage ? "max-w-[96vw]" : "max-w-5xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "relative w-full aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 border border-slate-700",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScaledGraphicsPreviewFrame, {
							canvasWidth,
							canvasHeight,
							className: "w-full h-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ObsGraphicsLayer, {
								activeSlotsOverride: simulatedSlot,
								animationsPausedOverride: previewPhase === "full" ? !previewPlaying && playheadMs !== null : false,
								previewPhase,
								timelinePlayheadMs: timelineEnabled && previewPhase === "full" ? playheadMs : null,
								canvasWidth,
								canvasHeight,
								matchId,
								tournamentId
							}, `${previewReplayKey}_${previewPhase}`)
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => openIsolatedPreview("entry"),
									className: `min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold border ${previewPhase === "entry" ? "bg-slate-900 text-white border-slate-900" : "border-slate-300 hover:bg-slate-50"}`,
									children: "Preview Entry"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => openIsolatedPreview("full"),
									className: `min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold border ${previewPhase === "full" ? "bg-slate-900 text-white border-slate-900" : "border-slate-300 hover:bg-slate-50"}`,
									children: "Preview Full Motion"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => openIsolatedPreview("exit"),
									className: `min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold border ${previewPhase === "exit" ? "bg-slate-900 text-white border-slate-900" : "border-slate-300 hover:bg-slate-50"}`,
									children: "Preview Exit"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setPreviewReplayKey((k) => k + 1);
										if (previewPhase === "full") {
											setPlayheadMs(0);
											setPreviewPlaying(true);
										}
									},
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Replay" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setFullscreenStage((v) => !v),
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fullscreenStage ? "Standard Size" : "Expand 16:9" })]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setPreviewPlaying(false);
									setLivePreviewOpen(false);
								},
								className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg",
								children: "Close"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setPreviewPlaying(false);
									setLivePreviewOpen(false);
									handleApplyLive();
								},
								className: "min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-[#EA580C] hover:bg-orange-600 rounded-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "APPLY LIVE NOW" })]
							})]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteAssetTarget),
				title: `Delete Asset "${deleteAssetTarget?.name || ""}"?`,
				message: "This removes the uploaded media file from your Asset Library.",
				confirmLabel: "Delete Asset",
				variant: "danger",
				loading: deletingAsset,
				onConfirm: handleDeleteAsset,
				onClose: () => setDeleteAssetTarget(null)
			})
		]
	});
};
export { GraphicsStudioEditor, GraphicsStudioEditor as default };
