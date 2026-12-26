import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Bt as Pause, Cn as LoaderCircle, Kn as Heart, Mt as Play, d as Volume2, oi as ChevronRight, si as ChevronLeft, u as VolumeX } from "./icons-vendor-BrH_wgPl.js";
import { y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { a as resolveVideoPosterUrl } from "./mediaProcessing-BWzO9SPc.js";
import { o as prefetchGalleryAdjacentSlides } from "./imageCache-BtfK9BUu.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { c as useFeedAudioMuted } from "./imageOptimize-CM4IdrI7.js";
import { t as VideoThumbnail } from "./VideoThumbnail-DYxrY-8E.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/community/ShortVideoPlayer.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ShortVideoPlayer({ src, poster, durationSeconds, className = "", autoPlayWhenVisible = true, disableInternalClickToggle = false }) {
	const containerRef = (0, import_react.useRef)(null);
	const videoRef = (0, import_react.useRef)(null);
	const [inView, setInView] = (0, import_react.useState)(false);
	const [playing, setPlaying] = (0, import_react.useState)(false);
	const [buffering, setBuffering] = (0, import_react.useState)(false);
	const [videoReady, setVideoReady] = (0, import_react.useState)(false);
	const { feedMuted: muted, toggleFeedMuted } = useFeedAudioMuted();
	const [progress, setProgress] = (0, import_react.useState)(0);
	const [duration, setDuration] = (0, import_react.useState)(durationSeconds || 0);
	const resolvedSrc = resolveApiMediaUrl(src, { allowTransientBlob: true }) || src;
	const resolvedPoster = resolveVideoPosterUrl(src, poster, { allowTransientBlob: true });
	(0, import_react.useEffect)(() => {
		setVideoReady(false);
	}, [src, poster]);
	(0, import_react.useEffect)(() => {
		if (videoRef.current) videoRef.current.muted = muted;
	}, [muted]);
	(0, import_react.useEffect)(() => {
		const el = containerRef.current;
		if (!el || typeof IntersectionObserver === "undefined") {
			setInView(true);
			return;
		}
		const observer = new IntersectionObserver((entries) => {
			const entry = entries[0];
			if (!entry) return;
			const visible = entry.isIntersecting && entry.intersectionRatio >= .45;
			setInView(visible);
			const video = videoRef.current;
			if (!video) return;
			if (visible && autoPlayWhenVisible) video.play().catch(() => {});
			else if (!visible && !video.paused) {
				video.pause();
				setBuffering(false);
			}
		}, { threshold: [
			.1,
			.45,
			.75
		] });
		observer.observe(el);
		return () => observer.disconnect();
	}, [autoPlayWhenVisible]);
	function togglePlay() {
		const video = videoRef.current;
		if (!video) return;
		if (video.paused) video.play().catch(() => {});
		else video.pause();
	}
	function toggleMute(e) {
		e.stopPropagation();
		const nextMuted = !muted;
		if (videoRef.current) videoRef.current.muted = nextMuted;
		toggleFeedMuted();
	}
	const totalSeconds = Math.max(0, Math.round(duration || durationSeconds || 0));
	const durMin = Math.floor(totalSeconds / 60);
	const durRemSec = totalSeconds % 60;
	const formattedDuration = `${durMin.toString().padStart(2, "0")}:${durRemSec.toString().padStart(2, "0")}`;
	const showSpinner = inView && (buffering || !videoReady && autoPlayWhenVisible);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: containerRef,
		onClick: disableInternalClickToggle ? void 0 : togglePlay,
		className: `relative bg-slate-950 overflow-hidden select-none cursor-pointer group ${className}`,
		children: [
			!videoReady && !playing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VideoThumbnail, {
				videoUrl: resolvedSrc,
				thumbnailUrl: resolvedPoster || poster,
				alt: "Video thumbnail",
				maxWidth: 720,
				loading: "eager",
				allowTransientBlob: true,
				className: "pointer-events-none absolute inset-0 w-full h-full",
				imgClassName: "w-full h-full object-contain bg-black",
				fallbackClassName: "bg-black"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
				ref: videoRef,
				src: inView ? resolvedSrc : void 0,
				poster: resolvedPoster || void 0,
				muted,
				playsInline: true,
				loop: true,
				preload: inView ? "auto" : resolvedPoster ? "none" : "metadata",
				onLoadStart: () => {
					if (inView) setBuffering(true);
				},
				onWaiting: () => {
					if (inView) setBuffering(true);
				},
				onCanPlay: () => {
					setBuffering(false);
					setVideoReady(true);
				},
				onLoadedData: () => {
					setBuffering(false);
					setVideoReady(true);
				},
				onPlaying: () => {
					setBuffering(false);
					setVideoReady(true);
					setPlaying(true);
				},
				onPlay: () => setPlaying(true),
				onPause: () => {
					setPlaying(false);
					setBuffering(false);
				},
				onError: () => setBuffering(false),
				onLoadedMetadata: (e) => {
					const d = e.currentTarget.duration;
					if (Number.isFinite(d) && d > 0) setDuration(d);
				},
				onTimeUpdate: (e) => {
					const v = e.currentTarget;
					if (v.duration > 0) setProgress(v.currentTime / v.duration * 100);
				},
				className: `w-full h-full max-h-[540px] object-contain mx-auto bg-black transition-opacity duration-200 ${disableInternalClickToggle ? "pointer-events-none " : ""}${!videoReady && !playing ? "opacity-0" : "opacity-100"}`
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute top-3 right-3 z-10 flex items-center gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: toggleMute,
					"aria-label": muted ? "Unmute video" : "Mute video",
					className: "min-h-[34px] min-w-[34px] rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/80 transition",
					children: muted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "w-4 h-4" })
				})
			}),
			totalSeconds > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pointer-events-none absolute bottom-3 right-3 z-10 px-2 py-0.5 rounded bg-black/75 text-white font-mono text-[11px] font-semibold tabular-nums",
				children: formattedDuration
			}),
			showSpinner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-11 h-11 rounded-full bg-black/65 text-white flex items-center justify-center shadow-lg",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-5 h-5 animate-spin text-white" })
				})
			}),
			!playing && !showSpinner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/20",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-12 h-12 rounded-full bg-black/70 text-white flex items-center justify-center shadow-lg",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-5 h-5 fill-white ml-0.5" })
				})
			}),
			playing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pointer-events-none absolute bottom-4 left-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" })
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-1 bg-white/20",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full bg-[#EA580C] transition-all duration-100",
					style: { width: `${Math.min(100, Math.max(0, progress))}%` }
				})
			})
		]
	});
}
// src/components/community/MediaGalleryCarousel.tsx
function MediaGalleryCarousel({ items, activeIndex, onIndexChange, title = "Gallery media", isPreview = false, variant = "post", imageVariant = "post", containerClassName = "", slideClassName = "", slideStyle, imageClassName = "w-full h-full object-cover", imageMaxWidth = 960, autoPlayVideoWhenVisible = false, showCounterBadge = true, counterBadgePositionClassName = "top-3 right-3", showHeartBurst = false, heartBurstPoint = null, dotsBelow = false, onImageTap, onImageDoubleTap, onImageLoadSuccess, onVideoTap, onVideoDoubleTap, allowWrapChevrons = true, disableSwipe = false }) {
	const [internalIndex, setInternalIndex] = (0, import_react.useState)(0);
	const currentIdx = Math.max(0, Math.min(Math.max(0, items.length - 1), activeIndex ?? internalIndex));
	const [visitedSet, setVisitedSet] = (0, import_react.useState)(() => /* @__PURE__ */ new Set([0]));
	const [dragOffsetPx, setDragOffsetPx] = (0, import_react.useState)(0);
	const [isDragging, setIsDragging] = (0, import_react.useState)(false);
	const containerRef = (0, import_react.useRef)(null);
	const slideZoomRefs = (0, import_react.useRef)({});
	const singleTapTimerRef = (0, import_react.useRef)(null);
	const lastTapAtRef = (0, import_react.useRef)(0);
	const lastTapIdxRef = (0, import_react.useRef)(-1);
	const pinchStateRef = (0, import_react.useRef)({
		active: false,
		idx: -1,
		initialDist: 0,
		initialCenterX: 0,
		initialCenterY: 0,
		scale: 1,
		tx: 0,
		ty: 0,
		endedAt: 0
	});
	const wheelResetTimerRef = (0, import_react.useRef)(null);
	const [isPinching, setIsPinching] = (0, import_react.useState)(false);
	const pointerStateRef = (0, import_react.useRef)({
		active: false,
		pointerId: null,
		startX: 0,
		startY: 0,
		startTime: 0,
		axisLock: "none",
		moved: false,
		lastDx: 0
	});
	function applyZoomTransform(idx, scale, tx, ty, animate) {
		const el = slideZoomRefs.current[idx];
		if (!el) return;
		el.style.transition = animate ? "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
		el.style.willChange = scale > 1.01 ? "transform" : "auto";
		el.style.transform = scale > 1.01 ? `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})` : "";
		el.style.zIndex = scale > 1.01 ? "30" : "";
	}
	function resetPinchZoom(idx) {
		pinchStateRef.current.scale = 1;
		pinchStateRef.current.tx = 0;
		pinchStateRef.current.ty = 0;
		applyZoomTransform(idx, 1, 0, 0, true);
		setIsPinching(false);
	}
	function commitIndex(next) {
		if (items.length === 0) return;
		const bounded = Math.max(0, Math.min(items.length - 1, next));
		if (pinchStateRef.current.scale > 1.01 && pinchStateRef.current.idx >= 0) resetPinchZoom(pinchStateRef.current.idx);
		if (activeIndex === void 0) setInternalIndex(bounded);
		onIndexChange?.(bounded);
	}
	(0, import_react.useEffect)(() => {
		setVisitedSet((prev) => {
			if (prev.has(currentIdx) && (currentIdx + 1 >= items.length || prev.has(currentIdx + 1))) return prev;
			const next = new Set(prev);
			next.add(currentIdx);
			if (currentIdx + 1 < items.length) next.add(currentIdx + 1);
			if (currentIdx - 1 >= 0) next.add(currentIdx - 1);
			return next;
		});
		if (items.length > 1) prefetchGalleryAdjacentSlides(items, currentIdx, {
			thumbWidth: 360,
			fullWidth: imageMaxWidth
		});
	}, [
		currentIdx,
		items,
		imageMaxWidth
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
			if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current);
		};
	}, []);
	const srcSetWidths = (0, import_react.useMemo)(() => variant === "lightbox" ? [
		640,
		960,
		1280,
		1600
	] : [
		360,
		640,
		960
	], [variant]);
	if (!items || items.length === 0) return null;
	function getTouchDistance(t1, t2) {
		return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
	}
	function handleContainerTouchStart(e) {
		if (!disableSwipe && items.length > 1) e.stopPropagation();
		if (e.touches.length === 2 && !isPreview) {
			const activeItem = items[currentIdx];
			if (!activeItem || activeItem.type === "video") return;
			e.stopPropagation();
			const [t1, t2] = [e.touches[0], e.touches[1]];
			const dist = getTouchDistance(t1, t2);
			if (dist > 8) {
				pinchStateRef.current = {
					active: true,
					idx: currentIdx,
					initialDist: dist,
					initialCenterX: (t1.clientX + t2.clientX) / 2,
					initialCenterY: (t1.clientY + t2.clientY) / 2,
					scale: 1,
					tx: 0,
					ty: 0,
					endedAt: 0
				};
				pointerStateRef.current.active = false;
				setIsDragging(false);
				setDragOffsetPx(0);
				setIsPinching(true);
			}
		}
	}
	function handleContainerTouchMove(e) {
		if (pinchStateRef.current.active && e.touches.length === 2) {
			e.preventDefault();
			e.stopPropagation();
			const [t1, t2] = [e.touches[0], e.touches[1]];
			const dist = getTouchDistance(t1, t2);
			const centerX = (t1.clientX + t2.clientX) / 2;
			const centerY = (t1.clientY + t2.clientY) / 2;
			const rawScale = dist / Math.max(10, pinchStateRef.current.initialDist);
			const scale = Math.max(1, Math.min(3.5, rawScale));
			const tx = scale > 1.01 ? (centerX - pinchStateRef.current.initialCenterX) * .95 : 0;
			const ty = scale > 1.01 ? (centerY - pinchStateRef.current.initialCenterY) * .95 : 0;
			pinchStateRef.current.scale = scale;
			pinchStateRef.current.tx = tx;
			pinchStateRef.current.ty = ty;
			applyZoomTransform(pinchStateRef.current.idx, scale, tx, ty, false);
			return;
		}
		if (!disableSwipe && items.length > 1) e.stopPropagation();
	}
	function handleContainerTouchEnd(e) {
		if (pinchStateRef.current.active && e.touches.length < 2) {
			const idx = pinchStateRef.current.idx;
			pinchStateRef.current.active = false;
			pinchStateRef.current.endedAt = Date.now();
			resetPinchZoom(idx);
			e.stopPropagation();
			return;
		}
		if (!disableSwipe && items.length > 1) e.stopPropagation();
	}
	function handleContainerWheel(e) {
		if (!e.ctrlKey || isPreview) return;
		const activeItem = items[currentIdx];
		if (!activeItem || activeItem.type === "video") return;
		e.preventDefault();
		const cur = pinchStateRef.current.idx === currentIdx ? pinchStateRef.current.scale : 1;
		const nextScale = Math.max(1, Math.min(3.5, cur - e.deltaY * .008));
		pinchStateRef.current.idx = currentIdx;
		pinchStateRef.current.scale = nextScale;
		pinchStateRef.current.tx = 0;
		pinchStateRef.current.ty = 0;
		applyZoomTransform(currentIdx, nextScale, 0, 0, false);
		if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current);
		if (nextScale <= 1.01) setIsPinching(false);
		else {
			setIsPinching(true);
			wheelResetTimerRef.current = window.setTimeout(() => {
				resetPinchZoom(currentIdx);
			}, 2400);
		}
	}
	function handlePointerDown(e) {
		if (disableSwipe || items.length <= 1 || pinchStateRef.current.active) return;
		if (e.pointerType === "mouse" && e.button !== 0) return;
		if (e.target?.closest("button, a, input")) return;
		pointerStateRef.current = {
			active: true,
			pointerId: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			startTime: performance.now(),
			axisLock: "none",
			moved: false,
			lastDx: 0
		};
	}
	function handlePointerMove(e) {
		if (pinchStateRef.current.active) return;
		const st = pointerStateRef.current;
		if (!st.active || st.pointerId !== e.pointerId) return;
		const dx = e.clientX - st.startX;
		const dy = e.clientY - st.startY;
		if (st.axisLock === "vertical") return;
		if (st.axisLock === "none") {
			if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
				st.axisLock = "vertical";
				st.active = false;
				setIsDragging(false);
				setDragOffsetPx(0);
				return;
			}
			if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
				st.axisLock = "horizontal";
				st.moved = true;
				setIsDragging(true);
				try {
					e.currentTarget.setPointerCapture(e.pointerId);
				} catch {}
			} else return;
		}
		st.lastDx = dx;
		const atStart = currentIdx === 0 && dx > 0;
		const atEnd = currentIdx === items.length - 1 && dx < 0;
		const damped = atStart || atEnd ? dx * .28 : dx;
		setDragOffsetPx(damped);
	}
	function finishPointerDrag(e) {
		const st = pointerStateRef.current;
		if (!st.active || st.pointerId !== e.pointerId) return;
		const wasHorizontal = st.axisLock === "horizontal";
		const dx = st.lastDx;
		const velocityPxPerMs = dx / Math.max(16, performance.now() - st.startTime);
		const width = containerRef.current?.clientWidth || 320;
		pointerStateRef.current.active = false;
		pointerStateRef.current.pointerId = null;
		setIsDragging(false);
		setDragOffsetPx(0);
		try {
			if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
		} catch {}
		if (wasHorizontal) {
			const distanceThreshold = width * .2;
			const velocityThreshold = .38;
			if ((dx < -distanceThreshold || velocityPxPerMs < -.38) && currentIdx < items.length - 1) commitIndex(currentIdx + 1);
			else if ((dx > distanceThreshold || velocityPxPerMs > velocityThreshold) && currentIdx > 0) commitIndex(currentIdx - 1);
		}
	}
	function extractTapPoint(e) {
		const rect = e.currentTarget.getBoundingClientRect();
		if (!rect.width || !rect.height) return {
			xPct: 50,
			yPct: 50
		};
		return {
			xPct: Math.max(12, Math.min(88, (e.clientX - rect.left) / rect.width * 100)),
			yPct: Math.max(15, Math.min(85, (e.clientY - rect.top) / rect.height * 100))
		};
	}
	function handleSlideClick(idx, e) {
		if (pointerStateRef.current.moved) {
			pointerStateRef.current.moved = false;
			return;
		}
		if (pinchStateRef.current.active || Date.now() - pinchStateRef.current.endedAt < 250) return;
		const item = items[idx];
		if (!item || isPreview) return;
		const now = Date.now();
		const isDoubleTap = lastTapIdxRef.current === idx && now - lastTapAtRef.current < 320;
		if (item.type === "video") {
			if (onVideoDoubleTap && isDoubleTap) {
				if (singleTapTimerRef.current) {
					window.clearTimeout(singleTapTimerRef.current);
					singleTapTimerRef.current = null;
				}
				lastTapAtRef.current = 0;
				lastTapIdxRef.current = -1;
				onVideoDoubleTap(idx, item, extractTapPoint(e));
				return;
			}
			lastTapAtRef.current = now;
			lastTapIdxRef.current = idx;
			if (onVideoTap) {
				if (onVideoDoubleTap) {
					if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
					singleTapTimerRef.current = window.setTimeout(() => {
						singleTapTimerRef.current = null;
						onVideoTap(idx, item);
					}, 260);
				} else onVideoTap(idx, item);
			}
			return;
		}
		if (onImageDoubleTap && isDoubleTap) {
			if (singleTapTimerRef.current) {
				window.clearTimeout(singleTapTimerRef.current);
				singleTapTimerRef.current = null;
			}
			lastTapAtRef.current = 0;
			lastTapIdxRef.current = -1;
			onImageDoubleTap(idx, extractTapPoint(e));
			return;
		}
		lastTapAtRef.current = now;
		lastTapIdxRef.current = idx;
		if (onImageTap) {
			if (onImageDoubleTap) {
				if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
				singleTapTimerRef.current = window.setTimeout(() => {
					singleTapTimerRef.current = null;
					onImageTap(idx);
				}, 280);
			} else onImageTap(idx);
		}
	}
	const stepPrev = (e) => {
		e.stopPropagation();
		if (items.length <= 1) return;
		if (currentIdx === 0) {
			if (allowWrapChevrons) commitIndex(items.length - 1);
		} else commitIndex(currentIdx - 1);
	};
	const stepNext = (e) => {
		e.stopPropagation();
		if (items.length <= 1) return;
		if (currentIdx === items.length - 1) {
			if (allowWrapChevrons) commitIndex(0);
		} else commitIndex(currentIdx + 1);
	};
	const isolateHorizontalSwipe = !disableSwipe && items.length > 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: containerRef,
		"data-no-swipe": isolateHorizontalSwipe || isPinching ? "true" : void 0,
		onTouchStart: handleContainerTouchStart,
		onTouchMove: handleContainerTouchMove,
		onTouchEnd: handleContainerTouchEnd,
		onTouchCancel: handleContainerTouchEnd,
		onWheel: handleContainerWheel,
		onPointerDown: handlePointerDown,
		onPointerMove: handlePointerMove,
		onPointerUp: finishPointerDrag,
		onPointerCancel: finishPointerDrag,
		style: {
			touchAction: disableSwipe || isPinching ? "none" : items.length > 1 ? "pan-y" : "auto",
			overflow: isPinching ? "visible" : void 0
		},
		className: `relative ${isPinching ? "z-30" : "overflow-hidden"} select-none ${containerClassName}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex w-full h-full will-change-transform",
				style: {
					transform: `translate3d(calc(${-currentIdx * 100}% + ${dragOffsetPx}px), 0, 0)`,
					transition: isDragging ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)"
				},
				children: items.map((item, idx) => {
					const isNear = Math.abs(idx - currentIdx) <= 2 || visitedSet.has(idx);
					const isVideo = item.type === "video";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						onClick: (e) => handleSlideClick(idx, e),
						style: variant === "post" && !isVideo ? slideStyle : void 0,
						className: `w-full shrink-0 flex items-center justify-center relative ${slideClassName} ${isVideo && !isPreview && (onVideoTap || onVideoDoubleTap) || !isVideo && !isPreview && (onImageTap || onImageDoubleTap) ? "cursor-pointer" : ""}`,
						children: !isNear ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full h-full min-h-[260px] bg-slate-100",
							"aria-hidden": "true"
						}) : isVideo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortVideoPlayer, {
							src: resolveApiMediaUrl(item.url),
							poster: resolveVideoPosterUrl(item.url, item.thumbnailUrl) || void 0,
							durationSeconds: item.durationSeconds,
							autoPlayWhenVisible: autoPlayVideoWhenVisible && idx === currentIdx && !isPreview,
							disableInternalClickToggle: Boolean(!isPreview && (onVideoTap || onVideoDoubleTap)),
							className: variant === "post" ? "aspect-[4/5] sm:aspect-video w-full" : "w-full h-full"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: (el) => {
								slideZoomRefs.current[idx] = el;
							},
							className: "w-full h-full flex items-center justify-center relative",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
								src: item.url,
								alt: item.caption || `${title} (${idx + 1} of ${items.length})`,
								variant: imageVariant,
								loading: idx === currentIdx ? "eager" : "lazy",
								maxWidth: imageMaxWidth,
								srcSetWidths,
								showRetryButton: variant !== "academy" || items.length === 1,
								showSkeleton: true,
								draggable: false,
								onLoadSuccess: onImageLoadSuccess ? (dims) => onImageLoadSuccess(idx, dims) : void 0,
								className: "w-full h-full flex items-center justify-center",
								imgClassName: imageClassName
							})
						})
					}, `${item.url}_${idx}`);
				})
			}),
			showHeartBurst && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pointer-events-none absolute inset-0 z-20",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, {
					style: heartBurstPoint ? {
						position: "absolute",
						left: `${heartBurstPoint.xPct}%`,
						top: `${heartBurstPoint.yPct}%`,
						transform: "translate(-50%, -50%)"
					} : {
						position: "absolute",
						left: "50%",
						top: "50%",
						transform: "translate(-50%, -50%)"
					},
					className: "w-20 h-20 text-rose-500 fill-rose-500 drop-shadow-2xl ml-heart-burst"
				})
			}),
			items.length > 1 && showCounterBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"aria-hidden": "true",
				className: `pointer-events-none absolute ${counterBadgePositionClassName} z-10 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-xs text-white text-[11px] font-bold tabular-nums shadow-sm`,
				children: [
					currentIdx + 1,
					"/",
					items.length
				]
			}),
			items.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				(allowWrapChevrons || currentIdx > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Previous media",
					onClick: stepPrev,
					className: "hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 text-white items-center justify-center hover:bg-black/80 transition-opacity",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "w-4 h-4 sm:w-5 sm:h-5" })
				}),
				(allowWrapChevrons || currentIdx < items.length - 1) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Next media",
					onClick: stepNext,
					className: "hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/60 text-white items-center justify-center hover:bg-black/80 transition-opacity",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 sm:w-5 sm:h-5" })
				}),
				!dotsBelow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs",
					children: items.map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `Slide ${idx + 1}`,
						onClick: (e) => {
							e.stopPropagation();
							commitIndex(idx);
						},
						className: `h-1.5 rounded-full transition-all ${idx === currentIdx ? "bg-[#EA580C] w-3.5" : "bg-white/50 w-1.5 hover:bg-white/80"}`
					}, idx))
				})
			] })
		]
	});
}
export { ShortVideoPlayer as n, MediaGalleryCarousel as t };
