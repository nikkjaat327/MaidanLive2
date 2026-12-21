import React, { useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  ImagePlus,
  Loader2,
  Palette,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';

export type ChatWallpaperId = 'court' | 'solid' | 'sand' | 'midnight' | 'custom';

export interface ChatWallpaperConfig {
  id: ChatWallpaperId;
  customImageUrl?: string | null;
  /** 0 to 100 — controls how visible the wallpaper image/pattern is behind messages */
  opacity: number;
}

export const DEFAULT_CHAT_WALLPAPER: ChatWallpaperConfig = {
  id: 'court',
  customImageUrl: null,
  opacity: 100,
};

export const CHAT_WALLPAPERS: Array<{
  id: Exclude<ChatWallpaperId, 'custom'>;
  label: string;
  subtitle: string;
  swatchStyle: React.CSSProperties;
}> = [
  {
    id: 'court',
    label: 'Sports Peach',
    subtitle: 'Soft court silhouette glow',
    swatchStyle: {
      background: 'linear-gradient(155deg, #FDF4EE 0%, #F9ECE2 55%, #FBF5F0 100%)',
    },
  },
  {
    id: 'solid',
    label: 'Clean Neutral',
    subtitle: 'Minimal airy backdrop',
    swatchStyle: {
      backgroundColor: '#F4F6F9',
    },
  },
  {
    id: 'sand',
    label: 'Warm Clay',
    subtitle: 'Subtle matchday grid',
    swatchStyle: {
      backgroundColor: '#F5EFE6',
    },
  },
  {
    id: 'midnight',
    label: 'Floodlight Dark',
    subtitle: 'Deep stadium night canvas',
    swatchStyle: {
      backgroundColor: '#090F1A',
    },
  },
];

// Subtle volleyball / court sports silhouette watermark matching the MaidanLive chat screen
const VOLLEYBALL_WATERMARK_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 420 760' preserveAspectRatio='xMaxYMid slice'%3E%3Cg fill='none' stroke='%23e8d8cc' stroke-width='2' opacity='0.55'%3E%3Ccircle cx='358' cy='180' r='34'/%3E%3Cpath d='M328 164c20 4 38 2 58-10M326 192c22 6 42 2 62-12M358 146c-12 20-12 46 0 68M342 149c16 14 26 32 30 62'/%3E%3C/g%3E%3Cg fill='%23efe1d7' opacity='0.65'%3E%3Cpath d='M292 268c-8 2-12 10-9 18l10 22c-6 12-10 24-12 36l-36-22c-5-3-12-1-15 4s-1 12 4 15l44 27c2 1 5 2 8 2l14 68c-14 22-30 46-46 68-4 5-3 13 2 17 5 4 13 3 17-2 18-24 35-50 49-74l32 58c3 6 10 8 16 5s8-10 5-16l-34-68c-2-4-4-8-6-12l16-54c16 18 36 28 58 26 7-1 12-7 11-14s-7-12-14-11c-16 1-30-6-42-22l-12-20c4-12 4-24 0-36l24-30c4-5 3-13-2-17s-13-3-17 2l-20 26c-4-10-12-16-20-14z'/%3E%3C/g%3E%3Cg stroke='%23e8d7cb' stroke-width='1.5' opacity='0.5'%3E%3Cline x1='220' y1='420' x2='420' y2='330'/%3E%3Cline x1='220' y1='445' x2='420' y2='355'/%3E%3Cline x1='220' y1='470' x2='420' y2='380'/%3E%3Cline x1='255' y1='404' x2='255' y2='454'/%3E%3Cline x1='295' y1='386' x2='295' y2='436'/%3E%3Cline x1='335' y1='368' x2='335' y2='418'/%3E%3Cline x1='375' y1='350' x2='375' y2='400'/%3E%3C/g%3E%3C/svg%3E")`;

const COURT_DARK_PATTERN_SVG = `url("data:image/svg+xml,%3Csvg width='96' height='96' viewBox='0 0 96 96' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.05' stroke-width='1.2'%3E%3Crect x='12' y='12' width='72' height='72' rx='5'/%3E%3Cline x1='12' y1='48' x2='84' y2='48'/%3E%3Ccircle cx='48' cy='48' r='12'/%3E%3Cpath d='M36 12v10h24V12M36 84V74h24v10'/%3E%3C/g%3E%3C/svg%3E")`;

const SAND_PATTERN_SVG = `url("data:image/svg+xml,%3Csvg width='88' height='88' viewBox='0 0 88 88' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23EA580C' stroke-opacity='0.08' stroke-width='1'%3E%3Crect x='8' y='8' width='72' height='72' rx='4'/%3E%3Ccircle cx='44' cy='44' r='11'/%3E%3C/g%3E%3C/svg%3E")`;

export function getChatWallpaperKey(userId?: string | null): string {
  return `maidanlive_chat_wallpaper_cfg_${userId || 'guest'}`;
}

function getLegacyWallpaperKey(userId?: string | null): string {
  return `maidanlive_chat_wallpaper_${userId || 'guest'}`;
}

export function readChatWallpaperConfig(userId?: string | null): ChatWallpaperConfig {
  if (typeof window === 'undefined') return DEFAULT_CHAT_WALLPAPER;
  try {
    const raw = window.localStorage.getItem(getChatWallpaperKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ChatWallpaperConfig>;
      const validIds: ChatWallpaperId[] = ['court', 'solid', 'sand', 'midnight', 'custom'];
      const id = validIds.includes(parsed.id as ChatWallpaperId)
        ? (parsed.id as ChatWallpaperId)
        : 'court';
      const opacity =
        typeof parsed.opacity === 'number' && Number.isFinite(parsed.opacity)
          ? Math.min(100, Math.max(0, Math.round(parsed.opacity)))
          : 100;
      const customImageUrl =
        typeof parsed.customImageUrl === 'string' && parsed.customImageUrl.length > 0
          ? parsed.customImageUrl
          : null;
      return {
        id: id === 'custom' && !customImageUrl ? 'court' : id,
        customImageUrl,
        opacity,
      };
    }
    const legacy = window.localStorage.getItem(getLegacyWallpaperKey(userId));
    if (legacy === 'court' || legacy === 'solid' || legacy === 'sand' || legacy === 'midnight') {
      return { id: legacy, customImageUrl: null, opacity: 100 };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_CHAT_WALLPAPER;
}

export function writeChatWallpaperConfig(
  userId: string | null | undefined,
  config: ChatWallpaperConfig
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(
      getChatWallpaperKey(userId),
      JSON.stringify({
        id: config.id,
        customImageUrl: config.customImageUrl || null,
        opacity: Math.min(100, Math.max(0, Math.round(config.opacity))),
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function getChatWallpaperLayers(
  config: ChatWallpaperConfig,
  isDarkArena: boolean
): {
  baseStyle: React.CSSProperties;
  patternStyle: React.CSSProperties;
} {
  const alpha = Math.min(1, Math.max(0, (config.opacity ?? 100) / 100));

  if (config.id === 'custom' && config.customImageUrl) {
    return {
      baseStyle: {
        backgroundColor: isDarkArena ? '#080C13' : '#FAF7F4',
      },
      patternStyle: {
        backgroundImage: `url("${config.customImageUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        opacity: alpha,
      },
    };
  }

  if (config.id === 'midnight') {
    return {
      baseStyle: {
        backgroundColor: '#070B13',
      },
      patternStyle: {
        backgroundImage: COURT_DARK_PATTERN_SVG,
        backgroundSize: '96px 96px',
        opacity: alpha,
      },
    };
  }

  if (config.id === 'sand') {
    return {
      baseStyle: {
        backgroundColor: isDarkArena ? '#13100C' : '#FBF7F1',
      },
      patternStyle: isDarkArena
        ? { opacity: alpha }
        : {
            backgroundColor: '#F5EFE6',
            backgroundImage: SAND_PATTERN_SVG,
            backgroundSize: '88px 88px',
            opacity: alpha,
          },
    };
  }

  if (config.id === 'solid') {
    return {
      baseStyle: {
        backgroundColor: isDarkArena ? '#090D16' : '#FFFFFF',
      },
      patternStyle: {
        backgroundColor: isDarkArena ? '#101726' : '#F4F6F9',
        opacity: alpha,
      },
    };
  }

  // Default 'court' — soft warm peach-white glow with subtle sports silhouette
  if (isDarkArena) {
    return {
      baseStyle: {
        backgroundColor: '#090D16',
      },
      patternStyle: {
        backgroundImage: COURT_DARK_PATTERN_SVG,
        backgroundSize: '96px 96px',
        opacity: alpha,
      },
    };
  }

  return {
    baseStyle: {
      backgroundColor: '#FFFFFF',
    },
    patternStyle: {
      background: 'linear-gradient(155deg, #FDF4EE 0%, #FAF0E8 52%, #FCF6F2 100%)',
      backgroundImage: `${VOLLEYBALL_WATERMARK_SVG}, linear-gradient(155deg, #FDF4EE 0%, #FAF0E8 52%, #FCF6F2 100%)`,
      backgroundSize: 'cover, cover',
      backgroundPosition: 'right center, center',
      backgroundRepeat: 'no-repeat, no-repeat',
      opacity: alpha,
    },
  };
}

interface ChatWallpaperModalProps {
  open: boolean;
  config: ChatWallpaperConfig;
  isDarkArena: boolean;
  onSave: (next: ChatWallpaperConfig) => boolean;
  onClose: () => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.readAsDataURL(file);
  });
}

export function ChatWallpaperModal({
  open,
  config,
  isDarkArena,
  onSave,
  onClose,
}: ChatWallpaperModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<ChatWallpaperConfig>(config);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setDraft(config);
      setErrorMsg(null);
    }
  }, [open, config]);

  if (!open) return null;

  const layers = getChatWallpaperLayers(draft, isDarkArena);
  const isCustomActive = draft.id === 'custom' && Boolean(draft.customImageUrl);

  async function handleCustomUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const compressed = await normalizeImageFileForUpload(file, 900, 0.72);
      const dataUrl = await readFileAsDataUrl(compressed);
      setDraft((prev) => ({
        ...prev,
        id: 'custom',
        customImageUrl: dataUrl,
        opacity: prev.opacity === 0 ? 75 : prev.opacity,
      }));
    } catch {
      setErrorMsg('Could not load this image. Please try a smaller photo.');
    } finally {
      setUploading(false);
    }
  }

  function handleApply() {
    setErrorMsg(null);
    const saved = onSave(draft);
    if (!saved) {
      setErrorMsg('Image is too large to store locally. Try a smaller photo or lower quality.');
      return;
    }
    onClose();
  }

  function handleReset() {
    setErrorMsg(null);
    setDraft(DEFAULT_CHAT_WALLPAPER);
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border p-5 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto ${
          isDarkArena
            ? 'bg-[#0F1521] border-white/10 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#FF6B00]" />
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

        {/* Live WhatsApp-style preview */}
        <div
          style={layers.baseStyle}
          className="relative rounded-2xl border border-slate-200/80 overflow-hidden p-3.5 space-y-2.5 shadow-inner"
        >
          <div
            aria-hidden="true"
            style={layers.patternStyle}
            className="pointer-events-none absolute inset-0 transition-opacity duration-100"
          />
          <div className="relative z-10 flex justify-center">
            <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#1E293B] text-[10px] font-bold shadow-xs">
              Today
            </span>
          </div>
          <div className="relative z-10 flex items-start gap-2">
            <span className="w-7 h-7 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              NJ
            </span>
            <div className="bg-white text-[#0B162B] rounded-2xl px-3 py-2 shadow-sm border border-slate-100 max-w-[78%]">
              <p className="text-[10px] font-bold text-[#FF6B00]">Nikhil Jaat</p>
              <p className="text-xs font-medium">Match starts at 6 PM today!</p>
              <p className="text-[9px] text-slate-400 mt-0.5">09:15 PM</p>
            </div>
          </div>
          <div className="relative z-10 flex justify-end">
            <div className="bg-[#111C2D] text-white rounded-2xl px-3 py-2 shadow-md max-w-[75%]">
              <p className="text-xs font-medium">I&apos;m ready, see you on court.</p>
              <p className="text-[9px] text-slate-300 mt-0.5 flex items-center justify-end gap-1">
                <span>03:46 PM</span>
                <CheckCheck className="w-3 h-3 text-sky-400" />
              </p>
            </div>
          </div>
        </div>

        {/* Custom Image Upload */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleCustomUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className={`flex-1 min-h-[42px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 ${
                isCustomActive
                  ? 'border-[#FF6B00] bg-orange-50/70 text-[#EA580C]'
                  : isDarkArena
                    ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-100'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
              }`}
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />
              ) : (
                <ImagePlus className="w-4 h-4 text-[#FF6B00]" />
              )}
              <span>{draft.customImageUrl ? 'Change Custom Photo' : 'Upload Custom Photo'}</span>
            </button>

            {draft.customImageUrl && (
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    id: 'court',
                    customImageUrl: null,
                  }))
                }
                aria-label="Remove custom photo"
                className="min-h-[42px] min-w-[42px] rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
          {errorMsg && <p className="text-[11px] font-semibold text-red-600">{errorMsg}</p>}
        </div>

        {/* Transparency / Opacity Slider */}
        <div
          className={`p-3 rounded-2xl border space-y-2 ${
            isDarkArena ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200/80'
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold">Background Transparency</span>
            <span className="font-mono font-bold text-[#FF6B00] tabular-nums">
              {draft.opacity}% visible
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={draft.opacity}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                opacity: Number(e.target.value),
              }))
            }
            aria-label="Background transparency"
            className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-[#FF6B00] bg-slate-200"
          />
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span>Clear / Subtle</span>
            <span>Full</span>
          </div>
        </div>

        {/* Preset Themes */}
        <div className="grid grid-cols-2 gap-2">
          {CHAT_WALLPAPERS.map((wp) => {
            const selected = draft.id === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    id: wp.id,
                  }))
                }
                className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                  selected
                    ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/20'
                    : isDarkArena
                      ? 'border-white/10 hover:bg-white/5'
                      : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div
                  style={wp.swatchStyle}
                  className="h-10 rounded-xl border border-slate-200/80 mb-1.5 relative overflow-hidden"
                >
                  {selected && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold leading-tight">{wp.label}</p>
                <p className={`text-[10px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                  {wp.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleReset}
            className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isDarkArena
                ? 'border-white/15 text-slate-300 hover:bg-white/10'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="min-h-[40px] px-5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold shadow-md shadow-orange-500/20 cursor-pointer"
          >
            Apply Wallpaper
          </button>
        </div>
      </div>
    </div>
  );
}
