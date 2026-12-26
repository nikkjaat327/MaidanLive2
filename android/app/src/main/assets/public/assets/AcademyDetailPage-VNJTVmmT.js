import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, A as Trees, Br as Coins, Cn as LoaderCircle, D as Trophy, Dr as Dumbbell, Et as ReceiptText, Fi as Award, Ir as Copy, It as Phone, Pi as BadgeCheck, Rn as Info, Vn as ImagePlus, Wr as Clock, bi as Bus, c as Waves, cn as MessageCircle, di as ChartNoAxesColumn, gr as Flag, h as Users, hi as Calendar, hn as Mail, it as Shirt, j as Trash2, ji as BedDouble, li as Check, lt as Share2, m as Utensils, mi as Camera, mn as MapPin, mt as Send, nr as GraduationCap, oi as ChevronRight, ot as ShieldCheck, pi as Car, pn as Maximize2, qn as HeartPulse, qt as Navigation, ri as CircleCheck, st as ShieldAlert, tr as Globe, wi as Bookmark, xi as Building2, xr as Eye, y as UserPlus, zn as IndianRupee } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, f as useSearchParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { Ar as OfflineState, E as ShareContentModal, M as DetailPageSkeleton, Mr as useUndoToast, Mt as academyService, Qt as require_browser, S as ImageCropEditModal, a as buildPlayerRegistrationRedirectPath, c as isPlayerIdRequiredApiError, d as Modal, g as MediaLightboxModal, jr as ErrorState, jt as FeedbackBanner, k as pickNativeImageAsFile, kt as useOnlineStatus, mt as useAcademyDetailQuery, ot as useMyPlayerSummaryQuery, pt as useAcademyBookmarksQuery, s as hasCompletedPlayerId } from "./index-DPk2Ckn0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as MediaGalleryCarousel } from "./MediaGalleryCarousel-Dm8GhLmm.js";
import { c as useScrollRestoration, l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { t as buildAcademyUrl } from "./shareUrl-DbZ8Pzn8.js";
import { t as buildAcademyMapUrl } from "./mapLink-8yATPT85.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { t as BookTrialModal } from "./BookTrialModal-CJpvNZkH.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { t as computeSmartTabScrollLeft } from "./smartTabScroll-CW_gIuob.js";
import { t as useOutsideClick } from "./useOutsideClick-CMFbZ9ND.js";
import { i as normalizeImageFileForUpload } from "./mediaProcessing-BWzO9SPc.js";
import { n as invalidateCachedImageUrl } from "./imageCache-BtfK9BUu.js";
// src/pages/customer/AcademyDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ACADEMY_SECTION_IDS = [
	"programs",
	"roster",
	"fees",
	"facilities",
	"about"
];
function AcademyDetailPage() {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const { id = "" } = useParams();
	const navigate = useNavigate();
	const isOnline = useOnlineStatus();
	const [searchParams] = useSearchParams();
	const enquiryParam = searchParams.get("enquiry");
	const { customerUser } = useAuth();
	const { scope, customerScope } = useViewerScope();
	const qc = useQueryClient();
	const { showUndoToast } = useUndoToast();
	const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
	const playerIdComplete = hasCompletedPlayerId(playerSummaryQuery.data);
	const academyQuery = useAcademyDetailQuery(id);
	const bookmarksQuery = useAcademyBookmarksQuery(Boolean(customerUser));
	const academy = academyQuery.data || null;
	const loading = academyQuery.isPending && !academyQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (academyQuery.isError ? extractApiError(academyQuery.error, isHi ? "स्पोर्ट्स अकादमी नहीं मिली।" : "Sports academy not found.") : null);
	const setError = setMutationError;
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [activeImgIdx, setActiveImgIdx] = (0, import_react.useState)(0);
	const [lightboxIdx, setLightboxIdx] = (0, import_react.useState)(null);
	const [galleryPaused, setGalleryPaused] = (0, import_react.useState)(false);
	const [pendingCoverFile, setPendingCoverFile] = (0, import_react.useState)(null);
	const [uploadingCover, setUploadingCover] = (0, import_react.useState)(false);
	const [coverMenuOpen, setCoverMenuOpen] = (0, import_react.useState)(false);
	const coverMenuRef = (0, import_react.useRef)(null);
	const coverFileInputRef = (0, import_react.useRef)(null);
	const coverCameraInputRef = (0, import_react.useRef)(null);
	const closeCoverMenu = (0, import_react.useCallback)(() => setCoverMenuOpen(false), []);
	useOutsideClick(coverMenuRef, coverMenuOpen, closeCoverMenu);
	const activeImgIdxRef = (0, import_react.useRef)(0);
	activeImgIdxRef.current = activeImgIdx;
	const bookmarked = Boolean(customerUser && id && (bookmarksQuery.data || []).includes(id));
	const canEditCover = Boolean(academy?.canEditCover || customerUser && academy?.ownerUserId === customerUser.id);
	const [shareOpen, setShareOpen] = (0, import_react.useState)(false);
	const [chatShareOpen, setChatShareOpen] = (0, import_react.useState)(false);
	const [qrUrl, setQrUrl] = (0, import_react.useState)("");
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [reportOpen, setReportOpen] = (0, import_react.useState)(false);
	const [reportReason, setReportReason] = (0, import_react.useState)("Incorrect Contact / Fee Info");
	const [reportDetails, setReportDetails] = (0, import_react.useState)("");
	const [reporting, setReporting] = (0, import_react.useState)(false);
	const [chatOpen, setChatOpen] = (0, import_react.useState)(false);
	const [chatThread, setChatThread] = (0, import_react.useState)(null);
	const [chatMessages, setChatMessages] = (0, import_react.useState)([]);
	const [chatLoading, setChatLoading] = (0, import_react.useState)(false);
	const [sportInterest, setSportInterest] = (0, import_react.useState)("");
	const [ageGroup, setAgeGroup] = (0, import_react.useState)("");
	const [messageInput, setMessageInput] = (0, import_react.useState)("");
	const [sendingMsg, setSendingMsg] = (0, import_react.useState)(false);
	const chatEndRef = (0, import_react.useRef)(null);
	const chatInputRef = (0, import_react.useRef)(null);
	const chatThreadRef = (0, import_react.useRef)(null);
	chatThreadRef.current = chatThread;
	const chatOpenRef = (0, import_react.useRef)(false);
	chatOpenRef.current = chatOpen;
	const customerIdRef = (0, import_react.useRef)(customerUser?.id);
	customerIdRef.current = customerUser?.id;
	const [publicMembers, setPublicMembers] = (0, import_react.useState)([]);
	const [viewerConnStatus, setViewerConnStatus] = (0, import_react.useState)("NONE");
	const [joinOpen, setJoinOpen] = (0, import_react.useState)(false);
	const [joinMessage, setJoinMessage] = (0, import_react.useState)("");
	const [joinBusy, setJoinBusy] = (0, import_react.useState)(false);
	const [trialOpen, setTrialOpen] = (0, import_react.useState)(false);
	const [trialDefaultSport, setTrialDefaultSport] = (0, import_react.useState)(void 0);
	const [bookedTrialThread, setBookedTrialThread] = (0, import_react.useState)(null);
	const [activeSectionTab, setActiveSectionTab] = (0, import_react.useState)("programs");
	const [showAllRoster, setShowAllRoster] = (0, import_react.useState)(false);
	const tabNavRef = (0, import_react.useRef)(null);
	const tabItemRefs = (0, import_react.useRef)({});
	const manualTabLockUntilRef = (0, import_react.useRef)(0);
	const loadConnectionsState = (0, import_react.useCallback)(async () => {
		if (!id) return;
		try {
			const members = await academyService.getAcademyPublicMembers(id);
			setPublicMembers(members);
		} catch {
			setPublicMembers([]);
		}
		if (customerUser) try {
			const myConn = await academyService.getMyConnections();
			if (myConn.memberships.some((m) => m.academyId === id && m.status === "ACTIVE")) setViewerConnStatus("ACTIVE");
			else if (myConn.outgoingRequests.some((r) => r.academyId === id && r.status === "PENDING")) setViewerConnStatus("PENDING_OUTGOING");
			else if (myConn.incomingInvitations.some((r) => r.academyId === id && r.status === "PENDING")) setViewerConnStatus("PENDING_INCOMING");
			else setViewerConnStatus("NONE");
		} catch {
			setViewerConnStatus("NONE");
		}
		else setViewerConnStatus("NONE");
	}, [id, customerUser]);
	useScrollRestoration(id ? `academy_detail:${id}` : void 0, { ready: !loading });
	(0, import_react.useEffect)(() => {
		setActiveImgIdx(0);
		if (academy?.sports?.length) setSportInterest((prev) => prev || academy.sports[0].sportName);
	}, [id, academy]);
	(0, import_react.useEffect)(() => {
		loadConnectionsState();
	}, [loadConnectionsState]);
	(0, import_react.useEffect)(() => {
		if (!shareOpen || !academy) return;
		import_browser.toDataURL(buildAcademyUrl(academy.id), {
			width: 260,
			margin: 1
		}).then((u) => setQrUrl(u)).catch(() => setQrUrl(""));
	}, [shareOpen, academy]);
	const openEnquiryDrawer = (0, import_react.useCallback)(async (preferredThreadId) => {
		setChatOpen(true);
		if (!customerUser || !academy) return;
		setChatLoading(true);
		const targetThreadId = typeof preferredThreadId === "string" ? preferredThreadId.trim() : "";
		try {
			if (targetThreadId) {
				const res = await academyService.getEnquiryMessages(targetThreadId);
				setChatThread(res.thread);
				setChatMessages(res.messages || []);
				await academyService.markEnquiryRead(targetThreadId).catch(() => {});
				window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
				return;
			}
			const mine = await academyService.listMyEnquiries();
			const existing = mine.sentThreads.find((t) => t.academyId === academy.id) || mine.receivedThreads.find((t) => t.academyId === academy.id);
			if (existing) {
				const res = await academyService.getEnquiryMessages(existing.id);
				setChatThread(res.thread);
				setChatMessages(res.messages || []);
				await academyService.markEnquiryRead(existing.id).catch(() => {});
				window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
			}
		} catch {} finally {
			setChatLoading(false);
		}
	}, [customerUser, academy]);
	const openFeeEnquiry = (0, import_react.useCallback)((sportName) => {
		if (!academy) return;
		const cleanSport = sportName?.trim() || "";
		const draft = cleanSport ? isHi ? `नमस्ते ${academy.name}, कृपया ${cleanSport} के लिए फीस संरचना और बैच समय की जानकारी साझा करें।` : `Hi ${academy.name}, could you please share the fee structure and batch details for ${cleanSport}?` : isHi ? `नमस्ते ${academy.name}, कृपया विस्तृत फीस संरचना और बैच समय की जानकारी साझा करें।` : `Hi ${academy.name}, could you please share the detailed fee structure and batch timings?`;
		if (cleanSport) setSportInterest(cleanSport);
		setMessageInput(draft);
		openEnquiryDrawer();
		window.setTimeout(() => {
			const input = chatInputRef.current;
			if (input) {
				input.focus();
				const len = input.value.length;
				try {
					input.setSelectionRange(len, len);
				} catch {}
			}
		}, 220);
	}, [
		academy,
		isHi,
		openEnquiryDrawer
	]);
	(0, import_react.useEffect)(() => {
		if (!enquiryParam || !customerUser || !academy) return;
		if (chatOpenRef.current && chatThreadRef.current?.id === enquiryParam) return;
		openEnquiryDrawer(enquiryParam);
	}, [
		enquiryParam,
		customerUser?.id,
		academy?.id,
		openEnquiryDrawer
	]);
	(0, import_react.useEffect)(() => {
		if (!customerUser || !chatOpen || !chatThread?.id) return;
		const threadId = chatThread.id;
		const socket = getSocketClient();
		let disposed = false;
		const joinThreadRoom = () => {
			authService.ensureFreshCustomerToken().then((freshToken) => {
				if (disposed) return;
				const tok = freshToken || authService.getCustomerToken();
				if (tok) socket.emit("enquiry:join", {
					token: tok,
					threadId
				});
			});
		};
		const resyncMessages = () => {
			academyService.getEnquiryMessages(threadId).then((res) => {
				if (disposed || chatThreadRef.current?.id !== threadId) return;
				setChatThread(res.thread);
				setChatMessages(res.messages || []);
				academyService.markEnquiryRead(threadId).catch(() => {});
			}).catch(() => {});
		};
		joinThreadRoom();
		const onSocketReconnect = () => {
			joinThreadRoom();
			resyncMessages();
		};
		const onVisibility = () => {
			if (document.visibilityState === "visible") {
				joinThreadRoom();
				resyncMessages();
			}
		};
		socket.on("connect", onSocketReconnect);
		socket.io?.on?.("reconnect", onSocketReconnect);
		document.addEventListener("visibilitychange", onVisibility);
		return () => {
			disposed = true;
			socket.off("connect", onSocketReconnect);
			socket.io?.off?.("reconnect", onSocketReconnect);
			document.removeEventListener("visibilitychange", onVisibility);
			socket.emit("enquiry:leave", { threadId });
		};
	}, [
		customerUser?.id,
		chatOpen,
		chatThread?.id
	]);
	(0, import_react.useEffect)(() => {
		const onIncomingEnquiry = (ev) => {
			const detail = ev.detail;
			if (!detail || detail.academyId && detail.academyId !== id) return;
			const currentThread = chatThreadRef.current;
			const uid = customerIdRef.current;
			if (!currentThread && detail.thread && uid && detail.thread.enquirerUserId === uid) {
				setChatThread(detail.thread);
				if (detail.message) setChatMessages((prev) => prev.some((m) => m.id === detail.message.id) ? prev : [...prev, detail.message]);
				return;
			}
			if (currentThread && detail.threadId === currentThread.id && detail.message) {
				if (detail.thread) setChatThread(detail.thread);
				setChatMessages((prev) => prev.some((m) => m.id === detail.message.id) ? prev : [...prev, detail.message]);
				if (chatOpenRef.current && detail.message.senderUserId !== uid) {
					academyService.markEnquiryRead(currentThread.id).catch(() => {});
					window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
				}
			}
		};
		window.addEventListener("maidanlive:enquiry-message", onIncomingEnquiry);
		return () => window.removeEventListener("maidanlive:enquiry-message", onIncomingEnquiry);
	}, [id]);
	const scrollTabIntoContext = (0, import_react.useCallback)((sectionId, smooth = true) => {
		const container = tabNavRef.current;
		if (!container) return;
		const renderedElements = [];
		let activeIndex = -1;
		for (const idKey of ACADEMY_SECTION_IDS) {
			const el = tabItemRefs.current[idKey];
			if (!el) continue;
			if (idKey === sectionId) activeIndex = renderedElements.length;
			renderedElements.push(el);
		}
		const targetScroll = computeSmartTabScrollLeft(container, renderedElements, activeIndex);
		if (targetScroll === null) return;
		container.scrollTo({
			left: targetScroll,
			behavior: smooth ? "smooth" : "auto"
		});
	}, []);
	(0, import_react.useEffect)(() => {
		if (!academy) return;
		const rafId = window.requestAnimationFrame(() => {
			scrollTabIntoContext(activeSectionTab, true);
		});
		return () => window.cancelAnimationFrame(rafId);
	}, [
		activeSectionTab,
		academy,
		scrollTabIntoContext
	]);
	(0, import_react.useEffect)(() => {
		if (!academy) return;
		const container = tabNavRef.current;
		if (!container) return;
		const handleResize = () => scrollTabIntoContext(activeSectionTab, false);
		if (typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(handleResize);
			observer.observe(container);
			return () => observer.disconnect();
		}
		window.addEventListener("resize", handleResize);
		return () => window.removeEventListener("resize", handleResize);
	}, [
		academy,
		activeSectionTab,
		scrollTabIntoContext
	]);
	(0, import_react.useEffect)(() => {
		if (!academy) return;
		let rafId = null;
		const updateActiveFromScroll = () => {
			rafId = null;
			if (Date.now() < manualTabLockUntilRef.current) return;
			const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
			if (scrollTop < 140) {
				setActiveSectionTab((prev) => prev === "programs" ? prev : "programs");
				return;
			}
			const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
			if (maxScroll > 0 && scrollTop >= maxScroll - 24) {
				setActiveSectionTab((prev) => prev === "about" ? prev : "about");
				return;
			}
			const activationY = (tabNavRef.current?.getBoundingClientRect().bottom ?? 128) + 36;
			let matched = "programs";
			for (const sectionId of ACADEMY_SECTION_IDS) {
				const el = document.getElementById(`academy-${sectionId}`);
				if (!el) continue;
				if (el.getBoundingClientRect().top <= activationY) matched = sectionId;
			}
			setActiveSectionTab((prev) => prev === matched ? prev : matched);
		};
		const onScroll = () => {
			if (rafId !== null) return;
			rafId = window.requestAnimationFrame(updateActiveFromScroll);
		};
		updateActiveFromScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll, { passive: true });
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
			if (rafId !== null) window.cancelAnimationFrame(rafId);
		};
	}, [academy]);
	(0, import_react.useEffect)(() => {
		if (chatOpen) setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
	}, [chatMessages, chatOpen]);
	const gallery = (0, import_react.useMemo)(() => {
		if (!academy) return [];
		const baseImages = Array.isArray(academy.images) ? academy.images : [];
		const coverUrl = String(academy.coverImageUrl || "").trim();
		if (!coverUrl) return baseImages;
		const deduped = baseImages.filter((img) => String(img?.url || "").trim() !== coverUrl);
		return [{
			url: coverUrl,
			isPrimary: true
		}, ...deduped];
	}, [academy]);
	const handleCoverFileInput = (e) => {
		const file = e.target.files?.[0] || null;
		e.target.value = "";
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			setError(isHi ? "कृपया एक वैध इमेज फ़ाइल चुनें।" : "Please select a valid image file.");
			return;
		}
		setCoverMenuOpen(false);
		setPendingCoverFile(file);
	};
	const handleNativeCoverPick = async (source) => {
		setCoverMenuOpen(false);
		if (!Capacitor.isNativePlatform()) {
			if (source === "CAMERA") coverCameraInputRef.current?.click();
			else coverFileInputRef.current?.click();
			return;
		}
		try {
			const picked = await pickNativeImageAsFile({
				source,
				quality: 90,
				fileNamePrefix: "academy-cover"
			});
			if (picked) setPendingCoverFile(picked);
		} catch (err) {
			setError(extractApiError(err, isHi ? "कवर फ़ोटो चुनने में समस्या हुई।" : "Could not select cover photo."));
		}
	};
	const handleSaveCroppedCover = async (editedFile) => {
		if (!academy) return;
		setPendingCoverFile(null);
		setUploadingCover(true);
		setError(null);
		setSuccess(null);
		const prevCover = academy.coverImageUrl || "";
		try {
			const normalized = await normalizeImageFileForUpload(editedFile, 1600, .9);
			const uploaded = await communityService.uploadMedia(normalized, "avatar");
			const nextUrl = String(uploaded?.url || "").trim();
			if (!nextUrl) throw new Error(isHi ? "कवर अपलोड विफल रहा।" : "Cover upload returned an empty URL.");
			const savedUrl = (await academyService.updateCoverPhoto(academy.id, nextUrl)).coverImageUrl || nextUrl;
			if (prevCover && prevCover !== savedUrl) invalidateCachedImageUrl(prevCover);
			qc.setQueryData(queryKeys.academyDetail(academy.id, scope), (old) => old ? {
				...old,
				coverImageUrl: savedUrl
			} : old);
			qc.invalidateQueries({ queryKey: queryKeys.academyDetail(academy.id, scope) });
			qc.invalidateQueries({ queryKey: ["academies"] });
			setActiveImgIdx(0);
			setSuccess(isHi ? "अकादमी कवर फ़ोटो अपडेट हो गया।" : "Academy cover photo updated.");
		} catch (err) {
			setError(extractApiError(err, isHi ? "कवर फ़ोटो सेव नहीं हो सकी।" : "Failed to save academy cover photo."));
		} finally {
			setUploadingCover(false);
		}
	};
	const handleRemoveCoverPhoto = async () => {
		if (!academy) return;
		setCoverMenuOpen(false);
		setUploadingCover(true);
		setError(null);
		setSuccess(null);
		const prevCover = academy.coverImageUrl || "";
		try {
			await academyService.updateCoverPhoto(academy.id, "");
			if (prevCover) invalidateCachedImageUrl(prevCover);
			qc.setQueryData(queryKeys.academyDetail(academy.id, scope), (old) => old ? {
				...old,
				coverImageUrl: ""
			} : old);
			qc.invalidateQueries({ queryKey: queryKeys.academyDetail(academy.id, scope) });
			qc.invalidateQueries({ queryKey: ["academies"] });
			setActiveImgIdx(0);
			setSuccess(isHi ? "कवर फ़ोटो हटा दी गई।" : "Academy cover photo removed.");
		} catch (err) {
			setError(extractApiError(err, isHi ? "कवर फ़ोटो हटाई नहीं जा सकी।" : "Failed to remove academy cover photo."));
		} finally {
			setUploadingCover(false);
		}
	};
	const scrollToSlide = (0, import_react.useCallback)((idx) => {
		if (gallery.length === 0) return;
		const clamped = (idx % gallery.length + gallery.length) % gallery.length;
		setActiveImgIdx(clamped);
	}, [gallery.length]);
	(0, import_react.useEffect)(() => {
		if (gallery.length <= 1 || galleryPaused || lightboxIdx !== null) return;
		const timer = window.setInterval(() => {
			scrollToSlide(activeImgIdxRef.current + 1);
		}, 2e3);
		return () => window.clearInterval(timer);
	}, [
		gallery.length,
		galleryPaused,
		lightboxIdx,
		scrollToSlide
	]);
	(0, import_react.useEffect)(() => {
		if (lightboxIdx === null) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape") setLightboxIdx(null);
			else if (e.key === "ArrowRight" && gallery.length > 1) setLightboxIdx((prev) => prev === null ? null : (prev + 1) % gallery.length);
			else if (e.key === "ArrowLeft" && gallery.length > 1) setLightboxIdx((prev) => prev === null ? null : (prev - 1 + gallery.length) % gallery.length);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [lightboxIdx, gallery.length]);
	const handleSendChat = async (e) => {
		e.preventDefault();
		if (!academy || !messageInput.trim()) return;
		setSendingMsg(true);
		setError(null);
		try {
			if (!chatThread) {
				const res = await academyService.startEnquiry(academy.id, {
					message: messageInput.trim(),
					sportInterest: sportInterest || void 0,
					ageGroup: ageGroup || void 0
				});
				setChatThread(res.thread);
				setChatMessages([res.message]);
			} else {
				const res = await academyService.sendEnquiryMessage(chatThread.id, messageInput.trim());
				setChatThread(res.thread);
				setChatMessages((prev) => prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]);
			}
			setMessageInput("");
		} catch (err) {
			setError(extractApiError(err, "Unable to send enquiry message."));
		} finally {
			setSendingMsg(false);
		}
	};
	const handleBookmark = async () => {
		if (!customerUser || !academy) {
			setMutationError(isHi ? "अकादमियों को बुकमार्क करने के लिए साइन इन करें।" : "Sign in to bookmark academies.");
			return;
		}
		try {
			const res = await academyService.toggleBookmark(academy.id);
			qc.setQueryData(queryKeys.academyBookmarks(customerScope), (prev = []) => res.bookmarked ? Array.from(/* @__PURE__ */ new Set([...prev, academy.id])) : prev.filter((item) => item !== academy.id));
			qc.invalidateQueries({ queryKey: ["savedHub"] });
			if (!res.bookmarked) showUndoToast({
				message: isHi ? "सहेजी गई अकादमियों से हटाया गया।" : "Removed from saved academies.",
				onUndo: async () => {
					await handleBookmark();
				}
			});
		} catch (err) {
			setMutationError(extractApiError(err, isHi ? "बुकमार्क अपडेट नहीं हो सका।" : "Unable to update bookmark."));
		}
	};
	const handleReportSubmit = async (e) => {
		e.preventDefault();
		if (!academy) return;
		setReporting(true);
		try {
			await academyService.reportAcademy(academy.id, reportReason, reportDetails);
			setReportOpen(false);
			setReportDetails("");
			setSuccess(isHi ? "धन्यवाद। आपकी रिपोर्ट MaidanLive मॉडरेटर्स को सबमिट कर दी गई है।" : "Thank you. Your report has been submitted to MaidanLive moderators.");
		} catch (err) {
			setError(extractApiError(err, isHi ? "रिपोर्ट सबमिट नहीं हो सकी।" : "Unable to submit report."));
		} finally {
			setReporting(false);
		}
	};
	const handleOpenJoinAcademy = () => {
		if (!academy) return;
		if (!customerUser) {
			navigate(`/login?redirect=${encodeURIComponent(`/academies/${academy.id}`)}`);
			return;
		}
		if (!playerSummaryQuery.isPending && !playerIdComplete) {
			navigate(buildPlayerRegistrationRedirectPath(`/academies/${academy.id}`, "academy-join"));
			return;
		}
		setJoinOpen(true);
	};
	const handleJoinSubmit = async (e) => {
		e.preventDefault();
		if (!academy) return;
		setJoinBusy(true);
		setError(null);
		try {
			await academyService.requestAcademyConnection(academy.id, joinMessage.trim() || void 0);
			setJoinOpen(false);
			setJoinMessage("");
			setViewerConnStatus("PENDING_OUTGOING");
			setSuccess(isHi ? "अकादमी से जुड़ने का अनुरोध सफलतापूर्वक भेजा गया!" : "Academy join request submitted! The academy owner/manager will review it shortly.");
			await loadConnectionsState();
		} catch (err) {
			if (isPlayerIdRequiredApiError(err)) {
				setJoinOpen(false);
				navigate(buildPlayerRegistrationRedirectPath(`/academies/${academy.id}`, "academy-join"));
				return;
			}
			setError(extractApiError(err, isHi ? "अकादमी से जुड़ने का अनुरोध नहीं भेजा जा सका।" : "Unable to send academy join request."));
		} finally {
			setJoinBusy(false);
		}
	};
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPageSkeleton, {})
	});
	if (!academy) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4",
		children: !isOnline ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => window.location.reload() }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
			title: isHi ? "अकादमी उपलब्ध नहीं है" : "Academy unavailable",
			message: error || (isHi ? "अकादमी नहीं मिली।" : "Academy not found."),
			onRetry: () => window.location.reload()
		})
	});
	const f = academy.feeDetails;
	const heroAvatarUrl = academy.logoUrl || gallery[0]?.url || academy.coverImageUrl || "";
	const tagline = academy.description ? academy.description.length > 90 ? `${academy.description.slice(0, 90).trim()}…` : academy.description : isHi ? "MaidanLive पर पंजीकृत खेल प्रशिक्षण अकादमी।" : "Registered sports training academy on MaidanLive.";
	const aboutText = academy.description || (isHi ? `${academy.name} एक पेशेवर खेल प्रशिक्षण केंद्र है जो अनुशासन, कौशल और खेल भावना के विकास के लिए समर्पित है।` : `${academy.name} is a professional sports training center dedicated to building discipline, skills, and sportsmanship. We offer structured coaching, modern facilities, and a safe environment for young athletes to grow and compete.`);
	const scrollToSection = (section) => {
		setActiveSectionTab(section);
		manualTabLockUntilRef.current = Date.now() + 800;
		scrollTabIntoContext(section, true);
		const el = document.getElementById(`academy-${section}`);
		if (!el) return;
		const headerEl = document.querySelector("header");
		const offset = (headerEl ? headerEl.getBoundingClientRect().height : 56) + (tabNavRef.current ? tabNavRef.current.getBoundingClientRect().height : 52) + 20;
		const targetTop = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
		window.scrollTo({
			top: targetTop,
			behavior: "smooth"
		});
	};
	const activeFacilities = [
		{
			key: "outdoorGround",
			label: "Outdoor Ground",
			labelHi: "आउटडोर ग्राउंड",
			icon: Trees
		},
		{
			key: "indoorTrainingArea",
			label: "Indoor Hall",
			labelHi: "इंडोर हॉल",
			icon: Building2
		},
		{
			key: "gymFitnessArea",
			label: "Gym & Fitness",
			labelHi: "जिम और फ़िटनेस",
			icon: Dumbbell
		},
		{
			key: "swimmingPool",
			label: "Swimming Pool",
			labelHi: "स्विमिंग पूल",
			icon: Waves
		},
		{
			key: "hostelAvailable",
			label: "Hostel",
			labelHi: "हॉस्टल",
			icon: BedDouble
		},
		{
			key: "foodAvailable",
			label: "Food / Mess",
			labelHi: "भोजन / मेस",
			icon: Utensils
		},
		{
			key: "transportAvailable",
			label: "Transport",
			labelHi: "परिवहन",
			icon: Bus
		},
		{
			key: "medicalFirstAid",
			label: "Medical / First Aid",
			labelHi: "प्राथमिक चिकित्सा",
			icon: HeartPulse
		},
		{
			key: "equipmentProvided",
			label: "Equipment Provided",
			labelHi: "प्रशिक्षण उपकरण",
			icon: Trophy
		},
		{
			key: "changingRooms",
			label: "Changing Rooms",
			labelHi: "चेंजिंग रूम",
			icon: Shirt
		},
		{
			key: "parkingAvailable",
			label: "Parking",
			labelHi: "पार्किंग",
			icon: Car
		}
	].filter((item) => Boolean(academy.facilities?.[item.key]));
	const visibleRoster = showAllRoster ? publicMembers : publicMembers.slice(0, 4);
	const sectionTabs = [
		{
			id: "programs",
			label: isHi ? "प्रोग्राम" : "Programs",
			icon: Trophy
		},
		{
			id: "roster",
			label: isHi ? "रोस्टर" : "Roster",
			icon: Users
		},
		{
			id: "fees",
			label: isHi ? "फीस" : "Fees",
			icon: IndianRupee
		},
		{
			id: "facilities",
			label: isHi ? "सुविधाएं" : "Facilities",
			icon: Building2
		},
		{
			id: "about",
			label: isHi ? "परिचय" : "About",
			icon: Info
		}
	];
	const gameWiseSports = (academy.sports || []).filter((sp) => sp.feeMode && sp.feeMode !== "inherit");
	const hasGeneralFees = Boolean(f && f.feeDisplayMode !== "contact" && (f.monthlyFee != null || f.quarterlyFee != null || f.annualFee != null || f.admissionFee != null));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full max-w-5xl mx-auto px-3 sm:px-6 py-3 sm:py-6 space-y-4 sm:space-y-5 pb-12",
		children: [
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
			bookedTrialThread && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 font-medium",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-700 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "आपका ट्रायल अनुरोध अकादमी को भेज दिया गया है।" : `Trial request submitted for ${bookedTrialThread.trialBooking?.sportName || "Academy"} (${bookedTrialThread.trialBooking?.preferredDate || ""}).` })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: `/my-academy?tab=enquiries&thread=${encodeURIComponent(bookedTrialThread.id)}`,
					className: "min-h-[36px] inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold shrink-0",
					children: isHi ? "स्थिति देखें" : "Track in Enquiry Inbox"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-white border border-slate-200/85 rounded-[22px] overflow-hidden shadow-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative aspect-[2.35/1] sm:aspect-[16/6] bg-slate-900 overflow-hidden",
					onMouseEnter: () => setGalleryPaused(true),
					onMouseLeave: () => setGalleryPaused(false),
					onTouchStart: () => setGalleryPaused(true),
					onTouchEnd: () => setGalleryPaused(false),
					children: [gallery.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaGalleryCarousel, {
						items: gallery.map((img, i) => ({
							type: "image",
							url: img.url,
							caption: `${academy.name} photo ${i + 1}`
						})),
						activeIndex: activeImgIdx,
						onIndexChange: setActiveImgIdx,
						title: academy.name,
						variant: "academy",
						imageVariant: "academy",
						containerClassName: "w-full h-full",
						slideClassName: "w-full h-full",
						imageClassName: "w-full h-full object-cover",
						imageMaxWidth: 1080,
						showCounterBadge: gallery.length > 1,
						counterBadgePositionClassName: "top-3 left-3",
						onImageTap: (i) => setLightboxIdx(i)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setLightboxIdx(activeImgIdx),
						"aria-label": "Open image in full size",
						className: "absolute top-3 right-3 z-10 w-9 h-9 rounded-xl bg-slate-950/60 hover:bg-slate-950/80 text-white inline-flex items-center justify-center backdrop-blur-xs transition-colors",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-4 h-4" })
					})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-full h-full bg-gradient-to-br from-[#0B172F] via-[#13294B] to-[#0B6E4F] flex items-center justify-center text-white/30",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-14 h-14" })
					}), canEditCover && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: coverMenuRef,
						className: "absolute bottom-3 right-3 z-20",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: coverFileInputRef,
								type: "file",
								accept: "image/*",
								className: "hidden",
								onChange: handleCoverFileInput
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: coverCameraInputRef,
								type: "file",
								accept: "image/*",
								capture: "environment",
								className: "hidden",
								onChange: handleCoverFileInput
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: uploadingCover,
								onClick: () => setCoverMenuOpen((v) => !v),
								className: "inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-xl bg-slate-950/65 hover:bg-slate-950/85 text-white text-xs font-semibold border border-white/20 backdrop-blur-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60",
								children: [uploadingCover ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingCover ? isHi ? "अपलोड हो रहा है..." : "Uploading..." : academy.coverImageUrl ? isHi ? "कवर बदलें" : "Edit Cover" : isHi ? "कवर जोड़ें" : "Add Cover" })]
							}),
							coverMenuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute right-0 bottom-full mb-1.5 w-48 rounded-2xl bg-white border border-slate-200/90 shadow-xl py-1.5 overflow-hidden text-slate-800",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleNativeCoverPick("CAMERA"),
										className: "w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "कैमरा से लें" : "Take Photo" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleNativeCoverPick("PHOTOS"),
										className: "w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-4 h-4 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "गैलरी से अपलोड करें" : "Upload from Gallery" })]
									}),
									academy.coverImageUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setCoverMenuOpen(false);
											setLightboxIdx(0);
										},
										className: "w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "w-4 h-4 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "कवर देखें" : "View Cover" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleRemoveCoverPhoto(),
										className: "w-full px-3.5 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer border-t border-slate-100 mt-1 pt-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "कवर हटाएं" : "Remove Cover" })]
									})] })
								]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-3.5 sm:px-6 pb-4 sm:pb-5 space-y-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 sm:gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative -mt-11 sm:-mt-14 w-[92px] h-[92px] sm:w-[116px] sm:h-[116px] rounded-2xl border-4 border-white shadow-md bg-slate-900 overflow-hidden shrink-0 z-10",
								children: heroAvatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: heroAvatarUrl,
									name: academy.name,
									alt: academy.name,
									variant: "academy",
									maxWidth: 280,
									showSkeleton: false,
									className: "w-full h-full",
									imgClassName: "w-full h-full object-cover object-top",
									fallbackClassName: "bg-slate-900 text-white/60"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B172F] to-[#1E3A5F] text-white/80",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-9 h-9" })
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1 pt-2 sm:pt-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
												className: "font-display text-lg sm:text-2xl font-extrabold text-[#0B172F] leading-tight truncate",
												children: academy.name
											}), academy.approvalStatus === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-5 h-5 text-white fill-blue-500 shrink-0" })]
										}), typeof academy.viewsCount === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-slate-600 shrink-0 pt-0.5 tabular-nums whitespace-nowrap",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-slate-500" }),
												academy.viewsCount,
												" ",
												isHi ? "व्यूज़" : "views"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs sm:text-sm text-slate-600 line-clamp-2 mt-0.5",
										children: tagline
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold border ${academy.admissionOpen ? "bg-emerald-50 border-emerald-200/80 text-emerald-700" : "bg-slate-100 border-slate-200 text-slate-600"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "w-3.5 h-3.5" }), academy.admissionOpen ? isHi ? "प्रवेश खुले" : "Admissions Open" : isHi ? "प्रवेश बंद" : "Admissions Closed"]
										}), academy.approvalStatus === "APPROVED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] sm:text-xs font-bold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-amber-600" }), isHi ? "सत्यापित अकादमी" : "Verified Academy"]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] sm:text-xs font-bold",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5" }), isHi ? "सत्यापन लंबित" : "Under Review"]
										})]
									})
								]
							})]
						}),
						gallery.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"data-no-swipe": "true",
							className: "flex gap-2 overflow-x-auto pb-0.5 no-scrollbar",
							children: gallery.map((img, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => scrollToSlide(i),
								className: `w-16 sm:w-20 shrink-0 aspect-video rounded-lg overflow-hidden border-2 transition-all ${activeImgIdx === i ? "border-[#FF6B00] opacity-100" : "border-transparent opacity-70 hover:opacity-100"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: img.url,
									alt: `${academy.name} ${i + 1}`,
									variant: "academy",
									fallbackMode: "icon",
									maxWidth: 200,
									showSkeleton: false,
									className: "w-full h-full",
									imgClassName: "w-full h-full object-cover",
									fallbackClassName: "bg-slate-800 text-white/40"
								})
							}, i))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 text-xs sm:text-sm text-slate-700 pt-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: buildAcademyMapUrl(academy),
								target: "_blank",
								rel: "noopener noreferrer",
								title: isHi ? "Google Maps में स्थान खोलें" : "Open academy location in Google Maps",
								className: "flex items-start gap-2 hover:text-[#EA580C] transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-4 h-4 text-slate-500 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "leading-snug",
									children: [
										academy.fullAddress,
										academy.city,
										academy.state,
										academy.country
									].filter(Boolean).join(", ")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-x-2.5 gap-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: `tel:${academy.contactMobile}`,
										className: "inline-flex items-center gap-1.5 hover:text-[#EA580C] font-medium tabular-nums",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "w-3.5 h-3.5 text-slate-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: academy.contactMobile })]
									}),
									academy.contactEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-300",
										children: "|"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: `mailto:${academy.contactEmail}`,
										className: "inline-flex items-center gap-1.5 hover:text-[#EA580C] break-all",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "w-3.5 h-3.5 text-slate-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: academy.contactEmail })]
									})] }),
									academy.websiteUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-300",
										children: "|"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: academy.websiteUrl,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "inline-flex items-center gap-1.5 text-emerald-700 hover:underline truncate max-w-full",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: academy.websiteUrl
										})]
									})] })
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-5 gap-2 pt-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleBookmark,
									className: `min-h-[58px] rounded-xl border flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors ${bookmarked ? "bg-amber-50 border-amber-300 text-amber-800" : "bg-white border-slate-200/90 text-[#0B172F] hover:bg-slate-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: `w-4 h-4 ${bookmarked ? "fill-current" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-full",
										children: bookmarked ? isHi ? "सहेजा" : "Saved" : isHi ? "सहेजें" : "Save"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setCopied(false);
										setShareOpen(true);
									},
									className: "min-h-[58px] rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-[#0B172F] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-full",
										children: isHi ? "शेयर" : "Share"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: buildAcademyMapUrl(academy),
									target: "_blank",
									rel: "noopener noreferrer",
									className: "min-h-[58px] rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-[#0B172F] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-full",
										children: isHi ? "दिशा" : "Directions"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setReportOpen(true),
									className: "min-h-[58px] rounded-xl border border-slate-200/90 bg-white hover:bg-red-50/60 hover:text-red-600 text-[#0B172F] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-full",
										children: isHi ? "रिपोर्ट" : "Report"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openEnquiryDrawer(),
									className: "min-h-[58px] rounded-xl border border-orange-200 bg-[#FFF3EB] hover:bg-orange-100 text-[#EA580C] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-bold transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-full",
										children: isHi ? "पूछताछ" : "Enquiry"
									})]
								})
							]
						}),
						academy.approvalStatus === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setTrialDefaultSport(academy.sports?.[0]?.sportName);
									setTrialOpen(true);
								},
								className: "w-full min-h-[48px] rounded-full bg-[#0B6E4F] hover:bg-[#095a41] text-white text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "ट्रायल बुक करें" : "Book Trial" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center",
								children: viewerConnStatus === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-h-[36px] px-5 rounded-full bg-[#E9F9F0] border border-[#C6EED8] text-[#0B6E4F] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "जुड़े हुए सदस्य" : "Connected Member" })]
								}) : viewerConnStatus === "PENDING_OUTGOING" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-h-[36px] px-5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अनुरोध लंबित" : "Join Request Pending" })]
								}) : viewerConnStatus === "PENDING_INCOMING" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/my-player-id?tab=academies",
									className: "min-h-[40px] px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "निमंत्रण स्वीकार करें" : "Accept Academy Invite" })]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleOpenJoinAcademy,
									className: "min-h-[40px] px-5 rounded-full bg-[#0B172F] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अकादमी से जुड़ें" : "Join Academy" })]
								})
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				ref: tabNavRef,
				"aria-label": isHi ? "अकादमी अनुभाग" : "Academy sections",
				className: "sticky top-[calc(3rem+env(safe-area-inset-top,0px)+8px)] md:top-[calc(3.5rem+env(safe-area-inset-top,0px)+8px)] z-20 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-full p-1.5 shadow-sm flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x",
				children: sectionTabs.map((tab) => {
					const TabIcon = tab.icon;
					const active = activeSectionTab === tab.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						ref: (el) => {
							tabItemRefs.current[tab.id] = el;
						},
						type: "button",
						"aria-current": active ? "true" : void 0,
						onClick: () => scrollToSection(tab.id),
						className: `shrink-0 whitespace-nowrap min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${active ? "bg-[#FF6B00] text-white shadow-sm shadow-orange-600/20" : "text-[#0B172F] hover:bg-slate-100"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabIcon, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label })]
					}, tab.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: joinOpen,
				onClose: () => setJoinOpen(false),
				title: isHi ? `${academy.name} से जुड़ें` : `Join ${academy.name}`,
				subtitle: isHi ? "अकादमी मालिक या प्रबंधक की समीक्षा के लिए जुड़ने का अनुरोध भेजें।" : "Send an affiliation request using your Verified Player ID.",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleJoinSubmit,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: isHi ? "संदेश (वैकल्पिक)" : "Message to Academy (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						maxLength: 500,
						value: joinMessage,
						onChange: (e) => setJoinMessage(e.target.value),
						placeholder: isHi ? "अपना खेल, आयु वर्ग या बैच रुचि बताएं..." : "Share your sport, age category, or preferred batch...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setJoinOpen(false),
							className: "min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50",
							children: isHi ? "रद्द करें" : "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: joinBusy,
							className: "min-h-[44px] px-5 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60",
							children: joinBusy ? isHi ? "भेजा जा रहा है..." : "Submitting..." : isHi ? "अनुरोध भेजें" : "Request to Join"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "academy-programs",
				className: "scroll-mt-32 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 px-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-1 h-5 rounded-full bg-[#FF6B00] shrink-0",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg sm:text-xl font-extrabold text-[#0B172F]",
						children: isHi ? `खेल प्रोग्राम (${academy.sports?.length || 0})` : `Sports Programs (${academy.sports?.length || 0})`
					})]
				}), !academy.sports || academy.sports.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "bg-white border border-slate-200/85 rounded-2xl p-5 text-sm text-slate-600 shadow-xs",
					children: isHi ? "बैच समय और खेलों की जानकारी के लिए एडमिशन पूछताछ द्वारा अकादमी से संपर्क करें।" : "Contact academy via Admission Enquiry for batch timings and sports offered."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
					children: academy.sports.map((sp, i) => {
						const batchOut = [];
						for (const gb of sp.genderBatches || []) {
							const s = String(gb || "").trim();
							if (s === "Mixed" || s === "All") batchOut.push("Boys", "Girls");
							else if (s) batchOut.push(s);
						}
						const cleanBatches = Array.from(new Set(batchOut));
						const hasCustomSportFee = sp.feeMode && sp.feeMode !== "inherit";
						const feeStripText = sp.feeMode === "contact" || !hasCustomSportFee && (!f || f.feeDisplayMode === "contact") ? isHi ? `फीस: ${sp.sportName} बैच फीस के लिए अकादमी से संपर्क करें` : `Fee: Contact academy for ${sp.sportName} batch fees` : hasCustomSportFee && sp.monthlyFee != null ? `${isHi ? "फीस:" : "Fee:"} ${sp.feeMode === "starting" ? isHi ? "शुरुआत " : "From " : ""}₹${sp.monthlyFee.toLocaleString("en-IN")}${isHi ? "/माह" : "/mo"}` : f?.monthlyFee != null ? `${isHi ? "फीस:" : "Fee:"} ${f.feeDisplayMode === "starting" ? isHi ? "शुरुआत " : "From " : ""}₹${f.monthlyFee.toLocaleString("en-IN")}${isHi ? "/माह" : "/mo"}` : isHi ? `फीस: ${sp.sportName} बैच फीस के लिए संपर्क करें` : `Fee: Contact academy for ${sp.sportName} batch fees`;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "w-8 h-8 rounded-xl bg-orange-50 border border-orange-100 inline-flex items-center justify-center shrink-0",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-[#FF6B00]" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-display text-lg font-extrabold text-[#0B172F] truncate",
											children: sp.sportName
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "shrink-0 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-100 text-[#EA580C] text-[11px] font-bold",
										children: hasCustomSportFee && sp.feeMode !== "contact" && sp.monthlyFee != null ? `${sp.feeMode === "starting" ? isHi ? "शुरुआत " : "From " : ""}₹${sp.monthlyFee.toLocaleString("en-IN")}${isHi ? "/माह" : "/mo"}` : isHi ? "1 प्रोग्राम" : "1 Program"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-[#FFF4EC] border border-[#FDE2CE] rounded-xl p-2.5 sm:p-3 grid grid-cols-3 gap-1.5 sm:gap-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1 text-[10.5px] sm:text-[11px] font-extrabold text-[#0B172F] whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartNoAxesColumn, { className: "w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्तर" : "Levels" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-700 leading-snug mt-1 break-words",
												children: sp.skillLevels?.length ? sp.skillLevels.join(", ") : isHi ? "सभी स्तर" : "All Levels"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 border-l border-[#F6D5BC] pl-2 sm:pl-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1 text-[10.5px] sm:text-[11px] font-extrabold text-[#0B172F] whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "आयु वर्ग" : "Age Groups" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-700 leading-snug mt-1 break-words",
												children: sp.ageGroups?.length ? sp.ageGroups.join(", ") : isHi ? "सभी आयु" : "Open Age"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 border-l border-[#F6D5BC] pl-2 sm:pl-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1 text-[10.5px] sm:text-[11px] font-extrabold text-[#0B172F] whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "बैच" : "Batches" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-700 leading-snug mt-1 break-words",
												children: cleanBatches.length ? cleanBatches.join(", ") : isHi ? "उपलब्ध" : "Available"
											})]
										})
									]
								}),
								(sp.trainingDays || sp.trainingTimings) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2 text-xs text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-[#0B172F] shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-[#0B172F]",
											children: isHi ? "समय:" : "Schedule:"
										}),
										" ",
										[sp.trainingDays, sp.trainingTimings].filter(Boolean).join(" • ")
									] })]
								}),
								(() => {
									const isContactFee = sp.feeMode === "contact" || !hasCustomSportFee && (!f || f.feeDisplayMode === "contact") || !hasCustomSportFee && f?.monthlyFee == null;
									const inner = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Coins, { className: "w-4 h-4 text-amber-600 shrink-0 mt-0.5" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 flex-1 space-y-0.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: feeStripText }),
												hasCustomSportFee && sp.feeMode !== "contact" && (sp.admissionFee != null || sp.quarterlyFee != null || sp.annualFee != null) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-[11px] font-semibold text-amber-900/80 flex flex-wrap gap-x-2.5 tabular-nums",
													children: [
														sp.admissionFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															isHi ? "प्रवेश:" : "Adm:",
															" ₹",
															sp.admissionFee.toLocaleString("en-IN")
														] }),
														sp.quarterlyFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															isHi ? "त्रैमासिक:" : "Qtr:",
															" ₹",
															sp.quarterlyFee.toLocaleString("en-IN")
														] }),
														sp.annualFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															isHi ? "वार्षिक:" : "Annual:",
															" ₹",
															sp.annualFee.toLocaleString("en-IN")
														] })
													]
												}),
												sp.feeNotes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[11px] font-normal text-amber-900/75",
													children: sp.feeNotes
												})
											]
										}),
										isContactFee && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 text-amber-700 shrink-0 self-center" })
									] });
									return isContactFee ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => openFeeEnquiry(sp.sportName),
										className: "w-full text-left bg-[#FFF7E6] hover:bg-[#FFEFCE] border border-[#FDE6B8] rounded-xl px-3 py-2.5 text-xs font-bold text-[#A14D07] flex items-start gap-2 transition-colors active:scale-[0.99]",
										children: inner
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "bg-[#FFF7E6] border border-[#FDE6B8] rounded-xl px-3 py-2 text-xs font-bold text-[#A14D07] flex items-start gap-2",
										children: inner
									});
								})(),
								academy.approvalStatus === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setTrialDefaultSport(sp.sportName);
										setTrialOpen(true);
									},
									className: "w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-white hover:bg-orange-50 border border-[#FF6B00] text-sm font-extrabold text-[#EA580C] transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `${sp.sportName} ट्रायल बुक करें` : `Book ${sp.sportName} Trial` })]
								})
							]
						}, i);
					})
				})]
			}),
			academy.coaches && academy.coaches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "font-display text-base sm:text-lg font-extrabold text-[#0B172F] flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-5 h-5 text-[#FF6B00]" }), isHi ? `कोचिंग स्टाफ (${academy.coaches.length})` : `Coaching Staff (${academy.coaches.length})`]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
					children: academy.coaches.map((c, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
							src: c.photoUrl,
							name: c.name,
							alt: c.name,
							variant: "avatar",
							maxWidth: 160,
							showSkeleton: false,
							className: "w-12 h-12 rounded-xl border border-slate-200 shrink-0 text-sm font-bold",
							imgClassName: "w-full h-full object-cover object-top",
							fallbackClassName: "bg-emerald-100 text-emerald-800"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1 space-y-0.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-bold text-sm text-[#0B172F] truncate",
									children: c.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-semibold text-emerald-700",
									children: [c.role || "Coach", c.sportName].filter(Boolean).join(" · ")
								}),
								(c.experienceYears != null || c.qualifications) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs text-slate-500",
									children: [c.experienceYears != null ? `${c.experienceYears}+ yrs exp` : "", c.qualifications || ""].filter(Boolean).join(" · ")
								}),
								c.achievements && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-0.5 flex items-start gap-1.5 text-xs text-amber-800 font-medium",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: c.achievements })]
								})
							]
						})]
					}, idx))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "academy-roster",
				className: "scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-base sm:text-lg font-extrabold text-[#0B172F] flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: isHi ? `सत्यापित खिलाड़ी व रोस्टर (${publicMembers.length})` : `Verified Athletes & Roster (${publicMembers.length})`
						})]
					}), publicMembers.length > 4 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowAllRoster((prev) => !prev),
						className: "shrink-0 text-xs sm:text-sm font-bold text-[#EA580C] hover:text-orange-700 inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAllRoster ? isHi ? "कम देखें" : "Show Less" : isHi ? "सभी देखें" : "View All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "→"
						})]
					})]
				}), publicMembers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-5 text-center text-xs sm:text-sm text-slate-500",
					children: isHi ? "अभी कोई सत्यापित सदस्य सार्वजनिक रोस्टर में नहीं जुड़ा है।" : "No verified athletes linked to this academy roster yet."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-xl border border-slate-200/85 divide-y divide-slate-100 overflow-hidden",
					children: visibleRoster.map((m) => {
						const playerHref = m.uniquePlayerId ? `/players/id/${encodeURIComponent(m.uniquePlayerId)}` : m.playerProfileId ? `/players/id/${encodeURIComponent(m.playerProfileId)}` : null;
						const row = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 sm:p-3.5 flex items-center gap-3 hover:bg-slate-50/90 transition-colors",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: m.profilePhotoUrl,
									name: m.fullName || "Member",
									alt: m.fullName || "Member",
									variant: "avatar",
									maxWidth: 140,
									showSkeleton: false,
									className: "w-12 h-12 rounded-xl border border-slate-200/80 shrink-0 text-xs font-bold overflow-hidden",
									imgClassName: "w-full h-full object-cover object-top",
									fallbackClassName: "bg-emerald-100 text-emerald-800"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-extrabold text-sm sm:text-[15px] text-[#0B172F] truncate",
											children: m.fullName
										}), m.isVerifiedPlayer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-white fill-emerald-600 shrink-0" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-600 mt-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold uppercase tracking-wide text-slate-600",
												children: m.roleInAcademy
											}),
											m.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-300",
												children: "•"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-bold text-[#0B6E4F]",
												children: m.uniquePlayerId
											})] }),
											m.joinedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-300",
												children: "•"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: new Date(m.joinedAt).toLocaleDateString("en-IN", {
												month: "short",
												year: "numeric"
											}) })] })
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 text-slate-400 shrink-0" })
							]
						});
						return playerHref ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: playerHref,
							className: "block",
							children: row
						}, m.id) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: row }, m.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "academy-fees",
				className: "scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-[#EEF0FF] rounded-xl px-3.5 py-2.5 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "w-5 h-5 text-[#0B6E4F] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base sm:text-lg font-extrabold text-[#0B172F]",
							children: isHi ? "शुल्क संरचना" : "Fee Structure"
						})]
					}),
					hasGeneralFees && f ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
						className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs sm:text-sm",
						children: [
							f.monthlyFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-semibold text-slate-500",
									children: isHi ? "मासिक शुल्क" : "Monthly Fee"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
									className: "font-extrabold text-[#0B172F] tabular-nums mt-0.5",
									children: [
										f.feeDisplayMode === "starting" ? isHi ? "शुरुआत " : "From " : "",
										"₹",
										f.monthlyFee.toLocaleString("en-IN")
									]
								})]
							}),
							f.quarterlyFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-semibold text-slate-500",
									children: isHi ? "त्रैमासिक" : "Quarterly"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
									className: "font-extrabold text-[#0B172F] tabular-nums mt-0.5",
									children: ["₹", f.quarterlyFee.toLocaleString("en-IN")]
								})]
							}),
							f.annualFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-semibold text-slate-500",
									children: isHi ? "वार्षिक शुल्क" : "Annual Fee"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
									className: "font-extrabold text-[#0B172F] tabular-nums mt-0.5",
									children: ["₹", f.annualFee.toLocaleString("en-IN")]
								})]
							}),
							f.admissionFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-[11px] font-semibold text-slate-500",
									children: isHi ? "प्रवेश शुल्क" : "Admission"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
									className: "font-extrabold text-[#0B172F] tabular-nums mt-0.5",
									children: ["₹", f.admissionFee.toLocaleString("en-IN")]
								})]
							})
						]
					}) : gameWiseSports.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => openFeeEnquiry(),
						className: "w-full text-left bg-[#F4F5FF] hover:bg-[#ECEEFF] border border-[#E0E4FF] rounded-xl p-3.5 flex items-center gap-3 transition-colors active:scale-[0.99]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptText, { className: "w-5 h-5 text-indigo-600 shrink-0" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-0 flex-1 text-sm font-semibold text-[#0B172F]",
								children: isHi ? "विस्तृत बैच और मौसमी फीस के लिए सीधे अकादमी से संपर्क करें।" : "Contact academy directly for detailed batch and seasonal fees."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 text-slate-500 shrink-0" })
						]
					}),
					gameWiseSports.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-extrabold text-[#0B172F] px-0.5",
							children: isHi ? "खेल अनुसार शुल्क" : "Game-Wise Fees"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: gameWiseSports.map((sp, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									if (sp.feeMode === "contact") openFeeEnquiry(sp.sportName);
									else if (academy.approvalStatus === "APPROVED") {
										setTrialDefaultSport(sp.sportName);
										setTrialOpen(true);
									} else openFeeEnquiry(sp.sportName);
								},
								className: "w-full text-left bg-[#F4F5FF] hover:bg-[#ECEEFF] border border-[#E0E4FF] rounded-xl p-3.5 flex items-center gap-3 transition-colors active:scale-[0.99]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptText, { className: "w-5 h-5 text-indigo-600 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-extrabold text-sm text-[#0B172F] truncate",
												children: sp.sportName
											}),
											sp.feeMode === "contact" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-slate-600 mt-0.5",
												children: isHi ? `${sp.sportName} फीस के लिए अकादमी से संपर्क करें` : `Contact academy for ${sp.sportName} fee`
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-slate-700 mt-0.5 tabular-nums",
												children: [
													sp.admissionFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														isHi ? "प्रवेश:" : "Adm:",
														" ₹",
														sp.admissionFee.toLocaleString("en-IN")
													] }),
													sp.monthlyFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-bold text-[#0B6E4F]",
														children: [
															sp.feeMode === "starting" ? isHi ? "शुरुआत " : "From " : "",
															"₹",
															sp.monthlyFee.toLocaleString("en-IN"),
															isHi ? "/माह" : "/mo"
														]
													}),
													sp.quarterlyFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"₹",
														sp.quarterlyFee.toLocaleString("en-IN"),
														isHi ? "/तिमाही" : "/qtr"
													] }),
													sp.annualFee != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"₹",
														sp.annualFee.toLocaleString("en-IN"),
														isHi ? "/वर्ष" : "/yr"
													] })
												]
											}),
											sp.feeNotes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] text-slate-500 mt-0.5",
												children: sp.feeNotes
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 text-slate-500 shrink-0" })
								]
							}, `fee-${idx}`))
						})]
					}),
					(f?.trialClassAvailable || f?.freeTrialAvailable) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-xs font-bold text-[#0B6E4F] bg-[#E9F9F0] border border-[#C6EED8] rounded-xl px-3 py-2 inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: f.freeTrialAvailable ? isHi ? "निःशुल्क ट्रायल क्लास उपलब्ध" : "Free Trial Class Available" : isHi ? "ट्रायल सत्र उपलब्ध" : "Trial Sessions Available" })]
					}),
					f?.scholarshipInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-slate-600 px-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: isHi ? "छात्रवृत्ति:" : "Scholarship:" }),
							" ",
							f.scholarshipInfo
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "academy-facilities",
				className: "scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "bg-[#E9F9F0] rounded-xl px-3.5 py-2.5 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-5 h-5 text-[#0B6E4F] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-base sm:text-lg font-extrabold text-[#0B172F]",
							children: isHi ? "सुविधाएं" : "Facilities"
						})]
					}),
					activeFacilities.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-600 px-1",
						children: isHi ? "सुविधाओं की जानकारी के लिए अकादमी से संपर्क करें।" : "Contact academy for facility details."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5",
						children: activeFacilities.map((fac) => {
							const FacIcon = fac.icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative rounded-xl border border-[#C6EED8] bg-white px-3 py-3 flex items-center gap-2 min-h-[48px]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FacIcon, { className: "w-4 h-4 text-[#0B6E4F] shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-bold text-[#0B172F] leading-tight pr-2",
										children: isHi ? fac.labelHi : fac.label
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600 bg-white rounded-full absolute -bottom-1 -right-1" })
								]
							}, fac.key);
						})
					}),
					academy.facilities?.hostelAvailable && academy.hostelDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 bg-sky-50 border border-sky-200 rounded-xl p-3.5 space-y-1.5 text-xs text-sky-950",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-bold flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "w-4 h-4 text-sky-700" }), isHi ? "आवासीय हॉस्टल विवरण" : "Residential Hostel Details"]
							}),
							academy.hostelDetails.separateBoysGirls && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: isHi ? "लड़कों व लड़कियों के लिए अलग हॉस्टल ब्लॉक" : "Separate Boys & Girls Hostel Blocks" }),
							academy.hostelDetails.hostelFee !== null && academy.hostelDetails.hostelFee !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								isHi ? "हॉस्टल शुल्क:" : "Hostel Fee:",
								" ₹",
								academy.hostelDetails.hostelFee.toLocaleString("en-IN"),
								isHi ? "/माह" : "/mo"
							] }),
							academy.hostelDetails.foodCharges !== null && academy.hostelDetails.foodCharges !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								isHi ? "मेस शुल्क:" : "Mess Charges:",
								" ₹",
								academy.hostelDetails.foodCharges.toLocaleString("en-IN"),
								isHi ? "/माह" : "/mo"
							] }),
							academy.hostelDetails.roomSharingInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								isHi ? "कमरे:" : "Rooms:",
								" ",
								academy.hostelDetails.roomSharingInfo
							] }),
							academy.hostelDetails.detailsText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sky-900/90 pt-1",
								children: academy.hostelDetails.detailsText
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "academy-about",
				className: "scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-xs",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-base sm:text-lg font-extrabold text-[#0B172F] flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "w-5 h-5 text-[#0B172F] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अकादमी के बारे में" : "About Academy" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-slate-700 leading-relaxed whitespace-pre-line",
						children: aboutText
					}),
					academy.establishmentYear && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-semibold text-slate-500 pt-1",
						children: [
							isHi ? "स्थापना वर्ष:" : "Established:",
							" ",
							academy.establishmentYear
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: chatOpen,
				onClose: () => setChatOpen(false),
				title: isHi ? `${academy.name} से पूछताछ करें` : `Enquire with ${academy.name}`,
				subtitle: isHi ? "अकादमी मालिक के साथ रीयल-टाइम 1:1 प्रवेश चैट" : "Real-time 1:1 admission chat directly with the academy owner",
				maxWidthClass: "max-w-xl",
				children: !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center py-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-10 h-10 text-[#EA580C] mx-auto" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-600",
							children: isHi ? "इस अकादमी के साथ लाइव प्रवेश चैट शुरू करने के लिए साइन इन करें।" : "Please sign in to start a direct live admission chat with this academy."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login",
							className: "inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold",
							children: isHi ? "मैसेज करने के लिए साइन इन करें" : "Sign In to Message Academy"
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col h-[60vh] max-h-[520px]",
					children: [
						!chatThread && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2.5 pb-3 border-b border-slate-100 mb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: sportInterest,
								onChange: (e) => setSportInterest(e.target.value),
								placeholder: isHi ? "रुचि का खेल (जैसे क्रिकेट)" : "Sport Interest (e.g. Cricket)",
								className: "min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: ageGroup,
								onChange: (e) => setAgeGroup(e.target.value),
								placeholder: isHi ? "आयु वर्ग (जैसे U-16)" : "Player Age / Category (e.g. U-16)",
								className: "min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 overflow-y-auto space-y-3 pr-1",
							children: [chatLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-xs text-slate-500 text-center py-8",
								children: isHi ? "पूछताछ वार्तालाप लोड हो रहा है..." : "Loading enquiry conversation..."
							}) : chatMessages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 text-center",
								children: isHi ? "नीचे बैच समय, हॉस्टल, ट्रायल तिथियां या फीस के बारे में पूछें। उत्तर रीयल-टाइम में मिलेंगे!" : "Ask about batch timings, hostel availability, trial dates, or fees below. Replies arrive live in real time!"
							}) : chatMessages.map((msg) => {
								const isMine = msg.senderUserId === customerUser.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `flex flex-col max-w-[82%] ${isMine ? "ml-auto items-end" : "mr-auto items-start"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `px-3.5 py-2.5 rounded-2xl text-sm ${isMine ? "bg-slate-900 text-white rounded-br-xs" : "bg-emerald-50 text-slate-900 border border-emerald-200 rounded-bl-xs"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-[10px] opacity-70 font-semibold mb-0.5",
											children: [
												msg.senderName,
												" (",
												msg.senderRole === "ACADEMY_OWNER" ? isHi ? "अकादमी" : "Academy" : isHi ? "आप" : "You",
												")"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "whitespace-pre-wrap leading-relaxed",
											children: msg.message
										})]
									})
								}, msg.id);
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: chatEndRef })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSendChat,
							className: "pt-3 mt-3 border-t border-slate-200 flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: chatInputRef,
								type: "text",
								value: messageInput,
								onChange: (e) => setMessageInput(e.target.value),
								placeholder: isHi ? "अपना प्रवेश प्रश्न लिखें..." : "Write your admission question...",
								className: "flex-1 min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: sendingMsg || !messageInput.trim(),
								className: "min-h-[42px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "भेजें" : "Send" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: shareOpen,
				onClose: () => setShareOpen(false),
				title: isHi ? `${academy.name} शेयर करें` : `Share ${academy.name}`,
				subtitle: isHi ? "QR स्कैन करें या पब्लिक लिंक कॉपी करें" : "Scan QR or copy direct listing URL",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4 text-center",
					children: [
						qrUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: qrUrl,
							alt: "Academy QR",
							className: "w-48 h-48 mx-auto rounded-xl border border-slate-200"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: async () => {
								await navigator.clipboard.writeText(buildAcademyUrl(academy.id));
								setCopied(true);
								setTimeout(() => setCopied(false), 2e3);
							},
							className: "w-full min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold flex items-center justify-center gap-2",
							children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-4 h-4" }), copied ? isHi ? "लिंक कॉपी हुआ!" : "Link Copied!" : isHi ? "अकादमी लिंक कॉपी करें" : "Copy Public Academy Link"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								setShareOpen(false);
								setChatShareOpen(true);
							},
							className: "w-full min-h-[42px] px-4 py-2 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[#EA580C] text-sm font-bold flex items-center justify-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "चैट में भेजें" : "Send in Chat" })]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: reportOpen,
				onClose: () => setReportOpen(false),
				title: isHi ? "अकादमी लिस्टिंग की रिपोर्ट करें" : "Report Academy Listing",
				subtitle: isHi ? "MaidanLive निर्देशिका की जानकारी को सटीक और सुरक्षित रखने में मदद करें" : "Help keep MaidanLive directory details accurate and safe",
				maxWidthClass: "max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleReportSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "कारण" : "Reason"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: reportReason,
							onChange: (e) => setReportReason(e.target.value),
							className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "Incorrect Contact / Fee Info",
									children: isHi ? "गलत संपर्क / शुल्क जानकारी" : "Incorrect Contact / Fee Info"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "Closed / Permanently Shut Down",
									children: isHi ? "बंद हो चुकी अकादमी" : "Closed / Permanently Shut Down"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "Misleading Claims or Photos",
									children: isHi ? "भ्रामक दावे या फ़ोटो" : "Misleading Claims or Photos"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "Safety or Policy Concern",
									children: isHi ? "सुरक्षा या नीति संबंधी चिंता" : "Safety or Policy Concern"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "विवरण" : "Details"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							value: reportDetails,
							onChange: (e) => setReportDetails(e.target.value),
							placeholder: isHi ? "बताएं कि क्या समीक्षा की जानी चाहिए..." : "Explain what needs review...",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: reporting,
							className: "w-full min-h-[42px] rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold",
							children: reporting ? isHi ? "सबमिट हो रहा है..." : "Submitting..." : isHi ? "रिपोर्ट सबमिट करें" : "Submit Report"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaLightboxModal, {
				open: lightboxIdx !== null && gallery.length > 0,
				items: gallery.map((img, i) => ({
					url: img.url,
					caption: `${academy.name} photo ${i + 1}`
				})),
				initialIndex: lightboxIdx ?? 0,
				title: academy.name,
				onClose: () => setLightboxIdx(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareContentModal, {
				open: chatShareOpen,
				onClose: () => setChatShareOpen(false),
				payload: {
					mode: "academy",
					academyId: academy.id,
					name: academy.name,
					city: academy.city
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookTrialModal, {
				open: trialOpen,
				academy,
				defaultSportName: trialDefaultSport,
				onClose: () => setTrialOpen(false),
				onBooked: (thread) => {
					setBookedTrialThread(thread);
					setSuccess(isHi ? "आपका ट्रायल अनुरोध सफलतापूर्वक भेजा गया!" : "Trial request sent! You can message the academy anytime from your inbox.");
					qc.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageCropEditModal, {
				open: Boolean(pendingCoverFile),
				file: pendingCoverFile,
				title: isHi ? "अकादमी कवर क्रॉप व रीसाइज़ करें" : "Crop & Resize Academy Cover",
				defaultAspect: "2.5:1",
				allowedAspects: [
					"original",
					"16:9",
					"1.91:1",
					"2:1",
					"2.5:1",
					"3:1",
					"4:3"
				],
				showSizeSelector: true,
				applyButtonLabel: isHi ? "कवर सेव करें" : "Save Cover",
				onCancel: () => setPendingCoverFile(null),
				onApply: (editedFile) => void handleSaveCroppedCover(editedFile)
			})
		]
	});
}
export { AcademyDetailPage };
