import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, D as Trophy, Hr as CloudUpload, J as Sparkles, Mt as Play, Nn as Layers, O as TriangleAlert, Rt as Pencil, V as Target, Vr as Cloud, _r as Film, a as X, ci as ChevronDown, f as Video, gt as Scissors, mt as Send, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { n as uploadVideoWithProgress, t as reelService } from "./reelService-Bt2W9BTb.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { C as BrandLogo, D as VideoTrimmerModal, p as getSkillDrillTags } from "./index-DPk2Ckn0.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as extractVideoPosterBlob, t as deriveVideoPosterUrl } from "./mediaProcessing-BWzO9SPc.js";
import { t as player_card_cricket_1797860700148_default } from "./player_card_cricket_1797860700148-BXYQBQqS.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/community/CreateReelModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_CONFIG = {
	maxSizeMb: 40,
	maxSizeBytes: 41943040,
	minDurationSeconds: 1,
	maxDurationSeconds: 60,
	allowedMimeTypes: [
		"video/mp4",
		"video/webm",
		"video/quicktime"
	],
	cloudinaryConfigured: false,
	allowLocalFallback: true,
	usage: {
		available: false,
		plan: "unconfigured",
		limitReached: false,
		thresholdPercent: 95,
		maxUsedPercent: 0,
		checkedAt: null
	}
};
function captureVideoFrameBlob(video) {
	return new Promise((resolve) => {
		try {
			if (video.videoWidth > 0 && video.videoHeight > 0) {
				const outW = 1080;
				const outH = 1920;
				const canvas = document.createElement("canvas");
				canvas.width = outW;
				canvas.height = outH;
				const ctx = canvas.getContext("2d");
				if (ctx) {
					const vw = video.videoWidth;
					const vh = video.videoHeight;
					const scale = Math.max(outW / vw, outH / vh);
					const drawW = vw * scale;
					const drawH = vh * scale;
					const dx = (outW - drawW) / 2;
					const dy = (outH - drawH) / 2;
					ctx.imageSmoothingEnabled = true;
					ctx.imageSmoothingQuality = "high";
					ctx.drawImage(video, dx, dy, drawW, drawH);
					canvas.toBlob((blob) => resolve(blob), "image/jpeg", .88);
					return;
				}
			}
		} catch {}
		resolve(null);
	});
}
function readVideoFileMetadataAndPoster(file) {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(file);
		const video = document.createElement("video");
		video.preload = "auto";
		video.muted = true;
		video.defaultMuted = true;
		video.playsInline = true;
		video.setAttribute("playsinline", "");
		video.setAttribute("webkit-playsinline", "");
		let finished = false;
		let fallbackTimer = 0;
		const cleanup = () => {
			window.clearTimeout(fallbackTimer);
			video.onloadedmetadata = null;
			video.onloadeddata = null;
			video.oncanplay = null;
			video.onseeked = null;
			video.onerror = null;
			try {
				video.pause();
				video.removeAttribute("src");
				video.load();
				URL.revokeObjectURL(url);
			} catch {}
		};
		const done = (posterBlob) => {
			if (finished) return;
			finished = true;
			window.clearTimeout(timeout);
			const durationSeconds = Number.isFinite(video.duration) ? video.duration : 0;
			const width = video.videoWidth || 0;
			const height = video.videoHeight || 0;
			cleanup();
			if (posterBlob) resolve({
				durationSeconds,
				width,
				height,
				posterBlob
			});
			else extractVideoPosterBlob(file).catch(() => null).then((fallbackBlob) => resolve({
				durationSeconds,
				width,
				height,
				posterBlob: fallbackBlob
			}));
		};
		const timeout = window.setTimeout(() => {
			captureVideoFrameBlob(video).then((blob) => done(blob));
		}, 5500);
		const tryCaptureOrSchedule = () => {
			if (finished) return;
			if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) captureVideoFrameBlob(video).then((blob) => {
				if (blob) done(blob);
				else if (!fallbackTimer) fallbackTimer = window.setTimeout(() => {
					captureVideoFrameBlob(video).then((b) => done(b));
				}, 900);
			});
			else if (!fallbackTimer) fallbackTimer = window.setTimeout(() => {
				captureVideoFrameBlob(video).then((b) => done(b));
			}, 1200);
		};
		video.onloadedmetadata = () => {
			const targetTime = Number.isFinite(video.duration) && video.duration > .7 ? .45 : 0;
			try {
				video.currentTime = targetTime;
			} catch {}
			video.play().catch(() => {});
			tryCaptureOrSchedule();
		};
		video.onloadeddata = () => {
			tryCaptureOrSchedule();
		};
		video.oncanplay = () => {
			tryCaptureOrSchedule();
		};
		video.onseeked = () => {
			captureVideoFrameBlob(video).then((blob) => {
				if (blob) done(blob);
			});
		};
		video.onerror = () => {
			if (finished) return;
			finished = true;
			window.clearTimeout(timeout);
			cleanup();
			reject(/* @__PURE__ */ new Error("Could not read this video file. Please pick an MP4, WebM, or MOV video."));
		};
		video.src = url;
	});
}
function normalizeMime(file) {
	const clean = (file.type || "").split(";")[0].trim().toLowerCase();
	const lower = (file.name || "").toLowerCase();
	if (lower.endsWith(".mp4") || lower.endsWith(".m4v")) return "video/mp4";
	if (lower.endsWith(".webm")) return "video/webm";
	if (lower.endsWith(".mov")) return "video/quicktime";
	if (lower.endsWith(".3gp")) return "video/3gpp";
	if (lower.endsWith(".3g2")) return "video/3gpp2";
	if (lower.endsWith(".mkv")) return "video/x-matroska";
	if (lower.endsWith(".avi")) return "video/x-msvideo";
	if (clean === "video/3gp") return "video/3gpp";
	if (clean === "video/mkv") return "video/x-matroska";
	if (clean === "video/hevc" || clean === "video/h264" || clean === "video/mp4v-es") return "video/mp4";
	if (!clean || clean === "application/octet-stream") return "video/mp4";
	return clean;
}
function CreateReelModal({ open, mode = "video", onClose, onCreated }) {
	const { isDarkArena } = useCustomerTheme();
	const isDrillMode = mode === "drill";
	const [selectedFile, setSelectedFile] = (0, import_react.useState)(null);
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)("");
	const [posterBlob, setPosterBlob] = (0, import_react.useState)(null);
	const [coverTimestampSeconds, setCoverTimestampSeconds] = (0, import_react.useState)(.5);
	const [durationSeconds, setDurationSeconds] = (0, import_react.useState)(null);
	const [videoWidth, setVideoWidth] = (0, import_react.useState)(null);
	const [videoHeight, setVideoHeight] = (0, import_react.useState)(null);
	const [dragActive, setDragActive] = (0, import_react.useState)(false);
	const [pendingTrimFile, setPendingTrimFile] = (0, import_react.useState)(null);
	const [trimModalOpen, setTrimModalOpen] = (0, import_react.useState)(false);
	const draftStorageKey = `maidanlive_reel_draft_v1_${isDrillMode ? "drill" : "video"}`;
	const [caption, setCaption] = (0, import_react.useState)("");
	const [sportType, setSportType] = (0, import_react.useState)("Cricket");
	const [skillTag, setSkillTag] = (0, import_react.useState)("");
	const [draftRestored, setDraftRestored] = (0, import_react.useState)(false);
	const [stage, setStage] = (0, import_react.useState)("idle");
	const [uploadPct, setUploadPct] = (0, import_react.useState)(0);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const fileInputRef = (0, import_react.useRef)(null);
	const previewVideoRef = (0, import_react.useRef)(null);
	const abortRef = (0, import_react.useRef)(null);
	const config = useQuery({
		queryKey: queryKeys.reelsConfig(),
		queryFn: () => reelService.getConfig(true),
		enabled: open,
		staleTime: CACHE_POLICIES.communityFeed.staleTime
	}).data || DEFAULT_CONFIG;
	const quotaBlocked = Boolean(config.usage?.limitReached) && (config.cloudinaryConfigured || !config.allowLocalFallback);
	const availableDrillTags = getSkillDrillTags(sportType);
	(0, import_react.useEffect)(() => {
		if (!open) {
			abortRef.current?.abort();
			abortRef.current = null;
			setSelectedFile(null);
			setPreviewUrl("");
			setPosterBlob(null);
			setCoverTimestampSeconds(.5);
			setDurationSeconds(null);
			setVideoWidth(null);
			setVideoHeight(null);
			setDragActive(false);
			setPendingTrimFile(null);
			setTrimModalOpen(false);
			setDraftRestored(false);
			setStage("idle");
			setUploadPct(0);
			setErrorMsg(null);
			return;
		}
		try {
			const raw = window.localStorage.getItem(draftStorageKey);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (parsed && (parsed.caption?.trim() || parsed.skillTag?.trim())) {
					if (typeof parsed.caption === "string") setCaption(parsed.caption);
					if (typeof parsed.sportType === "string" && SPORT_OPTIONS.includes(parsed.sportType)) setSportType(parsed.sportType);
					if (typeof parsed.skillTag === "string") setSkillTag(parsed.skillTag);
					setDraftRestored(true);
					return;
				}
			}
		} catch {}
		setCaption("");
		setDraftRestored(false);
		if (isDrillMode) setSkillTag((prev) => prev || availableDrillTags[0] || "");
		else setSkillTag("");
	}, [
		open,
		isDrillMode,
		draftStorageKey
	]);
	(0, import_react.useEffect)(() => {
		if (!open || stage === "done") return;
		try {
			if (!caption.trim() && !skillTag.trim()) {
				window.localStorage.removeItem(draftStorageKey);
				return;
			}
			window.localStorage.setItem(draftStorageKey, JSON.stringify({
				caption,
				sportType,
				skillTag
			}));
		} catch {}
	}, [
		open,
		stage,
		caption,
		sportType,
		skillTag,
		draftStorageKey
	]);
	function handleDiscardDraft() {
		setCaption("");
		setSportType("Cricket");
		setSkillTag(isDrillMode ? getSkillDrillTags("Cricket")[0] || "" : "");
		setDraftRestored(false);
		try {
			window.localStorage.removeItem(draftStorageKey);
		} catch {}
	}
	(0, import_react.useEffect)(() => {
		if (!selectedFile) {
			setPreviewUrl("");
			return;
		}
		const url = URL.createObjectURL(selectedFile);
		setPreviewUrl(url);
		return () => URL.revokeObjectURL(url);
	}, [selectedFile]);
	if (!open) return null;
	async function handleFilePicked(file) {
		if (!file) return;
		setErrorMsg(null);
		const mime = normalizeMime(file);
		if (!(config.allowedMimeTypes.includes(mime) || mime.startsWith("video/") || /\.(mp4|m4v|mov|webm|3gp|3g2|mkv|avi)$/i.test(file.name || ""))) {
			setErrorMsg("Unsupported format. Please choose an MP4, WebM, MOV, 3GP, or MKV video.");
			return;
		}
		if (file.size > config.maxSizeBytes) {
			setErrorMsg(`Video size exceeds ${config.maxSizeMb} MB limit.`);
			return;
		}
		try {
			const meta = await readVideoFileMetadataAndPoster(file);
			if (meta.durationSeconds > 0 && meta.durationSeconds < config.minDurationSeconds) {
				setErrorMsg(`Skill video must be at least ${config.minDurationSeconds}s long.`);
				return;
			}
			if (meta.durationSeconds > config.maxDurationSeconds) {
				setPendingTrimFile(file);
				setTrimModalOpen(true);
				return;
			}
			setSelectedFile(file);
			setPosterBlob(meta.posterBlob);
			const initialCover = meta.durationSeconds > .7 ? .45 : 0;
			setCoverTimestampSeconds(initialCover);
			setDurationSeconds(meta.durationSeconds > 0 ? Number(meta.durationSeconds.toFixed(1)) : 2);
			setVideoWidth(meta.width || null);
			setVideoHeight(meta.height || null);
		} catch {
			setSelectedFile(file);
			setPosterBlob(null);
			setCoverTimestampSeconds(0);
			setDurationSeconds(2);
			setErrorMsg(null);
			extractVideoPosterBlob(file).then((blob) => {
				if (blob) setPosterBlob(blob);
			});
		}
	}
	function handleScrubCoverFrame(nextSec) {
		setCoverTimestampSeconds(nextSec);
		const vid = previewVideoRef.current;
		if (!vid) return;
		try {
			vid.pause();
			vid.currentTime = nextSec;
		} catch {}
	}
	async function handlePublish(e) {
		e?.preventDefault();
		if (!selectedFile) {
			setErrorMsg("Please select a vertical video first.");
			return;
		}
		if (stage === "uploading" || stage === "processing") return;
		const controller = new AbortController();
		abortRef.current = controller;
		setErrorMsg(null);
		setUploadPct(1);
		setStage("uploading");
		try {
			const mimeType = normalizeMime(selectedFile);
			const effectiveDuration = durationSeconds && Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 2;
			const safeCoverSeconds = Number(Math.max(0, Math.min(coverTimestampSeconds, Math.max(0, effectiveDuration - .1))).toFixed(1));
			const signature = await reelService.requestUploadSignature({
				mimeType,
				bytes: selectedFile.size,
				durationSeconds: effectiveDuration,
				fileName: selectedFile.name,
				nativeUpload: Capacitor.isNativePlatform()
			});
			let effectivePosterBlob = posterBlob;
			if (!effectivePosterBlob && signature.mode !== "cloudinary_direct") effectivePosterBlob = await extractVideoPosterBlob(selectedFile).catch(() => null);
			const uploaded = await uploadVideoWithProgress(selectedFile, signature, {
				durationSeconds: effectiveDuration,
				width: videoWidth,
				height: videoHeight,
				thumbnailBlob: signature.mode === "cloudinary_direct" ? null : effectivePosterBlob,
				coverTimestampSeconds: safeCoverSeconds,
				signal: controller.signal,
				onProgress: (pct) => setUploadPct(pct)
			});
			setUploadPct(100);
			setStage("processing");
			const created = await reelService.createReel({
				rawUrl: uploaded.rawUrl,
				publicId: uploaded.publicId,
				storageProvider: uploaded.storageProvider,
				thumbnailUrl: uploaded.thumbnailUrl || deriveVideoPosterUrl(uploaded.rawUrl) || void 0,
				durationSeconds: uploaded.durationSeconds ?? effectiveDuration,
				width: uploaded.width ?? videoWidth,
				height: uploaded.height ?? videoHeight,
				bytes: uploaded.bytes ?? selectedFile.size,
				mimeType: uploaded.mimeType || mimeType,
				caption: caption.trim(),
				sportType,
				skillTag: skillTag.trim() || void 0,
				coverTimestampSeconds: safeCoverSeconds
			});
			setStage("done");
			try {
				window.localStorage.removeItem(draftStorageKey);
			} catch {}
			setCaption("");
			setSkillTag("");
			setDraftRestored(false);
			onCreated(created);
		} catch (err) {
			if (err?.name === "AbortError") {
				setStage("idle");
				setUploadPct(0);
				return;
			}
			setStage("error");
			setErrorMsg(extractApiError(err, "Failed to upload Skill. Please retry."));
		} finally {
			abortRef.current = null;
		}
	}
	const busy = stage === "uploading" || stage === "processing";
	const captionDisplayLimit = caption.length > 300 ? 500 : 300;
	const shellClass = isDarkArena ? "bg-[#0C121D] border-white/12 text-white" : "bg-white border-slate-200/90 text-slate-900";
	const labelClass = isDarkArena ? "text-slate-100" : "text-slate-800";
	const mutedLabelClass = isDarkArena ? "text-slate-400" : "text-slate-500";
	const fieldClass = isDarkArena ? "bg-[#121927] border-slate-600/55 text-slate-100 placeholder:text-slate-400 focus:border-[#FF6B00] focus:ring-[#FF6B00]/30" : "bg-slate-50/80 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FF6B00] focus:ring-[#FF6B00]/20";
	const panelBoxClass = isDarkArena ? "bg-[#111826] border-white/10 text-slate-200" : "bg-slate-50 border-slate-200 text-slate-700";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		onClick: (e) => {
			e.stopPropagation();
			if (e.target === e.currentTarget && !busy) onClose();
		},
		className: "fixed inset-0 z-[85] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			onClick: (e) => e.stopPropagation(),
			role: "dialog",
			"aria-label": isDrillMode ? "Add Skill Drill" : "Upload Video",
			className: `w-full sm:max-w-[500px] rounded-t-[26px] sm:rounded-[26px] max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl border ${shellClass}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `relative px-4 sm:px-5 pt-3.5 pb-4 shrink-0 overflow-hidden ${isDarkArena ? "bg-gradient-to-br from-[#0F172A] via-[#0C121D] to-[#1E130D]" : "bg-gradient-to-br from-[#0F1B33] via-[#132240] to-[#231610]"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: player_card_cricket_1797860700148_default,
						alt: "",
						"aria-hidden": "true",
						className: "absolute right-0 top-0 bottom-0 w-[68%] h-full object-cover object-right opacity-55 pointer-events-none select-none"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: `absolute inset-0 pointer-events-none ${isDarkArena ? "bg-gradient-to-r from-[#0C121D] via-[#0C121D]/82 to-transparent" : "bg-gradient-to-r from-[#0F1B33] via-[#0F1B33]/80 to-transparent"}`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
						viewBox: "0 0 360 90",
						preserveAspectRatio: "none",
						"aria-hidden": "true",
						className: "absolute right-0 bottom-0 w-[260px] h-[52px] pointer-events-none select-none",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: "M10 90 C115 80, 235 55, 360 8 L360 90 Z",
							fill: "url(#drill-hero-swoosh)",
							opacity: "0.9"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
							id: "drill-hero-swoosh",
							x1: "0",
							y1: "1",
							x2: "1",
							y2: "0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
									offset: "0%",
									stopColor: "#FF6B00",
									stopOpacity: "0"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
									offset: "55%",
									stopColor: "#FF6B00",
									stopOpacity: "0.65"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
									offset: "100%",
									stopColor: "#FF8C24",
									stopOpacity: "0.98"
								})
							]
						}) })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-10 flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
							variant: "white",
							themeTone: "dark",
							size: "xs"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								if (busy) abortRef.current?.abort();
								onClose();
							},
							"aria-label": "Close Skill uploader",
							className: "w-8 h-8 rounded-full hover:bg-white/15 text-white/90 flex items-center justify-center transition-colors cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-10 mt-3 max-w-[300px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "font-display font-extrabold text-white text-[20px] sm:text-[22px] tracking-tight leading-tight flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-5 h-5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDrillMode ? "Add Skill Drill" : "Upload Video" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[12px] sm:text-[12.5px] text-slate-200/85 mt-1 leading-snug",
							children: isDrillMode ? "Share a training drill, technique, or practice tip." : "Share a match moment, skill drill, or highlight clip."
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handlePublish,
				className: "flex-1 min-h-0 flex flex-col overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4",
					children: [
						draftRestored && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${isDarkArena ? "bg-amber-500/10 border-amber-400/30 text-amber-200" : "bg-amber-50 border-amber-200 text-amber-900"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold",
								children: "Caption draft restored"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleDiscardDraft,
								className: "font-bold text-[#FF6B00] hover:underline cursor-pointer",
								children: "Discard"
							})]
						}),
						quotaBlocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-3 rounded-xl border text-xs flex items-start gap-2 ${isDarkArena ? "bg-amber-500/10 border-amber-400/30 text-amber-200" : "bg-amber-50 border-amber-200 text-amber-900"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-amber-500 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Monthly Cloudinary free-tier safety limit (",
								config.usage.thresholdPercent,
								"%) reached. New uploads are temporarily paused to protect free usage."
							] })]
						}),
						errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-red-500/12 border border-red-500/35 text-xs text-red-600 dark:text-red-300 flex items-start justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorMsg }), stage === "error" && selectedFile && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void handlePublish(),
								className: "px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold shrink-0 cursor-pointer",
								children: "Retry"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: fileInputRef,
							type: "file",
							accept: "video/*,video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.3gp,.mkv",
							onChange: (e) => {
								handleFilePicked(e.target.files?.[0]);
								e.currentTarget.value = "";
							},
							className: "hidden"
						}),
						!selectedFile ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "button",
							tabIndex: 0,
							onDragOver: (e) => {
								e.preventDefault();
								if (!quotaBlocked && !busy) setDragActive(true);
							},
							onDragLeave: () => setDragActive(false),
							onDrop: (e) => {
								e.preventDefault();
								setDragActive(false);
								if (quotaBlocked || busy) return;
								const dropped = e.dataTransfer.files?.[0];
								if (dropped) handleFilePicked(dropped);
							},
							onClick: () => {
								if (!quotaBlocked && !busy) fileInputRef.current?.click();
							},
							onKeyDown: (e) => {
								if ((e.key === "Enter" || e.key === " ") && !quotaBlocked && !busy) {
									e.preventDefault();
									fileInputRef.current?.click();
								}
							},
							className: `relative w-full min-h-[212px] rounded-2xl border-[1.5px] border-dashed overflow-hidden flex flex-col items-center justify-center gap-2.5 p-6 text-center transition-all cursor-pointer select-none ${quotaBlocked || busy ? "opacity-50 pointer-events-none" : ""} ${dragActive ? "border-[#FF6B00] bg-[#FF6B00]/12 scale-[1.01]" : isDarkArena ? "border-[#FF6B00]/55 bg-[#0D131F] hover:border-[#FF6B00]" : "border-[#FF6B00]/55 bg-gradient-to-b from-orange-50/60 via-white to-orange-50/40 hover:border-[#FF6B00]"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									"aria-hidden": "true",
									className: `absolute inset-x-0 bottom-0 h-20 pointer-events-none ${isDarkArena ? "bg-[radial-gradient(ellipse_at_bottom,rgba(255,107,0,0.20),transparent_70%)]" : "bg-[radial-gradient(ellipse_at_bottom,rgba(255,107,0,0.14),transparent_70%)]"}`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {
									"aria-hidden": "true",
									className: `absolute right-6 top-1/2 -translate-y-1/2 w-16 h-16 fill-current pointer-events-none ${isDarkArena ? "text-white/[0.045]" : "text-slate-900/[0.045]"}`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "relative z-10 w-13 h-13 rounded-2xl bg-[#FF6B00]/14 border border-[#FF6B00]/25 text-[#FF6B00] flex items-center justify-center shadow-[0_0_24px_rgba(255,107,0,0.22)]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Video, { className: "w-7 h-7" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative z-10 space-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[16px] font-extrabold tracking-tight ${labelClass}`,
										children: "Upload Vertical Video (9:16)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `text-[12px] ${mutedLabelClass}`,
										children: [
											"MP4, WebM or MOV • ",
											config.minDurationSeconds,
											"s – ",
											config.maxDurationSeconds,
											"s • Max",
											" ",
											config.maxSizeMb,
											" MB"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "relative z-10 mt-1 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#F45A00] text-white text-[13.5px] font-extrabold shadow-[0_6px_20px_rgba(255,107,0,0.35)]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Choose Video" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `relative z-10 text-[11.5px] ${mutedLabelClass}`,
									children: "or drag & drop here"
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row gap-4 items-center sm:items-start",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `w-36 aspect-[9/16] rounded-2xl bg-slate-950 overflow-hidden relative shrink-0 border ${isDarkArena ? "border-white/15" : "border-slate-200"}`,
									children: previewUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
										ref: previewVideoRef,
										src: previewUrl,
										controls: true,
										muted: true,
										playsInline: true,
										onSeeked: (e) => {
											captureVideoFrameBlob(e.currentTarget).then((blob) => {
												if (blob) setPosterBlob(blob);
											});
										},
										className: "w-full h-full object-cover"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1 w-full space-y-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-3 rounded-xl border text-xs space-y-1 ${panelBoxClass}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `font-bold truncate ${labelClass}`,
												children: selectedFile.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: `tabular-nums ${mutedLabelClass}`,
												children: [
													(selectedFile.size / 1048576).toFixed(2),
													" MB",
													durationSeconds ? ` · ${durationSeconds}s` : "",
													videoWidth && videoHeight ? ` · ${videoWidth}×${videoHeight}` : ""
												]
											})]
										}),
										!busy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => fileInputRef.current?.click(),
												className: `min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${panelBoxClass}`,
												children: "Change Video"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setPendingTrimFile(selectedFile);
													setTrimModalOpen(true);
												},
												className: `min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${panelBoxClass}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scissors, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Trim" })]
											})]
										}),
										!busy && durationSeconds && durationSeconds > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `p-3 rounded-xl border space-y-1.5 ${panelBoxClass}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														htmlFor: "reel-cover-scrubber",
														className: `font-bold ${labelClass}`,
														children: "Cover Thumbnail Frame"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono font-bold text-[#FF6B00] tabular-nums",
														children: [coverTimestampSeconds.toFixed(1), "s"]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													id: "reel-cover-scrubber",
													type: "range",
													min: 0,
													max: Math.max(.5, Number(durationSeconds.toFixed(1))),
													step: .1,
													value: Math.min(coverTimestampSeconds, durationSeconds),
													onChange: (e) => handleScrubCoverFrame(Number(e.target.value)),
													className: "w-full accent-[#FF6B00] cursor-pointer"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `text-[11px] ${mutedLabelClass}`,
													children: "Slide to pick the sharpest action frame for your feed cover."
												})
											]
										})
									]
								})]
							})
						}),
						(stage === "uploading" || stage === "processing" || stage === "done") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-2xl bg-slate-900 border border-white/10 text-white space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-xs font-bold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [stage === "uploading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-[#FF6B00]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "1. Video Upload" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums",
										children: [uploadPct, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full h-2 rounded-full bg-slate-800 overflow-hidden",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-[#FF6B00] transition-all duration-150",
										style: { width: `${uploadPct}%` }
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 font-semibold",
									children: [stage === "processing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-amber-400" }) : stage === "done" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "2. Optimization & Thumbnail" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-300",
									children: stage === "uploading" ? "Waiting..." : stage === "processing" ? "Optimizing MP4 & poster..." : "Ready"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between mb-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: `inline-flex items-center gap-1.5 text-[12.5px] font-bold ${labelClass}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Caption ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#FF6B00]",
									children: "*"
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `text-[11px] font-medium tabular-nums ${mutedLabelClass}`,
								children: [
									caption.length,
									" / ",
									captionDisplayLimit
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							maxLength: 500,
							disabled: busy,
							value: caption,
							onChange: (e) => setCaption(e.target.value),
							placeholder: isDrillMode ? "Describe this training drill, coaching cue, or practice tips..." : "Describe this match moment, drill, or highlight...",
							className: `w-full px-3.5 py-2.5 text-[13px] border rounded-xl focus:outline-none focus:ring-2 resize-none ${fieldClass}`
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2.5 sm:gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: `inline-flex items-center gap-1.5 text-[12.5px] font-bold mb-1.5 ${labelClass}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Sport ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#FF6B00]",
									children: "*"
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										disabled: busy,
										value: sportType,
										onChange: (e) => {
											const nextSport = e.target.value;
											setSportType(nextSport);
											if (isDrillMode) setSkillTag(getSkillDrillTags(nextSport)[0] || "");
											else setSkillTag("");
										},
										className: `w-full min-h-[44px] pl-9 pr-7 text-[13px] font-semibold border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`,
										children: SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: sp,
											className: isDarkArena ? "bg-[#0F172A] text-white" : "",
											children: sp
										}, sp))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}` })
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: `inline-flex items-center gap-1.5 text-[12.5px] font-bold mb-1.5 ${labelClass}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Skill Drill Tag",
									" ",
									isDrillMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#FF6B00]",
										children: "*"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-normal ${mutedLabelClass}`,
										children: "(Opt)"
									})
								] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, { className: "w-4 h-4 text-[#FF6B00] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										disabled: busy,
										value: skillTag,
										onChange: (e) => setSkillTag(e.target.value),
										className: `w-full min-h-[44px] pl-9 pr-7 text-[13px] font-semibold border rounded-xl appearance-none cursor-pointer focus:outline-none focus:ring-2 ${fieldClass}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											className: isDarkArena ? "bg-[#0F172A] text-white" : "",
											children: "General Highlight"
										}), availableDrillTags.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: tag,
											className: isDarkArena ? "bg-[#0F172A] text-white" : "",
											children: tag
										}, tag))]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedLabelClass}` })
								]
							})] })]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `px-4 sm:px-5 pt-2.5 pb-[max(1rem,calc(0.75rem+env(safe-area-inset-bottom,0px)))] space-y-2.5 shrink-0 border-t ${isDarkArena ? "bg-[#0A0F18] border-white/10" : "bg-white border-slate-200"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `px-3 py-2 rounded-xl border flex items-center gap-2 text-[11.5px] ${isDarkArena ? "bg-[#191512] border-[#FF6B00]/22 text-slate-300" : "bg-orange-50/70 border-orange-200/80 text-slate-700"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cloud, { className: "w-4 h-4 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: busy ? stage === "uploading" ? `Uploading video (${uploadPct}%)...` : "Optimizing MP4 & thumbnail..." : "Draft saves automatically." })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-12 gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								if (busy) abortRef.current?.abort();
								else onClose();
							},
							className: `col-span-5 min-h-[46px] rounded-2xl border text-[14px] font-bold transition-colors active:scale-[.98] cursor-pointer ${isDarkArena ? "border-slate-600/70 bg-transparent hover:bg-white/5 text-white" : "border-slate-300 bg-white hover:bg-slate-100 text-slate-800"}`,
							children: busy ? "Cancel Upload" : "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: !selectedFile || busy || quotaBlocked,
							className: "col-span-7 min-h-[46px] rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#F45A00] hover:brightness-105 disabled:opacity-50 text-white text-[14px] font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(255,107,0,0.35)] active:scale-[.98] transition-all cursor-pointer",
							children: [busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stage === "uploading" ? `Uploading ${uploadPct}%` : stage === "processing" ? "Optimizing..." : isDrillMode ? "Publish Skill Drill" : "Publish Video" })]
						})]
					})]
				})]
			})]
		})
	}), trimModalOpen && pendingTrimFile && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VideoTrimmerModal, {
		open: trimModalOpen,
		file: pendingTrimFile,
		maxDurationSeconds: config.maxDurationSeconds,
		title: `Trim Skill (Max ${config.maxDurationSeconds}s)`,
		onCancel: () => {
			setTrimModalOpen(false);
			setPendingTrimFile(null);
		},
		onApply: (trimmedFile, dur) => {
			setTrimModalOpen(false);
			setPendingTrimFile(null);
			setSelectedFile(trimmedFile);
			setDurationSeconds(Number(dur.toFixed(1)));
			setPosterBlob(null);
			extractVideoPosterBlob(trimmedFile).then((blob) => {
				if (blob) setPosterBlob(blob);
			});
		}
	})] });
}
export { CreateReelModal };
