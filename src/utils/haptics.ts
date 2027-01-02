/**
 * Lightweight progressive-enhancement haptic feedback via Web Vibration API.
 * Safe no-op on desktop browsers and iOS Safari where navigator.vibrate is absent.
 */

export type ScorerHapticKind = 'tap' | 'boundary' | 'wicket' | 'undo';

const HAPTICS_KEY = 'maidanlive_haptics_enabled_v1';

export function isHapticsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(HAPTICS_KEY);
    if (raw === null) return true;
    return raw !== '0' && raw !== 'false';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HAPTICS_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function triggerVibration(pattern: number | number[]) {
  if (!isHapticsEnabled()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore browser gesture-policy errors
  }
}

export function hapticLight() {
  triggerVibration(8);
}

export function hapticSuccess() {
  triggerVibration([10, 24, 14]);
}

export function triggerScorerHaptic(kind: ScorerHapticKind = 'tap') {
  switch (kind) {
    case 'boundary':
      triggerVibration([14, 24, 20]);
      break;
    case 'wicket':
      triggerVibration([24, 28, 32]);
      break;
    case 'undo':
      triggerVibration([12, 20, 12]);
      break;
    case 'tap':
    default:
      triggerVibration(10);
      break;
  }
}
