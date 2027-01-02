import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Copy,
  Film,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Share2,
  Users,
  X,
} from 'lucide-react';
import {
  communityService,
  type DirectConversationItem,
  type FollowUserItem,
  type HuddleItem,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { reelService, type ReelItem } from '../../services/community/reelService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { extractApiError } from '../../services/api/httpClient.ts';
import {
  buildAcademyUrl,
  buildGroupInviteUrl,
  buildHuddleUrl,
  buildMatchUrl,
  buildPostUrl,
  buildReelUrl,
  buildTournamentUrl,
  buildVerifiedPlayerUrl,
} from '../../utils/shareUrl.ts';
import { shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import { AppImage } from '../common/AppImage.tsx';

export type ShareModalPayload =
  | {
      mode: 'huddle';
      huddle: HuddleItem;
      author: { id: string; name: string; username: string; avatarUrl: string };
    }
  | {
      mode: 'post';
      post: SocialPostData;
    }
  | {
      mode: 'reel';
      reel: ReelItem;
    }
  | {
      mode: 'group_invite';
      inviteToken: string;
      groupName: string;
      groupDescription?: string;
      groupAvatarUrl?: string;
      memberCount: number;
    }
  | {
      mode: 'match';
      matchId: string;
      matchTitle: string;
      gameName?: string;
    }
  | {
      mode: 'tournament';
      tournamentId: string;
      name: string;
      sportType?: string;
    }
  | {
      mode: 'academy';
      academyId: string;
      name: string;
      city?: string;
    }
  | {
      mode: 'player';
      playerProfileId?: string;
      uniquePlayerId: string;
      fullName: string;
    };

interface ShareContentModalProps {
  open: boolean;
  payload: ShareModalPayload | null;
  onClose: () => void;
  onShared?: (info?: { kind: 'chat' | 'external'; sharesCount?: number }) => void;
  onAddToHuddle?: (payload: ShareModalPayload) => void;
  manageOverlayAttr?: boolean;
  zIndexClass?: string;
}

export function ShareContentModal({
  open,
  payload,
  onClose,
  onShared,
  onAddToHuddle,
  manageOverlayAttr = true,
  zIndexClass = 'z-[80]',
}: ShareContentModalProps) {
  const { customerUser } = useAuth();
  const { isDarkArena } = useCustomerTheme();
  const queryClient = useQueryClient();
  const [chats, setChats] = useState<DirectConversationItem[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [discoveredUsers, setDiscoveredUsers] = useState<FollowUserItem[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [noteText, setNoteText] = useState('');

  const [sendingTargets, setSendingTargets] = useState<Record<string, boolean>>({});
  const [sentTargets, setSentTargets] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [addingToHuddle, setAddingToHuddle] = useState(false);
  const [addedToHuddle, setAddedToHuddle] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSearchTerm('');
    setNoteText('');
    setSendingTargets({});
    setSentTargets({});
    setCopiedLink(false);
    setAddingToHuddle(false);
    setAddedToHuddle(false);
    setFeedbackError(null);

    if (!customerUser) {
      setChats([]);
      setDiscoveredUsers([]);
      return;
    }

    let cancelled = false;
    setLoadingChats(true);
    Promise.all([
      communityService.listConversations('inbox'),
      communityService.listConversations('requests').catch(() => ({ conversations: [] })),
    ])
      .then(([inboxRes, reqRes]) => {
        if (cancelled) return;
        const map = new Map<string, DirectConversationItem>();
        for (const c of [...(inboxRes.conversations || []), ...(reqRes.conversations || [])]) {
          if (c.isGroupInvitePending) continue;
          if (
            c.conversationType === 'group' &&
            c.group?.settings?.sendMessagePermission === 'admins' &&
            c.group?.myRole !== 'ADMIN'
          ) {
            continue;
          }
          if ((c.peer || c.group) && !map.has(c.id)) {
            map.set(c.id, c);
          }
        }
        setChats(Array.from(map.values()));
      })
      .catch(() => {
        if (!cancelled) setChats([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingChats(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, customerUser?.id]);

  // Search all users across platform so user can share to anyone, not only existing DMs
  useEffect(() => {
    if (!open || !customerUser) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSearchingUsers(true);
      communityService
        .discover({ q: searchTerm.trim(), type: 'users' }, true)
        .then((res) => {
          if (!cancelled) {
            setDiscoveredUsers(
              (res.users || []).filter((u) => u.id !== customerUser.id)
            );
          }
        })
        .catch(() => {
          if (!cancelled) setDiscoveredUsers([]);
        })
        .finally(() => {
          if (!cancelled) setSearchingUsers(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, searchTerm, customerUser?.id]);

  useEffect(() => {
    if (!open || !manageOverlayAttr) return;
    document.documentElement.dataset.modalOverlayOpen = 'true';
    const onOverlayClose = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('maidanlive:close-modal-overlay', onOverlayClose);
    window.addEventListener('keydown', onKey);
    return () => {
      delete document.documentElement.dataset.modalOverlayOpen;
      window.removeEventListener('maidanlive:close-modal-overlay', onOverlayClose);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, manageOverlayAttr, onClose]);

  const filteredChats = useMemo(() => {
    const q = searchTerm.trim().toLowerCase().replace(/^@/, '');
    if (!q) return chats;
    return chats.filter((c) => {
      if (c.conversationType === 'group') {
        return (c.group?.name || '').toLowerCase().includes(q);
      }
      const name = (c.peer?.name || '').toLowerCase();
      const uname = (c.peer?.username || '').toLowerCase();
      return name.includes(q) || uname.includes(q);
    });
  }, [chats, searchTerm]);

  const existingPeerUserIds = useMemo(() => {
    const set = new Set<string>();
    for (const c of chats) {
      if (c.conversationType !== 'group' && c.peer?.id) {
        set.add(c.peer.id);
      }
    }
    return set;
  }, [chats]);

  const extraUsers = useMemo(() => {
    return discoveredUsers.filter((u) => !existingPeerUserIds.has(u.id));
  }, [discoveredUsers, existingPeerUserIds]);

  if (!open || !payload) return null;

  const shareMeta = (() => {
    if (payload.mode === 'huddle') {
      const label = payload.author.username ? `@${payload.author.username}` : payload.author.name;
      return {
        title: 'Share Huddle',
        shareUrl: buildHuddleUrl(payload.huddle.id),
        shareTitle: `${payload.author.name} · MaidanLive Huddle`,
        shareText: payload.huddle.caption
          ? `${label}'s Huddle on MaidanLive: ${payload.huddle.caption}`
          : `Watch ${label}'s 24h Huddle on MaidanLive`,
        messageType: 'shared_huddle' as const,
        sharedPayload: { huddleId: payload.huddle.id },
      };
    }
    if (payload.mode === 'post') {
      const label = payload.post.author?.username
        ? `@${payload.post.author.username}`
        : payload.post.author?.name || 'Athlete';
      return {
        title: 'Share Post',
        shareUrl: buildPostUrl(payload.post.id),
        shareTitle: `${payload.post.author?.name || 'Athlete'} on MaidanLive`,
        shareText: payload.post.caption
          ? `${label} on MaidanLive: ${payload.post.caption.slice(0, 140)}`
          : `Check out ${label}'s post on MaidanLive`,
        messageType: 'shared_post' as const,
        sharedPayload: { postId: payload.post.id },
      };
    }
    if (payload.mode === 'reel') {
      const label = payload.reel.author?.username
        ? `@${payload.reel.author.username}`
        : payload.reel.author?.name || 'Athlete';
      return {
        title: 'Share Skill',
        shareUrl: buildReelUrl(payload.reel.id),
        shareTitle: `${payload.reel.author?.name || 'Athlete'} · MaidanLive Skill`,
        shareText: payload.reel.caption
          ? `${label}'s Skill on MaidanLive: ${payload.reel.caption.slice(0, 140)}`
          : `Watch ${label}'s Skill on MaidanLive`,
        messageType: 'shared_reel' as const,
        sharedPayload: { reelId: payload.reel.id },
      };
    }
    if (payload.mode === 'match') {
      return {
        title: 'Send Match in Chat',
        shareUrl: buildMatchUrl(payload.matchId),
        shareTitle: `${payload.matchTitle} · MaidanLive`,
        shareText: `Watch ${payload.matchTitle} (${payload.gameName || 'Live Sports'}) on MaidanLive`,
        messageType: 'shared_match' as const,
        sharedPayload: { matchId: payload.matchId },
      };
    }
    if (payload.mode === 'tournament') {
      return {
        title: 'Send Tournament in Chat',
        shareUrl: buildTournamentUrl(payload.tournamentId),
        shareTitle: `${payload.name} · MaidanLive`,
        shareText: `Check out ${payload.name} (${payload.sportType || 'Tournament'}) on MaidanLive`,
        messageType: 'shared_tournament' as const,
        sharedPayload: { tournamentId: payload.tournamentId },
      };
    }
    if (payload.mode === 'academy') {
      return {
        title: 'Send Academy in Chat',
        shareUrl: buildAcademyUrl(payload.academyId),
        shareTitle: `${payload.name} · MaidanLive`,
        shareText: `Explore ${payload.name}${payload.city ? ` (${payload.city})` : ''} on MaidanLive`,
        messageType: 'shared_academy' as const,
        sharedPayload: { academyId: payload.academyId },
      };
    }
    if (payload.mode === 'player') {
      return {
        title: 'Send Player ID in Chat',
        shareUrl: buildVerifiedPlayerUrl(payload.uniquePlayerId || payload.playerProfileId || ''),
        shareTitle: `${payload.fullName} · Verified Player ID`,
        shareText: `View ${payload.fullName}'s Verified Player ID (${payload.uniquePlayerId}) on MaidanLive`,
        messageType: 'shared_player' as const,
        sharedPayload: {
          playerProfileId: payload.playerProfileId || '',
          uniquePlayerId: payload.uniquePlayerId,
        },
      };
    }
    return {
      title: 'Share Group Invite',
      shareUrl: buildGroupInviteUrl(payload.inviteToken),
      shareTitle: `Join ${payload.groupName} on MaidanLive`,
      shareText: `You are invited to join "${payload.groupName}" on MaidanLive (${payload.memberCount} members).`,
      messageType: 'group_invite' as const,
      sharedPayload: { inviteToken: payload.inviteToken },
    };
  })();

  const shareTextWithUrl = `${shareMeta.shareText} ${shareMeta.shareUrl}`;

  async function sendToExistingChat(conv: DirectConversationItem) {
    const key = `conv:${conv.id}`;
    if (sendingTargets[key] || sentTargets[key]) return;
    setSendingTargets((p) => ({ ...p, [key]: true }));
    setFeedbackError(null);
    try {
      await communityService.sendDirectMessage(conv.id, {
        messageType: shareMeta.messageType,
        text: noteText.trim() || undefined,
        sharedPayload: shareMeta.sharedPayload,
      });
      setSentTargets((p) => ({ ...p, [key]: true }));
      if (conv.peer?.id) {
        setSentTargets((p) => ({ ...p, [`user:${conv.peer!.id}`]: true }));
      }
      onShared?.({ kind: 'chat' });
    } catch (err) {
      setFeedbackError(extractApiError(err, 'Could not send to this chat.'));
    } finally {
      setSendingTargets((p) => ({ ...p, [key]: false }));
    }
  }

  async function sendToDiscoveredUser(user: FollowUserItem) {
    const key = `user:${user.id}`;
    if (sendingTargets[key] || sentTargets[key]) return;
    setSendingTargets((p) => ({ ...p, [key]: true }));
    setFeedbackError(null);
    try {
      const conv = await communityService.openDirectConversation(user.id);
      await communityService.sendDirectMessage(conv.id, {
        messageType: shareMeta.messageType,
        text: noteText.trim() || undefined,
        sharedPayload: shareMeta.sharedPayload,
      });
      setSentTargets((p) => ({ ...p, [key]: true, [`conv:${conv.id}`]: true }));
      setChats((prev) => (prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]));
      onShared?.({ kind: 'chat' });
    } catch (err) {
      setFeedbackError(extractApiError(err, 'Could not send message to this user.'));
    } finally {
      setSendingTargets((p) => ({ ...p, [key]: false }));
    }
  }

  async function recordExternalPostShareIfNeeded() {
    if (payload?.mode === 'post') {
      try {
        const res = await communityService.recordShare(payload.post.id);
        onShared?.({ kind: 'external', sharesCount: res.sharesCount });
      } catch {
        // Ignore
      }
    } else if (payload?.mode === 'reel') {
      try {
        const res = await reelService.recordShare(payload.reel.id);
        onShared?.({ kind: 'external', sharesCount: res.sharesCount });
      } catch {
        // Ignore
      }
    } else {
      onShared?.({ kind: 'external' });
    }
  }

  async function handleCopyLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareMeta.shareUrl);
      }
      setCopiedLink(true);
      await recordExternalPostShareIfNeeded();
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFeedbackError('Unable to copy link on this browser.');
    }
  }

  async function handleNativeShare() {
    const outcome = await shareNativeOrWeb({
      title: shareMeta.shareTitle,
      text: shareMeta.shareText,
      url: shareMeta.shareUrl,
    });
    if (outcome === 'shared') {
      await recordExternalPostShareIfNeeded();
      return;
    }
    if (outcome === 'copied') {
      setCopiedLink(true);
      await recordExternalPostShareIfNeeded();
      window.setTimeout(() => setCopiedLink(false), 2000);
      return;
    }
  }

  async function handleAddReelToHuddle() {
    if (payload?.mode !== 'reel' || !customerUser || addingToHuddle || addedToHuddle) return;
    if (onAddToHuddle) {
      onClose();
      onAddToHuddle(payload);
      return;
    }
    setAddingToHuddle(true);
    setFeedbackError(null);
    try {
      await communityService.createHuddle({
        mediaType: 'video',
        sharedReelId: payload.reel.id,
        caption: noteText.trim() || payload.reel.caption || undefined,
        sportType: payload.reel.sportType || undefined,
        privacy: 'public',
      });
      setAddedToHuddle(true);
      void queryClient.invalidateQueries({ queryKey: ['community', 'huddles'] });
      await recordExternalPostShareIfNeeded();
    } catch (err) {
      setFeedbackError(extractApiError(err, 'Could not add this Skill to your Huddle.'));
    } finally {
      setAddingToHuddle(false);
    }
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 ${zIndexClass} bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[84dvh] flex flex-col overflow-hidden shadow-2xl border ${
          isDarkArena
            ? 'bg-[#0F1624] text-slate-100 border-white/10'
            : 'bg-white text-slate-900 border-slate-200'
        }`}
      >
        <div
          className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
            isDarkArena ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          <span className="font-display font-bold text-sm flex items-center gap-2">
            <Send className="w-4 h-4 text-[#EA580C]" />
            <span>{shareMeta.title}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className={`p-1.5 rounded-lg cursor-pointer ${
              isDarkArena ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {customerUser && (
          <div className="px-4 pt-3 pb-2.5 border-b border-slate-100 space-y-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search connected chats or any user..."
                className="w-full min-h-[38px] pl-9 pr-3 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
              />
            </div>
            <input
              type="text"
              maxLength={400}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write a message (optional)..."
              className="w-full min-h-[34px] px-3 py-1 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
            />
          </div>
        )}

        {feedbackError && (
          <div className="mx-4 mt-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 shrink-0">
            {feedbackError}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[160px]">
          {!customerUser ? (
            <div className="text-center py-6 space-y-2">
              <p className="text-xs text-slate-500">
                Sign in to send directly to MaidanLive chats and groups.
              </p>
              <Link
                to="/login?next=/updates"
                onClick={onClose}
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Sign In
              </Link>
            </div>
          ) : loadingChats ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
            </div>
          ) : (
            <>
              {/* Add Skill to 24h Huddle */}
              {payload.mode === 'reel' && (
                <div className="p-2.5 rounded-xl bg-orange-50/80 border border-orange-200 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">Add to Huddle</p>
                      <p className="text-[11px] text-slate-600 truncate">
                        Share{' '}
                        {payload.reel.author?.username
                          ? `@${payload.reel.author.username}`
                          : payload.reel.author?.name || 'creator'}
                        's Skill to your 24h Huddle
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={addingToHuddle || addedToHuddle}
                    onClick={() => void handleAddReelToHuddle()}
                    className={`min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 shrink-0 transition ${
                      addedToHuddle
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-[#EA580C] text-white hover:bg-orange-700 disabled:opacity-60'
                    }`}
                  >
                    {addingToHuddle ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : addedToHuddle ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Added</span>
                      </>
                    ) : (
                      <span>Add</span>
                    )}
                  </button>
                </div>
              )}

              {/* Instagram-style Quick Send horizontal avatar strip */}
              {!searchTerm.trim() && chats.length > 0 && (
                <div className="space-y-1.5 pb-1">
                  <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quick Send
                  </p>
                  <div className="flex items-start gap-3 overflow-x-auto no-scrollbar px-1 pb-1">
                    {chats.slice(0, 8).map((conv) => {
                      const isGroup = conv.conversationType === 'group';
                      const label = isGroup
                        ? conv.group?.name || 'Group'
                        : conv.peer?.name || 'Athlete';
                      const avatar = isGroup ? conv.group?.avatarUrl : conv.peer?.avatarUrl;
                      const key = `conv:${conv.id}`;
                      const isSending = Boolean(sendingTargets[key]);
                      const isSent = Boolean(sentTargets[key]);

                      return (
                        <button
                          key={`quick-${conv.id}`}
                          type="button"
                          disabled={isSending || isSent}
                          onClick={() => void sendToExistingChat(conv)}
                          className="flex flex-col items-center gap-1 w-14 shrink-0 group cursor-pointer disabled:cursor-default"
                        >
                          <div className="relative w-12 h-12">
                            {isGroup && !avatar ? (
                              <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center ring-2 ring-slate-200 group-hover:ring-[#EA580C] transition">
                                <Users className="w-4 h-4 text-orange-300" />
                              </div>
                            ) : (
                              <AppImage
                                src={avatar}
                                name={label}
                                alt={label}
                                variant={isGroup ? 'team' : 'avatar'}
                                maxWidth={96}
                                showSkeleton={false}
                                className="w-12 h-12 rounded-full text-xs font-bold ring-2 ring-slate-200 group-hover:ring-[#EA580C] transition"
                                fallbackClassName="bg-slate-900 text-white"
                              />
                            )}
                            {isSending ? (
                              <span className="absolute inset-0 rounded-full bg-black/55 flex items-center justify-center">
                                <Loader2 className="w-4 h-4 text-white animate-spin" />
                              </span>
                            ) : isSent ? (
                              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white">
                                <Check className="w-3 h-3" />
                              </span>
                            ) : !isGroup && conv.peer?.isOnline ? (
                              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                            ) : null}
                          </div>
                          <span className="text-[11px] font-medium text-slate-700 truncate w-full text-center">
                            {isSent ? 'Sent' : label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Connected Chats First (DMs + Groups) */}
              {filteredChats.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Connected Chats
                  </p>
                  {filteredChats.map((conv) => {
                    const isGroup = conv.conversationType === 'group';
                    const title = isGroup
                      ? conv.group?.name || 'Sports Group'
                      : conv.peer?.name || 'Athlete';
                    const avatar = isGroup ? conv.group?.avatarUrl : conv.peer?.avatarUrl;
                    const subtitle = isGroup
                      ? `${conv.group?.memberCount || 0} members · Group`
                      : conv.peer?.username
                        ? `@${conv.peer.username}`
                        : '';
                    const key = `conv:${conv.id}`;
                    const isSending = Boolean(sendingTargets[key]);
                    const isSent = Boolean(sentTargets[key]);

                    return (
                      <div
                        key={conv.id}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-10 h-10 shrink-0">
                            {isGroup && !avatar ? (
                              <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center">
                                <Users className="w-4 h-4 text-orange-300" />
                              </div>
                            ) : (
                              <AppImage
                                src={avatar}
                                name={title}
                                alt={title}
                                variant={isGroup ? 'team' : 'avatar'}
                                maxWidth={96}
                                showSkeleton={false}
                                className="w-10 h-10 rounded-full text-xs font-bold"
                                fallbackClassName="bg-slate-900 text-white"
                              />
                            )}
                            {!isGroup && conv.peer?.isOnline && (
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{title}</p>
                            {subtitle && (
                              <p className="text-[11px] font-mono text-slate-500 truncate">
                                {subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isSending || isSent}
                          onClick={() => sendToExistingChat(conv)}
                          className={`min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 shrink-0 transition ${
                            isSent
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-[#EA580C] text-white hover:bg-orange-700 disabled:opacity-60'
                          }`}
                        >
                          {isSending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isSent ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Sent</span>
                            </>
                          ) : (
                            <span>Send</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Search Any User on MaidanLive */}
              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {searchTerm.trim() ? 'Search Results on MaidanLive' : 'Find People on MaidanLive'}
                </p>
                {searchingUsers ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                  </div>
                ) : extraUsers.length === 0 ? (
                  filteredChats.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">
                      No matching chats or users found. Try another name or @username.
                    </p>
                  ) : (
                    searchTerm.trim() && (
                      <p className="text-[11px] text-slate-400 px-2 py-2">
                        No other users matched "{searchTerm.trim()}".
                      </p>
                    )
                  )
                ) : (
                  extraUsers.map((u) => {
                    const key = `user:${u.id}`;
                    const isSending = Boolean(sendingTargets[key]);
                    const isSent = Boolean(sentTargets[key]);
                    return (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AppImage
                            src={u.avatarUrl}
                            name={u.name}
                            alt={u.name}
                            variant="avatar"
                            maxWidth={96}
                            showSkeleton={false}
                            className="w-10 h-10 rounded-full text-xs font-bold shrink-0"
                            fallbackClassName="bg-slate-800 text-white"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{u.name}</p>
                            {u.username && (
                              <p className="text-[11px] font-mono text-slate-500 truncate">
                                @{u.username}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isSending || isSent}
                          onClick={() => sendToDiscoveredUser(u)}
                          className={`min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 shrink-0 transition ${
                            isSent
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60'
                          }`}
                        >
                          {isSending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isSent ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Sent</span>
                            </>
                          ) : (
                            <span>Send</span>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* Bottom Platform Share Navbar */}
        {payload.mode === 'post' && (
          <div
            className={`shrink-0 border-t px-3 pt-2.5 pb-1 ${
              isDarkArena ? 'border-white/10 bg-[#0F1624]' : 'border-slate-200 bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                if (onAddToHuddle) {
                  onClose();
                  onAddToHuddle(payload);
                  return;
                }
                onClose();
                window.location.href = `/updates?sharePost=${encodeURIComponent(payload.post.id)}`;
              }}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:brightness-105 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>Add to Huddle</span>
            </button>
          </div>
        )}
        <div
          className={`shrink-0 border-t px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] grid grid-cols-3 gap-2 ${
            isDarkArena ? 'border-white/10 bg-[#0B101B]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareTextWithUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              recordExternalPostShareIfNeeded();
            }}
            className="min-h-[42px] px-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[42px] px-2 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1.5"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Copy Link</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="min-h-[42px] px-2 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>More Apps</span>
          </button>
        </div>
      </div>
    </div>
  );
}
