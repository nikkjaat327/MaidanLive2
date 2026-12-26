import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cn as LoaderCircle, Cr as ExternalLink, Dt as Radio, E as Tv, Hi as ArrowLeftRight, Ir as Copy, O as TriangleAlert, Q as SlidersHorizontal, Qi as Activity, Sr as EyeOff, Zr as CircleStop, Zt as Monitor, f as Video, ht as Search, i as Youtube, j as Trash2, pt as Server, q as SquarePlay, ri as CircleCheck, wt as RefreshCw, xr as Eye, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as liveStreamService } from "./liveStreamService-DA9mJbO2.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as extractYouTubeVideoId } from "./youtube-9rLgtghM.js";
import { i as isMatchPreparedDraft, r as hasStreamOutputReady } from "./broadcastWorkflow-DFaWK312.js";
import { t as StreamStatusIndicator } from "./StreamStatusIndicator-CROSjz_2.js";
import { t as MatchSetupFormModal } from "./MatchSetupFormModal-Cs0aM-u4.js";
import { A as EmptyState, Fr as dispatchTabChangedEvent, Lr as useLiveMonitor, Nr as usePullToRefresh, Ot as useStreamsListQuery, P as TableSkeleton, St as useVenuesListQuery, Tt as useTournamentsListQuery, d as Modal, it as useTeamsListQuery, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CIjgxyrO.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { a as setStickyMatchId, r as getStickyMatchId } from "./activeMatchSelection-C0xs_aRD.js";
import { i as retainFeedRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
// src/components/streaming/YouTubePlayer.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var VALID_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
/**
* Isolated memoized YouTube Live/Replay player.
* Re-renders ONLY when videoId, title, autoplay, bare, startSeconds, or jumpKey changes —
* score updates NEVER reload, interrupt, or restart the video stream.
*/
var YouTubePlayer = import_react.memo(function YouTubePlayer({ videoId, title = "MaidanLive YouTube Stream", autoplay = false, bare = false, startSeconds = null, jumpKey = 0 }) {
	const [loaded, setLoaded] = (0, import_react.useState)(false);
	if (!videoId || !VALID_ID_REGEX.test(videoId)) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `aspect-video w-full bg-slate-900 flex flex-col items-center justify-center text-center p-6 ${bare ? "h-full" : "rounded-xl border border-slate-800"}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-8 h-8 text-amber-400 mb-2" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium text-white",
				children: "Video stream unavailable"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-400 mt-1",
				children: "A valid 11-character YouTube Video ID is required to render the player."
			})
		]
	});
	const startParam = typeof startSeconds === "number" && Number.isFinite(startSeconds) && startSeconds >= 0 ? `&start=${Math.floor(startSeconds)}` : "";
	const embedSrc = `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1${autoplay || startParam !== "" ? "&autoplay=1" : ""}${startParam}`;
	const iframeKey = `${videoId}-${startSeconds ?? "live"}-${jumpKey}`;
	if (bare) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [!loaded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-slate-300 z-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-emerald-400 mb-2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs font-medium",
			children: "Loading YouTube stream..."
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
		src: embedSrc,
		title,
		onLoad: () => setLoaded(true),
		className: "absolute inset-0 w-full h-full border-0 z-10",
		allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
		referrerPolicy: "strict-origin-when-cross-origin",
		allowFullScreen: true
	}, iframeKey)] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative aspect-video w-full",
			children: [!loaded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-slate-300 z-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-emerald-400 mb-2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs font-medium",
					children: "Loading YouTube stream..."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
				src: embedSrc,
				title,
				onLoad: () => setLoaded(true),
				className: "absolute inset-0 w-full h-full border-0 z-10",
				allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
				referrerPolicy: "strict-origin-when-cross-origin",
				allowFullScreen: true
			}, iframeKey)]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-900 text-xs text-slate-300 border-t border-slate-800",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "truncate",
				children: "If third-party embedding is restricted or video buffers slowly, lower resolution in player settings or open on YouTube."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
				href: `https://www.youtube.com/watch?v=${videoId}`,
				target: "_blank",
				rel: "noopener noreferrer",
				className: "inline-flex items-center gap-1.5 text-white hover:text-emerald-400 font-medium whitespace-nowrap shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open YouTube" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" })]
			})]
		})]
	});
}, (prev, next) => prev.videoId === next.videoId && prev.title === next.title && prev.autoplay === next.autoplay && prev.bare === next.bare && prev.startSeconds === next.startSeconds && prev.jumpKey === next.jumpKey);
// src/pages/admin/AdminLiveStreamsPage.tsx
function AdminLiveStreamsPage() {
	const navigate = useNavigate();
	const { adminUser } = useAuth();
	const { adminId } = useViewerScope();
	const queryClient = useQueryClient();
	const canDeleteMatch = adminUser?.role === "SUPER_ADMIN" || adminUser?.role === "ADMIN";
	const { isOpen: monitorOpen, selectedStreamId, toggleMonitor, refreshStreams } = useLiveMonitor();
	const streamsQuery = useStreamsListQuery();
	const teamsQuery = useTeamsListQuery();
	const tournamentsQuery = useTournamentsListQuery();
	const venuesQuery = useVenuesListQuery();
	const [streams, setStreams] = (0, import_react.useState)(() => streamsQuery.data ?? []);
	const teams = teamsQuery.data ?? [];
	const tournaments = tournamentsQuery.data ?? [];
	const venues = venuesQuery.data ?? [];
	const loading = streamsQuery.isLoading && streams.length === 0 && !streamsQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (streamsQuery.isError ? extractApiError(streamsQuery.error, "Failed to load streams.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [activeTab, setActiveTab] = (0, import_react.useState)("ACTIVE");
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [sportFilter, setSportFilter] = (0, import_react.useState)("");
	const [formOpen, setFormOpen] = (0, import_react.useState)(false);
	const [editingStream, setEditingStream] = (0, import_react.useState)(null);
	const [configTarget, setConfigTarget] = (0, import_react.useState)(null);
	const [streamConfig, setStreamConfig] = (0, import_react.useState)(null);
	const [loadingConfig, setLoadingConfig] = (0, import_react.useState)(false);
	const [healthProvider, setHealthProvider] = (0, import_react.useState)("mediamtx");
	const [checkingHealth, setCheckingHealth] = (0, import_react.useState)(false);
	const [healthResult, setHealthResult] = (0, import_react.useState)(null);
	const [copiedField, setCopiedField] = (0, import_react.useState)(null);
	const [switchTarget, setSwitchTarget] = (0, import_react.useState)(null);
	const [switchToProvider, setSwitchToProvider] = (0, import_react.useState)("mediamtx");
	const [switchReason, setSwitchReason] = (0, import_react.useState)("");
	const [switchYoutubeInput, setSwitchYoutubeInput] = (0, import_react.useState)("");
	const [switchMtxPath, setSwitchMtxPath] = (0, import_react.useState)("");
	const [switchMtxHls, setSwitchMtxHls] = (0, import_react.useState)("");
	const [switchMtxWebrtc, setSwitchMtxWebrtc] = (0, import_react.useState)("");
	const [switchConfirmed, setSwitchConfirmed] = (0, import_react.useState)(false);
	const [switching, setSwitching] = (0, import_react.useState)(false);
	const [switchError, setSwitchError] = (0, import_react.useState)(null);
	const [endTarget, setEndTarget] = (0, import_react.useState)(null);
	const [ending, setEnding] = (0, import_react.useState)(false);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const [replayTarget, setReplayTarget] = (0, import_react.useState)(null);
	const [replayInput, setReplayInput] = (0, import_react.useState)("");
	const [replayDescription, setReplayDescription] = (0, import_react.useState)("");
	const [replayVerify, setReplayVerify] = (0, import_react.useState)(null);
	const [verifyingReplay, setVerifyingReplay] = (0, import_react.useState)(false);
	const [savingReplay, setSavingReplay] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (streamsQuery.data) setStreams(streamsQuery.data);
	}, [streamsQuery.data]);
	const loadAll = (0, import_react.useCallback)(async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.matchesRoot }),
			queryClient.invalidateQueries({ queryKey: queryKeys.teamsRoot }),
			queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot }),
			queryClient.invalidateQueries({ queryKey: queryKeys.venues() }),
			...adminId ? [queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboard(adminId) })] : []
		]);
	}, [adminId, queryClient]);
	useScrollRestoration(`admin-live-streams-${activeTab}`, { ready: !loading });
	const refreshStreamsPage = (0, import_react.useCallback)(async () => {
		await Promise.all([loadAll(), refreshStreams()]);
	}, [loadAll, refreshStreams]);
	usePullToRefresh(refreshStreamsPage);
	(0, import_react.useEffect)(() => {
		const releaseFeed = retainFeedRoom();
		const socket = getSocketClient();
		const applyListPatch = (updater) => {
			setStreams(updater);
			queryClient.setQueriesData({ queryKey: queryKeys.matchesRoot }, (old) => Array.isArray(old) ? updater(old) : old);
		};
		const handleStreamPatch = (payload) => {
			const updated = payload?.stream || payload;
			const targetId = updated?.id || payload?.streamId;
			if (!targetId) return;
			applyListPatch((prev) => {
				if (prev.findIndex((item) => item.id === targetId) === -1) return updated?.matchTitle ? [updated, ...prev] : prev;
				return prev.map((item) => item.id === targetId ? {
					...item,
					...typeof updated === "object" ? updated : {},
					id: targetId
				} : item);
			});
		};
		const handleStreamEnded = (payload) => {
			const targetId = payload?.streamId || payload?.stream?.id || payload?.id;
			if (!targetId) return;
			applyListPatch((prev) => prev.map((item) => item.id === targetId ? {
				...item,
				...payload?.stream && typeof payload.stream === "object" ? payload.stream : {},
				id: targetId,
				status: "ENDED",
				broadcastPublished: false,
				broadcastPhase: "BROADCAST_ENDED"
			} : item));
		};
		const handleStreamDeleted = (payload) => {
			const targetId = payload?.streamId || payload?.id;
			if (!targetId) return;
			applyListPatch((prev) => prev.filter((item) => item.id !== targetId));
		};
		socket.on("live:started", handleStreamPatch);
		socket.on("live:updated", handleStreamPatch);
		socket.on("live:ended", handleStreamEnded);
		socket.on("live:deleted", handleStreamDeleted);
		return () => {
			socket.off("live:started", handleStreamPatch);
			socket.off("live:updated", handleStreamPatch);
			socket.off("live:ended", handleStreamEnded);
			socket.off("live:deleted", handleStreamDeleted);
			releaseFeed();
		};
	}, [queryClient]);
	function openNewStreamModal() {
		setEditingStream(null);
		setFormOpen(true);
	}
	function openEditStreamModal(stream) {
		setEditingStream(stream);
		setFormOpen(true);
	}
	async function openConfigModal(stream) {
		setConfigTarget(stream);
		setStreamConfig(null);
		setHealthResult(null);
		setHealthProvider(stream.activeStreamingProvider || "mediamtx");
		try {
			setLoadingConfig(true);
			const cfg = await liveStreamService.getAdminStreamConfig(stream.id);
			setStreamConfig(cfg);
		} catch (err) {
			setError(extractApiError(err, "Failed to load private stream configuration."));
		} finally {
			setLoadingConfig(false);
		}
	}
	async function handleCheckHealth() {
		if (!configTarget) return;
		try {
			setCheckingHealth(true);
			setHealthResult(null);
			const res = await liveStreamService.verifyStreamHealth(configTarget.id, healthProvider);
			setHealthResult(`${res.ok ? "HEALTHY" : "OFFLINE"} (${res.provider.toUpperCase()}): ${res.message}${res.latencyMs != null ? ` · ${res.latencyMs}ms` : ""}`);
			await loadAll();
		} catch (err) {
			setHealthResult(`ERROR: ${extractApiError(err, "Health verification failed.")}`);
		} finally {
			setCheckingHealth(false);
		}
	}
	function openSwitchModal(stream) {
		const next = (stream.activeStreamingProvider || stream.streamingProvider || "youtube") === "youtube" ? "mediamtx" : "youtube";
		setSwitchTarget(stream);
		setSwitchToProvider(next);
		setSwitchReason("");
		setSwitchYoutubeInput(stream.youtubeInput || stream.youtubeVideoId || "");
		setSwitchMtxPath(stream.mediamtxStreamPath || "");
		setSwitchMtxHls(stream.mediamtxPlaybackUrl || "");
		setSwitchMtxWebrtc(stream.mediamtxWebrtcUrl || "");
		setSwitchConfirmed(false);
		setSwitchError(null);
	}
	async function handleSwitchProvider(e) {
		e.preventDefault();
		if (!switchTarget) return;
		try {
			setSwitching(true);
			setSwitchError(null);
			const res = await liveStreamService.switchProvider(switchTarget.id, {
				toProvider: switchToProvider,
				reason: switchReason.trim() || `Switched to ${switchToProvider}`,
				youtubeInput: switchYoutubeInput.trim() || void 0,
				mediamtxStreamPath: switchMtxPath.trim() || void 0,
				mediamtxPlaybackUrl: switchMtxHls.trim() || void 0,
				mediamtxWebrtcUrl: switchMtxWebrtc.trim() || void 0
			});
			setSwitchTarget(null);
			setSuccess(`Broadcast feed switched from ${res.fromProvider.toUpperCase()} to ${res.toProvider.toUpperCase()} seamlessly.`);
			await loadAll();
		} catch (err) {
			setSwitchError(extractApiError(err, "Destination stream failed health verification. Existing broadcast feed was retained."));
		} finally {
			setSwitching(false);
		}
	}
	function copyToClipboard(label, val) {
		if (!val) return;
		navigator.clipboard?.writeText(val).catch(() => {});
		setCopiedField(label);
		setTimeout(() => setCopiedField(null), 1800);
	}
	async function handleEndStream() {
		if (!endTarget) return;
		try {
			setEnding(true);
			setError(null);
			const res = await liveStreamService.endStream(endTarget.id);
			setEndTarget(null);
			setSuccess(res.note || "MaidanLive stream ended and moved to history with final scores preserved.");
			await Promise.all([loadAll(), refreshStreams()]);
		} catch (err) {
			setError(extractApiError(err, "Failed to end stream."));
		} finally {
			setEnding(false);
		}
	}
	async function handleDeleteMatch() {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			setError(null);
			const res = await liveStreamService.deleteStream(deleteTarget.id);
			if (getStickyMatchId() === deleteTarget.id) setStickyMatchId("");
			setDeleteTarget(null);
			setSuccess(res.message || "Match permanently deleted.");
			await Promise.all([loadAll(), refreshStreams()]);
		} catch (err) {
			setError(extractApiError(err, "Failed to delete match."));
		} finally {
			setDeleting(false);
		}
	}
	function openReplayModal(stream) {
		setReplayTarget(stream);
		setReplayInput(stream.replayInput || stream.replayVideoId || stream.youtubeVideoId || "");
		setReplayDescription(stream.replayDescription || "");
		setReplayVerify(null);
	}
	async function handleVerifyReplay() {
		try {
			setVerifyingReplay(true);
			setError(null);
			const res = await liveStreamService.verifyYouTubeVideo(replayInput);
			setReplayVerify(res);
		} catch (err) {
			setError(extractApiError(err, "Failed to verify YouTube replay."));
		} finally {
			setVerifyingReplay(false);
		}
	}
	async function handleSaveReplay(publishState) {
		if (!replayTarget) return;
		try {
			setSavingReplay(true);
			setError(null);
			await liveStreamService.updateReplay(replayTarget.id, {
				replayInput: replayInput.trim(),
				replayPublished: publishState,
				replayDescription: replayDescription.trim()
			});
			setReplayTarget(null);
			setSuccess(publishState ? "Verified replay published to Player Portal." : "Replay saved/hidden.");
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Could not update replay."));
		} finally {
			setSavingReplay(false);
		}
	}
	const totalCount = streams.length;
	const activeStreams = streams.filter((s) => s.status === "LIVE");
	const upcomingStreams = streams.filter((s) => s.status === "UPCOMING");
	const endedStreams = streams.filter((s) => s.status === "ENDED");
	const availableReplaysCount = endedStreams.filter((s) => s.replayAvailable && s.replayVideoId).length;
	const baseStreams = activeTab === "ACTIVE" ? activeStreams : activeTab === "UPCOMING" ? upcomingStreams : endedStreams;
	const q = searchQuery.trim().toLowerCase();
	const displayedStreams = baseStreams.filter((s) => {
		if (sportFilter && s.gameName !== sportFilter) return false;
		if (!q) return true;
		return [
			s.matchTitle,
			s.teamAName,
			s.teamBName,
			s.tournamentName,
			s.location,
			s.youtubeVideoId,
			s.mediamtxStreamPath
		].join(" ").toLowerCase().includes(q);
	});
	const parsedReplay = extractYouTubeVideoId(replayInput);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Dual Broadcast Studio"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Initialize matches cleanly first, configure OBS & scoreboard overlays, then connect YouTube Live and activate broadcasts inside the Control Room."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: openNewStreamModal,
					className: "min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 whitespace-nowrap shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Match Setup" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 sm:grid-cols-4 gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-slate-500",
							children: "Total Streams"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1",
							children: loading ? "—" : totalCount
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-slate-500",
							children: "Currently Live"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono tabular-nums text-2xl font-bold text-red-600 mt-1",
							children: loading ? "—" : activeStreams.length
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-slate-500",
							children: "Ended Streams"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono tabular-nums text-2xl font-bold text-slate-700 mt-1",
							children: loading ? "—" : endedStreams.length
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-slate-500",
							children: "Available Replays"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono tabular-nums text-2xl font-bold text-emerald-600 mt-1",
							children: loading ? "—" : availableReplaysCount
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: success,
				onDismiss: () => setSuccess(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col md:flex-row md:items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full",
					children: [
						{
							key: "ACTIVE",
							label: `Active (${activeStreams.length})`
						},
						{
							key: "UPCOMING",
							label: `Prepared & Upcoming (${upcomingStreams.length})`
						},
						{
							key: "HISTORY",
							label: `Stream History (${endedStreams.length})`
						},
						{
							key: "REPLAYS",
							label: `Replays (${endedStreams.length})`
						}
					].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "tab",
						"aria-selected": activeTab === tab.key,
						onClick: () => {
							setActiveTab(tab.key);
							dispatchTabChangedEvent(`live_streams_${tab.key}`);
						},
						className: `min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${activeTab === tab.key ? "bg-[#EA580C] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
						children: tab.label
					}, tab.key))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex-1 sm:w-56",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: searchQuery,
							onChange: (e) => setSearchQuery(e.target.value),
							placeholder: "Search streams...",
							className: "w-full min-h-[38px] pl-9 pr-3 text-xs border border-slate-300 rounded-lg bg-white"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: sportFilter,
						onChange: (e) => setSportFilter(e.target.value),
						className: "min-h-[38px] px-3 text-xs border border-slate-300 rounded-lg bg-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All Sports"
						}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: sp,
							children: sp
						}, sp))]
					})]
				})]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : displayedStreams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-6 h-6" }),
				title: activeTab === "ACTIVE" ? "No active live broadcasts" : activeTab === "UPCOMING" ? "No prepared or upcoming matches" : "No ended streams yet",
				description: "Click New Match Setup to initialize a match without a YouTube link, prepare OBS & overlays, then activate when ready.",
				action: (activeTab === "ACTIVE" || activeTab === "UPCOMING") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: openNewStreamModal,
					className: "min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Match Setup" })]
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: displayedStreams.map((stream) => {
					const title = stream.matchTitle || (stream.teamAName && stream.teamBName ? `${stream.teamAName} vs ${stream.teamBName}` : stream.youtubeVideoId || stream.mediamtxStreamPath || "Untitled Stream");
					const activeProvider = stream.activeStreamingProvider || stream.streamingProvider || "youtube";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 text-xs text-slate-500",
									children: [
										stream.status === "LIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 font-semibold text-red-600",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), "LIVE · PUBLISHED"]
										}),
										stream.status === "UPCOMING" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2 py-0.5 rounded font-semibold ${isMatchPreparedDraft(stream) ? "bg-sky-100 text-sky-800" : "bg-amber-100 text-amber-800"}`,
											children: isMatchPreparedDraft(stream) ? "PREPARED · UNPUBLISHED" : "UPCOMING"
										}),
										stream.status === "ENDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-600",
											children: "ENDED"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${activeProvider === "mediamtx" ? "bg-orange-100 text-orange-800" : stream.youtubeVideoId ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"}`,
											children: activeProvider === "mediamtx" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "w-3 h-3" }),
												"MediaMTX (",
												stream.mediamtxPublishStatus || "IDLE",
												")"
											] }) : stream.youtubeVideoId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Youtube, { className: "w-3 h-3" }), "YouTube Linked"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Youtube, { className: "w-3 h-3" }), "YouTube Not Linked"] })
										}),
										stream.status !== "ENDED" && hasStreamOutputReady(stream) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamStatusIndicator, { stream }),
										stream.showScoreboardOnYoutube === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold",
											children: "Web Embed Scoreboard Only"
										}),
										stream.youtubeVideoId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-slate-600",
											children: ["YT: ", stream.youtubeVideoId]
										}),
										stream.gameName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stream.gameName })] }),
										stream.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stream.location })] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-semibold text-slate-900 truncate",
									children: title
								}),
								stream.score && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-mono tabular-nums text-slate-600",
									children: [
										"Score: ",
										stream.teamAName || "Team A",
										" ",
										stream.score.teamAScore,
										" - ",
										stream.score.teamBScore,
										" ",
										stream.teamBName || "Team B",
										stream.endedAt && ` · Ended ${new Date(stream.endedAt).toLocaleString()}`
									]
								}),
								stream.score?.resultStatus && stream.score.resultStatus !== "NOT_DECLARED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-semibold text-amber-600",
									children: [
										"Result:",
										" ",
										stream.score.resultDescription || stream.score.winnerTeamName
									]
								}),
								activeTab === "REPLAYS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-600",
									children: [
										"Replay Status:",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: stream.replayPublished ? "text-emerald-600" : stream.replayAvailable ? "text-slate-900" : "text-slate-500",
											children: stream.replayPublished ? `Published (${stream.replayVideoId})` : stream.replayAvailable ? `Verified & Hidden (${stream.replayVideoId})` : "Not verified / No replay set"
										})
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 shrink-0",
							children: [
								stream.status === "LIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => toggleMonitor(stream.id, stream),
									"aria-pressed": monitorOpen && selectedStreamId === stream.id,
									className: `min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${monitorOpen && selectedStreamId === stream.id ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-50 text-slate-900 border-slate-300 hover:bg-slate-100"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Monitor, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: monitorOpen && selectedStreamId === stream.id ? "Hide Monitor" : "Show Monitor" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/admin/scoreboard/${stream.id}`,
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Score Control" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/broadcast/overlay/${stream.id}`,
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase tracking-wide text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "OBS BROADCAST OVERLAY" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/admin/broadcast-studio/${stream.id}`,
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-slate-800 rounded-lg hover:bg-slate-700 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Multi-Cam OBS" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openConfigModal(stream),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "RTMP / Health" })]
								}),
								stream.status !== "ENDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openSwitchModal(stream),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Switch Feed" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openEditStreamModal(stream),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit Info" })]
								}),
								stream.status === "LIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setEndTarget(stream),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleStop, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "End Stream" })]
								}),
								stream.status === "UPCOMING" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: async () => {
										if (!hasStreamOutputReady(stream)) {
											navigate(`/admin/broadcast-studio/${stream.id}`);
											return;
										}
										try {
											await liveStreamService.activateBroadcast(stream.id);
											setSuccess("Broadcast activated and published on Player Portal.");
											await Promise.all([loadAll(), refreshStreams()]);
										} catch (err) {
											setError(extractApiError(err, "Failed to activate broadcast."));
										}
									},
									className: `min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${hasStreamOutputReady(stream) ? "bg-red-600 hover:bg-red-700" : "bg-[#EA580C] hover:bg-orange-600"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: hasStreamOutputReady(stream) ? "Activate Broadcast" : "Connect YouTube in Studio" })]
								}),
								stream.status === "ENDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openReplayModal(stream),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SquarePlay, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Manage Replay" })]
								}),
								canDeleteMatch && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setDeleteTarget(stream),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
								})
							]
						})]
					}, stream.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchSetupFormModal, {
				open: formOpen,
				onClose: () => setFormOpen(false),
				mode: editingStream ? "edit" : "create",
				initialStream: editingStream,
				teams,
				tournaments,
				venues,
				onInitialized: async (created) => {
					setSuccess(`Match "${created.matchTitle || created.teamAName || "Session"}" initialized (Unpublished Draft). Opening Control Room...`);
					await Promise.all([loadAll(), refreshStreams()]);
					navigate(`/admin/broadcast-studio/${created.id}`);
				},
				onUpdated: async () => {
					setSuccess("Match metadata updated.");
					await Promise.all([loadAll(), refreshStreams()]);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(configTarget),
				onClose: () => setConfigTarget(null),
				title: "RTMP Broadcast Config & Health Verification",
				subtitle: "Keep your RTMP stream key private — it is never sent to public viewer endpoints.",
				maxWidthClass: "max-w-2xl",
				children: configTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-4",
					children: loadingConfig ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "py-6 text-sm text-slate-500",
						children: "Loading private broadcast credentials..."
					}) : streamConfig ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 text-xs",
						children: [[
							{
								label: "RTMP Publish URL (OBS / Larix)",
								value: streamConfig.mediamtxRtmpPublishUrl
							},
							{
								label: "RTMP Server URL",
								value: streamConfig.mediamtxRtmpServerUrl
							},
							{
								label: "Private Stream Key",
								value: streamConfig.mediamtxStreamKey
							},
							{
								label: "HLS Playback URL",
								value: streamConfig.mediamtxPlaybackUrl
							},
							{
								label: "WebRTC WHEP URL",
								value: streamConfig.mediamtxWebrtcUrl
							}
						].map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-2.5 rounded-lg border border-slate-200 bg-slate-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 mb-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-700",
									children: item.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => copyToClipboard(item.label, item.value),
									className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#EA580C] hover:underline",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedField === item.label ? "Copied!" : "Copy" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-[11px] text-slate-800 break-all",
								children: item.value || "—"
							})]
						}, item.label)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-2 border-t border-slate-200 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamStatusIndicator, {
									stream: configTarget,
									variant: "detailed"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-800",
									children: "Verify Destination Stream Health"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: healthProvider,
										onChange: (e) => setHealthProvider(e.target.value),
										className: "min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "mediamtx",
											children: "MediaMTX Direct Feed"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "youtube",
											children: "YouTube Live"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: checkingHealth,
										onClick: handleCheckHealth,
										className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: checkingHealth ? "Checking..." : "Run Health Check" })]
									})]
								}),
								healthResult && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "p-2.5 rounded-lg bg-slate-100 border border-slate-200 font-mono text-[11px] text-slate-800",
									children: healthResult
								})
							]
						})]
					}) : null
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(switchTarget),
				onClose: () => setSwitchTarget(null),
				title: "Switch Live Streaming Provider",
				subtitle: "Destination health is verified before switching. If offline, the current feed stays active.",
				maxWidthClass: "max-w-xl",
				children: switchTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSwitchProvider,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: "error",
							message: switchError,
							onDismiss: () => setSwitchError(null)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Active Provider:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "uppercase",
									children: switchTarget.activeStreamingProvider || switchTarget.streamingProvider || "youtube"
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-500",
								children: "Scores & chat remain intact"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Destination Provider"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: switchToProvider,
							onChange: (e) => setSwitchToProvider(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "mediamtx",
								children: "MediaMTX Direct Feed (HLS / WebRTC)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "youtube",
								children: "YouTube Live"
							})]
						})] }),
						switchToProvider === "youtube" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: "Target YouTube Video ID or URL"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							value: switchYoutubeInput,
							onChange: (e) => setSwitchYoutubeInput(e.target.value),
							placeholder: "YouTube Video ID or URL",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: "MediaMTX Stream Path"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: switchMtxPath,
									onChange: (e) => setSwitchMtxPath(e.target.value),
									placeholder: "live/stream-id",
									className: "w-full min-h-[40px] px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: "HLS Playback URL (.m3u8)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: switchMtxHls,
									onChange: (e) => setSwitchMtxHls(e.target.value),
									placeholder: "http://.../index.m3u8",
									className: "w-full min-h-[40px] px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: "WebRTC WHEP URL (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: switchMtxWebrtc,
									onChange: (e) => setSwitchMtxWebrtc(e.target.value),
									placeholder: "http://.../whep",
									className: "w-full min-h-[40px] px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: "Switch Reason (Audit Log)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: switchReason,
							onChange: (e) => setSwitchReason(e.target.value),
							placeholder: "e.g. Failover due to local fiber drop, switching to OBS direct feed",
							className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
						})] }),
						switchTarget.providerSwitchHistory && switchTarget.providerSwitchHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 pt-2 border-t border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-semibold uppercase tracking-wider text-slate-500",
								children: "Switch History"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "max-h-28 overflow-y-auto space-y-1 text-[11px]",
								children: switchTarget.providerSwitchHistory.map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2 rounded bg-slate-50 border border-slate-200",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold",
											children: [
												h.fromProvider,
												" → ",
												h.toProvider
											]
										}),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: h.status === "SUCCESS" ? "text-emerald-600 font-semibold" : "text-red-600 font-semibold",
											children: [
												"[",
												h.status,
												"]"
											]
										}),
										" ",
										"· ",
										h.switchedByName,
										" · ",
										h.reason || h.detail
									]
								}, i))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: switchConfirmed,
								onChange: (e) => setSwitchConfirmed(e.target.checked),
								className: "w-4 h-4 mt-0.5 rounded border-amber-400 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "I confirm the destination feed is ready for live spectators. If verification fails, the active stream will automatically remain intact." })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSwitchTarget(null),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: switching || !switchConfirmed,
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-4 h-4 ${switching ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: switching ? "Verifying & Switching..." : "Verify Health & Switch" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(endTarget),
				onClose: () => setEndTarget(null),
				onConfirm: handleEndStream,
				loading: ending,
				title: "End MaidanLive Stream",
				message: "This will mark the stream as ENDED on MaidanLive, preserve all final scores, move it to Stream History, and notify viewers. Remember to also stop your broadcast encoder if you are still streaming.",
				confirmLabel: "End Stream"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteTarget),
				onClose: () => setDeleteTarget(null),
				onConfirm: handleDeleteMatch,
				loading: deleting,
				title: "Delete Match Permanently",
				message: deleteTarget ? `Permanently delete "${deleteTarget.matchTitle || `${deleteTarget.teamAName || "Team A"} vs ${deleteTarget.teamBName || "Team B"}`}" (${isMatchPreparedDraft(deleteTarget) ? "Prepared Draft" : deleteTarget.status})? All scores, overlays, camera scenes, chat, and stream records for this match will be removed.` : "",
				confirmLabel: "Delete Permanently"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(replayTarget),
				onClose: () => setReplayTarget(null),
				title: "Replay Management",
				subtitle: "Verify that the YouTube replay is available and embeddable before publishing.",
				children: replayTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Replay YouTube Video ID or URL"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: replayInput,
								onChange: (e) => {
									setReplayInput(e.target.value);
									setReplayVerify(null);
								},
								className: "flex-1 min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !parsedReplay.valid || verifyingReplay,
								onClick: handleVerifyReplay,
								className: "min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap",
								children: verifyingReplay ? "Verifying..." : "Verify Availability"
							})]
						})] }),
						replayVerify && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-3 rounded-lg border text-xs flex items-start gap-2 ${replayVerify.available ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: replayVerify.available ? `Replay verified available: ${replayVerify.title || replayVerify.videoId}` : replayVerify.message })]
						}),
						parsedReplay.valid && parsedReplay.videoId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(YouTubePlayer, {
							videoId: parsedReplay.videoId,
							title: "Replay Preview"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: "Replay Notes / Summary (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							value: replayDescription,
							onChange: (e) => setReplayDescription(e.target.value),
							placeholder: "Highlight summary or broadcast notes for replay viewers",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-200",
							children: [replayTarget.replayPublished && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: savingReplay,
								onClick: () => handleSaveReplay(false),
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hide Replay" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: savingReplay || !parsedReplay.valid,
								onClick: () => handleSaveReplay(true),
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingReplay ? "Verifying & Publishing..." : "Verify & Publish Replay" })]
							})]
						})
					]
				})
			})
		]
	});
}
export { AdminLiveStreamsPage };
