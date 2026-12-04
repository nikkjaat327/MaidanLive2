import { useEffect, useMemo, useState } from 'react';
import { MatchSquadPlayer } from '../../types/index.ts';
import { formatSquadPlayerOptionLabel } from '../../utils/matchSquadPlayers.ts';

interface SquadPlayerSelectProps {
  value: string;
  onChange: (name: string, player?: MatchSquadPlayer) => void;
  players: MatchSquadPlayer[];
  placeholder?: string;
  customPlaceholder?: string;
  themeVariant?: 'light' | 'dark';
  compact?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  dismissedNames?: string[];
  allowCustom?: boolean;
  className?: string;
}

const CUSTOM_SENTINEL = '__MAIDAN_CUSTOM_PLAYER__';

export function SquadPlayerSelect({
  value,
  onChange,
  players,
  placeholder = 'Select player (optional)',
  customPlaceholder = 'Type player name (optional)',
  themeVariant = 'light',
  compact = false,
  disabled = false,
  ariaLabel,
  dismissedNames = [],
  allowCustom = true,
  className = '',
}: SquadPlayerSelectProps) {
  const normalizedValue = value.trim();
  const matchingPlayer = useMemo(
    () =>
      players.find(
        (p) => p.name.trim().toLowerCase() === normalizedValue.toLowerCase()
      ),
    [players, normalizedValue]
  );

  const dismissedSet = useMemo(
    () => new Set(dismissedNames.map((n) => n.trim().toLowerCase()).filter(Boolean)),
    [dismissedNames]
  );

  const [customMode, setCustomMode] = useState<boolean>(
    Boolean(normalizedValue && !matchingPlayer)
  );

  useEffect(() => {
    if (!normalizedValue) {
      return;
    }
    if (matchingPlayer) {
      setCustomMode(false);
    } else {
      setCustomMode(true);
    }
  }, [normalizedValue, matchingPlayer]);

  const isDark = themeVariant === 'dark';
  const baseHeight = compact ? 'min-h-[34px] text-xs px-2 py-1' : 'min-h-[40px] text-sm px-2.5 py-1.5';
  const controlClasses = isDark
    ? 'bg-slate-950 border-slate-700 text-slate-100 focus:border-orange-500'
    : 'bg-white border-slate-300 text-slate-900 focus:border-slate-500';

  if (customMode && allowCustom) {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value, undefined)}
          placeholder={customPlaceholder}
          aria-label={ariaLabel || placeholder}
          className={`flex-1 min-w-0 rounded-lg border outline-none disabled:opacity-50 ${baseHeight} ${controlClasses}`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setCustomMode(false);
            if (!matchingPlayer && value) {
              onChange('', undefined);
            }
          }}
          title="Switch back to squad dropdown"
          className={`shrink-0 rounded-lg border px-2 font-semibold ${
            compact ? 'min-h-[34px] text-[11px]' : 'min-h-[40px] text-xs'
          } ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
          }`}
        >
          List
        </button>
      </div>
    );
  }

  const selectValue = matchingPlayer ? matchingPlayer.name : '';

  return (
    <select
      value={selectValue}
      disabled={disabled}
      aria-label={ariaLabel || placeholder}
      onChange={(e) => {
        const picked = e.target.value;
        if (picked === CUSTOM_SENTINEL) {
          setCustomMode(true);
          return;
        }
        if (!picked) {
          onChange('', undefined);
          return;
        }
        const found = players.find((p) => p.name === picked);
        onChange(found ? found.name : picked, found);
      }}
      className={`w-full rounded-lg border outline-none disabled:opacity-50 ${baseHeight} ${controlClasses} ${className}`}
    >
      <option value="">
        {players.length > 0 ? `— ${placeholder} —` : `— ${placeholder} (No squad added) —`}
      </option>
      {players.map((p) => {
        const isOut = dismissedSet.has(p.name.trim().toLowerCase());
        return (
          <option key={p.id || p.name} value={p.name}>
            {formatSquadPlayerOptionLabel(p)}
            {isOut ? ' (OUT)' : ''}
          </option>
        );
      })}
      {allowCustom && (
        <option value={CUSTOM_SENTINEL}>+ Type custom player name...</option>
      )}
    </select>
  );
}
