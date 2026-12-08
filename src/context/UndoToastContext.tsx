import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from './LanguageContext.tsx';

export interface UndoToastOptions {
  message: string;
  undoLabel?: string;
  durationMs?: number;
  onUndo: () => Promise<void> | void;
}

interface ActiveUndoToast {
  id: number;
  message: string;
  undoLabel?: string;
  durationMs: number;
  onUndo: () => Promise<void> | void;
}

interface UndoToastContextValue {
  showUndoToast: (options: UndoToastOptions) => void;
  dismissUndoToast: () => void;
}

const UndoToastContext = createContext<UndoToastContextValue>({
  showUndoToast: () => {},
  dismissUndoToast: () => {},
});

export function UndoToastProvider({ children }: { children: React.ReactNode }) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [toast, setToast] = useState<ActiveUndoToast | null>(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const timerRef = useRef<number | null>(null);
  const nextIdRef = useRef(1);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissUndoToast = useCallback(() => {
    clearTimer();
    setToast(null);
    setUndoBusy(false);
  }, [clearTimer]);

  const showUndoToast = useCallback(
    (options: UndoToastOptions) => {
      clearTimer();
      const id = nextIdRef.current++;
      const durationMs = Math.min(4000, Math.max(1500, options.durationMs ?? 3800));
      setUndoBusy(false);
      setToast({
        id,
        message: options.message,
        undoLabel: options.undoLabel,
        durationMs,
        onUndo: options.onUndo,
      });
      timerRef.current = window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
        timerRef.current = null;
      }, durationMs);
    },
    [clearTimer]
  );

  useEffect(() => clearTimer, [clearTimer]);

  async function handleUndoClick() {
    if (!toast || undoBusy) return;
    const target = toast;
    clearTimer();
    setUndoBusy(true);
    try {
      await target.onUndo();
    } finally {
      setToast((curr) => (curr?.id === target.id ? null : curr));
      setUndoBusy(false);
    }
  }

  return (
    <UndoToastContext.Provider value={{ showUndoToast, dismissUndoToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:bottom-6 z-[110] flex justify-center px-3"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              role="status"
              className="pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl bg-slate-950 text-white border border-slate-700/80 shadow-2xl"
            >
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                  {toast.message}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={undoBusy}
                    onClick={handleUndoClick}
                    className="min-h-[34px] px-3 rounded-xl bg-[#EA580C] hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{toast.undoLabel || (isHi ? 'वापस लें' : 'Undo')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={dismissUndoToast}
                    aria-label={isHi ? 'बंद करें' : 'Dismiss'}
                    className="min-h-[34px] min-w-[34px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 inline-flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: toast.durationMs / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left center' }}
                className="h-0.5 w-full bg-[#EA580C]"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </UndoToastContext.Provider>
  );
}

export function useUndoToast() {
  return useContext(UndoToastContext);
}
