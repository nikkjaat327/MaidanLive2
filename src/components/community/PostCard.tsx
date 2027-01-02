import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  Calendar,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Globe,
  GraduationCap,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  MoreVertical,
  Pencil,
  PlusCircle,
  Radio,
  Send,
  ShieldCheck,
  Tag,
  Trash2,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  communityService,
  type SocialCaptionMention,
  type SocialMediaTag,
  type SocialPostCategory,
  type SocialPostData,
  type SocialTagEntityType,
} from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { hapticLight } from '../../utils/haptics.ts';
import { AppImage } from '../common/AppImage.tsx';
import { MediaGalleryCarousel } from './MediaGalleryCarousel.tsx';

interface PostCardProps {
  post: SocialPostData;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenComments: (post: SocialPostData) => void;
  onShare: (post: SocialPostData) => void;
  onAddToHuddle?: (post: SocialPostData) => void;
  onFollowAuthor?: (authorUserId: string) => void;
  onEdit?: (post: SocialPostData) => void;
  onDelete?: (post: SocialPostData) => void;
  onHide?: (post: SocialPostData) => void;
  onReport?: (post: SocialPostData) => void;
  onPostUpdated?: (updated: SocialPostData) => void;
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

const ENTITY_TYPE_LABELS: Record<SocialTagEntityType, { en: string; hi: string }> = {
  user: { en: 'User', hi: 'यूज़र' },
  player: { en: 'Player', hi: 'खिलाड़ी' },
  team: { en: 'Team', hi: 'टीम' },
  tournament: { en: 'Tournament', hi: 'टूर्नामेंट' },
  academy: { en: 'Academy', hi: 'अकादमी' },
  match: { en: 'Match', hi: 'मैच' },
};

function getTagEntityRoute(tag: {
  entityType: SocialTagEntityType;
  entityId: string;
  username?: string;
}): string {
  const safeId = encodeURIComponent(tag.entityId);
  const safeUser = tag.username ? encodeURIComponent(tag.username) : '';
  switch (tag.entityType) {
    case 'player':
      return safeUser ? `/players/id/${safeUser}` : `/players/${safeId}`;
    case 'team':
      return `/teams/${safeId}`;
    case 'tournament':
      return `/tournaments/${safeId}`;
    case 'academy':
      return `/academies/${safeId}`;
    case 'match':
      return `/live/${safeId}`;
    case 'user':
    default:
      return safeUser ? `/u/${safeUser}` : `/users/${safeId}`;
  }
}

function renderEntityTypeIcon(entityType: SocialTagEntityType, className = 'w-3.5 h-3.5') {
  switch (entityType) {
    case 'team':
      return <Users className={className} />;
    case 'tournament':
      return <Trophy className={className} />;
    case 'academy':
      return <GraduationCap className={className} />;
    case 'match':
      return <Radio className={className} />;
    case 'player':
      return <ShieldCheck className={className} />;
    case 'user':
    default:
      return <UserCheck className={className} />;
  }
}

function renderCaptionWithMentions(
  caption: string,
  captionMentions?: SocialCaptionMention[],
  isPreview?: boolean
) {
  const mentions = Array.isArray(captionMentions) ? captionMentions : [];
  const lookup = new Map<string, SocialCaptionMention>();
  const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactMentionPatterns: string[] = [];

  for (const m of mentions) {
    if (m.username) {
      const k = m.username.trim().toLowerCase();
      if (k) {
        lookup.set(k, m);
        exactMentionPatterns.push(`@${escapeRe(m.username.trim())}`);
      }
    }
    if (m.displayName) {
      const cleanName = m.displayName.trim();
      if (cleanName) {
        lookup.set(cleanName.toLowerCase(), m);
        lookup.set(cleanName.replace(/\s+/g, '').toLowerCase(), m);
        exactMentionPatterns.push(`@${escapeRe(cleanName)}`);
      }
    }
  }

  exactMentionPatterns.sort((a, b) => b.length - a.length);
  const patternParts = [
    ...exactMentionPatterns,
    '@[a-zA-Z0-9._]{2,40}',
    '#[a-zA-Z0-9_]{2,40}',
  ];
  const combinedRe = new RegExp(`(${patternParts.join('|')})`, 'gi');

  const tokens = caption.split(combinedRe);
  return tokens.map((token, idx) => {
    if (!token) return null;
    if (token.startsWith('@') && token.length > 2) {
      const rawKey = token.slice(1).trim().toLowerCase();
      const matched =
        lookup.get(rawKey) || lookup.get(rawKey.replace(/\s+/g, ''));
      const href = matched
        ? getTagEntityRoute(matched)
        : `/u/${encodeURIComponent(rawKey)}`;
      if (isPreview) {
        return (
          <span key={idx} className="text-[#EA580C] font-semibold">
            {token}
          </span>
        );
      }
      return (
        <Link
          key={idx}
          to={href}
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
  onAddToHuddle,
  onFollowAuthor,
  onEdit,
  onDelete,
  onHide,
  onReport,
  onPostUpdated,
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
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [heartBurstPoint, setHeartBurstPoint] = useState<{ xPct: number; yPct: number } | null>(null);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [frameAspectRatio, setFrameAspectRatio] = useState<number>(4 / 5);
  const [tagsRevealed, setTagsRevealed] = useState(false);
  const [manageTagsOpen, setManageTagsOpen] = useState(false);
  const [localMediaTags, setLocalMediaTags] = useState<SocialMediaTag[]>(post.mediaTags || []);
  const [localShowMediaTags, setLocalShowMediaTags] = useState<boolean>(post.showMediaTags !== false);
  const [tagUpdatingKey, setTagUpdatingKey] = useState<string | null>(null);
  const [tagUpdateError, setTagUpdateError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick(menuRef, menuOpen, () => setMenuOpen(false));

  useEffect(() => {
    setLocalMediaTags(post.mediaTags || []);
    setLocalShowMediaTags(post.showMediaTags !== false);
  }, [post.id, post.mediaTags, post.showMediaTags]);

  const isOwner = Boolean(customerUser && customerUser.id === post.authorUserId);
  const mediaList = (post.mediaItems || []).filter(
    (m): m is typeof m & { type: 'image' | 'video' } =>
      m.type === 'image' || m.type === 'video'
  );
  const currentMedia = mediaList[mediaIdx] || null;
  const authorHandle = post.author?.username ? `@${post.author.username}` : '';
  const profileHref = post.author?.username
    ? `/u/${encodeURIComponent(post.author.username)}`
    : `/users/${post.authorUserId}`;

  const approvedMediaTags = localMediaTags.filter(
    (t) => t.approvalStatus !== 'rejected' && t.approvalStatus !== 'pending'
  );
  const visibleSlideTags =
    localShowMediaTags === false
      ? []
      : (isOwner ? localMediaTags : approvedMediaTags).filter(
          (t) => t.mediaIndex === mediaIdx && t.isVisible !== false
        );
  const hasAnyTagButtonForSlide = isOwner
    ? localMediaTags.length > 0
    : localShowMediaTags !== false &&
      approvedMediaTags.some((t) => t.mediaIndex === mediaIdx && t.isVisible !== false);
  const visibleTagCountTotal =
    localShowMediaTags === false
      ? 0
      : localMediaTags.filter((t) => t.isVisible !== false).length;

  useEffect(() => {
    if (mediaIdx >= mediaList.length && mediaList.length > 0) {
      setMediaIdx(0);
    }
  }, [mediaIdx, mediaList.length]);

  async function handleUpdateTagVisibility(payload: {
    action?: 'hide_all' | 'show_all';
    tagId?: string;
    isVisible?: boolean;
  }) {
    if (isPreview || !isOwner) return;
    const busyKey = payload.action || payload.tagId || 'all';
    setTagUpdatingKey(busyKey);
    setTagUpdateError(null);
    try {
      const updated = await communityService.updatePostTagsVisibility(post.id, payload);
      setLocalMediaTags(updated.mediaTags || []);
      setLocalShowMediaTags(updated.showMediaTags !== false);
      onPostUpdated?.(updated);
    } catch {
      setTagUpdateError(
        isHi ? 'टैग अपडेट नहीं हो सके। दोबारा कोशिश करें।' : 'Could not update tags. Please try again.'
      );
    } finally {
      setTagUpdatingKey(null);
    }
  }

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
      <div className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2">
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
                className={`min-h-[36px] min-w-[32px] -mr-1.5 rounded-lg inline-flex items-center justify-center cursor-pointer ${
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
          <div className="relative rounded-none sm:rounded-2xl overflow-hidden">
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

            {/* Positioned Media Tags Overlay (Separate from Caption Mentions) */}
            {tagsRevealed && visibleSlideTags.length > 0 && (
              <div className="pointer-events-none absolute inset-0 z-20">
                {visibleSlideTags.map((tag) => {
                  const xPct = Math.max(14, Math.min(86, Number(tag.x ?? 50)));
                  const yPct = Math.max(12, Math.min(88, Number(tag.y ?? 50)));
                  const href = getTagEntityRoute(tag);
                  return isPreview ? (
                    <span
                      key={tag.id}
                      style={{
                        left: `${xPct}%`,
                        top: `${yPct}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="pointer-events-auto absolute inline-flex items-center gap-1.5 max-w-[180px] px-2.5 py-1 rounded-lg bg-slate-950/88 text-white border border-white/20 shadow-lg text-[11.5px] font-bold backdrop-blur-sm"
                    >
                      {renderEntityTypeIcon(tag.entityType, 'w-3 h-3 text-[#FF8A33] shrink-0')}
                      <span className="truncate">{tag.displayName}</span>
                    </span>
                  ) : (
                    <Link
                      key={tag.id}
                      to={href}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        left: `${xPct}%`,
                        top: `${yPct}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className="pointer-events-auto absolute inline-flex items-center gap-1.5 max-w-[190px] px-2.5 py-1.5 rounded-lg bg-slate-950/88 hover:bg-[#FF6B00] text-white border border-white/20 shadow-lg text-[11.5px] font-bold backdrop-blur-sm transition-colors"
                    >
                      {renderEntityTypeIcon(tag.entityType, 'w-3 h-3 text-[#FF8A33] shrink-0')}
                      <span className="truncate">{tag.displayName}</span>
                      {tag.isVerified && (
                        <BadgeCheck className="w-3 h-3 text-sky-400 shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Bottom-Left Instagram-style Media Tag Button */}
            {hasAnyTagButtonForSlide && (
              <div className="absolute bottom-3 left-3 z-30 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (visibleSlideTags.length > 0) {
                      setTagsRevealed((prev) => !prev);
                    } else if (isOwner) {
                      setManageTagsOpen((prev) => !prev);
                    }
                  }}
                  aria-label={tagsRevealed ? (isHi ? 'टैग छुपाएं' : 'Hide tags') : (isHi ? 'टैग दिखाएं' : 'Show tags')}
                  className={`min-h-[34px] min-w-[34px] px-2.5 rounded-full border inline-flex items-center justify-center gap-1 text-[11px] font-bold shadow-md backdrop-blur-sm transition cursor-pointer ${
                    tagsRevealed
                      ? 'bg-[#FF6B00] border-[#FF8A33] text-white'
                      : 'bg-slate-950/75 border-white/20 text-white hover:bg-slate-900'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  {visibleSlideTags.length > 0 && (
                    <span className="tabular-nums">{visibleSlideTags.length}</span>
                  )}
                </button>
                {isOwner && !isPreview && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setManageTagsOpen((prev) => !prev);
                    }}
                    className="min-h-[34px] px-2.5 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-md backdrop-blur-sm cursor-pointer"
                  >
                    {localShowMediaTags ? (
                      <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    <span>{isHi ? 'टैग' : 'Manage'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Author Media Tags Visibility Panel (Individual + Combined Hide/Show All) */}
          {isOwner && !isPreview && manageTagsOpen && localMediaTags.length > 0 && (
            <div
              className={`mx-3.5 sm:mx-0 mt-2 p-3 rounded-xl border space-y-2.5 ${
                isDarkArena
                  ? 'bg-[#0F172A] border-white/15 text-slate-100'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold">
                    {isHi ? 'मीडिया टैग नियंत्रण' : 'Media Tag Visibility'}
                  </p>
                  <p className={`text-[11px] ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                    {visibleTagCountTotal} / {localMediaTags.length} {isHi ? 'दर्शकों को दिख रहे हैं' : 'visible to viewers'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={tagUpdatingKey !== null}
                    onClick={() => void handleUpdateTagVisibility({ action: 'hide_all' })}
                    className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                      isDarkArena
                        ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200'
                        : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tagUpdatingKey === 'hide_all' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <EyeOff className="w-3 h-3" />
                    )}
                    <span>{isHi ? 'सब छुपाएं' : 'Hide All'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={tagUpdatingKey !== null}
                    onClick={() => void handleUpdateTagVisibility({ action: 'show_all' })}
                    className="min-h-[32px] px-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA580C] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {tagUpdatingKey === 'show_all' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Eye className="w-3 h-3" />
                    )}
                    <span>{isHi ? 'सब दिखाएं' : 'Show All'}</span>
                  </button>
                </div>
              </div>

              {tagUpdateError && (
                <p className="text-[11px] font-semibold text-red-500">{tagUpdateError}</p>
              )}

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                {localMediaTags.map((tag) => {
                  const effectivelyVisible = localShowMediaTags !== false && tag.isVisible !== false;
                  const typeLabel = ENTITY_TYPE_LABELS[tag.entityType]
                    ? isHi
                      ? ENTITY_TYPE_LABELS[tag.entityType].hi
                      : ENTITY_TYPE_LABELS[tag.entityType].en
                    : tag.entityType;
                  return (
                    <div
                      key={tag.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${
                        isDarkArena
                          ? 'bg-white/[0.04] border-white/10'
                          : 'bg-white border-slate-200/80'
                      }`}
                    >
                      <Link
                        to={getTagEntityRoute(tag)}
                        className="flex items-center gap-2 min-w-0 flex-1"
                      >
                        <span className="w-7 h-7 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center shrink-0">
                          {renderEntityTypeIcon(tag.entityType, 'w-3.5 h-3.5')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{tag.displayName}</p>
                          <p className={`text-[10.5px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                            {typeLabel}
                            {mediaList.length > 1 ? ` · Slide ${tag.mediaIndex + 1}` : ''}
                            {!effectivelyVisible ? ` · ${isHi ? 'छुपाया गया' : 'Hidden'}` : ''}
                          </p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        disabled={tagUpdatingKey !== null}
                        onClick={() =>
                          void handleUpdateTagVisibility({
                            tagId: tag.id,
                            isVisible: !(tag.isVisible !== false),
                          })
                        }
                        className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50 ${
                          tag.isVisible !== false
                            ? isDarkArena
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : isDarkArena
                            ? 'border-white/15 bg-white/5 text-slate-400'
                            : 'border-slate-200 bg-slate-100 text-slate-500'
                        }`}
                      >
                        {tagUpdatingKey === tag.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : tag.isVisible !== false ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                        <span>{tag.isVisible !== false ? (isHi ? 'दिख रहा' : 'Shown') : (isHi ? 'छुपा' : 'Hidden')}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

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
          className={`block mx-3.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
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
          className={`block mx-3.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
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
          className={`block mx-3.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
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
          className={`block mx-3.5 sm:mx-4 mt-2.5 p-3 rounded-xl border transition ${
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
      <div className="px-3.5 sm:px-4 pt-2 pb-1.5 flex items-center justify-between">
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

          {onAddToHuddle && (
            <button
              type="button"
              disabled={isPreview}
              aria-label={isHi ? 'हडल में जोड़ें' : 'Add to Huddle'}
              title={isHi ? 'हडल में जोड़ें' : 'Add to Huddle'}
              onClick={() => {
                hapticLight();
                onAddToHuddle(post);
              }}
              className={`min-h-[38px] inline-flex items-center gap-1.5 text-[13px] font-semibold transition active:scale-95 cursor-pointer ${
                isDarkArena ? 'text-slate-100 hover:text-[#FF6B00]' : 'text-[#0B162B] hover:text-[#FF6B00]'
              }`}
            >
              <PlusCircle className="w-[21px] h-[21px] stroke-[1.9]" />
              <span className="hidden sm:inline">{isHi ? 'हडल' : 'Huddle'}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={isPreview}
          onClick={() => {
            hapticLight();
            onToggleBookmark(post.id);
          }}
          aria-label={post.bookmarkedByMe ? (isHi ? 'सेव हटाएं' : 'Remove bookmark') : (isHi ? 'पोस्ट सेव करें' : 'Save post')}
          className={`min-h-[38px] min-w-[32px] -mr-1.5 inline-flex items-center justify-center rounded-lg transition active:scale-95 cursor-pointer ${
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
          className={`px-3.5 sm:px-4 pb-3 text-[13.5px] whitespace-pre-line break-words leading-snug ${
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
                <span>{renderCaptionWithMentions(visibleText, post.captionMentions, isPreview)}</span>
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
