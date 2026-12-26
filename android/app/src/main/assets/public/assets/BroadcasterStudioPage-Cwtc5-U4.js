import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Bi as ArrowRightLeft, Cn as LoaderCircle, Dt as Radio, E as Tv, Ft as PictureInPicture2, K as Square, O as TriangleAlert, er as Grid2x2, f as Video, jn as LayoutGrid, jt as PlugZap, li as Check, mi as Camera, nn as Mic, pn as Maximize2, r as Zap, rn as MicOff, s as WifiOff, tn as Minimize2, vn as LogOut, vt as Rows2, wt as RefreshCw, zr as Columns2 } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as useObsStudio } from "./useObsStudio-DkIS_7Fn.js";
import { t as useObsOverlay } from "./useObsOverlay-DBZaZMw0.js";
import { t as obsStudioService } from "./obsStudioService-ijHJN0cB.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { Bt as JioHotstarFullScoreboard, Hn as resolveEffectiveOverlayConfig, Ht as TimeoutFullscreenSponsorAd, Jt as HotstarBroadcastOverlay, Nr as usePullToRefresh, Rt as resolveMatchTimeoutState, Ut as BroadcastSponsorAdBanner, Xt as BroadcastEventAnimationLayer, sn as BroadcastBrandLogoBug, zt as resolveTimeoutOverlayDecision } from "./index-DPk2Ckn0.js";
import { o as ObsGraphicsLayer } from "./obsLayoutGeometry-DF9mZPei.js";
import { a as normalizePreviewFit, i as normalizeOrientationMode, n as getPreviewMediaStyles, o as parseOrientationDegrees, s as resolveCameraLiveWebUrl } from "./obsTransformGeometry-DYAAJzno.js";
import { t as useBroadcastEventQueue } from "./useBroadcastEventQueue-wQ3AK7Mb.js";
import { a as setStickyMatchId, o as subscribeStickyMatchId, r as getStickyMatchId } from "./activeMatchSelection-C0xs_aRD.js";
// src/pages/broadcaster/BroadcasterStudioPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var LAYOUT_OPTIONS = [
	{
		type: "SINGLE",
		label: "1-Cam Live",
		requiredCount: 1,
		icon: Square
	},
	{
		type: "SPLIT_2_H",
		label: "2 Split (H)",
		requiredCount: 2,
		icon: Columns2
	},
	{
		type: "SPLIT_2_V",
		label: "2 Split (V)",
		requiredCount: 2,
		icon: Rows2
	},
	{
		type: "SPLIT_3",
		label: "3 Split",
		requiredCount: 3,
		icon: LayoutGrid
	},
	{
		type: "GRID_4",
		label: "4 Quad",
		requiredCount: 4,
		icon: Grid2x2
	},
	{
		type: "GRID_5",
		label: "5-Cam",
		requiredCount: 5,
		icon: LayoutGrid
	},
	{
		type: "GRID_6",
		label: "6-Cam",
		requiredCount: 6,
		icon: LayoutGrid
	},
	{
		type: "GRID_8",
		label: "8-Cam",
		requiredCount: 8,
		icon: LayoutGrid
	},
	{
		type: "PIP",
		label: "PIP",
		requiredCount: 2,
		icon: PictureInPicture2
	}
];
function isCameraInProgram(cam, profile, obsConnected) {
	if (!obsConnected || !profile) return false;
	if (Array.isArray(profile.activeCameraIds) && profile.activeCameraIds.includes(cam.cameraId)) return true;
	return Boolean(profile.activeCameraId === cam.cameraId || cam.obsSceneName && profile.activeObsScene === cam.obsSceneName);
}
function isCameraConnected(cam, profile, obsConnected) {
	if (!cam.enabled) return false;
	if (cam.mediamtxRevoked) return false;
	if (cam.status === "ACTIVE" || cam.status === "CONNECTED") return true;
	if (cam.sourceType === "mediamtx" && cam.mediamtxPublisherConnected) return true;
	if (isCameraInProgram(cam, profile, obsConnected)) return true;
	return false;
}
function resolveSourceBadge(cam) {
	if (cam.sourceType === "mediamtx") return {
		label: `LARIX ${cam.streamProtocol === "srt" ? "SRT" : "RTMP"}`,
		badgeClass: "bg-orange-950/90 text-orange-200 border border-orange-500/40"
	};
	if (cam.sourceType === "vdoninja") return {
		label: "VDO.NINJA",
		badgeClass: "bg-sky-950/90 text-sky-200 border border-sky-500/40"
	};
	if (cam.sourceType === "obs_input") return {
		label: "OBS INPUT",
		badgeClass: "bg-slate-900/90 text-slate-200 border border-slate-700"
	};
	return {
		label: cam.sourceType.toUpperCase(),
		badgeClass: "bg-slate-900/90 text-slate-200 border border-slate-700"
	};
}
function resolveGridLayoutClass(count) {
	if (count <= 1) return "grid-cols-1 grid-rows-1";
	if (count === 2) return "grid-cols-1 md:grid-cols-2 grid-rows-2 md:grid-rows-1";
	if (count === 3) return "grid-cols-1 md:grid-cols-3 grid-rows-3 md:grid-rows-1";
	if (count === 4) return "grid-cols-2 grid-rows-2";
	if (count === 5) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 lg:grid-rows-2";
	if (count === 6) return "grid-cols-2 lg:grid-cols-3 grid-rows-3 lg:grid-rows-2";
	return "grid-cols-2 lg:grid-cols-4 grid-rows-4 lg:grid-rows-2";
}
function resolveTileSpanClass(totalCount, idx) {
	if (totalCount !== 5) return "";
	return idx < 2 ? "lg:col-span-3" : "lg:col-span-2";
}
function LiveCameraScoreboardLayer({ stream, score, overlayConfig, graphicsState, matchId, containerWidth, activeEventItem, isEventExiting, eventPhase }) {
	if (!stream || containerWidth <= 0) return null;
	const scale = containerWidth / 1920;
	const resolved = resolveEffectiveOverlayConfig(overlayConfig, {
		orientation: "landscape",
		destination: "obs"
	});
	const tileConfig = {
		...resolved,
		visible: true,
		mode: resolved.mode === "hidden" ? "compact" : resolved.mode || "full"
	};
	const timeoutInfo = resolveMatchTimeoutState(stream, score);
	const timeoutDecision = resolveTimeoutOverlayDecision(tileConfig, timeoutInfo);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": "true",
		className: "absolute inset-0 z-10 pointer-events-none overflow-hidden flex items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			style: {
				width: 1920,
				height: 1080,
				transform: `scale(${scale})`,
				transformOrigin: "center center"
			},
			className: "shrink-0 relative bg-transparent overflow-hidden pointer-events-none",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastBrandLogoBug, {
					config: tileConfig,
					variant: "canvas",
					zIndex: 24
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastSponsorAdBanner, {
					config: tileConfig,
					variant: "canvas",
					zIndex: 26,
					suppress: timeoutDecision.isAnyTakeoverActive
				}),
				!timeoutDecision.isAnyTakeoverActive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HotstarBroadcastOverlay, {
					stream,
					score,
					config: tileConfig,
					isPortrait: false,
					activeEventItem,
					isEventExiting,
					eventPhase
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(JioHotstarFullScoreboard, {
					stream,
					score,
					config: tileConfig,
					timeoutInfo,
					isPortrait: false,
					variant: "canvas",
					zIndex: 31,
					visible: timeoutDecision.showFullScoreboard
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TimeoutFullscreenSponsorAd, {
					stream,
					score,
					config: tileConfig,
					timeoutInfo,
					variant: "canvas",
					isPortrait: false,
					zIndex: 32,
					visible: timeoutDecision.showFullscreenSponsorAd
				}),
				graphicsState && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ObsGraphicsLayer, {
					graphicsState,
					canvasWidth: 1920,
					canvasHeight: 1080,
					matchId,
					tournamentId: stream.tournamentId || null
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BroadcastEventAnimationLayer, {
					activeItem: activeEventItem,
					isExiting: isEventExiting,
					overlayConfig: tileConfig,
					variant: "canvas",
					isPortrait: false,
					zIndex: 42
				})
			]
		})
	});
}
function ConnectedCameraTile({ cam, index, inProgram, stagingMode, slotIndex, isPipLayout, isSwitching, isMuting, obsConnected, autoFitEnabled, tileSpanClass, snapshot, previewError, stream, score, overlayConfig, graphicsState, matchId, activeEventItem, isEventExiting, eventPhase, onTileClick, onToggleAudio }) {
	const frameBoxRef = (0, import_react.useRef)(null);
	const [frameWidth, setFrameWidth] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const el = frameBoxRef.current;
		if (!el || typeof ResizeObserver === "undefined") return;
		const measure = () => {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0) setFrameWidth(rect.width);
		};
		measure();
		const ro = new ResizeObserver(() => measure());
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	const isSelected = slotIndex >= 0;
	const isMuted = Boolean(cam.obsInputMuted ?? cam.audioMuted ?? cam.telemetry?.audioMuted);
	const sourceBadge = resolveSourceBadge(cam);
	const liveWebUrl = resolveCameraLiveWebUrl(cam);
	const tileFit = autoFitEnabled ? normalizePreviewFit(cam.previewFit || "contain") : "cover";
	const tileRot = parseOrientationDegrees(normalizeOrientationMode(cam.orientationMode));
	const mediaStyles = getPreviewMediaStyles({
		rotationDeg: tileRot,
		previewFit: tileFit,
		isPortraitContent: false,
		skipRotation: !liveWebUrl
	});
	const slotLabel = isSelected ? isPipLayout ? slotIndex === 0 ? "MAIN" : "INSET" : `SLOT ${slotIndex + 1}` : null;
	const statusText = cam.sourceType === "mediamtx" && cam.mediamtxPublisherConnected ? "STREAMING" : cam.status === "ACTIVE" ? "LIVE" : "CONNECTED";
	const resolutionLabel = cam.telemetry?.videoWidth && cam.telemetry?.videoHeight ? `${cam.telemetry.videoWidth}×${cam.telemetry.videoHeight}` : cam.telemetry?.resolutionActual || cam.resolution || "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `group relative min-h-0 h-full flex flex-col rounded-xl border-2 overflow-hidden transition-all bg-[#0B0F17] ${tileSpanClass || ""} ${isSelected && inProgram ? "border-purple-400 ring-2 ring-red-500/70" : isSelected ? "border-purple-500 ring-2 ring-purple-500/40" : inProgram ? "border-red-500 ring-2 ring-red-500/45 shadow-lg shadow-red-950/40" : "border-slate-800 hover:border-slate-500"}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			role: "button",
			tabIndex: 0,
			"aria-label": stagingMode ? `Select ${cam.label || cam.name} for ${stagingMode}` : `Switch ON AIR to ${cam.label || cam.name}`,
			onClick: () => !isSwitching && onTileClick(cam),
			onKeyDown: (e) => {
				if ((e.key === "Enter" || e.key === " ") && !isSwitching) {
					e.preventDefault();
					onTileClick(cam);
				}
			},
			className: "relative flex-1 min-h-0 w-full bg-black flex items-center justify-center overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					ref: frameBoxRef,
					className: "relative w-full h-full max-w-full max-h-full aspect-video bg-black overflow-hidden flex items-center justify-center",
					children: [liveWebUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
						title: `Camera ${cam.cameraNumber} ${cam.name}`,
						src: liveWebUrl,
						allow: "autoplay; fullscreen; encrypted-media",
						style: mediaStyles.transform !== "none" ? {
							transform: mediaStyles.transform,
							transformOrigin: "center center"
						} : void 0,
						className: "relative z-[1] w-full h-full border-0 pointer-events-none bg-black"
					}, `bcast-tile:${cam.cameraId}:${liveWebUrl}`) : snapshot ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: snapshot.imageData,
						alt: `${cam.label || cam.name} live preview`,
						className: `relative z-[1] w-full h-full ${mediaStyles.objectClass} bg-black`
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-[1] w-full h-full flex flex-col items-center justify-center p-3 text-center gap-1.5 bg-slate-950",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-6 h-6 text-slate-500" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-300",
								children: previewError ? "Preview waiting for OBS frame" : obsConnected ? "Fetching camera preview..." : "Camera connected — OBS offline"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-mono text-slate-500 truncate max-w-full",
								children: cam.obsInputName || cam.name
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveCameraScoreboardLayer, {
						stream,
						score,
						overlayConfig,
						graphicsState,
						matchId,
						containerWidth: frameWidth,
						activeEventItem,
						isEventExiting,
						eventPhase
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute inset-x-0 top-0 z-20 px-2.5 py-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent flex items-center justify-between gap-2 pointer-events-none",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded bg-black/80 text-white border border-white/15 shrink-0",
								children: [
									index < 9 ? `[${index + 1}] ` : "",
									"CAM ",
									cam.cameraNumber
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-bold text-white truncate drop-shadow",
								children: cam.label || cam.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `hidden sm:inline-flex font-mono text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${sourceBadge.badgeClass}`,
								children: sourceBadge.label
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 shrink-0",
						children: [
							resolutionLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hidden xl:inline-flex font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-black/75 text-slate-200 border border-white/10",
								children: [resolutionLabel, cam.telemetry?.fpsActual ? ` · ${Math.round(cam.telemetry.fpsActual)}fps` : ""]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-500/40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-emerald-400" }), statusText]
							}),
							inProgram && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white font-mono text-[10px] font-extrabold tracking-wide shadow",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3" }), "ON AIR"]
							}),
							slotLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono text-[10px] font-extrabold tracking-wide shadow",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3" }), slotLabel]
							})
						]
					})]
				}),
				isSwitching && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold shadow-xl",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Switching ON AIR..." })]
					})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "shrink-0 h-9 px-2.5 bg-[#0F172A] border-t border-slate-800/90 flex items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[11px] font-mono text-slate-300 truncate",
				children: stagingMode ? isSelected ? `Selected (${slotLabel}) — Click to remove` : `Click tile to add to ${stagingMode.replace(/_/g, " ")}` : inProgram ? "Currently ON AIR in OBS Program" : "Click camera to cut ON AIR"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1.5 shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: isMuting || !obsConnected,
					onClick: (e) => {
						e.stopPropagation();
						onToggleAudio(cam);
					},
					title: isMuted ? "Unmute audio in OBS" : "Mute audio in OBS",
					"aria-label": isMuted ? `Unmute ${cam.name}` : `Mute ${cam.name}`,
					className: `h-7 px-2 inline-flex items-center gap-1 rounded border text-[10px] font-bold transition-colors disabled:opacity-40 ${isMuted ? "bg-red-950/90 text-red-200 border-red-700/70" : "bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500"}`,
					children: [isMuted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "hidden sm:inline",
						children: isMuted ? "Muted" : "Mic"
					})]
				}), !stagingMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: !obsConnected || isSwitching,
					onClick: () => onTileClick(cam),
					className: `h-7 px-2.5 inline-flex items-center gap-1 rounded text-[10px] font-bold uppercase tracking-wide whitespace-nowrap transition-colors disabled:opacity-40 ${inProgram ? "bg-red-600 text-white" : "bg-[#EA580C] hover:bg-orange-600 text-white"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inProgram ? "ON AIR" : "Cut Live" })]
				})]
			})]
		})]
	});
}
function BroadcasterStudioPage() {
	const { matchId: routeMatchId } = useParams();
	const { adminUser, logoutAdmin } = useAuth();
	const [matches, setMatches] = (0, import_react.useState)([]);
	const [selectedMatchId, setSelectedMatchId] = (0, import_react.useState)(() => routeMatchId || getStickyMatchId());
	const [loadingMatches, setLoadingMatches] = (0, import_react.useState)(true);
	const [matchListError, setMatchListError] = (0, import_react.useState)(null);
	const [activeTab, setActiveTab] = (0, import_react.useState)("connected");
	const [stagingLayout, setStagingLayout] = (0, import_react.useState)(null);
	const [stagedCameraIds, setStagedCameraIds] = (0, import_react.useState)([]);
	const [switchingCamId, setSwitchingCamId] = (0, import_react.useState)(null);
	const [applyingLayout, setApplyingLayout] = (0, import_react.useState)(false);
	const [transitioningMode, setTransitioningMode] = (0, import_react.useState)(null);
	const [mutingCamId, setMutingCamId] = (0, import_react.useState)(null);
	const [reconnectingCamId, setReconnectingCamId] = (0, import_react.useState)(null);
	const [autoFitEnabled, setAutoFitEnabled] = (0, import_react.useState)(true);
	const [isFullscreen, setIsFullscreen] = (0, import_react.useState)(false);
	const [actionBanner, setActionBanner] = (0, import_react.useState)(null);
	const [previewSnapshots, setPreviewSnapshots] = (0, import_react.useState)({});
	const [previewErrors, setPreviewErrors] = (0, import_react.useState)({});
	const [refreshingPreviews, setRefreshingPreviews] = (0, import_react.useState)(false);
	const [tabVisible, setTabVisible] = (0, import_react.useState)(() => typeof document === "undefined" || document.visibilityState === "visible");
	const loadAssignedMatches = (0, import_react.useCallback)(async () => {
		try {
			setLoadingMatches(true);
			setMatchListError(null);
			const list = (await obsStudioService.getBroadcasterDashboard()).matches || [];
			setMatches(list);
			if (routeMatchId && list.some((m) => m.id === routeMatchId)) {
				setSelectedMatchId(routeMatchId);
				setStickyMatchId(routeMatchId);
			} else setSelectedMatchId((prev) => {
				const sticky = getStickyMatchId();
				if (sticky && list.some((m) => m.id === sticky)) return sticky;
				if (prev && list.some((m) => m.id === prev)) return prev;
				const liveFirst = list.find((m) => m.status === "LIVE") || list.find((m) => m.obsConnectionStatus === "CONNECTED") || list[0];
				const chosen = liveFirst ? liveFirst.id : "";
				if (chosen) setStickyMatchId(chosen);
				return chosen;
			});
		} catch (err) {
			setMatchListError(extractApiError(err, "Unable to load assigned broadcast matches."));
		} finally {
			setLoadingMatches(false);
		}
	}, [routeMatchId]);
	(0, import_react.useEffect)(() => {
		loadAssignedMatches();
	}, [loadAssignedMatches]);
	(0, import_react.useEffect)(() => {
		return subscribeStickyMatchId((nextId) => {
			if (!nextId) return;
			if (matches.length === 0 || matches.some((m) => m.id === nextId)) setSelectedMatchId((prev) => prev === nextId ? prev : nextId);
		});
	}, [matches]);
	const activeMatchId = selectedMatchId || "";
	const { studio, loading: loadingStudio, error: studioError, liveErrorToast, clearLiveErrorToast, refetch } = useObsStudio(activeMatchId || void 0);
	const refreshBroadcasterStudio = (0, import_react.useCallback)(async () => {
		await Promise.all([loadAssignedMatches(), refetch()]);
	}, [loadAssignedMatches, refetch]);
	usePullToRefresh(refreshBroadcasterStudio);
	const { stream: overlayStream, score: overlayScore, overlayConfig, graphicsState } = useObsOverlay(activeMatchId || void 0);
	const { activeItem: activeEventItem, isExiting: isEventExiting, eventPhase } = useBroadcastEventQueue({
		matchId: activeMatchId || void 0,
		overlayConfig
	});
	const profile = studio?.profile || null;
	const obsConnected = Boolean(profile && profile.connectionStatus === "CONNECTED");
	const cameras = (0, import_react.useMemo)(() => [...studio?.cameras || []].sort((a, b) => (a.sortOrder || a.cameraNumber) - (b.sortOrder || b.cameraNumber)), [studio?.cameras]);
	const connectedCameras = (0, import_react.useMemo)(() => cameras.filter((cam) => isCameraConnected(cam, profile, obsConnected)), [
		cameras,
		profile,
		obsConnected
	]);
	const displayedConnectedCameras = (0, import_react.useMemo)(() => connectedCameras.slice(0, 8), [connectedCameras]);
	const disconnectedCameras = (0, import_react.useMemo)(() => cameras.filter((cam) => !isCameraConnected(cam, profile, obsConnected)), [
		cameras,
		profile,
		obsConnected
	]);
	(0, import_react.useEffect)(() => {
		const onlineSet = new Set(displayedConnectedCameras.map((c) => c.cameraId));
		setStagedCameraIds((prev) => {
			const next = prev.filter((id) => onlineSet.has(id)).slice(0, 8);
			return next.length === prev.length ? prev : next;
		});
	}, [displayedConnectedCameras]);
	(0, import_react.useEffect)(() => {
		setStagingLayout(null);
		setStagedCameraIds([]);
		setPreviewSnapshots({});
		setPreviewErrors({});
		setActionBanner(null);
	}, [activeMatchId]);
	(0, import_react.useEffect)(() => {
		const onVis = () => setTabVisible(document.visibilityState === "visible");
		const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
		document.addEventListener("visibilitychange", onVis);
		document.addEventListener("fullscreenchange", onFs);
		return () => {
			document.removeEventListener("visibilitychange", onVis);
			document.removeEventListener("fullscreenchange", onFs);
		};
	}, []);
	const snapshotTargets = (0, import_react.useMemo)(() => displayedConnectedCameras.filter((cam) => !resolveCameraLiveWebUrl(cam)), [displayedConnectedCameras]);
	const snapshotTargetsRef = (0, import_react.useRef)(snapshotTargets);
	snapshotTargetsRef.current = snapshotTargets;
	const refreshingRef = (0, import_react.useRef)(false);
	const refreshCameraPreviews = (0, import_react.useCallback)(async (targets, background = false) => {
		if (!activeMatchId || !obsConnected || targets.length === 0) return;
		if (refreshingRef.current && background) return;
		refreshingRef.current = true;
		if (!background) setRefreshingPreviews(true);
		try {
			for (const cam of targets) {
				const primarySource = cam.obsInputName || cam.obsSceneName || cam.name;
				if (!primarySource) continue;
				const fallbacks = [cam.obsSceneName, cam.name].filter((s) => Boolean(s && s !== primarySource));
				try {
					const res = await obsStudioService.capturePreview(activeMatchId, primarySource, fallbacks);
					if (res.imageData) {
						setPreviewSnapshots((prev) => ({
							...prev,
							[cam.cameraId]: {
								imageData: res.imageData,
								capturedAt: (/* @__PURE__ */ new Date()).toLocaleTimeString()
							}
						}));
						setPreviewErrors((prev) => {
							if (!prev[cam.cameraId]) return prev;
							const copy = { ...prev };
							delete copy[cam.cameraId];
							return copy;
						});
					}
				} catch (err) {
					setPreviewErrors((prev) => ({
						...prev,
						[cam.cameraId]: extractApiError(err, "Preview unavailable")
					}));
				}
			}
		} finally {
			refreshingRef.current = false;
			if (!background) setRefreshingPreviews(false);
		}
	}, [activeMatchId, obsConnected]);
	(0, import_react.useEffect)(() => {
		if (!obsConnected || !tabVisible || snapshotTargets.length === 0) return;
		refreshCameraPreviews(snapshotTargets, true);
		const id = window.setInterval(() => {
			if (document.visibilityState === "visible" && snapshotTargetsRef.current.length > 0) refreshCameraPreviews(snapshotTargetsRef.current, true);
		}, 2500);
		return () => window.clearInterval(id);
	}, [
		obsConnected,
		tabVisible,
		snapshotTargets.length,
		refreshCameraPreviews
	]);
	(0, import_react.useEffect)(() => {
		if (!actionBanner) return;
		const t = window.setTimeout(() => setActionBanner(null), 4e3);
		return () => window.clearTimeout(t);
	}, [actionBanner]);
	const handleCutCameraLive = (0, import_react.useCallback)(async (cam) => {
		if (!activeMatchId) return;
		if (!obsConnected) {
			setActionBanner({
				type: "error",
				message: "OBS Studio is currently disconnected."
			});
			return;
		}
		try {
			setSwitchingCamId(cam.cameraId);
			setActionBanner(null);
			await obsStudioService.switchCamera(activeMatchId, cam.cameraId, false);
			setActionBanner({
				type: "success",
				message: `ON AIR: ${cam.label || cam.name}`
			});
			await refetch();
		} catch (err) {
			setActionBanner({
				type: "error",
				message: extractApiError(err, `Failed to switch ON AIR to ${cam.label || cam.name}.`)
			});
		} finally {
			setSwitchingCamId(null);
		}
	}, [
		activeMatchId,
		obsConnected,
		refetch
	]);
	const [switchingObsBroadcast, setSwitchingObsBroadcast] = (0, import_react.useState)(false);
	const prevMatchIdRef = (0, import_react.useRef)("");
	const handleOneClickSwitchObsBroadcast = (0, import_react.useCallback)(async (targetId, explicitSourceId) => {
		const id = targetId || activeMatchId;
		if (!id) return;
		const sourceId = explicitSourceId && explicitSourceId !== id ? explicitSourceId : prevMatchIdRef.current && prevMatchIdRef.current !== id ? prevMatchIdRef.current : void 0;
		try {
			setSwitchingObsBroadcast(true);
			setActionBanner(null);
			const res = await obsStudioService.switchObsMatchBroadcast(id, {
				...sourceId ? { sourceMatchId: sourceId } : {},
				keepCurrentObsScene: true,
				syncScoreboardSource: true
			});
			prevMatchIdRef.current = id;
			setActionBanner({
				type: "success",
				message: res.obsSynced ? "Switched OBS broadcast & scoreboard to this match." : res.obsNote || "Switched active OBS bridge match."
			});
			await Promise.all([refetch(), loadAssignedMatches()]);
		} catch (err) {
			setActionBanner({
				type: "error",
				message: extractApiError(err, "Failed to switch OBS broadcast match.")
			});
		} finally {
			setSwitchingObsBroadcast(false);
		}
	}, [
		activeMatchId,
		refetch,
		loadAssignedMatches
	]);
	const activeStagingMeta = (0, import_react.useMemo)(() => LAYOUT_OPTIONS.find((l) => l.type === stagingLayout) || null, [stagingLayout]);
	const handleSelectLayoutOption = (opt) => {
		if (opt.type === "SINGLE") {
			setStagingLayout(null);
			setStagedCameraIds([]);
			return;
		}
		const multiType = opt.type;
		if (displayedConnectedCameras.length < opt.requiredCount) {
			setActionBanner({
				type: "error",
				message: `${opt.label} requires ${opt.requiredCount} connected cameras (only ${displayedConnectedCameras.length} connected right now).`
			});
			return;
		}
		if (stagingLayout === multiType) {
			setStagingLayout(null);
			setStagedCameraIds([]);
			return;
		}
		setStagingLayout(multiType);
		setStagedCameraIds(displayedConnectedCameras.slice(0, opt.requiredCount).map((c) => c.cameraId));
		setActiveTab("connected");
		setActionBanner(null);
	};
	const handleTileClick = (cam) => {
		if (!stagingLayout || !activeStagingMeta) {
			handleCutCameraLive(cam);
			return;
		}
		const reqCount = Math.min(8, activeStagingMeta.requiredCount);
		setStagedCameraIds((prev) => {
			if (prev.includes(cam.cameraId)) return prev.filter((id) => id !== cam.cameraId);
			if (prev.length >= reqCount) return [...prev.slice(0, reqCount - 1), cam.cameraId];
			return [...prev, cam.cameraId];
		});
	};
	const handleApplyStagedLayout = async () => {
		if (!activeMatchId || !stagingLayout || !activeStagingMeta) return;
		if (!obsConnected) {
			setActionBanner({
				type: "error",
				message: "OBS Studio is disconnected."
			});
			return;
		}
		if (stagedCameraIds.length < activeStagingMeta.requiredCount) {
			setActionBanner({
				type: "error",
				message: `Select ${activeStagingMeta.requiredCount} connected cameras before applying ${activeStagingMeta.label}.`
			});
			return;
		}
		try {
			setApplyingLayout(true);
			setActionBanner(null);
			await obsStudioService.applyLayout(activeMatchId, {
				layoutType: stagingLayout,
				cameraIds: stagedCameraIds.slice(0, 8),
				mainCameraId: stagedCameraIds[0],
				includeScoreboardOverlay: true,
				override: false
			});
			setActionBanner({
				type: "success",
				message: `Applied ${activeStagingMeta.label} ON AIR with scoreboard overlay.`
			});
			setStagingLayout(null);
			setStagedCameraIds([]);
			await refetch();
		} catch (err) {
			setActionBanner({
				type: "error",
				message: extractApiError(err, `Failed to apply ${activeStagingMeta.label} layout.`)
			});
		} finally {
			setApplyingLayout(false);
		}
	};
	const handleQuickTransition = async (mode) => {
		if (!activeMatchId) return;
		if (!obsConnected) {
			setActionBanner({
				type: "error",
				message: "OBS Studio is disconnected."
			});
			return;
		}
		try {
			setTransitioningMode(mode);
			setActionBanner(null);
			await obsStudioService.executeTransition(activeMatchId, {
				mode,
				durationMs: mode === "fade" ? 500 : 0,
				layoutType: stagingLayout || "SINGLE",
				cameraIds: stagedCameraIds.slice(0, 8),
				mainCameraId: stagedCameraIds[0],
				includeScoreboardOverlay: true,
				override: false
			});
			setActionBanner({
				type: "success",
				message: mode === "cut" ? "Executed instant Cut to Program." : "Executed 0.5s Fade transition."
			});
			if (stagingLayout) {
				setStagingLayout(null);
				setStagedCameraIds([]);
			}
			await refetch();
		} catch (err) {
			setActionBanner({
				type: "error",
				message: extractApiError(err, "Transition failed.")
			});
		} finally {
			setTransitioningMode(null);
		}
	};
	const handleRefreshAll = async () => {
		if (!activeMatchId) return;
		setRefreshingPreviews(true);
		try {
			await obsStudioService.refreshCameras(activeMatchId).catch(() => null);
			await refetch();
			if (snapshotTargets.length > 0) await refreshCameraPreviews(snapshotTargets, false);
		} finally {
			setRefreshingPreviews(false);
		}
	};
	const handleToggleAudio = async (cam) => {
		if (!activeMatchId) return;
		const currentlyMuted = Boolean(cam.obsInputMuted ?? cam.audioMuted ?? cam.telemetry?.audioMuted);
		try {
			setMutingCamId(cam.cameraId);
			await obsStudioService.setCameraAudioMute(activeMatchId, cam.cameraId, !currentlyMuted, false);
			await refetch();
		} catch (err) {
			setActionBanner({
				type: "error",
				message: extractApiError(err, `Failed to toggle mic for ${cam.label || cam.name}.`)
			});
		} finally {
			setMutingCamId(null);
		}
	};
	const handleReconnectOfflineCamera = async (cam) => {
		if (!activeMatchId) return;
		try {
			setReconnectingCamId(cam.cameraId);
			const res = await obsStudioService.reconnectCamera(activeMatchId, cam.cameraId, false);
			setActionBanner({
				type: res.ok ? "success" : "error",
				message: `${cam.label || cam.name}: ${res.detail}`
			});
			await refetch();
		} catch (err) {
			setActionBanner({
				type: "error",
				message: extractApiError(err, `Reconnect failed for ${cam.label || cam.name}.`)
			});
		} finally {
			setReconnectingCamId(null);
		}
	};
	const handleToggleFullscreen = async () => {
		try {
			if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
			else await document.exitFullscreen();
		} catch {}
	};
	(0, import_react.useEffect)(() => {
		const onKeyDown = (e) => {
			if (stagingLayout || activeTab !== "connected") return;
			const tag = e.target?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
			if (/^[1-8]$/.test(e.key)) {
				const idx = Number(e.key) - 1;
				const targetCam = displayedConnectedCameras[idx];
				if (targetCam && obsConnected && !switchingCamId) handleCutCameraLive(targetCam);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		stagingLayout,
		activeTab,
		displayedConnectedCameras,
		obsConnected,
		switchingCamId,
		handleCutCameraLive
	]);
	const activeLayoutInObs = profile?.activeLayoutType || "SINGLE";
	const neededCount = activeStagingMeta?.requiredCount || 0;
	const canApplyLayout = Boolean(stagingLayout) && obsConnected && stagedCameraIds.length === neededCount && !applyingLayout;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-admin-theme": "dark",
		className: "h-screen w-screen overflow-hidden flex flex-col bg-[#070A10] text-slate-100 select-none",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "shrink-0 border-b border-slate-800/90 bg-[#0B0F17] px-3 py-2 flex flex-wrap items-center justify-between gap-2.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "w-8 h-8 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4" })
							}),
							matches.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									"aria-label": "Select assigned match",
									value: activeMatchId,
									onChange: (e) => {
										prevMatchIdRef.current = activeMatchId;
										setSelectedMatchId(e.target.value);
										setStickyMatchId(e.target.value);
									},
									className: "h-8 max-w-[240px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]",
									children: matches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: m.id,
										children: [m.status === "LIVE" ? "LIVE · " : "", m.matchTitle]
									}, m.id))
								}), activeMatchId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: switchingObsBroadcast,
									onClick: () => void handleOneClickSwitchObsBroadcast(activeMatchId),
									title: "1-Click Switch OBS broadcast & scoreboard to this match",
									className: "h-8 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 border border-indigo-400 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-45",
									children: [switchingObsBroadcast ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: switchingObsBroadcast ? "Switching..." : "Switch OBS" })]
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-2 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs sm:text-sm font-bold text-white truncate max-w-[240px]",
									children: studio?.match?.matchTitle || matches[0]?.matchTitle || "Broadcaster Live Desk"
								}), activeMatchId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: switchingObsBroadcast,
									onClick: () => void handleOneClickSwitchObsBroadcast(activeMatchId),
									title: "Sync OBS broadcast & scoreboard to this match",
									className: "h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-indigo-600 border border-indigo-500/45 text-indigo-200 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-45",
									children: [switchingObsBroadcast ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: switchingObsBroadcast ? "Syncing..." : "Sync OBS" })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-mono font-bold border whitespace-nowrap shrink-0 ${obsConnected ? "bg-emerald-950/70 text-emerald-300 border-emerald-500/40" : "bg-red-950/60 text-red-300 border-red-500/40"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full ${obsConnected ? "bg-emerald-400" : "bg-red-400"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: obsConnected ? "OBS LIVE" : "OBS OFFLINE" })]
							}),
							profile?.obsStreamActive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-600 text-white font-mono text-[10px] font-extrabold whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3 h-3" }), "ON AIR"]
							})
						]
					}),
					activeMatchId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							role: "group",
							"aria-label": "Broadcast Layout Selector",
							className: "inline-flex flex-wrap items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800 gap-0.5",
							children: LAYOUT_OPTIONS.map((opt) => {
								const Icon = opt.icon;
								const isStagingThis = opt.type === "SINGLE" ? stagingLayout === null : stagingLayout === opt.type;
								const isLiveInObs = activeLayoutInObs === opt.type && obsConnected;
								const insufficient = opt.type !== "SINGLE" && displayedConnectedCameras.length < opt.requiredCount;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => handleSelectLayoutOption(opt),
									title: opt.type === "SINGLE" ? "1-Click Camera Live Switch Mode" : `${opt.label} — Select ${opt.requiredCount} cameras then click Apply`,
									className: `h-8 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${isStagingThis ? "bg-purple-600 text-white shadow" : insufficient ? "text-slate-600 hover:text-slate-400" : isLiveInObs ? "bg-slate-800 text-emerald-300 border border-emerald-500/40" : "text-slate-300 hover:bg-slate-800/80 hover:text-white"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label })]
								}, opt.type);
							})
						}), stagingLayout && activeStagingMeta && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex flex-wrap items-center gap-1.5 pl-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "px-2 py-1 rounded-md bg-purple-500/15 border border-purple-400/40 text-purple-200 font-mono tabular-nums text-[11px] font-bold whitespace-nowrap",
									children: [
										stagedCameraIds.length,
										"/",
										neededCount,
										" Selected"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !canApplyLayout || transitioningMode !== null,
									onClick: () => void handleApplyStagedLayout(),
									className: "h-8 px-3.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shadow",
									children: [applyingLayout ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: applyingLayout ? "Applying..." : "Apply" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !canApplyLayout || transitioningMode !== null,
									onClick: () => void handleQuickTransition("cut"),
									title: "Instant Cut",
									className: "h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-3 h-3 text-purple-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cut" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: !canApplyLayout || transitioningMode !== null,
									onClick: () => void handleQuickTransition("fade"),
									title: "0.5s Fade Transition",
									className: "h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "0.5s" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setStagingLayout(null);
										setStagedCameraIds([]);
									},
									className: "h-8 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-semibold whitespace-nowrap",
									children: "Cancel"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 shrink-0",
						children: [
							activeMatchId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "switch",
								"aria-checked": autoFitEnabled,
								onClick: () => setAutoFitEnabled((v) => !v),
								title: "Toggle Auto Fit (Aspect Ratio)",
								className: `hidden md:inline-flex h-8 px-2.5 items-center gap-1.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${autoFitEnabled ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300" : "bg-slate-900 border-slate-700 text-slate-300"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-2 h-2 rounded-full ${autoFitEnabled ? "bg-emerald-400" : "bg-slate-500"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto Fit" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "tablist",
								"aria-label": "Camera Connection Status Tabs",
								className: "inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": activeTab === "connected",
									onClick: () => setActiveTab("connected"),
									className: `h-7 px-2.5 rounded-md text-[11px] font-bold tabular-nums whitespace-nowrap transition-colors ${activeTab === "connected" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"}`,
									children: [
										"Connected (",
										displayedConnectedCameras.length,
										connectedCameras.length > 8 ? `/8` : "",
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": activeTab === "disconnected",
									onClick: () => setActiveTab("disconnected"),
									className: `h-7 px-2.5 rounded-md text-[11px] font-bold tabular-nums whitespace-nowrap transition-colors ${activeTab === "disconnected" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"}`,
									children: [
										"Offline (",
										disconnectedCameras.length,
										")"
									]
								})]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void handleRefreshAll(),
								disabled: refreshingPreviews || !activeMatchId,
								title: "Refresh live camera feeds",
								"aria-label": "Refresh live camera feeds",
								className: "h-8 w-8 inline-flex items-center justify-center rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${refreshingPreviews ? "animate-spin" : ""}` })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void handleToggleFullscreen(),
								title: isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen",
								"aria-label": isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen",
								className: "hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800",
								children: isFullscreen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minimize2, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" })
							}),
							adminUser && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden xl:inline text-[11px] font-mono text-slate-400 max-w-[130px] truncate",
								children: adminUser.name
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: logoutAdmin,
								"aria-label": "Sign Out",
								className: "h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-semibold whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline",
									children: "Sign Out"
								})]
							})
						]
					})
				]
			}),
			(actionBanner || liveErrorToast || studioError || matchListError) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "shrink-0 px-3 pt-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 ${actionBanner?.type === "success" ? "bg-emerald-950/70 border-emerald-500/40 text-emerald-200" : "bg-red-950/75 border-red-500/50 text-red-200"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: actionBanner?.message || liveErrorToast || studioError || matchListError
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setActionBanner(null);
							clearLiveErrorToast();
						},
						className: "text-[11px] underline shrink-0",
						children: "Dismiss"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex-1 min-h-0 p-2.5 sm:p-3 overflow-hidden flex flex-col",
				children: loadingMatches || activeMatchId && loadingStudio && !studio ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm font-semibold text-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-4 h-4 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading assigned broadcast cameras..." })]
					})
				}) : !activeMatchId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 flex flex-col items-center justify-center text-center gap-3 p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-6 h-6 text-slate-400" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1 max-w-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-base font-bold text-white",
								children: "No Match Assigned Yet"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-400",
								children: "Ask your Super Admin or Tournament Organizer to assign your Broadcaster account to an upcoming or live match."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void loadAssignedMatches(),
							className: "h-9 px-4 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Check Again" })]
						})
					]
				}) : activeTab === "connected" ? displayedConnectedCameras.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 flex flex-col items-center justify-center text-center gap-3 p-6",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-6 h-6 text-amber-400" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1 max-w-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-base font-bold text-white",
								children: "No Connected Cameras Online"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-400",
								children: disconnectedCameras.length > 0 ? `${disconnectedCameras.length} configured camera(s) are currently offline. Check the Offline tab or wait for camera feeds to connect.` : "No cameras are configured for this match yet."
							})]
						}),
						disconnectedCameras.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setActiveTab("disconnected"),
							className: "h-9 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold",
							children: [
								"View Offline Cameras (",
								disconnectedCameras.length,
								")"
							]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `flex-1 min-h-0 grid gap-2.5 sm:gap-3 ${resolveGridLayoutClass(displayedConnectedCameras.length)}`,
					children: displayedConnectedCameras.map((cam, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConnectedCameraTile, {
						cam,
						index: idx,
						inProgram: isCameraInProgram(cam, profile, obsConnected),
						stagingMode: stagingLayout,
						slotIndex: stagedCameraIds.indexOf(cam.cameraId),
						isPipLayout: stagingLayout === "PIP",
						isSwitching: switchingCamId === cam.cameraId,
						isMuting: mutingCamId === cam.cameraId,
						obsConnected,
						autoFitEnabled,
						tileSpanClass: resolveTileSpanClass(displayedConnectedCameras.length, idx),
						snapshot: previewSnapshots[cam.cameraId],
						previewError: previewErrors[cam.cameraId],
						stream: overlayStream,
						score: overlayScore,
						overlayConfig,
						graphicsState,
						matchId: activeMatchId,
						activeEventItem,
						isEventExiting,
						eventPhase,
						onTileClick: handleTileClick,
						onToggleAudio: (target) => void handleToggleAudio(target)
					}, cam.cameraId))
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 min-h-0 overflow-y-auto",
					children: disconnectedCameras.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "h-full flex flex-col items-center justify-center text-center gap-2 p-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-7 h-7 text-emerald-400" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-bold text-white",
								children: "All Configured Cameras Are Connected"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActiveTab("connected"),
								className: "mt-1 h-8 px-3.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold",
								children: "Back to Connected Cameras"
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3",
						children: disconnectedCameras.map((cam) => {
							const badge = resolveSourceBadge(cam);
							const isReconnecting = reconnectingCamId === cam.cameraId;
							const statusLabel = cam.mediamtxRevoked ? "REVOKED" : cam.status || "DISCONNECTED";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-800 bg-[#0B0F17] p-4 flex flex-col justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono tabular-nums text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300",
												children: ["CAM ", cam.cameraNumber]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `font-mono text-[10px] font-bold px-2 py-0.5 rounded ${statusLabel === "ERROR" || statusLabel === "REVOKED" ? "bg-red-950/90 text-red-300 border border-red-500/40" : "bg-slate-900 text-slate-400 border border-slate-700"}`,
												children: statusLabel
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-bold text-white truncate",
											children: cam.label || cam.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${badge.badgeClass}`,
												children: badge.label
											}), cam.resolution && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] font-mono text-slate-400",
												children: cam.resolution
											})]
										})] }),
										cam.lastError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-red-300 bg-red-950/40 border border-red-900/50 rounded px-2 py-1 truncate",
											children: cam.lastError
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-slate-500",
										children: "Offline — unavailable for ON AIR"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isReconnecting || !obsConnected,
										onClick: () => void handleReconnectOfflineCamera(cam),
										className: "h-7 px-2.5 inline-flex items-center gap-1 rounded bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-200 text-[11px] font-semibold disabled:opacity-40 whitespace-nowrap",
										children: [isReconnecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3 animate-spin text-[#EA580C]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlugZap, { className: "w-3 h-3 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Check" })]
									})]
								})]
							}, cam.cameraId);
						})
					})
				})
			})
		]
	});
}
export { BroadcasterStudioPage };
