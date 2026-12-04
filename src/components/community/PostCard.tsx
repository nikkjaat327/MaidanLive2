import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Share2,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import type { SocialPostCategory, SocialPostData } from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useOutsideClick } from '../../hooks/useOutsideClick.ts';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { optimizeThumbnailImageUrl } from '../../utils/imageOptimize.ts';
import { ShortVideoPlayer } from './ShortVideoPlayer.tsx';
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
  onReport?: (post: SocialPostData) => void;
  isPreview?: boolean;
}

const CATEGORY_LABELS: Record<SocialPostCategory, string> = {
  SPORTS_POST: 'Sports Update',
  TEAM_UPDATE: 'Team Update',
  PLAYER_UPDATE: 'Player Highlight',
  TOURNAMENT_ANNOUNCEMENT: 'Tournament',
  ACADEMY_ANNOUNCEMENT: 'Academy',
  MATCH_MEDIA: 'Match Moment',
  SPORTS_EVENT: 'Sports Event',
  GENERAL: 'Community',
};

function formatPostTime(iso: string): string {
  const date = new Date(iso);
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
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
        <span key={idx} className="text-sky-700 font-medium">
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
  onReport,
  isPreview = false,
}: PostCardProps) {
  const { customerUser } = useAuth();
  const [mediaIdx, setMediaIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unfollowConfirmOpen, setUnfollowConfirmOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const singleTapTimerRef = useRef<number | null>(null);
  const lastTapAtRef = useRef(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick(menuRef, menuOpen, () => setMenuOpen(false));

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  const isOwner = Boolean(customerUser && customerUser.id === post.authorUserId);
  const mediaList = post.mediaItems || [];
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

  function triggerHeartLike() {
    if (isPreview) return;
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 680);
    if (!post.likedByMe) {
      onToggleLike(post.id);
    }
  }

  function handleImageContainerClick() {
    if (isPreview || !currentMedia || currentMedia.type !== 'image') return;
    const now = Date.now();
    if (now - lastTapAtRef.current < 260) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapAtRef.current = 0;
      triggerHeartLike();
      return;
    }
    lastTapAtRef.current = now;
    if (singleTapTimerRef.current) {
      window.clearTimeout(singleTapTimerRef.current);
    }
    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      setLightboxOpen(true);
    }, 250);
  }

  return (
    <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={isPreview ? '#' : profileHref}
            onClick={(e) => {
              if (isPreview) e.preventDefault();
            }}
            className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold text-sm flex items-center justify-center overflow-hidden shrink-0"
          >
            {post.author?.avatarUrl ? (
              <img
                src={optimizeThumbnailImageUrl(resolveApiMediaUrl(post.author.avatarUrl), 96)}
                alt={post.author.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              (post.author?.name || 'M').charAt(0).toUpperCase()
            )}
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={isPreview ? '#' : profileHref}
                onClick={(e) => {
                  if (isPreview) e.preventDefault();
                }}
                className="font-bold text-sm text-slate-900 hover:underline truncate"
              >
                {post.author?.name || 'Athlete'}
              </Link>
              {authorHandle && (
                <span className="text-xs font-mono text-slate-500 truncate">{authorHandle}</span>
              )}
              {post.approvalStatus === 'PENDING' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                  <Clock className="w-3 h-3" />
                  <span>Pending Admin Approval</span>
                </span>
              )}
              {post.approvalStatus === 'REJECTED' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold">
                  <span>Rejected</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
              <span>{CATEGORY_LABELS[post.category] || 'Sports Update'}</span>
              {post.sportType && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-slate-700">{post.sportType}</span>
                </>
              )}
              {post.location && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 truncate max-w-[140px]">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    {post.location}
                  </span>
                </>
              )}
              <span>·</span>
              <span>{formatPostTime(post.createdAt)}</span>
            </div>
          </div>
        </div>

        {!isPreview && (
          <div className="flex items-center gap-1.5 shrink-0">
            {!isOwner &&
              post.author &&
              onFollowAuthor &&
              (post.author.isFollowedByMe ? (
                <button
                  type="button"
                  onClick={() => setUnfollowConfirmOpen(true)}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold hover:bg-slate-100 inline-flex items-center gap-1"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Following</span>
                </button>
              ) : post.author.isFollowedByMe === false ? (
                <button
                  type="button"
                  onClick={() => onFollowAuthor(post.authorUserId)}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 inline-flex items-center gap-1 shadow-xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{post.author.followsMe ? 'Follow Back' : 'Follow'}</span>
                </button>
              ) : null)}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Post options"
                className="min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            {menuOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-20 text-xs font-semibold">
                <Link
                  to={post.targetRoute || `/updates/${post.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Destination</span>
                </Link>
                {!isOwner && post.author?.isFollowedByMe && onFollowAuthor && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setUnfollowConfirmOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 text-left"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                    <span>Unfollow</span>
                  </button>
                )}
                {isOwner && onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(post);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 text-left"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Post</span>
                  </button>
                )}
                {isOwner && onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(post);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 text-left"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Post</span>
                  </button>
                )}
                {!isOwner && onReport && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onReport(post);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 text-left"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report Post</span>
                  </button>
                )}
              </div>
            )}
            </div>
          </div>
        )}
      </div>

      {/* Media Carousel (Images + <=15s Short Videos) */}
      {currentMedia && (
        <div className="relative bg-slate-950 border-y border-slate-100">
          {currentMedia.type === 'video' ? (
            <ShortVideoPlayer
              src={resolveApiMediaUrl(currentMedia.url)}
              poster={currentMedia.thumbnailUrl ? resolveApiMediaUrl(currentMedia.thumbnailUrl) : undefined}
              durationSeconds={currentMedia.durationSeconds}
              autoPlayWhenVisible={!isPreview}
              className="aspect-[4/5] sm:aspect-video"
            />
          ) : (
            <div
              onClick={handleImageContainerClick}
              role={!isPreview ? 'button' : undefined}
              tabIndex={!isPreview ? 0 : undefined}
              onKeyDown={(e) => {
                if (!isPreview && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  setLightboxOpen(true);
                }
              }}
              aria-label={!isPreview ? 'Tap photo to open full frame, double-tap to like' : undefined}
              className="relative w-full max-h-[540px] flex items-center justify-center bg-slate-950 cursor-pointer select-none"
            >
              <img
                src={optimizeThumbnailImageUrl(resolveApiMediaUrl(currentMedia.url), 960)}
                alt={post.caption || 'Sports update'}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full max-h-[540px] object-contain"
              />
              {showHeartBurst && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <Heart className="w-20 h-20 text-rose-500 fill-rose-500 animate-ping opacity-90" />
                </div>
              )}
            </div>
          )}

          {mediaList.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous media"
                onClick={(e) => {
                  e.stopPropagation();
                  setMediaIdx((i) => (i - 1 + mediaList.length) % mediaList.length);
                }}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next media"
                onClick={(e) => {
                  e.stopPropagation();
                  setMediaIdx((i) => (i + 1) % mediaList.length);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/45">
                {mediaList.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMediaIdx(idx);
                    }}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${
                      idx === mediaIdx ? 'bg-white w-3' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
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
          className="block mx-4 mt-3 p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 hover:bg-orange-50 transition"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white border border-orange-200 flex items-center justify-center overflow-hidden shrink-0">
                {post.linkedTournament.logoUrl ? (
                  <img
                    src={optimizeThumbnailImageUrl(
                      resolveApiMediaUrl(post.linkedTournament.logoUrl),
                      128
                    )}
                    alt={post.linkedTournament.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Trophy className="w-5 h-5 text-[#EA580C]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                  Tournament Announcement
                </p>
                <p className="font-display font-bold text-sm text-slate-900 truncate">
                  {post.tournamentMeta?.pamphletTitle || post.linkedTournament.name}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {post.linkedTournament.sportType} · {post.linkedTournament.location || post.tournamentMeta?.city || 'Venue TBA'}
                </p>
              </div>
            </div>
            <span className="shrink-0 text-xs font-bold text-[#EA580C] inline-flex items-center gap-1">
              <span>View</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </div>
          {(post.tournamentMeta?.scheduleSummary || post.tournamentMeta?.registrationNote || post.linkedTournament.startDate) && (
            <div className="mt-2.5 pt-2.5 border-t border-orange-200/70 space-y-1 text-xs text-slate-700">
              {post.linkedTournament.startDate && (
                <p className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>
                    Starts {new Date(post.linkedTournament.startDate).toLocaleDateString()}
                  </span>
                </p>
              )}
              {post.tournamentMeta?.scheduleSummary && (
                <p className="text-slate-700">{post.tournamentMeta.scheduleSummary}</p>
              )}
              {post.tournamentMeta?.registrationNote && (
                <p className="font-semibold text-emerald-700">{post.tournamentMeta.registrationNote}</p>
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
          className="block mx-4 mt-3 p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 hover:bg-sky-50 transition"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white border border-sky-200 flex items-center justify-center overflow-hidden shrink-0">
                {post.linkedAcademy.logoUrl ? (
                  <img
                    src={optimizeThumbnailImageUrl(
                      resolveApiMediaUrl(post.linkedAcademy.logoUrl),
                      128
                    )}
                    alt={post.linkedAcademy.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Building2 className="w-5 h-5 text-sky-600" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                  Sports Academy {post.linkedAcademy.admissionOpen ? '· Admissions Open' : ''}
                </p>
                <p className="font-display font-bold text-sm text-slate-900 truncate">
                  {post.linkedAcademy.name}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {[post.linkedAcademy.city, post.linkedAcademy.state].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-sky-700 shrink-0" />
          </div>
        </Link>
      )}

      {post.linkedTeam && (
        <Link
          to={isPreview ? '#' : `/teams/${post.linkedTeam.id}`}
          onClick={(e) => {
            if (isPreview) e.preventDefault();
          }}
          className="block mx-4 mt-3 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 hover:bg-emerald-50 transition"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center overflow-hidden shrink-0">
                {post.linkedTeam.logoUrl ? (
                  <img
                    src={optimizeThumbnailImageUrl(
                      resolveApiMediaUrl(post.linkedTeam.logoUrl),
                      128
                    )}
                    alt={post.linkedTeam.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Users className="w-5 h-5 text-emerald-700" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Team Profile
                </p>
                <p className="font-display font-bold text-sm text-slate-900 truncate">
                  {post.linkedTeam.name}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {[post.linkedTeam.sportType, post.linkedTeam.city].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-emerald-700 shrink-0" />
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
          className="block mx-4 mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 transition"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                {post.linkedPlayer.avatarUrl ? (
                  <img
                    src={optimizeThumbnailImageUrl(
                      resolveApiMediaUrl(post.linkedPlayer.avatarUrl),
                      128
                    )}
                    alt={post.linkedPlayer.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserCheck className="w-5 h-5 text-slate-600" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <span>Player Profile</span>
                  {post.linkedPlayer.isVerified && (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                </p>
                <p className="font-display font-bold text-sm text-slate-900 truncate">
                  {post.linkedPlayer.name}
                </p>
                <p className="text-xs text-slate-600 truncate">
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
            <ExternalLink className="w-4 h-4 text-slate-600 shrink-0" />
          </div>
        </Link>
      )}

      {/* Engagement Actions */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled={isPreview}
            onClick={() => onToggleLike(post.id)}
            className={`min-h-[36px] inline-flex items-center gap-1.5 text-sm font-semibold transition ${
              post.likedByMe ? 'text-red-600' : 'text-slate-700 hover:text-red-600'
            }`}
          >
            <Heart className={`w-5 h-5 ${post.likedByMe ? 'fill-red-600' : ''}`} />
            <span>{post.likesCount}</span>
          </button>

          <button
            type="button"
            disabled={isPreview}
            onClick={() => onOpenComments(post)}
            className="min-h-[36px] inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900 transition"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{post.commentsCount}</span>
          </button>

          <button
            type="button"
            disabled={isPreview}
            onClick={() => onShare(post)}
            className="min-h-[36px] inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-[#EA580C] transition"
          >
            <Share2 className="w-5 h-5" />
            {post.sharesCount > 0 && <span>{post.sharesCount}</span>}
          </button>
        </div>

        <button
          type="button"
          disabled={isPreview}
          onClick={() => onToggleBookmark(post.id)}
          aria-label={post.bookmarkedByMe ? 'Remove bookmark' : 'Save post'}
          className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg transition ${
            post.bookmarkedByMe ? 'text-[#EA580C]' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bookmark className={`w-5 h-5 ${post.bookmarkedByMe ? 'fill-[#EA580C]' : ''}`} />
        </button>
      </div>

      {/* Caption & Comment Link */}
      <div className="px-4 pb-4 space-y-1.5">
        {post.caption && (
          <p className="text-sm text-slate-800 whitespace-pre-line break-words">
            <span className="font-bold text-slate-900 mr-1.5">
              {post.author?.username || post.author?.name}
            </span>
            {renderCaptionWithMentions(post.caption)}
          </p>
        )}
        {post.commentsCount > 0 && !isPreview && (
          <button
            type="button"
            onClick={() => onOpenComments(post)}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            View all {post.commentsCount} comments
          </button>
        )}
      </div>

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
          <div className="w-full max-w-xs bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden text-center">
            <div className="p-5 space-y-2 border-b border-slate-100">
              <div className="w-12 h-12 rounded-full bg-slate-900 text-white font-bold text-base flex items-center justify-center overflow-hidden mx-auto">
                {post.author?.avatarUrl ? (
                  <img
                    src={optimizeThumbnailImageUrl(resolveApiMediaUrl(post.author.avatarUrl), 128)}
                    alt={post.author.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (post.author?.name || 'M').charAt(0).toUpperCase()
                )}
              </div>
              <p className="text-sm font-bold text-slate-900">
                Unfollow {authorHandle || post.author?.name}?
              </p>
              <p className="text-xs text-slate-500">
                Their updates will no longer appear in your Following feed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setUnfollowConfirmOpen(false);
                onFollowAuthor?.(post.authorUserId);
              }}
              className="w-full min-h-[46px] text-sm font-bold text-red-600 hover:bg-red-50 border-b border-slate-100"
            >
              Unfollow
            </button>
            <button
              type="button"
              onClick={() => setUnfollowConfirmOpen(false)}
              className="w-full min-h-[46px] text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
