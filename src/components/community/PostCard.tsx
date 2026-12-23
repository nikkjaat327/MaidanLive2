import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  Calendar,
  Clock,
  ExternalLink,
  EyeOff,
  Flag,
  Globe,
  Heart,
  MapPin,
  MessageCircle,
  MoreVertical,
  Pencil,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { UserCheck, UserMinus, UserPlus } from 'lucide-react';
import type { SocialPostCategory, SocialPostData } from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { hapticLight } from '../../utils/haptics.ts';
import { AppImage } from '../common/AppImage.tsx';
import { MediaGalleryCarousel } from './MediaGalleryCarousel.tsx';
import { MediaLightboxModal } from './MediaLightboxModal.tsx';

interface PostCardProps {
  post: SocialPostData;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenComments: (post: SocialPostData) => void;
  onShare: (post: SocialPostData) => void;
  onFollowAuthor?: (authorUserId: string) => void;
  onEdit?: (post: SocialPostData) => void;
  onDelete?: (post: SocialPostData) => void;
  onHide?: (post: SocialPostData) => void;
  onReport?: (post: SocialPostData) => void;
  isPreview?: boolean;
}

const CATEGORY_LABELS: Record<SocialPostCategory, { en: string; hi: string }> = {
  SPORTS_POST: { en: 'Sports Update', hi: 'स्पोर्ट्स अपडेट' },
  TEAM_UPDATE: { en: 'Team Update', hi: 'टीम अपडेट' },
  PLAYER_UPDATE: { en: 'Player Highlight', hi: 'खिलाड़ी हाइलाइट' },
  TOURNAMENT_ANNOUNCEMENT: { en: 'Tournament', hi: 'टूर्नामेंट' },
  ACADEMY_ANNOUNCEMENT: { en: 'Academy', hi: 'अकादमी' },
  MATCH_MEDIA: { en: 'Match Moment', hi: 'मैच मोमेंट' },
  SPORTS_EVENT: { en: 'Sports Event', hi: 'स्पोर्ट्स इवेंट' },
  GENERAL: { en: 'Community', hi: 'कम्युनिटी' },
};

function formatPostTime(iso: string, isHi: boolean): string {
  const date = new Date(iso);
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return isHi ? 'अभी' : 'Just now';
  if (diffMin < 60) return isHi ? `${diffMin} मि. पहले` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isHi ? `${diffHr} घं. पहले` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return isHi ? `${diffDay} दि. पहले` : `${diffDay}d ago`;
  return date.toLocaleDateString(isHi ? 'hi-IN' : undefined, { month: 'short', day: 'numeric' });
}

