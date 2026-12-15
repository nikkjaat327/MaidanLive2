import { Plus, Users } from 'lucide-react';
import type {
  DirectConversationItem,
  HuddleGroup,
} from '../../services/community/communityService.ts';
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
  const ownHuddle = huddleGroups.find((g) => g.isOwn) || null;
  const huddleByAuthorId = new Map<string, HuddleGroup>();
  for (const g of huddleGroups) {
    if (!g.isOwn && g.author?.id) {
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

  // 2. Append remaining Huddle authors not yet in recent DMs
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
  const borderBgClass = isDarkArena ? 'border-[#090B0F]' : 'border-white';

  return (
    <div
      aria-label={isHi ? 'स्टोरीज़ और ऑनलाइन खिलाड़ी' : 'Active athletes and stories'}
      className="flex items-start gap-2 md:gap-1 overflow-x-auto no-scrollbar px-3.5 md:px-3 py-2"
    >
      {/* Your Story */}
      <div className="flex flex-col items-center shrink-0 w-[56px]">
        <div className="relative">
          <button
            type="button"
            onClick={() => (ownHuddle ? onOpenHuddle(ownHuddle) : onAddNote())}
            aria-label={
              ownHuddle
                ? isHi
                  ? 'अपनी स्टोरी देखें'
                  : 'View your story'
                : isHi
                  ? 'अपनी स्टोरी जोड़ें'
                  : 'Add your story'
            }
            className={`w-[48px] h-[48px] md:w-[46px] md:h-[46px] rounded-full p-[2px] transition active:scale-95 cursor-pointer ${
              ownHuddle
                ? 'bg-gradient-to-tr from-amber-400 via-[#FF6B00] to-fuchsia-500'
                : isDarkArena
                  ? 'border border-white/20'
                  : 'border border-slate-300'
            }`}
          >
            <div
              className={`w-full h-full rounded-full p-[1.5px] ${
                isDarkArena ? 'bg-[#090B0F]' : 'bg-white'
              }`}
            >
              <AppImage
                src={currentUser.avatarUrl}
                name={currentUser.name || 'You'}
                alt={currentUser.name || 'Your Story'}
                variant="avatar"
                maxWidth={128}
                showSkeleton={false}
                className="w-full h-full rounded-full text-xs font-bold"
                fallbackClassName={isDarkArena ? 'bg-[#18202F] text-white' : 'bg-slate-900 text-white'}
              />
            </div>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddNote();
            }}
            aria-label={isHi ? 'नई स्टोरी जोड़ें' : 'Add to Your Story'}
            className={`absolute -bottom-0.5 -right-0.5 w-[18px] h-[18px] rounded-full bg-[#FF6B00] text-white border-2 ${borderBgClass} flex items-center justify-center shadow-sm hover:bg-[#EA580C] cursor-pointer`}
          >
            <Plus className="w-2.5 h-2.5 stroke-[3]" />
          </button>
        </div>
        <span
          className={`mt-1.5 text-[10.5px] tracking-tight font-medium whitespace-nowrap text-center ${
            isDarkArena ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {isHi ? 'आपकी स्टोरी' : 'Your Story'}
        </span>
      </div>

      {/* Online / Recent Peers & Huddles */}
      {quickPeers.map((item) => {
        const shortName = item.name.trim().split(/\s+/)[0] || item.name;
        const hasUnseenHuddle = Boolean(item.huddleGroup?.hasUnseen);
        const handleClick = () => {
          if (item.huddleGroup && (hasUnseenHuddle || !item.conversationId)) {
            onOpenHuddle(item.huddleGroup);
          } else if (item.conversationId) {
            onOpenConversation(item.conversationId);
          } else if (item.huddleGroup) {
            onOpenHuddle(item.huddleGroup);
          }
        };

        return (
          <button
            key={item.userId}
            type="button"
            onClick={handleClick}
            aria-label={item.name}
            className="flex flex-col items-center shrink-0 w-[52px] md:w-[50px] group focus:outline-none cursor-pointer"
          >
            <div className="relative">
              <div
                className={`w-[48px] h-[48px] md:w-[46px] md:h-[46px] rounded-full p-[2px] transition group-active:scale-95 ${
                  hasUnseenHuddle
                    ? 'bg-gradient-to-tr from-amber-400 via-[#FF6B00] to-fuchsia-500'
                    : isDarkArena
                      ? 'bg-white/30'
                      : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-full h-full rounded-full p-[1.5px] ${
                    isDarkArena ? 'bg-[#090B0F]' : 'bg-white'
                  }`}
                >
                  <AppImage
                    src={item.avatarUrl}
                    name={item.name}
                    alt={item.name}
                    variant="avatar"
                    maxWidth={128}
                    showSkeleton={false}
                    className="w-full h-full rounded-full text-xs font-bold"
                    fallbackClassName={
                      isDarkArena ? 'bg-[#18202F] text-white' : 'bg-slate-900 text-white'
                    }
                  />
                </div>
              </div>
              {item.isOnline && (
                <span
                  aria-label="Online"
                  className={`absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 ${borderBgClass}`}
                />
              )}
            </div>
            <span
              className={`mt-1.5 text-[11px] truncate w-full text-center ${
                hasUnseenHuddle || item.isOnline
                  ? isDarkArena
                    ? 'font-semibold text-white'
                    : 'font-semibold text-slate-900'
                  : isDarkArena
                    ? 'font-medium text-slate-300'
                    : 'font-medium text-slate-600'
              }`}
            >
              {shortName}
            </span>
          </button>
        );
      })}

      {/* More Button */}
      <button
        type="button"
        onClick={onOpenMore}
        aria-label={isHi ? 'और खिलाड़ी या नई चैट' : 'More contacts or start chat'}
        className="flex flex-col items-center shrink-0 w-[52px] md:w-[50px] group focus:outline-none cursor-pointer"
      >
        <div
          className={`w-[48px] h-[48px] md:w-[46px] md:h-[46px] rounded-full border-2 border-[#FF6B00] flex items-center justify-center transition group-active:scale-95 ${
            isDarkArena
              ? 'bg-[#12161F] text-white hover:bg-[#191F2C]'
              : 'bg-orange-50/70 text-[#EA580C] hover:bg-orange-100/70'
          }`}
        >
          <Users className="w-[18px] h-[18px]" />
        </div>
        <span
          className={`mt-1.5 text-[11px] font-medium truncate w-full text-center ${
            isDarkArena ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {isHi ? 'और' : 'More'}
        </span>
      </button>
    </div>
  );
}
