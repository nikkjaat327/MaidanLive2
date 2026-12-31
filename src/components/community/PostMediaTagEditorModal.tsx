import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Radio,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  communityService,
  type SocialEntitySearchResult,
  type SocialMediaTag,
  type SocialTagEntityType,
} from '../../services/community/communityService.ts';
import { AppImage } from '../common/AppImage.tsx';

export interface PostTagEditorSlide {
  id: string;
  type: 'image' | 'video';
  previewUrl: string;
  posterUrl?: string;
}

interface PostMediaTagEditorModalProps {
  open: boolean;
  slides: PostTagEditorSlide[];
  mediaTags: SocialMediaTag[];
  showMediaTags: boolean;
  isDarkArena: boolean;
  onClose: () => void;
  onChangeTags: (tags: SocialMediaTag[]) => void;
  onChangeShowMediaTags: (show: boolean) => void;
}

const CATEGORIES: Array<{ value: 'all' | SocialTagEntityType; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'user', label: 'Users' },
  { value: 'player', label: 'Players' },
  { value: 'team', label: 'Teams' },
  { value: 'tournament', label: 'Tournaments' },
  { value: 'academy', label: 'Academies' },
  { value: 'match', label: 'Matches' },
];

const TYPE_LABEL: Record<SocialTagEntityType, string> = {
  user: 'User',
  player: 'Player',
  team: 'Team',
  tournament: 'Tournament',
  academy: 'Academy',
  match: 'Match',
};

