import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Building2,
  Film,
  Grid3X3,
  Loader2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { communityService, type SocialPostData } from '../../services/community/communityService.ts';
import { academyService } from '../../services/academies/academyService.ts';
import type { AcademyData } from '../../types/index.ts';
import { useTeamsListQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useSavedCollections } from '../../utils/savedCollections.ts';
import { AppImage } from '../common/AppImage.tsx';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { useAuth } from '../../hooks/useAuth.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';

export type SavedFilterTab =
  | 'all'
  | 'posts'
  | 'clips'
  | 'tournaments'
  | 'academies'
  | 'teams';

interface SavedItemsModalProps {
  open: boolean;
  isDarkArena: boolean;
  isHi: boolean;
  onClose: () => void;
}

function getPostThumbUrl(post: SocialPostData): string {
  const first = post.mediaItems?.[0];
  if (!first) return '';
  if (first.type === 'video') {
    return first.thumbnailUrl || '';
  }
  return first.url || first.thumbnailUrl || '';
}

function isClipPost(post: SocialPostData, collection?: string): boolean {
  if (collection === 'Match Clips' || collection === 'Drills') return true;
  if (post.category === 'MATCH_MEDIA') return true;
  return Boolean(post.mediaItems?.some((m) => m.type === 'video'));
}

