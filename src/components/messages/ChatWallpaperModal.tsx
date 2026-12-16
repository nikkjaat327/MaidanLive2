import React from 'react';
import { Check, Palette, X } from 'lucide-react';

export type ChatWallpaperId = 'court' | 'solid' | 'sand' | 'midnight';

export const CHAT_WALLPAPERS: Array<{
  id: ChatWallpaperId;
  label: string;
  subtitle: string;
  swatchClass: string;
}> = [
  {
    id: 'court',
    label: 'Sports Court',
    subtitle: 'Subtle tiled court markings',
    swatchClass: 'bg-gradient-to-br from-slate-100 to-orange-50 border-slate-300',
  },
  {
    id: 'solid',
    label: 'Clean Neutral',
    subtitle: 'Minimal solid backdrop',
    swatchClass: 'bg-slate-100 border-slate-300',
  },
  {
    id: 'sand',
    label: 'Warm Clay',
    subtitle: 'Soft matchday sand tone',
    swatchClass: 'bg-[#f4eee4] border-amber-200',
  },
  {
    id: 'midnight',
    label: 'Floodlight Dark',
    subtitle: 'Deep stadium night canvas',
    swatchClass: 'bg-[#090F1A] border-slate-700',
  },
];

export function getChatWallpaperKey(userId?: string | null): string {
  return `maidanlive_chat_wallpaper_${userId || 'guest'}`;
}

export function readChatWallpaperPreference(userId?: string | null): ChatWallpaperId {
  if (typeof window === 'undefined') return 'court';
  try {
    const val = window.localStorage.getItem(getChatWallpaperKey(userId));
    if (val === 'court' || val === 'solid' || val === 'sand' || val === 'midnight') {
      return val;
    }
  } catch {
    // Ignore
  }
  return 'court';
}

export function writeChatWallpaperPreference(
  userId: string | null | undefined,
  wallpaper: ChatWallpaperId
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getChatWallpaperKey(userId), wallpaper);
  } catch {
    // Ignore
  }
}

export function getChatWallpaperStyle(
  wallpaper: ChatWallpaperId,
  isDarkArena: boolean
): React.CSSProperties {
  if (wallpaper === 'midnight') {
    return {
      backgroundColor: '#070B13',
      backgroundImage: `url("data:image/svg+xml,%3Csvg width='96' height='96' viewBox='0 0 96 96' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.04' stroke-width='1.2'%3E%3Crect x='10' y='10' width='76' height='76' rx='6'/%3E%3Cline x1='10' y1='48' x2='86' y2='48'/%3E%3Ccircle cx='48' cy='48' r='13'/%3E%3C/g%3E%3C/svg%3E")`,
      backgroundSize: '96px 96px',
    };
  }
  if (wallpaper === 'sand') {
    return isDarkArena
      ? { backgroundColor: '#13100C' }
      : {
          backgroundColor: '#F5EFE6',
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='88' height='88' viewBox='0 0 88 88' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23EA580C' stroke-opacity='0.055' stroke-width='1'%3E%3Crect x='8' y='8' width='72' height='72' rx='4'/%3E%3Ccircle cx='44' cy='44' r='11'/%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '88px 88px',
        };
  }
  if (wallpaper === 'solid') {
    return {
      backgroundColor: isDarkArena ? '#090D16' : '#F4F6F9',
    };
  }
  // 'court' default WhatsApp-style tiled athletic lines
  const stroke = isDarkArena ? '%23ffffff' : '%230f172a';
  const strokeOp = isDarkArena ? '0.045' : '0.045';
  return {
    backgroundColor: isDarkArena ? '#0A0F1A' : '#EFEAE2',
    backgroundImage: `url("data:image/svg+xml,%3Csvg width='96' height='96' viewBox='0 0 96 96' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='${stroke}' stroke-opacity='${strokeOp}' stroke-width='1.2'%3E%3Crect x='12' y='12' width='72' height='72' rx='5'/%3E%3Cline x1='12' y1='48' x2='84' y2='48'/%3E%3Ccircle cx='48' cy='48' r='12'/%3E%3Cpath d='M36 12v10h24V12M36 84V74h24v10'/%3E%3C/g%3E%3C/svg%3E")`,
    backgroundSize: '96px 96px',
  };
}

interface ChatWallpaperModalProps {
  open: boolean;
  current: ChatWallpaperId;
  isDarkArena: boolean;
  onSelect: (id: ChatWallpaperId) => void;
  onClose: () => void;
}

export function ChatWallpaperModal({
  open,
  current,
  isDarkArena,
  onSelect,
  onClose,
}: ChatWallpaperModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border p-5 shadow-2xl space-y-4 ${
          isDarkArena
            ? 'bg-[#0F1521] border-white/10 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#EA580C]" />
            <h3 className="font-display font-bold text-base">Chat Wallpaper</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wallpaper picker"
            className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center cursor-pointer ${
              isDarkArena ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {CHAT_WALLPAPERS.map((wp) => {
            const selected = current === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  onSelect(wp.id);
                  onClose();
                }}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  selected
                    ? 'border-[#EA580C] ring-2 ring-[#EA580C]/25'
                    : isDarkArena
                      ? 'border-white/10 hover:bg-white/5'
                      : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className={`h-14 rounded-xl border mb-2 relative overflow-hidden ${wp.swatchClass}`}>
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#EA580C] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold">{wp.label}</p>
                <p className={`text-[10px] ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                  {wp.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
