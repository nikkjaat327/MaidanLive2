import { useEffect, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import type {
  DirectConversationItem,
  HuddleGroup,
} from '../../services/community/communityService.ts';
import { hasUnseenInOwnHuddleGroup } from '../../utils/huddleSeen.ts';
import { AppImage } from '../common/AppImage.tsx';

interface ChatQuickStripProps {
  isDarkArena: boolean;
  isHi: boolean;
  currentUser: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  };
  huddleGroups: HuddleGroup[];
  conversations: DirectConversationItem[];
  onOpenHuddle: (group: HuddleGroup) => void;
  onAddNote: () => void;
  onOpenConversation: (conversationId: string) => void;
  onOpenMore: () => void;
}

interface QuickPeerItem {
  userId: string;
  name: string;
  avatarUrl?: string;
  isOnline: boolean;
  isGroup?: boolean;
  isTournament?: boolean;
  conversationId?: string;
  huddleGroup?: HuddleGroup;
}

export function ChatQuickStrip({
  isDarkArena,
  isHi,
  currentUser,
  huddleGroups,
  conversations,
  onOpenHuddle,
  onAddNote,
  onOpenConversation,
  onOpenMore,
}: ChatQuickStripProps) {
  const [, setSeenTick] = useState(0);

  useEffect(() => {
    const onSeenChanged = () => setSeenTick((n) => n + 1);
    window.addEventListener('maidanlive:huddle-seen-changed', onSeenChanged);
    return () => window.removeEventListener('maidanlive:huddle-seen-changed', onSeenChanged);
  }, []);

  const ownHuddle =
    huddleGroups.find((g) => g.isOwn || (currentUser.id && g.author?.id === currentUser.id)) ||
    null;
  const ownHasStory = Boolean(ownHuddle && ownHuddle.items && ownHuddle.items.length > 0);
  const ownHasUnseen = ownHasStory && hasUnseenInOwnHuddleGroup(currentUser.id, ownHuddle!.items);
  const huddleByAuthorId = new Map<string, HuddleGroup>();
  for (const g of huddleGroups) {
    if (!g.isOwn && g.author?.id && g.author.id !== currentUser.id) {
      huddleByAuthorId.set(g.author.id, g);
    }
  }

  const peersMap = new Map<string, QuickPeerItem>();

  // 1. Prioritize direct chat peers (online first)
  const dmConvs = [...conversations]
    .filter((c) => c.conversationType !== 'group' && c.peer && c.peer.id !== currentUser.id)
    .sort((a, b) => {
      const aOnline = a.peer?.isOnline ? 1 : 0;
      const bOnline = b.peer?.isOnline ? 1 : 0;
      if (aOnline !== bOnline) return bOnline - aOnline;
      return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });

  for (const conv of dmConvs) {
    const peer = conv.peer!;
    if (peersMap.has(peer.id)) continue;
    peersMap.set(peer.id, {
      userId: peer.id,
      name: peer.name,
      avatarUrl: peer.avatarUrl,
      isOnline: Boolean(peer.isOnline),
      conversationId: conv.id,
      huddleGroup: huddleByAuthorId.get(peer.id),
    });
  }

  // 2. Include active group chats so teams & tournaments appear in the top strip like the reference
  const groupConvs = [...conversations]
    .filter((c) => c.conversationType === 'group' && c.group?.name)
    .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());

  for (const conv of groupConvs) {
    const key = `group:${conv.id}`;
    if (peersMap.has(key)) continue;
    peersMap.set(key, {
      userId: key,
      name: conv.group!.name,
      avatarUrl: conv.group?.avatarUrl || '',
      isOnline: false,
      isGroup: true,
      conversationId: conv.id,
    });
  }

  // 3. Append remaining Huddle authors not yet in recent DMs
  for (const g of huddleGroups) {
    if (g.isOwn || !g.author?.id || g.author.id === currentUser.id) continue;
    if (peersMap.has(g.author.id)) continue;
    peersMap.set(g.author.id, {
      userId: g.author.id,
      name: g.author.name,
      avatarUrl: g.author.avatarUrl,
      isOnline: false,
      huddleGroup: g,
    });
  }

  const quickPeers = Array.from(peersMap.values()).slice(0, 8);
  const borderBgClass = isDarkArena ? 'border-[#0B1018]' : 'border-white';

  const ownRingClass = !ownHasStory
    ? 'p-0 bg-transparent'
    : ownHasUnseen
      ? 'p-[2.5px] bg-gradient-to-tr from-[#FF8A00] via-[#F43F5E] to-[#C026D3]'
      : isDarkArena
        ? 'p-[2.5px] bg-white/25'
        : 'p-[2.5px] bg-slate-300';

  return (
    <div
      aria-label={isHi ? 'स्टोरीज़ और ऑनलाइन खिलाड़ी' : 'Active athletes and stories'}
      className="flex items-start gap-3 overflow-x-auto no-scrollbar px-4 pt-2 pb-3"
    >
      {/* My Story */}
      <div className="flex flex-col items-center shrink-0 w-[64px]">
        <div className="relative">
          <button
            type="button"
            onClick={() => (ownHasStory && ownHuddle ? onOpenHuddle(ownHuddle) : onAddNote())}
            aria-label={
              ownHasStory
                ? isHi
                  ? 'अपनी स्टोरी देखें'
                  : 'View my story'
                : isHi
                  ? 'अपनी स्टोरी जोड़ें'
                  : 'Add to My Story'
            }
            className={`w-[58px] h-[58px] rounded-full transition active:scale-95 cursor-pointer ${ownRingClass}`}
          >
            <div
              className={`w-full h-full rounded-full ${
                ownHasStory ? `p-[2px] ${isDarkArena ? 'bg-[#0B1018]' : 'bg-white'}` : ''
              }`}
            >
              <AppImage
                src={currentUser.avatarUrl}
                name={currentUser.name || 'You'}
                alt={currentUser.name || 'My Story'}
                variant="avatar"
                fallbackMode="initials"
                singleInitial
                maxWidth={128}
                loading="eager"
                showSkeleton={false}
                className="w-full h-full rounded-full text-sm font-extrabold"
                fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
              />
            </div>
          </button>
          <button
            type="button"
            data-no-swipe="true"
            onClick={(e) => {
              e.stopPropagation();
              onAddNote();
            }}
            aria-label={isHi ? 'नई स्टोरी जोड़ें' : 'Add to My Story'}
            className={`absolute -bottom-0.5 -right-0.5 z-10 w-[21px] h-[21px] rounded-full bg-[#FF6B00] text-white border-2 ${borderBgClass} flex items-center justify-center shadow-sm hover:bg-[#EA580C] active:scale-90 cursor-pointer after:content-[''] after:absolute after:-inset-2`}
          >
            <Plus className="w-3 h-3 stroke-[3]" />
          </button>
        </div>
        <span
          className={`mt-1.5 text-[11px] leading-tight tracking-tight font-semibold whitespace-nowrap text-center ${
            isDarkArena ? 'text-slate-200' : 'text-slate-900'
          }`}
        >
          {isHi ? 'मेरी स्टोरी' : 'My Story'}
        </span>
      </div>

      {/* Online / Recent Peers, Groups & Huddles */}
      {quickPeers.map((item) => {
        const hasHuddle = Boolean(item.huddleGroup && item.huddleGroup.items.length > 0);
        const hasUnseenHuddle = Boolean(hasHuddle && item.huddleGroup?.hasUnseen);
        const isGroupQuick = item.userId.startsWith('group:');
        const handleClick = () => {
          if (hasHuddle && item.huddleGroup && (hasUnseenHuddle || !item.conversationId)) {
            onOpenHuddle(item.huddleGroup);
          } else if (item.conversationId) {
            onOpenConversation(item.conversationId);
          } else if (hasHuddle && item.huddleGroup) {
            onOpenHuddle(item.huddleGroup);
          }
        };

        const peerRingClass = !hasHuddle
          ? 'p-0 bg-transparent'
          : hasUnseenHuddle
            ? 'p-[2.5px] bg-gradient-to-tr from-[#FF8A00] via-[#F43F5E] to-[#C026D3]'
            : isDarkArena
              ? 'p-[2.5px] bg-white/25'
              : 'p-[2.5px] bg-slate-300';

        return (
          <button
            key={item.userId}
            type="button"
            onClick={handleClick}
            aria-label={item.name}
            className="flex flex-col items-center shrink-0 w-[64px] group focus:outline-none cursor-pointer"
          >
            <div className="relative">
              <div
                className={`w-[58px] h-[58px] rounded-full transition group-active:scale-95 ${peerRingClass}`}
              >
                <div
                  className={`w-full h-full rounded-full ${
                    hasHuddle ? `p-[2px] ${isDarkArena ? 'bg-[#0B1018]' : 'bg-white'}` : ''
                  }`}
                >
                  <AppImage
                    src={item.avatarUrl}
                    name={item.name}
                    alt={item.name}
                    variant={isGroupQuick ? 'team' : 'avatar'}
                    fallbackMode="initials"
                    singleInitial
                    maxWidth={128}
                    loading="eager"
                    showSkeleton={false}
                    className="w-full h-full rounded-full text-base font-extrabold"
                    fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                  />
                </div>
              </div>
              {item.isOnline && (
                <span
                  aria-label="Online"
                  className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 ${borderBgClass}`}
                />
              )}
            </div>
            <span
              className={`mt-1.5 text-[11px] leading-tight line-clamp-2 w-full text-center font-semibold ${
                isDarkArena ? 'text-slate-200' : 'text-slate-800'
              }`}
            >
              {item.name}
            </span>
          </button>
        );
      })}

      {/* More Button */}
      <button
        type="button"
        onClick={onOpenMore}
        aria-label={isHi ? 'और खिलाड़ी या नई चैट' : 'More contacts or start chat'}
        className="flex flex-col items-center shrink-0 w-[64px] group focus:outline-none cursor-pointer"
      >
        <div
          className={`w-[58px] h-[58px] rounded-full border flex items-center justify-center transition group-active:scale-95 ${
            isDarkArena
              ? 'bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF8A3D] hover:bg-[#FF6B00]/20'
              : 'bg-[#FFF5EC] border-[#FFE4CE] text-[#FF6B00] hover:bg-[#FFE9D6]'
          }`}
        >
          <Users className="w-[22px] h-[22px]" />
        </div>
        <span
          className={`mt-1.5 text-[11px] leading-tight font-semibold truncate w-full text-center ${
            isDarkArena ? 'text-slate-300' : 'text-slate-800'
          }`}
        >
          {isHi ? 'और' : 'More'}
        </span>
      </button>
    </div>
  );
}
