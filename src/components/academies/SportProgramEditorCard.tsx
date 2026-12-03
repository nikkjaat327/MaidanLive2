import { useMemo, useState } from 'react';
import { Calendar, Clock, IndianRupee, Plus, Trash2, X } from 'lucide-react';
import type { AcademySportProgram } from '../../types/index.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';

interface SportProgramEditorCardProps {
  program: AcademySportProgram;
  index: number;
  totalSports: number;
  onChange: (updated: AcademySportProgram) => void;
  onRemove: () => void;
}

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const DAY_PRESETS: Array<{ label: string; days: string[]; serialized: string }> = [
  { label: 'Mon – Sat', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], serialized: 'Mon – Sat' },
  { label: 'All Days', days: [...WEEK_DAYS], serialized: 'All Days' },
  { label: 'Weekdays', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], serialized: 'Weekdays (Mon – Fri)' },
  { label: 'Weekends', days: ['Sat', 'Sun'], serialized: 'Weekends (Sat – Sun)' },
];

const AGE_GROUP_PRESETS = ['U-10', 'U-12', 'U-14', 'U-16', 'U-19', 'U-23', 'Senior', 'Open'] as const;

const POPULAR_TIME_SLOTS = [
  '5:30 AM – 7:30 AM',
  '6:00 AM – 8:30 AM',
  '7:00 AM – 9:00 AM',
  '2:00 PM – 4:00 PM',
  '4:00 PM – 6:30 PM',
  '6:30 PM – 8:30 PM',
] as const;

function buildTimeOptions(): string[] {
  const options: string[] = [];
  for (let hour24 = 5; hour24 <= 22; hour24++) {
    for (const min of [0, 30]) {
      if (hour24 === 22 && min === 30) continue;
      const period = hour24 >= 12 ? 'PM' : 'AM';
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      const minStr = min === 0 ? '00' : '30';
      options.push(`${hour12}:${minStr} ${period}`);
    }
  }
  return options;
}

const TIME_OPTIONS = buildTimeOptions();

function parseSelectedDays(trainingDays?: string): string[] {
  const raw = String(trainingDays || '').trim();
  if (!raw) return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const lower = raw.toLowerCase();
  if (lower.includes('all day') || lower === 'daily' || lower.includes('mon – sun') || lower.includes('mon - sun')) {
    return [...WEEK_DAYS];
  }
  if (lower.includes('mon – sat') || lower.includes('mon - sat') || lower.includes('mon to sat')) {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  }
  if (lower.includes('weekday') || lower.includes('mon – fri') || lower.includes('mon - fri')) {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  }
  if (lower.includes('weekend')) {
    return ['Sat', 'Sun'];
  }
  const matched = WEEK_DAYS.filter((d) => new RegExp(`\\b${d}\\b`, 'i').test(raw));
  return matched.length > 0 ? matched : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}

function serializeDays(days: string[]): string {
  const ordered = WEEK_DAYS.filter((d) => days.includes(d));
  if (ordered.length === 0) return '';
  if (ordered.length === 7) return 'All Days';
  if (ordered.length === 6 && ordered.join(',') === 'Mon,Tue,Wed,Thu,Fri,Sat') return 'Mon – Sat';
  if (ordered.length === 5 && ordered.join(',') === 'Mon,Tue,Wed,Thu,Fri') return 'Weekdays (Mon – Fri)';
  if (ordered.length === 2 && ordered.join(',') === 'Sat,Sun') return 'Weekends (Sat – Sun)';
  return ordered.join(', ');
}