function renderCaptionWithMentions(caption: string) {
  const tokens = caption.split(/(@[a-zA-Z0-9._]{3,30}|#[a-zA-Z0-9_]{2,40})/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('@') && token.length > 3) {
      const handle = token.slice(1).toLowerCase();
      return (
        <Link
          key={idx}
          to={`/u/${encodeURIComponent(handle)}`}
          className="text-[#EA580C] font-semibold hover:underline"
        >
          {token}
        </Link>
      );
    }
    if (token.startsWith('#') && token.length > 2) {
      return (
        <span key={idx} className="text-sky-500 font-medium">
          {token}
        </span>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function PostCard({
  post,
  onToggleLike,
  onToggleBookmark,
  onOpenComments,
  onShare,
  onFollowAuthor,
  onEdit,
  onDelete,
  onHide,
  onReport,
  isPreview = false,
}: PostCardProps) {
  const { customerUser } = useAuth();
  const { isDarkArena } = useCustomerTheme();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const [mediaIdx, setMediaIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unfollowConfirmOpen, setUnfollowConfirmOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [heartBurstPoint, setHeartBurstPoint] = useState<{ xPct: number; yPct: number } | null>(null);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [frameAspectRatio, setFrameAspectRatio] = useState<number>(4 / 5);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick(menuRef, menuOpen, () => setMenuOpen(false));

  const isOwner = Boolean(customerUser && customerUser.id === post.authorUserId);
  const mediaList = (post.mediaItems || []).filter(
    (m): m is typeof m & { type: 'image' | 'video' } =>
      m.type === 'image' || m.type === 'video'
  );
  const currentMedia = mediaList[mediaIdx] || null;
  const imageMediaItems = mediaList
    .filter((m) => m.type === 'image')
    .map((m) => ({ url: m.url, caption: post.caption }));
  const currentImageLightboxIndex = Math.max(
    0,
    imageMediaItems.findIndex((it) => it.url === currentMedia?.url)
  );
  const authorHandle = post.author?.username ? `@${post.author.username}` : '';
  const profileHref = post.author?.username
    ? `/u/${encodeURIComponent(post.author.username)}`
    : `/users/${post.authorUserId}`;

  useEffect(() => {
    if (mediaIdx >= mediaList.length && mediaList.length > 0) {
      setMediaIdx(0);
    }
  }, [mediaIdx, mediaList.length]);

  function triggerHeartLike(point?: { xPct: number; yPct: number }) {
    if (isPreview) return;
    hapticLight();
    setHeartBurstPoint(point || null);
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 680);
    if (!post.likedByMe) {
      onToggleLike(post.id);
    }
  }

  return (
    <article
      className={`${
        isPreview ? '' : 'cv-auto '
      }${
        isDarkArena
          ? 'bg-[#121927] border-b border-white/10 sm:border sm:border-white/10 text-white'
          : 'bg-white border-b border-slate-100 sm:border sm:border-slate-200/80 text-[#0B162B]'
      } rounded-none sm:rounded-2xl overflow-hidden`}
    >
      {/* Header */}
      <div className="px-[3px] sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Link
            to={isPreview ? '#' : profileHref}
            onClick={(e) => {
              if (isPreview) e.preventDefault();
            }}
            className="w-10 h-10 rounded-full overflow-hidden shrink-0"
          >
            <AppImage
              src={post.author?.avatarUrl}
              name={post.author?.name || 'M'}
              alt={post.author?.name || 'Athlete'}
              variant="avatar"
              maxWidth={128}
              showSkeleton={false}
              className="w-10 h-10 rounded-full text-sm font-bold"
              fallbackClassName="bg-gradient-to-br from-[#FF7A00] to-[#FF5500] text-white"
            />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                to={isPreview ? '#' : profileHref}
                onClick={(e) => {
                  if (isPreview) e.preventDefault();
                }}
                className={`font-bold text-[15px] hover:underline truncate leading-tight ${
                  isDarkArena ? 'text-white' : 'text-[#0B162B]'
                }`}
              >
                {post.author?.name || (isHi ? 'खिलाड़ी' : 'Athlete')}
              </Link>
              {post.linkedPlayer?.isVerified && (
                <BadgeCheck className="w-4 h-4 text-[#FF6B00] shrink-0" aria-label={isHi ? 'सत्यापित' : 'Verified'} />
              )}
              {post.approvalStatus === 'PENDING' && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                    isDarkArena
                      ? 'bg-amber-500/15 text-amber-200 border-amber-400/30'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  <span>{isHi ? 'समीक्षा लंबित' : 'Pending Admin Approval'}</span>
                </span>
              )}
              {post.approvalStatus === 'REJECTED' && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                    isDarkArena
                      ? 'bg-red-500/15 text-red-200 border-red-400/30'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  <span>{isHi ? 'अस्वीकृत' : 'Rejected'}</span>
                </span>
              )}
            </div>
            <div className={`flex items-center gap-1.5 text-[12px] mt-0.5 flex-wrap ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
              <span>{formatPostTime(post.createdAt, isHi)}</span>
              <span>·</span>
              <Globe className={`w-3.5 h-3.5 shrink-0 ${isDarkArena ? 'text-slate-500' : 'text-slate-400'}`} aria-hidden="true" />
              {post.sportType && (
                <>
                  <span>·</span>
                  <span className={`font-medium ${isDarkArena ? 'text-slate-300' : 'text-slate-500'}`}>{post.sportType}</span>
                </>
              )}
              {post.category !== 'SPORTS_POST' && post.category !== 'GENERAL' && (
                <>
                  <span>·</span>
                  <span>
                    {CATEGORY_LABELS[post.category]
                      ? isHi
                        ? CATEGORY_LABELS[post.category].hi
                        : CATEGORY_LABELS[post.category].en
                      : isHi
                      ? 'अपडेट'
                      : 'Update'}
                  </span>
                </>
              )}
              {post.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 truncate max-w-[140px]">
                    <MapPin className={`w-3 h-3 shrink-0 ${isDarkArena ? 'text-slate-500' : 'text-slate-400'}`} />
                    {post.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {!isPreview && (
          <div className="flex items-center gap-1 shrink-0">
            {!isOwner &&
              post.author &&
              onFollowAuthor &&
              (post.author.isFollowedByMe ? (
                <button
                  type="button"
                  onClick={() => setUnfollowConfirmOpen(true)}
                  className={`min-h-[32px] px-3 py-1.5 rounded-lg border text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    isDarkArena
                      ? 'border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{isHi ? 'फ़ॉलो किया' : 'Following'}</span>
                </button>
              ) : post.author.isFollowedByMe === false ? (
                <button
                  type="button"
                  onClick={() => onFollowAuthor(post.authorUserId)}
                  className="min-h-[32px] px-3.5 py-1.5 rounded-lg bg-[#FF6B00] text-white text-[12.5px] font-bold hover:bg-[#EA580C] inline-flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>
                    {post.author.followsMe
                      ? isHi
                        ? 'फ़ॉलो बैक'
                        : 'Follow Back'
                      : isHi
                      ? 'फ़ॉलो करें'
                      : 'Follow'}
                  </span>
                </button>
              ) : null)}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={isHi ? 'पोस्ट विकल्प' : 'Post options'}
                className={`min-h-[36px] min-w-[26px] rounded-lg inline-flex items-center justify-end pr-0 sm:justify-center cursor-pointer ${
                  isDarkArena
                    ? 'text-slate-300 hover:bg-white/10'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            {menuOpen && (
              <div
                className={`absolute right-0 mt-1 w-44 border rounded-xl shadow-lg py-1 z-20 text-xs font-semibold ${
                  isDarkArena
                    ? 'bg-[#172133] border-white/15 text-slate-200'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <Link
                  to={post.targetRoute || `/updates/${post.id}`}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 ${
                    isDarkArena ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isHi ? 'पोस्ट खोलें' : 'Open Destination'}</span>
                </Link>
                {!isOwner && post.author?.isFollowedByMe && onFollowAuthor && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setUnfollowConfirmOpen(true);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left ${
                      isDarkArena ? 'text-red-400 hover:bg-red-500/15' : 'text-red-600 hover:bg-red-50'
                    }`}
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                    <span>{isHi ? 'अनफ़ॉलो करें' : 'Unfollow'}</span>
                  </button>
                )}
                {isOwner && onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(post);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left ${
                      isDarkArena ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{isHi ? 'पोस्ट संपादित करें' : 'Edit Post'}</span>
                  </button>
                )}
                {isOwner && onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(post);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left ${
                      isDarkArena ? 'text-red-400 hover:bg-red-500/15' : 'text-red-600 hover:bg-red-50'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isHi ? 'पोस्ट हटाएं' : 'Delete Post'}</span>
                  </button>
                )}
                {onHide && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onHide(post);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left ${
                      isDarkArena ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>{isHi ? 'पोस्ट छुपाएं' : 'Hide Post'}</span>
                  </button>
                )}
                {!isOwner && onReport && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onReport(post);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left ${
                      isDarkArena ? 'text-red-400 hover:bg-red-500/15' : 'text-red-600 hover:bg-red-50'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{isHi ? 'रिपोर्ट करें' : 'Report Post'}</span>
                  </button>
                )}
              </div>
            )}
            </div>
          </div>
        )}
      </div>

      {/* Edge-to-edge Instagram-style Media Carousel (Zero Padding on Phone, Zero Black Side Bars) */}
      {mediaList.length > 0 && (
        <div className="px-0 sm:px-4">
          <MediaGalleryCarousel
            items={mediaList.map((m) => ({
              type: m.type,
              url: m.url,
              thumbnailUrl: m.thumbnailUrl,
              durationSeconds: m.durationSeconds,
              caption: post.caption,
              skillId: m.skillId,
            }))}
            activeIndex={mediaIdx}
            onIndexChange={setMediaIdx}
            title={post.author?.name || 'Sports Update'}
            isPreview={isPreview}
            variant="post"
            imageVariant="post"
            dotsBelow={mediaList.length > 1}
            containerClassName={`${isDarkArena ? 'bg-slate-900' : 'bg-slate-100'} rounded-none sm:rounded-2xl overflow-hidden`}
            slideClassName={isDarkArena ? 'bg-slate-900' : 'bg-slate-100'}
            slideStyle={{ aspectRatio: String(frameAspectRatio) }}
            imageClassName="w-full h-full object-cover"
            imageMaxWidth={1080}
            autoPlayVideoWhenVisible={!isPreview}
            showHeartBurst={showHeartBurst}
            heartBurstPoint={heartBurstPoint}
            onImageLoadSuccess={(idx, dims) => {
              if (idx === 0 && dims.width > 0 && dims.height > 0) {
                const raw = dims.width / dims.height;
                const clamped = Math.max(0.75, Math.min(1.91, raw));
                setFrameAspectRatio(Number(clamped.toFixed(3)));
              }
            }}
            onImageTap={(idx) => {
              setMediaIdx(idx);
              setLightboxOpen(true);
            }}
            onImageDoubleTap={(_idx, pt) => triggerHeartLike(pt)}
            onVideoDoubleTap={(_idx, _item, pt) => triggerHeartLike(pt)}
            onVideoTap={(_idx, item) => {
              if (isPreview) return;
              const postVideoState = {
                fromPostVideo: {
                  postId: post.id,
                  videoUrl: item.url,
                  thumbnailUrl: item.thumbnailUrl || '',
                  durationSeconds: item.durationSeconds ?? 0,
                  caption: post.caption || '',
                  sportType: post.sportType || 'Sports',
                  authorUserId: post.authorUserId,
                  author: post.author || null,
                  likesCount: post.likesCount,
                  commentsCount: post.commentsCount,
                  sharesCount: post.sharesCount,
                  likedByMe: post.likedByMe,
                  createdAt: post.createdAt,
                  skillId: item.skillId || undefined,
                },
              };
              if (item.skillId) {
                navigate(
                  `/skills/${encodeURIComponent(item.skillId)}?videoUrl=${encodeURIComponent(item.url)}&postId=${encodeURIComponent(post.id)}`,
                  { state: postVideoState }
                );
              } else {
                navigate(
                  `/skills?videoUrl=${encodeURIComponent(item.url)}&postId=${encodeURIComponent(post.id)}`,
                  { state: postVideoState }
                );
              }
            }}
          />
          {mediaList.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-2">
              {mediaList.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`View media ${idx + 1}`}
                  onClick={() => setMediaIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === mediaIdx
                      ? 'bg-[#EA580C] w-3.5'
                      : isDarkArena
                      ? 'bg-white/25 w-1.5 hover:bg-white/40'
                      : 'bg-slate-300 w-1.5 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Linked Entity Cards (Direct Navigation to Tournament, Academy, Team, Player) */}
      {post.linkedTournament && (
        <Link
          to={isPreview ? '#' : `/tournaments/${post.linkedTournament.id}`}
          onClick={(e) => {
            if (isPreview) e.preventDefault();
          }}
          className={`block mx-2.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
            isDarkArena
              ? 'bg-orange-500/10 border-orange-400/25 hover:bg-orange-500/15'
              : 'bg-orange-50/70 border-orange-200 hover:bg-orange-50'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AppImage
                src={post.linkedTournament.logoUrl}
                name={post.linkedTournament.name}
                alt={post.linkedTournament.name}
                variant="tournament"
                fallbackMode="icon"
                maxWidth={128}
                showSkeleton={false}
                className={`w-11 h-11 rounded-xl border shrink-0 ${
                  isDarkArena ? 'bg-white/10 border-orange-400/30' : 'bg-white border-orange-200'
                }`}
                fallbackClassName={isDarkArena ? 'bg-orange-500/20 text-[#F97316]' : 'bg-white text-[#EA580C]'}
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                  {isHi ? 'टूर्नामेंट घोषणा' : 'Tournament Announcement'}
                </p>
                <p className={`font-display font-bold text-sm truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                  {post.tournamentMeta?.pamphletTitle || post.linkedTournament.name}
                </p>
                <p className={`text-xs truncate ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                  {post.linkedTournament.sportType} · {post.linkedTournament.location || post.tournamentMeta?.city || (isHi ? 'स्थान जल्द' : 'Venue TBA')}
                </p>
              </div>
            </div>
            <span className="shrink-0 text-xs font-bold text-[#F97316] inline-flex items-center gap-1">
              <span>{isHi ? 'देखें' : 'View'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </div>
          {(post.tournamentMeta?.scheduleSummary || post.tournamentMeta?.registrationNote || post.linkedTournament.startDate) && (
            <div className={`mt-2 pt-2 border-t space-y-1 text-xs ${
              isDarkArena ? 'border-orange-400/20 text-slate-300' : 'border-orange-200/70 text-slate-700'
            }`}>
              {post.linkedTournament.startDate && (
                <p className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>
                    {isHi ? 'शुरुआत' : 'Starts'} {new Date(post.linkedTournament.startDate).toLocaleDateString(isHi ? 'hi-IN' : undefined)}
                  </span>
                </p>
              )}
              {post.tournamentMeta?.scheduleSummary && (
                <p>{post.tournamentMeta.scheduleSummary}</p>
              )}
              {post.tournamentMeta?.registrationNote && (
                <p className={`font-semibold ${isDarkArena ? 'text-emerald-400' : 'text-emerald-700'}`}>{post.tournamentMeta.registrationNote}</p>
              )}
            </div>
          )}
        </Link>
      )}

      {post.linkedAcademy && (
        <Link
          to={isPreview ? '#' : `/academies/${post.linkedAcademy.id}`}
          onClick={(e) => {
            if (isPreview) e.preventDefault();
          }}
          className={`block mx-2.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
            isDarkArena
              ? 'bg-sky-500/10 border-sky-400/25 hover:bg-sky-500/15'
              : 'bg-sky-50/70 border-sky-200 hover:bg-sky-50'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AppImage
                src={post.linkedAcademy.logoUrl}
                name={post.linkedAcademy.name}
                alt={post.linkedAcademy.name}
                variant="academy"
                fallbackMode="initials"
                maxWidth={128}
                showSkeleton={false}
                className={`w-10 h-10 rounded-xl border shrink-0 ${
                  isDarkArena ? 'bg-white/10 border-sky-400/30' : 'bg-white border-sky-200'
                }`}
                fallbackClassName={isDarkArena ? 'bg-sky-500/20 text-sky-300 font-bold text-xs' : 'bg-sky-100 text-sky-700 font-bold text-xs'}
              />
              <div className="min-w-0">
                <p className={`text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? 'text-sky-300' : 'text-sky-700'}`}>
                  {isHi ? 'स्पोर्ट्स अकादमी' : 'Sports Academy'}{' '}
                  {post.linkedAcademy.admissionOpen ? (isHi ? '· प्रवेश खुले' : '· Admissions Open') : ''}
                </p>
                <p className={`font-display font-bold text-sm truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                  {post.linkedAcademy.name}
                </p>
                <p className={`text-xs truncate ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                  {[post.linkedAcademy.city, post.linkedAcademy.state].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
            <ExternalLink className={`w-4 h-4 shrink-0 ${isDarkArena ? 'text-sky-300' : 'text-sky-700'}`} />
          </div>
        </Link>
      )}

      {post.linkedTeam && (
        <Link
          to={isPreview ? '#' : `/teams/${post.linkedTeam.id}`}
          onClick={(e) => {
            if (isPreview) e.preventDefault();
          }}
          className={`block mx-2.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
            isDarkArena
              ? 'bg-emerald-500/10 border-emerald-400/25 hover:bg-emerald-500/15'
              : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-50'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AppImage
                src={post.linkedTeam.logoUrl}
                name={post.linkedTeam.name}
                alt={post.linkedTeam.name}
                variant="team"
                fallbackMode="initials"
                maxWidth={128}
                showSkeleton={false}
                className={`w-10 h-10 rounded-xl border shrink-0 ${
                  isDarkArena ? 'bg-white/10 border-emerald-400/30' : 'bg-white border-emerald-200'
                }`}
                fallbackClassName="bg-emerald-700 text-white font-bold text-xs"
              />
              <div className="min-w-0">
                <p className={`text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  {isHi ? 'टीम प्रोफ़ाइल' : 'Team Profile'}
                </p>
                <p className={`font-display font-bold text-sm truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                  {post.linkedTeam.name}
                </p>
                <p className={`text-xs truncate ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                  {[post.linkedTeam.sportType, post.linkedTeam.city].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <ExternalLink className={`w-4 h-4 shrink-0 ${isDarkArena ? 'text-emerald-300' : 'text-emerald-700'}`} />
          </div>
        </Link>
      )}

      {post.linkedPlayer && (
        <Link
          to={
            isPreview
              ? '#'
              : post.linkedPlayer.uniquePlayerId
                ? `/players/id/${encodeURIComponent(post.linkedPlayer.uniquePlayerId)}`
                : `/players/${post.linkedPlayer.id}`
          }
          onClick={(e) => {
            if (isPreview) e.preventDefault();
          }}
          className={`block mx-2.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
            isDarkArena
              ? 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
              : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AppImage
                src={post.linkedPlayer.avatarUrl}
                name={post.linkedPlayer.name}
                alt={post.linkedPlayer.name}
                variant="player"
                fallbackMode="initials"
                maxWidth={128}
                showSkeleton={false}
                className={`w-10 h-10 rounded-full border shrink-0 ${
                  isDarkArena ? 'bg-white/10 border-white/15' : 'bg-white border-slate-200'
                }`}
                fallbackClassName="bg-slate-800 text-white font-bold text-xs"
              />
              <div className="min-w-0">
                <p className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                  <span>{isHi ? 'खिलाड़ी प्रोफ़ाइल' : 'Player Profile'}</span>
                  {post.linkedPlayer.isVerified && (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                </p>
                <p className={`font-display font-bold text-sm truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                  {post.linkedPlayer.name}
                </p>
                <p className={`text-xs truncate ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                  {[
                    post.linkedPlayer.sportType,
                    post.linkedPlayer.role,
                    post.linkedPlayer.jerseyNumber != null ? `#${post.linkedPlayer.jerseyNumber}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
            <ExternalLink className={`w-4 h-4 shrink-0 ${isDarkArena ? 'text-slate-400' : 'text-slate-600'}`} />
          </div>
        </Link>
      )}

      {/* Clean Instagram-Style Engagement Actions */}
      <div className="px-[3px] sm:px-4 pt-1.5 pb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-5">
          <button
            type="button"
            disabled={isPreview}
            aria-label={post.likedByMe ? (isHi ? 'पसंद हटाएं' : 'Unlike post') : (isHi ? 'पसंद करें' : 'Like post')}
            onClick={() => {
              hapticLight();
              onToggleLike(post.id);
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-[14px] font-semibold tabular-nums transition active:scale-95 cursor-pointer ${
              post.likedByMe
                ? 'text-red-500'
                : isDarkArena
                ? 'text-slate-100 hover:text-red-400'
                : 'text-[#0B162B] hover:text-red-600'
            }`}
          >
            <Heart
              className={`w-[22px] h-[22px] stroke-[1.9] ${post.likedByMe ? 'fill-red-500 text-red-500' : ''}`}
            />
            {post.likesCount > 0 && <span>{post.likesCount}</span>}
          </button>

          <button
            type="button"
            disabled={isPreview}
            aria-label={isHi ? 'टिप्पणियां' : 'Comments'}
            onClick={() => onOpenComments(post)}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-[14px] font-semibold tabular-nums transition active:scale-95 cursor-pointer ${
              isDarkArena ? 'text-slate-100 hover:text-white' : 'text-[#0B162B] hover:text-slate-900'
            }`}
          >
            <MessageCircle className="w-[22px] h-[22px] stroke-[1.9]" />
            {post.commentsCount > 0 && <span>{post.commentsCount}</span>}
          </button>

          <button
            type="button"
            disabled={isPreview}
            aria-label={isHi ? 'पोस्ट शेयर करें' : 'Share post'}
            onClick={() => onShare(post)}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-[14px] font-semibold tabular-nums transition active:scale-95 cursor-pointer ${
              isDarkArena ? 'text-slate-100 hover:text-[#FF6B00]' : 'text-[#0B162B] hover:text-[#FF6B00]'
            }`}
          >
            <Send className="w-[20px] h-[20px] stroke-[1.9]" />
            {post.sharesCount > 0 && <span>{post.sharesCount}</span>}
          </button>
        </div>

        <button
          type="button"
          disabled={isPreview}
          onClick={() => {
            hapticLight();
            onToggleBookmark(post.id);
          }}
          aria-label={post.bookmarkedByMe ? (isHi ? 'सेव हटाएं' : 'Remove bookmark') : (isHi ? 'पोस्ट सेव करें' : 'Save post')}
          className={`min-h-[38px] min-w-[30px] sm:min-w-[36px] mr-0 sm:-mr-1.5 inline-flex items-center justify-end sm:justify-center rounded-lg transition active:scale-95 cursor-pointer ${
            post.bookmarkedByMe
              ? 'text-[#FF6B00]'
              : isDarkArena
              ? 'text-slate-100 hover:text-white'
              : 'text-[#0B162B] hover:text-slate-900'
          }`}
        >
          <Bookmark className={`w-[22px] h-[22px] stroke-[1.9] ${post.bookmarkedByMe ? 'fill-[#FF6B00] text-[#FF6B00]' : ''}`} />
        </button>
      </div>

      {/* Caption below action bar like Instagram */}
      {post.caption && (
        <div
          className={`px-[3px] sm:px-4 pb-2.5 text-[13.5px] whitespace-pre-line break-words leading-snug ${
            isDarkArena ? 'text-slate-200' : 'text-slate-800'
          }`}
        >
          {(() => {
            const shouldTruncate = !captionExpanded && post.caption.length > 130;
            const visibleText = shouldTruncate
              ? `${post.caption.slice(0, 128).trimEnd()} `
              : post.caption;
            return (
              <>
                <span className={`font-bold mr-1.5 ${isDarkArena ? 'text-white' : 'text-[#0B162B]'}`}>
                  {post.author?.name || (isHi ? 'खिलाड़ी' : 'Athlete')}
                </span>
                <span>{renderCaptionWithMentions(visibleText)}</span>
                {shouldTruncate && (
                  <button
                    type="button"
                    onClick={() => setCaptionExpanded(true)}
                    className={`font-medium cursor-pointer ${
                      isDarkArena ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {isHi ? '...और पढ़ें' : '...more'}
                  </button>
                )}
              </>
            );
          })()}
        </div>
      )}

      {!isPreview && (
        <MediaLightboxModal
          open={lightboxOpen}
          items={imageMediaItems}
          initialIndex={currentImageLightboxIndex}
          title={post.author?.name || 'Sports Update'}
          isLiked={post.likedByMe}
          likesCount={post.likesCount}
          onToggleLike={() => onToggleLike(post.id)}
          onClose={() => setLightboxOpen(false)}
        />
      )}

      {unfollowConfirmOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setUnfollowConfirmOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div
            className={`w-full max-w-xs rounded-2xl border shadow-2xl overflow-hidden text-center ${
              isDarkArena ? 'bg-[#121927] border-white/15' : 'bg-white border-slate-200'
            }`}
          >
            <div className={`p-5 space-y-2 border-b ${isDarkArena ? 'border-white/10' : 'border-slate-100'}`}>
              <AppImage
                src={post.author?.avatarUrl}
                name={post.author?.name || 'M'}
                alt={post.author?.name || 'Athlete'}
                variant="avatar"
                maxWidth={128}
                showSkeleton={false}
                className="w-12 h-12 rounded-full text-base font-bold mx-auto"
                fallbackClassName="bg-slate-900 text-white"
              />
              <p className={`text-sm font-bold ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                {isHi
                  ? `${authorHandle || post.author?.name} को अनफ़ॉलो करें?`
                  : `Unfollow ${authorHandle || post.author?.name}?`}
              </p>
              <p className={`text-xs ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                {isHi
                  ? 'उनके अपडेट अब आपकी फ़ॉलोइंग फ़ीड में नहीं दिखेंगे।'
                  : 'Their updates will no longer appear in your Following feed.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setUnfollowConfirmOpen(false);
                onFollowAuthor?.(post.authorUserId);
              }}
              className={`w-full min-h-[46px] text-sm font-bold border-b ${
                isDarkArena
                  ? 'text-red-400 hover:bg-red-500/15 border-white/10'
                  : 'text-red-600 hover:bg-red-50 border-slate-100'
              }`}
            >
              {isHi ? 'अनफ़ॉलो करें' : 'Unfollow'}
            </button>
            <button
              type="button"
              onClick={() => setUnfollowConfirmOpen(false)}
              className={`w-full min-h-[46px] text-sm font-semibold ${
                isDarkArena ? 'text-slate-200 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isHi ? 'रद्द करें' : 'Cancel'}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