function renderTypeIcon(type: SocialTagEntityType, className = 'w-3.5 h-3.5') {
  switch (type) {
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

export function PostMediaTagEditorModal({
  open,
  slides,
  mediaTags,
  showMediaTags,
  isDarkArena,
  onClose,
  onChangeTags,
  onChangeShowMediaTags,
}: PostMediaTagEditorModalProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [pendingPoint, setPendingPoint] = useState<{ x: number; y: number } | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | SocialTagEntityType>('all');
  const [results, setResults] = useState<SocialEntitySearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [draggingTagId, setDraggingTagId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setSlideIdx((prev) => (prev >= slides.length ? 0 : prev));
    setPendingPoint(null);
    setQuery('');
    setSearchError(null);
  }, [open, slides.length]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const list = await communityService.searchSocialEntities(trimmed, category, 12);
        if (!cancelled) setResults(list);
      } catch {
        if (!cancelled) {
          setResults([]);
          setSearchError('Could not search right now.');
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query, category]);

  if (!open || slides.length === 0) return null;

  const safeSlideIdx = Math.max(0, Math.min(slides.length - 1, slideIdx));
  const activeSlide = slides[safeSlideIdx];
  const slideTags = mediaTags.filter((t) => t.mediaIndex === safeSlideIdx);
  const visibleCount = showMediaTags ? mediaTags.filter((t) => t.isVisible !== false).length : 0;

  function calcPercentPoint(clientX: number, clientY: number): { x: number; y: number } {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: 50, y: 50 };
    }
    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    return {
      x: Math.round(Math.max(10, Math.min(90, rawX)) * 10) / 10,
      y: Math.round(Math.max(10, Math.min(90, rawY)) * 10) / 10,
    };
  }

  function handleStageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (draggingTagId) return;
    if ((e.target as HTMLElement).closest('[data-tag-pill="true"]')) return;
    setPendingPoint(calcPercentPoint(e.clientX, e.clientY));
  }

  function handleAddTag(item: SocialEntitySearchResult) {
    const duplicate = mediaTags.some(
      (t) =>
        t.mediaIndex === safeSlideIdx &&
        t.entityType === item.entityType &&
        t.entityId === item.entityId
    );
    if (duplicate) return;

    const pt = pendingPoint || {
      x: Math.min(82, 26 + ((slideTags.length * 14) % 52)),
      y: Math.min(82, 28 + ((slideTags.length * 12) % 48)),
    };
    const nextTag: SocialMediaTag = {
      id: `mtag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      mediaIndex: safeSlideIdx,
      entityType: item.entityType,
      entityId: item.entityId,
      displayName: item.displayName,
      username: item.username || undefined,
      avatarUrl: item.avatarUrl || undefined,
      isVerified: item.isVerified,
      x: pt.x,
      y: pt.y,
      isVisible: true,
    };
    onChangeTags([...mediaTags, nextTag]);
    if (!showMediaTags) {
      onChangeShowMediaTags(true);
    }
    setPendingPoint(null);
    setQuery('');
    setResults([]);
  }

  function handleToggleTagVisibility(tagId: string) {
    onChangeTags(
      mediaTags.map((t) =>
        t.id === tagId ? { ...t, isVisible: !(t.isVisible !== false) } : t
      )
    );
  }

  function handleRemoveTag(tagId: string) {
    onChangeTags(mediaTags.filter((t) => t.id !== tagId));
  }

  function handleHideAll() {
    onChangeShowMediaTags(false);
    onChangeTags(mediaTags.map((t) => ({ ...t, isVisible: false })));
  }

  function handleShowAll() {
    onChangeShowMediaTags(true);
    onChangeTags(mediaTags.map((t) => ({ ...t, isVisible: true })));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tag photo or video"
      className="fixed inset-0 z-[90] bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full sm:max-w-[560px] max-h-[92dvh] rounded-t-[24px] sm:rounded-[24px] border shadow-2xl flex flex-col overflow-hidden ${
          isDarkArena
            ? 'bg-[#0C121D] border-white/15 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`px-4 py-3 border-b flex items-center justify-between gap-2 shrink-0 ${
            isDarkArena ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] inline-flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold truncate">Tag Photo / Video</h3>
              <p className={`text-[11px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                Tap media to place a tag · Drag tags to reposition
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3.5 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
          {/* Slide selector if carousel */}
          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {slides.map((sl, idx) => {
                const count = mediaTags.filter((t) => t.mediaIndex === idx).length;
                return (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => {
                      setSlideIdx(idx);
                      setPendingPoint(null);
                    }}
                    className={`min-h-[32px] px-3 rounded-full text-xs font-bold border shrink-0 cursor-pointer transition ${
                      idx === safeSlideIdx
                        ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                        : isDarkArena
                        ? 'bg-white/5 border-white/15 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    Slide {idx + 1}
                    {count > 0 ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>
          )}

          {/* Interactive Media Preview */}
          <div
            ref={stageRef}
            onClick={handleStageClick}
            onPointerMove={(e) => {
              if (!draggingTagId) return;
              const pt = calcPercentPoint(e.clientX, e.clientY);
              onChangeTags(
                mediaTags.map((t) =>
                  t.id === draggingTagId ? { ...t, x: pt.x, y: pt.y } : t
                )
              );
            }}
            onPointerUp={() => setDraggingTagId(null)}
            onPointerCancel={() => setDraggingTagId(null)}
            className="relative w-full max-h-[300px] aspect-[4/5] mx-auto rounded-2xl overflow-hidden bg-slate-950 select-none touch-none cursor-crosshair border border-white/10"
          >
            {activeSlide.type === 'video' ? (
              activeSlide.posterUrl ? (
                <img
                  src={activeSlide.posterUrl}
                  alt="Video frame"
                  draggable={false}
                  className="w-full h-full object-cover"
                />
              ) : (
                <video
                  src={activeSlide.previewUrl}
                  muted
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover pointer-events-none"
                />
              )
            ) : (
              <img
                src={activeSlide.previewUrl}
                alt="Slide preview"
                draggable={false}
                className="w-full h-full object-cover"
              />
            )}

            {/* Pending tap indicator */}
            {pendingPoint && (
              <span
                style={{
                  left: `${pendingPoint.x}%`,
                  top: `${pendingPoint.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="pointer-events-none absolute w-7 h-7 rounded-full border-2 border-[#FF6B00] bg-[#FF6B00]/25 flex items-center justify-center shadow-lg"
              >
                <span className="w-2 h-2 rounded-full bg-white" />
              </span>
            )}

            {/* Draggable Tags */}
            {slideTags.map((tag) => {
              const hidden = !showMediaTags || tag.isVisible === false;
              return (
                <button
                  key={tag.id}
                  type="button"
                  data-tag-pill="true"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
                    setDraggingTagId(tag.id);
                  }}
                  style={{
                    left: `${tag.x}%`,
                    top: `${tag.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute inline-flex items-center gap-1.5 max-w-[180px] px-2.5 py-1.5 rounded-lg border text-[11px] font-bold shadow-lg cursor-grab active:cursor-grabbing ${
                    hidden
                      ? 'bg-slate-900/65 border-amber-400/60 text-amber-200 border-dashed'
                      : 'bg-slate-950/90 border-white/25 text-white'
                  }`}
                >
                  {renderTypeIcon(tag.entityType, 'w-3 h-3 text-[#FF8A33] shrink-0')}
                  <span className="truncate">{tag.displayName}</span>
                  {hidden && <EyeOff className="w-3 h-3 text-amber-300 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Search box + category filters */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  pendingPoint
                    ? 'Search user, player, team, tournament, academy, or match...'
                    : 'Search to tag on this slide...'
                }
                className={`w-full min-h-[42px] pl-9 pr-8 rounded-xl border text-[13px] focus:outline-none focus:ring-2 ${
                  isDarkArena
                    ? 'bg-[#121927] border-slate-600/60 text-white placeholder:text-slate-400 focus:border-[#FF6B00] focus:ring-[#FF6B00]/25'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#FF6B00] focus:ring-[#FF6B00]/20'
                }`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`min-h-[30px] px-2.5 rounded-full text-[11px] font-bold border shrink-0 cursor-pointer ${
                    category === c.value
                      ? 'bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF6B00]'
                      : isDarkArena
                      ? 'bg-white/5 border-white/10 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {searching && (
              <div className="flex items-center gap-2 text-xs text-slate-400 py-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B00]" />
                <span>Searching...</span>
              </div>
            )}

            {searchError && (
              <p className="text-xs font-semibold text-red-500">{searchError}</p>
            )}

            {!searching && results.length > 0 && (
              <div
                className={`rounded-xl border divide-y max-h-48 overflow-y-auto ${
                  isDarkArena
                    ? 'bg-[#111826] border-white/10 divide-white/10'
                    : 'bg-white border-slate-200 divide-slate-100'
                }`}
              >
                {results.map((item) => {
                  const alreadyOnSlide = slideTags.some(
                    (t) => t.entityType === item.entityType && t.entityId === item.entityId
                  );
                  return (
                    <button
                      key={item.key}
                      type="button"
                      disabled={alreadyOnSlide}
                      onClick={() => handleAddTag(item)}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 ${
                        isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AppImage
                          src={item.avatarUrl}
                          name={item.displayName}
                          alt={item.displayName}
                          variant="avatar"
                          maxWidth={64}
                          showSkeleton={false}
                          className="w-8 h-8 rounded-full shrink-0 text-xs font-bold"
                          fallbackClassName="bg-[#FF6B00]/15 text-[#FF6B00]"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate flex items-center gap-1">
                            <span className="truncate">{item.displayName}</span>
                            {item.isVerified && (
                              <BadgeCheck className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                            )}
                          </p>
                          <p className={`text-[10.5px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                            {TYPE_LABEL[item.entityType]}
                            {item.subtitle ? ` · ${item.subtitle}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#FF6B00] shrink-0">
                        {alreadyOnSlide ? 'Tagged' : '+ Tag'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {!searching && query.trim().length > 0 && results.length === 0 && !searchError && (
              <p className={`text-xs py-1 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                No matching users, players, teams, tournaments, academies, or matches found.
              </p>
            )}
          </div>

          {/* All added tags with individual + combined Hide/Show */}
          {mediaTags.length > 0 && (
            <div
              className={`p-3 rounded-xl border space-y-2.5 ${
                isDarkArena ? 'bg-[#111826] border-white/10' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold">Added Tags ({mediaTags.length})</p>
                  <p className={`text-[10.5px] ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                    {visibleCount} shown to viewers
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleHideAll}
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      isDarkArena
                        ? 'border-white/15 bg-white/5 text-slate-200'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <EyeOff className="w-3 h-3" />
                    <span>Hide All</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShowAll}
                    className="min-h-[30px] px-2.5 rounded-lg bg-[#FF6B00] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Show All</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                {mediaTags.map((tag) => {
                  const isShown = showMediaTags && tag.isVisible !== false;
                  return (
                    <div
                      key={tag.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                        isDarkArena
                          ? 'bg-white/[0.03] border-white/10'
                          : 'bg-white border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] inline-flex items-center justify-center shrink-0">
                          {renderTypeIcon(tag.entityType, 'w-3 h-3')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{tag.displayName}</p>
                          <p className={`text-[10px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                            {TYPE_LABEL[tag.entityType]}
                            {slides.length > 1 ? ` · Slide ${tag.mediaIndex + 1}` : ''}
                            {!isShown ? ' · Hidden' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTagVisibility(tag.id)}
                          className={`min-h-[28px] px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            tag.isVisible !== false
                              ? isDarkArena
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : isDarkArena
                              ? 'border-white/15 bg-white/5 text-slate-400'
                              : 'border-slate-200 bg-slate-100 text-slate-500'
                          }`}
                        >
                          {tag.isVisible !== false ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                          <span>{tag.isVisible !== false ? 'Shown' : 'Hidden'}</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Remove tag"
                          onClick={() => handleRemoveTag(tag.id)}
                          className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-red-500 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
