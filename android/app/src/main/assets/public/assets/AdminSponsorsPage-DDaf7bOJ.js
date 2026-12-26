import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Fi as Award, Sr as EyeOff, j as Trash2, xr as Eye, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { A as EmptyState, Gt as SPONSOR_TRANSITION_OPTIONS, Ot as useStreamsListQuery, P as TableSkeleton, Tt as useTournamentsListQuery, Wt as SPONSOR_ANIMATION_OPTIONS, d as Modal, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { o as useAdminSponsorOverlaysQuery, s as useAdminSponsorsListQuery } from "./useAdminQueries-opNF4hvK.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CE4nGXKF.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/pages/admin/AdminSponsorsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminSponsorsPage() {
	const { adminId } = useViewerScope();
	const queryClient = useQueryClient();
	const sponsorsQuery = useAdminSponsorsListQuery(adminId);
	const overlaysQuery = useAdminSponsorOverlaysQuery(adminId);
	const tournamentsQuery = useTournamentsListQuery();
	const streamsQuery = useStreamsListQuery();
	const sponsors = sponsorsQuery.data ?? [];
	const overlays = overlaysQuery.data ?? [];
	const tournaments = tournamentsQuery.data ?? [];
	const streams = streamsQuery.data ?? [];
	const loading = sponsorsQuery.isLoading && !sponsorsQuery.data || overlaysQuery.isLoading && !overlaysQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const firstQueryError = sponsorsQuery.error || overlaysQuery.error || tournamentsQuery.error || streamsQuery.error;
	const error = mutationError || (firstQueryError ? extractApiError(firstQueryError, "Failed to load sponsors & overlays.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [tab, setTab] = (0, import_react.useState)("SPONSORS");
	const [sponsorModalOpen, setSponsorModalOpen] = (0, import_react.useState)(false);
	const [editingSponsor, setEditingSponsor] = (0, import_react.useState)(null);
	const [name, setName] = (0, import_react.useState)("");
	const [logoUrl, setLogoUrl] = (0, import_react.useState)("");
	const [websiteUrl, setWebsiteUrl] = (0, import_react.useState)("");
	const [contactInfo, setContactInfo] = (0, import_react.useState)("");
	const [sponsorshipType, setSponsorshipType] = (0, import_react.useState)("Title Sponsor");
	const [placement, setPlacement] = (0, import_react.useState)("live_match");
	const [tagline, setTagline] = (0, import_react.useState)("");
	const [ctaText, setCtaText] = (0, import_react.useState)("Visit Partner");
	const [tournamentId, setTournamentId] = (0, import_react.useState)("");
	const [liveStreamId, setLiveStreamId] = (0, import_react.useState)("");
	const [isPublished, setIsPublished] = (0, import_react.useState)(true);
	const [isActive, setIsActive] = (0, import_react.useState)(true);
	const [savingSponsor, setSavingSponsor] = (0, import_react.useState)(false);
	const [overlayModalOpen, setOverlayModalOpen] = (0, import_react.useState)(false);
	const [editingOverlay, setEditingOverlay] = (0, import_react.useState)(null);
	const [ovSponsorId, setOvSponsorId] = (0, import_react.useState)("");
	const [ovStreamId, setOvStreamId] = (0, import_react.useState)("");
	const [ovTournamentId, setOvTournamentId] = (0, import_react.useState)("");
	const [ovPosition, setOvPosition] = (0, import_react.useState)("TOP");
	const [ovDuration, setOvDuration] = (0, import_react.useState)("12");
	const [ovOrder, setOvOrder] = (0, import_react.useState)("1");
	const [ovMode, setOvMode] = (0, import_react.useState)("BANNER");
	const [ovText, setOvText] = (0, import_react.useState)("");
	const [ovVisible, setOvVisible] = (0, import_react.useState)(true);
	const [ovAnimation, setOvAnimation] = (0, import_react.useState)("pulse");
	const [ovTransition, setOvTransition] = (0, import_react.useState)("fade");
	const [ovTransitionMs, setOvTransitionMs] = (0, import_react.useState)("450");
	const [ovRepeatIntervalSec, setOvRepeatIntervalSec] = (0, import_react.useState)("0");
	const [ovRepeatContinuously, setOvRepeatContinuously] = (0, import_react.useState)(true);
	const [ovTimeoutFullscreen, setOvTimeoutFullscreen] = (0, import_react.useState)(true);
	const [savingOverlay, setSavingOverlay] = (0, import_react.useState)(false);
	const [deleteSponsorTarget, setDeleteSponsorTarget] = (0, import_react.useState)(null);
	const [deleteOverlayTarget, setDeleteOverlayTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const loadAll = (0, import_react.useCallback)(async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.adminRoot }),
			queryClient.invalidateQueries({ queryKey: ["sponsors"] }),
			queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot }),
			queryClient.invalidateQueries({ queryKey: queryKeys.matchesRoot })
		]);
	}, [queryClient]);
	useScrollRestoration(`admin-sponsors-${tab}`, { ready: !loading });
	function openNewSponsor() {
		setEditingSponsor(null);
		setName("");
		setLogoUrl("");
		setWebsiteUrl("");
		setContactInfo("");
		setSponsorshipType("Title Sponsor");
		setPlacement("live_match");
		setTagline("");
		setCtaText("Visit Partner");
		setTournamentId("");
		setLiveStreamId("");
		setIsPublished(true);
		setIsActive(true);
		setSponsorModalOpen(true);
	}
	function openEditSponsor(s) {
		setEditingSponsor(s);
		setName(s.name);
		setLogoUrl(s.logoUrl || "");
		setWebsiteUrl(s.websiteUrl || "");
		setContactInfo(s.contactInfo || "");
		setSponsorshipType(s.sponsorshipType || "Title Sponsor");
		setPlacement(s.placement || "live_match");
		setTagline(s.tagline || "");
		setCtaText(s.ctaText || "Visit Partner");
		setTournamentId(typeof s.tournamentId === "object" && s.tournamentId ? s.tournamentId._id : s.tournamentId || "");
		setLiveStreamId(typeof s.liveStreamId === "object" && s.liveStreamId ? s.liveStreamId._id : s.liveStreamId || "");
		setIsPublished(s.isPublished);
		setIsActive(s.isActive);
		setSponsorModalOpen(true);
	}
	async function handleSaveSponsor(e) {
		e.preventDefault();
		try {
			setSavingSponsor(true);
			setError(null);
			const payload = {
				name: name.trim(),
				logoUrl: logoUrl.trim(),
				websiteUrl: websiteUrl.trim(),
				contactInfo: contactInfo.trim(),
				sponsorshipType: sponsorshipType.trim(),
				placement,
				tagline: tagline.trim(),
				ctaText: ctaText.trim() || "Visit Partner",
				tournamentId: tournamentId || null,
				liveStreamId: liveStreamId || null,
				isPublished,
				isActive
			};
			if (editingSponsor) {
				await platformOpsService.updateSponsor(editingSponsor.id, payload);
				setSuccess("Sponsor updated.");
			} else {
				await platformOpsService.createSponsor(payload);
				setSuccess("Sponsor created.");
			}
			setSponsorModalOpen(false);
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to save sponsor."));
		} finally {
			setSavingSponsor(false);
		}
	}
	async function handleSaveOverlay(e) {
		e.preventDefault();
		if (!ovSponsorId) {
			setError("Select a sponsor for the broadcast overlay.");
			return;
		}
		try {
			setSavingOverlay(true);
			setError(null);
			const payload = {
				sponsorId: ovSponsorId,
				liveStreamId: ovStreamId || null,
				tournamentId: ovTournamentId || null,
				position: ovPosition,
				durationSeconds: Math.max(2, Number(ovDuration) || 12),
				displayOrder: Math.max(1, Number(ovOrder) || 1),
				mode: ovMode,
				announcementText: ovText.trim(),
				isVisible: ovVisible,
				animation: ovAnimation,
				transition: ovTransition,
				transitionDurationMs: Math.max(100, Math.min(3e3, Number(ovTransitionMs) || 450)),
				repeatIntervalSeconds: Math.max(0, Number(ovRepeatIntervalSec) || 0),
				repeatContinuously: ovRepeatContinuously,
				showOnTimeoutFullscreen: ovTimeoutFullscreen
			};
			if (editingOverlay) {
				await platformOpsService.updateSponsorOverlay(editingOverlay.id, payload);
				setSuccess("Broadcast sponsor overlay updated.");
			} else {
				await platformOpsService.createSponsorOverlay(payload);
				setSuccess("Broadcast sponsor overlay configured.");
			}
			setOverlayModalOpen(false);
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to save sponsor overlay."));
		} finally {
			setSavingOverlay(false);
		}
	}
	function openEditOverlay(ov) {
		setEditingOverlay(ov);
		setOvSponsorId(typeof ov.sponsorId === "object" && ov.sponsorId ? ov.sponsorId._id || ov.sponsorId.id || "" : ov.sponsorId || "");
		setOvStreamId(typeof ov.liveStreamId === "object" && ov.liveStreamId ? ov.liveStreamId._id || "" : ov.liveStreamId || "");
		setOvTournamentId(typeof ov.tournamentId === "object" && ov.tournamentId ? ov.tournamentId._id || "" : ov.tournamentId || "");
		setOvPosition(ov.position || "TOP");
		setOvDuration(String(ov.durationSeconds ?? 12));
		setOvOrder(String(ov.displayOrder ?? 1));
		setOvMode(ov.mode || "BANNER");
		setOvText(ov.announcementText || "");
		setOvVisible(ov.isVisible !== false);
		setOvAnimation(ov.animation || "pulse");
		setOvTransition(ov.transition || "fade");
		setOvTransitionMs(String(ov.transitionDurationMs ?? 450));
		setOvRepeatIntervalSec(String(ov.repeatIntervalSeconds ?? 0));
		setOvRepeatContinuously(ov.repeatContinuously !== false);
		setOvTimeoutFullscreen(ov.showOnTimeoutFullscreen !== false);
		setOverlayModalOpen(true);
	}
	async function toggleOverlayVisibility(ov) {
		try {
			await platformOpsService.updateSponsorOverlay(ov.id, { isVisible: !ov.isVisible });
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Failed to toggle overlay visibility."));
		}
	}
	async function confirmDelete() {
		try {
			setDeleting(true);
			if (deleteSponsorTarget) {
				await platformOpsService.deleteSponsor(deleteSponsorTarget.id);
				setDeleteSponsorTarget(null);
				setSuccess("Sponsor removed.");
			} else if (deleteOverlayTarget) {
				await platformOpsService.deleteSponsorOverlay(deleteOverlayTarget.id);
				setDeleteOverlayTarget(null);
				setSuccess("Overlay removed.");
			}
			await loadAll();
		} catch (err) {
			setError(extractApiError(err, "Delete operation failed."));
		} finally {
			setDeleting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Sponsors & Broadcast Overlays"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Manage tournament sponsors and non-intrusive broadcast sponsor banners. Only active, published sponsors appear on live streams."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: openNewSponsor,
						className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Sponsor" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setEditingOverlay(null);
							setOvSponsorId(sponsors[0]?.id || "");
							setOvStreamId("");
							setOvTournamentId("");
							setOvPosition("TOP");
							setOvDuration("12");
							setOvOrder("1");
							setOvMode("BANNER");
							setOvText("");
							setOvVisible(true);
							setOvAnimation("pulse");
							setOvTransition("fade");
							setOvTransitionMs("450");
							setOvRepeatIntervalSec("0");
							setOvRepeatContinuously(true);
							setOvTimeoutFullscreen(true);
							setOverlayModalOpen(true);
						},
						disabled: sponsors.length === 0,
						className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Overlay" })]
					})]
				})]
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
				className: "flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setTab("SPONSORS"),
					className: `min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md ${tab === "SPONSORS" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
					children: [
						"Sponsors (",
						sponsors.length,
						")"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setTab("OVERLAYS"),
					className: `min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md ${tab === "OVERLAYS" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`,
					children: [
						"Stream Overlays (",
						overlays.length,
						")"
					]
				})]
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : tab === "SPONSORS" ? sponsors.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-6 h-6" }),
				title: "No sponsors added",
				description: "Add real local sponsors to feature them on tournaments and live broadcast overlays."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Sponsor"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Tier & Placement"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Scope"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Performance"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Visibility"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: sponsors.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "hover:bg-slate-50",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [s.logoUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
											src: s.logoUrl,
											alt: s.name,
											name: s.name,
											variant: "team",
											maxWidth: 96,
											className: "w-9 h-9 rounded bg-slate-50 border border-slate-200 p-1 shrink-0",
											imgClassName: "w-full h-full object-contain"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-semibold text-slate-900",
											children: s.name
										}), s.websiteUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs text-slate-500 truncate max-w-[200px]",
											children: s.websiteUrl
										})] })]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-xs text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-semibold",
										children: s.sponsorshipType || "Partner"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "font-mono text-[11px] text-[#EA580C]",
										children: s.placement || "live_match"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 text-xs text-slate-600",
									children: typeof s.tournamentId === "object" && s.tournamentId ? s.tournamentId.name : typeof s.liveStreamId === "object" && s.liveStreamId ? s.liveStreamId.matchTitle || "Stream" : "Platform-wide"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-xs font-mono tabular-nums text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [s.impressionsCount ?? 0, " views"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-[11px] text-emerald-600",
										children: [s.clicksCount ?? 0, " clicks"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 text-xs",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded font-semibold ${s.isActive && s.isPublished ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`,
										children: s.isActive && s.isPublished ? "Published & Active" : "Hidden / Inactive"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-right whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openEditSponsor(s),
										className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setDeleteSponsorTarget(s),
										className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
									})]
								})
							]
						}, s.id))
					})]
				})
			}) : overlays.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-6 h-6" }),
				title: "No broadcast sponsor overlays configured",
				description: "Create timed banner or announcement overlays for specific streams or tournaments."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Sponsor"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Target Stream / Tournament"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Mode & Position"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Rotation"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: overlays.map((ov) => {
							const spObj = typeof ov.sponsorId === "object" ? ov.sponsorId : ov.sponsor;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 font-semibold text-slate-900",
										children: spObj?.name || "Sponsor"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-3 px-4 text-xs text-slate-600",
										children: typeof ov.liveStreamId === "object" && ov.liveStreamId ? ov.liveStreamId.matchTitle || `${ov.liveStreamId.teamAName} vs ${ov.liveStreamId.teamBName}` : typeof ov.tournamentId === "object" && ov.tournamentId ? ov.tournamentId.name : "Global"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-xs text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											ov.mode,
											" · ",
											ov.position
										] }), ov.announcementText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-slate-500 truncate max-w-[220px]",
											children: ov.announcementText
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 font-mono text-xs text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											ov.durationSeconds,
											"s (#",
											ov.displayOrder,
											")",
											ov.repeatContinuously !== false ? " · Loop" : " · Once"
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-[11px] text-slate-400",
											children: [
												ov.animation || "pulse",
												" · ",
												ov.transition || "fade",
												" (",
												ov.transitionDurationMs || 450,
												"ms)",
												(ov.repeatIntervalSeconds ?? 0) > 0 ? ` · +${ov.repeatIntervalSeconds}s gap` : ""
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "py-3 px-4 text-right whitespace-nowrap",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => openEditOverlay(ov),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => toggleOverlayVisibility(ov),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
												children: ov.isVisible ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Visible" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hidden" })] })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setDeleteOverlayTarget(ov),
												className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
											})
										]
									})
								]
							}, ov.id);
						})
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: sponsorModalOpen,
				onClose: () => setSponsorModalOpen(false),
				title: editingSponsor ? "Edit Sponsor" : "Add Sponsor",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveSponsor,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "Sponsor Name *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: name,
										onChange: (e) => setName(e.target.value),
										className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Sponsorship Tier"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: sponsorshipType,
									onChange: (e) => setSponsorshipType(e.target.value),
									placeholder: "Title Sponsor, Kit Partner...",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Contact Info"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: contactInfo,
									onChange: (e) => setContactInfo(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Placement Slot"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: placement,
									onChange: (e) => setPlacement(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "live_match",
											children: "Live Match View (live_match)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "home_feed",
											children: "Home Feed Banner (home_feed)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "tournament_banner",
											children: "Tournament Banner (tournament_banner)"
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "CTA Label"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: ctaText,
									onChange: (e) => setCtaText(e.target.value),
									placeholder: "Visit Partner",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "Tagline / Offer Copy (Optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: tagline,
										onChange: (e) => setTagline(e.target.value),
										placeholder: "Official Cricket Equipment & Kit Partner",
										className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Logo URL"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: logoUrl,
									onChange: (e) => setLogoUrl(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Website URL"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: websiteUrl,
									onChange: (e) => setWebsiteUrl(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Tournament (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: tournamentId,
									onChange: (e) => setTournamentId(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "All Tournaments"
									}), tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: t.id,
										children: t.name
									}, t.id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Live Stream (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: liveStreamId,
									onChange: (e) => setLiveStreamId(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "All Streams"
									}), streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: s.id,
										children: s.matchTitle || `${s.teamAName} vs ${s.teamBName}` || s.youtubeVideoId
									}, s.id))]
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: isPublished,
									onChange: (e) => setIsPublished(e.target.checked),
									className: "w-4 h-4 rounded border-slate-300"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Published" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: isActive,
									onChange: (e) => setIsActive(e.target.checked),
									className: "w-4 h-4 rounded border-slate-300"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Active" })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSponsorModalOpen(false),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingSponsor,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: savingSponsor ? "Saving..." : "Save Sponsor"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: overlayModalOpen,
				onClose: () => setOverlayModalOpen(false),
				title: editingOverlay ? "Edit Broadcast Sponsor Overlay" : "Add Broadcast Sponsor Overlay",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveOverlay,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Sponsor *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: ovSponsorId,
							onChange: (e) => setOvSponsorId(e.target.value),
							required: true,
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Select Sponsor"
							}), sponsors.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: s.id,
								children: s.name
							}, s.id))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Stream (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: ovStreamId,
									onChange: (e) => setOvStreamId(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Any stream"
									}), streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: s.id,
										children: s.matchTitle || `${s.teamAName} vs ${s.teamBName}` || s.youtubeVideoId
									}, s.id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Tournament (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: ovTournamentId,
									onChange: (e) => setOvTournamentId(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Any tournament"
									}), tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: t.id,
										children: t.name
									}, t.id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Mode"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: ovMode,
									onChange: (e) => setOvMode(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "BANNER",
										children: "Banner Pill"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ANNOUNCEMENT",
										children: "Announcement Strip"
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Position"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: ovPosition,
									onChange: (e) => setOvPosition(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "TOP",
											children: "Top"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BOTTOM",
											children: "Bottom"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "LEFT",
											children: "Left"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "RIGHT",
											children: "Right"
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Show Time (seconds)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 2,
									max: 300,
									value: ovDuration,
									onChange: (e) => setOvDuration(e.target.value),
									placeholder: "e.g., 15",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Repeat After (seconds)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 3600,
									value: ovRepeatIntervalSec,
									onChange: (e) => setOvRepeatIntervalSec(e.target.value),
									placeholder: "e.g., 120",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Animation Style"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: ovAnimation,
									onChange: (e) => setOvAnimation(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: SPONSOR_ANIMATION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Transition Effect"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: ovTransition,
									onChange: (e) => setOvTransition(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
									children: SPONSOR_TRANSITION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.id,
										children: opt.label
									}, opt.id))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Transition Time (ms)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: 50,
									min: 100,
									max: 3e3,
									value: ovTransitionMs,
									onChange: (e) => setOvTransitionMs(e.target.value),
									placeholder: "e.g., 450",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Display Order"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									value: ovOrder,
									onChange: (e) => setOvOrder(e.target.value),
									placeholder: "e.g., 1",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Announcement Copy (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: ovText,
							onChange: (e) => setOvText(e.target.value),
							placeholder: "e.g. Powered by Local Sports Hardware",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: ovVisible,
										onChange: (e) => setOvVisible(e.target.checked),
										className: "w-4 h-4 rounded border-slate-300"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Visible on broadcast player" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: ovRepeatContinuously,
										onChange: (e) => setOvRepeatContinuously(e.target.checked),
										className: "w-4 h-4 rounded border-slate-300"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Repeat Continuously" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: ovTimeoutFullscreen,
										onChange: (e) => setOvTimeoutFullscreen(e.target.checked),
										className: "w-4 h-4 rounded border-slate-300"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Show on Team Timeout Fullscreen" })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setOverlayModalOpen(false),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingOverlay,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: savingOverlay ? "Saving..." : editingOverlay ? "Update Overlay" : "Create Overlay"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteSponsorTarget || deleteOverlayTarget),
				onClose: () => {
					setDeleteSponsorTarget(null);
					setDeleteOverlayTarget(null);
				},
				onConfirm: confirmDelete,
				loading: deleting,
				title: deleteSponsorTarget ? "Delete Sponsor" : "Delete Sponsor Overlay",
				message: deleteSponsorTarget ? `Delete sponsor "${deleteSponsorTarget.name}"?` : "Remove this broadcast overlay configuration?",
				confirmLabel: "Delete"
			})
		]
	});
}
export { AdminSponsorsPage };
