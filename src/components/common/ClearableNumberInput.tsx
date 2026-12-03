import React, { useEffect, useRef, useState } from 'react';

export interface ClearableNumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: number;
  onNumberChange: (next: number) => void;
  fallbackValue?: number;
  min?: number;
  max?: number;
  integer?: boolean;
}

/**
 * Controlled number input that allows the user to clear "0" or any digits
 * while typing without snapping back until blur, while keeping parent state numeric.
 */
export const ClearableNumberInput: React.FC<ClearableNumberInputProps> = ({
  value,
  onNumberChange,
  fallbackValue,
  min,
  max,
  integer = false,
  onFocus,
  onBlur,
  ...rest
}) => {
  const safeFallback =
    fallbackValue !== undefined ? fallbackValue : min !== undefined ? min : 0;

  const [draft, setDraft] = useState<string>(() =>
    Number.isFinite(value) ? String(value) : ''
  );
  const focusedRef = useRef(false);
  const lastEmittedRef = useRef<number>(value);

  useEffect(() => {
    if (!focusedRef.current) {
      setDraft(Number.isFinite(value) ? String(value) : '');
      lastEmittedRef.current = value;
      return;
    }
    if (value !== lastEmittedRef.current && draft !== '') {
      setDraft(Number.isFinite(value) ? String(value) : '');
      lastEmittedRef.current = value;
    }
  }, [value, draft]);

  const clampValue = (num: number) => {
    let next = integer ? Math.round(num) : num;
    if (min !== undefined && next < min) next = min;
    if (max !== undefined && next > max) next = max;
    return next;
  };

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      value={draft}
      onFocus={(e) => {
        focusedRef.current = true;
        onFocus?.(e);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw.trim() === '' || raw === '-' || raw === '.') {
          return;
        }
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) return;
        let next = integer ? Math.round(parsed) : parsed;
        if (max !== undefined && next > max) next = max;
        if (min !== undefined && min >= 0 && next < 0) next = 0;
        lastEmittedRef.current = next;
        onNumberChange(next);
      }}
      onBlur={(e) => {
        focusedRef.current = false;
        const trimmed = draft.trim();
        if (trimmed === '' || !Number.isFinite(Number(trimmed))) {
          const restored = clampValue(safeFallback);
          setDraft(String(restored));
          lastEmittedRef.current = restored;
          if (restored !== value) onNumberChange(restored);
        } else {
          const clamped = clampValue(Number(trimmed));
          setDraft(String(clamped));
          lastEmittedRef.current = clamped;
          if (clamped !== value) onNumberChange(clamped);
        }
        onBlur?.(e);
      }}
    />
  );
};
