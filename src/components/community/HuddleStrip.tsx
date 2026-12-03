import { Plus } from 'lucide-react';
import type { HuddleGroup } from '../../services/community/communityService.ts';
import { useAuth } from '../../hooks/useAuth.ts';

interface HuddleStripProps {
  groups: HuddleGroup[];
  loading?: boolean;
  onOpenGroup: (groupIndex: number) => void;
  onAddHuddle: () => void;
}

export function HuddleStrip({
  groups,
  loading = false,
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
      className="bg-white border border-slate-200 rounded-2xl px-3.5 py-3 shadow-xs"
    >
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-800">
            Huddles
          </h2>
          <span className="text-[11px] text-slate-500">24h live updates</span>
        </div>
        {customerUser && (
          <button
            type="button"
            onClick={onAddHuddle}
            className="text-xs font-bold text-[#EA580C] hover:underline"
          >
            + Share Huddle
          </button>
        )}
      </div>

      <div className="flex items-start gap-3.5 overflow-x-auto pb-1 scrollbar-thin">
        {/* Own Huddle Ring / Add Huddle */}
        {customerUser && (
          <div className="flex flex-col items-center shrink-0 w-[68px]">
            <div className="relative">
              <button
                type="button"
                onClick={() => (ownGroup ? onOpenGroup(ownGroupIndex) : onAddHuddle())}
                aria-label={ownGroup ? 'View your Huddle' : 'Add Huddle'}
                className={`w-15 h-15 rounded-full p-[2.5px] transition active:scale-95 ${
                  ownGroup
                    ? 'bg-gradient-to-tr from-[#EA580C] via-amber-500 to-rose-500'
                    : 'bg-slate-200'
                }`}
              >
                <div className="w-full h-full rounded-full bg-white p-[2px]">
                  <div className="w-full h-full rounded-full bg-slate-900 text-white font-bold text-base flex items-center justify-center overflow-hidden">
                    {customerUser.avatarUrl ? (
                      <img
                        src={customerUser.avatarUrl}
                        alt={customerUser.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (customerUser.name || 'Y').charAt(0).toUpperCase()
                    )}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddHuddle();
                }}
                aria-label="Add new Huddle"
                className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#EA580C] text-white border-2 border-white flex items-center justify-center shadow-sm hover:bg-orange-700"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-slate-700 truncate w-full text-center">
              Your Huddle
            </span>
          </div>
        )}

        {loading && peerGroups.length === 0 && (
          <div className="flex items-center gap-3.5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex flex-col items-center w-[68px] shrink-0 animate-pulse">
                <div className="w-15 h-15 rounded-full bg-slate-200" />
                <div className="w-12 h-2.5 mt-2 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        )}

        {!loading && peerGroups.length === 0 && !ownGroup && (
          <div className="flex items-center text-xs text-slate-500 py-3 px-2">
            No active Huddles right now. Share a match clip or update for the next 24 hours!
          </div>
        )}

        {peerGroups.map(({ group, originalIndex }) => {
          const displayHandle = group.author.username
            ? group.author.username
            : group.author.name;
          return (
            <button
              key={group.author.id}
              type="button"
              onClick={() => onOpenGroup(originalIndex)}
              className="flex flex-col items-center shrink-0 w-[68px] group focus:outline-none"
            >
              <div
                className={`w-15 h-15 rounded-full p-[2.5px] transition group-active:scale-95 ${
                  group.hasUnseen
                    ? 'bg-gradient-to-tr from-[#EA580C] via-amber-500 to-rose-500'
                    : 'bg-slate-300'
                }`}
              >
                <div className="w-full h-full rounded-full bg-white p-[2px]">
                  <div className="w-full h-full rounded-full bg-slate-900 text-white font-bold text-base flex items-center justify-center overflow-hidden">
                    {group.author.avatarUrl ? (
                      <img
                        src={group.author.avatarUrl}
                        alt={group.author.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (group.author.name || 'M').charAt(0).toUpperCase()
                    )}
                  </div>
                </div>
              </div>
              <span
                className={`mt-1.5 text-[11px] truncate w-full text-center ${
                  group.hasUnseen ? 'font-bold text-slate-900' : 'font-medium text-slate-500'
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
