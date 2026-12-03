import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, X } from 'lucide-react';
import type { NotificationData } from '../../types/index.ts';
import { resolveNotificationTarget } from '../../utils/notificationNav.ts';

interface LiveNotificationToastProps {
  portal: 'customer' | 'admin';
}

const TOAST_DURATION_MS = (() => {
  const parsed = Number(import.meta.env.VITE_NOTIFICATION_TOAST_MS);
  return Number.isFinite(parsed) && parsed >= 1000 ? parsed : 3000;
})();

export function LiveNotificationToast({ portal }: LiveNotificationToastProps) {
  const [activeNotif, setActiveNotif] = useState<NotificationData | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const handleRealtimeNotif = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ portal?: 'customer' | 'admin'; notification?: NotificationData | null }>
      ).detail;
      if (!detail || detail.portal !== portal || !detail.notification) return;
      if (detail.notification.type === 'DIRECT_MESSAGE') return;
      setActiveNotif(detail.notification);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setActiveNotif(null);
      }, TOAST_DURATION_MS);
    };

    window.addEventListener('maidanlive:notification', handleRealtimeNotif);
    return () => {
      window.removeEventListener('maidanlive:notification', handleRealtimeNotif);
      if (timer) clearTimeout(timer);
    };
  }, [portal]);

  if (!activeNotif) return null;

  const target = resolveNotificationTarget(activeNotif, portal);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 right-4 z-[95] w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl p-3.5 flex items-start gap-3"
    >
      <div className="h-9 w-9 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
        <Bell className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-slate-900 line-clamp-1">{activeNotif.title}</p>
        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{activeNotif.message}</p>
        <div className="mt-2 flex items-center gap-3">
          <Link
            to={target}
            onClick={() => setActiveNotif(null)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:underline"
          >
            <span>Open</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setActiveNotif(null)}
        aria-label="Dismiss notification"
        className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
