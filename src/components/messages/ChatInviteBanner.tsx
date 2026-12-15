import { Loader2, Megaphone, X } from 'lucide-react';

export interface ChatInviteBannerItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  busy?: boolean;
  onAction: () => void;
}

interface ChatInviteBannerProps {
  isDarkArena: boolean;
  banner: ChatInviteBannerItem | null;
  onDismiss: (id: string) => void;
}

export function ChatInviteBanner({ isDarkArena, banner, onDismiss }: ChatInviteBannerProps) {
  if (!banner) return null;

  return (
    <div className="px-4 py-1.5">
      <div
        className={`rounded-2xl px-3 py-2.5 flex items-center gap-3 border transition-colors ${
          isDarkArena
            ? 'bg-[#141821] border-white/[0.08]'
            : 'bg-orange-50/75 border-orange-200/80'
        }`}
      >
        <div className="w-10 h-10 rounded-xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center shrink-0">
          <Megaphone className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0">
          <p
            className={`text-[13px] font-bold leading-tight truncate ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            {banner.title}
          </p>
          <p
            className={`text-[11px] leading-snug truncate mt-0.5 ${
              isDarkArena ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            {banner.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={banner.busy}
            onClick={banner.onAction}
            className="min-h-[32px] px-4 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            {banner.busy && <Loader2 className="w-3 h-3 animate-spin" />}
            <span>{banner.ctaLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => onDismiss(banner.id)}
            aria-label="Dismiss notification"
            className={`min-w-[30px] min-h-[30px] rounded-full flex items-center justify-center transition cursor-pointer ${
              isDarkArena
                ? 'text-slate-400 hover:text-white hover:bg-white/10'
                : 'text-slate-500 hover:text-slate-800 hover:bg-orange-100/70'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
