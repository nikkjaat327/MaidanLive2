import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AcademyGrowthPanel } from '../../components/academies/AcademyGrowthPanel.tsx';
import QRCode from 'qrcode';
import {
  Award,
  BadgeCheck,
  BarChart2,
  BedDouble,
  Bookmark,
  Building2,
  Calendar,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Dumbbell,
  Eye,
  Flag,
  Globe,
  GraduationCap,
  HeartPulse,
  ImagePlus,
  IndianRupee,
  Info,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  Phone,
  ReceiptText,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Shirt,
  Trash2,
  Trees,
  Trophy,
  UserPlus,
  Users,
  Utensils,
  Waves,
  Bus,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import {
  AcademyData,
  AcademyEnquiryMessage,
  AcademyEnquiryThread,
  AcademyFacilities,
  AcademyMembershipData,
} from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { CopyButton } from '../../components/common/CopyButton.tsx';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { AppImage } from '../../components/common/AppImage.tsx';
import { MediaGalleryCarousel } from '../../components/community/MediaGalleryCarousel.tsx';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
import { ImageCropEditModal } from '../../components/community/ImageCropEditModal.tsx';
import { authService } from '../../services/auth/authService.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { buildAcademyUrl } from '../../utils/shareUrl.ts';
import { buildAcademyMapUrl } from '../../utils/mapLink.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import {
  useAcademyBookmarksQuery,
  useAcademyDetailQuery,
} from '../../hooks/queries/useEngagementQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useUndoToast } from '../../context/UndoToastContext.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import { BookTrialModal } from '../../components/academies/BookTrialModal.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
  isPlayerIdRequiredApiError,
} from '../../utils/playerIdGate.ts';
import { computeSmartTabScrollLeft } from '../../utils/smartTabScroll.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import { normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';
import { invalidateCachedImageUrl } from '../../utils/imageCache.ts';
import { InAppGalleryPickerModal } from '../../components/mediaPicker/InAppGalleryPickerModal.tsx';

type AcademySectionId = 'programs' | 'roster' | 'fees' | 'facilities' | 'about';
const ACADEMY_SECTION_IDS: AcademySectionId[] = [
  'programs',
  'roster',
  'fees',
  'facilities',
  'about',
];

