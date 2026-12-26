const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/GraphicsStudioEditor-C4gz3lym.js","assets/rolldown-runtime-IU03mCrw.js","assets/icons-vendor-BrH_wgPl.js","assets/ClearableNumberInput-9sl_8Yau.js","assets/react-vendor-jU9SdhP0.js","assets/broadcastGraphicsService-se5n3j8f.js","assets/httpClient-DDeKIgOY.js","assets/dist-CFkD9yQB.js","assets/obsLayoutGeometry-CAoKVmTw.js","assets/index-qbwMYAnc.js","assets/maidanNativePlugin-DM3P7zRJ.js","assets/permissionService-SvsZlVYQ.js","assets/QueryClientProvider-DWxwSZOq.js","assets/useAuth-GOldhoGN.js","assets/platformOpsService-YNQKld8F.js","assets/dedupe-BJFKg7vu.js","assets/communityService-Df31C-LT.js","assets/socketClient-DkPELn5k.js","assets/media-vendor-DdYr1Q45.js","assets/queryKeys-soaF7rxF.js","assets/imageCache-BtfK9BUu.js","assets/imageOptimize-CM4IdrI7.js","assets/LanguageContext-Db6ZSFJJ.js","assets/CustomerThemeContext-B71lyaxd.js","assets/liveStreamService-DA9mJbO2.js","assets/activeMatchSelection-C0xs_aRD.js","assets/youtube-9rLgtghM.js","assets/ui-vendor-BJa1GZWm.js","assets/useEnvAssets-DVi7RE78.js","assets/live_broadcasts_hero_branded_1798034995121-DXEYSKxt.js","assets/cricketScoring-C4pU0HTA.js","assets/KabaddiAnimations-BRNSeMJ_.js","assets/volleyballScoring-CIjS47Ym.js","assets/AnimatePresence-LTdkCm5T.js","assets/AppImage-BqjOXrmq.js","assets/fileAndShareService-YtZAx3M0.js","assets/definitions-CNm_Q92W.js","assets/useQuery-D7AyWc7o.js","assets/reelService-Bt2W9BTb.js","assets/useAuthScope-DJGmB7Di.js","assets/entityService-C8057SqB.js","assets/sports-lzkNNMOk.js","assets/VideoThumbnail-DYxrY-8E.js","assets/mediaProcessing-BWzO9SPc.js","assets/smartTabScroll-CW_gIuob.js","assets/haptics-DdpXvzSq.js","assets/shareUrl-DbZ8Pzn8.js","assets/useOutsideClick-CMFbZ9ND.js","assets/MediaGalleryCarousel-Dm8GhLmm.js","assets/CommentsSheetModal-B_zeWhTx.js","assets/index-Bo6kujUC.css","assets/ConfirmDialog-CE4nGXKF.js"])))=>i.map(i=>d[i]);
import { a as __toESM, r as __exportAll } from "./rolldown-runtime-IU03mCrw.js";
import { $ as SlidersVertical, $i as require_react, $n as Grid3x3, $t as MonitorPlay, At as Plus, B as Terminal, Bi as ArrowRightLeft, Bt as Pause, Cn as LoaderCircle, Cr as ExternalLink, Dt as Radio, E as Tv, Ei as BookOpen, Ft as PictureInPicture2, G as Star, Gn as History, In as Keyboard, Ir as Copy, J as Sparkles, K as Square, Li as ArrowUp, Ln as KeyRound, Mi as BatteryCharging, Mt as Play, Ni as Ban, Nn as Layers, O as TriangleAlert, Oi as BellRing, Or as Download, Ot as QrCode, Pn as Laptop, Pr as Cpu, Q as SlidersHorizontal, Qi as Activity, S as Unplug, Sr as EyeOff, Tn as ListVideo, Ui as ArrowDown, Vi as ArrowLeft, Wr as Clock, Xr as CircleX, Yr as Circle, Z as Smartphone, Zr as CircleStop, Zt as Monitor, _r as Film, a as X, ai as ChevronUp, at as Shield, b as UserCheck, bn as Lock, bt as RotateCcw, ci as ChevronDown, d as Volume2, dt as Settings, er as Grid2x2, et as SkipForward, f as Video, ht as Search, i as Youtube, j as Trash2, jn as LayoutGrid, jt as PlugZap, kn as LayoutTemplate, li as Check, mi as Camera, nn as Mic, o as Wifi, oi as ChevronRight, ot as ShieldCheck, pn as Maximize2, pt as Server, r as Zap, ri as CircleCheck, rn as MicOff, s as WifiOff, st as ShieldAlert, un as Megaphone, wt as RefreshCw, xn as LockOpen, xr as Eye, yi as CalendarClock, zr as Columns2, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, f as useSearchParams, l as useLocation, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { i as saveTextDownload } from "./fileAndShareService-YtZAx3M0.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { t as obsStudioService } from "./obsStudioService-ijHJN0cB.js";
import { t as broadcastGraphicsService } from "./broadcastGraphicsService-se5n3j8f.js";
import { b as getBackendOrigin, p as extractApiError, w as resolveApiUrl, x as getPublicWebOrigin } from "./httpClient-DDeKIgOY.js";
import { t as useObsStudio } from "./useObsStudio-DkIS_7Fn.js";
import { A as EmptyState, An as SPONSOR_AD_TIMING_BOUNDS, Bt as JioHotstarFullScoreboard, Cn as OVERLAY_POSITIONS, Fr as dispatchTabChangedEvent, Gt as SPONSOR_TRANSITION_OPTIONS, Hn as resolveEffectiveOverlayConfig, Ht as TimeoutFullscreenSponsorAd, Ir as useBroadcastPreview, Jt as HotstarBroadcastOverlay, Ln as mergeOverlayConfigPatch, Lr as useLiveMonitor, Lt as offlineScoreQueue, Mn as TIMEOUT_AD_POSITIONS, Nr as usePullToRefresh, P as TableSkeleton, Qt as require_browser, Rt as resolveMatchTimeoutState, Sr as LiveStreamPlayer, Un as resolveScoreboardVisibilityDecision, Ut as BroadcastSponsorAdBanner, Wt as SPONSOR_ANIMATION_OPTIONS, Xt as BroadcastEventAnimationLayer, bn as FULL_SCOREBOARD_STYLES, d as Modal, jn as TIMEOUT_AD_LAYOUTS, jt as FeedbackBanner, kn as SCOREBOARD_STYLES, sn as BroadcastBrandLogoBug, t as CONTROL_ROOM_STATUS_EVENT, wr as useScoreboard, zn as normalizeOverlayConfig, zt as resolveTimeoutOverlayDecision } from "./index-qbwMYAnc.js";
import { t as AnimatePresence } from "./AnimatePresence-LTdkCm5T.js";
import { i as getLayoutSlotCount, l as formatSlotRemainingLabel, o as ObsGraphicsLayer, r as computeObsLayoutBoxes, s as ScaledGraphicsPreviewFrame, t as LAYOUT_METADATA } from "./obsLayoutGeometry-CAoKVmTw.js";
import { _ as frame, f as motion, h as nodeGroup, x as LayoutGroupContext, y as useIsomorphicLayoutEffect } from "./ui-vendor-BJa1GZWm.js";
import { a as normalizePreviewFit, c as resolveCameraOrientationSummary, i as normalizeOrientationMode, n as getPreviewMediaStyles, o as parseOrientationDegrees, s as resolveCameraLiveWebUrl, t as detectFrameActiveContentOrientation } from "./obsTransformGeometry-DYAAJzno.js";
import { a as isMatchPubliclyLive, n as deriveSeparatedBroadcastStatuses, r as hasStreamOutputReady, t as deriveControlRoomSteps } from "./broadcastWorkflow-DFaWK312.js";
import { t as extractYouTubeVideoId } from "./youtube-9rLgtghM.js";
import { a as setStickyMatchId, i as resolveStickyOrPreferredMatch, n as clearStickyMatchId } from "./activeMatchSelection-C0xs_aRD.js";
import { t as MultiCamSplitBorders } from "./MultiCamSplitBorders-BjFPn4eO.js";
import { t as useBroadcastEventQueue } from "./useBroadcastEventQueue-BdBcGPfw.js";
import { n as QuickLiveScoreControls, t as RealtimeDiagnosticsDrawer } from "./RealtimeDiagnosticsDrawer-BsCdl5vB.js";
import { t as ClearableNumberInput } from "./ClearableNumberInput-9sl_8Yau.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CE4nGXKF.js";
import { t as MatchSetupFormModal } from "./MatchSetupFormModal-CVp_D0A3.js";
import { r as __vitePreload } from "./maidanNativePlugin-DM3P7zRJ.js";
// node_modules/framer-motion/dist/es/context/DeprecatedLayoutGroupContext.mjs
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
/**
* Note: Still used by components generated by old versions of Framer
*
* @deprecated
*/
var DeprecatedLayoutGroupContext = (0, import_react.createContext)(null);
// node_modules/framer-motion/dist/es/utils/use-is-mounted.mjs
function useIsMounted() {
	const isMounted = (0, import_react.useRef)(false);
	useIsomorphicLayoutEffect(() => {
		isMounted.current = true;
		return () => {
			isMounted.current = false;
		};
	}, []);
	return isMounted;
}
// node_modules/framer-motion/dist/es/utils/use-force-update.mjs
function useForceUpdate() {
	const isMounted = useIsMounted();
	const [forcedRenderCount, setForcedRenderCount] = (0, import_react.useState)(0);
	const forceRender = (0, import_react.useCallback)(() => {
		isMounted.current && setForcedRenderCount(forcedRenderCount + 1);
	}, [forcedRenderCount]);
	return [(0, import_react.useCallback)(() => frame.postRender(forceRender), [forceRender]), forcedRenderCount];
}
// node_modules/framer-motion/dist/es/components/LayoutGroup/index.mjs
var import_jsx_runtime = require_jsx_runtime();
var shouldInheritGroup = (inherit) => inherit === true;
var shouldInheritId = (inherit) => shouldInheritGroup(inherit === true) || inherit === "id";
var LayoutGroup = ({ children, id, inherit = true }) => {
	const layoutGroupContext = (0, import_react.useContext)(LayoutGroupContext);
	const deprecatedLayoutGroupContext = (0, import_react.useContext)(DeprecatedLayoutGroupContext);
	const [forceRender, key] = useForceUpdate();
	const context = (0, import_react.useRef)(null);
	const upstreamId = layoutGroupContext.id || deprecatedLayoutGroupContext;
	if (context.current === null) {
		if (shouldInheritId(inherit) && upstreamId) id = id ? upstreamId + "-" + id : upstreamId;
		context.current = {
			id,
			group: shouldInheritGroup(inherit) ? layoutGroupContext.group || nodeGroup() : nodeGroup()
		};
	}
	const memoizedContext = (0, import_react.useMemo)(() => ({
		...context.current,
		forceRender
	}), [key]);
	return (0, import_jsx_runtime.jsx)(LayoutGroupContext.Provider, {
		value: memoizedContext,
		children
	});
};
// src/utils/broadcastGraphicsTemplates.ts
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var GRAPHICS_RESOLUTION_PRESETS = [
	{
		id: "1920x1080",
		label: "1920 × 1080 (Full HD 16:9)",
		width: 1920,
		height: 1080
	},
	{
		id: "1280x720",
		label: "1280 × 720 (HD 16:9)",
		width: 1280,
		height: 720
	},
	{
		id: "1080x1920",
		label: "1080 × 1920 (Vertical 9:16)",
		width: 1080,
		height: 1920
	}
];
var GRAPHICS_DURATION_PRESETS = [
	{
		label: "Permanent",
		seconds: 0
	},
	{
		label: "5s",
		seconds: 5
	},
	{
		label: "10s",
		seconds: 10
	},
	{
		label: "15s",
		seconds: 15
	},
	{
		label: "30s",
		seconds: 30
	},
	{
		label: "60s",
		seconds: 60
	}
];
var GRAPHICS_ENTRY_ANIMATIONS = [
	{
		id: "none",
		label: "None (Instant)"
	},
	{
		id: "fade-in",
		label: "Fade In"
	},
	{
		id: "slide-left",
		label: "Slide In Left"
	},
	{
		id: "slide-right",
		label: "Slide In Right"
	},
	{
		id: "slide-top",
		label: "Slide In Top"
	},
	{
		id: "slide-bottom",
		label: "Slide In Bottom"
	},
	{
		id: "zoom-in",
		label: "Zoom In"
	},
	{
		id: "zoom-out",
		label: "Zoom Out Entry"
	},
	{
		id: "pop-in",
		label: "Pop In"
	},
	{
		id: "bounce-in",
		label: "Bounce In"
	},
	{
		id: "rotate-in",
		label: "Rotate In"
	},
	{
		id: "flip-in",
		label: "3D Flip In"
	},
	{
		id: "blur-in",
		label: "Blur In"
	}
];
var GRAPHICS_EXIT_ANIMATIONS = [
	{
		id: "none",
		label: "None (Instant)"
	},
	{
		id: "fade-out",
		label: "Fade Out"
	},
	{
		id: "slide-out-left",
		label: "Slide Out Left"
	},
	{
		id: "slide-out-right",
		label: "Slide Out Right"
	},
	{
		id: "slide-out-top",
		label: "Slide Out Top"
	},
	{
		id: "slide-out-bottom",
		label: "Slide Out Bottom"
	},
	{
		id: "zoom-out",
		label: "Zoom Out"
	},
	{
		id: "pop-out",
		label: "Pop Out"
	},
	{
		id: "rotate-out",
		label: "Rotate Out"
	},
	{
		id: "blur-out",
		label: "Blur Out"
	}
];
var GRAPHICS_CONTINUOUS_ANIMATIONS = [
	{
		id: "none",
		label: "None (Static)"
	},
	{
		id: "pulse",
		label: "Pulse"
	},
	{
		id: "float",
		label: "Float"
	},
	{
		id: "glow",
		label: "Glow"
	},
	{
		id: "blink",
		label: "Blink"
	},
	{
		id: "shake",
		label: "Subtle Shake"
	},
	{
		id: "rotate-loop",
		label: "Rotate Loop"
	},
	{
		id: "marquee",
		label: "Marquee Scroll"
	},
	{
		id: "bounce",
		label: "Bounce"
	}
];
[...GRAPHICS_ENTRY_ANIMATIONS];
var GRAPHICS_EASING_OPTIONS = [
	{
		id: "cubic-bezier(0.16, 1, 0.3, 1)",
		label: "Smooth Broadcast"
	},
	{
		id: "cubic-bezier(0.22, 1, 0.36, 1)",
		label: "Snappy Ease Out"
	},
	{
		id: "cubic-bezier(0.34, 1.56, 0.64, 1)",
		label: "Spring Overshoot"
	},
	{
		id: "ease-in-out",
		label: "Ease In-Out"
	},
	{
		id: "ease-out",
		label: "Ease Out"
	},
	{
		id: "linear",
		label: "Linear"
	}
];
var GRAPHICS_FONT_FAMILIES = [
	{
		id: "\"Outfit\", sans-serif",
		label: "Outfit (Broadcast Display)"
	},
	{
		id: "\"Plus Jakarta Sans\", sans-serif",
		label: "Plus Jakarta Sans"
	},
	{
		id: "\"Barlow Condensed\", \"Outfit\", sans-serif",
		label: "Barlow Condensed (Sports)"
	},
	{
		id: "\"Oswald\", \"Outfit\", sans-serif",
		label: "Oswald (Headline)"
	},
	{
		id: "\"Antonio\", \"Oswald\", sans-serif",
		label: "Antonio (Bold Athletic)"
	},
	{
		id: "\"Archivo\", sans-serif",
		label: "Archivo (Clean Pro)"
	},
	{
		id: "\"JetBrains Mono\", monospace",
		label: "JetBrains Mono (Score/Data)"
	},
	{
		id: "\"Playfair Display\", Georgia, serif",
		label: "Playfair Display (Editorial)"
	},
	{
		id: "\"Noto Sans Devanagari\", \"Plus Jakarta Sans\", sans-serif",
		label: "Noto Sans Devanagari (Hindi)"
	}
];
var GRAPHICS_LAYOUT_PRESETS = [
	{
		id: "top_banner",
		label: "Top Banner",
		description: "Centered horizontal sponsor bar along the top safe area",
		rect: (cw, _ch) => ({
			x: Math.round(cw * .14),
			y: 40,
			width: Math.round(cw * .72),
			height: 112
		})
	},
	{
		id: "bottom_banner",
		label: "Bottom Banner",
		description: "Clean sponsor strip anchored along the lower edge",
		rect: (cw, ch) => ({
			x: Math.round(cw * .12),
			y: ch - 160,
			width: Math.round(cw * .76),
			height: 112
		})
	},
	{
		id: "sponsor_lower_third",
		label: "Sponsor Lower Third",
		description: "Broadcast lower-third left-aligned brand card",
		rect: (_cw, ch) => ({
			x: 72,
			y: ch - 230,
			width: 820,
			height: 156
		})
	},
	{
		id: "top_left_sponsor",
		label: "Top Left Sponsor",
		description: "Compact sponsor bug in the top-left safe zone",
		rect: () => ({
			x: 64,
			y: 52,
			width: 420,
			height: 116
		})
	},
	{
		id: "top_right_sponsor",
		label: "Top Right Sponsor",
		description: "Compact sponsor bug in the top-right safe zone",
		rect: (cw) => ({
			x: cw - 484,
			y: 52,
			width: 420,
			height: 116
		})
	},
	{
		id: "bottom_left_sponsor",
		label: "Bottom Left Sponsor",
		description: "Corner sponsor card in the bottom-left safe area",
		rect: (_cw, ch) => ({
			x: 64,
			y: ch - 180,
			width: 440,
			height: 120
		})
	},
	{
		id: "bottom_right_sponsor",
		label: "Bottom Right Sponsor",
		description: "Corner sponsor + QR card in the bottom-right safe area",
		rect: (cw, ch) => ({
			x: cw - 504,
			y: ch - 180,
			width: 440,
			height: 120
		})
	},
	{
		id: "center_promo_banner",
		label: "Center Promotional Banner",
		description: "Break/timeout center stage promotional slate",
		rect: (cw, ch) => ({
			x: Math.round((cw - 1120) / 2),
			y: Math.round((ch - 320) / 2),
			width: Math.min(1120, cw - 120),
			height: 320
		})
	},
	{
		id: "floating_ad",
		label: "Floating Advertisement",
		description: "Elevated floating sponsor badge cleanly clear of center action",
		rect: (cw, _ch) => ({
			x: cw - 440,
			y: 180,
			width: 376,
			height: 220
		})
	},
	{
		id: "corner_logo",
		label: "Corner Logo",
		description: "Watermarked corner brand mark (top-right)",
		rect: (cw) => ({
			x: cw - 240,
			y: 52,
			width: 176,
			height: 110
		})
	},
	{
		id: "side_ad",
		label: "Side Advertisement",
		description: "Vertical L-bar or right-hand promotional rail",
		rect: (cw, ch) => ({
			x: cw - 360,
			y: 120,
			width: 300,
			height: Math.max(420, ch - 300)
		})
	},
	{
		id: "full_width_banner",
		label: "Full Width Banner",
		description: "Edge-to-edge broadcast ticker / sponsorship strip",
		rect: (cw, ch) => ({
			x: 0,
			y: ch - 120,
			width: cw,
			height: 120
		})
	},
	{
		id: "custom_position",
		label: "Custom Position",
		description: "Free coordinate placement anywhere on the canvas",
		rect: (cw, ch) => ({
			x: Math.round((cw - 640) / 2),
			y: Math.round(ch * .68),
			width: 640,
			height: 140
		})
	},
	{
		id: "custom_size",
		label: "Custom Size",
		description: "Freely sized canvas composition",
		rect: (cw, ch) => ({
			x: Math.round((cw - 760) / 2),
			y: Math.round((ch - 220) / 2),
			width: 760,
			height: 220
		})
	}
];
var BROADCAST_EVENT_TRIGGERS = [
	{
		trigger: "MATCH_STARTING",
		label: "Match Starting",
		sportHint: "All Sports",
		defaultCooldown: 60
	},
	{
		trigger: "FIRST_HALF",
		label: "First Half",
		sportHint: "Football / Kabaddi",
		defaultCooldown: 45
	},
	{
		trigger: "SECOND_HALF",
		label: "Second Half",
		sportHint: "Football / Kabaddi",
		defaultCooldown: 45
	},
	{
		trigger: "TIMEOUT",
		label: "Timeout",
		sportHint: "All Sports",
		defaultCooldown: 20
	},
	{
		trigger: "HALF_TIME",
		label: "Half-Time",
		sportHint: "Football / Kabaddi",
		defaultCooldown: 45
	},
	{
		trigger: "MATCH_BREAK",
		label: "Match / Innings Break",
		sportHint: "Cricket / Volleyball",
		defaultCooldown: 45
	},
	{
		trigger: "FOUR",
		label: "Boundary Four (4)",
		sportHint: "Cricket",
		defaultCooldown: 12
	},
	{
		trigger: "SIX",
		label: "Maximum Six (6)",
		sportHint: "Cricket",
		defaultCooldown: 12
	},
	{
		trigger: "WICKET",
		label: "Wicket Fallen",
		sportHint: "Cricket",
		defaultCooldown: 15
	},
	{
		trigger: "ALL_OUT",
		label: "All Out",
		sportHint: "Kabaddi / Cricket",
		defaultCooldown: 20
	},
	{
		trigger: "SUPER_TACKLE",
		label: "Super Tackle",
		sportHint: "Kabaddi",
		defaultCooldown: 15
	},
	{
		trigger: "MATCH_COMPLETED",
		label: "Match Completed",
		sportHint: "All Sports",
		defaultCooldown: 60
	}
];
function makeElementId(prefix = "el") {
	return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}
function defaultAnimation(style = "slide-bottom") {
	const isContinuous = style === "pulse" || style === "bounce" || style === "marquee";
	return {
		style: isContinuous ? "fade-in" : style,
		exitStyle: "fade-out",
		continuousStyle: isContinuous ? style : "none",
		durationMs: 420,
		exitDurationMs: 340,
		delayMs: 0,
		speed: "normal",
		direction: "normal",
		easing: "cubic-bezier(0.16, 1, 0.3, 1)",
		repeatCount: 0,
		intensity: "medium",
		loop: isContinuous,
		startTrigger: isContinuous ? "continuous" : "on_enter",
		endBehavior: isContinuous ? "loop" : "hold",
		startTimeMs: 0,
		endTimeMs: null
	};
}
function createDefaultElement(type, opts) {
	const cw = opts?.canvasWidth || 1920;
	const ch = opts?.canvasHeight || 1080;
	const zIndex = opts?.zIndex ?? 10;
	if (type === "text") return {
		id: makeElementId("txt"),
		type: "text",
		layerName: opts?.layerName || "Promotional Text",
		x: Math.round(cw * .18),
		y: Math.round(ch * .78),
		width: 680,
		height: 76,
		rotation: 0,
		scaleX: 1,
		scaleY: 1,
		anchorPoint: "center",
		lockAspectRatio: false,
		opacity: 1,
		zIndex,
		visible: true,
		locked: false,
		text: "POWERED BY MAIDANLIVE SPORTS",
		fontFamily: "\"Outfit\", sans-serif",
		fontSize: 34,
		fontWeight: "800",
		fontColor: "#ffffff",
		backgroundColor: "#0f172ae6",
		backgroundOpacity: 1,
		textAlign: "center",
		verticalAlign: "middle",
		letterSpacing: 1.5,
		lineHeight: 1.2,
		wordWrap: true,
		textTransform: "none",
		textDirection: "ltr",
		borderWidth: 2,
		borderColor: "#ea580c",
		borderStyle: "solid",
		borderRadius: 12,
		paddingX: 20,
		paddingY: 12,
		shadowEnabled: true,
		shadowColor: "rgba(0,0,0,0.55)",
		shadowBlur: 18,
		shadowOffsetX: 0,
		shadowOffsetY: 6,
		animation: defaultAnimation("slide-bottom")
	};
	if (type === "image") return {
		id: makeElementId("img"),
		type: "image",
		layerName: opts?.layerName || "Sponsor Banner Image",
		x: Math.round(cw * .25),
		y: Math.round(ch * .74),
		width: 640,
		height: 160,
		rotation: 0,
		scaleX: 1,
		scaleY: 1,
		anchorPoint: "center",
		lockAspectRatio: true,
		opacity: 1,
		zIndex,
		visible: true,
		locked: false,
		src: opts?.src || "",
		objectFit: "contain",
		crop: {
			top: 0,
			right: 0,
			bottom: 0,
			left: 0
		},
		flipX: false,
		flipY: false,
		imageMask: "none",
		imageAlign: "center",
		backgroundColor: "transparent",
		backgroundOpacity: 1,
		borderWidth: 0,
		borderColor: "#ffffff",
		borderStyle: "solid",
		borderRadius: 12,
		shadowEnabled: true,
		shadowColor: "rgba(0,0,0,0.45)",
		shadowBlur: 16,
		shadowOffsetX: 0,
		shadowOffsetY: 6,
		animation: defaultAnimation("fade-in")
	};
	if (type === "logo") return {
		id: makeElementId("logo"),
		type: "logo",
		layerName: opts?.layerName || "Sponsor Logo",
		x: cw - 250,
		y: 48,
		width: 180,
		height: 120,
		rotation: 0,
		scaleX: 1,
		scaleY: 1,
		anchorPoint: "center",
		lockAspectRatio: true,
		opacity: 1,
		zIndex,
		visible: true,
		locked: false,
		src: opts?.src || "",
		objectFit: "contain",
		flipX: false,
		flipY: false,
		imageMask: "none",
		imageAlign: "center",
		logoPreset: "top-right",
		backgroundColor: "rgba(15, 23, 42, 0.85)",
		backgroundOpacity: 1,
		borderWidth: 1,
		borderColor: "rgba(255,255,255,0.2)",
		borderStyle: "solid",
		borderRadius: 14,
		paddingX: 12,
		paddingY: 12,
		shadowEnabled: true,
		shadowColor: "rgba(0,0,0,0.5)",
		shadowBlur: 20,
		shadowOffsetX: 0,
		shadowOffsetY: 6,
		animation: defaultAnimation("zoom-in")
	};
	if (type === "qr") {
		const publicOrigin = getPublicWebOrigin();
		const matchLink = opts?.matchId ? `${publicOrigin}/live/${opts.matchId}` : publicOrigin;
		return {
			id: makeElementId("qr"),
			type: "qr",
			layerName: opts?.layerName || "Sponsor QR Code",
			x: cw - 260,
			y: ch - 300,
			width: 196,
			height: 236,
			rotation: 0,
			scaleX: 1,
			scaleY: 1,
			anchorPoint: "center",
			lockAspectRatio: false,
			opacity: 1,
			zIndex,
			visible: true,
			locked: false,
			qrLinkType: opts?.matchId ? "match" : "sponsor",
			qrUrl: matchLink,
			qrFgColor: "#0f172a",
			qrBgColor: "#ffffff",
			qrCenterLogoUrl: "",
			qrCenterLogoSizePct: 22,
			qrCaption: "SCAN TO VISIT",
			qrCaptionColor: "#ffffff",
			backgroundColor: "rgba(15, 23, 42, 0.92)",
			backgroundOpacity: 1,
			borderWidth: 2,
			borderColor: "#ea580c",
			borderStyle: "solid",
			borderRadius: 14,
			paddingX: 12,
			paddingY: 12,
			shadowEnabled: true,
			shadowColor: "rgba(0,0,0,0.55)",
			shadowBlur: 20,
			shadowOffsetX: 0,
			shadowOffsetY: 8,
			animation: defaultAnimation("pop-in")
		};
	}
	if (type === "icon") return {
		id: makeElementId("ico"),
		type: "icon",
		layerName: opts?.layerName || "Broadcast Icon",
		x: Math.round(cw * .5) - 48,
		y: Math.round(ch * .5) - 48,
		width: 96,
		height: 96,
		rotation: 0,
		scaleX: 1,
		scaleY: 1,
		anchorPoint: "center",
		lockAspectRatio: true,
		opacity: 1,
		zIndex,
		visible: true,
		locked: false,
		iconName: opts?.iconName || "trophy",
		iconColor: "#ffffff",
		iconStrokeWidth: 2,
		backgroundColor: "#ea580c",
		backgroundOpacity: 1,
		borderWidth: 0,
		borderColor: "#ffffff",
		borderStyle: "solid",
		borderRadius: 18,
		paddingX: 18,
		paddingY: 18,
		shadowEnabled: true,
		shadowColor: "rgba(0,0,0,0.45)",
		shadowBlur: 18,
		shadowOffsetX: 0,
		shadowOffsetY: 6,
		animation: defaultAnimation("pop-in")
	};
	const shapeKind = opts?.shapeKind || "rounded_rect";
	const isLine = shapeKind === "line" || shapeKind === "divider";
	const isCircleOrEllipse = shapeKind === "circle" || shapeKind === "ellipse";
	const isContainer = shapeKind === "container";
	return {
		id: makeElementId("shp"),
		type: "shape",
		layerName: opts?.layerName || (shapeKind === "circle" ? "Circle Badge" : shapeKind === "ellipse" ? "Ellipse Shape" : isContainer ? "Glass Container" : isLine ? "Accent Divider" : "Background Card"),
		x: isLine ? 120 : 80,
		y: isLine ? ch - 130 : ch - 210,
		width: isLine ? 720 : shapeKind === "circle" ? 180 : 840,
		height: isLine ? 6 : shapeKind === "circle" ? 180 : 140,
		rotation: 0,
		scaleX: 1,
		scaleY: 1,
		anchorPoint: "center",
		lockAspectRatio: shapeKind === "circle",
		opacity: isContainer ? .88 : .96,
		zIndex,
		visible: true,
		locked: false,
		shapeKind,
		backgroundColor: isLine ? "#ea580c" : isContainer ? "rgba(15, 23, 42, 0.78)" : "#0f172a",
		backgroundOpacity: 1,
		gradient: {
			enabled: !isLine && !isCircleOrEllipse && !isContainer,
			from: "#0f172a",
			to: "#1e293b",
			angle: 135
		},
		borderWidth: isLine ? 0 : 2,
		borderColor: isContainer ? "rgba(255,255,255,0.28)" : "#ea580c",
		borderStyle: "solid",
		borderRadius: shapeKind === "circle" || shapeKind === "ellipse" ? 9999 : shapeKind === "rectangle" ? 0 : 16,
		shadowEnabled: !isLine,
		shadowColor: "rgba(0,0,0,0.55)",
		shadowBlur: 24,
		shadowOffsetX: 0,
		shadowOffsetY: 8,
		animation: defaultAnimation("slide-left")
	};
}
var BROADCAST_GRAPHICS_TEMPLATES = [
	{
		templateId: "tpl_minimal_sponsor_banner",
		name: "Minimal Sponsor Banner",
		description: "Sleek bottom-aligned brand bar with headline and website CTA",
		designType: "banner",
		layoutPreset: "bottom_banner",
		defaultDurationSeconds: 12,
		entryAnimation: "slide-bottom",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "rounded_rect",
					layerName: "Banner Backdrop"
				}),
				x: 340,
				y: 924,
				width: 1240,
				height: 98,
				backgroundColor: "#0f172a",
				gradient: {
					enabled: true,
					from: "#0f172ae8",
					to: "#1e293be8",
					angle: 90
				},
				borderColor: "#ea580c",
				borderWidth: 2,
				borderRadius: 14
			},
			{
				...createDefaultElement("icon", {
					zIndex: 2,
					iconName: "award",
					layerName: "Sponsor Badge Icon"
				}),
				x: 364,
				y: 943,
				width: 60,
				height: 60,
				backgroundColor: "#ea580c",
				borderRadius: 12,
				paddingX: 12,
				paddingY: 12,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Sponsor Headline"
				}),
				x: 444,
				y: 936,
				width: 820,
				height: 44,
				text: "BROADCAST POWERED BY SHARMA SPORTS",
				fontSize: 28,
				fontWeight: "800",
				fontColor: "#ffffff",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 4,
					layerName: "Website URL"
				}),
				x: 444,
				y: 978,
				width: 820,
				height: 32,
				text: "VISIT WWW.EXAMPLE.COM · OFFICIAL EQUIPMENT PARTNER",
				fontSize: 18,
				fontWeight: "600",
				fontColor: "#fb923c",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			}
		]
	},
	{
		templateId: "tpl_premium_lower_third",
		name: "Sponsor Lower Third",
		description: "High-contrast broadcast lower-third with accent bar & sponsor name",
		designType: "lower_third",
		layoutPreset: "sponsor_lower_third",
		defaultDurationSeconds: 10,
		entryAnimation: "slide-left",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "rounded_rect",
					layerName: "Lower Third Card"
				}),
				x: 72,
				y: 860,
				width: 820,
				height: 140,
				gradient: {
					enabled: true,
					from: "#090d16f2",
					to: "#1e293bf2",
					angle: 120
				},
				borderWidth: 1,
				borderColor: "rgba(255,255,255,0.2)",
				borderRadius: 16
			},
			{
				...createDefaultElement("shape", {
					zIndex: 2,
					shapeKind: "rectangle",
					layerName: "Orange Accent Strip"
				}),
				x: 72,
				y: 860,
				width: 14,
				height: 140,
				backgroundColor: "#ea580c",
				gradient: {
					enabled: false,
					from: "#ea580c",
					to: "#f97316",
					angle: 180
				},
				borderWidth: 0,
				borderRadius: 4
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Sponsor Label"
				}),
				x: 112,
				y: 878,
				width: 740,
				height: 34,
				text: "PRESENTING BROADCAST SPONSOR",
				fontSize: 18,
				fontWeight: "700",
				fontColor: "#fb923c",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				letterSpacing: 2.5,
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 4,
					layerName: "Brand Name"
				}),
				x: 112,
				y: 916,
				width: 740,
				height: 60,
				text: "APEX ATHLETICS INDIA",
				fontSize: 40,
				fontWeight: "900",
				fontColor: "#ffffff",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			}
		]
	},
	{
		templateId: "tpl_top_sponsor_banner",
		name: "Top Sponsor Banner",
		description: "Clean top-edge broadcast sponsor header bar",
		designType: "banner",
		layoutPreset: "top_banner",
		defaultDurationSeconds: 12,
		entryAnimation: "slide-top",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [{
			...createDefaultElement("shape", {
				zIndex: 1,
				shapeKind: "rounded_rect",
				layerName: "Top Header Card"
			}),
			x: 360,
			y: 34,
			width: 1200,
			height: 86,
			gradient: {
				enabled: true,
				from: "#090d16f2",
				to: "#1e293bf2",
				angle: 90
			},
			borderColor: "#ea580c",
			borderWidth: 2,
			borderRadius: 14
		}, {
			...createDefaultElement("text", {
				zIndex: 2,
				layerName: "Top Sponsor Headline"
			}),
			x: 400,
			y: 48,
			width: 1120,
			height: 56,
			text: "LIVE MATCH COVERAGE PRESENTED BY METRO BUILDERS",
			fontFamily: "\"Barlow Condensed\", \"Outfit\", sans-serif",
			fontSize: 34,
			fontWeight: "800",
			fontColor: "#ffffff",
			backgroundColor: "transparent",
			borderWidth: 0,
			textAlign: "center",
			letterSpacing: 1.5,
			paddingX: 0,
			paddingY: 0,
			shadowEnabled: false
		}]
	},
	{
		templateId: "tpl_sports_sponsor_bar",
		name: "Sports Sponsor Bar",
		description: "Compact top-right sponsor bar clear of top-left broadcast bugs",
		designType: "banner",
		layoutPreset: "top_right_sponsor",
		defaultDurationSeconds: 15,
		entryAnimation: "slide-right",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "rounded_rect",
					layerName: "Top Right Container"
				}),
				x: 1370,
				y: 44,
				width: 490,
				height: 100,
				gradient: {
					enabled: true,
					from: "#0f172af0",
					to: "#172554f0",
					angle: 90
				},
				borderColor: "#38bdf8",
				borderWidth: 2,
				borderRadius: 12
			},
			{
				...createDefaultElement("text", {
					zIndex: 2,
					layerName: "Match Partner Title"
				}),
				x: 1396,
				y: 58,
				width: 438,
				height: 38,
				text: "SPONSORED BY XYZ BUSINESS",
				fontSize: 22,
				fontWeight: "800",
				fontColor: "#ffffff",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "center",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Tagline"
				}),
				x: 1396,
				y: 98,
				width: 438,
				height: 28,
				text: "OFFICIAL TOURNAMENT PARTNER",
				fontSize: 15,
				fontWeight: "600",
				fontColor: "#38bdf8",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "center",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			}
		]
	},
	{
		templateId: "tpl_floating_sponsor_logo",
		name: "Floating Sponsor Logo",
		description: "Floating logo badge with title and soft float elevation",
		designType: "logo",
		layoutPreset: "floating_ad",
		defaultDurationSeconds: 15,
		entryAnimation: "zoom-in",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [{
			...createDefaultElement("logo", {
				zIndex: 1,
				layerName: "Sponsor Logo Frame"
			}),
			x: 1580,
			y: 160,
			width: 260,
			height: 150,
			backgroundColor: "rgba(15, 23, 42, 0.9)",
			borderColor: "#ea580c",
			borderWidth: 2,
			animation: {
				...defaultAnimation("zoom-in"),
				continuousStyle: "float"
			}
		}, {
			...createDefaultElement("text", {
				zIndex: 2,
				layerName: "Partner Caption"
			}),
			x: 1580,
			y: 318,
			width: 260,
			height: 44,
			text: "GROUND PARTNER",
			fontSize: 18,
			fontWeight: "800",
			fontColor: "#ffffff",
			backgroundColor: "#ea580c",
			borderWidth: 0,
			borderRadius: 8,
			paddingX: 10,
			paddingY: 6
		}]
	},
	{
		templateId: "tpl_corner_logo",
		name: "Corner Logo",
		description: "Clean persistent watermark logo for the top-right broadcast corner",
		designType: "logo",
		layoutPreset: "corner_logo",
		defaultDurationSeconds: 0,
		entryAnimation: "fade-in",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [{
			...createDefaultElement("logo", {
				zIndex: 1,
				layerName: "Corner Brand Watermark"
			}),
			x: 1680,
			y: 44,
			width: 180,
			height: 104,
			opacity: .9,
			backgroundColor: "rgba(15, 23, 42, 0.72)",
			borderColor: "rgba(255,255,255,0.25)",
			borderWidth: 1
		}]
	},
	{
		templateId: "tpl_qr_promotional_banner",
		name: "QR Promotional Banner",
		description: "Bottom-right promotional card paired with a live scannable QR code",
		designType: "qr",
		layoutPreset: "bottom_right_sponsor",
		defaultDurationSeconds: 20,
		entryAnimation: "pop-in",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "rounded_rect",
					layerName: "QR Promo Card BG"
				}),
				x: 1210,
				y: 800,
				width: 646,
				height: 214,
				gradient: {
					enabled: true,
					from: "#0f172af5",
					to: "#1e293bf5",
					angle: 135
				},
				borderColor: "#ea580c",
				borderWidth: 2,
				borderRadius: 16
			},
			{
				...createDefaultElement("qr", {
					zIndex: 2,
					layerName: "Promo QR Code"
				}),
				x: 1646,
				y: 814,
				width: 186,
				height: 186,
				backgroundColor: "transparent",
				borderWidth: 0,
				qrCaption: "SCAN NOW",
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Offer Headline"
				}),
				x: 1238,
				y: 830,
				width: 390,
				height: 76,
				text: "REGISTER YOUR TEAM TODAY",
				fontSize: 30,
				fontWeight: "800",
				fontColor: "#ffffff",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 4,
					layerName: "Offer Subtext"
				}),
				x: 1238,
				y: 922,
				width: 390,
				height: 60,
				text: "Scan QR to view tournament fixtures, live standings & partner offers.",
				fontSize: 18,
				fontWeight: "500",
				fontColor: "#cbd5e1",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			}
		]
	},
	{
		templateId: "tpl_full_width_ad",
		name: "Full Width Sponsor Banner",
		description: "Edge-to-edge scrolling broadcast sponsor ribbon",
		designType: "full_banner",
		layoutPreset: "full_width_banner",
		defaultDurationSeconds: 15,
		entryAnimation: "slide-bottom",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [{
			...createDefaultElement("shape", {
				zIndex: 1,
				shapeKind: "rectangle",
				layerName: "Full Width Strip"
			}),
			x: 0,
			y: 988,
			width: 1920,
			height: 92,
			gradient: {
				enabled: true,
				from: "#090d16fa",
				to: "#1e293bfa",
				angle: 90
			},
			borderColor: "#ea580c",
			borderWidth: 2,
			borderRadius: 0
		}, {
			...createDefaultElement("text", {
				zIndex: 2,
				layerName: "Scrolling Ticker Copy"
			}),
			x: 48,
			y: 1006,
			width: 1824,
			height: 54,
			text: "POWERED BY SHARMA SPORTS  ·  HYDRATION PARTNER: AQUAPURE WATER  ·  VISIT WWW.EXAMPLE.COM",
			fontSize: 28,
			fontWeight: "800",
			fontColor: "#ffffff",
			backgroundColor: "transparent",
			borderWidth: 0,
			textAlign: "center",
			paddingX: 0,
			paddingY: 0,
			shadowEnabled: false,
			animation: defaultAnimation("marquee")
		}]
	},
	{
		templateId: "tpl_tournament_sponsor",
		name: "Tournament Sponsor",
		description: "Official tournament title partner slate positioned top-center",
		designType: "banner",
		layoutPreset: "top_banner",
		defaultDurationSeconds: 15,
		entryAnimation: "slide-top",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "rounded_rect",
					layerName: "Title Bar"
				}),
				x: 420,
				y: 36,
				width: 1080,
				height: 92,
				gradient: {
					enabled: true,
					from: "#1e1b4bf2",
					to: "#0f172af2",
					angle: 90
				},
				borderColor: "#f59e0b",
				borderWidth: 2,
				borderRadius: 14
			},
			{
				...createDefaultElement("icon", {
					zIndex: 2,
					iconName: "trophy",
					layerName: "Trophy Emblem"
				}),
				x: 446,
				y: 54,
				width: 56,
				height: 56,
				backgroundColor: "#f59e0b",
				iconColor: "#0f172a",
				borderRadius: 12,
				paddingX: 12,
				paddingY: 12,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Tournament Partner Copy"
				}),
				x: 516,
				y: 52,
				width: 950,
				height: 58,
				text: "OFFICIAL TOURNAMENT PARTNER · LOCAL CHAMPIONS CUP",
				fontSize: 28,
				fontWeight: "800",
				fontColor: "#fef3c7",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "center",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			}
		]
	},
	{
		templateId: "tpl_timeout_promotion",
		name: "Timeout Promotion",
		description: "Center promotional slate tailored for Strategic Timeouts",
		designType: "event_promo",
		layoutPreset: "center_promo_banner",
		defaultDurationSeconds: 15,
		entryAnimation: "zoom-in",
		exitAnimation: "zoom-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "rounded_rect",
					layerName: "Timeout Promo Card"
				}),
				x: 410,
				y: 380,
				width: 1100,
				height: 280,
				gradient: {
					enabled: true,
					from: "#0f172af5",
					to: "#1e293bf5",
					angle: 135
				},
				borderColor: "#ea580c",
				borderWidth: 3,
				borderRadius: 20
			},
			{
				...createDefaultElement("text", {
					zIndex: 2,
					layerName: "Timeout Kicker"
				}),
				x: 460,
				y: 416,
				width: 1e3,
				height: 44,
				text: "STRATEGIC TIMEOUT BROUGHT TO YOU BY",
				fontSize: 24,
				fontWeight: "700",
				fontColor: "#fb923c",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "center",
				letterSpacing: 3,
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Timeout Brand"
				}),
				x: 460,
				y: 472,
				width: 1e3,
				height: 82,
				text: "AQUAPURE HYDRATION PARTNER",
				fontSize: 52,
				fontWeight: "900",
				fontColor: "#ffffff",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "center",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 4,
					layerName: "Timeout CTA"
				}),
				x: 460,
				y: 570,
				width: 1e3,
				height: 44,
				text: "STAY HYDRATED · PLAY YOUR BEST GAME",
				fontSize: 22,
				fontWeight: "600",
				fontColor: "#cbd5e1",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "center",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			}
		]
	},
	{
		templateId: "tpl_halftime_promotion",
		name: "Half-Time Advertisement",
		description: "Center-stage break promotion with QR call-to-action",
		designType: "event_promo",
		layoutPreset: "center_promo_banner",
		defaultDurationSeconds: 20,
		entryAnimation: "pop-in",
		exitAnimation: "fade-out",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "rounded_rect",
					layerName: "Half-Time Slate BG"
				}),
				x: 360,
				y: 350,
				width: 1200,
				height: 320,
				gradient: {
					enabled: true,
					from: "#090d16f7",
					to: "#172554f7",
					angle: 125
				},
				borderColor: "#38bdf8",
				borderWidth: 3,
				borderRadius: 22
			},
			{
				...createDefaultElement("text", {
					zIndex: 2,
					layerName: "Break Title"
				}),
				x: 410,
				y: 394,
				width: 820,
				height: 46,
				text: "HALF-TIME REPORT PRESENTED BY",
				fontSize: 24,
				fontWeight: "700",
				fontColor: "#38bdf8",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				letterSpacing: 2.5,
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Half-Time Sponsor"
				}),
				x: 410,
				y: 454,
				width: 820,
				height: 82,
				text: "LOCAL BUSINESS SHOWCASE",
				fontSize: 50,
				fontWeight: "900",
				fontColor: "#ffffff",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 4,
					layerName: "Half-Time Offer"
				}),
				x: 410,
				y: 554,
				width: 820,
				height: 54,
				text: "Exclusive Matchday Discounts · Scan QR to Claim Now",
				fontSize: 24,
				fontWeight: "600",
				fontColor: "#e2e8f0",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("qr", {
					zIndex: 5,
					layerName: "Half-Time QR"
				}),
				x: 1290,
				y: 400,
				width: 210,
				height: 220,
				backgroundColor: "transparent",
				borderWidth: 0,
				qrCaption: "CLAIM OFFER",
				shadowEnabled: false
			}
		]
	},
	{
		templateId: "tpl_match_sponsor",
		name: "Match Sponsor Card",
		description: "Bottom-left co-sponsor emblem card with tagline",
		designType: "side_ad",
		layoutPreset: "bottom_left_sponsor",
		defaultDurationSeconds: 12,
		entryAnimation: "slide-left",
		exitAnimation: "slide-out-left",
		canvasWidth: 1920,
		canvasHeight: 1080,
		elements: [
			{
				...createDefaultElement("shape", {
					zIndex: 1,
					shapeKind: "container",
					layerName: "Match Sponsor Box"
				}),
				x: 64,
				y: 892,
				width: 480,
				height: 118,
				backgroundColor: "rgba(9, 13, 22, 0.9)",
				borderColor: "#10b981",
				borderWidth: 2,
				borderRadius: 14
			},
			{
				...createDefaultElement("icon", {
					zIndex: 2,
					iconName: "shield",
					layerName: "Match Shield Icon"
				}),
				x: 84,
				y: 917,
				width: 68,
				height: 68,
				backgroundColor: "#10b981",
				iconColor: "#064e3b",
				borderRadius: 14,
				paddingX: 14,
				paddingY: 14,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 3,
					layerName: "Match Sponsor Label"
				}),
				x: 168,
				y: 908,
				width: 356,
				height: 30,
				text: "TODAY’S MATCH SPONSOR",
				fontSize: 16,
				fontWeight: "700",
				fontColor: "#34d399",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				letterSpacing: 2,
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			},
			{
				...createDefaultElement("text", {
					zIndex: 4,
					layerName: "Match Sponsor Name"
				}),
				x: 168,
				y: 940,
				width: 356,
				height: 52,
				text: "BHARAT MOTORS",
				fontSize: 32,
				fontWeight: "900",
				fontColor: "#ffffff",
				backgroundColor: "transparent",
				borderWidth: 0,
				textAlign: "left",
				paddingX: 0,
				paddingY: 0,
				shadowEnabled: false
			}
		]
	}
];
function summarizeAdPosition(elements, cw = 1920, ch = 1080) {
	if (!elements || elements.length === 0) return "Empty";
	let minX = cw;
	let minY = ch;
	let maxX = 0;
	let maxY = 0;
	for (const el of elements) {
		if (!el.visible) continue;
		minX = Math.min(minX, el.x);
		minY = Math.min(minY, el.y);
		maxX = Math.max(maxX, el.x + el.width);
		maxY = Math.max(maxY, el.y + el.height);
	}
	const cx = (minX + maxX) / 2;
	const cy = (minY + maxY) / 2;
	const v = cy < ch * .35 ? "Top" : cy > ch * .65 ? "Bottom" : "Center";
	const h = cx < cw * .35 ? "Left" : cx > cw * .65 ? "Right" : "Center";
	if (v === "Center" && h === "Center") return "Center Stage";
	if (maxX - minX > cw * .65) return `${v} Full Bar`;
	return `${v} ${h}`;
}
// src/components/obsStudio/BroadcastSponsorAndTimeoutTab.tsx
var POSITION_LABELS = {
	center: "Center",
	"top-left": "Top Left",
	"top-center": "Top Center",
	"top-right": "Top Right",
	"bottom-left": "Bottom Left",
	"bottom-center": "Bottom Center",
	"bottom-right": "Bottom Right"
};
var TIMEOUT_LAYOUT_META = {
	fullscreen_card: {
		label: "Fullscreen Spotlight",
		desc: "Full dark stage takeover with live score bar"
	},
	floating_showcase: {
		label: "Floating Card",
		desc: "Framed showcase box placed at chosen screen zone"
	},
	banner_strip: {
		label: "Wide Banner Strip",
		desc: "Clean edge ticker ribbon keeping camera visible"
	}
};
function BroadcastSponsorAndTimeoutTab({ matchId, sponsors, selectedSponsorIds, overlayConfig, savingOverlay, savingSponsors, canManageCatalog, onUpdateOverlay, onToggleMatchSponsor, onBackToControlRoom, onNotifySuccess }) {
	const [sponsorTextDraft, setSponsorTextDraft] = (0, import_react.useState)({});
	const [timeoutTextDraft, setTimeoutTextDraft] = (0, import_react.useState)({});
	const effectiveConfig = (0, import_react.useMemo)(() => normalizeOverlayConfig(overlayConfig), [overlayConfig]);
	const sponsorNameVal = sponsorTextDraft.name ?? effectiveConfig.sponsorAdName;
	const sponsorTaglineVal = sponsorTextDraft.tagline ?? effectiveConfig.sponsorAdTagline;
	const sponsorCtaVal = sponsorTextDraft.cta ?? effectiveConfig.sponsorAdCta;
	const sponsorLogoVal = sponsorTextDraft.logoUrl ?? effectiveConfig.sponsorAdLogoUrl;
	const timeoutTitleVal = timeoutTextDraft.title ?? effectiveConfig.timeoutAdTitle;
	const timeoutSubtitleVal = timeoutTextDraft.subtitle ?? effectiveConfig.timeoutAdSubtitle;
	const timeoutBadgeVal = timeoutTextDraft.badgeText ?? effectiveConfig.timeoutAdBadgeText;
	const timeoutCtaVal = timeoutTextDraft.cta ?? effectiveConfig.timeoutAdCta;
	const timeoutLogoVal = timeoutTextDraft.logoUrl ?? effectiveConfig.timeoutAdLogoUrl;
	async function stageForSponsorAd(sp) {
		setSponsorTextDraft({});
		await onUpdateOverlay({
			sponsorAdId: sp.id,
			sponsorAdName: sp.name,
			sponsorAdTagline: sp.tagline || sp.sponsorshipType || "",
			sponsorAdLogoUrl: sp.logoUrl || "",
			sponsorAdCta: sp.ctaText || "SPONSORED"
		});
		onNotifySuccess(`Staged "${sp.name}" for Sponsor Ad. Click "Sponsor Ad" in Control Room to go live.`);
	}
	async function stageForTimeoutAd(sp) {
		setTimeoutTextDraft({});
		await onUpdateOverlay({
			timeoutAdSponsorId: sp.id,
			timeoutAdTitle: sp.name,
			timeoutAdSubtitle: sp.tagline || sp.sponsorshipType || "",
			timeoutAdLogoUrl: sp.logoUrl || "",
			timeoutAdCta: sp.ctaText || "OFFICIAL PARTNER"
		});
		onNotifySuccess(`Staged "${sp.name}" for Timeout Ad. Click "Timeout Ad" in Control Room when ready.`);
	}
	async function stageForBothAds(sp) {
		setSponsorTextDraft({});
		setTimeoutTextDraft({});
		await onUpdateOverlay({
			sponsorAdId: sp.id,
			sponsorAdName: sp.name,
			sponsorAdTagline: sp.tagline || sp.sponsorshipType || "",
			sponsorAdLogoUrl: sp.logoUrl || "",
			sponsorAdCta: sp.ctaText || "SPONSORED",
			timeoutAdSponsorId: sp.id,
			timeoutAdTitle: sp.name,
			timeoutAdSubtitle: sp.tagline || sp.sponsorshipType || "",
			timeoutAdLogoUrl: sp.logoUrl || "",
			timeoutAdCta: sp.ctaText || "OFFICIAL PARTNER"
		});
		onNotifySuccess(`Staged "${sp.name}" for both Sponsor Ad & Timeout Ad. Ready in Control Room!`);
	}
	const activeStagedSponsorName = effectiveConfig.sponsorAdName || sponsors.find((s) => s.id === effectiveConfig.sponsorAdId)?.name || "Not selected yet";
	const activeTimeoutTitle = effectiveConfig.timeoutAdTitle || effectiveConfig.sponsorAdName || "Synced with Sponsor Ad";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-3 sm:p-5 bg-[#070A10] space-y-5 text-slate-100",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-800 bg-[#0B101B] p-4 flex flex-wrap items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 space-y-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base sm:text-lg font-bold text-white truncate",
								children: "Sponsor Ad & Timeout Ad Studio"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-400",
							children: [
								"Select match sponsors, configure screen positions, duration, timing, and layout here — then use the Control Room ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-amber-300 font-semibold",
									children: "Sponsor Ad"
								}),
								" or ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-orange-300 font-semibold",
									children: "Timeout Ad"
								}),
								" buttons to trigger live on OBS & player."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-mono text-slate-300 pt-0.5 truncate",
							children: [
								"Staged Sponsor Ad: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-amber-300",
									children: activeStagedSponsorName
								}),
								" (",
								effectiveConfig.sponsorAdPosition,
								") · Timeout Ad: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-orange-300",
									children: activeTimeoutTitle
								}),
								" (",
								effectiveConfig.timeoutAdLayout.replace("_", " "),
								" · ",
								effectiveConfig.timeoutAdPosition,
								")"
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 shrink-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: savingOverlay,
							onClick: () => void onUpdateOverlay({ sponsorAdVisible: !effectiveConfig.sponsorAdVisible }),
							className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${effectiveConfig.sponsorAdVisible ? "bg-amber-500 border-amber-400 text-slate-950" : "bg-[#121826] border-amber-500/40 text-amber-300 hover:bg-slate-800"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: effectiveConfig.sponsorAdVisible ? "Sponsor Ad ON" : "Preview Sponsor Ad" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: savingOverlay,
							onClick: () => void onUpdateOverlay({
								timeoutFullscreenSponsorAdActive: !effectiveConfig.timeoutFullscreenSponsorAdActive,
								...effectiveConfig.timeoutFullscreenSponsorAdActive ? {} : { fullScoreboardVisible: false }
							}),
							className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${effectiveConfig.timeoutFullscreenSponsorAdActive ? "bg-orange-500 border-orange-400 text-slate-950" : "bg-[#121826] border-orange-500/40 text-orange-300 hover:bg-slate-800"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: effectiveConfig.timeoutFullscreenSponsorAdActive ? "Timeout Ad ON" : "Preview Timeout Ad" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onBackToControlRoom,
							className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Control Room" })]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-slate-800 bg-[#0B101B] p-4 sm:p-5 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
						className: "font-display text-sm sm:text-base font-bold text-white",
						children: [
							"Registered Sponsors (",
							sponsors.length,
							" available · ",
							selectedSponsorIds.length,
							" active on match)"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-400",
						children: "Select sponsors for this match or stage them directly into the Sponsor Ad banner or Timeout Ad spotlight."
					})] }), canManageCatalog && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/sponsors",
						className: "min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-orange-500/60 text-orange-300 text-xs font-bold transition-colors shrink-0 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Manage Global Sponsor Catalog" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" })]
					})]
				}), sponsors.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-6 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 text-center space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-300 font-semibold",
						children: "No active sponsors in the catalog yet."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-400",
						children: "Add sponsors in the Global Sponsor Catalog or configure custom Sponsor Ad & Timeout Ad details directly below."
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-1",
					children: sponsors.map((sp) => {
						const isMatchSelected = selectedSponsorIds.includes(sp.id);
						const isStagedSponsor = effectiveConfig.sponsorAdId === sp.id;
						const isStagedTimeout = effectiveConfig.timeoutAdSponsorId === sp.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-xl border p-3 flex flex-col justify-between gap-3 transition-colors ${isStagedSponsor || isStagedTimeout ? "border-amber-500/60 bg-amber-500/10" : isMatchSelected ? "border-orange-500/40 bg-slate-900/90" : "border-slate-800 bg-slate-950/80"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-start justify-between gap-2.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: isMatchSelected,
											disabled: savingSponsors,
											onChange: () => void onToggleMatchSponsor(sp.id),
											title: "Include sponsor in match",
											className: "w-4 h-4 mt-1 rounded border-slate-600 text-[#EA580C] shrink-0"
										}),
										sp.logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: sp.logoUrl,
											alt: sp.name,
											className: "w-10 h-10 rounded-lg object-contain bg-white border border-slate-700 p-0.5 shrink-0"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-extrabold text-amber-300 shrink-0",
											children: sp.name.slice(0, 2).toUpperCase()
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-bold text-white truncate",
													children: sp.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[11px] text-slate-400 truncate",
													children: [sp.sponsorshipType, sp.tagline ? ` · ${sp.tagline}` : ""]
												}),
												(isStagedSponsor || isStagedTimeout) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] font-mono text-amber-300 mt-0.5 truncate",
													children: [isStagedSponsor ? "Staged: Sponsor Ad" : "", isStagedTimeout ? "Staged: Timeout Ad" : ""].filter(Boolean).join(" · ")
												})
											]
										})
									]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: savingOverlay,
										onClick: () => void stageForSponsorAd(sp),
										className: `flex-1 min-h-[30px] px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-colors ${isStagedSponsor ? "bg-amber-500 border-amber-400 text-slate-950" : "bg-slate-900 border-slate-700 text-amber-300 hover:border-amber-500/60"}`,
										children: isStagedSponsor ? "Sponsor Ad ✓" : "Use Sponsor Ad"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: savingOverlay,
										onClick: () => void stageForTimeoutAd(sp),
										className: `flex-1 min-h-[30px] px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-colors ${isStagedTimeout ? "bg-orange-500 border-orange-400 text-slate-950" : "bg-slate-900 border-slate-700 text-orange-300 hover:border-orange-500/60"}`,
										children: isStagedTimeout ? "Timeout Ad ✓" : "Use Timeout Ad"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: savingOverlay,
										onClick: () => void stageForBothAds(sp),
										className: "min-h-[30px] px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-slate-700 bg-slate-900 text-slate-200 hover:border-purple-500",
										children: "Both"
									})
								]
							})]
						}, sp.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl border border-slate-800 bg-[#0B101B] p-4 sm:p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 border-b border-slate-800 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-sm sm:text-base font-bold text-white truncate",
										children: "Sponsor Ad Banner Settings"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-400 truncate",
										children: ["Triggered from Control Room “Sponsor Ad” button · Match ", matchId.slice(-6)]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: savingOverlay,
								onClick: () => void onUpdateOverlay({ sponsorAdVisible: !effectiveConfig.sponsorAdVisible }),
								className: `min-h-[32px] px-3 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border shrink-0 ${effectiveConfig.sponsorAdVisible ? "bg-amber-500 border-amber-400 text-slate-950" : "bg-slate-900 border-amber-500/40 text-amber-300 hover:bg-slate-800"}`,
								children: effectiveConfig.sponsorAdVisible ? "Live ON" : "Go Live"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-300 mb-1",
									children: "Sponsor Brand Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: sponsorNameVal,
									disabled: savingOverlay,
									placeholder: "Official Broadcast Partner",
									onChange: (e) => setSponsorTextDraft((d) => ({
										...d,
										name: e.target.value
									})),
									onBlur: (e) => {
										const next = e.target.value.trim();
										setSponsorTextDraft((d) => ({
											...d,
											name: void 0
										}));
										if (next !== effectiveConfig.sponsorAdName) onUpdateOverlay({ sponsorAdName: next });
									},
									className: "w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-300 mb-1",
									children: "CTA Badge"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: sponsorCtaVal,
									disabled: savingOverlay,
									placeholder: "SPONSORED",
									onChange: (e) => setSponsorTextDraft((d) => ({
										...d,
										cta: e.target.value
									})),
									onBlur: (e) => {
										const next = e.target.value.trim();
										setSponsorTextDraft((d) => ({
											...d,
											cta: void 0
										}));
										if (next !== effectiveConfig.sponsorAdCta) onUpdateOverlay({ sponsorAdCta: next });
									},
									className: "w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-300 mb-1",
									children: "Tagline / Sub-text"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: sponsorTaglineVal,
									disabled: savingOverlay,
									placeholder: "Powered by Title Sponsor",
									onChange: (e) => setSponsorTextDraft((d) => ({
										...d,
										tagline: e.target.value
									})),
									onBlur: (e) => {
										const next = e.target.value.trim();
										setSponsorTextDraft((d) => ({
											...d,
											tagline: void 0
										}));
										if (next !== effectiveConfig.sponsorAdTagline) onUpdateOverlay({ sponsorAdTagline: next });
									},
									className: "w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-300 mb-1",
									children: "Sponsor Logo URL"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: sponsorLogoVal,
									disabled: savingOverlay,
									placeholder: "https://cdn.example.com/logo.png",
									onChange: (e) => setSponsorTextDraft((d) => ({
										...d,
										logoUrl: e.target.value
									})),
									onBlur: (e) => {
										const next = e.target.value.trim();
										setSponsorTextDraft((d) => ({
											...d,
											logoUrl: void 0
										}));
										if (next !== effectiveConfig.sponsorAdLogoUrl) onUpdateOverlay({ sponsorAdLogoUrl: next });
									},
									className: "w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-[11px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-300",
									children: "Screen Position (6 Zones)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-amber-300",
									children: effectiveConfig.sponsorAdPosition
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-1.5",
								children: OVERLAY_POSITIONS.map((pos) => {
									const active = effectiveConfig.sponsorAdPosition === pos;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: savingOverlay,
										onClick: () => void onUpdateOverlay({ sponsorAdPosition: pos }),
										className: `min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${active ? "bg-amber-500 border-amber-400 text-slate-950 font-bold" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`,
										children: POSITION_LABELS[pos]
									}, pos);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px] mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-300",
										children: "Scale"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-amber-300",
										children: [Math.round(effectiveConfig.sponsorAdScale * 100), "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.min,
									max: SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.max,
									step: SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.step,
									value: effectiveConfig.sponsorAdScale,
									onChange: (e) => void onUpdateOverlay({ sponsorAdScale: Number(e.target.value) }),
									className: "w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px] mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-300",
										children: "Edge X"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-amber-300",
										children: [effectiveConfig.sponsorAdOffsetX, "px"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.min,
									max: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.max,
									step: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.step,
									value: effectiveConfig.sponsorAdOffsetX,
									onChange: (e) => void onUpdateOverlay({ sponsorAdOffsetX: Number(e.target.value) }),
									className: "w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px] mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-300",
										children: "Edge Y"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-amber-300",
										children: [effectiveConfig.sponsorAdOffsetY, "px"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.min,
									max: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.max,
									step: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.step,
									value: effectiveConfig.sponsorAdOffsetY,
									onChange: (e) => void onUpdateOverlay({ sponsorAdOffsetY: Number(e.target.value) }),
									className: "w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Show Duration (sec)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: SPONSOR_AD_TIMING_BOUNDS.sponsorAdDurationSeconds.min,
									max: SPONSOR_AD_TIMING_BOUNDS.sponsorAdDurationSeconds.max,
									defaultValue: effectiveConfig.sponsorAdDurationSeconds,
									disabled: savingOverlay,
									onBlur: (e) => void onUpdateOverlay({ sponsorAdDurationSeconds: Number(e.target.value) || 12 }),
									className: "w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
								}, `sp-dur-${effectiveConfig.sponsorAdDurationSeconds}`)] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Repeat After (sec)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: SPONSOR_AD_TIMING_BOUNDS.sponsorAdRepeatIntervalSeconds.min,
									max: SPONSOR_AD_TIMING_BOUNDS.sponsorAdRepeatIntervalSeconds.max,
									defaultValue: effectiveConfig.sponsorAdRepeatIntervalSeconds,
									disabled: savingOverlay,
									onBlur: (e) => void onUpdateOverlay({ sponsorAdRepeatIntervalSeconds: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
								}, `sp-rep-${effectiveConfig.sponsorAdRepeatIntervalSeconds}`)] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Transition (ms)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: 50,
									min: SPONSOR_AD_TIMING_BOUNDS.sponsorAdTransitionMs.min,
									max: SPONSOR_AD_TIMING_BOUNDS.sponsorAdTransitionMs.max,
									defaultValue: effectiveConfig.sponsorAdTransitionMs,
									disabled: savingOverlay,
									onBlur: (e) => void onUpdateOverlay({ sponsorAdTransitionMs: Number(e.target.value) || 450 }),
									className: "w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
								}, `sp-ms-${effectiveConfig.sponsorAdTransitionMs}`)] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Animation"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: effectiveConfig.sponsorAdAnimation,
									disabled: savingOverlay,
									onChange: (e) => void onUpdateOverlay({ sponsorAdAnimation: e.target.value }),
									className: "w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white",
									children: SPONSOR_ANIMATION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Transition"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: effectiveConfig.sponsorAdTransition,
									disabled: savingOverlay,
									onChange: (e) => void onUpdateOverlay({ sponsorAdTransition: e.target.value }),
									className: "w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white",
									children: SPONSOR_TRANSITION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-[11px] font-semibold text-slate-200 cursor-pointer self-end min-h-[34px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: effectiveConfig.sponsorAdRepeatContinuously !== false,
										disabled: savingOverlay,
										onChange: (e) => void onUpdateOverlay({ sponsorAdRepeatContinuously: e.target.checked }),
										className: "w-3.5 h-3.5 rounded border-slate-600 text-amber-500 shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: "Repeat Loop"
									})]
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-xl border border-slate-800 bg-[#0B101B] p-4 sm:p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 border-b border-slate-800 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-orange-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-display text-sm sm:text-base font-bold text-white truncate",
										children: "Timeout Ad Settings"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-400 truncate",
										children: "Triggered on team timeout or via Control Room “Timeout Ad” button"
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: savingOverlay,
								onClick: () => void onUpdateOverlay({
									timeoutFullscreenSponsorAdActive: !effectiveConfig.timeoutFullscreenSponsorAdActive,
									...effectiveConfig.timeoutFullscreenSponsorAdActive ? {} : { fullScoreboardVisible: false }
								}),
								className: `min-h-[32px] px-3 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border shrink-0 ${effectiveConfig.timeoutFullscreenSponsorAdActive ? "bg-orange-500 border-orange-400 text-slate-950" : "bg-slate-900 border-orange-500/40 text-orange-300 hover:bg-slate-800"}`,
								children: effectiveConfig.timeoutFullscreenSponsorAdActive ? "Live ON" : "Go Live"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold text-slate-300 mb-1",
								children: "When Team Takes Timeout"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: effectiveConfig.timeoutDisplayMode,
								disabled: savingOverlay,
								onChange: (e) => void onUpdateOverlay({ timeoutDisplayMode: e.target.value }),
								className: "w-full min-h-[36px] px-2.5 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "fullscreen_ad",
										children: "Show Configured Timeout Ad"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "full_scoreboard",
										children: "Show Full Match Scoreboard"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "none",
										children: "Keep Normal Lower Scoreboard"
									})
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold text-slate-300 mb-1",
								children: "Timeout Partner Quick Sync"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: savingOverlay,
								onClick: () => {
									setTimeoutTextDraft({});
									onUpdateOverlay({
										timeoutAdSponsorId: effectiveConfig.sponsorAdId,
										timeoutAdTitle: effectiveConfig.sponsorAdName,
										timeoutAdSubtitle: effectiveConfig.sponsorAdTagline,
										timeoutAdLogoUrl: effectiveConfig.sponsorAdLogoUrl,
										timeoutAdCta: effectiveConfig.sponsorAdCta
									});
								},
								className: "w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy Branding from Sponsor Ad" })]
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-300 mb-1",
									children: "Timeout Sponsor Title (blank = use Sponsor Ad)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: timeoutTitleVal,
									disabled: savingOverlay,
									placeholder: effectiveConfig.sponsorAdName || "Official Timeout Partner",
									onChange: (e) => setTimeoutTextDraft((d) => ({
										...d,
										title: e.target.value
									})),
									onBlur: (e) => {
										const next = e.target.value.trim();
										setTimeoutTextDraft((d) => ({
											...d,
											title: void 0
										}));
										if (next !== effectiveConfig.timeoutAdTitle) onUpdateOverlay({ timeoutAdTitle: next });
									},
									className: "w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-300 mb-1",
									children: "Top Spotlight Label"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: timeoutBadgeVal,
									disabled: savingOverlay,
									placeholder: "TIMEOUT PARTNER SPOTLIGHT",
									onChange: (e) => setTimeoutTextDraft((d) => ({
										...d,
										badgeText: e.target.value
									})),
									onBlur: (e) => {
										const next = e.target.value.trim();
										setTimeoutTextDraft((d) => ({
											...d,
											badgeText: void 0
										}));
										if (next !== effectiveConfig.timeoutAdBadgeText) onUpdateOverlay({ timeoutAdBadgeText: next });
									},
									className: "w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-300 mb-1",
									children: "Timeout Subtitle / Offer"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: timeoutSubtitleVal,
									disabled: savingOverlay,
									placeholder: effectiveConfig.sponsorAdTagline || "Supporting Live Arena Sports",
									onChange: (e) => setTimeoutTextDraft((d) => ({
										...d,
										subtitle: e.target.value
									})),
									onBlur: (e) => {
										const next = e.target.value.trim();
										setTimeoutTextDraft((d) => ({
											...d,
											subtitle: void 0
										}));
										if (next !== effectiveConfig.timeoutAdSubtitle) onUpdateOverlay({ timeoutAdSubtitle: next });
									},
									className: "w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-semibold text-slate-300 mb-1",
										children: "CTA Pill"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: timeoutCtaVal,
										disabled: savingOverlay,
										placeholder: effectiveConfig.sponsorAdCta || "OFFICIAL PARTNER",
										onChange: (e) => setTimeoutTextDraft((d) => ({
											...d,
											cta: e.target.value
										})),
										onBlur: (e) => {
											const next = e.target.value.trim();
											setTimeoutTextDraft((d) => ({
												...d,
												cta: void 0
											}));
											if (next !== effectiveConfig.timeoutAdCta) onUpdateOverlay({ timeoutAdCta: next });
										},
										className: "w-full min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-semibold text-slate-300 mb-1",
										children: "Logo URL"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "url",
										value: timeoutLogoVal,
										disabled: savingOverlay,
										placeholder: "https://...",
										onChange: (e) => setTimeoutTextDraft((d) => ({
											...d,
											logoUrl: e.target.value
										})),
										onBlur: (e) => {
											const next = e.target.value.trim();
											setTimeoutTextDraft((d) => ({
												...d,
												logoUrl: void 0
											}));
											if (next !== effectiveConfig.timeoutAdLogoUrl) onUpdateOverlay({ timeoutAdLogoUrl: next });
										},
										className: "w-full min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
									})] })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-1.5 text-[11px] font-semibold text-slate-300",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutTemplate, { className: "w-3.5 h-3.5 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Timeout Ad Layout Mode" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
								children: TIMEOUT_AD_LAYOUTS.map((layoutId) => {
									const active = effectiveConfig.timeoutAdLayout === layoutId;
									const meta = TIMEOUT_LAYOUT_META[layoutId];
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: savingOverlay,
										onClick: () => void onUpdateOverlay({ timeoutAdLayout: layoutId }),
										className: `p-2.5 rounded-xl border text-left transition-colors ${active ? "bg-orange-500/20 border-orange-400 text-white" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-bold",
											children: meta.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] text-slate-400 leading-snug mt-0.5",
											children: meta.desc
										})]
									}, layoutId);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-[11px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-300",
									children: "Timeout Ad Position"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-orange-300",
									children: effectiveConfig.timeoutAdPosition
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-4 gap-1.5",
								children: TIMEOUT_AD_POSITIONS.map((pos) => {
									const active = effectiveConfig.timeoutAdPosition === pos;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: savingOverlay,
										onClick: () => void onUpdateOverlay({ timeoutAdPosition: pos }),
										className: `min-h-[30px] px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${pos === "center" ? "col-span-4 sm:col-span-1" : ""} ${active ? "bg-orange-500 border-orange-400 text-slate-950 font-bold" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`,
										children: POSITION_LABELS[pos]
									}, pos);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Auto-Hide (sec, 0=Manual)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: SPONSOR_AD_TIMING_BOUNDS.timeoutAdDurationSeconds.min,
									max: SPONSOR_AD_TIMING_BOUNDS.timeoutAdDurationSeconds.max,
									defaultValue: effectiveConfig.timeoutAdDurationSeconds,
									disabled: savingOverlay,
									onBlur: (e) => void onUpdateOverlay({ timeoutAdDurationSeconds: Math.max(0, Number(e.target.value) || 0) }),
									className: "w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
								}, `to-dur-${effectiveConfig.timeoutAdDurationSeconds}`)] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Transition (ms)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: 50,
									min: SPONSOR_AD_TIMING_BOUNDS.timeoutAdTransitionMs.min,
									max: SPONSOR_AD_TIMING_BOUNDS.timeoutAdTransitionMs.max,
									defaultValue: effectiveConfig.timeoutAdTransitionMs,
									disabled: savingOverlay,
									onBlur: (e) => void onUpdateOverlay({ timeoutAdTransitionMs: Number(e.target.value) || 450 }),
									placeholder: "e.g., 450",
									className: "w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
								}, `to-ms-${effectiveConfig.timeoutAdTransitionMs}`)] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[10px] font-semibold text-slate-400 mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Card Scale" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-orange-300",
										children: [Math.round(effectiveConfig.timeoutAdScale * 100), "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.min,
									max: SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.max,
									step: SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.step,
									value: effectiveConfig.timeoutAdScale,
									onChange: (e) => void onUpdateOverlay({ timeoutAdScale: Number(e.target.value) }),
									className: "w-full h-1.5 mt-2 bg-slate-800 rounded-lg accent-orange-500 cursor-pointer"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold text-slate-400 mb-1",
									children: "Animation"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: effectiveConfig.timeoutAdAnimation,
									disabled: savingOverlay,
									onChange: (e) => void onUpdateOverlay({ timeoutAdAnimation: e.target.value }),
									className: "w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white",
									children: SPONSOR_ANIMATION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-1 sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[10px] font-semibold text-slate-400 mb-1",
										children: "Transition Effect"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: effectiveConfig.timeoutAdTransition,
										disabled: savingOverlay,
										onChange: (e) => void onUpdateOverlay({ timeoutAdTransition: e.target.value }),
										className: "w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white",
										children: SPONSOR_TRANSITION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: opt.id,
											children: opt.label
										}, opt.id))
									})]
								})
							]
						})
					]
				})]
			})
		]
	});
}
// src/components/obsStudio/CameraSetupModal.tsx
function CameraFormModal({ open, onClose, editingCamera, operators, vdoRoomName, onSave }) {
	const [name, setName] = (0, import_react.useState)("");
	const [label, setLabel] = (0, import_react.useState)("");
	const [cameraNumber, setCameraNumber] = (0, import_react.useState)("1");
	const [position, setPosition] = (0, import_react.useState)("");
	const [cameraType, setCameraType] = (0, import_react.useState)("smartphone_vdo");
	const [sourceType, setSourceType] = (0, import_react.useState)("vdoninja");
	const [streamProtocol, setStreamProtocol] = (0, import_react.useState)("vdoninja");
	const [connectionUrl, setConnectionUrl] = (0, import_react.useState)("");
	const [resolution, setResolution] = (0, import_react.useState)("1280x720");
	const [fps, setFps] = (0, import_react.useState)("30");
	const [bitrateKbps, setBitrateKbps] = (0, import_react.useState)("2000");
	const [lowBandwidthMode, setLowBandwidthMode] = (0, import_react.useState)(false);
	const [facingMode, setFacingMode] = (0, import_react.useState)("environment");
	const [vdoCameraSelectionEnabled, setVdoCameraSelectionEnabled] = (0, import_react.useState)(false);
	const [orientationMode, setOrientationMode] = (0, import_react.useState)("auto");
	const [previewFit, setPreviewFit] = (0, import_react.useState)("contain");
	const [portraitBackdropFill, setPortraitBackdropFill] = (0, import_react.useState)(true);
	const [obsSceneName, setObsSceneName] = (0, import_react.useState)("");
	const [obsInputName, setObsInputName] = (0, import_react.useState)("");
	const [operatorUserId, setOperatorUserId] = (0, import_react.useState)("");
	const [operatorName, setOperatorName] = (0, import_react.useState)("");
	const [priority, setPriority] = (0, import_react.useState)("10");
	const [description, setDescription] = (0, import_react.useState)("");
	const [expiresInHours, setExpiresInHours] = (0, import_react.useState)("12");
	const [isDefault, setIsDefault] = (0, import_react.useState)(false);
	const [enabled, setEnabled] = (0, import_react.useState)(true);
	const [saving, setSaving] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		if (editingCamera) {
			setName(editingCamera.name || "");
			setLabel(editingCamera.label || "");
			setCameraNumber(String(editingCamera.cameraNumber || 1));
			setPosition(editingCamera.position || "");
			setCameraType(editingCamera.cameraType || "smartphone_vdo");
			setSourceType(editingCamera.sourceType || "vdoninja");
			setStreamProtocol(editingCamera.streamProtocol || (editingCamera.sourceType === "mediamtx" ? "rtmp" : "vdoninja"));
			setConnectionUrl(editingCamera.connectionUrl || "");
			setResolution(editingCamera.resolution || "1280x720");
			setFps(String(editingCamera.fps || 30));
			setBitrateKbps(String(editingCamera.bitrateKbps || 2e3));
			setLowBandwidthMode(Boolean(editingCamera.lowBandwidthMode));
			setFacingMode(editingCamera.facingMode || "environment");
			setVdoCameraSelectionEnabled(Boolean(editingCamera.vdoCameraSelectionEnabled));
			setOrientationMode(editingCamera.orientationMode || "auto");
			setPreviewFit(editingCamera.previewFit || "contain");
			setPortraitBackdropFill(editingCamera.portraitBackdropFill !== false);
			setObsSceneName(editingCamera.obsSceneName || "");
			setObsInputName(editingCamera.obsInputName || "");
			setOperatorUserId(editingCamera.operatorUserId || "");
			setOperatorName(editingCamera.operatorName || "");
			setPriority(String(editingCamera.priority || 10));
			setDescription(editingCamera.description || "");
			setIsDefault(Boolean(editingCamera.isDefault));
			setEnabled(editingCamera.enabled !== false);
		} else {
			setName("");
			setLabel("Main Ground Camera");
			setCameraNumber("");
			setPosition("Center Ground");
			setCameraType("smartphone_vdo");
			setSourceType("vdoninja");
			setStreamProtocol("vdoninja");
			setConnectionUrl("");
			setResolution("1280x720");
			setFps("30");
			setBitrateKbps("2000");
			setLowBandwidthMode(false);
			setFacingMode("environment");
			setVdoCameraSelectionEnabled(false);
			setOrientationMode("auto");
			setPreviewFit("contain");
			setPortraitBackdropFill(true);
			setObsSceneName("");
			setObsInputName("");
			setOperatorUserId("");
			setOperatorName("");
			setPriority("10");
			setDescription("");
			setIsDefault(false);
			setEnabled(true);
		}
	}, [open, editingCamera]);
	async function handleSubmit(e) {
		e.preventDefault();
		try {
			setSaving(true);
			await onSave({
				...name.trim() ? { name: name.trim() } : {},
				label: label.trim() || "Ground Camera",
				...cameraNumber ? { cameraNumber: Number(cameraNumber) } : {},
				position: position.trim(),
				cameraType,
				sourceType,
				streamProtocol: sourceType === "mediamtx" ? streamProtocol === "srt" ? "srt" : "rtmp" : sourceType === "vdoninja" ? "vdoninja" : streamProtocol,
				connectionUrl: connectionUrl.trim(),
				vdoRoomName,
				resolution,
				fps: Number(fps) || 30,
				bitrateKbps: Number(bitrateKbps) || 2e3,
				lowBandwidthMode,
				facingMode,
				vdoCameraSelectionEnabled,
				orientationMode,
				previewFit,
				portraitBackdropFill,
				obsSceneName: obsSceneName.trim(),
				obsInputName: obsInputName.trim(),
				operatorUserId: operatorUserId || null,
				operatorName: operatorName.trim(),
				priority: Number(priority) || 10,
				description: description.trim(),
				isDefault,
				enabled,
				...!editingCamera ? { expiresInHours: Number(expiresInHours) || 12 } : {}
			});
			onClose();
		} finally {
			setSaving(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: editingCamera ? `Edit ${editingCamera.name}` : "Add Dynamic Broadcast Camera",
		subtitle: "Add unlimited smartphone, RTMP/MediaMTX, USB capture, or custom OBS cameras.",
		maxWidthClass: "max-w-2xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Camera Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: name,
							onChange: (e) => setName(e.target.value),
							placeholder: "Camera 1 (auto if blank)",
							className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Angle Label *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							value: label,
							onChange: (e) => setLabel(e.target.value),
							placeholder: "e.g. Bowler End / Boundary",
							className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Position"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: position,
							onChange: (e) => setPosition(e.target.value),
							placeholder: "e.g. North Pavilion",
							className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Camera Type"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: cameraType,
						onChange: (e) => {
							const nextType = e.target.value;
							setCameraType(nextType);
							if (nextType === "smartphone_vdo") {
								setSourceType("vdoninja");
								setStreamProtocol("vdoninja");
							} else if (nextType === "rtmp_mediamtx") {
								setSourceType("mediamtx");
								setStreamProtocol((prev) => prev === "srt" ? "srt" : "rtmp");
							} else if (nextType === "browser_source") {
								setSourceType("browser_source");
								setStreamProtocol("browser");
							} else {
								setSourceType("obs_input");
								setStreamProtocol("obs_input");
							}
						},
						className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "smartphone_vdo",
								children: "Smartphone Camera (VDO.Ninja WebRTC)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "rtmp_mediamtx",
								children: "Larix Broadcaster (MediaMTX RTMP / SRT)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "browser_source",
								children: "Custom Browser Source URL"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "usb_capture",
								children: "USB / HDMI Capture Card (Local OBS)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "ip_camera",
								children: "IP / RTSP Camera (Local OBS)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "obs_scene_only",
								children: "Pre-Configured OBS Scene Only"
							})
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Video Transport"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: sourceType,
						onChange: (e) => {
							const next = e.target.value;
							setSourceType(next);
							if (next === "mediamtx") {
								setCameraType("rtmp_mediamtx");
								setStreamProtocol((prev) => prev === "srt" ? "srt" : "rtmp");
							} else if (next === "vdoninja") {
								setCameraType("smartphone_vdo");
								setStreamProtocol("vdoninja");
							}
						},
						className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "vdoninja",
								children: "VDO.Ninja (Free / Mobile Browser)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "mediamtx",
								children: "Larix Broadcaster → MediaMTX (RTMP / SRT)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "browser_source",
								children: "Generic Browser Source URL"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "obs_input",
								children: "Existing Local OBS Source"
							})
						]
					})] })]
				}),
				(sourceType === "mediamtx" || cameraType === "rtmp_mediamtx") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-3 rounded-xl border border-orange-200 bg-orange-50/60 space-y-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-bold text-slate-900",
							children: "Larix / MediaMTX Ingest Protocol"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-600",
							children: "Stream path & scoped credentials are auto-generated for this match on save."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex rounded-lg border border-slate-300 bg-white p-0.5",
							children: ["rtmp", "srt"].map((proto) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setStreamProtocol(proto),
								className: `min-h-[30px] px-3 py-1 rounded-md text-xs font-bold uppercase ${(streamProtocol === "srt" ? "srt" : "rtmp") === proto ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
								children: proto
							}, proto))
						})]
					})
				}),
				sourceType !== "vdoninja" && sourceType !== "mediamtx" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-semibold text-slate-700 mb-1",
					children: "Source URL / Stream Path (Optional for Local OBS Inputs)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "text",
					value: connectionUrl,
					onChange: (e) => setConnectionUrl(e.target.value),
					placeholder: "https://... or rtsp://... or leave blank for existing OBS source",
					className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Resolution"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: resolution,
							onChange: (e) => setResolution(e.target.value),
							className: "w-full min-h-[40px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "1920x1080",
									children: "1080p (FHD)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "1280x720",
									children: "720p (HD)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "854x480",
									children: "480p (4G Safe)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "640x360",
									children: "360p (Low BW)"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "FPS"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: fps,
							onChange: (e) => setFps(e.target.value),
							className: "w-full min-h-[40px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "24",
									children: "24 fps"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "25",
									children: "25 fps"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "30",
									children: "30 fps"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "60",
									children: "60 fps"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Max Bitrate (kbps)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 300,
							max: 12e3,
							value: bitrateKbps,
							onChange: (e) => setBitrateKbps(e.target.value),
							className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: ["Phone Lens", sourceType === "vdoninja" && !vdoCameraSelectionEnabled ? " (Free Switch)" : ""]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: facingMode,
							disabled: sourceType === "vdoninja" && !vdoCameraSelectionEnabled,
							onChange: (e) => setFacingMode(e.target.value),
							className: "w-full min-h-[40px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white disabled:opacity-50 disabled:cursor-not-allowed",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "environment",
								children: "Rear (Main)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "user",
								children: "Front (Selfie)"
							})]
						})] })
					]
				}),
				sourceType === "vdoninja" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-3 rounded-xl border border-slate-200 bg-slate-50",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: vdoCameraSelectionEnabled,
							onChange: (e) => setVdoCameraSelectionEnabled(e.target.checked),
							className: "mt-0.5 w-4 h-4 rounded border-slate-300 text-[#EA580C]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block font-semibold text-slate-900",
							children: "Send Camera Selection in VDO.Ninja Link"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-[11px] text-slate-600 mt-0.5",
							children: vdoCameraSelectionEnabled ? "Checked: MaidanLive passes Phone Lens (Rear/Front) inside the VDO.Ninja link." : "Unchecked: No camera selection parameter is sent in the link — camera person can freely switch cameras in VDO.Ninja."
						})] })]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Orientation / Rotation"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: orientationMode,
							onChange: (e) => setOrientationMode(e.target.value),
							className: "w-full min-h-[40px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "auto",
									children: "Auto (Preserve Natural)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "0",
									children: "0° (Standard)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "90",
									children: "90° Clockwise"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "180",
									children: "180° Upside-Down"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "270",
									children: "270° Counter-CW"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "16:9 Frame Fit Mode"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: previewFit,
							onChange: (e) => setPreviewFit(e.target.value),
							className: "w-full min-h-[40px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "contain",
									children: "Contain (Full Frame, Zero Crop)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "cover",
									children: "Cover (Crop to Fill 16:9)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "fill",
									children: "Fill (Stretch to 16:9)"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-end pb-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: portraitBackdropFill,
									onChange: (e) => setPortraitBackdropFill(e.target.checked),
									className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Blur Backdrop for Portrait" })]
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "OBS Scene Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: obsSceneName,
							onChange: (e) => setObsSceneName(e.target.value),
							placeholder: "e.g. CAM 1 FULL",
							className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "OBS Source Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: obsInputName,
							onChange: (e) => setObsInputName(e.target.value),
							placeholder: "e.g. ML_CAM_1",
							className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Camera Operator"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: operatorUserId,
							onChange: (e) => {
								const id = e.target.value;
								setOperatorUserId(id);
								const found = operators.find((o) => o.id === id);
								if (found) setOperatorName(found.name);
							},
							className: "w-full min-h-[40px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Unassigned"
							}), operators.map((op) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: op.id,
								children: [
									op.name,
									" (",
									op.role,
									")"
								]
							}, op.id))]
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-5 pt-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: lowBandwidthMode,
								onChange: (e) => setLowBandwidthMode(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Low-Bandwidth Ground Mode (4G Safe)" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: isDefault,
								onChange: (e) => setIsDefault(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Default Primary Camera" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: enabled,
								onChange: (e) => setEnabled(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enabled" })]
						}),
						!editingCamera && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "QR Link Expiry:" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: expiresInHours,
								onChange: (e) => setExpiresInHours(e.target.value),
								className: "min-h-[32px] px-2 text-xs font-mono border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "2",
										children: "2 hours"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "6",
										children: "6 hours"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "12",
										children: "12 hours"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "24",
										children: "24 hours"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "48",
										children: "48 hours"
									})
								]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-3 pt-3 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: saving,
						className: "min-h-[40px] px-5 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
						children: saving ? "Saving Camera..." : editingCamera ? "Save Camera Changes" : "Create Camera"
					})]
				})
			]
		})
	});
}
function SmartphoneWizardModal({ open, onClose, camera, mobileConnectUrl, onRotateLink, onUpdateCameraSettings }) {
	const [qrDataUrl, setQrDataUrl] = (0, import_react.useState)("");
	const [copiedKey, setCopiedKey] = (0, import_react.useState)(null);
	const [rotating, setRotating] = (0, import_react.useState)(false);
	const [updatingCameraSelection, setUpdatingCameraSelection] = (0, import_react.useState)(false);
	const [expiresInHours, setExpiresInHours] = (0, import_react.useState)(12);
	const effectiveUrl = mobileConnectUrl || camera?.vdoPushUrl || "";
	(0, import_react.useEffect)(() => {
		if (!open || !effectiveUrl) {
			setQrDataUrl("");
			return;
		}
		import_browser.toDataURL(effectiveUrl, {
			width: 240,
			margin: 1,
			color: {
				dark: "#0F172A",
				light: "#FFFFFF"
			}
		}).then((url) => setQrDataUrl(url)).catch(() => setQrDataUrl(""));
	}, [open, effectiveUrl]);
	function copy(key, val) {
		if (!val) return;
		navigator.clipboard?.writeText(val).catch(() => {});
		setCopiedKey(key);
		window.setTimeout(() => setCopiedKey(null), 1800);
	}
	if (!camera) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: `Connect Smartphone — ${camera.name} (${camera.label})`,
		subtitle: "Scan the QR code on the ground smartphone or paste the clean OBS Browser Source URL into OBS Studio.",
		maxWidthClass: "max-w-2xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 md:grid-cols-12 gap-5 items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "md:col-span-5 flex flex-col items-center justify-center p-4 rounded-xl border border-slate-200 bg-slate-50",
						children: [
							qrDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: qrDataUrl,
								alt: `QR code to connect ${camera.name}`,
								className: "w-48 h-48 rounded-lg border border-slate-200 bg-white p-1"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "w-48 h-48 flex flex-col items-center justify-center text-xs text-slate-500 text-center p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-8 h-8 mb-2 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Click “Generate Fresh Phone Link” below to mint a secure QR code." })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] font-mono text-slate-600 mt-2 text-center",
								children: [
									"ID: ",
									camera.cameraId,
									" · ",
									camera.resolution,
									" @ ",
									camera.fps,
									"fps"
								]
							}),
							(camera.broadcastSessionId || camera.pushTokenExpiresAt) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[10px] font-mono text-slate-500 mt-1 text-center",
								children: [camera.broadcastSessionId ? `Session ${camera.broadcastSessionId} · ` : "", camera.pushTokenExpiresAt ? `Expires ${new Date(camera.pushTokenExpiresAt).toLocaleString()}` : ""]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "md:col-span-7 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 text-xs font-bold text-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Step 1: Open Companion Link on Phone" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										"aria-label": "QR link expiration",
										value: expiresInHours,
										onChange: (e) => setExpiresInHours(Number(e.target.value) || 12),
										className: "min-h-[28px] px-2 text-[11px] font-mono border border-slate-300 rounded-md bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 2,
												children: "2h"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 6,
												children: "6h"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 12,
												children: "12h"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 24,
												children: "24h"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: 48,
												children: "48h"
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: rotating,
										onClick: async () => {
											try {
												setRotating(true);
												await onRotateLink(camera.cameraId, expiresInHours);
											} finally {
												setRotating(false);
											}
										},
										className: "inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3 h-3 ${rotating ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mobileConnectUrl ? "Rotate Phone Link" : "Generate Fresh Phone Link" })]
									})]
								})]
							}),
							mobileConnectUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										readOnly: true,
										value: mobileConnectUrl,
										onFocus: (e) => e.currentTarget.select(),
										className: "flex-1 min-h-[38px] px-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => copy("mobile", mobileConnectUrl),
										className: "min-h-[38px] inline-flex items-center gap-1 px-3 text-xs font-semibold bg-slate-900 text-white rounded-lg",
										children: [copiedKey === "mobile" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: mobileConnectUrl,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "min-h-[38px] inline-flex items-center justify-center px-2.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50",
										title: "Open Phone Link",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" })
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-lg p-2.5",
								children: [
									"For security, the camera companion link token is hashed after generation. Click",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Generate Fresh Phone Link" }),
									" to mint a new QR code & link, or copy the direct VDO.Ninja push URL below."
								]
							}),
							camera.sourceType === "vdoninja" && onUpdateCameraSettings && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-start gap-2.5 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: Boolean(camera.vdoCameraSelectionEnabled),
										disabled: updatingCameraSelection,
										onChange: async (e) => {
											const nextChecked = e.target.checked;
											try {
												setUpdatingCameraSelection(true);
												await onUpdateCameraSettings(camera.cameraId, { vdoCameraSelectionEnabled: nextChecked });
											} finally {
												setUpdatingCameraSelection(false);
											}
										},
										className: "mt-0.5 w-4 h-4 rounded border-slate-300 text-[#EA580C]"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs leading-snug",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block font-semibold text-slate-900",
											children: "Send Camera Selection in VDO.Ninja Link"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block text-[11px] text-slate-600 mt-0.5",
											children: camera.vdoCameraSelectionEnabled ? "Checked: Selected Phone Lens is passed in the VDO.Ninja link." : "Unchecked: No camera selection in link — camera person can switch cameras on phone."
										})]
									})]
								}), camera.vdoCameraSelectionEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 pl-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold text-slate-700",
										children: "Phone Lens:"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										"aria-label": "Phone Lens",
										value: camera.facingMode || "environment",
										disabled: updatingCameraSelection,
										onChange: async (e) => {
											const nextFacing = e.target.value === "user" ? "user" : "environment";
											try {
												setUpdatingCameraSelection(true);
												await onUpdateCameraSettings(camera.cameraId, { facingMode: nextFacing });
											} finally {
												setUpdatingCameraSelection(false);
											}
										},
										className: "min-h-[30px] px-2 text-xs border border-slate-300 rounded-md bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "environment",
											children: "Rear (Main)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "user",
											children: "Front (Selfie)"
										})]
									})]
								})]
							}),
							camera.vdoPushUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold text-slate-600 mb-1",
								children: "Direct VDO.Ninja Camera Push URL"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									readOnly: true,
									value: camera.vdoPushUrl,
									onFocus: (e) => e.currentTarget.select(),
									className: "flex-1 min-h-[36px] px-3 text-[11px] font-mono bg-slate-50 border border-slate-300 rounded-lg"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => copy("push", camera.vdoPushUrl || ""),
									className: "min-h-[36px] inline-flex items-center gap-1 px-3 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50",
									children: [copiedKey === "push" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })]
								})]
							})] }),
							camera.obsBrowserSourceUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold text-slate-600 mb-1",
								children: "Step 2: OBS Browser Source URL (Auto-injected on switch, or paste manually)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									readOnly: true,
									value: camera.obsBrowserSourceUrl,
									onFocus: (e) => e.currentTarget.select(),
									className: "flex-1 min-h-[36px] px-3 text-[11px] font-mono bg-slate-50 border border-slate-300 rounded-lg"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => copy("obs", camera.obsBrowserSourceUrl || ""),
									className: "min-h-[36px] inline-flex items-center gap-1 px-3 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50",
									children: [copiedKey === "obs" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })]
								})]
							})] })
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900",
								children: "Landscape & Lens"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-600",
								children: "Lock phone rotation to landscape and wipe rear lens clean."
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BatteryCharging, { className: "w-4 h-4 text-emerald-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900",
								children: "Heat & Battery"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-600",
								children: "Lower screen brightness & use a tripod + shade for long matches."
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4 text-blue-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900",
								children: "Ground Uplink"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-600",
								children: "Use 720p @ 30fps on 4G/5G; toggle Low-Bandwidth on weak turf."
							})] })]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between pt-2 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 text-[11px] text-slate-500",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Room passwords are encrypted at rest and links are scoped per camera." })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[38px] px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800",
						children: "Done"
					})]
				})
			]
		})
	});
}
// src/components/obsStudio/LarixConnectionModal.tsx
function replaceUrlHost(rawUrl, hostOverride) {
	if (!rawUrl || !hostOverride) return rawUrl;
	try {
		const parsed = new URL(rawUrl);
		parsed.hostname = hostOverride;
		return parsed.toString().replace(/\/+$/, "");
	} catch {
		return rawUrl;
	}
}
function LarixConnectionModal({ open, onClose, matchId, matchTitle, camera, obsConnected, mediamtxConfig, mediamtxState, onCreateLarixCamera, onSwitchProtocol, onRotateCredentials, onRevokeCredentials, onAssignToObs, onRestartObsInput, onTestCamera }) {
	const [activeCam, setActiveCam] = (0, import_react.useState)(camera);
	const [name, setName] = (0, import_react.useState)("");
	const [label, setLabel] = (0, import_react.useState)("Larix Mobile Camera");
	const [position, setPosition] = (0, import_react.useState)("Boundary Line");
	const [protocol, setProtocol] = (0, import_react.useState)("rtmp");
	const [obsSceneName, setObsSceneName] = (0, import_react.useState)("");
	const [obsInputName, setObsInputName] = (0, import_react.useState)("");
	const [resolution, setResolution] = (0, import_react.useState)("1280x720");
	const [fps, setFps] = (0, import_react.useState)("30");
	const [bitrateKbps, setBitrateKbps] = (0, import_react.useState)("3500");
	const [selectedHost, setSelectedHost] = (0, import_react.useState)("");
	const [qrMode, setQrMode] = (0, import_react.useState)("larix_deeplink");
	const [qrDataUrl, setQrDataUrl] = (0, import_react.useState)("");
	const [copiedKey, setCopiedKey] = (0, import_react.useState)(null);
	const [busyAction, setBusyAction] = (0, import_react.useState)(null);
	const [localError, setLocalError] = (0, import_react.useState)(null);
	const [confirmRevoke, setConfirmRevoke] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setLocalError(null);
		setConfirmRevoke(false);
		setActiveCam(camera);
		if (!camera) {
			setName("");
			setLabel("Larix Mobile Camera");
			setPosition("Boundary Line");
			setProtocol("rtmp");
			setObsSceneName("");
			setObsInputName("");
			setResolution("1280x720");
			setFps("30");
			setBitrateKbps("3500");
		} else setProtocol(camera.streamProtocol === "srt" ? "srt" : "rtmp");
	}, [open, camera]);
	const lanIps = (0, import_react.useMemo)(() => {
		const merged = [...mediamtxState?.lanIps || [], ...mediamtxConfig?.lanIps || []].filter(Boolean);
		return Array.from(new Set(merged));
	}, [mediamtxState?.lanIps, mediamtxConfig?.lanIps]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const usesLocal = activeCam?.larixConfig?.usesLocalhostIngest;
		if (usesLocal && lanIps.length > 0 && !selectedHost) setSelectedHost(lanIps[0]);
		else if (!usesLocal) setSelectedHost("");
	}, [
		open,
		activeCam?.larixConfig?.usesLocalhostIngest,
		lanIps,
		selectedHost
	]);
	const larixConfig = activeCam?.larixConfig || null;
	const activeProtocol = activeCam?.streamProtocol === "srt" || larixConfig?.protocol === "srt" ? "srt" : "rtmp";
	const resolvedUrls = (0, import_react.useMemo)(() => {
		if (!larixConfig) return {
			serverUrl: "",
			streamKeyOrId: "",
			fullUrl: "",
			deepLinkUrl: "",
			obsPullUrl: ""
		};
		const hostToUse = selectedHost && larixConfig.usesLocalhostIngest ? selectedHost.trim() : "";
		const rtmpServer = hostToUse ? replaceUrlHost(larixConfig.rtmpServerUrl, hostToUse) : larixConfig.rtmpServerUrl;
		const rtmpFull = hostToUse ? `${rtmpServer}${larixConfig.rtmpStreamKeyParam}` : larixConfig.rtmpFullUrl;
		const srtServer = hostToUse ? replaceUrlHost(larixConfig.srtServerUrl, hostToUse) : larixConfig.srtServerUrl;
		const srtFull = hostToUse ? `${srtServer}?streamid=${encodeURIComponent(larixConfig.srtStreamId)}&latency=300000` : larixConfig.srtFullUrl;
		const fullUrl = activeProtocol === "srt" ? srtFull : rtmpFull;
		const connName = (activeCam?.label || activeCam?.name || "MaidanLive Cam").slice(0, 48);
		const deepLinkUrl = `larix://set/v1?conn[][url]=${encodeURIComponent(fullUrl)}&conn[][name]=${encodeURIComponent(connName)}&conn[][mode]=va`;
		return {
			serverUrl: activeProtocol === "srt" ? srtServer : rtmpServer,
			streamKeyOrId: activeProtocol === "srt" ? larixConfig.srtStreamId : larixConfig.streamKey,
			fullUrl,
			deepLinkUrl,
			obsPullUrl: larixConfig.obsPullUrl
		};
	}, [
		larixConfig,
		selectedHost,
		activeProtocol,
		activeCam?.label,
		activeCam?.name
	]);
	const qrPayload = qrMode === "raw_url" ? resolvedUrls.fullUrl : resolvedUrls.deepLinkUrl;
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		if (!open || !qrPayload || activeCam?.mediamtxRevoked) {
			setQrDataUrl("");
			return;
		}
		import_browser.toDataURL(qrPayload, {
			width: 240,
			margin: 2,
			color: {
				dark: "#0F172A",
				light: "#FFFFFF"
			}
		}).then((url) => {
			if (!cancelled) setQrDataUrl(url);
		}).catch(() => {
			if (!cancelled) setQrDataUrl("");
		});
		return () => {
			cancelled = true;
		};
	}, [
		open,
		qrPayload,
		activeCam?.mediamtxRevoked
	]);
	function copyValue(key, value) {
		if (!value) return;
		navigator.clipboard?.writeText(value).catch(() => {});
		setCopiedKey(key);
		window.setTimeout(() => setCopiedKey(null), 1800);
	}
	async function handleCreateSubmit(e) {
		e.preventDefault();
		try {
			setBusyAction("create");
			setLocalError(null);
			const created = await onCreateLarixCamera({
				...name.trim() ? { name: name.trim() } : {},
				label: label.trim() || "Larix Mobile Camera",
				position: position.trim(),
				streamProtocol: protocol,
				...obsSceneName.trim() ? { obsSceneName: obsSceneName.trim() } : {},
				...obsInputName.trim() ? { obsInputName: obsInputName.trim() } : {},
				resolution,
				fps: Number(fps) || 30,
				bitrateKbps: Number(bitrateKbps) || 3500
			});
			setActiveCam(created);
		} catch (err) {
			setLocalError(err?.response?.data?.message || err?.message || "Failed to add Larix camera.");
		} finally {
			setBusyAction(null);
		}
	}
	async function handleProtocolToggle(nextProtocol) {
		if (!activeCam || activeProtocol === nextProtocol) return;
		try {
			setBusyAction("protocol");
			setLocalError(null);
			const updated = await onSwitchProtocol(activeCam, nextProtocol);
			if (updated) setActiveCam(updated);
			setProtocol(nextProtocol);
		} catch (err) {
			setLocalError(err?.response?.data?.message || err?.message || "Failed to switch protocol.");
		} finally {
			setBusyAction(null);
		}
	}
	async function handleRotate() {
		if (!activeCam) return;
		try {
			setBusyAction("rotate");
			setLocalError(null);
			const updated = await onRotateCredentials(activeCam, obsConnected);
			if (updated) setActiveCam(updated);
			setConfirmRevoke(false);
		} catch (err) {
			setLocalError(err?.response?.data?.message || err?.message || "Failed to regenerate stream key.");
		} finally {
			setBusyAction(null);
		}
	}
	async function handleRevoke() {
		if (!activeCam) return;
		try {
			setBusyAction("revoke");
			setLocalError(null);
			const updated = await onRevokeCredentials(activeCam);
			if (updated) setActiveCam(updated);
			setConfirmRevoke(false);
		} catch (err) {
			setLocalError(err?.response?.data?.message || err?.message || "Failed to revoke credentials.");
		} finally {
			setBusyAction(null);
		}
	}
	async function handleAssignObs() {
		if (!activeCam) return;
		try {
			setBusyAction("assign_obs");
			setLocalError(null);
			await onAssignToObs(activeCam);
		} catch (err) {
			setLocalError(err?.response?.data?.message || err?.message || "Failed to sync OBS source.");
		} finally {
			setBusyAction(null);
		}
	}
	async function handleRestartInput() {
		if (!activeCam) return;
		try {
			setBusyAction("restart_obs");
			setLocalError(null);
			await onRestartObsInput(activeCam);
		} catch (err) {
			setLocalError(err?.response?.data?.message || err?.message || "Failed to restart OBS input.");
		} finally {
			setBusyAction(null);
		}
	}
	async function handleTest() {
		if (!activeCam) return;
		try {
			setBusyAction("test");
			setLocalError(null);
			await onTestCamera(activeCam);
		} catch (err) {
			setLocalError(err?.response?.data?.message || err?.message || "MediaMTX probe failed.");
		} finally {
			setBusyAction(null);
		}
	}
	const mtxRunning = Boolean(mediamtxState?.running);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: activeCam ? `Larix Broadcaster — ${activeCam.label || activeCam.name}` : "Add Camera → Larix Broadcaster (MediaMTX)",
		subtitle: `Match-scoped mobile RTMP / SRT camera ingest (${matchTitle}) · VDO.Ninja cameras remain untouched.`,
		maxWidthClass: "max-w-4xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				localError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: localError })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${mtxRunning ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-bold",
							children: mtxRunning ? "MediaMTX Receiver Online on Broadcasting PC" : "MediaMTX Receiver Not Detected Yet (Optional for Larix)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] opacity-85",
							children: mtxRunning ? `RTMP :1935 ${mediamtxState?.rtmpPortOpen ? "OPEN" : "READY"} · SRT :8890 ${mediamtxState?.srtPortOpen ? "OPEN" : "READY"} · Active streams: ${mediamtxState?.activePathCount ?? 0}` : "You can generate Larix credentials now. Start MediaMTX via Docker or Windows Bridge before tapping Record in Larix."
						})] })]
					}), mediamtxConfig?.envConfig && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono text-[10px] px-2 py-1 rounded bg-white/80 border border-black/10",
						children: activeProtocol === "srt" ? mediamtxConfig.envConfig.srtBase : mediamtxConfig.envConfig.rtmpBase
					})]
				}),
				!activeCam ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreateSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Camera Name (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: name,
									onChange: (e) => setName(e.target.value),
									placeholder: "Auto e.g. Camera 3",
									className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Camera Angle Label *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: label,
									onChange: (e) => setLabel(e.target.value),
									placeholder: "e.g. Deep Fine Leg Larix Cam",
									className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Ground Position"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: position,
									onChange: (e) => setPosition(e.target.value),
									placeholder: "e.g. North Boundary",
									className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Larix Stream Protocol"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setProtocol("rtmp"),
									className: `p-2.5 rounded-lg border text-left transition-colors ${protocol === "rtmp" ? "border-[#EA580C] bg-orange-50 text-slate-900" : "border-slate-200 bg-white text-slate-600"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold",
										children: "Larix / RTMP (Recommended)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-500 mt-0.5",
										children: "Fastest local Wi-Fi setup · Port 1935"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setProtocol("srt"),
									className: `p-2.5 rounded-lg border text-left transition-colors ${protocol === "srt" ? "border-[#EA580C] bg-orange-50 text-slate-900" : "border-slate-200 bg-white text-slate-600"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold",
										children: "Larix / SRT"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-500 mt-0.5",
										children: "Resilient on unstable 4G/5G · Port 8890"
									})]
								})]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "OBS Source Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: obsInputName,
									onChange: (e) => setObsInputName(e.target.value),
									placeholder: "Auto (ML_CAM_X)",
									className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "OBS Scene Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: obsSceneName,
									onChange: (e) => setObsSceneName(e.target.value),
									placeholder: "Auto (CAM X FULL)",
									className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
								})] })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-3 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Target Resolution"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: resolution,
									onChange: (e) => setResolution(e.target.value),
									className: "w-full min-h-[40px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "1920x1080",
											children: "1920x1080 (1080p)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "1280x720",
											children: "1280x720 (720p)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "854x480",
											children: "854x480 (480p)"
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Target FPS"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: fps,
									onChange: (e) => setFps(e.target.value),
									className: "w-full min-h-[40px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "60",
											children: "60 fps"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "30",
											children: "30 fps"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "24",
											children: "24 fps"
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "Bitrate (kbps)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 500,
									max: 12e3,
									value: bitrateKbps,
									onChange: (e) => setBitrateKbps(e.target.value),
									className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Match Isolation ID: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono text-slate-900",
									children: matchId
								}),
								" · Credentials created here can only publish to this match."
							] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2 border-t border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: busyAction === "create",
								className: "min-h-[40px] inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: [busyAction === "create" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busyAction === "create" ? "Generating Credentials..." : "Generate Larix Credentials & QR" })]
							})]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-2.5 rounded-lg border text-xs ${activeCam.mediamtxRevoked ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "1. Credentials"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-bold mt-0.5 flex items-center gap-1",
										children: activeCam.mediamtxRevoked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3.5 h-3.5" }), " Revoked"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5" }), " Scoped & Ready"] })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-2.5 rounded-lg border text-xs ${activeCam.mediamtxPublisherConnected ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-slate-50 text-slate-700"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "2. Phone Ingest"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-bold mt-0.5 flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5" }), activeCam.mediamtxPublisherConnected ? "Larix Streaming" : "Waiting for Larix"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `p-2.5 rounded-lg border text-xs ${activeCam.obsSourceAvailable || activeCam.obsSourceConfigured ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-slate-50 text-slate-700"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "3. OBS Media Source"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-bold mt-0.5 flex items-center gap-1 truncate",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: activeCam.obsSourceAvailable ? activeCam.obsMediaState || "Ready in OBS" : activeCam.obsSourceConfigured ? "Configured" : "Needs Sync"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "4. Match Target"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono font-bold mt-0.5 truncate",
										children: activeCam.mediamtxStreamPath || "—"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1",
								children: "Stream Protocol"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex rounded-lg border border-slate-300 bg-white p-0.5",
								children: ["rtmp", "srt"].map((proto) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: busyAction !== null,
									onClick: () => handleProtocolToggle(proto),
									className: `min-h-[32px] px-3 py-1 rounded-md text-xs font-bold uppercase transition-colors ${activeProtocol === proto ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
									children: ["Larix / ", proto]
								}, proto))
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1",
								children: "Phone Connection Host (Wi-Fi LAN IP vs .env URL)"
							}), larixConfig?.usesLocalhostIngest ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: selectedHost,
									onChange: (e) => setSelectedHost(e.target.value),
									placeholder: "e.g. 192.168.1.42 (PC LAN IP)",
									className: "flex-1 min-h-[34px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
								}), lanIps.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selectedHost,
									onChange: (e) => setSelectedHost(e.target.value),
									className: "min-h-[34px] px-2 text-xs font-mono border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "localhost"
									}), lanIps.map((ip) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: ip,
										children: ip
									}, ip))]
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-mono text-emerald-700 pt-1.5",
								children: [
									"Using central .env host (",
									resolvedUrls.serverUrl,
									")"
								]
							})] })]
						}),
						activeCam.mediamtxRevoked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-5 rounded-xl border border-red-200 bg-red-50 text-center space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-8 h-8 text-red-600 mx-auto" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-bold text-red-900",
								children: "Larix Credentials Revoked"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-red-700 mt-0.5",
								children: "This camera's stream key has been revoked and MediaMTX rejects any publish attempts. Click Regenerate Key below to issue new credentials."
							})] })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-12 gap-4 items-start",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:col-span-4 flex flex-col items-center p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[11px] font-semibold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setQrMode("larix_deeplink"),
											className: `px-2.5 py-1 rounded-md ${qrMode === "larix_deeplink" ? "bg-slate-900 text-white" : "text-slate-600"}`,
											children: "Larix One-Tap QR"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setQrMode("raw_url"),
											className: `px-2.5 py-1 rounded-md ${qrMode === "raw_url" ? "bg-slate-900 text-white" : "text-slate-600"}`,
											children: "Raw URL QR"
										})]
									}),
									qrDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: qrDataUrl,
										alt: `Larix QR setup for ${activeCam.name}`,
										className: "w-48 h-48 rounded-lg border border-slate-200 bg-white p-2"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-48 h-48 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-xs text-slate-400",
										children: "Generating QR..."
									}),
									resolvedUrls.deepLinkUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: resolvedUrls.deepLinkUrl,
										className: "w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-600",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "w-3.5 h-3.5" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open in Larix App" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-center text-slate-500",
										children: "Scan with Android/iOS camera or Larix QR importer to auto-load connection."
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:col-span-8 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1",
										children: [
											"1. Full One-Paste Larix Connection URL (",
											activeProtocol.toUpperCase(),
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											readOnly: true,
											value: resolvedUrls.fullUrl,
											onFocus: (e) => e.currentTarget.select(),
											className: "flex-1 min-h-[38px] px-3 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => copyValue("fullUrl", resolvedUrls.fullUrl),
											className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 shrink-0",
											children: [copiedKey === "fullUrl" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedKey === "fullUrl" ? "Copied" : "Copy URL" })]
										})]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1",
											children: "2. Server URL"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												readOnly: true,
												value: resolvedUrls.serverUrl,
												onFocus: (e) => e.currentTarget.select(),
												className: "flex-1 min-h-[36px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => copyValue("serverUrl", resolvedUrls.serverUrl),
												className: "min-h-[36px] px-2.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-100",
												children: copiedKey === "serverUrl" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" })
											})]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1",
											children: ["3. ", activeProtocol === "srt" ? "SRT StreamID" : "Stream Key"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												readOnly: true,
												value: resolvedUrls.streamKeyOrId,
												onFocus: (e) => e.currentTarget.select(),
												className: "flex-1 min-h-[36px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => copyValue("streamKey", resolvedUrls.streamKeyOrId),
												className: "min-h-[36px] px-2.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-100",
												children: copiedKey === "streamKey" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" })
											})]
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1",
										children: "4. OBS Studio Media Source Pull URL (Auto-Configured on Sync)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											readOnly: true,
											value: resolvedUrls.obsPullUrl,
											onFocus: (e) => e.currentTarget.select(),
											className: "flex-1 min-h-[36px] px-3 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => copyValue("obsPull", resolvedUrls.obsPullUrl),
											className: "min-h-[36px] inline-flex items-center gap-1 px-2.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-100 shrink-0",
											children: [copiedKey === "obsPull" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })]
										})]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-3 rounded-xl bg-orange-50/70 border border-orange-200 text-xs text-slate-700 space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold text-slate-900",
											children: "Phone Operator Quick Guide:"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
											className: "list-decimal list-inside space-y-0.5 text-[11px]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
													"Install ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Larix Broadcaster" }),
													" (Android / iOS)."
												] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
													"Ensure phone & PC are on the same Wi-Fi (if local MediaMTX, select the PC's",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono",
														children: "192.168.x.x"
													}),
													" LAN IP above)."
												] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
													"Scan the QR code (or paste the ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Full Larix URL" }),
													" under Settings → Connections → New Connection)."
												] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
													"Tap Record / Broadcast in Larix. Confirm step ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "2. Phone Ingest" }),
													" turns green."
												] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
													"Click ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Create / Sync OBS Media Source" }),
													" below so OBS receives it immediately."
												] })
											]
										})]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: !activeCam.mediamtxRevoked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !obsConnected || busyAction !== null,
										onClick: handleAssignObs,
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-600 disabled:opacity-45",
										children: [busyAction === "assign_obs" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Create / Sync OBS Media Source" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !obsConnected || busyAction !== null,
										onClick: handleRestartInput,
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-45",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${busyAction === "restart_obs" ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Restart OBS Media Input" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: busyAction !== null,
										onClick: handleTest,
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-45",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busyAction === "test" ? "Probing..." : "Check Stream" })]
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: busyAction !== null,
										onClick: handleRotate,
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-45",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${busyAction === "rotate" ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeCam.mediamtxRevoked ? "Issue Fresh Key" : "Regenerate Key" })]
									}),
									!activeCam.mediamtxRevoked && (confirmRevoke ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: busyAction !== null,
										onClick: handleRevoke,
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-45",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busyAction === "revoke" ? "Revoking..." : "Confirm Revoke" })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: busyAction !== null,
										onClick: () => setConfirmRevoke(true),
										className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold hover:bg-red-100 disabled:opacity-45",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Revoke Key" })]
									})),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: onClose,
										className: "min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50",
										children: "Done"
									})
								]
							})]
						})
					]
				})
			]
		})
	});
}
// src/components/obsStudio/CameraPreviewGrid.tsx
function isCameraInProgram$1(cam, profile, obsConnected) {
	if (!obsConnected) return false;
	if (Array.isArray(profile.activeCameraIds) && profile.activeCameraIds.includes(cam.cameraId)) return true;
	return Boolean(profile.activeCameraId === cam.cameraId || cam.obsSceneName && profile.activeObsScene === cam.obsSceneName);
}
function isCameraActiveOrOnline(cam, profile, obsConnected) {
	if (!cam.enabled) return false;
	if (cam.status === "ACTIVE" || cam.status === "CONNECTED") return true;
	return isCameraInProgram$1(cam, profile, obsConnected);
}
function resolveAutoGridColsClass(count, overrideCols) {
	if (overrideCols === 2) return "grid-cols-1 sm:grid-cols-2";
	if (overrideCols === 3) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
	if (overrideCols === 4) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
	if (count <= 2) return "grid-cols-1 sm:grid-cols-2";
	if (count <= 6) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
	return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
}
function CameraPreviewGrid({ cameras, profile, obsConnected, canManageCameras, previewSnapshots, previewErrors = {}, capturingPreviewFor, refreshingAllPreviews, switchingKey, mutingCamId, reconnectingCamId = null, scaffoldingCount, selectedCameraIds, mainCameraId, quickSwitchMode, onToggleQuickSwitchMode, onToggleSelectCamera, onCutCameraLive, onCapturePreview, onRefreshAllPreviews, onCaptureActiveScenePreview, onToggleAudio, onReconnectCamera, onOpenQrWizard, onOpenLarixWizard, onAddLarixCamera, onAssignCameraToObs, assigningObsCamId, onOpenMapSourcesModal, onScaffoldCameras, onSyncObsState, onOpenCamerasTab, obsTransforms = [], detectedContentMap = {}, onFrameContentDetected, updatingTransformCamId = null, onUpdateCameraFraming }) {
	const enabledCameras = (0, import_react.useMemo)(() => cameras.filter((c) => c.enabled), [cameras]);
	const obsTransformLookup = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const t of obsTransforms) if (t.sourceName) map.set(t.sourceName, t);
		return map;
	}, [obsTransforms]);
	const activeCameras = (0, import_react.useMemo)(() => enabledCameras.filter((cam) => isCameraActiveOrOnline(cam, profile, obsConnected)), [
		enabledCameras,
		profile,
		obsConnected
	]);
	const hasLiveVdoCameras = (0, import_react.useMemo)(() => enabledCameras.some((c) => Boolean(resolveCameraLiveWebUrl(c))), [enabledCameras]);
	const [filterMode, setFilterMode] = (0, import_react.useState)("all");
	const [previewMode, setPreviewMode] = (0, import_react.useState)("live_vdo");
	const userSelectedPreviewModeRef = (0, import_react.useRef)(false);
	const [columnMode, setColumnMode] = (0, import_react.useState)("auto");
	const [pollSeconds, setPollSeconds] = (0, import_react.useState)(2);
	const [tabVisible, setTabVisible] = (0, import_react.useState)(() => typeof document === "undefined" || document.visibilityState === "visible");
	(0, import_react.useEffect)(() => {
		if (typeof document === "undefined") return;
		const onVisibility = () => {
			setTabVisible(document.visibilityState === "visible");
		};
		document.addEventListener("visibilitychange", onVisibility);
		return () => document.removeEventListener("visibilitychange", onVisibility);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!userSelectedPreviewModeRef.current && hasLiveVdoCameras) setPreviewMode("live_vdo");
	}, [hasLiveVdoCameras]);
	const displayedCameras = (0, import_react.useMemo)(() => {
		return [...filterMode === "active" ? activeCameras : enabledCameras].sort((a, b) => {
			const aInProg = isCameraInProgram$1(a, profile, obsConnected);
			if (aInProg !== isCameraInProgram$1(b, profile, obsConnected)) return aInProg ? -1 : 1;
			return (a.sortOrder || a.cameraNumber) - (b.sortOrder || b.cameraNumber);
		});
	}, [
		filterMode,
		activeCameras,
		enabledCameras,
		profile,
		obsConnected
	]);
	const snapshotPollTargets = (0, import_react.useMemo)(() => previewMode === "snapshots" ? displayedCameras : displayedCameras.filter((c) => !resolveCameraLiveWebUrl(c)), [previewMode, displayedCameras]);
	const snapshotPollTargetsRef = (0, import_react.useRef)(snapshotPollTargets);
	snapshotPollTargetsRef.current = snapshotPollTargets;
	const refreshingAllPreviewsRef = (0, import_react.useRef)(refreshingAllPreviews);
	refreshingAllPreviewsRef.current = refreshingAllPreviews;
	const onRefreshAllPreviewsRef = (0, import_react.useRef)(onRefreshAllPreviews);
	onRefreshAllPreviewsRef.current = onRefreshAllPreviews;
	const hasSnapshotTargets = snapshotPollTargets.length > 0;
	(0, import_react.useEffect)(() => {
		if (!obsConnected || !tabVisible || !hasSnapshotTargets) return;
		const runCapture = () => {
			if (document.visibilityState !== "visible") return;
			if (refreshingAllPreviewsRef.current) return;
			const targets = [...snapshotPollTargetsRef.current];
			if (targets.length > 0) onRefreshAllPreviewsRef.current(targets, { background: true });
		};
		runCapture();
		if (pollSeconds === 0) return;
		const id = window.setInterval(runCapture, pollSeconds * 1e3);
		return () => window.clearInterval(id);
	}, [
		obsConnected,
		pollSeconds,
		tabVisible,
		hasSnapshotTargets
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl border border-slate-800 bg-slate-950 text-slate-100 p-4 sm:p-5 space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-800 pb-3.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Grid3x3, { className: "w-4 h-4 text-[#EA580C] shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display text-sm sm:text-base font-bold uppercase tracking-wide text-white",
							children: [
								"CONNECTED CAMERAS (",
								enabledCameras.length,
								")"
							]
						}),
						!tabVisible && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-amber-300",
							children: "Polling Paused (Tab Hidden)"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-400",
					children: quickSwitchMode ? "Quick Switch ON: Clicking a camera tile immediately cuts it fullscreen live in OBS." : "Staging Mode: Click tiles to select 1 or multiple cameras for Composition, or press \"Cut Live\" on any tile."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onToggleQuickSwitchMode(!quickSwitchMode),
						title: "When OFF, clicking a tile stages it safely without cutting the broadcast. When ON, clicking a tile cuts fullscreen live immediately.",
						className: `min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${quickSwitchMode ? "bg-red-600/20 border-red-500/60 text-red-200" : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: `w-3.5 h-3.5 ${quickSwitchMode ? "text-red-400" : "text-slate-400"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Quick Switch: ", quickSwitchMode ? "ON" : "OFF"] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center p-0.5 bg-slate-900 rounded-lg border border-slate-800",
						role: "group",
						"aria-label": "Camera filter",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setFilterMode("all"),
							className: `min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${filterMode === "all" ? "bg-[#EA580C] text-white" : "text-slate-400 hover:text-white"}`,
							children: [
								"All (",
								enabledCameras.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setFilterMode("active"),
							className: `min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${filterMode === "active" ? "bg-[#EA580C] text-white" : "text-slate-400 hover:text-white"}`,
							children: [
								"Online (",
								activeCameras.length,
								")"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center p-0.5 bg-slate-900 rounded-lg border border-slate-800",
						role: "group",
						"aria-label": "Preview feed source",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								userSelectedPreviewModeRef.current = true;
								setPreviewMode("live_vdo");
							},
							className: `min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${previewMode === "live_vdo" ? "bg-[#EA580C] text-white" : "text-slate-400 hover:text-white"}`,
							children: "Live Web Preview"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								userSelectedPreviewModeRef.current = true;
								setPreviewMode("snapshots");
							},
							className: `min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${previewMode === "snapshots" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"}`,
							children: "OBS Snapshots"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: columnMode,
						onChange: (e) => {
							const v = e.target.value;
							setColumnMode(v === "auto" ? "auto" : Number(v));
						},
						"aria-label": "Grid columns",
						className: "min-h-[34px] px-2.5 py-1 text-xs font-semibold border border-slate-700 rounded-lg bg-slate-900 text-slate-200",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "auto",
								children: "Cols: Auto"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 2,
								children: "2 Cols"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 3,
								children: "3 Cols"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 4,
								children: "4 Cols"
							})
						]
					}),
					previewMode === "snapshots" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: pollSeconds,
						disabled: !obsConnected,
						onChange: (e) => setPollSeconds(Number(e.target.value)),
						"aria-label": "Auto-refresh preview interval",
						className: "min-h-[34px] px-2.5 py-1 text-xs font-semibold border border-slate-700 rounded-lg bg-slate-900 text-slate-200 disabled:opacity-40",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 1,
								children: "Poll: 1s"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 2,
								children: "Poll: 2s"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 3,
								children: "Poll: 3s"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 5,
								children: "Poll: 5s"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 10,
								children: "Poll: 10s"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: 0,
								children: "Poll: Off"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !obsConnected || refreshingAllPreviews || displayedCameras.length === 0,
						onClick: () => onRefreshAllPreviews(displayedCameras),
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-40 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${refreshingAllPreviews ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: refreshingAllPreviews ? "Fetching..." : "Refresh Frames" })]
					}),
					canManageCameras && onAddLarixCamera && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onAddLarixCamera,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-slate-900 border border-[#EA580C]/70 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "+ Larix Cam" })]
					}),
					canManageCameras && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onOpenMapSourcesModal,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-slate-100 bg-slate-900 border border-slate-700 rounded-lg hover:border-[#EA580C] whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Map OBS Sources" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !obsConnected,
						onClick: onSyncObsState,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sync OBS" })]
					}),
					canManageCameras && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onOpenCamerasTab,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Manage" })]
					})
				]
			})]
		}), enabledCameras.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "w-6 h-6 text-[#EA580C]" }),
			title: "No cameras mapped or added yet",
			description: "Map existing OBS Studio inputs (USB/HDMI/Browser) or quick-add smartphone QR cameras below.",
			action: canManageCameras ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onOpenMapSourcesModal,
					className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 whitespace-nowrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Map OBS Camera Sources" })]
				}), [2, 4].map((cnt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: scaffoldingCount !== null,
					onClick: () => onScaffoldCameras(cnt),
					className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap",
					children: scaffoldingCount === cnt ? `Adding ${cnt}...` : `+ Quick Add ${cnt} Mobile Cams`
				}, cnt))]
			}) : void 0
		}) : displayedCameras.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-6 h-6 text-slate-400" }),
			title: "No online cameras in filtered view",
			description: "Switch filter to All Cameras to view configured OBS or offline mobile sources.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => setFilterMode("all"),
				className: "min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600",
				children: [
					"Show All Configured (",
					enabledCameras.length,
					")"
				]
			})
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGroup, {
			id: "camera-multiview-grid",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(motion.div, {
				layout: true,
				className: `grid ${resolveAutoGridColsClass(displayedCameras.length, columnMode)} gap-4`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AnimatePresence, {
					mode: "popLayout",
					children: displayedCameras.map((cam) => {
						const inProgram = isCameraInProgram$1(cam, profile, obsConnected);
						const isSelected = selectedCameraIds.includes(cam.cameraId);
						const isMainStaged = mainCameraId === cam.cameraId && isSelected;
						const snap = previewSnapshots[cam.cameraId];
						const previewErr = previewErrors[cam.cameraId];
						const isSwitching = switchingKey === `cam:${cam.cameraId}`;
						const isReconnecting = reconnectingCamId === cam.cameraId;
						const isMuted = Boolean(cam.obsInputMuted ?? cam.audioMuted ?? cam.telemetry?.audioMuted);
						const tileVdoUrl = resolveCameraLiveWebUrl(cam);
						const showLiveVdo = previewMode === "live_vdo" && Boolean(tileVdoUrl);
						const obsTransform = obsTransformLookup.get(cam.obsInputName || "") || obsTransformLookup.get(cam.obsSceneName || "") || obsTransformLookup.get(cam.name || "") || null;
						const frameInfo = detectedContentMap[cam.cameraId] || null;
						const oriSummary = resolveCameraOrientationSummary({
							telemetry: cam.telemetry,
							obsTransform,
							frameContent: frameInfo
						});
						const tileFit = normalizePreviewFit(cam.previewFit);
						const tileOrientationMode = normalizeOrientationMode(cam.orientationMode);
						const tileRotationDeg = parseOrientationDegrees(tileOrientationMode);
						const mediaStyles = getPreviewMediaStyles({
							rotationDeg: tileRotationDeg,
							previewFit: tileFit,
							isPortraitContent: oriSummary.isPortraitFeed,
							contentAspectRatio: frameInfo?.aspectRatio,
							skipRotation: !showLiveVdo
						});
						const showPortraitBlurBackdrop = cam.portraitBackdropFill !== false && tileFit === "contain" && oriSummary.isPortraitFeed;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(motion.div, {
							layout: true,
							initial: {
								opacity: 0,
								scale: .97
							},
							animate: {
								opacity: 1,
								scale: 1
							},
							exit: {
								opacity: 0,
								scale: .95
							},
							transition: {
								layout: {
									type: "spring",
									stiffness: 360,
									damping: 30,
									mass: .85
								},
								opacity: { duration: .16 },
								scale: { duration: .16 }
							},
							className: `group rounded-xl border-2 overflow-hidden transition-colors bg-slate-900 ${inProgram && isSelected ? "border-red-500 ring-2 ring-amber-400/40" : inProgram ? "border-red-500" : isSelected ? "border-amber-400" : "border-slate-800 hover:border-slate-600"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: isSwitching,
								onClick: () => {
									if (quickSwitchMode) onCutCameraLive(cam);
									else onToggleSelectCamera(cam);
								},
								"aria-label": quickSwitchMode ? `Cut live to ${cam.label || cam.name}` : `Select ${cam.label || cam.name} for composition`,
								className: "relative block w-full aspect-video bg-black overflow-hidden border-b border-slate-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] cursor-pointer",
								children: [
									showPortraitBlurBackdrop && snap && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: snap.imageData,
										alt: "",
										"aria-hidden": "true",
										className: "absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 pointer-events-none"
									}),
									showLiveVdo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
										title: `Live monitor ${cam.name}`,
										src: tileVdoUrl,
										allow: "autoplay; fullscreen; encrypted-media",
										style: mediaStyles.transform !== "none" ? {
											transform: mediaStyles.transform,
											transformOrigin: "center center"
										} : void 0,
										className: "relative z-[1] w-full h-full border-0 pointer-events-none bg-transparent transition-transform duration-150"
									}, `tile:${cam.cameraId}:${tileVdoUrl}`) : snap ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: snap.imageData,
										alt: `OBS preview for ${cam.label || cam.name}`,
										onLoad: (e) => {
											if (!onFrameContentDetected) return;
											const detected = detectFrameActiveContentOrientation(e.currentTarget);
											if (detected) onFrameContentDetected(cam.cameraId, detected);
										},
										className: `relative z-[1] w-full h-full ${mediaStyles.objectClass} ${showPortraitBlurBackdrop ? "bg-transparent" : "bg-black"}`
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "w-full h-full flex flex-col items-center justify-center p-4 text-center space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-6 h-6 text-slate-600" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-semibold text-slate-300",
												children: previewErr ? "Preview unavailable in OBS" : obsConnected ? "Waiting for OBS frame..." : "OBS disconnected"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-mono text-slate-500 truncate max-w-full",
												children: cam.obsInputName || cam.obsSceneName || cam.name
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "absolute inset-x-0 top-0 p-2 bg-gradient-to-b from-black/85 via-black/40 to-transparent flex items-center justify-between gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5 min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/75 text-white",
													children: ["CAM ", cam.cameraNumber]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${cam.sourceType === "mediamtx" ? "bg-orange-950/90 text-orange-200 border border-orange-500/40" : cam.sourceType === "vdoninja" ? "bg-sky-950/90 text-sky-200 border border-sky-500/40" : "bg-slate-900/90 text-slate-200"}`,
													children: cam.sourceType === "mediamtx" ? `LARIX ${cam.streamProtocol === "srt" ? "SRT" : "RTMP"}` : cam.sourceType === "vdoninja" ? "VDO.NINJA" : cam.sourceType.toUpperCase()
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded ${cam.status === "ERROR" ? "bg-red-900/90 text-red-200" : cam.status === "ACTIVE" || cam.status === "CONNECTED" ? "bg-emerald-950/90 text-emerald-300" : "bg-slate-900/90 text-slate-300"}`,
													children: cam.sourceType === "mediamtx" ? cam.mediamtxRevoked ? "REVOKED" : cam.mediamtxPublisherConnected ? "STREAMING" : cam.status : cam.status
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1 shrink-0",
											children: [inProgram && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white font-mono text-[10px] font-bold tracking-wide",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-2.5 h-2.5" }), "IN PROGRAM"]
											}), isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-bold tracking-wide",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-2.5 h-2.5" }), isMainStaged ? "MAIN" : "SELECTED"]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative z-10 absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-center justify-between gap-2 text-[10px] font-mono text-slate-200 tabular-nums",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: cam.obsInputName || cam.obsSceneName || cam.sourceType
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5 shrink-0",
											children: [oriSummary.orientation !== "UNKNOWN" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												title: oriSummary.sourceLabel ? `Detected via ${oriSummary.sourceLabel}${oriSummary.dimensionText ? ` (${oriSummary.dimensionText})` : ""}` : void 0,
												className: `px-1.5 py-0.5 rounded text-[9px] font-bold ${oriSummary.isPortraitFeed ? "bg-amber-500/25 text-amber-200 border border-amber-400/40" : "bg-slate-900/80 text-slate-200 border border-white/10"}`,
												children: [oriSummary.isPortraitFeed ? "PORTRAIT" : oriSummary.orientation, oriSummary.dimensionText ? ` · ${oriSummary.dimensionText}` : ""]
											}), snap && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "shrink-0",
												children: snap.capturedAt
											})]
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 space-y-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-bold text-white truncate",
													children: cam.label || cam.name
												}), cam.isDefault && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "w-3 h-3 text-amber-400 fill-amber-400 shrink-0" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-400 font-mono truncate",
												children: cam.obsInputName ? `OBS Input: ${cam.obsInputName}` : cam.obsSceneName || "Auto Scene"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: !obsConnected || isSwitching,
											onClick: () => onCutCameraLive(cam),
											title: "Cut fullscreen live to this camera immediately",
											className: `min-h-[28px] inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide border whitespace-nowrap shrink-0 ${inProgram ? "bg-red-600 text-white border-red-500" : "bg-[#EA580C] text-white border-[#EA580C] hover:bg-orange-600"} disabled:opacity-40`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSwitching ? "Cutting..." : inProgram ? "On Air" : "Cut Live" })]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 pt-1 border-t border-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: isSelected,
												onChange: () => onToggleSelectCamera(cam),
												className: "w-3.5 h-3.5 rounded border-slate-600 text-amber-500"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSelected ? "Staged" : "Select" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1 shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: isReconnecting,
													onClick: () => onReconnectCamera(cam),
													title: "Reconnect camera source",
													"aria-label": `Reconnect ${cam.label || cam.name}`,
													className: "min-h-[28px] min-w-[28px] inline-flex items-center justify-center px-1.5 text-slate-300 bg-slate-950 border border-slate-800 rounded hover:border-slate-600 disabled:opacity-40",
													children: isReconnecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3 animate-spin text-[#EA580C]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlugZap, { className: "w-3 h-3" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: mutingCamId === cam.cameraId,
													onClick: () => onToggleAudio(cam),
													title: isMuted ? "Unmute Audio" : "Mute Audio",
													"aria-label": `${isMuted ? "Unmute audio" : "Mute audio"} for ${cam.label || cam.name}`,
													className: `min-h-[28px] min-w-[28px] inline-flex items-center justify-center px-1.5 rounded border ${isMuted ? "bg-red-950 text-red-300 border-red-700" : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600"} disabled:opacity-40`,
													children: isMuted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-3 h-3" })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: !obsConnected || capturingPreviewFor === cam.cameraId,
													onClick: () => onCapturePreview(cam),
													title: "Refresh OBS preview frame",
													"aria-label": `Refresh preview frame for ${cam.label || cam.name}`,
													className: "min-h-[28px] min-w-[28px] inline-flex items-center justify-center px-1.5 text-slate-300 bg-slate-950 border border-slate-800 rounded hover:border-slate-600 disabled:opacity-40",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: `w-3 h-3 ${capturingPreviewFor === cam.cameraId ? "text-[#EA580C]" : ""}` })
												}),
												cam.sourceType === "mediamtx" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [onAssignCameraToObs && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: !obsConnected || assigningObsCamId === cam.cameraId || cam.mediamtxRevoked,
													onClick: () => onAssignCameraToObs(cam),
													title: "Create or sync MediaMTX FFmpeg Media Source in OBS Studio",
													"aria-label": `Sync ${cam.label || cam.name} to OBS`,
													className: `min-h-[28px] inline-flex items-center gap-1 px-2 text-[10px] font-bold rounded border disabled:opacity-40 ${cam.obsSourceAvailable ? "bg-emerald-950 text-emerald-200 border-emerald-700" : "bg-slate-950 text-amber-200 border-amber-700/70 hover:border-amber-500"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: assigningObsCamId === cam.cameraId ? "..." : "Sync OBS" })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => onOpenLarixWizard ? onOpenLarixWizard(cam) : onOpenQrWizard(cam),
													title: "Larix Broadcaster Setup & Credentials",
													"aria-label": `Open Larix setup for ${cam.label || cam.name}`,
													className: "min-h-[28px] inline-flex items-center gap-1 px-2 text-[10px] font-bold text-orange-200 bg-orange-950/80 border border-orange-500/50 rounded hover:border-[#EA580C]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Larix" })]
												})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onOpenQrWizard(cam),
													title: "Smartphone QR Setup",
													"aria-label": `Open QR setup for ${cam.label || cam.name}`,
													className: "min-h-[28px] min-w-[28px] inline-flex items-center justify-center px-1.5 text-slate-300 bg-slate-950 border border-slate-800 rounded hover:border-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-3 h-3" })
												})
											]
										})]
									}),
									onUpdateCameraFraming && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-800/80 text-[10px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-500 font-semibold uppercase",
												children: "Fit:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": `Preview fit mode for ${cam.label || cam.name}`,
												value: tileFit,
												disabled: updatingTransformCamId === cam.cameraId,
												onChange: (e) => onUpdateCameraFraming(cam, { previewFit: e.target.value }),
												className: "min-h-[24px] px-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 font-mono text-[10px] disabled:opacity-50",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "contain",
														children: "Contain"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "cover",
														children: "Cover"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "fill",
														children: "Fill"
													})
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-500 font-semibold uppercase",
												children: "Rot:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": `Rotation correction for ${cam.label || cam.name}`,
												value: tileOrientationMode,
												disabled: updatingTransformCamId === cam.cameraId,
												onChange: (e) => onUpdateCameraFraming(cam, { orientationMode: e.target.value }),
												className: "min-h-[24px] px-1.5 rounded bg-slate-950 border border-slate-800 text-slate-200 font-mono text-[10px] disabled:opacity-50",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "auto",
														children: "Auto"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "0",
														children: "0°"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "90",
														children: "90°"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "180",
														children: "180°"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "270",
														children: "270°"
													})
												]
											})]
										})]
									})
								]
							})]
						}, cam.cameraId);
					})
				})
			})
		})]
	});
}
// src/components/obsStudio/ControlRoomWorkflowPanel.tsx
function toneBadgeClasses(tone) {
	switch (tone) {
		case "emerald": return "bg-emerald-50 text-emerald-800 border-emerald-200";
		case "red": return "bg-red-50 text-red-700 border-red-200";
		case "amber": return "bg-amber-50 text-amber-800 border-amber-200";
		case "sky": return "bg-sky-50 text-sky-800 border-sky-200";
		default: return "bg-slate-100 text-slate-700 border-slate-200";
	}
}
function ControlRoomWorkflowPanel({ match, profile, cameras, score, scoreboardOverlayUrl, isBroadcasterRole = false, ytInputDraft, ytProviderDraft, onChangeYtInputDraft, onChangeYtProviderDraft, savingYtOutput, verifyingYtOutput, ytVerification, onSaveYouTubeOutput, togglingScoreboardOnYoutube = false, onToggleScoreboardOnYoutube, activatingBroadcast, endingBroadcast, onActivateBroadcast, onRequestEndBroadcast, onOpenNextMatchSetup, onEditMatchSetup, onOpenConnection, onOpenMapSources, onOpenCamerasTab, onOpenOverlayTab, onOpenGuide }) {
	const obsConnected = profile.connectionStatus === "CONNECTED";
	const enabledCameras = (0, import_react.useMemo)(() => cameras.filter((c) => c.enabled), [cameras]);
	const onlineCameras = (0, import_react.useMemo)(() => enabledCameras.filter((c) => c.status === "CONNECTED" || c.status === "ACTIVE"), [enabledCameras]);
	const statuses = (0, import_react.useMemo)(() => deriveSeparatedBroadcastStatuses({
		match,
		profile,
		score
	}), [
		match,
		profile,
		score
	]);
	const steps = (0, import_react.useMemo)(() => deriveControlRoomSteps({
		match,
		profile,
		cameras
	}), [
		match,
		profile,
		cameras
	]);
	const isEnded = match.status === "ENDED";
	const isPublicLive = isMatchPubliclyLive(match);
	const outputReady = hasStreamOutputReady(match);
	const showScoreboardOnYoutube = match.showScoreboardOnYoutube !== false;
	const [workflowExpanded, setWorkflowExpanded] = (0, import_react.useState)(() => !isPublicLive);
	const [showPlayerPreview, setShowPlayerPreview] = (0, import_react.useState)(false);
	const [copiedOverlay, setCopiedOverlay] = (0, import_react.useState)(false);
	const parsedDraftYt = ytInputDraft.trim() ? extractYouTubeVideoId(ytInputDraft) : null;
	function handleCopyOverlayUrl() {
		if (!scoreboardOverlayUrl) return;
		navigator.clipboard?.writeText(scoreboardOverlayUrl).catch(() => {});
		setCopiedOverlay(true);
		window.setTimeout(() => setCopiedOverlay(false), 1800);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-xl p-3.5 sm:px-5 space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-xs font-bold uppercase tracking-wider text-slate-900",
							children: "Broadcast Status Matrix"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onOpenGuide,
							className: "min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 hover:bg-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Control Room Guide" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setWorkflowExpanded((v) => !v),
							className: "min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-900 text-[11px] font-semibold text-white hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: workflowExpanded ? "Collapse Workflow Steps" : "Show 7-Step Workflow" }), workflowExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5" })]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-lg border px-3 py-2 ${toneBadgeClasses(statuses.obsStatus.tone)}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "OBS Status"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Laptop, { className: "w-3.5 h-3.5 opacity-80" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold mt-0.5",
									children: statuses.obsStatus.label
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] opacity-80 truncate mt-0.5",
									title: statuses.obsStatus.detail,
									children: statuses.obsStatus.detail
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-lg border px-3 py-2 ${toneBadgeClasses(statuses.youtubeStatus.tone)}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "YouTube Output"
									}), match.activeStreamingProvider === "mediamtx" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "w-3.5 h-3.5 opacity-80" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Youtube, { className: "w-3.5 h-3.5 opacity-80" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold mt-0.5",
									children: statuses.youtubeStatus.label
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] opacity-80 truncate mt-0.5",
									title: statuses.youtubeStatus.detail,
									children: statuses.youtubeStatus.detail
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-lg border px-3 py-2 ${toneBadgeClasses(statuses.matchStatus.tone)}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "Match Status"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 opacity-80" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold mt-0.5",
									children: statuses.matchStatus.label
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] opacity-80 truncate mt-0.5",
									title: statuses.matchStatus.detail,
									children: statuses.matchStatus.detail
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-lg border px-3 py-2 ${toneBadgeClasses(statuses.workflowStatus.tone)}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-bold uppercase tracking-wider opacity-75",
										children: "MaidanLive Portal"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 opacity-80" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold mt-0.5",
									children: statuses.workflowStatus.label
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] opacity-80 truncate mt-0.5",
									children: statuses.workflowStatus.isPubliclyPublished ? "Published to Player Portal viewers" : isEnded ? "Archived · final score saved" : "Unpublished draft · safe to prep"
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1",
					children: steps.map((step) => {
						const stateClasses = step.state === "completed" ? "border-emerald-200 bg-emerald-50/70 text-emerald-900" : step.state === "current" ? "border-[#EA580C] bg-orange-50 text-slate-900 ring-1 ring-[#EA580C]/20" : step.state === "blocked" ? "border-amber-200 bg-amber-50/50 text-amber-900" : "border-slate-200 bg-slate-50 text-slate-600";
						const handleStepClick = () => {
							if (step.stepNumber === 1) onEditMatchSetup();
							else if (step.stepNumber === 3) onOpenConnection();
							else if (step.stepNumber === 4) {
								if (obsConnected) onOpenMapSources();
								else onOpenCamerasTab();
							} else setWorkflowExpanded(true);
						};
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleStepClick,
							title: step.detail,
							className: `text-left rounded-lg border px-2.5 py-2 transition-colors hover:border-slate-400 ${stateClasses}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-[10px] font-bold uppercase opacity-75",
									children: ["Step ", step.stepNumber]
								}), step.state === "completed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" }) : step.state === "blocked" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-3.5 h-3.5 text-amber-600 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: `w-3.5 h-3.5 shrink-0 ${step.state === "current" ? "text-[#EA580C]" : "text-slate-400"}` })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold truncate mt-0.5",
								children: step.shortTitle
							})]
						}, step.stepNumber);
					})
				})
			]
		}), workflowExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 lg:grid-cols-12 gap-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-3.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-xs font-bold uppercase tracking-wider text-slate-900",
							children: "Steps 1–4 · Match & Studio Readiness"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onEditMatchSetup,
							className: "min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit Match Setup" })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 text-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: [
											"1–2. Match Initialized (",
											match.gameName || "Sport",
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500 truncate",
										children: [
											match.teamAName || "Team A",
											" vs",
											" ",
											match.teamBName || "Team B",
											" ·",
											" ",
											isPublicLive ? "Public" : isEnded ? "Ended" : "Unpublished Draft"
										]
									})]
								}), !isBroadcasterRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/admin/scoreboard/${match.id}`,
									className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Scorer" })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: "3–4. OBS Bridge, Scenes & Cameras"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500 truncate",
										children: obsConnected ? `OBS Connected (${profile.obsScenes.length} scenes · ${onlineCameras.length}/${enabledCameras.length} cams online)` : "Connect Windows Bridge or OBS WebSocket 4455"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: onOpenConnection,
										className: "min-h-[30px] px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100",
										children: "OBS Setup"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: obsConnected ? onOpenMapSources : onOpenCamerasTab,
										className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-orange-50 border border-orange-200 text-[11px] font-semibold text-[#EA580C] hover:bg-orange-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: obsConnected ? "Map Sources" : "Cameras" })]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-900 truncate",
											children: "OBS Browser Source Scoreboard URL"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${showScoreboardOnYoutube ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`,
											children: showScoreboardOnYoutube ? "YouTube + Web" : "Website Embed Only"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: handleCopyOverlayUrl,
											className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#EA580C] hover:underline",
											children: [copiedOverlay ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedOverlay ? "Copied" : "Copy URL" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: onOpenOverlayTab,
											className: "text-[11px] font-semibold text-slate-600 hover:text-slate-900",
											children: "Customize →"
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-[10px] text-slate-500 break-all",
									children: scoreboardOverlayUrl
								})]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C]",
								children: "Step 5 · YouTube Live Connection"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-sm font-bold text-slate-900 mt-0.5",
								children: "Connect Ongoing Broadcast Output"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setShowPlayerPreview((v) => !v),
								className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shrink-0",
								children: [showPlayerPreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showPlayerPreview ? "Hide Embed" : "Preview Embed" })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500 leading-relaxed",
							children: "1. Start streaming from OBS Studio to YouTube Live. 2. Paste the YouTube Live URL or 11-char ID below without restarting OBS."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: (e) => {
								e.preventDefault();
								onSaveYouTubeOutput(e, true);
							},
							className: "space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onChangeYtProviderDraft("youtube"),
										className: `min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${ytProviderDraft === "youtube" ? "border-[#EA580C] bg-orange-50 text-slate-900" : "border-slate-200 bg-white text-slate-600"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Youtube, { className: "w-3.5 h-3.5 text-red-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "YouTube Live" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onChangeYtProviderDraft("mediamtx"),
										className: `min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${ytProviderDraft === "mediamtx" ? "border-[#EA580C] bg-orange-50 text-slate-900" : "border-slate-200 bg-white text-slate-600"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "MediaMTX Direct" })]
									})]
								}),
								ytProviderDraft === "youtube" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: ytInputDraft,
										onChange: (e) => onChangeYtInputDraft(e.target.value),
										placeholder: "https://youtube.com/live/... or 11-char Video ID",
										className: "w-full min-h-[38px] px-3 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
									}), ytInputDraft.trim() && parsedDraftYt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[11px] font-mono ${parsedDraftYt.valid ? "text-emerald-700" : "text-red-600"}`,
										children: parsedDraftYt.valid ? `Extracted Video ID: ${parsedDraftYt.videoId}` : parsedDraftYt.error
									})]
								}),
								ytVerification && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `p-2 rounded-lg text-[11px] border ${ytVerification.available ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-amber-50 border-amber-200 text-amber-900"}`,
									children: ytVerification.available ? `Verified: "${ytVerification.title || ytVerification.videoId}"` : ytVerification.message
								}),
								onToggleScoreboardOnYoutube && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-start gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50/80 text-[11px] text-slate-700 cursor-pointer hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: showScoreboardOnYoutube,
										disabled: togglingScoreboardOnYoutube || isEnded,
										onChange: (e) => onToggleScoreboardOnYoutube(e.target.checked),
										className: "w-4 h-4 mt-0.5 rounded border-slate-300 text-[#EA580C] shrink-0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "leading-snug",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "text-slate-900 block",
											children: [
												"Scoreboard on YouTube",
												" ",
												togglingScoreboardOnYoutube ? "(Saving...)" : ""
											]
										}), showScoreboardOnYoutube ? "Checked: Shown on YouTube Live (via OBS) and MaidanLive." : "Unchecked: Hidden on YouTube — shown only inside MaidanLive embedded video."]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "submit",
										disabled: savingYtOutput || verifyingYtOutput || ytProviderDraft === "youtube" && Boolean(parsedDraftYt && !parsedDraftYt.valid),
										className: "flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingYtOutput || verifyingYtOutput ? "Verifying & Saving..." : ytProviderDraft === "mediamtx" ? "Save MediaMTX Output" : "Verify & Connect YouTube" })]
									})
								})
							]
						}),
						showPlayerPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "relative aspect-video w-full rounded-lg overflow-hidden border border-slate-800 bg-black",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveStreamPlayer, {
								provider: match.activeStreamingProvider,
								youtubeVideoId: match.youtubeVideoId || "",
								title: match.matchTitle
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700",
								children: "Steps 6–7 · Launch & Lifecycle"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-sm font-bold text-slate-900 mt-0.5",
								children: "Activate or Finish Match"
							})] }),
							!isEnded && !isPublicLive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									!outputReady && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900",
										children: "Link a valid YouTube Video ID (or switch to MediaMTX) in Step 5 before activating on the Player Portal."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: activatingBroadcast || !outputReady,
										onClick: onActivateBroadcast,
										className: "w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-600 disabled:opacity-45",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5 fill-current" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activatingBroadcast ? "Activating Broadcast..." : "Activate MaidanLive Broadcast" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500 leading-snug",
										children: "Publishes stream to Player Portal viewers and pushes Live notification while applying your privacy & scoreboard defaults."
									})
								]
							}),
							isPublicLive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 font-medium flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 text-red-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "LIVE on Player Portal" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/live/${match.id}`,
										target: "_blank",
										rel: "noreferrer",
										className: "inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Watch" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: endingBroadcast,
									onClick: onRequestEndBroadcast,
									className: "w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-100 disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleStop, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: endingBroadcast ? "Ending..." : "End MaidanLive Broadcast" })]
								})]
							}),
							!isPublicLive && !isEnded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: endingBroadcast,
								onClick: onRequestEndBroadcast,
								className: "w-full min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-[11px] font-semibold hover:bg-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleStop, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Close / Discard Draft" })]
							}),
							isEnded && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-2.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] text-slate-700",
								children: "Broadcast ended cleanly. Final scores and match history are preserved."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-2 border-t border-slate-200",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onOpenNextMatchSetup,
							className: "w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Initialize Next Match" })]
						})
					})]
				})
			]
		})]
	});
}
// src/components/obsStudio/BroadcastGuideDrawer.tsx
var GUIDE_SECTIONS = [
	{
		id: "program-vs-preview",
		badge: "CONCEPT 01",
		icon: Tv,
		titleMixed: "PROGRAM OUTPUT vs CAMERA COMPOSITION (Live aur Preview ka Farq)",
		titleHinglish: "PROGRAM OUTPUT aur CAMERA COMPOSITION me Farq Samjhein",
		titleEnglish: "Understanding PROGRAM OUTPUT vs CAMERA COMPOSITION (Preview)",
		summaryMixed: "Control Room me left/top panel \"PROGRAM OUTPUT\" wo real feed dikhata hai jo abhi OBS aur YouTube par LIVE chal rahi hai. Right side \"CAMERA COMPOSITION\" aapka staging desk hai jahan aap agle cameras aur layout tayyar karte hain.",
		summaryHinglish: "PROGRAM OUTPUT wo real screen hai jo abhi OBS se YouTube par ja rahi hai. CAMERA COMPOSITION aapka planning area hai jahan aap next camera ya split-screen set karte hain — jab tak APPLY button nahi dabate, live broadcast disturb nahi hota.",
		summaryEnglish: "PROGRAM OUTPUT always reflects what OBS Studio is genuinely broadcasting live right now. CAMERA COMPOSITION is your staging workspace where you select cameras and pick layouts before sending them live.",
		bulletsMixed: [
			"IN PROGRAM badge = Ye camera abhi live YouTube/OBS feed me chal raha hai.",
			"SELECTED badge = Ye camera aapne next composition ke liye chuna hai (abhi live cut nahi hua).",
			"APPLY TO LIVE BROADCAST dabane par hi OBS Studio me naya layout ya camera live hota hai.",
			"Quick Switch Mode (OFF by default): Agar aap single-click me turant camera cut karna chahte hain to hi isse ON karein."
		],
		bulletsHinglish: [
			"IN PROGRAM = Camera abhi live chal raha hai.",
			"SELECTED = Camera next layout ke liye ready hai, live abhi change nahi hua.",
			"Jab ready ho jaayein tab \"APPLY TO LIVE BROADCAST\" dabayein.",
			"Fast single-camera cutting ke liye \"Quick Switch\" ON kar sakte hain."
		],
		bulletsEnglish: [
			"IN PROGRAM means the camera is actively included in the current OBS program scene.",
			"SELECTED means the camera is staged in your next layout without interrupting live viewers.",
			"Click APPLY TO LIVE BROADCAST to apply the staged camera/layout in OBS and confirm the switch.",
			"Enable Quick Switch Mode only if you want single clicks on camera tiles to cut fullscreen live immediately."
		],
		jumpLabel: "Open Live Production Desk",
		jumpTarget: "live"
	},
	{
		id: "bridge-obs",
		badge: "STEP 01",
		icon: Laptop,
		titleMixed: "Step 1: Windows OBS Bridge & OBS Studio Connect Karein",
		titleHinglish: "Step 1: OBS Studio aur Windows Bridge Connect Karein",
		titleEnglish: "Step 1: Connect OBS Studio & Windows Bridge",
		summaryMixed: "Sabse pehle apne Windows laptop par OBS Studio 28+ open karein aur Tools -> WebSocket Server Settings enable karein (default port 4455). Phir MaidanLive Windows Bridge app open karke 1-click Pair karein.",
		summaryHinglish: "Laptop par OBS open karein -> Tools -> WebSocket Server Settings ON karein (port 4455). Ab MaidanLive Bridge app pair karein — koi router port kholne ki zaroorat nahi.",
		summaryEnglish: "Open OBS Studio 28+ on your streaming PC, enable WebSocket Server (Tools -> WebSocket Server Settings, port 4455), then launch and pair the MaidanLive Windows OBS Bridge.",
		bulletsMixed: [
			"Header me \"BRIDGE ONLINE\" aur \"OBS CONNECTED\" green dikhna chahiye.",
			"Agar \"OBS DISCONNECTED\" dikhe to check karein ki OBS khula hai aur WebSocket password sahi hai.",
			"Advanced setup ke liye \"OBS Connection & Agent\" tab me Direct WS ya CLI Agent options bhi available hain."
		],
		bulletsHinglish: [
			"Header me BRIDGE ONLINE aur OBS CONNECTED hona chahiye.",
			"Error aaye to OBS WebSocket password aur port 4455 verify karein.",
			"Direct WebSocket ya manual config JSON bhi OBS Connection tab me mil jaata hai."
		],
		bulletsEnglish: [
			"Confirm both BRIDGE ONLINE and OBS CONNECTED appear in the Broadcast Header.",
			"If OBS shows an authentication error, verify the WebSocket password matches OBS -> Tools -> WebSocket Server Settings.",
			"Advanced manual registration and Direct WebSocket settings remain accessible inside OBS Connection & Agent."
		],
		jumpLabel: "Open OBS Connection & Bridge",
		jumpTarget: "connection"
	},
	{
		id: "map-sources",
		badge: "STEP 02",
		icon: Camera,
		titleMixed: "Step 2: Dynamic OBS Camera Source Mapping + Mobile QR Cameras",
		titleHinglish: "Step 2: OBS Camera Sources Map Karein ya Mobile Camera Jodein",
		titleEnglish: "Step 2: Map Dynamic OBS Sources & Connect Mobile Cameras",
		summaryMixed: "MaidanLive automatically aapke OBS ke saare inputs/sources (jaise USB Capture Card, Elgato, IP Camera, Browser Source) detect karta hai. \"Map OBS Sources\" se aap bata sakte hain ki kaunsa OBS input camera hai aur uska naam (CAM 1, WIDE, CLOSE-UP) kya rakhna hai.",
		summaryHinglish: "OBS ke saare sources (USB Camera, HDMI Capture, NDI, VDO.Ninja) automatically list ho jaate hain. \"Map OBS Sources\" khol kar sirf camera sources ko tick karein aur CAM 1, WIDE jaise easy names dein.",
		summaryEnglish: "MaidanLive dynamically discovers inputs from OBS Studio (GetInputList). Use Map OBS Sources to mark which OBS inputs are cameras (excluding mics or overlays) and give them clear production names like CAM 1 or WIDE.",
		bulletsMixed: [
			"Microphones (Audio Input) ya MaidanLive Scoreboard ko camera ke roop me tick na karein.",
			"Smartphone se shoot karne ke liye kisi camera tile ka QR icon dabayein aur phone browser me scan karein.",
			"Naya camera add karne ke baad \"Refresh OBS Sources\" dabane par list turant update hoti hai."
		],
		bulletsHinglish: [
			"Mic aur Scoreboard overlay ko camera list me tick na karein.",
			"Phone ko camera banane ke liye Tile par QR icon dabayein aur phone se scan karein.",
			"Naya USB/Capture source jodne par Refresh OBS Sources button dabayein."
		],
		bulletsEnglish: [
			"Leave microphones, desktop audio, and overlay browser sources unchecked in the Camera Source Mapper.",
			"For smartphone cameras, click the QR icon on any camera tile and open the link on your field phone.",
			"Whenever you plug in or rename an OBS source, click Refresh OBS Sources to sync."
		],
		jumpLabel: "Open OBS Source Mapper",
		jumpTarget: "map_sources"
	},
	{
		id: "multi-cam-pip",
		badge: "STEP 03",
		icon: Layers,
		titleMixed: "Step 3: Single, Split, Grid & PIP (Picture-in-Picture) Switching",
		titleHinglish: "Step 3: Single, Split, Grid aur PIP Layouts Use Karna",
		titleEnglish: "Step 3: Single, Multi-Camera Splits, Grid & PIP Switching",
		summaryMixed: "Multiple cameras dikhane ke liye bas Camera Grid se 2, 3, ya 4+ cameras par click karke select karein, Composition pane me layout (jaise 2-Split, 4-Quad Grid, ya PIP) chunein, aur APPLY TO LIVE BROADCAST button dabayein.",
		summaryHinglish: "2 ya zyada cameras ek sath dikhane ke liye camera tiles par click karein -> Split / Grid / PIP chunein -> PIP me Main + Inset Corner & Size set karein -> APPLY TO LIVE BROADCAST dabayein.",
		summaryEnglish: "Click multiple camera tiles to stage them together, pick a layout (Single, 2-Split, 3-Split, 4-Grid, PIP, Main+N, or N-Grid), review the 16:9 blueprint, and click APPLY TO LIVE BROADCAST.",
		bulletsMixed: [
			"PIP Mode: Main Camera full screen rehta hai aur Secondary Camera corner chhote box me dikhta hai. Aap Top-Left, Top-Right, Bottom-Left, Bottom-Right aur Small/Medium/Large size set kar sakte hain.",
			"Non-Destructive: Camera switch karte waqt YouTube stream band ya restart nahi hoti, aur user ki apni OBS scenes delete nahi hotin.",
			"Save Preset se aap apna favourite 2-cam ya PIP setup 1-click button ke roop me save kar sakte hain."
		],
		bulletsHinglish: [
			"PIP me Main Cam full screen par aur Secondary Cam corner box me chalta hai — corner aur size aap control kar sakte hain.",
			"Scene/Layout change karne par YouTube Live bilkul continuous chalta rehta hai.",
			"Bar-bar use hone wale combos ko Save Preset se save kar lein."
		],
		bulletsEnglish: [
			"In PIP mode, choose Main Camera, Secondary (Inset) Camera, Corner Position (4 corners), and Size (Small/Medium/Large).",
			"Switching layouts updates OBS scene items cleanly without deleting user scenes or interrupting YouTube Live.",
			"Use Save Preset to recall frequent multi-camera layouts in one click."
		],
		jumpLabel: "Open Composition Workspace",
		jumpTarget: "live"
	},
	{
		id: "scoreboard-youtube",
		badge: "STEP 04",
		icon: Sparkles,
		titleMixed: "Step 4: Scoreboard Overlay Top Layer, Sponsors & YouTube Live",
		titleHinglish: "Step 4: Live Scoreboard Overlay aur YouTube Output Setup",
		titleEnglish: "Step 4: Scoreboard Overlay Layering, Sponsors & YouTube Output",
		summaryMixed: "Har camera switch ya split layout ke baad MaidanLive automatic check karta hai ki \"MaidanLive_Scoreboard_Overlay\" sabse upar (topmost layer) par rahe, taaki score aur sponsor logos hamesha saaf dikhen.",
		summaryHinglish: "Aap chahe Single Cam chalayein ya PIP/Grid, Scoreboard Overlay hamesha top layer par rehta hai. Live score badalte hi OBS me graphics bina refresh kiye update hote hain.",
		summaryEnglish: "Whenever you apply a layout, MaidanLive keeps MaidanLive_Scoreboard_Overlay enabled at the highest scene z-index above all cameras, while score updates stream in real time via Socket.IO.",
		bulletsMixed: ["Overlay Studio button se full 16:9 scoreboard theme, sponsor tickers aur corner position customize karein.", "Scoreboard & Sponsors tab me YouTube Live URL/Video ID link kar sakte hain bina OBS stream roke."],
		bulletsHinglish: ["Overlay Studio se full theme aur sponsor banners customize karein.", "Include Live Scoreboard Layer checkbox ON rakhein taaki score har layout par automatic aaye."],
		bulletsEnglish: ["Use Overlay Studio or the Scoreboard & Sponsors tab to adjust theme, overlay mode, position, and active sponsors.", "Keep \"Include Live Scoreboard Layer\" checked when applying layouts to preserve scoreboard visibility on top."],
		jumpLabel: "Open Scoreboard & Sponsors",
		jumpTarget: "overlay"
	},
	{
		id: "preview-limits",
		badge: "PRO TIPS",
		icon: Cpu,
		titleMixed: "Live Preview Performance, Auto-Pause & Troubleshooting",
		titleHinglish: "Live Preview Kaise Kaam Karta Hai & Troubleshooting Guide",
		titleEnglish: "Live Preview Architecture, Limitations & Troubleshooting",
		summaryMixed: "OBS Studio laptop par local 60fps preview dikhata hai, lekin browser Control Room me bandwidth aur CPU bachane ke liye MaidanLive do efficient modes use karta hai: (1) Smart OBS Snapshots (compact 640×360 JPEG every 1s–5s), aur (2) Smartphone cams ke liye Live WebRTC.",
		summaryHinglish: "Browser ko hang hone se bachane ke liye OBS Snapshots compact JPEG frames (1s–5s) par chalte hain aur tab minimize karne par automatically pause ho jaate hain. Phone cameras ke liye Live WebRTC mode instant smooth video dikhata hai.",
		summaryEnglish: "To keep your broadcast PC fast and avoid saturating upload bandwidth, OBS previews use rate-limited compact JPEG snapshots (640x360) synced via a concurrency queue, and automatically pause whenever the browser tab is hidden.",
		bulletsMixed: [
			"Limitation: OBS Snapshots local OBS preview ki tarah 60fps raw video stream nahi karte (1–3 sec interval par updated live frames dikhate hain); mobile VDO.Ninja cams \"Live WebRTC\" mode me full motion chalti hain.",
			"Agar kisi tile me \"Preview unavailable\" dikhe to check karein ki OBS Source ka naam exact match hai aur wo OBS me active/initialized hai.",
			"OBS Scene mismatch ya lag aane par header me \"Sync OBS\" dabakar fresh snapshot lein."
		],
		bulletsHinglish: [
			"Note: OBS Snapshots bandwidth bachane ke liye har 1–3s me frame update karte hain (60fps OBS window ki tarah raw video nahi).",
			"Tab switch karne par polling auto-pause hoti hai taaki match stream smooth rahe.",
			"Source preview na aaye to Camera Source Mapper me exact OBS source name check karein."
		],
		bulletsEnglish: [
			"Known limitation: OBS source snapshots update at the selected polling interval (1s–5s) rather than streaming full 60fps raw video through the backend. Use Live WebRTC for VDO.Ninja smartphone monitors.",
			"Polling automatically pauses when the browser tab is inactive to protect streaming CPU and upload bandwidth.",
			"If a tile reports preview unavailable, verify the mapped OBS input name exists in OBS Studio and is active."
		]
	},
	{
		id: "live-graphics-studio",
		badge: "STEP 05",
		icon: Sparkles,
		titleMixed: "Step 5: Live Graphics Studio & Saved Ads (One-Click SHOW LIVE)",
		titleHinglish: "Step 5: Live Sponsor Ads, Banners, QR Codes & Auto-Triggers Chalayein",
		titleEnglish: "Step 5: Live Broadcast Graphics Studio, Saved Ads Library & Automation",
		summaryMixed: "Live Graphics Studio me custom sponsor banners, logos, QR codes aur promotional text 1920x1080 canvas par design karein. Saved Ads Library me ek baar save karke match ke dauran jab chahein one-click SHOW LIVE dabayein — OBS Browser Source par bina YouTube stream reload kiye live dikhega.",
		summaryHinglish: "Apne sponsors ke liye banners, lower-thirds, corner logos aur QR cards banakar Saved Ads Library me save karein. Live match ke beech kisi bhi card par duration (5s, 15s, Permanent) choose karke \"SHOW LIVE\" dabane par ad turant broadcast par chal jaata hai.",
		summaryEnglish: "Design custom sponsor banners, lower thirds, corner logos, and scannable QR cards on the 1920x1080 canvas. Save ads once into your persistent library and click SHOW LIVE anytime during the broadcast — animations push instantly via Socket.IO over your existing OBS Browser Source without reloading YouTube.",
		bulletsMixed: [
			"One-Click SHOW LIVE: Saved Ad card par optional duration override chunein aur SHOW LIVE dabayein; HIDE LIVE ya CLEAR LIVE se turant hatayein.",
			"Replace vs Stack Mode: Single active ad ke liye \"Replace Active\" aur multiple simultaneous overlays ke liye \"Stack Multiple\" use karein.",
			"Broadcast Ad Queue: Multiple ads ko serial order me play karne ke liye \"+Q\" dabakar queue chalayein.",
			"Event Automation: Boundary Four, Six, Wicket, Timeout, ya Half-Time par automatic sponsor graphic dikhane ke liye Event Rules enable karein."
		],
		bulletsHinglish: [
			"Saved Ads Library se ek click me SHOW LIVE aur HIDE LIVE chalayein.",
			"Replace Active ya Stack Multiple mode se single ya multi-ad playback control karein.",
			"Queue aur Event Rules (4, 6, Wicket, Timeout, Half-Time) se auto-ads run karein."
		],
		bulletsEnglish: [
			"Click SHOW LIVE on any Saved Ad card with an optional temporary duration override, or open the Studio editor to design custom layers.",
			"Use Replace Active for one clean ad at a time or Stack Multiple to display a corner logo alongside a bottom banner.",
			"Configure the Ad Playback Queue or bind Saved Ads to 12 live scoring/match events with cooldown protection."
		],
		jumpLabel: "Open Live Graphics Studio",
		jumpTarget: "graphics"
	},
	{
		id: "larix-mediamtx",
		badge: "LARIX + MEDIAMTX",
		icon: Camera,
		titleMixed: "Larix Broadcaster + MediaMTX Camera Workflow (VDO.Ninja ke Saath Parallel Mode)",
		titleHinglish: "Larix Broadcaster + MediaMTX Mobile Camera Setup (VDO.Ninja Bilkul Safe)",
		titleEnglish: "Larix Broadcaster + MediaMTX Camera Input (Alongside VDO.Ninja)",
		summaryMixed: "Agar aap unstable ground internet ya high-bitrate mobile camera chahte hain to \"+ Larix Cam\" se Larix Broadcaster (RTMP ya SRT) camera jodein. Phone feed local PC ke MediaMTX par aati hai aur OBS Studio use FFmpeg Media Source se receive karta hai — VDO.Ninja cameras bilkul pehle ki tarah chalti rehti hain.",
		summaryHinglish: "High-bitrate ya SRT mobile streaming ke liye Larix Broadcaster add karein: Phone (Larix) -> Local PC MediaMTX (:1935 RTMP / :8890 SRT) -> OBS Media Source -> YouTube Live. Aap same match me VDO.Ninja aur Larix dono mix kar sakte hain.",
		summaryEnglish: "Add Larix Broadcaster cameras (RTMP or SRT) alongside VDO.Ninja in the same match. Mobile streams ingest directly into MediaMTX and pull into OBS Studio as FFmpeg Media Sources—zero video passes through the MaidanLive backend, and VDO.Ninja continues working even without MediaMTX.",
		bulletsMixed: [
			"1. Cameras Tab ya Grid me \"+ Larix Cam\" dabayein, Camera Name aur RTMP/SRT choose karein -> scoped Stream Key + QR generate ho jayegi.",
			"2. Phone aur Laptop ek Wi-Fi par hon to modal me PC ka LAN IP (192.168.x.x) select karke QR scan karein ya Full URL Larix app me paste karein.",
			"3. Larix me Record start hote hi MaidanLive \"Larix Streaming\" status dikhata hai; \"Sync OBS\" dabane par OBS me Media Source auto-ban jaata hai.",
			"4. Security & Match Isolation: Har match ka stream path aur secret key alag hota hai — ek match ki key doosre match me publish nahi kar sakti.",
			"5. Deployment URL Switching: Localhost se VPS/domain par shift hone par sirf .env me MAIDANLIVE_SERVER_URL / MEDIAMTX_*_URL update karein."
		],
		bulletsHinglish: [
			"\"+ Larix Cam\" -> Protocol (RTMP/SRT) -> Phone Larix app me QR scan ya URL paste karein.",
			"Local Wi-Fi par Larix setup ke liye PC ka LAN IP (192.168.x.x) choose karein.",
			"\"Sync OBS\" button OBS Studio me FFmpeg Media Source automatically create/update karta hai.",
			"Domain/Server change karne ke liye sirf .env URLs update karna kaafi hai."
		],
		bulletsEnglish: [
			"Click \"+ Larix Cam\", pick RTMP or SRT, and scan the generated Larix QR code or paste the Server URL + Stream Key/StreamID into Larix Broadcaster.",
			"For local PC ingest, pick your PC LAN IP (192.168.x.x) in the Larix modal so mobile phones connect directly over Wi-Fi.",
			"Click \"Sync OBS\" to automatically provision the FFmpeg Media Source inside OBS Studio with hardware-friendly reconnect settings.",
			"Every camera stream path and key is cryptographically scoped to a single match and camera; revoke or rotate keys anytime without affecting other cameras.",
			"All MediaMTX & server endpoints read centrally from .env so migrating from localhost to a public domain requires only .env edits."
		],
		jumpLabel: "Open Cameras & Larix Setup",
		jumpTarget: "cameras"
	}
];
function BroadcastGuideDrawer({ open, onClose, onJumpTo }) {
	const [language, setLanguage] = (0, import_react.useState)("mixed");
	const [search, setSearch] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onClose]);
	const filteredSections = (0, import_react.useMemo)(() => {
		const q = search.trim().toLowerCase();
		if (!q) return GUIDE_SECTIONS;
		return GUIDE_SECTIONS.filter((sec) => {
			return [
				sec.badge,
				sec.titleMixed,
				sec.titleHinglish,
				sec.titleEnglish,
				sec.summaryMixed,
				sec.summaryHinglish,
				sec.summaryEnglish,
				...sec.bulletsMixed,
				...sec.bulletsHinglish,
				...sec.bulletsEnglish
			].join(" ").toLowerCase().includes(q);
		});
	}, [search]);
	if (!open) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-[2px]",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Broadcast Control Room Usage Guide",
		onClick: onClose,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			onClick: (e) => e.stopPropagation(),
			className: "w-full max-w-xl h-full bg-slate-950 text-slate-100 border-l border-slate-800 shadow-2xl flex flex-col",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-4 border-b border-slate-800 bg-slate-900/95 flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#EA580C]/20 border border-[#EA580C]/40 text-[#EA580C]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "w-4 h-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-bold text-white tracking-wide",
								children: "Broadcast Control Room Guide"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-400 mt-1",
							children: "Step-by-step live production handbook — Hinglish + English"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "Close Broadcast Guide",
						className: "min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-3 border-b border-slate-800 bg-slate-900/60 space-y-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
							children: "Guide Language"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800",
							children: [
								{
									id: "mixed",
									label: "Hinglish + English"
								},
								{
									id: "hinglish",
									label: "Hinglish"
								},
								{
									id: "english",
									label: "English"
								}
							].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setLanguage(opt.id),
								className: `min-h-[28px] px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${language === opt.id ? "bg-[#EA580C] text-white" : "text-slate-400 hover:text-white"}`,
								children: opt.label
							}, opt.id))
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: search,
							onChange: (e) => setSearch(e.target.value),
							placeholder: "Search PIP, Bridge, OBS source, QR, preview...",
							className: "w-full min-h-[36px] pl-9 pr-3 text-xs bg-slate-950 border border-slate-800 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-[#EA580C]"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 overflow-y-auto p-5 space-y-4",
					children: filteredSections.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400",
						children: [
							"No matching guide steps found for “",
							search,
							"”. Clear search to view all steps."
						]
					}) : filteredSections.map((sec) => {
						const Icon = sec.icon;
						const title = language === "hinglish" ? sec.titleHinglish : language === "english" ? sec.titleEnglish : sec.titleMixed;
						const summary = language === "hinglish" ? sec.summaryHinglish : language === "english" ? sec.summaryEnglish : sec.summaryMixed;
						const bullets = language === "hinglish" ? sec.bulletsHinglish : language === "english" ? sec.bulletsEnglish : sec.bulletsMixed;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-start justify-between gap-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mt-0.5 w-7 h-7 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-[#EA580C] shrink-0",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "inline-block font-mono text-[10px] font-bold tracking-wider uppercase text-orange-400",
												children: sec.badge
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-sm font-bold text-white leading-snug mt-0.5",
												children: title
											})]
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-300 leading-relaxed",
									children: summary
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "space-y-1.5",
									children: bullets.map((b, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-start gap-2 text-xs text-slate-300",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "leading-relaxed",
											children: b
										})]
									}, idx))
								}),
								sec.jumpTarget && sec.jumpLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "pt-1",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											onJumpTo(sec.jumpTarget);
											onClose();
										},
										className: "min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-semibold text-orange-300 hover:border-[#EA580C] hover:text-white transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [sec.jumpLabel, " →"] })
									})
								})
							]
						}, sec.id);
					})
				})
			]
		})
	});
}
// src/components/obsStudio/CameraSourceMappingModal.tsx
function classifyObsInput(inputName, inputKind, scoreboardSourceName) {
	const nameLower = inputName.toLowerCase();
	const kindLower = inputKind.toLowerCase();
	if (kindLower.includes("wasapi") || kindLower.includes("pulse") || kindLower.includes("coreaudio") || kindLower.includes("alsa") || kindLower.includes("jack") || nameLower.includes("mic/aux") || nameLower.includes("desktop audio")) return "audio";
	if (scoreboardSourceName && nameLower === scoreboardSourceName.toLowerCase() || nameLower.includes("scoreboard") || nameLower.includes("sponsor") || nameLower.includes("overlay") || kindLower.includes("text_") || kindLower.includes("color_source")) return "overlay";
	return "video";
}
function CameraSourceMappingModal({ open, onClose, obsConnected, obsInputs, obsScenes, existingCameras, scoreboardSourceName, onRefreshObsInputs, onSaveMappings }) {
	const [rows, setRows] = (0, import_react.useState)([]);
	const [refreshing, setRefreshing] = (0, import_react.useState)(false);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [manualSourceName, setManualSourceName] = (0, import_react.useState)("");
	const [manualDisplayName, setManualDisplayName] = (0, import_react.useState)("");
	const buildRows = (0, import_react.useMemo)(() => (inputs) => {
		const camByInput = new Map(existingCameras.filter((c) => c.obsInputName).map((c) => [c.obsInputName.trim(), c]));
		let camCounter = existingCameras.length;
		return inputs.map((inp) => {
			const matched = camByInput.get(inp.inputName);
			const category = classifyObsInput(inp.inputName, inp.inputKind, scoreboardSourceName);
			const guessedDefaultName = matched ? matched.label || matched.name : category === "video" ? (() => {
				camCounter += 1;
				return `CAM ${camCounter}`;
			})() : inp.inputName;
			return {
				obsInputName: inp.inputName,
				inputKind: inp.inputKind || inp.unversionedInputKind || "obs_input",
				category,
				isCamera: matched ? matched.enabled : category === "video",
				displayName: guessedDefaultName,
				obsSceneName: matched?.obsSceneName || obsScenes[0] || "",
				existingCameraId: matched?.cameraId
			};
		});
	}, [
		existingCameras,
		obsScenes,
		scoreboardSourceName
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setRows(buildRows(obsInputs));
	}, [
		open,
		obsInputs,
		buildRows
	]);
	async function handleRefresh() {
		try {
			setRefreshing(true);
			const latest = await onRefreshObsInputs();
			setRows(buildRows(latest));
		} finally {
			setRefreshing(false);
		}
	}
	function handleAddManualRow() {
		const cleanSource = manualSourceName.trim();
		if (!cleanSource) return;
		if (rows.some((r) => r.obsInputName === cleanSource)) return;
		setRows((prev) => [{
			obsInputName: cleanSource,
			inputKind: "manual_obs_input",
			category: "video",
			isCamera: true,
			displayName: manualDisplayName.trim() || cleanSource,
			obsSceneName: obsScenes[0] || ""
		}, ...prev]);
		setManualSourceName("");
		setManualDisplayName("");
	}
	async function handleSave() {
		const selectedOrExisting = rows.filter((r) => r.isCamera || r.existingCameraId);
		if (selectedOrExisting.length === 0) return;
		try {
			setSaving(true);
			await onSaveMappings(selectedOrExisting.map((r) => ({
				cameraId: r.existingCameraId,
				obsInputName: r.obsInputName,
				displayName: r.displayName.trim() || r.obsInputName,
				obsSceneName: r.obsSceneName.trim() || void 0,
				inputKind: r.inputKind,
				isCamera: r.isCamera
			})));
			onClose();
		} finally {
			setSaving(false);
		}
	}
	const selectedCount = rows.filter((r) => r.isCamera).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "OBS Camera Source Mapping (Dynamic Discovery)",
		maxWidthClass: "max-w-4xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold text-slate-900",
							children: "Select which OBS inputs are live Production Cameras (audio & overlays stay excluded)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-slate-600",
							children: [
								"Give each OBS source a friendly broadcast name like ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
									className: "font-mono",
									children: "CAM 1"
								}),
								",",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
									className: "font-mono",
									children: "WIDE"
								}),
								", or ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
									className: "font-mono",
									children: "CLOSE-UP"
								}),
								"."
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !obsConnected || refreshing,
						onClick: handleRefresh,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-40 whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: refreshing ? "Scanning OBS..." : "Refresh OBS Sources" })]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-12 gap-2 items-end",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold text-slate-600 mb-1",
								children: "Add Custom OBS Source Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: manualSourceName,
								onChange: (e) => setManualSourceName(e.target.value),
								placeholder: "e.g., HDMI Capture 1 or CamLink 4K",
								className: "w-full min-h-[36px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold text-slate-600 mb-1",
								children: "Display Camera Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: manualDisplayName,
								onChange: (e) => setManualDisplayName(e.target.value),
								placeholder: "e.g., CAM 1 - WIDE",
								className: "w-full min-h-[36px] px-3 text-xs border border-slate-300 rounded-lg"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "sm:col-span-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !manualSourceName.trim(),
								onClick: handleAddManualRow,
								className: "w-full min-h-[36px] px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40",
								children: "+ Add Source Row"
							})
						})
					]
				}),
				rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-dashed border-slate-300 p-6 text-center space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-7 h-7 text-slate-400 mx-auto" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold text-slate-700",
						children: obsConnected ? "No OBS sources cached yet — click \"Refresh OBS Sources\" above to scan OBS Studio." : "OBS Studio is offline. Connect OBS Studio first or add a custom OBS source name above."
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-h-80 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-200",
					children: rows.map((row, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center ${row.isCamera ? "bg-orange-50/40" : "bg-white"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:col-span-4 flex items-start gap-2.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: row.isCamera,
									onChange: (e) => {
										const checked = e.target.checked;
										setRows((prev) => prev.map((item, i) => i === idx ? {
											...item,
											isCamera: checked
										} : item));
									},
									"aria-label": `Mark ${row.obsInputName} as camera source`,
									className: "mt-0.5 w-4 h-4 rounded border-slate-300 text-[#EA580C] shrink-0"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-mono font-bold text-slate-900 truncate",
										children: row.obsInputName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 mt-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${row.category === "video" ? "bg-emerald-50 text-emerald-700" : row.category === "audio" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`,
											children: [row.category === "video" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-2.5 h-2.5" }) : row.category === "audio" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-2.5 h-2.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-2.5 h-2.5" }), row.category === "video" ? "Video Source" : row.category === "audio" ? "Audio Only" : "Overlay"]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-mono text-slate-400 truncate",
											children: row.inputKind
										})]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:col-span-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold uppercase text-slate-500 mb-0.5",
									children: "Display Name in Studio"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: row.displayName,
									disabled: !row.isCamera && !row.existingCameraId,
									onChange: (e) => {
										const val = e.target.value;
										setRows((prev) => prev.map((item, i) => i === idx ? {
											...item,
											displayName: val
										} : item));
									},
									placeholder: "CAM 1 / WIDE",
									className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:col-span-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[10px] font-semibold uppercase text-slate-500 mb-0.5",
									children: "Default OBS Scene"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										list: "obs-scenes-datalist",
										value: row.obsSceneName,
										disabled: !row.isCamera && !row.existingCameraId,
										onChange: (e) => {
											const val = e.target.value;
											setRows((prev) => prev.map((item, i) => i === idx ? {
												...item,
												obsSceneName: val
											} : item));
										},
										placeholder: "Auto / Scene name",
										className: "w-full min-h-[34px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
									})]
								})]
							})
						]
					}, row.obsInputName))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("datalist", {
					id: "obs-scenes-datalist",
					children: obsScenes.map((sc) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: sc }, sc))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-slate-600 font-mono tabular-nums",
						children: [selectedCount, " source(s) marked as Production Cameras"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[38px] px-4 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving || rows.filter((r) => r.isCamera || r.existingCameraId).length === 0,
							onClick: handleSave,
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving Mappings..." : "Save Camera Source Mappings" })]
						})]
					})]
				})
			]
		})
	});
}
// src/components/obsStudio/ControlRoomMonitors.tsx
function ScaledScoreboardOverlayLayer({ stream, score, config }) {
	const containerRef = (0, import_react.useRef)(null);
	const [width, setWidth] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const el = containerRef.current;
		if (!el || typeof ResizeObserver === "undefined") return;
		const measure = () => {
			const w = el.getBoundingClientRect().width;
			if (w > 0) setWidth(w);
		};
		measure();
		const ro = new ResizeObserver(() => measure());
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	if (!stream) return null;
	const scale = width > 0 ? width / 1920 : .35;
	const showScoreboard = resolveScoreboardVisibilityDecision({
		config,
		showScoreboardOnYoutube: stream.showScoreboardOnYoutube,
		orientation: "landscape"
	}).obsVisible;
	const previewConfig = resolveEffectiveOverlayConfig(config, {
		orientation: "landscape",
		destination: "obs"
	});
	const normalizedStream = {
		youtubeInput: "",
		teamALogo: "",
		teamBLogo: "",
		location: "",
		matchDescription: "",
		replayVideoId: "",
		replayInput: "",
		replayAvailable: false,
		replayPublished: false,
		createdAt: "",
		updatedAt: "",
		...stream,
		id: stream.id,
		teamAName: stream.teamAName,
		teamBName: stream.teamBName,
		gameName: stream.gameName || "",
		matchTitle: stream.matchTitle,
		tournamentName: stream.tournamentName,
		status: stream.status,
		youtubeVideoId: stream.youtubeVideoId
	};
	const timeoutInfo = resolveMatchTimeoutState(normalizedStream, score);
	const timeoutDecision = resolveTimeoutOverlayDecision(config, timeoutInfo);
	const { activeItem: activeEventItem, isExiting: isEventExiting, eventPhase } = useBroadcastEventQueue({
		matchId: stream.id,
		overlayConfig: config
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: containerRef,
		"aria-hidden": "true",
		className: "pointer-events-none absolute inset-0 z-20 overflow-hidden flex items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				width: 1920,
				height: 1080,
				transform: `scale(${scale})`,
				transformOrigin: "center center"
			},
			className: "shrink-0 relative pointer-events-none",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastBrandLogoBug, {
					config,
					variant: "canvas",
					zIndex: 24
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastSponsorAdBanner, {
					config,
					variant: "canvas",
					zIndex: 26,
					suppress: timeoutDecision.isAnyTakeoverActive
				}),
				showScoreboard && !timeoutDecision.isAnyTakeoverActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HotstarBroadcastOverlay, {
					stream: normalizedStream,
					score,
					config: previewConfig,
					isPortrait: false,
					activeEventItem,
					isEventExiting,
					eventPhase
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(JioHotstarFullScoreboard, {
					stream: normalizedStream,
					score,
					config,
					timeoutInfo,
					isPortrait: false,
					variant: "canvas",
					zIndex: 31,
					visible: timeoutDecision.showFullScoreboard
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimeoutFullscreenSponsorAd, {
					stream: normalizedStream,
					score,
					config,
					timeoutInfo,
					variant: "canvas",
					isPortrait: false,
					zIndex: 32,
					visible: timeoutDecision.showFullscreenSponsorAd
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastEventAnimationLayer, {
					activeItem: activeEventItem,
					isExiting: isEventExiting,
					overlayConfig: config,
					variant: "canvas",
					isPortrait: false,
					zIndex: 42
				})
			]
		})
	});
}
function ControlRoomMonitors({ cameras, profile, obsConnected, matchStream, liveScore, overlayConfig, previewSnapshots, programSnapshotError, capturingProgramPreview = false, programMonitorMode, onChangeProgramMonitorMode, onRefreshProgramPreview, onOpenSettings, stagedCameraIds, stagedMainCameraId, stagedLayoutType, stagedPipPosition, stagedPipSize, autoFitEnabled, obsTransforms = [], detectedContentMap = {}, onFrameContentDetected }) {
	const enabledCameras = (0, import_react.useMemo)(() => cameras.filter((c) => c.enabled), [cameras]);
	const cameraLookup = (0, import_react.useMemo)(() => new Map(cameras.map((c) => [c.cameraId, c])), [cameras]);
	const obsTransformLookup = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const t of obsTransforms) if (t.sourceName) map.set(t.sourceName, t);
		return map;
	}, [obsTransforms]);
	const programCameras = (0, import_react.useMemo)(() => {
		if (!obsConnected) return [];
		const activeIds = new Set(profile.activeCameraIds || []);
		if (profile.activeCameraId) activeIds.add(profile.activeCameraId);
		return enabledCameras.filter((c) => activeIds.has(c.cameraId) || c.obsSceneName && profile.activeObsScene && c.obsSceneName === profile.activeObsScene);
	}, [
		obsConnected,
		profile.activeCameraIds,
		profile.activeCameraId,
		profile.activeObsScene,
		enabledCameras
	]);
	const effectiveProgramCameras = (0, import_react.useMemo)(() => {
		if (programCameras.length > 0) return programCameras;
		return enabledCameras.filter((c) => Boolean(resolveCameraLiveWebUrl(c))).slice(0, 1);
	}, [programCameras, enabledCameras]);
	const effectiveProgramMode = (0, import_react.useMemo)(() => effectiveProgramCameras.some((c) => Boolean(resolveCameraLiveWebUrl(c))), [effectiveProgramCameras]) && programMonitorMode === "live_video" ? "live_video" : "obs_frame";
	const programBoxes = (0, import_react.useMemo)(() => {
		if (effectiveProgramMode !== "live_video" || effectiveProgramCameras.length === 0) return [];
		const ids = effectiveProgramCameras.map((c) => c.cameraId);
		const primary = profile.activeCameraId && ids.includes(profile.activeCameraId) ? profile.activeCameraId : ids[0];
		return computeObsLayoutBoxes(obsConnected ? profile.activeLayoutType || "SINGLE" : "SINGLE", ids, primary, 1920, 1080, {
			pipPosition: profile.activePipPosition,
			pipSize: profile.activePipSize
		});
	}, [
		effectiveProgramMode,
		effectiveProgramCameras,
		profile.activeCameraId,
		profile.activeLayoutType,
		profile.activePipPosition,
		profile.activePipSize,
		obsConnected
	]);
	const programSnapshot = previewSnapshots["__active_scene__"];
	const stagedBoxes = (0, import_react.useMemo)(() => {
		if (stagedCameraIds.length === 0) return [];
		return computeObsLayoutBoxes(stagedLayoutType, stagedCameraIds, stagedMainCameraId || stagedCameraIds[0], 1920, 1080, {
			pipPosition: stagedPipPosition,
			pipSize: stagedPipSize
		});
	}, [
		stagedLayoutType,
		stagedCameraIds,
		stagedMainCameraId,
		stagedPipPosition,
		stagedPipSize
	]);
	const activeLayoutLabel = LAYOUT_METADATA[profile.activeLayoutType]?.shortLabel || profile.activeLayoutType || "Single";
	const stagedLayoutLabel = LAYOUT_METADATA[stagedLayoutType]?.shortLabel || stagedLayoutType || "Single";
	const renderFeedSurface = (cam, keyPrefix, isSingleProgramFrame = false) => {
		const vdoUrl = resolveCameraLiveWebUrl(cam);
		const snap = previewSnapshots[cam.cameraId] || (isSingleProgramFrame ? programSnapshot : void 0);
		const frameInfo = detectedContentMap[cam.cameraId] || (isSingleProgramFrame ? detectedContentMap["__active_scene__"] : void 0) || null;
		const transform = obsTransformLookup.get(cam.obsInputName || "") || obsTransformLookup.get(cam.obsSceneName || "") || obsTransformLookup.get(cam.name || "") || null;
		const ori = resolveCameraOrientationSummary({
			telemetry: cam.telemetry,
			obsTransform: transform,
			frameContent: frameInfo
		});
		const fitMode = autoFitEnabled ? normalizePreviewFit(cam.previewFit || "contain") : "cover";
		const rotDeg = parseOrientationDegrees(cam.orientationMode);
		const styles = getPreviewMediaStyles({
			rotationDeg: rotDeg,
			previewFit: fitMode,
			isPortraitContent: ori.isPortraitFeed,
			contentAspectRatio: frameInfo?.aspectRatio,
			skipRotation: !vdoUrl
		});
		if (vdoUrl) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
			title: `${cam.label || cam.name}`,
			src: vdoUrl,
			allow: "autoplay; fullscreen; encrypted-media",
			style: styles.transform !== "none" ? {
				transform: styles.transform,
				transformOrigin: "center center"
			} : void 0,
			className: "relative z-[1] w-full h-full border-0 pointer-events-none bg-black transition-transform duration-150"
		}, `${keyPrefix}:${cam.cameraId}:${vdoUrl}`);
		if (snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: snap.imageData,
			alt: cam.label || cam.name,
			onLoad: (e) => {
				if (!onFrameContentDetected) return;
				const info = detectFrameActiveContentOrientation(e.currentTarget);
				if (info) onFrameContentDetected(cam.cameraId, info);
			},
			className: `relative z-[1] w-full h-full ${styles.objectClass} bg-black`
		});
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full h-full flex flex-col items-center justify-center bg-[#060911] text-slate-500 p-2 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, { className: "w-4 h-4 mb-1 opacity-60" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-[10px] font-mono truncate max-w-full",
				children: [
					"CAM ",
					cam.cameraNumber,
					" · ",
					cam.label || cam.name
				]
			})]
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid grid-cols-1 lg:grid-cols-12 gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `lg:col-span-7 rounded-xl p-[1.5px] transition-colors ${obsConnected && profile.obsStreamActive ? "bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 shadow-[0_0_24px_rgba(16,185,129,0.18)]" : obsConnected ? "bg-gradient-to-br from-emerald-500/80 to-slate-700" : "bg-slate-800"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative aspect-video w-full rounded-[10.5px] bg-black overflow-hidden",
				children: [
					effectiveProgramMode === "live_video" && programBoxes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative w-full h-full bg-black",
						children: [programBoxes.map((box) => {
							const cam = cameraLookup.get(box.cameraId);
							if (!cam) return null;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								style: {
									left: `${box.x / 1920 * 100}%`,
									top: `${box.y / 1080 * 100}%`,
									width: `${box.width / 1920 * 100}%`,
									height: `${box.height / 1080 * 100}%`,
									zIndex: box.slotIndex + 1
								},
								className: "absolute overflow-hidden bg-black",
								children: renderFeedSurface(cam, "prog", programBoxes.length === 1)
							}, `cr-prog-${box.cameraId}-${box.slotIndex}`);
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MultiCamSplitBorders, {
							layoutType: obsConnected ? profile.activeLayoutType || "SINGLE" : "SINGLE",
							boxes: programBoxes,
							zIndex: 15
						})]
					}) : obsConnected && programSnapshot ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: programSnapshot.imageData,
						alt: `OBS Program: ${profile.activeObsScene || "Active Scene"}`,
						onLoad: (e) => {
							if (!onFrameContentDetected) return;
							const info = detectFrameActiveContentOrientation(e.currentTarget);
							if (info) onFrameContentDetected("__active_scene__", info);
						},
						className: `w-full h-full ${autoFitEnabled ? "object-contain" : "object-cover"} bg-black`
					}) : !obsConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full h-full flex flex-col items-center justify-center p-4 text-center space-y-2 bg-[#060911]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, { className: "w-7 h-7 text-slate-600" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold text-slate-200",
								children: "OBS Studio Offline"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-400 max-w-xs",
								children: "Connect OBS Studio via Bridge or Direct WebSocket to mirror live program output."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onOpenSettings,
								className: "px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold",
								children: "Configure OBS Connection"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full h-full flex flex-col items-center justify-center p-4 text-center space-y-2 bg-[#060911]",
						children: [
							programSnapshotError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-6 h-6 text-amber-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-6 h-6 text-purple-400 animate-spin" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-300",
								children: programSnapshotError || "Waiting for live OBS program frame..."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: capturingProgramPreview,
								onClick: () => onRefreshProgramPreview(),
								className: "px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 hover:bg-slate-700",
								children: "Refresh Frame"
							})
						]
					}),
					(effectiveProgramMode === "live_video" || !obsConnected) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScaledScoreboardOverlayLayer, {
						stream: matchStream,
						score: liveScore,
						config: overlayConfig
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "absolute inset-x-0 top-0 z-30 p-2 bg-gradient-to-b from-black/80 via-black/35 to-transparent flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-600 text-white text-[11px] font-bold shadow",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Program (ON AIR)" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline-flex px-2 py-0.5 rounded bg-black/75 border border-white/10 font-mono text-[10px] text-slate-200 truncate",
								children: obsConnected ? `${profile.activeObsScene || "Active"} · ${activeLayoutLabel}` : "Offline"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center rounded-md bg-black/75 border border-white/15 p-0.5 text-[10px]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onChangeProgramMonitorMode("live_video"),
										className: `px-1.5 py-0.5 rounded font-semibold ${effectiveProgramMode === "live_video" ? "bg-purple-600 text-white" : "text-slate-300 hover:text-white"}`,
										children: "Web"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onChangeProgramMonitorMode("obs_frame"),
										className: `px-1.5 py-0.5 rounded font-semibold ${effectiveProgramMode === "obs_frame" ? "bg-purple-600 text-white" : "text-slate-300 hover:text-white"}`,
										children: "OBS"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: !obsConnected || capturingProgramPreview,
									onClick: () => onRefreshProgramPreview(),
									title: "Refresh live Program snapshot",
									"aria-label": "Refresh live Program snapshot",
									className: "p-1 rounded-md bg-black/75 border border-white/15 text-slate-200 hover:text-white disabled:opacity-40",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3 h-3 ${capturingProgramPreview ? "animate-spin text-purple-400" : ""}` })
								}),
								obsConnected && profile.obsStreamActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-2 py-0.5 rounded bg-red-600 text-white font-mono text-[10px] font-extrabold tracking-wide",
									children: "LIVE"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-2 py-0.5 rounded bg-slate-900/90 border border-white/15 text-slate-300 font-mono text-[10px] font-bold",
									children: obsConnected ? "READY" : "OFFLINE"
								})
							]
						})]
					})
				]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "lg:col-span-5 rounded-xl border border-slate-700/90 bg-[#0B0F17] overflow-hidden",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative aspect-video w-full bg-black overflow-hidden",
				children: [stagedBoxes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative w-full h-full bg-black",
					children: [stagedBoxes.map((box) => {
						const cam = cameraLookup.get(box.cameraId);
						if (!cam) return null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							style: {
								left: `${box.x / 1920 * 100}%`,
								top: `${box.y / 1080 * 100}%`,
								width: `${box.width / 1920 * 100}%`,
								height: `${box.height / 1080 * 100}%`,
								zIndex: box.slotIndex + 1
							},
							className: "absolute overflow-hidden bg-black",
							children: [renderFeedSurface(cam, "prev", false), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "pointer-events-none absolute bottom-1 left-1 z-10 px-1.5 py-0.5 rounded bg-black/80 border border-purple-500/40 font-mono text-[9px] font-bold text-purple-200",
								children: [
									box.slotIndex + 1,
									" · CAM ",
									cam.cameraNumber
								]
							})]
						}, `cr-prev-${box.cameraId}-${box.slotIndex}`);
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MultiCamSplitBorders, {
						layoutType: stagedLayoutType,
						boxes: stagedBoxes,
						zIndex: 15
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full h-full flex flex-col items-center justify-center p-4 text-center space-y-1.5 bg-[#060911]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-6 h-6 text-purple-400/70" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-slate-300",
							children: "Preview Staging Empty"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500 max-w-[230px]",
							children: "Click camera tiles below or choose a Quick Layout to stage next shot without interrupting ON AIR."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pointer-events-none absolute inset-x-0 top-0 z-30 p-2 bg-gradient-to-b from-black/80 via-black/35 to-transparent flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gradient-to-r from-purple-600 to-violet-600 text-white text-[11px] font-bold shadow",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Preview (Next / Staging)" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "px-2 py-0.5 rounded bg-black/75 border border-purple-500/40 font-mono text-[10px] text-purple-200 truncate",
						children: [
							stagedLayoutLabel,
							" (",
							stagedCameraIds.length,
							")"
						]
					})]
				})]
			})
		})]
	});
}
// src/components/obsStudio/ControlRoomCameraGrid.tsx
var MULTI_VIEW_OPTIONS = [
	"SINGLE",
	"SPLIT_2_H",
	"PIP",
	"SPLIT_3",
	"GRID_4",
	"GRID_5",
	"GRID_6",
	"GRID_8"
];
function isCameraInProgram(cam, profile, obsConnected) {
	if (!obsConnected) return false;
	if (Array.isArray(profile.activeCameraIds) && profile.activeCameraIds.includes(cam.cameraId)) return true;
	return Boolean(profile.activeCameraId === cam.cameraId || cam.obsSceneName && profile.activeObsScene === cam.obsSceneName);
}
function isCameraConnected(cam, profile, obsConnected) {
	if (!cam.enabled || cam.mediamtxRevoked) return false;
	if (cam.status === "ACTIVE" || cam.status === "CONNECTED") return true;
	if (cam.sourceType === "mediamtx" && cam.mediamtxPublisherConnected) return true;
	return isCameraInProgram(cam, profile, obsConnected);
}
/**
* Dynamic responsive grid supporting 1 to 6 cameras:
* 1: single tile
* 2: 2-column grid
* 3: responsive 2-column arrangement
* 4: 2x2 grid
* 5: responsive balanced arrangement (2 on top, 3 on bottom on desktop)
* 6: 3x2 grid on desktop
*/
function resolveSixCamGridClass(count) {
	if (count <= 1) return "grid-cols-1";
	if (count === 2) return "grid-cols-1 sm:grid-cols-2";
	if (count === 3) return "grid-cols-1 sm:grid-cols-2";
	if (count === 4) return "grid-cols-1 sm:grid-cols-2";
	if (count === 5) return "grid-cols-1 sm:grid-cols-2 xl:grid-cols-6";
	if (count === 6) return "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3";
	return "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";
}
function resolveTileSpanClass(count, index) {
	if (count === 5) return index < 2 ? "xl:col-span-3" : "xl:col-span-2";
	return "";
}
function SignalBars({ bars }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "inline-flex items-end gap-[2px] h-3",
		"aria-label": `Signal strength ${bars} of 4`,
		children: [
			1,
			2,
			3,
			4
		].map((level) => {
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-[3px] rounded-[1px] ${level === 1 ? "h-1" : level === 2 ? "h-1.5" : level === 3 ? "h-2.5" : "h-3"} ${bars >= level ? bars <= 2 ? "bg-amber-400" : "bg-emerald-400" : "bg-slate-600/60"}` }, level);
		})
	});
}
function resolveSignalStrength(cam, online) {
	if (cam.status === "ERROR") return 1;
	if (!online) return 0;
	const fps = cam.telemetry?.fpsActual || cam.fps || 30;
	if (fps >= 24) return 4;
	if (fps >= 15) return 3;
	return 2;
}
function resolveAspectLabel(ori, cam) {
	if (ori.isPortraitFeed) return "9:16";
	if (ori.orientation === "SQUARE") return "1:1";
	if (ori.orientation === "LANDSCAPE") return "16:9";
	if (cam.resolution === "640x360" || cam.resolution === "1280x720" || cam.resolution === "1920x1080") return "16:9";
	return cam.resolution || "16:9";
}
function resolveSourceShortLabel(cam) {
	if (cam.sourceType === "vdoninja") return "VDO.Ninja";
	if (cam.sourceType === "mediamtx") return "Larix";
	if (cam.sourceType === "obs_input") return "OBS";
	return cam.sourceType.toUpperCase();
}
function ControlRoomCameraGrid({ cameras, profile, obsConnected, canManageCameras, previewSnapshots, previewErrors = {}, switchingKey, mutingCamId, reconnectingCamId = null, refreshingAllPreviews, selectedCameraIds, mainCameraId, stagedLayoutType, autoFitEnabled, onToggleAutoFit, onSelectMultiViewLayout, onToggleSelectCamera, onCutCameraLive, onToggleAudio, onReconnectCamera, onRefreshAllPreviews, onOpenQrWizard, onOpenLarixWizard, onOpenMapSourcesModal, onOpenCamerasTab, obsTransforms = [], detectedContentMap = {}, onFrameContentDetected }) {
	const [fullscreenCamId, setFullscreenCamId] = (0, import_react.useState)(null);
	const [tabVisible, setTabVisible] = (0, import_react.useState)(() => typeof document === "undefined" || document.visibilityState === "visible");
	(0, import_react.useEffect)(() => {
		if (typeof document === "undefined") return;
		const onVis = () => setTabVisible(document.visibilityState === "visible");
		document.addEventListener("visibilitychange", onVis);
		return () => document.removeEventListener("visibilitychange", onVis);
	}, []);
	const enabledCameras = (0, import_react.useMemo)(() => cameras.filter((c) => c.enabled).sort((a, b) => (a.sortOrder || a.cameraNumber) - (b.sortOrder || b.cameraNumber)), [cameras]);
	const visibleCameras = (0, import_react.useMemo)(() => enabledCameras.slice(0, 8), [enabledCameras]);
	const connectedCount = (0, import_react.useMemo)(() => visibleCameras.filter((cam) => isCameraConnected(cam, profile, obsConnected)).length, [
		visibleCameras,
		profile,
		obsConnected
	]);
	const obsTransformLookup = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const t of obsTransforms) if (t.sourceName) map.set(t.sourceName, t);
		return map;
	}, [obsTransforms]);
	const snapshotTargets = (0, import_react.useMemo)(() => visibleCameras.filter((cam) => !resolveCameraLiveWebUrl(cam)), [visibleCameras]);
	const snapshotTargetsRef = (0, import_react.useRef)(snapshotTargets);
	snapshotTargetsRef.current = snapshotTargets;
	const refreshingRef = (0, import_react.useRef)(refreshingAllPreviews);
	refreshingRef.current = refreshingAllPreviews;
	const onRefreshRef = (0, import_react.useRef)(onRefreshAllPreviews);
	onRefreshRef.current = onRefreshAllPreviews;
	const hasSnapshotTargets = snapshotTargets.length > 0;
	(0, import_react.useEffect)(() => {
		if (!obsConnected || !tabVisible || !hasSnapshotTargets) return;
		const poll = () => {
			if (document.visibilityState !== "visible" || refreshingRef.current) return;
			if (snapshotTargetsRef.current.length > 0) onRefreshRef.current(snapshotTargetsRef.current, { background: true });
		};
		poll();
		const id = window.setInterval(poll, 2500);
		return () => window.clearInterval(id);
	}, [
		obsConnected,
		tabVisible,
		hasSnapshotTargets
	]);
	const fullscreenCam = (0, import_react.useMemo)(() => visibleCameras.find((c) => c.cameraId === fullscreenCamId) || null, [visibleCameras, fullscreenCamId]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-xl shadow-black/10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 border-b border-slate-800/90 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10 text-purple-300",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "h-5 w-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-bold text-white",
									children: "Camera Monitor"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300",
									children: [
										connectedCount,
										"/",
										visibleCameras.length,
										" connected"
									]
								}),
								enabledCameras.length > 8 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: onOpenCamerasTab,
									className: "rounded-md border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-200 transition hover:bg-purple-500/20",
									children: [enabledCameras.length, " configured · Manage all"]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-[11px] text-slate-500",
							children: "Select a feed to stage it, or cut a camera directly to program."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex min-h-9 items-center gap-2 rounded-lg border border-slate-800 bg-[#101624] px-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "h-3.5 w-3.5 text-slate-400" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-medium text-slate-400",
									children: "Layout"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									"aria-label": "Multi-View layout selector",
									value: MULTI_VIEW_OPTIONS.includes(stagedLayoutType) ? stagedLayoutType : "GRID_4",
									onChange: (e) => onSelectMultiViewLayout(e.target.value),
									className: "max-w-[145px] bg-transparent text-xs font-semibold text-slate-100 outline-none",
									children: MULTI_VIEW_OPTIONS.map((opt) => {
										const meta = LAYOUT_METADATA[opt];
										const disabled = opt !== "SINGLE" && visibleCameras.length < meta.minCameras;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: opt,
											disabled,
											className: "bg-slate-900",
											children: meta.shortLabel
										}, opt);
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onToggleAutoFit(!autoFitEnabled),
							role: "switch",
							"aria-checked": autoFitEnabled,
							className: "inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-800 bg-[#101624] px-3 text-[11px] font-semibold text-slate-300 transition hover:border-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto Fit" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${autoFitEnabled ? "bg-emerald-500" : "bg-slate-700"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${autoFitEnabled ? "translate-x-[18px]" : "translate-x-[3px]"}` })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void onRefreshAllPreviews(visibleCameras),
							disabled: refreshingAllPreviews || !visibleCameras.length,
							className: "inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#101624] px-3 text-[11px] font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40",
							title: "Refresh camera previews",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `h-3.5 w-3.5 ${refreshingAllPreviews ? "animate-spin text-purple-300" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: "Refresh"
							})]
						}),
						canManageCameras && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onOpenCamerasTab,
							className: "inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-purple-600 px-3.5 text-[11px] font-bold text-white shadow-lg shadow-purple-950/20 transition hover:bg-purple-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Manage Cameras"]
						})
					]
				})]
			}),
			visibleCameras.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-800/70 bg-[#090E18] px-4 py-2.5 sm:px-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-emerald-400" }),
							connectedCount,
							" Online"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-red-500" }),
							visibleCameras.filter((cam) => cam.status === "ERROR").length,
							" Errors"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-purple-400" }),
							selectedCameraIds.length,
							" Staged"
						]
					}),
					mainCameraId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ml-auto text-[10px] text-slate-500",
						children: ["Main camera: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-slate-300",
							children: visibleCameras.find((cam) => cam.cameraId === mainCameraId)?.label || visibleCameras.find((cam) => cam.cameraId === mainCameraId)?.name || "Assigned"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-3 sm:p-4",
				children: visibleCameras.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#080D16] px-5 py-12 text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 text-slate-500",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-7 w-7" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-bold text-white",
							children: "No cameras configured"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 max-w-md text-xs leading-relaxed text-slate-500",
							children: [
								"Add smartphone VDO.Ninja feeds, Larix RTMP/SRT cameras, or map existing OBS inputs. Up to ",
								8,
								" cameras can be monitored here at once."
							]
						}),
						canManageCameras && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-5 flex flex-wrap justify-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onOpenMapSourcesModal,
								className: "inline-flex min-h-10 items-center gap-2 rounded-lg bg-purple-600 px-4 text-xs font-bold text-white transition hover:bg-purple-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "h-4 w-4" }), "Map OBS Sources"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onOpenCamerasTab,
								className: "inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 transition hover:bg-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Cameras"]
							})]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `grid gap-3 ${resolveSixCamGridClass(visibleCameras.length)}`,
					children: visibleCameras.map((cam, idx) => {
						const inProgram = isCameraInProgram(cam, profile, obsConnected);
						const online = isCameraConnected(cam, profile, obsConnected);
						const slotIndex = selectedCameraIds.indexOf(cam.cameraId);
						const isSelected = slotIndex >= 0;
						const isMuted = Boolean(cam.obsInputMuted ?? cam.audioMuted ?? cam.telemetry?.audioMuted);
						const isSwitching = switchingKey === `cam:${cam.cameraId}`;
						const isReconnecting = reconnectingCamId === cam.cameraId;
						const tileVdoUrl = resolveCameraLiveWebUrl(cam);
						const snap = previewSnapshots[cam.cameraId];
						const previewErr = previewErrors[cam.cameraId];
						const obsTransform = obsTransformLookup.get(cam.obsInputName || "") || obsTransformLookup.get(cam.obsSceneName || "") || obsTransformLookup.get(cam.name || "") || null;
						const frameInfo = detectedContentMap[cam.cameraId] || null;
						const oriSummary = resolveCameraOrientationSummary({
							telemetry: cam.telemetry,
							obsTransform,
							frameContent: frameInfo
						});
						const effectiveFit = autoFitEnabled ? normalizePreviewFit(cam.previewFit || "contain") : "cover";
						const tileRot = parseOrientationDegrees(cam.orientationMode);
						const mediaStyles = getPreviewMediaStyles({
							rotationDeg: tileRot,
							previewFit: effectiveFit,
							isPortraitContent: oriSummary.isPortraitFeed,
							contentAspectRatio: frameInfo?.aspectRatio,
							skipRotation: !tileVdoUrl
						});
						const signalBars = resolveSignalStrength(cam, online);
						const aspectBadge = resolveAspectLabel(oriSummary, cam);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: `group min-w-0 overflow-hidden rounded-xl border bg-[#080D16] transition-all duration-200 ${isSelected ? "border-purple-500 ring-2 ring-purple-500/30 shadow-[0_0_22px_rgba(147,51,234,0.12)]" : inProgram ? "border-red-500/80 shadow-[0_0_18px_rgba(239,68,68,0.10)]" : online ? "border-emerald-500/30 hover:border-emerald-400/70" : "border-slate-800 hover:border-slate-600"} ${resolveTileSpanClass(visibleCameras.length, idx)}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: isSwitching,
								onClick: () => onToggleSelectCamera(cam),
								"aria-label": `Select CAM ${cam.cameraNumber} ${cam.label || cam.name}`,
								className: "relative block aspect-video w-full overflow-hidden bg-black text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-400",
								children: [
									tileVdoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
										title: `CAM ${cam.cameraNumber} ${cam.label || cam.name}`,
										src: tileVdoUrl,
										allow: "autoplay; fullscreen; encrypted-media",
										style: mediaStyles.transform !== "none" ? {
											transform: mediaStyles.transform,
											transformOrigin: "center center"
										} : void 0,
										className: "relative z-[1] h-full w-full border-0 bg-black pointer-events-none"
									}, `tile:${cam.cameraId}:${tileVdoUrl}`) : snap ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: snap.imageData,
										alt: `CAM ${cam.cameraNumber} ${cam.label || cam.name}`,
										onLoad: (e) => {
											if (!onFrameContentDetected) return;
											const info = detectFrameActiveContentOrientation(e.currentTarget);
											if (info) onFrameContentDetected(cam.cameraId, info);
										},
										className: `relative z-[1] h-full w-full bg-black ${mediaStyles.objectClass}`
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_center,_#172033_0%,_#080D16_70%)] p-4 text-center",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-500",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "h-5 w-5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "max-w-full truncate text-xs font-semibold text-slate-300",
												children: cam.label || cam.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "max-w-full truncate text-[10px] text-slate-500",
												children: previewErr ? "Preview unavailable" : obsConnected ? cam.obsInputName || "Waiting for frame" : "OBS disconnected"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 bg-gradient-to-b from-black/90 via-black/45 to-transparent p-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex min-w-0 items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-2 w-2 shrink-0 rounded-full ${cam.status === "ERROR" ? "bg-red-500" : online ? "bg-emerald-400" : "bg-slate-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "truncate text-[11px] font-bold text-white",
													children: [
														"CAM ",
														cam.cameraNumber,
														" · ",
														cam.label || cam.name
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[9px] font-medium text-slate-300/80",
													children: resolveSourceShortLabel(cam)
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex shrink-0 flex-col items-end gap-1",
											children: [isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 rounded-md border border-purple-300/30 bg-purple-600 px-2 py-1 text-[9px] font-extrabold text-white shadow",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3" }),
													"PREVIEW ",
													slotIndex + 1
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `rounded-md px-2 py-1 text-[9px] font-extrabold tracking-wider ${inProgram ? "bg-red-600 text-white" : online ? "border border-emerald-300/20 bg-emerald-500/15 text-emerald-300" : "border border-slate-600 bg-slate-800/90 text-slate-300"}`,
												children: inProgram ? "ON AIR" : online ? "CONNECTED" : cam.status
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2.5 pb-2.5 pt-6",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex min-w-0 items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex h-6 items-center gap-1.5 rounded-md border border-white/10 bg-black/60 px-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SignalBars, { bars: signalBars }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[9px] font-semibold text-slate-200",
													children: "Signal"
												})]
											}), cam.telemetry?.fpsActual && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "rounded-md border border-white/10 bg-black/60 px-2 py-1 font-mono text-[9px] font-semibold text-slate-200",
												children: [Math.round(cam.telemetry.fpsActual), " FPS"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "rounded-md border border-white/10 bg-black/60 px-2 py-1 font-mono text-[9px] font-bold text-slate-200",
											children: aspectBadge
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-slate-800 bg-[#0E1522] p-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-2 flex min-w-0 items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate text-[10px] font-semibold text-slate-400",
										children: isSelected ? `Staged in preview · Slot ${slotIndex + 1}` : inProgram ? "Currently on program" : "Available source"
									}), isMuted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex shrink-0 items-center gap-1 text-[9px] font-bold text-red-300",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "h-3 w-3" }), " MUTED"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: mutingCamId === cam.cameraId,
												onClick: () => void onToggleAudio(cam),
												title: isMuted ? "Unmute microphone" : "Mute microphone",
												"aria-label": isMuted ? `Unmute CAM ${cam.cameraNumber}` : `Mute CAM ${cam.cameraNumber}`,
												className: `flex h-8 w-8 items-center justify-center rounded-lg border transition disabled:opacity-40 ${isMuted ? "border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20" : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white"}`,
												children: isMuted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "h-3.5 w-3.5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: isReconnecting,
												onClick: () => void onReconnectCamera(cam),
												title: "Reconnect camera source",
												"aria-label": `Reconnect CAM ${cam.cameraNumber}`,
												className: "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-40",
												children: isReconnecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5 animate-spin text-purple-300" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlugZap, { className: "h-3.5 w-3.5" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setFullscreenCamId(cam.cameraId),
												title: "Open fullscreen preview",
												"aria-label": `Fullscreen CAM ${cam.cameraNumber}`,
												className: "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-slate-500 hover:text-white",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "h-3.5 w-3.5" })
											}),
											cam.sourceType === "mediamtx" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => onOpenLarixWizard ? onOpenLarixWizard(cam) : onOpenQrWizard(cam),
												title: "Open Larix setup",
												"aria-label": `Larix setup for CAM ${cam.cameraNumber}`,
												className: "flex h-8 w-8 items-center justify-center rounded-lg border border-orange-500/20 bg-orange-500/[0.06] text-orange-300 transition hover:border-orange-400/60 hover:bg-orange-500/10",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "h-3.5 w-3.5" })
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => onOpenQrWizard(cam),
												title: "Open smartphone QR setup",
												"aria-label": `QR setup for CAM ${cam.cameraNumber}`,
												className: "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-slate-500 hover:text-white",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-3.5 w-3.5" })
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !obsConnected || isSwitching,
										onClick: () => void onCutCameraLive(cam),
										className: `inline-flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[10px] font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${inProgram ? "border border-red-500/40 bg-red-600/15 text-red-300" : "bg-purple-600 text-white shadow-md shadow-purple-950/20 hover:bg-purple-500"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-3 w-3" }), isSwitching ? "Switching…" : inProgram ? "ON AIR" : "CUT LIVE"]
									})]
								})]
							})]
						}, cam.cameraId);
					})
				})
			}),
			fullscreenCam && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-[100] flex flex-col bg-black/95 p-3 backdrop-blur-sm sm:p-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3 border-b border-white/10 pb-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 items-center gap-3 text-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "shrink-0 rounded-lg bg-purple-600 px-2.5 py-1.5 font-mono text-[10px] font-extrabold",
							children: ["CAM ", fullscreenCam.cameraNumber]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-bold",
								children: fullscreenCam.label || fullscreenCam.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-[10px] text-slate-400",
								children: [resolveSourceShortLabel(fullscreenCam), " · Fullscreen monitor"]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setFullscreenCamId(null),
						"aria-label": "Close fullscreen camera view",
						className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex min-h-0 flex-1 items-center justify-center py-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "aspect-video w-full max-w-7xl overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl",
						children: resolveCameraLiveWebUrl(fullscreenCam) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
							title: fullscreenCam.label || fullscreenCam.name,
							src: resolveCameraLiveWebUrl(fullscreenCam),
							allow: "autoplay; fullscreen; encrypted-media",
							className: "h-full w-full border-0"
						}, `fs:${fullscreenCam.cameraId}:${resolveCameraLiveWebUrl(fullscreenCam)}`) : previewSnapshots[fullscreenCam.cameraId] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: previewSnapshots[fullscreenCam.cameraId].imageData,
							alt: fullscreenCam.label || fullscreenCam.name,
							className: "h-full w-full bg-black object-contain"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex h-full w-full flex-col items-center justify-center gap-3 text-slate-400",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "h-8 w-8 text-slate-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm",
								children: "Waiting for live feed…"
							})]
						})
					})
				})]
			})
		]
	});
}
// src/components/obsStudio/ObsAudioPeakMeter.tsx
var MIN_DB = -60;
function dbToNorm(db) {
	const num = Number(db);
	if (!Number.isFinite(num) || num <= MIN_DB) return 0;
	if (num >= 0) return 1;
	return (num - MIN_DB) / 60;
}
function formatDb(db, obsConnected) {
	if (!obsConnected || db === void 0 || !Number.isFinite(db) || db <= MIN_DB) return "-inf dB";
	return `${db.toFixed(1)} dB`;
}
function getBadgeStyle(status, obsConnected, theme) {
	if (!obsConnected || status === "OFFLINE") return {
		label: "OFFLINE",
		className: theme === "dark" ? "bg-slate-800 text-slate-300 border-slate-700" : "bg-slate-100 text-slate-600 border-slate-300"
	};
	switch (status) {
		case "MUTED": return {
			label: "MUTED",
			className: theme === "dark" ? "bg-amber-500/20 text-amber-300 border-amber-500/40" : "bg-amber-50 text-amber-800 border-amber-300"
		};
		case "CLIPPING": return {
			label: "CLIPPING",
			className: theme === "dark" ? "bg-red-500/20 text-red-300 border-red-500/45" : "bg-red-50 text-red-700 border-red-300"
		};
		case "OPTIMAL": return {
			label: "BROADCAST READY",
			className: theme === "dark" ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/45" : "bg-emerald-50 text-emerald-700 border-emerald-300"
		};
		case "LOW": return {
			label: "LOW SIGNAL",
			className: theme === "dark" ? "bg-amber-500/15 text-amber-200 border-amber-500/35" : "bg-amber-50 text-amber-700 border-amber-300"
		};
		default: return {
			label: "SILENT",
			className: theme === "dark" ? "bg-slate-800 text-slate-300 border-slate-700" : "bg-slate-100 text-slate-600 border-slate-300"
		};
	}
}
function ObsAudioPeakMeter({ audioMeter, obsConnected, primaryAudioInput = "", availableAudioInputs = [], theme = "light", compact = false, selectingInput = false, togglingMute = false, onSelectPrimaryInput, onToggleMute }) {
	const canvasRef = (0, import_react.useRef)(null);
	const meterConnected = Boolean(obsConnected && (audioMeter ? audioMeter.obsConnected !== false : true));
	const effectivePrimaryInput = audioMeter?.primaryInputName || primaryAudioInput || availableAudioInputs[0] || "";
	const selectableInputs = (0, import_react.useMemo)(() => {
		const merged = /* @__PURE__ */ new Set();
		if (effectivePrimaryInput) merged.add(effectivePrimaryInput);
		for (const item of audioMeter?.availableAudioInputs || []) if (item && item.trim()) merged.add(item.trim());
		for (const item of availableAudioInputs) if (item && item.trim()) merged.add(item.trim());
		return Array.from(merged);
	}, [
		effectivePrimaryInput,
		audioMeter?.availableAudioInputs,
		availableAudioInputs
	]);
	const peakDb = meterConnected && audioMeter ? Number(audioMeter.peakDb ?? MIN_DB) : MIN_DB;
	const peakHoldDb = meterConnected && audioMeter ? Number(audioMeter.peakHoldDb ?? peakDb) : MIN_DB;
	const leftDb = meterConnected && audioMeter ? Number(audioMeter.channelsDb?.[0] ?? peakDb) : MIN_DB;
	const rightDb = meterConnected && audioMeter ? Number(audioMeter.channelsDb?.[1] ?? audioMeter.channelsDb?.[0] ?? peakDb) : MIN_DB;
	const muted = Boolean(meterConnected && audioMeter?.muted);
	const clipping = Boolean(meterConnected && !muted && audioMeter?.clipping);
	const status = meterConnected ? audioMeter?.status || "SILENT" : "OFFLINE";
	const badge = getBadgeStyle(status, meterConnected, theme);
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const dpr = Math.max(1, window.devicePixelRatio || 1);
		const cssWidth = Math.max(180, canvas.clientWidth || 320);
		const cssHeight = compact ? 36 : 46;
		if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
			canvas.width = Math.round(cssWidth * dpr);
			canvas.height = Math.round(cssHeight * dpr);
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, cssWidth, cssHeight);
		const padL = 20;
		const trackW = Math.max(60, cssWidth - padL - 8);
		const barH = compact ? 9 : 11;
		const chOffsets = [{
			label: "L",
			y: 3,
			db: leftDb
		}, {
			label: "R",
			y: compact ? 15 : 18,
			db: rightDb
		}];
		const sweetStart = padL + trackW * dbToNorm(-20);
		const warnStart = padL + trackW * dbToNorm(-6);
		const clipStart = padL + trackW * dbToNorm(-1.5);
		const holdX = padL + trackW * dbToNorm(peakHoldDb);
		for (const ch of chOffsets) {
			ctx.fillStyle = theme === "dark" ? "#8b9ab0" : "#475569";
			ctx.font = "700 10px ui-monospace, SFMono-Regular, Menlo, monospace";
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.fillText(ch.label, 4, ch.y + barH / 2);
			ctx.fillStyle = theme === "dark" ? "#080e1a" : "#e2e8f0";
			ctx.fillRect(padL, ch.y, trackW, barH);
			ctx.fillStyle = theme === "dark" ? "rgba(34, 197, 94, 0.14)" : "rgba(22, 163, 74, 0.16)";
			ctx.fillRect(sweetStart, ch.y, Math.max(1, warnStart - sweetStart), barH);
			ctx.fillStyle = theme === "dark" ? "rgba(245, 158, 11, 0.16)" : "rgba(217, 119, 6, 0.16)";
			ctx.fillRect(warnStart, ch.y, Math.max(1, clipStart - warnStart), barH);
			ctx.fillStyle = theme === "dark" ? "rgba(239, 68, 68, 0.18)" : "rgba(220, 38, 38, 0.18)";
			ctx.fillRect(clipStart, ch.y, Math.max(1, padL + trackW - clipStart), barH);
			const levelNorm = meterConnected ? dbToNorm(ch.db) : 0;
			const fillW = Math.max(0, Math.round(trackW * levelNorm));
			if (fillW > 0) {
				if (muted) ctx.fillStyle = theme === "dark" ? "rgba(148, 163, 184, 0.5)" : "rgba(100, 116, 139, 0.55)";
				else {
					const grad = ctx.createLinearGradient(padL, 0, padL + trackW, 0);
					grad.addColorStop(0, "#0ea5e9");
					grad.addColorStop(.62, "#22c55e");
					grad.addColorStop(.89, "#f59e0b");
					grad.addColorStop(.97, "#ef4444");
					grad.addColorStop(1, "#ef4444");
					ctx.fillStyle = grad;
				}
				ctx.fillRect(padL, ch.y, fillW, barH);
			}
			if (meterConnected && peakHoldDb > -59.5) {
				ctx.fillStyle = clipping ? "#ef4444" : muted ? "#94a3b8" : theme === "dark" ? "#f8fafc" : "#0f172a";
				ctx.fillRect(Math.min(padL + trackW - 2, Math.max(padL, holdX - 1)), ch.y, 2, barH);
			}
		}
		const tickY = compact ? 28 : 34;
		ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
		ctx.fillStyle = theme === "dark" ? "#64748b" : "#64748b";
		ctx.textBaseline = "top";
		for (const dbTick of [
			-60,
			-40,
			-20,
			-12,
			-6,
			-3,
			0
		]) {
			const tx = padL + trackW * dbToNorm(dbTick);
			ctx.fillStyle = theme === "dark" ? "#334155" : "#cbd5e1";
			ctx.fillRect(tx, tickY - 2, 1, 3);
			ctx.fillStyle = dbTick >= -3 ? "#ef4444" : dbTick >= -20 && dbTick <= -6 ? "#16a34a" : "#64748b";
			ctx.textAlign = dbTick === 0 ? "right" : dbTick === -60 ? "left" : "center";
			ctx.fillText(String(dbTick), tx, tickY + 1);
		}
	}, [
		leftDb,
		rightDb,
		peakHoldDb,
		meterConnected,
		muted,
		clipping,
		compact,
		theme
	]);
	const wrapperClass = theme === "dark" ? "rounded-xl border border-slate-800/90 bg-[#0B101B] p-3 space-y-2.5 text-slate-100" : "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5 text-slate-900";
	const statusHelperText = !meterConnected ? "Connect OBS Studio to inspect pre-live audio levels." : audioMeter?.label || (effectivePrimaryInput ? `Monitoring "${effectivePrimaryInput}" (optimal peak -20 to -6 dB).` : "Waiting for OBS audio meter events...");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: wrapperClass,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: `w-4 h-4 shrink-0 ${clipping ? "text-red-500" : status === "OPTIMAL" ? "text-emerald-500" : "text-[#EA580C]"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-bold truncate",
							children: "Primary OBS Audio Peak Meter"
						}), !compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[11px] truncate ${clipping ? "text-red-500 font-semibold" : theme === "dark" ? "text-slate-400" : "text-slate-500"}`,
							title: statusHelperText,
							children: statusHelperText
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${badge.className}`,
					children: badge.label
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 min-w-0 flex-1",
					children: [selectableInputs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						"aria-label": "Primary OBS audio input",
						value: effectivePrimaryInput,
						disabled: !meterConnected || selectingInput || !onSelectPrimaryInput,
						onChange: (e) => onSelectPrimaryInput?.(e.target.value),
						className: `min-h-[30px] max-w-[220px] flex-1 px-2 py-1 rounded-lg border text-[11px] font-semibold truncate disabled:opacity-60 ${theme === "dark" ? "bg-[#121826] border-slate-700 text-slate-100" : "bg-white border-slate-300 text-slate-900"}`,
						children: selectableInputs.map((name) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: name,
							children: name
						}, name))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `text-[11px] font-mono truncate ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`,
						children: meterConnected ? "Auto-detecting primary OBS input..." : "No active audio input"
					}), onToggleMute && effectivePrimaryInput && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: !meterConnected || togglingMute,
						onClick: () => onToggleMute(effectivePrimaryInput, !muted),
						title: muted ? `Unmute ${effectivePrimaryInput}` : `Mute ${effectivePrimaryInput}`,
						className: `min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 disabled:opacity-45 ${muted ? "bg-red-600 text-white border-red-600 hover:bg-red-700" : theme === "dark" ? "bg-[#121826] text-slate-200 border-slate-700 hover:border-slate-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
						children: [muted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: togglingMute ? "..." : muted ? "Muted" : "Mute" })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: theme === "dark" ? "text-slate-400" : "text-slate-500",
						children: "Peak "
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: clipping ? "text-red-500" : status === "OPTIMAL" ? "text-emerald-500" : theme === "dark" ? "text-white" : "text-slate-900",
						children: formatDb(peakDb, meterConnected)
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: theme === "dark" ? "text-slate-400" : "text-slate-500",
						children: "Hold "
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
						className: theme === "dark" ? "text-slate-200" : "text-slate-700",
						children: formatDb(peakHoldDb, meterConnected)
					})] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				ref: canvasRef,
				"aria-label": "Primary OBS audio peak level meter",
				className: `w-full block rounded-lg border ${compact ? "h-[36px]" : "h-[46px]"} ${theme === "dark" ? "border-slate-800 bg-[#080e1a]" : "border-slate-200 bg-white"}`
			})
		]
	});
}
// src/components/obsStudio/ControlRoomRightPanel.tsx
var ACTIVE_LAYOUT_OPTIONS = [
	"SINGLE",
	"SPLIT_2_H",
	"PIP",
	"SPLIT_3",
	"GRID_4",
	"GRID_5",
	"GRID_6",
	"GRID_8",
	"MAIN_PLUS_SECONDARY",
	"DYNAMIC_GRID",
	"SPORT_BROADCAST"
];
var QUICK_LAYOUTS = [
	{
		type: "SINGLE",
		label: "Single",
		minCams: 1,
		icon: Square
	},
	{
		type: "SPLIT_2_H",
		label: "Split (2)",
		minCams: 2,
		icon: Columns2
	},
	{
		type: "PIP",
		label: "PiP",
		minCams: 2,
		icon: PictureInPicture2
	},
	{
		type: "SPLIT_3",
		label: "Triple (3)",
		minCams: 3,
		icon: LayoutGrid
	},
	{
		type: "GRID_4",
		label: "Quad (4)",
		minCams: 4,
		icon: Grid2x2
	},
	{
		type: "GRID_5",
		label: "5-Cam",
		minCams: 5,
		icon: LayoutGrid
	},
	{
		type: "GRID_6",
		label: "6-Cam",
		minCams: 6,
		icon: LayoutGrid
	},
	{
		type: "GRID_8",
		label: "8-Cam",
		minCams: 8,
		icon: LayoutGrid
	}
];
function ControlRoomRightPanel({ cameras, profile, matchStream, obsConnected, canManageCameras, stagedLayoutType, stagedCameraIds, stagedMainCameraId, applyingLayout, transitioningMode, refreshingCams, disconnectingAll, onSelectLayoutType, onSlotClick, onApplyToLive, onCutInstant, onFadeTransition, onRefreshCams, onDisconnectAll, audioMeter, selectingAudioInput = false, togglingAudioMute = false, onSelectPrimaryAudioInput, onTogglePrimaryAudioMute }) {
	const enabledCount = Math.min(8, cameras.filter((c) => c.enabled).length);
	const slotCount = getLayoutSlotCount(stagedLayoutType, Math.max(1, stagedCameraIds.length));
	const cameraMap = new Map(cameras.map((c) => [c.cameraId, c]));
	const fps = obsConnected && profile.obsStats ? Math.round(profile.obsStats.activeFps) : 0;
	const skipped = obsConnected && profile.obsStats ? profile.obsStats.outputSkippedFrames : 0;
	const isLiveStreamActive = Boolean(obsConnected && profile.obsStreamActive);
	let healthLabel = "Offline";
	let healthClass = "bg-slate-800 text-slate-300";
	let healthBars = 0;
	if (obsConnected) {
		if (!isLiveStreamActive) {
			healthLabel = "Standby";
			healthClass = "bg-sky-500/20 text-sky-300";
			healthBars = 3;
		} else if (skipped > 25) {
			healthLabel = "Degraded";
			healthClass = "bg-red-500/20 text-red-300";
			healthBars = 1;
		} else if (skipped > 5) {
			healthLabel = "Fair";
			healthClass = "bg-amber-500/20 text-amber-300";
			healthBars = 2;
		} else {
			healthLabel = "Healthy";
			healthClass = "bg-emerald-500/20 text-emerald-300";
			healthBars = 4;
		}
	}
	const outputProviderLabel = matchStream?.activeStreamingProvider === "mediamtx" ? "MediaMTX Live" : "YouTube Live";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "space-y-3 text-slate-100",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-[0_12px_35px_rgba(0,0,0,0.18)]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "h-4 w-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-xs font-bold tracking-wide text-white",
									children: "Layout Composer"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-[10px] text-slate-500",
									children: "Build your next camera arrangement"
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "shrink-0 rounded-md border border-slate-700/80 bg-slate-900/80 px-2 py-1 font-mono text-[10px] text-slate-400",
							children: [
								stagedCameraIds.length,
								"/",
								enabledCount,
								" CAMS"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500",
								children: "Staged layout"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								"aria-label": "Active staged layout",
								value: stagedLayoutType,
								onChange: (e) => onSelectLayoutType(e.target.value),
								className: "h-10 w-full rounded-xl border border-slate-700/80 bg-[#121A29] px-3 text-xs font-semibold text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15",
								children: ACTIVE_LAYOUT_OPTIONS.map((opt) => {
									const meta = LAYOUT_METADATA[opt];
									const disabled = opt !== "SINGLE" && enabledCount < meta.minCameras;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt,
										disabled,
										children: meta.label
									}, opt);
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500",
									children: "Camera slots"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] text-slate-500",
									children: "Select a slot to change its primary camera"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `grid gap-2 ${slotCount === 1 ? "grid-cols-1" : slotCount >= 7 ? "grid-cols-4" : slotCount === 3 || slotCount === 6 ? "grid-cols-3" : "grid-cols-2"}`,
								children: Array.from({ length: slotCount }, (_, idx) => {
									const camId = stagedCameraIds[idx];
									const cam = camId ? cameraMap.get(camId) : null;
									const isMain = Boolean(camId && (stagedMainCameraId === camId || idx === 0));
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onSlotClick(idx, camId),
										title: cam ? `CAM ${cam.cameraNumber} (${cam.label || cam.name}) — click to set Primary` : `Slot ${idx + 1} empty`,
										className: `group relative flex min-h-[58px] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border px-1.5 py-2 transition-all focus:outline-none focus:ring-2 focus:ring-violet-400/50 ${cam ? isMain ? "border-violet-400/80 bg-violet-500/15 text-white shadow-[inset_0_0_0_1px_rgba(167,139,250,0.12)]" : "border-violet-500/30 bg-violet-950/30 text-violet-100 hover:border-violet-400/70 hover:bg-violet-500/10" : "border-dashed border-slate-700 bg-[#101725] text-slate-500 hover:border-slate-500 hover:bg-slate-800/60"}`,
										children: cam ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-[11px] font-bold tracking-wide",
												children: ["CAM ", cam.cameraNumber]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "max-w-full truncate text-[9px] text-slate-400",
												children: isMain ? "PRIMARY" : cam.label || cam.name
											}),
											isMain && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_7px_rgba(196,181,253,0.8)]" })
										] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold",
											children: idx + 1
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[9px] uppercase tracking-wider",
											children: "Empty slot"
										})] })
									}, idx);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: !obsConnected || stagedCameraIds.length === 0 || applyingLayout,
								onClick: onApplyToLive,
								className: "inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3 text-xs font-bold text-white shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60 disabled:cursor-not-allowed disabled:opacity-40",
								children: [applyingLayout ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: applyingLayout ? "Applying layout to OBS…" : "Apply Layout to Live" })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-slate-800/80 bg-[#090E18] px-3.5 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-2 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500",
									children: "Broadcast output"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `rounded-md px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${healthClass}`,
									children: healthLabel
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800/80 bg-[#101725] px-2.5 py-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[9px] font-medium text-slate-500",
											children: "Destination"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 truncate text-[10px] font-semibold text-slate-200",
											children: outputProviderLabel
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800/80 bg-[#101725] px-2.5 py-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[9px] font-medium text-slate-500",
											children: "Frame rate"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-[11px] font-bold tabular-nums text-slate-200",
											children: obsConnected && fps > 0 ? `${fps} FPS` : "—"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-slate-800/80 bg-[#101725] px-2.5 py-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[9px] font-medium text-slate-500",
											children: "Skipped"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `mt-1 font-mono text-[11px] font-bold tabular-nums ${skipped > 5 ? "text-amber-300" : "text-slate-200"}`,
											children: obsConnected ? skipped : "—"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex items-center justify-between gap-2 text-[10px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 text-slate-400",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-1.5 w-1.5 rounded-full ${isLiveStreamActive ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]" : obsConnected ? "bg-amber-400" : "bg-slate-600"}` }), isLiveStreamActive ? "Stream is broadcasting" : obsConnected ? "OBS connected · stream idle" : "OBS is disconnected"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex h-3 items-end gap-[2px]",
									"aria-label": `${healthBars} of 4 health bars`,
									children: [
										1,
										2,
										3,
										4
									].map((lvl) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-[3px] rounded-[1px] ${lvl === 1 ? "h-1" : lvl === 2 ? "h-1.5" : lvl === 3 ? "h-2.5" : "h-3"} ${healthBars >= lvl ? "bg-emerald-400" : "bg-slate-700"}` }, lvl))
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-800 bg-[#0B101B] p-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-3 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xs font-bold text-white",
						children: "Quick Layouts"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-[10px] text-slate-500",
						children: "One-tap camera presets"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "rounded-md bg-slate-800/70 px-2 py-1 text-[9px] font-semibold text-slate-400",
						children: "PRESETS"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-4 gap-1.5",
					children: QUICK_LAYOUTS.map((ql) => {
						const Icon = ql.icon;
						const active = stagedLayoutType === ql.type;
						const disabled = ql.minCams > enabledCount;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled,
							onClick: () => onSelectLayoutType(ql.type),
							title: disabled ? `Requires ${ql.minCams} enabled cameras` : `Stage ${ql.label} layout`,
							className: `flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-1 py-2 text-[9px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-violet-400/50 disabled:cursor-not-allowed disabled:opacity-30 ${active ? "border-violet-400/70 bg-violet-500/15 text-white shadow-[inset_0_0_0_1px_rgba(167,139,250,0.1)]" : "border-slate-800 bg-[#101725] text-slate-400 hover:border-slate-600 hover:text-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: `h-4 w-4 ${active ? "text-violet-300" : "text-slate-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "max-w-full truncate",
								children: ql.label
							})]
						}, ql.type);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 border-b border-slate-800/80 px-3.5 py-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300",
						children: "Audio monitoring"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-2.5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ObsAudioPeakMeter, {
						audioMeter: audioMeter || profile.audioMeter || null,
						obsConnected,
						primaryAudioInput: profile.primaryAudioInput || "",
						availableAudioInputs: audioMeter?.availableAudioInputs || (profile.obsInputs || []).map((i) => i.inputName),
						theme: "dark",
						compact: true,
						selectingInput: selectingAudioInput,
						togglingMute: togglingAudioMute,
						onSelectPrimaryInput: onSelectPrimaryAudioInput,
						onToggleMute: onTogglePrimaryAudioMute
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-800 bg-[#0B101B] p-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-3 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xs font-bold text-white",
						children: "Operator Actions"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-[10px] text-slate-500",
						children: "Live production controls"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-4 w-4 text-slate-500" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !obsConnected || stagedCameraIds.length === 0 || transitioningMode !== null,
							onClick: onCutInstant,
							className: "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-amber-500/60 hover:bg-amber-500/5 disabled:cursor-not-allowed disabled:opacity-35",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-3.5 w-3.5 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: transitioningMode === "cut" ? "Cutting…" : "Cut · Instant" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !obsConnected || stagedCameraIds.length === 0 || transitioningMode !== null,
							onClick: onFadeTransition,
							className: "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-violet-500/60 hover:bg-violet-500/5 disabled:cursor-not-allowed disabled:opacity-35",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Columns2, { className: "h-3.5 w-3.5 text-violet-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: transitioningMode === "fade" ? "Fading…" : "Fade · 0.5s" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: refreshingCams,
							onClick: onRefreshCams,
							className: "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-emerald-500/60 hover:bg-emerald-500/5 disabled:cursor-not-allowed disabled:opacity-35",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `h-3.5 w-3.5 text-emerald-400 ${refreshingCams ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: refreshingCams ? "Refreshing…" : "Refresh Cameras" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !canManageCameras || disconnectingAll || cameras.length === 0,
							onClick: onDisconnectAll,
							title: canManageCameras ? "Disconnect all active cameras" : "Requires Manage Cameras permission",
							className: "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-red-500/60 hover:bg-red-500/5 disabled:cursor-not-allowed disabled:opacity-35",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unplug, { className: "h-3.5 w-3.5 text-red-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: disconnectingAll ? "Disconnecting…" : "Disconnect All" })]
						})
					]
				})]
			})
		]
	});
}
// src/components/obsStudio/ControlRoomSceneBar.tsx
function ControlRoomSceneBar({ profile, scenes, obsConnected, switchingKey, applyingLayout, triggeringTransition = false, onSwitchObsScene, onApplySavedScene, onTriggerSceneTransition, onAddSceneClick }) {
	const obsScenes = profile.obsScenes || [];
	const hasObsScenes = obsScenes.length > 0;
	const hasScenes = hasObsScenes || scenes.length > 0;
	const activeScene = hasObsScenes ? profile.activeObsScene : profile.activeObsScene;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-xl shadow-black/10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3 sm:px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10 text-purple-300",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "h-5 w-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-bold text-white",
								children: "Live Scene Control"
							}), obsConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-emerald-400" }), "OBS Connected"]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-slate-500" }), "OBS Offline"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-[11px] text-slate-500",
							children: "Switch broadcast scenes and manage your live layout"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onAddSceneClick,
					className: "inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 text-xs font-semibold text-purple-200 transition hover:border-purple-400/60 hover:bg-purple-500/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Scene"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-4 sm:p-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-3 flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-bold uppercase tracking-wider text-slate-300",
							children: "Available Scenes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-[11px] text-slate-500",
							children: "Select a scene to control your broadcast layout"
						})] }), hasScenes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-400",
							children: [hasObsScenes ? obsScenes.length : scenes.length, " Scenes"]
						})]
					}),
					!hasScenes ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-4 py-8 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-slate-400",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorPlay, { className: "h-5 w-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-200",
								children: "No scenes available"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 max-w-sm text-xs leading-relaxed text-slate-500",
								children: "Connect OBS Studio or create a saved layout preset to start managing your live scenes."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onAddSceneClick,
								className: "mt-4 inline-flex items-center gap-2 rounded-lg bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-purple-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Create Your First Scene"]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3",
						children: hasObsScenes ? obsScenes.slice(0, 6).map((sceneName, idx) => {
							const active = obsConnected && activeScene === sceneName;
							const isPreview = obsConnected && Boolean(profile.studioModeEnabled) && profile.previewObsScene === sceneName && !active;
							const busy = switchingKey === `scene:${sceneName}`;
							const friendly = profile.sceneLabels?.[sceneName]?.trim() || sceneName;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: !obsConnected || switchingKey !== null,
								onClick: () => onSwitchObsScene(sceneName),
								className: `group relative flex min-h-[76px] min-w-0 items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${active ? "border-purple-500/70 bg-purple-500/10 shadow-[0_0_18px_rgba(147,51,234,0.10)]" : isPreview ? "border-emerald-500/40 bg-emerald-500/[0.06] hover:border-emerald-400/70" : "border-slate-800 bg-[#101624] hover:border-slate-600 hover:bg-slate-800/70"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-w-0 items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-purple-500/20 text-purple-300" : isPreview ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-800 text-slate-400 group-hover:text-slate-200"}`,
										children: busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorPlay, { className: "h-4 w-4" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex items-center gap-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "truncate text-xs font-bold text-slate-100",
												children: friendly
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 truncate text-[10px] text-slate-500",
											children: busy ? "Switching scene..." : `Scene ${idx + 1}`
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex shrink-0 items-center",
									children: active ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 rounded-md bg-purple-500/15 px-2 py-1 text-[9px] font-bold tracking-wide text-purple-300",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "h-3 w-3" }), "LIVE"]
									}) : isPreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-[9px] font-bold tracking-wide text-emerald-300",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3 w-3" }), "PREVIEW"]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "h-3.5 w-3.5 text-slate-600 transition group-hover:text-slate-300" })
								})]
							}, sceneName);
						}) : scenes.slice(0, 6).map((sc, idx) => {
							const active = obsConnected && profile.activeObsScene === sc.obsSceneName;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: !obsConnected || applyingLayout,
								onClick: () => onApplySavedScene(sc),
								className: `group flex min-h-[76px] min-w-0 items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${active ? "border-purple-500/70 bg-purple-500/10" : "border-slate-800 bg-[#101624] hover:border-slate-600 hover:bg-slate-800/70"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex min-w-0 items-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-purple-500/20 text-purple-300" : "bg-slate-800 text-slate-400 group-hover:text-slate-200"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorPlay, { className: "h-4 w-4" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-xs font-bold text-slate-100",
											children: sc.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-[10px] text-slate-500",
											children: ["Saved Layout · Scene ", idx + 1]
										})]
									})]
								}), active ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex shrink-0 items-center gap-1 rounded-md bg-purple-500/15 px-2 py-1 text-[9px] font-bold text-purple-300",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3" }), "ACTIVE"]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:text-slate-300" })]
							}, sc.id);
						})
					}),
					!obsConnected && hasScenes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-3 flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-300",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" }), "Connect OBS Studio to enable scene switching."]
					})
				]
			}),
			onTriggerSceneTransition && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 border-t border-slate-800/80 bg-[#090E18] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold text-slate-200",
						children: "Studio Mode Transition"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-[10px] text-slate-500",
						children: "Send your OBS preview scene to the live program."
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: !obsConnected || triggeringTransition || switchingKey !== null,
					onClick: onTriggerSceneTransition,
					title: profile.studioModeEnabled && profile.previewObsScene ? `Transition Preview (${profile.previewObsScene}) to Program via OBS Studio Mode` : "Trigger OBS Studio Mode Scene Transition",
					className: "inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 text-xs font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/40 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto",
					children: [triggeringTransition ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "h-4 w-4" }), triggeringTransition ? "Transitioning..." : "Trigger Transition"]
				})]
			})
		]
	});
}
// src/components/obsStudio/ControlRoomReadinessStrip.tsx
function getAudioReadiness(meter) {
	if (!meter || !meter.primaryInputName) return {
		ok: false,
		label: "No Input",
		toneClass: "text-slate-400",
		dotClass: "bg-slate-500",
		status: "Unavailable"
	};
	if (meter.muted) return {
		ok: false,
		label: `${meter.primaryInputName} · Muted`,
		toneClass: "text-amber-300",
		dotClass: "bg-amber-400",
		status: "Muted"
	};
	const db = Number.isFinite(meter.peakDb) ? Math.round(meter.peakDb) : -60;
	if (db > -3) return {
		ok: false,
		label: `${db} dB Peaking`,
		toneClass: "text-red-300",
		dotClass: "bg-red-500 animate-pulse",
		status: "Peaking"
	};
	if (db < -42) return {
		ok: false,
		label: `${db} dB Low`,
		toneClass: "text-amber-300",
		dotClass: "bg-amber-400",
		status: "Low Level"
	};
	return {
		ok: true,
		label: `${db} dB Optimal`,
		toneClass: "text-emerald-300",
		dotClass: "bg-emerald-400",
		status: "Optimal"
	};
}
function ControlRoomReadinessStrip({ obsConnected, bridgeOnline, onlineCameraCount, totalCameraCount, audioMeter, streamTargetReady, streamTargetLabel, hotkeysEnabled, onToggleHotkeys, shortcutsHelpOpen, onToggleShortcutsHelp, quickScorerOpen, onToggleQuickScorer, canQuickScore, onJumpToSettings, onJumpToCameras, onJumpToWorkflow }) {
	const audioStatus = getAudioReadiness(audioMeter);
	const camsReady = onlineCameraCount > 0;
	const readinessItems = [
		{
			label: "OBS Studio",
			value: obsConnected ? "Connected" : bridgeOnline ? "Bridge Ready" : "Offline",
			detail: obsConnected ? "Broadcast controller connected" : bridgeOnline ? "Bridge available · OBS disconnected" : "Connection unavailable",
			icon: Radio,
			ready: obsConnected,
			warning: !obsConnected && bridgeOnline,
			onClick: onJumpToSettings
		},
		{
			label: "Cameras",
			value: `${onlineCameraCount} / ${totalCameraCount}`,
			detail: camsReady ? "Camera connections available" : "No cameras connected",
			icon: Camera,
			ready: camsReady,
			warning: !camsReady,
			onClick: onJumpToCameras
		},
		{
			label: "Audio Input",
			value: audioStatus.status,
			detail: audioStatus.label,
			icon: Volume2,
			ready: audioStatus.ok,
			warning: !audioStatus.ok,
			onClick: void 0
		},
		{
			label: "Stream Destination",
			value: streamTargetReady ? "Ready" : "Not Configured",
			detail: streamTargetLabel,
			icon: Radio,
			ready: streamTargetReady,
			warning: !streamTargetReady,
			onClick: onJumpToWorkflow
		}
	];
	const readyCount = readinessItems.filter((item) => item.ready).length;
	(0, import_react.useEffect)(() => {
		if (!shortcutsHelpOpen) return;
		const onKey = (e) => {
			if (e.key === "Escape") onToggleShortcutsHelp();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [shortcutsHelpOpen, onToggleShortcutsHelp]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-xl shadow-black/10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3 sm:px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-bold text-white",
						children: "Broadcast System Health"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-[11px] text-slate-500",
						children: "Monitor your connections before going live"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-2 w-2 rounded-full ${readyCount === readinessItems.length ? "bg-emerald-400" : "bg-amber-400"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[11px] font-semibold text-slate-300",
						children: [
							readyCount,
							"/",
							readinessItems.length,
							" Checks Ready"
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-4",
				children: readinessItems.map((item) => {
					const Icon = item.icon;
					const statusColor = item.ready ? "text-emerald-400" : item.warning ? "text-amber-400" : "text-slate-400";
					const statusBackground = item.ready ? "border-emerald-500/20 bg-emerald-500/[0.07]" : item.warning ? "border-amber-500/20 bg-amber-500/[0.06]" : "border-slate-800 bg-slate-900/50";
					const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/80 ${statusColor}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${item.ready ? "bg-emerald-500/10 text-emerald-300" : item.warning ? "bg-amber-500/10 text-amber-300" : "bg-slate-800 text-slate-400"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-1.5 w-1.5 rounded-full ${item.ready ? "bg-emerald-400" : item.warning ? "bg-amber-400" : "bg-slate-500"}` }), item.value]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-bold text-slate-200",
								children: item.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 truncate text-[10px] text-slate-500",
								title: item.detail,
								children: item.detail
							})]
						}),
						item.onClick && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute right-3 bottom-3 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-slate-300",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3.5 w-3.5" })
						})
					] });
					return item.onClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: item.onClick,
						title: `Open ${item.label} settings`,
						className: `group relative min-w-0 rounded-xl border p-3 text-left transition-all duration-200 hover:border-slate-600 hover:bg-slate-800/70 focus:outline-none focus:ring-2 focus:ring-purple-500/40 ${statusBackground}`,
						children: content
					}, item.label) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `relative min-w-0 rounded-xl border p-3 ${statusBackground}`,
						title: audioMeter?.primaryInputName ? `Primary audio input: ${audioMeter.primaryInputName}` : "Audio peak meter telemetry",
						children: content
					}, item.label);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-t border-slate-800/80 bg-[#090E18] px-3 py-3 sm:px-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-400",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "h-4 w-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-bold text-slate-200",
							children: "Operator Tools"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] text-slate-500",
							children: "Shortcuts and live scoring controls"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex w-full flex-wrap items-center gap-2 sm:w-auto",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onToggleHotkeys,
								"aria-pressed": hotkeysEnabled,
								title: "Toggle single-key broadcast shortcuts",
								className: `inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-[11px] font-semibold transition sm:flex-none ${hotkeysEnabled ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20" : "border-slate-700 bg-slate-800/60 text-slate-400 hover:border-slate-500 hover:text-slate-200"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "h-3.5 w-3.5" }),
									"Hotkeys",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `rounded px-1.5 py-0.5 text-[9px] ${hotkeysEnabled ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-700 text-slate-400"}`,
										children: hotkeysEnabled ? "ON" : "OFF"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onToggleShortcutsHelp,
								title: "View Control Room keyboard shortcuts",
								className: "inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 text-[11px] font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white sm:flex-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "h-3.5 w-3.5" }),
									"Shortcuts",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
										className: "rounded border border-slate-700 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-orange-300",
										children: "?"
									})
								]
							}),
							canQuickScore && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onToggleQuickScorer,
								"aria-pressed": quickScorerOpen,
								className: `inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border px-4 text-[11px] font-bold transition sm:w-auto ${quickScorerOpen ? "border-orange-400 bg-orange-600 text-white shadow-lg shadow-orange-950/30" : "border-orange-500/30 bg-orange-500/10 text-orange-300 hover:border-orange-400/60 hover:bg-orange-500/20 hover:text-white"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "h-3.5 w-3.5" }),
									quickScorerOpen ? "Close Quick Scorer" : "Quick Scorer",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
										className: "rounded bg-black/20 px-1.5 py-0.5 font-mono text-[10px]",
										children: "L"
									})
								]
							})
						]
					})]
				})
			})
		]
	}), shortcutsHelpOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Control Room Keyboard Shortcuts",
		onClick: (e) => {
			if (e.target === e.currentTarget) onToggleShortcutsHelp();
		},
		className: "fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#0B101B] text-slate-100 shadow-2xl shadow-black/50",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b border-slate-800 px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-orange-400",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "h-5 w-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-bold text-white",
							children: "Keyboard Shortcuts"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-[10px] text-slate-500",
							children: "Control your broadcast without leaving the console"
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onToggleShortcutsHelp,
						"aria-label": "Close shortcuts guide",
						className: "flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition hover:bg-slate-800 hover:text-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4 p-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
						children: [
							{
								key: "1 – 6",
								desc: "Switch saved or OBS scenes"
							},
							{
								key: "Space",
								desc: "Trigger OBS scene transition"
							},
							{
								key: "M",
								desc: "Mute / Unmute primary audio"
							},
							{
								key: "S",
								desc: "Toggle scoreboard overlay"
							},
							{
								key: "L",
								desc: "Open / Close Quick Live Scorer"
							},
							{
								key: "⌘K / Ctrl+K",
								desc: "Open Admin Command Palette"
							},
							{
								key: "?",
								desc: "Open this shortcuts reference"
							}
						].map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-h-[58px] items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-0 text-xs text-slate-300",
								children: row.desc
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
								className: "shrink-0 rounded-lg border border-slate-700 bg-[#151D2B] px-2.5 py-1.5 font-mono text-[11px] font-bold text-orange-300",
								children: row.key
							})]
						}, row.key))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2 rounded-xl border border-blue-500/20 bg-blue-500/[0.06] p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "mt-0.5 h-4 w-4 shrink-0 text-blue-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] leading-relaxed text-slate-400",
							children: "Single-key hotkeys automatically pause while typing inside any input."
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-t border-slate-800 px-5 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] text-slate-500",
						children: "Control Room · Keyboard Guide"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onToggleShortcutsHelp,
						className: "rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white",
						children: "Got it"
					})]
				})
			]
		})
	})] });
}
// src/components/obsGraphics/AdSchedulerPanel.tsx
var COMMON_TIMEZONES = [
	"Asia/Kolkata",
	"UTC",
	"Asia/Dubai",
	"Asia/Singapore",
	"Europe/London",
	"America/New_York",
	"America/Los_Angeles",
	"Australia/Sydney"
];
var WEEKDAY_LABELS = [
	{
		val: 1,
		label: "Mon"
	},
	{
		val: 2,
		label: "Tue"
	},
	{
		val: 3,
		label: "Wed"
	},
	{
		val: 4,
		label: "Thu"
	},
	{
		val: 5,
		label: "Fri"
	},
	{
		val: 6,
		label: "Sat"
	},
	{
		val: 0,
		label: "Sun"
	}
];
function formatCountdownMs(ms) {
	if (!Number.isFinite(ms) || ms <= 0) return "00:00";
	const totalSec = Math.ceil(ms / 1e3);
	const hrs = Math.floor(totalSec / 3600);
	const mins = Math.floor(totalSec % 3600 / 60);
	const secs = totalSec % 60;
	if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
	return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
function todayIsoInTz(tz) {
	try {
		const parts = new Intl.DateTimeFormat("en-CA", {
			timeZone: tz,
			year: "numeric",
			month: "2-digit",
			day: "2-digit"
		}).formatToParts(/* @__PURE__ */ new Date());
		const map = {};
		for (const p of parts) if (p.type !== "literal") map[p.type] = p.value;
		return `${map.year}-${map.month}-${map.day}`;
	} catch {
		return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
	}
}
function defaultStartTimeInTz(tz, offsetMinutes = 5) {
	const future = new Date(Date.now() + offsetMinutes * 6e4);
	try {
		const parts = new Intl.DateTimeFormat("en-GB", {
			timeZone: tz,
			hour12: false,
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit"
		}).formatToParts(future);
		const map = {};
		for (const p of parts) if (p.type !== "literal") map[p.type] = p.value;
		return `${map.hour}:${map.minute}:00`;
	} catch {
		return "19:30:00";
	}
}
function statusBadgeStyle(status) {
	switch (status) {
		case "playing": return "bg-red-100 text-red-800 border-red-200";
		case "preparing":
		case "scheduled": return "bg-emerald-50 text-emerald-800 border-emerald-200";
		case "paused": return "bg-amber-50 text-amber-800 border-amber-200";
		case "completed": return "bg-slate-100 text-slate-700 border-slate-200";
		case "missed":
		case "failed": return "bg-red-50 text-red-700 border-red-200";
		default: return "bg-slate-100 text-slate-500 border-slate-200";
	}
}
var AdSchedulerPanel = ({ matchId, designs, bridgeOnline, scheduleRevision = 0, onNotifySuccess, onNotifyError }) => {
	const nonTemplateDesigns = (0, import_react.useMemo)(() => designs.filter((d) => !d.isTemplate), [designs]);
	const [schedules, setSchedules] = (0, import_react.useState)([]);
	const [serverOffsetMs, setServerOffsetMs] = (0, import_react.useState)(0);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("upcoming");
	const [busyId, setBusyId] = (0, import_react.useState)(null);
	const [expandedHistoryId, setExpandedHistoryId] = (0, import_react.useState)(null);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editingScheduleId, setEditingScheduleId] = (0, import_react.useState)(null);
	const browserTz = (0, import_react.useMemo)(() => {
		try {
			return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
		} catch {
			return "Asia/Kolkata";
		}
	}, []);
	const [formDesignId, setFormDesignId] = (0, import_react.useState)("");
	const [formTimezone, setFormTimezone] = (0, import_react.useState)(browserTz);
	const [formDate, setFormDate] = (0, import_react.useState)(() => todayIsoInTz(browserTz));
	const [formStartTime, setFormStartTime] = (0, import_react.useState)(() => defaultStartTimeInTz(browserTz, 5));
	const [formDuration, setFormDuration] = (0, import_react.useState)(15);
	const [formGracePeriod, setFormGracePeriod] = (0, import_react.useState)(120);
	const [formPriority, setFormPriority] = (0, import_react.useState)(50);
	const [formConflictPolicy, setFormConflictPolicy] = (0, import_react.useState)("prevent");
	const [formBridgePolicy, setFormBridgePolicy] = (0, import_react.useState)("allow_overlay_only");
	const [formEventRestriction, setFormEventRestriction] = (0, import_react.useState)("any");
	const [formSessionPolicy, setFormSessionPolicy] = (0, import_react.useState)("cancel_on_end");
	const [formRepeatRule, setFormRepeatRule] = (0, import_react.useState)("none");
	const [formRepeatIntervalMin, setFormRepeatIntervalMin] = (0, import_react.useState)(15);
	const [formRepeatDailyTimes, setFormRepeatDailyTimes] = (0, import_react.useState)("19:30, 20:30");
	const [formRepeatWeekdays, setFormRepeatWeekdays] = (0, import_react.useState)([6, 0]);
	const [formRepeatEndDate, setFormRepeatEndDate] = (0, import_react.useState)("");
	const [formRepeatEndTime, setFormRepeatEndTime] = (0, import_react.useState)("");
	const [formMaxOccurrences, setFormMaxOccurrences] = (0, import_react.useState)(0);
	const [savingForm, setSavingForm] = (0, import_react.useState)(false);
	const [conflicts, setConflicts] = (0, import_react.useState)([]);
	const [resolvedUtcPreview, setResolvedUtcPreview] = (0, import_react.useState)("");
	const loadSchedules = (0, import_react.useCallback)(async () => {
		if (!matchId) return;
		try {
			setLoading(true);
			const res = await broadcastGraphicsService.listSchedules(matchId);
			setSchedules(res.schedules);
			if (res.serverNowIso) {
				const srvMs = Date.parse(res.serverNowIso);
				if (Number.isFinite(srvMs)) setServerOffsetMs(srvMs - Date.now());
			}
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to load scheduled advertisements."));
		} finally {
			setLoading(false);
		}
	}, [matchId, onNotifyError]);
	(0, import_react.useEffect)(() => {
		loadSchedules();
	}, [loadSchedules, scheduleRevision]);
	const hasLiveTick = schedules.some((s) => [
		"scheduled",
		"preparing",
		"playing"
	].includes(s.status));
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		if (!hasLiveTick) return;
		setNowMs(Date.now());
		const id = window.setInterval(() => setNowMs(Date.now()), 500);
		return () => window.clearInterval(id);
	}, [hasLiveTick]);
	const syncedNowMs = nowMs + serverOffsetMs;
	(0, import_react.useEffect)(() => {
		if (!modalOpen || !matchId || !formDate || !formStartTime) return;
		const timer = window.setTimeout(async () => {
			try {
				const res = await broadcastGraphicsService.checkScheduleConflicts(matchId, {
					scheduledDate: formDate,
					scheduledStartTime: formStartTime,
					timezone: formTimezone,
					durationSeconds: formDuration,
					excludeScheduleId: editingScheduleId || void 0
				});
				setConflicts(res.conflicts || []);
				setResolvedUtcPreview(res.startAtUtc || "");
			} catch {
				setConflicts([]);
				setResolvedUtcPreview("");
			}
		}, 280);
		return () => window.clearTimeout(timer);
	}, [
		modalOpen,
		matchId,
		formDate,
		formStartTime,
		formTimezone,
		formDuration,
		editingScheduleId
	]);
	const openCreateModal = () => {
		setEditingScheduleId(null);
		const firstAd = nonTemplateDesigns[0];
		setFormDesignId(firstAd?.id || "");
		setFormTimezone(browserTz);
		setFormDate(todayIsoInTz(browserTz));
		setFormStartTime(defaultStartTimeInTz(browserTz, 5));
		setFormDuration(firstAd?.defaultDurationSeconds ? Math.max(5, firstAd.defaultDurationSeconds) : 15);
		setFormGracePeriod(120);
		setFormPriority(50);
		setFormConflictPolicy("prevent");
		setFormBridgePolicy("allow_overlay_only");
		setFormEventRestriction("any");
		setFormSessionPolicy("cancel_on_end");
		setFormRepeatRule("none");
		setFormRepeatIntervalMin(15);
		setFormRepeatDailyTimes("19:30, 20:30");
		setFormRepeatWeekdays([6, 0]);
		setFormRepeatEndDate("");
		setFormRepeatEndTime("");
		setFormMaxOccurrences(0);
		setConflicts([]);
		setModalOpen(true);
	};
	const openEditModal = (sch) => {
		setEditingScheduleId(sch.id);
		setFormDesignId(sch.designId);
		setFormTimezone(sch.timezone || browserTz);
		setFormDate(sch.scheduledDate);
		setFormStartTime(sch.scheduledStartTime);
		setFormDuration(sch.durationSeconds);
		setFormGracePeriod(sch.gracePeriodSeconds);
		setFormPriority(sch.priority);
		setFormConflictPolicy(sch.conflictPolicy);
		setFormBridgePolicy(sch.bridgePolicy);
		setFormEventRestriction(sch.eventRestriction);
		setFormSessionPolicy(sch.sessionPolicy);
		setFormRepeatRule(sch.repeatRule || "none");
		setFormRepeatIntervalMin(sch.repeatIntervalMinutes || 15);
		setFormRepeatDailyTimes((sch.repeatDailyTimes || []).join(", "));
		setFormRepeatWeekdays(sch.repeatWeekdays || [6, 0]);
		setFormRepeatEndDate(sch.repeatEndDate || "");
		setFormRepeatEndTime(sch.repeatEndTime || "");
		setFormMaxOccurrences(sch.maxOccurrences || 0);
		setModalOpen(true);
	};
	const handleSaveSchedule = async (e) => {
		e.preventDefault();
		if (!formDesignId) {
			onNotifyError("Please select a Saved Advertisement to schedule.");
			return;
		}
		try {
			setSavingForm(true);
			const dailyTimes = formRepeatDailyTimes.split(",").map((s) => s.trim()).filter(Boolean);
			const payload = {
				designId: formDesignId,
				scheduledDate: formDate,
				scheduledStartTime: formStartTime,
				timezone: formTimezone,
				durationSeconds: formDuration,
				gracePeriodSeconds: formGracePeriod,
				priority: formPriority,
				conflictPolicy: formConflictPolicy,
				bridgePolicy: formBridgePolicy,
				eventRestriction: formEventRestriction,
				sessionPolicy: formSessionPolicy,
				repeatRule: formRepeatRule,
				repeatIntervalMinutes: formRepeatIntervalMin,
				repeatDailyTimes: dailyTimes,
				repeatWeekdays: formRepeatWeekdays,
				repeatEndDate: formRepeatEndDate.trim(),
				repeatEndTime: formRepeatEndTime.trim(),
				maxOccurrences: formMaxOccurrences > 0 ? formMaxOccurrences : 0
			};
			if (editingScheduleId) {
				await broadcastGraphicsService.updateSchedule(editingScheduleId, payload);
				onNotifySuccess("Advertisement schedule updated.");
			} else {
				await broadcastGraphicsService.createSchedule(matchId, payload);
				onNotifySuccess("Advertisement scheduled for automatic live playback.");
			}
			setModalOpen(false);
			await loadSchedules();
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to save advertisement schedule."));
		} finally {
			setSavingForm(false);
		}
	};
	const handleControl = async (scheduleId, action) => {
		try {
			setBusyId(`${scheduleId}:${action}`);
			await broadcastGraphicsService.controlSchedule(scheduleId, action);
			await loadSchedules();
			onNotifySuccess({
				pause: "Schedule paused.",
				resume: "Schedule resumed.",
				cancel: "Schedule cancelled.",
				skip: "Skipped to next scheduled occurrence.",
				play_now: "Triggered scheduled advertisement LIVE.",
				retry: "Schedule queued to retry now."
			}[action]);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to update schedule."));
		} finally {
			setBusyId(null);
		}
	};
	const handleDelete = async () => {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			await broadcastGraphicsService.deleteSchedule(deleteTarget.id);
			setDeleteTarget(null);
			await loadSchedules();
			onNotifySuccess("Scheduled advertisement deleted.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to delete schedule."));
		} finally {
			setDeleting(false);
		}
	};
	const nextUpcoming = (0, import_react.useMemo)(() => {
		return schedules.filter((s) => s.status === "scheduled" || s.status === "preparing").sort((a, b) => Date.parse(a.nextRunAt) - Date.parse(b.nextRunAt))[0];
	}, [schedules]);
	const filteredSchedules = (0, import_react.useMemo)(() => {
		return schedules.filter((s) => {
			if (statusFilter === "upcoming") return [
				"scheduled",
				"preparing",
				"playing",
				"paused"
			].includes(s.status);
			if (statusFilter === "history") return [
				"completed",
				"missed",
				"cancelled",
				"failed"
			].includes(s.status);
			return true;
		});
	}, [schedules, statusFilter]);
	const timezoneOptions = (0, import_react.useMemo)(() => {
		const set = new Set(COMMON_TIMEZONES);
		set.add(browserTz);
		return Array.from(set);
	}, [browserTz]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl border border-slate-200 bg-white overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
					className: "font-display text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Time-Based Advertisement Scheduler (",
						schedules.length,
						")"
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: "Schedule saved advertisements to trigger automatically at exact clock times, recurring intervals, or match breaks."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 text-xs font-semibold",
							children: [
								{
									id: "upcoming",
									label: "Upcoming / Active"
								},
								{
									id: "history",
									label: "Completed & Logs"
								},
								{
									id: "all",
									label: "All"
								}
							].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setStatusFilter(tab.id),
								className: `px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 transition-colors ${statusFilter === tab.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
								children: tab.label
							}, tab.id))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: loadSchedules,
							disabled: loading,
							className: "min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700",
							title: "Refresh Schedules",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${loading ? "animate-spin" : ""}` })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: nonTemplateDesigns.length === 0,
							onClick: openCreateModal,
							className: "min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white whitespace-nowrap shrink-0 disabled:opacity-45",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Schedule Ad" })]
						})
					]
				})]
			}),
			nextUpcoming && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-4 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 text-xs border-b border-slate-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-[#EA580C] shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-slate-300",
							children: "Next Scheduled Ad:"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-white truncate",
							children: nextUpcoming.adName
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-400",
							children: "·"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-slate-300 tabular-nums",
							children: [
								nextUpcoming.scheduledDate,
								" ",
								nextUpcoming.scheduledStartTime,
								" (",
								nextUpcoming.timezone,
								")"
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono font-bold text-emerald-300 tabular-nums",
						children: ["Starts in ", formatCountdownMs(Date.parse(nextUpcoming.nextRunAt) - syncedNowMs)]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: busyId === `${nextUpcoming.id}:play_now`,
						onClick: () => handleControl(nextUpcoming.id, "play_now"),
						className: "px-2.5 py-1 rounded bg-[#EA580C] hover:bg-orange-600 text-white text-[11px] font-bold",
						children: "Play Now"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-4",
				children: nonTemplateDesigns.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 text-center py-4 border border-dashed border-slate-300 rounded-lg",
					children: "Save at least one advertisement in the Saved Ads Library above before scheduling exact playback times."
				}) : filteredSchedules.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center py-6 border border-dashed border-slate-300 rounded-lg space-y-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "w-7 h-7 text-slate-400 mx-auto" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-bold text-slate-800",
							children: statusFilter === "history" ? "No Completed or Missed Schedules Yet" : "No Scheduled Advertisements Queued"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500 max-w-md mx-auto",
							children: "Use Schedule Ad to lock sponsor banners, QR promos, or halftime slates to an exact match clock or recurring interval."
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2.5",
					children: filteredSchedules.map((sch) => {
						const remainingToStartMs = Date.parse(sch.nextRunAt) - syncedNowMs;
						const isPlaying = sch.status === "playing";
						const isScheduled = sch.status === "scheduled" || sch.status === "preparing";
						const isPaused = sch.status === "paused";
						const canRetry = [
							"missed",
							"failed",
							"cancelled"
						].includes(sch.status);
						const isHistoryOpen = expandedHistoryId === sch.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-lg border p-3 space-y-2 ${isPlaying ? "border-emerald-500 bg-emerald-50/40" : "border-slate-200 bg-white"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2.5 min-w-0",
									children: [sch.adThumbnailDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: sch.adThumbnailDataUrl,
										alt: sch.adName,
										className: "w-12 h-8 rounded object-cover border border-slate-200 bg-slate-900 shrink-0"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-12 h-8 rounded bg-slate-900 text-slate-300 text-[10px] font-mono flex items-center justify-center shrink-0",
										children: "AD"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "text-xs font-bold text-slate-900 truncate",
													children: sch.adName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase ${statusBadgeStyle(sch.status)}`,
													children: sch.status
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-600 font-mono tabular-nums mt-0.5",
												children: [
													sch.scheduledDate,
													" ",
													sch.scheduledStartTime,
													" (",
													sch.timezone,
													") ·",
													" ",
													sch.durationSeconds,
													"s · Priority ",
													sch.priority,
													sch.repeatRule !== "none" ? ` · Repeat: ${sch.repeatRule.replace("_", " ")}` : "",
													sch.eventRestriction !== "any" ? ` · ${sch.eventRestriction.replace("_", " ")}` : ""
												]
											}),
											sch.statusReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-amber-700 mt-0.5",
												children: sch.statusReason
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5 shrink-0",
									children: [
										isScheduled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-mono font-bold text-emerald-700 tabular-nums mr-1",
											children: remainingToStartMs > 0 ? `T-${formatCountdownMs(remainingToStartMs)}` : "Due now"
										}),
										isPlaying && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[11px] font-mono font-bold text-red-600 tabular-nums mr-1 inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "ON AIR" })]
										}),
										(isScheduled || isPaused) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: busyId === `${sch.id}:play_now`,
											onClick: () => handleControl(sch.id, "play_now"),
											title: "Trigger Live Immediately",
											className: "px-2 py-1 rounded bg-[#EA580C] hover:bg-orange-600 text-white text-[11px] font-bold inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Run Now" })]
										}),
										isScheduled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busyId === `${sch.id}:pause`,
											onClick: () => handleControl(sch.id, "pause"),
											title: "Pause Schedule",
											className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" })
										}),
										isPaused && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: busyId === `${sch.id}:resume`,
											onClick: () => handleControl(sch.id, "resume"),
											title: "Resume Schedule",
											className: "px-2 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Resume" })]
										}),
										(isScheduled || isPlaying) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busyId === `${sch.id}:skip`,
											onClick: () => handleControl(sch.id, "skip"),
											title: "Skip current occurrence",
											className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, { className: "w-3.5 h-3.5" })
										}),
										canRetry && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: busyId === `${sch.id}:retry`,
											onClick: () => handleControl(sch.id, "retry"),
											title: "Retry Execution",
											className: "px-2 py-1 rounded border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Retry" })]
										}),
										!isPlaying && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => openEditModal(sch),
											title: "Edit Schedule",
											className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" })
										}),
										(isScheduled || isPaused) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busyId === `${sch.id}:cancel`,
											onClick: () => handleControl(sch.id, "cancel"),
											title: "Cancel Schedule",
											className: "p-1.5 rounded border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" })
										}),
										(sch.executionHistory?.length || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setExpandedHistoryId(isHistoryOpen ? null : sch.id),
											title: "Execution History",
											className: "p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-600 inline-flex items-center gap-0.5 text-[10px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-3.5 h-3.5" }), isHistoryOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3 h-3" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setDeleteTarget(sch),
											title: "Delete Schedule",
											className: "p-1.5 rounded border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})
									]
								})]
							}), isHistoryOpen && sch.executionHistory && sch.executionHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "border-t border-slate-200 pt-2 space-y-1 text-[11px] font-mono text-slate-600",
								children: sch.executionHistory.map((log, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										new Date(log.executedAt).toLocaleString(),
										" ·",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "uppercase",
											children: log.status
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 truncate",
										children: log.note || ""
									})]
								}, idx))
							})]
						}, sch.id);
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: modalOpen,
				onClose: () => setModalOpen(false),
				title: editingScheduleId ? "Edit Scheduled Advertisement" : "Schedule Advertisement",
				subtitle: "Set exact broadcast time, timezone, repeat rule, overlap policy, and session safeguards.",
				maxWidthClass: "max-w-2xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveSchedule,
					className: "space-y-4 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "sm:col-span-2 space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "Saved Advertisement"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										required: true,
										value: formDesignId,
										onChange: (e) => {
											const id = e.target.value;
											setFormDesignId(id);
											const found = nonTemplateDesigns.find((d) => d.id === id);
											if (found && found.defaultDurationSeconds > 0 && !editingScheduleId) setFormDuration(found.defaultDurationSeconds);
										},
										className: "w-full min-h-[36px] px-2.5 border border-slate-300 rounded-lg bg-white font-semibold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "-- Select Saved Ad --"
										}), nonTemplateDesigns.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: d.id,
											children: [
												d.name,
												" (",
												d.defaultDurationSeconds === 0 ? "Permanent" : `${d.defaultDurationSeconds}s`,
												")"
											]
										}, d.id))]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "Scheduled Date"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										required: true,
										value: formDate,
										onChange: (e) => setFormDate(e.target.value),
										className: "w-full min-h-[36px] px-2.5 border border-slate-300 rounded-lg font-mono"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "Start Time (HH:mm:ss)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "time",
										step: 1,
										required: true,
										value: formStartTime,
										onChange: (e) => setFormStartTime(e.target.value),
										className: "w-full min-h-[36px] px-2.5 border border-slate-300 rounded-lg font-mono"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "Timezone"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: formTimezone,
										onChange: (e) => setFormTimezone(e.target.value),
										className: "w-full min-h-[36px] px-2.5 border border-slate-300 rounded-lg bg-white font-semibold",
										children: timezoneOptions.map((tz) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: tz,
											children: tz
										}, tz))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold text-slate-700",
											children: "Duration (s)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
											min: 1,
											max: 3600,
											integer: true,
											fallbackValue: 15,
											value: formDuration,
											onNumberChange: setFormDuration,
											placeholder: "e.g., 15",
											className: "w-full min-h-[36px] px-2.5 border border-slate-300 rounded-lg font-mono"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold text-slate-700",
											children: "Priority (1-100)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
											min: 1,
											max: 100,
											integer: true,
											fallbackValue: 50,
											value: formPriority,
											onNumberChange: setFormPriority,
											placeholder: "1–100",
											className: "w-full min-h-[36px] px-2.5 border border-slate-300 rounded-lg font-mono"
										})]
									})]
								})
							]
						}),
						resolvedUtcPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-mono text-slate-500",
							children: ["UTC Execution Time: ", new Date(resolvedUtcPreview).toUTCString()]
						}),
						conflicts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-bold flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-amber-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Time Overlap Detected (",
										conflicts.length,
										")"
									] })]
								}),
								conflicts.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-mono",
									children: [
										"· ",
										c.adName,
										" at ",
										new Date(c.nextRunAt).toLocaleTimeString(),
										" (",
										c.durationSeconds,
										"s, P",
										c.priority,
										")"
									]
								}, c.scheduleId)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px]",
									children: "Set Overlap Policy below to \"Stack\" or \"Replace Lower Priority\" if intentional."
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-200 pt-3 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold text-slate-700",
											children: "Repeat Rule"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: formRepeatRule,
											onChange: (e) => setFormRepeatRule(e.target.value),
											className: "w-full min-h-[34px] px-2 border border-slate-300 rounded-lg bg-white font-semibold",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "none",
													children: "One-Time Only"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "every_x_minutes",
													children: "Every X Minutes"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "daily_times",
													children: "Specific Daily Times"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "weekdays",
													children: "Specific Weekdays"
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold text-slate-700",
											children: "Grace Period (seconds)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
											min: 5,
											max: 3600,
											integer: true,
											fallbackValue: 120,
											value: formGracePeriod,
											onNumberChange: setFormGracePeriod,
											placeholder: "e.g., 120",
											className: "w-full min-h-[34px] px-2 border border-slate-300 rounded-lg font-mono"
										})]
									})]
								}),
								formRepeatRule === "every_x_minutes" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-3 gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-semibold text-slate-600",
												children: "Interval (min)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 1,
												max: 1440,
												integer: true,
												fallbackValue: 15,
												value: formRepeatIntervalMin,
												onNumberChange: setFormRepeatIntervalMin,
												placeholder: "e.g., 15",
												className: "w-full min-h-[32px] px-2 border border-slate-300 rounded font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-semibold text-slate-600",
												children: "End Time"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "time",
												value: formRepeatEndTime,
												onChange: (e) => setFormRepeatEndTime(e.target.value),
												className: "w-full min-h-[32px] px-2 border border-slate-300 rounded font-mono"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-semibold text-slate-600",
												children: "Max Runs (0=∞)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 0,
												max: 500,
												integer: true,
												fallbackValue: 0,
												value: formMaxOccurrences,
												onNumberChange: setFormMaxOccurrences,
												placeholder: "0 = ∞",
												className: "w-full min-h-[32px] px-2 border border-slate-300 rounded font-mono"
											})]
										})
									]
								}),
								formRepeatRule === "daily_times" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold text-slate-600",
										children: "Daily Clock Times (comma-separated HH:mm or HH:mm:ss)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: formRepeatDailyTimes,
										onChange: (e) => setFormRepeatDailyTimes(e.target.value),
										placeholder: "19:30, 20:15, 21:00",
										className: "w-full min-h-[32px] px-2.5 border border-slate-300 rounded font-mono"
									})]
								}),
								formRepeatRule === "weekdays" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold text-slate-600 block",
										children: "Repeat Weekdays"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap gap-1.5",
										children: WEEKDAY_LABELS.map((wd) => {
											const active = formRepeatWeekdays.includes(wd.val);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setFormRepeatWeekdays((prev) => active ? prev.filter((x) => x !== wd.val) : [...prev, wd.val]),
												className: `px-2.5 py-1 rounded border text-[11px] font-semibold ${active ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300"}`,
												children: wd.label
											}, wd.val);
										})
									})]
								}),
								formRepeatRule !== "none" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold text-slate-600",
										children: "Optional Repeat End Date"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: formRepeatEndDate,
										onChange: (e) => setFormRepeatEndDate(e.target.value),
										className: "w-48 min-h-[32px] px-2 border border-slate-300 rounded font-mono"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2.5 border-t border-slate-200 pt-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "Overlap Conflict Policy"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: formConflictPolicy,
										onChange: (e) => setFormConflictPolicy(e.target.value),
										className: "w-full min-h-[32px] px-2 border border-slate-300 rounded bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "prevent",
												children: "Prevent Overlapping"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "stack",
												children: "Stack Multiple Ads"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "replace_lower_priority",
												children: "Replace Lower Priority"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "Match State Filter"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: formEventRestriction,
										onChange: (e) => setFormEventRestriction(e.target.value),
										className: "w-full min-h-[32px] px-2 border border-slate-300 rounded bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "any",
												children: "Run Anytime During Broadcast"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "live_only",
												children: "Only When Match Is Live"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "break_only",
												children: "Only During Break / Half-Time"
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "OBS Bridge Requirement"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: formBridgePolicy,
										onChange: (e) => setFormBridgePolicy(e.target.value),
										className: "w-full min-h-[32px] px-2 border border-slate-300 rounded bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "allow_overlay_only",
											children: "Allow Overlay Output Always (Recommended)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: "require_bridge",
											children: [
												"Require Online OBS Bridge (",
												bridgeOnline ? "Online" : "Offline",
												")"
											]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-700",
										children: "On Match End"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: formSessionPolicy,
										onChange: (e) => setFormSessionPolicy(e.target.value),
										className: "w-full min-h-[32px] px-2 border border-slate-300 rounded bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "cancel_on_end",
											children: "Cancel Pending Jobs"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "miss_on_end",
											children: "Mark Remaining As Missed"
										})]
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 border-t border-slate-200 pt-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setModalOpen(false),
								className: "min-h-[36px] px-4 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingForm || !formDesignId,
								className: "min-h-[36px] px-4 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 font-bold text-white disabled:opacity-45",
								children: savingForm ? "Saving..." : editingScheduleId ? "Save Schedule" : "Create Schedule"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteTarget),
				title: `Delete Schedule for "${deleteTarget?.adName || ""}"?`,
				message: "This permanently removes the scheduled broadcast job and its history.",
				confirmLabel: "Delete Schedule",
				variant: "danger",
				loading: deleting,
				onConfirm: handleDelete,
				onClose: () => setDeleteTarget(null)
			})
		]
	});
};
// src/components/obsGraphics/SavedAdsLibraryPanel.tsx
var SavedAdsLibraryPanel = ({ matchId, tournamentId, graphicsState, designs, loadingDesigns, bridgeOnline = false, scheduleRevision = 0, onRefreshDesigns, onGraphicsStateChange, onOpenStudioNew, onOpenStudioEdit, onNotifySuccess, onNotifyError, compactMode = false }) => {
	const [scopeFilter, setScopeFilter] = (0, import_react.useState)("all");
	const [typeFilter, setTypeFilter] = (0, import_react.useState)("all");
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [durationOverrideMap, setDurationOverrideMap] = (0, import_react.useState)({});
	const [editingDurationId, setEditingDurationId] = (0, import_react.useState)(null);
	const [editingDurationVal, setEditingDurationVal] = (0, import_react.useState)("10");
	const [busyAction, setBusyAction] = (0, import_react.useState)(null);
	const [previewDesign, setPreviewDesign] = (0, import_react.useState)(null);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [queueOpen, setQueueOpen] = (0, import_react.useState)(!compactMode);
	const [rulesOpen, setRulesOpen] = (0, import_react.useState)(false);
	const [queueAddDesignId, setQueueAddDesignId] = (0, import_react.useState)("");
	const [rulesDraft, setRulesDraft] = (0, import_react.useState)([]);
	const [rulesDirty, setRulesDirty] = (0, import_react.useState)(false);
	const activeSlots = graphicsState?.activeSlots || [];
	const hasTimedLive = activeSlots.some((s) => s.visible && s.durationSeconds > 0);
	const queuePlaying = graphicsState?.queueStatus === "playing";
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const [serverOffsetMs, setServerOffsetMs] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		if (!graphicsState?.serverNowIso) return;
		const srv = new Date(graphicsState.serverNowIso).getTime();
		if (!Number.isNaN(srv)) setServerOffsetMs(srv - Date.now());
	}, [graphicsState?.serverNowIso]);
	(0, import_react.useEffect)(() => {
		if (!hasTimedLive && !queuePlaying || graphicsState?.animationsPaused && !queuePlaying) return;
		setNowMs(Date.now());
		const t = window.setInterval(() => setNowMs(Date.now()), 250);
		return () => window.clearInterval(t);
	}, [
		hasTimedLive,
		queuePlaying,
		graphicsState?.animationsPaused
	]);
	const syncedNowMs = nowMs + serverOffsetMs;
	(0, import_react.useEffect)(() => {
		if (rulesDirty) return;
		const existing = new Map((graphicsState?.eventRules || []).map((r) => [r.trigger, r]));
		const merged = BROADCAST_EVENT_TRIGGERS.map((meta) => {
			return existing.get(meta.trigger) || {
				trigger: meta.trigger,
				enabled: false,
				designId: "",
				designName: "",
				durationSeconds: 10,
				cooldownSeconds: meta.defaultCooldown,
				lastTriggeredAt: null
			};
		});
		setRulesDraft(merged);
	}, [graphicsState?.eventRules, rulesDirty]);
	const savedAdsOnly = (0, import_react.useMemo)(() => {
		const q = searchQuery.trim().toLowerCase();
		return designs.filter((d) => {
			if (d.isTemplate) return false;
			if (scopeFilter !== "all" && d.scope !== scopeFilter) return false;
			if (typeFilter !== "all" && d.designType !== typeFilter) return false;
			if (q && !d.name.toLowerCase().includes(q) && !d.designType.toLowerCase().includes(q)) return false;
			return true;
		});
	}, [
		designs,
		scopeFilter,
		typeFilter,
		searchQuery
	]);
	const resolveDurationForShow = (0, import_react.useCallback)((design) => {
		const ov = durationOverrideMap[design.id];
		if (!ov || ov.mode === "saved") return void 0;
		if (ov.mode === "custom") return Math.max(0, Math.min(3600, Math.round(Number(ov.customSec) || 0)));
		return ov.mode;
	}, [durationOverrideMap]);
	const handleShowLive = async (design) => {
		try {
			setBusyAction(`show:${design.id}`);
			const overrideDuration = resolveDurationForShow(design);
			onGraphicsStateChange((await broadcastGraphicsService.showSavedLive(matchId, design.id, {
				durationSecondsOverride: overrideDuration,
				overlapPolicy: graphicsState?.overlapPolicy
			})).graphicsState);
			await onRefreshDesigns();
			const durText = (overrideDuration ?? design.defaultDurationSeconds) === 0 ? "Permanent until hidden" : `${overrideDuration ?? design.defaultDurationSeconds}s`;
			onNotifySuccess(`"${design.name}" is now LIVE on OBS Broadcast (${durText}).`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to push advertisement live."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleHideSlot = async (instanceId) => {
		try {
			setBusyAction(instanceId ? `hide:${instanceId}` : "hide:all");
			onGraphicsStateChange(await broadcastGraphicsService.hideLive(matchId, instanceId));
			onNotifySuccess("Graphic hidden from live broadcast.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to hide graphic."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleClearLive = async () => {
		try {
			setBusyAction("clear");
			onGraphicsStateChange(await broadcastGraphicsService.clearLive(matchId));
			onNotifySuccess("Cleared all live broadcast graphics.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to clear live graphics."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleTogglePauseAnimations = async () => {
		try {
			setBusyAction("pause");
			onGraphicsStateChange(await broadcastGraphicsService.pauseAnimations(matchId, !graphicsState?.animationsPaused));
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to toggle animation pause."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleOverlapPolicyChange = async (policy) => {
		try {
			setBusyAction("policy");
			onGraphicsStateChange(await broadcastGraphicsService.updateSettings(matchId, { overlapPolicy: policy }));
			onNotifySuccess(policy === "stack" ? "Overlap mode set to Stack Multiple (show several ads simultaneously)." : "Overlap mode set to Replace Previous (one active ad at a time).");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to update overlap policy."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleDuplicate = async (design) => {
		try {
			setBusyAction(`dup:${design.id}`);
			await broadcastGraphicsService.duplicateDesign(design.id, `${design.name} (Copy)`);
			await onRefreshDesigns();
			onNotifySuccess(`Duplicated "${design.name}".`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to duplicate design."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleSaveDefaultDuration = async (design) => {
		const secs = Math.max(0, Math.min(3600, Math.round(Number(editingDurationVal) || 0)));
		try {
			setBusyAction(`dur:${design.id}`);
			await broadcastGraphicsService.updateDesign(design.id, { defaultDurationSeconds: secs });
			setEditingDurationId(null);
			await onRefreshDesigns();
			onNotifySuccess(`Default duration for "${design.name}" saved as ${secs === 0 ? "Permanent" : `${secs}s`}.`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to save default duration."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleConfirmDelete = async () => {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			await broadcastGraphicsService.deleteDesign(deleteTarget.id);
			setDeleteTarget(null);
			await onRefreshDesigns();
			onNotifySuccess(`Deleted "${deleteTarget.name}".`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to delete saved graphic."));
		} finally {
			setDeleting(false);
		}
	};
	const handleAddToQueue = async (design) => {
		const nextItem = {
			queueItemId: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
			designId: design.id,
			name: design.name,
			designType: design.designType,
			thumbnailDataUrl: design.thumbnailDataUrl || "",
			durationSeconds: design.defaultDurationSeconds > 0 ? design.defaultDurationSeconds : 10,
			delayAfterSeconds: 3,
			entryAnimation: design.entryAnimation,
			exitAnimation: design.exitAnimation
		};
		const nextQueue = [...graphicsState?.queue || [], nextItem];
		try {
			setBusyAction("queue:update");
			onGraphicsStateChange(await broadcastGraphicsService.updateQueue(matchId, {
				queue: nextQueue,
				queueAutoAdvance: graphicsState?.queueAutoAdvance ?? true
			}));
			onNotifySuccess(`Added "${design.name}" to Broadcast Ad Queue.`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to add item to queue."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleUpdateQueueItem = async (idx, patch) => {
		const queue = [...graphicsState?.queue || []];
		if (!queue[idx]) return;
		queue[idx] = {
			...queue[idx],
			...patch
		};
		try {
			onGraphicsStateChange(await broadcastGraphicsService.updateQueue(matchId, {
				queue,
				queueAutoAdvance: graphicsState?.queueAutoAdvance ?? true
			}));
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to update queue item."));
		}
	};
	const handleMoveQueueItem = async (idx, dir) => {
		const queue = [...graphicsState?.queue || []];
		const target = idx + dir;
		if (target < 0 || target >= queue.length) return;
		const [item] = queue.splice(idx, 1);
		queue.splice(target, 0, item);
		try {
			onGraphicsStateChange(await broadcastGraphicsService.updateQueue(matchId, {
				queue,
				queueAutoAdvance: graphicsState?.queueAutoAdvance ?? true
			}));
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to reorder queue."));
		}
	};
	const handleRemoveQueueItem = async (idx) => {
		const queue = [...graphicsState?.queue || []];
		queue.splice(idx, 1);
		try {
			onGraphicsStateChange(await broadcastGraphicsService.updateQueue(matchId, {
				queue,
				queueAutoAdvance: graphicsState?.queueAutoAdvance ?? true
			}));
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to remove queue item."));
		}
	};
	const handleControlQueue = async (action) => {
		try {
			setBusyAction(`queue:${action}`);
			onGraphicsStateChange(await broadcastGraphicsService.controlQueue(matchId, action));
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to control ad queue."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleSaveEventRules = async () => {
		try {
			setBusyAction("rules:save");
			const nextState = await broadcastGraphicsService.updateSettings(matchId, { eventRules: rulesDraft });
			setRulesDirty(false);
			onGraphicsStateChange(nextState);
			onNotifySuccess("Event-triggered sponsor rules saved.");
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to save event rules."));
		} finally {
			setBusyAction(null);
		}
	};
	const handleTestTrigger = async (trigger) => {
		try {
			setBusyAction(`trigger:${trigger}`);
			const res = await broadcastGraphicsService.testEventTrigger(matchId, trigger);
			onGraphicsStateChange(res.graphicsState);
			if (res.triggered) onNotifySuccess(`Triggered sponsor graphic for ${trigger}.`);
			else onNotifyError(`No enabled rule with a valid Saved Ad assigned for ${trigger} (save rules first).`);
		} catch (err) {
			onNotifyError(extractApiError(err, "Failed to test event trigger."));
		} finally {
			setBusyAction(null);
		}
	};
	const previewSlot = (0, import_react.useMemo)(() => {
		if (!previewDesign) return [];
		return [{
			instanceId: `preview_${previewDesign.id}`,
			designId: previewDesign.id,
			name: previewDesign.name,
			canvasWidth: previewDesign.canvasWidth || 1920,
			canvasHeight: previewDesign.canvasHeight || 1080,
			elements: previewDesign.elements,
			groups: previewDesign.groups,
			entryAnimation: previewDesign.entryAnimation,
			exitAnimation: previewDesign.exitAnimation,
			durationSeconds: 0,
			startedAt: (/* @__PURE__ */ new Date()).toISOString(),
			visible: true,
			triggerSource: "saved_ad"
		}];
	}, [previewDesign]);
	const queueTimerLabel = (0, import_react.useMemo)(() => {
		if (!graphicsState || graphicsState.queueStatus === "idle") return "";
		if (graphicsState.queueStatus === "paused") return `Paused (${Math.max(0, Math.ceil((graphicsState.queuePausedRemainingMs ?? 0) / 1e3))}s left)`;
		if (graphicsState.queueNextActionAt) {
			const remMs = new Date(graphicsState.queueNextActionAt).getTime() - syncedNowMs;
			const remSec = Math.max(0, Math.ceil(remMs / 1e3));
			if (graphicsState.queuePhase === "gap") return `Gap · ${remSec}s until next`;
			return `Showing · ${remSec}s left`;
		}
		return graphicsState.queuePhase === "gap" ? "Gap" : "Showing";
	}, [graphicsState, syncedNowMs]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-slate-800 bg-[#0b1120] text-white p-4 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2.5 h-2.5 rounded-full shrink-0 ${activeSlots.length > 0 ? "bg-red-500 animate-pulse" : "bg-slate-600"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "font-display text-sm font-bold tracking-wide uppercase flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Live Broadcast Graphics Output" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "px-2 py-0.5 rounded bg-slate-800 text-[11px] font-mono text-slate-200 tabular-nums",
									children: [activeSlots.length, " Active"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-400",
								children: "Pushed instantaneously to OBS Browser Source via Socket.IO — never reloads YouTube Live."
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: busyAction === "policy",
									onClick: () => handleOverlapPolicyChange("replace"),
									className: `px-2.5 py-1 rounded-md font-semibold transition-colors ${(graphicsState?.overlapPolicy || "replace") === "replace" ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
									children: "Replace Active"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: busyAction === "policy",
									onClick: () => handleOverlapPolicyChange("stack"),
									className: `px-2.5 py-1 rounded-md font-semibold transition-colors ${graphicsState?.overlapPolicy === "stack" ? "bg-[#EA580C] text-white" : "text-slate-300 hover:text-white"}`,
									children: "Stack Multiple"
								})]
							}),
							activeSlots.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busyAction === "pause",
								onClick: handleTogglePauseAnimations,
								className: "min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-100",
								children: graphicsState?.animationsPaused ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Resume Motion" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pause Motion" })] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busyAction === "clear",
								onClick: handleClearLive,
								className: "min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold text-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Clear Live" })]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onOpenStudioNew,
								className: "min-h-[32px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white shadow-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Graphic / Open Studio" })]
							})
						]
					})]
				}), activeSlots.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1",
					children: activeSlots.map((slot) => {
						const countdown = formatSlotRemainingLabel(slot.durationSeconds, slot.expiresAt, slot.pausedRemainingMs, syncedNowMs);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg border border-emerald-500/40 bg-slate-900/90",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "px-1.5 py-0.5 rounded bg-red-600 text-[10px] font-bold uppercase tracking-wider text-white",
										children: "LIVE"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold text-white truncate",
										children: slot.name
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-mono text-emerald-300 tabular-nums mt-0.5",
									children: [countdown, slot.triggerSource === "event" && slot.triggerEventType ? ` · ${slot.triggerEventType}` : slot.triggerSource === "queue" ? " · Queue" : ""]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: busyAction === `hide:${slot.instanceId}`,
								onClick: () => handleHideSlot(slot.instanceId),
								className: "min-h-[30px] px-2.5 py-1 rounded bg-slate-800 hover:bg-red-600 border border-slate-700 text-[11px] font-semibold text-white transition-colors shrink-0",
								children: "Hide Live"
							})]
						}, slot.instanceId);
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-xs text-slate-400 border border-dashed border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between gap-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"No promotional graphic is currently live on OBS. Click ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-white",
							children: "SHOW LIVE"
						}),
						" on any Saved Ad below to broadcast immediately."
					] })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
						className: "font-display text-base font-bold text-slate-900 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Saved Advertisements & Promotional Graphics (",
							savedAdsOnly.length,
							")"
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "One-click Show Live anytime during the match with optional temporary duration override."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: searchQuery,
									onChange: (e) => setSearchQuery(e.target.value),
									placeholder: "Search saved ads...",
									className: "min-h-[34px] pl-8 pr-3 text-xs border border-slate-300 rounded-lg bg-white w-44"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: scopeFilter,
								onChange: (e) => setScopeFilter(e.target.value),
								className: "min-h-[34px] px-2.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "all",
										children: "All Scopes"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "match",
										children: "This Match"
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
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: typeFilter,
								onChange: (e) => setTypeFilter(e.target.value),
								className: "min-h-[34px] px-2.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "all",
										children: "All Types"
									}),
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
										children: "Sponsor Logo"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "qr",
										children: "QR Code"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "side_ad",
										children: "Side Ad"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "full_banner",
										children: "Full Width Bar"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "event_promo",
										children: "Event Promo"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "custom",
										children: "Custom"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => onRefreshDesigns(),
								disabled: loadingDesigns,
								className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${loadingDesigns ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Refresh" })]
							})
						]
					})]
				}), savedAdsOnly.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-8 h-8 text-slate-400 mx-auto" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-slate-900",
							children: "No Saved Advertisements Yet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600 max-w-md mx-auto",
							children: "Create your first sponsor banner, QR offer card, corner watermark logo, or lower third in the Live Graphics Studio and save it here for instant one-click reuse."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onOpenStudioNew,
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Create First Graphic" })]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5",
					children: savedAdsOnly.map((design) => {
						const liveSlot = activeSlots.find((s) => s.designId === design.id && s.visible);
						const overrideState = durationOverrideMap[design.id] || {
							mode: "saved",
							customSec: String(design.defaultDurationSeconds || 10)
						};
						const isShowing = busyAction === `show:${design.id}`;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: `rounded-xl border p-3 space-y-2.5 transition-colors ${liveSlot ? "border-emerald-500 bg-emerald-50/40" : "border-slate-200 bg-white hover:border-slate-300"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative aspect-video rounded-lg overflow-hidden bg-slate-950 border border-slate-800",
									children: [
										design.thumbnailDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: design.thumbnailDataUrl,
											alt: design.name,
											className: "w-full h-full object-cover"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "w-full h-full flex flex-col items-center justify-center text-slate-400 px-3 text-center",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-6 h-6 mb-1 text-slate-500" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[11px] font-semibold text-slate-300 truncate max-w-full",
													children: [
														design.elements.length,
														" element",
														design.elements.length === 1 ? "" : "s"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[10px] text-slate-500",
													children: summarizeAdPosition(design.elements, design.canvasWidth, design.canvasHeight)
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "absolute top-2 left-2 flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-1.5 py-0.5 rounded bg-slate-950/85 border border-slate-700 text-[10px] font-semibold uppercase text-slate-200",
												children: design.scope
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "px-1.5 py-0.5 rounded bg-slate-950/85 border border-slate-700 text-[10px] font-mono text-slate-300",
												children: [
													design.canvasWidth,
													"×",
													design.canvasHeight
												]
											})]
										}),
										liveSlot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold uppercase shadow",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"LIVE ·",
												" ",
												formatSlotRemainingLabel(liveSlot.durationSeconds, liveSlot.expiresAt, liveSlot.pausedRemainingMs, syncedNowMs)
											] })]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-start justify-between gap-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "text-sm font-bold text-slate-900 truncate",
											title: design.name,
											children: design.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500 flex items-center gap-2 mt-0.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "capitalize",
													children: design.designType.replace("_", " ")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "tabular-nums",
													children: [
														"Used ",
														design.usageCount || 0,
														"×"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-slate-700 tabular-nums",
													children: design.defaultDurationSeconds === 0 ? "Permanent" : `${design.defaultDurationSeconds}s`
												})
											]
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5 pt-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": `Duration override for ${design.name}`,
											value: String(overrideState.mode),
											onChange: (e) => {
												const raw = e.target.value;
												const mode = raw === "saved" ? "saved" : raw === "custom" ? "custom" : Number(raw);
												setDurationOverrideMap((prev) => ({
													...prev,
													[design.id]: {
														mode,
														customSec: overrideState.customSec
													}
												}));
											},
											className: "flex-1 min-w-[120px] min-h-[30px] px-2 text-[11px] font-semibold border border-slate-300 rounded-md bg-slate-50",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
													value: "saved",
													children: [
														"Saved (",
														design.defaultDurationSeconds === 0 ? "Permanent" : `${design.defaultDurationSeconds}s`,
														")"
													]
												}),
												GRAPHICS_DURATION_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
													value: String(p.seconds),
													children: ["Override: ", p.label]
												}, p.seconds)),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "custom",
													children: "Custom Seconds..."
												})
											]
										}),
										overrideState.mode === "custom" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											max: 3600,
											value: overrideState.customSec,
											onChange: (e) => setDurationOverrideMap((prev) => ({
												...prev,
												[design.id]: {
													mode: "custom",
													customSec: e.target.value
												}
											})),
											className: "w-16 min-h-[30px] px-2 text-xs font-mono border border-slate-300 rounded-md",
											placeholder: "sec"
										}),
										editingDurationId === design.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												max: 3600,
												value: editingDurationVal,
												onChange: (e) => setEditingDurationVal(e.target.value),
												placeholder: "sec",
												className: "w-14 min-h-[28px] px-1.5 text-[11px] font-mono border border-slate-300 rounded"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleSaveDefaultDuration(design),
												className: "px-2 py-1 text-[10px] font-bold bg-slate-900 text-white rounded",
												children: "Save"
											})]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setEditingDurationId(design.id);
												setEditingDurationVal(String(design.defaultDurationSeconds || 0));
											},
											title: "Edit saved default duration (0 = Permanent)",
											className: "px-2 py-1 text-[10px] font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded bg-white",
											children: "Set Default"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100",
									children: [
										liveSlot ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: busyAction === `hide:${liveSlot.instanceId}`,
											onClick: () => handleHideSlot(liveSlot.instanceId),
											className: "flex-1 min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold text-white",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "HIDE LIVE" })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: isShowing,
											onClick: () => handleShowLive(design),
											className: "flex-1 min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isShowing ? "Pushing..." : "SHOW LIVE" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setPreviewDesign(design),
											title: "Preview over simulated 16:9 stage",
											className: "min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => onOpenStudioEdit(design),
											title: "Edit design in Live Graphics Studio",
											className: "min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busyAction === `dup:${design.id}`,
											onClick: () => handleDuplicate(design),
											title: "Duplicate saved ad",
											className: "min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busyAction === "queue:update",
											onClick: () => handleAddToQueue(design),
											title: "Add to Ad Playback Queue",
											className: "min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-semibold",
											children: "+Q"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setDeleteTarget(design),
											title: "Delete saved ad",
											className: "min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})
									]
								})
							]
						}, design.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-slate-200 bg-white overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setQueueOpen((v) => !v),
					className: "w-full px-4 py-3 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between gap-2 text-left",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListVideo, { className: "w-4 h-4 text-[#EA580C]" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide",
								children: [
									"Broadcast Ad Playback Queue (",
									graphicsState?.queue?.length || 0,
									")"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `px-2 py-0.5 rounded text-[10px] font-bold uppercase ${graphicsState?.queueStatus === "playing" ? "bg-emerald-100 text-emerald-800" : graphicsState?.queueStatus === "paused" ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-700"}`,
								children: graphicsState?.queueStatus || "idle"
							})
						]
					}), queueOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-slate-500" })]
				}), queueOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-4 border-t border-slate-200 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: queueAddDesignId,
								onChange: (e) => setQueueAddDesignId(e.target.value),
								className: "min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white min-w-[200px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Select Saved Ad to enqueue..."
								}), designs.filter((d) => !d.isTemplate).map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: d.id,
									children: [
										d.name,
										" (",
										d.defaultDurationSeconds === 0 ? "Perm" : `${d.defaultDurationSeconds}s`,
										")"
									]
								}, d.id))]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: !queueAddDesignId || busyAction === "queue:update",
								onClick: () => {
									const found = designs.find((d) => d.id === queueAddDesignId);
									if (found) {
										handleAddToQueue(found);
										setQueueAddDesignId("");
									}
								},
								className: "min-h-[34px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add to Queue" })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-1.5",
							children: [
								queueTimerLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-2 py-1 rounded bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-800 tabular-nums whitespace-nowrap",
									children: queueTimerLabel
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !graphicsState?.queue?.length || busyAction === "queue:start",
									onClick: () => handleControlQueue("start"),
									className: "min-h-[32px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: graphicsState?.queueStatus === "paused" ? "Resume Queue" : "Start Queue" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !graphicsState?.queue?.length || busyAction === "queue:play_next",
									onClick: () => handleControlQueue("play_next"),
									className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Next" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: graphicsState?.queueStatus !== "playing",
									onClick: () => handleControlQueue("pause"),
									className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pause" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: graphicsState?.queueStatus === "idle",
									onClick: () => handleControlQueue("stop"),
									className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Stop" })]
								})
							]
						})]
					}), !graphicsState?.queue?.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: "Queue is empty. Add saved sponsor graphics above to rotate ads automatically during breaks or live play."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: graphicsState.queue.map((item, idx) => {
							const isCurrent = (graphicsState.queueStatus === "playing" || graphicsState.queueStatus === "paused") && graphicsState.currentQueueIndex === idx;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border text-xs ${isCurrent ? graphicsState.queueStatus === "paused" ? "border-amber-400 bg-amber-50/60" : "border-emerald-500 bg-emerald-50/50" : "border-slate-200 bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-6 h-6 rounded-md bg-slate-900 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums",
										children: idx + 1
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold text-slate-900 truncate",
											children: item.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500 capitalize tabular-nums",
											children: [item.designType.replace("_", " "), isCurrent && queueTimerLabel ? ` · ${queueTimerLabel}` : ""]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1 text-[11px] text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Show (s):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 1,
												max: 600,
												integer: true,
												fallbackValue: 10,
												value: item.durationSeconds,
												onNumberChange: (next) => handleUpdateQueueItem(idx, { durationSeconds: next }),
												placeholder: "10",
												className: "w-14 min-h-[28px] px-1.5 font-mono border border-slate-300 rounded bg-white"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1 text-[11px] text-slate-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Gap (s):" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 0,
												max: 600,
												integer: true,
												fallbackValue: 0,
												value: item.delayAfterSeconds,
												onNumberChange: (next) => handleUpdateQueueItem(idx, { delayAfterSeconds: next }),
												placeholder: "0",
												className: "w-14 min-h-[28px] px-1.5 font-mono border border-slate-300 rounded bg-white"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: idx === 0,
											onClick: () => handleMoveQueueItem(idx, -1),
											className: "p-1.5 rounded border border-slate-200 bg-white disabled:opacity-35",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: idx === graphicsState.queue.length - 1,
											onClick: () => handleMoveQueueItem(idx, 1),
											className: "p-1.5 rounded border border-slate-200 bg-white disabled:opacity-35",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleRemoveQueueItem(idx),
											className: "p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:text-red-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})
									]
								})]
							}, item.queueItemId);
						})
					})]
				})]
			}),
			!compactMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdSchedulerPanel, {
				matchId,
				designs,
				bridgeOnline,
				scheduleRevision,
				onNotifySuccess,
				onNotifyError
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-xl border border-slate-200 bg-white overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setRulesOpen((v) => !v),
					className: "w-full px-4 py-3 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between gap-2 text-left",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide",
							children: [
								"Event-Triggered Sponsor Automation (",
								rulesDraft.filter((r) => r.enabled).length,
								" Enabled)"
							]
						})]
					}), rulesOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-slate-500" })]
				}), rulesOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-4 border-t border-slate-200 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: "Automatically show a Saved Ad on live match events (4, 6, Wicket, Timeout, Half-Time, All Out, Super Tackle). Cooldowns & de-duplication prevent spam."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !rulesDirty || busyAction === "rules:save",
							onClick: handleSaveEventRules,
							className: "min-h-[34px] px-4 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white disabled:opacity-45",
							children: busyAction === "rules:save" ? "Saving..." : "Save Event Rules"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs border-collapse",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-2",
										children: "On"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-3",
										children: "Event Trigger"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-3",
										children: "Assigned Saved Ad"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-3",
										children: "Duration (s)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 pr-3",
										children: "Cooldown (s)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 text-right",
										children: "Test"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-200",
								children: BROADCAST_EVENT_TRIGGERS.map((meta, idx) => {
									const rule = rulesDraft[idx] || {
										trigger: meta.trigger,
										enabled: false,
										designId: "",
										designName: "",
										durationSeconds: 10,
										cooldownSeconds: meta.defaultCooldown
									};
									const updateRule = (patch) => {
										setRulesDirty(true);
										setRulesDraft((prev) => prev.map((r) => r.trigger === meta.trigger ? {
											...r,
											...patch
										} : r));
									};
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: rule.enabled,
												onChange: (e) => updateRule({ enabled: e.target.checked }),
												className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-2 pr-3 whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-bold text-slate-900",
												children: meta.label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-mono text-slate-500",
												children: meta.sportHint
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: rule.designId,
												onChange: (e) => {
													const selected = designs.find((d) => d.id === e.target.value);
													updateRule({
														designId: e.target.value,
														designName: selected?.name || ""
													});
												},
												className: "min-h-[32px] px-2 text-xs border border-slate-300 rounded-md bg-white w-52",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "",
													children: "-- Select Saved Ad --"
												}), designs.filter((d) => !d.isTemplate).map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: d.id,
													children: d.name
												}, d.id))]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 1,
												max: 600,
												integer: true,
												fallbackValue: 10,
												value: rule.durationSeconds,
												onNumberChange: (next) => updateRule({ durationSeconds: next }),
												placeholder: "10",
												className: "w-16 min-h-[30px] px-2 font-mono border border-slate-300 rounded"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 pr-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClearableNumberInput, {
												min: 0,
												max: 3600,
												integer: true,
												fallbackValue: 0,
												value: rule.cooldownSeconds,
												onNumberChange: (next) => updateRule({ cooldownSeconds: next }),
												placeholder: "0",
												className: "w-16 min-h-[30px] px-2 font-mono border border-slate-300 rounded"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2 text-right",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: !rule.designId || busyAction === `trigger:${meta.trigger}`,
												onClick: () => handleTestTrigger(meta.trigger),
												className: "min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-3 h-3 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Test" })]
											})
										})
									] }, meta.trigger);
								})
							})]
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(previewDesign),
				onClose: () => setPreviewDesign(null),
				title: `Live Broadcast Preview · ${previewDesign?.name || ""}`,
				subtitle: "16:9 transparent overlay preview rendered with the exact OBS Browser Source renderer.",
				maxWidthClass: "max-w-4xl",
				children: previewDesign && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative w-full aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 border border-slate-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute inset-0 opacity-35",
							style: { backgroundImage: "radial-gradient(circle at 50% 45%, rgba(16,185,129,0.45), transparent 65%)" }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScaledGraphicsPreviewFrame, {
							canvasWidth: previewDesign.canvasWidth || 1920,
							canvasHeight: previewDesign.canvasHeight || 1080,
							className: "w-full h-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ObsGraphicsLayer, {
								activeSlotsOverride: previewSlot,
								canvasWidth: previewDesign.canvasWidth || 1920,
								canvasHeight: previewDesign.canvasHeight || 1080,
								matchId,
								tournamentId
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setPreviewDesign(null),
								className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg",
								children: "Close"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									const target = previewDesign;
									setPreviewDesign(null);
									onOpenStudioEdit(target);
								},
								className: "min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-100 hover:bg-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit in Studio" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									const target = previewDesign;
									setPreviewDesign(null);
									handleShowLive(target);
								},
								className: "min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-[#EA580C] hover:bg-orange-600 rounded-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "SHOW LIVE NOW" })]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteTarget),
				title: `Delete "${deleteTarget?.name || "Saved Graphic"}"?`,
				message: "This permanently removes the saved advertisement from your library. Any active live broadcast slots remain unaffected until cleared.",
				confirmLabel: "Delete Graphic",
				variant: "danger",
				loading: deleting,
				onConfirm: handleConfirmDelete,
				onClose: () => setDeleteTarget(null)
			})
		]
	});
};
// src/pages/admin/AdminObsBroadcastStudioPage.tsx
var AdminObsBroadcastStudioPage_exports = /* @__PURE__ */ __exportAll({ AdminObsBroadcastStudioPage: () => AdminObsBroadcastStudioPage });
var LazyGraphicsStudioEditor = import_react.lazy(() => __vitePreload(() => import("./GraphicsStudioEditor-C4gz3lym.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51])));
function normalizeStudioTab(raw) {
	switch (raw) {
		case "scoreboard":
		case "dashboard":
		case "match_control":
		case "streaming": return "scoreboard";
		case "ads":
		case "sponsor_ads":
		case "sponsors": return "ads";
		case "cameras":
		case "layouts": return "cameras";
		case "graphics": return "graphics";
		case "settings":
		case "audit": return "settings";
		default: return "control_room";
	}
}
function obsStatusBadgeClass(status) {
	switch (status) {
		case "CONNECTED": return "bg-emerald-50 text-emerald-700 border-emerald-200";
		case "CONNECTING":
		case "RECONNECTING": return "bg-amber-50 text-amber-700 border-amber-200";
		case "CONNECTION_LOST":
		case "ERROR": return "bg-red-50 text-red-700 border-red-200";
		default: return "bg-slate-100 text-slate-600 border-slate-200";
	}
}
function cameraStatusBadgeClass(status) {
	switch (status) {
		case "ACTIVE": return "bg-[#EA580C] text-white border-[#EA580C]";
		case "CONNECTED": return "bg-emerald-50 text-emerald-700 border-emerald-200";
		case "CONNECTING": return "bg-amber-50 text-amber-700 border-amber-200";
		case "ERROR": return "bg-red-50 text-red-700 border-red-200";
		default: return "bg-slate-100 text-slate-600 border-slate-200";
	}
}
function AdminObsBroadcastStudioPage() {
	const { matchId } = useParams();
	const navigate = useNavigate();
	const location = useLocation();
	const { adminUser } = useAuth();
	const isBroadcasterPortal = location.pathname.startsWith("/broadcaster");
	const isBroadcasterRole = adminUser?.role === "BROADCASTER";
	const studioBaseRoute = isBroadcasterPortal ? "/broadcaster/control-room" : "/admin/broadcast-studio";
	const { refreshStreams } = useLiveMonitor();
	const { score: liveMatchScore, setScore: setLiveMatchScore, refetch: refetchLiveMatchScore } = useScoreboard(matchId);
	const { triggerOverlayPreview } = useBroadcastPreview();
	const [searchParams, setSearchParams] = useSearchParams();
	const [matches, setMatches] = (0, import_react.useState)([]);
	const [loadingMatches, setLoadingMatches] = (0, import_react.useState)(true);
	const activeTab = normalizeStudioTab(searchParams.get("tab"));
	const setActiveTab = (0, import_react.useCallback)((nextTab) => {
		dispatchTabChangedEvent(nextTab);
		setSearchParams((prev) => {
			const next = new URLSearchParams(prev);
			next.set("tab", nextTab);
			return next;
		}, { replace: true });
	}, [setSearchParams]);
	const [autoFitEnabled, setAutoFitEnabled] = (0, import_react.useState)(true);
	const [transitioningMode, setTransitioningMode] = (0, import_react.useState)(null);
	const [refreshingCams, setRefreshingCams] = (0, import_react.useState)(false);
	const [disconnectingAll, setDisconnectingAll] = (0, import_react.useState)(false);
	const [disconnectAllConfirmOpen, setDisconnectAllConfirmOpen] = (0, import_react.useState)(false);
	const [addSceneModalOpen, setAddSceneModalOpen] = (0, import_react.useState)(false);
	const [newSceneNameDraft, setNewSceneNameDraft] = (0, import_react.useState)("");
	const [savingNewScene, setSavingNewScene] = (0, import_react.useState)(false);
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const [actionSuccess, setActionSuccess] = (0, import_react.useState)(null);
	const [copiedKey, setCopiedKey] = (0, import_react.useState)(null);
	const [diagOpen, setDiagOpen] = (0, import_react.useState)(false);
	const [quickScorerOpen, setQuickScorerOpen] = (0, import_react.useState)(false);
	const [shortcutsHelpOpen, setShortcutsHelpOpen] = (0, import_react.useState)(false);
	const [hotkeysEnabled, setHotkeysEnabled] = (0, import_react.useState)(() => {
		try {
			return window.localStorage.getItem("maidanlive_studio_hotkeys") !== "false";
		} catch {
			return true;
		}
	});
	const { studio, setStudio, audioMeter, loading, error, notFound: studioNotFound, socketConnected, liveErrorToast, switchingSceneRequest, scheduleRevision, clearError: clearStudioError, clearLiveErrorToast, refetch } = useObsStudio(matchId);
	const resolvedStudioMatchIdRef = (0, import_react.useRef)(void 0);
	resolvedStudioMatchIdRef.current = studio?.match?.id;
	const refreshStudioPage = (0, import_react.useCallback)(async () => {
		await Promise.all([
			refetch(),
			refetchLiveMatchScore(),
			refreshStreams()
		]);
	}, [
		refetch,
		refetchLiveMatchScore,
		refreshStreams
	]);
	usePullToRefresh(refreshStudioPage);
	const [switchingKey, setSwitchingKey] = (0, import_react.useState)(null);
	const [applyingLayout, setApplyingLayout] = (0, import_react.useState)(false);
	const [testingCamId, setTestingCamId] = (0, import_react.useState)(null);
	const [mutingCamId, setMutingCamId] = (0, import_react.useState)(null);
	const [reconnectingCamId, setReconnectingCamId] = (0, import_react.useState)(null);
	const [disconnectingCamId, setDisconnectingCamId] = (0, import_react.useState)(null);
	const [executingObsAction, setExecutingObsAction] = (0, import_react.useState)(null);
	const [managingSession, setManagingSession] = (0, import_react.useState)(null);
	const [previewSnapshots, setPreviewSnapshots] = (0, import_react.useState)({});
	const [previewErrors, setPreviewErrors] = (0, import_react.useState)({});
	const [capturingPreviewFor, setCapturingPreviewFor] = (0, import_react.useState)(null);
	const [refreshingAllPreviews, setRefreshingAllPreviews] = (0, import_react.useState)(false);
	const [capturingProgramPreview, setCapturingProgramPreview] = (0, import_react.useState)(false);
	const [programSnapshotError, setProgramSnapshotError] = (0, import_react.useState)(null);
	const pollingInFlightRef = (0, import_react.useRef)(false);
	const programPollingInFlightRef = (0, import_react.useRef)(false);
	const notifyTimerRef = (0, import_react.useRef)(null);
	const [stagedCameraIds, setStagedCameraIds] = (0, import_react.useState)([]);
	const [stagedMainCameraId, setStagedMainCameraId] = (0, import_react.useState)("");
	const [stagedLayoutType, setStagedLayoutType] = (0, import_react.useState)("SINGLE");
	const [stagedPipPosition, setStagedPipPosition] = (0, import_react.useState)("bottom-right");
	const [stagedPipSize, setStagedPipSize] = (0, import_react.useState)("medium");
	const [stagedSceneName] = (0, import_react.useState)("");
	const [stagedIncludeScoreboard, setStagedIncludeScoreboard] = (0, import_react.useState)(true);
	const [quickSwitchMode, setQuickSwitchMode] = (0, import_react.useState)(false);
	const [programMonitorMode, setProgramMonitorMode] = (0, import_react.useState)("live_video");
	const stagedInitMatchRef = (0, import_react.useRef)(null);
	const [guideOpen, setGuideOpen] = (0, import_react.useState)(false);
	const [mapSourcesModalOpen, setMapSourcesModalOpen] = (0, import_react.useState)(false);
	const [discoveredObsInputs, setDiscoveredObsInputs] = (0, import_react.useState)([]);
	const [showAdvancedObsControls, setShowAdvancedObsControls] = (0, import_react.useState)(false);
	const [cameraModalOpen, setCameraModalOpen] = (0, import_react.useState)(false);
	const [editingCamera, setEditingCamera] = (0, import_react.useState)(null);
	const [wizardCamera, setWizardCamera] = (0, import_react.useState)(null);
	const [wizardConnectUrl, setWizardConnectUrl] = (0, import_react.useState)(null);
	const [larixModalOpen, setLarixModalOpen] = (0, import_react.useState)(false);
	const [larixTargetCamera, setLarixTargetCamera] = (0, import_react.useState)(null);
	const [assigningObsCamId, setAssigningObsCamId] = (0, import_react.useState)(null);
	const [mediamtxConfig, setMediamtxConfig] = (0, import_react.useState)(null);
	const [busyMediamtxAction, setBusyMediamtxAction] = (0, import_react.useState)(null);
	const [mediamtxControlError, setMediamtxControlError] = (0, import_react.useState)(null);
	const [mediamtxControlSuccess, setMediamtxControlSuccess] = (0, import_react.useState)(null);
	const [mediamtxLogs, setMediamtxLogs] = (0, import_react.useState)([]);
	const [showMediamtxLogs, setShowMediamtxLogs] = (0, import_react.useState)(false);
	const [deleteCameraTarget, setDeleteCameraTarget] = (0, import_react.useState)(null);
	const [deletingCamera, setDeletingCamera] = (0, import_react.useState)(false);
	const [scaffoldingCount, setScaffoldingCount] = (0, import_react.useState)(null);
	const [overrideModalOpen, setOverrideModalOpen] = (0, import_react.useState)(false);
	const [overrideReason, setOverrideReason] = (0, import_react.useState)("");
	const [togglingOverride, setTogglingOverride] = (0, import_react.useState)(false);
	const [connMode, setConnMode] = (0, import_react.useState)("local_agent");
	const [obsProtocol, setObsProtocol] = (0, import_react.useState)("ws");
	const [obsHost, setObsHost] = (0, import_react.useState)("127.0.0.1");
	const [obsPort, setObsPort] = (0, import_react.useState)("4455");
	const [obsPassword, setObsPassword] = (0, import_react.useState)("");
	const [vdoRoomName, setVdoRoomName] = (0, import_react.useState)("");
	const [scoreboardSourceName, setScoreboardSourceName] = (0, import_react.useState)("MaidanLive Scoreboard");
	const [autoSyncScoreboard, setAutoSyncScoreboard] = (0, import_react.useState)(true);
	const [savingConn, setSavingConn] = (0, import_react.useState)(false);
	const [testingConn, setTestingConn] = (0, import_react.useState)(false);
	const [connectingObs, setConnectingObs] = (0, import_react.useState)(false);
	const [generatedAgentInfo, setGeneratedAgentInfo] = (0, import_react.useState)(null);
	const [generatingAgentToken, setGeneratingAgentToken] = (0, import_react.useState)(false);
	const [bridges, setBridges] = (0, import_react.useState)([]);
	const [loadingBridges, setLoadingBridges] = (0, import_react.useState)(false);
	const [bridgeNameDraft, setBridgeNameDraft] = (0, import_react.useState)("");
	const [bridgeLabelDraft, setBridgeLabelDraft] = (0, import_react.useState)("");
	const [bridgeOwnerDraft, setBridgeOwnerDraft] = (0, import_react.useState)("");
	const [assignBridgeToCurrentMatch, setAssignBridgeToCurrentMatch] = (0, import_react.useState)(true);
	const [registeringBridge, setRegisteringBridge] = (0, import_react.useState)(false);
	const [createdBridgeSecret, setCreatedBridgeSecret] = (0, import_react.useState)(null);
	const [busyBridgeId, setBusyBridgeId] = (0, import_react.useState)(null);
	const [installerStatus, setInstallerStatus] = (0, import_react.useState)(null);
	const [localBridgeProbe, setLocalBridgeProbe] = (0, import_react.useState)(null);
	const [probingLocalBridge, setProbingLocalBridge] = (0, import_react.useState)(false);
	const [pairingInfo, setPairingInfo] = (0, import_react.useState)(null);
	const [generatingPairing, setGeneratingPairing] = (0, import_react.useState)(false);
	const [pairingRemainingSec, setPairingRemainingSec] = (0, import_react.useState)(0);
	const [showAdvancedBridgeSetup, setShowAdvancedBridgeSetup] = (0, import_react.useState)(false);
	const [savingOverlay, setSavingOverlay] = (0, import_react.useState)(false);
	const [savingSponsors, setSavingSponsors] = (0, import_react.useState)(false);
	const [sceneItems, setSceneItems] = (0, import_react.useState)([]);
	const [sceneItemsSceneName, setSceneItemsSceneName] = (0, import_react.useState)("");
	const [loadingSceneItems, setLoadingSceneItems] = (0, import_react.useState)(false);
	const [refreshingScenes, setRefreshingScenes] = (0, import_react.useState)(false);
	const [togglingItemId, setTogglingItemId] = (0, import_react.useState)(null);
	const [editingSceneLabels, setEditingSceneLabels] = (0, import_react.useState)(false);
	const [sceneLabelDrafts, setSceneLabelDrafts] = (0, import_react.useState)({});
	const [savingSceneLabels, setSavingSceneLabels] = (0, import_react.useState)(false);
	const [triggeringObsTransition, setTriggeringObsTransition] = (0, import_react.useState)(false);
	const [togglingStudioMode, setTogglingStudioMode] = (0, import_react.useState)(false);
	const [previewSceneDraft, setPreviewSceneDraft] = (0, import_react.useState)("");
	const [selectedTransitionDraft, setSelectedTransitionDraft] = (0, import_react.useState)("");
	const [selectingAudioInput, setSelectingAudioInput] = (0, import_react.useState)(false);
	const [togglingAudioMute, setTogglingAudioMute] = (0, import_react.useState)(false);
	const [obsTransforms, setObsTransforms] = (0, import_react.useState)([]);
	const [detectedContentMap, setDetectedContentMap] = (0, import_react.useState)({});
	const [updatingTransformCamId, setUpdatingTransformCamId] = (0, import_react.useState)(null);
	const [ytInputDraft, setYtInputDraft] = (0, import_react.useState)("");
	const [ytProviderDraft, setYtProviderDraft] = (0, import_react.useState)("youtube");
	const [savingYtOutput, setSavingYtOutput] = (0, import_react.useState)(false);
	const [verifyingYtOutput, setVerifyingYtOutput] = (0, import_react.useState)(false);
	const [ytVerification, setYtVerification] = (0, import_react.useState)(null);
	const [showInlineYtPreview, setShowInlineYtPreview] = (0, import_react.useState)(false);
	const [activatingBroadcast, setActivatingBroadcast] = (0, import_react.useState)(false);
	const [endingBroadcast, setEndingBroadcast] = (0, import_react.useState)(false);
	const [togglingScoreboardOnYoutube, setTogglingScoreboardOnYoutube] = (0, import_react.useState)(false);
	const [endConfirmOpen, setEndConfirmOpen] = (0, import_react.useState)(false);
	const [setupModalMode, setSetupModalMode] = (0, import_react.useState)(null);
	const [setupEditStream, setSetupEditStream] = (0, import_react.useState)(null);
	const [switchingObsBroadcast, setSwitchingObsBroadcast] = (0, import_react.useState)(false);
	const [autoSwitchObsOnSelect, setAutoSwitchObsOnSelect] = (0, import_react.useState)(() => {
		try {
			return window.localStorage.getItem("maidanlive_auto_switch_obs_on_select") === "true";
		} catch {
			return false;
		}
	});
	const [quickSwitchModalOpen, setQuickSwitchModalOpen] = (0, import_react.useState)(false);
	const prevStudioMatchIdRef = (0, import_react.useRef)(matchId);
	const [detailTitle, setDetailTitle] = (0, import_react.useState)("");
	const [detailTeamA, setDetailTeamA] = (0, import_react.useState)("");
	const [detailTeamB, setDetailTeamB] = (0, import_react.useState)("");
	const [detailSport, setDetailSport] = (0, import_react.useState)("");
	const [detailStatus, setDetailStatus] = (0, import_react.useState)("LIVE");
	const [detailPublished, setDetailPublished] = (0, import_react.useState)(true);
	const [detailShowSbOnYt, setDetailShowSbOnYt] = (0, import_react.useState)(true);
	const [detailYtInput, setDetailYtInput] = (0, import_react.useState)("");
	const [detailProvider, setDetailProvider] = (0, import_react.useState)("youtube");
	const [detailSbSourceName, setDetailSbSourceName] = (0, import_react.useState)("MaidanLive Scoreboard");
	const [detailTargetScene, setDetailTargetScene] = (0, import_react.useState)("");
	const [detailSbStyle, setDetailSbStyle] = (0, import_react.useState)("broadcast_classic");
	const [detailFullSbStyle, setDetailFullSbStyle] = (0, import_react.useState)("cricket_broadcast_classic");
	const [detailSyncCameraLayout, setDetailSyncCameraLayout] = (0, import_react.useState)(false);
	const [detailCopyStyleFromPrev, setDetailCopyStyleFromPrev] = (0, import_react.useState)(false);
	const [savedAdDesigns, setSavedAdDesigns] = (0, import_react.useState)([]);
	const [loadingAdDesigns, setLoadingAdDesigns] = (0, import_react.useState)(false);
	const [graphicsStudioView, setGraphicsStudioView] = (0, import_react.useState)("library");
	const [editingAdDesign, setEditingAdDesign] = (0, import_react.useState)(null);
	const loadSavedAdDesigns = (0, import_react.useCallback)(async () => {
		if (!matchId) return;
		try {
			setLoadingAdDesigns(true);
			const designs = await broadcastGraphicsService.listDesigns({
				matchId,
				tournamentId: studio?.match?.tournamentId || void 0,
				scope: "all"
			});
			setSavedAdDesigns(designs);
		} catch {} finally {
			setLoadingAdDesigns(false);
		}
	}, [matchId, studio?.match?.tournamentId]);
	(0, import_react.useEffect)(() => {
		loadSavedAdDesigns();
	}, [loadSavedAdDesigns]);
	const handleGraphicsStateChange = (0, import_react.useCallback)((next) => {
		setStudio((prev) => prev ? {
			...prev,
			graphicsState: next
		} : prev);
	}, [setStudio]);
	const handleOpenGraphicsEditorNew = (0, import_react.useCallback)(() => {
		setEditingAdDesign(null);
		setGraphicsStudioView("editor");
		setActiveTab("graphics");
	}, []);
	const handleOpenGraphicsEditorEdit = (0, import_react.useCallback)((design) => {
		setEditingAdDesign(design);
		setGraphicsStudioView("editor");
		setActiveTab("graphics");
	}, []);
	const loadMatches = (0, import_react.useCallback)(async () => {
		try {
			setLoadingMatches(true);
			let list = [];
			if (isBroadcasterRole || isBroadcasterPortal) list = ((await obsStudioService.getBroadcasterDashboard()).matches || []).map((m) => ({
				id: m.id,
				matchTitle: m.matchTitle,
				teamAName: m.teamAName,
				teamBName: m.teamBName,
				status: m.status,
				broadcastPublished: m.broadcastPublished
			}));
			else list = await liveStreamService.listStreams();
			setMatches(list);
			const hasExactMatch = Boolean(matchId && list.some((m) => m.id === matchId));
			if (list.length > 0 && (!matchId || !hasExactMatch)) {
				const studioMatchId = resolvedStudioMatchIdRef.current;
				const resolvedStudioId = studioMatchId && list.some((m) => m.id === studioMatchId) ? studioMatchId : "";
				clearStickyMatchId();
				clearStudioError();
				setActionError(null);
				const targetId = resolvedStudioId || resolveStickyOrPreferredMatch(void 0, list);
				if (targetId) {
					setStickyMatchId(targetId);
					navigate(`${studioBaseRoute}/${targetId}${location.search}`, { replace: true });
				}
			} else if (list.length === 0 && matchId) {
				clearStickyMatchId();
				clearStudioError();
				setActionError(null);
				navigate(`${studioBaseRoute}${location.search}`, { replace: true });
			}
		} catch (err) {
			setActionError(extractApiError(err, "Failed to load matches list."));
		} finally {
			setLoadingMatches(false);
		}
	}, [
		matchId,
		navigate,
		location.search,
		isBroadcasterRole,
		isBroadcasterPortal,
		studioBaseRoute,
		clearStudioError
	]);
	(0, import_react.useEffect)(() => {
		loadMatches();
	}, [loadMatches]);
	(0, import_react.useEffect)(() => {
		if (!studioNotFound || loading || loadingMatches) return;
		if (matches.length > 0) {
			if (!Boolean(matchId && matches.some((m) => m.id === matchId))) {
				clearStickyMatchId();
				clearStudioError();
				setActionError(null);
				const targetId = resolveStickyOrPreferredMatch(void 0, matches);
				if (targetId) {
					setStickyMatchId(targetId);
					navigate(`${studioBaseRoute}/${targetId}${location.search}`, { replace: true });
				}
			}
		} else if (matchId) {
			clearStickyMatchId();
			clearStudioError();
			setActionError(null);
			navigate(`${studioBaseRoute}${location.search}`, { replace: true });
		}
	}, [
		studioNotFound,
		loading,
		loadingMatches,
		matches,
		matchId,
		navigate,
		location.search,
		studioBaseRoute,
		clearStudioError
	]);
	const loadBridges = (0, import_react.useCallback)(async () => {
		try {
			setLoadingBridges(true);
			const res = await obsStudioService.listBridges();
			setBridges(res.bridges || []);
		} catch {} finally {
			setLoadingBridges(false);
		}
	}, []);
	const checkInstallerAndLocalBridge = (0, import_react.useCallback)(async () => {
		try {
			setProbingLocalBridge(true);
			const [inst, probe] = await Promise.all([obsStudioService.getBridgeInstallerStatus().catch(() => null), obsStudioService.probeLocalBridgeStatus().catch(() => null)]);
			if (inst) setInstallerStatus(inst);
			setLocalBridgeProbe(probe);
		} finally {
			setProbingLocalBridge(false);
		}
	}, []);
	const loadMediaMTXConfig = (0, import_react.useCallback)(async () => {
		if (!matchId) {
			setMediamtxConfig(null);
			return;
		}
		try {
			const cfg = await obsStudioService.getMediaMTXConfig(matchId);
			setMediamtxConfig(cfg);
		} catch {}
	}, [matchId]);
	(0, import_react.useEffect)(() => {
		loadBridges();
	}, [
		loadBridges,
		studio?.profile?.agentOnline,
		studio?.profile?.connectionStatus
	]);
	(0, import_react.useEffect)(() => {
		checkInstallerAndLocalBridge();
		loadMediaMTXConfig();
	}, [
		checkInstallerAndLocalBridge,
		loadMediaMTXConfig,
		activeTab
	]);
	const profileObsConnected = studio?.profile?.connectionStatus === "CONNECTED";
	(0, import_react.useEffect)(() => {
		if (activeTab !== "settings" || !localBridgeProbe?.running) return;
		if (profileObsConnected && audioMeter?.obsConnected) return;
		const id = window.setInterval(async () => {
			const probe = await obsStudioService.probeLocalBridgeStatus().catch(() => null);
			if (probe) setLocalBridgeProbe(probe);
		}, 1500);
		return () => window.clearInterval(id);
	}, [
		activeTab,
		localBridgeProbe?.running,
		profileObsConnected,
		audioMeter?.obsConnected
	]);
	(0, import_react.useEffect)(() => {
		if (!pairingInfo?.expiresAt) {
			setPairingRemainingSec(0);
			return;
		}
		const updateTick = () => {
			const rem = Math.max(0, Math.floor((new Date(pairingInfo.expiresAt).getTime() - Date.now()) / 1e3));
			setPairingRemainingSec(rem);
		};
		updateTick();
		const id = window.setInterval(updateTick, 1e3);
		return () => window.clearInterval(id);
	}, [pairingInfo?.expiresAt]);
	(0, import_react.useEffect)(() => {
		const p = studio?.profile;
		if (!p) return;
		setConnMode(p.connectionMode || "local_agent");
		setObsProtocol(p.obsProtocol || "ws");
		setObsHost(p.obsHost || "127.0.0.1");
		setObsPort(String(p.obsPort || 4455));
		setVdoRoomName(p.vdoRoomName || "");
		setScoreboardSourceName(p.scoreboardSourceName || "MaidanLive Scoreboard");
		setAutoSyncScoreboard(p.autoSyncScoreboardSource !== false);
		setSceneLabelDrafts(p.sceneLabels || {});
		setPreviewSceneDraft(p.previewObsScene || "");
		setSelectedTransitionDraft(p.currentTransitionName || "");
		if (Array.isArray(p.obsInputs)) setDiscoveredObsInputs(p.obsInputs);
	}, [studio?.profile]);
	(0, import_react.useEffect)(() => {
		stagedInitMatchRef.current = null;
		setPreviewSnapshots({});
		setPreviewErrors({});
		setProgramSnapshotError(null);
		setObsTransforms([]);
		setDetectedContentMap({});
	}, [matchId]);
	(0, import_react.useEffect)(() => {
		if (!matchId || !studio?.profile) return;
		if (stagedInitMatchRef.current === matchId) return;
		const p = studio.profile;
		const enabled = (studio.cameras || []).filter((c) => c.enabled);
		if (enabled.length === 0) return;
		const matchedByScene = p.activeObsScene ? enabled.filter((c) => c.obsSceneName === p.activeObsScene).map((c) => c.cameraId) : [];
		const validIds = (p.activeCameraIds && p.activeCameraIds.length > 0 ? p.activeCameraIds : p.activeCameraId ? [p.activeCameraId] : matchedByScene.length > 0 ? matchedByScene : [enabled[0].cameraId]).filter((id) => enabled.some((c) => c.cameraId === id));
		const seedIds = validIds.length > 0 ? validIds : [enabled[0].cameraId];
		setStagedCameraIds(seedIds);
		setStagedMainCameraId(p.activeCameraId && seedIds.includes(p.activeCameraId) ? p.activeCameraId : seedIds[0] || "");
		setStagedLayoutType(p.activeLayoutType || "SINGLE");
		setStagedPipPosition(p.activePipPosition || "bottom-right");
		setStagedPipSize(p.activePipSize || "medium");
		setStagedIncludeScoreboard(p.autoSyncScoreboardSource !== false);
		stagedInitMatchRef.current = matchId;
	}, [
		matchId,
		studio?.profile,
		studio?.cameras
	]);
	(0, import_react.useEffect)(() => {
		if (!studio?.match) return;
		setYtInputDraft(studio.match.youtubeVideoId || "");
		setYtProviderDraft(studio.match.activeStreamingProvider || "youtube");
		setYtVerification(null);
	}, [
		studio?.match?.id,
		studio?.match?.youtubeVideoId,
		studio?.match?.activeStreamingProvider
	]);
	function notifySuccess(msg) {
		setActionError(null);
		setActionSuccess(msg);
		if (notifyTimerRef.current !== null) window.clearTimeout(notifyTimerRef.current);
		notifyTimerRef.current = window.setTimeout(() => {
			notifyTimerRef.current = null;
			setActionSuccess(null);
		}, 4e3);
	}
	function copyText(key, val) {
		if (!val) return;
		navigator.clipboard?.writeText(val).catch(() => {});
		setCopiedKey(key);
		window.setTimeout(() => setCopiedKey(null), 1800);
	}
	const profile = studio?.profile || null;
	const cameras = studio?.cameras || [];
	const scenes = studio?.scenes || [];
	const obsConnected = profile?.connectionStatus === "CONNECTED";
	const canManageCameras = studio?.permissions?.canManageCameras !== false;
	const canControlStream = studio?.permissions?.canControlStream !== false;
	const canControlRecord = studio?.permissions?.canControlRecord !== false;
	const enabledCameras = (0, import_react.useMemo)(() => cameras.filter((c) => c.enabled), [cameras]);
	const onlineCameraCount = (0, import_react.useMemo)(() => cameras.filter((c) => c.enabled && (c.status === "CONNECTED" || c.status === "ACTIVE")).length, [cameras]);
	async function handleSaveCamera(payload) {
		if (!matchId) return;
		try {
			setActionError(null);
			if (editingCamera) {
				await obsStudioService.updateCamera(matchId, editingCamera.cameraId, payload);
				notifySuccess(`Updated ${editingCamera.name}.`);
			} else {
				const res = await obsStudioService.createCamera(matchId, payload);
				if (res.camera.sourceType === "mediamtx") {
					setLarixTargetCamera(res.camera);
					setLarixModalOpen(true);
					notifySuccess(`Created Larix camera ${res.camera.name} — scan QR or copy RTMP/SRT credentials.`);
				} else {
					setWizardCamera(res.camera);
					setWizardConnectUrl(res.mobileConnectUrl);
					notifySuccess(`Created ${res.camera.name} — scan QR or copy mobile setup link.`);
				}
			}
			await refetch();
			loadMediaMTXConfig();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to save camera."));
			throw err;
		}
	}
	async function handleCreateLarixCamera(payload) {
		if (!matchId) throw new Error("Match ID is missing.");
		const res = await obsStudioService.createCamera(matchId, {
			...payload,
			cameraType: "rtmp_mediamtx",
			sourceType: "mediamtx"
		});
		notifySuccess(`Provisioned Larix camera "${res.camera.label || res.camera.name}" (${payload.streamProtocol.toUpperCase()}).`);
		await refetch();
		loadMediaMTXConfig();
		return res.camera;
	}
	async function handleSwitchLarixProtocol(cam, protocol) {
		if (!matchId) throw new Error("Match ID is missing.");
		const res = await obsStudioService.updateCamera(matchId, cam.cameraId, { streamProtocol: protocol });
		notifySuccess(`Switched ${cam.name} to Larix ${protocol.toUpperCase()}.`);
		await refetch();
		loadMediaMTXConfig();
		return res.camera;
	}
	async function handleRotateLarixCredentials(cam, syncObs = true) {
		if (!matchId) throw new Error("Match ID is missing.");
		const res = await obsStudioService.rotateLarixCredentials(matchId, cam.cameraId, syncObs, Boolean(profile?.adminOverrideLocked));
		notifySuccess(`Regenerated Larix stream key for ${cam.name}.`);
		await refetch();
		loadMediaMTXConfig();
		return res.camera;
	}
	async function handleRevokeLarixCredentials(cam) {
		if (!matchId) throw new Error("Match ID is missing.");
		const res = await obsStudioService.revokeLarixCredentials(matchId, cam.cameraId);
		notifySuccess(`Revoked Larix stream key for ${cam.name}.`);
		await refetch();
		loadMediaMTXConfig();
		return res.camera;
	}
	async function handleAssignCameraToObs(cam) {
		if (!matchId) return;
		try {
			setAssigningObsCamId(cam.cameraId);
			setActionError(null);
			notifySuccess((await obsStudioService.assignCameraToObs(matchId, cam.cameraId, Boolean(profile?.adminOverrideLocked))).detail || `Synced ${cam.name} source into OBS Studio.`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed to create/sync OBS source for ${cam.name}.`));
		} finally {
			setAssigningObsCamId(null);
		}
	}
	async function handleDownloadMediaMTXYaml() {
		if (!matchId) return;
		try {
			setMediamtxControlError(null);
			let yaml = mediamtxConfig?.yamlConfig || "";
			if (!yaml) {
				const fresh = await obsStudioService.getMediaMTXConfig(matchId);
				setMediamtxConfig(fresh);
				yaml = fresh?.yamlConfig || "";
			}
			if (!yaml) {
				setMediamtxControlError("Unable to load mediamtx.yml from the server. Please retry.");
				return;
			}
			await saveTextDownload(yaml, "mediamtx.yml", "text/yaml;charset=utf-8");
			setMediamtxControlSuccess("Downloaded mediamtx.yml — run \"mediamtx.exe mediamtx.yml\" on your PC.");
		} catch (err) {
			setMediamtxControlError(extractApiError(err, "Failed to download mediamtx.yml."));
		}
	}
	async function handleControlMediaMTX(action) {
		if (!matchId) return;
		const successLabels = {
			status: "Checked local MediaMTX status via OBS Bridge.",
			start: "Started local MediaMTX receiver via OBS Bridge.",
			stop: "Stopped local MediaMTX receiver.",
			restart: "Restarted local MediaMTX receiver via OBS Bridge.",
			sync_config: "Synced mediamtx.yml configuration on your PC.",
			logs: "Loaded recent MediaMTX logs from OBS Bridge."
		};
		try {
			setBusyMediamtxAction(action);
			setActionError(null);
			setMediamtxControlError(null);
			setMediamtxControlSuccess(null);
			const res = await obsStudioService.controlMediaMTX(matchId, action);
			const nextLogs = Array.isArray(res?.result?.logs) ? res.result.logs : Array.isArray(res?.result?.mediamtx?.recentLogs) ? res.result.mediamtx.recentLogs : null;
			if (nextLogs) setMediamtxLogs(nextLogs);
			if (action === "logs") setShowMediamtxLogs(true);
			setMediamtxControlSuccess(successLabels[action]);
			notifySuccess(successLabels[action]);
			await refetch();
			await loadMediaMTXConfig();
		} catch (err) {
			const status = Number(err?.response?.status || 0);
			const code = String(err?.response?.data?.code || "");
			if ((status === 503 || code === "BRIDGE_OFFLINE") && localBridgeProbe?.running) try {
				const ctrl = new AbortController();
				const timer = setTimeout(() => ctrl.abort(), 7e3);
				const localRes = await fetch("http://127.0.0.1:44691/mediamtx/control", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						action,
						serverUrl: getBackendOrigin() || window.location.origin
					}),
					signal: ctrl.signal
				});
				clearTimeout(timer);
				const localJson = await localRes.json().catch(() => ({}));
				if (localRes.ok && localJson?.ok) {
					const localLogs = Array.isArray(localJson?.result?.logs) ? localJson.result.logs : Array.isArray(localJson?.result?.mediamtx?.recentLogs) ? localJson.result.mediamtx.recentLogs : null;
					if (localLogs) setMediamtxLogs(localLogs);
					if (action === "logs") setShowMediamtxLogs(true);
					setMediamtxControlSuccess(`${successLabels[action]} (via local bridge)`);
					notifySuccess(successLabels[action]);
					await refetch();
					await loadMediaMTXConfig();
					return;
				}
				if (localJson?.message) {
					setMediamtxControlError(String(localJson.message));
					setActionError(String(localJson.message));
					return;
				}
			} catch {}
			const message = extractApiError(err, status === 503 ? "Windows OBS Bridge is offline or unreachable for this match. Open the Bridge on your PC, or click \"Download mediamtx.yml\" to start MediaMTX manually." : `MediaMTX action (${action}) failed.`);
			setMediamtxControlError(message);
			setActionError(message);
		} finally {
			setBusyMediamtxAction(null);
		}
	}
	async function handleScaffoldCameras(count) {
		if (!matchId) return;
		try {
			setScaffoldingCount(count);
			setActionError(null);
			notifySuccess(`Added ${(await obsStudioService.scaffoldCameras(matchId, count)).created.length} smartphone cameras.`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to add multiple cameras."));
		} finally {
			setScaffoldingCount(null);
		}
	}
	async function handleDeleteCamera() {
		if (!matchId || !deleteCameraTarget) return;
		try {
			setDeletingCamera(true);
			await obsStudioService.deleteCamera(matchId, deleteCameraTarget.cameraId);
			setDeleteCameraTarget(null);
			notifySuccess(`Removed ${deleteCameraTarget.name}.`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to remove camera."));
		} finally {
			setDeletingCamera(false);
		}
	}
	async function handleMoveCamera(index, delta) {
		if (!matchId) return;
		const nextIdx = index + delta;
		if (nextIdx < 0 || nextIdx >= cameras.length) return;
		const reordered = [...cameras];
		const [moved] = reordered.splice(index, 1);
		reordered.splice(nextIdx, 0, moved);
		try {
			await obsStudioService.reorderCameras(matchId, reordered.map((c) => c.cameraId));
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to reorder cameras."));
		}
	}
	async function handleToggleCameraField(cam, patch, message) {
		if (!matchId) return;
		try {
			await obsStudioService.updateCamera(matchId, cam.cameraId, patch);
			notifySuccess(message);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to update camera."));
		}
	}
	async function handleRotatePhoneLink(cameraId, expiresInHours = 12) {
		if (!matchId) return;
		try {
			const res = await obsStudioService.rotateCameraToken(matchId, cameraId, expiresInHours);
			setWizardConnectUrl(res.mobileConnectUrl);
			notifySuccess("Generated fresh scoped smartphone setup QR link.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to generate smartphone link."));
		}
	}
	async function handleToggleCameraAudio(cam) {
		if (!matchId) return;
		const currentlyMuted = Boolean(cam.obsInputMuted ?? cam.audioMuted ?? cam.telemetry?.audioMuted);
		try {
			setMutingCamId(cam.cameraId);
			setActionError(null);
			const res = await obsStudioService.setCameraAudioMute(matchId, cam.cameraId, !currentlyMuted, Boolean(profile?.adminOverrideLocked));
			notifySuccess(res.obsSynced ? `${cam.name} audio ${!currentlyMuted ? "muted" : "unmuted"} in OBS Studio.` : `${cam.name} audio preference saved (${res.obsNote || "OBS not synced"}).`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed to toggle audio for ${cam.name}.`));
		} finally {
			setMutingCamId(null);
		}
	}
	async function handleDisconnectCamera(cam) {
		if (!matchId) return;
		try {
			setDisconnectingCamId(cam.cameraId);
			setActionError(null);
			await obsStudioService.disconnectCamera(matchId, cam.cameraId);
			notifySuccess(`Disconnected ${cam.name}.`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed to disconnect ${cam.name}.`));
		} finally {
			setDisconnectingCamId(null);
		}
	}
	async function handleReconnectCamera(cam) {
		if (!matchId) return;
		try {
			setReconnectingCamId(cam.cameraId);
			setActionError(null);
			const res = await obsStudioService.reconnectCamera(matchId, cam.cameraId, Boolean(profile?.adminOverrideLocked));
			if (res.ok) notifySuccess(`${cam.label || cam.name}: ${res.detail}`);
			else setActionError(`${cam.label || cam.name}: ${res.detail}`);
			await refetch();
			if (obsConnected) await handleCaptureSourcePreview(cam, { silent: true });
		} catch (err) {
			setActionError(extractApiError(err, `Failed to reconnect ${cam.name}.`));
		} finally {
			setReconnectingCamId(null);
		}
	}
	async function handleObsOutputAction(action) {
		if (!matchId) return;
		try {
			setExecutingObsAction(action);
			setActionError(null);
			await obsStudioService.executeObsAction(matchId, action, Boolean(profile?.adminOverrideLocked));
			notifySuccess({
				start_stream: "OBS Stream started.",
				stop_stream: "OBS Stream stopped.",
				start_record: "OBS Recording started.",
				stop_record: "OBS Recording stopped."
			}[action]);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `OBS refused command: ${action}.`));
		} finally {
			setExecutingObsAction(null);
		}
	}
	async function handleManageSession(mode) {
		if (!matchId) return;
		try {
			setManagingSession(mode);
			setActionError(null);
			await obsStudioService.manageSession(matchId, mode);
			notifySuccess(mode === "start" ? "Broadcast production session started." : mode === "end" ? "Broadcast production session ended." : "Active controller presence updated.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to update broadcast session."));
		} finally {
			setManagingSession(null);
		}
	}
	async function handleTestCamera(cam) {
		if (!matchId) return;
		try {
			setTestingCamId(cam.cameraId);
			setActionError(null);
			const res = await obsStudioService.testCamera(matchId, cam.cameraId);
			if (res.ok) notifySuccess(`${cam.name}: ${res.detail}`);
			else setActionError(`${cam.name}: ${res.detail}`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed to test ${cam.name}.`));
		} finally {
			setTestingCamId(null);
		}
	}
	async function handleSwitchCamera(cam) {
		if (!matchId) return;
		try {
			setSwitchingKey(`cam:${cam.cameraId}`);
			setActionError(null);
			await obsStudioService.switchCamera(matchId, cam.cameraId, Boolean(profile?.adminOverrideLocked));
			notifySuccess(`OBS switched live program to ${cam.name} (${cam.label}).`);
			await refetch();
			loadSceneTransforms(cam.obsSceneName || "");
			handleCaptureActiveScenePreview({ background: true });
		} catch (err) {
			setActionError(extractApiError(err, `OBS refused camera switch for ${cam.name}.`));
		} finally {
			setSwitchingKey(null);
		}
	}
	async function handleSwitchSceneName(sceneName) {
		if (!matchId) return;
		try {
			setSwitchingKey(`scene:${sceneName}`);
			setActionError(null);
			await obsStudioService.switchScene(matchId, sceneName, Boolean(profile?.adminOverrideLocked));
			notifySuccess(`OBS Program scene set to "${sceneName}".`);
			await refetch();
			loadSceneTransforms(sceneName);
			handleCaptureActiveScenePreview({ background: true });
		} catch (err) {
			setActionError(extractApiError(err, `Failed to switch OBS scene to "${sceneName}".`));
		} finally {
			setSwitchingKey(null);
		}
	}
	async function handleTriggerObsSceneTransition(opts) {
		const chosenPreview = opts?.previewSceneName || previewSceneDraft || profile?.previewObsScene || "";
		const chosenTransition = opts?.transitionName || selectedTransitionDraft || profile?.currentTransitionName || "";
		try {
			setTriggeringObsTransition(true);
			setActionError(null);
			if (matchId && obsConnected) {
				const res = await obsStudioService.triggerSceneTransition(matchId, {
					...chosenPreview ? { previewSceneName: chosenPreview } : {},
					...opts?.sceneName ? { sceneName: opts.sceneName } : {},
					...chosenTransition ? { transitionName: chosenTransition } : {},
					ensureStudioMode: true,
					override: Boolean(profile?.adminOverrideLocked)
				});
				notifySuccess(`Triggered OBS Studio Mode Scene Transition${res?.activeObsScene ? ` — Program is now "${res.activeObsScene}"` : ""}.`);
				await refetch();
				handleCaptureActiveScenePreview({ background: true });
			} else if (localBridgeProbe?.running && localBridgeProbe?.obsConnected) {
				const localRes = await obsStudioService.triggerLocalBridgeTransition({
					...chosenPreview ? { previewSceneName: chosenPreview } : {},
					...chosenTransition ? { transitionName: chosenTransition } : {},
					ensureStudioMode: true
				});
				if (!localRes.ok) throw new Error(localRes.message || "Failed to trigger OBS Scene Transition.");
				notifySuccess(`Triggered OBS Scene Transition on local bridge${localRes?.data?.activeObsScene ? ` (${localRes.data.activeObsScene})` : ""}.`);
				await checkInstallerAndLocalBridge();
			} else setActionError("Connect OBS Studio or OBS Bridge before triggering a Scene Transition.");
		} catch (err) {
			setActionError(extractApiError(err, "Failed to trigger OBS Scene Transition."));
		} finally {
			setTriggeringObsTransition(false);
		}
	}
	async function handleSetStudioMode(enabled) {
		if (!matchId) return;
		try {
			setTogglingStudioMode(true);
			setActionError(null);
			await obsStudioService.setStudioMode(matchId, enabled, Boolean(profile?.adminOverrideLocked));
			notifySuccess(enabled ? "OBS Studio Mode enabled." : "OBS Studio Mode disabled.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to update OBS Studio Mode."));
		} finally {
			setTogglingStudioMode(false);
		}
	}
	async function handleSetPreviewScene(sceneName) {
		if (!matchId || !sceneName) return;
		try {
			setPreviewSceneDraft(sceneName);
			setActionError(null);
			await obsStudioService.setPreviewScene(matchId, sceneName, Boolean(profile?.adminOverrideLocked));
			notifySuccess(`OBS Studio Preview scene set to "${sceneName}".`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed to stage Preview scene "${sceneName}".`));
		}
	}
	async function handleSelectPrimaryAudioInput(inputName) {
		if (!matchId || !inputName) return;
		try {
			setSelectingAudioInput(true);
			setActionError(null);
			await obsStudioService.setPrimaryAudioInput(matchId, inputName, Boolean(profile?.adminOverrideLocked));
			notifySuccess(`Primary OBS audio meter switched to "${inputName}".`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed to select OBS audio input "${inputName}".`));
		} finally {
			setSelectingAudioInput(false);
		}
	}
	async function handleTogglePrimaryAudioMute(inputName, nextMuted) {
		if (!matchId || !inputName) return;
		try {
			setTogglingAudioMute(true);
			setActionError(null);
			await obsStudioService.setObsInputMute(matchId, inputName, nextMuted, Boolean(profile?.adminOverrideLocked));
			notifySuccess(nextMuted ? `Muted "${inputName}" in OBS.` : `Unmuted "${inputName}" in OBS.`);
		} catch (err) {
			setActionError(extractApiError(err, `Failed to toggle mute for "${inputName}".`));
		} finally {
			setTogglingAudioMute(false);
		}
	}
	async function handleApplyLayout(payload) {
		if (!matchId) return;
		try {
			setApplyingLayout(true);
			setActionError(null);
			const res = await obsStudioService.applyLayout(matchId, {
				...payload,
				override: Boolean(profile?.adminOverrideLocked)
			});
			notifySuccess(`Applied ${payload.layoutType} across ${payload.cameraIds.length} cameras in OBS (${res.sceneName || payload.sceneName || ""}).`);
			await refetch();
			loadSceneTransforms(res.sceneName || payload.sceneName || "");
			handleCaptureActiveScenePreview({ background: true });
		} catch (err) {
			setActionError(extractApiError(err, "Failed to apply multi-camera layout in OBS."));
		} finally {
			setApplyingLayout(false);
		}
	}
	async function handleSaveScenePreset(payload) {
		if (!matchId) return;
		try {
			setActionError(null);
			await obsStudioService.createScene(matchId, payload);
			notifySuccess(`Saved scene preset "${payload.name}".`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to save scene preset."));
		}
	}
	async function handleCaptureSourcePreview(cam, options = {}) {
		if (!matchId) return;
		const isPrimary = profile?.activeCameraId === cam.cameraId || Boolean(cam.obsSceneName && profile?.activeObsScene === cam.obsSceneName);
		const candidates = Array.from(new Set([
			cam.obsInputName,
			cam.obsSceneName,
			cam.name,
			isPrimary ? profile?.activeObsScene : ""
		].map((s) => String(s || "").trim()).filter(Boolean)));
		const sourceName = candidates[0] || cam.name;
		const fallbackSourceNames = candidates.slice(1);
		try {
			if (!options.background) setCapturingPreviewFor(cam.cameraId);
			if (!options.silent) setActionError(null);
			const res = await obsStudioService.capturePreview(matchId, sourceName, fallbackSourceNames);
			setPreviewSnapshots((prev) => ({
				...prev,
				[cam.cameraId]: {
					imageData: res.imageData,
					capturedAt: (/* @__PURE__ */ new Date()).toLocaleTimeString()
				}
			}));
			setPreviewErrors((prev) => {
				if (!prev[cam.cameraId]) return prev;
				const next = { ...prev };
				delete next[cam.cameraId];
				return next;
			});
		} catch (err) {
			const msg = extractApiError(err, `OBS could not capture frame for "${sourceName}".`);
			setPreviewErrors((prev) => ({
				...prev,
				[cam.cameraId]: msg
			}));
			if (!options.silent) setActionError(msg);
		} finally {
			if (!options.background) setCapturingPreviewFor(null);
		}
	}
	async function handleCaptureActiveScenePreview(options = {}) {
		if (!matchId || !obsConnected || !profile?.activeObsScene) return;
		if (options.background && (programPollingInFlightRef.current || document.visibilityState === "hidden")) return;
		programPollingInFlightRef.current = true;
		try {
			if (!options.background) setCapturingProgramPreview(true);
			const res = await obsStudioService.capturePreview(matchId, profile.activeObsScene);
			setPreviewSnapshots((prev) => ({
				...prev,
				__active_scene__: {
					imageData: res.imageData,
					capturedAt: (/* @__PURE__ */ new Date()).toLocaleTimeString()
				}
			}));
			setProgramSnapshotError(null);
		} catch (err) {
			setProgramSnapshotError(extractApiError(err, `Could not capture program preview for "${profile.activeObsScene}".`));
		} finally {
			programPollingInFlightRef.current = false;
			if (!options.background) setCapturingProgramPreview(false);
		}
	}
	const captureProgramPreviewRef = (0, import_react.useRef)(handleCaptureActiveScenePreview);
	captureProgramPreviewRef.current = handleCaptureActiveScenePreview;
	const programUsesLiveWebRtc = (0, import_react.useMemo)(() => {
		if (!obsConnected || !profile || programMonitorMode !== "live_video") return false;
		const activeIds = new Set(profile.activeCameraIds || []);
		if (profile.activeCameraId) activeIds.add(profile.activeCameraId);
		const activeCams = enabledCameras.filter((c) => activeIds.has(c.cameraId) || c.obsSceneName && profile.activeObsScene && c.obsSceneName === profile.activeObsScene);
		return activeCams.length > 0 && activeCams.every((c) => Boolean(c.obsBrowserSourceUrl || c.connectionUrl && /^https?:\/\//i.test(c.connectionUrl)));
	}, [
		obsConnected,
		profile,
		enabledCameras,
		programMonitorMode
	]);
	(0, import_react.useEffect)(() => {
		if (!matchId || !obsConnected || !profile?.activeObsScene || activeTab !== "control_room" && activeTab !== "cameras") return;
		let timerId = null;
		const intervalMs = programUsesLiveWebRtc ? 4500 : 1e3;
		const triggerCapture = () => {
			if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
			captureProgramPreviewRef.current({ background: true });
		};
		const onVisibilityChange = () => {
			if (document.visibilityState === "visible") triggerCapture();
		};
		triggerCapture();
		timerId = window.setInterval(triggerCapture, intervalMs);
		if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibilityChange);
		return () => {
			if (timerId !== null) window.clearInterval(timerId);
			if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibilityChange);
		};
	}, [
		matchId,
		obsConnected,
		profile?.activeObsScene,
		activeTab,
		programUsesLiveWebRtc
	]);
	async function handleRefreshAllPreviews(targetCameras, options = {}) {
		if (!matchId || !obsConnected || targetCameras.length === 0) return;
		if (options.background && (pollingInFlightRef.current || document.visibilityState === "hidden")) return;
		pollingInFlightRef.current = true;
		try {
			if (!options.background) setRefreshingAllPreviews(true);
			const queue = [...targetCameras];
			const concurrency = Math.min(2, queue.length);
			const workers = Array.from({ length: concurrency }, async () => {
				while (queue.length > 0) {
					if (options.background && document.visibilityState === "hidden") break;
					const cam = queue.shift();
					if (!cam) break;
					await handleCaptureSourcePreview(cam, {
						silent: true,
						background: options.background
					});
				}
			});
			await Promise.all(workers);
		} finally {
			pollingInFlightRef.current = false;
			if (!options.background) setRefreshingAllPreviews(false);
		}
	}
	function handleToggleSelectCamera(cam) {
		setStagedCameraIds((prev) => {
			const exists = prev.includes(cam.cameraId);
			if (!exists && prev.length >= 8) {
				setActionError(`Maximum 8 cameras can be staged in the Control Room layout.`);
				return prev;
			}
			const next = exists ? prev.filter((id) => id !== cam.cameraId) : [...prev, cam.cameraId];
			setStagedMainCameraId((currMain) => {
				if (!exists && !currMain) return cam.cameraId;
				if (exists && currMain === cam.cameraId) return next[0] || "";
				return currMain;
			});
			if (!exists) {
				if (next.length === 2 && stagedLayoutType === "SINGLE") setStagedLayoutType("SPLIT_2_H");
				else if (next.length === 3 && stagedLayoutType === "SPLIT_2_H") setStagedLayoutType("SPLIT_3");
				else if (next.length === 4 && stagedLayoutType === "SPLIT_3") setStagedLayoutType("GRID_4");
				else if (next.length === 5 && stagedLayoutType === "GRID_4") setStagedLayoutType("GRID_5");
				else if (next.length === 6 && stagedLayoutType === "GRID_5") setStagedLayoutType("GRID_6");
				else if (next.length === 8 && stagedLayoutType === "GRID_6") setStagedLayoutType("GRID_8");
			} else if (next.length <= 1 && stagedLayoutType !== "SINGLE" && stagedLayoutType !== "SPORT_BROADCAST") setStagedLayoutType("SINGLE");
			return next;
		});
	}
	function handleSelectLayoutAndAutoPopulate(nextLayout) {
		setStagedLayoutType(nextLayout);
		const pool = enabledCameras.slice(0, 8);
		if (pool.length === 0) return;
		const needed = Math.min(pool.length, getLayoutSlotCount(nextLayout, Math.max(stagedCameraIds.length, pool.length)));
		const filled = [...stagedCameraIds.filter((id) => pool.some((c) => c.cameraId === id))];
		for (const c of pool) {
			if (filled.length >= needed) break;
			if (!filled.includes(c.cameraId)) filled.push(c.cameraId);
		}
		const finalIds = filled.slice(0, needed);
		setStagedCameraIds(finalIds);
		if (!stagedMainCameraId || !finalIds.includes(stagedMainCameraId)) setStagedMainCameraId(finalIds[0] || "");
	}
	function handleSlotClick(slotIdx, cameraId) {
		if (cameraId) {
			setStagedMainCameraId(cameraId);
			return;
		}
		const nextCam = enabledCameras.slice(0, 8).find((c) => !stagedCameraIds.includes(c.cameraId));
		if (!nextCam) return;
		setStagedCameraIds((prev) => {
			if (prev.length >= 8) return prev;
			const copy = [...prev];
			copy.splice(slotIdx, 0, nextCam.cameraId);
			return Array.from(new Set(copy)).slice(0, 8);
		});
		if (!stagedMainCameraId) setStagedMainCameraId(nextCam.cameraId);
	}
	async function handleCutOrFade(mode) {
		if (!matchId || stagedCameraIds.length === 0) return;
		try {
			setTransitioningMode(mode);
			setActionError(null);
			const boundedIds = stagedCameraIds.slice(0, 8);
			const res = await obsStudioService.executeTransition(matchId, {
				mode,
				durationMs: mode === "cut" ? 0 : 500,
				layoutType: stagedLayoutType,
				cameraIds: boundedIds,
				mainCameraId: stagedMainCameraId || boundedIds[0],
				pipPosition: stagedLayoutType === "PIP" ? stagedPipPosition : void 0,
				pipSize: stagedLayoutType === "PIP" ? stagedPipSize : void 0,
				sceneName: stagedSceneName.trim() || void 0,
				includeScoreboardOverlay: stagedIncludeScoreboard,
				override: Boolean(profile?.adminOverrideLocked)
			});
			notifySuccess(mode === "cut" ? `Instant Cut live (${stagedLayoutType}).` : `0.5s Transition applied live (${stagedLayoutType}).`);
			await refetch();
			loadSceneTransforms(res?.sceneName || stagedSceneName.trim() || "");
			handleCaptureActiveScenePreview({ background: true });
		} catch (err) {
			setActionError(extractApiError(err, mode === "cut" ? "Failed to execute instant cut." : "Failed to execute 0.5s transition."));
		} finally {
			setTransitioningMode(null);
		}
	}
	async function handleRefreshAllCams() {
		if (!matchId) return;
		try {
			setRefreshingCams(true);
			setActionError(null);
			await obsStudioService.refreshCameras(matchId);
			await refetch();
			const targets = enabledCameras.slice(0, 8);
			if (obsConnected && targets.length > 0) await handleRefreshAllPreviews(targets);
			notifySuccess("Refreshed camera health and live previews.");
		} catch (err) {
			setActionError(extractApiError(err, "Failed to refresh cameras."));
		} finally {
			setRefreshingCams(false);
		}
	}
	async function handleConfirmDisconnectAll() {
		if (!matchId) return;
		try {
			setDisconnectingAll(true);
			setActionError(null);
			await obsStudioService.disconnectAllCameras(matchId);
			setDisconnectAllConfirmOpen(false);
			notifySuccess("Disconnected all active camera feeds.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to disconnect all cameras."));
		} finally {
			setDisconnectingAll(false);
		}
	}
	async function handleCreateSceneFromModal(e) {
		e.preventDefault();
		const clean = newSceneNameDraft.trim();
		if (!clean) return;
		const pool = stagedCameraIds.length > 0 ? stagedCameraIds.slice(0, 8) : enabledCameras.slice(0, 1).map((c) => c.cameraId);
		try {
			setSavingNewScene(true);
			await handleSaveScenePreset({
				name: clean,
				obsSceneName: clean.toUpperCase().replace(/[^A-Z0-9 _-]+/g, "").trim() || clean,
				layoutType: stagedLayoutType,
				cameraIds: pool,
				mainCameraId: stagedMainCameraId || pool[0],
				pipPosition: stagedLayoutType === "PIP" ? stagedPipPosition : void 0,
				pipSize: stagedLayoutType === "PIP" ? stagedPipSize : void 0,
				includeScoreboardOverlay: stagedIncludeScoreboard
			});
			setAddSceneModalOpen(false);
			setNewSceneNameDraft("");
		} finally {
			setSavingNewScene(false);
		}
	}
	async function handleApplyStagedComposition() {
		if (stagedCameraIds.length === 0) return;
		const boundedIds = stagedCameraIds.slice(0, 8);
		await handleApplyLayout({
			layoutType: stagedLayoutType,
			cameraIds: boundedIds,
			mainCameraId: stagedMainCameraId || boundedIds[0],
			pipPosition: stagedLayoutType === "PIP" ? stagedPipPosition : void 0,
			pipSize: stagedLayoutType === "PIP" ? stagedPipSize : void 0,
			sceneName: stagedSceneName.trim() || void 0,
			includeScoreboardOverlay: stagedIncludeScoreboard
		});
	}
	async function handleRefreshObsInputs() {
		if (!matchId) return [];
		try {
			const list = (await obsStudioService.listObsInputs(matchId)).inputs || [];
			setDiscoveredObsInputs(list);
			return list;
		} catch (err) {
			setActionError(extractApiError(err, "Failed to discover OBS inputs."));
			return discoveredObsInputs;
		}
	}
	async function handleSaveCameraMappings(mappings) {
		if (!matchId) return;
		try {
			setActionError(null);
			const res = await obsStudioService.mapCameraSources(matchId, mappings);
			notifySuccess(`Saved camera mappings (${res.mappedCount} mapped, ${res.createdCount} created).`);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to save OBS camera source mappings."));
			throw err;
		}
	}
	function handleGuideJump(target) {
		if (target === "map_sources") {
			setActiveTab("control_room");
			setMapSourcesModalOpen(true);
			return;
		}
		if (target === "live") {
			setActiveTab("control_room");
			return;
		}
		if (target === "overlay") {
			if (!isBroadcasterPortal && matchId) navigate(`/broadcast/overlay/${matchId}`);
			else setActiveTab("scoreboard");
			return;
		}
		if (target === "connection") {
			setActiveTab("settings");
			return;
		}
		setActiveTab(normalizeStudioTab(target));
	}
	const loadSceneTransforms = (0, import_react.useCallback)(async (targetScene = "") => {
		if (!matchId || !obsConnected) {
			setObsTransforms([]);
			return;
		}
		try {
			const res = await obsStudioService.getSceneTransforms(matchId, targetScene);
			setObsTransforms(res.transforms || []);
		} catch {}
	}, [matchId, obsConnected]);
	const handleFrameContentDetected = (0, import_react.useCallback)((cameraKey, info) => {
		setDetectedContentMap((prev) => {
			const existing = prev[cameraKey];
			if (existing && existing.orientation === info.orientation && Math.abs(existing.activeWidth - info.activeWidth) < 8 && Math.abs(existing.activeHeight - info.activeHeight) < 8 && existing.frameWidth === info.frameWidth && existing.frameHeight === info.frameHeight) return prev;
			return {
				...prev,
				[cameraKey]: info
			};
		});
	}, []);
	async function handleUpdateCameraFraming(cam, patch) {
		if (!matchId) return;
		try {
			setUpdatingTransformCamId(cam.cameraId);
			setActionError(null);
			const res = await obsStudioService.updateCameraTransform(matchId, cam.cameraId, {
				...patch,
				override: Boolean(profile?.adminOverrideLocked)
			});
			notifySuccess(res.obsSynced ? `Updated ${cam.name} framing & synced OBS scene transform (${res.updatedScenes?.join(", ") || "active scene"}).` : `Saved ${cam.name} framing preference (syncs to OBS when connected).`);
			await refetch();
			loadSceneTransforms(profile?.activeObsScene || "");
			handleCaptureActiveScenePreview({ background: true });
			if (obsConnected) handleCaptureSourcePreview(cam, {
				silent: true,
				background: true
			});
		} catch (err) {
			setActionError(extractApiError(err, `Failed to update camera framing for ${cam.name}.`));
		} finally {
			setUpdatingTransformCamId(null);
		}
	}
	async function handleSyncObsState() {
		if (!matchId) return;
		try {
			setRefreshingScenes(true);
			setActionError(null);
			await obsStudioService.refreshScenes(matchId);
			notifySuccess("Refreshed live OBS scenes and telemetry.");
			await refetch();
			await loadSceneItems(profile?.activeObsScene || "");
			loadSceneTransforms(profile?.activeObsScene || "");
		} catch (err) {
			setActionError(extractApiError(err, "OBS Studio is not connected."));
		} finally {
			setRefreshingScenes(false);
		}
	}
	const loadSceneItems = (0, import_react.useCallback)(async (targetScene = "") => {
		if (!matchId || !obsConnected) {
			setSceneItems([]);
			return;
		}
		try {
			setLoadingSceneItems(true);
			const res = await obsStudioService.getSceneItems(matchId, targetScene);
			setSceneItems(res.items || []);
			setSceneItemsSceneName(res.sceneName || targetScene);
		} catch {
			setSceneItems([]);
		} finally {
			setLoadingSceneItems(false);
		}
	}, [matchId, obsConnected]);
	(0, import_react.useEffect)(() => {
		if (obsConnected && (activeTab === "control_room" || activeTab === "cameras")) {
			loadSceneItems(profile?.activeObsScene || "");
			loadSceneTransforms(profile?.activeObsScene || "");
		} else if (!obsConnected) {
			setSceneItems([]);
			setObsTransforms([]);
		}
	}, [
		obsConnected,
		activeTab,
		profile?.activeObsScene,
		loadSceneItems,
		loadSceneTransforms
	]);
	async function handleToggleSceneItem(item) {
		if (!matchId || !sceneItemsSceneName) return;
		try {
			setTogglingItemId(item.sceneItemId);
			setActionError(null);
			const nextEnabled = !item.sceneItemEnabled;
			const res = await obsStudioService.toggleSceneItem(matchId, {
				sceneName: sceneItemsSceneName,
				sceneItemId: item.sceneItemId,
				sourceName: item.sourceName,
				enabled: nextEnabled,
				override: Boolean(profile?.adminOverrideLocked)
			});
			setSceneItems((prev) => prev.map((s) => s.sceneItemId === item.sceneItemId ? {
				...s,
				sceneItemEnabled: res.sceneItemEnabled
			} : s));
			notifySuccess(`Source "${item.sourceName}" ${res.sceneItemEnabled ? "shown" : "hidden"} in OBS.`);
		} catch (err) {
			setActionError(extractApiError(err, `Failed to toggle source "${item.sourceName}".`));
		} finally {
			setTogglingItemId(null);
		}
	}
	async function handleSaveSceneLabels() {
		if (!matchId) return;
		try {
			setSavingSceneLabels(true);
			setActionError(null);
			await obsStudioService.updateProfile(matchId, { sceneLabels: sceneLabelDrafts });
			setEditingSceneLabels(false);
			notifySuccess("Friendly OBS scene labels saved.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to save scene labels."));
		} finally {
			setSavingSceneLabels(false);
		}
	}
	async function handleSaveYouTubeOutput(e, verifyAfterSave = true) {
		e?.preventDefault();
		if (!matchId) return;
		try {
			setSavingYtOutput(true);
			setVerifyingYtOutput(verifyAfterSave && ytProviderDraft === "youtube");
			setActionError(null);
			const res = await liveStreamService.connectYouTube(matchId, {
				...ytInputDraft.trim() ? { youtubeInput: ytInputDraft.trim() } : { youtubeInput: "" },
				activeStreamingProvider: ytProviderDraft,
				verify: verifyAfterSave && ytProviderDraft === "youtube" && Boolean(ytInputDraft.trim())
			});
			setYtVerification(res.verification || null);
			notifySuccess(`Broadcast output updated (${res.stream.activeStreamingProvider === "youtube" ? "YouTube Live" : "MediaMTX Direct"}${res.stream.youtubeVideoId ? ` · ID: ${res.stream.youtubeVideoId}` : ""}).`);
			await Promise.all([refetch(), loadMatches()]);
		} catch (err) {
			setActionError(extractApiError(err, "Failed to save YouTube Live output settings."));
		} finally {
			setSavingYtOutput(false);
			setVerifyingYtOutput(false);
		}
	}
	async function handleToggleScoreboardOnYoutube(nextVal) {
		if (!matchId || !studio?.match) return;
		const prevVal = studio.match.showScoreboardOnYoutube !== false;
		setStudio((prev) => prev ? {
			...prev,
			match: {
				...prev.match,
				showScoreboardOnYoutube: nextVal
			}
		} : prev);
		try {
			setTogglingScoreboardOnYoutube(true);
			setActionError(null);
			await liveStreamService.updateStream(matchId, { showScoreboardOnYoutube: nextVal });
			notifySuccess(nextVal ? "Scoreboard on YouTube enabled — visible in OBS/YouTube Live and MaidanLive." : "Scoreboard on YouTube disabled — scoreboard now renders only inside MaidanLive embedded video.");
			await Promise.all([refetch(), refreshStreams()]);
		} catch (err) {
			setStudio((prev) => prev ? {
				...prev,
				match: {
					...prev.match,
					showScoreboardOnYoutube: prevVal
				}
			} : prev);
			setActionError(extractApiError(err, "Failed to update Scoreboard on YouTube setting."));
		} finally {
			setTogglingScoreboardOnYoutube(false);
		}
	}
	async function handleActivateBroadcast() {
		if (!matchId) return;
		try {
			setActivatingBroadcast(true);
			setActionError(null);
			await liveStreamService.activateBroadcast(matchId, {
				activeStreamingProvider: ytProviderDraft,
				...ytInputDraft.trim() ? { youtubeInput: ytInputDraft.trim() } : {}
			});
			notifySuccess("MaidanLive Broadcast activated and published to the Player Portal!");
			await Promise.all([
				refetch(),
				loadMatches(),
				refreshStreams()
			]);
		} catch (err) {
			setActionError(extractApiError(err, "Failed to activate broadcast."));
		} finally {
			setActivatingBroadcast(false);
		}
	}
	async function handleConfirmEndBroadcast() {
		if (!matchId) return;
		try {
			setEndingBroadcast(true);
			setActionError(null);
			const res = await liveStreamService.endStream(matchId);
			await offlineScoreQueue.clearStream(matchId).catch(() => {});
			setEndConfirmOpen(false);
			notifySuccess(res.note || "MaidanLive broadcast ended cleanly. Final scores preserved — click Initialize Next Match to start a new match.");
			await Promise.all([
				refetch(),
				loadMatches(),
				refreshStreams()
			]);
		} catch (err) {
			setActionError(extractApiError(err, "Failed to end broadcast."));
		} finally {
			setEndingBroadcast(false);
		}
	}
	async function openEditMatchSetupModal() {
		if (!matchId) return;
		try {
			const full = await liveStreamService.getStreamById(matchId);
			setSetupEditStream(full);
			setSetupModalMode("edit");
		} catch (err) {
			setActionError(extractApiError(err, "Failed to load match metadata for editing."));
		}
	}
	function openNewMatchSetupModal() {
		setSetupEditStream(null);
		setSetupModalMode("create");
	}
	function updateAutoSwitchPreference(nextVal) {
		setAutoSwitchObsOnSelect(nextVal);
		try {
			window.localStorage.setItem("maidanlive_auto_switch_obs_on_select", nextVal ? "true" : "false");
		} catch {}
	}
	function seedQuickSwitchDrafts() {
		const m = studio?.match;
		const normOverlay = normalizeOverlayConfig(m?.overlayConfig);
		setDetailTitle(m?.matchTitle || "");
		setDetailTeamA(m?.teamAName || "");
		setDetailTeamB(m?.teamBName || "");
		setDetailSport(m?.gameName || "Cricket");
		setDetailStatus(m?.status === "ENDED" || m?.status === "UPCOMING" || m?.status === "LIVE" ? m.status : "LIVE");
		setDetailPublished(m?.broadcastPublished !== false);
		setDetailShowSbOnYt(m?.showScoreboardOnYoutube !== false);
		setDetailYtInput(m?.youtubeVideoId || "");
		setDetailProvider(m?.activeStreamingProvider || "youtube");
		setDetailSbSourceName(profile?.scoreboardSourceName || scoreboardSourceName || "MaidanLive Scoreboard");
		setDetailTargetScene("");
		setDetailSbStyle(normOverlay.style || "broadcast_classic");
		setDetailFullSbStyle(normOverlay.fullScoreboardStyle || "cricket_broadcast_classic");
		setDetailSyncCameraLayout(false);
		setDetailCopyStyleFromPrev(false);
	}
	function openQuickSwitchDetailsModal() {
		seedQuickSwitchDrafts();
		setQuickSwitchModalOpen(true);
	}
	async function handleOneClickSwitchObsBroadcast(targetMatchIdArg, explicitSourceMatchId) {
		const targetId = targetMatchIdArg || matchId;
		if (!targetId) return;
		const sourceId = explicitSourceMatchId && explicitSourceMatchId !== targetId ? explicitSourceMatchId : prevStudioMatchIdRef.current && prevStudioMatchIdRef.current !== targetId ? prevStudioMatchIdRef.current : void 0;
		try {
			setSwitchingObsBroadcast(true);
			setActionError(null);
			const res = await obsStudioService.switchObsMatchBroadcast(targetId, {
				...sourceId ? { sourceMatchId: sourceId } : {},
				keepCurrentObsScene: true,
				syncScoreboardSource: true,
				syncCameraLayout: false,
				scoreboardSourceName: profile?.scoreboardSourceName || scoreboardSourceName.trim() || "MaidanLive Scoreboard",
				override: Boolean(profile?.adminOverrideLocked)
			});
			prevStudioMatchIdRef.current = targetId;
			const targetMatch = matches.find((m) => m.id === targetId);
			const label = targetMatch?.matchTitle || studio?.match?.matchTitle || [targetMatch?.teamAName, targetMatch?.teamBName].filter(Boolean).join(" vs ") || "selected match";
			notifySuccess(res.obsSynced ? `Switched OBS broadcast & scoreboard to "${label}" (${res.updatedSources?.length || 1} source synced).` : res.obsNote || `Active bridge match switched to "${label}".`);
			await Promise.all([
				refetch(),
				loadBridges(),
				loadMatches(),
				refreshStreams()
			]);
		} catch (err) {
			setActionError(extractApiError(err, "Failed to switch OBS broadcast match."));
		} finally {
			setSwitchingObsBroadcast(false);
		}
	}
	async function handleSaveQuickSwitchDetails(e) {
		e.preventDefault();
		if (!matchId) return;
		const sourceId = prevStudioMatchIdRef.current && prevStudioMatchIdRef.current !== matchId ? prevStudioMatchIdRef.current : void 0;
		try {
			setSwitchingObsBroadcast(true);
			setActionError(null);
			const res = await obsStudioService.switchObsMatchBroadcast(matchId, {
				...sourceId ? { sourceMatchId: sourceId } : {},
				targetSceneName: detailTargetScene.trim() || void 0,
				keepCurrentObsScene: !detailTargetScene.trim(),
				syncScoreboardSource: true,
				syncCameraLayout: detailSyncCameraLayout,
				copyStyleFromSourceMatch: Boolean(detailCopyStyleFromPrev && sourceId),
				scoreboardSourceName: detailSbSourceName.trim() || "MaidanLive Scoreboard",
				override: Boolean(profile?.adminOverrideLocked),
				matchDetails: {
					...isBroadcasterRole ? {} : {
						matchTitle: detailTitle.trim() || void 0,
						teamAName: detailTeamA.trim() || void 0,
						teamBName: detailTeamB.trim() || void 0,
						gameName: detailSport.trim() || void 0,
						status: detailStatus,
						broadcastPublished: detailPublished,
						showScoreboardOnYoutube: detailShowSbOnYt,
						...detailYtInput.trim() ? { youtubeInput: detailYtInput.trim() } : {},
						activeStreamingProvider: detailProvider
					},
					overlayPatch: {
						style: detailSbStyle,
						fullScoreboardStyle: detailFullSbStyle
					}
				}
			});
			prevStudioMatchIdRef.current = matchId;
			setQuickSwitchModalOpen(false);
			notifySuccess(res.obsSynced ? `Updated match details & switched OBS broadcast (${res.updatedSources?.length || 1} source synced).` : res.obsNote || "Updated match details & active bridge broadcast.");
			await Promise.all([
				refetch(),
				loadBridges(),
				loadMatches(),
				refreshStreams()
			]);
		} catch (err) {
			setActionError(extractApiError(err, "Failed to apply details and switch OBS broadcast."));
		} finally {
			setSwitchingObsBroadcast(false);
		}
	}
	async function handleSaveConnectionSettings(e) {
		e?.preventDefault();
		if (!matchId) return;
		try {
			setSavingConn(true);
			setActionError(null);
			await obsStudioService.updateProfile(matchId, {
				connectionMode: connMode,
				obsProtocol,
				obsHost: obsHost.trim() || "127.0.0.1",
				obsPort: Number(obsPort) || 4455,
				...obsPassword ? { obsPassword } : {},
				vdoRoomName: vdoRoomName.trim(),
				scoreboardSourceName: scoreboardSourceName.trim() || "MaidanLive Scoreboard",
				autoSyncScoreboardSource: autoSyncScoreboard
			});
			setObsPassword("");
			notifySuccess("OBS Studio connection & room settings saved.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to save OBS connection settings."));
		} finally {
			setSavingConn(false);
		}
	}
	async function handleTestObsConnection() {
		if (!matchId) return;
		try {
			setTestingConn(true);
			setActionError(null);
			const res = await obsStudioService.testConnection(matchId, {
				obsProtocol,
				obsHost: obsHost.trim() || "127.0.0.1",
				obsPort: Number(obsPort) || 4455,
				...obsPassword ? { obsPassword } : {}
			});
			if (res.ok) notifySuccess(res.message);
			else setActionError(res.message);
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "OBS connection test failed."));
		} finally {
			setTestingConn(false);
		}
	}
	async function handleConnectObs() {
		if (!matchId) return;
		try {
			setConnectingObs(true);
			setActionError(null);
			await obsStudioService.updateProfile(matchId, {
				connectionMode: connMode,
				obsProtocol,
				obsHost: obsHost.trim() || "127.0.0.1",
				obsPort: Number(obsPort) || 4455,
				...obsPassword ? { obsPassword } : {}
			});
			setObsPassword("");
			await obsStudioService.connectObs(matchId, connMode);
			notifySuccess(connMode === "local_agent" ? "Synced live state from Local OBS Controller Agent." : "Connected to OBS Studio via WebSocket v5.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Could not connect to OBS Studio."));
			await refetch();
		} finally {
			setConnectingObs(false);
		}
	}
	async function handleDisconnectObs() {
		if (!matchId) return;
		try {
			setConnectingObs(true);
			await obsStudioService.disconnectObs(matchId);
			notifySuccess("Disconnected from OBS Studio.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to disconnect OBS."));
		} finally {
			setConnectingObs(false);
		}
	}
	async function handleGenerateAgentToken() {
		if (!matchId) return;
		try {
			setGeneratingAgentToken(true);
			setActionError(null);
			const res = await obsStudioService.generateAgentToken(matchId);
			setGeneratedAgentInfo({
				agentToken: res.agentToken,
				command: res.command
			});
			setConnMode("local_agent");
			notifySuccess("New Local OBS Agent token generated. Run the command on your OBS laptop.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to generate agent token."));
		} finally {
			setGeneratingAgentToken(false);
		}
	}
	async function downloadBridgeConfigJson(resp) {
		try {
			await saveTextDownload(JSON.stringify(resp.configJson, null, 2), "config.json", "application/json;charset=utf-8");
		} catch {
			copyText("bridgeConfigJson", JSON.stringify(resp.configJson, null, 2));
		}
	}
	async function handleRegisterBridge(e) {
		e.preventDefault();
		const cleanName = bridgeNameDraft.trim() || "Windows OBS Bridge";
		try {
			setRegisteringBridge(true);
			setActionError(null);
			const res = await obsStudioService.registerBridge({
				name: cleanName,
				label: bridgeLabelDraft.trim() || cleanName,
				ownerUserId: bridgeOwnerDraft || void 0,
				tournamentId: studio?.match?.tournamentId || void 0,
				assignedMatchIds: assignBridgeToCurrentMatch && matchId ? [matchId] : []
			});
			setCreatedBridgeSecret(res);
			setBridgeNameDraft("");
			setBridgeLabelDraft("");
			setConnMode("local_agent");
			notifySuccess(`Registered Bridge ${res.bridge.bridgeId}. Save or download config.json on your OBS laptop.`);
			await loadBridges();
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to register Windows OBS bridge."));
		} finally {
			setRegisteringBridge(false);
		}
	}
	async function handleToggleBridgeMatch(bridge) {
		if (!matchId) return;
		const assigned = bridge.assignedMatchIds.includes(matchId);
		const nextMatchIds = assigned ? bridge.assignedMatchIds.filter((id) => id !== matchId) : [...bridge.assignedMatchIds, matchId];
		try {
			setBusyBridgeId(bridge.bridgeId);
			setActionError(null);
			await obsStudioService.updateBridge(bridge.bridgeId, { assignedMatchIds: nextMatchIds });
			notifySuccess(assigned ? `Detached ${bridge.bridgeId} from this match.` : `Assigned ${bridge.bridgeId} to this match.`);
			await loadBridges();
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed updating match assignment for ${bridge.bridgeId}.`));
		} finally {
			setBusyBridgeId(null);
		}
	}
	async function handleRotateBridgeToken(bridge) {
		try {
			setBusyBridgeId(bridge.bridgeId);
			setActionError(null);
			const res = await obsStudioService.rotateBridgeToken(bridge.bridgeId);
			setCreatedBridgeSecret(res);
			notifySuccess(`Rotated token for ${bridge.bridgeId}. Reconnect Windows Bridge with updated config.json.`);
			await loadBridges();
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed rotating token for ${bridge.bridgeId}.`));
		} finally {
			setBusyBridgeId(null);
		}
	}
	async function handleRevokeBridge(bridge) {
		try {
			setBusyBridgeId(bridge.bridgeId);
			setActionError(null);
			await obsStudioService.revokeBridge(bridge.bridgeId, "Revoked from MaidanLive Broadcast Studio");
			notifySuccess(`Revoked ${bridge.bridgeId} and disconnected any active session.`);
			await loadBridges();
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed revoking ${bridge.bridgeId}.`));
		} finally {
			setBusyBridgeId(null);
		}
	}
	async function handleReactivateBridge(bridge) {
		try {
			setBusyBridgeId(bridge.bridgeId);
			setActionError(null);
			await obsStudioService.reactivateBridge(bridge.bridgeId);
			notifySuccess(`Reactivated ${bridge.bridgeId}.`);
			await loadBridges();
		} catch (err) {
			setActionError(extractApiError(err, `Failed reactivating ${bridge.bridgeId}.`));
		} finally {
			setBusyBridgeId(null);
		}
	}
	async function handleOpenOrPairBridge(existingBridgeId) {
		try {
			setGeneratingPairing(true);
			setActionError(null);
			const res = await obsStudioService.createBridgePairingCode({
				matchId: matchId || void 0,
				tournamentId: studio?.match?.tournamentId || void 0,
				bridgeId: existingBridgeId,
				label: "Windows OBS Bridge"
			});
			setPairingInfo(res);
			setConnMode("local_agent");
			const probe = await obsStudioService.probeLocalBridgeStatus();
			setLocalBridgeProbe(probe);
			if (probe?.running) {
				const activated = await obsStudioService.activateLocalBridge(res.pairingCode, res.serverUrl);
				if (activated.ok) {
					setPairingInfo(null);
					notifySuccess(`Windows OBS Bridge paired (${activated.bridgeId || "connected"}) and syncing with OBS Studio!`);
					await loadBridges();
					await refetch();
					await checkInstallerAndLocalBridge();
					return;
				}
			}
			try {
				const iframe = document.createElement("iframe");
				iframe.style.display = "none";
				iframe.src = res.protocolUrl;
				document.body.appendChild(iframe);
				window.setTimeout(() => {
					if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
				}, 2500);
			} catch {}
			notifySuccess(`Pairing code ${res.pairingCode} generated (valid 5 min). Opening MaidanLive OBS Bridge app...`);
		} catch (err) {
			setActionError(extractApiError(err, "Failed to generate Windows Bridge pairing code."));
		} finally {
			setGeneratingPairing(false);
		}
	}
	async function handleReconnectBridgeObs(bridge) {
		try {
			setBusyBridgeId(bridge.bridgeId);
			setActionError(null);
			const res = await obsStudioService.reconnectBridgeObs(bridge.bridgeId);
			if (res.result?.reconnected) notifySuccess(`OBS Studio reconnected on ${bridge.bridgeId}.`);
			else setActionError(res.result?.lastError || "Reconnect requested, but OBS Studio is still offline on port 4455.");
			await loadBridges();
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed reconnecting OBS on ${bridge.bridgeId}.`));
		} finally {
			setBusyBridgeId(null);
		}
	}
	async function handleDisconnectBridge(bridge) {
		try {
			setBusyBridgeId(bridge.bridgeId);
			setActionError(null);
			await obsStudioService.disconnectBridge(bridge.bridgeId);
			notifySuccess(`Disconnected active bridge session for ${bridge.bridgeId}.`);
			await loadBridges();
			await refetch();
			await checkInstallerAndLocalBridge();
		} catch (err) {
			setActionError(extractApiError(err, `Failed disconnecting ${bridge.bridgeId}.`));
		} finally {
			setBusyBridgeId(null);
		}
	}
	async function handleTriggerBridgeSceneTransition(bridge) {
		try {
			setBusyBridgeId(bridge.bridgeId);
			setActionError(null);
			const res = await obsStudioService.triggerBridgeSceneTransition(bridge.bridgeId, {
				...previewSceneDraft ? { previewSceneName: previewSceneDraft } : {},
				...selectedTransitionDraft ? { transitionName: selectedTransitionDraft } : {},
				ensureStudioMode: true
			});
			notifySuccess(`Triggered OBS Scene Transition on ${bridge.bridgeId}${res?.bridge?.activeObsScene ? ` (${res.bridge.activeObsScene})` : ""}.`);
			await loadBridges();
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, `Failed triggering OBS Scene Transition on ${bridge.bridgeId}.`));
		} finally {
			setBusyBridgeId(null);
		}
	}
	async function handleConfirmOverride(locked) {
		if (!matchId) return;
		try {
			setTogglingOverride(true);
			setActionError(null);
			await obsStudioService.setAdminOverride(matchId, locked, overrideReason.trim());
			setOverrideModalOpen(false);
			setOverrideReason("");
			notifySuccess(locked ? "Admin Override Lock ENGAGED — only Admins can switch OBS scenes." : "Admin Override Lock released.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to toggle Admin Override Lock."));
		} finally {
			setTogglingOverride(false);
		}
	}
	function buildPreviewStreamFromStudioMatch(m, overlay) {
		return {
			id: m.id,
			streamingProvider: m.activeStreamingProvider,
			activeStreamingProvider: m.activeStreamingProvider,
			youtubeVideoId: m.youtubeVideoId || "",
			youtubeInput: m.youtubeVideoId || "",
			youtubeStreamStatus: m.youtubeStreamStatus || "UNKNOWN",
			mediamtxStreamPath: m.mediamtxStreamPath || "",
			mediamtxPublishStatus: m.mediamtxPublishStatus || "IDLE",
			teamAName: m.teamAName || "Team A",
			teamBName: m.teamBName || "Team B",
			teamALogo: "",
			teamBLogo: "",
			location: "",
			gameName: m.gameName || "",
			matchTitle: m.matchTitle || `${m.teamAName || "Team A"} vs ${m.teamBName || "Team B"}`,
			tournamentName: m.tournamentName || "",
			tournamentId: m.tournamentId || null,
			matchDate: null,
			matchDescription: "",
			status: m.status,
			broadcastPublished: m.broadcastPublished,
			wasPublished: m.wasPublished,
			broadcastPhase: m.broadcastPhase,
			preparedAt: m.preparedAt,
			activatedAt: m.activatedAt,
			startedAt: m.startedAt,
			endedAt: m.endedAt,
			replayVideoId: "",
			replayInput: "",
			replayAvailable: false,
			replayPublished: false,
			showScoreboardOnYoutube: m.showScoreboardOnYoutube,
			overlayConfig: overlay,
			createdAt: "",
			updatedAt: ""
		};
	}
	async function handleUpdateOverlay(patch) {
		if (!matchId || !studio?.match) return;
		const current = normalizeOverlayConfig(studio.match.overlayConfig);
		const apiPatch = { ...patch };
		if (patch.mode === "hidden") apiPatch.visible = false;
		else if (patch.mode && patch.visible === void 0) apiPatch.visible = true;
		if (patch.visible === true && (patch.mode ?? current.mode) === "hidden") apiPatch.mode = "full";
		if (patch.customScoreboardDesign && typeof patch.customScoreboardDesign === "object") apiPatch.customScoreboardDesign = {
			...current.customScoreboardDesign,
			...patch.customScoreboardDesign
		};
		if (patch.sponsorAdDesign && typeof patch.sponsorAdDesign === "object") apiPatch.sponsorAdDesign = {
			...current.sponsorAdDesign,
			...patch.sponsorAdDesign
		};
		if (patch.timeoutAdDesign && typeof patch.timeoutAdDesign === "object") apiPatch.timeoutAdDesign = {
			...current.timeoutAdDesign,
			...patch.timeoutAdDesign
		};
		if (patch.fullScoreboardDesign && typeof patch.fullScoreboardDesign === "object") apiPatch.fullScoreboardDesign = {
			...current.fullScoreboardDesign,
			...patch.fullScoreboardDesign
		};
		const next = mergeOverlayConfigPatch(current, apiPatch);
		setStudio((prev) => prev ? {
			...prev,
			match: {
				...prev.match,
				overlayConfig: next
			}
		} : prev);
		triggerOverlayPreview({
			matchId,
			stream: buildPreviewStreamFromStudioMatch(studio.match, next),
			score: liveMatchScore,
			config: next,
			sourceTabKey: activeTab
		});
		try {
			setSavingOverlay(true);
			const res = await liveStreamService.updateOverlayConfig(matchId, apiPatch);
			if (res?.overlayConfig) {
				const synced = normalizeOverlayConfig(res.overlayConfig);
				setStudio((prev) => prev ? {
					...prev,
					match: {
						...prev.match,
						overlayConfig: synced
					}
				} : prev);
				triggerOverlayPreview({
					matchId,
					stream: buildPreviewStreamFromStudioMatch(studio.match, synced),
					score: liveMatchScore,
					config: synced,
					sourceTabKey: activeTab
				});
			}
			notifySuccess("Scoreboard overlay synced live to OBS Browser Source.");
		} catch (err) {
			setActionError(extractApiError(err, "Failed to update scoreboard overlay."));
			await refetch();
		} finally {
			setSavingOverlay(false);
		}
	}
	async function handleOneClickSponsorAdToggle(sponsorOverride) {
		if (!matchId || !studio?.match) return;
		const current = normalizeOverlayConfig(studio.match.overlayConfig);
		if (!(Boolean(sponsorOverride?.id) && Boolean(current.sponsorAdVisible) && current.sponsorAdId !== sponsorOverride?.id ? true : !current.sponsorAdVisible)) {
			await handleUpdateOverlay({ sponsorAdVisible: false });
			return;
		}
		const selectedSponsor = sponsorOverride || studio.sponsors.find((s) => s.id === current.sponsorAdId) || studio.sponsors.find((s) => (profile?.selectedSponsorIds || []).includes(s.id)) || studio.sponsors[0] || null;
		await handleUpdateOverlay({
			sponsorAdVisible: true,
			sponsorAdId: sponsorOverride?.id || current.sponsorAdId || selectedSponsor?.id || "",
			sponsorAdName: sponsorOverride ? sponsorOverride.name : (current.sponsorAdName || "").trim() || selectedSponsor?.name || "Official Broadcast Partner",
			sponsorAdTagline: sponsorOverride ? sponsorOverride.tagline || sponsorOverride.sponsorshipType || "" : (current.sponsorAdTagline || "").trim() || selectedSponsor?.tagline || selectedSponsor?.sponsorshipType || "Live Match Sponsor",
			sponsorAdLogoUrl: sponsorOverride ? sponsorOverride.logoUrl || "" : (current.sponsorAdLogoUrl || "").trim() || selectedSponsor?.logoUrl || "",
			sponsorAdCta: (current.sponsorAdCta || "").trim() || "SPONSORED",
			sponsorAdPosition: current.sponsorAdPosition || "top-right"
		});
	}
	async function handleToggleSponsor(sponsorId) {
		if (!matchId || !profile) return;
		const current = profile.selectedSponsorIds || [];
		const next = current.includes(sponsorId) ? current.filter((id) => id !== sponsorId) : [...current, sponsorId];
		try {
			setSavingSponsors(true);
			await obsStudioService.updateProfile(matchId, { selectedSponsorIds: next });
			notifySuccess("Broadcast sponsor selection updated.");
			await refetch();
		} catch (err) {
			setActionError(extractApiError(err, "Failed to update sponsors."));
		} finally {
			setSavingSponsors(false);
		}
	}
	(0, import_react.useEffect)(() => {
		if (matchId && (studio?.match?.id === matchId || matches.some((m) => m.id === matchId))) setStickyMatchId(matchId);
		window.dispatchEvent(new CustomEvent(CONTROL_ROOM_STATUS_EVENT, { detail: {
			matchId: studio?.match?.id || (matches.some((m) => m.id === matchId) ? matchId : void 0),
			bridgeOnline: Boolean(studio?.profile?.agentOnline),
			connectionMode: studio?.profile?.connectionMode,
			obsConnected: studio?.profile?.connectionStatus === "CONNECTED",
			obsVersion: studio?.profile?.obsVersion || "",
			mediamtxRunning: Boolean(studio?.profile?.mediamtxState?.running),
			bridgeVersion: studio?.profile?.bridgeVersion || "",
			cameraCount: studio?.cameras?.length || 0,
			activeAdsCount: studio?.graphicsState?.activeSlots?.length || 0
		} }));
	}, [
		matchId,
		matches,
		studio?.match?.id,
		studio?.profile?.agentOnline,
		studio?.profile?.connectionMode,
		studio?.profile?.connectionStatus,
		studio?.profile?.obsVersion,
		studio?.profile?.mediamtxState?.running,
		studio?.profile?.bridgeVersion,
		studio?.cameras?.length,
		studio?.graphicsState?.activeSlots?.length
	]);
	const currentOverlay = normalizeOverlayConfig(studio?.match?.overlayConfig);
	const canQuickScore = Boolean(adminUser && (adminUser.role === "SUPER_ADMIN" || adminUser.role === "ADMIN" || adminUser.role === "TOURNAMENT_ORGANIZER" || adminUser.role === "SCORER" || adminUser.permissions?.manageScores));
	const streamTargetReady = Boolean(studio?.match && (studio.match.activeStreamingProvider === "mediamtx" ? Boolean(studio.match.mediamtxStreamPath) : Boolean(studio.match.youtubeVideoId)));
	const streamTargetLabel = !studio?.match ? "Unconfigured" : studio.match.activeStreamingProvider === "mediamtx" ? studio.match.mediamtxStreamPath ? "MediaMTX Direct" : "MediaMTX (Pending)" : studio.match.youtubeVideoId ? `YouTube (${studio.match.youtubeVideoId})` : "YouTube (Missing ID)";
	(0, import_react.useEffect)(() => {
		try {
			window.localStorage.setItem("maidanlive_studio_hotkeys", hotkeysEnabled ? "true" : "false");
		} catch {}
	}, [hotkeysEnabled]);
	(0, import_react.useEffect)(() => {
		if (activeTab !== "control_room" || !hotkeysEnabled) return;
		if (quickSwitchModalOpen || addSceneModalOpen || cameraModalOpen || larixModalOpen || mapSourcesModalOpen || overrideModalOpen || endConfirmOpen || guideOpen || diagOpen || Boolean(setupModalMode) || Boolean(wizardCamera)) return;
		const handleStudioKeyDown = (e) => {
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			const target = e.target;
			if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
			const key = e.key;
			if (key >= "1" && key <= "6") {
				const idx = Number(key) - 1;
				const obsScenesList = profile?.obsScenes || [];
				if (obsConnected && obsScenesList[idx]) {
					e.preventDefault();
					handleSwitchSceneName(obsScenesList[idx]);
				} else if (scenes[idx]) {
					const sc = scenes[idx];
					e.preventDefault();
					handleApplyLayout({
						layoutType: sc.layoutType,
						cameraIds: sc.cameraIds,
						mainCameraId: sc.mainCameraId || void 0,
						pipPosition: sc.pipPosition || void 0,
						pipSize: sc.pipSize || void 0,
						sceneName: sc.obsSceneName,
						includeScoreboardOverlay: sc.includeScoreboardOverlay
					});
				}
				return;
			}
			if (e.code === "Space") {
				e.preventDefault();
				handleTriggerObsSceneTransition();
				return;
			}
			if (key.toLowerCase() === "m" && audioMeter?.primaryInputName) {
				e.preventDefault();
				handleTogglePrimaryAudioMute(audioMeter.primaryInputName, !audioMeter.muted);
				return;
			}
			if (key.toLowerCase() === "s" && studio?.match) {
				e.preventDefault();
				handleUpdateOverlay({ visible: !currentOverlay.visible });
				return;
			}
			if (key.toLowerCase() === "l" && canQuickScore) {
				e.preventDefault();
				setQuickScorerOpen((prev) => !prev);
				return;
			}
			if (key === "?") {
				e.preventDefault();
				setShortcutsHelpOpen((prev) => !prev);
			}
		};
		window.addEventListener("keydown", handleStudioKeyDown);
		return () => window.removeEventListener("keydown", handleStudioKeyDown);
	});
	const liveReadyStatus = obsConnected ? profile?.obsStreamActive ? {
		label: "ON AIR",
		dot: "bg-red-500 animate-pulse",
		pill: "bg-red-500/15 text-red-300 border-red-500/40"
	} : {
		label: "Live Ready",
		dot: "bg-emerald-400",
		pill: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
	} : profile?.agentOnline ? {
		label: "Bridge Online · OBS Disconnected",
		dot: "bg-amber-400",
		pill: "bg-amber-500/15 text-amber-300 border-amber-500/40"
	} : profile?.connectionStatus === "RECONNECTING" || profile?.connectionStatus === "CONNECTION_LOST" ? {
		label: "OBS Reconnecting",
		dot: "bg-amber-400 animate-pulse",
		pill: "bg-amber-500/15 text-amber-300 border-amber-500/40"
	} : {
		label: "OBS Disconnected",
		dot: "bg-slate-500",
		pill: "bg-slate-800/90 text-slate-300 border-slate-700"
	};
	const hasExactMatchInList = Boolean(matchId && matches.some((m) => m.id === matchId));
	const recoveringStaleMatch = Boolean(studioNotFound && (loadingMatches || !hasExactMatchInList || matches.length === 0));
	const visibleBannerError = actionError || liveErrorToast || (recoveringStaleMatch ? null : error);
	const selectedMatchObj = matches.find((m) => m.id === matchId);
	const currentMatchLabel = studio?.match?.matchTitle || (studio?.match?.teamAName || studio?.match?.teamBName ? [studio?.match?.teamAName, studio?.match?.teamBName].filter(Boolean).join(" vs ") : "") || selectedMatchObj?.matchTitle || (selectedMatchObj?.teamAName || selectedMatchObj?.teamBName ? [selectedMatchObj?.teamAName, selectedMatchObj?.teamBName].filter(Boolean).join(" vs ") : "Select Match");
	const activeObsBridge = (0, import_react.useMemo)(() => bridges.find((b) => b.status === "ACTIVE" && b.connectionStatus === "ONLINE") || bridges.find((b) => b.status === "ACTIVE" && Boolean(b.activeMatchId)) || null, [bridges]);
	const obsBridgeOnDifferentMatch = Boolean(matchId && activeObsBridge?.activeMatchId && activeObsBridge.activeMatchId !== matchId);
	const obsBridgeSyncedToCurrent = Boolean(matchId && activeObsBridge?.activeMatchId && activeObsBridge.activeMatchId === matchId);
	function handleHeaderGoLiveClick() {
		if (!matchId || !profile) return;
		if (!obsConnected) {
			setActiveTab("settings");
			setActionError("Connect OBS Studio or Windows Bridge before going live.");
			return;
		}
		if (profile.obsStreamActive) {
			if (canControlStream) handleObsOutputAction("stop_stream");
			return;
		}
		if (canControlStream) handleObsOutputAction("start_stream");
		else if (!isBroadcasterRole && studio?.match && !studio.match.broadcastPublished) handleActivateBroadcast();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-admin-theme": "dark",
		className: "rounded-xl border border-slate-800 bg-[#070A10] text-slate-100 overflow-hidden shadow-2xl",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "bg-[#0B101B] border-b border-slate-800/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "w-6 h-6 rounded-md bg-gradient-to-br from-orange-500 via-rose-500 to-purple-600 flex items-center justify-center text-white font-black text-[11px] shrink-0 shadow",
									children: "M"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-sm sm:text-base font-bold text-white tracking-tight truncate",
									children: "MaidanLive"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider shrink-0",
									children: "Live"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline text-slate-600",
									children: "|"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline font-display text-sm font-semibold text-slate-200 truncate",
									children: activeTab === "control_room" ? "Control Room" : activeTab === "scoreboard" ? "Match & Scoreboard" : activeTab === "ads" ? "Sponsor & Timeout Ads" : activeTab === "cameras" ? "Cameras & Layouts" : activeTab === "graphics" ? "Graphics & Stream" : "Studio Settings"
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden md:flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${liveReadyStatus.pill}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${liveReadyStatus.dot}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: liveReadyStatus.label })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setDiagOpen(true),
							title: "Inspect real-time WebSocket & scoring latency diagnostics",
							className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-mono transition-colors cursor-pointer ${socketConnected ? "bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-300" : "bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-300"}`,
							children: [socketConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: socketConnected ? "Sync" : "Reconnecting" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: hasExactMatchInList ? matchId || "" : "",
										disabled: loadingMatches,
										onChange: (e) => {
											const nextId = e.target.value;
											if (nextId) {
												const prevId = matchId;
												prevStudioMatchIdRef.current = prevId;
												setStickyMatchId(nextId);
												clearStudioError();
												setActionError(null);
												navigate(`${studioBaseRoute}/${nextId}${location.search}`);
												if (autoSwitchObsOnSelect && nextId !== prevId) handleOneClickSwitchObsBroadcast(nextId, prevId);
											}
										},
										"aria-label": "Select broadcast match",
										title: `Match: ${currentMatchLabel}`,
										className: "h-9 px-3 rounded-lg bg-[#121826] border border-slate-700/90 text-xs font-semibold text-slate-100 max-w-[230px] focus:outline-none focus:border-purple-500",
										children: [matches.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "No matches available"
										}) : !hasExactMatchInList && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Selecting active match..."
										}), matches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: m.id,
											children: [
												"Match:",
												" ",
												m.matchTitle || `${m.teamAName || "Team A"} vs ${m.teamBName || "Team B"}`
											]
										}, m.id))]
									}),
									matchId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: switchingObsBroadcast || loadingMatches,
										onClick: () => void handleOneClickSwitchObsBroadcast(matchId),
										title: obsBridgeOnDifferentMatch ? "OBS is still showing another match — click once to switch OBS broadcast & scoreboard to this match" : "1-click switch OBS active broadcast & scoreboard Browser Source to this match",
										className: `h-9 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 ${obsBridgeOnDifferentMatch ? "bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400 shadow-lg shadow-indigo-500/25" : obsBridgeSyncedToCurrent ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border-emerald-500/45" : "bg-[#121826] hover:bg-indigo-600 text-indigo-200 hover:text-white border-indigo-500/45 hover:border-indigo-400"}`,
										children: [switchingObsBroadcast ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: switchingObsBroadcast ? "Switching..." : obsBridgeSyncedToCurrent ? "Sync OBS" : "Switch OBS" })]
									}),
									matchId && studio?.match && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: openQuickSwitchDetailsModal,
										title: "Change match details, scoreboard style, OBS source/scene & auto-switch settings",
										"aria-label": "Edit match and OBS switch details",
										className: "h-9 px-2.5 rounded-lg bg-[#121826] border border-slate-700/90 hover:border-indigo-400 text-slate-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 text-indigo-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "hidden xl:inline",
											children: "Details"
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: executingObsAction !== null || activatingBroadcast,
								onClick: handleHeaderGoLiveClick,
								className: `h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow transition-all disabled:opacity-45 whitespace-nowrap ${obsConnected && profile?.obsStreamActive ? "bg-red-700 hover:bg-red-600 text-white ring-2 ring-red-400/50" : "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: executingObsAction === "start_stream" ? "Starting..." : executingObsAction === "stop_stream" ? "Stopping..." : obsConnected && profile?.obsStreamActive ? `Stop Live${profile.obsStreamTimecode ? ` (${profile.obsStreamTimecode})` : ""}` : "Go Live" })]
							}),
							studio?.match && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: savingOverlay,
									onClick: () => void handleOneClickSponsorAdToggle(),
									title: "Toggle Live Sponsor Advertisement on OBS & Player",
									className: `h-9 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-45 ${currentOverlay.sponsorAdVisible ? "bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20" : "bg-[#121826] border-amber-500/40 text-amber-300 hover:bg-slate-800"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: currentOverlay.sponsorAdVisible ? "Sponsor Ad ON" : "Sponsor Ad" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: savingOverlay,
									onClick: () => void handleUpdateOverlay({
										fullScoreboardVisible: !currentOverlay.fullScoreboardVisible,
										...currentOverlay.fullScoreboardVisible ? {} : { timeoutFullscreenSponsorAdActive: false }
									}),
									title: "Show Full JioHotstar-Style Match Scoreboard on OBS & Player",
									className: `h-9 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-45 ${currentOverlay.fullScoreboardVisible ? "bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-400 shadow-lg shadow-sky-500/25" : "bg-[#121826] border-sky-500/40 text-sky-300 hover:bg-slate-800"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: currentOverlay.fullScoreboardVisible ? "Full Scoreboard ON" : "Full Scoreboard" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: savingOverlay,
									onClick: () => void handleUpdateOverlay({
										timeoutFullscreenSponsorAdActive: !currentOverlay.timeoutFullscreenSponsorAdActive,
										...currentOverlay.timeoutFullscreenSponsorAdActive ? {} : { fullScoreboardVisible: false }
									}),
									title: "Show Big Fullscreen Timeout Sponsor Ad on OBS & Player",
									className: `h-9 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-45 ${currentOverlay.timeoutFullscreenSponsorAdActive ? "bg-orange-500 hover:bg-orange-400 text-slate-950 border-orange-400 shadow-lg shadow-orange-500/25" : "bg-[#121826] border-orange-500/40 text-orange-300 hover:bg-slate-800"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: currentOverlay.timeoutFullscreenSponsorAdActive ? "Timeout Ad ON" : "Timeout Ad" })]
								})
							] }),
							profile && studio?.permissions?.canOverride && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									if (profile.adminOverrideLocked) handleConfirmOverride(false);
									else setOverrideModalOpen(true);
								},
								disabled: togglingOverride,
								title: profile.adminOverrideLocked ? "Release Admin Override Lock" : "Engage Admin Override Lock",
								className: `h-9 px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${profile.adminOverrideLocked ? "bg-red-600 border-red-500 text-white" : "bg-[#121826] border-slate-700/90 text-slate-200 hover:border-purple-500"}`,
								children: [profile.adminOverrideLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden xl:inline",
									children: profile.adminOverrideLocked ? "Locked" : "Override"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setGuideOpen(true),
								title: "Control Room Guide",
								"aria-label": "Control Room Guide",
								className: "h-9 w-9 inline-flex items-center justify-center rounded-lg bg-[#121826] border border-slate-700/90 text-slate-300 hover:text-white hover:border-purple-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "w-4 h-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActiveTab("settings"),
								title: "Control Room & OBS Settings",
								"aria-label": "Control Room Settings",
								className: `h-9 w-9 inline-flex items-center justify-center rounded-lg border transition-colors ${activeTab === "settings" ? "bg-purple-600 border-purple-500 text-white" : "bg-[#121826] border-slate-700/90 text-slate-300 hover:text-white hover:border-purple-500"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "w-4 h-4" })
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "min-h-[760px]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-2 space-y-2.5 bg-[#070A10]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: "error",
							message: visibleBannerError,
							onDismiss: () => {
								setActionError(null);
								clearStudioError();
								clearLiveErrorToast();
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: "success",
							message: actionSuccess,
							onDismiss: () => setActionSuccess(null)
						}),
						profile?.adminOverrideLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-red-950/75 border border-red-500/45 flex flex-wrap items-center justify-between gap-3 text-xs text-red-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-4 h-4 text-red-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "ADMIN OVERRIDE LOCK ACTIVE" }),
									" — Locked by",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: profile.adminOverrideByName || "Admin" }),
									profile.adminOverrideReason ? ` (${profile.adminOverrideReason})` : "",
									". Non-admin operators cannot switch OBS scenes."
								] })]
							}), studio?.permissions?.canOverride && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleConfirmOverride(false),
								className: "px-3 py-1 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-500",
								children: "Unlock Now"
							})]
						}),
						profile?.connectionStatus !== "CONNECTED" && profile?.lastError && activeTab !== "control_room" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-amber-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: profile.manualDisconnect ? "OBS Studio disconnected by Admin:" : profile.connectionStatus === "RECONNECTING" || profile.connectionStatus === "CONNECTION_LOST" ? "OBS Studio auto-reconnecting (stays linked until Admin disconnects):" : "OBS Studio disconnected:" }),
									" ",
									profile.lastError
								] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActiveTab("settings"),
								className: "px-3 py-1 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-500",
								children: "Configure OBS Connection"
							})]
						}),
						!loading && !loadingMatches && matches.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-6 h-6" }),
							title: "No match broadcasts found",
							description: "Initialize a match first (no YouTube link required yet), prepare OBS cameras & overlays, then connect YouTube and activate.",
							action: !isBroadcasterRole ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: openNewMatchSetupModal,
								className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Match Setup" })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/admin/live-streams",
								className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Go to Broadcasts" })]
							})
						}) : loading || loadingMatches || recoveringStaleMatch ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 5 }) : !studio || !profile ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-6 h-6" }),
							title: error && !/not found/i.test(error) ? "Control Room connection issue" : "Select a match to open Control Room",
							description: error && !/not found/i.test(error) ? error : "The previously selected match is no longer active. Pick an active match or retry loading.",
							action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-center gap-2",
								children: [matches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										const fallbackId = resolveStickyOrPreferredMatch(void 0, matches);
										if (fallbackId) {
											clearStudioError();
											setActionError(null);
											setStickyMatchId(fallbackId);
											navigate(`${studioBaseRoute}/${fallbackId}${location.search}`, { replace: true });
										}
									},
									className: "min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-500",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Active Match" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										clearStudioError();
										setActionError(null);
										refetch();
									},
									className: "min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-200 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Retry" })]
								})]
							})
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							activeTab === "control_room" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ControlRoomReadinessStrip, {
										obsConnected,
										bridgeOnline: Boolean(profile?.agentOnline),
										onlineCameraCount,
										totalCameraCount: enabledCameras.length,
										audioMeter,
										streamTargetReady,
										streamTargetLabel,
										hotkeysEnabled,
										onToggleHotkeys: () => setHotkeysEnabled((prev) => !prev),
										shortcutsHelpOpen,
										onToggleShortcutsHelp: () => setShortcutsHelpOpen((prev) => !prev),
										quickScorerOpen,
										onToggleQuickScorer: () => setQuickScorerOpen((prev) => !prev),
										canQuickScore: canQuickScore && Boolean(studio?.match),
										onJumpToSettings: () => setActiveTab("settings"),
										onJumpToCameras: () => setActiveTab("cameras"),
										onJumpToWorkflow: () => setActiveTab("scoreboard")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 xl:grid-cols-12 gap-3 items-start",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "xl:col-span-9 space-y-3 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ControlRoomMonitors, {
												cameras,
												profile,
												obsConnected,
												matchStream: studio.match,
												liveScore: liveMatchScore,
												overlayConfig: currentOverlay,
												previewSnapshots,
												programSnapshotError,
												capturingProgramPreview,
												programMonitorMode,
												onChangeProgramMonitorMode: setProgramMonitorMode,
												onRefreshProgramPreview: () => handleCaptureActiveScenePreview(),
												onOpenSettings: () => setActiveTab("settings"),
												stagedCameraIds,
												stagedMainCameraId,
												stagedLayoutType,
												stagedPipPosition,
												stagedPipSize,
												autoFitEnabled,
												obsTransforms,
												detectedContentMap,
												onFrameContentDetected: handleFrameContentDetected
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ControlRoomCameraGrid, {
												cameras,
												profile,
												obsConnected,
												canManageCameras,
												previewSnapshots,
												previewErrors,
												switchingKey,
												mutingCamId,
												reconnectingCamId,
												refreshingAllPreviews,
												selectedCameraIds: stagedCameraIds,
												mainCameraId: stagedMainCameraId,
												stagedLayoutType,
												autoFitEnabled,
												onToggleAutoFit: setAutoFitEnabled,
												onSelectMultiViewLayout: handleSelectLayoutAndAutoPopulate,
												onToggleSelectCamera: handleToggleSelectCamera,
												onCutCameraLive: handleSwitchCamera,
												onToggleAudio: handleToggleCameraAudio,
												onReconnectCamera: handleReconnectCamera,
												onRefreshAllPreviews: handleRefreshAllPreviews,
												onOpenQrWizard: (cam) => {
													setWizardCamera(cam);
													setWizardConnectUrl(null);
												},
												onOpenLarixWizard: (cam) => {
													setLarixTargetCamera(cam);
													setLarixModalOpen(true);
													loadMediaMTXConfig();
												},
												onOpenMapSourcesModal: () => setMapSourcesModalOpen(true),
												onOpenCamerasTab: () => setActiveTab("cameras"),
												obsTransforms,
												detectedContentMap,
												onFrameContentDetected: handleFrameContentDetected
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "xl:col-span-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ControlRoomRightPanel, {
												cameras,
												profile,
												matchStream: studio.match,
												obsConnected,
												canManageCameras,
												stagedLayoutType,
												stagedCameraIds,
												stagedMainCameraId,
												applyingLayout,
												transitioningMode,
												refreshingCams,
												disconnectingAll,
												onSelectLayoutType: handleSelectLayoutAndAutoPopulate,
												onSlotClick: handleSlotClick,
												onApplyToLive: () => void handleApplyStagedComposition(),
												onCutInstant: () => void handleCutOrFade("cut"),
												onFadeTransition: () => void handleCutOrFade("fade"),
												onRefreshCams: () => void handleRefreshAllCams(),
												onDisconnectAll: () => setDisconnectAllConfirmOpen(true),
												audioMeter,
												selectingAudioInput,
												togglingAudioMute,
												onSelectPrimaryAudioInput: (name) => void handleSelectPrimaryAudioInput(name),
												onTogglePrimaryAudioMute: (name, next) => void handleTogglePrimaryAudioMute(name, next)
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ControlRoomSceneBar, {
										profile,
										scenes,
										obsConnected,
										switchingKey,
										applyingLayout,
										triggeringTransition: triggeringObsTransition,
										onSwitchObsScene: (sceneName) => void handleSwitchSceneName(sceneName),
										onTriggerSceneTransition: () => void handleTriggerObsSceneTransition(),
										onApplySavedScene: (sc) => void handleApplyLayout({
											layoutType: sc.layoutType,
											cameraIds: sc.cameraIds,
											mainCameraId: sc.mainCameraId || void 0,
											pipPosition: sc.pipPosition || void 0,
											pipSize: sc.pipSize || void 0,
											sceneName: sc.obsSceneName,
											includeScoreboardOverlay: sc.includeScoreboardOverlay
										}),
										onAddSceneClick: () => {
											setNewSceneNameDraft(stagedSceneName || `Scene ${scenes.length + 1}`);
											setAddSceneModalOpen(true);
										}
									})
								]
							}),
							activeTab === "scoreboard" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-4 text-slate-900",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ControlRoomWorkflowPanel, {
										match: studio.match,
										profile,
										cameras,
										score: liveMatchScore,
										scoreboardOverlayUrl: studio.scoreboardOverlayUrl,
										isBroadcasterRole,
										ytInputDraft,
										ytProviderDraft,
										onChangeYtInputDraft: setYtInputDraft,
										onChangeYtProviderDraft: setYtProviderDraft,
										savingYtOutput,
										verifyingYtOutput,
										ytVerification,
										onSaveYouTubeOutput: handleSaveYouTubeOutput,
										togglingScoreboardOnYoutube,
										onToggleScoreboardOnYoutube: handleToggleScoreboardOnYoutube,
										activatingBroadcast,
										endingBroadcast,
										onActivateBroadcast: handleActivateBroadcast,
										onRequestEndBroadcast: () => setEndConfirmOpen(true),
										onOpenNextMatchSetup: openNewMatchSetupModal,
										onEditMatchSetup: openEditMatchSetupModal,
										onOpenConnection: () => setActiveTab("settings"),
										onOpenMapSources: () => setMapSourcesModalOpen(true),
										onOpenCamerasTab: () => setActiveTab("cameras"),
										onOpenOverlayTab: () => {
											if (!isBroadcasterPortal && matchId) navigate(`/broadcast/overlay/${matchId}`);
											else setActiveTab("scoreboard");
										},
										onOpenGuide: () => setGuideOpen(true)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white border border-slate-200 rounded-xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5 font-mono font-bold text-slate-900",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													"Controller:",
													" ",
													profile.activeControllerName ? `${profile.activeControllerName} (${profile.activeControllerRole || "Operator"})` : "Unclaimed"
												] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-slate-500",
												children: [
													"Session:",
													" ",
													profile.broadcastSessionId || "No active session"
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: !profile.broadcastSessionId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: managingSession !== null,
												onClick: () => handleManageSession("start"),
												className: "min-h-[32px] px-3 py-1 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50",
												children: managingSession === "start" ? "Starting..." : "Start Broadcast Session"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: managingSession !== null,
												onClick: () => handleManageSession("takeover"),
												className: "min-h-[32px] px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 disabled:opacity-50",
												children: managingSession === "takeover" ? "Claiming..." : "Take Active Control"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: managingSession !== null,
												onClick: () => handleManageSession("end"),
												className: "min-h-[32px] px-3 py-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50",
												children: managingSession === "end" ? "Ending..." : "End Session"
											})] })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 lg:grid-cols-4 gap-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-white border border-slate-200 rounded-xl p-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
														children: "Active OBS Scene"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono text-base sm:text-lg font-bold text-slate-900 truncate mt-1",
														children: obsConnected ? profile.activeObsScene || "Connected (Idle)" : "OBS Not Connected"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500 mt-0.5 truncate",
														children: [
															"Layout:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono",
																children: profile.activeLayoutType
															})
														]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-white border border-slate-200 rounded-xl p-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
														children: "Configured Cameras"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1",
														children: [
															onlineCameraCount,
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-sm font-normal text-slate-500",
																children: [
																	"online / ",
																	cameras.length,
																	" total"
																]
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500 mt-0.5",
														children: [
															Math.min(8, enabledCameras.length),
															" ",
															"active in Control Room (max ",
															8,
															")"
														]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-white border border-slate-200 rounded-xl p-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
														children: "OBS Performance"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono tabular-nums text-lg font-bold text-slate-900 mt-1",
														children: obsConnected && profile.obsStats ? `${Math.round(profile.obsStats.activeFps)} FPS · ${profile.obsStats.cpuUsage.toFixed(1)}% CPU` : "Unavailable"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums",
														children: obsConnected && profile.obsStats ? `Dropped: ${profile.obsStats.outputSkippedFrames} frames` : "Connect OBS to read live telemetry"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "bg-white border border-slate-200 rounded-xl p-4 space-y-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
															children: "OBS Stream & Recording"
														}), obsConnected && profile.obsRecordActive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-mono font-bold",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "w-2.5 h-2.5 fill-current" }), "REC"]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: `font-mono text-sm sm:text-base font-bold ${obsConnected && profile.obsStreamActive ? "text-red-500" : "text-slate-700"}`,
														children: obsConnected ? profile.obsStreamActive ? `OBS LIVE ${profile.obsStreamTimecode || ""}` : "OBS Output Idle" : studio.match.status
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-1.5",
														children: [canControlStream && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: !obsConnected || executingObsAction !== null,
															onClick: () => handleObsOutputAction(profile.obsStreamActive ? "stop_stream" : "start_stream"),
															className: `min-h-[28px] inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded border disabled:opacity-40 ${profile.obsStreamActive ? "bg-red-600 text-white border-red-600" : "bg-slate-900 text-white border-slate-700 hover:bg-slate-800"}`,
															children: [profile.obsStreamActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: profile.obsStreamActive ? "Stop Stream" : "Start Stream" })]
														}), canControlRecord && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: !obsConnected || executingObsAction !== null,
															onClick: () => handleObsOutputAction(profile.obsRecordActive ? "stop_record" : "start_record"),
															className: `min-h-[28px] inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded border disabled:opacity-40 ${profile.obsRecordActive ? "bg-amber-600 text-white border-amber-600" : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: profile.obsRecordActive ? "Stop Rec" : "Record" })]
														})]
													})
												]
											})
										]
									})
								]
							}),
							activeTab === "scoreboard" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-800 bg-[#0B101B] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] font-bold uppercase tracking-wider text-purple-300",
												children: [
													studio.match.tournamentName || "Tournament Match",
													" ·",
													" ",
													studio.match.gameName || "Sport"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-lg font-bold text-white truncate",
												children: currentMatchLabel
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-mono text-slate-400",
												children: [
													"Status:",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-emerald-400 font-bold",
														children: studio.match.status
													}),
													" ",
													"·",
													" ",
													liveMatchScore ? `${studio.match.teamAName || "Team A"} ${liveMatchScore.teamAScore} vs ${studio.match.teamBName || "Team B"} ${liveMatchScore.teamBScore}` : "Waiting for scoreboard feed"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [!isBroadcasterRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/admin/scoreboard/${matchId}`,
												className: "h-9 px-3.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Live Scorer" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: openEditMatchSetupModal,
												className: "h-9 px-3.5 rounded-lg bg-[#121826] border border-slate-700 text-slate-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit Match" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: openNewMatchSetupModal,
												className: "h-9 px-3.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Match Setup" })]
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/broadcast/overlay/${matchId}`,
											className: "h-9 px-3.5 rounded-lg bg-[#121826] border border-slate-700 text-slate-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5 text-purple-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Overlay Studio" })]
										})]
									})]
								})
							}),
							activeTab === "cameras" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-5 text-slate-900",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-800 bg-[#0B101B] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"Live Program Monitor, Preview Staging & Multi-Cam Layouts (Single, Split, PiP, Grid) are operated in",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Control Room" }),
											"."
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setActiveTab("control_room"),
											className: "h-8 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold whitespace-nowrap",
											children: "Open Control Room →"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraPreviewGrid, {
										cameras,
										profile,
										obsConnected,
										canManageCameras,
										previewSnapshots,
										previewErrors,
										capturingPreviewFor,
										refreshingAllPreviews,
										switchingKey,
										mutingCamId,
										reconnectingCamId,
										scaffoldingCount,
										selectedCameraIds: stagedCameraIds,
										mainCameraId: stagedMainCameraId,
										quickSwitchMode,
										onToggleQuickSwitchMode: setQuickSwitchMode,
										onToggleSelectCamera: handleToggleSelectCamera,
										onCutCameraLive: handleSwitchCamera,
										onCapturePreview: (cam) => handleCaptureSourcePreview(cam),
										onRefreshAllPreviews: handleRefreshAllPreviews,
										onCaptureActiveScenePreview: handleCaptureActiveScenePreview,
										onToggleAudio: handleToggleCameraAudio,
										onReconnectCamera: handleReconnectCamera,
										onOpenQrWizard: (cam) => {
											setWizardCamera(cam);
											setWizardConnectUrl(null);
										},
										onOpenLarixWizard: (cam) => {
											setLarixTargetCamera(cam);
											setLarixModalOpen(true);
											loadMediaMTXConfig();
										},
										onAddLarixCamera: () => {
											setLarixTargetCamera(null);
											setLarixModalOpen(true);
											loadMediaMTXConfig();
										},
										onAssignCameraToObs: handleAssignCameraToObs,
										assigningObsCamId,
										onOpenMapSourcesModal: () => setMapSourcesModalOpen(true),
										onScaffoldCameras: handleScaffoldCameras,
										onSyncObsState: handleSyncObsState,
										onOpenCamerasTab: () => setActiveTab("cameras"),
										obsTransforms,
										detectedContentMap,
										onFrameContentDetected: handleFrameContentDetected,
										updatingTransformCamId,
										onUpdateCameraFraming: handleUpdateCameraFraming
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white overflow-hidden",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setShowAdvancedObsControls((v) => !v),
											className: "w-full px-4 sm:px-5 py-3.5 bg-slate-50 hover:bg-slate-100/80 flex flex-wrap items-center justify-between gap-2 text-left transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-display text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide",
														children: "Advanced OBS Controls, Native Scenes & Saved Presets"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500 truncate",
														children: [
															profile.obsScenes.length,
															" OBS scenes ·",
															" ",
															sceneItems.length,
															" active sources · ",
															scenes.length,
															" ",
															"saved presets"
														]
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 shrink-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAdvancedObsControls ? "Hide Panel" : "Expand Panel" }), showAdvancedObsControls ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4" })]
											})]
										}), showAdvancedObsControls && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "p-4 sm:p-5 border-t border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 lg:grid-cols-2 gap-5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
													className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center justify-between gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
																className: "font-display text-sm font-bold text-slate-900 uppercase tracking-wide",
																children: [
																	"Live OBS Studio Scenes (",
																	profile.obsScenes.length,
																	")"
																]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[11px] text-slate-500",
																children: "Dynamically discovered from your local OBS — click any scene to switch live without restarting YouTube."
															})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex flex-wrap items-center gap-1.5",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		disabled: !obsConnected || triggeringObsTransition,
																		onClick: () => void handleTriggerObsSceneTransition(),
																		title: "Trigger OBS WebSocket v5 Studio Mode Scene Transition",
																		className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-[11px] font-bold disabled:opacity-40 whitespace-nowrap shrink-0",
																		children: [triggeringObsTransition ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: triggeringObsTransition ? "Transitioning..." : "Trigger Scene Transition" })]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		disabled: !obsConnected || togglingStudioMode,
																		onClick: () => void handleSetStudioMode(!profile.studioModeEnabled),
																		className: `min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold disabled:opacity-40 whitespace-nowrap shrink-0 ${profile.studioModeEnabled ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"}`,
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: togglingStudioMode ? "Updating..." : profile.studioModeEnabled ? "Studio Mode: ON" : "Enable Studio Mode" })
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: handleSyncObsState,
																		disabled: !profile.agentOnline && profile.connectionMode === "local_agent" ? true : refreshingScenes,
																		className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap shrink-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3 h-3 ${refreshingScenes ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: refreshingScenes ? "Refreshing..." : "Refresh Scenes" })]
																	}),
																	profile.obsScenes.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => {
																			if (editingSceneLabels) handleSaveSceneLabels();
																			else setEditingSceneLabels(true);
																		},
																		disabled: savingSceneLabels,
																		className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingSceneLabels ? "Saving..." : editingSceneLabels ? "Save Labels" : "Rename Labels" })]
																	})
																]
															})]
														}),
														profile.obsScenes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs text-slate-500",
															children: obsConnected ? "No scenes reported by OBS Studio yet. Add scenes in OBS and click Refresh Scenes." : !profile.manualDisconnect && (profile.connectionStatus === "RECONNECTING" || profile.connectionStatus === "CONNECTION_LOST") ? "OBS AUTO-RECONNECTING — Bridge and OBS stay linked until an Admin explicitly disconnects." : "OBS DISCONNECTED — Start OBS Studio on Windows and connect your Local OBS Bridge to load scenes dynamically."
														}) : editingSceneLabels ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "space-y-2 max-h-64 overflow-y-auto pr-1",
															children: [profile.obsScenes.map((sceneName) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "text-[11px] font-mono text-slate-500 w-36 truncate",
																	title: sceneName,
																	children: sceneName
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "text",
																	value: sceneLabelDrafts[sceneName] ?? "",
																	onChange: (e) => setSceneLabelDrafts((prev) => ({
																		...prev,
																		[sceneName]: e.target.value
																	})),
																	placeholder: `Label for ${sceneName}`,
																	className: "flex-1 min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-lg"
																})]
															}, sceneName)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "flex justify-end gap-2 pt-1",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => setEditingSceneLabels(false),
																	className: "min-h-[30px] px-3 text-xs font-semibold border border-slate-200 rounded-lg",
																	children: "Cancel"
																})
															})]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "flex flex-wrap gap-2",
															children: profile.obsScenes.map((sceneName) => {
																const active = obsConnected && profile.activeObsScene === sceneName;
																const isSwitchingThis = switchingKey === `scene:${sceneName}` || switchingSceneRequest?.targetScene === sceneName;
																const isAnySwitching = switchingKey !== null || Boolean(switchingSceneRequest);
																const friendly = profile.sceneLabels?.[sceneName]?.trim();
																return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	disabled: !obsConnected || isAnySwitching,
																	onClick: () => handleSwitchSceneName(sceneName),
																	title: friendly ? `OBS Scene: ${sceneName}` : sceneName,
																	className: `min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${active ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : isSwitchingThis ? "bg-orange-50 text-[#EA580C] border-[#EA580C]" : "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"} disabled:opacity-55`,
																	children: [
																		isSwitchingThis && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: friendly || sceneName }),
																		friendly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: `font-mono text-[10px] ${active ? "text-orange-100" : "text-slate-400"}`,
																			children: [
																				"(",
																				sceneName,
																				")"
																			]
																		}),
																		active && !isSwitchingThis && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "ml-1 px-1.5 py-0.5 rounded bg-white/20 text-[9px] font-mono font-bold uppercase tracking-wider",
																			children: "LIVE"
																		})
																	]
																}, sceneName);
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "pt-3 mt-2 border-t border-slate-200 space-y-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "text-[11px] font-bold uppercase tracking-wider text-slate-600",
																	children: [
																		"Active Scene Sources",
																		" ",
																		sceneItemsSceneName ? `(${sceneItemsSceneName})` : ""
																	]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	disabled: !obsConnected || loadingSceneItems,
																	onClick: () => loadSceneItems(profile.activeObsScene || ""),
																	className: "inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3 h-3 ${loadingSceneItems ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Refresh Sources" })]
																})]
															}), !obsConnected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[11px] text-slate-500",
																children: "Connect OBS Studio to inspect and toggle individual sources (cameras, scoreboard, overlays)."
															}) : loadingSceneItems ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[11px] text-slate-500",
																children: "Reading scene sources from OBS..."
															}) : sceneItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[11px] text-slate-500",
																children: "No sources reported in current program scene."
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "space-y-1.5 max-h-48 overflow-y-auto",
																children: sceneItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "min-w-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "font-semibold text-slate-900 truncate",
																			children: item.sourceName
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "text-[10px] font-mono text-slate-500 truncate",
																			children: item.inputKind || item.sourceType || "source"
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		disabled: togglingItemId === item.sceneItemId,
																		onClick: () => handleToggleSceneItem(item),
																		className: `min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border whitespace-nowrap shrink-0 ${item.sceneItemEnabled ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100" : "bg-slate-200 text-slate-600 border-slate-300 hover:bg-slate-300"} disabled:opacity-50`,
																		children: item.sceneItemEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Visible" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hidden" })] })
																	})]
																}, `${item.sceneItemId}-${item.sourceName}`))
															})]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "space-y-5",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
														className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
																className: "font-display text-sm font-bold text-slate-900 uppercase tracking-wide",
																children: [
																	"Saved Layout Presets (",
																	scenes.length,
																	")"
																]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] text-slate-500",
																children: "One-click multi-cam recall"
															})]
														}), scenes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs text-slate-500",
															children: "Use “Save Preset” in the Dynamic Layout Builder above to store reusable split-screen scenes."
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "space-y-2",
															children: scenes.map((sc) => {
																const isActive = obsConnected && profile.activeObsScene === sc.obsSceneName;
																return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "min-w-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "text-xs font-bold text-slate-900 truncate",
																			children: sc.name
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "text-[11px] font-mono text-slate-500 truncate",
																			children: [
																				sc.obsSceneName,
																				" · ",
																				sc.layoutType,
																				" ",
																				"· ",
																				sc.cameraIds.length,
																				" cams"
																			]
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center gap-1.5 shrink-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			disabled: !obsConnected || applyingLayout,
																			onClick: () => handleApplyLayout({
																				layoutType: sc.layoutType,
																				cameraIds: sc.cameraIds,
																				mainCameraId: sc.mainCameraId || void 0,
																				pipPosition: sc.pipPosition || void 0,
																				pipSize: sc.pipSize || void 0,
																				sceneName: sc.obsSceneName,
																				includeScoreboardOverlay: sc.includeScoreboardOverlay
																			}),
																			className: `min-h-[32px] px-3 py-1 rounded text-xs font-semibold ${isActive ? "bg-emerald-600 text-white" : "bg-[#EA580C] text-white hover:bg-orange-600"} disabled:opacity-40`,
																			children: isActive ? "Live" : "Go Live"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			onClick: async () => {
																				try {
																					await obsStudioService.deleteScene(matchId, sc.id);
																					await refetch();
																				} catch (err) {
																					setActionError(extractApiError(err, "Failed to delete preset."));
																				}
																			},
																			title: "Delete preset",
																			className: "min-h-[32px] px-2 text-slate-400 hover:text-red-600",
																			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
																		})]
																	})]
																}, sc.id);
															})
														})]
													})
												})]
											})
										})]
									})
								]
							}),
							activeTab === "graphics" && matchId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-4 text-slate-900",
								children: graphicsStudioView === "library" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SavedAdsLibraryPanel, {
									matchId,
									tournamentId: studio.match.tournamentId,
									graphicsState: studio.graphicsState,
									designs: savedAdDesigns,
									loadingDesigns: loadingAdDesigns,
									bridgeOnline: Boolean(profile.agentOnline),
									scheduleRevision,
									onRefreshDesigns: loadSavedAdDesigns,
									onGraphicsStateChange: handleGraphicsStateChange,
									onOpenStudioNew: handleOpenGraphicsEditorNew,
									onOpenStudioEdit: handleOpenGraphicsEditorEdit,
									onNotifySuccess: notifySuccess,
									onNotifyError: (msg) => setActionError(msg)
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
									fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-[#EA580C] mx-auto" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-slate-700",
											children: "Loading Live Broadcast Graphics Studio..."
										})]
									}),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LazyGraphicsStudioEditor, {
										matchId,
										tournamentId: studio.match.tournamentId,
										initialDesign: editingAdDesign,
										graphicsState: studio.graphicsState,
										designs: savedAdDesigns,
										sponsors: studio.sponsors || [],
										obsConnected,
										bridgeOnline: Boolean(profile.agentOnline),
										socketConnected,
										onBackToLibrary: () => setGraphicsStudioView("library"),
										onRefreshDesigns: loadSavedAdDesigns,
										onGraphicsStateChange: handleGraphicsStateChange,
										onNotifySuccess: notifySuccess,
										onNotifyError: (msg) => setActionError(msg)
									}, editingAdDesign?.id || "new")
								})
							}),
							activeTab === "cameras" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "bg-white text-slate-900 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "font-display text-base font-bold text-slate-900",
										children: [
											"Dynamic Camera Registry (",
											cameras.length,
											" Cameras)"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: "No fixed camera limit — configure 2, 4, 6, 8, or more smartphone (VDO.Ninja), RTMP/MediaMTX, USB capture, or OBS sources."
									})] }), canManageCameras && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setMapSourcesModalOpen(true),
												className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Map OBS Sources" })]
											}),
											[
												2,
												4,
												6
											].map((cnt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: scaffoldingCount !== null,
												onClick: () => handleScaffoldCameras(cnt),
												className: "min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50",
												children: scaffoldingCount === cnt ? `Adding ${cnt}...` : `+ Add ${cnt} Mobile Cams`
											}, cnt)),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setLarixTargetCamera(null);
													setLarixModalOpen(true);
													loadMediaMTXConfig();
												},
												className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Camera → Larix Broadcaster" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setEditingCamera(null);
													setCameraModalOpen(true);
												},
												className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Camera" })]
											})
										]
									})]
								}), cameras.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-6 h-6" }),
									title: "No cameras configured for this match",
									description: "Add smartphone cameras individually or use Quick Add buttons above to provision multiple cameras immediately."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "w-full text-left text-xs border-collapse",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 pr-3",
													children: "Order"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 pr-3",
													children: "Camera / Angle"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 pr-3",
													children: "Transport & Profile"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 pr-3",
													children: "OBS Scene / Source"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 pr-3",
													children: "Real Status"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 pr-3",
													children: "Operator"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2.5 text-right",
													children: "Actions"
												})
											]
										}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-200",
											children: cameras.map((cam, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: !cam.enabled ? "opacity-55" : "",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-3 pr-3 whitespace-nowrap",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "inline-flex items-center gap-1",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono font-bold text-slate-700 w-6",
																	children: ["#", cam.cameraNumber]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: idx === 0,
																	onClick: () => handleMoveCamera(idx, -1),
																	className: "p-1 text-slate-400 hover:text-slate-800 disabled:opacity-25",
																	title: "Move Up",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3.5 h-3.5" })
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: idx === cameras.length - 1,
																	onClick: () => handleMoveCamera(idx, 1),
																	className: "p-1 text-slate-400 hover:text-slate-800 disabled:opacity-25",
																	title: "Move Down",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "w-3.5 h-3.5" })
																})
															]
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-3 pr-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-bold text-slate-900",
																children: cam.label || cam.name
															}), cam.isDefault && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold",
																children: "DEFAULT"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-[11px] font-mono text-slate-500",
															children: [
																cam.name,
																" ·",
																" ",
																cam.position || "Unassigned position"
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-3 pr-3 whitespace-nowrap",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono font-semibold text-slate-800",
															children: cam.sourceType === "mediamtx" ? `LARIX / ${(cam.streamProtocol || "rtmp").toUpperCase()}` : cam.sourceType.toUpperCase()
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] font-mono text-slate-500",
															children: cam.sourceType === "mediamtx" && cam.mediamtxStreamPath ? `Path: ${cam.mediamtxStreamPath}` : `${cam.resolution} · ${cam.fps}fps · ${cam.bitrateKbps}kbps${cam.lowBandwidthMode ? " · 4G Safe" : ""}`
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-3 pr-3 font-mono text-[11px]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-slate-800",
															children: cam.obsSceneName || "—"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-slate-500",
															children: [cam.obsInputName || "—", cam.sourceType === "mediamtx" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${cam.obsSourceAvailable ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`,
																children: cam.obsSourceAvailable ? "OBS READY" : "NEEDS SYNC"
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-3 pr-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${cameraStatusBadgeClass(cam.status)}`,
															children: cam.sourceType === "mediamtx" && cam.mediamtxRevoked ? "REVOKED" : cam.sourceType === "mediamtx" && cam.mediamtxPublisherConnected ? "LARIX STREAMING" : cam.status
														}), cam.lastError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[10px] text-red-600 mt-1 max-w-[180px] truncate",
															title: cam.lastError,
															children: cam.lastError
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-3 pr-3 text-slate-700",
														children: cam.operatorName || /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-slate-400",
															children: "Unassigned"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-3 text-right whitespace-nowrap",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "inline-flex items-center gap-1",
															children: [
																cam.sourceType === "mediamtx" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	disabled: !obsConnected || assigningObsCamId === cam.cameraId || cam.mediamtxRevoked,
																	onClick: () => handleAssignCameraToObs(cam),
																	title: "Create or update FFmpeg Media Source in OBS Studio",
																	className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-45",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: assigningObsCamId === cam.cameraId ? "Syncing..." : "Sync OBS" })]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => {
																		setLarixTargetCamera(cam);
																		setLarixModalOpen(true);
																		loadMediaMTXConfig();
																	},
																	title: "Larix Server URL, Stream Key & Setup QR",
																	className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Larix Setup" })]
																})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => {
																		setWizardCamera(cam);
																		setWizardConnectUrl(null);
																	},
																	title: "Smartphone Setup QR & OBS URL",
																	className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Setup QR" })]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: testingCamId === cam.cameraId,
																	onClick: () => handleTestCamera(cam),
																	className: "min-h-[32px] px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100",
																	children: testingCamId === cam.cameraId ? "..." : "Test"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: mutingCamId === cam.cameraId,
																	onClick: () => handleToggleCameraAudio(cam),
																	title: "Toggle Camera Audio Mute",
																	className: "min-h-[32px] px-2 py-1 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg",
																	children: Boolean(cam.obsInputMuted ?? cam.audioMuted ?? cam.telemetry?.audioMuted) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "w-3.5 h-3.5 text-red-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-3.5 h-3.5" })
																}),
																canManageCameras && (cam.status === "CONNECTED" || cam.status === "ACTIVE") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: disconnectingCamId === cam.cameraId,
																	onClick: () => handleDisconnectCamera(cam),
																	title: "Disconnect Camera Session",
																	className: "min-h-[32px] px-2 py-1 text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unplug, { className: "w-3.5 h-3.5" })
																}),
																canManageCameras && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => handleToggleCameraField(cam, { enabled: !cam.enabled }, `${cam.name} ${cam.enabled ? "disabled" : "enabled"}.`),
																		className: "min-h-[32px] px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100",
																		children: cam.enabled ? "Disable" : "Enable"
																	}),
																	!cam.isDefault && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => handleToggleCameraField(cam, { isDefault: true }, `${cam.name} set as primary default camera.`),
																		title: "Set as Default Primary Camera",
																		className: "min-h-[32px] px-2 py-1 text-slate-500 hover:text-amber-600 border border-slate-200 rounded-lg",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "w-3.5 h-3.5" })
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => {
																			setEditingCamera(cam);
																			setCameraModalOpen(true);
																		},
																		title: "Edit camera",
																		className: "min-h-[32px] px-2 py-1 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" })
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => setDeleteCameraTarget(cam),
																		title: "Delete camera",
																		className: "min-h-[32px] px-2 py-1 text-slate-500 hover:text-red-600 border border-slate-200 rounded-lg",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
																	})
																] })
															]
														})
													})
												]
											}, cam.cameraId))
										})]
									})
								})]
							}),
							activeTab === "scoreboard" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 lg:grid-cols-12 gap-4 text-slate-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-base font-bold text-slate-900",
												children: "Live Output Monitor & MediaMTX Receiver"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500",
												children: [
													"Verify what spectators currently see on",
													" ",
													studio.match.activeStreamingProvider.toUpperCase(),
													" ",
													"without leaving Stream Output."
												]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setShowInlineYtPreview((v) => !v),
												className: "min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showInlineYtPreview ? "Hide Player" : "Preview Live Feed" })]
											})]
										}),
										showInlineYtPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "relative aspect-video w-full rounded-lg overflow-hidden border border-slate-800 bg-black",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveStreamPlayer, {
												provider: studio.match.activeStreamingProvider,
												youtubeVideoId: studio.match.youtubeVideoId || "",
												title: studio.match.matchTitle
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-600 font-medium",
													children: "MediaMTX Receiver"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `font-mono font-bold ${profile.mediamtxState?.running ? "text-emerald-700" : "text-slate-500"}`,
													children: profile.mediamtxState?.running ? `Running (${profile.mediamtxState.activePathCount ?? profile.mediamtxState.activePaths?.length ?? 0} paths)` : "Standby"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-600 font-medium",
													children: "Public Failover & Streams"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: "/admin/live-streams",
													className: "font-semibold text-[#EA580C] hover:underline",
													children: "Open Live Streams →"
												})]
											})]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-base font-bold text-slate-900",
												children: "OBS Broadcast Overlay Status"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500",
												children: "Style, positioning & scale are managed in Overlay Studio."
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/broadcast/overlay/${matchId}`,
												className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Overlay Studio →" })]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1",
											children: "OBS Browser Source URL (1920×1080)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												readOnly: true,
												value: studio.scoreboardOverlayUrl,
												onFocus: (e) => e.currentTarget.select(),
												className: "flex-1 min-h-[36px] px-3 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => copyText("sbUrl", studio.scoreboardOverlayUrl),
												className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold bg-slate-900 text-white rounded-lg",
												children: [copiedKey === "sbUrl" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedKey === "sbUrl" ? "Copied" : "Copy" })]
											})]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-2 text-xs font-mono",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-2.5 rounded-lg bg-slate-50 border border-slate-200",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block text-[10px] text-slate-500 uppercase",
													children: "Style / Mode"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-bold text-slate-900 truncate block",
													children: [
														currentOverlay.style,
														" ·",
														" ",
														currentOverlay.visible ? currentOverlay.mode : "hidden"
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-2.5 rounded-lg bg-slate-50 border border-slate-200",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block text-[10px] text-slate-500 uppercase",
													children: "Sponsors / Staged"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-bold text-slate-900 truncate block",
													children: [
														profile.selectedSponsorIds.length,
														" active ·",
														" ",
														currentOverlay.sponsorAdName || "None"
													]
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 pt-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] text-slate-500",
												children: "Configure sponsor banners & timeout ads:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setActiveTab("ads"),
												className: "min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, { className: "w-3.5 h-3.5 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sponsor & Timeout Ads →" })]
											})]
										})
									]
								})]
							}),
							activeTab === "ads" && matchId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastSponsorAndTimeoutTab, {
								matchId,
								matchSport: studio.match.gameName,
								sponsors: studio.sponsors,
								selectedSponsorIds: profile.selectedSponsorIds,
								overlayConfig: currentOverlay,
								savingOverlay,
								savingSponsors,
								canManageCatalog: Boolean(adminUser && (adminUser.role === "SUPER_ADMIN" || adminUser.role === "ADMIN" || adminUser.permissions?.manageSponsors)),
								onUpdateOverlay: handleUpdateOverlay,
								onToggleMatchSponsor: handleToggleSponsor,
								onSponsorsChanged: refetch,
								onBackToControlRoom: () => setActiveTab("control_room"),
								onNotifySuccess: notifySuccess,
								onNotifyError: (msg) => setActionError(msg)
							}),
							activeTab === "settings" && (() => {
								const activeMatchBridge = bridges.find((b) => b.status === "ACTIVE" && (matchId && b.assignedMatchIds.includes(matchId) || b.connectionStatus === "ONLINE")) || bridges.find((b) => b.status === "ACTIVE") || null;
								const bridgeIsOnline = Boolean(profile.agentOnline || activeMatchBridge?.connectionStatus === "ONLINE");
								const installerSizeMb = installerStatus?.sizeBytes && installerStatus.sizeBytes > 0 ? `${(installerStatus.sizeBytes / 1048576).toFixed(1)} MB` : "Windows x64 Installer";
								const countdownMin = String(Math.floor(pairingRemainingSec / 60)).padStart(2, "0");
								const countdownSec = String(pairingRemainingSec % 60).padStart(2, "0");
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 lg:grid-cols-12 gap-5 text-slate-900",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
											className: "lg:col-span-12 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Laptop, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
															className: "font-display text-base font-bold text-slate-900",
															children: "MaidanLive Windows OBS Bridge (One-Click Desktop App)"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 mt-0.5",
														children: "No Node.js, terminal commands, or JSON editing required. Install once on your streaming PC, pair in one click, and switch OBS scenes remotely while YouTube Live stays continuous."
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: checkInstallerAndLocalBridge,
															disabled: probingLocalBridge,
															className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${probingLocalBridge ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Check Local App" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: loadBridges,
															disabled: loadingBridges,
															className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${loadingBridges ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Refresh Status" })]
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-xl border border-slate-200 bg-slate-50",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] font-semibold text-slate-500",
																	children: "Desktop Bridge App"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "mt-1 flex items-center gap-2",
																	children: localBridgeProbe?.running ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), "Running Locally on PC"]
																	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "w-3.5 h-3.5 text-slate-400" }), "Not Detected in Browser"]
																	})
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] text-slate-500 mt-1",
																	children: localBridgeProbe?.running ? localBridgeProbe.paired ? `Paired (${localBridgeProbe.bridgeId || "Active"})${localBridgeProbe.bridgeVersion || localBridgeProbe.version ? ` · v${localBridgeProbe.bridgeVersion || localBridgeProbe.version}` : ""}` : "Ready to pair in 1 click" : "Download & launch setup if not installed"
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-xl border border-slate-200 bg-slate-50",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] font-semibold text-slate-500",
																	children: "Bridge Connection"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "mt-1 flex items-center gap-2",
																	children: (() => {
																		const isAdminPausedBridge = Boolean(activeMatchBridge?.manualDisconnect || profile.manualDisconnect);
																		const explicitState = activeMatchBridge?.bridgeConnectionState || profile.bridgeConnectionState || (bridgeIsOnline ? "CONNECTED" : "OFFLINE");
																		if (explicitState === "CONNECTED") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700",
																			children: [
																				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4" }),
																				"CONNECTED (",
																				activeMatchBridge?.bridgeId || profile.agentLabel || "Connected",
																				")"
																			]
																		});
																		if (explicitState === "RECONNECTING") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "inline-flex items-center gap-1.5 text-xs font-bold text-amber-700",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4 animate-pulse" }), "RECONNECTING..."]
																		});
																		if (explicitState === "CONNECTION_LOST") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "inline-flex items-center gap-1.5 text-xs font-bold text-amber-700",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4 animate-pulse" }), "RECONNECTING (LINK HELD)"]
																		});
																		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-4 h-4 text-slate-400" }), isAdminPausedBridge ? "DISCONNECTED (ADMIN)" : "OFFLINE"]
																		});
																	})()
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] text-slate-500 mt-1",
																	children: activeMatchBridge?.manualDisconnect || profile.manualDisconnect ? "Paused by Administrator — click Reconnect in OBS Bridge app to resume" : activeMatchBridge?.lastDisconnectReason || profile.lastDisconnectReason ? `Auto-reconnecting (${activeMatchBridge?.lastDisconnectReason || profile.lastDisconnectReason})` : bridgeIsOnline ? `${profile.bridgeVersion || activeMatchBridge?.bridgeVersion ? `Bridge v${profile.bridgeVersion || activeMatchBridge?.bridgeVersion} · ` : "Legacy Bridge · "}${profile.mediamtxControlSupported || activeMatchBridge?.mediamtxControlSupported ? "MediaMTX Remote Ready" : "MediaMTX Remote Upgrade Needed"}` : "Outbound secure tunnel (stays connected until Admin disconnects)"
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-xl border border-slate-200 bg-slate-50",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] font-semibold text-slate-500",
																	children: "OBS Studio (Local PC)"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "mt-1 flex items-center gap-2",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																		className: `px-2 py-0.5 rounded text-[11px] font-mono font-bold border ${obsStatusBadgeClass(profile.connectionStatus)}`,
																		children: ["OBS ", profile.connectionStatus]
																	})
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] text-slate-500 mt-1",
																	children: obsConnected ? `${profile.obsVersion || "OBS"} · ${profile.obsScenes.length} scenes` : profile.manualDisconnect ? "Disconnected by Admin — click Connect OBS Studio to resume" : profile.lastError || "Auto-reconnecting to OBS port 4455 (stays linked until Admin disconnects)"
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-xl border border-slate-200 bg-slate-50",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[11px] font-semibold text-slate-500",
																	children: "Assigned Match"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "mt-1 text-xs font-bold text-slate-900 truncate",
																	title: studio?.match?.matchTitle,
																	children: studio?.match?.matchTitle || "Current Match"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "text-[11px] text-slate-500 mt-1",
																	children: [
																		"Active Scene:",
																		" ",
																		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																			className: "text-[#EA580C]",
																			children: profile.activeObsScene || "None"
																		})
																	]
																})
															]
														})
													]
												}),
												(() => {
													const effectiveMeter = (obsConnected ? audioMeter || profile.audioMeter : null) || (localBridgeProbe?.obsConnected ? localBridgeProbe?.audioMeter : null) || null;
													const effectiveObsConnected = Boolean(obsConnected || localBridgeProbe?.running && localBridgeProbe?.obsConnected);
													const availableSceneNames = profile.obsScenes && profile.obsScenes.length > 0 ? profile.obsScenes : activeMatchBridge?.obsScenes && activeMatchBridge.obsScenes.length > 0 ? activeMatchBridge.obsScenes : localBridgeProbe?.obsScenes || [];
													const availableTransitions = profile.obsTransitions && profile.obsTransitions.length > 0 ? profile.obsTransitions : activeMatchBridge?.obsTransitions && activeMatchBridge.obsTransitions.length > 0 ? activeMatchBridge.obsTransitions : localBridgeProbe?.obsTransitions || [];
													const effectiveStudioMode = Boolean(profile.studioModeEnabled ?? activeMatchBridge?.studioModeEnabled ?? localBridgeProbe?.studioModeEnabled);
													const effectivePreviewScene = previewSceneDraft || profile.previewObsScene || activeMatchBridge?.previewObsScene || localBridgeProbe?.previewObsScene || "";
													const effectiveProgramScene = profile.activeObsScene || activeMatchBridge?.activeObsScene || localBridgeProbe?.activeObsScene || "None";
													const effectiveTransition = selectedTransitionDraft || profile.currentTransitionName || activeMatchBridge?.currentTransitionName || localBridgeProbe?.currentTransitionName || "";
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 lg:grid-cols-12 gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "lg:col-span-7",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ObsAudioPeakMeter, {
																audioMeter: effectiveMeter,
																obsConnected: effectiveObsConnected,
																primaryAudioInput: profile.primaryAudioInput || localBridgeProbe?.primaryAudioInput || "",
																availableAudioInputs: effectiveMeter?.availableAudioInputs || (profile.obsInputs || []).map((i) => i.inputName),
																theme: "light",
																selectingInput: selectingAudioInput,
																togglingMute: togglingAudioMute,
																onSelectPrimaryInput: (name) => void handleSelectPrimaryAudioInput(name),
																onToggleMute: (name, next) => void handleTogglePrimaryAudioMute(name, next)
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-col justify-between gap-2.5",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex flex-wrap items-center justify-between gap-2",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center gap-2",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "text-xs font-bold text-slate-900",
																			children: "OBS Scene Transition (WebSocket v5)"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "text-[11px] text-slate-500",
																			children: [
																				"Program:",
																				" ",
																				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																					className: "font-mono text-slate-800",
																					children: effectiveProgramScene
																				}),
																				effectivePreviewScene ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
																					" · ",
																					"Preview:",
																					" ",
																					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																						className: "font-mono text-emerald-700",
																						children: effectivePreviewScene
																					})
																				] }) : null
																			]
																		})] })]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		disabled: !obsConnected || togglingStudioMode,
																		onClick: () => void handleSetStudioMode(!effectiveStudioMode),
																		className: `min-h-[28px] px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold border disabled:opacity-45 ${effectiveStudioMode ? "bg-emerald-100 text-emerald-800 border-emerald-300" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"}`,
																		children: togglingStudioMode ? "SYNCING..." : effectiveStudioMode ? "STUDIO MODE ON" : "STUDIO MODE OFF"
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "grid grid-cols-1 sm:grid-cols-2 gap-2",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																		className: "block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1",
																		children: "Preview Scene"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
																		"aria-label": "OBS Preview Scene",
																		value: effectivePreviewScene,
																		disabled: !effectiveObsConnected || availableSceneNames.length === 0,
																		onChange: (e) => {
																			const nextScene = e.target.value;
																			setPreviewSceneDraft(nextScene);
																			if (obsConnected && nextScene) handleSetPreviewScene(nextScene);
																		},
																		className: "w-full min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 disabled:opacity-50",
																		children: availableSceneNames.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																			value: "",
																			children: "No OBS scenes"
																		}) : availableSceneNames.map((scene) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																			value: scene,
																			children: scene
																		}, scene))
																	})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																		className: "block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1",
																		children: "Transition"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
																		"aria-label": "OBS Scene Transition",
																		value: effectiveTransition,
																		disabled: !effectiveObsConnected || availableTransitions.length === 0,
																		onChange: (e) => setSelectedTransitionDraft(e.target.value),
																		className: "w-full min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 disabled:opacity-50",
																		children: availableTransitions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																			value: "",
																			children: "Active OBS Transition"
																		}) : availableTransitions.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																			value: t.transitionName,
																			children: t.transitionName
																		}, t.transitionName))
																	})] })]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	disabled: !effectiveObsConnected || triggeringObsTransition,
																	onClick: () => void handleTriggerObsSceneTransition(),
																	className: "w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold disabled:opacity-45 transition-colors",
																	children: [triggeringObsTransition ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: triggeringObsTransition ? "Triggering OBS Transition..." : "Trigger Scene Transition" })]
																})
															]
														})]
													});
												})(),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2.5",
													children: [
														installerStatus?.available ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
															href: resolveApiUrl("/obs/bridge/installer/download"),
															download: installerStatus.fileName || "MaidanLive OBS Bridge Setup.exe",
															className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 whitespace-nowrap shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
																"Download Windows Bridge",
																installerStatus.version ? ` v${installerStatus.version}` : "",
																" ",
																"(",
																installerSizeMb,
																")"
															] })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => copyText("bridgeInstallerUrl", resolveApiUrl("/obs/bridge/installer/download")),
															className: "min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 whitespace-nowrap shrink-0",
															title: "Copy direct installer download link if browser iframe blocks downloads",
															children: [copiedKey === "bridgeInstallerUrl" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedKey === "bridgeInstallerUrl" ? "Link Copied" : "Copy Installer URL" })]
														})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded-xl",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Windows Installer Preparing..." })]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => handleOpenOrPairBridge(activeMatchBridge?.bridgeId),
															disabled: generatingPairing,
															className: "min-h-[42px] inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#EA580C] rounded-xl hover:bg-orange-600 disabled:opacity-50 whitespace-nowrap shrink-0",
															children: [generatingPairing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Laptop, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: localBridgeProbe?.running ? localBridgeProbe.paired ? "Re-Pair / Link This Match" : "Pair Running Bridge Now" : "Open / Pair Bridge" })]
														}),
														obsConnected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: handleSyncObsState,
															disabled: refreshingScenes,
															className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${refreshingScenes ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Refresh Scenes" })]
														}),
														activeMatchBridge && activeMatchBridge.status === "ACTIVE" && !activeMatchBridge.manualDisconnect && (activeMatchBridge.connectionStatus === "ONLINE" || activeMatchBridge.bridgeConnectionState === "RECONNECTING" || activeMatchBridge.bridgeConnectionState === "CONNECTION_LOST") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [activeMatchBridge.connectionStatus === "ONLINE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => handleReconnectBridgeObs(activeMatchBridge),
															disabled: busyBridgeId === activeMatchBridge.bridgeId,
															className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reconnect OBS" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => handleDisconnectBridge(activeMatchBridge),
															disabled: busyBridgeId === activeMatchBridge.bridgeId,
															className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 disabled:opacity-50 whitespace-nowrap shrink-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unplug, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Disconnect Bridge" })]
														})] })
													]
												}),
												pairingInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-4 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 space-y-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-xs font-bold text-emerald-400",
															children: [
																"One-Time Pairing Code Ready (Single-Use · Expires in",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono tabular-nums",
																	children: [
																		countdownMin,
																		":",
																		countdownSec
																	]
																}),
																")"
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-slate-300 mt-0.5",
															children: "If MaidanLive OBS Bridge did not open automatically, open it from your Windows Desktop shortcut and enter this Pairing Code:"
														})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setPairingInfo(null),
															className: "text-xs text-slate-400 hover:text-white px-2 py-1",
															children: "Dismiss"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-3",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xl font-extrabold tracking-[0.18em] text-amber-300 tabular-nums",
																children: pairingInfo.pairingCode
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => copyText("pairCode", pairingInfo.pairingCode),
																className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-600",
																children: [copiedKey === "pairCode" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy Code" })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => copyText("pairServer", pairingInfo.serverUrl),
																className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 text-xs font-semibold hover:bg-slate-700",
																children: [copiedKey === "pairServer" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy Server URL" })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
																href: pairingInfo.protocolUrl,
																className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 text-xs font-semibold hover:bg-slate-700",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Laptop, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Launch App Protocol" })]
															})
														]
													})]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
											className: "lg:col-span-12 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
															className: "font-display text-base font-bold text-slate-900",
															children: "Paired Bridges & Match Assignments"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 mt-0.5",
														children: "Manage authorized OBS Bridge devices, switch assigned matches, reconnect OBS, or revoke access at any time."
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setShowAdvancedBridgeSetup((v) => !v),
														className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Terminal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAdvancedBridgeSetup ? "Hide Advanced / Manual Setup" : "Advanced: Manual Registration & Direct WS" })]
													})]
												}),
												showAdvancedBridgeSetup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
													onSubmit: handleRegisterBridge,
													className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end bg-slate-50 border border-slate-200 rounded-xl p-3.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "lg:col-span-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] font-semibold text-slate-700 mb-1",
																children: "Bridge Name"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: bridgeNameDraft,
																onChange: (e) => setBridgeNameDraft(e.target.value),
																placeholder: "e.g. Ground Laptop OBS",
																className: "w-full min-h-[38px] px-3 text-xs bg-white border border-slate-300 rounded-lg"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "lg:col-span-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] font-semibold text-slate-700 mb-1",
																children: "Device / Operator Label"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: bridgeLabelDraft,
																onChange: (e) => setBridgeLabelDraft(e.target.value),
																placeholder: "e.g. Stadium Pitch-1 Windows PC",
																className: "w-full min-h-[38px] px-3 text-xs bg-white border border-slate-300 rounded-lg"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "lg:col-span-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] font-semibold text-slate-700 mb-1",
																children: "Bridge Owner"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
																value: bridgeOwnerDraft,
																onChange: (e) => setBridgeOwnerDraft(e.target.value),
																className: "w-full min-h-[38px] px-3 text-xs bg-white border border-slate-300 rounded-lg",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
																	value: "",
																	children: [
																		"Current User (",
																		adminUser?.name || "Me",
																		")"
																	]
																}), (studio?.operators || []).map((op) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
																	value: op.id,
																	children: [
																		op.name,
																		" (",
																		op.role,
																		")"
																	]
																}, op.id))]
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "lg:col-span-3 flex flex-wrap items-center justify-between gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "checkbox",
																	checked: assignBridgeToCurrentMatch,
																	onChange: (e) => setAssignBridgeToCurrentMatch(e.target.checked),
																	className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Assign to match" })]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "submit",
																disabled: registeringBridge,
																className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50 whitespace-nowrap shrink-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: registeringBridge ? "Registering..." : "Register Windows Bridge" })]
															})]
														})
													]
												}),
												createdBridgeSecret && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-4 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 space-y-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center justify-between gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-xs font-bold text-emerald-400",
																children: "Bridge Credentials Ready (Token shown once — store locally on your OBS laptop):"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "text-[11px] font-mono text-slate-300 mt-0.5",
																children: [
																	"Bridge ID:",
																	" ",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																		className: "text-white",
																		children: createdBridgeSecret.bridge.bridgeId
																	}),
																	" ",
																	"· Token Prefix:",
																	" ",
																	createdBridgeSecret.bridge.tokenPrefix
																]
															})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex flex-wrap items-center gap-2",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => downloadBridgeConfigJson(createdBridgeSecret),
																		className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-600 whitespace-nowrap shrink-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download config.json" })]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => copyText("bridgeCmd", createdBridgeSecret.command),
																		className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold hover:bg-slate-700 whitespace-nowrap shrink-0",
																		children: [copiedKey === "bridgeCmd" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy CLI" })]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		onClick: () => setCreatedBridgeSecret(null),
																		className: "min-h-[34px] px-2.5 py-1 text-xs text-slate-400 hover:text-white",
																		children: "Dismiss"
																	})
																]
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
															className: "text-[11px] font-mono whitespace-pre-wrap break-all bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 text-slate-200",
															children: createdBridgeSecret.command
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-[11px] text-slate-400",
															children: [
																"Tip: Open the downloaded",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-mono text-slate-200",
																	children: "config.json"
																}),
																" ",
																"inside",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-mono text-slate-200",
																	children: "deploy/obs-agent/"
																}),
																" ",
																"and replace",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-mono text-amber-300",
																	children: "YOUR_OBS_WEBSOCKET_PASSWORD"
																}),
																" ",
																"with your local OBS Studio port 4455 password, then run",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-mono text-slate-200",
																	children: "start-windows-bridge.bat"
																}),
																"."
															]
														})
													]
												}),
												bridges.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs text-slate-500 py-2",
													children: [
														"No registered Windows OBS bridges yet. Click",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Register Windows Bridge" }),
														" above to generate your persistent Bridge ID and",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono",
															children: "config.json"
														}),
														"."
													]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-1 md:grid-cols-2 gap-3",
													children: bridges.map((br) => {
														const isAssigned = matchId ? br.assignedMatchIds.includes(matchId) : false;
														const isRevoked = br.status === "REVOKED";
														const isManualBridgeDisconnect = Boolean(br.manualDisconnect) && !isRevoked;
														const isOnline = br.connectionStatus === "ONLINE" && !isRevoked && !isManualBridgeDisconnect;
														const isAutoRecovering = !isRevoked && !isManualBridgeDisconnect && !isOnline && (br.bridgeConnectionState === "RECONNECTING" || br.bridgeConnectionState === "CONNECTION_LOST" || br.connectionStatus === "RECONNECTING" || br.connectionStatus === "CONNECTION_LOST");
														const busy = busyBridgeId === br.bridgeId;
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: `p-3.5 rounded-xl border space-y-2.5 ${isRevoked ? "border-red-200 bg-red-50/40" : isOnline && isAssigned ? "border-emerald-300 bg-emerald-50/30" : "border-slate-200 bg-slate-50/70"}`,
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex flex-wrap items-start justify-between gap-2",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "min-w-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex flex-wrap items-center gap-1.5",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "font-mono text-xs font-bold text-slate-900",
																				children: br.bridgeId
																			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																				className: "text-xs font-bold text-slate-800 truncate",
																				children: ["· ", br.name]
																			})]
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "text-[11px] text-slate-500 truncate mt-0.5",
																			children: [
																				"Owner:",
																				" ",
																				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: br.ownerName || "Admin" }),
																				br.label && br.label !== br.name ? ` · ${br.label}` : ""
																			]
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex flex-wrap items-center gap-1.5 shrink-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: `px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${isRevoked ? "bg-red-100 text-red-800 border-red-200" : isManualBridgeDisconnect ? "bg-slate-200 text-slate-700 border-slate-300" : br.bridgeConnectionState === "CONNECTED" || isOnline ? "bg-emerald-100 text-emerald-800 border-emerald-200" : isAutoRecovering ? "bg-amber-100 text-amber-800 border-amber-200" : "bg-slate-200 text-slate-700 border-slate-300"}`,
																			children: isRevoked ? "REVOKED" : isManualBridgeDisconnect ? "DISCONNECTED (ADMIN)" : br.bridgeConnectionState === "RECONNECTING" || br.connectionStatus === "RECONNECTING" ? "RECONNECTING" : br.bridgeConnectionState === "CONNECTION_LOST" || br.connectionStatus === "CONNECTION_LOST" ? "RECONNECTING" : isOnline ? "CONNECTED" : "OFFLINE"
																		}), !isRevoked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: `px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${obsStatusBadgeClass(br.obsStatus)}`,
																			children: ["OBS ", br.obsStatus]
																		})]
																	})]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "text-[11px] font-mono text-slate-600 space-y-0.5",
																	children: [
																		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
																			"Token: ",
																			br.tokenPrefix || "—",
																			" · Matches:",
																			" ",
																			br.assignedMatchIds.length,
																			br.obsVersion ? ` · OBS ${br.obsVersion}` : "",
																			br.bridgeVersion ? ` · Bridge v${br.bridgeVersion}` : ""
																		] }),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: br.mediamtxControlSupported ? "text-emerald-700 font-semibold" : isOnline ? "text-amber-700 font-semibold" : "text-slate-500",
																			children: [
																				"MediaMTX Remote:",
																				" ",
																				br.mediamtxControlSupported ? "Supported" : isOnline ? "Unsupported (Upgrade Bridge)" : "Unknown until Bridge connects"
																			]
																		}),
																		br.activeObsScene && isOnline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "text-[#EA580C] font-semibold",
																			children: [
																				"Active Scene: ",
																				br.activeObsScene,
																				" (",
																				br.obsScenes.length,
																				" scenes)"
																			]
																		}),
																		br.lastConnectedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "text-slate-500",
																			children: [
																				"Last Connected:",
																				" ",
																				new Date(br.lastConnectedAt).toLocaleString()
																			]
																		}),
																		br.lastError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																			className: "text-red-700 truncate",
																			title: br.lastError,
																			children: br.lastError
																		})
																	]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/80",
																	children: [matchId && !isRevoked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		disabled: busy,
																		onClick: () => handleToggleBridgeMatch(br),
																		className: `min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 ${isAssigned ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700" : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"} disabled:opacity-50`,
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isAssigned ? "Assigned to Match" : "Attach to Match" })]
																	}), !isRevoked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
																		isOnline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [br.obsStatus === "CONNECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			type: "button",
																			disabled: busy,
																			onClick: () => void handleTriggerBridgeSceneTransition(br),
																			className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#EA580C] text-white border border-[#EA580C] hover:bg-orange-600 disabled:opacity-50 whitespace-nowrap shrink-0",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Trigger Transition" })]
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			type: "button",
																			disabled: busy,
																			onClick: () => handleReconnectBridgeObs(br),
																			className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reconnect OBS" })]
																		})] }),
																		(isOnline || isAutoRecovering) && !isManualBridgeDisconnect && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			type: "button",
																			disabled: busy,
																			onClick: () => handleDisconnectBridge(br),
																			className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap shrink-0",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unplug, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Disconnect" })]
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			type: "button",
																			disabled: busy,
																			onClick: () => handleRotateBridgeToken(br),
																			className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Rotate Token" })]
																		}),
																		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																			type: "button",
																			disabled: busy,
																			onClick: () => handleRevokeBridge(br),
																			className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50 whitespace-nowrap shrink-0",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Revoke" })]
																		})
																	] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		disabled: busy,
																		onClick: () => handleReactivateBridge(br),
																		className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reactivate Bridge" })]
																	})]
																})
															]
														}, br.bridgeId);
													})
												})
											]
										}),
										showAdvancedBridgeSetup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
											onSubmit: handleSaveConnectionSettings,
											className: "lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between border-b border-slate-200 pb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
														className: "font-display text-base font-bold text-slate-900",
														children: "OBS Studio Connection Architecture"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs text-slate-500",
														children: [
															"Use",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Local OBS Controller Agent" }),
															" ",
															"when OBS runs on a ground laptop behind NAT/router, or",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Direct WebSocket" }),
															" on LAN/VPS."
														]
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${obsStatusBadgeClass(profile.connectionStatus)}`,
														children: profile.connectionStatus
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setConnMode("local_agent"),
														className: `p-3 rounded-xl border text-left transition-colors ${connMode === "local_agent" ? "border-[#EA580C] bg-orange-50/70" : "border-slate-200 bg-slate-50"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2 text-xs font-bold text-slate-900",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Terminal, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Local OBS Controller Agent (Recommended)" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-slate-600 mt-1",
															children: "Small Node agent on the OBS laptop connects outbound to MaidanLive—zero port forwarding required."
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setConnMode("direct_ws"),
														className: `p-3 rounded-xl border text-left transition-colors ${connMode === "direct_ws" ? "border-[#EA580C] bg-orange-50/70" : "border-slate-200 bg-slate-50"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2 text-xs font-bold text-slate-900",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Direct OBS WebSocket v5" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-[11px] text-slate-600 mt-1",
															children: [
																"Backend connects directly to",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-mono",
																	children: "ws(s)://host:4455"
																}),
																" ",
																"when OBS is reachable by the server."
															]
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "block text-xs font-semibold text-slate-700 mb-1",
															children: "Protocol"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
															value: obsProtocol,
															onChange: (e) => setObsProtocol(e.target.value),
															className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg bg-white",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																value: "ws",
																children: "ws://"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																value: "wss",
																children: "wss:// (TLS)"
															})]
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "block text-xs font-semibold text-slate-700 mb-1",
															children: "OBS Host / IP"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "text",
															value: obsHost,
															onChange: (e) => setObsHost(e.target.value),
															placeholder: "127.0.0.1",
															className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
														})] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "block text-xs font-semibold text-slate-700 mb-1",
															children: "OBS Port"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "number",
															value: obsPort,
															onChange: (e) => setObsPort(e.target.value),
															placeholder: "4455",
															className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
														})] })
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "block text-xs font-semibold text-slate-700 mb-1",
														children: [
															"OBS WebSocket Password",
															" ",
															profile.hasPassword ? "(Encrypted & Saved)" : ""
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "password",
														value: obsPassword,
														onChange: (e) => setObsPassword(e.target.value),
														placeholder: profile.hasPassword ? "Saved encrypted — enter only to replace" : "OBS Tools → WebSocket Server Settings password",
														className: "w-full min-h-[40px] px-3 text-xs border border-slate-300 rounded-lg"
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-xs font-semibold text-slate-700 mb-1",
														children: "VDO.Ninja Room Identifier"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														value: vdoRoomName,
														onChange: (e) => setVdoRoomName(e.target.value),
														className: "w-full min-h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
													})] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "submit",
															disabled: savingConn,
															className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200",
															children: savingConn ? "Saving..." : "Save Settings"
														}),
														connMode === "direct_ws" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: testingConn,
															onClick: handleTestObsConnection,
															className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
															children: testingConn ? "Testing OBS WS..." : "Test Connection"
														}),
														!obsConnected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: connectingObs,
															onClick: handleConnectObs,
															className: "min-h-[40px] px-5 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600",
															children: connectingObs ? "Connecting..." : connMode === "local_agent" ? profile.manualDisconnect ? "Connect OBS Studio" : "Reconnect / Sync OBS" : "Connect OBS Studio"
														}),
														(obsConnected || !profile.manualDisconnect && (Boolean(profile.desiredConnected) || profile.connectionStatus === "RECONNECTING" || profile.connectionStatus === "CONNECTION_LOST")) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: connectingObs,
															onClick: handleDisconnectObs,
															className: "min-h-[40px] px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100",
															children: "Disconnect OBS"
														})
													]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
											className: "lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between border-b border-slate-200 pb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "font-display text-sm font-bold text-slate-900",
															children: "Local OBS Controller Agent"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${profile.manualDisconnect ? "bg-slate-100 text-slate-700" : profile.bridgeConnectionState === "RECONNECTING" || profile.bridgeConnectionState === "CONNECTION_LOST" ? "bg-amber-100 text-amber-800" : profile.agentOnline ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`,
														children: profile.manualDisconnect ? "DISCONNECTED (ADMIN)" : profile.bridgeConnectionState === "RECONNECTING" || profile.bridgeConnectionState === "CONNECTION_LOST" ? "BRIDGE RECONNECTING" : profile.agentOnline ? "BRIDGE CONNECTED" : "BRIDGE OFFLINE"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-xs text-slate-600 space-y-1.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
															"Status:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-900",
																children: profile.manualDisconnect ? "Paused by Administrator — click Connect OBS Studio or Reconnect in OBS Bridge" : profile.bridgeConnectionState === "RECONNECTING" || profile.bridgeConnectionState === "CONNECTION_LOST" ? `Reconnecting automatically (${profile.lastDisconnectReason || "network blip"}) — stays linked until Admin disconnects` : profile.agentOnline ? `Connected (${profile.agentLabel || "OBS Host"})` : "BRIDGE OFFLINE — Waiting for local agent handshake"
															})
														] }),
														profile.obsVersion && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-mono text-[11px] text-slate-500",
															children: [
																"OBS ",
																profile.obsVersion,
																" · WebSocket",
																" ",
																profile.obsWebSocketVersion
															]
														}),
														profile.hasAgentToken && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-mono text-[11px] text-slate-500",
															children: [
																"Active Token Prefix:",
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [profile.agentTokenPrefix, "..."] })
															]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: generatingAgentToken,
													onClick: handleGenerateAgentToken,
													className: "w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: generatingAgentToken ? "Minting Agent Token..." : profile.hasAgentToken ? "Rotate Local Agent Token" : "Generate Local Agent Token" })]
												}),
												generatedAgentInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-3 rounded-xl bg-slate-950 text-slate-100 space-y-2 border border-slate-800",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between text-[11px]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold text-emerald-400",
															children: "Run on your Windows OBS laptop (token shown once):"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => copyText("agentCmd", generatedAgentInfo.command),
															className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs",
															children: [copiedKey === "agentCmd" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy" })]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
														className: "text-[11px] font-mono whitespace-pre-wrap break-all text-slate-200",
														children: generatedAgentInfo.command
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
													className: "text-[11px] text-slate-600 list-decimal list-inside space-y-1 pt-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
															"Open OBS Studio →",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Tools → WebSocket Server Settings" }),
															" ",
															"→ Enable server on port ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "4455" }),
															"."
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
															"On Windows, either install",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "MaidanLive OBS Bridge Setup.exe" }),
															" ",
															"or use legacy CLI",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono",
																children: "deploy/obs-agent"
															}),
															"."
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Once online, switch cameras, toggle scene sources, apply split layouts, and monitor YouTube Live continuously." })
													]
												})
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
											className: "lg:col-span-12 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-4 h-4 text-[#EA580C]" }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
																className: "font-display text-sm font-bold text-slate-900 uppercase tracking-wide",
																children: "Local MediaMTX Receiver (Optional — For Larix Broadcaster Cameras)"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${profile.mediamtxState?.running ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200"}`,
																children: profile.mediamtxState?.running ? `MEDIAMTX RUNNING${profile.mediamtxState?.version ? ` (${profile.mediamtxState.version})` : ""}` : profile.mediamtxState?.installed ? `INSTALLED (STOPPED)${profile.mediamtxState?.version ? ` · ${profile.mediamtxState.version}` : ""}` : "NOT DETECTED (OPTIONAL)"
															}),
															profile.agentOnline && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${profile.mediamtxControlSupported ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`,
																children: profile.mediamtxControlSupported ? `REMOTE CONTROL READY${profile.bridgeVersion ? ` · BRIDGE v${profile.bridgeVersion}` : ""}` : `REMOTE CONTROL UNSUPPORTED${profile.bridgeVersion ? ` (v${profile.bridgeVersion})` : " (LEGACY BRIDGE)"}`
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 mt-0.5",
														children: "Receives direct RTMP/SRT mobile streams from Larix Broadcaster on your broadcasting PC. VDO.Ninja cameras continue working independently even if MediaMTX is stopped."
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: !profile.agentOnline || busyMediamtxAction !== null,
																onClick: () => handleControlMediaMTX("status"),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${busyMediamtxAction === "status" ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Check Status" })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: !profile.agentOnline || busyMediamtxAction !== null,
																onClick: () => handleControlMediaMTX("sync_config"),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sync mediamtx.yml" })]
															}),
															profile.mediamtxState?.running ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: !profile.agentOnline || busyMediamtxAction !== null,
																onClick: () => handleControlMediaMTX("restart"),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: `w-3.5 h-3.5 ${busyMediamtxAction === "restart" ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busyMediamtxAction === "restart" ? "Restarting..." : "Restart" })]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: !profile.agentOnline || busyMediamtxAction !== null,
																onClick: () => handleControlMediaMTX("stop"),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-45",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busyMediamtxAction === "stop" ? "Stopping..." : "Stop MediaMTX" })]
															})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: !profile.agentOnline || busyMediamtxAction !== null,
																onClick: () => handleControlMediaMTX("start"),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-45",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busyMediamtxAction === "start" ? "Starting..." : "Start MediaMTX" })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: !profile.agentOnline || busyMediamtxAction !== null,
																onClick: () => handleControlMediaMTX("logs"),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Terminal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busyMediamtxAction === "logs" ? "Loading Logs..." : "View Logs" })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => handleDownloadMediaMTXYaml(),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download mediamtx.yml" })]
															}),
															mediamtxConfig?.yamlConfig && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => copyText("mtxYaml", mediamtxConfig.yamlConfig),
																className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
																children: [copiedKey === "mtxYaml" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy YAML" })]
															})
														]
													})]
												}),
												!profile.agentOnline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Bridge Offline:" }),
														" Remote buttons (Check Status / Sync / Start) need the Windows OBS Bridge online. You can still click",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Download mediamtx.yml" }),
														" above and run MediaMTX directly on your PC."
													]
												}),
												profile.agentOnline && !profile.mediamtxControlSupported && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-1 max-w-2xl",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-bold text-amber-900",
																children: "Connected Windows OBS Bridge Does Not Report Remote MediaMTX Support"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "text-amber-800",
																children: [
																	"Your connected Bridge (",
																	profile.bridgeVersion ? `v${profile.bridgeVersion}` : "legacy build",
																	") does not advertise remote MediaMTX control. Install the updated Windows OBS Bridge",
																	installerStatus?.version ? ` (v${installerStatus.version})` : "",
																	" ",
																	"to upgrade in place while keeping your existing pairing."
																]
															}),
															localBridgeProbe?.running && !localBridgeProbe?.bridgeVersion && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "text-[11px] font-semibold text-amber-900",
																children: [
																	"Legacy process detected on this PC (likely minimized in the Windows System Tray). Right-click",
																	" ",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "MaidanLive OBS Bridge" }),
																	" in the System Tray →",
																	" ",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Quit MaidanLive Bridge" }),
																	", then run",
																	" ",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "MaidanLive OBS Bridge Setup.exe" }),
																	"."
																]
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2 shrink-0",
														children: [installerStatus?.available && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
															href: resolveApiUrl("/obs/bridge/installer/download"),
															download: installerStatus.fileName || "MaidanLive OBS Bridge Setup.exe",
															className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Download Updated Bridge", installerStatus.version ? ` v${installerStatus.version}` : ""] })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => copyText("bridgeInstallerUrl", resolveApiUrl("/obs/bridge/installer/download")),
															className: "min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-950 bg-white border border-amber-300 rounded-lg hover:bg-amber-100 whitespace-nowrap",
															title: "Copy direct installer URL if embedded preview blocks file downloads",
															children: [copiedKey === "bridgeInstallerUrl" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedKey === "bridgeInstallerUrl" ? "Copied" : "Copy Link" })]
														})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => {
																checkInstallerAndLocalBridge();
																refetch();
																loadBridges();
															},
															disabled: probingLocalBridge,
															className: "min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-950 bg-white border border-amber-300 rounded-lg hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${probingLocalBridge ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Re-check" })]
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
													type: "error",
													message: mediamtxControlError,
													onDismiss: () => setMediamtxControlError(null)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
													type: "success",
													message: mediamtxControlSuccess,
													onDismiss: () => setMediamtxControlSuccess(null)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 md:grid-cols-4 gap-3 text-xs",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
																	children: "Ingest Endpoints (.env)"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-mono text-[11px] text-slate-900 mt-1 truncate",
																	children: [
																		"RTMP:",
																		" ",
																		mediamtxConfig?.envConfig?.rtmpBase || "rtmp://localhost:1935"
																	]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-mono text-[11px] text-slate-700 truncate",
																	children: [
																		"SRT:",
																		" ",
																		mediamtxConfig?.envConfig?.srtBase || "srt://localhost:8890"
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
																	children: "Local Ports & Control API"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-mono text-[11px] text-slate-900 mt-1",
																	children: [
																		profile.mediamtxState?.rtmpPort || 1935,
																		" (RTMP):",
																		" ",
																		profile.mediamtxState?.rtmpPortOpen ? "OPEN" : "IDLE"
																	]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-mono text-[11px] text-slate-700",
																	children: [
																		profile.mediamtxState?.srtPort || 8890,
																		" (SRT):",
																		" ",
																		profile.mediamtxState?.srtPortOpen ? "OPEN" : "IDLE"
																	]
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-mono text-[10px] text-slate-500 mt-0.5",
																	children: [
																		"API :",
																		profile.mediamtxState?.apiPort || 9997,
																		" ",
																		profile.mediamtxState?.apiReachable ? "REACHABLE" : profile.mediamtxState?.apiConfigured === false ? "DISABLED IN YAML" : "OFFLINE"
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
																	children: "Detected LAN IPs (For Phones)"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-mono text-[11px] text-slate-900 mt-1 truncate",
																	children: (profile.mediamtxState?.lanIps?.length ? profile.mediamtxState.lanIps : mediamtxConfig?.lanIps || []).join(", ") || "No LAN IP detected"
																}),
																profile.mediamtxState?.configPath && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "text-[10px] font-mono text-slate-500 truncate mt-1",
																	title: profile.mediamtxState.configPath,
																	children: [
																		"YAML (",
																		profile.mediamtxState.configSource || "local",
																		"): ",
																		profile.mediamtxState.configPath
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] font-bold uppercase tracking-wider text-slate-500",
																	children: "Active Ingest Streams"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "font-mono text-[11px] text-slate-900 mt-1",
																	children: [
																		profile.mediamtxState?.activePathCount ?? profile.mediamtxState?.activePaths?.length ?? 0,
																		" ",
																		"active path(s)",
																		Array.isArray(profile.mediamtxState?.detectedPids) && profile.mediamtxState.detectedPids.length > 0 ? ` · PID ${profile.mediamtxState.detectedPids.join(", ")}` : ""
																	]
																}),
																profile.mediamtxState?.executablePath && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																	className: "text-[10px] font-mono text-slate-500 truncate mt-0.5",
																	title: profile.mediamtxState.executablePath,
																	children: ["Bin: ", profile.mediamtxState.executablePath]
																}),
																profile.mediamtxState?.lastError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "text-[10px] text-red-600 truncate mt-0.5",
																	title: profile.mediamtxState.lastError,
																	children: profile.mediamtxState.lastError
																})
															]
														})
													]
												}),
												showMediamtxLogs && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl border border-slate-800 bg-slate-950 text-slate-200 p-3 space-y-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2 border-b border-slate-800 pb-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-xs font-mono font-bold text-slate-100",
															children: "Recent MediaMTX Output & Errors (Secrets Redacted)"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																disabled: !profile.agentOnline || busyMediamtxAction !== null,
																onClick: () => handleControlMediaMTX("logs"),
																className: "text-[11px] font-semibold text-orange-400 hover:underline disabled:opacity-50",
																children: "Refresh"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																onClick: () => setShowMediamtxLogs(false),
																className: "text-[11px] font-semibold text-slate-400 hover:text-white",
																children: "Hide"
															})]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "max-h-48 overflow-y-auto font-mono text-[11px] space-y-1",
														children: (mediamtxLogs.length > 0 ? mediamtxLogs : profile.mediamtxState?.recentLogs || []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-slate-400 py-2",
															children: "No MediaMTX log entries recorded yet."
														}) : (mediamtxLogs.length > 0 ? mediamtxLogs : profile.mediamtxState?.recentLogs || []).map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: `break-words ${entry.level === "error" ? "text-red-300" : entry.level === "warn" ? "text-amber-300" : "text-slate-300"}`,
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "text-slate-500",
																	children: [
																		"[",
																		new Date(entry.timestamp).toLocaleTimeString(),
																		"]"
																	]
																}),
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "uppercase font-bold",
																	children: entry.level
																}),
																" ",
																entry.message
															]
														}, entry.id))
													})]
												}),
												!profile.mediamtxState?.running && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 space-y-1",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-bold text-slate-900",
															children: "Quick Manual Start (Works even without Bridge remote-start):"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
															"1. Click ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Download mediamtx.yml" }),
															" ",
															"above and place it in the same folder as",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono font-semibold",
																children: "mediamtx.exe"
															}),
															" ",
															"(e.g.",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono",
																children: "C:\\MediaMTX\\"
															}),
															")."
														] }),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
															"2. Run",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200",
																children: ".\\mediamtx.exe .\\mediamtx.yml"
															}),
															" ",
															"(or with Docker:",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200",
																children: "docker compose -f deploy/mediamtx/docker-compose.yml up -d"
															}),
															")."
														] })
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
											className: "lg:col-span-12 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "font-display text-sm font-bold text-slate-900 uppercase tracking-wide",
													children: "OBS Scoreboard Browser Source Injection Rule"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500",
													children: "Configure the OBS source name automatically kept topmost in dynamically created multi-cam scenes."
												})] })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: autoSyncScoreboard,
															onChange: (e) => setAutoSyncScoreboard(e.target.checked),
															className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-create & keep Scoreboard Browser Source on top" })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														value: scoreboardSourceName,
														onChange: (e) => setScoreboardSourceName(e.target.value),
														placeholder: "OBS Scoreboard Source Name",
														className: "flex-1 min-w-[200px] min-h-[36px] px-3 text-xs font-mono border border-slate-300 rounded-lg"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: savingConn,
														onClick: () => handleSaveConnectionSettings(),
														className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50",
														children: savingConn ? "Saving..." : "Save OBS Overlay Rule"
													})
												]
											})]
										})
									]
								});
							})(),
							activeTab === "settings" && !isBroadcasterRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "bg-white text-slate-900 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-display text-sm font-bold text-slate-900",
									children: [
										"Broadcast Production Audit Logs (",
										studio.auditLogs.length,
										" ",
										"events recorded)"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: "All OBS connections, camera cuts, layout switches, and override events are centralized in Audit Logs."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/admin/audit-logs",
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Audit Logs →" })
								})]
							})
						] })
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraFormModal, {
				open: cameraModalOpen,
				onClose: () => setCameraModalOpen(false),
				editingCamera,
				operators: studio?.operators || [],
				vdoRoomName: profile?.vdoRoomName || "",
				onSave: handleSaveCamera
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SmartphoneWizardModal, {
				open: Boolean(wizardCamera),
				onClose: () => {
					setWizardCamera(null);
					setWizardConnectUrl(null);
				},
				camera: wizardCamera ? cameras.find((c) => c.cameraId === wizardCamera.cameraId) || wizardCamera : null,
				mobileConnectUrl: wizardConnectUrl,
				onRotateLink: handleRotatePhoneLink,
				onUpdateCameraSettings: async (cameraId, patch) => {
					if (!matchId) return;
					try {
						setActionError(null);
						const res = await obsStudioService.updateCamera(matchId, cameraId, patch);
						if (res?.camera) setWizardCamera(res.camera);
						await refetch();
					} catch (err) {
						setActionError(extractApiError(err, "Failed to update camera selection setting."));
					}
				}
			}),
			matchId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LarixConnectionModal, {
				open: larixModalOpen,
				onClose: () => {
					setLarixModalOpen(false);
					setLarixTargetCamera(null);
				},
				matchId,
				matchTitle: studio?.match?.matchTitle || "Current Match",
				camera: larixTargetCamera ? cameras.find((c) => c.cameraId === larixTargetCamera.cameraId) || larixTargetCamera : null,
				obsConnected,
				mediamtxConfig,
				mediamtxState: profile?.mediamtxState || mediamtxConfig?.mediamtxState || null,
				onCreateLarixCamera: handleCreateLarixCamera,
				onSwitchProtocol: handleSwitchLarixProtocol,
				onRotateCredentials: handleRotateLarixCredentials,
				onRevokeCredentials: handleRevokeLarixCredentials,
				onAssignToObs: handleAssignCameraToObs,
				onRestartObsInput: handleReconnectCamera,
				onTestCamera: handleTestCamera
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteCameraTarget),
				title: `Remove ${deleteCameraTarget?.name || "Camera"}?`,
				message: `This revokes the smartphone link for "${deleteCameraTarget?.label || deleteCameraTarget?.name}" and removes it from this match studio.`,
				confirmLabel: "Remove Camera",
				variant: "danger",
				loading: deletingCamera,
				onConfirm: handleDeleteCamera,
				onClose: () => setDeleteCameraTarget(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: overrideModalOpen,
				onClose: () => setOverrideModalOpen(false),
				title: "Engage Admin Override Lock",
				subtitle: "Temporarily lock OBS scene switching so only Admins/Super Admins can change live camera feeds.",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Override Reason (Logged in Broadcast Audit Trail)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: overrideReason,
						onChange: (e) => setOverrideReason(e.target.value),
						placeholder: "e.g. Finals last-over director takeover",
						className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setOverrideModalOpen(false),
							className: "min-h-[38px] px-4 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: togglingOverride,
							onClick: () => handleConfirmOverride(true),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-red-600 rounded-lg hover:bg-red-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: togglingOverride ? "Locking..." : "Engage Override Lock" })]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastGuideDrawer, {
				open: guideOpen,
				onClose: () => setGuideOpen(false),
				onJumpTo: handleGuideJump
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraSourceMappingModal, {
				open: mapSourcesModalOpen,
				onClose: () => setMapSourcesModalOpen(false),
				obsConnected,
				obsInputs: discoveredObsInputs,
				obsScenes: profile?.obsScenes || [],
				existingCameras: cameras,
				scoreboardSourceName: profile?.scoreboardSourceName || "MaidanLive Scoreboard",
				onRefreshObsInputs: handleRefreshObsInputs,
				onSaveMappings: handleSaveCameraMappings
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchSetupFormModal, {
				open: setupModalMode !== null,
				onClose: () => {
					setSetupModalMode(null);
					setSetupEditStream(null);
				},
				mode: setupModalMode === "edit" ? "edit" : "create",
				initialStream: setupEditStream,
				onInitialized: async (created) => {
					setYtVerification(null);
					notifySuccess(`Match "${created.matchTitle || created.teamAName || "New Match"}" initialized cleanly (Unpublished Draft).`);
					await Promise.all([loadMatches(), refreshStreams()]);
					setStickyMatchId(created.id);
					navigate(`${studioBaseRoute}/${created.id}`);
				},
				onUpdated: async () => {
					notifySuccess("Match setup metadata updated.");
					await Promise.all([refetch(), loadMatches()]);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: endConfirmOpen,
				onClose: () => setEndConfirmOpen(false),
				onConfirm: handleConfirmEndBroadcast,
				loading: endingBroadcast,
				title: "End MaidanLive Broadcast",
				message: "This will end the broadcast on MaidanLive, preserve all final scores and match history, unpublish the active live stage, and allow initializing the next match cleanly.",
				confirmLabel: "End Broadcast"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: disconnectAllConfirmOpen,
				onClose: () => setDisconnectAllConfirmOpen(false),
				onConfirm: handleConfirmDisconnectAll,
				loading: disconnectingAll,
				title: "Disconnect All Cameras?",
				message: "This disconnects all active smartphone/camera sessions for this match without closing the OBS stream.",
				confirmLabel: "Disconnect All",
				variant: "danger"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: addSceneModalOpen,
				onClose: () => setAddSceneModalOpen(false),
				title: "Save Live Scene Preset",
				subtitle: "Create a reusable scene preset in the Live Layouts dock using the currently staged layout and cameras.",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCreateSceneFromModal,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Scene Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							value: newSceneNameDraft,
							onChange: (e) => setNewSceneNameDraft(e.target.value),
							placeholder: "e.g. Match Live · Pitch + Boundary",
							className: "w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600",
							children: [
								"Layout:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono text-slate-900",
									children: stagedLayoutType
								}),
								" ",
								"· Cameras staged:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono text-slate-900",
									children: Math.min(8, Math.max(1, stagedCameraIds.length))
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAddSceneModalOpen(false),
								className: "min-h-[38px] px-4 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: savingNewScene || !newSceneNameDraft.trim(),
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-purple-600 rounded-lg hover:bg-purple-500 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingNewScene ? "Saving..." : "Save Scene" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: quickSwitchModalOpen,
				onClose: () => setQuickSwitchModalOpen(false),
				title: "Switch OBS Broadcast & Match Details",
				subtitle: "Update match info, scoreboard style, or OBS target scene and push immediately to OBS in one click.",
				maxWidthClass: "max-w-2xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveQuickSwitchDetails,
					className: "space-y-4",
					children: [
						!isBroadcasterRole && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-xs font-bold uppercase tracking-wider text-slate-700",
										children: "Match & Stream Details"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setQuickSwitchModalOpen(false);
											openEditMatchSetupModal();
										},
										className: "text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Full Match Setup" })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Match Title"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: detailTitle,
											onChange: (e) => setDetailTitle(e.target.value),
											placeholder: "e.g. Final: Eagles vs Tigers",
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Sport / Game"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: detailSport,
											onChange: (e) => setDetailSport(e.target.value),
											placeholder: "Cricket, Kabaddi, Football...",
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Team A Name"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: detailTeamA,
											onChange: (e) => setDetailTeamA(e.target.value),
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Team B Name"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: detailTeamB,
											onChange: (e) => setDetailTeamB(e.target.value),
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Match Status"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: detailStatus,
											onChange: (e) => setDetailStatus(e.target.value),
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "UPCOMING",
													children: "UPCOMING"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "LIVE",
													children: "LIVE"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ENDED",
													children: "ENDED"
												})
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Streaming Provider"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: detailProvider,
											onChange: (e) => setDetailProvider(e.target.value),
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "youtube",
												children: "YouTube Live"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "mediamtx",
												children: "Low-Latency (MediaMTX)"
											})]
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: "YouTube Live URL / Video ID"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: detailYtInput,
									onChange: (e) => setDetailYtInput(e.target.value),
									placeholder: "https://youtube.com/watch?v=... or 11-char ID",
									className: "w-full min-h-[38px] px-3 text-sm font-mono bg-white border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-4 pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: detailPublished,
											onChange: (e) => setDetailPublished(e.target.checked),
											className: "w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Publish to Player Portal" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: detailShowSbOnYt,
											onChange: (e) => setDetailShowSbOnYt(e.target.checked),
											className: "w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Show Scoreboard Overlay on OBS / YouTube" })]
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "text-xs font-bold uppercase tracking-wider text-slate-700",
									children: "OBS Scoreboard & Scene Sync"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "OBS Scoreboard Style (Live Ticker)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: detailSbStyle,
											onChange: (e) => setDetailSbStyle(e.target.value),
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg",
											children: SCOREBOARD_STYLES.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: st.id,
												children: st.name
											}, st.id))
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Full Scoreboard Style (Timeout / Break)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: detailFullSbStyle,
											onChange: (e) => setDetailFullSbStyle(e.target.value),
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg",
											children: FULL_SCOREBOARD_STYLES.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: st.id,
												children: [
													st.sport,
													" · ",
													st.name
												]
											}, st.id))
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "OBS Scoreboard Browser Source Name"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: detailSbSourceName,
											onChange: (e) => setDetailSbSourceName(e.target.value),
											placeholder: "MaidanLive Scoreboard",
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "OBS Scene to Switch"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: detailTargetScene,
											onChange: (e) => setDetailTargetScene(e.target.value),
											className: "w-full min-h-[38px] px-3 text-sm bg-white border border-slate-300 rounded-lg",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: "Keep Current OBS Scene"
											}), (profile?.obsScenes || []).map((sc) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: sc,
												children: sc
											}, sc))]
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col gap-2 pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: detailSyncCameraLayout,
												onChange: (e) => setDetailSyncCameraLayout(e.target.checked),
												className: "w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Also apply this match's camera layout in OBS" })]
										}),
										prevStudioMatchIdRef.current && prevStudioMatchIdRef.current !== matchId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: detailCopyStyleFromPrev,
												onChange: (e) => setDetailCopyStyleFromPrev(e.target.checked),
												className: "w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copy scoreboard theme & brand logo position from previous match" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: autoSwitchObsOnSelect,
												onChange: (e) => updateAutoSwitchPreference(e.target.checked),
												className: "w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto-switch OBS automatically whenever the match dropdown changes" })]
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-3 mt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setQuickSwitchModalOpen(false),
								className: "min-h-[38px] px-4 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: switchingObsBroadcast,
								className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-50 shadow",
								children: [switchingObsBroadcast ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: switchingObsBroadcast ? "Switching OBS..." : "Apply Details & Switch OBS" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RealtimeDiagnosticsDrawer, {
				open: diagOpen,
				onClose: () => setDiagOpen(false)
			}),
			quickScorerOpen && studio?.match && canQuickScore && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Quick Live Scorer",
				onClick: (e) => {
					if (e.target === e.currentTarget) setQuickScorerOpen(false);
				},
				className: "fixed inset-0 z-[95] bg-slate-950/60 backdrop-blur-xs flex justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md bg-[#0B101B] border-l border-slate-800 text-slate-100 h-full flex flex-col shadow-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-sm font-bold text-white truncate",
								children: "Quick Live Scorer"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-400 truncate",
								children: currentMatchLabel
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [!isBroadcasterRole && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/admin/scoreboard/${studio.match.id}`,
								className: "px-2.5 py-1 rounded-lg bg-[#121826] border border-slate-700 text-[11px] font-semibold text-orange-300 hover:text-white",
								children: "Full Console"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setQuickScorerOpen(false),
								"aria-label": "Close quick scorer drawer",
								className: "min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 overflow-y-auto p-3.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuickLiveScoreControls, {
							stream: buildPreviewStreamFromStudioMatch(studio.match, currentOverlay),
							score: liveMatchScore,
							onScoreChange: (next) => setLiveMatchScore(next),
							onStreamChange: (nextStream) => setStudio((prev) => prev ? {
								...prev,
								match: {
									...prev.match,
									status: nextStream.status,
									endedAt: nextStream.endedAt ?? null
								}
							} : prev),
							onRefresh: () => void refreshStudioPage(),
							themeVariant: "dark"
						})
					})]
				})
			})
		]
	});
}
export { AdminObsBroadcastStudioPage, GRAPHICS_EASING_OPTIONS as a, GRAPHICS_FONT_FAMILIES as c, createDefaultElement as d, makeElementId as f, GRAPHICS_DURATION_PRESETS as i, GRAPHICS_LAYOUT_PRESETS as l, BROADCAST_GRAPHICS_TEMPLATES as n, GRAPHICS_ENTRY_ANIMATIONS as o, GRAPHICS_CONTINUOUS_ANIMATIONS as r, GRAPHICS_EXIT_ANIMATIONS as s, AdminObsBroadcastStudioPage_exports as t, GRAPHICS_RESOLUTION_PRESETS as u };
