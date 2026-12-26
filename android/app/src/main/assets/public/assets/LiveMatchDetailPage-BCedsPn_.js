import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Bi as ArrowRightLeft, Bt as Pause, Cn as LoaderCircle, Cr as ExternalLink, D as Trophy, Di as Bell, Dt as Radio, Fi as Award, Ft as PictureInPicture2, Hi as ArrowLeftRight, J as Sparkles, Li as ArrowUp, Mt as Play, Oi as BellRing, Q as SlidersHorizontal, Qi as Activity, Sr as EyeOff, W as Sun, Wr as Clock, Xn as Hand, a as X, ai as ChevronUp, bn as Lock, br as FastForward, bt as RotateCcw, ci as ChevronDown, cn as MessageCircle, d as Volume2, di as ChartNoAxesColumn, dt as Settings, f as Video, fi as ChartColumn, gr as Flag, h as Users, hi as Calendar, hr as Flame, in as MessageSquare, j as Trash2, jn as LayoutGrid, k as TrendingUp, ki as BellPlus, li as Check, lt as Share2, mn as MapPin, mt as Send, on as MessageSquareText, or as Gauge, p as VideoOff, pn as Maximize2, r as Zap, ri as CircleCheck, si as ChevronLeft, st as ShieldAlert, tn as Minimize2, u as VolumeX, un as Megaphone, xn as LockOpen, xr as Eye, xt as Rewind, yt as RotateCw, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, f as useSearchParams, l as useLocation, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { a as BroadcastScoreboard, c as useLiveStream, i as normalizeCommentaryCategory, n as extractCommentaryFeedEntries, o as CricketScorecardPanel, r as formatCommentaryCategoryLabel, s as ScoreboardSummary, t as KabaddiWinnerScreen } from "./KabaddiWinnerScreen-1YJdRA2q.js";
import { Ar as OfflineState, At as recentlyWatchedStore, Bn as pickFresherOverlayConfig, Bt as JioHotstarFullScoreboard, Cr as normalizeBroadcast, Ct as engagementService, E as ShareContentModal, Et as useMatchDetailQuery, Hn as resolveEffectiveOverlayConfig, Ht as TimeoutFullscreenSponsorAd, I as MatchStatusBadge, In as isIncomingOverlayConfigNewer, Jt as HotstarBroadcastOverlay, Kt as getSponsorLoopAnimation, M as DetailPageSkeleton, Nr as usePullToRefresh, Pr as useFloatingCustomerPlayer, Rt as resolveMatchTimeoutState, Sr as LiveStreamPlayer, Tr as scoreboardService, Un as resolveScoreboardVisibilityDecision, Ut as BroadcastSponsorAdBanner, Vt as TeamAvatar, Xt as BroadcastEventAnimationLayer, br as extractRecentImportantEvent, d as Modal, jr as ErrorState, kt as useOnlineStatus, qt as getSponsorTransitionAnimation, sn as BroadcastBrandLogoBug, wr as useScoreboard, xr as resolveMediaLayoutMode, zn as normalizeOverlayConfig, zt as resolveTimeoutOverlayDecision } from "./index-DPk2Ckn0.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { _ as setCachedViewerData, g as pickFresherScore, h as getCachedViewerData, i as retainFeedRoom, o as retainStreamRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { t as MaidanNative } from "./maidanNativePlugin-DM3P7zRJ.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { n as scrollTabIntoSmartView } from "./smartTabScroll-CW_gIuob.js";
import { n as ShareCardModal, t as ShareButton } from "./ShareButton-Bz8DaFLJ.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { t as tournamentWorkflowService } from "./tournamentWorkflowService-DvORvg8u.js";
import { t as hapticLight } from "./haptics-DdpXvzSq.js";
import { c as formatCricketOvers, d as getCurrentOverBalls, f as getMaxWickets, g as normalizeCricketDetails, i as computeCricketChaseState, p as getTotalExtras, r as calculateCricketRunRate, s as deriveCricketInningsScorecard, u as getCricketCreaseSummary } from "./cricketScoring-C4pU0HTA.js";
import { i as buildMatchUrl } from "./shareUrl-DbZ8Pzn8.js";
import { n as formatTimestamp } from "./MatchHighlightsManager-CyNiqdTC.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { t as usePlayerChangeFlash } from "./usePlayerChangeFlash-BJTf0fIf.js";
import { f as normalizeKabaddiDetails, r as createInitialFootballDetails } from "./KabaddiAnimations-BRNSeMJ_.js";
import { c as normalizeVolleyballDetails } from "./volleyballScoring-CIjS47Ym.js";
import { t as MatchPredictionCard } from "./MatchPredictionCard-CoUgnaEc.js";
import { i as mergeMatchRoster } from "./sportPositions-DW12TgEn.js";
import { t as LiveMvpBroadcastOverlay } from "./LiveMvpBroadcastOverlay-BR_JzryN.js";
import { t as useBroadcastEventQueue } from "./useBroadcastEventQueue-wQ3AK7Mb.js";
import { a as getLowDataModePreference, f as useSpoilerFreeMode, l as useLowDataMode, u as useMatchReminders } from "./imageOptimize-CM4IdrI7.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
// src/components/broadcast/BroadcastPlayerControlsBar.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatClockTime(seconds) {
	if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
	const total = Math.floor(seconds);
	const hrs = Math.floor(total / 3600);
	const mins = Math.floor(total % 3600 / 60);
	const secs = total % 60;
	if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
	return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
function formatBehindDuration(seconds) {
	const s = Math.max(0, Math.round(seconds));
	if (s < 60) return `${s}s`;
	const mins = Math.floor(s / 60);
	const rem = s % 60;
	return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}
