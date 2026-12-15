import { Plus } from 'lucide-react';
import type { HuddleGroup } from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { AppImage } from '../common/AppImage.tsx';

interface HuddleStripProps {
  groups: HuddleGroup[];
  loading?: boolean;
  showAddControl?: boolean;
  onOpenGroup: (groupIndex: number) => void;
  onAddHuddle?: () => void;
}

export function HuddleStrip({
  groups,
  loading = false,
  showAddControl = true,
  onOpenGroup,
  onAddHuddle,
}: HuddleStripProps) {
  const { customerUser } = useAuth();
  const ownGroupIndex = groups.findIndex((g) => g.isOwn);
  const ownGroup = ownGroupIndex >= 0 ? groups[ownGroupIndex] : null;
  const peerGroups = groups
    .map((g, idx) => ({ group: g, originalIndex: idx }))
    .filter(({ group }) => !group.isOwn);

  return (
    <section
      aria-label="Huddles"
      className="py-1"
    >
      <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar pb-1">
        {/* Own Huddle Ring (and optional Add Story control) */}
        {(showAddControl || ownGroup) && (
          <div className="flex flex-col items-center shrink-0 w-[68px]">
            <div className="relative">
              <button
                type="button"
                onClick={() => (ownGroup ? onOpenGroup(ownGroupIndex) : onAddHuddle?.())}
                aria-label={ownGroup ? 'View your Huddle' : 'Add to Story'}
                className={`w-16 h-16 rounded-full p-[2.5px] transition active:scale-95 cursor-pointer ${
                  ownGroup
                    ? 'bg-gradient-to-tr from-amber-400 via-[#EA580C] to-fuchsia-600'
                    : 'bg-slate-300'
                }`}
              >
                <div className="w-full h-full rounded-full bg-white p-[2px]">
                  <AppImage
                    src={customerUser?.avatarUrl}
                    name={customerUser?.name || 'You'}
                    alt={customerUser?.name || 'Your Story'}
                    variant="avatar"
                    maxWidth={144}
                    showSkeleton={false}
                    className="w-full h-full rounded-full font-bold text-base"
                    fallbackClassName="bg-slate-900 text-white"
                  />
                </div>
              </button>
              {showAddControl && onAddHuddle && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddHuddle();
                  }}
                  aria-label="Add new Huddle"
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#EA580C] text-white border-2 border-white flex items-center justify-center shadow-sm hover:bg-orange-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
                </button>
              )}
            </div>
            <span className="mt-1.5 text-[11px] font-medium text-slate-600 truncate w-full text-center">
              {ownGroup ? 'Your Huddle' : 'Your Story'}
            </span>
          </div>
        )}

        {loading && peerGroups.length === 0 && (
          <div className="flex items-center gap-3.5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex flex-col items-center w-[68px] shrink-0 animate-pulse">
                <div className="w-16 h-16 rounded-full bg-slate-200" />
                <div className="w-12 h-2.5 mt-2 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        )}

        {!loading && peerGroups.length === 0 && !ownGroup && (
          <div className="flex items-center text-xs text-slate-500 py-4 px-2">
            Tap + in the navigation bar to share a 24h match story.
          </div>
        )}

        {peerGroups.map(({ group, originalIndex }) => {
          const displayHandle = group.author.username
            ? group.author.username
            : group.author.name;
          const isNonFollowing = group.isFollowedByMe === false;
          const ringClass = group.hasUnseen
            ? isNonFollowing
              ? 'bg-gradient-to-tr from-amber-400 via-[#EA580C] to-sky-500'
              : 'bg-gradient-to-tr from-amber-400 via-[#EA580C] to-fuchsia-600'
            : 'bg-slate-300';

          return (
            <button
              key={group.author.id}
              type="button"
              onClick={() => onOpenGroup(originalIndex)}
              className="flex flex-col items-center shrink-0 w-[68px] group focus:outline-none cursor-pointer"
            >
              <div
                className={`w-16 h-16 rounded-full p-[2.5px] transition group-active:scale-95 ${ringClass}`}
              >
                <div className="w-full h-full rounded-full bg-white p-[2px]">
                  <AppImage
                    src={group.author.avatarUrl}
                    name={group.author.name || 'M'}
                    alt={group.author.name}
                    variant="avatar"
                    maxWidth={144}
                    showSkeleton={false}
                    className="w-full h-full rounded-full font-bold text-base"
                    fallbackClassName="bg-slate-900 text-white"
                  />
                </div>
              </div>
              <span
                className={`mt-1.5 text-[11px] truncate w-full text-center ${
                  group.hasUnseen ? 'font-semibold text-slate-900' : 'font-medium text-slate-500'
                }`}
              >
                {displayHandle}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
