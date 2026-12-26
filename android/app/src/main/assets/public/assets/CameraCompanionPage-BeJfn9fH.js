import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cr as ExternalLink, Dt as Radio, Mi as BatteryCharging, O as TriangleAlert, Qi as Activity, Z as Smartphone, bn as Lock, kt as Power, mi as Camera, nn as Mic, o as Wifi, ot as ShieldCheck, pr as FlipHorizontal, rn as MicOff, wt as RefreshCw, yt as RotateCw } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, f as useSearchParams, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as obsStudioService } from "./obsStudioService-ijHJN0cB.js";
import { p as extractApiError, w as resolveApiUrl } from "./httpClient-DDeKIgOY.js";
import { r as isolateVdoPushUrl } from "./obsTransformGeometry-DYAAJzno.js";
// src/pages/broadcast/CameraCompanionPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function readNetworkType() {
	if (typeof navigator === "undefined") return "";
	const conn = navigator.connection;
	return conn?.effectiveType || conn?.type || "";
}
function readViewportOrientation() {
	if (typeof window === "undefined") return {
		deviceOrientation: "landscape-primary",
		orientationAngle: 0,
		viewportWidth: 1280,
		viewportHeight: 720,
		isLandscape: true
	};
	const vw = Math.round(window.innerWidth || 0);
	const vh = Math.round(window.innerHeight || 0);
	const rawType = window.screen?.orientation?.type || "";
	const angle = Number(window.screen?.orientation?.angle ?? (vw >= vh ? 90 : 0));
	const isLandscape = rawType ? rawType.toLowerCase().includes("landscape") : vw >= vh;
	return {
		deviceOrientation: rawType || (isLandscape ? "landscape-primary" : "portrait-primary"),
		orientationAngle: Number.isFinite(angle) ? angle : 0,
		viewportWidth: vw,
		viewportHeight: vh,
		isLandscape
	};
}
function CameraCompanionPage() {
	const { cameraDocId } = useParams();
	const [searchParams] = useSearchParams();
	const token = (searchParams.get("token") || "").trim();
	const [data, setData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [facingMode, setFacingMode] = (0, import_react.useState)("environment");
	const [audioMuted, setAudioMuted] = (0, import_react.useState)(false);
	const [streamingActive, setStreamingActive] = (0, import_react.useState)(false);
	const [embedVdoFrame, setEmbedVdoFrame] = (0, import_react.useState)(false);
	const [lastHeartbeatAt, setLastHeartbeatAt] = (0, import_react.useState)(null);
	const [batteryLevel, setBatteryLevel] = (0, import_react.useState)(null);
	const [batteryCharging, setBatteryCharging] = (0, import_react.useState)(null);
	const [networkType, setNetworkType] = (0, import_react.useState)(readNetworkType());
	const [orientationState, setOrientationState] = (0, import_react.useState)(() => readViewportOrientation());
	const [orientationLockMsg, setOrientationLockMsg] = (0, import_react.useState)(null);
	const loadConfig = (0, import_react.useCallback)(async () => {
		if (!cameraDocId || !token) {
			setError("Missing camera ID or scoped connection token in the link.");
			setLoading(false);
			return;
		}
		try {
			setLoading(true);
			setError(null);
			const res = await obsStudioService.getCameraCompanionConfig(cameraDocId, token);
			setData(res);
			setFacingMode(res.camera.facingMode || "environment");
			setAudioMuted(Boolean(res.camera.audioMuted));
		} catch (err) {
			setError(extractApiError(err, "Invalid, revoked, or expired camera companion link."));
		} finally {
			setLoading(false);
		}
	}, [cameraDocId, token]);
	(0, import_react.useEffect)(() => {
		loadConfig();
	}, [loadConfig]);
	(0, import_react.useEffect)(() => {
		let mounted = true;
		const nav = navigator;
		if (typeof nav.getBattery === "function") nav.getBattery().then((bat) => {
			if (!mounted) return;
			const sync = () => {
				setBatteryLevel(Math.round(bat.level * 100));
				setBatteryCharging(bat.charging);
			};
			sync();
			bat.addEventListener?.("levelchange", sync);
			bat.addEventListener?.("chargingchange", sync);
		}).catch(() => {});
		const syncOrientation = () => {
			setOrientationState(readViewportOrientation());
		};
		window.addEventListener("resize", syncOrientation);
		window.addEventListener("orientationchange", syncOrientation);
		try {
			window.screen?.orientation?.addEventListener?.("change", syncOrientation);
		} catch {}
		const interval = window.setInterval(() => {
			setNetworkType(readNetworkType());
			setOrientationState(readViewportOrientation());
		}, 5e3);
		return () => {
			mounted = false;
			window.clearInterval(interval);
			window.removeEventListener("resize", syncOrientation);
			window.removeEventListener("orientationchange", syncOrientation);
			try {
				window.screen?.orientation?.removeEventListener?.("change", syncOrientation);
			} catch {}
		};
	}, []);
	const pushHeartbeat = (0, import_react.useCallback)(async (status, errMsg = "", overrideMuted) => {
		if (!cameraDocId || !token) return;
		try {
			const res = await obsStudioService.sendCameraHeartbeat(cameraDocId, token, {
				status,
				facingMode,
				...errMsg ? { error: errMsg } : {},
				telemetry: {
					networkType,
					batteryLevel,
					batteryCharging,
					resolutionActual: data?.camera.resolution || "",
					fpsActual: data?.camera.fps || null,
					audioMuted: overrideMuted !== void 0 ? overrideMuted : audioMuted,
					deviceOrientation: orientationState.deviceOrientation,
					orientationAngle: orientationState.orientationAngle,
					viewportWidth: orientationState.viewportWidth,
					viewportHeight: orientationState.viewportHeight
				}
			});
			setLastHeartbeatAt(res.lastHeartbeatAt || (/* @__PURE__ */ new Date()).toISOString());
		} catch {}
	}, [
		cameraDocId,
		token,
		facingMode,
		networkType,
		batteryLevel,
		batteryCharging,
		audioMuted,
		orientationState.deviceOrientation,
		orientationState.orientationAngle,
		orientationState.viewportWidth,
		orientationState.viewportHeight,
		data?.camera.resolution,
		data?.camera.fps
	]);
	(0, import_react.useEffect)(() => {
		if (!streamingActive) return;
		pushHeartbeat("CONNECTED");
		const timer = window.setInterval(() => {
			pushHeartbeat("CONNECTED");
		}, 1e4);
		const onBeforeUnload = () => {
			if (!cameraDocId || !token || typeof navigator.sendBeacon !== "function") return;
			const body = new Blob([JSON.stringify({
				token,
				status: "DISCONNECTED",
				facingMode
			})], { type: "application/json" });
			navigator.sendBeacon(resolveApiUrl(`/obs/camera-connect/${cameraDocId}/heartbeat`), body);
		};
		window.addEventListener("beforeunload", onBeforeUnload);
		return () => {
			window.clearInterval(timer);
			window.removeEventListener("beforeunload", onBeforeUnload);
		};
	}, [
		streamingActive,
		pushHeartbeat,
		cameraDocId,
		token,
		facingMode
	]);
	const includeCameraSelection = Boolean(data?.camera.vdoCameraSelectionEnabled);
	const effectivePushUrl = (0, import_react.useMemo)(() => {
		const raw = data?.camera.vdoPushUrl || data?.camera.connectionUrl || "";
		if (!raw) return "";
		try {
			const isolated = isolateVdoPushUrl(raw, { includeCameraSelection });
			const u = new URL(isolated);
			if (u.hostname.toLowerCase().includes("vdo.ninja")) {
				u.searchParams.delete("facingmode");
				u.searchParams.delete("facing");
				if (includeCameraSelection) u.searchParams.set("videodevice", facingMode === "user" ? "front" : "back");
				else u.searchParams.delete("videodevice");
				if (audioMuted) u.searchParams.set("mute", "1");
				else u.searchParams.delete("mute");
			}
			return u.toString();
		} catch {
			return raw;
		}
	}, [
		data?.camera.vdoPushUrl,
		data?.camera.connectionUrl,
		includeCameraSelection,
		facingMode,
		audioMuted
	]);
	async function handleLockLandscape() {
		setOrientationLockMsg(null);
		try {
			const orientationApi = window.screen?.orientation;
			if (orientationApi && typeof orientationApi.lock === "function") {
				await orientationApi.lock("landscape");
				setOrientationState(readViewportOrientation());
				setOrientationLockMsg("Landscape orientation locked.");
				return;
			}
			setOrientationLockMsg("Browser orientation lock is unavailable here (common on iOS Safari). Rotate your phone sideways and enable Landscape in Control Center.");
		} catch {
			setOrientationLockMsg("Could not auto-lock orientation in this mobile browser. Turn phone sideways and ensure Portrait Orientation Lock is OFF.");
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 safe-pt safe-pb",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-xl mx-auto space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3 border-b border-slate-800 pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-10 h-10 rounded-xl bg-[#EA580C]/20 border border-[#EA580C]/40 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: "w-5 h-5 text-[#EA580C]" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-mono font-bold uppercase tracking-wider text-[#EA580C]",
							children: "MaidanLive Field Camera"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-lg font-bold text-white truncate",
							children: data?.camera ? `${data.camera.name} · ${data.camera.label}` : "Smartphone Camera Setup"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border shrink-0 ${streamingActive ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" : "bg-slate-900 text-slate-400 border-slate-700"}`,
					children: streamingActive ? "TRANSMITTING" : "STANDBY"
				})]
			}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-6 rounded-xl border border-slate-800 bg-slate-900 text-xs text-slate-400",
				children: "Verifying camera token & loading match production profile..."
			}) : error || !data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 rounded-xl border border-red-500/40 bg-red-500/10 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-sm font-bold text-red-300",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Camera Link Invalid or Revoked" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-red-200",
						children: error
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: loadConfig,
						className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white border border-slate-700 rounded-lg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Retry" })]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3",
					children: [
						data.match && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-semibold uppercase tracking-wider text-slate-400",
								children: data.match.tournamentName || data.match.gameName || "Live Match"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-bold text-white",
								children: data.match.matchTitle
							}),
							(data.camera.broadcastSessionId || data.camera.pushTokenExpiresAt) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] font-mono text-slate-400 mt-1",
								children: [data.camera.broadcastSessionId ? `Session: ${data.camera.broadcastSessionId} · ` : "", data.camera.pushTokenExpiresAt ? `Link expires ${new Date(data.camera.pushTokenExpiresAt).toLocaleString()}` : ""]
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-xs font-mono",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2 rounded-lg bg-slate-950 border border-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400",
										children: "PROFILE"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-white font-bold mt-0.5",
										children: data.camera.resolution
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2 rounded-lg bg-slate-950 border border-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400",
										children: "FPS / RATE"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-white font-bold mt-0.5",
										children: [
											data.camera.fps,
											"fps · ",
											data.camera.bitrateKbps,
											"k"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2 rounded-lg bg-slate-950 border border-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400",
										children: "BATTERY"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-white font-bold mt-0.5 flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BatteryCharging, { className: "w-3.5 h-3.5 text-emerald-400" }), batteryLevel != null ? `${batteryLevel}%` : "N/A"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2 rounded-lg bg-slate-950 border border-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-slate-400",
										children: "NETWORK"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-white font-bold mt-0.5 flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5 text-blue-400" }), networkType ? networkType.toUpperCase() : "Online"]
									})]
								})
							]
						}),
						lastHeartbeatAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-mono text-emerald-400 flex items-center gap-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5" }),
								"Last Studio Heartbeat: ",
								new Date(lastHeartbeatAt).toLocaleTimeString()
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-bold uppercase tracking-wider text-slate-200",
									children: "Phone Lens & Stream Control"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											const nextMuted = !audioMuted;
											setAudioMuted(nextMuted);
											if (streamingActive) pushHeartbeat("CONNECTED", "", nextMuted);
										},
										className: `min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg ${audioMuted ? "bg-red-500/15 border-red-500/40 text-red-300" : "bg-slate-950 border-slate-700 text-slate-200 hover:bg-slate-800"}`,
										children: [audioMuted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: audioMuted ? "Mic Muted" : "Mic Live" })]
									}),
									includeCameraSelection ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setFacingMode((prev) => prev === "environment" ? "user" : "environment"),
										className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-950 border border-slate-700 rounded-lg hover:bg-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Lens: ", facingMode === "environment" ? "Rear Main" : "Front Selfie"] })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-950 border border-slate-800 text-slate-300 rounded-lg",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Switch Camera Inside VDO.Ninja" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleLockLandscape,
										className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-950 border border-slate-700 rounded-lg hover:bg-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lock Landscape" })]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${orientationState.isLandscape ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-200" : "bg-amber-500/15 border-amber-500/40 text-amber-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCw, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: orientationState.isLandscape ? "Landscape Ready (16:9)" : "Portrait Detected — Rotate Phone Sideways for Fullscreen 16:9" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-[11px] opacity-85",
								children: [
									orientationState.viewportWidth,
									"×",
									orientationState.viewportHeight,
									" · ",
									orientationState.orientationAngle,
									"°"
								]
							})]
						}),
						orientationLockMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-amber-300 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2",
							children: orientationLockMsg
						}),
						!data.camera.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-xs text-amber-300",
							children: "This camera is currently marked disabled in MaidanLive Studio. Ask the broadcast director to enable it."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [!streamingActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setStreamingActive(true);
									setEmbedVdoFrame(true);
								},
								className: "min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#EA580C] rounded-xl hover:bg-orange-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Start Camera Feed & Heartbeat" })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setStreamingActive(false);
									setEmbedVdoFrame(false);
									pushHeartbeat("DISCONNECTED");
								},
								className: "min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-red-600 rounded-xl hover:bg-red-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Power, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Stop Camera Feed" })]
							}), effectivePushUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: effectivePushUrl,
								target: "_blank",
								rel: "noopener noreferrer",
								onClick: () => setStreamingActive(true),
								className: "min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-100 bg-slate-950 border border-slate-700 rounded-xl hover:bg-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Fullscreen VDO.Ninja Tab" })]
							})]
						}),
						embedVdoFrame && effectivePushUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-2 border-t border-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-[11px] text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Embedded VDO.Ninja Camera Transport" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setEmbedVdoFrame(false),
									className: "text-slate-300 underline",
									children: "Hide Frame"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
								src: effectivePushUrl,
								title: `Camera ${data.camera.cameraNumber} Feed`,
								allow: "camera; microphone; autoplay; fullscreen",
								className: "w-full h-[380px] rounded-xl border border-slate-700 bg-black"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400 space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-semibold text-slate-200 flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Ground Broadcast Checklist" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "list-disc list-inside space-y-1 text-[11px]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Rotate your phone to ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "landscape orientation" }),
								" before tapping Start."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Keep this tab open in foreground so studio heartbeat & battery telemetry stay live." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"If video freezes on slow 4G, ask the producer to enable ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Low-Bandwidth Mode" }),
								" on your camera."
							] })
						]
					})]
				})
			] })]
		})
	});
}
export { CameraCompanionPage };