function BroadcastPlayerControlsBar({ visible, touchLocked = false, lockedHintVisible = false, isLiveStream, isFullscreenActive, isCompactStage = false, useNativeControls, title, subtitle, activeViewers, canSeeViewers = false, playbackState, controller, highlights = [], hasScoreboardBottomOverlay = false, scoreboardVisible = true, canToggleScoreboard = false, brightnessPct, isNativeBrightness = false, zoomScale = 1, canOpenMiniPlayer = false, onBrightnessChange, onResetZoom, onBack, onToggleFullscreen, onToggleTouchLock, onToggleScoreboard, onOpenMatchCenter, onOpenMiniPlayer, onUserInteraction, onPauseAutoHide, onResumeAutoHide }) {
	const [settingsOpen, setSettingsOpen] = (0, import_react.useState)(false);
	const [isScrubbing, setIsScrubbing] = (0, import_react.useState)(false);
	const [scrubPreviewSeconds, setScrubPreviewSeconds] = (0, import_react.useState)(null);
	const [catchingUpLive, setCatchingUpLive] = (0, import_react.useState)(false);
	const trackRef = (0, import_react.useRef)(null);
	const brightnessTrackRef = (0, import_react.useRef)(null);
	const volumeTrackRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!visible) setSettingsOpen(false);
	}, [visible]);
	(0, import_react.useEffect)(() => {
		if (catchingUpLive && playbackState.liveEdgeOffsetSeconds <= 60) setCatchingUpLive(false);
	}, [catchingUpLive, playbackState.liveEdgeOffsetSeconds]);
	(0, import_react.useEffect)(() => {
		if (!catchingUpLive) return;
		const t = window.setTimeout(() => setCatchingUpLive(false), 3e3);
		return () => window.clearTimeout(t);
	}, [catchingUpLive]);
	const seekMin = isLiveStream ? playbackState.seekableStart || 0 : 0;
	const seekMax = isLiveStream && (playbackState.seekableEnd || 0) > 0 ? playbackState.seekableEnd || playbackState.duration : playbackState.duration;
	const seekSpan = Math.max(0, seekMax - seekMin);
	const canSeekTimeline = Boolean(playbackState.isSeekable && seekSpan > 0 && (!isLiveStream || seekSpan > 15));
	const showGoLiveButton = Boolean(isLiveStream && playbackState.isSeekable && playbackState.liveEdgeOffsetSeconds > 60);
	const activeTime = isScrubbing && scrubPreviewSeconds !== null ? scrubPreviewSeconds : playbackState.currentTime;
	const progressPct = seekSpan > 0 ? Math.min(100, Math.max(0, (activeTime - seekMin) / seekSpan * 100)) : 0;
	const bufferedPct = Math.min(100, Math.max(progressPct, (playbackState.bufferedFraction || 0) * 100));
	const keyMoments = !isLiveStream && seekSpan > 0 ? highlights.filter((h) => typeof h.videoTimestampSeconds === "number" && h.videoTimestampSeconds >= seekMin && h.videoTimestampSeconds <= seekMax) : [];
	const availableRates = (playbackState.availablePlaybackRates || [1]).filter((r) => Number.isFinite(r));
	const canAdjustSpeed = !isLiveStream && availableRates.length > 1;
	const availableQualities = playbackState.availableQualities || [];
	const canAdjustQuality = availableQualities.length > 1;
	const canNativePip = Boolean(playbackState.supportsNativePip && controller?.toggleNativePip);
	const canPipButton = canNativePip || !isFullscreenActive && canOpenMiniPlayer;
	const hasSettingsOptions = canAdjustSpeed || canAdjustQuality || canToggleScoreboard || isFullscreenActive;
	const computeTimeFromClientX = (0, import_react.useCallback)((clientX) => {
		const el = trackRef.current;
		if (!el || seekSpan <= 0) return seekMin;
		const rect = el.getBoundingClientRect();
		if (rect.width <= 0) return seekMin;
		const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
		return Math.round(seekMin + ratio * seekSpan);
	}, [seekMin, seekSpan]);
	const handleTimelinePointerDown = (e) => {
		if (!canSeekTimeline) return;
		e.stopPropagation();
		try {
			e.currentTarget.setPointerCapture(e.pointerId);
		} catch {}
		onPauseAutoHide();
		setIsScrubbing(true);
		setScrubPreviewSeconds(computeTimeFromClientX(e.clientX));
	};
	const handleTimelinePointerMove = (e) => {
		if (!isScrubbing || !canSeekTimeline) return;
		e.stopPropagation();
		setScrubPreviewSeconds(computeTimeFromClientX(e.clientX));
	};
	const handleTimelinePointerUp = (e) => {
		if (!isScrubbing) return;
		e.stopPropagation();
		try {
			if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
		} catch {}
		const targetSec = scrubPreviewSeconds ?? computeTimeFromClientX(e.clientX);
		setIsScrubbing(false);
		setScrubPreviewSeconds(null);
		controller?.seekTo(targetSec);
		onResumeAutoHide();
		onUserInteraction();
	};
	const updateVerticalSlider = (el, clientY, minVal, maxVal, onChange) => {
		if (!el) return;
		const rect = el.getBoundingClientRect();
		if (rect.height <= 0) return;
		const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
		onChange(Math.round(minVal + ratio * (maxVal - minVal)));
	};
	if (useNativeControls) return null;
	if (touchLocked) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-player-lock-overlay": "true",
		className: "pointer-events-none absolute inset-0 z-35 flex items-end justify-center pb-6 sm:pb-8 safe-pb",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: (e) => {
				e.stopPropagation();
				onToggleTouchLock();
			},
			className: `pointer-events-auto min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/80 hover:bg-black text-white border border-white/25 backdrop-blur-md text-xs font-bold shadow-2xl transition-opacity duration-200 cursor-pointer ${lockedHintVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Screen Locked · Tap to Unlock" })]
		})
	});
	const effectiveVolume = playbackState.muted ? 0 : playbackState.volume;
	const sideSliderHeightClass = isCompactStage && !isFullscreenActive ? "h-16" : "h-24 sm:h-28";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-player-hud-root": "true",
		className: `pointer-events-none absolute inset-0 z-30 flex flex-col justify-between transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				onClick: (e) => {
					e.stopPropagation();
					onUserInteraction();
				},
				onPointerDown: (e) => e.stopPropagation(),
				className: `${visible ? "pointer-events-auto" : "pointer-events-none"} relative bg-gradient-to-b from-black/85 via-black/45 to-transparent px-2.5 sm:px-4 pt-2 sm:pt-3 pb-6 ${isFullscreenActive ? "safe-pt safe-px" : ""} flex items-center justify-between gap-2 text-white`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 sm:gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: (e) => {
							e.stopPropagation();
							onBack();
						},
						"aria-label": isFullscreenActive ? "Exit fullscreen" : "Go back",
						className: "h-11 w-11 sm:h-10 sm:w-10 -ml-1 inline-flex items-center justify-center rounded-full hover:bg-white/15 active:bg-white/25 text-white transition cursor-pointer shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "w-5 h-5 sm:w-6 sm:h-6" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "truncate font-display text-xs sm:text-sm md:text-base font-bold text-white drop-shadow",
								children: title
							}), canSeeViewers && typeof activeViewers === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-white/80 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeViewers })]
							})]
						}), subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-[11px] text-white/75 font-medium drop-shadow",
							children: subtitle
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 sm:gap-1.5 shrink-0",
					children: [
						zoomScale > 1.02 && onResetZoom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: (e) => {
								e.stopPropagation();
								onResetZoom();
								onUserInteraction();
							},
							className: "min-h-[36px] px-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-mono font-bold text-white whitespace-nowrap cursor-pointer",
							children: [zoomScale.toFixed(1), "x · Fit"]
						}),
						isFullscreenActive && onOpenMatchCenter && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: (e) => {
								e.stopPropagation();
								onOpenMatchCenter();
								onUserInteraction();
							},
							"aria-label": "Open Match Center",
							title: "Match Center & Chat",
							className: "min-h-[44px] sm:min-h-[38px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-xs font-semibold text-white whitespace-nowrap cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: "Match Center"
							})]
						}),
						canPipButton && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: (e) => {
								e.stopPropagation();
								if (canNativePip) controller?.toggleNativePip?.();
								else onOpenMiniPlayer?.();
								onUserInteraction();
							},
							"aria-label": "Picture in Picture",
							title: "Picture-in-Picture",
							className: "h-11 w-11 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full hover:bg-white/15 text-white transition cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PictureInPicture2, { className: "w-4 h-4 sm:w-5 sm:h-5" })
						}),
						hasSettingsOptions && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: (e) => {
									e.stopPropagation();
									setSettingsOpen((v) => !v);
									onUserInteraction();
								},
								"aria-label": "Player Settings",
								"aria-expanded": settingsOpen,
								title: "Playback Settings",
								className: `h-11 w-11 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full transition cursor-pointer ${settingsOpen ? "bg-[#EA580C] text-white" : "hover:bg-white/15 text-white"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "w-4 h-4 sm:w-5 sm:h-5" })
							}), settingsOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								onClick: (e) => e.stopPropagation(),
								className: "absolute right-0 top-12 z-40 w-60 rounded-xl bg-slate-950/95 border border-white/15 backdrop-blur-md shadow-2xl p-3 space-y-3 text-xs text-white",
								children: [
									canAdjustSpeed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gauge, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Playback Speed" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-1.5",
											children: availableRates.map((rate) => {
												const active = Math.abs((playbackState.playbackRate || 1) - rate) < .01;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														controller?.setPlaybackRate?.(rate);
														onUserInteraction();
													},
													className: `min-h-[32px] px-2.5 rounded-lg font-mono font-bold transition cursor-pointer ${active ? "bg-[#EA580C] text-white" : "bg-white/10 hover:bg-white/20 text-slate-200"}`,
													children: [rate, "x"]
												}, rate);
											})
										})]
									}),
									canAdjustQuality && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"Stream Quality (",
												playbackState.qualityLabel || "Auto",
												")"
											] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-1.5 max-h-28 overflow-y-auto",
											children: availableQualities.map((q) => {
												const active = (playbackState.qualityLabel || "Auto") === q.label;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														controller?.setQuality?.(q.id);
														setSettingsOpen(false);
														onUserInteraction();
													},
													className: `min-h-[32px] px-2.5 rounded-lg font-semibold transition cursor-pointer ${active ? "bg-[#EA580C] text-white" : "bg-white/10 hover:bg-white/20 text-slate-200"}`,
													children: q.label
												}, q.id);
											})
										})]
									}),
									canToggleScoreboard && onToggleScoreboard && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											onToggleScoreboard();
											onUserInteraction();
										},
										className: "w-full min-h-[38px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-between font-semibold cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Scoreboard Overlay" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[#EA580C] font-bold",
											children: scoreboardVisible ? "Shown" : "Hidden"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setSettingsOpen(false);
											onToggleTouchLock();
										},
										className: "w-full min-h-[38px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-between font-semibold cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lock Touch Controls" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 text-slate-300" })]
									})
								]
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative flex-1 flex items-center justify-between px-2.5 sm:px-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: (e) => {
							e.stopPropagation();
							onUserInteraction();
						},
						onPointerDown: (e) => e.stopPropagation(),
						title: isNativeBrightness ? "Screen Brightness" : "Video Brightness",
						className: `${visible ? "pointer-events-auto" : "pointer-events-none"} flex flex-col items-center gap-1.5 select-none`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4 text-white/90 drop-shadow" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: brightnessTrackRef,
							role: "slider",
							"aria-label": isNativeBrightness ? "Screen brightness" : "Video brightness",
							"aria-valuemin": isNativeBrightness ? 10 : 35,
							"aria-valuemax": 100,
							"aria-valuenow": brightnessPct,
							onPointerDown: (e) => {
								e.stopPropagation();
								try {
									e.currentTarget.setPointerCapture(e.pointerId);
								} catch {}
								onPauseAutoHide();
								updateVerticalSlider(brightnessTrackRef.current, e.clientY, isNativeBrightness ? 10 : 35, 100, onBrightnessChange);
							},
							onPointerMove: (e) => {
								if (e.buttons === 0 && e.pointerType === "mouse") return;
								if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerType === "mouse") return;
								e.stopPropagation();
								updateVerticalSlider(brightnessTrackRef.current, e.clientY, isNativeBrightness ? 10 : 35, 100, onBrightnessChange);
							},
							onPointerUp: (e) => {
								e.stopPropagation();
								try {
									if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
								} catch {}
								onResumeAutoHide();
								onUserInteraction();
							},
							className: `w-7 ${sideSliderHeightClass} flex items-center justify-center cursor-pointer touch-none`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-1.5 h-full rounded-full bg-white/30 overflow-hidden flex flex-col justify-end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: { height: `${Math.max(8, Math.min(100, brightnessPct))}%` },
									className: "w-full rounded-full bg-white transition-[height] duration-75"
								})
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `${visible ? "pointer-events-auto" : "pointer-events-none"} flex items-center justify-center gap-5 sm:gap-10`,
						onClick: (e) => e.stopPropagation(),
						onPointerDown: (e) => e.stopPropagation(),
						children: [
							canSeekTimeline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: (e) => {
									e.stopPropagation();
									controller?.seekBy(-10);
									onUserInteraction();
								},
								"aria-label": "Rewind 10 seconds",
								title: "Rewind 10s",
								className: "h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-black/35 hover:bg-black/60 active:scale-95 text-white flex flex-col items-center justify-center transition cursor-pointer backdrop-blur-[2px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-6 h-6 sm:w-7 sm:h-7" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] font-mono font-extrabold -mt-1",
									children: "10"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"data-player-center-play": "true",
								onClick: (e) => {
									e.stopPropagation();
									controller?.togglePlay();
									onUserInteraction();
								},
								"aria-label": playbackState.playing ? "Pause video" : "Play video",
								className: "h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-black/55 hover:bg-[#EA580C] active:scale-95 border border-white/25 text-white flex items-center justify-center shadow-2xl backdrop-blur-sm transition cursor-pointer",
								children: playbackState.buffering && playbackState.playing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-7 h-7 animate-spin" }) : playbackState.playing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-7 h-7 sm:w-8 sm:h-8 fill-current" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" })
							}),
							canSeekTimeline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: isLiveStream && playbackState.atLiveEdge,
								onClick: (e) => {
									e.stopPropagation();
									controller?.seekBy(10);
									onUserInteraction();
								},
								"aria-label": "Forward 10 seconds",
								title: "Forward 10s",
								className: "h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-black/35 hover:bg-black/60 active:scale-95 text-white flex flex-col items-center justify-center transition cursor-pointer backdrop-blur-[2px] disabled:opacity-35 disabled:cursor-not-allowed",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCw, { className: "w-6 h-6 sm:w-7 sm:h-7" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] font-mono font-extrabold -mt-1",
									children: "10"
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						onClick: (e) => {
							e.stopPropagation();
							onUserInteraction();
						},
						onPointerDown: (e) => e.stopPropagation(),
						className: `${visible ? "pointer-events-auto" : "pointer-events-none"} flex flex-col items-center gap-1.5 select-none`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: (e) => {
								e.stopPropagation();
								controller?.toggleMute();
								onUserInteraction();
							},
							"aria-label": playbackState.muted ? "Unmute audio" : "Mute audio",
							title: playbackState.muted ? "Unmute" : "Mute",
							className: "p-1 rounded-full hover:bg-white/15 text-white cursor-pointer",
							children: playbackState.muted || effectiveVolume === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "w-4 h-4 text-red-400 drop-shadow" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "w-4 h-4 text-white/90 drop-shadow" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: volumeTrackRef,
							role: "slider",
							"aria-label": "Volume",
							"aria-valuemin": 0,
							"aria-valuemax": 100,
							"aria-valuenow": effectiveVolume,
							onPointerDown: (e) => {
								e.stopPropagation();
								try {
									e.currentTarget.setPointerCapture(e.pointerId);
								} catch {}
								onPauseAutoHide();
								updateVerticalSlider(volumeTrackRef.current, e.clientY, 0, 100, (vol) => controller?.setVolume(vol));
							},
							onPointerMove: (e) => {
								if (e.buttons === 0 && e.pointerType === "mouse") return;
								if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && e.pointerType === "mouse") return;
								e.stopPropagation();
								updateVerticalSlider(volumeTrackRef.current, e.clientY, 0, 100, (vol) => controller?.setVolume(vol));
							},
							onPointerUp: (e) => {
								e.stopPropagation();
								try {
									if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
								} catch {}
								onResumeAutoHide();
								onUserInteraction();
							},
							className: `w-7 ${sideSliderHeightClass} flex items-center justify-center cursor-pointer touch-none`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-1.5 h-full rounded-full bg-white/30 overflow-hidden flex flex-col justify-end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: { height: `${Math.max(0, Math.min(100, effectiveVolume))}%` },
									className: "w-full rounded-full bg-white transition-[height] duration-75"
								})
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-player-bottom-bar": "true",
				onClick: (e) => {
					e.stopPropagation();
					onUserInteraction();
				},
				onPointerDown: (e) => e.stopPropagation(),
				className: `${visible ? "pointer-events-auto" : "pointer-events-none"} relative bg-gradient-to-t from-black/95 via-black/65 to-transparent px-3 sm:px-5 pt-6 pb-2.5 sm:pb-3.5 ${isFullscreenActive ? "safe-pb safe-px" : ""} ${hasScoreboardBottomOverlay ? isFullscreenActive ? "mb-[5.25rem] sm:mb-[5.75rem]" : "mb-[4.35rem] sm:mb-[4.75rem]" : ""} space-y-2`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 text-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [isLiveStream ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold tracking-wider uppercase text-white drop-shadow",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-2 w-2 rounded-full ${showGoLiveButton ? "bg-amber-400" : "bg-[#FF2E4C]"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showGoLiveButton ? `BEHIND LIVE (-${formatBehindDuration(playbackState.liveEdgeOffsetSeconds)})` : "LIVE" })]
							}) : canSeekTimeline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono tabular-nums text-[11px] sm:text-xs text-white/95 font-semibold drop-shadow",
								children: formatClockTime(activeTime)
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {}), showGoLiveButton && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-player-go-live": "true",
								disabled: catchingUpLive,
								onClick: (e) => {
									e.stopPropagation();
									setCatchingUpLive(true);
									controller?.jumpToLive();
									onUserInteraction();
								},
								className: "min-h-[30px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF2E4C] hover:bg-red-600 text-white text-[11px] font-extrabold uppercase tracking-wide shadow-lg cursor-pointer whitespace-nowrap disabled:opacity-75",
								children: [catchingUpLive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-white" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: catchingUpLive ? "Catching Up..." : "Go Live" })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [!isLiveStream && canSeekTimeline && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono tabular-nums text-[11px] sm:text-xs text-white/85 font-semibold drop-shadow",
								children: formatClockTime(seekMax)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"data-player-fullscreen-button": "true",
								onClick: (e) => {
									e.stopPropagation();
									onToggleFullscreen();
									onUserInteraction();
								},
								"aria-label": isFullscreenActive ? "Exit fullscreen" : "Enter fullscreen",
								title: isFullscreenActive ? "Exit fullscreen" : "Fullscreen",
								className: "h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md transition cursor-pointer shrink-0",
								children: isFullscreenActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minimize2, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-4 h-4" })
							})]
						})]
					}),
					canSeekTimeline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: trackRef,
						role: "slider",
						"aria-label": "Seek video timeline",
						"aria-valuemin": Math.floor(seekMin),
						"aria-valuemax": Math.floor(seekMax),
						"aria-valuenow": Math.floor(activeTime),
						onPointerDown: handleTimelinePointerDown,
						onPointerMove: handleTimelinePointerMove,
						onPointerUp: handleTimelinePointerUp,
						onPointerCancel: handleTimelinePointerUp,
						className: "relative w-full h-6 flex items-center cursor-pointer touch-none group select-none",
						children: [isScrubbing && scrubPreviewSeconds !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							style: { left: `${Math.min(92, Math.max(8, progressPct))}%` },
							className: "pointer-events-none absolute -top-8 -translate-x-1/2 px-2 py-0.5 rounded-md bg-slate-950/95 border border-white/20 text-white font-mono text-[11px] font-bold shadow-lg whitespace-nowrap",
							children: isLiveStream ? `-${formatBehindDuration(Math.max(0, seekMax - scrubPreviewSeconds))}` : formatClockTime(scrubPreviewSeconds)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative w-full h-1 group-hover:h-1.5 transition-all rounded-full bg-white/25 overflow-visible",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: { width: `${bufferedPct}%` },
									className: "absolute inset-y-0 left-0 rounded-full bg-white/40"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									style: { width: `${progressPct}%` },
									className: "absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#EA580C] to-orange-400"
								}),
								keyMoments.map((moment) => {
									const pct = Math.min(98.5, Math.max(1.5, (moment.videoTimestampSeconds - seekMin) / seekSpan * 100));
									const momentId = moment.id || `${moment.videoTimestampSeconds}-${moment.eventType}`;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										style: { left: `${pct}%` },
										className: "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-1.5 h-1.5 rounded-full bg-amber-300 shadow-sm"
									}, momentId);
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									style: { left: `${progressPct}%` },
									className: `pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EA580C] ring-2 ring-white shadow-md transition-transform ${isScrubbing ? "w-4 h-4 scale-110" : "w-3 h-3 group-hover:w-3.5 group-hover:h-3.5"}`
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 pt-0.5 text-[11px] font-semibold text-white/90 overflow-x-auto no-scrollbar",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 sm:gap-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										onToggleTouchLock();
									},
									className: "min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lock" })]
								}),
								canToggleScoreboard && onToggleScoreboard && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										onToggleScoreboard();
										onUserInteraction();
									},
									className: "min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer",
									children: [scoreboardVisible ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5 text-orange-300" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-emerald-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: scoreboardVisible ? "Hide Score" : "Show Score" })]
								}),
								canAdjustSpeed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										const cur = playbackState.playbackRate || 1;
										const idx = availableRates.findIndex((r) => Math.abs(r - cur) < .01);
										const next = availableRates[(idx + 1) % availableRates.length] || 1;
										controller?.setPlaybackRate?.(next);
										onUserInteraction();
									},
									className: "min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gauge, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono",
										children: [playbackState.playbackRate || 1, "x"]
									})]
								}),
								canAdjustQuality && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										setSettingsOpen((v) => !v);
										onUserInteraction();
									},
									className: "min-h-[34px] inline-flex items-center gap-1.5 text-white/90 hover:text-white whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: playbackState.qualityLabel || "Auto" })]
								})
							]
						}), !isFullscreenActive && canSeeViewers && typeof activeViewers === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "sm:hidden inline-flex items-center gap-1 text-[11px] font-mono text-white/75 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeViewers })]
						})]
					})
				]
			})
		]
	});
}
// src/components/broadcast/LiveCommentaryFeed.tsx
function LiveCommentaryFeed({ history, onOpenChat, onOpenStatusCard }) {
	const { isDarkArena } = useCustomerTheme();
	const { language } = useLanguage();
	const isHi = language === "hi";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `border rounded-xl overflow-hidden ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `px-4 py-3 border-b flex items-center justify-between gap-2 ${isDarkArena ? "border-white/10" : "border-slate-200"}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "w-4 h-4 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: `font-display text-sm font-bold truncate ${isDarkArena ? "text-white" : "text-slate-900"}`,
					children: isHi ? "लाइव कमेंट्री और मैच टाइमलाइन" : "Live Commentary & Match Timeline"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: `text-xs font-mono tabular-nums shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
				children: [
					history.length,
					" ",
					isHi ? "अपडेट" : history.length === 1 ? "update" : "updates"
				]
			})]
		}), history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-6 text-center space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: `text-sm font-semibold ${isDarkArena ? "text-slate-100" : "text-slate-800"}`,
					children: isHi ? "कमेंट्री जल्द शुरू होगी" : "Live commentary hasn’t started yet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: `text-xs max-w-md mx-auto leading-relaxed ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
					children: isHi ? "मैच के विकेट, गोल, रेड और हर स्कोर अपडेट यहाँ रियल-टाइम में दिखेंगे।" : "Wickets, goals, raids, and score updates will stream here in real time."
				}),
				(onOpenChat || onOpenStatusCard) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-center gap-2 pt-1",
					children: [onOpenChat && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onOpenChat,
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव चैट खोलें" : "Join Live Chat" })]
					}), onOpenStatusCard && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onOpenStatusCard,
						className: `min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${isDarkArena ? "bg-white/5 border-white/15 text-slate-100 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्टेटस कार्ड बनाएं" : "Create Status Card" })]
					})]
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `divide-y max-h-[420px] overflow-y-auto ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
			children: history.map((item) => {
				const isCommentary = item.entryType === "COMMENTARY";
				const isResult = item.entryType === "RESULT";
				const isCorrection = item.entryType === "CORRECTION";
				const commentaryCategory = isCommentary ? normalizeCommentaryCategory(typeof item.details?.commentaryCategory === "string" && item.details.commentaryCategory || item.eventType) : null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `px-4 py-3 flex items-start justify-between gap-3 text-xs ${isCommentary ? commentaryCategory === "HIGHLIGHT" ? isDarkArena ? "bg-amber-500/10" : "bg-amber-50/50" : commentaryCategory === "UPDATE" ? isDarkArena ? "bg-sky-500/10" : "bg-sky-50/50" : isDarkArena ? "bg-emerald-500/10" : "bg-emerald-50/50" : isResult ? isDarkArena ? "bg-amber-500/15" : "bg-amber-50/80" : isCorrection ? isDarkArena ? "bg-sky-500/15" : "bg-sky-50/70" : item.reverted ? "opacity-50 line-through" : ""}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: `font-medium break-words leading-relaxed ${isDarkArena ? "text-slate-100" : "text-slate-900"}`,
							children: [
								isCommentary && commentaryCategory && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-bold mr-1.5 uppercase ${commentaryCategory === "HIGHLIGHT" ? isDarkArena ? "text-amber-300" : "text-amber-700" : commentaryCategory === "UPDATE" ? isDarkArena ? "text-sky-300" : "text-sky-700" : isDarkArena ? "text-emerald-300" : "text-emerald-700"}`,
									children: formatCommentaryCategoryLabel(commentaryCategory)
								}),
								isResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-bold mr-1.5 ${isDarkArena ? "text-amber-300" : "text-amber-800"}`,
									children: isHi ? "आधिकारिक परिणाम" : "OFFICIAL RESULT"
								}),
								isCorrection && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-bold mr-1.5 ${isDarkArena ? "text-sky-300" : "text-sky-800"}`,
									children: isHi ? "सुधार" : "CORRECTION"
								}),
								item.action
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[11px] mt-0.5 font-mono tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
							children: new Date(item.createdAt).toLocaleTimeString([], {
								hour: "2-digit",
								minute: "2-digit",
								second: "2-digit"
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: `font-mono tabular-nums font-bold shrink-0 px-2 py-0.5 rounded ${isDarkArena ? "bg-white/10 text-white" : "bg-slate-100 text-slate-900"}`,
						children: [
							item.updatedScore?.teamAScore ?? 0,
							" - ",
							item.updatedScore?.teamBScore ?? 0
						]
					})]
				}, item._id);
			})
		})]
	});
}
// src/components/engagement/fanReactionMeta.ts
function getSportReactionMeta(sport, isHi = false) {
	const normalized = String(sport || "").trim().toLowerCase();
	if (normalized === "cricket") return [
		{
			key: "SIX",
			emoji: "6️⃣",
			label: isHi ? "छक्का" : "Sixer",
			icon: Sparkles,
			activeClass: "hover:border-emerald-400/70 hover:bg-emerald-500/15"
		},
		{
			key: "FIRE",
			emoji: "🎯",
			label: isHi ? "विकेट" : "Wicket",
			icon: Flame,
			activeClass: "hover:border-orange-400/70 hover:bg-orange-500/15"
		},
		{
			key: "TROPHY",
			emoji: "💥",
			label: isHi ? "चौका!" : "Four!",
			icon: Trophy,
			activeClass: "hover:border-amber-400/70 hover:bg-amber-500/15"
		},
		{
			key: "CLAP",
			emoji: "👏",
			label: isHi ? "ताली" : "Clap",
			icon: Hand,
			activeClass: "hover:border-sky-400/70 hover:bg-sky-500/15"
		}
	];
	if (normalized === "kabaddi") return [
		{
			key: "SIX",
			emoji: "⚡",
			label: isHi ? "सुपर रेड" : "Super Raid",
			icon: Sparkles,
			activeClass: "hover:border-emerald-400/70 hover:bg-emerald-500/15"
		},
		{
			key: "TROPHY",
			emoji: "🛡️",
			label: isHi ? "सुपर टैकल" : "Super Tackle",
			icon: Trophy,
			activeClass: "hover:border-amber-400/70 hover:bg-amber-500/15"
		},
		{
			key: "FIRE",
			emoji: "🔥",
			label: isHi ? "ऑल आउट" : "All Out",
			icon: Flame,
			activeClass: "hover:border-orange-400/70 hover:bg-orange-500/15"
		},
		{
			key: "CLAP",
			emoji: "👏",
			label: isHi ? "ताली" : "Clap",
			icon: Hand,
			activeClass: "hover:border-sky-400/70 hover:bg-sky-500/15"
		}
	];
	if (normalized === "football") return [
		{
			key: "SIX",
			emoji: "⚽",
			label: isHi ? "गोल!" : "Goal!",
			icon: Sparkles,
			activeClass: "hover:border-emerald-400/70 hover:bg-emerald-500/15"
		},
		{
			key: "TROPHY",
			emoji: "🧤",
			label: isHi ? "बचाव!" : "Save!",
			icon: Trophy,
			activeClass: "hover:border-amber-400/70 hover:bg-amber-500/15"
		},
		{
			key: "FIRE",
			emoji: "🔥",
			label: isHi ? "जोश" : "Hype",
			icon: Flame,
			activeClass: "hover:border-orange-400/70 hover:bg-orange-500/15"
		},
		{
			key: "CLAP",
			emoji: "👏",
			label: isHi ? "ताली" : "Clap",
			icon: Hand,
			activeClass: "hover:border-sky-400/70 hover:bg-sky-500/15"
		}
	];
	if (normalized === "volleyball") return [
		{
			key: "SIX",
			emoji: "🏐",
			label: isHi ? "ऐस!" : "Ace!",
			icon: Sparkles,
			activeClass: "hover:border-emerald-400/70 hover:bg-emerald-500/15"
		},
		{
			key: "TROPHY",
			emoji: "💥",
			label: isHi ? "स्पाइक!" : "Spike!",
			icon: Trophy,
			activeClass: "hover:border-amber-400/70 hover:bg-amber-500/15"
		},
		{
			key: "FIRE",
			emoji: "🛡️",
			label: isHi ? "ब्लॉक!" : "Block!",
			icon: Flame,
			activeClass: "hover:border-orange-400/70 hover:bg-orange-500/15"
		},
		{
			key: "CLAP",
			emoji: "👏",
			label: isHi ? "ताली" : "Clap",
			icon: Hand,
			activeClass: "hover:border-sky-400/70 hover:bg-sky-500/15"
		}
	];
	return [
		{
			key: "FIRE",
			emoji: "🔥",
			label: isHi ? "जोश" : "Hype",
			icon: Flame,
			activeClass: "hover:border-orange-400/70 hover:bg-orange-500/15"
		},
		{
			key: "SIX",
			emoji: "⚡",
			label: isHi ? "बड़ा खेल" : "Big Play",
			icon: Sparkles,
			activeClass: "hover:border-emerald-400/70 hover:bg-emerald-500/15"
		},
		{
			key: "CLAP",
			emoji: "👏",
			label: isHi ? "ताली" : "Clap",
			icon: Hand,
			activeClass: "hover:border-sky-400/70 hover:bg-sky-500/15"
		},
		{
			key: "TROPHY",
			emoji: "🏆",
			label: isHi ? "शानदार" : "Clutch",
			icon: Trophy,
			activeClass: "hover:border-amber-400/70 hover:bg-amber-500/15"
		}
	];
}
// src/components/engagement/LiveChatAndPollsPanel.tsx
var EMPTY_COUNTS$1 = {
	FIRE: 0,
	SIX: 0,
	CLAP: 0,
	TROPHY: 0
};
var LiveChatAndPollsPanel = (0, import_react.memo)(function LiveChatAndPollsPanel({ streamId, chatEnabled = true, sport }) {
	const { customerUser, adminUser } = useAuth();
	const { language } = useLanguage();
	const { isDarkArena } = useCustomerTheme();
	const isHi = language === "hi";
	const draftKey = `maidanlive_live_chat_draft_${streamId}`;
	const [activeTab, setActiveTab] = (0, import_react.useState)("chat");
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [polls, setPolls] = (0, import_react.useState)([]);
	const [cheerCounts, setCheerCounts] = (0, import_react.useState)(EMPTY_COUNTS$1);
	const [coolingCheer, setCoolingCheer] = (0, import_react.useState)(null);
	const [chatInput, setChatInput] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return "";
		try {
			return window.localStorage.getItem(draftKey) || "";
		} catch {
			return "";
		}
	});
	const [panelLoading, setPanelLoading] = (0, import_react.useState)(true);
	const [loadFailed, setLoadFailed] = (0, import_react.useState)(false);
	const [retryToken, setRetryToken] = (0, import_react.useState)(0);
	const [sending, setSending] = (0, import_react.useState)(false);
	const [votingId, setVotingId] = (0, import_react.useState)(null);
	const [chatError, setChatError] = (0, import_react.useState)(null);
	const [notice, setNotice] = (0, import_react.useState)(null);
	const chatScrollRef = (0, import_react.useRef)(null);
	const lastCheerTapRef = (0, import_react.useRef)(0);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		try {
			setChatInput(window.localStorage.getItem(draftKey) || "");
		} catch {
			setChatInput("");
		}
	}, [draftKey]);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		try {
			if (chatInput.trim()) window.localStorage.setItem(draftKey, chatInput);
			else window.localStorage.removeItem(draftKey);
		} catch {}
	}, [draftKey, chatInput]);
	const reactionMeta = (0, import_react.useMemo)(() => getSportReactionMeta(sport, isHi), [sport, isHi]);
	const canModerate = Boolean(adminUser) && (adminUser?.role === "SUPER_ADMIN" || adminUser?.role === "ADMIN" || adminUser?.role === "MODERATOR" || Boolean(adminUser?.permissions?.moderateChat));
	(0, import_react.useEffect)(() => {
		let active = true;
		setPanelLoading(true);
		setLoadFailed(false);
		Promise.all([engagementService.listChatMessages(streamId), engagementService.listPolls(streamId)]).then(([msgs, pollList]) => {
			if (!active) return;
			setMessages(msgs);
			setPolls(pollList);
			setLoadFailed(false);
		}).catch(() => {
			if (!active) return;
			setLoadFailed(true);
		}).finally(() => {
			if (active) setPanelLoading(false);
		});
		const socket = getSocketClient();
		const releaseStream = retainStreamRoom(streamId);
		const syncCheers = () => {
			socket.emit("match:get_cheers", { streamId }, (res) => {
				if (active && res?.ok && res.counts) setCheerCounts(res.counts);
			});
		};
		const onChatMessage = (payload) => {
			if (payload?.streamId !== streamId || !payload.message) return;
			setMessages((prev) => {
				if (prev.some((m) => m.id === payload.message.id)) return prev;
				return [...prev.slice(-99), payload.message];
			});
		};
		const onChatDeleted = (payload) => {
			if (payload?.streamId !== streamId) return;
			setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
		};
		const onPollUpdated = (payload) => {
			if (payload?.streamId !== streamId || !payload.poll) return;
			setPolls((prev) => {
				if (prev.some((p) => p.id === payload.poll.id)) return prev.map((p) => p.id === payload.poll.id ? {
					...payload.poll,
					userVotedOptionId: payload.poll.userVotedOptionId ?? p.userVotedOptionId ?? null
				} : p);
				return [payload.poll, ...prev];
			});
		};
		const onCheerUpdate = (payload) => {
			if (payload?.streamId === streamId && payload.counts) setCheerCounts(payload.counts);
		};
		socket.on("chat:message", onChatMessage);
		socket.on("chat:deleted", onChatDeleted);
		socket.on("poll:updated", onPollUpdated);
		socket.on("match:cheer_burst", onCheerUpdate);
		socket.on("match:cheer_totals", onCheerUpdate);
		syncCheers();
		socket.on("connect", syncCheers);
		return () => {
			active = false;
			releaseStream();
			socket.off("chat:message", onChatMessage);
			socket.off("chat:deleted", onChatDeleted);
			socket.off("poll:updated", onPollUpdated);
			socket.off("match:cheer_burst", onCheerUpdate);
			socket.off("match:cheer_totals", onCheerUpdate);
			socket.off("connect", syncCheers);
		};
	}, [streamId, retryToken]);
	(0, import_react.useEffect)(() => {
		if (chatScrollRef.current && activeTab === "chat") chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
	}, [messages.length, activeTab]);
	function handleQuickReaction(reaction) {
		const now = Date.now();
		if (now - lastCheerTapRef.current < 220) return;
		lastCheerTapRef.current = now;
		hapticLight();
		setCoolingCheer(reaction);
		window.setTimeout(() => setCoolingCheer((cur) => cur === reaction ? null : cur), 200);
		getSocketClient().emit("match:cheer", {
			streamId,
			reaction
		}, (res) => {
			if (res?.ok && res.counts) setCheerCounts(res.counts);
		});
	}
	async function handleSendMessage(e) {
		e.preventDefault();
		const text = chatInput.trim();
		if (!text) return;
		try {
			setSending(true);
			setChatError(null);
			await engagementService.sendChatMessage(streamId, text, !customerUser && Boolean(adminUser));
			setChatInput("");
			try {
				window.localStorage.removeItem(draftKey);
			} catch {}
		} catch (err) {
			setChatError(extractApiError(err, isHi ? "चैट संदेश भेजने में समस्या आई।" : "Unable to send chat message."));
		} finally {
			setSending(false);
		}
	}
	async function handleReportMessage(msgId) {
		if (!customerUser) {
			setChatError(isHi ? "रिपोर्ट करने के लिए कृपया साइन इन करें।" : "Sign in to report abusive chat messages.");
			return;
		}
		try {
			setChatError(null);
			await engagementService.reportChatMessage(msgId, "Inappropriate content");
			setNotice(isHi ? "संदेश मॉडरेटर को रिपोर्ट किया गया।" : "Message flagged for moderators.");
			window.setTimeout(() => setNotice(null), 2500);
		} catch (err) {
			setChatError(extractApiError(err, isHi ? "रिपोर्ट करने में विफल।" : "Could not report message."));
		}
	}
	async function handleDeleteMessage(msgId) {
		try {
			await engagementService.deleteChatMessage(msgId);
			setMessages((prev) => prev.filter((m) => m.id !== msgId));
		} catch (err) {
			setChatError(extractApiError(err, isHi ? "संदेश हटाने में विफल।" : "Failed to delete message."));
		}
	}
	async function handleMuteUser(userId, userName) {
		try {
			await engagementService.muteChatUser(userId, {
				minutes: 60,
				reason: "Moderated from live match chat"
			});
			setNotice(isHi ? `${userName} को 60 मिनट के लिए म्यूट किया गया।` : `${userName} muted for 60 minutes.`);
			window.setTimeout(() => setNotice(null), 2500);
		} catch (err) {
			setChatError(extractApiError(err, isHi ? "यूज़र म्यूट करने में विफल।" : "Failed to mute user."));
		}
	}
	async function handleVote(pollId, optionId) {
		if (!customerUser) {
			setChatError(isHi ? "लाइव पोल में वोट करने के लिए साइन इन करें।" : "Please sign in to vote in live match polls.");
			return;
		}
		try {
			setVotingId(pollId);
			setChatError(null);
			const updated = await engagementService.votePoll(pollId, optionId);
			setPolls((prev) => prev.map((p) => p.id === updated.id ? updated : p));
		} catch (err) {
			setChatError(extractApiError(err, isHi ? "वोट दर्ज नहीं हो सका।" : "Unable to submit vote."));
		} finally {
			setVotingId(null);
		}
	}
	const openPollCount = polls.filter((p) => p.status === "OPEN").length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `border rounded-xl overflow-hidden flex flex-col ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `px-3.5 sm:px-4 py-2.5 border-b flex items-center justify-between gap-2 ${isDarkArena ? "border-white/10 bg-[#0D1420]" : "border-slate-200 bg-slate-50"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": activeTab === "chat",
						onClick: () => setActiveTab("chat"),
						className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${activeTab === "chat" ? "bg-[#FF6B00] text-white" : isDarkArena ? "text-slate-300 hover:bg-white/10" : "text-slate-600 hover:bg-slate-200/70"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-3.5 h-3.5" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव चैट" : "Live Chat" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-[10px] opacity-85",
								children: [
									"(",
									messages.length,
									")"
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": activeTab === "polls",
						onClick: () => setActiveTab("polls"),
						className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${activeTab === "polls" ? "bg-[#FF6B00] text-white" : isDarkArena ? "text-slate-300 hover:bg-white/10" : "text-slate-600 hover:bg-slate-200/70"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartNoAxesColumn, { className: "w-3.5 h-3.5" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव पोल" : "Live Polls" }),
							openPollCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px]",
								children: openPollCount
							})
						]
					})]
				}), canModerate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/admin/moderation",
					className: `text-[11px] font-semibold inline-flex items-center gap-1 ${isDarkArena ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5 text-amber-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मॉडरेशन" : "Moderation" })]
				})]
			}),
			chatError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `mx-3 mt-3 p-2.5 rounded-lg border text-xs ${isDarkArena ? "bg-red-500/15 border-red-400/30 text-red-200" : "bg-red-50 border-red-200 text-red-700"}`,
				children: chatError
			}),
			notice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `mx-3 mt-3 p-2.5 rounded-lg border text-xs ${isDarkArena ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-200" : "bg-emerald-50 border-emerald-200 text-emerald-800"}`,
				children: notice
			}),
			activeTab === "chat" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: chatScrollRef,
					className: `p-3.5 space-y-2.5 h-72 overflow-y-auto ${isDarkArena ? "bg-[#121927]" : "bg-white"}`,
					children: !chatEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `h-full flex items-center justify-center text-xs text-center px-4 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
						children: isHi ? "आयोजक ने इस मैच के लिए लाइव चैट बंद कर दी है।" : "Live chat has been disabled by the broadcast organizer for this match."
					}) : panelLoading && messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3 py-2",
						"aria-busy": "true",
						children: [
							0,
							1,
							2,
							3
						].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 animate-pulse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-3 w-20 rounded ${isDarkArena ? "bg-white/10" : "bg-slate-200"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-3 flex-1 rounded ${isDarkArena ? "bg-white/5" : "bg-slate-100"}` })]
						}, i))
					}) : loadFailed && messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "h-full flex flex-col items-center justify-center gap-2.5 text-center px-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-xs ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
							children: isHi ? "लाइव चैट लोड नहीं हो सकी।" : "Unable to load live chat right now."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setRetryToken((n) => n + 1),
							className: "min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA580C] cursor-pointer",
							children: isHi ? "पुनः प्रयास करें" : "Retry"
						})]
					}) : messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `h-full flex items-center justify-center text-xs text-center px-4 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
						children: isHi ? "अभी कोई चैट संदेश नहीं है। अपनी टीम के लिए चीयर करें!" : "No chat messages yet. Say hello or cheer for your team!"
					}) : messages.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `group flex items-start justify-between gap-2 text-xs py-1 border-b last:border-0 ${isDarkArena ? "border-white/5" : "border-slate-50"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `font-semibold mr-1.5 ${m.userRole !== "USER" ? isDarkArena ? "text-emerald-400" : "text-emerald-700" : isDarkArena ? "text-white" : "text-slate-900"}`,
								children: [
									m.userName,
									m.userRole !== "USER" ? isHi ? " (स्टाफ)" : " (Staff)" : "",
									":"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `break-words ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
								children: m.message
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1 shrink-0 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity",
							children: [customerUser && m.userId !== customerUser.id && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleReportMessage(m.id),
								title: isHi ? "संदेश रिपोर्ट करें" : "Report message",
								className: "p-1 text-slate-400 hover:text-red-500 rounded cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-3 h-3" })
							}), canModerate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleMuteUser(m.userId, m.userName),
								title: isHi ? "यूज़र को 60 मिनट के लिए म्यूट करें" : "Mute user for 60m",
								className: "p-1 text-slate-400 hover:text-amber-500 rounded cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "w-3 h-3" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleDeleteMessage(m.id),
								title: isHi ? "संदेश हटाएं" : "Delete message",
								className: "p-1 text-slate-400 hover:text-red-500 rounded cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3 h-3" })
							})] })]
						})]
					}, m.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"data-chat-quick-reactions": "true",
					className: `px-3 py-2 border-t flex items-center gap-1.5 overflow-x-auto no-scrollbar ${isDarkArena ? "border-white/10 bg-[#0D1420]" : "border-slate-200 bg-slate-50/70"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `text-[11px] font-bold uppercase tracking-wide shrink-0 mr-1 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
						children: isHi ? "त्वरित रिएक्शन:" : "Quick Cheer:"
					}), reactionMeta.map((item) => {
						const count = cheerCounts[item.key] || 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleQuickReaction(item.key),
							"aria-label": isHi ? `${item.label} रिएक्शन भेजें` : `Send ${item.label} reaction`,
							className: `min-h-[34px] shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-transform cursor-pointer active:scale-95 ${coolingCheer === item.key ? "scale-105 border-[#FF6B00] bg-[#FF6B00]/15 text-[#FF6B00]" : isDarkArena ? "bg-white/5 border-white/10 text-slate-100 hover:border-[#FF6B00]/50" : "bg-white border-slate-200 text-slate-800 hover:border-orange-300 hover:bg-orange-50"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: item.emoji
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label }),
								count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-mono tabular-nums text-[10px] ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: count
								})
							]
						}, item.key);
					})]
				}),
				chatEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `sticky bottom-0 z-10 p-3 border-t ${isDarkArena ? "border-white/10 bg-[#0D1420]" : "border-slate-200 bg-slate-50"}`,
					children: customerUser || adminUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSendMessage,
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 400,
							value: chatInput,
							onChange: (e) => setChatInput(e.target.value),
							placeholder: isHi ? "लाइव मैच चैट में संदेश लिखें..." : "Send a message to match chat...",
							className: `flex-1 min-h-[40px] px-3 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${isDarkArena ? "bg-[#121927] border-white/15 text-white placeholder:text-slate-400" : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"}`
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: sending || !chatInput.trim(),
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#FF6B00] hover:bg-[#EA580C] rounded-lg disabled:opacity-40 cursor-pointer shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "भेजें" : "Send" })]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-center justify-between gap-2 text-xs ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव मैच चैट में जुड़ने के लिए साइन इन करें।" : "Sign in to join the live match conversation." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login",
							className: "px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white font-semibold hover:bg-[#EA580C] shrink-0",
							children: isHi ? "लॉग इन" : "Sign In"
						})]
					})
				})
			] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `p-3.5 space-y-3 h-80 overflow-y-auto ${isDarkArena ? "bg-[#121927]" : "bg-white"}`,
				children: panelLoading && polls.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 py-2 animate-pulse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-24 rounded-xl ${isDarkArena ? "bg-white/5" : "bg-slate-100"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-24 rounded-xl ${isDarkArena ? "bg-white/5" : "bg-slate-100"}` })]
				}) : loadFailed && polls.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "h-full flex flex-col items-center justify-center gap-2.5 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: `text-xs ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
						children: isHi ? "पोल लोड नहीं हो सके।" : "Unable to load match polls."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setRetryToken((n) => n + 1),
						className: "min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA580C] cursor-pointer",
						children: isHi ? "पुनः प्रयास करें" : "Retry"
					})]
				}) : polls.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `h-full flex items-center justify-center text-xs text-center ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
					children: isHi ? "अभी कोई लाइव मैच पोल नहीं बनाया गया है।" : "No live match polls created yet."
				}) : polls.map((poll) => {
					const myVote = poll.userVotedOptionId || poll.voters?.find((v) => v.userId === customerUser?.id)?.optionId || null;
					const isClosed = poll.status === "CLOSED";
					const showResults = Boolean(myVote) || isClosed;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `p-3.5 rounded-xl border space-y-2.5 ${isDarkArena ? "border-white/10 bg-[#0D1420]" : "border-slate-200 bg-slate-50"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-xs sm:text-sm font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: poll.question
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `px-2 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0 ${isClosed ? isDarkArena ? "bg-white/10 text-slate-300" : "bg-slate-200 text-slate-700" : isDarkArena ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-800"}`,
									children: isClosed ? isHi ? "बंद" : "CLOSED" : isHi ? "खुला" : "OPEN"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-1.5",
								children: poll.options.map((opt) => {
									const pct = poll.totalVotes > 0 ? Math.round(opt.votes / poll.totalVotes * 100) : 0;
									const isMyPick = myVote === opt.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: showResults || votingId === poll.id,
										onClick: () => handleVote(poll.id, opt.id),
										className: `relative w-full text-left px-3 py-2 rounded-lg border text-xs overflow-hidden transition-colors cursor-pointer disabled:cursor-default ${isMyPick ? isDarkArena ? "border-emerald-400 bg-emerald-500/15" : "border-emerald-600 bg-emerald-50/70" : isDarkArena ? "border-white/10 bg-white/5 hover:border-white/25" : "border-slate-200 bg-white hover:border-slate-300 disabled:hover:border-slate-200"}`,
										children: [showResults && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `absolute inset-y-0 left-0 ${isMyPick ? "bg-emerald-500/20" : isDarkArena ? "bg-white/10" : "bg-slate-200/60"}`,
											style: { width: `${pct}%` }
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `font-semibold inline-flex items-center gap-1.5 ${isDarkArena ? "text-slate-100" : "text-slate-900"}`,
												children: [isMyPick && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label })]
											}), showResults && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `font-mono text-[11px] font-bold tabular-nums ${isDarkArena ? "text-slate-200" : "text-slate-700"}`,
												children: [
													pct,
													"% (",
													opt.votes,
													")"
												]
											})]
										})]
									}, opt.id);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `text-[11px] font-mono tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [
									poll.totalVotes,
									" ",
									isHi ? "वोट" : `vote${poll.totalVotes === 1 ? "" : "s"}`,
									myVote ? isHi ? " · वोट दर्ज हुआ" : " · Vote recorded" : !isClosed && !customerUser ? isHi ? " · वोट करने के लिए साइन इन करें" : " · Sign in to vote" : ""
								]
							})
						]
					}, poll.id);
				})
			})
		]
	});
});
// src/components/broadcast/FullscreenStatsDrawer.tsx
function FullscreenStatsDrawer({ open, onClose, stream, score, history, chatEnabled = true }) {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const [tab, setTab] = (0, import_react.useState)("timeline");
	if (!open) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"data-fullscreen-stats-drawer": "true",
		onClick: (e) => {
			e.stopPropagation();
			if (e.target === e.currentTarget) onClose();
		},
		className: "absolute inset-0 z-45 bg-black/45 flex justify-end",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			onClick: (e) => e.stopPropagation(),
			"aria-label": isHi ? "लाइव मैच आँकड़े और चैट" : "Live Match Stats and Chat",
			className: "w-[310px] sm:w-[375px] max-w-[90vw] h-full bg-slate-950/95 backdrop-blur-md border-l border-white/15 text-white shadow-2xl flex flex-col safe-pt safe-pb",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 rounded-full bg-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-xs sm:text-sm font-bold tracking-wide",
							children: isHi ? "मैच सेंटर" : "Match Center"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": isHi ? "मैच आँकड़े बंद करें" : "Close match stats drawer",
						className: "min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-3 py-2 border-b border-white/10 grid grid-cols-3 gap-1.5 bg-slate-900/60",
					children: [
						{
							id: "timeline",
							label: isHi ? "टाइमलाइन" : "Timeline",
							icon: Clock
						},
						{
							id: "summary",
							label: isHi ? "स्कोरकार्ड" : "Scorecard",
							icon: ChartColumn
						},
						{
							id: "chat",
							label: isHi ? "लाइव चैट" : "Live Chat",
							icon: MessageCircle
						}
					].map((item) => {
						const Icon = item.icon;
						const active = tab === item.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setTab(item.id),
							className: `min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${active ? "bg-[#EA580C] text-white" : "bg-white/5 text-slate-300 hover:bg-white/15"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
						}, item.id);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-3 space-y-3 sidebar-neon-scroll",
					children: [
						tab === "timeline" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: history.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-400 text-center py-6",
								children: isHi ? "लाइव बॉल-बाय-बॉल और मैच घटनाएं यहां दिखेंगी।" : "Live ball-by-ball / match events will appear here."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCommentaryFeed, { history: history.slice(0, 30) })
						}),
						tab === "summary" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardSummary, {
								stream,
								score,
								variant: "detail"
							})
						}),
						tab === "chat" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-slate-900",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveChatAndPollsPanel, {
								streamId: stream.id,
								chatEnabled,
								sport: stream.gameName
							})
						})
					]
				})
			]
		})
	});
}
// src/components/broadcast/RecentEventsStrip.tsx
function classifyCricketBallBadge(rawBall) {
	const b = rawBall.trim();
	const upper = b.toUpperCase();
	if (upper === "6" || upper.startsWith("6+")) return {
		label: b,
		classes: "bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.45)] font-extrabold"
	};
	if (upper === "4" || upper.startsWith("4+")) return {
		label: b,
		classes: "bg-sky-500 text-white border-sky-400 font-extrabold"
	};
	if (upper.includes("W") && !upper.startsWith("WD")) return {
		label: b,
		classes: "bg-red-600 text-white border-red-400 font-extrabold"
	};
	if (upper.startsWith("WD") || upper.startsWith("NB") || upper.startsWith("B") || upper.startsWith("LB")) return {
		label: b,
		classes: "bg-amber-400/95 text-slate-950 border-amber-300 font-bold"
	};
	if (b === "0" || b === "•") return {
		label: "•",
		classes: "bg-slate-800 text-slate-300 border-slate-700"
	};
	return {
		label: b,
		classes: "bg-slate-800 text-white border-slate-600"
	};
}
function classifyEventAccent(evType, action) {
	const txt = `${evType || ""} ${action || ""}`.toUpperCase();
	if (txt.includes("SUPER RAID") || txt.includes("GOAL") || txt.includes("SIX") || txt.includes("ACE")) return "bg-emerald-500/20 text-emerald-300 border-emerald-400/40";
	if (txt.includes("WICKET") || txt.includes("RED CARD") || txt.includes("ALL OUT")) return "bg-red-500/20 text-red-300 border-red-400/40";
	if (txt.includes("YELLOW") || txt.includes("SUPER TACKLE") || txt.includes("DO OR DIE")) return "bg-amber-500/20 text-amber-300 border-amber-400/40";
	return "bg-slate-800/90 text-slate-200 border-slate-700";
}
var RecentEventsStrip = (0, import_react.memo)(function RecentEventsStrip({ stream, score, history }) {
	const sport = score?.sportType || stream.gameName || "Other";
	const cricketInfo = (0, import_react.useMemo)(() => {
		if (sport !== "Cricket" || !score) return null;
		const details = normalizeCricketDetails(score.sportSpecificDetails || {});
		return {
			balls: getCurrentOverBalls(details),
			chase: computeCricketChaseState(details, stream.teamAName || "Team A", stream.teamBName || "Team B")
		};
	}, [
		sport,
		score,
		stream.teamAName,
		stream.teamBName
	]);
	const recentEvents = (0, import_react.useMemo)(() => {
		return history.filter((h) => !h.reverted && h.entryType !== "UNDO" && h.entryType !== "RULES").slice(0, 6);
	}, [history]);
	if (sport === "Cricket" && cricketInfo) {
		if (cricketInfo.balls.length === 0 && recentEvents.length === 0) return null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"data-recent-strip": "true",
			className: "rounded-none sm:rounded-xl bg-slate-900 border-y sm:border border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 overflow-x-auto min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "This Over" })]
				}), cricketInfo.balls.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1.5 font-mono tabular-nums",
					children: cricketInfo.balls.map((raw, idx) => {
						const badge = classifyCricketBallBadge(raw);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `min-w-[28px] h-7 px-2 rounded-full border inline-flex items-center justify-center text-xs ${badge.classes}`,
							children: badge.label
						}, `${raw}-${idx}`);
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] text-slate-400",
					children: "New over starting"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 font-mono tabular-nums text-[11px] text-slate-300 shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["CRR ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
					className: "text-white",
					children: cricketInfo.chase.crr
				})] }), cricketInfo.chase.rrr !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["RRR ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
					className: "text-amber-300",
					children: cricketInfo.chase.rrr
				})] })]
			})]
		});
	}
	if (recentEvents.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-recent-strip": "true",
		className: "rounded-none sm:rounded-xl bg-slate-900 border-y sm:border border-slate-800 px-3.5 py-2.5 flex items-center gap-2 overflow-x-auto text-xs text-white",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Recent" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center gap-1.5",
			children: recentEvents.map((item) => {
				const teamTag = item.teamSide === "A" ? stream.teamAName?.split(" ")[0] || "A" : item.teamSide === "B" ? stream.teamBName?.split(" ")[0] || "B" : "";
				const text = item.eventType ? `${teamTag ? `${teamTag}: ` : ""}${item.eventType.replace(/_/g, " ")}` : item.action;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					title: item.action,
					className: `px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap ${classifyEventAccent(item.eventType, item.action)}`,
					children: [text, item.pointsAwarded ? ` (+${item.pointsAwarded})` : ""]
				}, item._id);
			})
		})]
	});
});
// src/components/broadcast/PostMatchSummaryHero.tsx
function PostMatchSummaryHero({ broadcast, highlights, history, topScorerName, topScorerSummary, onJumpHighlight, onWatchReplay }) {
	const [shareCardOpen, setShareCardOpen] = (0, import_react.useState)(false);
	const isCompletedOrEnded = broadcast.status === "ENDED" || Boolean(broadcast.resultDeclared);
	const keyMilestones = (0, import_react.useMemo)(() => {
		if (!isCompletedOrEnded || highlights.length > 0) return [];
		return history.filter((h) => {
			if (h.reverted) return false;
			const txt = `${h.eventType || ""} ${h.action || ""}`.toUpperCase();
			return txt.includes("6") || txt.includes("SIX") || txt.includes("WICKET") || txt.includes("SUPER RAID") || txt.includes("ALL OUT") || txt.includes("GOAL") || txt.includes("SET WON");
		}).slice(0, 5);
	}, [
		isCompletedOrEnded,
		highlights.length,
		history
	]);
	if (!isCompletedOrEnded) return null;
	const mvpDisplay = broadcast.mvpName || topScorerName;
	const resultHeadline = broadcast.resultBannerText || (broadcast.winnerName ? `${broadcast.winnerName} Won the Match` : "Match Concluded");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Post-Match Summary",
		className: "rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-amber-500/35 p-4 sm:p-5 text-white shadow-xl space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[11px] font-bold uppercase tracking-wider",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Final Match Summary" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-base sm:text-xl font-extrabold text-white",
						children: resultHeadline
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShareCardOpen(true),
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white cursor-pointer transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5 text-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Share Result Card" })]
					}), broadcast.replayPublished && onWatchReplay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onWatchReplay,
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white cursor-pointer transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5 fill-current" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Watch Full Replay" })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
				children: [broadcast.teamA, broadcast.teamB].map((tm, idx) => {
					const isWinner = Boolean(broadcast.winnerName) && tm.name.trim().toLowerCase() === broadcast.winnerName.trim().toLowerCase();
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 ${isWinner ? "bg-emerald-950/40 border-emerald-400/50" : "bg-slate-900/70 border-slate-800"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: tm.name,
								logoUrl: tm.logoUrl,
								size: "sm"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-bold text-white truncate",
									children: [tm.name, isWinner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-1.5 text-[10px] font-extrabold text-emerald-300 uppercase",
										children: "Winner"
									})]
								}), tm.secondaryText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-400 font-mono tabular-nums",
									children: tm.secondaryText
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono tabular-nums text-lg sm:text-xl font-extrabold text-white shrink-0",
							children: tm.primaryText
						})]
					}, tm.id || tm.name || idx);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10",
				children: [mvpDisplay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-amber-300 font-bold uppercase text-[10px] tracking-wider block leading-tight",
						children: "Player of the Match"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-semibold text-white",
						children: [mvpDisplay, topScorerSummary ? ` · ${topScorerSummary}` : ""]
					})] })]
				}), highlights.length > 0 && onJumpHighlight ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Chapters" })]
					}), highlights.slice(0, 6).map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onJumpHighlight(h.videoTimestampSeconds),
						className: "min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#EA580C] border border-white/15 text-[11px] font-semibold text-white transition cursor-pointer",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 text-orange-300" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono",
								children: formatTimestamp(h.videoTimestampSeconds)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate max-w-[110px]",
								children: h.eventType
							})
						]
					}, h.id))]
				}) : keyMilestones.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Key Moments" })]
					}), keyMilestones.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-200 truncate max-w-[180px]",
						children: m.action
					}, m._id))]
				})]
			})
		]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareCardModal, {
		open: shareCardOpen,
		onClose: () => setShareCardOpen(false),
		card: {
			type: "MATCH_RESULT",
			title: broadcast.title,
			sport: broadcast.sport,
			tournamentName: broadcast.tournamentName || void 0,
			resultText: resultHeadline,
			winnerName: broadcast.winnerName || void 0,
			mvpName: mvpDisplay || void 0,
			teamAName: broadcast.teamA.name,
			teamBName: broadcast.teamB.name,
			teamAScore: broadcast.teamA.primaryText,
			teamBScore: broadcast.teamB.primaryText,
			teamASecondary: broadcast.teamA.secondaryText || void 0,
			teamBSecondary: broadcast.teamB.secondaryText || void 0,
			teamALogo: broadcast.teamA.logoUrl || void 0,
			teamBLogo: broadcast.teamB.logoUrl || void 0,
			shareUrl: buildMatchUrl(broadcast.id)
		}
	})] });
}
// src/components/broadcast/LiveMatchesQuickStrip.tsx
function compactScoreLabel(m) {
	const sc = m.score;
	if (!sc) return "LIVE";
	if (sc.sportType === "Cricket" && sc.sportSpecificDetails) {
		const d = sc.sportSpecificDetails;
		const isB = d.battingTeam === "B";
		const runs = isB ? d.teamBRuns ?? sc.teamBScore : d.teamARuns ?? sc.teamAScore;
		const wkts = isB ? d.teamBWickets ?? 0 : d.teamAWickets ?? 0;
		const balls = isB ? d.teamBBalls ?? 0 : d.teamABalls ?? 0;
		return `${runs}/${wkts} (${formatCricketOvers(balls)})`;
	}
	return `${sc.teamAScore}-${sc.teamBScore}`;
}
function LiveMatchesQuickStrip({ currentMatchId, onOpenModal }) {
	const [liveMatches, setLiveMatches] = (0, import_react.useState)([]);
	const loadLive = (0, import_react.useCallback)(async () => {
		try {
			const list = await liveStreamService.listStreams();
			setLiveMatches(list.filter((item) => item.status === "LIVE" && (item.id || item._id) !== currentMatchId));
		} catch {}
	}, [currentMatchId]);
	(0, import_react.useEffect)(() => {
		loadLive();
		const socket = getSocketClient();
		const releaseFeed = retainFeedRoom();
		const onRefresh = () => {
			loadLive();
		};
		const onScoreUpdated = (payload) => {
			const id = payload?.streamId || payload?.liveStreamId;
			if (!id) return;
			setLiveMatches((prev) => prev.map((m) => (m.id || m._id) === id ? {
				...m,
				score: payload.score ?? payload
			} : m));
		};
		socket.on("live:started", onRefresh);
		socket.on("live:ended", onRefresh);
		socket.on("live:deleted", onRefresh);
		socket.on("live:score_updated", onScoreUpdated);
		return () => {
			releaseFeed();
			socket.off("live:started", onRefresh);
			socket.off("live:ended", onRefresh);
			socket.off("live:deleted", onRefresh);
			socket.off("live:score_updated", onScoreUpdated);
		};
	}, [loadLive]);
	if (liveMatches.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-live-quick-strip": "true",
		className: "rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center gap-2 overflow-x-auto text-xs text-white",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-400 shrink-0 pr-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Live Courts" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [liveMatches.slice(0, 6).map((m) => {
				const mid = m.id || m._id || "";
				const title = `${m.teamAName || "A"} vs ${m.teamBName || "B"}`;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: `/live/${mid}`,
					className: "inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-slate-700/80 hover:border-[#EA580C]/70 transition whitespace-nowrap shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-white max-w-[140px] truncate",
							children: title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono tabular-nums text-[11px] font-bold text-orange-300",
							children: compactScoreLabel(m)
						})
					]
				}, mid);
			}), onOpenModal && liveMatches.length > 4 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onOpenModal,
				className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-slate-200 whitespace-nowrap cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"All (",
					liveMatches.length,
					")"
				] })]
			})]
		})]
	});
}
// src/components/broadcast/BroadcastSportStrip.tsx
var BroadcastSportStrip = (0, import_react.memo)(function BroadcastSportStrip({ broadcast, className = "" }) {
	const isCricket = broadcast.sport === "Cricket";
	const recentBalls = isCricket && Array.isArray(broadcast.score?.sportSpecificDetails?.recentBalls) ? broadcast.score.sportSpecificDetails.recentBalls : [];
	const crease = isCricket ? getCricketCreaseSummary(broadcast.score?.sportSpecificDetails || {}, broadcast.teamA.name, broadcast.teamB.name) : null;
	const flash = usePlayerChangeFlash(crease?.batsman1?.name, crease?.batsman2?.name, crease?.bowler?.name);
	const hasCricketCrease = Boolean(crease && (crease.batsman1 || crease.batsman2 || crease.bowler));
	const displayStripItems = hasCricketCrease ? broadcast.subStripItems.filter((item) => item.label !== "Batters" && item.label !== "Bowler") : broadcast.subStripItems;
	if (displayStripItems.length === 0 && !hasCricketCrease && recentBalls.length === 0) return null;
	const accentMap = {
		orange: "text-orange-300",
		emerald: "text-emerald-300",
		blue: "text-sky-300",
		red: "text-red-300",
		slate: "text-white"
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `bg-slate-900 border-y lg:border border-slate-800 rounded-none lg:rounded-xl px-3.5 py-3 text-xs text-slate-300 space-y-2.5 ${className}`,
		children: [
			displayStripItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center gap-x-4 gap-y-1.5",
				children: displayStripItems.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[11px] uppercase tracking-wider text-slate-400 font-semibold",
						children: [item.label, ":"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `font-mono font-bold tabular-nums ${accentMap[item.accent || "slate"] || "text-white"}`,
						children: item.value
					})]
				}, `${item.label}-${idx}`))
			}),
			hasCricketCrease && crease && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-slate-950/70 border border-slate-800/90 px-3 py-2 space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Batting" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono",
							children: "R (B) · 4s/6s · SR"
						})]
					}), crease.batsman1 || crease.batsman2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [crease.batsman1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `truncate font-semibold text-orange-300 ${flash.strikerFlash ? "ml-player-change" : ""}`,
								children: [crease.batsman1.name, crease.batsman1.onStrike ? "*" : ""]
							}, `s-${flash.strikerAnimKey}`), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono tabular-nums text-white shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: crease.batsman1.runs }),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-400",
										children: [
											"(",
											crease.batsman1.balls,
											") · ",
											crease.batsman1.fours,
											"/",
											crease.batsman1.sixes,
											" ·",
											" ",
											crease.batsman1.strikeRate
										]
									})
								]
							})]
						}), crease.batsman2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `truncate font-semibold text-slate-100 ${flash.nonStrikerFlash ? "ml-player-change" : ""}`,
								children: [crease.batsman2.name, crease.batsman2.onStrike ? "*" : ""]
							}, `ns-${flash.nonStrikerAnimKey}`), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono tabular-nums text-white shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: crease.batsman2.runs }),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-400",
										children: [
											"(",
											crease.batsman2.balls,
											") · ",
											crease.batsman2.fours,
											"/",
											crease.batsman2.sixes,
											" ·",
											" ",
											crease.batsman2.strikeRate
										]
									})
								]
							})]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-500",
						children: "Batters not selected yet"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg bg-slate-950/70 border border-slate-800/90 px-3 py-2 space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Bowling" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono",
							children: "O-M-R-W · Econ"
						})]
					}), crease.bowler ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `truncate font-semibold text-sky-300 ${flash.bowlerFlash ? "ml-player-change" : ""}`,
							children: crease.bowler.name
						}, `bw-${flash.bowlerAnimKey}`), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono tabular-nums text-white shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
									crease.bowler.overs,
									"-",
									crease.bowler.maidens,
									"-",
									crease.bowler.runsConceded,
									"-",
									crease.bowler.wickets
								] }),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-slate-400",
									children: ["· ", crease.bowler.economy]
								})
							]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-500",
						children: "Bowler not selected yet"
					})]
				})]
			}),
			recentBalls.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 pt-1.5 border-t border-slate-800 overflow-x-auto",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0",
					children: "Recent Balls:"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1.5 font-mono text-xs tabular-nums",
					children: recentBalls.slice(-10).map((ball, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `min-w-[26px] h-6 px-1.5 rounded flex items-center justify-center font-bold ${ball === "W" ? "bg-red-600 text-white" : ball === "4" || ball === "6" ? "bg-[#EA580C] text-white" : "bg-slate-800 text-slate-200 border border-slate-700"}`,
						children: ball
					}, `${ball}-${i}`))
				})]
			})
		]
	});
});
// src/components/broadcast/BroadcastResultBar.tsx
function BroadcastResultBar({ broadcast }) {
	if (!broadcast.resultDeclared || !broadcast.resultBannerText) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-none sm:rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-orange-300 text-slate-950 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2.5 min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-5 h-5 shrink-0 text-slate-950" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[10px] font-extrabold uppercase tracking-widest opacity-80",
					children: "Official Match Result"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-sm sm:text-base font-extrabold truncate",
					children: broadcast.resultBannerText
				})]
			})]
		}), broadcast.mvpName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 text-xs font-bold shrink-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["MVP: ", broadcast.mvpName] })]
		})]
	});
}
// src/components/broadcast/CommentaryFeedWidget.tsx
var CATEGORY_OPTIONS = [
	{
		id: "COMMENTARY",
		label: "Commentary"
	},
	{
		id: "HIGHLIGHT",
		label: "Highlight"
	},
	{
		id: "UPDATE",
		label: "Match Update"
	}
];
var FILTER_OPTIONS = [
	{
		id: "ALL",
		label: "All"
	},
	{
		id: "HIGHLIGHT",
		label: "Highlights"
	},
	{
		id: "UPDATE",
		label: "Updates"
	},
	{
		id: "COMMENTARY",
		label: "Commentary"
	}
];
function CommentaryFeedWidget({ matchId, history: externalHistory, canBroadcast = false, onCommentaryAdded, onCommentaryDeleted, className = "" }) {
	const [localHistory, setLocalHistory] = (0, import_react.useState)(externalHistory || []);
	const [loading, setLoading] = (0, import_react.useState)(externalHistory === void 0 && Boolean(matchId));
	const [filter, setFilter] = (0, import_react.useState)("ALL");
	const [category, setCategory] = (0, import_react.useState)("COMMENTARY");
	const [text, setText] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [deletingId, setDeletingId] = (0, import_react.useState)(null);
	const [feedbackError, setFeedbackError] = (0, import_react.useState)(null);
	const [freshId, setFreshId] = (0, import_react.useState)("");
	const prevTopIdRef = (0, import_react.useRef)("");
	(0, import_react.useEffect)(() => {
		if (externalHistory !== void 0) {
			setLocalHistory(externalHistory);
			setLoading(false);
		}
	}, [externalHistory]);
	(0, import_react.useEffect)(() => {
		if (!matchId) return;
		let cancelled = false;
		if (externalHistory === void 0) scoreboardService.getScoreHistory(matchId).then((items) => {
			if (!cancelled && Array.isArray(items)) setLocalHistory(items);
		}).catch(() => {}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		const socket = getSocketClient();
		const insertCommentaryItem = (item) => {
			if (!item || !item._id || item.entryType !== "COMMENTARY") return;
			setLocalHistory((prev) => {
				if (prev.some((h) => h._id === item._id)) return prev;
				return [item, ...prev].slice(0, 100);
			});
		};
		const handleCommentaryAdded = (payload) => {
			if (payload?.streamId !== matchId || !payload.commentary) return;
			insertCommentaryItem(payload.commentary);
		};
		const handleCommentaryDeleted = (payload) => {
			if (payload?.streamId !== matchId || !payload.commentaryId) return;
			setLocalHistory((prev) => prev.filter((h) => h._id !== payload.commentaryId));
		};
		const handleTimelineUpdated = (payload) => {
			if (payload?.streamId !== matchId) return;
			if (payload.deletedCommentaryId) {
				setLocalHistory((prev) => prev.filter((h) => h._id !== payload.deletedCommentaryId));
				return;
			}
			if (payload.historyItem?.entryType === "COMMENTARY") insertCommentaryItem(payload.historyItem);
		};
		socket.on("commentary:added", handleCommentaryAdded);
		socket.on("commentary:deleted", handleCommentaryDeleted);
		socket.on("match:timeline:updated", handleTimelineUpdated);
		return () => {
			cancelled = true;
			socket.off("commentary:added", handleCommentaryAdded);
			socket.off("commentary:deleted", handleCommentaryDeleted);
			socket.off("match:timeline:updated", handleTimelineUpdated);
		};
	}, [matchId, externalHistory === void 0]);
	const allCommentary = (0, import_react.useMemo)(() => extractCommentaryFeedEntries(localHistory, "ALL"), [localHistory]);
	const visibleEntries = (0, import_react.useMemo)(() => filter === "ALL" ? allCommentary : allCommentary.filter((entry) => entry.category === filter), [allCommentary, filter]);
	const topId = allCommentary[0]?.id || "";
	(0, import_react.useEffect)(() => {
		if (!topId) {
			prevTopIdRef.current = "";
			return;
		}
		if (prevTopIdRef.current && prevTopIdRef.current !== topId) {
			setFreshId(topId);
			const t = window.setTimeout(() => setFreshId(""), 700);
			prevTopIdRef.current = topId;
			return () => window.clearTimeout(t);
		}
		prevTopIdRef.current = topId;
	}, [topId]);
	async function handleSubmit(e) {
		e.preventDefault();
		const snippet = text.trim();
		if (!snippet || submitting) return;
		try {
			setSubmitting(true);
			setFeedbackError(null);
			const res = await scoreboardService.submitCommentary(matchId, snippet, category);
			if (res?.commentary?._id) {
				setLocalHistory((prev) => {
					if (prev.some((h) => h._id === res.commentary._id)) return prev;
					return [res.commentary, ...prev].slice(0, 100);
				});
				onCommentaryAdded?.(res.commentary);
			}
			setText("");
			if (filter !== "ALL" && filter !== category) setFilter("ALL");
		} catch (err) {
			setFeedbackError(extractApiError(err, "Unable to broadcast commentary update right now."));
		} finally {
			setSubmitting(false);
		}
	}
	async function handleDelete(commentaryId) {
		if (!canBroadcast || deletingId) return;
		try {
			setDeletingId(commentaryId);
			setFeedbackError(null);
			await scoreboardService.deleteCommentary(matchId, commentaryId);
			setLocalHistory((prev) => prev.filter((h) => h._id !== commentaryId));
			onCommentaryDeleted?.(commentaryId);
		} catch (err) {
			setFeedbackError(extractApiError(err, "Unable to delete commentary update."));
		} finally {
			setDeletingId(null);
		}
	}
	const categoryTextTone = (cat) => {
		switch (cat) {
			case "HIGHLIGHT": return "text-amber-400";
			case "UPDATE": return "text-sky-400";
			default: return "text-emerald-400";
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Commentary Feed",
		className: `bg-slate-950 border border-slate-800 rounded-xl p-3.5 sm:p-4 text-white space-y-3 ${className}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquareText, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-white",
						children: "Commentary Feed"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[11px] font-mono tabular-nums text-slate-400",
					children: [
						allCommentary.length,
						" update",
						allCommentary.length === 1 ? "" : "s"
					]
				})]
			}),
			allCommentary.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "tablist",
				"aria-label": "Filter commentary updates",
				className: "flex flex-wrap items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800",
				children: FILTER_OPTIONS.map((opt) => {
					const active = filter === opt.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "tab",
						"aria-selected": active,
						onClick: () => setFilter(opt.id),
						className: `px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${active ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"}`,
						children: opt.label
					}, opt.id);
				})
			}),
			canBroadcast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "border border-slate-800 bg-slate-900/60 rounded-lg p-3 space-y-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center gap-1 bg-slate-950 p-1 rounded-md border border-slate-800",
							children: CATEGORY_OPTIONS.map((opt) => {
								const selected = category === opt.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setCategory(opt.id),
									className: `px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${selected ? "bg-[#EA580C] text-white" : "text-slate-400 hover:text-slate-200"}`,
									children: opt.label
								}, opt.id);
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] font-mono tabular-nums text-slate-400",
							children: [text.length, "/280"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 280,
							value: text,
							onChange: (e) => setText(e.target.value),
							placeholder: "Broadcast a match update, highlight, or live commentary...",
							"aria-label": "Broadcast commentary update",
							className: "flex-1 min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-slate-950 text-white placeholder:text-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: submitting || !text.trim(),
							className: "min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitting ? "Sending..." : "Broadcast" })]
						})]
					}),
					feedbackError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-red-400",
						role: "alert",
						children: feedbackError
					})
				]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5 animate-pulse",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-12 bg-slate-900 rounded-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-12 bg-slate-900 rounded-lg" })]
			}) : visibleEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-400 py-2",
				children: allCommentary.length === 0 ? "Live match commentary, key highlights, and broadcast updates will appear here in real time." : "No entries match the selected filter yet."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "log",
				"aria-live": "polite",
				className: "max-h-[340px] overflow-y-auto divide-y divide-slate-800/80 pr-1",
				children: visibleEntries.map((entry) => {
					const isFresh = entry.id === freshId;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: `py-2.5 first:pt-1 last:pb-1 space-y-1 ${isFresh ? "ml-player-change" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 text-[11px] min-w-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-semibold whitespace-nowrap ${categoryTextTone(entry.category)}`,
										children: entry.categoryLabel
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										className: "text-slate-600",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-400 truncate",
										children: entry.authorName
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 shrink-0 font-mono tabular-nums text-[11px]",
								children: [
									entry.scoreSnapshot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-200 font-semibold",
										children: entry.scoreSnapshot
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500",
										children: entry.formattedTime
									}),
									canBroadcast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => handleDelete(entry.id),
										disabled: deletingId === entry.id,
										"aria-label": "Delete commentary update",
										className: "p-1 text-slate-500 hover:text-red-400 transition-colors disabled:opacity-50",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs sm:text-sm text-slate-100 leading-relaxed break-words",
							children: entry.text
						})]
					}, entry.id);
				})
			})
		]
	});
}
// src/components/scoreboard/ActivePlayersCard.tsx
function ActivePlayersCard({ matchId, stream, score: externalScore, fullWidthMobile = false, className = "" }) {
	const [fetchedScore, setFetchedScore] = (0, import_react.useState)(externalScore ?? null);
	const [loading, setLoading] = (0, import_react.useState)(!externalScore && Boolean(matchId));
	const [expandedStats, setExpandedStats] = (0, import_react.useState)({
		striker: false,
		nonStriker: false,
		bowler: false
	});
	const toggleSlotStats = (slot) => {
		setExpandedStats((prev) => ({
			...prev,
			[slot]: !prev[slot]
		}));
	};
	(0, import_react.useEffect)(() => {
		if (externalScore !== void 0) {
			setFetchedScore(externalScore);
			setLoading(false);
		}
	}, [externalScore]);
	(0, import_react.useEffect)(() => {
		if (!matchId) return;
		let cancelled = false;
		scoreboardService.getScore(matchId).then((liveScore) => {
			if (!cancelled && liveScore) setFetchedScore(liveScore);
		}).catch(() => {}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		const socket = getSocketClient();
		const handleScoreEvent = (payload) => {
			if (payload?.streamId === matchId && payload?.score) setFetchedScore(payload.score);
		};
		socket.on("score:updated", handleScoreEvent);
		socket.on("score:event:created", handleScoreEvent);
		socket.on("score:undo", handleScoreEvent);
		socket.on("score:reset", handleScoreEvent);
		return () => {
			cancelled = true;
			socket.off("score:updated", handleScoreEvent);
			socket.off("score:event:created", handleScoreEvent);
			socket.off("score:undo", handleScoreEvent);
			socket.off("score:reset", handleScoreEvent);
		};
	}, [matchId]);
	const activeScore = externalScore ?? fetchedScore;
	const isCricket = (activeScore?.sportType || stream?.gameName || "") === "Cricket";
	const teamAName = stream?.teamAName || "Team A";
	const teamBName = stream?.teamBName || "Team B";
	const details = normalizeCricketDetails(activeScore?.sportSpecificDetails || {});
	const crease = getCricketCreaseSummary(activeScore?.sportSpecificDetails || {}, teamAName, teamBName);
	const hasAnyActivePlayer = Boolean(crease.batsman1 || crease.batsman2 || crease.bowler);
	const flash = usePlayerChangeFlash(isCricket ? crease.batsman1?.name : void 0, isCricket ? crease.batsman2?.name : void 0, isCricket ? crease.bowler?.name : void 0);
	if (!isCricket) return null;
	const battingTeamName = details.battingTeam === "B" ? teamBName : teamAName;
	const bowlingTeamName = details.battingTeam === "B" ? teamAName : teamBName;
	if (loading && !hasAnyActivePlayer) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Active Players",
		className: `bg-slate-950 border-slate-800 ${fullWidthMobile ? "border-y sm:border rounded-none sm:rounded-xl" : "border rounded-xl"} p-3.5 text-white animate-pulse ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-32 bg-slate-800 rounded mb-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 bg-slate-900 rounded-lg" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 bg-slate-900 rounded-lg" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 bg-slate-900 rounded-lg" })
			]
		})]
	});
	if (!hasAnyActivePlayer) return null;
	const substitutions = Array.isArray(details.substitutions) ? details.substitutions : [];
	const findSubNoteForSlot = (role, playerName) => {
		if (!playerName || substitutions.length === 0) return null;
		const clean = playerName.trim().toLowerCase();
		const match = substitutions.find((s) => s.playerIn.trim().toLowerCase() === clean && (s.role === role || s.role === "SQUAD"));
		if (!match) return null;
		return match.playerOut ? `Subbed in for ${match.playerOut}` : "Substitute";
	};
	const strikerSubNote = findSubNoteForSlot("STRIKER", crease.batsman1?.name);
	const nonStrikerSubNote = findSubNoteForSlot("NON_STRIKER", crease.batsman2?.name);
	const bowlerSubNote = findSubNoteForSlot("BOWLER", crease.bowler?.name);
	const latestSub = substitutions[0] || null;
	const latestSubShownOnCard = Boolean(latestSub && (crease.batsman1 && latestSub.playerIn.trim().toLowerCase() === crease.batsman1.name.trim().toLowerCase() || crease.batsman2 && latestSub.playerIn.trim().toLowerCase() === crease.batsman2.name.trim().toLowerCase() || crease.bowler && latestSub.playerIn.trim().toLowerCase() === crease.bowler.name.trim().toLowerCase()));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Active Players",
		className: `bg-slate-950 border-slate-800 ${fullWidthMobile ? "border-y sm:border rounded-none sm:rounded-xl" : "border rounded-xl"} p-3.5 text-white shadow-sm space-y-2.5 ${className}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-white",
						children: "Active Players"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[11px] text-slate-400 truncate",
						children: [
							battingTeamName,
							" batting · ",
							bowlingTeamName,
							" bowling"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-[10px] font-mono uppercase tracking-wider text-orange-300 font-semibold",
					children: ["Innings ", crease.innings]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg border px-3 py-2.5 transition-colors ${flash.strikerFlash ? "bg-orange-500/20 border-orange-400 ml-player-change" : "bg-orange-500/10 border-orange-500/35"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-orange-300",
									children: "Striker"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 font-normal normal-case",
									children: expandedStats.striker ? "Mini-stats open" : "Click name for stats"
								})]
							}),
							crease.batsman1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => toggleSlotStats("striker"),
								"aria-expanded": expandedStats.striker,
								"aria-controls": "active-player-stats-striker",
								className: "mt-1 w-full min-h-[36px] flex items-center justify-between gap-2 text-left rounded-md px-1 -mx-1 py-1 hover:bg-orange-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `font-display text-sm sm:text-base font-bold text-white truncate ${flash.strikerFlash ? "ml-player-change" : ""}`,
									children: [crease.batsman1.name, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-orange-400 ml-0.5",
										children: "*"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 text-[11px] font-mono text-orange-200 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: expandedStats.striker ? "Hide" : "Stats" }), expandedStats.striker ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5" })]
								})]
							}), expandedStats.striker && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								id: "active-player-stats-striker",
								className: "mt-1.5 pt-2 border-t border-orange-500/25 grid grid-cols-4 gap-2 font-mono tabular-nums text-[11px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "Runs (B)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-orange-200",
										children: [
											crease.batsman1.runs,
											" (",
											crease.batsman1.balls,
											")"
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "4s"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.batsman1.fours
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "6s"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.batsman1.sixes
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "SR"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.batsman1.strikeRate
									})] })
								]
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-xs text-slate-500",
								children: "Not selected"
							}),
							strikerSubNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[10px] font-semibold text-violet-300 truncate",
								children: strikerSubNote
							})
						]
					}, `striker-${flash.strikerAnimKey}`),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg border px-3 py-2.5 transition-colors ${flash.nonStrikerFlash ? "bg-slate-800/90 border-slate-500 ml-player-change" : "bg-slate-900 border-slate-800"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-300",
									children: "Non-Striker"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 font-normal normal-case",
									children: expandedStats.nonStriker ? "Mini-stats open" : "Click name for stats"
								})]
							}),
							crease.batsman2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => toggleSlotStats("nonStriker"),
								"aria-expanded": expandedStats.nonStriker,
								"aria-controls": "active-player-stats-nonstriker",
								className: "mt-1 w-full min-h-[36px] flex items-center justify-between gap-2 text-left rounded-md px-1 -mx-1 py-1 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-display text-sm sm:text-base font-bold text-slate-100 truncate ${flash.nonStrikerFlash ? "ml-player-change" : ""}`,
									children: crease.batsman2.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 text-[11px] font-mono text-slate-300 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: expandedStats.nonStriker ? "Hide" : "Stats" }), expandedStats.nonStriker ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5" })]
								})]
							}), expandedStats.nonStriker && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								id: "active-player-stats-nonstriker",
								className: "mt-1.5 pt-2 border-t border-slate-800 grid grid-cols-4 gap-2 font-mono tabular-nums text-[11px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "Runs (B)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-white",
										children: [
											crease.batsman2.runs,
											" (",
											crease.batsman2.balls,
											")"
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "4s"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.batsman2.fours
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "6s"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.batsman2.sixes
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "SR"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.batsman2.strikeRate
									})] })
								]
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-xs text-slate-500",
								children: "Not selected"
							}),
							nonStrikerSubNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[10px] font-semibold text-violet-300 truncate",
								children: nonStrikerSubNote
							})
						]
					}, `nonstriker-${flash.nonStrikerAnimKey}`),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-lg border px-3 py-2.5 transition-colors ${flash.bowlerFlash ? "bg-sky-500/20 border-sky-400 ml-player-change" : "bg-sky-500/10 border-sky-500/30"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sky-300",
									children: "Bowler"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 font-normal normal-case",
									children: expandedStats.bowler ? "Mini-stats open" : "Click name for stats"
								})]
							}),
							crease.bowler ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => toggleSlotStats("bowler"),
								"aria-expanded": expandedStats.bowler,
								"aria-controls": "active-player-stats-bowler",
								className: "mt-1 w-full min-h-[36px] flex items-center justify-between gap-2 text-left rounded-md px-1 -mx-1 py-1 hover:bg-sky-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-display text-sm sm:text-base font-bold text-white truncate ${flash.bowlerFlash ? "ml-player-change" : ""}`,
									children: crease.bowler.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 text-[11px] font-mono text-sky-200 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: expandedStats.bowler ? "Hide" : "Stats" }), expandedStats.bowler ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5" })]
								})]
							}), expandedStats.bowler && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								id: "active-player-stats-bowler",
								className: "mt-1.5 pt-2 border-t border-sky-500/25 grid grid-cols-4 gap-2 font-mono tabular-nums text-[11px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "O-M"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-sky-200",
										children: [
											crease.bowler.overs,
											"-",
											crease.bowler.maidens
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "R-W"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-white",
										children: [
											crease.bowler.runsConceded,
											"-",
											crease.bowler.wickets
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "Econ"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.bowler.economy
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] text-slate-400",
										children: "Dots"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-white",
										children: crease.bowler.dotBalls ?? 0
									})] })
								]
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-xs text-slate-500",
								children: "Not selected"
							}),
							bowlerSubNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[10px] font-semibold text-violet-300 truncate",
								children: bowlerSubNote
							})
						]
					}, `bowler-${flash.bowlerAnimKey}`)
				]
			}),
			latestSub && !latestSubShownOnCard && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-[11px] text-violet-200",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Latest Substitution (",
					latestSub.team === "B" ? teamBName : teamAName,
					"):",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: latestSub.playerOut || "Player" }),
					" →",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: latestSub.playerIn || "Substitute" }),
					latestSub.reason ? ` (${latestSub.reason})` : ""
				] })
			})
		]
	});
}
// src/utils/matchStatistics.ts
function deriveMatchStatisticsSummary(params) {
	const sport = params.score?.sportType || params.sportType || "Other";
	const teamA = params.teamAName?.trim() || "Team A";
	const teamB = params.teamBName?.trim() || "Team B";
	const score = params.score ?? null;
	const history = Array.isArray(params.history) ? params.history : [];
	if (sport === "Cricket") {
		const d = normalizeCricketDetails(score?.sportSpecificDetails || {});
		const chase = computeCricketChaseState(d, teamA, teamB);
		const isBattingB = d.battingTeam === "B";
		const runsA = Number(d.teamARuns ?? score?.teamAScore ?? 0);
		const runsB = Number(d.teamBRuns ?? score?.teamBScore ?? 0);
		const wktsA = Number(d.teamAWickets ?? 0);
		const wktsB = Number(d.teamBWickets ?? 0);
		const ballsA = Number(d.teamABalls ?? 0);
		const ballsB = Number(d.teamBBalls ?? 0);
		const activeRuns = isBattingB ? runsB : runsA;
		const activeBalls = isBattingB ? ballsB : ballsA;
		const activeWkts = isBattingB ? wktsB : wktsA;
		const activeTeam = isBattingB ? teamB : teamA;
		const currentRunRate = calculateCricketRunRate(activeRuns, activeBalls);
		const runRateA = calculateCricketRunRate(runsA, ballsA);
		const runRateB = calculateCricketRunRate(runsB, ballsB);
		const totalRuns = runsA + runsB;
		const totalWickets = wktsA + wktsB;
		const totalBalls = ballsA + ballsB;
		const exWides = (d.extrasA.wides || 0) + (d.extrasB.wides || 0);
		const exNoBalls = (d.extrasA.noBalls || 0) + (d.extrasB.noBalls || 0);
		const exByes = (d.extrasA.byes || 0) + (d.extrasB.byes || 0);
		const exLegByes = (d.extrasA.legByes || 0) + (d.extrasB.legByes || 0);
		const exPenalty = (d.extrasA.penaltyRuns || 0) + (d.extrasB.penaltyRuns || 0);
		const totalExtrasA = getTotalExtras(d.extrasA);
		const totalExtrasB = getTotalExtras(d.extrasB);
		const totalExtras = totalExtrasA + totalExtrasB;
		let fours = 0;
		let sixes = 0;
		let dotBalls = 0;
		if (d.deliveryHistory.length > 0) for (const del of d.deliveryHistory) {
			if (del.batRuns === 4) fours += 1;
			else if (del.batRuns === 6) sixes += 1;
			if (del.isLegal !== false && del.extraType !== "WIDE" && del.extraType !== "NO_BALL" && (del.totalAdded ?? del.batRuns + del.extraRuns) === 0 && !del.isWicket) dotBalls += 1;
		}
		else for (const h of history) {
			if (h.reverted || h.entryType !== "SCORE_UPDATE") continue;
			const det = h.details || {};
			const ev = String(h.eventType || "").toUpperCase();
			const batRuns = det.type === "RUNS" ? Number(det.runs ?? 0) : Number(det.batRuns ?? h.pointsAwarded ?? 0);
			if (ev === "FOUR" || batRuns === 4) fours += 1;
			else if (ev === "SIX" || batRuns === 6) sixes += 1;
			else if (ev === "LEGAL_DELIVERY" && Number(h.pointsAwarded ?? 0) === 0 && !det.isWicket) dotBalls += 1;
		}
		const boundaryRuns = fours * 4 + sixes * 6;
		const projectedRuns = activeBalls > 0 && d.oversLimit > 0 ? Math.round(activeRuns / activeBalls * (d.oversLimit * 6)) : 0;
		const extrasParts = [];
		if (exWides > 0) extrasParts.push(`Wd ${exWides}`);
		if (exNoBalls > 0) extrasParts.push(`Nb ${exNoBalls}`);
		if (exByes > 0) extrasParts.push(`B ${exByes}`);
		if (exLegByes > 0) extrasParts.push(`Lb ${exLegByes}`);
		if (exPenalty > 0) extrasParts.push(`Pen ${exPenalty}`);
		const items = [
			{
				id: "crr",
				label: "Current Run Rate",
				value: currentRunRate,
				sublabel: chase.isSecondInnings && !chase.isMatchCompleted && chase.rrr ? `Req RR ${chase.rrr}` : `${activeTeam} · ${activeRuns}/${activeWkts}`,
				highlight: true
			},
			{
				id: "extras",
				label: "Total Extras",
				value: String(totalExtras),
				sublabel: extrasParts.length > 0 ? extrasParts.join(" · ") : "Wd 0 · Nb 0 · B 0 · Lb 0"
			},
			{
				id: "wickets",
				label: "Total Wickets",
				value: String(totalWickets),
				sublabel: `${teamA} ${wktsA} · ${teamB} ${wktsB}`
			},
			{
				id: "total-runs",
				label: "Cumulative Runs",
				value: String(totalRuns),
				sublabel: `${formatCricketOvers(totalBalls)} total ov bowled`
			},
			{
				id: "boundaries",
				label: "Boundaries",
				value: `${fours + sixes}`,
				sublabel: `4s: ${fours} · 6s: ${sixes} (${boundaryRuns} runs)`
			},
			{
				id: "dots-or-proj",
				label: chase.isSecondInnings ? "Chase Target" : "Dot Balls",
				value: chase.isSecondInnings ? String(chase.target) : String(dotBalls),
				sublabel: chase.isSecondInnings ? chase.isMatchCompleted ? chase.chaseSummaryText : `Need ${chase.runsRequired} in ${chase.ballsRemaining}b` : projectedRuns > 0 ? `Proj (${d.oversLimit} ov): ${projectedRuns}` : `${d.oversLimit} ov format`
			}
		];
		return {
			sport: "Cricket",
			headerBadge: `Innings ${d.innings} · ${d.oversLimit} Overs`,
			items,
			teamBreakdown: [{
				side: "A",
				teamName: teamA,
				primaryMetric: `${runsA}/${wktsA}`,
				detailText: `${formatCricketOvers(ballsA)} ov · RR ${runRateA} · Ext ${totalExtrasA}`,
				active: d.battingTeam === "A" && !chase.isMatchCompleted && !chase.isInningsBreak
			}, {
				side: "B",
				teamName: teamB,
				primaryMetric: `${runsB}/${wktsB}`,
				detailText: `${formatCricketOvers(ballsB)} ov · RR ${runRateB} · Ext ${totalExtrasB}`,
				active: d.battingTeam === "B" && !chase.isMatchCompleted && !chase.isInningsBreak
			}]
		};
	}
	if (sport === "Kabaddi") {
		const kd = normalizeKabaddiDetails(score?.sportSpecificDetails);
		const ptsA = score?.teamAScore ?? 0;
		const ptsB = score?.teamBScore ?? 0;
		const raidA = kd.teamA.raidPoints || 0;
		const raidB = kd.teamB.raidPoints || 0;
		const tackleA = kd.teamA.tacklePoints || 0;
		const tackleB = kd.teamB.tacklePoints || 0;
		const bonusA = kd.teamA.bonusPoints || 0;
		const bonusB = kd.teamB.bonusPoints || 0;
		const allOutA = kd.teamA.allOutsInflicted ?? Math.floor((kd.teamA.allOutPoints || 0) / 2);
		const allOutB = kd.teamB.allOutsInflicted ?? Math.floor((kd.teamB.allOutPoints || 0) / 2);
		const superRaids = (kd.teamA.superRaids || 0) + (kd.teamB.superRaids || 0);
		const superTackles = (kd.teamA.superTackles || 0) + (kd.teamB.superTackles || 0);
		return {
			sport: "Kabaddi",
			headerBadge: `${kd.half} · Total ${ptsA + ptsB} pts`,
			items: [
				{
					id: "total-pts",
					label: "Total Match Points",
					value: String(ptsA + ptsB),
					sublabel: `${teamA} ${ptsA} · ${teamB} ${ptsB}`,
					highlight: true
				},
				{
					id: "raid-pts",
					label: "Raid Points",
					value: String(raidA + raidB),
					sublabel: `${raidA} - ${raidB}`
				},
				{
					id: "tackle-pts",
					label: "Tackle Points",
					value: String(tackleA + tackleB),
					sublabel: `${tackleA} - ${tackleB}`
				},
				{
					id: "bonus-pts",
					label: "Bonus Points",
					value: String(bonusA + bonusB),
					sublabel: `${bonusA} - ${bonusB}`
				},
				{
					id: "all-outs",
					label: "All-Outs",
					value: String(allOutA + allOutB),
					sublabel: `${allOutA} - ${allOutB}`
				},
				{
					id: "super-plays",
					label: "Super Plays",
					value: String(superRaids + superTackles),
					sublabel: `SR ${superRaids} · ST ${superTackles}`
				}
			],
			teamBreakdown: [{
				side: "A",
				teamName: teamA,
				primaryMetric: `${ptsA} pts`,
				detailText: `Raid ${raidA} · Tackle ${tackleA} · All-Out ${allOutA}`
			}, {
				side: "B",
				teamName: teamB,
				primaryMetric: `${ptsB} pts`,
				detailText: `Raid ${raidB} · Tackle ${tackleB} · All-Out ${allOutB}`
			}]
		};
	}
	if (sport === "Football") {
		const baseFb = createInitialFootballDetails();
		const rawFb = score?.sportSpecificDetails || {};
		const fb = {
			...baseFb,
			...rawFb,
			events: Array.isArray(rawFb.events) ? rawFb.events : []
		};
		const goalsA = score?.teamAScore ?? 0;
		const goalsB = score?.teamBScore ?? 0;
		const totalYellows = (fb.teamAYellowCards || 0) + (fb.teamBYellowCards || 0);
		const totalReds = (fb.teamARedCards || 0) + (fb.teamBRedCards || 0);
		const totalFouls = (fb.teamAFouls || 0) + (fb.teamBFouls || 0);
		const totalSubs = fb.events.filter((e) => e.eventType === "SUBSTITUTION").length;
		return {
			sport: "Football",
			headerBadge: `${fb.half} · ${String(fb.timerMinutes).padStart(2, "0")}:${String(fb.timerSeconds).padStart(2, "0")}`,
			items: [
				{
					id: "goals",
					label: "Total Goals",
					value: String(goalsA + goalsB),
					sublabel: `${teamA} ${goalsA} · ${teamB} ${goalsB}`,
					highlight: true
				},
				{
					id: "cards",
					label: "Cards Issued",
					value: String(totalYellows + totalReds),
					sublabel: `Yellow ${totalYellows} · Red ${totalReds}`
				},
				{
					id: "fouls",
					label: "Total Fouls",
					value: String(totalFouls),
					sublabel: `${fb.teamAFouls || 0} - ${fb.teamBFouls || 0}`
				},
				{
					id: "subs",
					label: "Substitutions",
					value: String(totalSubs),
					sublabel: `${fb.events.length} match events`
				}
			],
			teamBreakdown: [{
				side: "A",
				teamName: teamA,
				primaryMetric: `${goalsA}`,
				detailText: `YC ${fb.teamAYellowCards || 0} · RC ${fb.teamARedCards || 0} · Fouls ${fb.teamAFouls || 0}`
			}, {
				side: "B",
				teamName: teamB,
				primaryMetric: `${goalsB}`,
				detailText: `YC ${fb.teamBYellowCards || 0} · RC ${fb.teamBRedCards || 0} · Fouls ${fb.teamBFouls || 0}`
			}]
		};
	}
	if (sport === "Volleyball") {
		const vb = normalizeVolleyballDetails(score?.sportSpecificDetails);
		const totalSetPointsA = vb.setScores.reduce((sum, s) => {
			return sum + (s.set === vb.currentSet && !s.winner ? Math.max(s.teamA || 0, score?.teamAScore ?? 0) : s.teamA || 0);
		}, 0);
		const totalSetPointsB = vb.setScores.reduce((sum, s) => {
			return sum + (s.set === vb.currentSet && !s.winner ? Math.max(s.teamB || 0, score?.teamBScore ?? 0) : s.teamB || 0);
		}, 0);
		const completedSets = vb.setScores.filter((s) => Boolean(s.winner)).length;
		const targetPoints = vb.currentSet >= vb.bestOfSets ? vb.rules.finalSetPoints : vb.rules.pointsPerSet;
		return {
			sport: "Volleyball",
			headerBadge: `Set ${vb.currentSet} of ${vb.bestOfSets}`,
			items: [
				{
					id: "sets-won",
					label: "Sets Score",
					value: `${vb.teamASetsWon} - ${vb.teamBSetsWon}`,
					sublabel: `${completedSets} sets completed`,
					highlight: true
				},
				{
					id: "rally-pts",
					label: "Cumulative Points",
					value: String(totalSetPointsA + totalSetPointsB),
					sublabel: `${teamA} ${totalSetPointsA} · ${teamB} ${totalSetPointsB}`
				},
				{
					id: "current-set",
					label: `Set ${vb.currentSet} Score`,
					value: `${score?.teamAScore ?? 0} - ${score?.teamBScore ?? 0}`,
					sublabel: `Target ${targetPoints} pts`
				},
				{
					id: "point-diff",
					label: "Point Differential",
					value: totalSetPointsA === totalSetPointsB ? "0" : totalSetPointsA > totalSetPointsB ? `+${totalSetPointsA - totalSetPointsB}` : `+${totalSetPointsB - totalSetPointsA}`,
					sublabel: totalSetPointsA === totalSetPointsB ? "Even overall" : totalSetPointsA > totalSetPointsB ? `${teamA} ahead` : `${teamB} ahead`
				}
			],
			teamBreakdown: [{
				side: "A",
				teamName: teamA,
				primaryMetric: `${vb.teamASetsWon} sets`,
				detailText: `${totalSetPointsA} total points`
			}, {
				side: "B",
				teamName: teamB,
				primaryMetric: `${vb.teamBSetsWon} sets`,
				detailText: `${totalSetPointsB} total points`
			}]
		};
	}
	const ptsA = score?.teamAScore ?? 0;
	const ptsB = score?.teamBScore ?? 0;
	const validEvents = history.filter((h) => !h.reverted && h.entryType === "SCORE_UPDATE");
	const subsCount = validEvents.filter((h) => String(h.eventCategory || h.eventType || "").toUpperCase().includes("SUBSTITUT")).length;
	const diff = Math.abs(ptsA - ptsB);
	return {
		sport,
		headerBadge: score?.matchStatus || "Live",
		items: [
			{
				id: "total-score",
				label: "Cumulative Score",
				value: String(ptsA + ptsB),
				sublabel: `${teamA} ${ptsA} · ${teamB} ${ptsB}`,
				highlight: true
			},
			{
				id: "margin",
				label: "Score Margin",
				value: String(diff),
				sublabel: ptsA === ptsB ? "Tied" : ptsA > ptsB ? `${teamA} leads` : `${teamB} leads`
			},
			{
				id: "events",
				label: "Scoring Events",
				value: String(validEvents.length),
				sublabel: `${subsCount} substitutions`
			}
		],
		teamBreakdown: [{
			side: "A",
			teamName: teamA,
			primaryMetric: `${ptsA}`,
			detailText: `${validEvents.filter((h) => h.teamSide === "A").length} logged plays`
		}, {
			side: "B",
			teamName: teamB,
			primaryMetric: `${ptsB}`,
			detailText: `${validEvents.filter((h) => h.teamSide === "B").length} logged plays`
		}]
	};
}
// src/utils/winProbability.ts
function logistic(z) {
	return 1 / (1 + Math.exp(-z));
}
function clampLivePct(probA) {
	const pctA = Math.min(97, Math.max(3, Math.round(probA * 100)));
	return {
		a: pctA,
		b: 100 - pctA
	};
}
function resolveFavored(a, b, teamAName, teamBName) {
	if (Math.abs(a - b) <= 2) return {
		favoredSide: "EVEN",
		favoredTeamName: "Even"
	};
	return a > b ? {
		favoredSide: "A",
		favoredTeamName: teamAName
	} : {
		favoredSide: "B",
		favoredTeamName: teamBName
	};
}
function computeLiveWinProbability(params) {
	const sport = params.score?.sportType || params.sportType || "Other";
	const teamAName = params.teamAName?.trim() || "Team A";
	const teamBName = params.teamBName?.trim() || "Team B";
	const score = params.score ?? null;
	if (score?.resultStatus && score.resultStatus !== "NOT_DECLARED") {
		if (score.resultStatus === "TIE" || score.resultStatus === "DRAW") return {
			sport,
			teamAName,
			teamBName,
			teamAPercent: 50,
			teamBPercent: 50,
			favoredSide: "EVEN",
			favoredTeamName: "Match Tied / Drawn",
			basisSummary: score.resultDescription || "Official match result declared"
		};
		const winName = (score.winnerTeamName || "").trim().toLowerCase();
		const isBWinner = score.resultType === "TEAM_B_WON" || winName && winName === teamBName.toLowerCase();
		const a = isBWinner ? 0 : 100;
		return {
			sport,
			teamAName,
			teamBName,
			teamAPercent: a,
			teamBPercent: 100 - a,
			favoredSide: isBWinner ? "B" : "A",
			favoredTeamName: isBWinner ? teamBName : teamAName,
			basisSummary: score.resultDescription || `${isBWinner ? teamBName : teamAName} won`
		};
	}
	if (sport === "Cricket") {
		const d = normalizeCricketDetails(score?.sportSpecificDetails || {});
		const chase = computeCricketChaseState(d, teamAName, teamBName);
		const maxWkts = getMaxWickets(d);
		if (chase.isMatchCompleted) {
			if (chase.outcome === "TIED") return {
				sport,
				teamAName,
				teamBName,
				teamAPercent: 50,
				teamBPercent: 50,
				favoredSide: "EVEN",
				favoredTeamName: "Tied",
				basisSummary: chase.chaseSummaryText
			};
			const bWon = chase.winnerSide === "B";
			return {
				sport,
				teamAName,
				teamBName,
				teamAPercent: bWon ? 0 : 100,
				teamBPercent: bWon ? 100 : 0,
				favoredSide: bWon ? "B" : "A",
				favoredTeamName: bWon ? teamBName : teamAName,
				basisSummary: chase.chaseSummaryText
			};
		}
		if (chase.isSecondInnings || chase.isInningsBreak) {
			const chasingIsA = chase.battingTeam === "A";
			const target = Math.max(1, chase.target);
			const runsNeeded = Math.max(0, chase.runsRequired);
			const ballsLeft = Math.max(0, chase.ballsRemaining);
			const wktsLeft = Math.max(0, maxWkts - chase.wicketsLost);
			if (runsNeeded <= 0) return {
				sport,
				teamAName,
				teamBName,
				teamAPercent: chasingIsA ? 100 : 0,
				teamBPercent: chasingIsA ? 0 : 100,
				favoredSide: chasingIsA ? "A" : "B",
				favoredTeamName: chasingIsA ? teamAName : teamBName,
				basisSummary: "Target reached"
			};
			if (ballsLeft <= 0 || wktsLeft <= 0) return {
				sport,
				teamAName,
				teamBName,
				teamAPercent: chasingIsA ? 0 : 100,
				teamBPercent: chasingIsA ? 100 : 0,
				favoredSide: chasingIsA ? "B" : "A",
				favoredTeamName: chasingIsA ? teamBName : teamAName,
				basisSummary: chase.chaseSummaryText
			};
			const parRpo = d.oversLimit <= 20 ? 8 : 5.5;
			const rrrNum = ballsLeft > 0 ? runsNeeded * 6 / ballsLeft : 36;
			const crrNum = chase.ballsBowled > 0 ? chase.runsScored * 6 / chase.ballsBowled : parRpo;
			const wicketsRatio = wktsLeft / Math.max(1, maxWkts);
			const rrrPressure = (parRpo + (target / Math.max(1, d.oversLimit) - parRpo) * .35 - rrrNum) * .34;
			const crrMomentum = chase.ballsBowled >= 6 ? (crrNum - rrrNum) * .14 : 0;
			const wicketsBonus = (wicketsRatio - .55) * 2.2;
			const smallChaseEase = runsNeeded <= 12 && wktsLeft >= 3 && ballsLeft >= 6 ? .9 : 0;
			const chasingProb = logistic(rrrPressure + crrMomentum + wicketsBonus + smallChaseEase);
			const { a, b } = clampLivePct(chasingIsA ? chasingProb : 1 - chasingProb);
			return {
				sport,
				teamAName,
				teamBName,
				teamAPercent: a,
				teamBPercent: b,
				...resolveFavored(a, b, teamAName, teamBName),
				basisSummary: `${chase.isInningsBreak ? "Innings Break" : "2nd Inn Chase"} · Need ${runsNeeded} off ${ballsLeft}b (${wktsLeft} wkts left)`
			};
		}
		const battingIsA = d.battingTeam !== "B";
		const runs = battingIsA ? d.teamARuns : d.teamBRuns;
		const balls = battingIsA ? d.teamABalls : d.teamBBalls;
		const wkts = battingIsA ? d.teamAWickets : d.teamBWickets;
		if (balls === 0 && runs === 0 && wkts === 0) return {
			sport,
			teamAName,
			teamBName,
			teamAPercent: 50,
			teamBPercent: 50,
			favoredSide: "EVEN",
			favoredTeamName: "Even",
			basisSummary: "1st Innings · Match underway (0.0 ov)"
		};
		const parRate = d.oversLimit <= 10 ? 8.5 : d.oversLimit <= 20 ? 7.6 : 5.6;
		const crr = Number(calculateCricketRunRate(runs, balls));
		const progress = Math.min(1, balls / Math.max(6, d.oversLimit * 6));
		const wicketPenalty = wkts * .45;
		const battingProb = logistic(((crr - parRate) * .25 - wicketPenalty * .55) * (.45 + .55 * progress));
		const { a, b } = clampLivePct(battingIsA ? battingProb : 1 - battingProb);
		return {
			sport,
			teamAName,
			teamBName,
			teamAPercent: a,
			teamBPercent: b,
			...resolveFavored(a, b, teamAName, teamBName),
			basisSummary: `1st Inn · CRR ${crr.toFixed(2)} vs ${parRate.toFixed(1)} par · ${wkts} wkt${wkts === 1 ? "" : "s"} lost`
		};
	}
	if (sport === "Kabaddi") {
		const kd = normalizeKabaddiDetails(score?.sportSpecificDetails);
		const diff = (score?.teamAScore ?? 0) - (score?.teamBScore ?? 0);
		const courtDiff = (kd.playersOnCourtA || 7) - (kd.playersOnCourtB || 7);
		const probA = logistic(diff * (kd.clock.halfNumber >= 2 ? .16 : .1) + courtDiff * .12);
		const { a, b } = diff === 0 && courtDiff === 0 ? {
			a: 50,
			b: 50
		} : clampLivePct(probA);
		return {
			sport,
			teamAName,
			teamBName,
			teamAPercent: a,
			teamBPercent: b,
			...resolveFavored(a, b, teamAName, teamBName),
			basisSummary: `${kd.half} · Margin ${Math.abs(diff)} pts · Court ${kd.playersOnCourtA} vs ${kd.playersOnCourtB}`
		};
	}
	if (sport === "Football") {
		const fb = {
			...createInitialFootballDetails(),
			...score?.sportSpecificDetails || {}
		};
		const goalsA = score?.teamAScore ?? 0;
		const goalsB = score?.teamBScore ?? 0;
		const goalDiff = goalsA - goalsB;
		const redDiff = (fb.teamBRedCards || 0) - (fb.teamARedCards || 0);
		const timeFactor = 1 + Math.min(1.2, (fb.timerMinutes || 0) / 75);
		const probA = logistic(goalDiff * 1.15 * timeFactor + redDiff * .55);
		const { a, b } = goalDiff === 0 && redDiff === 0 ? {
			a: 50,
			b: 50
		} : clampLivePct(probA);
		return {
			sport,
			teamAName,
			teamBName,
			teamAPercent: a,
			teamBPercent: b,
			...resolveFavored(a, b, teamAName, teamBName),
			basisSummary: `${fb.half} (${fb.timerMinutes}') · Score ${goalsA} - ${goalsB}`
		};
	}
	if (sport === "Volleyball") {
		const vb = normalizeVolleyballDetails(score?.sportSpecificDetails);
		const setDiff = vb.teamASetsWon - vb.teamBSetsWon;
		const ptsDiff = (score?.teamAScore ?? 0) - (score?.teamBScore ?? 0);
		const probA = logistic(setDiff * 1.35 + ptsDiff * .14);
		const { a, b } = setDiff === 0 && ptsDiff === 0 ? {
			a: 50,
			b: 50
		} : clampLivePct(probA);
		return {
			sport,
			teamAName,
			teamBName,
			teamAPercent: a,
			teamBPercent: b,
			...resolveFavored(a, b, teamAName, teamBName),
			basisSummary: `Sets ${vb.teamASetsWon}-${vb.teamBSetsWon} · Current Set ${score?.teamAScore ?? 0}-${score?.teamBScore ?? 0}`
		};
	}
	const ptsA = score?.teamAScore ?? 0;
	const ptsB = score?.teamBScore ?? 0;
	const diff = ptsA - ptsB;
	const probA = logistic(diff * .15);
	const { a, b } = diff === 0 ? {
		a: 50,
		b: 50
	} : clampLivePct(probA);
	return {
		sport,
		teamAName,
		teamBName,
		teamAPercent: a,
		teamBPercent: b,
		...resolveFavored(a, b, teamAName, teamBName),
		basisSummary: `Score ${ptsA} - ${ptsB}`
	};
}
// src/components/scoreboard/WinProbabilityWidget.tsx
function WinProbabilityWidget({ sportType, teamAName, teamBName, score, className = "" }) {
	const prob = (0, import_react.useMemo)(() => computeLiveWinProbability({
		sportType: score?.sportType || sportType,
		teamAName,
		teamBName,
		score
	}), [
		sportType,
		teamAName,
		teamBName,
		score
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"aria-label": "Win Probability",
		className: `pt-3 border-t border-slate-800/80 space-y-2 ${className}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-[11px] font-bold uppercase tracking-wider text-slate-200",
						children: "Win Probability"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-mono tabular-nums text-slate-400 truncate",
					children: prob.favoredSide === "EVEN" ? "Match evenly poised" : `${prob.favoredTeamName} favored`
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-3 text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `font-semibold truncate ${prob.favoredSide === "A" ? "text-orange-300" : "text-slate-300"}`,
						children: prob.teamAName
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono tabular-nums text-sm font-extrabold text-orange-300 shrink-0",
						children: [prob.teamAPercent, "%"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline gap-2 min-w-0 justify-end",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono tabular-nums text-sm font-extrabold text-sky-300 shrink-0",
						children: [prob.teamBPercent, "%"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `font-semibold truncate text-right ${prob.favoredSide === "B" ? "text-sky-300" : "text-slate-300"}`,
						children: prob.teamBName
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "img",
				"aria-label": `Win probability: ${prob.teamAName} ${prob.teamAPercent}%, ${prob.teamBName} ${prob.teamBPercent}%`,
				className: "h-2.5 w-full rounded-full overflow-hidden bg-slate-900 border border-slate-800 flex",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					style: { width: `${prob.teamAPercent}%` },
					className: "h-full bg-[#EA580C] transition-[width] duration-300 ease-out"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					style: { width: `${prob.teamBPercent}%` },
					className: "h-full bg-sky-500 transition-[width] duration-300 ease-out"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[11px] font-mono tabular-nums text-slate-400 truncate",
				children: prob.basisSummary
			})
		]
	});
}
// src/components/scoreboard/MatchStatisticsWidget.tsx
var MatchStatisticsWidget = (0, import_react.memo)(function MatchStatisticsWidget({ matchId, stream, score: externalScore, history = [], fullWidthMobile = false, className = "" }) {
	const [fetchedScore, setFetchedScore] = (0, import_react.useState)(externalScore ?? null);
	const [loading, setLoading] = (0, import_react.useState)(externalScore === void 0 && Boolean(matchId));
	const [pulseKey, setPulseKey] = (0, import_react.useState)(0);
	const prevSignatureRef = (0, import_react.useRef)("");
	(0, import_react.useEffect)(() => {
		if (externalScore !== void 0) {
			setFetchedScore(externalScore);
			setLoading(false);
		}
	}, [externalScore]);
	(0, import_react.useEffect)(() => {
		if (!matchId) return;
		let cancelled = false;
		if (externalScore === void 0) scoreboardService.getScore(matchId).then((liveScore) => {
			if (!cancelled && liveScore) setFetchedScore(liveScore);
		}).catch(() => {}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		const socket = getSocketClient();
		const handleScoreEvent = (payload) => {
			if (payload?.streamId === matchId && payload?.score) setFetchedScore(payload.score);
		};
		socket.on("score:updated", handleScoreEvent);
		socket.on("score:event:created", handleScoreEvent);
		socket.on("score:undo", handleScoreEvent);
		socket.on("score:reset", handleScoreEvent);
		return () => {
			cancelled = true;
			socket.off("score:updated", handleScoreEvent);
			socket.off("score:event:created", handleScoreEvent);
			socket.off("score:undo", handleScoreEvent);
			socket.off("score:reset", handleScoreEvent);
		};
	}, [matchId, externalScore === void 0]);
	const activeScore = externalScore ?? fetchedScore;
	const summary = (0, import_react.useMemo)(() => deriveMatchStatisticsSummary({
		sportType: activeScore?.sportType || stream?.gameName,
		teamAName: stream?.teamAName,
		teamBName: stream?.teamBName,
		score: activeScore,
		history
	}), [
		activeScore,
		stream?.gameName,
		stream?.teamAName,
		stream?.teamBName,
		history
	]);
	const signature = (0, import_react.useMemo)(() => summary.items.map((item) => `${item.id}:${item.value}`).join("|"), [summary.items]);
	(0, import_react.useEffect)(() => {
		if (!signature) return;
		if (prevSignatureRef.current && prevSignatureRef.current !== signature) setPulseKey((k) => k + 1);
		prevSignatureRef.current = signature;
	}, [signature]);
	if (loading && !activeScore) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Match Statistics",
		className: `bg-slate-950 border-slate-800 ${fullWidthMobile ? "border-y sm:border rounded-none sm:rounded-xl" : "border rounded-xl"} p-3.5 sm:p-4 text-white animate-pulse space-y-3 ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-36 bg-slate-800 rounded" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-2 sm:grid-cols-3 gap-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 bg-slate-900 rounded" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 bg-slate-900 rounded" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 bg-slate-900 rounded" })
			]
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Match Statistics",
		className: `bg-slate-950 border-slate-800 ${fullWidthMobile ? "border-y sm:border rounded-none sm:rounded-xl" : "border rounded-xl"} p-3.5 sm:p-4 text-white shadow-sm space-y-3 ${className}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-white",
						children: "Match Statistics"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] font-mono tabular-nums text-slate-400",
					children: summary.headerBadge
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-slate-800/90 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-800/90 bg-slate-900/60 overflow-hidden ${pulseKey > 0 ? "ml-player-change" : ""}`,
				children: summary.items.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `px-3 py-2.5 flex flex-col justify-between min-w-0 ${idx >= 3 ? "lg:border-t-0 sm:border-t sm:border-slate-800/90" : ""} ${idx % 2 === 1 ? "border-l border-slate-800/90 sm:border-l-0" : ""}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-medium text-slate-400 truncate",
							children: item.label
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `mt-1 font-mono tabular-nums text-lg sm:text-xl font-bold leading-tight ${item.highlight ? "text-orange-300" : "text-white"}`,
							children: item.value
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 font-mono tabular-nums text-[11px] text-slate-400 truncate",
							children: item.sublabel
						})
					]
				}, item.id))
			}, pulseKey),
			summary.teamBreakdown.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800/80",
				children: summary.teamBreakdown.map((team) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg bg-slate-900/40",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `text-xs font-semibold truncate ${team.active ? "text-orange-300" : "text-slate-200"}`,
							children: team.teamName
						}), team.active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[10px] font-mono uppercase tracking-wider text-emerald-400 shrink-0",
							children: "Batting"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right shrink-0 font-mono tabular-nums",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-bold text-white mr-2",
							children: team.primaryMetric
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] text-slate-400",
							children: team.detailText
						})]
					})]
				}, team.side))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WinProbabilityWidget, {
				sportType: activeScore?.sportType || stream?.gameName,
				teamAName: stream?.teamAName,
				teamBName: stream?.teamBName,
				score: activeScore
			})
		]
	});
});
// src/utils/matchTimeline.ts
function formatTimelineEventTime(iso) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "--:--";
	return date.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	});
}
function formatScoreBadge(item) {
	const upd = item.updatedScore;
	if (!upd || typeof upd !== "object") return "";
	if (item.sportType === "Cricket") {
		const details = upd.sportSpecificDetails || {};
		const battingTeam = details.battingTeam === "B" ? "B" : "A";
		return `${battingTeam === "B" ? Number(details.teamBRuns ?? upd.teamBScore ?? 0) : Number(details.teamARuns ?? upd.teamAScore ?? 0)}/${battingTeam === "B" ? Number(details.teamBWickets ?? 0) : Number(details.teamAWickets ?? 0)}`;
	}
	return `${Number(upd.teamAScore ?? 0)} - ${Number(upd.teamBScore ?? 0)}`;
}
function classifyMajorTimelineEvent(item, teamAName = "Team A", teamBName = "Team B") {
	if (!item || item.reverted) return null;
	if (item.entryType === "UNDO" || item.entryType === "CORRECTION" || item.entryType === "COMMENTARY" || item.entryType === "RULES" || item.entryType === "RESULT") return null;
	const evType = String(item.eventType || "").toUpperCase();
	const evCat = String(item.eventCategory || "").toUpperCase();
	const d = item.details || {};
	const dType = String(d.type || "").toUpperCase();
	const dEvType = String(d.eventType || "").toUpperCase();
	const isSubstitution = evType === "SUBSTITUTION" || evType === "SUBSTITUTE_PLAYER" || evCat === "SUBSTITUTION" || dType === "SUBSTITUTION" || dType === "SUBSTITUTE_PLAYER" || dEvType === "SUBSTITUTION";
	const isWicket = evType === "WICKET" || dType === "WICKET" || dEvType === "WICKET" || Boolean(d.isWicket);
	const batRunsFromRuns = dType === "RUNS" ? Number(d.runs ?? NaN) : NaN;
	const batRunsExplicit = dType === "NO_BALL" || dType === "STRUCTURED_DELIVERY" || dType === "WICKET" ? Number(d.batRuns ?? NaN) : NaN;
	const legalPoints = item.sportType === "Cricket" && evType === "LEGAL_DELIVERY" ? Number(item.pointsAwarded ?? NaN) : NaN;
	const isSix = evType === "SIX" || batRunsFromRuns === 6 || batRunsExplicit === 6 || legalPoints === 6;
	if (!isSubstitution && !isWicket && !isSix && !(!isSix && (evType === "FOUR" || batRunsFromRuns === 4 || batRunsExplicit === 4 || legalPoints === 4))) return null;
	const scoreSnapshot = formatScoreBadge(item);
	const formattedTime = formatTimelineEventTime(item.createdAt);
	if (isSubstitution) {
		const playerIn = String(d.playerIn || d.playerName || item.playerName || "").trim();
		const playerOut = String(d.playerOut || d.playerOutName || item.assistPlayerName || "").trim();
		const teamLabel = item.teamSide === "A" ? teamAName : item.teamSide === "B" ? teamBName : "";
		const reason = String(d.reason || "").trim();
		const title = playerOut || playerIn ? `${playerOut || "Player"} → ${playerIn || "Substitute"}` : item.action || "Player Substitution";
		const subtitleParts = [teamLabel, reason].filter(Boolean);
		return {
			id: item._id,
			kind: "SUBSTITUTION",
			badge: "SUB",
			title,
			subtitle: subtitleParts.join(" · ") || item.action || "Substitution",
			scoreSnapshot,
			timestamp: item.createdAt,
			formattedTime
		};
	}
	if (isWicket) {
		const dismissed = String(d.dismissedPlayer || item.playerName || d.striker || "").trim();
		const bowler = String(d.bowler || item.assistPlayerName || "").trim();
		const wType = String(d.wicketType || "").replace(/_/g, " ").trim();
		const title = dismissed ? `${dismissed} out` : item.action || "Wicket";
		const subtitle = [wType, bowler ? `b ${bowler}` : ""].filter(Boolean).join(" · ") || item.action;
		return {
			id: item._id,
			kind: "WICKET",
			badge: "WICKET",
			title,
			subtitle,
			scoreSnapshot,
			timestamp: item.createdAt,
			formattedTime
		};
	}
	const batter = String(d.striker || item.playerName || "").trim();
	const bowler = String(d.bowler || item.assistPlayerName || "").trim();
	const runsVal = isSix ? 6 : 4;
	return {
		id: item._id,
		kind: isSix ? "BOUNDARY_SIX" : "BOUNDARY_FOUR",
		badge: isSix ? "SIX · 6" : "FOUR · 4",
		title: batter ? `${batter} · ${runsVal} runs` : item.action || `Boundary (${runsVal})`,
		subtitle: bowler ? `off ${bowler}` : item.action || `Boundary (${runsVal})`,
		scoreSnapshot,
		timestamp: item.createdAt,
		formattedTime
	};
}
function extractMajorTimelineEvents(history, teamAName = "Team A", teamBName = "Team B", limit = 5) {
	if (!Array.isArray(history) || history.length === 0) return [];
	const sorted = [...history].sort((a, b) => {
		const tA = new Date(a.createdAt || 0).getTime();
		return new Date(b.createdAt || 0).getTime() - tA;
	});
	const events = [];
	for (const item of sorted) {
		const mapped = classifyMajorTimelineEvent(item, teamAName, teamBName);
		if (mapped) {
			events.push(mapped);
			if (events.length >= limit) break;
		}
	}
	return events;
}
// src/components/scoreboard/MatchTimelineWidget.tsx
var MatchTimelineWidget = (0, import_react.memo)(function MatchTimelineWidget({ matchId, history: externalHistory, teamAName = "Team A", teamBName = "Team B", className = "" }) {
	const [localHistory, setLocalHistory] = (0, import_react.useState)(externalHistory || []);
	const [loading, setLoading] = (0, import_react.useState)(externalHistory === void 0 && Boolean(matchId));
	const [pulseTopId, setPulseTopId] = (0, import_react.useState)("");
	const prevTopIdRef = (0, import_react.useRef)("");
	(0, import_react.useEffect)(() => {
		if (externalHistory !== void 0) {
			setLocalHistory(externalHistory);
			setLoading(false);
		}
	}, [externalHistory]);
	(0, import_react.useEffect)(() => {
		if (!matchId) return;
		let cancelled = false;
		if (externalHistory === void 0) scoreboardService.getScoreHistory(matchId).then((items) => {
			if (!cancelled && Array.isArray(items)) setLocalHistory(items);
		}).catch(() => {}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		const socket = getSocketClient();
		const appendHistoryItem = (item) => {
			if (!item || !item._id) return;
			setLocalHistory((prev) => {
				if (prev.some((h) => h._id === item._id)) return prev;
				return [item, ...prev].slice(0, 100);
			});
		};
		const handleTimelineOrScoreEvent = (payload) => {
			if (payload?.streamId !== matchId) return;
			if (payload.correctedEventId) setLocalHistory((prev) => prev.map((h) => h._id === payload.correctedEventId ? {
				...h,
				reverted: true
			} : h));
			if (payload.historyItem) appendHistoryItem(payload.historyItem);
		};
		const handleUndoEvent = (payload) => {
			if (payload?.streamId !== matchId) return;
			setLocalHistory((prev) => {
				let next = prev;
				if (payload.deletedHistoryId) next = next.filter((h) => h._id !== payload.deletedHistoryId);
				else if (payload.revertedHistoryId) next = next.map((h) => h._id === payload.revertedHistoryId ? {
					...h,
					reverted: true
				} : h);
				if (payload.undoHistoryItem?._id && !next.some((h) => h._id === payload.undoHistoryItem._id)) next = [payload.undoHistoryItem, ...next];
				return next.slice(0, 100);
			});
		};
		const handleResetEvent = (payload) => {
			if (payload?.streamId !== matchId) return;
			if (payload.resetHistoryItem) appendHistoryItem(payload.resetHistoryItem);
		};
		socket.on("match:timeline:updated", handleTimelineOrScoreEvent);
		socket.on("score:event:created", handleTimelineOrScoreEvent);
		socket.on("score:updated", handleTimelineOrScoreEvent);
		socket.on("score:undo", handleUndoEvent);
		socket.on("score:reset", handleResetEvent);
		return () => {
			cancelled = true;
			socket.off("match:timeline:updated", handleTimelineOrScoreEvent);
			socket.off("score:event:created", handleTimelineOrScoreEvent);
			socket.off("score:updated", handleTimelineOrScoreEvent);
			socket.off("score:undo", handleUndoEvent);
			socket.off("score:reset", handleResetEvent);
		};
	}, [matchId, externalHistory === void 0]);
	const majorEvents = (0, import_react.useMemo)(() => extractMajorTimelineEvents(localHistory, teamAName, teamBName, 5), [
		localHistory,
		teamAName,
		teamBName
	]);
	const topEventId = majorEvents[0]?.id || "";
	(0, import_react.useEffect)(() => {
		if (!topEventId) {
			prevTopIdRef.current = "";
			return;
		}
		if (prevTopIdRef.current && prevTopIdRef.current !== topEventId) {
			setPulseTopId(topEventId);
			const t = window.setTimeout(() => setPulseTopId(""), 700);
			prevTopIdRef.current = topEventId;
			return () => window.clearTimeout(t);
		}
		prevTopIdRef.current = topEventId;
	}, [topEventId]);
	const styleForKind = (kind) => {
		switch (kind) {
			case "WICKET": return {
				dot: "bg-red-500 border-red-300",
				badge: "bg-red-500/20 text-red-300 border-red-500/40",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5 text-red-400" })
			};
			case "BOUNDARY_SIX": return {
				dot: "bg-[#EA580C] border-orange-300",
				badge: "bg-orange-500/20 text-orange-300 border-orange-500/40",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { className: "w-3.5 h-3.5 text-orange-400" })
			};
			case "BOUNDARY_FOUR": return {
				dot: "bg-emerald-500 border-emerald-300",
				badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-3.5 h-3.5 text-emerald-400" })
			};
			case "SUBSTITUTION": return {
				dot: "bg-violet-500 border-violet-300",
				badge: "bg-violet-500/20 text-violet-300 border-violet-500/40",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-3.5 h-3.5 text-violet-400" })
			};
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Match Timeline",
		className: `bg-slate-950 border border-slate-800 rounded-xl p-3.5 sm:p-4 text-white shadow-sm space-y-3 ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-xs sm:text-sm font-bold uppercase tracking-wider text-white",
					children: "Match Timeline"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[10px] font-mono uppercase tracking-wider text-slate-400",
				children: "Last 5 Major Events"
			})]
		}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2 animate-pulse",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-10 bg-slate-900 rounded-lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-10 bg-slate-900 rounded-lg" })]
		}) : majorEvents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-slate-400 py-1.5",
			children: "No major events recorded yet. Wickets, boundaries (4s/6s), and player substitutions will appear here with timestamps."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
			className: "relative space-y-2 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-slate-800",
			children: majorEvents.map((ev) => {
				const st = styleForKind(ev.kind);
				const isFresh = ev.id === pulseTopId;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: `relative pl-7 pr-2.5 py-2 rounded-lg border border-slate-800/90 bg-slate-900/75 flex items-start justify-between gap-3 ${isFresh ? "ml-player-change border-orange-500/50" : ""}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							className: `absolute left-[7px] top-3.5 w-2.5 h-2.5 rounded-full border ${st.dot}`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold tracking-wider ${st.badge}`,
									children: [st.icon, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ev.badge })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs sm:text-sm font-semibold text-white truncate",
									children: ev.title
								})]
							}), ev.subtitle && ev.subtitle !== ev.title && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-400 truncate",
								children: ev.subtitle
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right shrink-0 space-y-0.5 font-mono tabular-nums",
							children: [ev.scoreSnapshot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold text-slate-200",
								children: ev.scoreSnapshot
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] text-slate-400",
								children: ev.formattedTime
							})]
						})
					]
				}, ev.id);
			})
		})]
	});
});
// src/components/streaming/StartingSoonGraphic.tsx
function formatCountdown(targetIso) {
	if (!targetIso) return null;
	const target = new Date(targetIso).getTime();
	if (Number.isNaN(target)) return null;
	const diff = target - Date.now();
	if (diff <= 0) return "Starting shortly";
	const totalMins = Math.floor(diff / 6e4);
	const days = Math.floor(totalMins / 1440);
	const hours = Math.floor(totalMins % 1440 / 60);
	const mins = totalMins % 60;
	const secs = Math.floor(diff % 6e4 / 1e3);
	if (days > 0) return `${days}d ${hours}h ${mins}m`;
	if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
	return `${mins}m ${secs}s`;
}
function StartingSoonGraphic({ stream, onShowPreview }) {
	const [countdown, setCountdown] = (0, import_react.useState)(() => formatCountdown(stream.matchDate));
	(0, import_react.useEffect)(() => {
		if (!stream.matchDate) {
			setCountdown(null);
			return;
		}
		const id = window.setInterval(() => {
			setCountdown(formatCountdown(stream.matchDate));
		}, 1e3);
		return () => window.clearInterval(id);
	}, [stream.matchDate]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "absolute inset-0 z-20 bg-slate-950/95 text-white flex flex-col items-center justify-center p-4 sm:p-8 text-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-xl w-full space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center gap-2 px-3 py-1 rounded bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold uppercase tracking-widest",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Starting Soon" }),
						stream.gameName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["· ", stream.gameName] })
					]
				}),
				stream.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-1.5 text-xs text-slate-300 font-medium",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stream.tournamentName })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-4 sm:gap-8 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center gap-2 min-w-0 flex-1",
							children: [stream.teamALogo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: stream.teamALogo,
								alt: stream.teamAName || "Team A",
								className: "w-12 h-12 sm:w-16 sm:h-16 rounded-full object-cover bg-slate-800 border border-white/15",
								onError: (e) => {
									e.currentTarget.style.display = "none";
								}
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm sm:text-lg font-bold truncate max-w-full",
								children: stream.teamAName || "Team A"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "shrink-0 px-3 py-1.5 rounded bg-slate-800/90 border border-slate-700 text-xs font-black tracking-widest text-slate-300",
							children: "VS"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center gap-2 min-w-0 flex-1",
							children: [stream.teamBLogo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: stream.teamBLogo,
								alt: stream.teamBName || "Team B",
								className: "w-12 h-12 sm:w-16 sm:h-16 rounded-full object-cover bg-slate-800 border border-white/15",
								onError: (e) => {
									e.currentTarget.style.display = "none";
								}
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm sm:text-lg font-bold truncate max-w-full",
								children: stream.teamBName || "Team B"
							})]
						})
					]
				}),
				countdown && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 border border-slate-700",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono tabular-nums text-sm sm:text-base font-bold text-emerald-300",
						children: countdown
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400",
					children: [stream.matchDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5" }), new Date(stream.matchDate).toLocaleString()]
					}), stream.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5" }), stream.location]
					})]
				}),
				onShowPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pt-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onShowPreview,
						className: "px-3.5 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-medium text-white border border-white/15 transition-colors cursor-pointer",
						children: "Open YouTube Stream Preview"
					})
				})
			]
		})
	});
}
// src/components/streaming/SponsorOverlayBanner.tsx
function SponsorOverlayBanner({ overlays, suppress = false }) {
	const visibleOverlays = (0, import_react.useMemo)(() => overlays.filter((o) => o && o.isVisible !== false && o.sponsor), [overlays]);
	const [index, setIndex] = (0, import_react.useState)(0);
	const [phase, setPhase] = (0, import_react.useState)("visible");
	const [cycle, setCycle] = (0, import_react.useState)(0);
	const active = visibleOverlays.length > 0 ? visibleOverlays[index % visibleOverlays.length] : null;
	const durationMs = Math.max(2, active?.durationSeconds || 12) * 1e3;
	const transition = active?.transition || "fade";
	const transitionMs = transition === "none" ? 0 : Math.max(100, Math.min(3e3, active?.transitionDurationMs || 450));
	const repeatIntervalMs = Math.max(0, (active?.repeatIntervalSeconds ?? 0) * 1e3);
	const repeatContinuously = active?.repeatContinuously !== false;
	(0, import_react.useEffect)(() => {
		setIndex(0);
		setPhase("visible");
		setCycle((c) => c + 1);
	}, [visibleOverlays.length]);
	(0, import_react.useEffect)(() => {
		if (suppress || !active) return;
		if (visibleOverlays.length === 1 && repeatContinuously && repeatIntervalMs === 0 && phase === "visible") return;
		if (phase === "visible") {
			const t = window.setTimeout(() => {
				if (transitionMs > 0) setPhase("exiting");
				else setPhase("hidden");
			}, durationMs);
			return () => window.clearTimeout(t);
		}
		if (phase === "exiting") {
			const t = window.setTimeout(() => {
				setPhase("hidden");
			}, transitionMs);
			return () => window.clearTimeout(t);
		}
		if (phase === "hidden") {
			if (!repeatContinuously && visibleOverlays.length === 1) return;
			const waitMs = visibleOverlays.length > 1 ? Math.max(150, repeatIntervalMs) : repeatIntervalMs;
			const t = window.setTimeout(() => {
				setIndex((prev) => (prev + 1) % visibleOverlays.length);
				setCycle((c) => c + 1);
				setPhase("visible");
			}, waitMs);
			return () => window.clearTimeout(t);
		}
	}, [
		suppress,
		active,
		phase,
		durationMs,
		transitionMs,
		repeatIntervalMs,
		repeatContinuously,
		visibleOverlays.length
	]);
	if (suppress || visibleOverlays.length === 0 || !active || !active.sponsor || phase === "hidden") return null;
	const sponsor = active.sponsor;
	const transitionAnim = getSponsorTransitionAnimation(transition, phase, transitionMs);
	const loopAnim = getSponsorLoopAnimation(active.animation);
	const innerCard = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		style: loopAnim ? { animation: loopAnim } : void 0,
		className: "pointer-events-auto relative overflow-hidden inline-flex items-center gap-2.5 px-3 py-1.5 rounded bg-slate-950/88 border border-white/15 backdrop-blur-md text-white shadow-lg max-w-full",
		children: [
			active.animation === "shimmer" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"aria-hidden": "true",
				style: { animation: "mlSponsorShimmerSweep 2.4s ease-in-out infinite" },
				className: "pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
			}),
			sponsor.logoUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: sponsor.logoUrl,
				alt: sponsor.name,
				className: "w-6 h-6 rounded object-contain bg-white/95 p-0.5 shrink-0",
				onError: (e) => {
					e.currentTarget.style.display = "none";
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 text-left",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-amber-300 font-bold",
					children: [active.mode === "ANNOUNCEMENT" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: sponsor.sponsorshipType || "Official Sponsor"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-semibold truncate",
					children: active.mode === "ANNOUNCEMENT" && active.announcementText ? `${sponsor.name}: ${active.announcementText}` : sponsor.name
				})]
			}),
			sponsor.websiteUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3 text-slate-400 shrink-0" })
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		style: transitionAnim ? { animation: transitionAnim } : void 0,
		children: sponsor.websiteUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
			href: sponsor.websiteUrl,
			target: "_blank",
			rel: "noopener noreferrer",
			className: "inline-block max-w-full",
			children: innerCard
		}) : innerCard
	}, `ov-tr-${active.id}-${cycle}-${phase === "exiting" ? "out" : "in"}`);
}
// src/components/engagement/LiveFanCheerBar.tsx
var EMPTY_COUNTS = {
	FIRE: 0,
	SIX: 0,
	CLAP: 0,
	TROPHY: 0
};
function LiveFanCheerBar({ streamId, sport }) {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const [counts, setCounts] = (0, import_react.useState)(EMPTY_COUNTS);
	const [particles, setParticles] = (0, import_react.useState)([]);
	const [coolingKey, setCoolingKey] = (0, import_react.useState)(null);
	const lastTapAtRef = (0, import_react.useRef)(0);
	const reactionMeta = (0, import_react.useMemo)(() => getSportReactionMeta(sport, isHi), [sport, isHi]);
	const reactionMetaRef = (0, import_react.useRef)(reactionMeta);
	reactionMetaRef.current = reactionMeta;
	(0, import_react.useEffect)(() => {
		if (!streamId) return;
		setCounts(EMPTY_COUNTS);
		setParticles([]);
		const socket = getSocketClient();
		const syncTotals = () => {
			socket.emit("match:get_cheers", { streamId }, (res) => {
				if (res?.ok && res.counts) setCounts(res.counts);
			});
		};
		const spawnBurstParticle = (reaction) => {
			const meta = reactionMetaRef.current.find((r) => r.key === reaction);
			if (!meta) return;
			const pid = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
			const offsetX = Math.round((Math.random() - .5) * 76);
			setParticles((prev) => [...prev.slice(-14), {
				id: pid,
				emoji: meta.emoji,
				offsetX
			}]);
			window.setTimeout(() => {
				setParticles((prev) => prev.filter((p) => p.id !== pid));
			}, 1300);
		};
		const onCheerBurst = (payload) => {
			if (payload?.streamId !== streamId) return;
			if (payload.counts) setCounts(payload.counts);
			if (payload.reaction) spawnBurstParticle(payload.reaction);
		};
		const onCheerTotals = (payload) => {
			if (payload?.streamId === streamId && payload.counts) setCounts(payload.counts);
		};
		socket.on("match:cheer_burst", onCheerBurst);
		socket.on("match:cheer_totals", onCheerTotals);
		syncTotals();
		socket.on("connect", syncTotals);
		return () => {
			socket.off("match:cheer_burst", onCheerBurst);
			socket.off("match:cheer_totals", onCheerTotals);
			socket.off("connect", syncTotals);
		};
	}, [streamId]);
	function handleSendCheer(reaction) {
		const now = Date.now();
		if (now - lastTapAtRef.current < 220) return;
		lastTapAtRef.current = now;
		hapticLight();
		setCoolingKey(reaction);
		window.setTimeout(() => setCoolingKey((cur) => cur === reaction ? null : cur), 200);
		getSocketClient().emit("match:cheer", {
			streamId,
			reaction
		}, (res) => {
			if (res?.ok && res.counts) setCounts(res.counts);
		});
	}
	const totalCheers = counts.FIRE + counts.SIX + counts.CLAP + counts.TROPHY;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-fan-cheer-bar": "true",
		className: "relative rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-white overflow-visible",
		children: [
			particles.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"aria-hidden": "true",
				className: "pointer-events-none absolute -top-2 right-6 h-28 w-28 overflow-visible z-30",
				children: particles.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					style: { left: `calc(50% + ${p.offsetX}px)` },
					className: "absolute bottom-0 text-xl sm:text-2xl ml-cheer-float select-none",
					children: p.emoji
				}, p.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 text-xs text-slate-300",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-2 w-2 rounded-full bg-emerald-400 animate-pulse" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-display font-bold uppercase tracking-wider text-[11px] text-slate-200",
						children: isHi ? "दर्शक उत्साह" : "Crowd Pulse"
					}),
					totalCheers > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono tabular-nums text-[11px] text-slate-400",
						children: [
							"· ",
							totalCheers.toLocaleString(),
							" ",
							isHi ? "चीयर" : "cheers"
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center gap-1.5",
				children: reactionMeta.map((item) => {
					const count = counts[item.key] || 0;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => handleSendCheer(item.key),
						"aria-label": isHi ? `${item.label} रिएक्शन भेजें` : `Send ${item.label} reaction`,
						className: `min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-700/80 text-xs font-semibold text-white transition-all cursor-pointer active:scale-95 ${item.activeClass} ${coolingKey === item.key ? "scale-105 border-orange-400" : ""}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								children: item.emoji
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px]",
								children: item.label
							}),
							count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono tabular-nums text-[11px] text-slate-300",
								children: count
							})
						]
					}, item.key);
				})
			})
		]
	});
}
// src/hooks/useImmersivePlayer.ts
var EXIT_FULLSCREEN_EVENT = "maidanlive:exit-fullscreen";
var UNLOCK_TOUCH_EVENT = "maidanlive:unlock-touch";
function canUseNativeFullscreen(el) {
	if (!el || typeof document === "undefined") return false;
	const doc = document;
	const node = el;
	return (typeof document.fullscreenEnabled === "boolean" ? document.fullscreenEnabled : Boolean(doc.webkitFullscreenEnabled)) && (typeof el.requestFullscreen === "function" || typeof node.webkitRequestFullscreen === "function");
}
async function tryLockLandscapeOrientation() {
	if (typeof window === "undefined") return;
	try {
		if (Capacitor.isNativePlatform()) await MaidanNative.setScreenOrientation({
			orientation: "landscape",
			immersive: true
		}).catch(() => {});
	} catch {}
	if (typeof screen === "undefined") return;
	try {
		const orientation = screen.orientation;
		if (orientation && typeof orientation.lock === "function") await orientation.lock("landscape");
	} catch {}
}
async function tryUnlockOrientation(preferPortrait = false) {
	if (typeof window === "undefined") return;
	try {
		if (Capacitor.isNativePlatform()) {
			await MaidanNative.setScreenOrientation({
				orientation: preferPortrait ? "portrait" : "unspecified",
				immersive: false
			}).catch(() => {});
			if (preferPortrait) window.setTimeout(() => {
				MaidanNative.setScreenOrientation({
					orientation: "unspecified",
					immersive: false
				}).catch(() => {});
			}, 350);
		}
	} catch {}
	if (typeof screen === "undefined") return;
	try {
		const orientation = screen.orientation;
		if (orientation && typeof orientation.unlock === "function") orientation.unlock();
	} catch {}
}
function useImmersivePlayer(options = {}) {
	const { autoHideMs = 5e3, initiallyVisible = true, isPaused = false, onFullscreenFallbackNotice } = options;
	const stageRef = (0, import_react.useRef)(null);
	const autoHideTimerRef = (0, import_react.useRef)(null);
	const lockHintTimerRef = (0, import_react.useRef)(null);
	const autoHidePausedRef = (0, import_react.useRef)(false);
	const enteredFromPortraitRef = (0, import_react.useRef)(false);
	const isPausedRef = (0, import_react.useRef)(isPaused);
	isPausedRef.current = isPaused;
	const wasPausedRef = (0, import_react.useRef)(isPaused);
	const initiallyVisibleRef = (0, import_react.useRef)(initiallyVisible);
	const [controlsVisible, setControlsVisible] = (0, import_react.useState)(initiallyVisible);
	const controlsVisibleRef = (0, import_react.useRef)(controlsVisible);
	controlsVisibleRef.current = controlsVisible;
	const [touchLocked, setTouchLocked] = (0, import_react.useState)(false);
	const [lockedHintVisible, setLockedHintVisible] = (0, import_react.useState)(false);
	const [isNativeFullscreen, setIsNativeFullscreen] = (0, import_react.useState)(false);
	const [isExpandedFallback, setIsExpandedFallback] = (0, import_react.useState)(false);
	const [dimensions, setDimensions] = (0, import_react.useState)(() => ({
		cw: 0,
		ch: 0,
		vw: typeof window !== "undefined" ? window.innerWidth : 1280,
		vh: typeof window !== "undefined" ? window.innerHeight : 720
	}));
	const isFullscreenActive = isNativeFullscreen || isExpandedFallback;
	const clearAutoHideTimer = (0, import_react.useCallback)(() => {
		if (autoHideTimerRef.current !== null) {
			window.clearTimeout(autoHideTimerRef.current);
			autoHideTimerRef.current = null;
		}
	}, []);
	const scheduleAutoHide = (0, import_react.useCallback)(() => {
		clearAutoHideTimer();
		if (autoHidePausedRef.current || isPausedRef.current) return;
		autoHideTimerRef.current = window.setTimeout(() => {
			autoHideTimerRef.current = null;
			controlsVisibleRef.current = false;
			setControlsVisible(false);
		}, autoHideMs);
	}, [autoHideMs, clearAutoHideTimer]);
	const showControlsTemporarily = (0, import_react.useCallback)(() => {
		controlsVisibleRef.current = true;
		setControlsVisible(true);
		scheduleAutoHide();
	}, [scheduleAutoHide]);
	const hideControls = (0, import_react.useCallback)(() => {
		clearAutoHideTimer();
		controlsVisibleRef.current = false;
		setControlsVisible(false);
	}, [clearAutoHideTimer]);
	const toggleControls = (0, import_react.useCallback)(() => {
		if (controlsVisibleRef.current) {
			clearAutoHideTimer();
			controlsVisibleRef.current = false;
			setControlsVisible(false);
		} else {
			controlsVisibleRef.current = true;
			setControlsVisible(true);
			scheduleAutoHide();
		}
	}, [clearAutoHideTimer, scheduleAutoHide]);
	const notifyUserInteraction = (0, import_react.useCallback)(() => {
		if (controlsVisibleRef.current) scheduleAutoHide();
	}, [scheduleAutoHide]);
	const pauseAutoHide = (0, import_react.useCallback)(() => {
		autoHidePausedRef.current = true;
		clearAutoHideTimer();
	}, [clearAutoHideTimer]);
	const resumeAutoHide = (0, import_react.useCallback)(() => {
		autoHidePausedRef.current = false;
		if (controlsVisibleRef.current) scheduleAutoHide();
	}, [scheduleAutoHide]);
	const showLockedHintBriefly = (0, import_react.useCallback)(() => {
		setLockedHintVisible(true);
		if (lockHintTimerRef.current !== null) window.clearTimeout(lockHintTimerRef.current);
		lockHintTimerRef.current = window.setTimeout(() => {
			setLockedHintVisible(false);
		}, 2400);
	}, []);
	const toggleTouchLock = (0, import_react.useCallback)(() => {
		setTouchLocked((prev) => {
			const next = !prev;
			if (next) {
				clearAutoHideTimer();
				controlsVisibleRef.current = false;
				setControlsVisible(false);
				showLockedHintBriefly();
			} else {
				setLockedHintVisible(false);
				controlsVisibleRef.current = true;
				setControlsVisible(true);
				scheduleAutoHide();
			}
			return next;
		});
	}, [
		clearAutoHideTimer,
		scheduleAutoHide,
		showLockedHintBriefly
	]);
	(0, import_react.useEffect)(() => {
		if (initiallyVisibleRef.current) scheduleAutoHide();
		return () => {
			clearAutoHideTimer();
			if (lockHintTimerRef.current !== null) window.clearTimeout(lockHintTimerRef.current);
		};
	}, [clearAutoHideTimer, scheduleAutoHide]);
	(0, import_react.useEffect)(() => {
		if (wasPausedRef.current === isPaused) return;
		wasPausedRef.current = isPaused;
		if (isPaused) {
			clearAutoHideTimer();
			controlsVisibleRef.current = true;
			setControlsVisible(true);
		} else if (controlsVisibleRef.current) scheduleAutoHide();
	}, [
		isPaused,
		clearAutoHideTimer,
		scheduleAutoHide
	]);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const syncViewport = () => {
			const rect = stageRef.current?.getBoundingClientRect();
			setDimensions({
				cw: rect ? Math.round(rect.width) : 0,
				ch: rect ? Math.round(rect.height) : 0,
				vw: window.innerWidth,
				vh: window.innerHeight
			});
		};
		syncViewport();
		let ro = null;
		if (typeof ResizeObserver !== "undefined" && stageRef.current) {
			ro = new ResizeObserver((entries) => {
				const entry = entries[0];
				if (!entry) return;
				const { width, height } = entry.contentRect;
				setDimensions({
					cw: Math.round(width),
					ch: Math.round(height),
					vw: window.innerWidth,
					vh: window.innerHeight
				});
			});
			ro.observe(stageRef.current);
		}
		window.addEventListener("resize", syncViewport);
		window.addEventListener("orientationchange", syncViewport);
		return () => {
			ro?.disconnect();
			window.removeEventListener("resize", syncViewport);
			window.removeEventListener("orientationchange", syncViewport);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (isFullscreenActive) document.documentElement.dataset.broadcastFullscreen = "true";
		else delete document.documentElement.dataset.broadcastFullscreen;
		return () => {
			delete document.documentElement.dataset.broadcastFullscreen;
		};
	}, [isFullscreenActive]);
	(0, import_react.useEffect)(() => {
		return () => {
			tryUnlockOrientation();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (touchLocked) document.documentElement.dataset.playerTouchLocked = "true";
		else delete document.documentElement.dataset.playerTouchLocked;
		return () => {
			delete document.documentElement.dataset.playerTouchLocked;
		};
	}, [touchLocked]);
	(0, import_react.useEffect)(() => {
		const onUnlockTouch = () => {
			setTouchLocked(false);
			setLockedHintVisible(false);
			setControlsVisible(true);
			scheduleAutoHide();
		};
		window.addEventListener(UNLOCK_TOUCH_EVENT, onUnlockTouch);
		return () => window.removeEventListener(UNLOCK_TOUCH_EVENT, onUnlockTouch);
	}, [scheduleAutoHide]);
	(0, import_react.useEffect)(() => {
		const onFullscreenChange = () => {
			const doc = document;
			const fsEl = document.fullscreenElement || doc.webkitFullscreenElement || null;
			const active = Boolean(fsEl && fsEl === stageRef.current);
			setIsNativeFullscreen(active);
			if (!active) tryUnlockOrientation(enteredFromPortraitRef.current);
			showControlsTemporarily();
		};
		document.addEventListener("fullscreenchange", onFullscreenChange);
		document.addEventListener("webkitfullscreenchange", onFullscreenChange);
		return () => {
			document.removeEventListener("fullscreenchange", onFullscreenChange);
			document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
		};
	}, [showControlsTemporarily]);
	const exitFullscreen = (0, import_react.useCallback)(async () => {
		const doc = document;
		if (isNativeFullscreen || doc.fullscreenElement || doc.webkitFullscreenElement) try {
			if (document.exitFullscreen) await document.exitFullscreen();
			else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
		} catch {
			setIsNativeFullscreen(false);
		}
		setIsExpandedFallback(false);
		tryUnlockOrientation(enteredFromPortraitRef.current);
		onFullscreenFallbackNotice?.(null);
		showControlsTemporarily();
	}, [
		isNativeFullscreen,
		onFullscreenFallbackNotice,
		showControlsTemporarily
	]);
	const enterFullscreen = (0, import_react.useCallback)(async () => {
		const el = stageRef.current;
		if (typeof window !== "undefined") enteredFromPortraitRef.current = window.innerHeight > window.innerWidth;
		onFullscreenFallbackNotice?.(null);
		if (Capacitor.isNativePlatform()) {
			setIsExpandedFallback(true);
			await tryLockLandscapeOrientation();
			showControlsTemporarily();
			return;
		}
		if (canUseNativeFullscreen(el) && el) try {
			if (el.requestFullscreen) await el.requestFullscreen();
			else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
			await tryLockLandscapeOrientation();
			showControlsTemporarily();
			return;
		} catch {}
		setIsExpandedFallback(true);
		await tryLockLandscapeOrientation();
		showControlsTemporarily();
	}, [onFullscreenFallbackNotice, showControlsTemporarily]);
	const toggleFullscreen = (0, import_react.useCallback)(async () => {
		if (isFullscreenActive) await exitFullscreen();
		else await enterFullscreen();
	}, [
		isFullscreenActive,
		exitFullscreen,
		enterFullscreen
	]);
	(0, import_react.useEffect)(() => {
		if (!isFullscreenActive) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape" && isExpandedFallback) exitFullscreen();
		};
		const onBackEvent = () => {
			exitFullscreen();
		};
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener(EXIT_FULLSCREEN_EVENT, onBackEvent);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener(EXIT_FULLSCREEN_EVENT, onBackEvent);
		};
	}, [
		isFullscreenActive,
		isExpandedFallback,
		exitFullscreen
	]);
	const isCssLandscapeFallback = isFullscreenActive && dimensions.vw > 0 && dimensions.vh > 0 && dimensions.vh > dimensions.vw;
	const layout = (0, import_react.useMemo)(() => resolveMediaLayoutMode({
		containerWidth: isCssLandscapeFallback ? dimensions.vh : dimensions.cw,
		containerHeight: isCssLandscapeFallback ? dimensions.vw : dimensions.ch,
		viewportWidth: isCssLandscapeFallback ? dimensions.vh : dimensions.vw,
		viewportHeight: isCssLandscapeFallback ? dimensions.vw : dimensions.vh,
		isFullscreen: isFullscreenActive
	}), [
		isCssLandscapeFallback,
		dimensions.cw,
		dimensions.ch,
		dimensions.vw,
		dimensions.vh,
		isFullscreenActive
	]);
	return {
		stageRef,
		controlsVisible,
		touchLocked,
		lockedHintVisible,
		isNativeFullscreen,
		isExpandedFallback,
		isFullscreenActive,
		isCssLandscapeFallback,
		viewportWidth: dimensions.vw,
		viewportHeight: dimensions.vh,
		stageWidth: isCssLandscapeFallback ? dimensions.vh : dimensions.cw,
		stageHeight: isCssLandscapeFallback ? dimensions.vw : dimensions.ch,
		layout,
		showControlsTemporarily,
		hideControls,
		toggleControls,
		notifyUserInteraction,
		pauseAutoHide,
		resumeAutoHide,
		toggleTouchLock,
		showLockedHintBriefly,
		enterFullscreen,
		exitFullscreen,
		toggleFullscreen
	};
}
// src/components/broadcast/QuickMatchSwitcherModal.tsx
function formatScoreLine(stream) {
	const sc = stream.score;
	if (!sc) return "Scoreboard ready";
	if (sc.sportType === "Cricket" && sc.sportSpecificDetails) {
		const d = sc.sportSpecificDetails;
		return `${d.teamARuns ?? sc.teamAScore}/${d.teamAWickets ?? 0} (${formatCricketOvers(d.teamABalls ?? 0)}) vs ${d.teamBRuns ?? sc.teamBScore}/${d.teamBWickets ?? 0} (${formatCricketOvers(d.teamBBalls ?? 0)})`;
	}
	return `${sc.teamAScore} - ${sc.teamBScore}`;
}
function QuickMatchSwitcherModal({ open, currentMatchId, onClose }) {
	const navigate = useNavigate();
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [liveMatches, setLiveMatches] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		let cancelled = false;
		setLoading(true);
		liveStreamService.listStreams().then((list) => {
			if (cancelled) return;
			const active = list.filter((item) => item.status === "LIVE" || item.status === "UPCOMING");
			setLiveMatches(active);
		}).catch(() => {
			if (!cancelled) setLiveMatches([]);
		}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		return () => {
			cancelled = true;
		};
	}, [open]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, onClose]);
	if (!open) return null;
	const liveNow = liveMatches.filter((m) => m.status === "LIVE");
	const upcoming = liveMatches.filter((m) => m.status === "UPCOMING").slice(0, 6);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Switch Live Match",
		onClick: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		className: "fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[82vh] flex flex-col safe-pb",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4 text-red-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-sm sm:text-base font-bold text-slate-900",
						children: "Switch Live Match"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-500",
						children: "Jump directly between active broadcasts"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": "Close match switcher",
					className: "min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex-1 overflow-y-auto p-3 sm:p-4 space-y-4",
				children: loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "py-10 flex flex-col items-center gap-2 text-xs text-slate-500",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-5 h-5 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading active matches..." })]
				}) : liveNow.length === 0 && upcoming.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-8 text-center text-xs text-slate-500",
					children: "No other active broadcasts available right now."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [liveNow.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1",
						children: [
							"Live Now (",
							liveNow.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: liveNow.map((m) => {
							const isCurrent = m.id === currentMatchId;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									onClose();
									if (!isCurrent) navigate(`/live/${m.id}`);
								},
								className: `w-full min-h-[56px] p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${isCurrent ? "bg-orange-50 border-orange-300" : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2.5 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
										name: m.teamAName || "A",
										logoUrl: m.teamALogo,
										size: "sm"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 text-[11px] text-slate-500",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block w-1.5 h-1.5 rounded-full bg-red-600" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold text-[#EA580C]",
														children: m.gameName || "Match"
													}),
													m.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "truncate",
														children: m.tournamentName
													})] })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs sm:text-sm font-bold text-slate-900 truncate",
												children: m.matchTitle || `${m.teamAName || "Team A"} vs ${m.teamBName || "Team B"}`
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono tabular-nums text-[11px] font-semibold text-slate-600 mt-0.5",
												children: formatScoreLine(m)
											})
										]
									})]
								}), isCurrent ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-bold text-[#EA580C] shrink-0",
									children: "Watching"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-slate-400 shrink-0" })]
							}, m.id);
						})
					})]
				}), upcoming.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1",
						children: [
							"Upcoming (",
							upcoming.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1.5",
						children: upcoming.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								onClose();
								navigate(`/live/${m.id}`);
							},
							className: "w-full min-h-[48px] p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-left flex items-center justify-between gap-3 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold text-slate-900 truncate",
									children: m.matchTitle || `${m.teamAName || "Team A"} vs ${m.teamBName || "Team B"}`
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-slate-500 truncate",
									children: [m.gameName || "Sports", m.matchDate ? ` · ${new Date(m.matchDate).toLocaleString()}` : ""]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-slate-400 shrink-0" })]
						}, m.id))
					})]
				})] })
			})]
		})
	});
}
// src/components/broadcast/LiveBroadcastView.tsx
function buildGoogleMapsUrl(venue, fallbackLocation) {
	if (venue && typeof venue.latitude === "number" && typeof venue.longitude === "number") return `https://www.google.com/maps/search/?api=1&query=${venue.latitude},${venue.longitude}`;
	const query = venue ? [
		venue.name,
		venue.address,
		venue.city,
		venue.state
	].filter(Boolean).join(", ") : fallbackLocation?.trim();
	if (!query) return null;
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
function LiveBroadcastView({ stream, score, history, connected, resyncing = false, highlights, sponsorOverlays, prefetchedDetailBundle = false, initialPublicSponsors, initialMatchStats, initialLineupPlayers, initialUpcomingFixtures, wantsReplay = false, startSeconds = null, jumpKey = 0, switchingBanner = false, isAuthenticated, authLoading = false, onJumpHighlight, onOpenReport }) {
	const { t, language } = useLanguage();
	const { isDarkArena } = useCustomerTheme();
	const isHi = language === "hi";
	const location = useLocation();
	const navigate = useNavigate();
	const { customerUser, adminUser, updateCustomerUser } = useAuth();
	const resolvedAuth = isAuthenticated ?? Boolean(customerUser || adminUser);
	const canPlayVideo = resolvedAuth && !stream.playbackLocked;
	const returnPath = `${location.pathname}${location.search}`;
	const [fullscreenNotice, setFullscreenNotice] = (0, import_react.useState)(null);
	const playerControllerRef = (0, import_react.useRef)(null);
	const [playbackState, setPlaybackState] = (0, import_react.useState)({
		playing: false,
		muted: false,
		volume: 100,
		currentTime: 0,
		duration: 0,
		ready: false,
		liveEdgeOffsetSeconds: 0,
		atLiveEdge: true
	});
	const [fullscreenDrawerOpen, setFullscreenDrawerOpen] = (0, import_react.useState)(false);
	const [seekPulseSide, setSeekPulseSide] = (0, import_react.useState)(null);
	const [seekPulseAccumSeconds, setSeekPulseAccumSeconds] = (0, import_react.useState)(10);
	const [centerPulseKind, setCenterPulseKind] = (0, import_react.useState)(null);
	const lastStageTapRef = (0, import_react.useRef)(null);
	const seekBurstTimerRef = (0, import_react.useRef)(null);
	const singleTapTimerRef = (0, import_react.useRef)(null);
	const centerPulseTimerRef = (0, import_react.useRef)(null);
	const isNativeBrightness = (0, import_react.useMemo)(() => Capacitor.isNativePlatform(), []);
	const [stageBrightnessPct, setStageBrightnessPct] = (0, import_react.useState)(100);
	const [stageVolumePct, setStageVolumePct] = (0, import_react.useState)(100);
	const [zoomScale, setZoomScale] = (0, import_react.useState)(1);
	const [gestureHud, setGestureHud] = (0, import_react.useState)(null);
	const [seekPreviewHud, setSeekPreviewHud] = (0, import_react.useState)(null);
	const [stageCheerParticles, setStageCheerParticles] = (0, import_react.useState)([]);
	const gestureHudTimerRef = (0, import_react.useRef)(null);
	const suppressGestureClickRef = (0, import_react.useRef)(false);
	const pinchRef = (0, import_react.useRef)(null);
	const stageDragRef = (0, import_react.useRef)(null);
	const lastTouchInteractionRef = (0, import_react.useRef)(0);
	const { stageRef, controlsVisible, touchLocked, lockedHintVisible, isNativeFullscreen, isExpandedFallback, isFullscreenActive, isCssLandscapeFallback, viewportWidth, viewportHeight, layout, showControlsTemporarily, toggleControls, notifyUserInteraction, pauseAutoHide, resumeAutoHide, toggleTouchLock, showLockedHintBriefly, exitFullscreen, toggleFullscreen } = useImmersivePlayer({
		autoHideMs: 5e3,
		initiallyVisible: true,
		isPaused: Boolean(playbackState.ready && !playbackState.playing && !playbackState.buffering && !playbackState.unstarted),
		onFullscreenFallbackNotice: setFullscreenNotice
	});
	(0, import_react.useEffect)(() => {
		if (!isFullscreenActive) {
			setFullscreenDrawerOpen(false);
			setZoomScale(1);
		}
	}, [isFullscreenActive]);
	(0, import_react.useEffect)(() => {
		if (!isNativeBrightness) return;
		let active = true;
		MaidanNative.getScreenBrightness().then((res) => {
			if (!active) return;
			if (typeof res?.brightness === "number" && res.brightness > 0) setStageBrightnessPct(Math.max(10, Math.min(100, Math.round(res.brightness * 100))));
		}).catch(() => {});
		return () => {
			active = false;
			MaidanNative.resetScreenBrightness().catch(() => {});
		};
	}, [isNativeBrightness]);
	const applyBrightness = (0, import_react.useCallback)((pct) => {
		const clamped = Math.max(isNativeBrightness ? 10 : 35, Math.min(100, Math.round(pct)));
		setStageBrightnessPct(clamped);
		if (isNativeBrightness) MaidanNative.setScreenBrightness({ brightness: clamped / 100 }).catch(() => {});
	}, [isNativeBrightness]);
	(0, import_react.useEffect)(() => {
		if (typeof document === "undefined") return;
		if (fullscreenDrawerOpen && isFullscreenActive) document.documentElement.dataset.fullscreenDrawerOpen = "true";
		else delete document.documentElement.dataset.fullscreenDrawerOpen;
		return () => {
			delete document.documentElement.dataset.fullscreenDrawerOpen;
		};
	}, [fullscreenDrawerOpen, isFullscreenActive]);
	(0, import_react.useEffect)(() => {
		const onCloseDrawer = () => setFullscreenDrawerOpen(false);
		window.addEventListener("maidanlive:close-fullscreen-drawer", onCloseDrawer);
		return () => {
			window.removeEventListener("maidanlive:close-fullscreen-drawer", onCloseDrawer);
			if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
			if (seekBurstTimerRef.current) window.clearTimeout(seekBurstTimerRef.current);
			if (gestureHudTimerRef.current) window.clearTimeout(gestureHudTimerRef.current);
			if (centerPulseTimerRef.current) window.clearTimeout(centerPulseTimerRef.current);
		};
	}, []);
	const kabaddiDetails = (0, import_react.useMemo)(() => {
		if ((score?.sportType || stream.gameName) !== "Kabaddi") return null;
		return normalizeKabaddiDetails(score?.sportSpecificDetails);
	}, [
		score?.sportType,
		score?.sportSpecificDetails,
		stream.gameName
	]);
	const [kabaddiNowMs, setKabaddiNowMs] = (0, import_react.useState)(() => Date.now());
	const kabaddiClockRunning = Boolean(kabaddiDetails && !kabaddiDetails.matchCompleted && (kabaddiDetails.clock.status === "RUNNING" || kabaddiDetails.clock.status === "EXTRA_TIME" || kabaddiDetails.clock.status === "BREAK" || kabaddiDetails.clock.timeoutActive || kabaddiDetails.clock.raidRunning || kabaddiDetails.doOrDie.active));
	(0, import_react.useEffect)(() => {
		if (!kabaddiClockRunning) return;
		setKabaddiNowMs(Date.now());
		const id = window.setInterval(() => setKabaddiNowMs(Date.now()), 500);
		return () => window.clearInterval(id);
	}, [kabaddiClockRunning]);
	const broadcast = (0, import_react.useMemo)(() => normalizeBroadcast(stream, score, kabaddiNowMs), [
		stream,
		score,
		kabaddiNowMs
	]);
	const normalizedOverlayConfig = (0, import_react.useMemo)(() => normalizeOverlayConfig(stream.overlayConfig), [stream.overlayConfig]);
	const [stageSize, setStageSize] = (0, import_react.useState)({
		width: 0,
		height: 0
	});
	(0, import_react.useEffect)(() => {
		const el = stageRef.current;
		if (!el || typeof ResizeObserver === "undefined") return;
		const measure = () => {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) {
				const w = Math.round(rect.width);
				const h = Math.round(rect.height);
				setStageSize((prev) => prev.width === w && prev.height === h ? prev : {
					width: w,
					height: h
				});
			}
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, [
		stageRef,
		isFullscreenActive,
		isCssLandscapeFallback,
		broadcast.id
	]);
	const isPortraitViewport = layout.viewportOrientation === "portrait" && !isFullscreenActive;
	const playerOrientation = (0, import_react.useMemo)(() => {
		if (isFullscreenActive) {
			if (!isCssLandscapeFallback && stageSize.height > stageSize.width) return "portrait";
			return "landscape";
		}
		return isPortraitViewport ? "portrait" : "landscape";
	}, [
		isFullscreenActive,
		isCssLandscapeFallback,
		stageSize.width,
		stageSize.height,
		isPortraitViewport
	]);
	const resolvedPlayerOverlayConfig = (0, import_react.useMemo)(() => resolveEffectiveOverlayConfig(normalizedOverlayConfig, {
		orientation: playerOrientation,
		destination: "viewer"
	}), [normalizedOverlayConfig, playerOrientation]);
	const stageCanvasGeometry = (0, import_react.useMemo)(() => {
		const measuredW = stageSize.width > 0 ? stageSize.width : isFullscreenActive ? Math.max(viewportWidth, 800) : Math.min(viewportWidth, 960);
		const measuredH = stageSize.height > 0 ? stageSize.height : Math.round(measuredW * 9 / 16);
		const scale = measuredH > measuredW ? Math.max(.28, measuredW / 1080) : Math.max(.36, measuredW / 1920);
		return {
			canvasW: Math.max(320, Math.round(measuredW / scale)),
			canvasH: Math.max(200, Math.round(measuredH / scale)),
			scale
		};
	}, [
		stageSize.width,
		stageSize.height,
		isFullscreenActive,
		viewportWidth
	]);
	const timeoutInfo = (0, import_react.useMemo)(() => resolveMatchTimeoutState(stream, score, kabaddiNowMs), [
		stream,
		score,
		kabaddiNowMs
	]);
	const timeoutDecision = (0, import_react.useMemo)(() => resolveTimeoutOverlayDecision(normalizedOverlayConfig, timeoutInfo), [normalizedOverlayConfig, timeoutInfo]);
	const { activeItem: activeEventItem, isExiting: isEventExiting, eventPhase } = useBroadcastEventQueue({
		matchId: broadcast.id,
		overlayConfig: normalizedOverlayConfig
	});
	const kabaddiActiveRaids = (0, import_react.useMemo)(() => kabaddiDetails ? kabaddiDetails.raidTimeline.filter((r) => !r.reverted) : [], [kabaddiDetails]);
	const storageKey = `maidanlive_sb_vis_${broadcast.id || broadcast.youtubeVideoId}`;
	const [scoreboardVisible, setScoreboardVisible] = (0, import_react.useState)(() => {
		try {
			const saved = sessionStorage.getItem(storageKey);
			if (saved === "true") return true;
			if (saved === "false") return false;
		} catch {}
		return broadcast.scoreboardVisibleByDefault;
	});
	const [showUpcomingPreview, setShowUpcomingPreview] = (0, import_react.useState)(false);
	const { lowDataMode, setLowDataMode } = useLowDataMode();
	const [videoDisabled, setVideoDisabled] = (0, import_react.useState)(() => getLowDataModePreference());
	const toggleScoreOnlyMode = (0, import_react.useCallback)((force) => {
		const next = typeof force === "boolean" ? force : !videoDisabled;
		setVideoDisabled(next);
		setLowDataMode(next);
	}, [setLowDataMode, videoDisabled]);
	const handleEnableVideo = (0, import_react.useCallback)(() => {
		toggleScoreOnlyMode(false);
	}, [toggleScoreOnlyMode]);
	const handleControllerReady = (0, import_react.useCallback)((ctrl) => {
		playerControllerRef.current = ctrl;
	}, []);
	const handleShowUpcomingPreview = (0, import_react.useCallback)(() => setShowUpcomingPreview(true), []);
	const handleCloseFullscreenDrawer = (0, import_react.useCallback)(() => setFullscreenDrawerOpen(false), []);
	const handleOpenSwitcher = (0, import_react.useCallback)(() => setSwitcherOpen(true), []);
	const handleCloseSwitcher = (0, import_react.useCallback)(() => setSwitcherOpen(false), []);
	const handleCloseChatShare = (0, import_react.useCallback)(() => setChatShareOpen(false), []);
	const [playerSignal, setPlayerSignal] = (0, import_react.useState)("ok");
	const userPickedTabRef = (0, import_react.useRef)(false);
	const stageSentinelRef = (0, import_react.useRef)(null);
	const [isScrolledPastStage, setIsScrolledPastStage] = (0, import_react.useState)(false);
	const [miniDismissed, setMiniDismissed] = (0, import_react.useState)(false);
	const [desktopChatOpen, setDesktopChatOpen] = (0, import_react.useState)(true);
	const [switcherOpen, setSwitcherOpen] = (0, import_react.useState)(false);
	const [chatShareOpen, setChatShareOpen] = (0, import_react.useState)(false);
	const [statusCardOpen, setStatusCardOpen] = (0, import_react.useState)(false);
	const handleCloseStatusCard = (0, import_react.useCallback)(() => setStatusCardOpen(false), []);
	const [revealedSpoiler, setRevealedSpoiler] = (0, import_react.useState)(false);
	const { spoilerFree } = useSpoilerFreeMode();
	const { isReminded, toggleReminder } = useMatchReminders();
	const [activeTab, setActiveTab] = (0, import_react.useState)(() => broadcast.sport === "Cricket" ? "scorecard" : "commentary");
	(0, import_react.useEffect)(() => {
		userPickedTabRef.current = false;
		setRevealedSpoiler(false);
		setMiniDismissed(false);
		setActiveTab(broadcast.sport === "Cricket" ? "scorecard" : "commentary");
	}, [broadcast.id]);
	(0, import_react.useEffect)(() => {
		if (!userPickedTabRef.current && broadcast.sport === "Cricket" && activeTab === "commentary") setActiveTab("scorecard");
	}, [broadcast.sport, activeTab]);
	(0, import_react.useEffect)(() => {
		const el = stageSentinelRef.current;
		if (!el || typeof IntersectionObserver === "undefined") return;
		const obs = new IntersectionObserver(([entry]) => {
			const scrolledPast = !entry.isIntersecting;
			setIsScrolledPastStage(scrolledPast);
			if (!scrolledPast) setMiniDismissed(false);
		}, { threshold: .15 });
		obs.observe(el);
		return () => obs.disconnect();
	}, [broadcast.id]);
	const [publicSponsors, setPublicSponsors] = (0, import_react.useState)(() => initialPublicSponsors || []);
	const [matchStats, setMatchStats] = (0, import_react.useState)(() => initialMatchStats || []);
	const recentImportantEvent = (0, import_react.useMemo)(() => extractRecentImportantEvent(history, broadcast.sport), [history, broadcast.sport]);
	const [visibleRecentEventKey, setVisibleRecentEventKey] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!recentImportantEvent) {
			setVisibleRecentEventKey(null);
			return;
		}
		setVisibleRecentEventKey(recentImportantEvent.key);
		const id = window.setTimeout(() => setVisibleRecentEventKey(null), 4500);
		return () => window.clearTimeout(id);
	}, [recentImportantEvent]);
	const [lineupPlayers, setLineupPlayers] = (0, import_react.useState)(() => initialLineupPlayers || {
		teamA: [],
		teamB: []
	});
	const mergedRoster = (0, import_react.useMemo)(() => mergeMatchRoster(stream, [...lineupPlayers.teamA, ...lineupPlayers.teamB]), [stream, lineupPlayers]);
	const kabaddiStatRows = (0, import_react.useMemo)(() => {
		if (!kabaddiDetails) return [];
		const byPlayerId = /* @__PURE__ */ new Map();
		for (const st of matchStats) {
			const pId = (typeof st.playerId === "object" && st.playerId ? st.playerId : null)?._id || (typeof st.playerId === "string" ? st.playerId : "");
			if (pId) byPlayerId.set(pId, st);
		}
		const rows = [];
		const seenKeys = /* @__PURE__ */ new Set();
		const appendSide = (courtPlayers, rosterPlayers, teamName) => {
			for (const cp of courtPlayers) {
				const db = byPlayerId.get(cp.playerId);
				const nameKey = `${teamName}:${cp.name.trim().toLowerCase()}`;
				seenKeys.add(nameKey);
				if (cp.playerId) seenKeys.add(`id:${cp.playerId}`);
				rows.push({
					id: cp.playerId || `${teamName}-${cp.name}`,
					playerId: cp.playerId,
					name: cp.name,
					jersey: cp.jerseyNumber,
					position: cp.role || "",
					teamName,
					isMvp: Boolean(db?.isMvp),
					raidPoints: Math.max(cp.stats.raidPoints || 0, db?.raidPoints || 0),
					tacklePoints: Math.max(cp.stats.tacklePoints || 0, db?.tacklePoints || 0),
					bonusPoints: Math.max(cp.stats.bonusPoints || 0, db?.bonusPoints || 0),
					superRaids: cp.stats.superRaids || 0,
					superTackles: cp.stats.superTackles || 0,
					outCount: cp.stats.outCount || 0,
					revivals: cp.stats.revivals || 0
				});
			}
			for (const rp of rosterPlayers) {
				const nameKey = `${teamName}:${rp.name.trim().toLowerCase()}`;
				if (seenKeys.has(nameKey) || rp.dbPlayerId && seenKeys.has(`id:${rp.dbPlayerId}`)) continue;
				seenKeys.add(nameKey);
				const db = rp.dbPlayerId ? byPlayerId.get(rp.dbPlayerId) : void 0;
				rows.push({
					id: rp.id,
					playerId: rp.dbPlayerId || "",
					name: rp.name,
					jersey: rp.jerseyNumber,
					position: rp.position || "",
					teamName,
					isMvp: Boolean(db?.isMvp),
					raidPoints: db?.raidPoints || 0,
					tacklePoints: db?.tacklePoints || 0,
					bonusPoints: db?.bonusPoints || 0,
					superRaids: 0,
					superTackles: 0,
					outCount: 0,
					revivals: 0
				});
			}
		};
		appendSide(kabaddiDetails.courtPlayersA, mergedRoster.teamA, stream.teamAName || "Team A");
		appendSide(kabaddiDetails.courtPlayersB, mergedRoster.teamB, stream.teamBName || "Team B");
		for (const st of matchStats) {
			const pObj = typeof st.playerId === "object" && st.playerId ? st.playerId : null;
			const tObj = typeof st.teamId === "object" && st.teamId ? st.teamId : null;
			const pId = pObj?._id || (typeof st.playerId === "string" ? st.playerId : "");
			if (pId && seenKeys.has(`id:${pId}`)) continue;
			const tName = tObj?.shortName || tObj?.name || "—";
			const pName = pObj?.name || "Player";
			if (seenKeys.has(`${tName}:${pName.toLowerCase()}`)) continue;
			rows.push({
				id: st.id || pId || `stat_${rows.length}`,
				playerId: pId,
				name: pName,
				teamName: tName,
				isMvp: Boolean(st.isMvp),
				raidPoints: st.raidPoints || 0,
				tacklePoints: st.tacklePoints || 0,
				bonusPoints: st.bonusPoints || 0,
				superRaids: 0,
				superTackles: 0,
				outCount: 0,
				revivals: 0
			});
		}
		return rows.sort((a, b) => b.raidPoints + b.tacklePoints + b.bonusPoints - (a.raidPoints + a.tacklePoints + a.bonusPoints));
	}, [
		kabaddiDetails,
		matchStats,
		mergedRoster,
		stream.teamAName,
		stream.teamBName
	]);
	const cricketPlayerStatRows = (0, import_react.useMemo)(() => {
		if (broadcast.sport !== "Cricket") return [];
		const d = normalizeCricketDetails(score?.sportSpecificDetails || {});
		const teamAName = stream.teamAName || "Team A";
		const teamBName = stream.teamBName || "Team B";
		const card1 = deriveCricketInningsScorecard(d, 1, teamAName, teamBName);
		const card2 = deriveCricketInningsScorecard(d, 2, teamAName, teamBName);
		const rowMap = /* @__PURE__ */ new Map();
		const ensureRow = (name, teamName, opts) => {
			const k = `${teamName.toLowerCase()}::${name.trim().toLowerCase()}`;
			let row = rowMap.get(k);
			if (!row) {
				row = {
					key: k,
					playerId: opts?.playerId || "",
					name: name.trim(),
					jersey: opts?.jersey ?? null,
					position: opts?.position || "",
					teamName,
					runs: 0,
					balls: 0,
					fours: 0,
					sixes: 0,
					strikeRate: "0.0",
					onStrike: false,
					overs: "—",
					wickets: 0,
					runsConceded: 0,
					economy: "—",
					isMvp: false,
					statusNote: "Squad"
				};
				rowMap.set(k, row);
			} else {
				if (!row.playerId && opts?.playerId) row.playerId = opts.playerId;
				if (row.jersey == null && opts?.jersey != null) row.jersey = opts.jersey;
				if (!row.position && opts?.position) row.position = opts.position;
			}
			return row;
		};
		for (const p of mergedRoster.teamA) ensureRow(p.name, teamAName, {
			playerId: p.dbPlayerId || "",
			jersey: p.jerseyNumber ?? null,
			position: p.position || ""
		});
		for (const p of mergedRoster.teamB) ensureRow(p.name, teamBName, {
			playerId: p.dbPlayerId || "",
			jersey: p.jerseyNumber ?? null,
			position: p.position || ""
		});
		for (const card of [card1, card2]) {
			for (const b of card.batting) {
				const row = ensureRow(b.name, card.battingTeamName);
				row.runs += b.runs;
				row.balls += b.balls;
				row.fours += b.fours;
				row.sixes += b.sixes;
				row.strikeRate = row.balls > 0 ? (row.runs / row.balls * 100).toFixed(1) : "0.0";
				row.onStrike = row.onStrike || b.onStrike;
				row.statusNote = b.isOut ? b.dismissalText : b.onStrike ? "Batting *" : "Not out";
			}
			for (const bw of card.bowling) {
				const row = ensureRow(bw.name, card.bowlingTeamName);
				row.overs = bw.overs;
				row.wickets += bw.wickets;
				row.runsConceded += bw.runsConceded;
				row.economy = bw.economy;
				if (row.statusNote === "Squad") row.statusNote = "Bowled";
			}
		}
		for (const st of matchStats) {
			const pObj = typeof st.playerId === "object" && st.playerId ? st.playerId : null;
			const tObj = typeof st.teamId === "object" && st.teamId ? st.teamId : null;
			const pId = pObj?._id || (typeof st.playerId === "string" ? st.playerId : "");
			const tName = tObj?.name || tObj?.shortName || teamAName;
			const pName = pObj?.name || "";
			if (!pName) continue;
			const row = ensureRow(pName, tName, { playerId: pId });
			if (st.isMvp) row.isMvp = true;
			if ((st.runs || 0) > row.runs) row.runs = st.runs;
			if ((st.ballsFaced || 0) > row.balls) row.balls = st.ballsFaced;
			if ((st.fours || 0) > row.fours) row.fours = st.fours;
			if ((st.sixes || 0) > row.sixes) row.sixes = st.sixes;
			if ((st.wickets || 0) > row.wickets) row.wickets = st.wickets;
			if (row.balls > 0) row.strikeRate = (row.runs / row.balls * 100).toFixed(1);
		}
		return Array.from(rowMap.values()).sort((a, b) => {
			const aAct = a.runs + a.balls + a.wickets * 20 + (a.overs !== "—" ? 5 : 0);
			return b.runs + b.balls + b.wickets * 20 + (b.overs !== "—" ? 5 : 0) - aAct;
		});
	}, [
		broadcast.sport,
		score?.sportSpecificDetails,
		mergedRoster,
		matchStats,
		stream.teamAName,
		stream.teamBName
	]);
	const generalSportStatRows = (0, import_react.useMemo)(() => {
		if (broadcast.sport === "Cricket" || broadcast.sport === "Kabaddi") return [];
		const teamAName = stream.teamAName || "Team A";
		const teamBName = stream.teamBName || "Team B";
		const rowMap = /* @__PURE__ */ new Map();
		const ensure = (name, teamName, opts) => {
			const key = `${teamName.toLowerCase()}::${name.trim().toLowerCase()}`;
			let row = rowMap.get(key);
			if (!row) {
				row = {
					id: opts?.playerId || key,
					playerId: opts?.playerId || "",
					name: name.trim(),
					jersey: opts?.jersey ?? null,
					position: opts?.position || "",
					teamName,
					goals: 0,
					assists: 0,
					yellowCards: 0,
					redCards: 0,
					attackPoints: 0,
					blockPoints: 0,
					serveAces: 0,
					pointsScored: 0,
					isMvp: false
				};
				rowMap.set(key, row);
			} else {
				if (!row.playerId && opts?.playerId) row.playerId = opts.playerId;
				if (row.jersey == null && opts?.jersey != null) row.jersey = opts.jersey;
				if (!row.position && opts?.position) row.position = opts.position;
			}
			return row;
		};
		for (const p of mergedRoster.teamA) ensure(p.name, teamAName, {
			playerId: p.dbPlayerId || "",
			jersey: p.jerseyNumber ?? null,
			position: p.position || ""
		});
		for (const p of mergedRoster.teamB) ensure(p.name, teamBName, {
			playerId: p.dbPlayerId || "",
			jersey: p.jerseyNumber ?? null,
			position: p.position || ""
		});
		for (const h of history) {
			if (h.reverted || h.entryType === "UNDO") continue;
			const tName = h.teamSide === "B" ? teamBName : teamAName;
			if (h.playerName) {
				const r = ensure(h.playerName, tName);
				const ev = String(h.eventType || "").toUpperCase();
				if (ev === "GOAL" || ev === "PENALTY_GOAL") r.goals += 1;
				if (ev === "YELLOW_CARD") r.yellowCards += 1;
				if (ev === "RED_CARD") r.redCards += 1;
				if (ev.includes("ATTACK") || ev.includes("SPIKE")) r.attackPoints += 1;
				if (ev.includes("BLOCK")) r.blockPoints += 1;
				if (ev.includes("ACE") || ev.includes("SERVE")) r.serveAces += 1;
				r.pointsScored += Math.max(0, Number(h.pointsAwarded || 0));
			}
			if (h.assistPlayerName) {
				const aRow = ensure(h.assistPlayerName, tName);
				aRow.assists += 1;
			}
		}
		for (const st of matchStats) {
			const pObj = typeof st.playerId === "object" && st.playerId ? st.playerId : null;
			const tObj = typeof st.teamId === "object" && st.teamId ? st.teamId : null;
			const pId = pObj?._id || (typeof st.playerId === "string" ? st.playerId : "");
			const pName = pObj?.name || "";
			if (!pName) continue;
			const r = ensure(pName, tObj?.name || tObj?.shortName || teamAName, { playerId: pId });
			r.isMvp = Boolean(st.isMvp);
			r.goals = Math.max(r.goals, st.goals || 0);
			r.assists = Math.max(r.assists, st.assists || 0);
			r.yellowCards = Math.max(r.yellowCards, st.yellowCards || 0);
			r.redCards = Math.max(r.redCards, st.redCards || 0);
			r.attackPoints = Math.max(r.attackPoints, st.attackPoints || 0);
			r.blockPoints = Math.max(r.blockPoints, st.blockPoints || 0);
			r.serveAces = Math.max(r.serveAces, st.serveAces || 0);
		}
		return Array.from(rowMap.values()).sort((a, b) => b.goals * 10 + b.assists * 5 + b.pointsScored + b.attackPoints + b.blockPoints + b.serveAces - (a.goals * 10 + a.assists * 5 + a.pointsScored + a.attackPoints + a.blockPoints + a.serveAces));
	}, [
		broadcast.sport,
		history,
		matchStats,
		mergedRoster,
		stream.teamAName,
		stream.teamBName
	]);
	const [upcomingFixtures, setUpcomingFixtures] = (0, import_react.useState)(() => initialUpcomingFixtures || []);
	const [followBusyId, setFollowBusyId] = (0, import_react.useState)(null);
	const [followFeedback, setFollowFeedback] = (0, import_react.useState)(null);
	const activeVideoId = wantsReplay && broadcast.replayPublished && broadcast.replayVideoId ? broadcast.replayVideoId : broadcast.youtubeVideoId;
	const { floatingStream, dismissedStreamId, openFloatingPlayer, updateFloatingPlayer } = useFloatingCustomerPlayer();
	const floatingPayload = (0, import_react.useMemo)(() => {
		const provider = wantsReplay && broadcast.replayPublished ? "youtube" : broadcast.activeProvider;
		const validFeed = provider === "mediamtx" ? Boolean(broadcast.mediamtxPlaybackUrl || broadcast.mediamtxWebrtcUrl) : /^[a-zA-Z0-9_-]{11}$/.test((activeVideoId || "").trim());
		if (!broadcast.id || !validFeed) return null;
		const scoreSummary = `${broadcast.teamA.shortName || broadcast.teamA.name} ${broadcast.teamA.primaryText} vs ${broadcast.teamB.shortName || broadcast.teamB.name} ${broadcast.teamB.primaryText}`;
		return {
			id: broadcast.id,
			title: broadcast.title,
			sport: broadcast.sport,
			status: broadcast.status,
			provider,
			youtubeVideoId: activeVideoId,
			mediamtxPlaybackUrl: broadcast.mediamtxPlaybackUrl,
			mediamtxWebrtcUrl: broadcast.mediamtxWebrtcUrl,
			scoreSummary
		};
	}, [
		broadcast.id,
		broadcast.title,
		broadcast.sport,
		broadcast.status,
		broadcast.activeProvider,
		broadcast.mediamtxPlaybackUrl,
		broadcast.mediamtxWebrtcUrl,
		broadcast.teamA.shortName,
		broadcast.teamA.name,
		broadcast.teamA.primaryText,
		broadcast.teamB.shortName,
		broadcast.teamB.name,
		broadcast.teamB.primaryText,
		activeVideoId,
		wantsReplay,
		broadcast.replayPublished
	]);
	const floatingSyncRef = (0, import_react.useRef)({
		payload: null,
		canFloat: false,
		dismissedId: null,
		activeFloatingId: null,
		updateFn: updateFloatingPlayer
	});
	floatingSyncRef.current = {
		payload: floatingPayload,
		canFloat: Boolean(canPlayVideo && !videoDisabled && floatingPayload && (broadcast.status === "LIVE" || playbackState.playing || floatingStream?.id === broadcast.id)),
		dismissedId: dismissedStreamId,
		activeFloatingId: floatingStream?.id || null,
		updateFn: updateFloatingPlayer
	};
	(0, import_react.useEffect)(() => {
		if (floatingStream?.id === broadcast.id && floatingPayload && canPlayVideo && !videoDisabled) updateFloatingPlayer(floatingPayload);
	}, [
		floatingStream?.id,
		broadcast.id,
		floatingPayload,
		canPlayVideo,
		videoDisabled,
		updateFloatingPlayer
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			const st = floatingSyncRef.current;
			if (st.canFloat && st.payload && st.dismissedId !== st.payload.id) st.updateFn(st.payload);
		};
	}, [broadcast.id]);
	(0, import_react.useEffect)(() => {
		if (typeof playbackState.volume === "number") setStageVolumePct(playbackState.muted ? 0 : playbackState.volume);
	}, [playbackState.volume, playbackState.muted]);
	const stageReactionMeta = (0, import_react.useMemo)(() => getSportReactionMeta(broadcast.sport, isHi), [broadcast.sport, isHi]);
	const stageReactionMetaRef = (0, import_react.useRef)(stageReactionMeta);
	stageReactionMetaRef.current = stageReactionMeta;
	(0, import_react.useEffect)(() => {
		if (!broadcast.id || broadcast.status !== "LIVE") {
			setStageCheerParticles([]);
			return;
		}
		const socket = getSocketClient();
		const onStageCheerBurst = (payload) => {
			if (payload?.streamId !== broadcast.id || !payload.reaction) return;
			const meta = stageReactionMetaRef.current.find((r) => r.key === payload.reaction);
			if (!meta) return;
			const pid = `st_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
			const offsetX = Math.round((Math.random() - .5) * 44);
			setStageCheerParticles((prev) => [...prev.slice(-17), {
				id: pid,
				emoji: meta.emoji,
				offsetX
			}]);
			window.setTimeout(() => {
				setStageCheerParticles((prev) => prev.filter((p) => p.id !== pid));
			}, 1300);
		};
		socket.on("match:cheer_burst", onStageCheerBurst);
		return () => {
			socket.off("match:cheer_burst", onStageCheerBurst);
		};
	}, [broadcast.id, broadcast.status]);
	(0, import_react.useEffect)(() => {
		try {
			const saved = sessionStorage.getItem(storageKey);
			if (saved === "true") setScoreboardVisible(true);
			else if (saved === "false") setScoreboardVisible(false);
			else setScoreboardVisible(broadcast.scoreboardVisibleByDefault);
		} catch {
			setScoreboardVisible(broadcast.scoreboardVisibleByDefault);
		}
	}, [storageKey, broadcast.scoreboardVisibleByDefault]);
	(0, import_react.useEffect)(() => {
		if (initialPublicSponsors) setPublicSponsors(initialPublicSponsors);
	}, [initialPublicSponsors]);
	(0, import_react.useEffect)(() => {
		if (initialMatchStats) setMatchStats(initialMatchStats);
	}, [initialMatchStats]);
	(0, import_react.useEffect)(() => {
		if (initialLineupPlayers) setLineupPlayers(initialLineupPlayers);
	}, [initialLineupPlayers]);
	(0, import_react.useEffect)(() => {
		if (initialUpcomingFixtures) setUpcomingFixtures(initialUpcomingFixtures);
	}, [initialUpcomingFixtures]);
	(0, import_react.useEffect)(() => {
		if (!broadcast.id || prefetchedDetailBundle) return;
		platformOpsService.listPublicSponsors({
			placement: "live_match",
			liveStreamId: broadcast.id,
			tournamentId: broadcast.tournamentId || void 0
		}).then((list) => {
			setPublicSponsors(list);
			list.forEach((sp) => platformOpsService.trackSponsorImpression(sp.id));
		}).catch(() => {});
		platformOpsService.listMatchPlayerStats(broadcast.id).then(setMatchStats).catch(() => setMatchStats([]));
		if (broadcast.teamA.id || broadcast.teamB.id) Promise.all([broadcast.teamA.id ? entityService.listPlayers({ teamId: broadcast.teamA.id }).catch(() => []) : Promise.resolve([]), broadcast.teamB.id ? entityService.listPlayers({ teamId: broadcast.teamB.id }).catch(() => []) : Promise.resolve([])]).then(([teamA, teamB]) => setLineupPlayers({
			teamA,
			teamB
		}));
		if (broadcast.tournamentId) tournamentWorkflowService.listFixtures(broadcast.tournamentId).then((fxList) => setUpcomingFixtures(fxList.filter((f) => f.status === "SCHEDULED" || f.status === "LIVE").slice(0, 6))).catch(() => setUpcomingFixtures([]));
	}, [
		broadcast.id,
		broadcast.tournamentId,
		broadcast.teamA.id,
		broadcast.teamB.id,
		prefetchedDetailBundle
	]);
	const toggleScoreboard = (0, import_react.useCallback)(() => {
		setScoreboardVisible((prev) => {
			const next = !prev;
			try {
				sessionStorage.setItem(storageKey, String(next));
			} catch {}
			return next;
		});
	}, [storageKey]);
	async function handleToggleFollow(teamId, teamName) {
		if (!customerUser) {
			setFollowFeedback("Sign in on the Player Portal to follow teams.");
			return;
		}
		const isFollowing = new Set(customerUser.followedTeamIds || []).has(teamId);
		try {
			setFollowBusyId(teamId);
			const res = isFollowing ? await engagementService.unfollowTeam(teamId) : await engagementService.followTeam(teamId);
			updateCustomerUser({
				...customerUser,
				followedTeamIds: res.followedTeamIds
			});
			setFollowFeedback(isFollowing ? `Unfollowed ${teamName}.` : `Following ${teamName}!`);
			window.setTimeout(() => setFollowFeedback(null), 2500);
		} catch {
			setFollowFeedback("Unable to update follow status.");
		} finally {
			setFollowBusyId(null);
		}
	}
	const mapsUrl = buildGoogleMapsUrl(typeof stream.venueId === "object" && stream.venueId ? stream.venueId : null, stream.location);
	const followedIds = new Set(customerUser?.followedTeamIds || []);
	const canSeeViewers = typeof broadcast.activeViewers === "number" && (broadcast.viewerCountVisibility === "public" || Boolean(adminUser));
	const partnerSponsors = [];
	const seenSp = /* @__PURE__ */ new Set();
	for (const ov of sponsorOverlays) {
		const sp = ov.sponsor || (typeof ov.sponsorId === "object" ? ov.sponsorId : null);
		if (sp && sp.id && !seenSp.has(sp.id)) {
			seenSp.add(sp.id);
			partnerSponsors.push(sp);
		}
	}
	for (const sp of publicSponsors) if (sp.id && !seenSp.has(sp.id)) {
		seenSp.add(sp.id);
		partnerSponsors.push(sp);
	}
	const canQuickScore = Boolean(adminUser && (adminUser.role === "SUPER_ADMIN" || adminUser.role === "ADMIN" || adminUser.permissions?.manageScores || stream.authorizedScorerId === adminUser.id || stream.backupScorerId === adminUser.id));
	const activePlayerProvider = wantsReplay && broadcast.replayPublished ? "youtube" : broadcast.activeProvider;
	const isLiveStream = broadcast.status === "LIVE" && !wantsReplay;
	const hasReconnectingAlert = !connected || resyncing || playerSignal === "error" || playerSignal === "reconnecting";
	const showDockedMiniPlayer = isScrolledPastStage && !miniDismissed && !isFullscreenActive && canPlayVideo && !videoDisabled;
	const showHud = controlsVisible && !showDockedMiniPlayer;
	const isReplaySpoilerHidden = Boolean((wantsReplay || broadcast.status === "ENDED") && spoilerFree && !revealedSpoiler);
	const matchReminded = isReminded(broadcast.id);
	const playerVisibilityDecision = (0, import_react.useMemo)(() => resolveScoreboardVisibilityDecision({
		config: normalizedOverlayConfig,
		showScoreboardOnYoutube: broadcast.showScoreboardOnYoutube,
		orientation: playerOrientation,
		videoDisabled,
		viewerLocalVisible: scoreboardVisible
	}), [
		normalizedOverlayConfig,
		broadcast.showScoreboardOnYoutube,
		playerOrientation,
		videoDisabled,
		scoreboardVisible
	]);
	const playerAdminVisibilityDecision = (0, import_react.useMemo)(() => resolveScoreboardVisibilityDecision({
		config: normalizedOverlayConfig,
		showScoreboardOnYoutube: broadcast.showScoreboardOnYoutube,
		orientation: playerOrientation,
		videoDisabled,
		viewerLocalVisible: true
	}), [
		normalizedOverlayConfig,
		broadcast.showScoreboardOnYoutube,
		playerOrientation,
		videoDisabled
	]);
	const hasBottomScoreboardOverlay = Boolean(canPlayVideo && !videoDisabled && playerVisibilityDecision.viewerVisible && !resolvedPlayerOverlayConfig.obsBox?.enabled && (!resolvedPlayerOverlayConfig.position || resolvedPlayerOverlayConfig.position.startsWith("bottom")));
	const postMatchTopPerformer = (0, import_react.useMemo)(() => {
		if (broadcast.sport === "Cricket" && cricketPlayerStatRows.length > 0) {
			const top = cricketPlayerStatRows[0];
			return {
				name: top.name,
				summary: top.wickets > 0 ? `${top.runs} (${top.balls}) · ${top.wickets}w` : `${top.runs} runs (${top.balls}b)`
			};
		}
		if (broadcast.sport === "Kabaddi" && kabaddiStatRows.length > 0) {
			const top = kabaddiStatRows[0];
			const totalPts = top.raidPoints + top.tacklePoints + top.bonusPoints;
			return {
				name: top.name,
				summary: `${totalPts} pts (${top.raidPoints}R · ${top.tacklePoints}T)`
			};
		}
		if (generalSportStatRows.length > 0) {
			const top = generalSportStatRows[0];
			const detail = broadcast.sport === "Football" ? `${top.goals}G · ${top.assists}A` : broadcast.sport === "Volleyball" ? `${top.attackPoints} Atk · ${top.serveAces} Ace` : `${top.pointsScored} pts`;
			return {
				name: top.name,
				summary: detail
			};
		}
		return {
			name: void 0,
			summary: void 0
		};
	}, [
		broadcast.sport,
		cricketPlayerStatRows,
		kabaddiStatRows,
		generalSportStatRows
	]);
	const showGestureHudTemporarily = (0, import_react.useCallback)((kind, value) => {
		setGestureHud({
			kind,
			value
		});
		if (gestureHudTimerRef.current) window.clearTimeout(gestureHudTimerRef.current);
		gestureHudTimerRef.current = window.setTimeout(() => {
			setGestureHud(null);
		}, 850);
	}, []);
	const triggerCenterPlayPause = (0, import_react.useCallback)(() => {
		const nextKind = playbackState.playing ? "pause" : "play";
		playerControllerRef.current?.togglePlay();
		setCenterPulseKind(nextKind);
		if (centerPulseTimerRef.current) window.clearTimeout(centerPulseTimerRef.current);
		centerPulseTimerRef.current = window.setTimeout(() => {
			setCenterPulseKind(null);
		}, 650);
		showControlsTemporarily();
	}, [playbackState.playing, showControlsTemporarily]);
	(0, import_react.useEffect)(() => {
		if (!canPlayVideo || videoDisabled) return;
		const onKeyDown = (e) => {
			const target = e.target;
			if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
			if (e.key === " " || e.key.toLowerCase() === "k") {
				e.preventDefault();
				triggerCenterPlayPause();
			} else if (e.key.toLowerCase() === "f") {
				e.preventDefault();
				toggleFullscreen();
			} else if (e.key.toLowerCase() === "m") {
				e.preventDefault();
				playerControllerRef.current?.toggleMute();
				showControlsTemporarily();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		canPlayVideo,
		videoDisabled,
		triggerCenterPlayPause,
		toggleFullscreen,
		showControlsTemporarily
	]);
	(0, import_react.useEffect)(() => {
		if (videoDisabled && isNativeBrightness) MaidanNative.resetScreenBrightness().catch(() => {});
	}, [videoDisabled, isNativeBrightness]);
	const seekMin = isLiveStream ? playbackState.seekableStart || 0 : 0;
	const seekMax = isLiveStream && (playbackState.seekableEnd || 0) > 0 ? playbackState.seekableEnd || playbackState.duration : playbackState.duration;
	const seekSpan = Math.max(0, seekMax - seekMin);
	const canSeekStage = Boolean(playbackState.isSeekable && seekSpan > 0 && (!isLiveStream || seekSpan > 15));
	const handleStagePointerDown = (0, import_react.useCallback)((e) => {
		if (e.pointerType !== "mouse") lastTouchInteractionRef.current = Date.now();
		if (videoDisabled || showDockedMiniPlayer || touchLocked || pinchRef.current?.active) return;
		if (e.pointerType === "mouse" && e.button !== 0) return;
		if (isFullscreenActive && typeof window !== "undefined") {
			if (e.clientX < 18 || e.clientX > window.innerWidth - 18 || e.clientY < 18 || e.clientY > window.innerHeight - 18) {
				stageDragRef.current = null;
				return;
			}
		}
		const rect = e.currentTarget.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const xRatio = isCssLandscapeFallback ? (e.clientY - rect.top) / rect.height : (e.clientX - rect.left) / rect.width;
		const side = xRatio < .35 ? "brightness" : xRatio > .65 ? "volume" : "center";
		stageDragRef.current = {
			active: true,
			mode: "pending",
			side,
			startX: e.clientX,
			startY: e.clientY,
			startVal: side === "brightness" ? stageBrightnessPct : stageVolumePct,
			startTime: playbackState.currentTime,
			stageWidth: Math.max(200, isCssLandscapeFallback ? rect.height : rect.width),
			stageHeight: Math.max(140, isCssLandscapeFallback ? rect.width : rect.height),
			triggered: false,
			previewTargetSec: playbackState.currentTime
		};
	}, [
		videoDisabled,
		showDockedMiniPlayer,
		touchLocked,
		isFullscreenActive,
		isCssLandscapeFallback,
		stageBrightnessPct,
		stageVolumePct,
		playbackState.currentTime
	]);
	const handleStagePointerMove = (0, import_react.useCallback)((e) => {
		if (pinchRef.current?.active) {
			stageDragRef.current = null;
			return;
		}
		const drag = stageDragRef.current;
		if (!drag || !drag.active) return;
		const dx = e.clientX - drag.startX;
		const dy = e.clientY - drag.startY;
		const videoHorizDelta = isCssLandscapeFallback ? dy : dx;
		const videoVertUpDelta = isCssLandscapeFallback ? dx : -dy;
		if (drag.mode === "pending") {
			if (canSeekStage && Math.abs(videoHorizDelta) >= 14 && Math.abs(videoHorizDelta) > Math.abs(videoVertUpDelta) * 1.25) {
				drag.mode = "seek";
				drag.triggered = true;
				suppressGestureClickRef.current = true;
				pauseAutoHide();
				try {
					e.currentTarget.setPointerCapture(e.pointerId);
				} catch {}
			} else if ((drag.side === "brightness" || drag.side === "volume") && Math.abs(videoVertUpDelta) >= 14 && Math.abs(videoVertUpDelta) > Math.abs(videoHorizDelta) * 1.25) {
				drag.mode = drag.side;
				drag.triggered = true;
				suppressGestureClickRef.current = true;
				try {
					e.currentTarget.setPointerCapture(e.pointerId);
				} catch {}
			} else return;
		}
		if (drag.mode === "seek") {
			const scrubWindow = Math.min(seekSpan, Math.max(90, seekSpan * .45));
			const offsetSec = videoHorizDelta / drag.stageWidth * scrubWindow;
			const targetSec = Math.round(Math.max(seekMin, Math.min(seekMax, drag.startTime + offsetSec)));
			drag.previewTargetSec = targetSec;
			setSeekPreviewHud({
				targetSec,
				deltaSec: Math.round(targetSec - drag.startTime),
				liveBehindSec: Math.max(0, Math.round(seekMax - targetSec))
			});
			return;
		}
		const deltaPct = Math.round(videoVertUpDelta / (drag.stageHeight * .7) * 100);
		if (drag.mode === "brightness") {
			const nextBrightness = Math.max(isNativeBrightness ? 10 : 35, Math.min(100, drag.startVal + deltaPct));
			applyBrightness(nextBrightness);
			showGestureHudTemporarily("brightness", nextBrightness);
		} else if (drag.mode === "volume") {
			const nextVolume = Math.max(0, Math.min(100, drag.startVal + deltaPct));
			setStageVolumePct(nextVolume);
			playerControllerRef.current?.setVolume(nextVolume);
			showGestureHudTemporarily("volume", nextVolume);
		}
	}, [
		isCssLandscapeFallback,
		canSeekStage,
		seekSpan,
		seekMin,
		seekMax,
		isNativeBrightness,
		applyBrightness,
		pauseAutoHide,
		showGestureHudTemporarily
	]);
	const handleStagePointerEnd = (0, import_react.useCallback)((e, cancelled = false) => {
		const drag = stageDragRef.current;
		stageDragRef.current = null;
		if (drag?.triggered) {
			try {
				if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
			} catch {}
			if (drag.mode === "seek") {
				setSeekPreviewHud(null);
				if (!cancelled) playerControllerRef.current?.seekTo(drag.previewTargetSec);
				resumeAutoHide();
				notifyUserInteraction();
			}
			window.setTimeout(() => {
				suppressGestureClickRef.current = false;
			}, 220);
		}
	}, [notifyUserInteraction, resumeAutoHide]);
	const handleStageTouchStart = (0, import_react.useCallback)((e) => {
		lastTouchInteractionRef.current = Date.now();
		if (!isFullscreenActive || touchLocked || videoDisabled) return;
		if (e.touches.length === 2) {
			const t1 = e.touches[0];
			const t2 = e.touches[1];
			const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
			stageDragRef.current = null;
			setSeekPreviewHud(null);
			pinchRef.current = {
				active: true,
				startDist: Math.max(10, dist),
				startScale: zoomScale
			};
			suppressGestureClickRef.current = true;
		}
	}, [
		isFullscreenActive,
		touchLocked,
		videoDisabled,
		zoomScale
	]);
	const handleStageTouchMove = (0, import_react.useCallback)((e) => {
		const pinch = pinchRef.current;
		if (!pinch?.active || e.touches.length !== 2) return;
		const t1 = e.touches[0];
		const t2 = e.touches[1];
		const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
		const rawScale = pinch.startScale * (dist / pinch.startDist);
		const nextScale = rawScale < 1.04 ? 1 : Math.min(1.75, Math.round(rawScale * 100) / 100);
		setZoomScale(nextScale);
	}, []);
	const handleStageTouchEnd = (0, import_react.useCallback)((e) => {
		if (pinchRef.current?.active && e.touches.length < 2) {
			pinchRef.current = null;
			window.setTimeout(() => {
				suppressGestureClickRef.current = false;
			}, 220);
		}
	}, []);
	const handleStageGestureClick = (0, import_react.useCallback)((e) => {
		e.stopPropagation();
		if (touchLocked) {
			showLockedHintBriefly();
			return;
		}
		if (suppressGestureClickRef.current) {
			suppressGestureClickRef.current = false;
			return;
		}
		const rect = e.currentTarget.getBoundingClientRect();
		const ratio = isCssLandscapeFallback ? rect.height > 0 ? (e.clientY - rect.top) / rect.height : .5 : rect.width > 0 ? (e.clientX - rect.left) / rect.width : .5;
		const side = ratio < .35 ? "left" : ratio > .65 ? "right" : "center";
		const now = Date.now();
		const prev = lastStageTapRef.current;
		if (side === "center" && prev && prev.side === "center" && now - prev.time < 300) {
			if (singleTapTimerRef.current) {
				window.clearTimeout(singleTapTimerRef.current);
				singleTapTimerRef.current = null;
			}
			lastStageTapRef.current = null;
			triggerCenterPlayPause();
			return;
		}
		if (canSeekStage && (side === "left" || side === "right") && prev && prev.side === side && now - prev.time < 320) {
			if (singleTapTimerRef.current) {
				window.clearTimeout(singleTapTimerRef.current);
				singleTapTimerRef.current = null;
			}
			lastStageTapRef.current = {
				time: now,
				side
			};
			const delta = side === "left" ? -10 : 10;
			playerControllerRef.current?.seekBy(delta);
			setSeekPulseAccumSeconds((prevAmt) => seekPulseSide === side ? prevAmt + 10 : 10);
			setSeekPulseSide(side);
			notifyUserInteraction();
			if (seekBurstTimerRef.current) window.clearTimeout(seekBurstTimerRef.current);
			seekBurstTimerRef.current = window.setTimeout(() => {
				setSeekPulseSide(null);
				setSeekPulseAccumSeconds(10);
				lastStageTapRef.current = null;
			}, 700);
			return;
		}
		lastStageTapRef.current = {
			time: now,
			side
		};
		if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
		singleTapTimerRef.current = window.setTimeout(() => {
			toggleControls();
			singleTapTimerRef.current = null;
		}, 200);
	}, [
		touchLocked,
		showLockedHintBriefly,
		isCssLandscapeFallback,
		canSeekStage,
		notifyUserInteraction,
		seekPulseSide,
		toggleControls,
		triggerCenterPlayPause
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: isFullscreenActive ? "" : broadcast.chatEnabled && desktopChatOpen ? "lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-4 lg:items-start" : "",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: isFullscreenActive ? "relative z-[70] bg-black" : "relative isolate z-10 bg-slate-950 lg:rounded-xl overflow-hidden border-y lg:border border-slate-800 shadow-lg",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: stageSentinelRef,
						className: `relative w-full bg-slate-950 transition-all ${videoDisabled ? "min-h-[176px] sm:min-h-[205px]" : "aspect-video"}`,
						children: [showDockedMiniPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300 text-xs px-4 text-center bg-slate-950",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-5 h-5 text-[#EA580C]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: "Playing in corner mini-player"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => stageSentinelRef.current?.scrollIntoView({
										behavior: "smooth",
										block: "start"
									}),
									className: "min-h-[34px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer",
									children: "Dock Video Back Here"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							ref: stageRef,
							onPointerDownCapture: (e) => {
								if (e.pointerType !== "mouse") lastTouchInteractionRef.current = Date.now();
							},
							onPointerMove: (e) => {
								if (e.pointerType === "mouse" && Date.now() - lastTouchInteractionRef.current > 900 && !touchLocked) showControlsTemporarily();
							},
							onClick: (e) => {
								if (e.target?.closest("[data-player-gesture-layer], [data-player-hud-root], [data-player-bottom-bar], button, a, input, [role=\"slider\"]")) return;
								if (touchLocked) {
									showLockedHintBriefly();
									return;
								}
								if (activePlayerProvider === "mediamtx" || videoDisabled || broadcast.status === "UPCOMING") toggleControls();
							},
							className: isExpandedFallback ? "fixed inset-0 z-[70] bg-black flex items-center justify-center overflow-hidden" : isNativeFullscreen ? "relative w-full h-full bg-black flex items-center justify-center overflow-hidden" : showDockedMiniPlayer ? "fixed bottom-[4.75rem] lg:bottom-5 right-3 sm:right-5 z-40 w-[236px] sm:w-[288px] lg:w-[340px] aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-2 ring-[#EA580C]/85 border border-slate-700" : "relative isolate z-10 w-full h-full bg-black",
							children: [showDockedMiniPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute top-1.5 right-1.5 z-45 flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										stageSentinelRef.current?.scrollIntoView({
											behavior: "smooth",
											block: "start"
										});
									},
									"aria-label": "Return to full video player",
									title: "Return to player",
									className: "h-7 w-7 rounded-md bg-slate-950/85 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										setMiniDismissed(true);
									},
									"aria-label": "Minimize video dock",
									title: "Hide mini-player",
									className: "h-7 w-7 rounded-md bg-slate-950/85 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								onClick: (e) => {
									e.stopPropagation();
									stageSentinelRef.current?.scrollIntoView({
										behavior: "smooth",
										block: "start"
									});
								},
								className: "absolute inset-x-0 bottom-0 z-40 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-white cursor-pointer",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 truncate",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "truncate font-sans font-bold",
											children: [
												broadcast.teamA.shortName || broadcast.teamA.name,
												" ",
												broadcast.teamA.primaryText
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-400",
										children: "vs"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "truncate font-sans font-bold text-right",
										children: [
											broadcast.teamB.shortName || broadcast.teamB.name,
											" ",
											broadcast.teamB.primaryText
										]
									})
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								style: isCssLandscapeFallback ? {
									width: viewportHeight > 0 ? `${viewportHeight}px` : "100dvh",
									height: viewportWidth > 0 ? `${viewportWidth}px` : "100dvw"
								} : void 0,
								className: isCssLandscapeFallback ? "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 bg-black overflow-hidden" : "relative w-full h-full",
								children: [
									canPlayVideo ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										style: zoomScale > 1.01 ? {
											transform: `scale(${zoomScale})`,
											transformOrigin: "center center"
										} : void 0,
										className: "relative w-full h-full transition-transform duration-75",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveStreamPlayer, {
											provider: activePlayerProvider,
											youtubeVideoId: activeVideoId,
											mediamtxPlaybackUrl: broadcast.mediamtxPlaybackUrl,
											mediamtxWebrtcUrl: broadcast.mediamtxWebrtcUrl,
											title: broadcast.title,
											isLiveStream,
											startSeconds,
											jumpKey,
											lowDataMode,
											videoDisabled,
											controlsVisible: showHud,
											useNativeYtControls: false,
											onEnableVideo: handleEnableVideo,
											switchingBanner,
											onPlaybackHealthChange: setPlayerSignal,
											onPlaybackStateChange: setPlaybackState,
											onControllerReady: handleControllerReady
										}), broadcast.status === "UPCOMING" && !showUpcomingPreview && !videoDisabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StartingSoonGraphic, {
											stream,
											onShowPreview: handleShowUpcomingPreview
										})]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white z-10",
										children: authLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col items-center gap-2 text-slate-300",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-7 h-7 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-medium",
												children: "Checking session..."
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "max-w-md space-y-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "mx-auto h-12 w-12 rounded-full bg-[#EA580C]/15 border border-[#EA580C]/40 flex items-center justify-center",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5 text-[#EA580C]" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "font-display text-lg sm:text-xl font-bold text-white",
													children: wantsReplay && broadcast.replayPublished ? "Sign In Required to Watch Replay" : "Sign In Required for Live Stream"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs sm:text-sm text-slate-300 leading-relaxed",
													children: "Sign in with your MaidanLive account to watch live video streams, match highlights, and full-match replays."
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center justify-center gap-2.5 pt-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/login?next=${encodeURIComponent(returnPath)}`,
														className: "min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg bg-[#EA580C] text-white text-xs sm:text-sm font-semibold hover:bg-orange-600 transition-colors",
														children: "Sign In to Watch"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/register?next=${encodeURIComponent(returnPath)}`,
														className: "min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold hover:bg-white/20 transition-colors",
														children: "Create Account"
													})]
												})
											]
										})
									}),
									canPlayVideo && !videoDisabled && !isNativeBrightness && stageBrightnessPct < 100 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										"aria-hidden": "true",
										style: { opacity: (100 - stageBrightnessPct) / 100 },
										className: "pointer-events-none absolute inset-0 z-14 bg-black"
									}),
									gestureHud && canPlayVideo && !videoDisabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										"aria-hidden": "true",
										className: `pointer-events-none absolute top-1/2 -translate-y-1/2 z-35 ${gestureHud.kind === "brightness" ? "left-4 sm:left-6" : "right-4 sm:right-6"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "px-2.5 py-3 rounded-2xl bg-slate-950/90 border border-white/20 backdrop-blur-md text-white shadow-2xl flex flex-col items-center gap-1.5",
											children: [
												gestureHud.kind === "brightness" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4 text-amber-400" }) : gestureHud.value === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "w-4 h-4 text-red-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "w-4 h-4 text-[#EA580C]" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-1.5 h-20 rounded-full bg-white/20 overflow-hidden flex flex-col justify-end",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														style: { height: `${gestureHud.value}%` },
														className: `w-full rounded-full ${gestureHud.kind === "brightness" ? "bg-amber-400" : "bg-[#EA580C]"}`
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-[10px] font-bold tabular-nums",
													children: [gestureHud.value, "%"]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[9px] font-semibold uppercase tracking-wider text-white/70",
													children: gestureHud.kind === "brightness" ? isNativeBrightness ? "Screen" : "Video" : "Volume"
												})
											]
										})
									}),
									seekPreviewHud && canPlayVideo && !videoDisabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										"aria-hidden": "true",
										className: "pointer-events-none absolute inset-0 z-35 flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "px-4 py-2 rounded-2xl bg-slate-950/90 border border-white/20 backdrop-blur-md text-white shadow-2xl flex flex-col items-center gap-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-sm font-extrabold tabular-nums",
												children: isLiveStream ? seekPreviewHud.liveBehindSec > 3 ? `-${seekPreviewHud.liveBehindSec}s behind live` : "LIVE EDGE" : formatClockTime(seekPreviewHud.targetSec)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-[11px] font-semibold text-orange-300",
												children: seekPreviewHud.deltaSec >= 0 ? `+${seekPreviewHud.deltaSec}s` : `${seekPreviewHud.deltaSec}s`
											})]
										})
									}),
									canPlayVideo && !videoDisabled && !showDockedMiniPlayer && !(broadcast.status === "UPCOMING" && !showUpcomingPreview) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										"data-player-gesture-layer": "true",
										"aria-hidden": "true",
										onPointerDown: handleStagePointerDown,
										onPointerMove: handleStagePointerMove,
										onPointerUp: (e) => handleStagePointerEnd(e, false),
										onPointerCancel: (e) => handleStagePointerEnd(e, true),
										onTouchStart: handleStageTouchStart,
										onTouchMove: handleStageTouchMove,
										onTouchEnd: handleStageTouchEnd,
										onClick: handleStageGestureClick,
										className: `absolute inset-0 z-15 cursor-pointer select-none ${isFullscreenActive || touchLocked ? "touch-none" : ""}`,
										children: [
											canSeekStage && seekPulseSide === "left" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "pointer-events-none absolute inset-y-0 left-0 w-1/3 flex items-center justify-center bg-white/10 animate-pulse",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/75 text-white font-mono text-xs font-bold backdrop-blur-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rewind, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"-",
														seekPulseAccumSeconds,
														"s"
													] })]
												})
											}),
											canSeekStage && seekPulseSide === "right" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "pointer-events-none absolute inset-y-0 right-0 w-1/3 flex items-center justify-center bg-white/10 animate-pulse",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/75 text-white font-mono text-xs font-bold backdrop-blur-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"+",
														seekPulseAccumSeconds,
														"s"
													] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FastForward, { className: "w-4 h-4" })]
												})
											}),
											centerPulseKind && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "pointer-events-none absolute inset-0 flex items-center justify-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-14 w-14 rounded-full bg-black/65 border border-white/20 backdrop-blur-md text-white flex items-center justify-center shadow-2xl",
													children: centerPulseKind === "pause" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-6 h-6 fill-current" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-6 h-6 fill-current ml-0.5" })
												})
											})
										]
									}),
									canPlayVideo && !videoDisabled && !showDockedMiniPlayer && stageCheerParticles.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										"aria-hidden": "true",
										className: `pointer-events-none absolute right-4 sm:right-6 z-29 h-32 w-24 overflow-visible ${hasBottomScoreboardOverlay ? "bottom-16" : "bottom-12"}`,
										children: stageCheerParticles.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											style: { left: `calc(50% + ${p.offsetX}px)` },
											className: "absolute bottom-0 text-xl sm:text-2xl ml-cheer-float select-none drop-shadow-md",
											children: p.emoji
										}, p.id))
									}),
									canPlayVideo && !videoDisabled && !showHud && hasReconnectingAlert && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pointer-events-none absolute top-3 left-3 z-30 inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 drop-shadow safe-pt safe-px",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: !connected ? "Reconnecting..." : "Syncing..." })]
									}),
									canPlayVideo && !activeEventItem && recentImportantEvent && visibleRecentEventKey === recentImportantEvent.key && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 max-w-[85vw]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-xl text-xs font-semibold ${recentImportantEvent.accent === "red" ? "bg-red-950/90 border-red-400/50 text-red-100" : recentImportantEvent.accent === "emerald" ? "bg-emerald-950/90 border-emerald-400/50 text-emerald-100" : recentImportantEvent.accent === "amber" ? "bg-amber-950/90 border-amber-400/50 text-amber-100" : recentImportantEvent.accent === "sky" ? "bg-sky-950/90 border-sky-400/50 text-sky-100" : "bg-slate-950/90 border-orange-400/50 text-orange-100"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-display font-extrabold uppercase tracking-wider",
												children: recentImportantEvent.label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-white/90 truncate max-w-[180px] sm:max-w-[260px]",
												children: recentImportantEvent.detail
											})]
										})
									}),
									canPlayVideo && videoDisabled && !showDockedMiniPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"data-player-fullscreen-button": "true",
										onClick: (e) => {
											e.stopPropagation();
											toggleFullscreen();
										},
										"aria-label": isFullscreenActive ? "Exit fullscreen" : "Enter fullscreen",
										title: isFullscreenActive ? "Exit fullscreen" : "Fullscreen",
										className: "absolute bottom-2.5 right-2.5 z-30 h-9 w-9 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 backdrop-blur-md transition cursor-pointer",
										children: isFullscreenActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minimize2, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-4 h-4" })
									}),
									playerVisibilityDecision.viewerVisible && !timeoutDecision.isAnyTakeoverActive && canPlayVideo && !(broadcast.status === "UPCOMING" && !showUpcomingPreview) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "pointer-events-none absolute inset-0 z-25 overflow-hidden flex items-center justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											style: {
												width: stageCanvasGeometry.canvasW,
												height: stageCanvasGeometry.canvasH,
												transform: `scale(${stageCanvasGeometry.scale})`,
												transformOrigin: "center center"
											},
											className: "shrink-0 relative bg-transparent overflow-hidden pointer-events-none",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HotstarBroadcastOverlay, {
												stream,
												score,
												config: resolvedPlayerOverlayConfig,
												isPortrait: playerOrientation === "portrait",
												activeEventItem,
												isEventExiting,
												eventPhase,
												destination: "viewer"
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastBrandLogoBug, {
										config: normalizedOverlayConfig,
										variant: "responsive",
										zIndex: 22
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastSponsorAdBanner, {
										config: normalizedOverlayConfig,
										variant: "responsive",
										zIndex: 23,
										suppress: timeoutDecision.isAnyTakeoverActive
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveMvpBroadcastOverlay, {
										stream,
										score,
										config: normalizedOverlayConfig,
										variant: "responsive",
										zIndex: 24,
										suppress: timeoutDecision.isAnyTakeoverActive
									}),
									sponsorOverlays.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `pointer-events-none absolute z-20 ${!stream.scoreboardPosition || stream.scoreboardPosition === "BOTTOM" ? "top-2 left-2.5 max-w-[65%]" : "bottom-2 right-2.5 max-w-[75%] flex justify-end"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SponsorOverlayBanner, {
											overlays: sponsorOverlays,
											suppress: timeoutDecision.isAnyTakeoverActive
										})
									}),
									canPlayVideo && !videoDisabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(JioHotstarFullScoreboard, {
											stream,
											score,
											config: normalizedOverlayConfig,
											timeoutInfo,
											variant: "responsive",
											zIndex: 27,
											visible: timeoutDecision.showFullScoreboard
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimeoutFullscreenSponsorAd, {
											stream,
											score,
											config: normalizedOverlayConfig,
											timeoutInfo,
											fallbackSponsorOverlays: sponsorOverlays,
											variant: "responsive",
											zIndex: 28,
											visible: timeoutDecision.showFullscreenSponsorAd
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastEventAnimationLayer, {
											activeItem: activeEventItem,
											isExiting: isEventExiting,
											overlayConfig: normalizedOverlayConfig,
											variant: "responsive",
											zIndex: 34
										})
									] }),
									canPlayVideo && !videoDisabled && !showDockedMiniPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastPlayerControlsBar, {
										visible: showHud,
										touchLocked,
										lockedHintVisible,
										isLiveStream,
										isFullscreenActive,
										isCompactStage: layout.isCompactStage,
										useNativeControls: false,
										title: broadcast.title,
										subtitle: `${broadcast.sport} · ${broadcast.teamA.shortName || broadcast.teamA.name} ${broadcast.teamA.primaryText} vs ${broadcast.teamB.primaryText} ${broadcast.teamB.shortName || broadcast.teamB.name}`,
										activeViewers: broadcast.activeViewers,
										canSeeViewers,
										playbackState,
										controller: playerControllerRef.current,
										highlights,
										hasScoreboardBottomOverlay: hasBottomScoreboardOverlay,
										scoreboardVisible,
										canToggleScoreboard: canPlayVideo && !videoDisabled && playerAdminVisibilityDecision.viewerVisible,
										brightnessPct: stageBrightnessPct,
										isNativeBrightness,
										zoomScale,
										canOpenMiniPlayer: Boolean(floatingPayload),
										onBrightnessChange: applyBrightness,
										onResetZoom: () => setZoomScale(1),
										onBack: () => {
											if (isFullscreenActive) exitFullscreen();
											else navigate(-1);
										},
										onToggleFullscreen: toggleFullscreen,
										onToggleTouchLock: toggleTouchLock,
										onToggleScoreboard: toggleScoreboard,
										onOpenMatchCenter: () => setFullscreenDrawerOpen(true),
										onOpenMiniPlayer: () => {
											if (floatingPayload) {
												openFloatingPlayer(floatingPayload);
												navigate("/");
											}
										},
										onUserInteraction: notifyUserInteraction,
										onPauseAutoHide: pauseAutoHide,
										onResumeAutoHide: resumeAutoHide
									}),
									isFullscreenActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FullscreenStatsDrawer, {
										open: fullscreenDrawerOpen,
										onClose: handleCloseFullscreenDrawer,
										stream,
										score,
										history,
										chatEnabled: broadcast.chatEnabled
									})
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-900 text-[11px] text-slate-300 border-t border-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: fullscreenNotice || (broadcast.activeProvider === "mediamtx" ? isLiveStream ? "Streaming via MaidanLive Direct Feed (Low-Latency HLS / WebRTC)." : "MaidanLive Replay playback · Double-tap sides for ±10s or drag timeline." : isLiveStream ? !broadcast.showScoreboardOnYoutube ? "Adaptive YouTube Live playback · Tap video for HUD controls · Live scoreboard active." : "Adaptive YouTube Live playback · Tap video for HUD controls or open fullscreen." : "Replay playback · Double-tap sides for ±10s or drag timeline.")
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 shrink-0",
							children: [
								canQuickScore && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/admin/scoreboard/${broadcast.id}`,
									className: "text-orange-400 hover:text-orange-300 font-semibold whitespace-nowrap",
									children: "Open Scorer Console"
								}),
								broadcast.chatEnabled && !isFullscreenActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDesktopChatOpen((v) => !v),
									className: "hidden lg:inline-flex items-center gap-1 text-slate-300 hover:text-white font-semibold whitespace-nowrap cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: desktopChatOpen ? isHi ? "बड़ा वीडियो" : "Theater Mode" : isHi ? "चैट दिखाएं" : "Show Chat" })
								}),
								canPlayVideo && activeVideoId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: `https://www.youtube.com/watch?v=${activeVideoId}`,
									target: "_blank",
									rel: "noopener noreferrer",
									className: "inline-flex items-center gap-1 text-white hover:text-orange-400 font-semibold whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Watch on YouTube" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
								})
							]
						})]
					})]
				}), broadcast.chatEnabled && desktopChatOpen && !isFullscreenActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "hidden lg:flex lg:flex-col h-[460px] xl:h-[520px] rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveChatAndPollsPanel, {
						streamId: broadcast.id,
						chatEnabled: broadcast.chatEnabled,
						sport: broadcast.sport
					})
				})]
			}),
			isScrolledPastStage && !isFullscreenActive && !isReplaySpoilerHidden && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-14 md:top-16 z-25 mx-0 rounded-none lg:rounded-xl bg-slate-950/95 backdrop-blur-md border-y lg:border border-slate-800 px-3.5 py-2 text-white shadow-lg flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchStatusBadge, {
							stream,
							score,
							dark: true,
							compact: true
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-display font-bold truncate",
							children: [
								broadcast.teamA.shortName || broadcast.teamA.name,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-orange-300",
									children: broadcast.teamA.primaryText
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-500",
							children: "vs"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-display font-bold truncate",
							children: [
								broadcast.teamB.shortName || broadcast.teamB.name,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-orange-300",
									children: broadcast.teamB.primaryText
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [miniDismissed && canPlayVideo && !videoDisabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setMiniDismissed(false),
						className: "min-h-[30px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer",
						children: "Mini Player"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => stageSentinelRef.current?.scrollIntoView({
							behavior: "smooth",
							block: "start"
						}),
						className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-[11px] font-bold text-white cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Video" })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-3 lg:px-0 space-y-3",
				children: [
					(!connected || resyncing) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "status",
						"aria-live": "polite",
						className: "flex items-center justify-between gap-2 rounded-lg border border-amber-300/70 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-amber-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: !connected ? isHi ? "लाइव स्कोर फ़ीड से पुनः कनेक्ट हो रहा है..." : "Reconnecting to live score feed..." : isHi ? "नवीनतम स्कोर सिंक हो रहा है..." : "Syncing latest score..." })]
						})
					}),
					isReplaySpoilerHidden ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-sm font-bold text-slate-900",
								children: isHi ? "स्पॉइलर-फ्री मोड चालू है" : "Spoiler-Free Mode Active"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500",
								children: isHi ? "रीप्ले देखते समय अंतिम स्कोर और परिणाम छुपाए गए हैं।" : "Final score and match result are hidden while you watch the replay."
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setRevealedSpoiler(true),
							className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्कोर दिखाएं" : "Reveal Score" })]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "-mx-3 lg:mx-0 space-y-2.5 lg:space-y-3",
							children: [
								scoreboardVisible && normalizedOverlayConfig.viewerVisible !== false && !(normalizedOverlayConfig.mode === "hidden" && !normalizedOverlayConfig.visible) && !playerVisibilityDecision.viewerVisible && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastScoreboard, {
									broadcast,
									layoutMode: layout.scoreboardMode,
									hideSubStrip: true,
									activeEventItem,
									isEventExiting,
									eventPhase,
									overlayConfig: resolvedPlayerOverlayConfig
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastSportStrip, { broadcast }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecentEventsStrip, {
									stream,
									score,
									history
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveFanCheerBar, {
							streamId: broadcast.id,
							sport: broadcast.sport
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveMatchesQuickStrip, {
							currentMatchId: broadcast.id,
							onOpenModal: handleOpenSwitcher
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PostMatchSummaryHero, {
							broadcast,
							highlights,
							history,
							topScorerName: postMatchTopPerformer.name,
							topScorerSummary: postMatchTopPerformer.summary,
							onJumpHighlight,
							onWatchReplay: broadcast.replayPublished && !wantsReplay ? () => navigate(`/live/${broadcast.id}?replay=1`) : void 0
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "-mx-3 lg:mx-0 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreboardSummary, {
								stream,
								score,
								variant: "detail",
								fullWidthMobile: true
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastResultBar, { broadcast })]
						}),
						broadcast.sport === "Kabaddi" && kabaddiDetails?.matchCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KabaddiWinnerScreen, {
								inline: true,
								stream,
								score,
								details: kabaddiDetails
							})
						})
					] }),
					(() => {
						const matchShareCard = wantsReplay && broadcast.replayPublished ? {
							type: "REPLAY",
							title: broadcast.title,
							sport: broadcast.sport,
							tournamentName: broadcast.tournamentName,
							resultText: broadcast.resultDeclared ? broadcast.resultBannerText || "Match Completed" : void 0,
							winnerName: broadcast.winnerName,
							teamAName: broadcast.teamA.name,
							teamBName: broadcast.teamB.name,
							teamAScore: broadcast.teamA.primaryText,
							teamBScore: broadcast.teamB.primaryText,
							teamASecondary: broadcast.teamA.secondaryText,
							teamBSecondary: broadcast.teamB.secondaryText,
							teamALogo: broadcast.teamA.logoUrl,
							teamBLogo: broadcast.teamB.logoUrl,
							shareUrl: buildMatchUrl(broadcast.id, true)
						} : broadcast.resultDeclared ? {
							type: "MATCH_RESULT",
							title: broadcast.title,
							sport: broadcast.sport,
							tournamentName: broadcast.tournamentName,
							resultText: broadcast.resultBannerText || "Match Completed",
							winnerName: broadcast.winnerName,
							mvpName: broadcast.mvpName,
							teamAName: broadcast.teamA.name,
							teamBName: broadcast.teamB.name,
							teamAScore: broadcast.teamA.primaryText,
							teamBScore: broadcast.teamB.primaryText,
							teamASecondary: broadcast.teamA.secondaryText,
							teamBSecondary: broadcast.teamB.secondaryText,
							teamALogo: broadcast.teamA.logoUrl,
							teamBLogo: broadcast.teamB.logoUrl,
							shareUrl: buildMatchUrl(broadcast.id)
						} : broadcast.status === "UPCOMING" && (!score || score.teamAScore === 0 && score.teamBScore === 0) ? {
							type: "UPCOMING_MATCH",
							title: broadcast.title,
							sport: broadcast.sport,
							tournamentName: broadcast.tournamentName,
							scheduledText: broadcast.matchDate ? new Date(broadcast.matchDate).toLocaleString() : isHi ? "आगामी मैच" : "Upcoming Match",
							venueName: broadcast.venueName,
							teamAName: broadcast.teamA.name,
							teamBName: broadcast.teamB.name,
							teamALogo: broadcast.teamA.logoUrl,
							teamBLogo: broadcast.teamB.logoUrl,
							shareUrl: buildMatchUrl(broadcast.id)
						} : {
							type: "LIVE_SCORE",
							title: broadcast.title,
							sport: broadcast.sport,
							tournamentName: broadcast.tournamentName,
							statusLabel: broadcast.centerMeta.statusLabel,
							teamAName: broadcast.teamA.name,
							teamBName: broadcast.teamB.name,
							teamAScore: broadcast.teamA.primaryText,
							teamBScore: broadcast.teamB.primaryText,
							teamASecondary: broadcast.teamA.secondaryText,
							teamBSecondary: broadcast.teamB.secondaryText,
							teamALogo: broadcast.teamA.logoUrl,
							teamBLogo: broadcast.teamB.logoUrl,
							venueName: broadcast.venueName,
							shareUrl: buildMatchUrl(broadcast.id)
						};
						const railBtnBase = "min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer";
						const railBtnIdle = isDarkArena ? "bg-white/5 border-white/10 text-slate-200 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100";
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `border rounded-2xl p-3.5 sm:p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchStatusBadge, {
												stream,
												score
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-[#FF6B00] uppercase tracking-wide",
												children: broadcast.sport
											}),
											broadcast.tournamentName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: broadcast.tournamentId ? `/tournaments/${broadcast.tournamentId}` : "/tournaments",
												className: `inline-flex items-center gap-1 font-medium transition-colors hover:text-[#FF6B00] ${isDarkArena ? "text-slate-200" : "text-slate-700"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-amber-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "truncate max-w-[200px] sm:max-w-none",
													children: broadcast.tournamentName
												})]
											})] }),
											broadcast.roundName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: broadcast.roundName })] })
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: `font-display text-lg sm:text-2xl font-extrabold leading-snug tracking-tight ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: broadcast.title
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pb-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"data-status-card-cta": "true",
											onClick: () => setStatusCardOpen(true),
											className: "min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्टेटस कार्ड" : "Status Card" })]
										}),
										canPlayVideo && playerAdminVisibilityDecision.viewerVisible && !videoDisabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => toggleScoreboard(),
											"aria-pressed": scoreboardVisible,
											className: `${railBtnBase} ${railBtnIdle}`,
											children: [scoreboardVisible ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: scoreboardVisible ? t("broadcast.hideScore") : t("broadcast.score") })]
										}),
										canPlayVideo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"data-low-data-toggle": "true",
											onClick: () => toggleScoreOnlyMode(),
											"aria-pressed": videoDisabled,
											className: `${railBtnBase} ${videoDisabled ? isDarkArena ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200" : "bg-emerald-50 border-emerald-300 text-emerald-800" : railBtnIdle}`,
											children: [videoDisabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-3.5 h-3.5 text-emerald-500 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VideoOff, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: videoDisabled ? isHi ? "वीडियो चलाएं" : "Resume Video" : isHi ? "डेटा सेवर" : "Low-Data" })]
										}),
										broadcast.status === "UPCOMING" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => void toggleReminder(stream),
											"aria-pressed": matchReminded,
											className: `${railBtnBase} ${matchReminded ? isDarkArena ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200" : "bg-emerald-50 border-emerald-300 text-emerald-800" : railBtnIdle}`,
											children: [matchReminded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "w-3.5 h-3.5 text-emerald-500 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: matchReminded ? isHi ? "अलर्ट चालू" : "Alert On" : isHi ? "याद दिलाएं" : "Remind Me" })]
										}),
										canPlayVideo && !videoDisabled && floatingPayload && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												openFloatingPlayer(floatingPayload);
												navigate("/");
											},
											className: `${railBtnBase} ${railBtnIdle}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PictureInPicture2, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मिनी-प्लेयर" : "Mini-Player" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setSwitcherOpen(true),
											className: `${railBtnBase} ${railBtnIdle}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लाइव बदलें" : "Switch Live" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareButton, {
											title: broadcast.title,
											text: `Watch ${broadcast.sport} ${wantsReplay && broadcast.replayPublished ? "replay" : "live"} on MaidanLive`,
											url: buildMatchUrl(broadcast.id, Boolean(wantsReplay && broadcast.replayPublished)),
											compact: true,
											onSendInChat: () => setChatShareOpen(true),
											shareCard: matchShareCard
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: onOpenReport,
											className: `${railBtnBase} ${railBtnIdle}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-3.5 h-3.5 text-red-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "रिपोर्ट" : "Report" })]
										})
									]
								}),
								(broadcast.venueName || broadcast.matchDate) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs pt-0.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: [broadcast.venueName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 shrink-0" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: broadcast.venueName }),
											mapsUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: mapsUrl,
												target: "_blank",
												rel: "noopener noreferrer",
												className: "inline-flex items-center gap-0.5 text-[#FF6B00] font-semibold hover:underline ml-1",
												children: [
													isHi ? "मैप" : "Map",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })
												]
											})
										]
									}), broadcast.matchDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 tabular-nums",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: new Date(broadcast.matchDate).toLocaleString() })]
									})]
								})
							]
						});
					})(),
					stream.status !== "ENDED" && stream.teamAName && stream.teamBName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchPredictionCard, { stream }),
					broadcast.sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "-mx-3 sm:mx-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivePlayersCard, {
							matchId: broadcast.id,
							stream,
							score,
							fullWidthMobile: true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "-mx-3 sm:mx-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchStatisticsWidget, {
							matchId: broadcast.id,
							stream,
							score,
							history,
							fullWidthMobile: true
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-3 items-start",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchTimelineWidget, {
							matchId: broadcast.id,
							history,
							teamAName: broadcast.teamA.name,
							teamBName: broadcast.teamB.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommentaryFeedWidget, {
							matchId: broadcast.id,
							history,
							canBroadcast: Boolean(adminUser)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `sticky top-14 lg:static z-20 -mx-3 px-3 backdrop-blur-sm lg:backdrop-blur-none sm:mx-0 sm:px-0 flex flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x border-b ${isDarkArena ? "bg-[#0B1220]/95 lg:bg-transparent border-white/10" : "bg-white/95 lg:bg-transparent border-slate-200"}`,
						children: [
							...broadcast.sport === "Cricket" ? [{
								id: "scorecard",
								label: isHi ? "स्कोरकार्ड" : "Scorecard"
							}] : [],
							{
								id: "commentary",
								label: `${isHi ? "कमेंट्री" : "Commentary"} (${history.length})`
							},
							...broadcast.sport === "Kabaddi" && kabaddiDetails?.viewerDisplaySettings.showRaidHistory !== false ? [{
								id: "raids",
								label: `${isHi ? "रेड" : "Raids"} (${kabaddiActiveRaids.length})`
							}] : [],
							{
								id: "stats",
								label: `${isHi ? "आँकड़े" : "Stats"} (${broadcast.sport === "Kabaddi" ? kabaddiStatRows.length : broadcast.sport === "Cricket" ? cricketPlayerStatRows.length : generalSportStatRows.length})`
							},
							{
								id: "lineups",
								label: `${isHi ? "लाइनअप" : "Lineups"} (${mergedRoster.teamA.length + mergedRoster.teamB.length})`
							},
							{
								id: "chat",
								label: isHi ? "लाइव चैट" : "Live Chat"
							},
							...broadcast.highlightsEnabled && (!resolvedAuth || highlights.length > 0) ? [{
								id: "highlights",
								label: resolvedAuth ? `${isHi ? "हाइलाइट्स" : "Highlights"} (${highlights.length})` : isHi ? "हाइलाइट्स" : "Highlights"
							}] : [],
							...upcomingFixtures.length > 0 ? [{
								id: "fixtures",
								label: `${isHi ? "आगामी मैच" : "Upcoming"} (${upcomingFixtures.length})`
							}] : [],
							{
								id: "info",
								label: isHi ? "टीमें व पार्टनर" : "Info"
							}
						].map((tab) => {
							const isActive = activeTab === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: (e) => {
									userPickedTabRef.current = true;
									setActiveTab(tab.id);
									scrollTabIntoSmartView(e.currentTarget);
								},
								"aria-selected": isActive,
								className: `relative min-h-[44px] px-3.5 py-2 text-xs font-bold whitespace-nowrap tabular-nums transition-colors cursor-pointer shrink-0 ${isActive ? "text-[#FF6B00]" : isDarkArena ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label }), isActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ml-tab-underline absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[#FF6B00]" })]
							}, tab.id);
						})
					}),
					activeTab === "commentary" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCommentaryFeed, {
						history,
						onOpenChat: () => {
							userPickedTabRef.current = true;
							setActiveTab("chat");
						},
						onOpenStatusCard: () => setStatusCardOpen(true)
					}),
					activeTab === "scorecard" && broadcast.sport === "Cricket" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "-mx-3 sm:mx-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CricketScorecardPanel, {
							stream,
							score,
							lineupPlayers: mergedRoster,
							fullWidthMobile: true
						})
					}),
					activeTab === "raids" && broadcast.sport === "Kabaddi" && kabaddiDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `-mx-3 sm:mx-0 border-y sm:border rounded-none sm:rounded-xl p-3.5 sm:p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: `font-display text-sm font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
								children: isHi ? "कबड्डी रेड और एक्शन टाइमलाइन" : "Kabaddi Raid & Action Timeline"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `font-mono tabular-nums text-xs ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [
									kabaddiActiveRaids.length,
									" ",
									isHi ? "इवेंट" : "events"
								]
							})]
						}), kabaddiActiveRaids.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-6 text-center space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-sm font-medium ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
								children: isHi ? "अभी तक कोई रेड या मैच इवेंट दर्ज नहीं हुआ है।" : "No raids or match events logged yet."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										userPickedTabRef.current = true;
										setActiveTab("chat");
									},
									className: "min-h-[40px] px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer",
									children: isHi ? "लाइव चैट खोलें" : "Join Live Chat"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setStatusCardOpen(true),
									className: `min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${isDarkArena ? "bg-white/5 border-white/15 text-slate-200 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}`,
									children: isHi ? "स्टेटस कार्ड बनाएं" : "Create Status Card"
								})]
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
							children: kabaddiActiveRaids.map((raid) => {
								const sideName = raid.team === "A" ? stream.teamAName || "Team A" : stream.teamBName || "Team B";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `font-mono tabular-nums font-bold ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: [raid.half, raid.clockText ? ` · ${raid.clockText}` : ""]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `px-1.5 py-0.5 rounded font-semibold ${isDarkArena ? "bg-white/10 text-slate-100" : "bg-slate-100 text-slate-800"}`,
													children: sideName
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: raid.eventType.replace(/_/g, " ")
												}),
												raid.isDoOrDie && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-1.5 py-0.5 rounded bg-red-500/20 text-red-500 font-bold text-[10px]",
													children: "DO OR DIE"
												}),
												raid.isSuperRaid && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-1.5 py-0.5 rounded bg-orange-500/20 text-[#FF6B00] font-bold text-[10px]",
													children: "SUPER RAID"
												}),
												raid.isSuperTackle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 font-bold text-[10px]",
													children: "SUPER TACKLE"
												}),
												raid.isAllOut && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-bold text-[10px]",
													children: "ALL OUT"
												})
											]
										}), raid.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: isDarkArena ? "text-slate-300" : "text-slate-600",
											children: raid.description
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3 shrink-0 font-mono tabular-nums",
										children: [raid.points !== 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00] font-bold",
											children: ["+", raid.points]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `font-bold ${isDarkArena ? "text-slate-100" : "text-slate-700"}`,
											children: raid.scoreSnapshot
										})]
									})]
								}, raid.id);
							})
						})]
					}),
					activeTab === "stats" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `-mx-3 sm:mx-0 border-y sm:border rounded-none sm:rounded-xl p-3.5 sm:p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center justify-between gap-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: `font-display text-sm font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
									children: isHi ? "मैच खिलाड़ी आँकड़े" : "Match Player Statistics"
								})
							}),
							postMatchTopPerformer.name && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${isDarkArena ? "bg-amber-500/10 border-amber-400/30" : "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2.5 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-amber-500" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[10px] font-extrabold uppercase tracking-wider ${isDarkArena ? "text-amber-300" : "text-amber-700"}`,
											children: isHi ? "सर्वश्रेष्ठ खिलाड़ी" : "Top Performer"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-sm font-bold truncate ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: postMatchTopPerformer.name
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono tabular-nums text-xs font-extrabold text-[#EA580C] shrink-0",
									children: postMatchTopPerformer.summary
								})]
							}),
							broadcast.sport === "Kabaddi" && kabaddiDetails ? !kabaddiDetails.viewerDisplaySettings.showPlayerStats ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-sm py-4 text-center ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "आयोजक द्वारा खिलाड़ी आँकड़े बंद किए गए हैं।" : "Player statistics are disabled by the match organizer."
							}) : kabaddiStatRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-sm py-4 text-center ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "इस कबड्डी मैच के लिए अभी कोई खिलाड़ी आँकड़े दर्ज नहीं हैं।" : "No player statistics recorded for this Kabaddi match yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:hidden space-y-2",
								children: kabaddiStatRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-xl border p-3 flex items-center justify-between gap-3 ${isDarkArena ? "border-white/10 bg-white/5" : "border-slate-200 bg-slate-50/70"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: `text-xs font-bold truncate ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: [
												row.jersey != null ? `#${row.jersey} ` : "",
												row.name,
												row.isMvp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `ml-1.5 text-[10px] font-extrabold ${isDarkArena ? "text-amber-400" : "text-amber-700"}`,
													children: "POTM"
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[11px] truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
											children: row.teamName
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 font-mono tabular-nums text-[11px] shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `block font-extrabold ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: row.raidPoints
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[9px] ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: "R"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `block font-bold ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
													children: row.tacklePoints
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[9px] ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: "T"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `block font-bold ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
													children: row.bonusPoints
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[9px] ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: "B"
												})]
											})
										]
									})]
								}, `mob-${row.id}`))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden md:block overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left border-collapse text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: `border-b ${isDarkArena ? "border-white/10 bg-white/5 text-slate-300" : "border-slate-200 bg-slate-50 text-slate-600"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3",
												children: isHi ? "खिलाड़ी" : "Player"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3",
												children: isHi ? "टीम" : "Team"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono",
												children: isHi ? "रेड" : "Raid"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono",
												children: isHi ? "टैकल" : "Tackle"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono",
												children: isHi ? "बोनस" : "Bonus"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono",
												children: "SR/ST"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono",
												children: "Out/Rev"
											})
										]
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
										children: kabaddiStatRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: isDarkArena ? "hover:bg-white/5" : "hover:bg-slate-50",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: `py-2.5 px-3 font-semibold ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: [
														row.playerId && /^[a-f\d]{24}$/i.test(row.playerId) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
															to: `/players/${row.playerId}`,
															className: "hover:text-[#FF6B00]",
															children: [row.jersey != null ? `#${row.jersey} ` : "", row.name]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [row.jersey != null ? `#${row.jersey} ` : "", row.name] }),
														row.position && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `ml-1.5 text-[11px] font-normal ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
															children: [
																"(",
																row.position,
																")"
															]
														}),
														row.isMvp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `ml-1.5 text-[10px] font-bold ${isDarkArena ? "text-amber-400" : "text-amber-700"}`,
															children: "POTM"
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
													children: row.teamName
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: row.raidPoints
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
													children: row.tacklePoints
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
													children: row.bonusPoints
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
													children: [
														row.superRaids,
														"/",
														row.superTackles
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
													children: [
														row.outCount,
														"/",
														row.revivals
													]
												})
											]
										}, row.id))
									})]
								})
							})] }) : broadcast.sport === "Cricket" ? cricketPlayerStatRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-sm py-4 text-center ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "इस क्रिकेट मैच के लिए अभी कोई खिलाड़ी आँकड़े दर्ज नहीं हैं।" : "No player statistics recorded for this Cricket match yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:hidden space-y-2",
								children: cricketPlayerStatRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-xl border p-3 flex items-center justify-between gap-3 ${isDarkArena ? "border-white/10 bg-white/5" : "border-slate-200 bg-slate-50/70"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: `text-xs font-bold truncate ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: [
												row.jersey != null ? `#${row.jersey} ` : "",
												row.name,
												row.onStrike && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[#FF6B00] ml-0.5",
													children: "*"
												}),
												row.isMvp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `ml-1.5 text-[10px] font-extrabold ${isDarkArena ? "text-amber-400" : "text-amber-700"}`,
													children: "POTM"
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[11px] truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
											children: [row.teamName, row.statusNote].filter(Boolean).join(" · ")
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right font-mono tabular-nums shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: `text-xs font-extrabold ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: [
												row.runs,
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `font-normal ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: [
														"(",
														row.balls,
														")"
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-[10px] ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
											children: row.overs !== "—" ? `${row.overs}-${row.runsConceded}-${row.wickets}` : `SR ${row.strikeRate}`
										})]
									})]
								}, `mob-${row.key}`))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden md:block overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left border-collapse text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: `border-b ${isDarkArena ? "border-white/10 bg-white/5 text-slate-300" : "border-slate-200 bg-slate-50 text-slate-600"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3",
												children: isHi ? "खिलाड़ी" : "Player"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3",
												children: isHi ? "टीम" : "Team"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono text-right",
												children: "R (B)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono text-right",
												children: "4s/6s"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono text-right",
												children: "SR"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono text-right",
												children: isHi ? "बॉलिंग (O-R-W)" : "Bowling (O-R-W)"
											})
										]
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
										children: cricketPlayerStatRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: isDarkArena ? "hover:bg-white/5" : "hover:bg-slate-50",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-2.5 px-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: `font-semibold ${isDarkArena ? "text-white" : "text-slate-900"}`,
														children: [
															row.playerId && /^[a-f\d]{24}$/i.test(row.playerId) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
																to: `/players/${row.playerId}`,
																className: "hover:text-[#FF6B00]",
																children: [row.jersey != null ? `#${row.jersey} ` : "", row.name]
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [row.jersey != null ? `#${row.jersey} ` : "", row.name] }),
															row.onStrike && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#FF6B00] font-bold ml-0.5",
																children: "*"
															}),
															row.isMvp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `ml-1.5 text-[10px] font-bold ${isDarkArena ? "text-amber-400" : "text-amber-700"}`,
																children: "POTM"
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: `text-[11px] ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
														children: [row.position, row.statusNote].filter(Boolean).join(" · ")
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
													children: row.teamName
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-2.5 px-3 font-mono tabular-nums text-right",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: isDarkArena ? "text-white" : "text-slate-900",
															children: row.runs
														}),
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: isDarkArena ? "text-slate-400" : "text-slate-500",
															children: [
																"(",
																row.balls,
																")"
															]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums text-right ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
													children: [
														row.fours,
														"/",
														row.sixes
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums text-right ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
													children: row.strikeRate
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums text-right ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
													children: row.overs !== "—" ? `${row.overs}-${row.runsConceded}-${row.wickets}` : row.wickets > 0 ? `${row.wickets}w` : "—"
												})
											]
										}, row.key))
									})]
								})
							})] }) : generalSportStatRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-sm py-4 text-center ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: isHi ? "इस मैच के लिए अभी कोई खिलाड़ी आँकड़े दर्ज नहीं हैं।" : "No player statistics recorded for this match yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left border-collapse text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: `border-b ${isDarkArena ? "border-white/10 bg-white/5 text-slate-300" : "border-slate-200 bg-slate-50 text-slate-600"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3",
												children: isHi ? "खिलाड़ी" : "Player"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3",
												children: isHi ? "टीम" : "Team"
											}),
											broadcast.sport === "Football" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-3 font-mono text-right",
													children: isHi ? "गोल" : "Goals"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-3 font-mono text-right",
													children: isHi ? "असिस्ट" : "Assists"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-3 font-mono text-right",
													children: isHi ? "कार्ड" : "Cards"
												})
											] }) : broadcast.sport === "Volleyball" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-3 font-mono text-right",
													children: isHi ? "अटैक" : "Attack"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-3 font-mono text-right",
													children: isHi ? "ब्लॉक" : "Block"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 px-3 font-mono text-right",
													children: isHi ? "एस" : "Aces"
												})
											] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "py-2.5 px-3 font-mono text-right",
												children: isHi ? "अंक" : "Points"
											})
										]
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
										children: generalSportStatRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: isDarkArena ? "hover:bg-white/5" : "hover:bg-slate-50",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: `py-2.5 px-3 font-semibold ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: [
														row.playerId && /^[a-f\d]{24}$/i.test(row.playerId) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
															to: `/players/${row.playerId}`,
															className: "hover:text-[#FF6B00]",
															children: [row.jersey != null ? `#${row.jersey} ` : "", row.name]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [row.jersey != null ? `#${row.jersey} ` : "", row.name] }),
														row.position && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `ml-1.5 text-[11px] font-normal ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
															children: [
																"(",
																row.position,
																")"
															]
														}),
														row.isMvp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `ml-1.5 text-[10px] font-bold ${isDarkArena ? "text-amber-400" : "text-amber-700"}`,
															children: "POTM"
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
													children: row.teamName
												}),
												broadcast.sport === "Football" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2.5 px-3 font-mono tabular-nums text-right font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
														children: row.goals
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2.5 px-3 font-mono tabular-nums text-right ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
														children: row.assists
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: `py-2.5 px-3 font-mono tabular-nums text-right ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
														children: [
															"Y:",
															row.yellowCards,
															" R:",
															row.redCards
														]
													})
												] }) : broadcast.sport === "Volleyball" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2.5 px-3 font-mono tabular-nums text-right font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
														children: row.attackPoints
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2.5 px-3 font-mono tabular-nums text-right ${isDarkArena ? "text-slate-200" : "text-slate-800"}`,
														children: row.blockPoints
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: `py-2.5 px-3 font-mono tabular-nums text-right ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
														children: row.serveAces
													})
												] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2.5 px-3 font-mono tabular-nums text-right font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: row.pointsScored
												})
											]
										}, row.id))
									})]
								})
							})
						]
					}),
					activeTab === "lineups" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-4",
						children: [{
							team: broadcast.teamA,
							roster: mergedRoster.teamA
						}, {
							team: broadcast.teamB,
							roster: mergedRoster.teamB
						}].map((side, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `border rounded-xl p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `flex items-center gap-2.5 border-b pb-2.5 ${isDarkArena ? "border-white/10" : "border-slate-100"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
										name: side.team.name,
										logoUrl: side.team.logoUrl,
										size: "sm"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: `font-display text-sm font-bold truncate ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: side.team.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `ml-auto text-xs font-mono tabular-nums shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: [
											side.roster.length,
											" ",
											isHi ? "खिलाड़ी" : "players"
										]
									})
								]
							}), side.roster.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-4 text-center space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-xs ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: isHi ? "इस टीम की स्क्वाड सूची अभी प्रकाशित नहीं हुई है।" : "Squad list not published yet."
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										userPickedTabRef.current = true;
										setActiveTab("info");
									},
									className: "text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer",
									children: isHi ? "टीम जानकारी देखें" : "View Team Info"
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
								children: side.roster.map((p) => {
									const hasDbProfile = Boolean(p.dbPlayerId && /^[a-f\d]{24}$/i.test(p.dbPlayerId));
									const label = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `font-medium truncate ${isDarkArena ? "text-slate-100" : "text-slate-900"}`,
										children: [p.jerseyNumber != null ? `#${p.jerseyNumber} ` : "", p.name]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: p.position || (isHi ? "खिलाड़ी" : "Player")
									})] });
									return hasDbProfile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: `/players/${p.dbPlayerId}`,
										className: `py-2 flex items-center justify-between gap-2 text-xs px-1 rounded transition-colors ${isDarkArena ? "hover:bg-white/5" : "hover:bg-slate-50"}`,
										children: label
									}, p.id) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "py-2 flex items-center justify-between gap-2 text-xs px-1",
										children: label
									}, p.id);
								})
							})]
						}, side.team.id || idx))
					}),
					activeTab === "fixtures" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `border rounded-xl p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: `font-display text-sm font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
								children: isHi ? "टूर्नामेंट शेड्यूल" : "Tournament Schedule"
							}), broadcast.tournamentId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/tournaments/${broadcast.tournamentId}`,
								className: "text-xs font-semibold text-[#FF6B00] hover:underline whitespace-nowrap",
								children: isHi ? "पूरा टूर्नामेंट" : "Full Tournament"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `divide-y ${isDarkArena ? "divide-white/10" : "divide-slate-100"}`,
							children: upcomingFixtures.map((fx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-2.5 flex items-center justify-between gap-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `font-semibold truncate ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: [
											fx.teamAName || "TBD",
											" vs ",
											fx.teamBName || "TBD"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `mt-0.5 tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: [fx.roundName || `${isHi ? "राउंड" : "Round"} ${fx.roundNumber}`, fx.scheduledAt ? ` · ${new Date(fx.scheduledAt).toLocaleString()}` : ""]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-semibold shrink-0 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
									children: fx.status
								})]
							}, fx.id))
						})]
					}),
					activeTab === "chat" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveChatAndPollsPanel, {
						streamId: broadcast.id,
						chatEnabled: broadcast.chatEnabled,
						sport: broadcast.sport
					}),
					activeTab === "highlights" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `border rounded-xl p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: `font-display text-sm font-bold inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मैच के मुख्य पल" : "Key Match Moments" })]
							}), resolvedAuth && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `text-xs font-mono tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [
									highlights.length,
									" ",
									isHi ? "क्लिप" : "clips"
								]
							})]
						}), !resolvedAuth ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isDarkArena ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-xs sm:text-sm ${isDarkArena ? "text-slate-200" : "text-slate-700"}`,
									children: isHi ? "मैच हाइलाइट टाइमस्टैम्प देखने और सीधे खास पलों पर जाने के लिए साइन इन करें।" : "Sign in as a Player to view match highlight timestamps and jump straight to key moments."
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/login?next=${encodeURIComponent(returnPath)}`,
									className: `min-h-[40px] inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-semibold ${isDarkArena ? "bg-white text-slate-950 hover:bg-slate-100" : "bg-slate-900 text-white hover:bg-slate-800"}`,
									children: isHi ? "साइन इन" : "Sign In"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/register?next=${encodeURIComponent(returnPath)}`,
									className: "min-h-[40px] inline-flex items-center px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA580C]",
									children: isHi ? "रजिस्टर करें" : "Register"
								})]
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: highlights.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => onJumpHighlight(h.videoTimestampSeconds),
								className: `min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition-colors cursor-pointer ${isDarkArena ? "bg-white/5 border-white/10 hover:border-[#FF6B00]/60 text-slate-100" : "bg-slate-50 border-slate-200 hover:bg-orange-50 hover:border-orange-300 text-slate-900"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono tabular-nums text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 text-orange-400" }), formatTimestamp(h.videoTimestampSeconds)]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: h.eventType
									}),
									h.playerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: isDarkArena ? "text-slate-400" : "text-slate-600",
										children: [
											"(",
											h.playerName,
											")"
										]
									})
								]
							}, h.id))
						})]
					}),
					activeTab === "info" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							followFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-2.5 rounded-lg bg-slate-900 text-white text-xs",
								children: followFeedback
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `border rounded-xl p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: `font-display text-sm font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: isHi ? "भाग लेने वाली टीमें" : "Participating Teams"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap gap-3",
										children: [broadcast.teamA, broadcast.teamB].map((tm, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `flex items-center gap-2.5 border rounded-xl px-3 py-2 ${isDarkArena ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: tm.name,
													logoUrl: tm.logoUrl,
													size: "sm"
												}),
												tm.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/teams/${tm.id}`,
													className: `text-sm font-semibold hover:text-[#FF6B00] ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: tm.name
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-sm font-semibold ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: tm.name
												}),
												tm.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: followBusyId === tm.id,
													onClick: () => handleToggleFollow(tm.id, tm.name),
													className: `ml-1 min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${followedIds.has(tm.id) ? isDarkArena ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-800" : isDarkArena ? "bg-white/10 text-slate-100 hover:bg-white/15" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"}`,
													children: [followedIds.has(tm.id) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellPlus, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: followedIds.has(tm.id) ? isHi ? "फ़ॉलो कर रहे हैं" : "Following" : isHi ? "फ़ॉलो करें" : "Follow" })]
												})
											]
										}, tm.id || tm.name || i))
									}),
									stream.matchDescription && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-sm leading-relaxed pt-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
										children: stream.matchDescription
									})
								]
							}),
							partnerSponsors.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `border rounded-xl p-4 space-y-3 ${isDarkArena ? "bg-[#121927] border-white/10" : "bg-white border-slate-200"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5 text-amber-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "आधिकारिक ब्रॉडकास्ट पार्टनर" : "Official Broadcast Partners" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: partnerSponsors.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: sp.websiteUrl || void 0,
										target: sp.websiteUrl ? "_blank" : void 0,
										rel: "noopener noreferrer",
										onClick: () => platformOpsService.trackSponsorClick(sp.id),
										className: `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${isDarkArena ? "bg-white/5 border-white/10 hover:border-[#FF6B00]/50" : "bg-slate-50 border-slate-200 hover:border-orange-300"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 min-w-0",
											children: [sp.logoUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: sp.logoUrl,
												alt: sp.name,
												className: "w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-1 shrink-0"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `text-xs font-bold truncate ${isDarkArena ? "text-white" : "text-slate-900"}`,
													children: sp.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `text-[11px] truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: sp.tagline || sp.sponsorshipType
												})]
											})]
										}), sp.websiteUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-semibold text-[#FF6B00] shrink-0",
											children: sp.ctaText || (isHi ? "देखें" : "Visit")
										})]
									}, sp.id))
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuickMatchSwitcherModal, {
				open: switcherOpen,
				currentMatchId: broadcast.id,
				onClose: handleCloseSwitcher
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareContentModal, {
				open: chatShareOpen,
				onClose: handleCloseChatShare,
				payload: {
					mode: "match",
					matchId: broadcast.id,
					matchTitle: broadcast.title,
					gameName: broadcast.sport
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareCardModal, {
				open: statusCardOpen,
				onClose: handleCloseStatusCard,
				initialFormat: "status_9_16",
				onSendInChat: () => setChatShareOpen(true),
				card: wantsReplay && broadcast.replayPublished ? {
					type: "REPLAY",
					title: broadcast.title,
					sport: broadcast.sport,
					tournamentName: broadcast.tournamentName,
					resultText: broadcast.resultDeclared ? broadcast.resultBannerText || "Match Completed" : void 0,
					winnerName: broadcast.winnerName,
					teamAName: broadcast.teamA.name,
					teamBName: broadcast.teamB.name,
					teamAScore: broadcast.teamA.primaryText,
					teamBScore: broadcast.teamB.primaryText,
					teamASecondary: broadcast.teamA.secondaryText,
					teamBSecondary: broadcast.teamB.secondaryText,
					teamALogo: broadcast.teamA.logoUrl,
					teamBLogo: broadcast.teamB.logoUrl,
					shareUrl: buildMatchUrl(broadcast.id, true)
				} : broadcast.resultDeclared ? {
					type: "MATCH_RESULT",
					title: broadcast.title,
					sport: broadcast.sport,
					tournamentName: broadcast.tournamentName,
					resultText: broadcast.resultBannerText || "Match Completed",
					winnerName: broadcast.winnerName,
					mvpName: broadcast.mvpName,
					teamAName: broadcast.teamA.name,
					teamBName: broadcast.teamB.name,
					teamAScore: broadcast.teamA.primaryText,
					teamBScore: broadcast.teamB.primaryText,
					teamASecondary: broadcast.teamA.secondaryText,
					teamBSecondary: broadcast.teamB.secondaryText,
					teamALogo: broadcast.teamA.logoUrl,
					teamBLogo: broadcast.teamB.logoUrl,
					shareUrl: buildMatchUrl(broadcast.id)
				} : broadcast.status === "UPCOMING" && (!score || score.teamAScore === 0 && score.teamBScore === 0) ? {
					type: "UPCOMING_MATCH",
					title: broadcast.title,
					sport: broadcast.sport,
					tournamentName: broadcast.tournamentName,
					scheduledText: broadcast.matchDate ? new Date(broadcast.matchDate).toLocaleString() : isHi ? "आगामी मैच" : "Upcoming Match",
					venueName: broadcast.venueName,
					teamAName: broadcast.teamA.name,
					teamBName: broadcast.teamB.name,
					teamALogo: broadcast.teamA.logoUrl,
					teamBLogo: broadcast.teamB.logoUrl,
					shareUrl: buildMatchUrl(broadcast.id)
				} : {
					type: "LIVE_SCORE",
					title: broadcast.title,
					sport: broadcast.sport,
					tournamentName: broadcast.tournamentName,
					statusLabel: broadcast.centerMeta.statusLabel,
					teamAName: broadcast.teamA.name,
					teamBName: broadcast.teamB.name,
					teamAScore: broadcast.teamA.primaryText,
					teamBScore: broadcast.teamB.primaryText,
					teamASecondary: broadcast.teamA.secondaryText,
					teamBSecondary: broadcast.teamB.secondaryText,
					teamALogo: broadcast.teamA.logoUrl,
					teamBLogo: broadcast.teamB.logoUrl,
					venueName: broadcast.venueName,
					shareUrl: buildMatchUrl(broadcast.id)
				}
			})
		]
	});
}
// src/components/engagement/MatchReportModal.tsx
var REPORT_CATEGORIES = [
	{
		value: "STREAM_DOWN",
		label: "Video Stream Not Playing / Down"
	},
	{
		value: "WRONG_SCORE",
		label: "Incorrect Scoreboard / Match Info"
	},
	{
		value: "AUDIO_VIDEO_ISSUE",
		label: "Audio / Video Sync or Quality Issue"
	},
	{
		value: "CHAT_ABUSE",
		label: "Chat Abuse / Spam Report"
	},
	{
		value: "OTHER",
		label: "Other Issue"
	}
];
function MatchReportModal({ open, onClose, streamId, matchTitle }) {
	const { customerUser } = useAuth();
	const draftKey = `maidanlive_match_report_draft_${streamId}`;
	const [category, setCategory] = (0, import_react.useState)("WRONG_SCORE");
	const [description, setDescription] = (0, import_react.useState)("");
	const [reporterName, setReporterName] = (0, import_react.useState)(customerUser?.name || "");
	const [reporterEmail, setReporterEmail] = (0, import_react.useState)(customerUser?.email || "");
	const [draftRestored, setDraftRestored] = (0, import_react.useState)(false);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [submitted, setSubmitted] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!open || typeof window === "undefined") return;
		try {
			const raw = window.localStorage.getItem(draftKey);
			if (!raw) {
				setDraftRestored(false);
				return;
			}
			const parsed = JSON.parse(raw);
			if (parsed.category) setCategory(parsed.category);
			if (typeof parsed.description === "string") setDescription(parsed.description);
			if (!customerUser && typeof parsed.reporterName === "string") setReporterName(parsed.reporterName);
			if (!customerUser && typeof parsed.reporterEmail === "string") setReporterEmail(parsed.reporterEmail);
			setDraftRestored(Boolean(parsed.description && parsed.description.trim()));
		} catch {
			setDraftRestored(false);
		}
	}, [
		open,
		draftKey,
		customerUser
	]);
	(0, import_react.useEffect)(() => {
		if (!open || submitted || typeof window === "undefined") return;
		try {
			if (description.trim() || reporterName.trim() || reporterEmail.trim()) {
				const draft = {
					category,
					description,
					reporterName,
					reporterEmail
				};
				window.localStorage.setItem(draftKey, JSON.stringify(draft));
			} else window.localStorage.removeItem(draftKey);
		} catch {}
	}, [
		open,
		submitted,
		draftKey,
		category,
		description,
		reporterName,
		reporterEmail
	]);
	async function handleSubmit(e) {
		e.preventDefault();
		if (!description.trim()) {
			setError("Please describe the issue before submitting.");
			return;
		}
		const cleanEmail = reporterEmail.trim();
		if (!customerUser && cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
			setError("Please enter a valid email address.");
			return;
		}
		try {
			setSubmitting(true);
			setError(null);
			await platformOpsService.submitIssueReport(streamId, {
				category,
				description: description.trim(),
				reporterName: customerUser?.name || reporterName.trim() || void 0,
				reporterEmail: customerUser?.email || cleanEmail || void 0
			}, Boolean(customerUser));
			setSubmitted(true);
			setDescription("");
			setDraftRestored(false);
			try {
				window.localStorage.removeItem(draftKey);
			} catch {}
		} catch (err) {
			setError(extractApiError(err, "Unable to submit issue report."));
		} finally {
			setSubmitting(false);
		}
	}
	function handleClose() {
		setSubmitted(false);
		setError(null);
		onClose();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose: handleClose,
		title: "Report an Issue",
		subtitle: matchTitle,
		maxWidthClass: "max-w-md",
		children: submitted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-5 h-5 text-emerald-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-sm text-emerald-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold",
						children: "Issue report submitted"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-emerald-800 mt-1",
						children: "Our broadcast operations team has received your report and will review it promptly."
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "sticky bottom-0 -mx-5 -mb-5 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-slate-200 flex justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: handleClose,
					className: "min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer",
					children: "Done"
				})
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-3.5",
			children: [
				draftRestored && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Unsent draft restored" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setDescription("");
							setCategory("WRONG_SCORE");
							setDraftRestored(false);
							try {
								window.localStorage.removeItem(draftKey);
							} catch {}
						},
						className: "font-bold text-[#EA580C] hover:underline cursor-pointer",
						children: "Discard"
					})]
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700",
					children: error
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-semibold text-slate-700 mb-1",
					children: "Issue Category"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					value: category,
					onChange: (e) => setCategory(e.target.value),
					className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900",
					children: REPORT_CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: c.value,
						children: c.label
					}, c.value))
				})] }),
				!customerUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-600 mb-1",
						children: "Your Name (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						maxLength: 120,
						value: reporterName,
						onChange: (e) => setReporterName(e.target.value),
						placeholder: "Viewer",
						className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-600 mb-1",
						children: "Email (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "email",
						maxLength: 160,
						value: reporterEmail,
						onChange: (e) => setReporterEmail(e.target.value),
						placeholder: "you@example.com",
						className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: ["Details ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-red-600",
							children: "*"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						maxLength: 1e3,
						required: true,
						value: description,
						onChange: (e) => setDescription(e.target.value),
						placeholder: "Briefly explain what looks wrong or isn't working...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] text-slate-400 text-right mt-0.5 font-mono tabular-nums",
						children: [description.length, "/1000"]
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 -mx-5 -mb-5 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-slate-200 flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: handleClose,
						className: "min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "submit",
						disabled: submitting,
						className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitting ? "Submitting..." : "Submit Report" })]
					})]
				})
			]
		})
	});
}
// src/pages/customer/LiveMatchDetailPage.tsx
function LiveMatchDetailPage() {
	const { id } = useParams();
	const [searchParams] = useSearchParams();
	const wantsReplay = searchParams.get("mode") === "replay";
	const urlStartParam = Number(searchParams.get("start"));
	const isOnline = useOnlineStatus();
	const { isDarkArena } = useCustomerTheme();
	const { t } = useLanguage();
	const queryClient = useQueryClient();
	const { scope } = useViewerScope();
	const { customerUser, adminUser, customerLoading, adminLoading } = useAuth();
	const isAuthenticated = Boolean(customerUser || adminUser);
	const authLoading = customerLoading || adminLoading;
	const authKey = `${customerUser?.id || ""}:${adminUser?.id || ""}`;
	const { stream, setStream, switchingBanner } = useLiveStream(id, authKey, { skipInitialFetch: true });
	const { score, setScore, history, setHistory, setLoading: setScoreLoading, connected, resyncing } = useScoreboard(id, {
		skipInitialFetch: true,
		onViewerCountUpdated: (viewers, visibility) => {
			setStream((prev) => prev ? {
				...prev,
				activeViewers: viewers,
				viewerCountVisibility: visibility || prev.viewerCountVisibility
			} : prev);
		}
	});
	const matchDetailQuery = useMatchDetailQuery(id);
	const detailCacheKey = id ? `match_detail_${id}_${isAuthenticated ? "auth" : "pub"}` : "";
	const initialLocalCachedRef = (0, import_react.useRef)(null);
	if (initialLocalCachedRef.current === null && !matchDetailQuery.data && detailCacheKey) initialLocalCachedRef.current = getCachedViewerData(detailCacheKey, 18e4);
	const effectiveInitialBundle = matchDetailQuery.data || initialLocalCachedRef.current;
	const [detailLoading, setDetailLoading] = (0, import_react.useState)(Boolean(id) && !effectiveInitialBundle?.stream);
	const [detailError, setDetailError] = (0, import_react.useState)(null);
	const [highlights, setHighlights] = (0, import_react.useState)(() => effectiveInitialBundle?.highlights || []);
	const [sponsorOverlays, setSponsorOverlays] = (0, import_react.useState)(() => effectiveInitialBundle?.sponsorOverlays || []);
	const [publicSponsors, setPublicSponsors] = (0, import_react.useState)(() => effectiveInitialBundle?.publicSponsors || []);
	const [matchStats, setMatchStats] = (0, import_react.useState)(() => effectiveInitialBundle?.playerStats || []);
	const [lineupPlayers, setLineupPlayers] = (0, import_react.useState)(() => effectiveInitialBundle?.lineupPlayers || {
		teamA: [],
		teamB: []
	});
	const [upcomingFixtures, setUpcomingFixtures] = (0, import_react.useState)(() => effectiveInitialBundle?.upcomingFixtures || []);
	const [startSeconds, setStartSeconds] = (0, import_react.useState)(Number.isFinite(urlStartParam) && urlStartParam > 0 ? Math.floor(urlStartParam) : null);
	const [jumpKey, setJumpKey] = (0, import_react.useState)(0);
	const [reportOpen, setReportOpen] = (0, import_react.useState)(false);
	const sessionKeyRef = (0, import_react.useRef)("");
	const seededStreamRef = (0, import_react.useRef)(false);
	const trackedSponsorsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	useScrollRestoration(`live-match-${id || ""}`, { ready: !detailLoading });
	const applyBundle = (0, import_react.useCallback)((bundle, fromCache = false) => {
		setStream((prev) => {
			if (!prev) return bundle.stream;
			if (fromCache) return prev;
			const freshOverlay = prev.overlayConfig || bundle.stream.overlayConfig ? pickFresherOverlayConfig(prev.overlayConfig, bundle.stream.overlayConfig) : void 0;
			const keepPrevYoutubeToggle = prev.overlayConfig && bundle.stream.overlayConfig && !isIncomingOverlayConfigNewer(prev.overlayConfig, bundle.stream.overlayConfig);
			return {
				...prev,
				...bundle.stream,
				...freshOverlay ? { overlayConfig: freshOverlay } : {},
				...keepPrevYoutubeToggle ? { showScoreboardOnYoutube: prev.showScoreboardOnYoutube } : {}
			};
		});
		setScore((prev) => pickFresherScore(prev, bundle.score));
		setHistory((prev) => fromCache && prev.length > 0 ? prev : bundle.history || []);
		setHighlights(bundle.highlights || []);
		setSponsorOverlays(bundle.sponsorOverlays || []);
		setPublicSponsors(bundle.publicSponsors || []);
		setMatchStats(bundle.playerStats || []);
		setLineupPlayers(bundle.lineupPlayers || {
			teamA: [],
			teamB: []
		});
		setUpcomingFixtures(bundle.upcomingFixtures || []);
		setScoreLoading(false);
	}, [
		setStream,
		setScore,
		setHistory,
		setScoreLoading
	]);
	(0, import_react.useEffect)(() => {
		if (!id || seededStreamRef.current) return;
		if (effectiveInitialBundle?.stream) {
			seededStreamRef.current = true;
			applyBundle(effectiveInitialBundle, true);
			setDetailLoading(false);
		}
	}, [
		id,
		effectiveInitialBundle,
		applyBundle
	]);
	(0, import_react.useEffect)(() => {
		if (!id || !matchDetailQuery.data?.stream) return;
		const bundle = matchDetailQuery.data;
		applyBundle(bundle, false);
		setDetailError(null);
		setDetailLoading(false);
		if (detailCacheKey) setCachedViewerData(detailCacheKey, bundle);
		(bundle.publicSponsors || []).forEach((sp) => {
			if (!trackedSponsorsRef.current.has(sp.id)) {
				trackedSponsorsRef.current.add(sp.id);
				platformOpsService.trackSponsorImpression(sp.id);
			}
		});
	}, [
		id,
		matchDetailQuery.data,
		matchDetailQuery.dataUpdatedAt,
		detailCacheKey,
		applyBundle
	]);
	(0, import_react.useEffect)(() => {
		if (!id) {
			setDetailLoading(false);
			return;
		}
		if (matchDetailQuery.isError && !stream && !effectiveInitialBundle?.stream) {
			setDetailError(extractApiError(matchDetailQuery.error, "Unable to load match stream details."));
			setDetailLoading(false);
		} else if (!matchDetailQuery.isLoading && !matchDetailQuery.data && !effectiveInitialBundle) setDetailLoading(false);
	}, [
		id,
		matchDetailQuery.isError,
		matchDetailQuery.isLoading,
		matchDetailQuery.error,
		matchDetailQuery.data,
		stream,
		effectiveInitialBundle
	]);
	const refreshMatchDetail = (0, import_react.useCallback)(async () => {
		if (!id) return;
		try {
			const res = await matchDetailQuery.refetch();
			if (res.data) {
				applyBundle(res.data, false);
				if (detailCacheKey) setCachedViewerData(detailCacheKey, res.data);
			}
		} catch {}
	}, [
		id,
		matchDetailQuery,
		detailCacheKey,
		applyBundle
	]);
	usePullToRefresh(refreshMatchDetail);
	(0, import_react.useEffect)(() => {
		if (!id) return;
		const socket = getSocketClient();
		const refreshHighlights = (payload) => {
			if (payload?.streamId === id && isAuthenticated) engagementService.listHighlights(id).then((list) => {
				setHighlights(list);
				queryClient.setQueryData(queryKeys.matchDetail(id, scope), (prev) => prev ? {
					...prev,
					highlights: list
				} : prev);
			}).catch(() => {});
		};
		const refreshSponsors = (payload) => {
			if (payload?.streamId === id) platformOpsService.listLiveSponsorOverlays(id).then((overlays) => {
				setSponsorOverlays(overlays);
				queryClient.setQueryData(queryKeys.matchDetail(id, scope), (prev) => prev ? {
					...prev,
					sponsorOverlays: overlays
				} : prev);
			}).catch(() => {});
		};
		socket.on("highlight:created", refreshHighlights);
		socket.on("highlight:updated", refreshHighlights);
		socket.on("highlight:deleted", refreshHighlights);
		socket.on("sponsor:updated", refreshSponsors);
		return () => {
			socket.off("highlight:created", refreshHighlights);
			socket.off("highlight:updated", refreshHighlights);
			socket.off("highlight:deleted", refreshHighlights);
			socket.off("sponsor:updated", refreshSponsors);
		};
	}, [
		id,
		isAuthenticated,
		queryClient,
		scope
	]);
	(0, import_react.useEffect)(() => {
		if (!stream?.id) return;
		const title = stream.matchTitle || (stream.teamAName && stream.teamBName ? `${stream.teamAName} vs ${stream.teamBName}` : "Live Match");
		recentlyWatchedStore.recordMatch({
			id: stream.id,
			title,
			teamAName: stream.teamAName || "Team A",
			teamBName: stream.teamBName || "Team B",
			sport: stream.gameName || score?.sportType || "Other",
			status: stream.status,
			tournamentName: stream.tournamentName
		});
	}, [
		stream?.id,
		stream?.matchTitle,
		stream?.teamAName,
		stream?.teamBName,
		stream?.gameName,
		stream?.status,
		stream?.tournamentName,
		score?.sportType
	]);
	(0, import_react.useEffect)(() => {
		if (!id || !stream) return;
		if (!sessionKeyRef.current) sessionKeyRef.current = `ml_${id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const mode = wantsReplay && stream.replayPublished ? "REPLAY" : stream.status === "LIVE" ? "LIVE" : "PREVIEW";
		platformOpsService.trackViewerSession({
			liveStreamId: id,
			sessionKey: sessionKeyRef.current,
			mode,
			watchSecondsDelta: 0
		}).catch(() => {});
		const existingProgress = recentlyWatchedStore.getMatches().find((m) => m.id === id)?.progressPercent ?? 8;
		let watchedTicks = 0;
		const timer = window.setInterval(() => {
			if (document.visibilityState === "visible") {
				watchedTicks += 1;
				recentlyWatchedStore.updateMatchProgress(id, Math.min(98, existingProgress + watchedTicks * 4), watchedTicks * 20);
				platformOpsService.trackViewerSession({
					liveStreamId: id,
					sessionKey: sessionKeyRef.current,
					mode,
					watchSecondsDelta: 20
				}).catch(() => {});
			}
		}, 2e4);
		return () => window.clearInterval(timer);
	}, [
		id,
		stream?.id,
		stream?.status,
		stream?.replayPublished,
		wantsReplay
	]);
	const handleJumpHighlight = (0, import_react.useCallback)((sec) => {
		if (!isAuthenticated) return;
		setStartSeconds(sec);
		setJumpKey((k) => k + 1);
	}, [isAuthenticated]);
	const handleOpenReport = (0, import_react.useCallback)(() => {
		setReportOpen(true);
	}, []);
	if (detailLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-3 sm:px-6 lg:px-[2em] py-4 sm:py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPageSkeleton, {})
	});
	if (detailError || !stream) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-4",
		children: !isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: refreshMatchDetail }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
			title: t("liveMatch.loadError", "Unable to load live stream"),
			message: detailError || "Live stream not found.",
			onRetry: refreshMatchDetail
		})
	});
	const displayTitle = stream.matchTitle || (stream.teamAName && stream.teamBName ? `${stream.teamAName} vs ${stream.teamBName}` : stream.teamAName || stream.teamBName || "MaidanLive Match Broadcast");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-0 lg:px-[2em] py-0 lg:py-6 space-y-3 sm:space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveBroadcastView, {
			stream,
			score,
			history,
			connected,
			resyncing,
			highlights,
			sponsorOverlays,
			prefetchedDetailBundle: true,
			initialPublicSponsors: publicSponsors,
			initialMatchStats: matchStats,
			initialLineupPlayers: lineupPlayers,
			initialUpcomingFixtures: upcomingFixtures,
			wantsReplay,
			startSeconds,
			jumpKey,
			switchingBanner,
			isAuthenticated,
			authLoading,
			onJumpHighlight: handleJumpHighlight,
			onOpenReport: handleOpenReport
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchReportModal, {
			open: reportOpen,
			onClose: () => setReportOpen(false),
			streamId: stream.id,
			matchTitle: displayTitle
		})]
	});
}
export { LiveMatchDetailPage };
