import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  BedDouble,
  Bookmark,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Flag,
  Globe,
  IndianRupee,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AcademyEnquiryMessage,
  AcademyEnquiryThread,
  AcademyMembershipData,
} from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { AppImage } from '../../components/common/AppImage.tsx';
import { MediaGalleryCarousel } from '../../components/community/MediaGalleryCarousel.tsx';
import { MediaLightboxModal } from '../../components/community/MediaLightboxModal.tsx';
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

export function AcademyDetailPage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const [searchParams] = useSearchParams();
  const enquiryParam = searchParams.get('enquiry');
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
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
  const activeImgIdxRef = useRef<number>(0);
  activeImgIdxRef.current = activeImgIdx;
  const bookmarked = Boolean(customerUser && id && (bookmarksQuery.data || []).includes(id));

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

  useEffect(() => {
    if (chatOpen) {
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [chatMessages, chatOpen]);

  const gallery = useMemo(() => {
    if (!academy) return [];
    if (academy.images && academy.images.length > 0) return academy.images;
    if (academy.coverImageUrl) return [{ url: academy.coverImageUrl, isPrimary: true }];
    return [];
  }, [academy]);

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
        <Link to="/academies" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" />
          {isHi ? 'अकादमी निर्देशिका पर वापस जाएं' : 'Back to Academy Directory'}
        </Link>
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

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/academies"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          {isHi ? 'अकादमियों पर वापस' : 'Back to Academies'}
        </Link>
      </div>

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

      {/* Hero Gallery + Key Identity */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6">
        <div
          className="space-y-3"
          onMouseEnter={() => setGalleryPaused(true)}
          onMouseLeave={() => setGalleryPaused(false)}
          onTouchStart={() => setGalleryPaused(true)}
          onTouchEnd={() => setGalleryPaused(false)}
        >
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 group">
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
                  showCounterBadge
                  counterBadgePositionClassName="top-3 left-3"
                  onImageTap={(i) => setLightboxIdx(i)}
                />

                <button
                  type="button"
                  onClick={() => setLightboxIdx(activeImgIdx)}
                  aria-label="Open image in full size"
                  className="absolute top-3 right-3 z-10 px-2.5 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs transition-opacity"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Full Size</span>
                </button>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/30">
                <Building2 className="w-16 h-16" />
              </div>
            )}
          </div>
          {gallery.length > 1 && (
            <div data-no-swipe="true" className="flex gap-2 overflow-x-auto pb-1">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToSlide(i)}
                  className={`w-24 sm:w-28 shrink-0 aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                    activeImgIdx === i ? 'border-[#EA580C] scale-[1.02]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <AppImage
                    src={img.url}
                    alt={`${academy.name} ${i + 1}`}
                    variant="academy"
                    fallbackMode="icon"
                    maxWidth={240}
                    showSkeleton={false}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover"
                    fallbackClassName="bg-slate-800 text-white/40"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  academy.admissionOpen
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {academy.admissionOpen
                  ? isHi
                    ? 'प्रवेश खुले'
                    : 'Admissions Open'
                  : isHi
                    ? 'प्रवेश बंद'
                    : 'Admissions Closed'}
              </span>
              {academy.approvalStatus === 'APPROVED' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isHi ? 'सत्यापित अकादमी' : 'Verified Academy'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {isHi ? 'सत्यापन लंबित' : 'Unverified · Verification Pending'}
                </span>
              )}
              {typeof academy.viewsCount === 'number' && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 ml-auto tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {academy.viewsCount} {isHi ? 'व्यूज़' : 'views'}
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {academy.name}
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">
              {academy.description ||
                (isHi ? 'MaidanLive पर पंजीकृत खेल प्रशिक्षण अकादमी।' : 'Registered sports training academy on MaidanLive.')}
            </p>

            <div className="space-y-2 pt-2 text-sm text-slate-700">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <a
                  href={buildAcademyMapUrl(academy)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={isHi ? 'Google Maps में स्थान खोलें' : 'Open academy location in Google Maps'}
                  className="text-slate-700 hover:text-[#EA580C] hover:underline inline-flex items-center gap-1 flex-wrap"
                >
                  <span>
                    {academy.fullAddress}, {academy.city}, {academy.state}, {academy.country}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-mono tabular-nums">{academy.contactMobile}</span>
              </div>
              {academy.contactEmail && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{academy.contactEmail}</span>
                </div>
              )}
              {academy.websiteUrl && (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                  <a
                    href={academy.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-700 hover:underline truncate"
                  >
                    {academy.websiteUrl}
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleBookmark}
                aria-label={bookmarked ? (isHi ? 'सहेजा गया' : 'Saved') : isHi ? 'सहेजें' : 'Save'}
                title={bookmarked ? (isHi ? 'सहेजा गया' : 'Saved') : isHi ? 'सहेजें' : 'Save'}
                className={`w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                  bookmarked
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setCopied(false);
                  setShareOpen(true);
                }}
                aria-label={isHi ? 'शेयर और QR' : 'Share & QR'}
                title={isHi ? 'शेयर और QR' : 'Share & QR'}
                className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setChatShareOpen(true)}
                aria-label={isHi ? 'चैट में भेजें' : 'Send in Chat'}
                title={isHi ? 'चैट में भेजें' : 'Send in Chat'}
                className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] hover:bg-orange-100 flex items-center justify-center transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setReportOpen(true)}
                aria-label={isHi ? 'रिपोर्ट' : 'Report'}
                title={isHi ? 'रिपोर्ट' : 'Report'}
                className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50/50 flex items-center justify-center transition-colors"
              >
                <Flag className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => openEnquiryDrawer()}
                aria-label={isHi ? 'प्रवेश के बारे में पूछें' : 'Enquire'}
                title={isHi ? 'प्रवेश के बारे में पूछें' : 'Enquire'}
                className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white flex items-center justify-center shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </button>

              <a
                href={buildAcademyMapUrl(academy)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isHi ? 'मानचित्र में खोलें' : 'Open in Maps'}
                title={isHi ? 'मानचित्र में खोलें' : 'Open in Maps'}
                className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center transition-colors"
              >
                <MapPin className="w-4 h-4" />
              </a>

              {academy.approvalStatus === 'APPROVED' && (
                <button
                  type="button"
                  onClick={() => {
                    setTrialDefaultSport(academy.sports?.[0]?.sportName);
                    setTrialOpen(true);
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{isHi ? 'ट्रायल बुक करें' : 'Book Trial'}</span>
                </button>
              )}

              {academy.approvalStatus === 'APPROVED' && (
                viewerConnStatus === 'ACTIVE' ? (
                  <span className="min-h-[44px] px-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isHi ? 'जुड़े हुए' : 'Connected Member'}</span>
                  </span>
                ) : viewerConnStatus === 'PENDING_OUTGOING' ? (
                  <span className="min-h-[44px] px-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>{isHi ? 'अनुरोध लंबित' : 'Join Request Pending'}</span>
                  </span>
                ) : viewerConnStatus === 'PENDING_INCOMING' ? (
                  <Link
                    to="/my-player-id?tab=academies"
                    className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isHi ? 'निमंत्रण स्वीकार करें' : 'Accept Academy Invite'}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenJoinAcademy}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isHi ? 'अकादमी से जुड़ें' : 'Join Academy'}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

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

      {/* Programs, Fees, Hostel & Facilities Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Sports Programs */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isHi
                ? `खेल प्रोग्राम (${academy.sports?.length || 0})`
                : `Sports Programs (${academy.sports?.length || 0})`}
            </h2>
            {!academy.sports || academy.sports.length === 0 ? (
              <p className="text-sm text-slate-500">
                {isHi
                  ? 'बैच समय और खेलों की जानकारी के लिए एडमिशन पूछताछ द्वारा अकादमी से संपर्क करें।'
                  : 'Contact academy via Admission Enquiry for batch timings and sports offered.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {academy.sports.map((sp, i) => {
                  const batchOut: string[] = [];
                  for (const gb of sp.genderBatches || []) {
                    const s = String(gb || '').trim();
                    if (s === 'Mixed' || s === 'All') batchOut.push('Boys', 'Girls');
                    else if (s) batchOut.push(s);
                  }
                  const cleanBatches = Array.from(new Set(batchOut));
                  const hasCustomSportFee = sp.feeMode && sp.feeMode !== 'inherit';
                  return (
                    <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-bold text-slate-900">{sp.sportName}</h3>
                        {hasCustomSportFee && sp.feeMode !== 'contact' && sp.monthlyFee != null && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold tabular-nums">
                            {sp.feeMode === 'starting' ? (isHi ? 'शुरुआत ' : 'From ') : ''}₹
                            {sp.monthlyFee.toLocaleString('en-IN')}
                            {isHi ? '/माह' : '/mo'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 space-y-1">
                        {sp.skillLevels?.length > 0 && (
                          <div>
                            {isHi ? 'स्तर:' : 'Levels:'} <strong>{sp.skillLevels.join(', ')}</strong>
                          </div>
                        )}
                        {sp.ageGroups?.length > 0 && (
                          <div>
                            {isHi ? 'आयु वर्ग:' : 'Age Groups:'} <strong>{sp.ageGroups.join(', ')}</strong>
                          </div>
                        )}
                        {cleanBatches.length > 0 && (
                          <div>
                            {isHi ? 'बैच:' : 'Batches:'} <strong>{cleanBatches.join(', ')}</strong>
                          </div>
                        )}
                        {(sp.trainingDays || sp.trainingTimings) && (
                          <div>
                            {isHi ? 'समय:' : 'Schedule:'}{' '}
                            {[sp.trainingDays, sp.trainingTimings].filter(Boolean).join(' · ')}
                          </div>
                        )}
                        {hasCustomSportFee && (
                          <div className="pt-1.5 mt-1.5 border-t border-slate-200/80 text-[11px] text-slate-700 space-y-0.5">
                            {sp.feeMode === 'contact' ? (
                              <div className="font-semibold text-amber-800">
                                {isHi
                                  ? `फीस: ${sp.sportName} बैच फीस के लिए संपर्क करें`
                                  : `Fee: Contact academy for ${sp.sportName} batch fees`}
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                                {sp.admissionFee != null && (
                                  <span>
                                    {isHi ? 'प्रवेश:' : 'Admission:'}{' '}
                                    <strong>₹{sp.admissionFee.toLocaleString('en-IN')}</strong>
                                  </span>
                                )}
                                {sp.monthlyFee != null && (
                                  <span>
                                    {isHi ? 'मासिक:' : 'Monthly:'}{' '}
                                    <strong>₹{sp.monthlyFee.toLocaleString('en-IN')}</strong>
                                  </span>
                                )}
                                {sp.quarterlyFee != null && (
                                  <span>
                                    {isHi ? 'त्रैमासिक:' : 'Quarterly:'}{' '}
                                    <strong>₹{sp.quarterlyFee.toLocaleString('en-IN')}</strong>
                                  </span>
                                )}
                                {sp.annualFee != null && (
                                  <span>
                                    {isHi ? 'वार्षिक:' : 'Annual:'}{' '}
                                    <strong>₹{sp.annualFee.toLocaleString('en-IN')}</strong>
                                  </span>
                                )}
                              </div>
                            )}
                            {sp.feeNotes && <div className="text-slate-500">{sp.feeNotes}</div>}
                          </div>
                        )}
                      </div>
                      {academy.approvalStatus === 'APPROVED' && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setTrialDefaultSport(sp.sportName);
                              setTrialOpen(true);
                            }}
                            className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg bg-white hover:bg-orange-50 border border-slate-300 hover:border-[#EA580C]/40 text-xs font-bold text-slate-800 hover:text-[#EA580C] transition-colors"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>
                              {isHi ? `${sp.sportName} ट्रायल बुक करें` : `Book ${sp.sportName} Trial`}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Coaches */}
          {academy.coaches && academy.coaches.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                {isHi ? `कोचिंग स्टाफ (${academy.coaches.length})` : `Coaching Staff (${academy.coaches.length})`}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {academy.coaches.map((c, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                    <AppImage
                      src={c.photoUrl}
                      name={c.name}
                      alt={c.name}
                      variant="avatar"
                      maxWidth={160}
                      showSkeleton={false}
                      className="w-12 h-12 rounded-xl border border-slate-200 shrink-0 text-sm font-bold"
                      fallbackClassName="bg-emerald-100 text-emerald-800"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-bold text-slate-900 truncate">{c.name}</div>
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
                        <div className="pt-1 flex items-start gap-1.5 text-xs text-amber-800 font-medium">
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

          {/* Connected Players & Verified Athletes */}
          {publicMembers.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>
                    {isHi
                      ? `सत्यापित खिलाड़ी व सदस्य (${publicMembers.length})`
                      : `Verified Athletes & Roster (${publicMembers.length})`}
                  </span>
                </h2>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {publicMembers.filter((m) => m.isVerifiedPlayer).length}{' '}
                  {isHi ? 'सत्यापित Player ID' : 'Verified Player IDs'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {publicMembers.map((m) => {
                  const playerHref = m.uniquePlayerId
                    ? `/players/id/${encodeURIComponent(m.uniquePlayerId)}`
                    : m.playerProfileId
                      ? `/players/id/${encodeURIComponent(m.playerProfileId)}`
                      : null;
                  const inner = (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center gap-3 hover:border-emerald-300 transition-colors">
                      <AppImage
                        src={m.profilePhotoUrl}
                        name={m.fullName || 'Member'}
                        alt={m.fullName || 'Member'}
                        variant="avatar"
                        maxWidth={120}
                        showSkeleton={false}
                        className="w-11 h-11 rounded-xl border border-slate-200 shrink-0 text-xs font-bold"
                        fallbackClassName="bg-emerald-100 text-emerald-800"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {m.fullName}
                          </span>
                          {m.isVerifiedPlayer && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <span className="font-semibold text-slate-700">
                            {m.roleInAcademy}
                          </span>
                          {m.uniquePlayerId && (
                            <span className="font-mono font-semibold text-emerald-700">
                              · {m.uniquePlayerId}
                            </span>
                          )}
                          {m.joinedAt && (
                            <span>
                              · {new Date(m.joinedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                  return playerHref ? (
                    <Link key={m.id} to={playerHref} className="block">
                      {inner}
                    </Link>
                  ) : (
                    <div key={m.id}>{inner}</div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Fees, Facilities & Conditional Hostel */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
              {isHi ? 'शुल्क संरचना' : 'Fee Structure'}
            </h2>
            {!f || f.feeDisplayMode === 'contact' ? (
              <p className="text-sm text-slate-600">
                {isHi
                  ? 'विस्तृत बैच और मौसमी फीस के लिए सीधे अकादमी से संपर्क करें।'
                  : 'Contact academy directly for detailed batch and seasonal fees.'}
              </p>
            ) : (
              <dl className="space-y-2 text-sm">
                {f.monthlyFee !== null && f.monthlyFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">{isHi ? 'मासिक शुल्क' : 'Monthly Fee'}</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      {f.feeDisplayMode === 'starting' ? (isHi ? 'शुरुआत ' : 'From ') : ''}₹
                      {f.monthlyFee.toLocaleString('en-IN')}
                    </dd>
                  </div>
                )}
                {f.quarterlyFee !== null && f.quarterlyFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">{isHi ? 'त्रैमासिक शुल्क' : 'Quarterly Fee'}</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      ₹{f.quarterlyFee.toLocaleString('en-IN')}
                    </dd>
                  </div>
                )}
                {f.annualFee !== null && f.annualFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">{isHi ? 'वार्षिक शुल्क' : 'Annual Fee'}</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      ₹{f.annualFee.toLocaleString('en-IN')}
                    </dd>
                  </div>
                )}
                {f.admissionFee !== null && f.admissionFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">{isHi ? 'प्रवेश शुल्क' : 'Admission Fee'}</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      ₹{f.admissionFee.toLocaleString('en-IN')}
                    </dd>
                  </div>
                )}
              </dl>
            )}
            {(academy.sports || []).some((sp) => sp.feeMode && sp.feeMode !== 'inherit') && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {isHi ? 'खेल अनुसार शुल्क' : 'Game-Wise Fees'}
                </div>
                {(academy.sports || [])
                  .filter((sp) => sp.feeMode && sp.feeMode !== 'inherit')
                  .map((sp, idx) => (
                    <div key={`fee-${idx}`} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs space-y-1">
                      <div className="font-bold text-slate-900">{sp.sportName}</div>
                      {sp.feeMode === 'contact' ? (
                        <div className="text-slate-600">
                          {isHi ? `${sp.sportName} फीस के लिए संपर्क करें` : `Contact academy for ${sp.sportName} fee`}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-slate-700 tabular-nums">
                          {sp.admissionFee != null && (
                            <span>
                              {isHi ? 'प्रवेश:' : 'Adm:'} ₹{sp.admissionFee.toLocaleString('en-IN')}
                            </span>
                          )}
                          {sp.monthlyFee != null && (
                            <span className="font-semibold text-emerald-800">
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
                      {sp.feeNotes && <div className="text-[11px] text-slate-500">{sp.feeNotes}</div>}
                    </div>
                  ))}
              </div>
            )}
            {(f?.trialClassAvailable || f?.freeTrialAvailable) && (
              <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {f.freeTrialAvailable
                  ? isHi
                    ? 'निःशुल्क ट्रायल क्लास उपलब्ध'
                    : 'Free Trial Class Available'
                  : isHi
                    ? 'ट्रायल सत्र उपलब्ध'
                    : 'Trial Sessions Available'}
              </div>
            )}
            {f?.scholarshipInfo && (
              <p className="text-xs text-slate-600">
                {isHi ? 'छात्रवृत्ति:' : 'Scholarship:'} {f.scholarshipInfo}
              </p>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isHi ? 'सुविधाएं' : 'Facilities'}
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                ['outdoorGround', 'Outdoor Ground', 'आउटडोर ग्राउंड'],
                ['indoorTrainingArea', 'Indoor Hall', 'इंडोर हॉल'],
                ['gymFitnessArea', 'Gym & Fitness', 'जिम और फ़िटनेस'],
                ['swimmingPool', 'Swimming Pool', 'स्विमिंग पूल'],
                ['hostelAvailable', 'Hostel', 'हॉस्टल'],
                ['foodAvailable', 'Food / Mess', 'भोजन / मेस'],
                ['transportAvailable', 'Transport', 'परिवहन'],
                ['medicalFirstAid', 'Medical / First Aid', 'प्राथमिक चिकित्सा'],
                ['equipmentProvided', 'Equipment Provided', 'प्रशिक्षण उपकरण'],
                ['changingRooms', 'Changing Rooms', 'चेंजिंग रूम'],
                ['parkingAvailable', 'Parking', 'पार्किंग'],
              ]
                .filter(([key]) => Boolean((academy.facilities as any)?.[key]))
                .map(([, label, labelHi]) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isHi ? labelHi : label}
                  </span>
                ))}
            </div>

            {academy.facilities?.hostelAvailable && academy.hostelDetails && (
              <div className="mt-3 bg-sky-50 border border-sky-200 rounded-xl p-3.5 space-y-1.5 text-xs text-sky-950">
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
        </div>
      </div>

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
    </div>
  );
}