export function SavedItemsModal({
  open,
  isDarkArena,
  isHi,
  onClose,
}: SavedItemsModalProps) {
  const { customerUser, updateCustomerUser } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<SavedFilterTab>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const { collections } = useSavedCollections(customerUser?.id);

  useEffect(() => {
    if (!open) return;
    setActiveTab('all');
  }, [open]);

  const savedPostsQuery = useQuery({
    queryKey: ['savedHub', 'posts', customerUser?.id || 'guest'],
    queryFn: () => communityService.listPosts({ savedOnly: true, limit: 60 }, true),
    enabled: open && Boolean(customerUser),
    staleTime: 15_000,
  });

  const academyBookmarkIdsQuery = useQuery({
    queryKey: ['savedHub', 'academyIds', customerUser?.id || 'guest'],
    queryFn: () => academyService.getMyBookmarks(),
    enabled: open && Boolean(customerUser),
    staleTime: 15_000,
  });

  const savedAcademiesQuery = useQuery({
    queryKey: [
      'savedHub',
      'academies',
      customerUser?.id || 'guest',
      (academyBookmarkIdsQuery.data || []).join(','),
    ],
    queryFn: async () => {
      const ids = academyBookmarkIdsQuery.data || [];
      if (ids.length === 0) return [] as AcademyData[];
      const settled = await Promise.allSettled(
        ids.slice(0, 30).map((aid) => academyService.getAcademyDetail(aid))
      );
      return settled
        .filter((r): r is PromiseFulfilledResult<AcademyData> => r.status === 'fulfilled')
        .map((r) => r.value);
    },
    enabled: open && Boolean(customerUser) && Array.isArray(academyBookmarkIdsQuery.data),
    staleTime: 15_000,
  });

  const allTeamsQuery = useTeamsListQuery(undefined, open && Boolean(customerUser));

  const savedPosts = savedPostsQuery.data?.posts || [];
  const savedAcademies = savedAcademiesQuery.data || [];

  const followedTeamIds = useMemo(
    () => new Set(customerUser?.followedTeamIds || []),
    [customerUser?.followedTeamIds]
  );

  const savedTeams = useMemo(
    () => (allTeamsQuery.data || []).filter((t) => followedTeamIds.has(t.id)),
    [allTeamsQuery.data, followedTeamIds]
  );

  const clipPosts = useMemo(
    () => savedPosts.filter((p) => isClipPost(p, collections[p.id])),
    [savedPosts, collections]
  );

  const tournamentPosts = useMemo(
    () =>
      savedPosts.filter(
        (p) =>
          collections[p.id] === 'Tournaments' ||
          Boolean(p.linkedTournament) ||
          p.category === 'TOURNAMENT_ANNOUNCEMENT'
      ),
    [savedPosts, collections]
  );

  const regularPosts = useMemo(
    () =>
      savedPosts.filter(
        (p) =>
          !isClipPost(p, collections[p.id]) &&
          collections[p.id] !== 'Tournaments' &&
          !p.linkedTournament &&
          p.category !== 'TOURNAMENT_ANNOUNCEMENT'
      ),
    [savedPosts, collections]
  );

  const totalCount = savedPosts.length + savedAcademies.length + savedTeams.length;
  const isLoading =
    savedPostsQuery.isLoading ||
    academyBookmarkIdsQuery.isLoading ||
    (Boolean(academyBookmarkIdsQuery.data?.length) && savedAcademiesQuery.isLoading);

  const tabs: Array<{ id: SavedFilterTab; label: string; count: number; icon: typeof Bookmark }> = [
    { id: 'all', label: isHi ? 'सभी' : 'All', count: totalCount, icon: Grid3X3 },
    { id: 'posts', label: isHi ? 'पोस्ट' : 'Posts', count: regularPosts.length, icon: Bookmark },
    { id: 'clips', label: isHi ? 'रील्स/क्लिप्स' : 'Clips', count: clipPosts.length, icon: Film },
    {
      id: 'tournaments',
      label: isHi ? 'टूर्नामेंट' : 'Tournaments',
      count: tournamentPosts.length,
      icon: Trophy,
    },
    {
      id: 'academies',
      label: isHi ? 'अकादमी' : 'Academies',
      count: savedAcademies.length,
      icon: Building2,
    },
    { id: 'teams', label: isHi ? 'टीम्स' : 'Teams', count: savedTeams.length, icon: Users },
  ];

  async function handleUnsavePost(postId: string) {
    setBusyId(`post:${postId}`);
    try {
      await communityService.toggleBookmark(postId);
      await queryClient.invalidateQueries({ queryKey: ['savedHub', 'posts'] });
      await queryClient.invalidateQueries({ queryKey: ['community'] });
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnsaveAcademy(academyId: string) {
    setBusyId(`academy:${academyId}`);
    try {
      await academyService.toggleBookmark(academyId);
      await queryClient.invalidateQueries({ queryKey: ['savedHub', 'academyIds'] });
      await queryClient.invalidateQueries({ queryKey: ['savedHub', 'academies'] });
      await queryClient.invalidateQueries({ queryKey: ['academyBookmarks'] });
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnsaveTeam(teamId: string) {
    setBusyId(`team:${teamId}`);
    try {
      const res = await engagementService.unfollowTeam(teamId);
      if (customerUser) {
        updateCustomerUser({
          ...customerUser,
          followedTeamIds: res.followedTeamIds,
        });
      }
      await queryClient.invalidateQueries({ queryKey: ['teams'] });
    } finally {
      setBusyId(null);
    }
  }

  if (!open) return null;

  const displayedPosts =
    activeTab === 'all'
      ? savedPosts
      : activeTab === 'posts'
        ? regularPosts
        : activeTab === 'clips'
          ? clipPosts
          : activeTab === 'tournaments'
            ? tournamentPosts
            : [];

  const showAcademies = activeTab === 'all' || activeTab === 'academies';
  const showTeams = activeTab === 'all' || activeTab === 'teams';
  const hasVisibleItems =
    displayedPosts.length > 0 ||
    (showAcademies && savedAcademies.length > 0) ||
    (showTeams && savedTeams.length > 0);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden ${
          isDarkArena
            ? 'bg-[#0E1420] border-white/10 text-white'
            : 'bg-white border-slate-200 text-[#0B162B]'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            isDarkArena ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0">
              <Bookmark className="w-[18px] h-[18px] fill-[#FF6B00]" />
            </span>
            <div>
              <h2 className="font-display font-extrabold text-base leading-tight">
                {isHi ? 'सेव किया गया' : 'Saved'}
              </h2>
              <p className={`text-[11px] ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                {isHi
                  ? `${totalCount} आइटम सेव किए गए`
                  : `${totalCount} saved item${totalCount === 1 ? '' : 's'}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved items"
            className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition ${
              isDarkArena
                ? 'hover:bg-white/10 text-slate-300'
                : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div
          className={`px-4 py-2.5 border-b flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 ${
            isDarkArena ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[34px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? 'bg-[#FF6B00] text-white shadow-sm shadow-orange-500/25'
                    : isDarkArena
                      ? 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
                      : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                      active ? 'bg-white/25 text-white' : isDarkArena ? 'bg-white/10 text-slate-300' : 'bg-white text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {isLoading ? (
            <div className="flex items-center justify-center py-14">
              <Loader2 className="w-6 h-6 animate-spin text-[#FF6B00]" />
            </div>
          ) : !hasVisibleItems ? (
            <div className="py-12 text-center space-y-3">
              <div
                className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
                  isDarkArena ? 'bg-white/5 text-slate-400' : 'bg-orange-50 text-[#FF6B00]'
                }`}
              >
                <Bookmark className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold">
                {isHi ? 'इस कैटेगरी में कुछ भी सेव नहीं है' : 'Nothing saved here yet'}
              </p>
              <p className={`text-xs max-w-xs mx-auto ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                {isHi
                  ? 'पोस्ट, क्लिप्स, अकादमी या टीम पर बुकमार्क आइकन दबाएं ताकि वे यहाँ दिखें।'
                  : 'Tap the bookmark icon on posts, clips, academies, or teams to keep them organized here.'}
              </p>
              <Link
                to={
                  activeTab === 'academies'
                    ? '/academies'
                    : activeTab === 'teams'
                      ? '/teams'
                      : '/updates'
                }
                onClick={onClose}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C]"
              >
                {activeTab === 'academies'
                  ? isHi
                    ? 'अकादमी देखें'
                    : 'Explore Academies'
                  : activeTab === 'teams'
                    ? isHi
                      ? 'टीम्स देखें'
                      : 'Explore Teams'
                    : isHi
                      ? 'अपडेट्स देखें'
                      : 'Explore Updates'}
              </Link>
            </div>
          ) : (
            <>
              {/* Instagram-style 3-column media grid for Posts / Clips / Tournaments */}
              {displayedPosts.length > 0 && (
                <div className="space-y-2.5">
                  {activeTab === 'all' && (
                    <h3
                      className={`text-xs font-extrabold uppercase tracking-wider ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {isHi ? 'पोस्ट्स व क्लिप्स' : 'Posts & Clips'} ({displayedPosts.length})
                    </h3>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    {displayedPosts.map((post) => {
                      const thumb = getPostThumbUrl(post);
                      const isClip = isClipPost(post, collections[post.id]);
                      const busy = busyId === `post:${post.id}`;
                      return (
                        <div
                          key={post.id}
                          className={`group relative aspect-square rounded-2xl overflow-hidden border ${
                            isDarkArena
                              ? 'bg-[#141A26] border-white/10'
                              : 'bg-slate-100 border-slate-200/70'
                          }`}
                        >
                          <Link
                            to={`/posts/${encodeURIComponent(post.id)}`}
                            onClick={onClose}
                            className="block w-full h-full"
                          >
                            {thumb ? (
                              <AppImage
                                src={thumb}
                                alt={post.caption || 'Saved post'}
                                variant="post"
                                maxWidth={320}
                                className="w-full h-full"
                                imgClassName="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full p-2.5 flex flex-col justify-between bg-gradient-to-br from-orange-50 to-amber-50 text-[#0B162B]">
                                <span className="text-[10px] font-bold uppercase text-[#FF6B00]">
                                  {post.category.replace(/_/g, ' ')}
                                </span>
                                <p className="text-[11px] font-semibold line-clamp-3 leading-snug">
                                  {post.caption || post.author?.name || 'Saved update'}
                                </p>
                              </div>
                            )}
                            {isClip && (
                              <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-bold inline-flex items-center gap-0.5">
                                <Film className="w-2.5 h-2.5" />
                              </span>
                            )}
                            {collections[post.id] && (
                              <span className="absolute bottom-2 left-2 right-2 truncate px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[9px] font-semibold">
                                {collections[post.id]}
                              </span>
                            )}
                          </Link>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleUnsavePost(post.id);
                            }}
                            aria-label="Remove from saved"
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-[#FF6B00] shadow-xs flex items-center justify-center hover:bg-white cursor-pointer disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5 fill-[#FF6B00]" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Saved Academies */}
              {showAcademies && savedAcademies.length > 0 && (
                <div className="space-y-2.5">
                  {activeTab === 'all' && (
                    <h3
                      className={`text-xs font-extrabold uppercase tracking-wider ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {isHi ? 'सेव की गई अकादमी' : 'Academies'} ({savedAcademies.length})
                    </h3>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedAcademies.map((ac) => {
                      const acId = ac.id || (ac as any)._id;
                      const busy = busyId === `academy:${acId}`;
                      return (
                        <div
                          key={acId}
                          className={`rounded-2xl border p-2.5 flex items-center gap-3 ${
                            isDarkArena
                              ? 'bg-[#141A26] border-white/10'
                              : 'bg-[#F8FAFC] border-slate-200/70'
                          }`}
                        >
                          <Link
                            to={`/academies/${encodeURIComponent(acId)}`}
                            onClick={onClose}
                            className="flex items-center gap-3 min-w-0 flex-1"
                          >
                            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-slate-900">
                              <AppImage
                                src={ac.coverImageUrl || ac.logoUrl}
                                alt={ac.name}
                                name={ac.name}
                                variant="team"
                                maxWidth={128}
                                className="w-full h-full"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{ac.name}</p>
                              <p
                                className={`text-[11px] truncate ${
                                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {[ac.city, ac.state].filter(Boolean).join(', ') || 'Sports Academy'}
                              </p>
                            </div>
                          </Link>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUnsaveAcademy(acId)}
                            aria-label="Remove saved academy"
                            className="w-8 h-8 rounded-lg bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0 hover:bg-orange-100 cursor-pointer disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Bookmark className="w-4 h-4 fill-[#FF6B00]" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Saved / Followed Teams */}
              {showTeams && savedTeams.length > 0 && (
                <div className="space-y-2.5">
                  {activeTab === 'all' && (
                    <h3
                      className={`text-xs font-extrabold uppercase tracking-wider ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {isHi ? 'सेव की गई टीम्स' : 'Teams'} ({savedTeams.length})
                    </h3>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedTeams.map((team) => {
                      const busy = busyId === `team:${team.id}`;
                      return (
                        <div
                          key={team.id}
                          className={`rounded-2xl border p-2.5 flex items-center gap-3 ${
                            isDarkArena
                              ? 'bg-[#141A26] border-white/10'
                              : 'bg-[#F8FAFC] border-slate-200/70'
                          }`}
                        >
                          <Link
                            to={`/teams/${encodeURIComponent(team.id)}`}
                            onClick={onClose}
                            className="flex items-center gap-3 min-w-0 flex-1"
                          >
                            <TeamAvatar
                              name={team.name}
                              logoUrl={team.logoUrl}
                              size="sm"
                              variant="team"
                              fallbackMode="placeholder"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{team.name}</p>
                              <p
                                className={`text-[11px] truncate ${
                                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {team.sportType || 'Team'}
                              </p>
                            </div>
                          </Link>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUnsaveTeam(team.id)}
                            aria-label="Remove saved team"
                            className="w-8 h-8 rounded-lg bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0 hover:bg-orange-100 cursor-pointer disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Bookmark className="w-4 h-4 fill-[#FF6B00]" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
