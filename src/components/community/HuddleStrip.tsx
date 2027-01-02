import { useEffect, useState } from 'react';
import { Plus, Settings, Star } from 'lucide-react';
import type { HuddleGroup } from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { hasUnseenInOwnHuddleGroup } from '../../utils/huddleSeen.ts';
import { AppImage } from '../common/AppImage.tsx';
import { StorySettingsModal } from './StorySettingsModal.tsx';

interface HuddleStripProps {
  groups: HuddleGroup[];
  loading?: boolean;
  showAddControl?: boolean;
  onOpenGroup: (groupIndex: number) => void;
  onAddHuddle?: () => void;
  onSettingsChanged?: () => void;
}

export function HuddleStrip({
  groups,
  loading = false,
  showAddControl = true,
  onOpenGroup,
  onAddHuddle,
  onSettingsChanged,
}: HuddleStripProps) {
  const { customerUser } = useAuth();
  const { isDarkArena } = useCustomerTheme();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [, setSeenTick] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const onSeenChanged = () => setSeenTick((n) => n + 1);
    window.addEventListener('maidanlive:huddle-seen-changed', onSeenChanged);
    return () => window.removeEventListener('maidanlive:huddle-seen-changed', onSeenChanged);
  }, []);

  const ownGroupIndex = groups.findIndex(
    (g) => g.isOwn || (customerUser?.id && g.author?.id === customerUser.id)
  );
  const ownGroup = ownGroupIndex >= 0 ? groups[ownGroupIndex] : null;
  const ownHasStory = Boolean(ownGroup && ownGroup.items && ownGroup.items.length > 0);
  const ownHasUnseen = ownHasStory && hasUnseenInOwnHuddleGroup(customerUser?.id, ownGroup!.items);
  const peerGroups = groups
    .map((g, idx) => ({ group: g, originalIndex: idx }))
    .filter(({ originalIndex }) => originalIndex !== ownGroupIndex);

  const ringInnerBg = isDarkArena ? 'bg-[#080C16]' : 'bg-white';
  const badgeBorderClass = isDarkArena ? 'border-[#080C16]' : 'border-white';

  const ownRingClass = !ownHasStory
    ? 'p-0 bg-transparent'
    : ownHasUnseen
      ? 'p-[2.5px] bg-gradient-to-tr from-[#FF8A00] via-[#F43F5E] to-[#C026D3]'
      : isDarkArena
        ? 'p-[2.5px] bg-white/25'
        : 'p-[2.5px] bg-slate-300';

  return (
    <section
      aria-label={isHi ? 'स्टोरीज़' : 'Stories'}
      className={`px-3.5 sm:px-4 pt-2 pb-3 border-b ${
        isDarkArena ? 'border-white/10' : 'border-slate-100'
      }`}
    >
      <div className="flex items-start gap-3 overflow-x-auto no-scrollbar">
        {/* Own Story Ring (Instagram-style: no ring if no story, gradient if unseen, muted if seen) */}
        {(showAddControl || ownHasStory) && (
          <div className="flex flex-col items-center shrink-0 w-[68px]">
            <div className="relative">
              <button
                type="button"
                onClick={() => (ownHasStory ? onOpenGroup(ownGroupIndex) : onAddHuddle?.())}
                aria-label={
                  ownHasStory
                    ? isHi
                      ? 'अपनी स्टोरी देखें'
                      : 'View your story'
                    : isHi
                      ? 'अपनी स्टोरी जोड़ें'
                      : 'Add your story'
                }
                className={`w-[66px] h-[66px] rounded-full transition active:scale-95 cursor-pointer ${ownRingClass}`}
              >
                <div
                  className={`w-full h-full rounded-full ${
                    ownHasStory ? `${ringInnerBg} p-[2px]` : ''
                  }`}
                >
                  <AppImage
                    src={customerUser?.avatarUrl}
                    name={customerUser?.name || 'You'}
                    alt={customerUser?.name || 'My Story'}
                    variant="avatar"
                    maxWidth={144}
                    showSkeleton={false}
                    className="w-full h-full rounded-full font-bold text-base"
                    fallbackClassName="bg-gradient-to-br from-[#FF7A00] to-[#FF5500] text-white"
                  />
                </div>
              </button>
              {showAddControl && onAddHuddle && (
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddHuddle();
                  }}
                  aria-label={isHi ? 'नई स्टोरी जोड़ें' : 'Add to My Story'}
                  className={`absolute bottom-0 right-0 z-10 w-[22px] h-[22px] rounded-full bg-[#FF6B00] text-white border-2 ${badgeBorderClass} flex items-center justify-center shadow-sm hover:bg-[#EA580C] active:scale-90 cursor-pointer after:content-[''] after:absolute after:-inset-2`}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                </button>
              )}
            </div>
            <span
              className={`mt-1.5 text-[11.5px] font-semibold truncate w-full text-center ${
                isDarkArena ? 'text-slate-200' : 'text-[#0B162B]'
              }`}
            >
              {isHi ? 'मेरी स्टोरी' : 'My Story'}
            </span>
          </div>
        )}

        {loading && peerGroups.length === 0 && (
          <div className="flex items-center gap-3.5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex flex-col items-center w-[68px] shrink-0 animate-pulse">
                <div className={`w-16 h-16 rounded-full ${isDarkArena ? 'bg-slate-800' : 'bg-slate-200'}`} />
                <div className={`w-12 h-2.5 mt-2 rounded ${isDarkArena ? 'bg-slate-800' : 'bg-slate-200'}`} />
              </div>
            ))}
          </div>
        )}

        {!loading && peerGroups.length === 0 && !ownGroup && (
          <div className={`flex items-center text-xs py-4 px-2 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
            {isHi
              ? '24 घंटे की मैच स्टोरी साझा करने के लिए आपकी स्टोरी या + पर टैप करें।'
              : 'Tap Your Story or + to share a 24h match story.'}
          </div>
        )}

        {peerGroups.map(({ group, originalIndex }) => {
          const shortName =
            group.author.name?.trim().split(/\s+/)[0] ||
            group.author.username ||
            'Player';
          const isMuted = Boolean(group.isMuted);
          const isCloseFriends = Boolean(group.hasCloseFriends);
          const ringClass = isMuted
            ? isDarkArena
              ? 'bg-white/15'
              : 'bg-slate-200'
            : isCloseFriends && group.hasUnseen
              ? 'bg-gradient-to-tr from-emerald-500 to-green-400'
              : group.hasUnseen
                ? 'bg-gradient-to-tr from-[#FF8A00] via-[#F43F5E] to-[#C026D3]'
                : isDarkArena
                  ? 'bg-white/25'
                  : 'bg-slate-300';

          return (
            <button
              key={group.author.id}
              type="button"
              onClick={() => onOpenGroup(originalIndex)}
              className={`flex flex-col items-center shrink-0 w-[68px] group focus:outline-none cursor-pointer ${
                isMuted ? 'opacity-55' : ''
              }`}
            >
              <div className="relative">
                <div
                  className={`w-[66px] h-[66px] rounded-full p-[2.5px] transition group-active:scale-95 ${ringClass}`}
                >
                  <div className={`w-full h-full rounded-full ${ringInnerBg} p-[2px]`}>
                    <AppImage
                      src={group.author.avatarUrl}
                      name={group.author.name || 'M'}
                      alt={group.author.name}
                      variant="avatar"
                      maxWidth={144}
                      showSkeleton={false}
                      className="w-full h-full rounded-full font-bold text-base"
                      fallbackClassName="bg-gradient-to-br from-[#FF7A00] to-[#FF5500] text-white"
                    />
                  </div>
                </div>
                {isCloseFriends && !isMuted && (
                  <span className={`absolute bottom-0 right-0 w-5 h-5 rounded-full bg-emerald-500 border-2 ${badgeBorderClass} flex items-center justify-center`}>
                    <Star className="w-2.5 h-2.5 text-white fill-white" />
                  </span>
                )}
              </div>
              <span
                className={`mt-1.5 text-[11.5px] truncate w-full text-center ${
                  group.hasUnseen && !isMuted
                    ? isDarkArena
                      ? 'font-semibold text-white'
                      : 'font-semibold text-[#0B162B]'
                    : isDarkArena
                      ? 'font-medium text-slate-400'
                      : 'font-medium text-slate-500'
                }`}
              >
                {shortName}
              </span>
            </button>
          );
        })}

        {customerUser?.id && (
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={isHi ? 'स्टोरी सेटिंग्स' : 'Story Settings'}
            className="flex flex-col items-center shrink-0 w-[68px] group focus:outline-none cursor-pointer"
          >
            <div className={`w-[66px] h-[66px] rounded-full border-2 flex items-center justify-center transition group-active:scale-95 ${
              isDarkArena ? 'border-white/15 bg-white/5 text-slate-300 hover:border-[#FF6B00]' : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-[#FF6B00]'
            }`}>
              <Settings className="w-5 h-5" />
            </div>
            <span className={`mt-1.5 text-[11.5px] font-medium truncate w-full text-center ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
              {isHi ? 'सेटिंग्स' : 'Settings'}
            </span>
          </button>
        )}
      </div>

      <StorySettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onChanged={onSettingsChanged}
      />
    </section>
  );
}
