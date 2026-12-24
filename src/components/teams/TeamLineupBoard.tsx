import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  Crown,
  Edit3,
  Loader2,
  Network,
  Share2,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getLineupBlueprintForSport, mergeLineupWithBlueprint } from '../../constants/skillsDrills.ts';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { AppImage } from '../common/AppImage.tsx';
import type {
  PlayerData,
  TeamLineupSlot,
  TeamSquadLimits,
  TeamStartingLineup,
} from '../../types/index.ts';

export interface LineupRosterOption {
  id: string;
  membershipId?: string;
  playerId?: string;
  name: string;
  jerseyNumber?: number | null;
  roleLabel?: string;
  avatarUrl?: string;
}

interface TeamLineupBoardProps {
  teamId: string;
  teamName: string;
  sportType: string;
  startingLineup?: TeamStartingLineup | null;
  rosterOptions: LineupRosterOption[];
  canEdit: boolean;
  onShareLineupCard?: () => void;
  onSaved: (payload: {
    startingLineup: TeamStartingLineup;
    players?: PlayerData[];
    squadLimits?: TeamSquadLimits;
    syncedPlayersCount?: { created: number; updated: number };
  }) => void;
}

export function TeamLineupBoard({
  teamId,
  teamName: _teamName,
  sportType,
  startingLineup,
  rosterOptions,
  canEdit,
  onShareLineupCard,
  onSaved,
}: TeamLineupBoardProps) {
  const { isDarkArena } = useCustomerTheme();
  const blueprint = useMemo(() => getLineupBlueprintForSport(sportType), [sportType]);
  const [editing, setEditing] = useState(false);
  const [viewMode, setViewMode] = useState<'lineup' | 'formation'>('lineup');
  const [formationLabel, setFormationLabel] = useState(
    startingLineup?.formationLabel || blueprint.formationLabel
  );
  const [slots, setSlots] = useState<TeamLineupSlot[]>(
    () => mergeLineupWithBlueprint(sportType, startingLineup?.slots).slots
  );
  const [activeSlotKey, setActiveSlotKey] = useState<string | null>(null);

  // Manual / edit slot draft state (supports Name, Jersey No., Position Label, optional Photo)
  const [customPlayerName, setCustomPlayerName] = useState('');
  const [customJersey, setCustomJersey] = useState('');
  const [customPositionLabel, setCustomPositionLabel] = useState('');
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const captainSlot = useMemo(
    () => slots.find((s) => s.isCaptain && s.playerName?.trim()) || null,
    [slots]
  );

  const rowFormationCode = useMemo(() => {
    if (rowsGrouped.length === 0) return `${filledCount} - 0`;
    const counts = rowsGrouped.map((r) => r.filter((s) => Boolean(s.playerName?.trim())).length);
    return counts.join(' - ');
  }, [rowsGrouped, filledCount]);

  const activeSlot = slots.find((s) => s.slotKey === activeSlotKey) || null;

  function openSlotEditor(slot: TeamLineupSlot) {
    if (!editing) return;
    if (activeSlotKey === slot.slotKey) {
      setActiveSlotKey(null);
      return;
    }
    setActiveSlotKey(slot.slotKey);
    setCustomPlayerName(slot.playerName || '');
    setCustomJersey(
      slot.jerseyNumber !== null && slot.jerseyNumber !== undefined ? String(slot.jerseyNumber) : ''
    );
    setCustomPositionLabel(slot.positionLabel || '');
    setCustomAvatarUrl(slot.avatarUrl || '');
    setErrorMsg(null);
  }

  function clearDraft() {
    setCustomPlayerName('');
    setCustomJersey('');
    setCustomPositionLabel('');
    setCustomAvatarUrl('');
  }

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
            avatarUrl: '',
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
          avatarUrl: option.avatarUrl || '',
        };
      })
    );
    setActiveSlotKey(null);
    clearDraft();
  }

  function applyCustomDraftToSlot() {
    if (!activeSlot) return;
    const trimmedName = customPlayerName.trim();
    if (!trimmedName) return;

    const jerseyRaw = customJersey.trim() !== '' ? Number(customJersey.trim()) : null;
    if (jerseyRaw !== null && (!Number.isFinite(jerseyRaw) || jerseyRaw < 0 || jerseyRaw > 999)) {
      setErrorMsg('Jersey number must be between 0 and 999.');
      return;
    }
    const parsedJersey = jerseyRaw !== null ? Math.floor(jerseyRaw) : null;
    setErrorMsg(null);

    setSlots((prev) =>
      prev.map((s) => {
        if (s.slotKey !== activeSlot.slotKey) return s;
        const nameUnchanged =
          s.playerName.trim().toLowerCase() === trimmedName.toLowerCase();
        return {
          ...s,
          positionLabel: customPositionLabel.trim() || s.positionLabel,
          playerName: trimmedName,
          jerseyNumber: parsedJersey,
          avatarUrl: customAvatarUrl.trim(),
          // Preserve linked playerId/membershipId only when editing the same person
          playerId: nameUnchanged ? s.playerId : '',
          membershipId: nameUnchanged ? s.membershipId : '',
        };
      })
    );
    setActiveSlotKey(null);
    clearDraft();
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select an image file (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Player image must be under 6 MB.');
      return;
    }
    try {
      setUploadingAvatar(true);
      setErrorMsg(null);
      const uploaded = await communityService.uploadMedia(file, 'avatar');
      setCustomAvatarUrl(uploaded.url);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Failed to upload player photo.'));
    } finally {
      setUploadingAvatar(false);
    }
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
          avatarUrl: candidate.avatarUrl || '',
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
      clearDraft();
      onSaved({
        startingLineup: res.startingLineup,
        players: res.players,
        squadLimits: res.squadLimits,
        syncedPlayersCount: res.syncedPlayersCount,
      });
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Unable to save starting lineup.'));
    } finally {
      setSaving(false);
    }
  }

  const cardSurface = isDarkArena
    ? 'bg-[#111726] border-white/10 text-white'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.06)]';

  return (
    <section className={`rounded-[24px] border p-4 sm:p-5 space-y-4 ${cardSurface}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/20 text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2
              className={`font-display text-lg sm:text-xl font-extrabold leading-tight ${
                isDarkArena ? 'text-white' : 'text-[#0B172F]'
              }`}
            >
              Starting Lineup &amp; Formation
            </h2>
            <p
              className={`text-xs mt-0.5 tabular-nums truncate ${
                isDarkArena ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {formationLabel} · {sportType} · {filledCount}/{slots.length} positions assigned
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {filledCount > 0 && !editing && onShareLineupCard && (
            <button
              type="button"
              onClick={onShareLineupCard}
              title="Share Lineup Card"
              aria-label="Share Lineup Card"
              className={`min-h-[34px] w-[34px] inline-flex items-center justify-center rounded-xl border transition active:scale-95 ${
                isDarkArena
                  ? 'border-white/15 bg-white/5 hover:bg-white/10 text-orange-300'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#EA580C]'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          )}
          {canEdit && !editing && (
            <button
              type="button"
              onClick={() => {
                setViewMode('lineup');
                setEditing(true);
              }}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold text-[#FF6B00] hover:bg-[#FF6B00]/10 transition active:scale-95 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{filledCount > 0 ? 'Edit Lineup' : 'Build'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Lineup / Formation Segmented Toggle */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setViewMode('lineup')}
          className={`min-h-[42px] rounded-xl text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            viewMode === 'lineup'
              ? 'bg-gradient-to-r from-[#FF7B00] to-[#FF5500] text-white shadow-[0_6px_16px_rgba(255,107,0,0.28)]'
              : isDarkArena
                ? 'bg-white/6 border border-white/10 text-slate-300 hover:bg-white/10'
                : 'bg-[#F1F5F9] text-[#0F172A] hover:bg-slate-200/80'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Lineup</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('formation')}
          className={`min-h-[42px] rounded-xl text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            viewMode === 'formation'
              ? 'bg-gradient-to-r from-[#FF7B00] to-[#FF5500] text-white shadow-[0_6px_16px_rgba(255,107,0,0.28)]'
              : isDarkArena
                ? 'bg-white/6 border border-white/10 text-slate-300 hover:bg-white/10'
                : 'bg-[#F1F5F9] text-[#0F172A] hover:bg-slate-200/80'
          }`}
        >
          <Network className="w-4 h-4" />
          <span>Formation</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {editing && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border ${
            isDarkArena ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
            <input
              type="text"
              value={formationLabel}
              onChange={(e) => setFormationLabel(e.target.value)}
              placeholder="Formation name (e.g. Starting 7)..."
              maxLength={60}
              className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold flex-1 min-w-[160px] ${
                isDarkArena
                  ? 'border-white/15 bg-[#171E2E] text-white placeholder:text-slate-400'
                  : 'border-slate-300 bg-white text-slate-900'
              }`}
            />
            {rosterOptions.length > 0 && (
              <button
                type="button"
                onClick={autoFillFromRoster}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold ${
                  isDarkArena
                    ? 'border-white/15 bg-[#171E2E] text-slate-200 hover:bg-white/10'
                    : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                }`}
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
                clearDraft();
                const merged = mergeLineupWithBlueprint(sportType, startingLineup?.slots);
                setSlots(merged.slots);
                setFormationLabel(startingLineup?.formationLabel || merged.formationLabel);
              }}
              className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold ${
                isDarkArena
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || uploadingAvatar}
              onClick={handleSave}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#FF6B00] hover:bg-[#EA580C] disabled:opacity-50 text-white text-xs font-bold"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving…' : 'Save & Sync Squad'}</span>
            </button>
          </div>
        </div>
      )}

      {viewMode === 'lineup' || editing ? (
        /* Deep Navy Sports Court Board with crisp Orange Boundary Lines */
        <div className="relative rounded-2xl bg-gradient-to-b from-[#081529] via-[#0B1C36] to-[#071224] border border-[#1E3354] p-3 sm:p-5 overflow-hidden shadow-inner">
          {/* Subtle Orange Court Geometry Lines */}
          <div className="pointer-events-none absolute inset-2.5 sm:inset-3 rounded-xl border border-[#FF6B00]/45" />
          <div className="pointer-events-none absolute inset-y-3 left-1/2 -translate-x-1/2 border-l border-white/10" />
          <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 border-t border-white/10" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-[#FF6B00]/25" />
          <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-28 rounded-full bg-[#FF6B00]/12 blur-2xl" />

          <div className="relative space-y-2.5 sm:space-y-3.5">
            {rowsGrouped.map((rowSlots, rowIdx) => (
              <div
                key={rowIdx}
                className="flex flex-wrap items-stretch justify-center gap-2 sm:gap-2.5"
              >
                {rowSlots.map((slot, slotIdx) => {
                  const isSelected = activeSlotKey === slot.slotKey;
                  const filled = Boolean(slot.playerName?.trim());
                  const accentGreen = (rowIdx + slotIdx) % 2 === 1;
                  return (
                    <button
                      key={slot.slotKey}
                      type="button"
                      disabled={!editing}
                      onClick={() => openSlotEditor(slot)}
                      className={`min-h-[96px] min-w-[74px] sm:min-w-[116px] max-w-[152px] flex-1 px-2 py-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 backdrop-blur-xs ${
                        isSelected
                          ? 'border-[#FF8A33] bg-[#0F2442] ring-2 ring-[#FF6B00]/65'
                          : filled
                            ? 'border-white/15 bg-[#0D1E37]/88 hover:bg-[#132949]'
                            : editing
                              ? 'border-dashed border-white/30 bg-white/6 hover:bg-white/12'
                              : 'border-white/12 bg-[#0A182D]/70'
                      } ${editing ? 'cursor-pointer active:scale-95' : 'cursor-default'}`}
                    >
                      <span
                        className={`px-2 py-0.5 rounded-md text-[8.5px] sm:text-[9px] font-extrabold uppercase tracking-wider leading-tight truncate max-w-full ${
                          accentGreen
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/25'
                            : 'bg-white/10 text-slate-200 border border-white/12'
                        }`}
                      >
                        {slot.positionLabel}
                      </span>

                      {filled ? (
                        <>
                          <div className="relative">
                            <div
                              className={`w-10 h-10 rounded-full overflow-hidden ring-2 ${
                                slot.isCaptain ? 'ring-[#FF6B00]' : 'ring-white/25'
                              } bg-[#1E293B]`}
                            >
                              <AppImage
                                src={slot.avatarUrl}
                                name={slot.playerName}
                                alt={slot.playerName}
                                variant="avatar"
                                maxWidth={96}
                                showSkeleton={false}
                                className="w-full h-full object-cover rounded-full text-sm font-black"
                                fallbackClassName={
                                  accentGreen && !slot.isCaptain
                                    ? 'bg-[#0F172A] text-white'
                                    : 'bg-[#FF6B00] text-white'
                                }
                              />
                            </div>
                            {slot.jerseyNumber !== null && slot.jerseyNumber !== undefined && (
                              <span className="absolute -bottom-1 -right-2 px-1 py-0.2 rounded-full bg-[#060E1E] border border-white/30 text-[8.5px] font-mono font-bold text-orange-300 tabular-nums leading-tight">
                                #{slot.jerseyNumber}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-center gap-1 max-w-full mt-0.5">
                            {slot.isCaptain && (
                              <Crown className="w-3 h-3 text-[#FF9B3D] fill-[#FF9B3D] shrink-0" />
                            )}
                            {slot.isKeeper && !slot.isCaptain && (
                              <Shield className="w-3 h-3 text-sky-300 shrink-0" />
                            )}
                            <span className="text-[11px] font-bold text-white truncate max-w-[100px]">
                              {slot.playerName}
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="mt-1 text-[10.5px] font-medium text-white/55">
                          {editing ? '+ Add' : 'Open'}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Formation Overview Mode */
        <div
          className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${
            isDarkArena ? 'bg-[#0A1324] border-white/10' : 'bg-[#F8FAFC] border-slate-200/80'
          }`}
        >
          {rowsGrouped.map((rowSlots, idx) => {
            const rowFilled = rowSlots.filter((s) => Boolean(s.playerName?.trim())).length;
            return (
              <div key={idx} className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <span>Line {idx + 1}</span>
                  <span className="tabular-nums text-[#FF6B00]">
                    {rowFilled}/{rowSlots.length} Assigned
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rowSlots.map((slot) => {
                    const filled = Boolean(slot.playerName?.trim());
                    return (
                      <div
                        key={slot.slotKey}
                        className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                          isDarkArena
                            ? 'bg-[#111B30] border-white/10'
                            : 'bg-white border-slate-200/90'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-[#0B172F]">
                            {filled ? (
                              <AppImage
                                src={slot.avatarUrl}
                                name={slot.playerName}
                                alt={slot.playerName}
                                variant="avatar"
                                maxWidth={72}
                                showSkeleton={false}
                                className="w-full h-full object-cover rounded-full text-xs font-bold"
                                fallbackClassName="bg-[#FF6B00] text-white"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-400">
                                --
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-bold truncate flex items-center gap-1 ${
                                isDarkArena ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {slot.isCaptain && (
                                <Crown className="w-3 h-3 text-[#FF9B3D] fill-[#FF9B3D] shrink-0" />
                              )}
                              <span className="truncate">{filled ? slot.playerName : 'Unassigned'}</span>
                            </p>
                            <p className="text-[10.5px] text-slate-500 truncate">{slot.positionLabel}</p>
                          </div>
                        </div>
                        {slot.jerseyNumber != null && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-orange-300 text-[10px] font-mono font-bold tabular-nums shrink-0">
                            #{slot.jerseyNumber}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Summary Strip: Formation | Captain | Edit */}
      <div
        className={`pt-2 border-t flex flex-wrap items-center justify-between gap-3 ${
          isDarkArena ? 'border-white/10' : 'border-slate-100'
        }`}
      >
        <div className="flex flex-wrap items-center gap-4 min-w-0">
          <div className="flex items-center gap-2">
            <Network className={`w-4 h-4 shrink-0 ${isDarkArena ? 'text-slate-400' : 'text-slate-600'}`} />
            <div>
              <p className="text-[10px] font-medium text-slate-500 leading-none">Formation</p>
              <p
                className={`text-xs font-extrabold tabular-nums mt-0.5 ${
                  isDarkArena ? 'text-white' : 'text-[#0B172F]'
                }`}
              >
                {rowFormationCode}
              </p>
            </div>
          </div>

          <div className={`w-px h-7 ${isDarkArena ? 'bg-white/10' : 'bg-slate-200'}`} />

          <div className="flex items-center gap-2 min-w-0">
            <Shield className={`w-4 h-4 shrink-0 ${isDarkArena ? 'text-slate-400' : 'text-slate-600'}`} />
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-slate-500 leading-none">Captain</p>
              <p
                className={`text-xs font-extrabold mt-0.5 flex items-center gap-1 truncate ${
                  isDarkArena ? 'text-white' : 'text-[#0B172F]'
                }`}
              >
                <Crown className="w-3 h-3 text-[#FF9B3D] fill-[#FF9B3D] shrink-0" />
                <span className="truncate">{captainSlot?.playerName || 'Not set'}</span>
              </p>
            </div>
          </div>
        </div>

        {canEdit && !editing && (
          <button
            type="button"
            onClick={() => {
              setViewMode('lineup');
              setEditing(true);
            }}
            className={`min-h-[34px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border text-xs font-bold transition active:scale-95 cursor-pointer ${
              isDarkArena
                ? 'border-white/15 bg-white/6 hover:bg-white/12 text-white'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-[#0B172F] shadow-2xs'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
        )}
      </div>

      {/* Slot Assignment / Edit Panel */}
      {editing && activeSlot && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold text-slate-900">
                {activeSlot.playerName ? `Edit ${activeSlot.positionLabel}` : `Assign ${activeSlot.positionLabel}`}
              </p>
              <p className="text-[11px] text-slate-600">
                Select from squad or add/edit name, jersey no. &amp; photo below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveSlotKey(null);
                clearDraft();
              }}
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
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border transition ${
                  activeSlot.isCaptain
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {activeSlot.isCaptain ? 'Captain (C)' : 'Mark Captain'}
              </button>
              <button
                type="button"
                onClick={() => toggleSlotBadge(activeSlot.slotKey, 'isKeeper')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold border transition ${
                  activeSlot.isKeeper
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {activeSlot.isKeeper ? 'WK / GK Selected' : 'Mark WK / GK'}
              </button>
              <button
                type="button"
                onClick={() => assignPlayerToSlot(activeSlot.slotKey, null)}
                className="min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg text-xs font-bold border border-red-200 bg-white text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Slot</span>
              </button>
            </div>
          )}

          {/* Quick Pick from Existing Squad */}
          {rosterOptions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Pick from Squad
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                {rosterOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => assignPlayerToSlot(activeSlot.slotKey, opt)}
                    className="min-h-[44px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-[#EA580C] text-left flex items-center gap-2.5 transition"
                  >
                    <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 bg-slate-900">
                      <AppImage
                        src={opt.avatarUrl}
                        name={opt.name}
                        alt={opt.name}
                        variant="avatar"
                        maxWidth={64}
                        showSkeleton={false}
                        className="w-full h-full object-cover rounded-full text-[10px] font-bold"
                        fallbackClassName="bg-[#111827] text-white"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{opt.name}</p>
                      <p className="text-[10px] text-slate-500 truncate tabular-nums">
                        {opt.jerseyNumber != null ? `#${opt.jerseyNumber}` : opt.roleLabel || 'Player'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Manual Add / Edit Player Details (Name, Jersey No., Position, Photo) */}
          <div className="pt-2 border-t border-orange-200/70 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Manual Add / Edit Details
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Photo Uploader */}
              <div className="flex items-center gap-3 sm:flex-col sm:items-center shrink-0">
                <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-slate-300 bg-white shadow-xs">
                  {customAvatarUrl ? (
                    <img
                      src={resolveApiMediaUrl(customAvatarUrl) || customAvatarUrl}
                      alt="Player preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-900 text-white flex items-center justify-center font-display text-xl font-extrabold">
                      {(customPlayerName.trim().charAt(0) || '?').toUpperCase()}
                    </div>
                  )}
                  {uploadingAvatar && (
                    <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                      <Loader2 className="w-4 h-4 text-white animate-spin" />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700"
                  >
                    <Camera className="w-3 h-3 text-[#EA580C]" />
                    <span>{customAvatarUrl ? 'Change' : 'Photo'}</span>
                  </button>
                  {customAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setCustomAvatarUrl('')}
                      className="min-h-[30px] px-2 rounded-lg text-[11px] font-bold text-red-600 hover:bg-red-50"
                      aria-label="Remove photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Fields */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Player Name *
                  </label>
                  <input
                    type="text"
                    value={customPlayerName}
                    onChange={(e) => setCustomPlayerName(e.target.value)}
                    placeholder="Enter player name"
                    maxLength={80}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jersey No. (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={customJersey}
                    onChange={(e) => setCustomJersey(e.target.value)}
                    placeholder="e.g. 18"
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Position Label (Optional)
                  </label>
                  <input
                    type="text"
                    value={customPositionLabel}
                    onChange={(e) => setCustomPositionLabel(e.target.value)}
                    placeholder="e.g. Opener / Raider"
                    maxLength={50}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!customPlayerName.trim() || uploadingAvatar}
                onClick={applyCustomDraftToSlot}
                className="min-h-[40px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold transition"
              >
                {activeSlot.playerName ? 'Update Slot' : 'Assign Player'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
