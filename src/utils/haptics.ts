/**
 * Lightweight progressive-enhancement haptic feedback via Web Vibration API.
 * Safe no-op on desktop browsers and iOS Safari where navigator.vibrate is absent.
 */

export type ScorerHapticKind = 'tap' | 'boundary' | 'wicket' | 'undo';

function triggerVibration(pattern: number | number[]) {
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
