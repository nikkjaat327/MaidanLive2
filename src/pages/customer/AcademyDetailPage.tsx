import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  BedDouble,
  Bookmark,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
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
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AcademyEnquiryMessage,
  AcademyEnquiryThread,
} from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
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
import { ImagePlaceholder } from '../../components/common/ImagePlaceholder.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';

export function AcademyDetailPage() {
  const { id = '' } = useParams();
  const isOnline = useOnlineStatus();
  const [searchParams] = useSearchParams();
  const enquiryParam = searchParams.get('enquiry');
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const qc = useQueryClient();

  const academyQuery = useAcademyDetailQuery(id);
  const bookmarksQuery = useAcademyBookmarksQuery(Boolean(customerUser));

  const academy = academyQuery.data || null;
  const loading = academyQuery.isPending && !academyQuery.data;
  const [mutationError, setMutationError] = useState<string | null>(null);
  const error =
    mutationError ||
    (academyQuery.isError
      ? extractApiError(academyQuery.error, 'Sports academy not found.')
      : null);
  const setError = setMutationError;

  const [success, setSuccess] = useState<string | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const [failedSlideIds, setFailedSlideIds] = useState<Record<number, boolean>>({});
  const [failedThumbIds, setFailedThumbIds] = useState<Record<number, boolean>>({});
  const [failedCoachIds, setFailedCoachIds] = useState<Record<number, boolean>>({});
  const galleryTrackRef = useRef<HTMLDivElement | null>(null);
  const activeImgIdxRef = useRef<number>(0);
  activeImgIdxRef.current = activeImgIdx;
  const bookmarked = Boolean(customerUser && id && (bookmarksQuery.data || []).includes(id));

  // Share + QR Modal
  const [shareOpen, setShareOpen] = useState(false);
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

  useScrollRestoration(id ? `academy_detail:${id}` : undefined, { ready: !loading });

  useEffect(() => {
    setActiveImgIdx(0);
    setFailedSlideIds({});
    setFailedThumbIds({});
    setFailedCoachIds({});
    if (academy?.sports?.length) {
      setSportInterest((prev) => prev || academy.sports[0].sportName);
    }
  }, [id, academy]);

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
      const track = galleryTrackRef.current;
      if (track && track.clientWidth > 0) {
        track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' });
      }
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
      setMutationError('Sign in to bookmark academies.');
      return;
    }
    try {
      const res = await academyService.toggleBookmark(academy.id);
      qc.setQueryData<string[]>(queryKeys.academyBookmarks(customerScope), (prev = []) =>
        res.bookmarked
          ? Array.from(new Set([...prev, academy.id]))
          : prev.filter((item) => item !== academy.id)
      );
    } catch (err) {
      setMutationError(extractApiError(err, 'Unable to update bookmark.'));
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
      setSuccess('Thank you. Your report has been submitted to MaidanLive moderators.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit report.'));
    } finally {
      setReporting(false);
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
          Back to Academy Directory
        </Link>
        {!isOnline ? (
          <OfflineState onRetry={() => window.location.reload()} />
        ) : (
          <ErrorState
            title="Academy unavailable"
            message={error || 'Academy not found.'}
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/academies"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Academies
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleBookmark}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-semibold ${
              bookmarked
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
            {bookmarked ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={() => {
              setCopied(false);
              setShareOpen(true);
            }}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
          >
            <Share2 className="w-4 h-4" />
            Share &amp; QR
          </button>

          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-600 text-xs font-semibold"
          >
            <Flag className="w-4 h-4" />
            Report
          </button>

          <button
            type="button"
            onClick={() => openEnquiryDrawer()}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold shadow-sm whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Enquire About Admission</span>
          </button>
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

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
                <div
                  ref={galleryTrackRef}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    if (el.clientWidth > 0) {
                      const idx = Math.round(el.scrollLeft / el.clientWidth);
                      if (idx >= 0 && idx < gallery.length && idx !== activeImgIdx) {
                        setActiveImgIdx(idx);
                      }
                    }
                  }}
                  className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scroll-smooth"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {gallery.map((img, i) => (
                    <div
                      key={`${img.url}-${i}`}
                      onClick={() => setLightboxIdx(i)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setLightboxIdx(i);
                        }
                      }}
                      aria-label={`View full size image ${i + 1} of ${gallery.length}`}
                      className="w-full h-full shrink-0 snap-center cursor-zoom-in relative"
                    >
                      {failedSlideIds[i] ? (
                        <ImagePlaceholder
                          src={null}
                          alt={`${academy.name} placeholder`}
                          variant="tournament"
                          className="w-full h-full"
                        />
                      ) : (
                        <img
                          src={resolveApiMediaUrl(img.url)}
                          alt={`${academy.name} photo ${i + 1}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedSlideIds((prev) => (prev[i] ? prev : { ...prev, [i]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Zoom indicator */}
                <button
                  type="button"
                  onClick={() => setLightboxIdx(activeImgIdx)}
                  aria-label="Open image in full size"
                  className="absolute top-3 right-3 px-2.5 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs transition-opacity"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Full Size</span>
                </button>

                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => scrollToSlide(activeImgIdx - 1)}
                      aria-label="Previous photo"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center shadow-md"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSlide(activeImgIdx + 1)}
                      aria-label="Next photo"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center shadow-md"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/65 backdrop-blur-xs">
                      {gallery.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => scrollToSlide(i)}
                          aria-label={`Go to photo ${i + 1}`}
                          className={`h-2 rounded-full transition-all ${
                            activeImgIdx === i ? 'w-5 bg-[#EA580C]' : 'w-2 bg-white/60 hover:bg-white'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white/30">
                <Building2 className="w-16 h-16" />
              </div>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToSlide(i)}
                  className={`w-24 sm:w-28 shrink-0 aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                    activeImgIdx === i ? 'border-[#EA580C] scale-[1.02]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveApiMediaUrl(img.url)}
                    alt={`${academy.name} ${i + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedThumbIds((prev) => (prev[i] ? prev : { ...prev, [i]: true }))
                    }
                    className={`w-full h-full object-cover ${failedThumbIds[i] ? 'hidden' : ''}`}
                  />
                  {failedThumbIds[i] && (
                    <div className="w-full h-full flex items-center justify-center bg-slate-800 text-white/40">
                      <Building2 className="w-5 h-5" />
                    </div>
                  )}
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
                {academy.admissionOpen ? 'Admissions Open' : 'Admissions Closed'}
              </span>
              {academy.approvalStatus === 'APPROVED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Academy
                </span>
              )}
              {typeof academy.viewsCount === 'number' && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 ml-auto tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {academy.viewsCount} views
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {academy.name}
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">
              {academy.description || 'Registered sports training academy on MaidanLive.'}
            </p>

            <div className="space-y-2 pt-2 text-sm text-slate-700">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <a
                  href={buildAcademyMapUrl(academy)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open academy location in Google Maps"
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

          <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => openEnquiryDrawer()}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Enquire About Admission
            </button>
            <a
              href={buildAcademyMapUrl(academy)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <MapPin className="w-4 h-4" />
              Open in Maps
            </a>
          </div>
        </div>
      </div>

      {/* Programs, Fees, Hostel & Facilities Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Sports Programs */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Sports Programs ({academy.sports?.length || 0})
            </h2>
            {!academy.sports || academy.sports.length === 0 ? (
              <p className="text-sm text-slate-500">
                Contact academy via Admission Enquiry for batch timings and sports offered.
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
                            {sp.feeMode === 'starting' ? 'From ' : ''}₹{sp.monthlyFee.toLocaleString('en-IN')}/mo
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 space-y-1">
                        {sp.skillLevels?.length > 0 && (
                          <div>Levels: <strong>{sp.skillLevels.join(', ')}</strong></div>
                        )}
                        {sp.ageGroups?.length > 0 && (
                          <div>Age Groups: <strong>{sp.ageGroups.join(', ')}</strong></div>
                        )}
                        {cleanBatches.length > 0 && (
                          <div>Batches: <strong>{cleanBatches.join(', ')}</strong></div>
                        )}
                        {(sp.trainingDays || sp.trainingTimings) && (
                          <div>
                            Schedule: {[sp.trainingDays, sp.trainingTimings].filter(Boolean).join(' · ')}
                          </div>
                        )}
                        {hasCustomSportFee && (
                          <div className="pt-1.5 mt-1.5 border-t border-slate-200/80 text-[11px] text-slate-700 space-y-0.5">
                            {sp.feeMode === 'contact' ? (
                              <div className="font-semibold text-amber-800">Fee: Contact academy for {sp.sportName} batch fees</div>
                            ) : (
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                                {sp.admissionFee != null && <span>Admission: <strong>₹{sp.admissionFee.toLocaleString('en-IN')}</strong></span>}
                                {sp.monthlyFee != null && <span>Monthly: <strong>₹{sp.monthlyFee.toLocaleString('en-IN')}</strong></span>}
                                {sp.quarterlyFee != null && <span>Quarterly: <strong>₹{sp.quarterlyFee.toLocaleString('en-IN')}</strong></span>}
                                {sp.annualFee != null && <span>Annual: <strong>₹{sp.annualFee.toLocaleString('en-IN')}</strong></span>}
                              </div>
                            )}
                            {sp.feeNotes && <div className="text-slate-500">{sp.feeNotes}</div>}
                          </div>
                        )}
                      </div>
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
                Coaching Staff ({academy.coaches.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {academy.coaches.map((c, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                    {c.photoUrl && !failedCoachIds[idx] ? (
                      <img
                        src={resolveApiMediaUrl(c.photoUrl)}
                        alt={c.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedCoachIds((prev) =>
                            prev[idx] ? prev : { ...prev, [idx]: true }
                          )
                        }
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0">
                        {(c.name || 'C').trim().charAt(0).toUpperCase()}
                      </div>
                    )}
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
        </div>

        {/* Right Column: Fees, Facilities & Conditional Hostel */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
              Fee Structure
            </h2>
            {!f || f.feeDisplayMode === 'contact' ? (
              <p className="text-sm text-slate-600">
                Contact academy directly for detailed batch and seasonal fees.
              </p>
            ) : (
              <dl className="space-y-2 text-sm">
                {f.monthlyFee !== null && f.monthlyFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Monthly Fee</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      {f.feeDisplayMode === 'starting' ? 'From ' : ''}₹{f.monthlyFee.toLocaleString('en-IN')}
                    </dd>
                  </div>
                )}
                {f.quarterlyFee !== null && f.quarterlyFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Quarterly Fee</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      ₹{f.quarterlyFee.toLocaleString('en-IN')}
                    </dd>
                  </div>
                )}
                {f.annualFee !== null && f.annualFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Annual Fee</dt>
                    <dd className="font-bold text-slate-900 tabular-nums">
                      ₹{f.annualFee.toLocaleString('en-IN')}
                    </dd>
                  </div>
                )}
                {f.admissionFee !== null && f.admissionFee !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Admission Fee</dt>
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
                  Game-Wise Fees
                </div>
                {(academy.sports || [])
                  .filter((sp) => sp.feeMode && sp.feeMode !== 'inherit')
                  .map((sp, idx) => (
                    <div key={`fee-${idx}`} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs space-y-1">
                      <div className="font-bold text-slate-900">{sp.sportName}</div>
                      {sp.feeMode === 'contact' ? (
                        <div className="text-slate-600">Contact academy for {sp.sportName} fee</div>
                      ) : (
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-slate-700 tabular-nums">
                          {sp.admissionFee != null && <span>Adm: ₹{sp.admissionFee.toLocaleString('en-IN')}</span>}
                          {sp.monthlyFee != null && (
                            <span className="font-semibold text-emerald-800">
                              {sp.feeMode === 'starting' ? 'From ' : ''}₹{sp.monthlyFee.toLocaleString('en-IN')}/mo
                            </span>
                          )}
                          {sp.quarterlyFee != null && <span>₹{sp.quarterlyFee.toLocaleString('en-IN')}/qtr</span>}
                          {sp.annualFee != null && <span>₹{sp.annualFee.toLocaleString('en-IN')}/yr</span>}
                        </div>
                      )}
                      {sp.feeNotes && <div className="text-[11px] text-slate-500">{sp.feeNotes}</div>}
                    </div>
                  ))}
              </div>
            )}
            {(f?.trialClassAvailable || f?.freeTrialAvailable) && (
              <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {f.freeTrialAvailable ? 'Free Trial Class Available' : 'Trial Sessions Available'}
              </div>
            )}
            {f?.scholarshipInfo && (
              <p className="text-xs text-slate-600">Scholarship: {f.scholarshipInfo}</p>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900">Facilities</h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                ['outdoorGround', 'Outdoor Ground'],
                ['indoorTrainingArea', 'Indoor Hall'],
                ['gymFitnessArea', 'Gym & Fitness'],
                ['swimmingPool', 'Swimming Pool'],
                ['hostelAvailable', 'Hostel'],
                ['foodAvailable', 'Food / Mess'],
                ['transportAvailable', 'Transport'],
                ['medicalFirstAid', 'Medical / First Aid'],
                ['equipmentProvided', 'Equipment Provided'],
                ['changingRooms', 'Changing Rooms'],
                ['parkingAvailable', 'Parking'],
              ]
                .filter(([key]) => Boolean((academy.facilities as any)?.[key]))
                .map(([, label]) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {label}
                  </span>
                ))}
            </div>

            {academy.facilities?.hostelAvailable && academy.hostelDetails && (
              <div className="mt-3 bg-sky-50 border border-sky-200 rounded-xl p-3.5 space-y-1.5 text-xs text-sky-950">
                <div className="font-bold flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-sky-700" />
                  Residential Hostel Details
                </div>
                {academy.hostelDetails.separateBoysGirls && (
                  <div>Separate Boys &amp; Girls Hostel Blocks</div>
                )}
                {academy.hostelDetails.hostelFee !== null && academy.hostelDetails.hostelFee !== undefined && (
                  <div>Hostel Fee: ₹{academy.hostelDetails.hostelFee.toLocaleString('en-IN')}/mo</div>
                )}
                {academy.hostelDetails.foodCharges !== null && academy.hostelDetails.foodCharges !== undefined && (
                  <div>Mess Charges: ₹{academy.hostelDetails.foodCharges.toLocaleString('en-IN')}/mo</div>
                )}
                {academy.hostelDetails.roomSharingInfo && (
                  <div>Rooms: {academy.hostelDetails.roomSharingInfo}</div>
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
        title={`Enquire with ${academy.name}`}
        subtitle="Real-time 1:1 admission chat directly with the academy owner"
        maxWidthClass="max-w-xl"
      >
        {!customerUser ? (
          <div className="text-center py-6 space-y-4">
            <MessageCircle className="w-10 h-10 text-[#EA580C] mx-auto" />
            <p className="text-sm text-slate-600">
              Please sign in to start a direct live admission chat with this academy.
            </p>
            <Link
              to="/login"
              className="inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold"
            >
              Sign In to Message Academy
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
                  placeholder="Sport Interest (e.g. Cricket)"
                  className="min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  placeholder="Player Age / Category (e.g. U-16)"
                  className="min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {chatLoading ? (
                <div className="text-xs text-slate-500 text-center py-8">Loading enquiry conversation...</div>
              ) : chatMessages.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 text-center">
                  Ask about batch timings, hostel availability, trial dates, or fees below. Replies arrive live in real time!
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
                          {msg.senderName} ({msg.senderRole === 'ACADEMY_OWNER' ? 'Academy' : 'You'})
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
                placeholder="Write your admission question..."
                className="flex-1 min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <button
                type="submit"
                disabled={sendingMsg || !messageInput.trim()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        )}
      </Modal>

      {/* Share + QR Modal */}
      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={`Share ${academy.name}`}
        subtitle="Scan QR or copy direct listing URL"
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
            {copied ? 'Link Copied!' : 'Copy Public Academy Link'}
          </button>
        </div>
      </Modal>

      {/* Report Modal */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Academy Listing"
        subtitle="Help keep MaidanLive directory details accurate and safe"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Incorrect Contact / Fee Info">Incorrect Contact / Fee Info</option>
              <option value="Closed / Permanently Shut Down">Closed / Permanently Shut Down</option>
              <option value="Misleading Claims or Photos">Misleading Claims or Photos</option>
              <option value="Safety or Policy Concern">Safety or Policy Concern</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Details</label>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Explain what needs review..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            disabled={reporting}
            className="w-full min-h-[42px] rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
          >
            {reporting ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      </Modal>

      {/* Full-Size In-Page Image Lightbox Modal */}
      {lightboxIdx !== null && gallery[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${academy.name} full-size photo preview`}
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-[95] bg-slate-950/92 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close full-size image"
            className="fixed top-4 right-4 z-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-lg"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + gallery.length) % gallery.length);
                }}
                aria-label="Previous full-size image"
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % gallery.length);
                }}
                aria-label="Next full-size image"
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[94vw] max-h-[86vh] flex flex-col items-center gap-3"
          >
            <img
              src={resolveApiMediaUrl(gallery[lightboxIdx].url)}
              alt={`${academy.name} photo ${lightboxIdx + 1}`}
              referrerPolicy="no-referrer"
              className="max-w-[94vw] max-h-[80vh] rounded-xl object-contain shadow-2xl"
            />
            <div className="px-3 py-1 rounded-full bg-slate-900/85 text-white text-xs font-semibold tabular-nums">
              {lightboxIdx + 1} / {gallery.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
