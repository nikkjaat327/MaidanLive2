import { useEffect, useMemo, useState } from 'react';
import { Check, Crown, Edit3, Loader2, Share2, Shield, Users, X } from 'lucide-react';
import { getLineupBlueprintForSport, mergeLineupWithBlueprint } from '../../constants/skillsDrills.ts';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import { buildTeamUrl } from '../../utils/shareUrl.ts';
import type { TeamLineupSlot, TeamStartingLineup } from '../../types/index.ts';

export interface LineupRosterOption {
  id: string;
  membershipId?: string;
  playerId?: string;
  name: string;
  jerseyNumber?: number | null;
  roleLabel?: string;
}

interface TeamLineupBoardProps {
  teamId: string;
  teamName: string;
  sportType: string;
  startingLineup?: TeamStartingLineup | null;
  rosterOptions: LineupRosterOption[];
  canEdit: boolean;
  onSaved: (lineup: TeamStartingLineup) => void;
}

export function TeamLineupBoard({
  teamId,
  teamName,
  sportType,
  startingLineup,
  rosterOptions,
  canEdit,
  onSaved,
}: TeamLineupBoardProps) {
  const blueprint = useMemo(() => getLineupBlueprintForSport(sportType), [sportType]);
  const [editing, setEditing] = useState(false);
  const [formationLabel, setFormationLabel] = useState(
    startingLineup?.formationLabel || blueprint.formationLabel
  );
  const [slots, setSlots] = useState<TeamLineupSlot[]>(
    () => mergeLineupWithBlueprint(sportType, startingLineup?.slots).slots
  );
  const [activeSlotKey, setActiveSlotKey] = useState<string | null>(null);
  const [customPlayerName, setCustomPlayerName] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sharedFeedback, setSharedFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (editing) return;
    const merged = mergeLineupWithBlueprint(sportType, startingLineup?.slots);
    setFormationLabel(startingLineup?.formationLabel || merged.formationLabel);
    setSlots(merged.slots);
  }, [sportType, startingLineup, editing]);

  const filledCount = useMemo(
    () => slots.filter((s) => Boolean(s.playerName?.trim())).length,
    [slots]
  );

  const rowsGrouped = useMemo(() => {
    const map = new Map<number, TeamLineupSlot[]>();
    for (const sl of slots) {
      const arr = map.get(sl.row) || [];
      arr.push(sl);
      map.set(sl.row, arr);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, list]) => list.sort((x, y) => x.col - y.col));
  }, [slots]);

  const activeSlot = slots.find((s) => s.slotKey === activeSlotKey) || null;

  function assignPlayerToSlot(slotKey: string, option: LineupRosterOption | null) {
    setSlots((prev) =>
      prev.map((s) => {
        if (s.slotKey !== slotKey) return s;
        if (!option) {
          return {
            ...s,
            membershipId: '',
            playerId: '',
            playerName: '',
            jerseyNumber: null,
            isCaptain: false,
            isKeeper: false,
          };
        }
        return {
          ...s,
          membershipId: option.membershipId || '',
          playerId: option.playerId || '',
          playerName: option.name,
          jerseyNumber: option.jerseyNumber ?? null,
        };
      })
    );
    setActiveSlotKey(null);
    setCustomPlayerName('');
  }

  function toggleSlotBadge(slotKey: string, field: 'isCaptain' | 'isKeeper') {
    setSlots((prev) =>
      prev.map((s) => {
        if (s.slotKey === slotKey) {
          return { ...s, [field]: !s[field] };
        }
        return field === 'isCaptain' ? { ...s, isCaptain: false } : s;
      })
    );
  }

  function autoFillFromRoster() {
    if (rosterOptions.length === 0) return;
    setSlots((prev) =>
      prev.map((slot, idx) => {
        const candidate = rosterOptions[idx];
        if (!candidate) return slot;
        return {
          ...slot,
          membershipId: candidate.membershipId || '',
          playerId: candidate.playerId || '',
          playerName: candidate.name,
          jerseyNumber: candidate.jerseyNumber ?? null,
        };
      })
    );
  }

  async function handleSave() {
    try {
      setSaving(true);
      setErrorMsg(null);
      const res = await communityService.saveTeamLineup(teamId, {
        formationLabel: formationLabel.trim() || blueprint.formationLabel,
        slots,
      });
      setEditing(false);
      setActiveSlotKey(null);
      onSaved(res.startingLineup);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Unable to save starting lineup.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleShareLineup() {
    const filled = slots.filter((s) => s.playerName?.trim());
    const lines = filled.map((s, idx) => {
      const badge = s.isCaptain ? ' (C)' : s.isKeeper ? ' (WK/GK)' : '';
      const jersey = s.jerseyNumber != null ? ` #${s.jerseyNumber}` : '';
      return `${idx + 1}. ${s.playerName}${jersey}${badge} — ${s.positionLabel}`;
    });
    const text = [
      `${teamName} — ${formationLabel}`,
      lines.length > 0 ? lines.join('\n') : 'Starting lineup coming soon.',
      '',
      buildTeamUrl(teamId),
    ].join('\n');

    await shareNativeOrWeb({
      title: `${teamName} Starting Lineup`,
      text,
      url: buildTeamUrl(teamId),
    });
    setSharedFeedback('Lineup shared');
    setTimeout(() => setSharedFeedback(null), 2000);
  }

  const fieldBackdrop =
    blueprint.pitchVariant === 'kabaddi'
      ? 'from-amber-900 via-amber-800 to-orange-900 border-amber-700/60'
      : blueprint.pitchVariant === 'volleyball'
        ? 'from-sky-900 via-indigo-900 to-slate-900 border-sky-700/60'
        : 'from-emerald-900 via-emerald-800 to-teal-950 border-emerald-700/60';

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Starting Lineup &amp; Formation
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {formationLabel} · {filledCount}/{slots.length} positions assigned
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filledCount > 0 && !editing && (
            <button
              type="button"
              onClick={handleShareLineup}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              {sharedFeedback ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{sharedFeedback || 'Share Lineup'}</span>
            </button>
          )}
          {canEdit && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{filledCount > 0 ? 'Edit Lineup' : 'Build Starting Lineup'}</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {editing && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
            <input
              type="text"
              value={formationLabel}
              onChange={(e) => setFormationLabel(e.target.value)}
              placeholder="Formation name..."
              maxLength={60}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 flex-1 min-w-[160px]"
            />
            {rosterOptions.length > 0 && (
              <button
                type="button"
                onClick={autoFillFromRoster}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Auto-fill from Squad</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setActiveSlotKey(null);
                const merged = mergeLineupWithBlueprint(sportType, startingLineup?.slots);
                setSlots(merged.slots);
                setFormationLabel(startingLineup?.formationLabel || merged.formationLabel);
              }}
              className="min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving…' : 'Save Lineup'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Visual Pitch / Court Formation Surface */}
      <div
        className={`relative rounded-2xl bg-gradient-to-b ${fieldBackdrop} border p-3 sm:p-5 overflow-hidden`}
      >
        <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 border-t border-white/15" />
        <div className="relative space-y-3 sm:space-y-4">
          {rowsGrouped.map((rowSlots, rowIdx) => (
            <div
              key={rowIdx}
              className="flex flex-wrap items-stretch justify-center gap-2 sm:gap-3"
            >
              {rowSlots.map((slot) => {
                const isSelected = activeSlotKey === slot.slotKey;
                const filled = Boolean(slot.playerName?.trim());
                return (
                  <button
                    key={slot.slotKey}
                    type="button"
                    disabled={!editing}
                    onClick={() => {
                      if (!editing) return;
                      setActiveSlotKey((prev) => (prev === slot.slotKey ? null : slot.slotKey));
                      setCustomPlayerName('');
                    }}
                    className={`min-h-[58px] min-w-[104px] sm:min-w-[126px] max-w-[155px] flex-1 px-2.5 py-2 rounded-xl border text-center transition-all ${
                      isSelected
                        ? 'border-amber-300 bg-slate-950/90 ring-2 ring-amber-400/60'
                        : filled
                          ? 'border-white/25 bg-slate-950/65 hover:bg-slate-950/80'
                          : editing
                            ? 'border-dashed border-white/35 bg-white/10 hover:bg-white/15'
                            : 'border-white/15 bg-black/25'
                    } ${editing ? 'cursor-pointer active:scale-95' : 'cursor-default'}`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/70 truncate">
                      {slot.positionLabel}
                    </p>
                    {filled ? (
                      <div className="mt-0.5 flex items-center justify-center gap-1">
                        {slot.isCaptain && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                        {slot.isKeeper && !slot.isCaptain && (
                          <Shield className="w-3 h-3 text-sky-300 shrink-0" />
                        )}
                        <span className="text-xs font-bold text-white truncate">
                          {slot.playerName}
                        </span>
                        {slot.jerseyNumber != null && (
                          <span className="text-[10px] font-mono text-white/75 tabular-nums shrink-0">
                            #{slot.jerseyNumber}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] font-medium text-white/60">
                        {editing ? '+ Assign' : 'Open slot'}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Slot Assignment Picker Panel */}
      {editing && activeSlot && (
        <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-900">
                Assign {activeSlot.positionLabel}
              </p>
              <p className="text-[11px] text-slate-500">
                Pick a squad member or enter a player name for this position.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSlotKey(null)}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-white text-slate-500"
              aria-label="Close slot editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeSlot.playerName && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSlotBadge(activeSlot.slotKey, 'isCaptain')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border ${
                  activeSlot.isCaptain
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {activeSlot.isCaptain ? 'Captain (C)' : 'Mark Captain'}
              </button>
              <button
                type="button"
                onClick={() => toggleSlotBadge(activeSlot.slotKey, 'isKeeper')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border ${
                  activeSlot.isKeeper
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {activeSlot.isKeeper ? 'WK / GK Selected' : 'Mark WK / GK'}
              </button>
              <button
                type="button"
                onClick={() => assignPlayerToSlot(activeSlot.slotKey, null)}
                className="min-h-[36px] px-3 rounded-lg text-xs font-semibold border border-red-200 bg-white text-red-600 hover:bg-red-50"
              >
                Clear Slot
              </button>
            </div>
          )}

          {rosterOptions.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
              {rosterOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => assignPlayerToSlot(activeSlot.slotKey, opt)}
                  className="min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#EA580C] text-left flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-slate-900 truncate">{opt.name}</span>
                  <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                    {opt.jerseyNumber != null ? `#${opt.jerseyNumber}` : opt.roleLabel || ''}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customPlayerName}
              onChange={(e) => setCustomPlayerName(e.target.value)}
              placeholder="Or type player name..."
              maxLength={80}
              className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
            />
            <button
              type="button"
              disabled={!customPlayerName.trim()}
              onClick={() =>
                assignPlayerToSlot(activeSlot.slotKey, {
                  id: `custom_${Date.now()}`,
                  name: customPlayerName.trim(),
                })
              }
              className="min-h-[40px] px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold"
            >
              Assign
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
