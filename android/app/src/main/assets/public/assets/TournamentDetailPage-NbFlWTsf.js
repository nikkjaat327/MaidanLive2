import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cn as LoaderCircle, Cr as ExternalLink, D as Trophy, Di as Bell, Dt as Radio, Fi as Award, Gn as History, J as Sparkles, Jr as ClipboardCheck, Mt as Play, Nr as CreditCard, O as TriangleAlert, Oi as BellRing, Or as Download, Pi as BadgeCheck, Q as SlidersHorizontal, U as Table2, Wr as Clock, bn as Lock, fn as Medal, h as Users, hi as Calendar, ht as Search, ir as GitBranch, j as Trash2, ki as BellPlus, li as Check, mn as MapPin, mt as Send, ot as ShieldCheck, pn as Maximize2, ri as CircleCheck, wt as RefreshCw, xn as LockOpen, xr as Eye, zi as ArrowRight, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, f as useSearchParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as useQuery } from "./useQuery-D7AyWc7o.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { n as scrollTabIntoSmartView } from "./smartTabScroll-CW_gIuob.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { A as EmptyState, Ar as OfflineState, At as recentlyWatchedStore, Ct as engagementService, E as ShareContentModal, F as ImagePlaceholder, M as DetailPageSkeleton, Nr as usePullToRefresh, Vt as TeamAvatar, _t as useLeaderboardsQuery, a as buildPlayerRegistrationRedirectPath, c as isPlayerIdRequiredApiError, d as Modal, g as MediaLightboxModal, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, ot as useMyPlayerSummaryQuery, s as hasCompletedPlayerId, wt as useTournamentDetailQuery, xt as useSponsorsQuery } from "./index-DPk2Ckn0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as getEntityId } from "./dedupe-BJFKg7vu.js";
import { g as pickFresherScore, i as retainFeedRoom, o as retainStreamRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as computeDateDrivenTournamentStatus } from "./TournamentGalleryUploadField-CVWU_HkX.js";
import { r as getSportSquadLimits } from "./sportPositions-DW12TgEn.js";
import { t as StreamCard } from "./StreamCard-BW90C5FV.js";
import { t as LiveScoreboardView } from "./LiveScoreboardView-DCwIZVCz.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as TournamentBracket } from "./TournamentBracket-Bx-mDYFi.js";
import { n as DocumentUploadField, t as ApplyTournamentModal } from "./ApplyTournamentModal-QzcXhf6L.js";
import { t as PaymentProofViewerModal } from "./PaymentProofViewerModal-DJ4frm3Y.js";
import { t as PlayerPhotoUploadField } from "./PlayerPhotoUploadField-CckpEdHO.js";
import { t as ShareButton } from "./ShareButton-Bz8DaFLJ.js";
import { t as MediaGalleryCarousel } from "./MediaGalleryCarousel-Dm8GhLmm.js";
import { t as useFormDraft } from "./useFormDraft-BOXDB8kO.js";
import { u as useMatchReminders } from "./imageOptimize-CM4IdrI7.js";
import { u as buildTournamentUrl } from "./shareUrl-DbZ8Pzn8.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
// src/components/common/AutoScrollPhotoGallery.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AutoScrollPhotoGallery({ images, title, imageVariant = "tournament", aspectClassName = "aspect-video", containerClassName = "", showThumbnails = false, showFullSizeButton = true, autoAdvanceMs = 2e3 }) {
	const cleanImages = (0, import_react.useMemo)(() => Array.isArray(images) ? images.map((u) => typeof u === "string" ? u.trim() : "").filter(Boolean) : [], [images]);
	const [activeIdx, setActiveIdx] = (0, import_react.useState)(0);
	const [paused, setPaused] = (0, import_react.useState)(false);
	const [lightboxIdx, setLightboxIdx] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setActiveIdx((prev) => cleanImages.length === 0 ? 0 : Math.min(prev, cleanImages.length - 1));
	}, [cleanImages.length]);
	(0, import_react.useEffect)(() => {
		if (cleanImages.length <= 1 || paused || lightboxIdx !== null || autoAdvanceMs <= 0) return;
		const timer = window.setInterval(() => {
			setActiveIdx((prev) => (prev + 1) % cleanImages.length);
		}, autoAdvanceMs);
		return () => window.clearInterval(timer);
	}, [
		cleanImages.length,
		paused,
		lightboxIdx,
		autoAdvanceMs
	]);
	if (cleanImages.length === 0) return null;
	const carouselItems = cleanImages.map((url, idx) => ({
		type: "image",
		url,
		caption: `${title} photo ${idx + 1}`
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `space-y-2.5 ${containerClassName}`,
		onMouseEnter: () => setPaused(true),
		onMouseLeave: () => setPaused(false),
		onTouchStart: () => setPaused(true),
		onTouchEnd: () => setPaused(false),
		onClick: (e) => e.stopPropagation(),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `relative ${aspectClassName} overflow-hidden bg-slate-900 group`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaGalleryCarousel, {
				items: carouselItems,
				activeIndex: activeIdx,
				onIndexChange: setActiveIdx,
				title,
				variant: "academy",
				imageVariant,
				containerClassName: "w-full h-full",
				slideClassName: "w-full h-full",
				imageClassName: "w-full h-full object-cover",
				imageMaxWidth: 1080,
				showCounterBadge: true,
				counterBadgePositionClassName: "top-3 left-3",
				allowWrapChevrons: true,
				onImageTap: (i) => setLightboxIdx(i)
			}), showFullSizeButton && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: (e) => {
					e.stopPropagation();
					setLightboxIdx(activeIdx);
				},
				"aria-label": "Open image in full size",
				className: "absolute top-3 right-3 z-10 px-2.5 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs transition-opacity",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden sm:inline",
					children: "Full Size"
				})]
			})]
		}), showThumbnails && cleanImages.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			"data-no-swipe": "true",
			className: "flex gap-2 overflow-x-auto pb-1",
			children: cleanImages.map((url, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: (e) => {
					e.stopPropagation();
					setActiveIdx(i);
				},
				className: `w-24 sm:w-28 shrink-0 aspect-video rounded-lg overflow-hidden border-2 transition-all ${activeIdx === i ? "border-[#EA580C] scale-[1.02]" : "border-transparent opacity-75 hover:opacity-100"}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
					src: url,
					alt: `${title} ${i + 1}`,
					variant: imageVariant,
					fallbackMode: "icon",
					maxWidth: 240,
					showSkeleton: false,
					className: "w-full h-full",
					imgClassName: "w-full h-full object-cover",
					fallbackClassName: "bg-slate-800 text-white/40"
				})
			}, `${url}_${i}`))
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaLightboxModal, {
		open: lightboxIdx !== null && cleanImages.length > 0,
		items: cleanImages.map((url, i) => ({
			url,
			caption: `${title} photo ${i + 1}`
		})),
		initialIndex: lightboxIdx ?? 0,
		title,
		onClose: () => setLightboxIdx(null)
	})] });
}
// src/pages/customer/TournamentDetailPage.tsx
function extractStreamRefId(val) {
	if (!val) return "";
	if (typeof val === "object") return val.id || val._id || "";
	return String(val);
}
function normalizeTabParam(raw) {
	if (!raw) return null;
	const val = raw.toLowerCase();
	if (val === "matches" || val === "overview") return "matches";
	if (val === "bracket" || val === "fixtures") return "bracket";
	if (val === "standings" || val === "points") return "standings";
	if (val === "teams") return "teams";
	if (val === "leaderboards" || val === "stats") return "leaderboards";
	if (val === "register" || val === "registration") return "register";
	return null;
}
function computeIsMinorFromDob(dob) {
	if (!dob) return false;
	const parsed = new Date(dob);
	if (Number.isNaN(parsed.getTime())) return false;
	const now = /* @__PURE__ */ new Date();
	let age = now.getFullYear() - parsed.getFullYear();
	const m = now.getMonth() - parsed.getMonth();
	if (m < 0 || m === 0 && now.getDate() < parsed.getDate()) age--;
	return age < 18;
}
function emptyPlayer() {
	return {
		name: "",
		role: "",
		jerseyNumber: null,
		avatarUrl: "",
		avatarPublicId: "",
		dateOfBirth: "",
		isMinor: false,
		guardianName: "",
		guardianPhone: "",
		guardianConsent: false,
		userId: "",
		uniquePlayerId: "",
		phone: "",
		sourceType: "MANUAL"
	};
}
function formatPaymentStatusLabel(status, isHi = false) {
	switch (status) {
		case "PAYMENT_APPROVED": return {
			label: isHi ? "भुगतान स्वीकृत" : "Payment Approved",
			cls: "bg-emerald-100 text-emerald-800"
		};
		case "PROOF_SUBMITTED": return {
			label: isHi ? "रसीद जमा हुई" : "Proof Submitted",
			cls: "bg-blue-100 text-blue-800"
		};
		case "UNDER_VERIFICATION": return {
			label: isHi ? "सत्यापन जारी" : "Under Verification",
			cls: "bg-amber-100 text-amber-900"
		};
		case "PAYMENT_REJECTED": return {
			label: isHi ? "भुगतान अस्वीकृत" : "Payment Rejected",
			cls: "bg-red-100 text-red-800"
		};
		case "NOT_REQUIRED": return {
			label: isHi ? "भुगतान आवश्यक नहीं" : "No Payment Required",
			cls: "bg-slate-100 text-slate-600"
		};
		default: return {
			label: isHi ? "भुगतान लंबित" : "Payment Pending",
			cls: "bg-orange-100 text-orange-900"
		};
	}
}
function formatRefundStatusLabel(status, isHi = false) {
	switch (status) {
		case "HELD": return {
			label: isHi ? "जमा राशि सुरक्षित" : "Deposit Held",
			cls: "bg-slate-100 text-slate-700"
		};
		case "REFUND_INITIATED": return {
			label: isHi ? "रिफंड शुरू" : "Refund Initiated",
			cls: "bg-blue-100 text-blue-800"
		};
		case "REFUNDED": return {
			label: isHi ? "रिफंड पूरा" : "Refunded",
			cls: "bg-emerald-100 text-emerald-800"
		};
		case "FORFEITED": return {
			label: isHi ? "ज़ब्त" : "Forfeited",
			cls: "bg-red-100 text-red-800"
		};
		default: return null;
	}
}
function validateRosterList(list, isHi = false) {
	const seenNames = /* @__PURE__ */ new Set();
	const seenJerseys = /* @__PURE__ */ new Set();
	for (const p of list) {
		const cleanName = p.name.trim();
		if (!cleanName) continue;
		const key = cleanName.toLowerCase();
		if (seenNames.has(key)) return isHi ? `एक ही रोस्टर में खिलाड़ी "${cleanName}" का नाम दो बार नहीं जोड़ा जा सकता।` : `Duplicate player name "${cleanName}" is not allowed in the same roster.`;
		seenNames.add(key);
		if (p.jerseyNumber !== null && p.jerseyNumber !== void 0) {
			if (seenJerseys.has(p.jerseyNumber)) return isHi ? `एक ही रोस्टर में जर्सी नंबर #${p.jerseyNumber} दो बार उपयोग नहीं हो सकता।` : `Duplicate jersey number #${p.jerseyNumber} is not allowed in the same roster.`;
			seenJerseys.add(p.jerseyNumber);
		}
		if (p.isMinor && (!p.guardianName?.trim() || !p.guardianPhone?.trim() || !p.guardianConsent)) return isHi ? `खिलाड़ी "${cleanName}" 18 वर्ष से कम है। अभिभावक का नाम, फ़ोन और सहमति अनिवार्य है।` : `Player "${cleanName}" is under 18. Guardian name, phone, and consent checkbox are mandatory.`;
	}
	return null;
}
function TournamentDetailPage() {
	const { id } = useParams();
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const { customerUser, updateCustomerUser } = useAuth();
	const { scope, customerScope } = useViewerScope();
	const queryClient = useQueryClient();
	const { t, language } = useLanguage();
	const isHi = language === "hi";
	const { isTournamentReminded, toggleTournamentReminder } = useMatchReminders();
	const [followBusy, setFollowBusy] = (0, import_react.useState)(false);
	const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const playerSummary = playerSummaryQuery.data ?? null;
	const playerIdComplete = hasCompletedPlayerId(playerSummary);
	const detailQuery = useTournamentDetailQuery(id);
	const sponsorsQuery = useSponsorsQuery({
		placement: "tournament_banner",
		tournamentId: id
	}, Boolean(id));
	const pubRegsQuery = useQuery({
		queryKey: [
			"tournaments",
			"publicRegistrations",
			id || ""
		],
		queryFn: () => platformOpsService.listPublicTournamentRegistrations(id),
		enabled: Boolean(id),
		staleTime: CACHE_POLICIES.tournaments.staleTime,
		gcTime: CACHE_POLICIES.tournaments.gcTime
	});
	const myRegQuery = useQuery({
		queryKey: [
			"userPrivate",
			"myTournamentRegistration",
			id || "",
			customerScope
		],
		queryFn: () => platformOpsService.getMyTournamentRegistration(id),
		enabled: Boolean(id) && Boolean(customerUser),
		staleTime: CACHE_POLICIES.tournaments.staleTime,
		gcTime: CACHE_POLICIES.tournaments.gcTime
	});
	const [tournament, setTournament] = (0, import_react.useState)(() => detailQuery.data?.tournament ?? null);
	const [streams, setStreams] = (0, import_react.useState)(() => detailQuery.data?.streams ?? []);
	const [teams, setTeams] = (0, import_react.useState)(() => detailQuery.data?.teams ?? []);
	const [fixtures, setFixtures] = (0, import_react.useState)(() => detailQuery.data?.fixtures ?? []);
	const [pointsTable, setPointsTable] = (0, import_react.useState)(() => detailQuery.data?.pointsTable ?? []);
	const [venue, setVenue] = (0, import_react.useState)(() => detailQuery.data?.venue ?? null);
	const bannerSponsors = sponsorsQuery.data || [];
	const publicRegistrations = pubRegsQuery.data || [];
	const [myRegistration, setMyRegistration] = (0, import_react.useState)(() => myRegQuery.data ?? null);
	const leaderboards = useLeaderboardsQuery({
		tournamentId: id,
		sportType: tournament?.sportType || detailQuery.data?.tournament?.sportType
	}, Boolean(id) && Boolean(tournament?.sportType || detailQuery.data?.tournament?.sportType)).data || {
		entries: [],
		insufficientData: true
	};
	const [myRegLoaded, setMyRegLoaded] = (0, import_react.useState)(() => !customerUser || myRegQuery.isFetched);
	const [activeTab, setActiveTab] = (0, import_react.useState)(() => normalizeTabParam(searchParams.get("tab")) || "matches");
	const [loading, setLoading] = (0, import_react.useState)(() => !detailQuery.data?.tournament);
	const [error, setError] = (0, import_react.useState)(null);
	useScrollRestoration(`tournament-detail-${id || ""}`, { ready: !loading });
	const [socketConnected, setSocketConnected] = (0, import_react.useState)(() => getSocketClient().connected);
	const [selectedLiveStreamId, setSelectedLiveStreamId] = (0, import_react.useState)("");
	const [matchScheduleTab, setMatchScheduleTab] = (0, import_react.useState)("next");
	const [statusModalOpen, setStatusModalOpen] = (0, import_react.useState)(false);
	const [statusMode, setStatusMode] = (0, import_react.useState)("AUTO");
	const [statusValue, setStatusValue] = (0, import_react.useState)("UPCOMING");
	const [statusReason, setStatusReason] = (0, import_react.useState)("");
	const [savingStatus, setSavingStatus] = (0, import_react.useState)(false);
	const [statusFeedback, setStatusFeedback] = (0, import_react.useState)(null);
	const initialTabResolvedRef = (0, import_react.useRef)(Boolean(normalizeTabParam(searchParams.get("tab"))));
	const [registrationMode, setRegistrationMode] = (0, import_react.useState)("MANUAL");
	const [selectedTeamId, setSelectedTeamId] = (0, import_react.useState)("");
	const [playerIdQuery, setPlayerIdQuery] = (0, import_react.useState)("");
	const [playerIdLookupBusy, setPlayerIdLookupBusy] = (0, import_react.useState)(false);
	const [playerIdLookupError, setPlayerIdLookupError] = (0, import_react.useState)(null);
	const [teamName, setTeamName] = (0, import_react.useState)("");
	const [teamShortName, setTeamShortName] = (0, import_react.useState)("");
	const [teamLogoUrl, setTeamLogoUrl] = (0, import_react.useState)("");
	const [city, setCity] = (0, import_react.useState)("");
	const [captainName, setCaptainName] = (0, import_react.useState)("");
	const [captainPhone, setCaptainPhone] = (0, import_react.useState)("");
	const [verificationDocUrl, setVerificationDocUrl] = (0, import_react.useState)("");
	const [verificationDocId, setVerificationDocId] = (0, import_react.useState)("");
	const [verificationDocMeta, setVerificationDocMeta] = (0, import_react.useState)(null);
	const [verificationNotes, setVerificationNotes] = (0, import_react.useState)("");
	const [newPlayer, setNewPlayer] = (0, import_react.useState)(emptyPlayer());
	const [newPlayerError, setNewPlayerError] = (0, import_react.useState)(null);
	const [roster, setRoster] = (0, import_react.useState)([]);
	const [isEditingApproved, setIsEditingApproved] = (0, import_react.useState)(false);
	const [regBusy, setRegBusy] = (0, import_react.useState)(false);
	const [regMessage, setRegMessage] = (0, import_react.useState)(null);
	const [stagedPaymentDoc, setStagedPaymentDoc] = (0, import_react.useState)(null);
	const [paymentRefNote, setPaymentRefNote] = (0, import_react.useState)("");
	const [paymentBusy, setPaymentBusy] = (0, import_react.useState)(false);
	const [paymentMessage, setPaymentMessage] = (0, import_react.useState)(null);
	const [paymentViewerOpen, setPaymentViewerOpen] = (0, import_react.useState)(false);
	const [orgRegs, setOrgRegs] = (0, import_react.useState)([]);
	const [orgRegsLoading, setOrgRegsLoading] = (0, import_react.useState)(false);
	const [orgRegsError, setOrgRegsError] = (0, import_react.useState)(null);
	const [tournamentRosterLocked, setTournamentRosterLocked] = (0, import_react.useState)(false);
	const [tournamentLockHistory, setTournamentLockHistory] = (0, import_react.useState)([]);
	const [expandedOrgRegId, setExpandedOrgRegId] = (0, import_react.useState)(null);
	const [lockModalTarget, setLockModalTarget] = (0, import_react.useState)(null);
	const [lockReason, setLockReason] = (0, import_react.useState)("");
	const [lockBusy, setLockBusy] = (0, import_react.useState)(false);
	const [replaceModalTarget, setReplaceModalTarget] = (0, import_react.useState)(null);
	const [replacePlayerIdQuery, setReplacePlayerIdQuery] = (0, import_react.useState)("");
	const [replaceLookupBusy, setReplaceLookupBusy] = (0, import_react.useState)(false);
	const [replaceIncoming, setReplaceIncoming] = (0, import_react.useState)(emptyPlayer());
	const [replaceReason, setReplaceReason] = (0, import_react.useState)("");
	const [replaceBusy, setReplaceBusy] = (0, import_react.useState)(false);
	const [replaceError, setReplaceError] = (0, import_react.useState)(null);
	const [scheduleFilter, setScheduleFilter] = (0, import_react.useState)("ALL");
	const [scheduleTeamFilter, setScheduleTeamFilter] = (0, import_react.useState)("");
	const [chatShareOpen, setChatShareOpen] = (0, import_react.useState)(false);
	const [postApprovalEditOpen, setPostApprovalEditOpen] = (0, import_react.useState)(false);
	const [importRosterOpen, setImportRosterOpen] = (0, import_react.useState)(false);
	const [loadingSavedRosters, setLoadingSavedRosters] = (0, import_react.useState)(false);
	const [savedRosters, setSavedRosters] = (0, import_react.useState)([]);
	const [savedRostersError, setSavedRostersError] = (0, import_react.useState)(null);
	const registrationSectionRef = (0, import_react.useRef)(null);
	const registrationFormRef = (0, import_react.useRef)(null);
	(0, import_react.useRef)(false);
	const isPostApprovalLocked = myRegistration?.status === "APPROVED" || myRegistration?.status === "PENDING_REAPPROVAL";
	const showRegistrationForm = !myRegistration || myRegistration.status === "PENDING" || myRegistration.status === "REJECTED" || myRegistration.status === "WITHDRAWN" || isPostApprovalLocked && isEditingApproved;
	(0, import_react.useCallback)(() => {
		const target = myRegistration && showRegistrationForm && registrationFormRef.current || registrationSectionRef.current || registrationFormRef.current;
		if (!target) return false;
		target.scrollIntoView({
			behavior: "smooth",
			block: "start"
		});
		return true;
	}, [myRegistration, showRegistrationForm]);
	(0, import_react.useEffect)(() => {
		const requestedTab = normalizeTabParam(searchParams.get("tab"));
		if (requestedTab) setActiveTab(requestedTab);
	}, [searchParams]);
	const handleSelectTab = (tab) => {
		setActiveTab(tab);
		const next = new URLSearchParams(searchParams);
		next.set("tab", tab);
		setSearchParams(next, { replace: true });
	};
	const trackedSponsorsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	(0, import_react.useEffect)(() => {
		const res = detailQuery.data;
		if (!res) return;
		setTournament(res.tournament);
		if (res.tournament) recentlyWatchedStore.recordTournament({
			id: res.tournament.id,
			name: res.tournament.name,
			sportType: res.tournament.sportType,
			location: res.tournament.location
		});
		setStreams((prev) => {
			if (!prev.length) return res.streams || [];
			const prevMap = new Map(prev.map((s) => [s.id || s._id, s]));
			return (res.streams || []).map((nextStream) => {
				const existing = prevMap.get(nextStream.id || nextStream._id);
				if (!existing) return nextStream;
				return {
					...nextStream,
					score: pickFresherScore(existing.score || null, nextStream.score || null) ?? nextStream.score
				};
			});
		});
		setTeams(res.teams || []);
		setFixtures(res.fixtures || []);
		setPointsTable(res.pointsTable || []);
		setVenue(res.venue || null);
		setLoading(false);
	}, [detailQuery.data, detailQuery.dataUpdatedAt]);
	(0, import_react.useEffect)(() => {
		bannerSponsors.forEach((sp) => {
			if (!trackedSponsorsRef.current.has(sp.id)) {
				trackedSponsorsRef.current.add(sp.id);
				platformOpsService.trackSponsorImpression(sp.id);
			}
		});
	}, [bannerSponsors]);
	(0, import_react.useEffect)(() => {
		if (detailQuery.isError && !detailQuery.data) {
			setError(extractApiError(detailQuery.error, isHi ? "टूर्नामेंट विवरण लोड करने में असमर्थ।" : "Unable to load tournament details."));
			setLoading(false);
		} else if (!detailQuery.isLoading) setLoading(false);
	}, [
		detailQuery.isError,
		detailQuery.isLoading,
		detailQuery.error,
		detailQuery.data,
		isHi
	]);
	const loadTournament = (0, import_react.useCallback)(async () => {
		if (!id) return;
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.tournamentDetail(id, scope) }),
			queryClient.invalidateQueries({ queryKey: [
				"tournaments",
				"publicRegistrations",
				id
			] }),
			queryClient.invalidateQueries({ queryKey: ["leaderboards"] })
		]);
	}, [
		id,
		queryClient,
		scope
	]);
	const hydrateFormFromRegistration = (0, import_react.useCallback)((reg) => {
		if (reg) {
			setRegistrationMode(reg.registrationMode || (reg.teamId ? "MY_TEAM" : "MANUAL"));
			const resolvedTid = typeof reg.teamId === "object" && reg.teamId ? getEntityId(reg.teamId) : String(reg.teamId || "");
			setSelectedTeamId(resolvedTid);
			setTeamName(reg.teamName || "");
			setTeamShortName(reg.teamShortName || "");
			setTeamLogoUrl(reg.teamLogoUrl || "");
			setCity(reg.city || "");
			setCaptainName(reg.captainName || customerUser?.name || "");
			setCaptainPhone(reg.captainPhone || customerUser?.phone || "");
			setVerificationDocUrl(reg.verificationDocUrl || "");
			setVerificationDocId(reg.verificationDocId || reg.verificationDocMeta?.fileId || "");
			setVerificationDocMeta(reg.verificationDocMeta || null);
			setVerificationNotes(reg.verificationNotes || "");
			setRoster(Array.isArray(reg.roster) ? reg.roster.map((r) => ({
				...r,
				avatarUrl: r.avatarUrl || "",
				avatarPublicId: r.avatarPublicId || "",
				userId: r.userId || "",
				uniquePlayerId: r.uniquePlayerId || "",
				phone: r.phone || "",
				sourceType: r.sourceType || "MANUAL"
			})) : []);
			setPaymentRefNote(reg.paymentReferenceNote || "");
			setStagedPaymentDoc(reg.paymentProofMeta || null);
		} else {
			setRegistrationMode("MANUAL");
			setSelectedTeamId("");
			setTeamName("");
			setTeamShortName("");
			setTeamLogoUrl("");
			setCity("");
			setCaptainName(customerUser?.name || "");
			setCaptainPhone(customerUser?.phone || "");
			setVerificationDocUrl("");
			setVerificationDocId("");
			setVerificationDocMeta(null);
			setVerificationNotes("");
			setRoster([]);
			setPaymentRefNote("");
			setStagedPaymentDoc(null);
		}
		setNewPlayer(emptyPlayer());
		setNewPlayerError(null);
		setPlayerIdLookupError(null);
	}, [customerUser]);
	(0, import_react.useEffect)(() => {
		if (!id || !customerUser) {
			setMyRegistration(null);
			hydrateFormFromRegistration(null);
			setMyRegLoaded(true);
			return;
		}
		if (myRegQuery.isFetched) {
			const reg = myRegQuery.data ?? null;
			setMyRegistration(reg);
			hydrateFormFromRegistration(reg);
			setMyRegLoaded(true);
		}
	}, [
		id,
		customerUser,
		myRegQuery.isFetched,
		myRegQuery.data,
		hydrateFormFromRegistration
	]);
	const regDraftSnapshot = {
		teamName,
		teamShortName,
		teamLogoUrl,
		city,
		captainName,
		captainPhone,
		verificationDocUrl,
		verificationNotes,
		roster
	};
	const { hasRestoredDraft: hasRestoredRegDraft, clearDraft: clearRegDraft, dismissRestoredNotice: dismissRegDraftNotice } = useFormDraft({
		storageKey: id && customerUser?.id && myRegLoaded && !myRegistration ? `maidanlive:draft:teamreg:${id}:${customerUser.id}` : null,
		value: regDraftSnapshot,
		enabled: Boolean(id && customerUser?.id && myRegLoaded && !myRegistration),
		onRestore: (d) => {
			if (!d) return;
			if (d.teamName) setTeamName(d.teamName);
			if (d.teamShortName) setTeamShortName(d.teamShortName);
			if (d.teamLogoUrl) setTeamLogoUrl(d.teamLogoUrl);
			if (d.city) setCity(d.city);
			if (d.captainName) setCaptainName(d.captainName);
			if (d.captainPhone) setCaptainPhone(d.captainPhone);
			if (d.verificationDocUrl) setVerificationDocUrl(d.verificationDocUrl);
			if (d.verificationNotes) setVerificationNotes(d.verificationNotes);
			if (Array.isArray(d.roster) && d.roster.length > 0) setRoster(d.roster);
		}
	});
	const loadMyRegistration = (0, import_react.useCallback)(async () => {
		if (!id || !customerUser) return;
		await queryClient.invalidateQueries({ queryKey: [
			"userPrivate",
			"myTournamentRegistration",
			id,
			customerScope
		] });
	}, [
		id,
		customerUser,
		queryClient,
		customerScope
	]);
	(0, import_react.useEffect)(() => {
		if (loading || !myRegLoaded || !tournament) return;
		if (!initialTabResolvedRef.current) {
			initialTabResolvedRef.current = true;
			setActiveTab("matches");
		}
	}, [
		loading,
		myRegLoaded,
		tournament
	]);
	usePullToRefresh(async () => {
		await Promise.all([loadTournament(), loadMyRegistration()]);
	});
	(0, import_react.useEffect)(() => {
		if (!id) return;
		const socket = getSocketClient();
		const releaseFeed = retainFeedRoom();
		socket.emit("tournament:join", id);
		const matchStreamId = (s, targetId) => Boolean(targetId && (s.id === targetId || s._id === targetId));
		const handlePointsUpdated = (payload) => {
			if (payload?.tournamentId === id) loadTournament();
		};
		const handleStreamStarted = (started) => {
			const targetId = started?.id || started?._id || started?.streamId;
			if (!targetId) return;
			setStreams((prev) => prev.map((s) => matchStreamId(s, targetId) ? {
				...s,
				...started,
				score: started.score ?? s.score
			} : s));
			if (String(started?.tournamentId || "") === id) loadTournament();
		};
		const handleStreamUpdated = (updated) => {
			const targetId = updated?.id || updated?._id || updated?.streamId;
			if (!targetId) return;
			setStreams((prev) => prev.map((s) => matchStreamId(s, targetId) ? {
				...s,
				...updated,
				score: updated.score ?? s.score
			} : s));
		};
		const handleStreamEnded = (ended) => {
			const targetId = ended?.id || ended?._id || ended?.streamId;
			if (!targetId) return;
			let matchedHere = false;
			setStreams((prev) => prev.map((s) => {
				if (!matchStreamId(s, targetId)) return s;
				matchedHere = true;
				return {
					...s,
					...ended,
					status: "ENDED",
					broadcastPublished: false,
					broadcastPhase: "BROADCAST_ENDED",
					score: ended.score ?? (s.score && s.score.matchStatus === "Live" ? {
						...s.score,
						matchStatus: "Completed"
					} : s.score)
				};
			}));
			if (matchedHere || String(ended?.tournamentId || "") === id) loadTournament();
		};
		const handleStreamDeleted = (deleted) => {
			const targetId = deleted?.id || deleted?._id || deleted?.streamId;
			if (!targetId) return;
			setStreams((prev) => prev.filter((s) => !matchStreamId(s, targetId)));
		};
		const handleScoreUpdated = (payload) => {
			const sid = payload?.streamId || payload?.liveStreamId;
			if (!sid || !payload?.score) return;
			setStreams((prev) => prev.map((s) => matchStreamId(s, sid) ? {
				...s,
				score: payload.score
			} : s));
		};
		const handleTournamentUpdated = (payload) => {
			const updatedId = payload?.tournament?.id || (payload?.tournament)?._id;
			if (!updatedId || updatedId === id) {
				if (payload?.tournament) setTournament((prev) => prev ? {
					...prev,
					...payload.tournament
				} : payload.tournament);
				else loadTournament();
			}
		};
		let hasConnectedOnce = socket.connected;
		const handleConnect = () => {
			setSocketConnected(true);
			socket.emit("tournament:join", id);
			if (hasConnectedOnce) loadTournament();
			hasConnectedOnce = true;
		};
		const handleDisconnect = () => setSocketConnected(false);
		socket.on("connect", handleConnect);
		socket.on("disconnect", handleDisconnect);
		socket.on("tournament:points_updated", handlePointsUpdated);
		socket.on("tournament:updated", handleTournamentUpdated);
		socket.on("live:started", handleStreamStarted);
		socket.on("live:updated", handleStreamUpdated);
		socket.on("live:ended", handleStreamEnded);
		socket.on("live:deleted", handleStreamDeleted);
		socket.on("score:updated", handleScoreUpdated);
		return () => {
			releaseFeed();
			socket.off("connect", handleConnect);
			socket.off("disconnect", handleDisconnect);
			socket.off("tournament:points_updated", handlePointsUpdated);
			socket.off("tournament:updated", handleTournamentUpdated);
			socket.off("live:started", handleStreamStarted);
			socket.off("live:updated", handleStreamUpdated);
			socket.off("live:ended", handleStreamEnded);
			socket.off("live:deleted", handleStreamDeleted);
			socket.off("score:updated", handleScoreUpdated);
		};
	}, [id, loadTournament]);
	const tournamentStreamIdsKey = (0, import_react.useMemo)(() => streams.map((s) => s.id || s._id || "").filter(Boolean).sort().join(","), [streams]);
	(0, import_react.useEffect)(() => {
		if (!tournamentStreamIdsKey) return;
		const releases = tournamentStreamIdsKey.split(",").filter(Boolean).map((sid) => retainStreamRoom(sid));
		return () => {
			releases.forEach((release) => release());
		};
	}, [tournamentStreamIdsKey]);
	function updateNewPlayer(patch) {
		setNewPlayerError(null);
		setNewPlayer((prev) => {
			const next = {
				...prev,
				...patch
			};
			if (patch.dateOfBirth !== void 0) next.isMinor = computeIsMinorFromDob(patch.dateOfBirth);
			return next;
		});
	}
	function handleAddNewPlayerToRoster() {
		setNewPlayerError(null);
		const maxAllowed = getSportSquadLimits(tournament?.sportType).maxSquadSize;
		if (roster.length >= maxAllowed) {
			setNewPlayerError(isHi ? `${tournament?.sportType || "इस खेल"} के लिए अधिकतम स्क्वाड आकार ${maxAllowed} खिलाड़ी है।` : `Maximum squad size for ${tournament?.sportType || "this sport"} is ${maxAllowed} players.`);
			return;
		}
		const cleanName = newPlayer.name.trim();
		if (!cleanName) {
			setNewPlayerError(isHi ? "रोस्टर में जोड़ने से पहले खिलाड़ी का नाम दर्ज करें।" : "Enter player name before adding to the roster.");
			return;
		}
		if (roster.some((p) => p.name.trim().toLowerCase() === cleanName.toLowerCase())) {
			setNewPlayerError(isHi ? `खिलाड़ी "${cleanName}" पहले से रोस्टर में मौजूद है।` : `Player "${cleanName}" is already in the roster.`);
			return;
		}
		if (newPlayer.jerseyNumber !== null && newPlayer.jerseyNumber !== void 0 && roster.some((p) => p.jerseyNumber === newPlayer.jerseyNumber)) {
			setNewPlayerError(isHi ? `जर्सी #${newPlayer.jerseyNumber} पहले से किसी अन्य खिलाड़ी को आवंटित है।` : `Jersey #${newPlayer.jerseyNumber} is already assigned to another player.`);
			return;
		}
		if (newPlayer.isMinor && (!newPlayer.guardianName?.trim() || !newPlayer.guardianPhone?.trim() || !newPlayer.guardianConsent)) {
			setNewPlayerError(isHi ? `खिलाड़ी "${cleanName}" 18 वर्ष से कम है। अभिभावक का नाम, फ़ोन और सहमति अनिवार्य है।` : `Player "${cleanName}" is under 18. Guardian name, phone, and consent confirmation are required.`);
			return;
		}
		setRoster((prev) => [...prev, {
			...newPlayer,
			name: cleanName
		}]);
		setNewPlayer(emptyPlayer());
		setNewPlayerError(null);
	}
	function updateRosterRow(index, patch) {
		setRoster((prev) => prev.map((row, idx) => {
			if (idx !== index) return row;
			const next = {
				...row,
				...patch
			};
			if (patch.dateOfBirth !== void 0) next.isMinor = computeIsMinorFromDob(patch.dateOfBirth);
			return next;
		}));
	}
	async function handleLookupAndAddPlayer() {
		setPlayerIdLookupError(null);
		const code = playerIdQuery.trim().toUpperCase();
		if (code.length < 3) {
			setPlayerIdLookupError(isHi ? "मान्य Player ID दर्ज करें (जैसे MLP100458)।" : "Enter a valid Player ID (e.g. MLP100458).");
			return;
		}
		const maxAllowed = getSportSquadLimits(tournament?.sportType).maxSquadSize;
		if (roster.length >= maxAllowed) {
			setPlayerIdLookupError(isHi ? `${tournament?.sportType || "इस खेल"} के लिए अधिकतम स्क्वाड सीमा (${maxAllowed}) पूरी हो गई है।` : `Maximum squad limit (${maxAllowed}) reached for ${tournament?.sportType || "this sport"}.`);
			return;
		}
		if (roster.some((p) => (p.uniquePlayerId || "").toUpperCase() === code)) {
			setPlayerIdLookupError(isHi ? `Player ID "${code}" पहले से रोस्टर में है।` : `Player ID "${code}" is already on the roster.`);
			return;
		}
		try {
			setPlayerIdLookupBusy(true);
			const found = await platformOpsService.lookupPlayerByUniqueId(code);
			if (roster.some((p) => p.name.trim().toLowerCase() === found.name.trim().toLowerCase())) {
				setPlayerIdLookupError(isHi ? `खिलाड़ी "${found.name}" पहले से रोस्टर में मौजूद है।` : `Player "${found.name}" is already in the roster.`);
				return;
			}
			setRoster((prev) => [...prev, {
				name: found.name,
				role: found.role || "Player",
				jerseyNumber: null,
				avatarUrl: found.avatarUrl || "",
				avatarPublicId: "",
				dateOfBirth: found.dateOfBirth || "",
				isMinor: Boolean(found.isMinor),
				guardianName: "",
				guardianPhone: "",
				guardianConsent: false,
				userId: found.userId || "",
				uniquePlayerId: found.uniquePlayerId || code,
				phone: "",
				sourceType: "PLAYER_ID"
			}]);
			setPlayerIdQuery("");
		} catch (err) {
			setPlayerIdLookupError(extractApiError(err, isHi ? `Player ID "${code}" नहीं मिला।` : `No player found with Player ID "${code}".`));
		} finally {
			setPlayerIdLookupBusy(false);
		}
	}
	async function handleSubmitRegistration(e) {
		e.preventDefault();
		if (!id) return;
		setRegMessage(null);
		setNewPlayerError(null);
		if (myRegistration?.rosterLocked || tournament?.rosterLocked) {
			setRegMessage({
				type: "error",
				text: isHi ? "टीम रोस्टर लॉक है। केवल टूर्नामेंट आयोजक या एडमिन इसे अनलॉक या खिलाड़ी बदल सकते हैं।" : "This team roster is locked. Only the tournament organizer or admin can unlock it or replace a player."
			});
			return;
		}
		if (!myRegistration && registrationMode === "MY_TEAM" && !selectedTeamId) {
			setRegMessage({
				type: "error",
				text: isHi ? "कृपया \"मेरी टीम\" मोड में अपनी सहेजी गई टीम चुनें या टीम मोड बदलें।" : "Please pick a saved team for \"My Team\" mode, or switch to Create New Team / Manual Entry."
			});
			return;
		}
		if (!myRegistration && tournament && tournament.status !== "UPCOMING") {
			setRegMessage({
				type: "error",
				text: isHi ? "यह टूर्नामेंट पहले ही शुरू हो चुका है, इसलिए टीम पंजीकरण बंद है।" : "Team registration is closed because this tournament has already started."
			});
			return;
		}
		let combinedRoster = [...roster.filter((p) => p.name.trim())];
		if (newPlayer.name.trim()) combinedRoster = [...combinedRoster, {
			...newPlayer,
			name: newPlayer.name.trim()
		}];
		if (combinedRoster.length === 0) {
			setRegMessage({
				type: "error",
				text: isHi ? "कृपया अपने रोस्टर में कम से कम एक खिलाड़ी जोड़ें।" : "Please add at least one player to your roster."
			});
			return;
		}
		const limitInfo = getSportSquadLimits(tournament?.sportType);
		if (combinedRoster.length > limitInfo.maxSquadSize) {
			setRegMessage({
				type: "error",
				text: isHi ? `${tournament?.sportType || "इस खेल"} के लिए स्क्वाड आकार ${limitInfo.maxSquadSize} खिलाड़ियों से अधिक नहीं हो सकता (${limitInfo.playingOnField} खेलते हुए + स्थानापन्न)।` : `Squad size cannot exceed ${limitInfo.maxSquadSize} players for ${tournament?.sportType || "this sport"} (${limitInfo.playingOnField} playing + substitutes).`
			});
			return;
		}
		const rosterValidationErr = validateRosterList(combinedRoster, isHi);
		if (rosterValidationErr) {
			setRegMessage({
				type: "error",
				text: rosterValidationErr
			});
			return;
		}
		try {
			setRegBusy(true);
			const payload = {
				registrationMode,
				...registrationMode === "MY_TEAM" && selectedTeamId ? { teamId: selectedTeamId } : {},
				teamName: teamName.trim(),
				teamShortName: teamShortName.trim().toUpperCase(),
				teamLogoUrl: teamLogoUrl.trim(),
				city: city.trim(),
				captainName: captainName.trim(),
				captainPhone: captainPhone.trim(),
				verificationDocUrl: verificationDocUrl.trim(),
				verificationDocId: verificationDocId || verificationDocMeta?.fileId || void 0,
				verificationNotes: verificationNotes.trim(),
				roster: combinedRoster
			};
			if (myRegistration && (myRegistration.status === "PENDING" || myRegistration.status === "REJECTED" || isEditingApproved && (myRegistration.status === "APPROVED" || myRegistration.status === "PENDING_REAPPROVAL")) && myRegistration) {
				const { registration: updated, message } = await platformOpsService.updateRegistration(myRegistration.id, payload);
				setMyRegistration(updated);
				hydrateFormFromRegistration(updated);
				setIsEditingApproved(false);
				setRegMessage({
					type: "success",
					text: message || (updated.status === "PENDING_REAPPROVAL" ? isHi ? "आपकी टीम का विवरण अपडेट हो गया है और एडमिन/आयोजक की स्वीकृति की प्रतीक्षा में है।" : "Your team details have been updated and are awaiting Admin/Organizer approval." : isHi ? "पंजीकरण अपडेट हो गया और आयोजक सत्यापन के लिए पुनः जमा किया गया।" : "Registration updated and resubmitted for organizer verification.")
				});
			} else {
				const res = await platformOpsService.registerTeamForTournament(id, payload);
				clearRegDraft();
				setMyRegistration(res.registration);
				hydrateFormFromRegistration(res.registration);
				setRegMessage({
					type: "success",
					text: res.message || (isHi ? "पंजीकरण जमा किया गया!" : "Registration submitted!")
				});
			}
			loadTournament();
			queryClient.invalidateQueries({ queryKey: [
				"userPrivate",
				"myTournamentRegistration",
				id,
				customerScope
			] });
		} catch (err) {
			if (isPlayerIdRequiredApiError(err)) {
				navigate(buildPlayerRegistrationRedirectPath(`/tournaments/${id}?tab=register`, "tournament-join"));
				return;
			}
			setRegMessage({
				type: "error",
				text: extractApiError(err, isHi ? "टीम पंजीकरण जमा करने में विफल।" : "Failed to submit team registration.")
			});
		} finally {
			setRegBusy(false);
		}
	}
	async function handleWithdrawRegistration() {
		if (!myRegistration) return;
		try {
			setRegBusy(true);
			const updated = await platformOpsService.withdrawRegistration(myRegistration.id);
			setMyRegistration(updated);
			setIsEditingApproved(false);
			setRegMessage({
				type: "success",
				text: isHi ? "पंजीकरण वापस ले लिया गया।" : "Registration withdrawn."
			});
			queryClient.invalidateQueries({ queryKey: [
				"userPrivate",
				"myTournamentRegistration",
				id,
				customerScope
			] });
		} catch (err) {
			setRegMessage({
				type: "error",
				text: extractApiError(err, isHi ? "पंजीकरण वापस लेने में विफल।" : "Failed to withdraw registration.")
			});
		} finally {
			setRegBusy(false);
		}
	}
	async function handleSubmitPaymentProof() {
		if (!myRegistration) return;
		setPaymentMessage(null);
		const fileIdToSubmit = stagedPaymentDoc?.fileId;
		if (!fileIdToSubmit) {
			setPaymentMessage({
				type: "error",
				text: isHi ? "कृपया पहले भुगतान का स्क्रीनशॉट या रसीद अपलोड करें (डिवाइस या Google Drive से)।" : "Please upload a payment screenshot or receipt first (from Device or Google Drive)."
			});
			return;
		}
		try {
			setPaymentBusy(true);
			const res = await platformOpsService.submitPaymentProof(myRegistration.id, {
				storedFileId: fileIdToSubmit,
				referenceNote: paymentRefNote.trim()
			});
			setMyRegistration(res.registration);
			setPaymentMessage({
				type: "success",
				text: res.message || (isHi ? "भुगतान प्रमाण अपलोड हो गया और सत्यापन के लिए जमा किया गया।" : "Payment proof uploaded and submitted for verification.")
			});
			loadTournament();
			queryClient.invalidateQueries({ queryKey: [
				"userPrivate",
				"myTournamentRegistration",
				id,
				customerScope
			] });
		} catch (err) {
			setPaymentMessage({
				type: "error",
				text: extractApiError(err, isHi ? "भुगतान प्रमाण जमा करने में विफल।" : "Failed to submit payment proof.")
			});
		} finally {
			setPaymentBusy(false);
		}
	}
	async function handleToggleFollowTournament() {
		if (!tournament) return;
		if (!customerUser) {
			setError(isHi ? "इस टूर्नामेंट को फ़ॉलो करने और शेड्यूल/रिज़ल्ट अलर्ट पाने के लिए साइन इन करें।" : "Sign in to follow this tournament and get schedule/result alerts.");
			return;
		}
		const isFollowing = (customerUser.followedTournamentIds || []).includes(tournament.id);
		try {
			setFollowBusy(true);
			const res = isFollowing ? await engagementService.unfollowTournament(tournament.id) : await engagementService.followTournament(tournament.id);
			updateCustomerUser({
				...customerUser,
				followedTournamentIds: res.followedTournamentIds
			});
			setTournament((prev) => prev ? {
				...prev,
				followersCount: res.followersCount
			} : prev);
			queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
		} catch (err) {
			setError(extractApiError(err, isHi ? "टूर्नामेंट फ़ॉलो स्थिति अपडेट करने में विफल।" : "Failed to update tournament follow status."));
		} finally {
			setFollowBusy(false);
		}
	}
	const extractTournamentRefId = (val) => {
		if (!val) return "";
		if (typeof val === "object") {
			const obj = val;
			return obj._id ? String(obj._id) : obj.id ? String(obj.id) : "";
		}
		return String(val);
	};
	const publisherIds = (0, import_react.useMemo)(() => tournament ? [
		tournament.publisherUserId,
		tournament.applicantUserId,
		tournament.createdBy
	].map(extractTournamentRefId).filter(Boolean) : [], [tournament]);
	const isTournamentPublisher = Boolean(customerUser?.id && publisherIds.includes(String(customerUser.id)));
	const loadOrganizerRegistrations = (0, import_react.useCallback)(async () => {
		if (!id || !isTournamentPublisher) return;
		setOrgRegsLoading(true);
		setOrgRegsError(null);
		try {
			const data = await platformOpsService.listOrganizerRegistrations(id, "customer");
			setOrgRegs(data.registrations || []);
			setTournamentRosterLocked(Boolean(data.tournamentRosterLocked));
			setTournamentLockHistory(data.rosterLockHistory || []);
		} catch (err) {
			setOrgRegsError(extractApiError(err, isHi ? "पंजीकृत रोस्टर लोड करने में असमर्थ।" : "Unable to load organizer registration rosters."));
		} finally {
			setOrgRegsLoading(false);
		}
	}, [
		id,
		isTournamentPublisher,
		isHi
	]);
	(0, import_react.useEffect)(() => {
		if (isTournamentPublisher && activeTab === "teams") loadOrganizerRegistrations();
	}, [
		isTournamentPublisher,
		activeTab,
		loadOrganizerRegistrations
	]);
	async function handleSaveRosterLock(e) {
		e.preventDefault();
		if (!id || !lockModalTarget) return;
		if (lockReason.trim().length < 3) {
			setOrgRegsError(isHi ? "कृपया कम से कम 3 अक्षरों का कारण दर्ज करें।" : "Please enter a reason (at least 3 characters).");
			return;
		}
		try {
			setLockBusy(true);
			setOrgRegsError(null);
			if (lockModalTarget.scope === "TOURNAMENT") await platformOpsService.setTournamentRosterLock(id, {
				rosterLocked: lockModalTarget.nextLocked,
				reason: lockReason.trim(),
				applyToRegistrations: true
			}, "customer");
			else if (lockModalTarget.regId) await platformOpsService.setRegistrationRosterLock(id, lockModalTarget.regId, {
				rosterLocked: lockModalTarget.nextLocked,
				reason: lockReason.trim()
			}, "customer");
			setLockModalTarget(null);
			setLockReason("");
			await Promise.all([
				loadOrganizerRegistrations(),
				loadTournament(),
				loadMyRegistration()
			]);
		} catch (err) {
			setOrgRegsError(extractApiError(err, isHi ? "रोस्टर लॉक अपडेट करने में विफल।" : "Failed to update roster lock."));
		} finally {
			setLockBusy(false);
		}
	}
	async function handleLookupReplacementPlayer() {
		const code = replacePlayerIdQuery.trim().toUpperCase();
		if (code.length < 3) {
			setReplaceError(isHi ? "मान्य Player ID दर्ज करें।" : "Enter a valid Player ID.");
			return;
		}
		try {
			setReplaceLookupBusy(true);
			setReplaceError(null);
			const found = await platformOpsService.lookupPlayerByUniqueId(code);
			setReplaceIncoming((prev) => ({
				...prev,
				name: found.name,
				role: found.role || prev.role,
				avatarUrl: found.avatarUrl || "",
				dateOfBirth: found.dateOfBirth || "",
				isMinor: Boolean(found.isMinor),
				userId: found.userId || "",
				uniquePlayerId: found.uniquePlayerId || code,
				sourceType: "PLAYER_ID"
			}));
		} catch (err) {
			setReplaceError(extractApiError(err, isHi ? `Player ID "${code}" नहीं मिला।` : `No player found with Player ID "${code}".`));
		} finally {
			setReplaceLookupBusy(false);
		}
	}
	async function handleSubmitReplacePlayer(e) {
		e.preventDefault();
		if (!id || !replaceModalTarget) return;
		setReplaceError(null);
		if (!replaceIncoming.name.trim()) {
			setReplaceError(isHi ? "नए खिलाड़ी का नाम आवश्यक है।" : "Incoming player name is required.");
			return;
		}
		if (replaceReason.trim().length < 3) {
			setReplaceError(isHi ? "कम से कम 3 अक्षरों का कारण दर्ज करें।" : "Reason (at least 3 characters) is required.");
			return;
		}
		try {
			setReplaceBusy(true);
			await platformOpsService.replaceRegistrationPlayer(id, replaceModalTarget.reg.id, {
				outgoingIndex: replaceModalTarget.outgoingIndex,
				incomingPlayer: {
					...replaceIncoming,
					name: replaceIncoming.name.trim(),
					uniquePlayerId: replaceIncoming.uniquePlayerId?.trim().toUpperCase() || "",
					sourceType: replaceIncoming.uniquePlayerId?.trim() ? "PLAYER_ID" : "MANUAL"
				},
				reason: replaceReason.trim()
			}, "customer");
			setReplaceModalTarget(null);
			setReplaceReason("");
			setReplacePlayerIdQuery("");
			await Promise.all([
				loadOrganizerRegistrations(),
				loadTournament(),
				loadMyRegistration()
			]);
		} catch (err) {
			setReplaceError(extractApiError(err, isHi ? "खिलाड़ी बदलने में विफल।" : "Failed to replace player."));
		} finally {
			setReplaceBusy(false);
		}
	}
	async function handleOpenImportRoster() {
		setImportRosterOpen(true);
		setLoadingSavedRosters(true);
		setSavedRostersError(null);
		try {
			const list = await platformOpsService.getMySavedTeamRosters();
			setSavedRosters(list);
		} catch (err) {
			setSavedRostersError(extractApiError(err, isHi ? "आपकी सहेजी गई टीमें और रोस्टर लोड करने में असमर्थ।" : "Unable to load your saved teams and rosters."));
		} finally {
			setLoadingSavedRosters(false);
		}
	}
	function handleApplyImportedTeam(item) {
		const maxLimit = getSportSquadLimits(tournament?.sportType).maxSquadSize;
		const rawRoster = Array.isArray(item.roster) ? item.roster : [];
		const normalizedRoster = rawRoster.filter((p) => p && String(p.name || "").trim()).slice(0, maxLimit).map((p) => ({
			name: String(p.name || "").trim(),
			role: String(p.role || ""),
			jerseyNumber: typeof p.jerseyNumber === "number" ? p.jerseyNumber : null,
			avatarUrl: String(p.avatarUrl || ""),
			avatarPublicId: String(p.avatarPublicId || ""),
			dateOfBirth: String(p.dateOfBirth || ""),
			isMinor: Boolean(p.isMinor || (p.dateOfBirth ? computeIsMinorFromDob(String(p.dateOfBirth)) : false)),
			guardianName: String(p.guardianName || ""),
			guardianPhone: String(p.guardianPhone || ""),
			guardianConsent: Boolean(p.guardianConsent),
			userId: String(p.userId || ""),
			uniquePlayerId: String(p.uniquePlayerId || "").toUpperCase(),
			phone: String(p.phone || ""),
			sourceType: item.source === "MY_TEAM" ? "TEAM_MEMBER" : p.sourceType || "MANUAL"
		}));
		if (item.source === "MY_TEAM" && (item.teamId || item.id)) {
			setRegistrationMode("MY_TEAM");
			setSelectedTeamId(item.teamId || item.id);
		} else {
			setRegistrationMode("MANUAL");
			setSelectedTeamId("");
		}
		if (item.teamName) setTeamName(item.teamName);
		if (item.teamShortName) setTeamShortName(item.teamShortName.toUpperCase());
		if (item.teamLogoUrl) setTeamLogoUrl(item.teamLogoUrl);
		if (item.city) setCity(item.city);
		if (item.captainName) setCaptainName(item.captainName);
		if (item.captainPhone) setCaptainPhone(item.captainPhone);
		setRoster(normalizedRoster);
		setImportRosterOpen(false);
		setRegMessage({
			type: "success",
			text: rawRoster.length > maxLimit ? isHi ? `"${item.teamName}" आयात की गई (${tournament?.sportType || "खेल"} स्क्वाड सीमा के अनुसार ${rawRoster.length} में से ${normalizedRoster.length} खिलाड़ी रखे गए)।` : `Imported "${item.teamName}" (${normalizedRoster.length} of ${rawRoster.length} players kept for ${tournament?.sportType || "sport"} squad limit).` : isHi ? `"${item.teamName}" ${normalizedRoster.length} खिलाड़ियों के साथ आयात की गई। विवरण जांचें और जमा करें।` : `Imported "${item.teamName}" with ${normalizedRoster.length} player${normalizedRoster.length === 1 ? "" : "s"}. Review details and submit.`
		});
	}
	const openOrganizerStatusModal = () => {
		if (!tournament || !isTournamentPublisher) return;
		setStatusFeedback(null);
		setStatusMode(tournament.statusOverrideMode || "AUTO");
		setStatusValue(tournament.status);
		setStatusReason(tournament.statusOverrideReason || "");
		setStatusModalOpen(true);
	};
	async function handleSaveTournamentStatus(e) {
		e.preventDefault();
		if (!tournament || !isTournamentPublisher) return;
		if (statusMode === "MANUAL" && statusReason.trim().length < 3) {
			setStatusFeedback({
				type: "error",
				text: isHi ? "स्थिति मैन्युअल रूप से बदलने के लिए कृपया स्पष्ट कारण (कम से कम 3 अक्षर) लिखें।" : "Please provide a clear reason (at least 3 characters) when manually changing status."
			});
			return;
		}
		try {
			setSavingStatus(true);
			setStatusFeedback(null);
			const updated = await entityService.updateTournamentStatus(tournament.id, {
				mode: statusMode,
				status: statusMode === "MANUAL" ? statusValue : void 0,
				reason: statusReason.trim() || (statusMode === "AUTO" ? "Restored automatic date-based schedule" : "")
			}, "customer");
			setTournament(updated);
			setStatusModalOpen(false);
			queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot });
			setStatusFeedback({
				type: "success",
				text: isHi ? `टूर्नामेंट की स्थिति ${updated.status} (${updated.statusOverrideMode || statusMode}) पर अपडेट हो गई।` : `Tournament status updated to ${updated.status} (${updated.statusOverrideMode || statusMode}).`
			});
		} catch (err) {
			setStatusFeedback({
				type: "error",
				text: extractApiError(err, isHi ? "टूर्नामेंट की स्थिति अपडेट करने में विफल।" : "Failed to update tournament status.")
			});
		} finally {
			setSavingStatus(false);
		}
	}
	const liveStreams = (0, import_react.useMemo)(() => streams.filter((s) => s.status === "LIVE"), [streams]);
	const activeLiveStream = (0, import_react.useMemo)(() => liveStreams.find((s) => s.id === selectedLiveStreamId || s._id === selectedLiveStreamId) || liveStreams[0] || null, [liveStreams, selectedLiveStreamId]);
	const liveFixturesWithoutStream = (0, import_react.useMemo)(() => fixtures.filter((f) => {
		if (f.status !== "LIVE") return false;
		const sid = extractStreamRefId(f.liveStreamId);
		return !liveStreams.some((s) => s.id === sid || s.fixtureId && s.fixtureId === f.id);
	}), [fixtures, liveStreams]);
	const nextMatchEntries = (0, import_react.useMemo)(() => {
		const streamById = /* @__PURE__ */ new Map();
		streams.forEach((s) => {
			if (s.id) streamById.set(s.id, s);
			if (s._id) streamById.set(s._id, s);
		});
		const fixtureItems = fixtures.filter((f) => {
			if (f.isBye || f.status !== "SCHEDULED") return false;
			const sid = extractStreamRefId(f.liveStreamId);
			const linked = sid ? streamById.get(sid) : void 0;
			if (linked && (linked.status === "LIVE" || linked.status === "ENDED")) return false;
			return true;
		}).sort((a, b) => {
			const ta = a.scheduledAt ? new Date(a.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
			const tb = b.scheduledAt ? new Date(b.scheduledAt).getTime() : Number.MAX_SAFE_INTEGER;
			if (ta !== tb) return ta - tb;
			if (a.roundNumber !== b.roundNumber) return a.roundNumber - b.roundNumber;
			return a.matchNumber - b.matchNumber;
		}).map((f) => {
			const sid = extractStreamRefId(f.liveStreamId);
			const linkedStream = sid ? streamById.get(sid) || null : null;
			return {
				key: `fix-${f.id}`,
				teamAName: f.teamAName || "TBD",
				teamBName: f.teamBName || "TBD",
				teamALogo: f.teamALogo || linkedStream?.teamALogo || "",
				teamBLogo: f.teamBLogo || linkedStream?.teamBLogo || "",
				roundLabel: f.roundName || `Round ${f.roundNumber}`,
				matchNumber: f.matchNumber,
				groupName: f.groupName || "",
				scheduledAt: f.scheduledAt || linkedStream?.matchDate || null,
				location: f.location || linkedStream?.location || "",
				streamId: linkedStream?.id || sid || null
			};
		});
		const representedStreamIds = new Set(fixtureItems.map((item) => item.streamId).filter((val) => Boolean(val)));
		const extraUpcomingStreams = streams.filter((s) => s.status === "UPCOMING" && !representedStreamIds.has(s.id)).sort((a, b) => {
			return (a.matchDate ? new Date(a.matchDate).getTime() : Number.MAX_SAFE_INTEGER) - (b.matchDate ? new Date(b.matchDate).getTime() : Number.MAX_SAFE_INTEGER);
		}).map((s) => ({
			key: `str-${s.id}`,
			teamAName: s.teamAName || "TBD",
			teamBName: s.teamBName || "TBD",
			teamALogo: s.teamALogo || "",
			teamBLogo: s.teamBLogo || "",
			roundLabel: s.roundName || s.matchTitle || "Scheduled Match",
			matchNumber: null,
			groupName: "",
			scheduledAt: s.matchDate || null,
			location: s.location || "",
			streamId: s.id
		}));
		return [...fixtureItems, ...extraUpcomingStreams];
	}, [fixtures, streams]);
	const prevMatchEntries = (0, import_react.useMemo)(() => {
		const streamById = /* @__PURE__ */ new Map();
		const streamByFixtureId = /* @__PURE__ */ new Map();
		streams.forEach((s) => {
			if (s.id) streamById.set(s.id, s);
			if (s._id) streamById.set(s._id, s);
			if (s.fixtureId) streamByFixtureId.set(String(s.fixtureId), s);
		});
		const usedStreamIds = /* @__PURE__ */ new Set();
		const fromCompletedFixtures = fixtures.filter((f) => f.status === "COMPLETED" && !f.isBye).map((f) => {
			const sid = extractStreamRefId(f.liveStreamId);
			const linkedStream = (sid ? streamById.get(sid) : void 0) || streamByFixtureId.get(f.id) || null;
			if (linkedStream?.id) usedStreamIds.add(linkedStream.id);
			const timeVal = linkedStream?.endedAt || f.scheduledAt || linkedStream?.matchDate || linkedStream?.updatedAt || "";
			return {
				key: `prev-fix-${f.id}`,
				teamAName: f.teamAName || linkedStream?.teamAName || "Team A",
				teamBName: f.teamBName || linkedStream?.teamBName || "Team B",
				teamALogo: f.teamALogo || linkedStream?.teamALogo || "",
				teamBLogo: f.teamBLogo || linkedStream?.teamBLogo || "",
				teamAScore: typeof linkedStream?.score?.teamAScore === "number" ? String(linkedStream.score.teamAScore) : "",
				teamBScore: typeof linkedStream?.score?.teamBScore === "number" ? String(linkedStream.score.teamBScore) : "",
				roundLabel: f.roundName || `Round ${f.roundNumber}`,
				matchNumber: f.matchNumber,
				winnerTeamName: f.winnerTeamName || linkedStream?.score?.winnerTeamName || "",
				resultSummary: f.resultSummary || linkedStream?.score?.finalSummary || linkedStream?.score?.resultDescription || (linkedStream?.score?.winnerTeamName && linkedStream?.score?.winningMargin ? `${linkedStream.score.winnerTeamName} won ${linkedStream.score.winningMargin}` : ""),
				playedAt: timeVal || null,
				sortTime: timeVal ? new Date(timeVal).getTime() : 0,
				roundNumber: f.roundNumber || 0,
				streamId: linkedStream?.id || sid || null,
				replayAvailable: Boolean(linkedStream?.replayAvailable && linkedStream?.replayPublished)
			};
		});
		const fromEndedStreams = streams.filter((s) => s.status === "ENDED" && !usedStreamIds.has(s.id)).map((s) => {
			const timeVal = s.endedAt || s.matchDate || s.updatedAt || s.createdAt || "";
			return {
				key: `prev-str-${s.id}`,
				teamAName: s.teamAName || "Team A",
				teamBName: s.teamBName || "Team B",
				teamALogo: s.teamALogo || "",
				teamBLogo: s.teamBLogo || "",
				teamAScore: typeof s.score?.teamAScore === "number" ? String(s.score.teamAScore) : "",
				teamBScore: typeof s.score?.teamBScore === "number" ? String(s.score.teamBScore) : "",
				roundLabel: s.roundName || s.matchTitle || "Completed Match",
				matchNumber: null,
				winnerTeamName: s.score?.winnerTeamName || "",
				resultSummary: s.score?.finalSummary || s.score?.resultDescription || (s.score?.winnerTeamName && s.score?.winningMargin ? `${s.score.winnerTeamName} won ${s.score.winningMargin}` : ""),
				playedAt: timeVal || null,
				sortTime: timeVal ? new Date(timeVal).getTime() : 0,
				roundNumber: 0,
				streamId: s.id,
				replayAvailable: Boolean(s.replayAvailable && s.replayPublished)
			};
		});
		return [...fromCompletedFixtures, ...fromEndedStreams].sort((a, b) => {
			if (b.sortTime !== a.sortTime) return b.sortTime - a.sortTime;
			if (b.roundNumber !== a.roundNumber) return b.roundNumber - a.roundNumber;
			return (b.matchNumber || 0) - (a.matchNumber || 0);
		});
	}, [fixtures, streams]);
	const filterTeamOptions = (0, import_react.useMemo)(() => {
		const names = /* @__PURE__ */ new Set();
		for (const tm of teams) if (tm.name?.trim()) names.add(tm.name.trim());
		for (const fx of fixtures) {
			if (fx.teamAName && fx.teamAName !== "TBD" && fx.teamAName !== "BYE") names.add(fx.teamAName.trim());
			if (fx.teamBName && fx.teamBName !== "TBD" && fx.teamBName !== "BYE") names.add(fx.teamBName.trim());
		}
		for (const st of streams) {
			if (st.teamAName?.trim()) names.add(st.teamAName.trim());
			if (st.teamBName?.trim()) names.add(st.teamBName.trim());
		}
		return Array.from(names).sort((a, b) => a.localeCompare(b));
	}, [
		teams,
		fixtures,
		streams
	]);
	const filteredStreams = (0, import_react.useMemo)(() => {
		const todayKey = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
		const qTeam = scheduleTeamFilter.trim().toLowerCase();
		return streams.filter((s) => {
			if (qTeam) {
				const a = (s.teamAName || "").toLowerCase();
				const b = (s.teamBName || "").toLowerCase();
				if (a !== qTeam && b !== qTeam) return false;
			}
			if (scheduleFilter === "TODAY") {
				const dt = s.matchDate || s.startedAt || "";
				if (!dt) return false;
				const d = new Date(dt);
				if (Number.isNaN(d.getTime())) return false;
				const localDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
				const now = /* @__PURE__ */ new Date();
				if (localDay !== `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}` && dt.slice(0, 10) !== todayKey) return false;
			}
			if (scheduleFilter === "KNOCKOUT") {
				const rn = (s.roundName || "").toLowerCase();
				const fxMatch = fixtures.find((f) => extractStreamRefId(f.liveStreamId) === s.id);
				const combined = `${rn} ${(fxMatch?.roundName || "").toLowerCase()}`;
				if (!(/final|semi|quarter|knockout|eliminator|qualifier|3rd/i.test(combined) || tournament?.format === "KNOCKOUT" || tournament?.format === "GROUP_KNOCKOUT" && !fxMatch?.groupName && (fxMatch?.roundNumber || 0) >= 2)) return false;
			}
			return true;
		});
	}, [
		streams,
		fixtures,
		scheduleFilter,
		scheduleTeamFilter,
		tournament?.format
	]);
	const filteredFixtures = (0, import_react.useMemo)(() => {
		const todayKey = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
		const qTeam = scheduleTeamFilter.trim().toLowerCase();
		return fixtures.filter((fx) => {
			if (qTeam) {
				const a = (fx.teamAName || "").toLowerCase();
				const b = (fx.teamBName || "").toLowerCase();
				if (a !== qTeam && b !== qTeam) return false;
			}
			if (scheduleFilter === "TODAY") {
				if (!fx.scheduledAt) return false;
				const d = new Date(fx.scheduledAt);
				if (Number.isNaN(d.getTime())) return false;
				const localDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
				const now = /* @__PURE__ */ new Date();
				if (localDay !== `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}` && fx.scheduledAt.slice(0, 10) !== todayKey) return false;
			}
			if (scheduleFilter === "KNOCKOUT") {
				const rn = (fx.roundName || "").toLowerCase();
				if (!(/final|semi|quarter|knockout|eliminator|qualifier|3rd/i.test(rn) || tournament?.format === "KNOCKOUT" || tournament?.format === "GROUP_KNOCKOUT" && !fx.groupName && fx.roundNumber >= 2)) return false;
			}
			return true;
		});
	}, [
		fixtures,
		scheduleFilter,
		scheduleTeamFilter,
		tournament?.format
	]);
	const isOnline = useOnlineStatus();
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPageSkeleton, {})
	});
	if (error || !tournament) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4",
		children: !isOnline && !tournament ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => window.location.reload() }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
			title: isHi ? "टूर्नामेंट उपलब्ध नहीं है" : "Tournament unavailable",
			message: error || (isHi ? "टूर्नामेंट नहीं मिला।" : "Tournament not found."),
			onRetry: () => window.location.reload()
		})
	});
	const mapsUrl = tournament.googleMapsUrl?.trim() ? tournament.googleMapsUrl.trim() : venue && typeof venue.latitude === "number" && typeof venue.longitude === "number" ? `https://www.google.com/maps/search/?api=1&query=${venue.latitude},${venue.longitude}` : venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([
		venue.name,
		venue.address,
		venue.city,
		venue.state
	].filter(Boolean).join(", "))}` : tournament.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(tournament.location)}` : null;
	const isCricket = tournament.sportType === "Cricket";
	const squadLimits = getSportSquadLimits(tournament.sportType);
	const regOpen = tournament.registrationOpen !== false && tournament.status === "UPCOMING" && (!tournament.approvalStatus || tournament.approvalStatus === "APPROVED");
	const activePaymentMode = tournament.paymentMode === "SECURITY_DEPOSIT" && (tournament.securityDepositAmount || 0) > 0 ? "SECURITY_DEPOSIT" : tournament.paymentMode === "NONE" ? "NONE" : (tournament.registrationFee || 0) > 0 ? "ENTRY_FEE" : "NONE";
	const activePaymentAmount = activePaymentMode === "SECURITY_DEPOSIT" ? tournament.securityDepositAmount || 0 : activePaymentMode === "ENTRY_FEE" ? tournament.registrationFee || 0 : 0;
	const hasPositions = Boolean(tournament.positions && tournament.positions.length > 0);
	const hasBestPlayer = Boolean(tournament.bestPlayer && tournament.bestPlayer.mode !== "NONE" && tournament.bestPlayer.playerName?.trim());
	const hasCustomFields = Boolean(tournament.customAwardFields && tournament.customAwardFields.length > 0);
	const showResultsAwards = hasPositions || hasBestPlayer || hasCustomFields && (tournament.status === "COMPLETED" || (tournament.customAwardFields || []).some((f) => Boolean(f.value?.trim())));
	const editsUsed = myRegistration?.editCount || 0;
	const maxEditsAfterApproval = myRegistration?.maxEditsAfterApproval || 2;
	const remainingEdits = Math.max(0, maxEditsAfterApproval - editsUsed);
	const configuredPrizeTiers = [
		{
			key: "first",
			rankLabel: isHi ? "प्रथम पुरस्कार" : "1st Prize",
			badgeCls: "bg-amber-50 border-amber-200 text-amber-900",
			rankCls: "text-amber-700",
			tier: tournament.prizes?.first
		},
		{
			key: "second",
			rankLabel: isHi ? "द्वितीय पुरस्कार" : "2nd Prize",
			badgeCls: "bg-slate-50 border-slate-200 text-slate-900",
			rankCls: "text-slate-600",
			tier: tournament.prizes?.second
		},
		{
			key: "third",
			rankLabel: isHi ? "तृतीय पुरस्कार" : "3rd Prize",
			badgeCls: "bg-orange-50/70 border-orange-200 text-orange-950",
			rankCls: "text-orange-700",
			tier: tournament.prizes?.third
		}
	].filter((entry) => Boolean(entry.tier && (entry.tier.amount?.trim() || entry.tier.label?.trim())));
	const showTournamentPrizes = configuredPrizeTiers.length > 0 || Boolean(tournament.prizeMoney?.trim()) || hasCustomFields;
	const tournamentDatesLabel = tournament.startDate ? `${new Date(tournament.startDate).toLocaleDateString()}${tournament.endDate ? ` – ${new Date(tournament.endDate).toLocaleDateString()}` : ""}` : void 0;
	const paymentBadge = formatPaymentStatusLabel(myRegistration?.paymentStatus, isHi);
	const refundBadge = myRegistration?.paymentType === "SECURITY_DEPOSIT" ? formatRefundStatusLabel(myRegistration?.refundStatus, isHi) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-3.5 sm:px-6 lg:px-[2em] py-5 sm:py-8 space-y-5",
		children: [
			isTournamentPublisher && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center justify-end gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/tournaments?tab=my-applications",
					className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-amber-300" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मेरा टूर्नामेंट" : "My Tournament" })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col md:flex-row md:items-start justify-between gap-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 sm:gap-4 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
								src: tournament.logoUrl,
								alt: tournament.name,
								variant: "tournament",
								className: "w-12 h-12 sm:w-14 sm:h-14 rounded-xl border border-slate-200 shrink-0"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5 min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-500",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-[#EA580C] uppercase",
												children: tournament.sportType
											}),
											tournament.format && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold",
												children: tournament.format.replace("_", " ")
											})] }),
											tournament.season && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tournament.season })] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `font-semibold ${tournament.status === "ONGOING" ? "text-emerald-700" : tournament.status === "UPCOMING" ? "text-amber-700" : "text-slate-600"}`,
												children: tournament.status
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-1.5 py-0.5 rounded text-[10px] font-bold ${tournament.statusOverrideMode === "MANUAL" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600"}`,
												children: tournament.statusOverrideMode === "MANUAL" ? isHi ? "मैन्युअल ओवरराइड" : "Manual Override" : isHi ? "ऑटो तिथियां" : "Auto Dates"
											}),
											tournament.prizeMoney && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold",
												children: [
													isHi ? "पुरस्कार:" : "Prize:",
													" ",
													tournament.prizeMoney
												]
											})] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "font-display text-xl sm:text-3xl font-bold text-slate-900 break-words",
										children: tournament.name
									}),
									tournament.organizerName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: isHi ? `आयोजक: ${tournament.organizerName}` : `Organized by ${tournament.organizerName}`
									}),
									tournament.statusOverrideMode === "MANUAL" && tournament.statusOverrideReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1 inline-block",
										children: [
											isHi ? "स्थिति नोट:" : "Status Note:",
											" ",
											tournament.statusOverrideReason
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500 font-mono tabular-nums",
										children: [
											tournament.followersCount || 0,
											" ",
											isHi ? "फ़ॉलोअर्स" : `follower${(tournament.followersCount || 0) === 1 ? "" : "s"}`
										]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 w-full md:w-auto md:justify-end",
							children: [
								isTournamentPublisher && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: openOrganizerStatusModal,
									className: "min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्थिति बदलें" : "Change Status" })]
								}),
								isTournamentPublisher && tournament.approvalStatus === "APPROVED" && (tournament.hasPendingPostApprovalEdit ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "एडिट स्वीकृति लंबित" : "Edit Pending Admin Approval" })]
								}) : (tournament.postApprovalEditCount || 0) < 1 && tournament.status === "UPCOMING" && liveStreams.length === 0 && prevMatchEntries.length === 0 && (!tournament.startDate || new Date(tournament.startDate).getTime() > Date.now()) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setPostApprovalEditOpen(true),
									className: "min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "1-बार संपादन करें" : "1-Time Pre-Start Edit" })]
								}) : null),
								tournament.status === "UPCOMING" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void toggleTournamentReminder({
										id: tournament.id,
										name: tournament.name,
										sportType: tournament.sportType,
										startDate: tournament.startDate
									}),
									className: `min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${isTournamentReminded(tournament.id) ? "bg-orange-50 border-orange-300 text-[#EA580C]" : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"}`,
									children: [isTournamentReminded(tournament.id) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "w-3.5 h-3.5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isTournamentReminded(tournament.id) ? isHi ? "रिमाइंडर सेट" : "Reminder Set" : isHi ? "सूचित करें" : "Notify Me" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: followBusy,
									onClick: handleToggleFollowTournament,
									className: `min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors max-w-full whitespace-nowrap shrink-0 ${customerUser?.followedTournamentIds?.includes(tournament.id) ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-slate-900 text-white hover:bg-slate-800"}`,
									children: [customerUser?.followedTournamentIds?.includes(tournament.id) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellPlus, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: customerUser?.followedTournamentIds?.includes(tournament.id) ? isHi ? "फ़ॉलो कर रहे हैं" : "Following" : isHi ? "फ़ॉलो करें" : "Follow"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setChatShareOpen(true),
									className: "min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "चैट में भेजें" : "Send in Chat" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareButton, {
									compact: true,
									cardOnly: true,
									title: tournament.name,
									text: `${tournament.sportType} Tournament${tournament.location ? ` · ${tournament.location}` : ""} on MaidanLive`,
									url: buildTournamentUrl(tournament.id),
									onSendInChat: () => setChatShareOpen(true),
									shareCard: {
										type: "TOURNAMENT",
										title: tournament.name,
										sport: tournament.sportType,
										format: tournament.format,
										status: tournament.status,
										season: tournament.season,
										location: tournament.location || venue?.name,
										datesText: tournamentDatesLabel,
										prizeMoney: tournament.prizeMoney,
										prizes: tournament.prizes,
										teamCount: teams.length || publicRegistrations.length,
										logoUrl: tournament.logoUrl,
										shareUrl: buildTournamentUrl(tournament.id)
									}
								})
							]
						})]
					}),
					tournament.galleryImages && tournament.galleryImages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AutoScrollPhotoGallery, {
						images: tournament.galleryImages,
						title: tournament.name,
						imageVariant: "tournament",
						aspectClassName: "aspect-video max-h-[380px] rounded-2xl",
						showThumbnails: true,
						showFullSizeButton: true,
						autoAdvanceMs: 2e3
					}),
					tournament.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-600 max-w-3xl leading-relaxed",
						children: tournament.description
					}),
					(tournament.rules || tournament.qualificationRules) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-3 pt-1",
						children: [tournament.rules && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-bold text-slate-900 mb-1",
								children: isHi ? "टूर्नामेंट नियम" : "Tournament Rules"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "whitespace-pre-line",
								children: tournament.rules
							})]
						}), tournament.qualificationRules && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-bold text-slate-900 mb-1",
								children: isHi ? "पात्रता नियम" : "Qualification Rules"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "whitespace-pre-line",
								children: tournament.qualificationRules
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 pt-1",
						children: [
							(venue?.name || tournament.location || mapsUrl) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex flex-wrap items-center gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-4 h-4 text-slate-400 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: venue ? `${venue.name}${venue.city ? `, ${venue.city}` : ""}` : tournament.location || (isHi ? "टूर्नामेंट मैदान" : "Tournament Ground") }),
									mapsUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: mapsUrl,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "inline-flex items-center gap-1 text-[#EA580C] hover:underline font-semibold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "Google Maps पर देखें" : "View on Google Maps" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
									})
								]
							}),
							tournament.startDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-4 h-4 text-slate-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [new Date(tournament.startDate).toLocaleDateString(), tournament.endDate ? ` – ${new Date(tournament.endDate).toLocaleDateString()}` : ""] })]
							}),
							activePaymentMode === "ENTRY_FEE" && activePaymentAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono font-semibold text-orange-900 tabular-nums",
								children: [
									isHi ? "प्रवेश शुल्क:" : "Entry Fee:",
									" ₹",
									activePaymentAmount
								]
							}),
							activePaymentMode === "SECURITY_DEPOSIT" && activePaymentAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono font-semibold text-blue-900 tabular-nums",
								children: [
									isHi ? "वापसी योग्य सुरक्षा जमा:" : "Refundable Security Deposit:",
									" ₹",
									activePaymentAmount
								]
							})
						]
					})
				]
			}),
			(() => {
				const enrolledCount = Math.max(teams.length, publicRegistrations.length);
				const startMs = tournament.startDate ? new Date(tournament.startDate).getTime() : NaN;
				const daysToStart = Number.isFinite(startMs) ? Math.ceil((startMs - Date.now()) / 864e5) : null;
				const scheduleChip = tournament.status === "ONGOING" ? isHi ? "टूर्नामेंट लाइव है" : "Matches Underway" : tournament.status === "COMPLETED" ? isHi ? "टूर्नामेंट समाप्त" : "Tournament Completed" : daysToStart !== null && daysToStart > 0 ? isHi ? `${daysToStart} दिन शेष` : `Starts in ${daysToStart}d` : isHi ? "जल्द शुरू" : "Starting Soon";
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"aria-label": "Tournament readiness and venue",
					className: "grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1 min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
									children: isHi ? "पंजीकरण स्थिति व स्क्वाड नियम" : "Squad Readiness & Entries"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-900 tabular-nums",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											enrolledCount,
											" ",
											isHi ? "टीमें पंजीकृत" : `team${enrolledCount === 1 ? "" : "s"} enrolled`
										] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											squadLimits.playingOnField,
											" ",
											isHi ? "प्लेइंग" : "playing",
											" / ",
											squadLimits.maxSquadSize,
											" ",
											isHi ? "अधिकतम स्क्वाड" : "max squad"
										] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-emerald-700",
											children: scheduleChip
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: myRegistration ? isHi ? `आपकी टीम "${myRegistration.teamName}" (${myRegistration.status.replace("_", " ")})` : `Your team "${myRegistration.teamName}" is ${myRegistration.status.replace("_", " ").toLowerCase()}.` : !customerUser ? isHi ? "अपनी टीम पंजीकृत करने के लिए साइन इन करें।" : "Sign in with a Verified Player ID to register your squad." : !playerIdComplete && !playerSummaryQuery.isPending ? isHi ? "पंजीकरण के लिए Verified Player ID आवश्यक है।" : "Verified Player ID required before enrolling a squad." : regOpen ? isHi ? "आपका Player ID तैयार है — अपनी टीम तुरंत जोड़ें।" : "Your Player ID is ready — enroll your squad in under a minute." : isHi ? "इस टूर्नामेंट के लिए टीम पंजीकरण बंद है।" : "Team entries are closed for this tournament."
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center gap-2 shrink-0",
							children: myRegistration ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setScheduleTeamFilter(myRegistration.teamName);
									handleSelectTab(fixtures.length > 0 ? "bracket" : "matches");
								},
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मेरी टीम ट्रैक करें" : "Track My Team" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleSelectTab("register"),
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मेरा आवेदन" : "Manage Entry" })
							})] }) : !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/login",
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "साइन इन करें" : "Sign In to Register" })
							}) : !playerIdComplete && !playerSummaryQuery.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: buildPlayerRegistrationRedirectPath(`/tournaments/${id}?tab=register`, "tournament-join"),
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "Player ID पूरा करें" : "Complete Player ID" })]
							}) : regOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => handleSelectTab("register"),
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "टीम पंजीकृत करें" : "Register Team" })]
							}) : null
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
									children: isHi ? "मैदान व दिशा-निर्देश" : "Ground & Directions"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold text-slate-900 truncate",
									children: venue?.name || tournament.location || (isHi ? "टूर्नामेंट मैदान" : "Match Ground")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500 truncate",
									children: venue ? [
										venue.address,
										venue.city,
										venue.state
									].filter(Boolean).join(", ") : tournament.location || (isHi ? "आयोजक द्वारा घोषित" : "Confirmed by organizer")
								})
							]
						}), mapsUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: mapsUrl,
							target: "_blank",
							rel: "noopener noreferrer",
							className: "min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "दिशा देखें" : "Directions" })]
						})]
					})]
				});
			})(),
			showTournamentPrizes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-amber-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-sm sm:text-base font-bold text-slate-900",
								children: isHi ? "टूर्नामेंट पुरस्कार और सम्मान" : "Tournament Prizes & Awards"
							})]
						}), tournament.prizeMoney?.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-xs font-bold",
							children: [
								isHi ? "कुल पुरस्कार राशि:" : "Prize Pool:",
								" ",
								tournament.prizeMoney
							]
						})]
					}),
					configuredPrizeTiers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
						children: configuredPrizeTiers.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-3.5 rounded-xl border ${item.badgeCls} space-y-1`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-[11px] font-bold uppercase tracking-wider ${item.rankCls}`,
									children: item.rankLabel
								}),
								item.tier?.amount?.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-lg font-extrabold text-slate-900",
									children: item.tier.amount.trim()
								}),
								item.tier?.label?.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold text-slate-700",
									children: item.tier.label.trim()
								})
							]
						}, item.key))
					}),
					hasCustomFields && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
							children: isHi ? "विशेष और व्यक्तिगत पुरस्कार" : "Special & Individual Awards"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5",
							children: (tournament.customAwardFields || []).map((field) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-600",
									children: field.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-slate-900 break-words",
									children: field.value?.trim() || (isHi ? "घोषणा जल्द होगी" : "To be announced")
								})]
							}, field.id))
						})]
					})
				]
			}),
			showResultsAwards && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white rounded-xl p-4 sm:p-5 border border-slate-800 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Medal, { className: "w-5 h-5 text-amber-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base sm:text-lg font-bold",
								children: isHi ? "टूर्नामेंट परिणाम और पुरस्कार" : "Tournament Results & Awards"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-amber-300",
							children: isHi ? "आधिकारिक तालिका" : "Official Standings"
						})]
					}),
					hasPositions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5",
						children: (tournament.positions || []).map((pos) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-3 rounded-lg border ${pos.rank === 1 ? "bg-amber-500/15 border-amber-400/40" : pos.rank === 2 ? "bg-slate-100/10 border-slate-400/30" : "bg-white/5 border-white/10"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-amber-300",
									children: pos.label || (isHi ? `${pos.rank} स्थान` : `${pos.rank} Place`)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-white mt-0.5 truncate",
									children: pos.teamName
								}),
								pos.prizeNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-300 mt-0.5 truncate",
									children: pos.prizeNote
								})
							]
						}, `${pos.rank}-${pos.label}`))
					}),
					(hasBestPlayer || hasCustomFields) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5",
						children: [hasBestPlayer && tournament.bestPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-emerald-500/15 border border-emerald-400/30",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tournament.bestPlayer.title || (isHi ? "टूर्नामेंट का सर्वश्रेष्ठ खिलाड़ी" : "Player of the Tournament") })]
								}),
								tournament.bestPlayer.mode === "PLAYER" && tournament.bestPlayer.playerId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: `/players/${tournament.bestPlayer.playerId}`,
									className: "text-sm font-bold text-white hover:text-emerald-300 hover:underline mt-0.5 block truncate",
									children: tournament.bestPlayer.playerName
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-white mt-0.5 truncate",
									children: tournament.bestPlayer.playerName
								}),
								(tournament.bestPlayer.teamName || tournament.bestPlayer.performanceNote) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-300 mt-0.5 truncate",
									children: [tournament.bestPlayer.teamName, tournament.bestPlayer.performanceNote].filter(Boolean).join(" · ")
								})
							]
						}), (tournament.customAwardFields || []).map((field) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-white/5 border border-white/10",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-300",
								children: field.label
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-bold text-white mt-0.5 break-words",
								children: field.value
							})]
						}, field.id))]
					})
				]
			}),
			bannerSponsors.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3",
				children: bannerSponsors.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					href: sp.websiteUrl || void 0,
					target: sp.websiteUrl ? "_blank" : void 0,
					rel: "noopener noreferrer",
					onClick: () => platformOpsService.trackSponsorClick(sp.id),
					className: "bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 hover:border-orange-300 transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 min-w-0",
						children: [sp.logoUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
							src: sp.logoUrl,
							alt: sp.name,
							name: sp.name,
							variant: "team",
							maxWidth: 120,
							className: "w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 p-1 shrink-0",
							imgClassName: "w-full h-full object-contain"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-bold uppercase tracking-wider text-slate-400",
									children: sp.sponsorshipType || (isHi ? "टूर्नामेंट प्रायोजक" : "Tournament Sponsor")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold text-slate-900 truncate",
									children: sp.name
								}),
								sp.tagline && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500 truncate",
									children: sp.tagline
								})
							]
						})]
					}), sp.websiteUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5 text-[#EA580C] shrink-0" })]
				}, sp.id))
			}),
			statusFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: statusFeedback.type,
				message: statusFeedback.text,
				onDismiss: () => setStatusFeedback(null)
			}),
			tournament.status === "ONGOING" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Running Tournament Match Center",
				className: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-5 shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-600 text-white text-[11px] font-bold uppercase tracking-wider",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radio, { className: "w-3.5 h-3.5 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "वर्तमान मैच" : "Current Match" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base sm:text-lg font-bold text-slate-900",
								children: activeLiveStream ? activeLiveStream.matchTitle || `${activeLiveStream.teamAName} vs ${activeLiveStream.teamBName}` : liveFixturesWithoutStream[0] ? `${liveFixturesWithoutStream[0].teamAName} vs ${liveFixturesWithoutStream[0].teamBName}` : isHi ? "लाइव टूर्नामेंट मैच केंद्र" : "Live Tournament Match Center"
							})]
						}), activeLiveStream && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/live/${activeLiveStream.id}`,
							className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold hover:bg-orange-700 whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पूरा लाइव मैच देखें" : "Watch Full Live Match" })]
						})]
					}),
					liveStreams.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: liveStreams.map((ls) => {
							const isSelected = activeLiveStream?.id === ls.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setSelectedLiveStreamId(ls.id),
								className: `min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${isSelected ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"}`,
								children: [
									ls.teamAName,
									" vs ",
									ls.teamBName
								]
							}, ls.id);
						})
					}),
					activeLiveStream ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveScoreboardView, {
						stream: activeLiveStream,
						score: activeLiveStream.score ?? null,
						socketConnected
					}) : liveFixturesWithoutStream.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-xl bg-slate-950 text-white border border-slate-800 space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-bold uppercase tracking-wider text-emerald-400",
									children: [
										isHi ? "मैच जारी" : "Match In Progress",
										" · ",
										liveFixturesWithoutStream[0].roundName
									]
								}), liveFixturesWithoutStream[0].location && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: liveFixturesWithoutStream[0].location })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3 pt-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-display text-lg font-bold",
										children: liveFixturesWithoutStream[0].teamAName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-bold uppercase text-slate-400",
										children: "vs"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-display text-lg font-bold",
										children: liveFixturesWithoutStream[0].teamBName
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-400",
								children: isHi ? "इस मैच के लिए लाइव स्कोरबोर्ड प्रसारण शुरू हो रहा है।" : "Live scoreboard broadcast is initializing for this fixture."
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-slate-900",
							children: isHi ? "इस समय कोई मैच लाइव प्रसारित नहीं हो रहा है" : "No match is broadcasting live at this moment"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600 mt-0.5",
							children: nextMatchEntries[0] ? `${isHi ? "अगला:" : "Up Next:"} ${nextMatchEntries[0].teamAName} vs ${nextMatchEntries[0].teamBName} (${nextMatchEntries[0].roundLabel})` : isHi ? "नीचे आगामी फ़िक्सचर या हालिया मैच परिणाम देखें।" : "Check upcoming fixtures or recent match results below."
						})] }), nextMatchEntries[0]?.streamId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/live/${nextMatchEntries[0].streamId}`,
							className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अगला मैच खोलें" : "Open Next Match" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 pt-1 border-t border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setMatchScheduleTab("next"),
								className: `min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${matchScheduleTab === "next" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									isHi ? "अगला मैच" : "Next Match",
									" (",
									nextMatchEntries.length,
									")"
								] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setMatchScheduleTab("prev"),
								className: `min-h-[38px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${matchScheduleTab === "prev" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									isHi ? "पिछला मैच" : "Prev Match",
									" (",
									prevMatchEntries.length,
									")"
								] })]
							})]
						}), matchScheduleTab === "next" ? nextMatchEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center",
							children: isHi ? "फ़िक्सचर शेड्यूल में कोई आगामी मैच शेष नहीं है।" : "No upcoming matches left in the fixture schedule."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-3",
							children: nextMatchEntries.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-xl border p-3.5 space-y-2.5 ${idx === 0 ? "bg-orange-50/50 border-[#EA580C]/40" : "bg-white border-slate-200"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-bold text-slate-800",
											children: [
												idx === 0 ? isHi ? "अगला · " : "Up Next · " : "",
												item.matchNumber ? `${isHi ? "मैच" : "Match"} #${item.matchNumber} · ` : "",
												item.roundLabel,
												item.groupName ? ` · ${isHi ? "ग्रुप" : "Grp"} ${item.groupName}` : ""
											]
										}), item.scheduledAt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-600 font-medium tabular-nums",
											children: new Date(item.scheduledAt).toLocaleString([], {
												dateStyle: "medium",
												timeStyle: "short"
											})
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: item.teamAName,
													logoUrl: item.teamALogo,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-bold text-slate-900 truncate",
													children: item.teamAName
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-bold uppercase text-slate-400 px-1",
												children: "vs"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-end gap-2 min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-bold text-slate-900 truncate text-right",
													children: item.teamBName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: item.teamBName,
													logoUrl: item.teamBLogo,
													size: "sm"
												})]
											})
										]
									}),
									(item.location || item.streamId) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-500",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: item.location || ""
										}), item.streamId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/live/${item.streamId}`,
											className: "inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:underline shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मैच केंद्र" : "Match Center" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3 h-3" })]
										})]
									})
								]
							}, item.key))
						}) : prevMatchEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center",
							children: isHi ? "इस टूर्नामेंट में अभी तक कोई पूर्ण मैच दर्ज नहीं हुआ है।" : "No completed matches recorded in this tournament yet."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-3",
							children: prevMatchEntries.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-bold text-slate-700",
											children: [item.matchNumber ? `${isHi ? "मैच" : "Match"} #${item.matchNumber} · ` : "", item.roundLabel]
										}), item.playedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 tabular-nums",
											children: new Date(item.playedAt).toLocaleDateString()
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: item.teamAName,
													logoUrl: item.teamALogo,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-bold text-slate-900 truncate",
													children: item.teamAName
												})]
											}), item.teamAScore && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-sm font-bold text-slate-900 tabular-nums shrink-0",
												children: item.teamAScore
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: item.teamBName,
													logoUrl: item.teamBLogo,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-bold text-slate-900 truncate",
													children: item.teamBName
												})]
											}), item.teamBScore && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-sm font-bold text-slate-900 tabular-nums shrink-0",
												children: item.teamBScore
											})]
										})]
									}),
									(item.resultSummary || item.winnerTeamName || item.streamId) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80 text-[11px]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-emerald-700 truncate",
											children: item.resultSummary || (item.winnerTeamName ? `${isHi ? "विजेता:" : "Winner:"} ${item.winnerTeamName}` : isHi ? "पूर्ण" : "Completed")
										}), item.streamId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/live/${item.streamId}`,
											className: "inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:underline shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.replayAvailable ? isHi ? "रीप्ले और स्कोरकार्ड" : "Replay & Scorecard" : isHi ? "पूरा स्कोरकार्ड" : "Full Scorecard" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3 h-3" })]
										})]
									})
								]
							}, item.key))
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 scroll-smooth touch-pan-x",
				children: [
					{
						key: "matches",
						label: `${isHi ? "मैच" : "Matches"} (${streams.length})`,
						icon: Trophy
					},
					{
						key: "bracket",
						label: `${isHi ? "ब्रैकेट और फ़िक्सचर" : "Bracket & Fixtures"} (${fixtures.length})`,
						icon: GitBranch
					},
					{
						key: "standings",
						label: `${isHi ? "अंक तालिका" : "Points Table"} (${pointsTable.length})`,
						icon: Table2
					},
					{
						key: "teams",
						label: `${isHi ? "टीमें" : "Teams"} (${teams.length})`,
						icon: Users
					},
					{
						key: "leaderboards",
						label: isHi ? "लीडरबोर्ड" : "Leaderboards",
						icon: Award
					},
					{
						key: "register",
						label: myRegistration ? isHi ? "मेरी टीम पंजीकरण" : "My Registration" : isHi ? "टीम पंजीकरण" : "Register Team",
						icon: ClipboardCheck
					}
				].map((tab) => {
					const Icon = tab.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: (e) => {
							handleSelectTab(tab.key);
							scrollTabIntoSmartView(e.currentTarget);
						},
						className: `min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${activeTab === tab.key ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label })]
					}, tab.key);
				})
			}),
			(activeTab === "matches" || activeTab === "bracket" || activeTab === "standings" || activeTab === "leaderboards") && (streams.length > 0 || fixtures.length > 0 || filterTeamOptions.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5",
				children: [
					(activeTab === "matches" || activeTab === "bracket") && [
						{
							id: "ALL",
							label: isHi ? "सभी" : "All"
						},
						{
							id: "TODAY",
							label: isHi ? "आज के मैच" : "Today's Matches"
						},
						{
							id: "KNOCKOUT",
							label: isHi ? "नॉकआउट ब्रैकेट" : "Knockout Bracket"
						}
					].map((chip) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setScheduleFilter(chip.id);
							if (chip.id === "KNOCKOUT" && activeTab === "matches" && fixtures.length > 0) handleSelectTab("bracket");
						},
						className: `min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${scheduleFilter === chip.id ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
						children: chip.label
					}, chip.id)),
					myRegistration?.teamName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setScheduleTeamFilter((prev) => prev === myRegistration.teamName ? "" : myRegistration.teamName),
						"aria-pressed": scheduleTeamFilter === myRegistration.teamName,
						className: `min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${scheduleTeamFilter === myRegistration.teamName ? "bg-slate-900 text-white border-slate-900" : "bg-orange-50 text-[#EA580C] border-orange-200 hover:bg-orange-100"}`,
						children: scheduleTeamFilter === myRegistration.teamName ? isHi ? `ट्रैकिंग: ${myRegistration.teamName}` : `Tracking: ${myRegistration.teamName}` : isHi ? `मेरी टीम: ${myRegistration.teamName}` : `Track My Team (${myRegistration.teamName})`
					}),
					filterTeamOptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: scheduleTeamFilter,
						onChange: (e) => setScheduleTeamFilter(e.target.value),
						"aria-label": isHi ? "टीम स्पॉटलाइट" : "Spotlight Team",
						className: "min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-800 ml-auto",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: isHi ? "सभी टीमें (टीम स्पॉटलाइट)" : "Spotlight Any Team (All)"
						}), filterTeamOptions.map((tmName) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: tmName,
							children: tmName
						}, tmName))]
					}),
					(scheduleFilter !== "ALL" || scheduleTeamFilter) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							setScheduleFilter("ALL");
							setScheduleTeamFilter("");
						},
						className: "min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100",
						children: isHi ? "रीसेट" : "Reset"
					})
				]
			}),
			activeTab === "matches" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "space-y-4",
				children: streams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
					title: isHi ? "अभी कोई मैच लिंक नहीं है" : "No matches linked yet",
					description: isHi ? "इस टूर्नामेंट से जुड़ी स्ट्रीम यहां दिखाई देंगी।" : "Streams associated with this tournament will show here."
				}) : filteredStreams.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
					title: isHi ? "इस फ़िल्टर के लिए कोई मैच नहीं" : "No matches match this filter",
					description: isHi ? "अन्य दिन या टीम चुनने के लिए फ़िल्टर रीसेट करें।" : "Try resetting the filter chips or team selection."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5",
					children: filteredStreams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamCard, {
						stream: s,
						to: `/live/${s.id}`
					}, s.id))
				})
			}),
			activeTab === "bracket" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TournamentBracket, {
				fixtures: filteredFixtures,
				highlightTeamName: scheduleTeamFilter
			}),
			activeTab === "standings" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
				children: pointsTable.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-8 text-center text-sm text-slate-500",
					children: isHi ? "टीमों और पुष्टि किए गए मैच परिणामों के दर्ज होने के बाद अंक तालिका स्वतः अपडेट हो जाएगी।" : "Points table standings will populate automatically once teams and confirmed match results are recorded."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "bg-slate-900 text-white uppercase tracking-wider",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: "#"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3",
									children: isHi ? "टीम" : "Team"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3",
									children: isHi ? "ग्रुप" : "Grp"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "P"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "W"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "L"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "D/T"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: "NR"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-3 text-right",
									children: isHi ? "अंक" : "Pts"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-3 text-right",
									children: isCricket ? "NRR" : "Diff"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100 font-mono tabular-nums",
							children: pointsTable.map((row, idx) => {
								const isSpotlighted = Boolean(scheduleTeamFilter) && row.teamName.trim().toLowerCase() === scheduleTeamFilter.trim().toLowerCase();
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: isSpotlighted ? "bg-orange-50/80 hover:bg-orange-50" : "hover:bg-slate-50",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 py-3 text-slate-500 font-bold",
											children: idx + 1
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 py-3 font-sans",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/teams/${row.teamId}`,
												className: "inline-flex items-center gap-2.5 font-semibold text-slate-900 hover:text-[#EA580C]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
														name: row.teamName,
														logoUrl: row.logoUrl,
														size: "sm"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: row.teamName }),
													isSpotlighted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-[11px] font-bold text-[#EA580C]",
														children: ["· ", isHi ? "ट्रैक्ड" : "Tracked"]
													})
												]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3 text-slate-500",
											children: row.groupName || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3 text-right",
											children: row.played
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3 text-right text-emerald-700 font-semibold",
											children: row.won
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3 text-right text-red-600",
											children: row.lost
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3 text-right",
											children: row.drawn + row.tied
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3 text-right",
											children: row.noResult
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3 text-right font-bold text-slate-900",
											children: row.points
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 py-3 text-right",
											children: isCricket ? row.netRunRate !== null ? row.netRunRate.toFixed(3) : "0.000" : row.scoreDiff >= 0 ? `+${row.scoreDiff}` : row.scoreDiff
										})
									]
								}, row.teamId);
							})
						})]
					})
				})
			}),
			activeTab === "teams" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-6",
				children: [teams.length === 0 && publicRegistrations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-6 h-6" }),
					title: isHi ? "अभी कोई टीम नहीं जुड़ी है" : "No teams assigned yet",
					description: isHi ? "इस टूर्नामेंट के लिए जोड़ी गई या स्वीकृत टीमें यहां दिखाई देंगी।" : "Participating teams added or approved for this tournament will appear here."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
					children: [teams.map((team) => {
						const count = team.playerCount ?? 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/teams/${team.id}`,
							className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-orange-300 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: team.name,
								logoUrl: team.logoUrl
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: team.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 truncate",
										children: [team.city, team.captainName ? `${isHi ? "कप्तान:" : "Capt:"} ${team.captainName}` : ""].filter(Boolean).join(" · ") || team.sportType
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] font-semibold text-[#EA580C] mt-1 inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `${count} खिलाड़ी · स्क्वाड देखें` : `${count} Player${count === 1 ? "" : "s"} · View Squad` })]
									})
								]
							})]
						}, team.id);
					}), publicRegistrations.filter((reg) => {
						const regTeamId = typeof reg.teamId === "object" && reg.teamId ? getEntityId(reg.teamId) : String(reg.teamId || "");
						return !teams.some((t) => regTeamId && getEntityId(t) === regTeamId || t.name.trim().toLowerCase() === (reg.teamName || "").trim().toLowerCase());
					}).map((reg) => reg.teamId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: `/teams/${reg.teamId}`,
						className: "bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-orange-300 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
							name: reg.teamName,
							logoUrl: reg.teamLogoUrl
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900 truncate",
									children: reg.teamName
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 truncate",
									children: [reg.city, reg.captainName ? `${isHi ? "कप्तान:" : "Capt:"} ${reg.captainName}` : ""].filter(Boolean).join(" · ")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-semibold text-[#EA580C] mt-1 inline-flex items-center gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										reg.roster?.length || 0,
										" ",
										isHi ? "खिलाड़ी · स्क्वाड देखें" : "Players · View Squad"
									] })]
								})
							]
						})]
					}, reg.id) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-white border border-slate-200 rounded-xl p-4 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
								name: reg.teamName,
								logoUrl: reg.teamLogoUrl
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900 truncate",
									children: reg.teamName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 truncate",
									children: [reg.city, reg.captainName ? `${isHi ? "कप्तान:" : "Capt:"} ${reg.captainName}` : ""].filter(Boolean).join(" · ")
								})]
							})]
						}), Array.isArray(reg.roster) && reg.roster.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-2 border-t border-slate-100 flex flex-wrap gap-1.5",
							children: reg.roster.map((rp, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium",
								children: [rp.avatarUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: rp.avatarUrl,
									alt: rp.name,
									name: rp.name,
									variant: "player",
									maxWidth: 64,
									className: "w-4 h-4 rounded-full shrink-0"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [rp.name, rp.jerseyNumber !== null && rp.jerseyNumber !== void 0 ? ` #${rp.jerseyNumber}` : ""] })]
							}, `${rp.name}-${idx}`))
						})]
					}, reg.id))]
				}), isTournamentPublisher && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-6 mt-6 border-t border-slate-200 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "text-base font-bold text-slate-900 inline-flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "आयोजक रोस्टर प्रबंधन और लॉक" : "Organizer Roster Controls & Locks" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: isHi ? "पंजीकृत टीमों के रोस्टर लॉक/अनलॉक करें या लॉक के बाद खिलाड़ी बदलें (पूर्ण ऑडिट लॉग सहित)।" : "Lock or unlock team rosters across the tournament, or replace a player with a documented audit trail."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setLockModalTarget({
										scope: "TOURNAMENT",
										nextLocked: !tournamentRosterLocked
									});
									setLockReason("");
								},
								className: `min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border ${tournamentRosterLocked ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100" : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"}`,
								children: tournamentRosterLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सभी रोस्टर अनलॉक करें" : "Unlock All Rosters" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सभी रोस्टर लॉक करें" : "Lock All Rosters" })] })
							})]
						}),
						orgRegsError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: "error",
							message: orgRegsError,
							onDismiss: () => setOrgRegsError(null)
						}),
						orgRegsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 py-4 text-xs text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "टीम पंजीकरण लोड हो रहे हैं..." : "Loading registered teams..." })]
						}) : orgRegs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 italic",
							children: isHi ? "अभी तक कोई टीम पंजीकृत नहीं हुई है।" : "No active team registrations yet."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: orgRegs.map((reg) => {
								const isExpanded = expandedOrgRegId === reg.id;
								const regLocked = Boolean(reg.rosterLocked || tournamentRosterLocked);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2.5 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
												name: reg.teamName,
												logoUrl: reg.teamLogoUrl,
												size: "sm"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-1.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-sm font-bold text-slate-900 truncate",
															children: reg.teamName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-700",
															children: reg.status.replace(/_/g, " ")
														}),
														regLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }), isHi ? "लॉक" : "Locked"]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-[11px] text-slate-500",
													children: [
														reg.captainName,
														reg.captainPhone ? ` · ${reg.captainPhone}` : "",
														" ·",
														" ",
														(reg.roster || []).length,
														" ",
														isHi ? "खिलाड़ी" : "players"
													]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setExpandedOrgRegId(isExpanded ? null : reg.id),
												className: "min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isExpanded ? isHi ? "रोस्टर छिपाएं" : "Hide Roster" : isHi ? "रोस्टर और बदलाव" : "Manage Roster" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setLockModalTarget({
														scope: "REGISTRATION",
														regId: reg.id,
														teamName: reg.teamName,
														nextLocked: !reg.rosterLocked
													});
													setLockReason("");
												},
												className: `min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border ${reg.rosterLocked ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100" : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"}`,
												children: reg.rosterLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अनलॉक" : "Unlock" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लॉक करें" : "Lock" })] })
											})]
										})]
									}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2.5 pt-2 border-t border-slate-200",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white",
											children: (reg.roster || []).map((pl, pIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2 min-w-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold text-slate-900",
															children: pl.name
														}),
														pl.jerseyNumber != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono text-slate-500",
															children: ["#", pl.jerseyNumber]
														}),
														pl.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-bold",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3 h-3" }), pl.uniquePlayerId]
														}),
														pl.role && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-slate-500",
															children: ["· ", pl.role]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														setReplaceModalTarget({
															reg,
															outgoingIndex: pIdx
														});
														setReplaceIncoming({
															...emptyPlayer(),
															role: pl.role || "",
															jerseyNumber: pl.jerseyNumber ?? null
														});
														setReplaceReason("");
														setReplacePlayerIdQuery("");
														setReplaceError(null);
													},
													className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-800 hover:bg-slate-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "खिलाड़ी बदलें" : "Replace Player" })]
												})]
											}, `${pl.name}-${pIdx}`))
										}), reg.rosterLockHistory && reg.rosterLockHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
												children: isHi ? "लॉक / बदलाव इतिहास" : "Roster Audit Trail"
											}), reg.rosterLockHistory.slice().reverse().slice(0, 5).map((entry, hIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "px-2.5 py-1.5 rounded bg-white border border-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: entry.action.replace(/_/g, " ") }),
													entry.replacedOutName && entry.replacedInName ? ` (${entry.replacedOutName} → ${entry.replacedInName})` : "",
													" · ",
													entry.reason,
													" — ",
													entry.actorName
												] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-400",
													children: new Date(entry.timestamp).toLocaleDateString()
												})]
											}, hIdx))]
										})]
									})]
								}, reg.id);
							})
						}),
						tournamentLockHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
								children: isHi ? "टूर्नामेंट-स्तरीय लॉक इतिहास" : "Tournament-Wide Lock Audit"
							}), tournamentLockHistory.slice().reverse().slice(0, 4).map((entry, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-[11px] text-slate-700 flex justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: entry.action.replace(/_/g, " ") }),
									" · ",
									entry.reason,
									" — ",
									entry.actorName
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400",
									children: new Date(entry.timestamp).toLocaleDateString()
								})]
							}, idx))]
						})
					]
				})]
			}),
			activeTab === "leaderboards" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-5",
				children: leaderboards.insufficientData || leaderboards.entries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 text-center py-6",
					children: leaderboards.message || (isHi ? "अभी तक कोई सत्यापित टूर्नामेंट खिलाड़ी आंकड़े दर्ज नहीं किए गए हैं।" : "No verified tournament player statistics have been recorded yet.")
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "bg-slate-50 border-b border-slate-200 text-slate-600 uppercase",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5",
									children: isHi ? "खिलाड़ी" : "Player"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5",
									children: isHi ? "टीम" : "Team"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "मैच" : "Matches"
								}),
								isCricket ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "रन" : "Runs"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "विकेट" : "Wkts"
								})] }) : tournament.sportType === "Kabaddi" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "रेड अंक" : "Raid Pts"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "टैकल अंक" : "Tackle Pts"
								})] }) : tournament.sportType === "Football" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "गोल" : "Goals"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "असिस्ट" : "Assists"
								})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "अटैक" : "Attacks"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: isHi ? "ब्लॉक" : "Blocks"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2.5 text-right",
									children: "MVP"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: leaderboards.entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "hover:bg-slate-50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 font-semibold",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: `/players/${entry.playerId}`,
											className: "text-slate-900 hover:text-[#EA580C]",
											children: entry.playerName
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-slate-600",
										children: entry.teamName || "—"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono",
										children: entry.matches
									}),
									isCricket ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono font-bold",
										children: entry.runs ?? 0
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono",
										children: entry.wickets ?? 0
									})] }) : tournament.sportType === "Kabaddi" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono font-bold",
										children: entry.raidPoints ?? 0
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono",
										children: entry.tacklePoints ?? 0
									})] }) : tournament.sportType === "Football" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono font-bold",
										children: entry.goals ?? 0
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono",
										children: entry.assists ?? 0
									})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono font-bold",
										children: entry.attackPoints ?? 0
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono",
										children: entry.blockPoints ?? 0
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-2.5 text-right font-mono text-amber-700 font-bold",
										children: entry.mvpAwards ?? 0
									})
								]
							}, entry.playerId))
						})]
					})
				})
			}),
			activeTab === "register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "team-registration-section",
				ref: registrationSectionRef,
				className: "scroll-mt-20 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-bold text-slate-900",
							children: isHi ? "कप्तान टीम पंजीकरण" : "Captain Team Registration"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mt-0.5",
							children: isHi ? "आयोजक समीक्षा के लिए अपनी टीम रोस्टर और सत्यापन दस्तावेज़ जमा करें। दस्तावेज़ और भुगतान रसीदें केवल टूर्नामेंट आयोजकों को ही दिखाई देती हैं।" : "Submit your team roster & verification document for organizer review. Documents and payment receipts stay strictly private to tournament organizers."
						})] }), myRegistration && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `px-2.5 py-1 rounded-lg text-xs font-bold ${myRegistration.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" : myRegistration.status === "PENDING_REAPPROVAL" ? "bg-amber-100 text-amber-900" : myRegistration.status === "REJECTED" ? "bg-red-100 text-red-800" : myRegistration.status === "WITHDRAWN" ? "bg-slate-200 text-slate-700" : "bg-blue-100 text-blue-800"}`,
							children: [
								isHi ? "स्थिति:" : "Status:",
								" ",
								myRegistration.status.replace("_", " ")
							]
						})]
					}),
					!regOpen && !myRegistration ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-bold text-amber-950",
							children: isHi ? "टीम पंजीकरण बंद है" : "Team Registration Closed"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-amber-800",
							children: tournament.status !== "UPCOMING" ? isHi ? "टूर्नामेंट शुरू होने के बाद टीम पंजीकरण स्वतः बंद हो जाता है।" : "Team registration is automatically disabled once the tournament has started." : isHi ? "टूर्नामेंट आयोजक द्वारा टीम पंजीकरण वर्तमान में बंद किया गया है।" : "Team registration is currently closed by the tournament organizer."
						})]
					}) : !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-slate-900",
							children: isHi ? "अपना स्क्वाड पंजीकृत करने के लिए साइन इन करें या खाता बनाएं।" : "Sign in or create an account to register your squad."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap justify-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/login",
								className: "min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold",
								children: isHi ? "साइन इन करें" : "Sign In"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/register",
								className: "min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold",
								children: isHi ? "खाता बनाएं" : "Create Account"
							})]
						})]
					}) : !myRegistration && !playerSummaryQuery.isPending && !playerIdComplete ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 rounded-xl bg-orange-50 border border-orange-200 text-center space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-8 h-8 text-[#EA580C] mx-auto" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-slate-900",
									children: isHi ? "टूर्नामेंट में भाग लेने के लिए Player ID आवश्यक है" : "Verified Player ID Required to Join Tournament"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600 max-w-md mx-auto",
									children: isHi ? "किसी भी टूर्नामेंट में टीम पंजीकृत करने या शामिल होने से पहले अपनी Player ID पूरी करें।" : "Complete your Verified Player ID first. You cannot join or register a team in any tournament until your Player ID is complete."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap justify-center gap-2.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: buildPlayerRegistrationRedirectPath(`/tournaments/${id}?tab=register`, "tournament-join"),
									className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "Player ID पूरी करें" : "Complete Player ID & Continue" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4" })]
								})
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						regMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: regMessage.type,
							message: regMessage.text,
							onDismiss: () => setRegMessage(null)
						}),
						myRegistration && Boolean(myRegistration.rosterLocked || tournament.rosterLocked) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 rounded-xl bg-slate-900 text-white border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5 text-amber-400 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-bold",
									children: isHi ? "टीम रोस्टर लॉक है" : "Team Roster Locked by Organizer"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-slate-300",
									children: isHi ? "रोस्टर संपादन बंद है। किसी भी खिलाड़ी को बदलने या अनलॉक करने के लिए केवल टूर्नामेंट आयोजक या एडमिन से संपर्क करें।" : "Roster edits are disabled. Only the tournament organizer or admin can unlock this roster or authorize a player replacement."
								})] })]
							})
						}),
						myRegistration && isPostApprovalLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [myRegistration.status === "APPROVED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-5 h-5 text-emerald-700 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold",
											children: isHi ? "टीम स्वीकृत एवं नामांकित!" : "Team Approved & Enrolled!"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5",
											children: isHi ? `“${myRegistration.teamName}” आधिकारिक रूप से ${myRegistration.roster?.length || 0} खिलाड़ियों के साथ पंजीकृत है।` : `“${myRegistration.teamName}” is officially registered with ${myRegistration.roster?.length || 0} players.`
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-[11px] font-semibold text-emerald-800",
											children: isHi ? `स्वीकृति के बाद शेष संपादन: ${maxEditsAfterApproval} में से ${remainingEdits}` : `Post-approval edits remaining: ${remainingEdits} of ${maxEditsAfterApproval}`
										})
									] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: remainingEdits <= 0 || Boolean(myRegistration.rosterLocked || tournament.rosterLocked),
									onClick: () => {
										if (!isEditingApproved) hydrateFormFromRegistration(myRegistration);
										setIsEditingApproved((v) => !v);
									},
									className: "min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: myRegistration.rosterLocked || tournament.rosterLocked ? isHi ? "रोस्टर लॉक है" : "Roster Locked" : remainingEdits <= 0 ? isHi ? "संपादन सीमा पूरी (2/2)" : "Edit Limit Reached (2/2)" : isEditingApproved ? isHi ? "संपादन रद्द करें" : "Cancel Editing" : isHi ? "टीम विवरण संपादित करें" : "Edit Team Details" })]
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-5 h-5 text-amber-700 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold",
											children: isHi ? "पुनः स्वीकृति लंबित" : "Pending Reapproval"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5",
											children: isHi ? "आपकी टीम का विवरण अपडेट कर दिया गया है और एडमिन/आयोजक की स्वीकृति की प्रतीक्षा में है।" : "Your team details have been updated and are awaiting Admin/Organizer approval."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-[11px] font-medium text-amber-800",
											children: isHi ? `पुनः स्वीकृति मिलने तक सक्रिय भागीदारी रुकी हुई है। स्वीकृति के बाद शेष संपादन: ${maxEditsAfterApproval} में से ${remainingEdits}।` : `Active approved tournament participation is paused until reapproved. Remaining edits after approval: ${remainingEdits} of ${maxEditsAfterApproval}.`
										})
									] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: remainingEdits <= 0 || Boolean(myRegistration.rosterLocked || tournament.rosterLocked),
									onClick: () => {
										if (!isEditingApproved) hydrateFormFromRegistration(myRegistration);
										setIsEditingApproved((v) => !v);
									},
									className: "min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: myRegistration.rosterLocked || tournament.rosterLocked ? isHi ? "रोस्टर लॉक है" : "Roster Locked" : remainingEdits <= 0 ? isHi ? "संपादन सीमा पूरी (2/2)" : "Edit Limit Reached (2/2)" : isEditingApproved ? isHi ? "संपादन रद्द करें" : "Cancel Editing" : isHi ? "फिर से संपादित करें" : "Edit Again" })]
								})]
							}), myRegistration.editHistory && myRegistration.editHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-bold text-slate-800 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "w-3.5 h-3.5 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `स्वीकृति के बाद संपादन इतिहास (${editsUsed}/${maxEditsAfterApproval})` : `Post-Approval Edit History (${editsUsed}/${maxEditsAfterApproval})` })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1.5",
									children: myRegistration.editHistory.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-slate-800",
													children: isHi ? `संपादन #${item.editNumber}:` : `Edit #${item.editNumber}:`
												}),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-600",
													children: isHi ? "एडमिन सत्यापन के लिए जमा किया गया" : "Submitted for admin verification"
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: new Date(item.editedAt).toLocaleString()
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-1.5 py-0.5 rounded font-semibold ${item.reviewStatus === "APPROVED" ? "bg-emerald-100 text-emerald-800" : item.reviewStatus === "REJECTED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`,
												children: (item.reviewStatus || "PENDING_REAPPROVAL").replace("_", " ")
											})]
										})]
									}, `${item.editNumber}-${item.editedAt}`))
								})]
							})]
						}),
						myRegistration?.status === "REJECTED" && myRegistration.reviewNotes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-5 h-5 text-red-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-bold",
								children: isHi ? "आयोजक समीक्षा नोट्स:" : "Organizer Review Notes:"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5",
								children: myRegistration.reviewNotes
							})] })]
						}),
						myRegistration && (activePaymentAmount > 0 || (myRegistration.feeAmount || 0) > 0 || myRegistration.paymentType && myRegistration.paymentType !== "NONE") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
													className: "text-sm font-bold text-slate-900",
													children: [
														myRegistration.paymentType === "SECURITY_DEPOSIT" || activePaymentMode === "SECURITY_DEPOSIT" ? isHi ? "वापसी योग्य सुरक्षा जमा" : "Refundable Security Deposit" : isHi ? "टूर्नामेंट प्रवेश शुल्क" : "Tournament Entry Fee",
														" ",
														"· ₹",
														myRegistration.feeAmount || activePaymentAmount
													]
												})]
											}),
											tournament.refundPolicy && (myRegistration.paymentType === "SECURITY_DEPOSIT" || activePaymentMode === "SECURITY_DEPOSIT") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-600",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-slate-800",
														children: isHi ? "रिफंड नीति:" : "Refund Policy:"
													}),
													" ",
													tournament.refundPolicy
												]
											}),
											tournament.paymentInstructions && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-slate-800",
														children: isHi ? "भुगतान निर्देश:" : "Payment Instructions:"
													}),
													" ",
													tournament.paymentInstructions
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2.5 py-1 rounded-lg text-[11px] font-bold ${paymentBadge.cls}`,
											children: paymentBadge.label
										}), refundBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `px-2.5 py-1 rounded-lg text-[11px] font-bold ${refundBadge.cls}`,
											children: refundBadge.label
										})]
									})]
								}),
								myRegistration.paymentStatus === "PAYMENT_REJECTED" && myRegistration.paymentRejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-4 h-4 text-red-600 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold",
											children: isHi ? "भुगतान सत्यापन अस्वीकृत" : "Payment Verification Rejected"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5",
											children: myRegistration.paymentRejectionReason
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-[11px] text-red-700",
											children: isHi ? "कृपया पुनः जमा करने के लिए नीचे स्पष्ट स्क्रीनशॉट या PDF रसीद अपलोड करें।" : "Please upload a clear screenshot or PDF receipt below to re-submit."
										})
									] })]
								}),
								myRegistration.paymentStatus === "PAYMENT_APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 font-semibold",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4 text-emerald-700" }),
											isHi ? `${myRegistration.paymentVerifiedByName || "आयोजक"} द्वारा सत्यापित` : `Verified by ${myRegistration.paymentVerifiedByName || "Organizer"}`,
											myRegistration.paymentVerifiedAt ? ` (${new Date(myRegistration.paymentVerifiedAt).toLocaleDateString()})` : ""
										]
									}), myRegistration.paymentProofFileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setPaymentViewerOpen(true),
										className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-emerald-300 text-emerald-900 text-xs font-semibold hover:bg-emerald-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्वीकृत रसीद देखें" : "View Approved Receipt" })]
									})]
								}),
								myRegistration.paymentStatus !== "PAYMENT_APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3 bg-white border border-slate-200 rounded-xl p-3.5",
									children: [
										paymentMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
											type: paymentMessage.type,
											message: paymentMessage.text,
											onDismiss: () => setPaymentMessage(null)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentUploadField, {
											label: isHi ? "भुगतान स्क्रीनशॉट / लेन-देन रसीद अपलोड करें *" : "Upload Payment Screenshot / Transaction Receipt *",
											helperText: isHi ? "JPG, PNG, WebP, या PDF (अधिकतम 10 MB)" : "JPG, PNG, WebP, or PDF (Max 10 MB)",
											purpose: "PAYMENT_PROOF",
											accept: ".jpg,.jpeg,.png,.webp,.pdf",
											allowedMimeTypesForPicker: [
												"image/jpeg",
												"image/png",
												"image/webp",
												"application/pdf",
												"application/vnd.google-apps.document"
											],
											value: stagedPaymentDoc,
											tournamentId: tournament.id,
											registrationId: myRegistration.id,
											onUploaded: (uploaded) => {
												setStagedPaymentDoc(uploaded);
												setPaymentMessage(null);
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-[11px] font-semibold text-slate-600 mb-1",
													children: isHi ? "UPI / लेन-देन संदर्भ नोट (वैकल्पिक)" : "UPI / Transaction Reference Note (Optional)"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: paymentRefNote,
													onChange: (e) => setPaymentRefNote(e.target.value),
													placeholder: isHi ? "जैसे UTR 412399881122" : "e.g. UTR 412399881122",
													className: "w-full min-h-[36px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: paymentBusy || !stagedPaymentDoc?.fileId,
												onClick: handleSubmitPaymentProof,
												className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold hover:bg-orange-700 disabled:opacity-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: paymentBusy ? isHi ? "जमा हो रहा है..." : "Submitting..." : isHi ? "भुगतान प्रमाण जमा करें" : "Submit Payment Proof" })]
											})]
										}),
										myRegistration.paymentProofFileId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex justify-end",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setPaymentViewerOpen(true),
												className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "वर्तमान में जमा रसीद देखें" : "Inspect Currently Submitted Proof" })]
											})
										})
									]
								}),
								myRegistration.paymentHistory && myRegistration.paymentHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-bold text-slate-600 uppercase tracking-wider",
										children: "Payment Audit Log"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-1",
										children: myRegistration.paymentHistory.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													className: "text-slate-800",
													children: item.status.replace("_", " ")
												}),
												item.notes ? ` — ${item.notes}` : "",
												" (",
												item.actorName,
												")"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400",
												children: new Date(item.timestamp).toLocaleString()
											})]
										}, `${item.timestamp}-${idx}`))
									})]
								}),
								myRegistration.paymentProofFileId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentProofViewerModal, {
									open: paymentViewerOpen,
									onClose: () => setPaymentViewerOpen(false),
									title: `Payment Proof · ${myRegistration.teamName}`,
									fileUrlPath: `/v1/payments/${myRegistration.id}/proof`,
									fileName: myRegistration.paymentProofMeta?.fileName || "payment-proof",
									mimeTypeHint: myRegistration.paymentProofMeta?.mimeType || "",
									portal: "customer"
								})
							]
						}),
						showRegistrationForm && (regOpen || Boolean(myRegistration)) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							id: "team-registration-form",
							ref: registrationFormRef,
							onSubmit: handleSubmitRegistration,
							className: "scroll-mt-20 space-y-5",
							children: [
								hasRestoredRegDraft && !myRegistration && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: isHi ? "आपकी सहेजी गई टीम पंजीकरण ड्राफ़्ट स्वतः पुनर्स्थापित की गई।" : "Saved team registration draft restored automatically."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: dismissRegDraftNotice,
											className: "px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100",
											children: isHi ? "रखें" : "Keep"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												clearRegDraft();
												hydrateFormFromRegistration(null);
											},
											className: "px-2.5 py-1 rounded bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100",
											children: isHi ? "हटाएं" : "Discard Draft"
										})]
									})]
								}),
								!myRegistration && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold text-slate-800",
											children: isHi ? "पंजीकरण तरीका चुनें (प्राथमिकता क्रम)" : "Registration Mode"
										}), registrationMode === "MY_TEAM" && selectedTeamId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-semibold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मेरी टीम लिंक की गई" : "Linked to My Team" })]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setRegistrationMode("MY_TEAM");
													handleOpenImportRoster();
												},
												className: `min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border text-left transition-colors ${registrationMode === "MY_TEAM" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-bold",
													children: isHi ? "1. मेरी टीम चुनें" : "1. Select My Team"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `text-[10px] ${registrationMode === "MY_TEAM" ? "text-orange-100" : "text-slate-500"}`,
													children: isHi ? "मौजूदा टीम और खिलाड़ी लोड करें" : "Prefill saved squad & Player IDs"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setRegistrationMode("CREATE_NEW_TEAM");
													setSelectedTeamId("");
												},
												className: `min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border text-left transition-colors ${registrationMode === "CREATE_NEW_TEAM" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-bold",
													children: isHi ? "2. नई टीम बनाएं" : "2. Create New Team"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `text-[10px] ${registrationMode === "CREATE_NEW_TEAM" ? "text-orange-100" : "text-slate-500"}`,
													children: isHi ? "मेरी टीमों में स्थायी रूप से सहेजें" : "Saves permanently in My Teams"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setRegistrationMode("MANUAL");
													setSelectedTeamId("");
												},
												className: `min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border text-left transition-colors ${registrationMode === "MANUAL" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-bold",
													children: isHi ? "3. मैन्युअल प्रविष्टि" : "3. Manual Entry"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `text-[10px] ${registrationMode === "MANUAL" ? "text-orange-100" : "text-slate-500"}`,
													children: isHi ? "केवल इस टूर्नामेंट के लिए स्क्वाड" : "Tournament-only roster fallback"
												})]
											})
										]
									})]
								}),
								!isPostApprovalLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-indigo-950",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold",
											children: isHi ? "पिछली टीम रोस्टर आयात करें" : "Fast-Fill Team & Players"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-indigo-800",
											children: isHi ? "मेरी टीमों या पिछले टूर्नामेंट से खिलाड़ी व विवरण एक क्लिक में भरें।" : "Reuse your saved squad, player photos, and captain details in one tap."
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleOpenImportRoster,
										className: "min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मेरी टीम / पिछला पंजीकरण आयात करें" : "Import from My Teams / Past Registration" })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: isHi ? "टीम का नाम *" : "Team Name *"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											required: true,
											value: teamName,
											onChange: (e) => setTeamName(e.target.value),
											placeholder: isHi ? "जैसे रामपुर चैलेंजर्स" : "e.g. Rampur Challengers",
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: isHi ? "संक्षिप्त कोड (3-6 अक्षर)" : "Short Code (3-6 chars)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 6,
											value: teamShortName,
											onChange: (e) => setTeamShortName(e.target.value.toUpperCase()),
											placeholder: "RMP",
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm font-mono uppercase border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: isHi ? "गांव / शहर" : "Village / City"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: city,
											onChange: (e) => setCity(e.target.value),
											placeholder: isHi ? "जैसे मेरठ" : "e.g. Meerut",
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: isHi ? "कप्तान का नाम *" : "Captain Name *"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											required: true,
											value: captainName,
											onChange: (e) => setCaptainName(e.target.value),
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: isHi ? "कप्तान फ़ोन नंबर" : "Captain Phone"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "tel",
											value: captainPhone,
											onChange: (e) => setCaptainPhone(e.target.value),
											placeholder: "+91 98...",
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: isHi ? "टीम लोगो URL (वैकल्पिक)" : "Team Logo URL (Optional)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "url",
											value: teamLogoUrl,
											onChange: (e) => setTeamLogoUrl(e.target.value),
											placeholder: "https://...",
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold text-slate-800",
											children: isHi ? "निजी आयोजक सत्यापन (सार्वजनिक API से छिपा हुआ)" : "Private Organizer Verification (Hidden from public APIs)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentUploadField, {
											label: isHi ? "टीम सत्यापन / पहचान प्रमाण दस्तावेज़" : "Team Verification / ID Proof Document",
											helperText: isHi ? "PDF, JPG, PNG, WebP, DOC, DOCX (अधिकतम 10 MB)" : "PDF, JPG, PNG, WebP, DOC, DOCX (Max 10 MB)",
											purpose: "VERIFICATION_DOC",
											accept: ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx",
											allowedMimeTypesForPicker: [
												"application/pdf",
												"image/jpeg",
												"image/png",
												"image/webp",
												"application/msword",
												"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
												"application/vnd.google-apps.document"
											],
											value: verificationDocMeta,
											tournamentId: tournament.id,
											registrationId: myRegistration?.id,
											onUploaded: (meta) => {
												setVerificationDocMeta(meta);
												setVerificationDocId(meta.id || meta.fileId);
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-600 mb-1",
												children: isHi ? "बाहरी सत्यापन लिंक (वैकल्पिक URL)" : "External Verification Link (Optional URL)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "url",
												value: verificationDocUrl,
												onChange: (e) => setVerificationDocUrl(e.target.value),
												placeholder: "https://...",
												className: "w-full min-h-[36px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-600 mb-1",
												children: isHi ? "आयोजक नोट्स / पात्रता जानकारी" : "Organizer Notes / Eligibility Info"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: verificationNotes,
												onChange: (e) => setVerificationNotes(e.target.value),
												placeholder: isHi ? "पात्रता विवरण या टीम नोट्स" : "Eligibility details or team notes",
												className: "w-full min-h-[36px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
											})] })]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
													className: "text-sm font-bold text-slate-900",
													children: [
														isHi ? "खिलाड़ी रोस्टर" : "Player Roster",
														" (",
														roster.length,
														" /",
														" ",
														squadLimits.maxSquadSize,
														" ",
														isHi ? "अधिकतम" : "max",
														")"
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold",
													children: isHi ? `${squadLimits.playingOnField} खेलते हुए · अधिकतम ${squadLimits.maxSquadSize} स्क्वाड` : `${squadLimits.playingOnField} playing · max ${squadLimits.maxSquadSize} squad`
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] text-slate-500",
												children: isHi ? "ऊपर खिलाड़ी जोड़ें; जोड़े गए खिलाड़ी नीचे दिखेंगे" : "Add players at the top; added players appear below"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-4 h-4 text-emerald-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सत्यापित Player ID द्वारा खिलाड़ी जोड़ें (प्राथमिकता)" : "Add Verified Player by Player ID" })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] text-emerald-800",
														children: isHi ? "उदा. MLP100458" : "e.g. MLP100458 — prevents duplicate entry across teams"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-col sm:flex-row gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														value: playerIdQuery,
														onChange: (e) => {
															setPlayerIdQuery(e.target.value.toUpperCase());
															setPlayerIdLookupError(null);
														},
														placeholder: isHi ? "Player ID दर्ज करें (जैसे MLP100458)" : "Enter Player ID (e.g. MLP100458)",
														className: "flex-1 min-h-[36px] px-3 text-xs font-mono uppercase bg-white border border-emerald-300 rounded-lg"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: playerIdLookupBusy || roster.length >= squadLimits.maxSquadSize,
														onClick: handleLookupAndAddPlayer,
														className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-50 shrink-0",
														children: [playerIdLookupBusy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "खोजें और जोड़ें" : "Lookup & Add Player" })]
													})]
												}),
												playerIdLookupError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-red-700",
													children: playerIdLookupError
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 space-y-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-bold text-slate-800",
														children: isHi ? "नया खिलाड़ी जोड़ें (मैन्युअल फ़ॉलबैक)" : "Add New Player (Manual Entry)"
													}), roster.length >= squadLimits.maxSquadSize && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded",
														children: isHi ? `स्क्वाड सीमा पूरी (${squadLimits.maxSquadSize})` : `Squad limit reached (${squadLimits.maxSquadSize})`
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "sm:col-span-4",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] font-semibold text-slate-600 mb-1",
																children: isHi ? "खिलाड़ी का नाम *" : "Player Name *"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: newPlayer.name,
																onChange: (e) => updateNewPlayer({ name: e.target.value }),
																placeholder: isHi ? "पूरा नाम" : "Full name",
																className: "w-full min-h-[36px] px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "sm:col-span-3",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] font-semibold text-slate-600 mb-1",
																children: isHi ? "भूमिका / स्थिति" : "Role / Position"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: newPlayer.role,
																onChange: (e) => updateNewPlayer({ role: e.target.value }),
																placeholder: isHi ? "बल्लेबाज़ / रेडर" : "Batsman / Raider",
																className: "w-full min-h-[36px] px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "sm:col-span-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] font-semibold text-slate-600 mb-1",
																children: isHi ? "जर्सी #" : "Jersey #"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "number",
																min: 0,
																max: 999,
																value: newPlayer.jerseyNumber ?? "",
																onChange: (e) => updateNewPlayer({ jerseyNumber: e.target.value !== "" ? Number(e.target.value) : null }),
																placeholder: isHi ? "जैसे 7" : "e.g., 7",
																className: "w-full min-h-[36px] px-2.5 text-xs bg-white border border-slate-300 rounded-lg font-mono"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "sm:col-span-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] font-semibold text-slate-600 mb-1",
																children: isHi ? "जन्म तिथि" : "Date of Birth"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "date",
																value: newPlayer.dateOfBirth,
																onChange: (e) => updateNewPlayer({ dateOfBirth: e.target.value }),
																className: "w-full min-h-[36px] px-2 text-xs bg-white border border-slate-300 rounded-lg"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "sm:col-span-1 flex sm:justify-end",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: roster.length >= squadLimits.maxSquadSize,
																onClick: handleAddNewPlayerToRoster,
																className: "w-full sm:w-auto min-h-[36px] inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "जोड़ें" : "Add" })]
															})
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "pt-1",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPhotoUploadField, {
														compact: true,
														portal: "customer",
														playerName: newPlayer.name,
														avatarUrl: newPlayer.avatarUrl || "",
														avatarPublicId: newPlayer.avatarPublicId || "",
														onChange: (next) => updateNewPlayer(next)
													})
												}),
												newPlayer.isMinor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] font-bold text-amber-900",
														children: isHi ? "18 वर्ष से कम नाबालिग — अभिभावक की सहमति आवश्यक" : "Under-18 Minor Detected — Guardian Consent Required"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: newPlayer.guardianName || "",
																onChange: (e) => updateNewPlayer({ guardianName: e.target.value }),
																placeholder: isHi ? "अभिभावक का पूरा नाम *" : "Guardian full name *",
																className: "min-h-[36px] px-2.5 text-xs bg-white border border-amber-300 rounded-lg"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "tel",
																value: newPlayer.guardianPhone || "",
																onChange: (e) => updateNewPlayer({ guardianPhone: e.target.value }),
																placeholder: isHi ? "अभिभावक फ़ोन नंबर *" : "Guardian phone *",
																className: "min-h-[36px] px-2.5 text-xs bg-white border border-amber-300 rounded-lg"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "inline-flex items-center gap-2 text-xs font-medium text-amber-950 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "checkbox",
																	checked: Boolean(newPlayer.guardianConsent),
																	onChange: (e) => updateNewPlayer({ guardianConsent: e.target.checked }),
																	className: "w-4 h-4 rounded border-amber-400 text-[#EA580C]"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अभिभावक की सहमति पुष्ट" : "Guardian Consent Confirmed" })]
															})
														]
													})]
												}),
												newPlayerError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-medium text-red-600",
													children: newPlayerError
												})
											]
										}),
										roster.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 italic px-1",
											children: isHi ? "अभी तक कोई खिलाड़ी नहीं जोड़ा गया है। स्क्वाड सदस्य जोड़ने के लिए ऊपर दिए गए फॉर्म का उपयोग करें।" : "No players added yet. Use the Add New Player form above to add squad members."
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "space-y-2.5",
											children: roster.map((player, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "p-3 rounded-xl border border-slate-200 bg-white space-y-2.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
																children: isHi ? `खिलाड़ी #${idx + 1}` : `Player #${idx + 1}`
															}), player.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-bold",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3 h-3" }), player.uniquePlayerId]
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => setRoster((prev) => prev.filter((_, i) => i !== idx)),
															className: "min-h-[28px] inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-red-600 hover:bg-red-50",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "हटाएं" : "Remove" })]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "sm:col-span-4",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: "block text-[11px] font-semibold text-slate-600 mb-1",
																	children: isHi ? "खिलाड़ी का नाम *" : "Player Name *"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "text",
																	required: true,
																	value: player.name,
																	onChange: (e) => updateRosterRow(idx, { name: e.target.value }),
																	placeholder: isHi ? "पूरा नाम *" : "Full name *",
																	className: "w-full min-h-[34px] px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "sm:col-span-3",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: "block text-[11px] font-semibold text-slate-600 mb-1",
																	children: isHi ? "भूमिका / स्थिति" : "Role / Position"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "text",
																	value: player.role,
																	onChange: (e) => updateRosterRow(idx, { role: e.target.value }),
																	placeholder: isHi ? "बल्लेबाज़ / रेडर" : "Batsman / Raider",
																	className: "w-full min-h-[34px] px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "sm:col-span-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: "block text-[11px] font-semibold text-slate-600 mb-1",
																	children: isHi ? "जर्सी #" : "Jersey #"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "number",
																	min: 0,
																	max: 999,
																	value: player.jerseyNumber ?? "",
																	onChange: (e) => updateRosterRow(idx, { jerseyNumber: e.target.value !== "" ? Number(e.target.value) : null }),
																	placeholder: isHi ? "जैसे 7" : "e.g., 7",
																	className: "w-full min-h-[34px] px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-mono"
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "sm:col-span-3",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: "block text-[11px] font-semibold text-slate-600 mb-1",
																	children: isHi ? "जन्म तिथि" : "Date of Birth"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "date",
																	value: player.dateOfBirth,
																	onChange: (e) => updateRosterRow(idx, { dateOfBirth: e.target.value }),
																	className: "w-full min-h-[34px] px-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
																})]
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "pt-0.5",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerPhotoUploadField, {
															compact: true,
															portal: "customer",
															playerName: player.name,
															avatarUrl: player.avatarUrl || "",
															avatarPublicId: player.avatarPublicId || "",
															onChange: (next) => updateRosterRow(idx, next)
														})
													}),
													player.isMinor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] font-bold text-amber-900",
															children: isHi ? "18 वर्ष से कम नाबालिग — अभिभावक की सहमति आवश्यक" : "Under-18 Minor Detected — Guardian Consent Required"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "grid grid-cols-1 sm:grid-cols-3 gap-2 items-center",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "text",
																	required: true,
																	value: player.guardianName || "",
																	onChange: (e) => updateRosterRow(idx, { guardianName: e.target.value }),
																	placeholder: isHi ? "अभिभावक का पूरा नाम *" : "Guardian full name *",
																	className: "min-h-[34px] px-2.5 text-xs bg-white border border-amber-300 rounded-lg"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "tel",
																	required: true,
																	value: player.guardianPhone || "",
																	onChange: (e) => updateRosterRow(idx, { guardianPhone: e.target.value }),
																	placeholder: isHi ? "अभिभावक फ़ोन नंबर *" : "Guardian phone *",
																	className: "min-h-[34px] px-2.5 text-xs bg-white border border-amber-300 rounded-lg"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																	className: "inline-flex items-center gap-2 text-xs font-medium text-amber-950 cursor-pointer",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																		type: "checkbox",
																		checked: Boolean(player.guardianConsent),
																		onChange: (e) => updateRosterRow(idx, { guardianConsent: e.target.checked }),
																		className: "w-4 h-4 rounded border-amber-400 text-[#EA580C]"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अभिभावक की सहमति पुष्ट" : "Guardian Consent Confirmed" })]
																})
															]
														})]
													})
												]
											}, `${idx}-${player.name}`))
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2.5 pt-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											disabled: regBusy,
											className: "min-h-[36px] px-4 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 disabled:opacity-60",
											children: regBusy ? isHi ? "जमा हो रहा है..." : "Submitting..." : isPostApprovalLocked ? isHi ? `अपडेट सहेजें (संपादन ${editsUsed + 1}/${maxEditsAfterApproval} उपयोग होगा)` : `Save Updates (Uses Edit ${editsUsed + 1}/${maxEditsAfterApproval})` : myRegistration && (myRegistration.status === "PENDING" || myRegistration.status === "REJECTED") ? isHi ? "पंजीकरण अपडेट कर पुनः जमा करें" : "Update & Resubmit Registration" : isHi ? "टीम पंजीकरण जमा करें" : "Submit Team Registration"
										}),
										isPostApprovalLocked && isEditingApproved && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setIsEditingApproved(false);
												hydrateFormFromRegistration(myRegistration);
											},
											className: "min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50",
											children: isHi ? "संपादन रद्द करें" : "Cancel Edit"
										}),
										myRegistration && myRegistration.status === "PENDING" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: regBusy,
											onClick: handleWithdrawRegistration,
											className: "min-h-[36px] px-3.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100",
											children: isHi ? "आवेदन वापस लें" : "Withdraw Application"
										})
									]
								})
							]
						})
					] }),
					isTournamentPublisher && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-6 mt-6 border-t border-slate-200 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-base font-bold text-slate-900 inline-flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "आयोजक रोस्टर प्रबंधन और लॉक" : "Organizer Roster Controls & Locks" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 mt-0.5",
									children: isHi ? "पंजीकृत टीमों के रोस्टर लॉक/अनलॉक करें या लॉक के बाद खिलाड़ी बदलें (पूर्ण ऑडिट लॉग सहित)।" : "Lock or unlock team rosters across the tournament, or replace a player with a documented audit trail."
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setLockModalTarget({
											scope: "TOURNAMENT",
											nextLocked: !tournamentRosterLocked
										});
										setLockReason("");
									},
									className: `min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border ${tournamentRosterLocked ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100" : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"}`,
									children: tournamentRosterLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सभी रोस्टर अनलॉक करें" : "Unlock All Rosters" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सभी रोस्टर लॉक करें" : "Lock All Rosters" })] })
								})]
							}),
							orgRegsError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
								type: "error",
								message: orgRegsError,
								onDismiss: () => setOrgRegsError(null)
							}),
							orgRegsLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 py-4 text-xs text-slate-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "टीम पंजीकरण लोड हो रहे हैं..." : "Loading registered teams..." })]
							}) : orgRegs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 italic",
								children: isHi ? "अभी तक कोई टीम पंजीकृत नहीं हुई है।" : "No active team registrations yet."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3",
								children: orgRegs.map((reg) => {
									const isExpanded = expandedOrgRegId === reg.id;
									const regLocked = Boolean(reg.rosterLocked || tournamentRosterLocked);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2.5 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: reg.teamName,
													logoUrl: reg.teamLogoUrl,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-sm font-bold text-slate-900 truncate",
																children: reg.teamName
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-700",
																children: reg.status.replace(/_/g, " ")
															}),
															regLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }), isHi ? "लॉक" : "Locked"]
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500",
														children: [
															reg.captainName,
															reg.captainPhone ? ` · ${reg.captainPhone}` : "",
															" ·",
															" ",
															(reg.roster || []).length,
															" ",
															isHi ? "खिलाड़ी" : "players"
														]
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setExpandedOrgRegId(isExpanded ? null : reg.id),
													className: "min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isExpanded ? isHi ? "रोस्टर छिपाएं" : "Hide Roster" : isHi ? "रोस्टर और बदलाव" : "Manage Roster" })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setLockModalTarget({
															scope: "REGISTRATION",
															regId: reg.id,
															teamName: reg.teamName,
															nextLocked: !reg.rosterLocked
														});
														setLockReason("");
													},
													className: `min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border ${reg.rosterLocked ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100" : "bg-white text-slate-800 border-slate-300 hover:bg-slate-100"}`,
													children: reg.rosterLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अनलॉक" : "Unlock" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लॉक करें" : "Lock" })] })
												})]
											})]
										}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2.5 pt-2 border-t border-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white",
												children: (reg.roster || []).map((pl, pIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2 min-w-0",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-slate-900",
																children: pl.name
															}),
															pl.jerseyNumber != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-mono text-slate-500",
																children: ["#", pl.jerseyNumber]
															}),
															pl.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-bold",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-3 h-3" }), pl.uniquePlayerId]
															}),
															pl.role && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-slate-500",
																children: ["· ", pl.role]
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => {
															setReplaceModalTarget({
																reg,
																outgoingIndex: pIdx
															});
															setReplaceIncoming({
																...emptyPlayer(),
																role: pl.role || "",
																jerseyNumber: pl.jerseyNumber ?? null
															});
															setReplaceReason("");
															setReplacePlayerIdQuery("");
															setReplaceError(null);
														},
														className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-800 hover:bg-slate-50",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "खिलाड़ी बदलें" : "Replace Player" })]
													})]
												}, `${pl.name}-${pIdx}`))
											}), reg.rosterLockHistory && reg.rosterLockHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
													children: isHi ? "लॉक / बदलाव इतिहास" : "Roster Audit Trail"
												}), reg.rosterLockHistory.slice().reverse().slice(0, 5).map((entry, hIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "px-2.5 py-1.5 rounded bg-white border border-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: entry.action.replace(/_/g, " ") }),
														entry.replacedOutName && entry.replacedInName ? ` (${entry.replacedOutName} → ${entry.replacedInName})` : "",
														" · ",
														entry.reason,
														" — ",
														entry.actorName
													] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-400",
														children: new Date(entry.timestamp).toLocaleDateString()
													})]
												}, hIdx))]
											})]
										})]
									}, reg.id);
								})
							}),
							tournamentLockHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
									children: isHi ? "टूर्नामेंट-स्तरीय लॉक इतिहास" : "Tournament-Wide Lock Audit"
								}), tournamentLockHistory.slice().reverse().slice(0, 4).map((entry, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-[11px] text-slate-700 flex justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: entry.action.replace(/_/g, " ") }),
										" · ",
										entry.reason,
										" — ",
										entry.actorName
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-400",
										children: new Date(entry.timestamp).toLocaleDateString()
									})]
								}, idx))]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(statusModalOpen && isTournamentPublisher),
				onClose: () => setStatusModalOpen(false),
				title: `${isHi ? "टूर्नामेंट स्थिति नियंत्रण" : "Tournament Status Control"} · ${tournament.name}`,
				subtitle: isHi ? "शुरुआत और समाप्ति तिथियों के अनुसार स्वतः चलता है, या कारण देकर मैन्युअल रूप से बदलें।" : "Automatically follows start & end dates, or manually override with a reason.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveTournamentStatus,
					className: "space-y-4",
					children: [
						statusFeedback?.type === "error" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: "error",
							message: statusFeedback.text,
							onDismiss: () => setStatusFeedback(null)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: isHi ? "निर्धारित तिथियां:" : "Schedule Dates:"
								}),
								" ",
								tournament.startDate ? new Date(tournament.startDate).toLocaleDateString() : isHi ? "प्रारंभ तिथि नहीं" : "No start date",
								" ",
								tournament.endDate ? `– ${new Date(tournament.endDate).toLocaleDateString()}` : ""
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: isHi ? "तिथि-आधारित स्थिति:" : "Date-Computed Status:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold text-slate-900",
									children: computeDateDrivenTournamentStatus(tournament.startDate, tournament.endDate) || (isHi ? "पर्याप्त तिथियां नहीं (वर्तमान स्थिति बनी रहेगी)" : "Not enough dates (keeps current)")
								})
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStatusMode("AUTO"),
								className: `min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${statusMode === "AUTO" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "ऑटो (तिथि अनुसार)" : "Auto (By Dates)" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStatusMode("MANUAL"),
								className: `min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${statusMode === "MANUAL" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मैन्युअल ओवरराइड" : "Manual Override" })]
							})]
						}),
						statusMode === "MANUAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "नई टूर्नामेंट स्थिति *" : "New Tournament Status *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: statusValue,
							onChange: (e) => setStatusValue(e.target.value),
							className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "UPCOMING",
									children: isHi ? "UPCOMING (आगामी)" : "UPCOMING"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ONGOING",
									children: isHi ? "ONGOING (जारी)" : "ONGOING (Running)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "COMPLETED",
									children: isHi ? "COMPLETED (पूर्ण)" : "COMPLETED"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: statusMode === "MANUAL" ? isHi ? "मैन्युअल बदलाव का कारण *" : "Reason for Manual Change *" : isHi ? "नोट (वैकल्पिक)" : "Note (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							required: statusMode === "MANUAL",
							value: statusReason,
							onChange: (e) => setStatusReason(e.target.value),
							placeholder: statusMode === "MANUAL" ? isHi ? "जैसे बारिश के कारण स्थगित, या फ़ाइनल जल्दी शुरू" : "e.g. Postponed due to rain, or started finals early" : isHi ? "जैसे तिथि-आधारित शेड्यूल फिर से शुरू" : "e.g. Resuming automatic date-based schedule",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
						})] }),
						tournament.statusHistory && tournament.statusHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 max-h-32 overflow-y-auto border-t border-slate-200 pt-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
								children: isHi ? "हालिया स्थिति इतिहास" : "Recent Status History"
							}), tournament.statusHistory.slice().reverse().slice(0, 4).map((h, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-[11px] bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-w-0 truncate",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: h.status }),
										" (",
										h.mode,
										") · ",
										h.reason,
										" — ",
										h.actorName
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 shrink-0",
									children: new Date(h.changedAt).toLocaleDateString()
								})]
							}, `${h.changedAt}-${idx}`))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setStatusModalOpen(false),
								className: "min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: isHi ? "रद्द करें" : "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: savingStatus,
								className: "min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: savingStatus ? isHi ? "सहेजा जा रहा है..." : "Saving..." : isHi ? "स्थिति सहेजें" : "Save Status"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: importRosterOpen,
				onClose: () => setImportRosterOpen(false),
				title: isHi ? "टीम और रोस्टर आयात करें" : "Import Saved Team & Roster",
				subtitle: isHi ? "फॉर्म को प्री-फ़िल करने के लिए एक पिछला पंजीकरण या टीम चुनें।" : "Select a saved team or past tournament registration to pre-fill this form.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [savedRostersError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
						type: "error",
						message: savedRostersError,
						onDismiss: () => setSavedRostersError(null)
					}), loadingSavedRosters ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-center py-8 gap-2 text-xs text-slate-500",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सहेजी गई टीमें लोड हो रही हैं..." : "Loading your saved teams..." })]
					}) : savedRosters.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-6 text-center rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600",
						children: isHi ? "कोई सहेजी गई टीम या पिछला टूर्नामेंट पंजीकरण नहीं मिला।" : "No saved teams or past tournament registrations found yet."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2.5 max-h-[60vh] overflow-y-auto pr-1",
						children: savedRosters.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl border border-slate-200 bg-white hover:border-orange-300 flex items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
									name: item.teamName || "Team",
									logoUrl: item.teamLogoUrl,
									size: "sm"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-bold text-slate-900 truncate",
										children: item.teamName || (isHi ? "बिना नाम की टीम" : "Unnamed Team")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500 truncate",
										children: [
											item.sourceLabel,
											item.sportType ? ` · ${item.sportType}` : "",
											" · ",
											item.roster?.length || 0,
											" ",
											isHi ? "खिलाड़ी" : "players"
										]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleApplyImportedTeam(item),
								className: "min-h-[34px] px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-semibold shrink-0",
								children: isHi ? "आयात करें" : "Import"
							})]
						}, item.id))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareContentModal, {
				open: chatShareOpen,
				onClose: () => setChatShareOpen(false),
				payload: tournament ? {
					mode: "tournament",
					tournamentId: tournament.id,
					name: tournament.name,
					sportType: tournament.sportType
				} : null
			}),
			isTournamentPublisher && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApplyTournamentModal, {
				open: postApprovalEditOpen,
				onClose: () => setPostApprovalEditOpen(false),
				initialApplication: tournament,
				mode: "post_approval_edit",
				draftUserId: customerUser?.id,
				onSuccess: (updated, message) => {
					setTournament(updated);
					setStatusFeedback({
						type: "success",
						text: message
					});
					loadTournament();
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(lockModalTarget),
				onClose: () => setLockModalTarget(null),
				title: lockModalTarget?.scope === "TOURNAMENT" ? lockModalTarget.nextLocked ? isHi ? "सभी टूर्नामेंट रोस्टर लॉक करें" : "Lock All Tournament Rosters" : isHi ? "सभी टूर्नामेंट रोस्टर अनलॉक करें" : "Unlock All Tournament Rosters" : `${lockModalTarget?.nextLocked ? isHi ? "रोस्टर लॉक करें" : "Lock Roster" : isHi ? "रोस्टर अनलॉक करें" : "Unlock Roster"} · ${lockModalTarget?.teamName || ""}`,
				subtitle: isHi ? "कप्तानों द्वारा रोस्टर संपादन बंद या चालू करने के लिए स्पष्ट कारण दर्ज करें।" : "Provide a mandatory reason recorded in the audit log and sent to affected captains.",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveRosterLock,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: isHi ? "कारण * (न्यूनतम 3 अक्षर)" : "Reason * (Minimum 3 characters)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						required: true,
						minLength: 3,
						value: lockReason,
						onChange: (e) => setLockReason(e.target.value),
						placeholder: isHi ? "उदा. मैच शुरू होने से पहले स्क्वाड अंतिम रूप दिया गया" : "e.g. Squads frozen before group stage kickoff",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLockModalTarget(null),
							className: "min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: isHi ? "रद्द करें" : "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: lockBusy,
							className: "min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
							children: lockBusy ? isHi ? "सहेजा जा रहा है..." : "Saving..." : lockModalTarget?.nextLocked ? isHi ? "लॉक की पुष्टि करें" : "Confirm Lock" : isHi ? "अनलॉक की पुष्टि करें" : "Confirm Unlock"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(replaceModalTarget),
				onClose: () => setReplaceModalTarget(null),
				title: `${isHi ? "खिलाड़ी बदलें" : "Replace Player"} · ${replaceModalTarget?.reg.teamName || ""}`,
				subtitle: replaceModalTarget ? `${isHi ? "बदला जा रहा खिलाड़ी:" : "Replacing:"} ${replaceModalTarget.reg.roster?.[replaceModalTarget.outgoingIndex]?.name || "Player"}` : void 0,
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmitReplacePlayer,
					className: "space-y-3.5",
					children: [
						replaceError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
							type: "error",
							message: replaceError,
							onDismiss: () => setReplaceError(null)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold text-emerald-900",
								children: isHi ? "Player ID से खोजें (वैकल्पिक)" : "Lookup Replacement by Player ID (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: replacePlayerIdQuery,
									onChange: (e) => setReplacePlayerIdQuery(e.target.value.toUpperCase()),
									placeholder: "MLP100458",
									className: "flex-1 min-h-[34px] px-2.5 text-xs font-mono uppercase bg-white border border-emerald-300 rounded-lg"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: replaceLookupBusy,
									onClick: handleLookupReplacementPlayer,
									className: "min-h-[34px] px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50",
									children: replaceLookupBusy ? "..." : isHi ? "खोजें" : "Lookup"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "नए खिलाड़ी का नाम *" : "Incoming Player Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: replaceIncoming.name,
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										name: e.target.value
									})),
									className: "w-full min-h-[36px] px-2.5 text-xs border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "Player ID" : "Player ID"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: replaceIncoming.uniquePlayerId || "",
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										uniquePlayerId: e.target.value.toUpperCase()
									})),
									placeholder: "MLP100458",
									className: "w-full min-h-[36px] px-2.5 text-xs font-mono uppercase border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "भूमिका / स्थिति" : "Role / Position"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: replaceIncoming.role,
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										role: e.target.value
									})),
									className: "w-full min-h-[36px] px-2.5 text-xs border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "जर्सी #" : "Jersey #"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 0,
									max: 999,
									value: replaceIncoming.jerseyNumber ?? "",
									onChange: (e) => setReplaceIncoming((p) => ({
										...p,
										jerseyNumber: e.target.value !== "" ? Number(e.target.value) : null
									})),
									className: "w-full min-h-[36px] px-2.5 text-xs font-mono border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "बदलाव का कारण *" : "Replacement Reason *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							required: true,
							minLength: 3,
							value: replaceReason,
							onChange: (e) => setReplaceReason(e.target.value),
							placeholder: isHi ? "उदा. चोट के कारण आयोजक स्वीकृत बदलाव" : "e.g. Organizer-approved injury replacement",
							className: "w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReplaceModalTarget(null),
								className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: isHi ? "रद्द करें" : "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: replaceBusy,
								className: "min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 disabled:opacity-50",
								children: replaceBusy ? isHi ? "बदला जा रहा है..." : "Replacing..." : isHi ? "खिलाड़ी बदलें" : "Confirm Replacement"
							})]
						})
					]
				})
			})
		]
	});
}
export { TournamentDetailPage };