export function AcademyDetailPage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const [searchParams] = useSearchParams();
  const enquiryParam = searchParams.get('enquiry');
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
  const [mutationError, setMutationError] = useState<string | null>(null);
  const error =
    mutationError ||
    (academyQuery.isError
      ? extractApiError(
          academyQuery.error,
          isHi ? 'स्पोर्ट्स अकादमी नहीं मिली।' : 'Sports academy not found.'
        )
      : null);
  const setError = setMutationError;

  const [success, setSuccess] = useState<string | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [coverGalleryOpen, setCoverGalleryOpen] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverMenuOpen, setCoverMenuOpen] = useState(false);
  const coverMenuRef = useRef<HTMLDivElement | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const coverCameraInputRef = useRef<HTMLInputElement | null>(null);
  const closeCoverMenu = useCallback(() => setCoverMenuOpen(false), []);
  useOutsideClick(coverMenuRef, coverMenuOpen, closeCoverMenu);
  const activeImgIdxRef = useRef<number>(0);
  activeImgIdxRef.current = activeImgIdx;
  const bookmarked = Boolean(customerUser && id && (bookmarksQuery.data || []).includes(id));
  const canEditCover = Boolean(
    academy?.canEditCover ||
      (customerUser &&
        (academy as (AcademyData & { ownerUserId?: string }) | null)?.ownerUserId ===
          customerUser.id)
  );

  // Share + QR Modal & Chat Forward Modal
  const [shareOpen, setShareOpen] = useState(false);
  const [chatShareOpen, setChatShareOpen] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  // Report Modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Incorrect Contact / Fee Info');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  // Real-time Enquiry Chat Drawer/Modal
  const [chatOpen, setChatOpen] = useState(false);
  const [chatThread, setChatThread] = useState<AcademyEnquiryThread | null>(null);
  const [chatMessages, setChatMessages] = useState<AcademyEnquiryMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [sportInterest, setSportInterest] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const chatThreadRef = useRef<AcademyEnquiryThread | null>(null);
  chatThreadRef.current = chatThread;
  const chatOpenRef = useRef<boolean>(false);
  chatOpenRef.current = chatOpen;
  const customerIdRef = useRef<string | undefined>(customerUser?.id);
  customerIdRef.current = customerUser?.id;

  // Academy Public Roster & Viewer Connection Status
  const [publicMembers, setPublicMembers] = useState<AcademyMembershipData[]>([]);
  const [viewerConnStatus, setViewerConnStatus] = useState<
    'NONE' | 'ACTIVE' | 'PENDING_OUTGOING' | 'PENDING_INCOMING'
  >('NONE');
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [trialOpen, setTrialOpen] = useState(false);
  const [trialDefaultSport, setTrialDefaultSport] = useState<string | undefined>(undefined);
  const [bookedTrialThread, setBookedTrialThread] = useState<AcademyEnquiryThread | null>(null);
  const [activeSectionTab, setActiveSectionTab] = useState<AcademySectionId>('programs');
  const [showAllRoster, setShowAllRoster] = useState(false);
  const tabNavRef = useRef<HTMLElement | null>(null);
  const tabItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const manualTabLockUntilRef = useRef<number>(0);

  const loadConnectionsState = useCallback(async () => {
    if (!id) return;
    try {
      const members = await academyService.getAcademyPublicMembers(id);
      setPublicMembers(members);
    } catch {
      setPublicMembers([]);
    }
    if (customerUser) {
      try {
        const myConn = await academyService.getMyConnections();
        if (myConn.memberships.some((m) => m.academyId === id && m.status === 'ACTIVE')) {
          setViewerConnStatus('ACTIVE');
        } else if (myConn.outgoingRequests.some((r) => r.academyId === id && r.status === 'PENDING')) {
          setViewerConnStatus('PENDING_OUTGOING');
        } else if (myConn.incomingInvitations.some((r) => r.academyId === id && r.status === 'PENDING')) {
          setViewerConnStatus('PENDING_INCOMING');
        } else {
          setViewerConnStatus('NONE');
        }
      } catch {
        setViewerConnStatus('NONE');
      }
    } else {
      setViewerConnStatus('NONE');
    }
  }, [id, customerUser]);

  useScrollRestoration(id ? `academy_detail:${id}` : undefined, { ready: !loading });

  useEffect(() => {
    setActiveImgIdx(0);
    if (academy?.sports?.length) {
      setSportInterest((prev) => prev || academy.sports[0].sportName);
    }
  }, [id, academy]);

  useEffect(() => {
    void loadConnectionsState();
  }, [loadConnectionsState]);

  useEffect(() => {
    if (!shareOpen || !academy) return;
    QRCode.toDataURL(buildAcademyUrl(academy.id), { width: 260, margin: 1 })
      .then((u) => setQrUrl(u))
      .catch(() => setQrUrl(''));
  }, [shareOpen, academy]);

  const openEnquiryDrawer = useCallback(
    async (preferredThreadId?: string) => {
      setChatOpen(true);
      if (!customerUser || !academy) return;
      setChatLoading(true);
      const targetThreadId =
        typeof preferredThreadId === 'string' ? preferredThreadId.trim() : '';
      try {
        if (targetThreadId) {
          const res = await academyService.getEnquiryMessages(targetThreadId);
          setChatThread(res.thread);
          setChatMessages(res.messages || []);
          await academyService.markEnquiryRead(targetThreadId).catch(() => {});
          window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
          return;
        }
        const mine = await academyService.listMyEnquiries();
        const existing =
          mine.sentThreads.find((t) => t.academyId === academy.id) ||
          mine.receivedThreads.find((t) => t.academyId === academy.id);
        if (existing) {
          const res = await academyService.getEnquiryMessages(existing.id);
          setChatThread(res.thread);
          setChatMessages(res.messages || []);
          await academyService.markEnquiryRead(existing.id).catch(() => {});
          window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        }
      } catch {
        // ignore initial thread lookup failure
      } finally {
        setChatLoading(false);
      }
    },
    [customerUser, academy]
  );

  const openFeeEnquiry = useCallback(
    (sportName?: string) => {
      if (!academy) return;
      const cleanSport = sportName?.trim() || '';
      const draft = cleanSport
        ? isHi
          ? `नमस्ते ${academy.name}, कृपया ${cleanSport} के लिए फीस संरचना और बैच समय की जानकारी साझा करें।`
          : `Hi ${academy.name}, could you please share the fee structure and batch details for ${cleanSport}?`
        : isHi
          ? `नमस्ते ${academy.name}, कृपया विस्तृत फीस संरचना और बैच समय की जानकारी साझा करें।`
          : `Hi ${academy.name}, could you please share the detailed fee structure and batch timings?`;

      if (cleanSport) {
        setSportInterest(cleanSport);
      }
      setMessageInput(draft);
      void openEnquiryDrawer();
      window.setTimeout(() => {
        const input = chatInputRef.current;
        if (input) {
          input.focus();
          const len = input.value.length;
          try {
            input.setSelectionRange(len, len);
          } catch {
            // ignore on browsers that disallow selection range
          }
        }
      }, 220);
    },
    [academy, isHi, openEnquiryDrawer]
  );

  // Auto-open chat modal if navigated via notification ?enquiry=<threadId>
  useEffect(() => {
    if (!enquiryParam || !customerUser || !academy) return;
    if (chatOpenRef.current && chatThreadRef.current?.id === enquiryParam) return;
    openEnquiryDrawer(enquiryParam);
  }, [enquiryParam, customerUser?.id, academy?.id, openEnquiryDrawer]);

  // Join dedicated enquiry thread room while chat modal is open, and resync on reconnect
  useEffect(() => {
    if (!customerUser || !chatOpen || !chatThread?.id) return;
    const threadId = chatThread.id;
    const socket = getSocketClient();
    let disposed = false;

    const joinThreadRoom = () => {
      authService.ensureFreshCustomerToken().then((freshToken) => {
        if (disposed) return;
        const tok = freshToken || authService.getCustomerToken();
        if (tok) {
          socket.emit('enquiry:join', { token: tok, threadId });
        }
      });
    };

    const resyncMessages = () => {
      academyService
        .getEnquiryMessages(threadId)
        .then((res) => {
          if (disposed || chatThreadRef.current?.id !== threadId) return;
          setChatThread(res.thread);
          setChatMessages(res.messages || []);
          academyService.markEnquiryRead(threadId).catch(() => {});
        })
        .catch(() => {});
    };

    joinThreadRoom();

    const onSocketReconnect = () => {
      joinThreadRoom();
      resyncMessages();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        joinThreadRoom();
        resyncMessages();
      }
    };

    socket.on('connect', onSocketReconnect);
    socket.io?.on?.('reconnect', onSocketReconnect);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      socket.off('connect', onSocketReconnect);
      socket.io?.off?.('reconnect', onSocketReconnect);
      document.removeEventListener('visibilitychange', onVisibility);
      socket.emit('enquiry:leave', { threadId });
    };
  }, [customerUser?.id, chatOpen, chatThread?.id]);

  // Listen for real-time incoming enquiry messages via Socket.IO bridge
  useEffect(() => {
    const onIncomingEnquiry = (ev: Event) => {
      const detail = (ev as CustomEvent).detail as {
        threadId?: string;
        academyId?: string;
        message?: AcademyEnquiryMessage;
        thread?: AcademyEnquiryThread;
      };
      if (!detail || (detail.academyId && detail.academyId !== id)) return;

      const currentThread = chatThreadRef.current;
      const uid = customerIdRef.current;

      if (!currentThread && detail.thread && uid && detail.thread.enquirerUserId === uid) {
        setChatThread(detail.thread);
        if (detail.message) {
          setChatMessages((prev) =>
            prev.some((m) => m.id === detail.message!.id) ? prev : [...prev, detail.message!]
          );
        }
        return;
      }

      if (currentThread && detail.threadId === currentThread.id && detail.message) {
        if (detail.thread) {
          setChatThread(detail.thread);
        }
        setChatMessages((prev) =>
          prev.some((m) => m.id === detail.message!.id) ? prev : [...prev, detail.message!]
        );
        if (chatOpenRef.current && detail.message.senderUserId !== uid) {
          academyService.markEnquiryRead(currentThread.id).catch(() => {});
          window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        }
      }
    };

    window.addEventListener('maidanlive:enquiry-message', onIncomingEnquiry);
    return () => window.removeEventListener('maidanlive:enquiry-message', onIncomingEnquiry);
  }, [id]);

  // Smart horizontal auto-scroll for sticky section tab bar (same pattern as Home Quick Nav)
  const scrollTabIntoContext = useCallback((sectionId: AcademySectionId, smooth = true) => {
    const container = tabNavRef.current;
    if (!container) return;

    const renderedElements: HTMLElement[] = [];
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
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  useEffect(() => {
    if (!academy) return;
    const rafId = window.requestAnimationFrame(() => {
      scrollTabIntoContext(activeSectionTab, true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeSectionTab, academy, scrollTabIntoContext]);

  useEffect(() => {
    if (!academy) return;
    const container = tabNavRef.current;
    if (!container) return;
    const handleResize = () => scrollTabIntoContext(activeSectionTab, false);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(handleResize);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [academy, activeSectionTab, scrollTabIntoContext]);

  // Keep sticky section tab synced with scroll position
  useEffect(() => {
    if (!academy) return;
    let rafId: number | null = null;

    const updateActiveFromScroll = () => {
      rafId = null;
      if (Date.now() < manualTabLockUntilRef.current) return;

      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      if (scrollTop < 140) {
        setActiveSectionTab((prev) => (prev === 'programs' ? prev : 'programs'));
        return;
      }

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0 && scrollTop >= maxScroll - 24) {
        setActiveSectionTab((prev) => (prev === 'about' ? prev : 'about'));
        return;
      }

      const navBottom = tabNavRef.current?.getBoundingClientRect().bottom ?? 128;
      const activationY = navBottom + 36;

      let matched: AcademySectionId = 'programs';
      for (const sectionId of ACADEMY_SECTION_IDS) {
        const el = document.getElementById(`academy-${sectionId}`);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= activationY) {
          matched = sectionId;
        }
      }
      setActiveSectionTab((prev) => (prev === matched ? prev : matched));
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveFromScroll);
    };

    updateActiveFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [academy]);

  useEffect(() => {
    if (chatOpen) {
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [chatMessages, chatOpen]);

  const gallery = useMemo(() => {
    if (!academy) return [];
    const baseImages = Array.isArray(academy.images) ? academy.images : [];
    const coverUrl = String(academy.coverImageUrl || '').trim();
    if (!coverUrl) return baseImages;
    const deduped = baseImages.filter((img) => String(img?.url || '').trim() !== coverUrl);
    return [{ url: coverUrl, isPrimary: true }, ...deduped];
  }, [academy]);

  const handleCoverFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(isHi ? 'कृपया एक वैध इमेज फ़ाइल चुनें।' : 'Please select a valid image file.');
      return;
    }
    setCoverMenuOpen(false);
    setPendingCoverFile(file);
  };

  const handleNativeCoverPick = async (source: 'CAMERA' | 'PHOTOS') => {
    setCoverMenuOpen(false);
    if (!Capacitor.isNativePlatform()) {
      if (source === 'CAMERA') {
        coverCameraInputRef.current?.click();
      } else {
        coverFileInputRef.current?.click();
      }
      return;
    }
    if (source === 'PHOTOS') {
      setCoverGalleryOpen(true);
      return;
    }
    try {
      const picked = await pickNativeImageAsFile({
        source: 'CAMERA',
        quality: 90,
        fileNamePrefix: 'academy-cover',
      });
      if (picked) {
        setPendingCoverFile(picked);
      }
    } catch (err) {
      setError(
        extractApiError(
          err,
          isHi ? 'कवर फ़ोटो चुनने में समस्या हुई।' : 'Could not select cover photo.'
        )
      );
    }
  };

  const handleSaveCroppedCover = async (editedFile: File) => {
    if (!academy) return;
    setPendingCoverFile(null);
    setUploadingCover(true);
    setError(null);
    setSuccess(null);
    const prevCover = academy.coverImageUrl || '';
    try {
      const normalized = await normalizeImageFileForUpload(editedFile, 1600, 0.9);
      const uploaded = await communityService.uploadMedia(normalized, 'avatar');
      const nextUrl = String(uploaded?.url || '').trim();
      if (!nextUrl) {
        throw new Error(isHi ? 'कवर अपलोड विफल रहा।' : 'Cover upload returned an empty URL.');
      }
      const res = await academyService.updateCoverPhoto(academy.id, nextUrl);
      const savedUrl = res.coverImageUrl || nextUrl;
      if (prevCover && prevCover !== savedUrl) {
        invalidateCachedImageUrl(prevCover);
      }
      qc.setQueryData<AcademyData>(queryKeys.academyDetail(academy.id, scope), (old) =>
        old ? { ...old, coverImageUrl: savedUrl } : old
      );
      void qc.invalidateQueries({ queryKey: queryKeys.academyDetail(academy.id, scope) });
      void qc.invalidateQueries({ queryKey: ['academies'] });
      setActiveImgIdx(0);
      setSuccess(isHi ? 'अकादमी कवर फ़ोटो अपडेट हो गया।' : 'Academy cover photo updated.');
    } catch (err) {
      setError(
        extractApiError(
          err,
          isHi ? 'कवर फ़ोटो सेव नहीं हो सकी।' : 'Failed to save academy cover photo.'
        )
      );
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
    const prevCover = academy.coverImageUrl || '';
    try {
      await academyService.updateCoverPhoto(academy.id, '');
      if (prevCover) {
        invalidateCachedImageUrl(prevCover);
      }
      qc.setQueryData<AcademyData>(queryKeys.academyDetail(academy.id, scope), (old) =>
        old ? { ...old, coverImageUrl: '' } : old
      );
      void qc.invalidateQueries({ queryKey: queryKeys.academyDetail(academy.id, scope) });
      void qc.invalidateQueries({ queryKey: ['academies'] });
      setActiveImgIdx(0);
      setSuccess(isHi ? 'कवर फ़ोटो हटा दी गई।' : 'Academy cover photo removed.');
    } catch (err) {
      setError(
        extractApiError(
          err,
          isHi ? 'कवर फ़ोटो हटाई नहीं जा सकी।' : 'Failed to remove academy cover photo.'
        )
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const scrollToSlide = useCallback(
    (idx: number) => {
      if (gallery.length === 0) return;
      const clamped = ((idx % gallery.length) + gallery.length) % gallery.length;
      setActiveImgIdx(clamped);
    },
    [gallery.length]
  );

  // Auto-scroll multiple academy images every 2 seconds when not hovered/interacting/viewing lightbox
  useEffect(() => {
    if (gallery.length <= 1 || galleryPaused || lightboxIdx !== null) return;
    const timer = window.setInterval(() => {
      scrollToSlide(activeImgIdxRef.current + 1);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [gallery.length, galleryPaused, lightboxIdx, scrollToSlide]);

  // Keyboard navigation inside full-size lightbox modal
  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIdx(null);
      } else if (e.key === 'ArrowRight' && gallery.length > 1) {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % gallery.length));
      } else if (e.key === 'ArrowLeft' && gallery.length > 1) {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + gallery.length) % gallery.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, gallery.length]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academy || !messageInput.trim()) return;
    setSendingMsg(true);
    setError(null);
    try {
      if (!chatThread) {
        const res = await academyService.startEnquiry(academy.id, {
          message: messageInput.trim(),
          sportInterest: sportInterest || undefined,
          ageGroup: ageGroup || undefined,
        });
        setChatThread(res.thread);
        setChatMessages([res.message]);
      } else {
        const res = await academyService.sendEnquiryMessage(chatThread.id, messageInput.trim());
        setChatThread(res.thread);
        setChatMessages((prev) =>
          prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
        );
      }
      setMessageInput('');
    } catch (err) {
      setError(extractApiError(err, 'Unable to send enquiry message.'));
    } finally {
      setSendingMsg(false);
    }
  };

  const handleBookmark = async () => {
    if (!customerUser || !academy) {
      setMutationError(
        isHi ? 'अकादमियों को बुकमार्क करने के लिए साइन इन करें।' : 'Sign in to bookmark academies.'
      );
      return;
    }
    try {
      const res = await academyService.toggleBookmark(academy.id);
      qc.setQueryData<string[]>(queryKeys.academyBookmarks(customerScope), (prev = []) =>
        res.bookmarked
          ? Array.from(new Set([...prev, academy.id]))
          : prev.filter((item) => item !== academy.id)
      );
      void qc.invalidateQueries({ queryKey: ['savedHub'] });
      if (!res.bookmarked) {
        showUndoToast({
          message: isHi ? 'सहेजी गई अकादमियों से हटाया गया।' : 'Removed from saved academies.',
          onUndo: async () => {
            await handleBookmark();
          },
        });
      }
    } catch (err) {
      setMutationError(
        extractApiError(err, isHi ? 'बुकमार्क अपडेट नहीं हो सका।' : 'Unable to update bookmark.')
      );
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academy) return;
    setReporting(true);
    try {
      await academyService.reportAcademy(academy.id, reportReason, reportDetails);
      setReportOpen(false);
      setReportDetails('');
      setSuccess(
        isHi
          ? 'धन्यवाद। आपकी रिपोर्ट MaidanLive मॉडरेटर्स को सबमिट कर दी गई है।'
          : 'Thank you. Your report has been submitted to MaidanLive moderators.'
      );
    } catch (err) {
      setError(extractApiError(err, isHi ? 'रिपोर्ट सबमिट नहीं हो सकी।' : 'Unable to submit report.'));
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
      navigate(buildPlayerRegistrationRedirectPath(`/academies/${academy.id}`, 'academy-join'));
      return;
    }
    setJoinOpen(true);
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academy) return;
    setJoinBusy(true);
    setError(null);
    try {
      await academyService.requestAcademyConnection(academy.id, joinMessage.trim() || undefined);
      setJoinOpen(false);
      setJoinMessage('');
      setViewerConnStatus('PENDING_OUTGOING');
      setSuccess(
        isHi
          ? 'अकादमी से जुड़ने का अनुरोध सफलतापूर्वक भेजा गया!'
          : 'Academy join request submitted! The academy owner/manager will review it shortly.'
      );
      await loadConnectionsState();
    } catch (err) {
      if (isPlayerIdRequiredApiError(err)) {
        setJoinOpen(false);
        navigate(buildPlayerRegistrationRedirectPath(`/academies/${academy.id}`, 'academy-join'));
        return;
      }
      setError(
        extractApiError(
          err,
          isHi ? 'अकादमी से जुड़ने का अनुरोध नहीं भेजा जा सका।' : 'Unable to send academy join request.'
        )
      );
    } finally {
      setJoinBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (!academy) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        {!isOnline ? (
          <OfflineState onRetry={() => window.location.reload()} />
        ) : (
          <ErrorState
            title={isHi ? 'अकादमी उपलब्ध नहीं है' : 'Academy unavailable'}
            message={error || (isHi ? 'अकादमी नहीं मिली।' : 'Academy not found.')}
            onRetry={() => window.location.reload()}
          />
        )}
      </div>
    );
  }

  const f = academy.feeDetails;
  const heroAvatarUrl = academy.logoUrl || gallery[0]?.url || academy.coverImageUrl || '';
  const tagline = academy.description
    ? academy.description.length > 90
      ? `${academy.description.slice(0, 90).trim()}…`
      : academy.description
    : isHi
      ? 'MaidanLive पर पंजीकृत खेल प्रशिक्षण अकादमी।'
      : 'Registered sports training academy on MaidanLive.';
  const aboutText =
    academy.description ||
    (isHi
      ? `${academy.name} एक पेशेवर खेल प्रशिक्षण केंद्र है जो अनुशासन, कौशल और खेल भावना के विकास के लिए समर्पित है।`
      : `${academy.name} is a professional sports training center dedicated to building discipline, skills, and sportsmanship. We offer structured coaching, modern facilities, and a safe environment for young athletes to grow and compete.`);

  const scrollToSection = (section: AcademySectionId) => {
    setActiveSectionTab(section);
    manualTabLockUntilRef.current = Date.now() + 800;
    scrollTabIntoContext(section, true);

    const el = document.getElementById(`academy-${section}`);
    if (!el) return;

    const headerEl = document.querySelector('header');
    const headerH = headerEl ? headerEl.getBoundingClientRect().height : 56;
    const navH = tabNavRef.current ? tabNavRef.current.getBoundingClientRect().height : 52;
    const offset = headerH + navH + 20;
    const targetTop = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  const facilityItems: Array<{
    key: keyof AcademyFacilities;
    label: string;
    labelHi: string;
    icon: ComponentType<{ className?: string }>;
  }> = [
    { key: 'outdoorGround', label: 'Outdoor Ground', labelHi: 'आउटडोर ग्राउंड', icon: Trees },
    { key: 'indoorTrainingArea', label: 'Indoor Hall', labelHi: 'इंडोर हॉल', icon: Building2 },
    { key: 'gymFitnessArea', label: 'Gym & Fitness', labelHi: 'जिम और फ़िटनेस', icon: Dumbbell },
    { key: 'swimmingPool', label: 'Swimming Pool', labelHi: 'स्विमिंग पूल', icon: Waves },
    { key: 'hostelAvailable', label: 'Hostel', labelHi: 'हॉस्टल', icon: BedDouble },
    { key: 'foodAvailable', label: 'Food / Mess', labelHi: 'भोजन / मेस', icon: Utensils },
    { key: 'transportAvailable', label: 'Transport', labelHi: 'परिवहन', icon: Bus },
    { key: 'medicalFirstAid', label: 'Medical / First Aid', labelHi: 'प्राथमिक चिकित्सा', icon: HeartPulse },
    { key: 'equipmentProvided', label: 'Equipment Provided', labelHi: 'प्रशिक्षण उपकरण', icon: Trophy },
    { key: 'changingRooms', label: 'Changing Rooms', labelHi: 'चेंजिंग रूम', icon: Shirt },
    { key: 'parkingAvailable', label: 'Parking', labelHi: 'पार्किंग', icon: Car },
  ];
  const activeFacilities = facilityItems.filter((item) =>
    Boolean(academy.facilities?.[item.key])
  );
  const visibleRoster = showAllRoster ? publicMembers : publicMembers.slice(0, 4);
  const sectionTabs: Array<{
    id: 'programs' | 'roster' | 'fees' | 'facilities' | 'about';
    label: string;
    icon: ComponentType<{ className?: string }>;
  }> = [
    { id: 'programs', label: isHi ? 'प्रोग्राम' : 'Programs', icon: Trophy },
    { id: 'roster', label: isHi ? 'रोस्टर' : 'Roster', icon: Users },
    { id: 'fees', label: isHi ? 'फीस' : 'Fees', icon: IndianRupee },
    { id: 'facilities', label: isHi ? 'सुविधाएं' : 'Facilities', icon: Building2 },
    { id: 'about', label: isHi ? 'परिचय' : 'About', icon: Info },
  ];
  const gameWiseSports = (academy.sports || []).filter(
    (sp) => sp.feeMode && sp.feeMode !== 'inherit'
  );
  const hasGeneralFees = Boolean(
    f &&
      f.feeDisplayMode !== 'contact' &&
      (f.monthlyFee != null ||
        f.quarterlyFee != null ||
        f.annualFee != null ||
        f.admissionFee != null)
  );

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-3 sm:py-6 space-y-4 sm:space-y-5 pb-12">
      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {bookedTrialThread && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-950">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              {isHi
                ? 'आपका ट्रायल अनुरोध अकादमी को भेज दिया गया है।'
                : `Trial request submitted for ${bookedTrialThread.trialBooking?.sportName || 'Academy'} (${bookedTrialThread.trialBooking?.preferredDate || ''}).`}
            </span>
          </div>
          <Link
            to={`/my-academy?tab=enquiries&thread=${encodeURIComponent(bookedTrialThread.id)}`}
            className="min-h-[36px] inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold shrink-0"
          >
            {isHi ? 'स्थिति देखें' : 'Track in Enquiry Inbox'}
          </Link>
        </div>
      )}

      {/* Hero Banner + Overlapping Portrait + Identity + Action Tiles */}
      <section className="bg-white border border-slate-200/85 rounded-[22px] overflow-hidden shadow-xs">
        <div
          className="relative aspect-[2.35/1] sm:aspect-[16/6] bg-slate-900 overflow-hidden"
          onMouseEnter={() => setGalleryPaused(true)}
          onMouseLeave={() => setGalleryPaused(false)}
          onTouchStart={() => setGalleryPaused(true)}
          onTouchEnd={() => setGalleryPaused(false)}
        >
          {gallery.length > 0 ? (
            <>
              <MediaGalleryCarousel
                items={gallery.map((img, i) => ({
                  type: 'image' as const,
                  url: img.url,
                  caption: `${academy.name} photo ${i + 1}`,
                }))}
                activeIndex={activeImgIdx}
                onIndexChange={setActiveImgIdx}
                title={academy.name}
                variant="academy"
                imageVariant="academy"
                containerClassName="w-full h-full"
                slideClassName="w-full h-full"
                imageClassName="w-full h-full object-cover"
                imageMaxWidth={1080}
                showCounterBadge={gallery.length > 1}
                counterBadgePositionClassName="top-3 left-3"
                onImageTap={(i) => setLightboxIdx(i)}
              />

              <button
                type="button"
                onClick={() => setLightboxIdx(activeImgIdx)}
                aria-label="Open image in full size"
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-xl bg-slate-950/60 hover:bg-slate-950/80 text-white inline-flex items-center justify-center backdrop-blur-xs transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0B172F] via-[#13294B] to-[#0B6E4F] flex items-center justify-center text-white/30">
              <Building2 className="w-14 h-14" />
            </div>
          )}

          {canEditCover && (
            <div ref={coverMenuRef} className="absolute bottom-3 right-3 z-20">
              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCoverFileInput}
              />
              <input
                ref={coverCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleCoverFileInput}
              />
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => setCoverMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-xl bg-slate-950/65 hover:bg-slate-950/85 text-white text-xs font-semibold border border-white/20 backdrop-blur-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {uploadingCover ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                <span>
                  {uploadingCover
                    ? isHi
                      ? 'अपलोड हो रहा है...'
                      : 'Uploading...'
                    : academy.coverImageUrl
                      ? isHi
                        ? 'कवर बदलें'
                        : 'Edit Cover'
                      : isHi
                        ? 'कवर जोड़ें'
                        : 'Add Cover'}
                </span>
              </button>

              {coverMenuOpen && (
                <div className="absolute right-0 bottom-full mb-1.5 w-48 rounded-2xl bg-white border border-slate-200/90 shadow-xl py-1.5 overflow-hidden text-slate-800">
                  <button
                    type="button"
                    onClick={() => void handleNativeCoverPick('CAMERA')}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-slate-500" />
                    <span>{isHi ? 'कैमरा से लें' : 'Take Photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleNativeCoverPick('PHOTOS')}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-slate-500" />
                    <span>{isHi ? 'गैलरी से अपलोड करें' : 'Upload from Gallery'}</span>
                  </button>
                  {academy.coverImageUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setCoverMenuOpen(false);
                          setLightboxIdx(0);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Maximize2 className="w-4 h-4 text-slate-500" />
                        <span>{isHi ? 'कवर देखें' : 'View Cover'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemoveCoverPhoto()}
                        className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer border-t border-slate-100 mt-1 pt-2.5"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{isHi ? 'कवर हटाएं' : 'Remove Cover'}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-3.5 sm:px-6 pb-4 sm:pb-5 space-y-3.5">
          {/* Overlapping Square Portrait + Title & Status Chips */}
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="relative -mt-11 sm:-mt-14 w-[92px] h-[92px] sm:w-[116px] sm:h-[116px] rounded-2xl border-4 border-white shadow-md bg-slate-900 overflow-hidden shrink-0 z-10">
              {heroAvatarUrl ? (
                <AppImage
                  src={heroAvatarUrl}
                  name={academy.name}
                  alt={academy.name}
                  variant="academy"
                  maxWidth={280}
                  showSkeleton={false}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover object-top"
                  fallbackClassName="bg-slate-900 text-white/60"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B172F] to-[#1E3A5F] text-white/80">
                  <Building2 className="w-9 h-9" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 pt-2 sm:pt-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#0B172F] leading-tight truncate">
                    {academy.name}
                  </h1>
                  {academy.approvalStatus === 'APPROVED' && (
                    <BadgeCheck className="w-5 h-5 text-white fill-blue-500 shrink-0" />
                  )}
                </div>
                {typeof academy.viewsCount === 'number' && (
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-slate-600 shrink-0 pt-0.5 tabular-nums whitespace-nowrap">
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    {academy.viewsCount} {isHi ? 'व्यूज़' : 'views'}
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 mt-0.5">
                {tagline}
              </p>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold border ${
                    academy.admissionOpen
                      ? 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  {academy.admissionOpen
                    ? isHi
                      ? 'प्रवेश खुले'
                      : 'Admissions Open'
                    : isHi
                      ? 'प्रवेश बंद'
                      : 'Admissions Closed'}
                </span>

                {academy.approvalStatus === 'APPROVED' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[11px] sm:text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                    {isHi ? 'सत्यापित अकादमी' : 'Verified Academy'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] sm:text-xs font-bold">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {isHi ? 'सत्यापन लंबित' : 'Under Review'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Thumbnail strip if multiple photos */}
          {gallery.length > 1 && (
            <div data-no-swipe="true" className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToSlide(i)}
                  className={`w-16 sm:w-20 shrink-0 aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                    activeImgIdx === i
                      ? 'border-[#FF6B00] opacity-100'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <AppImage
                    src={img.url}
                    alt={`${academy.name} ${i + 1}`}
                    variant="academy"
                    fallbackMode="icon"
                    maxWidth={200}
                    showSkeleton={false}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover"
                    fallbackClassName="bg-slate-800 text-white/40"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Contact Stack */}
          <div className="space-y-1.5 text-xs sm:text-sm text-slate-700 pt-0.5">
            {(() => {
              const fullAddr = [academy.fullAddress, academy.city, academy.state, academy.country]
                .filter(Boolean)
                .join(', ');
              return (
                <div className="flex items-start gap-1.5">
                  <a
                    href={buildAcademyMapUrl(academy)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={isHi ? 'Google Maps में स्थान खोलें' : 'Open academy location in Google Maps'}
                    className="flex items-start gap-2 hover:text-[#EA580C] transition-colors flex-1 min-w-0"
                  >
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <span className="leading-snug allow-select">{fullAddr}</span>
                  </a>
                  {fullAddr && (
                    <CopyButton
                      value={fullAddr}
                      label={isHi ? 'पता कॉपी करें' : 'Copy address'}
                      copiedLabel={isHi ? 'कॉपी हुआ' : 'Copied'}
                      className="mt-0.5"
                    />
                  )}
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <div className="inline-flex items-center gap-1.5">
                <a
                  href={`tel:${academy.contactMobile}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#EA580C] font-medium tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{academy.contactMobile}</span>
                </a>
                {academy.contactMobile && (
                  <CopyButton
                    value={academy.contactMobile}
                    label={isHi ? 'नंबर कॉपी करें' : 'Copy phone number'}
                    copiedLabel={isHi ? 'कॉपी हुआ' : 'Copied'}
                  />
                )}
              </div>
              {academy.contactEmail && (
                <>
                  <span className="text-slate-300">|</span>
                  <div className="inline-flex items-center gap-1.5 min-w-0">
                    <a
                      href={`mailto:${academy.contactEmail}`}
                      className="inline-flex items-center gap-1.5 hover:text-[#EA580C] break-all"
                    >
                      <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{academy.contactEmail}</span>
                    </a>
                    <CopyButton
                      value={academy.contactEmail}
                      label={isHi ? 'ईमेल कॉपी करें' : 'Copy email'}
                      copiedLabel={isHi ? 'कॉपी हुआ' : 'Copied'}
                    />
                  </div>
                </>
              )}
              {academy.websiteUrl && (
                <>
                  <span className="text-slate-300">|</span>
                  <a
                    href={academy.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline truncate max-w-full"
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{academy.websiteUrl}</span>
                  </a>
                </>
              )}
            </div>
          </div>

          {/* 5-Tile Action Bar */}
          <div className="grid grid-cols-5 gap-2 pt-1">
            <button
              type="button"
              onClick={handleBookmark}
              className={`min-h-[58px] rounded-xl border flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors ${
                bookmarked
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200/90 text-[#0B172F] hover:bg-slate-50'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
              <span className="truncate max-w-full">{bookmarked ? (isHi ? 'सहेजा' : 'Saved') : isHi ? 'सहेजें' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCopied(false);
                setShareOpen(true);
              }}
              className="min-h-[58px] rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-[#0B172F] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span className="truncate max-w-full">{isHi ? 'शेयर' : 'Share'}</span>
            </button>

            <a
              href={buildAcademyMapUrl(academy)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[58px] rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-[#0B172F] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors"
            >
              <Navigation className="w-4 h-4 text-[#FF6B00]" />
              <span className="truncate max-w-full">{isHi ? 'दिशा' : 'Directions'}</span>
            </a>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="min-h-[58px] rounded-xl border border-slate-200/90 bg-white hover:bg-red-50/60 hover:text-red-600 text-[#0B172F] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors"
            >
              <Flag className="w-4 h-4" />
              <span className="truncate max-w-full">{isHi ? 'रिपोर्ट' : 'Report'}</span>
            </button>

            <button
              type="button"
              onClick={() => openEnquiryDrawer()}
              className="min-h-[58px] rounded-xl border border-orange-200 bg-[#FFF3EB] hover:bg-orange-100 text-[#EA580C] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-bold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="truncate max-w-full">{isHi ? 'पूछताछ' : 'Enquiry'}</span>
            </button>
          </div>

          {/* Primary Full-Width Book Trial & Membership Status */}
          {academy.approvalStatus === 'APPROVED' && (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTrialDefaultSport(academy.sports?.[0]?.sportName);
                  setTrialOpen(true);
                }}
                className="w-full min-h-[48px] rounded-full bg-[#0B6E4F] hover:bg-[#095a41] text-white text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Calendar className="w-4 h-4" />
                <span>{isHi ? 'ट्रायल बुक करें' : 'Book Trial'}</span>
              </button>

              <div className="flex justify-center">
                {viewerConnStatus === 'ACTIVE' ? (
                  <span className="min-h-[36px] px-5 rounded-full bg-[#E9F9F0] border border-[#C6EED8] text-[#0B6E4F] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isHi ? 'जुड़े हुए सदस्य' : 'Connected Member'}</span>
                  </span>
                ) : viewerConnStatus === 'PENDING_OUTGOING' ? (
                  <span className="min-h-[36px] px-5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>{isHi ? 'अनुरोध लंबित' : 'Join Request Pending'}</span>
                  </span>
                ) : viewerConnStatus === 'PENDING_INCOMING' ? (
                  <Link
                    to="/my-player-id?tab=academies"
                    className="min-h-[40px] px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isHi ? 'निमंत्रण स्वीकार करें' : 'Accept Academy Invite'}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenJoinAcademy}
                    className="min-h-[40px] px-5 rounded-full bg-[#0B172F] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isHi ? 'अकादमी से जुड़ें' : 'Join Academy'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Sticky Section Tab Strip */}
      <nav
        ref={tabNavRef}
        aria-label={isHi ? 'अकादमी अनुभाग' : 'Academy sections'}
        className="sticky top-[calc(3rem+env(safe-area-inset-top,0px)+8px)] md:top-[calc(3.5rem+env(safe-area-inset-top,0px)+8px)] z-20 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-full p-1.5 shadow-sm flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x"
      >
        {sectionTabs.map((tab) => {
          const TabIcon = tab.icon;
          const active = activeSectionTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabItemRefs.current[tab.id] = el;
              }}
              type="button"
              aria-current={active ? 'true' : undefined}
              onClick={() => scrollToSection(tab.id)}
              className={`shrink-0 whitespace-nowrap min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${
                active
                  ? 'bg-[#FF6B00] text-white shadow-sm shadow-orange-600/20'
                  : 'text-[#0B172F] hover:bg-slate-100'
              }`}
            >
              <TabIcon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title={isHi ? `${academy.name} से जुड़ें` : `Join ${academy.name}`}
        subtitle={
          isHi
            ? 'अकादमी मालिक या प्रबंधक की समीक्षा के लिए जुड़ने का अनुरोध भेजें।'
            : 'Send an affiliation request using your Verified Player ID.'
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleJoinSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isHi ? 'संदेश (वैकल्पिक)' : 'Message to Academy (Optional)'}
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={joinMessage}
              onChange={(e) => setJoinMessage(e.target.value)}
              placeholder={
                isHi
                  ? 'अपना खेल, आयु वर्ग या बैच रुचि बताएं...'
                  : 'Share your sport, age category, or preferred batch...'
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setJoinOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              {isHi ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={joinBusy}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
            >
              {joinBusy
                ? isHi
                  ? 'भेजा जा रहा है...'
                  : 'Submitting...'
                : isHi
                  ? 'अनुरोध भेजें'
                  : 'Request to Join'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Sports Programs Section */}
      <section id="academy-programs" className="scroll-mt-32 space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <span className="w-1 h-5 rounded-full bg-[#FF6B00] shrink-0" aria-hidden="true" />
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0B172F]">
            {isHi
              ? `खेल प्रोग्राम (${academy.sports?.length || 0})`
              : `Sports Programs (${academy.sports?.length || 0})`}
          </h2>
        </div>

        {!academy.sports || academy.sports.length === 0 ? (
          <div className="bg-white border border-slate-200/85 rounded-2xl p-5 text-sm text-slate-600 shadow-xs">
            {isHi
              ? 'बैच समय और खेलों की जानकारी के लिए एडमिशन पूछताछ द्वारा अकादमी से संपर्क करें।'
              : 'Contact academy via Admission Enquiry for batch timings and sports offered.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {academy.sports.map((sp, i) => {
              const batchOut: string[] = [];
              for (const gb of sp.genderBatches || []) {
                const s = String(gb || '').trim();
                if (s === 'Mixed' || s === 'All') batchOut.push('Boys', 'Girls');
                else if (s) batchOut.push(s);
              }
              const cleanBatches = Array.from(new Set(batchOut));
              const hasCustomSportFee = sp.feeMode && sp.feeMode !== 'inherit';
              const feeStripText =
                sp.feeMode === 'contact' || (!hasCustomSportFee && (!f || f.feeDisplayMode === 'contact'))
                  ? isHi
                    ? `फीस: ${sp.sportName} बैच फीस के लिए अकादमी से संपर्क करें`
                    : `Fee: Contact academy for ${sp.sportName} batch fees`
                  : hasCustomSportFee && sp.monthlyFee != null
                    ? `${isHi ? 'फीस:' : 'Fee:'} ${sp.feeMode === 'starting' ? (isHi ? 'शुरुआत ' : 'From ') : ''}₹${sp.monthlyFee.toLocaleString('en-IN')}${isHi ? '/माह' : '/mo'}`
                    : f?.monthlyFee != null
                      ? `${isHi ? 'फीस:' : 'Fee:'} ${f.feeDisplayMode === 'starting' ? (isHi ? 'शुरुआत ' : 'From ') : ''}₹${f.monthlyFee.toLocaleString('en-IN')}${isHi ? '/माह' : '/mo'}`
                      : isHi
                        ? `फीस: ${sp.sportName} बैच फीस के लिए संपर्क करें`
                        : `Fee: Contact academy for ${sp.sportName} batch fees`;

              return (
                <div
                  key={i}
                  className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-100 inline-flex items-center justify-center shrink-0">
                        <Trophy className="w-4 h-4 text-[#FF6B00]" />
                      </span>
                      <h3 className="font-display text-lg font-extrabold text-[#0B172F] truncate">
                        {sp.sportName}
                      </h3>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-100 text-[#EA580C] text-[11px] font-bold">
                      {hasCustomSportFee && sp.feeMode !== 'contact' && sp.monthlyFee != null
                        ? `${sp.feeMode === 'starting' ? (isHi ? 'शुरुआत ' : 'From ') : ''}₹${sp.monthlyFee.toLocaleString('en-IN')}${isHi ? '/माह' : '/mo'}`
                        : isHi
                          ? '1 प्रोग्राम'
                          : '1 Program'}
                    </span>
                  </div>

                  {/* Warm Peach 3-Column Summary Grid */}
                  <div className="bg-[#FFF4EC] border border-[#FDE2CE] rounded-xl p-2.5 sm:p-3 grid grid-cols-3 gap-1.5 sm:gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[10.5px] sm:text-[11px] font-extrabold text-[#0B172F] whitespace-nowrap">
                        <BarChart2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6B00] shrink-0" />
                        <span>{isHi ? 'स्तर' : 'Levels'}</span>
                      </div>
                      <p className="text-[11px] text-slate-700 leading-snug mt-1 break-words">
                        {sp.skillLevels?.length ? sp.skillLevels.join(', ') : isHi ? 'सभी स्तर' : 'All Levels'}
                      </p>
                    </div>

                    <div className="min-w-0 border-l border-[#F6D5BC] pl-2 sm:pl-2.5">
                      <div className="flex items-center gap-1 text-[10.5px] sm:text-[11px] font-extrabold text-[#0B172F] whitespace-nowrap">
                        <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6B00] shrink-0" />
                        <span>{isHi ? 'आयु वर्ग' : 'Age Groups'}</span>
                      </div>
                      <p className="text-[11px] text-slate-700 leading-snug mt-1 break-words">
                        {sp.ageGroups?.length ? sp.ageGroups.join(', ') : isHi ? 'सभी आयु' : 'Open Age'}
                      </p>
                    </div>

                    <div className="min-w-0 border-l border-[#F6D5BC] pl-2 sm:pl-2.5">
                      <div className="flex items-center gap-1 text-[10.5px] sm:text-[11px] font-extrabold text-[#0B172F] whitespace-nowrap">
                        <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6B00] shrink-0" />
                        <span>{isHi ? 'बैच' : 'Batches'}</span>
                      </div>
                      <p className="text-[11px] text-slate-700 leading-snug mt-1 break-words">
                        {cleanBatches.length ? cleanBatches.join(', ') : isHi ? 'उपलब्ध' : 'Available'}
                      </p>
                    </div>
                  </div>

                  {(sp.trainingDays || sp.trainingTimings) && (
                    <div className="flex items-start gap-2 text-xs text-slate-700">
                      <Clock className="w-4 h-4 text-[#0B172F] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#0B172F]">{isHi ? 'समय:' : 'Schedule:'}</strong>{' '}
                        {[sp.trainingDays, sp.trainingTimings].filter(Boolean).join(' • ')}
                      </span>
                    </div>
                  )}

                  {/* Amber Fee Strip (clickable to generate draft fee request in Enquiry chat) */}
                  {(() => {
                    const isContactFee =
                      sp.feeMode === 'contact' ||
                      (!hasCustomSportFee && (!f || f.feeDisplayMode === 'contact')) ||
                      (!hasCustomSportFee && f?.monthlyFee == null);
                    const inner = (
                      <>
                        <Coins className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div>{feeStripText}</div>
                          {hasCustomSportFee && sp.feeMode !== 'contact' && (sp.admissionFee != null || sp.quarterlyFee != null || sp.annualFee != null) && (
                            <div className="text-[11px] font-semibold text-amber-900/80 flex flex-wrap gap-x-2.5 tabular-nums">
                              {sp.admissionFee != null && (
                                <span>
                                  {isHi ? 'प्रवेश:' : 'Adm:'} ₹{sp.admissionFee.toLocaleString('en-IN')}
                                </span>
                              )}
                              {sp.quarterlyFee != null && (
                                <span>
                                  {isHi ? 'त्रैमासिक:' : 'Qtr:'} ₹{sp.quarterlyFee.toLocaleString('en-IN')}
                                </span>
                              )}
                              {sp.annualFee != null && (
                                <span>
                                  {isHi ? 'वार्षिक:' : 'Annual:'} ₹{sp.annualFee.toLocaleString('en-IN')}
                                </span>
                              )}
                            </div>
                          )}
                          {sp.feeNotes && <div className="text-[11px] font-normal text-amber-900/75">{sp.feeNotes}</div>}
                        </div>
                        {isContactFee && (
                          <ChevronRight className="w-4 h-4 text-amber-700 shrink-0 self-center" />
                        )}
                      </>
                    );
                    return isContactFee ? (
                      <button
                        type="button"
                        onClick={() => openFeeEnquiry(sp.sportName)}
                        className="w-full text-left bg-[#FFF7E6] hover:bg-[#FFEFCE] border border-[#FDE6B8] rounded-xl px-3 py-2.5 text-xs font-bold text-[#A14D07] flex items-start gap-2 transition-colors active:scale-[0.99]"
                      >
                        {inner}
                      </button>
                    ) : (
                      <div className="bg-[#FFF7E6] border border-[#FDE6B8] rounded-xl px-3 py-2 text-xs font-bold text-[#A14D07] flex items-start gap-2">
                        {inner}
                      </div>
                    );
                  })()}

                  {academy.approvalStatus === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrialDefaultSport(sp.sportName);
                        setTrialOpen(true);
                      }}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 rounded-xl bg-white hover:bg-orange-50 border border-[#FF6B00] text-sm font-extrabold text-[#EA580C] transition-colors"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>
                        {isHi ? `${sp.sportName} ट्रायल बुक करें` : `Book ${sp.sportName} Trial`}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Coaching Staff (shown when configured) */}
      {academy.coaches && academy.coaches.length > 0 && (
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0B172F] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#FF6B00]" />
            {isHi ? `कोचिंग स्टाफ (${academy.coaches.length})` : `Coaching Staff (${academy.coaches.length})`}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {academy.coaches.map((c, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-start gap-3">
                <AppImage
                  src={c.photoUrl}
                  name={c.name}
                  alt={c.name}
                  variant="avatar"
                  maxWidth={160}
                  showSkeleton={false}
                  className="w-12 h-12 rounded-xl border border-slate-200 shrink-0 text-sm font-bold"
                  imgClassName="w-full h-full object-cover object-top"
                  fallbackClassName="bg-emerald-100 text-emerald-800"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="font-bold text-sm text-[#0B172F] truncate">{c.name}</div>
                  <div className="text-xs font-semibold text-emerald-700">
                    {[c.role || 'Coach', c.sportName].filter(Boolean).join(' · ')}
                  </div>
                  {(c.experienceYears != null || c.qualifications) && (
                    <div className="text-xs text-slate-500">
                      {[
                        c.experienceYears != null ? `${c.experienceYears}+ yrs exp` : '',
                        c.qualifications || '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                  {c.achievements && (
                    <div className="pt-0.5 flex items-start gap-1.5 text-xs text-amber-800 font-medium">
                      <Award className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                      <span>{c.achievements}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Verified Athletes & Roster Section */}
      <section
        id="academy-roster"
        className="scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0B172F] flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {isHi
                ? `सत्यापित खिलाड़ी व रोस्टर (${publicMembers.length})`
                : `Verified Athletes & Roster (${publicMembers.length})`}
            </span>
          </h2>
          {publicMembers.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllRoster((prev) => !prev)}
              className="shrink-0 text-xs sm:text-sm font-bold text-[#EA580C] hover:text-orange-700 inline-flex items-center gap-1"
            >
              <span>{showAllRoster ? (isHi ? 'कम देखें' : 'Show Less') : isHi ? 'सभी देखें' : 'View All'}</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>

        {publicMembers.length === 0 ? (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-5 text-center text-xs sm:text-sm text-slate-500">
            {isHi
              ? 'अभी कोई सत्यापित सदस्य सार्वजनिक रोस्टर में नहीं जुड़ा है।'
              : 'No verified athletes linked to this academy roster yet.'}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200/85 divide-y divide-slate-100 overflow-hidden">
            {visibleRoster.map((m) => {
              const playerHref = m.uniquePlayerId
                ? `/players/id/${encodeURIComponent(m.uniquePlayerId)}`
                : m.playerProfileId
                  ? `/players/id/${encodeURIComponent(m.playerProfileId)}`
                  : null;
              const row = (
                <div className="p-3 sm:p-3.5 flex items-center gap-3 hover:bg-slate-50/90 transition-colors">
                  <AppImage
                    src={m.profilePhotoUrl}
                    name={m.fullName || 'Member'}
                    alt={m.fullName || 'Member'}
                    variant="avatar"
                    maxWidth={140}
                    showSkeleton={false}
                    className="w-12 h-12 rounded-xl border border-slate-200/80 shrink-0 text-xs font-bold overflow-hidden"
                    imgClassName="w-full h-full object-cover object-top"
                    fallbackClassName="bg-emerald-100 text-emerald-800"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-extrabold text-sm sm:text-[15px] text-[#0B172F] truncate">
                        {m.fullName}
                      </span>
                      {m.isVerifiedPlayer && (
                        <CheckCircle2 className="w-4 h-4 text-white fill-emerald-600 shrink-0" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-600 mt-0.5">
                      <span className="font-semibold uppercase tracking-wide text-slate-600">
                        {m.roleInAcademy}
                      </span>
                      {m.uniquePlayerId && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="font-mono font-bold text-[#0B6E4F]">
                            {m.uniquePlayerId}
                          </span>
                        </>
                      )}
                      {m.joinedAt && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span>
                            {new Date(m.joinedAt).toLocaleDateString('en-IN', {
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
              );
              return playerHref ? (
                <Link key={m.id} to={playerHref} className="block">
                  {row}
                </Link>
              ) : (
                <div key={m.id}>{row}</div>
              );
            })}
          </div>
        )}
      </section>

      {/* Fee Structure Section (Soft Lavender Header) */}
      <section
        id="academy-fees"
        className="scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
      >
        <div className="bg-[#EEF0FF] rounded-xl px-3.5 py-2.5 flex items-center gap-2">
          <IndianRupee className="w-5 h-5 text-[#0B6E4F] shrink-0" />
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0B172F]">
            {isHi ? 'शुल्क संरचना' : 'Fee Structure'}
          </h2>
        </div>

        {hasGeneralFees && f ? (
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs sm:text-sm">
            {f.monthlyFee != null && (
              <div className="rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3">
                <dt className="text-[11px] font-semibold text-slate-500">
                  {isHi ? 'मासिक शुल्क' : 'Monthly Fee'}
                </dt>
                <dd className="font-extrabold text-[#0B172F] tabular-nums mt-0.5">
                  {f.feeDisplayMode === 'starting' ? (isHi ? 'शुरुआत ' : 'From ') : ''}₹
                  {f.monthlyFee.toLocaleString('en-IN')}
                </dd>
              </div>
            )}
            {f.quarterlyFee != null && (
              <div className="rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3">
                <dt className="text-[11px] font-semibold text-slate-500">
                  {isHi ? 'त्रैमासिक' : 'Quarterly'}
                </dt>
                <dd className="font-extrabold text-[#0B172F] tabular-nums mt-0.5">
                  ₹{f.quarterlyFee.toLocaleString('en-IN')}
                </dd>
              </div>
            )}
            {f.annualFee != null && (
              <div className="rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3">
                <dt className="text-[11px] font-semibold text-slate-500">
                  {isHi ? 'वार्षिक शुल्क' : 'Annual Fee'}
                </dt>
                <dd className="font-extrabold text-[#0B172F] tabular-nums mt-0.5">
                  ₹{f.annualFee.toLocaleString('en-IN')}
                </dd>
              </div>
            )}
            {f.admissionFee != null && (
              <div className="rounded-xl bg-[#F4F5FF] border border-[#E0E4FF] p-3">
                <dt className="text-[11px] font-semibold text-slate-500">
                  {isHi ? 'प्रवेश शुल्क' : 'Admission'}
                </dt>
                <dd className="font-extrabold text-[#0B172F] tabular-nums mt-0.5">
                  ₹{f.admissionFee.toLocaleString('en-IN')}
                </dd>
              </div>
            )}
          </dl>
        ) : (
          gameWiseSports.length === 0 && (
            <button
              type="button"
              onClick={() => openFeeEnquiry()}
              className="w-full text-left bg-[#F4F5FF] hover:bg-[#ECEEFF] border border-[#E0E4FF] rounded-xl p-3.5 flex items-center gap-3 transition-colors active:scale-[0.99]"
            >
              <ReceiptText className="w-5 h-5 text-indigo-600 shrink-0" />
              <span className="min-w-0 flex-1 text-sm font-semibold text-[#0B172F]">
                {isHi
                  ? 'विस्तृत बैच और मौसमी फीस के लिए सीधे अकादमी से संपर्क करें।'
                  : 'Contact academy directly for detailed batch and seasonal fees.'}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
            </button>
          )
        )}

        {gameWiseSports.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-[#0B172F] px-0.5">
              {isHi ? 'खेल अनुसार शुल्क' : 'Game-Wise Fees'}
            </div>
            <div className="space-y-2">
              {gameWiseSports.map((sp, idx) => (
                <button
                  key={`fee-${idx}`}
                  type="button"
                  onClick={() => {
                    if (sp.feeMode === 'contact') {
                      openFeeEnquiry(sp.sportName);
                    } else if (academy.approvalStatus === 'APPROVED') {
                      setTrialDefaultSport(sp.sportName);
                      setTrialOpen(true);
                    } else {
                      openFeeEnquiry(sp.sportName);
                    }
                  }}
                  className="w-full text-left bg-[#F4F5FF] hover:bg-[#ECEEFF] border border-[#E0E4FF] rounded-xl p-3.5 flex items-center gap-3 transition-colors active:scale-[0.99]"
                >
                  <ReceiptText className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-extrabold text-sm text-[#0B172F] truncate">
                      {sp.sportName}
                    </div>
                    {sp.feeMode === 'contact' ? (
                      <div className="text-xs text-slate-600 mt-0.5">
                        {isHi
                          ? `${sp.sportName} फीस के लिए अकादमी से संपर्क करें`
                          : `Contact academy for ${sp.sportName} fee`}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-slate-700 mt-0.5 tabular-nums">
                        {sp.admissionFee != null && (
                          <span>
                            {isHi ? 'प्रवेश:' : 'Adm:'} ₹{sp.admissionFee.toLocaleString('en-IN')}
                          </span>
                        )}
                        {sp.monthlyFee != null && (
                          <span className="font-bold text-[#0B6E4F]">
                            {sp.feeMode === 'starting' ? (isHi ? 'शुरुआत ' : 'From ') : ''}₹
                            {sp.monthlyFee.toLocaleString('en-IN')}
                            {isHi ? '/माह' : '/mo'}
                          </span>
                        )}
                        {sp.quarterlyFee != null && (
                          <span>
                            ₹{sp.quarterlyFee.toLocaleString('en-IN')}
                            {isHi ? '/तिमाही' : '/qtr'}
                          </span>
                        )}
                        {sp.annualFee != null && (
                          <span>
                            ₹{sp.annualFee.toLocaleString('en-IN')}
                            {isHi ? '/वर्ष' : '/yr'}
                          </span>
                        )}
                      </div>
                    )}
                    {sp.feeNotes && <div className="text-[11px] text-slate-500 mt-0.5">{sp.feeNotes}</div>}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {(f?.trialClassAvailable || f?.freeTrialAvailable) && (
          <div className="text-xs font-bold text-[#0B6E4F] bg-[#E9F9F0] border border-[#C6EED8] rounded-xl px-3 py-2 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {f.freeTrialAvailable
                ? isHi
                  ? 'निःशुल्क ट्रायल क्लास उपलब्ध'
                  : 'Free Trial Class Available'
                : isHi
                  ? 'ट्रायल सत्र उपलब्ध'
                  : 'Trial Sessions Available'}
            </span>
          </div>
        )}
        {f?.scholarshipInfo && (
          <p className="text-xs text-slate-600 px-0.5">
            <strong>{isHi ? 'छात्रवृत्ति:' : 'Scholarship:'}</strong> {f.scholarshipInfo}
          </p>
        )}
      </section>

      {/* Facilities Section (Soft Mint Header) */}
      <section
        id="academy-facilities"
        className="scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
      >
        <div className="bg-[#E9F9F0] rounded-xl px-3.5 py-2.5 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#0B6E4F] shrink-0" />
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0B172F]">
            {isHi ? 'सुविधाएं' : 'Facilities'}
          </h2>
        </div>

        {activeFacilities.length === 0 ? (
          <p className="text-sm text-slate-600 px-1">
            {isHi
              ? 'सुविधाओं की जानकारी के लिए अकादमी से संपर्क करें।'
              : 'Contact academy for facility details.'}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {activeFacilities.map((fac) => {
              const FacIcon = fac.icon;
              return (
                <div
                  key={fac.key}
                  className="relative rounded-xl border border-[#C6EED8] bg-white px-3 py-3 flex items-center gap-2 min-h-[48px]"
                >
                  <FacIcon className="w-4 h-4 text-[#0B6E4F] shrink-0" />
                  <span className="text-xs font-bold text-[#0B172F] leading-tight pr-2">
                    {isHi ? fac.labelHi : fac.label}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 bg-white rounded-full absolute -bottom-1 -right-1" />
                </div>
              );
            })}
          </div>
        )}

        {academy.facilities?.hostelAvailable && academy.hostelDetails && (
          <div className="mt-2 bg-sky-50 border border-sky-200 rounded-xl p-3.5 space-y-1.5 text-xs text-sky-950">
            <div className="font-bold flex items-center gap-1.5">
              <BedDouble className="w-4 h-4 text-sky-700" />
              {isHi ? 'आवासीय हॉस्टल विवरण' : 'Residential Hostel Details'}
            </div>
            {academy.hostelDetails.separateBoysGirls && (
              <div>
                {isHi ? 'लड़कों व लड़कियों के लिए अलग हॉस्टल ब्लॉक' : 'Separate Boys & Girls Hostel Blocks'}
              </div>
            )}
            {academy.hostelDetails.hostelFee !== null && academy.hostelDetails.hostelFee !== undefined && (
              <div>
                {isHi ? 'हॉस्टल शुल्क:' : 'Hostel Fee:'} ₹
                {academy.hostelDetails.hostelFee.toLocaleString('en-IN')}
                {isHi ? '/माह' : '/mo'}
              </div>
            )}
            {academy.hostelDetails.foodCharges !== null && academy.hostelDetails.foodCharges !== undefined && (
              <div>
                {isHi ? 'मेस शुल्क:' : 'Mess Charges:'} ₹
                {academy.hostelDetails.foodCharges.toLocaleString('en-IN')}
                {isHi ? '/माह' : '/mo'}
              </div>
            )}
            {academy.hostelDetails.roomSharingInfo && (
              <div>
                {isHi ? 'कमरे:' : 'Rooms:'} {academy.hostelDetails.roomSharingInfo}
              </div>
            )}
            {academy.hostelDetails.detailsText && (
              <p className="text-sky-900/90 pt-1">{academy.hostelDetails.detailsText}</p>
            )}
          </div>
        )}
      </section>

      {/* About Academy Section */}
      <section
        id="academy-about"
        className="scroll-mt-32 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-xs"
      >
        <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0B172F] flex items-center gap-2">
          <Info className="w-5 h-5 text-[#0B172F] shrink-0" />
          <span>{isHi ? 'अकादमी के बारे में' : 'About Academy'}</span>
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{aboutText}</p>
        {academy.establishmentYear && (
          <p className="text-xs font-semibold text-slate-500 pt-1">
            {isHi ? 'स्थापना वर्ष:' : 'Established:'} {academy.establishmentYear}
          </p>
        )}
      </section>

      {/* Trial Slots & Coach Report Cards */}
      <AcademyGrowthPanel
        academyId={academy.id}
        isAuthenticated={Boolean(customerUser)}
        defaultSport={academy.sports?.[0]?.sportName || 'Cricket'}
      />

      {/* Real-Time Admission Enquiry Chat Modal */}
      <Modal
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        title={isHi ? `${academy.name} से पूछताछ करें` : `Enquire with ${academy.name}`}
        subtitle={
          isHi
            ? 'अकादमी मालिक के साथ रीयल-टाइम 1:1 प्रवेश चैट'
            : 'Real-time 1:1 admission chat directly with the academy owner'
        }
        maxWidthClass="max-w-xl"
      >
        {!customerUser ? (
          <div className="text-center py-6 space-y-4">
            <MessageCircle className="w-10 h-10 text-[#EA580C] mx-auto" />
            <p className="text-sm text-slate-600">
              {isHi
                ? 'इस अकादमी के साथ लाइव प्रवेश चैट शुरू करने के लिए साइन इन करें।'
                : 'Please sign in to start a direct live admission chat with this academy.'}
            </p>
            <Link
              to="/login"
              className="inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold"
            >
              {isHi ? 'मैसेज करने के लिए साइन इन करें' : 'Sign In to Message Academy'}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col h-[60vh] max-h-[520px]">
            {!chatThread && (
              <div className="grid grid-cols-2 gap-2.5 pb-3 border-b border-slate-100 mb-3">
                <input
                  type="text"
                  value={sportInterest}
                  onChange={(e) => setSportInterest(e.target.value)}
                  placeholder={isHi ? 'रुचि का खेल (जैसे क्रिकेट)' : 'Sport Interest (e.g. Cricket)'}
                  className="min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  placeholder={isHi ? 'आयु वर्ग (जैसे U-16)' : 'Player Age / Category (e.g. U-16)'}
                  className="min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {chatLoading ? (
                <div className="text-xs text-slate-500 text-center py-8">
                  {isHi ? 'पूछताछ वार्तालाप लोड हो रहा है...' : 'Loading enquiry conversation...'}
                </div>
              ) : chatMessages.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 text-center">
                  {isHi
                    ? 'नीचे बैच समय, हॉस्टल, ट्रायल तिथियां या फीस के बारे में पूछें। उत्तर रीयल-टाइम में मिलेंगे!'
                    : 'Ask about batch timings, hostel availability, trial dates, or fees below. Replies arrive live in real time!'}
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isMine = msg.senderUserId === customerUser.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[82%] ${
                        isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                      }`}
                    >
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl text-sm ${
                          isMine
                            ? 'bg-slate-900 text-white rounded-br-xs'
                            : 'bg-emerald-50 text-slate-900 border border-emerald-200 rounded-bl-xs'
                        }`}
                      >
                        <div className="text-[10px] opacity-70 font-semibold mb-0.5">
                          {msg.senderName} ({msg.senderRole === 'ACADEMY_OWNER' ? (isHi ? 'अकादमी' : 'Academy') : isHi ? 'आप' : 'You'})
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendChat} className="pt-3 mt-3 border-t border-slate-200 flex gap-2">
              <input
                ref={chatInputRef}
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder={isHi ? 'अपना प्रवेश प्रश्न लिखें...' : 'Write your admission question...'}
                className="flex-1 min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <button
                type="submit"
                disabled={sendingMsg || !messageInput.trim()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{isHi ? 'भेजें' : 'Send'}</span>
              </button>
            </form>
          </div>
        )}
      </Modal>

      {/* Share + QR Modal */}
      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={isHi ? `${academy.name} शेयर करें` : `Share ${academy.name}`}
        subtitle={isHi ? 'QR स्कैन करें या पब्लिक लिंक कॉपी करें' : 'Scan QR or copy direct listing URL'}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-center">
          {qrUrl && (
            <img
              src={qrUrl}
              alt="Academy QR"
              className="w-48 h-48 mx-auto rounded-xl border border-slate-200"
            />
          )}
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(buildAcademyUrl(academy.id));
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied
              ? isHi
                ? 'लिंक कॉपी हुआ!'
                : 'Link Copied!'
              : isHi
                ? 'अकादमी लिंक कॉपी करें'
                : 'Copy Public Academy Link'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShareOpen(false);
              setChatShareOpen(true);
            }}
            className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[#EA580C] text-sm font-bold flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>{isHi ? 'चैट में भेजें' : 'Send in Chat'}</span>
          </button>
        </div>
      </Modal>

      {/* Report Modal */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={isHi ? 'अकादमी लिस्टिंग की रिपोर्ट करें' : 'Report Academy Listing'}
        subtitle={
          isHi
            ? 'MaidanLive निर्देशिका की जानकारी को सटीक और सुरक्षित रखने में मदद करें'
            : 'Help keep MaidanLive directory details accurate and safe'
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isHi ? 'कारण' : 'Reason'}
            </label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Incorrect Contact / Fee Info">
                {isHi ? 'गलत संपर्क / शुल्क जानकारी' : 'Incorrect Contact / Fee Info'}
              </option>
              <option value="Closed / Permanently Shut Down">
                {isHi ? 'बंद हो चुकी अकादमी' : 'Closed / Permanently Shut Down'}
              </option>
              <option value="Misleading Claims or Photos">
                {isHi ? 'भ्रामक दावे या फ़ोटो' : 'Misleading Claims or Photos'}
              </option>
              <option value="Safety or Policy Concern">
                {isHi ? 'सुरक्षा या नीति संबंधी चिंता' : 'Safety or Policy Concern'}
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isHi ? 'विवरण' : 'Details'}
            </label>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder={isHi ? 'बताएं कि क्या समीक्षा की जानी चाहिए...' : 'Explain what needs review...'}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            disabled={reporting}
            className="w-full min-h-[42px] rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
          >
            {reporting ? (isHi ? 'सबमिट हो रहा है...' : 'Submitting...') : isHi ? 'रिपोर्ट सबमिट करें' : 'Submit Report'}
          </button>
        </form>
      </Modal>

      <MediaLightboxModal
        open={lightboxIdx !== null && gallery.length > 0}
        items={gallery.map((img, i) => ({
          url: img.url,
          caption: `${academy.name} photo ${i + 1}`,
        }))}
        initialIndex={lightboxIdx ?? 0}
        title={academy.name}
        onClose={() => setLightboxIdx(null)}
      />

      <ShareContentModal
        open={chatShareOpen}
        onClose={() => setChatShareOpen(false)}
        payload={{
          mode: 'academy',
          academyId: academy.id,
          name: academy.name,
          city: academy.city,
        }}
      />

      <BookTrialModal
        open={trialOpen}
        academy={academy}
        defaultSportName={trialDefaultSport}
        onClose={() => setTrialOpen(false)}
        onBooked={(thread) => {
          setBookedTrialThread(thread);
          setSuccess(
            isHi
              ? 'आपका ट्रायल अनुरोध सफलतापूर्वक भेजा गया!'
              : 'Trial request sent! You can message the academy anytime from your inbox.'
          );
          void qc.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
        }}
      />

      <ImageCropEditModal
        open={Boolean(pendingCoverFile)}
        file={pendingCoverFile}
        title={isHi ? 'अकादमी कवर क्रॉप व रीसाइज़ करें' : 'Crop & Resize Academy Cover'}
        defaultAspect="2.5:1"
        allowedAspects={['original', '16:9', '1.91:1', '2:1', '2.5:1', '3:1', '4:3']}
        showSizeSelector
        applyButtonLabel={isHi ? 'कवर सेव करें' : 'Save Cover'}
        onCancel={() => setPendingCoverFile(null)}
        onApply={(editedFile) => void handleSaveCroppedCover(editedFile)}
      />
      <InAppGalleryPickerModal
        open={coverGalleryOpen}
        mode="image"
        multiple={false}
        maxSelection={1}
        title={isHi ? 'अकादमी कवर फ़ोटो चुनें' : 'Select Academy Cover Photo'}
        onClose={() => setCoverGalleryOpen(false)}
        onConfirm={(files) => {
          const picked = files[0];
          if (picked) setPendingCoverFile(picked);
        }}
      />
    </div>
  );
}
