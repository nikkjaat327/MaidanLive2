import { RotateCcw, WifiOff, X } from 'lucide-react';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import type { FailedUploadItem } from '../../utils/uploadRetryQueue.ts';

interface UploadRetryBannerProps {
  items: FailedUploadItem[];
  onRetry: (item: FailedUploadItem) => void;
  onDismiss: (id: string) => void;
}

export function UploadRetryBanner({ items, onRetry, onDismiss }: UploadRetryBannerProps) {
  const { isDarkArena } = useCustomerTheme();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const tr = (en: string, hi: string) => (isHi ? hi : en);

  if (items.length === 0) return null;

  return (
    <div className="space-y-2 mb-3">
      {items.map((item) => (
        <div
          key={item.id}
          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
            isDarkArena
              ? 'bg-rose-950/40 border-rose-500/35 text-rose-100'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <WifiOff className="w-4 h-4 text-rose-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">
                {item.kind === 'story'
                  ? tr(`Story upload failed: ${item.label}`, `स्टोरी अपलोड विफल: ${item.label}`)
                  : tr(`Post upload failed: ${item.label}`, `पोस्ट अपलोड विफल: ${item.label}`)}
              </p>
              <p className={`text-[11px] truncate ${isDarkArena ? 'text-rose-200/80' : 'text-rose-700'}`}>
                {item.errorMessage || tr('Tap retry when back online.', 'इंटरनेट आने पर पुनः प्रयास करें।')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onRetry(item)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA580C] text-white text-[11px] font-bold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{tr('Retry', 'पुनः प्रयास')}</span>
            </button>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label={tr('Dismiss', 'हटाएँ')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                isDarkArena ? 'hover:bg-white/10 text-rose-200' : 'hover:bg-rose-100 text-rose-700'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
