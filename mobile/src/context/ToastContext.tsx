import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';

export type ToastKind = 'ok' | 'err' | 'info';

export const MAX_TOAST_DURATION_MS = 4000;

interface ToastState {
  id: number;
  kind: ToastKind;
  text: string;
}

interface ToastContextValue {
  showToast: (text: string, kind?: ToastKind, durationMs?: number) => void;
  hideToast: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const seqRef = useRef(0);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const hideToast = useCallback(() => {
    clearTimer();
    Animated.timing(anim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setToast(null);
    });
  }, [anim]);

  const showToast = useCallback(
    (text: string, kind: ToastKind = 'info', durationMs = 3500) => {
      const clean = String(text || '').trim();
      if (!clean) return;
      clearTimer();
      seqRef.current += 1;
      const safeDuration = Math.min(Math.max(durationMs, 1000), MAX_TOAST_DURATION_MS);
      setToast({ id: seqRef.current, kind, text: clean });
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }).start();
      timerRef.current = setTimeout(() => {
        hideToast();
      }, safeDuration);
    },
    [anim, hideToast]
  );

  useEffect(() => () => clearTimer(), []);

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, hideToast }),
    [showToast, hideToast]
  );

  const bg =
    toast?.kind === 'ok'
      ? '#065F46'
      : toast?.kind === 'err'
        ? '#991B1B'
        : '#0F172A';
  const border =
    toast?.kind === 'ok'
      ? '#10B981'
      : toast?.kind === 'err'
        ? '#EF4444'
        : '#334155';

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.host,
            {
              top: Math.max(insets.top + 8, 16),
              opacity: anim,
              transform: [
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-18, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Pressable
            onPress={hideToast}
            style={[styles.card, { backgroundColor: bg, borderColor: border }]}
            accessibilityRole="alert"
          >
            <View style={styles.iconSlot}>
              {toast.kind === 'ok' ? (
                <CheckCircle2 size={17} color="#6EE7B7" />
              ) : toast.kind === 'err' ? (
                <AlertCircle size={17} color="#FCA5A5" />
              ) : (
                <Info size={17} color="#93C5FD" />
              )}
            </View>
            <Text style={styles.text} numberOfLines={2}>
              {toast.text}
            </Text>
            <X size={15} color="rgba(255,255,255,0.75)" />
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 9999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 12,
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});
