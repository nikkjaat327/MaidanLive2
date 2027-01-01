import { useEffect, useState } from 'react';
import { Wifi, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';

interface NetworkInformationLike {
  effectiveType?: string;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function isSlowConnection(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  return (
    conn.saveData === true ||
    conn.effectiveType === 'slow-2g' ||
    conn.effectiveType === '2g' ||
    conn.effectiveType === '3g'
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();
  const { lowDataMode, setLowDataMode } = useLowDataMode();
  const [slowNet, setSlowNet] = useState<boolean>(() => isSlowConnection());
  const [dismissedSlowPrompt, setDismissedSlowPrompt] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    if (!conn) return;
    const sync = () => setSlowNet(isSlowConnection());
    conn.addEventListener?.('change', sync);
    return () => {
      conn.removeEventListener?.('change', sync);
    };
  }, []);

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="safe-px flex items-center justify-center gap-2 bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
      >
        <WifiOff className="h-3.5 w-3.5 shrink-0" />
        <span>{t('pwa.offline')} — saved cards and recent views remain accessible</span>
      </div>
    );
  }

  if (slowNet && !lowDataMode && !dismissedSlowPrompt) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="safe-px flex items-center justify-center gap-2.5 bg-slate-900 px-3 py-1.5 text-xs text-white"
      >
        <Wifi className="h-3.5 w-3.5 shrink-0 text-amber-400" />
        <span className="truncate">Slow connection detected.</span>
        <button
          type="button"
          onClick={() => setLowDataMode(true)}
          className="rounded-md bg-[#EA580C] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0 transition-colors"
        >
          Turn on Data Saver
        </button>
        <button
          type="button"
          onClick={() => setDismissedSlowPrompt(true)}
          aria-label="Dismiss slow connection notice"
          className="p-0.5 text-slate-400 hover:text-white shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return null;
}
