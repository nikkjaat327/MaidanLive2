import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Dt as Radio, O as TriangleAlert, Qi as Activity, ci as ChevronDown, i as Youtube, o as Wifi, pt as Server, s as WifiOff } from "./icons-vendor-BrH_wgPl.js";
import { kt as useOnlineStatus } from "./index-DPk2Ckn0.js";
import { o as retainStreamRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/broadcast/StreamStatusIndicator.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function deriveStreamConnectivity(params) {
	const { isOnline, socketConnected, resyncing = false, stream, liveSnapshot, playerSignal } = params;
	const provider = stream.activeStreamingProvider || stream.streamingProvider || "youtube";
	const mediamtxPublishStatus = liveSnapshot?.mediamtxPublishStatus || stream.mediamtxPublishStatus || "IDLE";
	const streamHealth = liveSnapshot?.streamHealth || stream.streamHealth;
	const latencyMs = typeof liveSnapshot?.latencyMs === "number" ? liveSnapshot.latencyMs : typeof streamHealth?.latencyMs === "number" && streamHealth.latencyMs > 0 ? streamHealth.latencyMs : null;
	const checkedAt = streamHealth?.checkedAt || liveSnapshot?.lastEventAt || null;
	if (!isOnline) return {
		status: "Offline",
		reason: "Device network connection lost",
		provider,
		mediamtxPublishStatus,
		latencyMs,
		checkedAt
	};
	if (stream.status === "ENDED") return {
		status: "Offline",
		reason: "Broadcast has ended",
		provider,
		mediamtxPublishStatus,
		latencyMs,
		checkedAt
	};
	if (provider === "mediamtx") {
		if (mediamtxPublishStatus === "OFFLINE" || mediamtxPublishStatus === "ERROR" || streamHealth && streamHealth.checkedAt && streamHealth.ok === false && ["OFFLINE", "ERROR"].includes(streamHealth.status)) return {
			status: "Offline",
			reason: streamHealth?.detail || "MediaMTX stream publisher is offline",
			provider,
			mediamtxPublishStatus,
			latencyMs,
			checkedAt
		};
		if (playerSignal === "error") return {
			status: "Offline",
			reason: "MediaMTX playback unreachable",
			provider,
			mediamtxPublishStatus,
			latencyMs,
			checkedAt
		};
		if (!socketConnected || resyncing || playerSignal === "buffering" || playerSignal === "reconnecting" || mediamtxPublishStatus === "IDLE" || latencyMs !== null && latencyMs > 2500) return {
			status: "Degraded",
			reason: !socketConnected ? "Live telemetry reconnecting" : resyncing ? "Syncing latest score..." : playerSignal === "reconnecting" || playerSignal === "buffering" ? "Video stream buffering or reconnecting" : latencyMs !== null && latencyMs > 2500 ? `High MediaMTX ingest latency (${latencyMs}ms)` : "Awaiting encoder / MediaMTX health confirmation",
			provider,
			mediamtxPublishStatus,
			latencyMs,
			checkedAt
		};
		return {
			status: "Healthy",
			reason: streamHealth?.detail || "MediaMTX feed publishing & live sync active",
			provider,
			mediamtxPublishStatus,
			latencyMs,
			checkedAt
		};
	}
	if ((liveSnapshot?.youtubeStreamStatus || stream.youtubeStreamStatus) === "UNAVAILABLE" || playerSignal === "error") return {
		status: "Offline",
		reason: streamHealth?.detail || "YouTube stream unavailable",
		provider,
		mediamtxPublishStatus,
		latencyMs,
		checkedAt
	};
	if (!socketConnected || resyncing || playerSignal === "buffering" || playerSignal === "reconnecting" || latencyMs !== null && latencyMs > 3e3) return {
		status: "Degraded",
		reason: !socketConnected ? "Real-time score socket reconnecting" : resyncing ? "Syncing latest score..." : "Video buffering or high latency",
		provider,
		mediamtxPublishStatus,
		latencyMs,
		checkedAt
	};
	return {
		status: "Healthy",
		reason: streamHealth?.detail || "Live stream & real-time telemetry connected",
		provider,
		mediamtxPublishStatus,
		latencyMs,
		checkedAt
	};
}
var StreamStatusIndicator = (0, import_react.memo)(function StreamStatusIndicator({ stream, socketConnected: socketConnectedProp, resyncing = false, playerSignal, variant = "badge", dark = false, className = "" }) {
	const isOnline = useOnlineStatus();
	const [liveSnapshot, setLiveSnapshot] = (0, import_react.useState)(null);
	const [internalSocketConnected, setInternalSocketConnected] = (0, import_react.useState)(() => {
		try {
			return getSocketClient().connected;
		} catch {
			return false;
		}
	});
	const [detailsOpen, setDetailsOpen] = (0, import_react.useState)(false);
	const socketConnected = socketConnectedProp !== void 0 ? socketConnectedProp : internalSocketConnected;
	(0, import_react.useEffect)(() => {
		const streamId = stream.id || stream._id;
		if (!streamId) return;
		let mounted = true;
		const socket = getSocketClient();
		setInternalSocketConnected(socket.connected);
		const releaseStream = retainStreamRoom(streamId);
		const onConnect = () => {
			if (mounted) setInternalSocketConnected(true);
		};
		const onDisconnect = () => {
			if (mounted) setInternalSocketConnected(false);
		};
		const onMediaMTXStatus = (payload) => {
			if (!mounted || payload?.streamId !== streamId) return;
			setLiveSnapshot({
				mediamtxPublishStatus: payload.mediamtxPublishStatus,
				youtubeStreamStatus: payload.youtubeStreamStatus,
				streamHealth: payload.streamHealth,
				latencyMs: payload.latencyMs,
				lastEventAt: payload.checkedAt || (/* @__PURE__ */ new Date()).toISOString()
			});
		};
		const onProviderChanged = (payload) => {
			if (!mounted || payload?.streamId !== streamId) return;
			setLiveSnapshot((prev) => ({
				...prev,
				lastEventAt: payload.switchedAt || (/* @__PURE__ */ new Date()).toISOString()
			}));
		};
		socket.on("connect", onConnect);
		socket.on("disconnect", onDisconnect);
		socket.on("mediamtx:status_changed", onMediaMTXStatus);
		socket.on("stream:health_updated", onMediaMTXStatus);
		socket.on("streaming_provider_changed", onProviderChanged);
		return () => {
			mounted = false;
			releaseStream();
			socket.off("connect", onConnect);
			socket.off("disconnect", onDisconnect);
			socket.off("mediamtx:status_changed", onMediaMTXStatus);
			socket.off("stream:health_updated", onMediaMTXStatus);
			socket.off("streaming_provider_changed", onProviderChanged);
		};
	}, [stream.id, stream._id]);
	(0, import_react.useEffect)(() => {
		setLiveSnapshot(null);
		setDetailsOpen(false);
	}, [stream.id, stream._id]);
	const assessment = (0, import_react.useMemo)(() => deriveStreamConnectivity({
		isOnline,
		socketConnected,
		resyncing,
		stream,
		liveSnapshot,
		playerSignal
	}), [
		isOnline,
		socketConnected,
		resyncing,
		stream,
		liveSnapshot,
		playerSignal
	]);
	const toneClasses = assessment.status === "Healthy" ? dark ? "bg-slate-950/85 border-emerald-500/40 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-800" : assessment.status === "Degraded" ? dark ? "bg-slate-950/85 border-amber-500/50 text-amber-300" : "bg-amber-50 border-amber-300 text-amber-900" : dark ? "bg-red-950/90 border-red-500/50 text-red-200" : "bg-red-50 border-red-200 text-red-800";
	const dotClass = assessment.status === "Healthy" ? "bg-emerald-400" : assessment.status === "Degraded" ? "bg-amber-400 animate-pulse" : "bg-red-500";
	const StatusIcon = assessment.status === "Healthy" ? Wifi : assessment.status === "Degraded" ? TriangleAlert : WifiOff;
	if (variant === "detailed") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `rounded-xl border p-3.5 text-xs ${toneClasses} ${className}`,
		role: "status",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 font-semibold",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-2 w-2 rounded-full ${dotClass}` }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusIcon, { className: "w-4 h-4" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Stream Status: ", assessment.status] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1 opacity-80 font-normal",
							children: ["· ", assessment.provider === "mediamtx" ? "MediaMTX" : "YouTube"]
						})
					]
				}), assessment.latencyMs !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-mono tabular-nums font-semibold",
					children: [assessment.latencyMs, "ms"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 opacity-85",
				children: assessment.reason
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] opacity-80",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Socket: ", !socketConnected ? "Reconnecting" : resyncing ? "Syncing" : "Connected"] }),
					assessment.provider === "mediamtx" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["MediaMTX Ingest: ", assessment.mediamtxPublishStatus] }),
					assessment.checkedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Updated: ", new Date(assessment.checkedAt).toLocaleTimeString()] })
				]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative inline-flex ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => setDetailsOpen((o) => !o),
			title: `${assessment.status}: ${assessment.reason}`,
			"aria-expanded": detailsOpen,
			"aria-label": `Stream connectivity ${assessment.status}: ${assessment.reason}`,
			className: `pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] sm:text-[11px] font-semibold backdrop-blur-md transition cursor-pointer ${toneClasses}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-1.5 w-1.5 rounded-full shrink-0 ${dotClass}` }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusIcon, { className: "w-3 h-3 shrink-0" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: !socketConnected ? "Reconnecting" : resyncing ? "Syncing..." : assessment.status }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "opacity-70 hidden sm:inline",
					children: ["· ", assessment.provider === "mediamtx" ? "MediaMTX" : "YouTube"]
				}),
				assessment.latencyMs !== null && assessment.status !== "Offline" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "hidden md:inline font-mono tabular-nums opacity-75",
					children: [assessment.latencyMs, "ms"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-3 h-3 opacity-60 transition-transform ${detailsOpen ? "rotate-180" : ""}` })
			]
		}), detailsOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `pointer-events-auto absolute left-0 top-full mt-1.5 z-50 w-64 rounded-xl border p-3 shadow-xl text-[11px] ${dark ? "bg-slate-950/95 border-slate-700 text-slate-200" : "bg-white border-slate-200 text-slate-800"}`,
			role: "status",
			"aria-live": "polite",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 pb-2 border-b border-current/10",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: assessment.status })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "inline-flex items-center gap-1 font-semibold uppercase tracking-wide text-[10px]",
						children: assessment.provider === "mediamtx" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "w-3 h-3 text-orange-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "MediaMTX" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Youtube, { className: "w-3 h-3 text-red-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "YouTube" })] })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 leading-relaxed opacity-90",
					children: assessment.reason
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "mt-2.5 space-y-1 text-[10px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "opacity-65",
								children: "Network"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "font-semibold",
								children: isOnline ? "Online" : "Offline"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "opacity-65",
								children: "Live Socket"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
								className: "font-semibold inline-flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-2.5 h-2.5" }), socketConnected ? "Connected" : "Reconnecting"]
							})]
						}),
						assessment.provider === "mediamtx" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "opacity-65",
								children: "MediaMTX Feed"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "font-mono font-semibold",
								children: assessment.mediamtxPublishStatus
							})]
						}),
						assessment.latencyMs !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "opacity-65",
								children: "Probe Latency"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
								className: "font-mono font-semibold tabular-nums",
								children: [assessment.latencyMs, "ms"]
							})]
						}),
						assessment.checkedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
								className: "opacity-65",
								children: "Last Event"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
								className: "font-mono tabular-nums",
								children: new Date(assessment.checkedAt).toLocaleTimeString()
							})]
						})
					]
				})
			]
		})]
	});
});
export { StreamStatusIndicator as t };