function parseTimeSlots(trainingTimings?: string): string[] {
  const raw = String(trainingTimings || '').trim();
  if (!raw) return [];
  return raw
    .split(/\s*(?:&|,|\n)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function normalizeGenderBatchList(
  batches?: Array<'Boys' | 'Girls' | 'All' | 'Mixed' | string>
): Array<'Boys' | 'Girls'> {
  const out: Array<'Boys' | 'Girls'> = [];
  for (const b of Array.isArray(batches) ? batches : []) {
    const clean = String(b || '').trim().toLowerCase();
    if (clean === 'mixed' || clean === 'all') {
      out.push('Boys', 'Girls');
    } else if (clean === 'boys') {
      out.push('Boys');
    } else if (clean === 'girls') {
      out.push('Girls');
    }
  }
  return Array.from(new Set(out));
}

export function SportProgramEditorCard({
  program,
  index,
  totalSports,
  onChange,
  onRemove,
}: SportProgramEditorCardProps) {
  const [startTime, setStartTime] = useState('6:00 AM');
  const [endTime, setEndTime] = useState('8:30 AM');
  const [customAgeInput, setCustomAgeInput] = useState('');

  const selectedDays = useMemo(() => parseSelectedDays(program.trainingDays), [program.trainingDays]);
  const activeSlots = useMemo(() => parseTimeSlots(program.trainingTimings), [program.trainingTimings]);
  const normalizedBatches = useMemo(
    () => normalizeGenderBatchList(program.genderBatches),
    [program.genderBatches]
  );

  const feeMode = program.feeMode || 'inherit';

  const toggleDay = (day: string) => {
    const exists = selectedDays.includes(day);
    const nextDays = exists ? selectedDays.filter((d) => d !== day) : [...selectedDays, day];
    onChange({
      ...program,
      trainingDays: serializeDays(nextDays),
    });
  };

  const toggleTimeSlot = (slot: string) => {
    const exists = activeSlots.includes(slot);
    const next = exists ? activeSlots.filter((s) => s !== slot) : [...activeSlots, slot];
    onChange({
      ...program,
      trainingTimings: next.join(' & '),
    });
  };

  const handleAddCustomSlot = () => {
    const slot = `${startTime} – ${endTime}`;
    if (!activeSlots.includes(slot)) {
      onChange({
        ...program,
        trainingTimings: [...activeSlots, slot].join(' & '),
      });
    }
  };

  const toggleAgeGroup = (ag: string) => {
    const current = Array.isArray(program.ageGroups) ? program.ageGroups : [];
    const next = current.includes(ag) ? current.filter((x) => x !== ag) : [...current, ag];
    onChange({ ...program, ageGroups: next });
  };

  const handleAddCustomAge = () => {
    const val = customAgeInput.trim();
    if (!val) return;
    const current = Array.isArray(program.ageGroups) ? program.ageGroups : [];
    if (!current.includes(val)) {
      onChange({ ...program, ageGroups: [...current, val] });
    }
    setCustomAgeInput('');
  };

  const toggleGenderBatch = (gb: 'Boys' | 'Girls') => {
    const checked = normalizedBatches.includes(gb);
    const next = checked
      ? normalizedBatches.filter((x) => x !== gb)
      : [...normalizedBatches, gb];
    onChange({ ...program, genderBatches: next });
  };

  const toggleSkillLevel = (lv: 'Beginner' | 'Intermediate' | 'Advanced') => {
    const current = Array.isArray(program.skillLevels) ? program.skillLevels : [];
    const checked = current.includes(lv);
    const next = checked ? current.filter((x) => x !== lv) : [...current, lv];
    onChange({ ...program, skillLevels: next });
  };

  const extraCustomAges = (program.ageGroups || []).filter(
    (ag) => !(AGE_GROUP_PRESETS as readonly string[]).includes(ag)
  );

  return (
    <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold tabular-nums">
            #{index + 1}
          </span>
          <span className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
            {program.sportName || 'Select Sport'}
          </span>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Remove</span>
        </button>
      </div>

      {/* Sport & Batches & Skill Levels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Sport *</label>
          <select
            value={program.sportName}
            onChange={(e) => onChange({ ...program, sportName: e.target.value })}
            className="w-full min-h-[44px] px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-xl"
          >
            {SPORT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
            {!SPORT_OPTIONS.includes('Athletics' as any) && <option value="Athletics">Athletics</option>}
            {!SPORT_OPTIONS.includes('Wrestling' as any) && <option value="Wrestling">Wrestling</option>}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Batches (Tap to Select)</label>
          <div className="grid grid-cols-2 gap-2">
            {(['Boys', 'Girls'] as const).map((gb) => {
              const active = normalizedBatches.includes(gb);
              return (
                <button
                  key={gb}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleGenderBatch(gb)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                    active
                      ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {gb}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Skill Levels */}
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">Skill Levels</label>
        <div className="grid grid-cols-3 gap-2">
          {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lv) => {
            const active = (program.skillLevels || []).includes(lv);
            return (
              <button
                key={lv}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSkillLevel(lv)}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                  active
                    ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {lv}
              </button>
            );
          })}
        </div>
      </div>

      {/* Age Groups (Tap Buttons + Quick Custom Add) */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700">Age Groups (Tap to Toggle)</label>
        <div className="flex flex-wrap gap-2">
          {AGE_GROUP_PRESETS.map((ag) => {
            const active = (program.ageGroups || []).includes(ag);
            return (
              <button
                key={ag}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAgeGroup(ag)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {ag}
              </button>
            );
          })}
          {extraCustomAges.map((ag) => (
            <button
              key={ag}
              type="button"
              onClick={() => toggleAgeGroup(ag)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white border border-emerald-600"
            >
              <span>{ag}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 max-w-xs">
          <input
            type="text"
            value={customAgeInput}
            onChange={(e) => setCustomAgeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomAge();
              }
            }}
            placeholder="Optional custom (e.g., 25+)"
            className="flex-1 min-h-[44px] px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
          />
          <button
            type="button"
            onClick={handleAddCustomAge}
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
          >
            Add
          </button>
        </div>
      </div>

      {/* Training Days — Zero Typing Selectable Buttons */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Calendar className="w-4 h-4 text-[#EA580C]" />
            <span>Training Days (Tap Days — No Typing Needed)</span>
          </div>
          {program.trainingDays && (
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
              {program.trainingDays}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DAY_PRESETS.map((preset) => {
            const isPresetMatch =
              selectedDays.length === preset.days.length &&
              preset.days.every((d) => selectedDays.includes(d));
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={isPresetMatch}
                onClick={() => onChange({ ...program, trainingDays: preset.serialized })}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  isPresetMatch
                    ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {WEEK_DAYS.map((day) => {
            const active = selectedDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDay(day)}
                className={`min-h-[44px] rounded-xl text-xs font-bold border transition-all ${
                  active
                    ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      {/* Training Timings — Zero Typing Slot Chips + Dropdown Picker */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Clock className="w-4 h-4 text-[#EA580C]" />
            <span>Training Timings (Select Batches — No Typing Needed)</span>
          </div>
          {activeSlots.length > 0 && (
            <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
              {activeSlots.length} {activeSlots.length === 1 ? 'batch' : 'batches'} selected
            </span>
          )}
        </div>

        {/* 1-Tap Popular Time Slots */}
        <div className="flex flex-wrap gap-2">
          {POPULAR_TIME_SLOTS.map((slot) => {
            const active = activeSlots.includes(slot);
            return (
              <button
                key={slot}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTimeSlot(slot)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {slot}
              </button>
            );
          })}
        </div>

        {/* Custom Time Range Picker (Start & End Dropdowns) */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <p className="text-[11px] font-semibold text-slate-500">
            Need another timing? Pick Start &amp; End time:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
            <select
              aria-label="Start time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-xl"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={`start-${t}`} value={t}>
                  From: {t}
                </option>
              ))}
            </select>

            <select
              aria-label="End time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-xl"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={`end-${t}`} value={t}>
                  To: {t}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleAddCustomSlot}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Slot</span>
            </button>
          </div>
        </div>

        {/* Active Selected Slots Summary */}
        {activeSlots.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {activeSlots.map((slot) => (
              <span
                key={slot}
                className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-xl bg-orange-50 border border-orange-200 text-orange-950 text-xs font-bold"
              >
                <span>{slot}</span>
                <button
                  type="button"
                  onClick={() => toggleTimeSlot(slot)}
                  aria-label={`Remove slot ${slot}`}
                  className="w-7 h-7 rounded-lg hover:bg-orange-200/70 inline-flex items-center justify-center text-orange-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Per-Game Fee Details */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <IndianRupee className="w-4 h-4 text-emerald-600" />
            <span>Fee Details for {program.sportName || 'This Game'}</span>
          </div>
          {totalSports > 1 && (
            <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
              Multiple sports active — set game-specific fee here
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'inherit' as const, label: 'Use Academy Fee' },
            { id: 'exact' as const, label: 'Exact Fee' },
            { id: 'starting' as const, label: 'Starting From' },
            { id: 'contact' as const, label: 'Contact for Fee' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={feeMode === opt.id}
              onClick={() => onChange({ ...program, feeMode: opt.id })}
              className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                feeMode === opt.id
                  ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {(feeMode === 'exact' || feeMode === 'starting') && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Admission (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={program.admissionFee ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...program,
                      admissionFee: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="e.g., 1000"
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Monthly (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={program.monthlyFee ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...program,
                      monthlyFee: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="e.g., 2500"
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Quarterly (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={program.quarterlyFee ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...program,
                      quarterlyFee: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="e.g., 6500"
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Annual (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={program.annualFee ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...program,
                      annualFee: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="e.g., 24000"
                  className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>
            <input
              type="text"
              value={program.feeNotes || ''}
              onChange={(e) => onChange({ ...program, feeNotes: e.target.value })}
              placeholder={`Optional ${program.sportName || 'game'} fee note (e.g., includes kit & turf access)`}
              className="w-full min-h-[44px] px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
          </div>
        )}
      </div>
    </div>
  );
}
