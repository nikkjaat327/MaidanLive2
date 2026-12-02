export type ScorerHapticKind = 'tap' | 'boundary' | 'wicket' | 'undo' | 'success';

const VIBRATE_PATTERNS: Record<ScorerHapticKind, number | number[]> = {
  tap: 18,
  boundary: [24, 30, 36],
  wicket: [45, 35, 55],
  undo: [16, 24, 16],
  success: [20, 25, 20],
};

/**
 * Fires subtle tactile feedback on Android Chrome / Capacitor mobile builds
 * without requiring native plugin hard dependencies. Safe no-op on desktop.
 */
export function triggerScorerHaptic(kind: ScorerHapticKind = 'tap'): void {
  if (typeof window === 'undefined') return;
  try {
    const capHaptics = (window as unknown as {
      Capacitor?: {
        Plugins?: {
          Haptics?: {
            impact?: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void> | void;
            notification?: (opts: { type: 'SUCCESS' | 'WARNING' | 'ERROR' }) => Promise<void> | void;
          };
        };
      };
    }).Capacitor?.Plugins?.Haptics;

    if (capHaptics) {
      if (kind === 'wicket' && typeof capHaptics.notification === 'function') {
        void capHaptics.notification({ type: 'WARNING' });
        return;
      }
      if (kind === 'success' && typeof capHaptics.notification === 'function') {
        void capHaptics.notification({ type: 'SUCCESS' });
        return;
      }
      if (typeof capHaptics.impact === 'function') {
        const style =
          kind === 'boundary' || kind === 'wicket'
            ? 'HEAVY'
            : kind === 'undo'
              ? 'MEDIUM'
              : 'LIGHT';
        void capHaptics.impact({ style });
        return;
      }
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBRATE_PATTERNS[kind] ?? 18);
    }
  } catch {
    // Ignore when vibration is blocked by browser policy or device settings
  }
}
