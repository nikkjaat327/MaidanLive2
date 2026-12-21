import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { DirectMessageReactionItem } from '../../services/community/communityService.ts';
import { AppImage } from '../common/AppImage.tsx';

interface MessageReactionsModalProps {
  isOpen: boolean;
  isDarkArena: boolean;
  isHi: boolean;
  currentUserId: string;
  reactions: DirectMessageReactionItem[];
  onClose: () => void;
  onRemoveMine: (emoji: string) => void;
}

export function MessageReactionsModal({
  isOpen,
  isDarkArena,
  isHi,
  currentUserId,
  reactions,
  onClose,
  onRemoveMine,
}: MessageReactionsModalProps) {
  const [selectedEmoji, setSelectedEmoji] = useState<string>('ALL');

  const emojiGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of reactions) {
      counts.set(r.emoji, (counts.get(r.emoji) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([emoji, count]) => ({ emoji, count }));
  }, [reactions]);

  const filtered = useMemo(() => {
    if (selectedEmoji === 'ALL') return reactions;
    return reactions.filter((r) => r.emoji === selectedEmoji);
  }, [reactions, selectedEmoji]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[70vh] safe-pb ${
          isDarkArena
            ? 'bg-[#121927] border-white/10 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-4 pt-3.5 pb-2.5 flex items-center justify-between border-b ${
            isDarkArena ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          <h3 className="font-display font-bold text-base">
            {isHi
              ? `${reactions.length} रिएक्शन`
              : `${reactions.length} reaction${reactions.length === 1 ? '' : 's'}`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reactions"
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
              isDarkArena ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Emoji Filter Tabs */}
        <div
          className={`px-3.5 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar border-b ${
            isDarkArena ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setSelectedEmoji('ALL')}
            className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
              selectedEmoji === 'ALL'
                ? 'bg-[#FF6B00] text-white'
                : isDarkArena
                  ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {isHi ? 'सभी' : 'All'} {reactions.length}
          </button>
          {emojiGroups.map((g) => (
            <button
              key={g.emoji}
              type="button"
              onClick={() => setSelectedEmoji(g.emoji)}
              className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition ${
                selectedEmoji === g.emoji
                  ? 'bg-[#FF6B00] text-white'
                  : isDarkArena
                    ? 'bg-white/5 text-slate-200 hover:bg-white/10'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>{g.emoji}</span>
              <span className="tabular-nums">{g.count}</span>
            </button>
          ))}
        </div>

        {/* Reactor Rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100/80">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              {isHi ? 'कोई रिएक्शन नहीं मिला।' : 'No reactions here.'}
            </p>
          ) : (
            filtered.map((r) => {
              const isMine = r.userId === currentUserId;
              const name = isMine
                ? isHi
                  ? 'आप'
                  : 'You'
                : r.user?.name || 'MaidanLive User';
              const subText = isMine
                ? isHi
                  ? 'हटाने के लिए टैप करें'
                  : 'Tap to remove'
                : r.user?.username
                  ? `@${r.user.username}`
                  : '';
              return (
                <button
                  key={`${r.userId}:${r.emoji}`}
                  type="button"
                  onClick={() => {
                    if (isMine) {
                      onRemoveMine(r.emoji);
                    }
                  }}
                  disabled={!isMine}
                  className={`w-full px-4 py-3 flex items-center gap-3 text-left transition ${
                    isMine
                      ? isDarkArena
                        ? 'hover:bg-white/5 cursor-pointer'
                        : 'hover:bg-slate-50 cursor-pointer'
                      : 'cursor-default'
                  } ${isDarkArena ? 'border-white/[0.06]' : 'border-slate-100'}`}
                >
                  <AppImage
                    src={r.user?.avatarUrl}
                    name={name}
                    alt={name}
                    variant="avatar"
                    maxWidth={96}
                    showSkeleton={false}
                    className="w-10 h-10 rounded-full shrink-0 text-xs font-bold"
                  />
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-bold truncate ${
                        isDarkArena ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {name}
                    </p>
                    {subText && (
                      <p className="text-[11px] text-slate-400 truncate">{subText}</p>
                    )}
                  </div>
                  <span className="text-xl leading-none shrink-0">{r.emoji}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
