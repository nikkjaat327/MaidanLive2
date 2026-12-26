import { useEffect, useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Check,
  Palette,
} from 'lucide-react';
import {
  EDITOR_COLOR_SWATCHES,
  FONT_STYLE_OPTIONS,
  type StoryFontStyle,
  type StoryTextAlign,
  type StoryTextBgStyle,
} from './types.ts';

interface StoryTextEditOverlayProps {
  open: boolean;
  value: string;
  color: string;
  fontStyle: StoryFontStyle;
  bgStyle: StoryTextBgStyle;
  align: StoryTextAlign;
  onChangeValue: (val: string) => void;
  onChangeColor: (color: string) => void;
  onChangeFontStyle: (style: StoryFontStyle) => void;
  onChangeBgStyle: (bg: StoryTextBgStyle) => void;
  onChangeAlign: (align: StoryTextAlign) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

const BG_CYCLE: StoryTextBgStyle[] = ['none', 'solid', 'translucent', 'warm', 'neon'];
const BG_LABELS: Record<StoryTextBgStyle, string> = {
  none: 'Plain',
  solid: 'Solid',
  translucent: 'Glass',
  warm: 'Ember',
  neon: 'Neon',
};

export function StoryTextEditOverlay({
  open,
  value,
  color,
  fontStyle,
  bgStyle,
  align,
  onChangeValue,
  onChangeColor,
  onChangeFontStyle,
  onChangeBgStyle,
  onChangeAlign,
  onCancel,
  onConfirm,
}: StoryTextEditOverlayProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        try {
          el.setSelectionRange(len, len);
        } catch {
          // ignore
        }
      }
    }, 35);
    return () => window.clearTimeout(t);
  }, [open]);

  if (!open) return null;

  const activeFont =
    FONT_STYLE_OPTIONS.find((f) => f.key === fontStyle) || FONT_STYLE_OPTIONS[0];

  const boxClass =
    bgStyle === 'solid'
      ? 'bg-slate-950/92 px-4 py-2 rounded-2xl shadow-xl'
      : bgStyle === 'translucent'
        ? 'bg-white/18 backdrop-blur-md border border-white/30 px-4 py-2 rounded-2xl shadow-lg'
        : bgStyle === 'warm'
          ? 'bg-[#FF6B00] px-4 py-2 rounded-2xl shadow-xl'
          : '';

  const textShadow =
    bgStyle === 'neon'
      ? `0 0 18px ${color === '#0F172A' ? '#FF6B00' : color}, 0 0 6px #FF6B00`
      : bgStyle === 'none'
        ? '0 2px 14px rgba(0,0,0,0.68)'
        : 'none';

  const alignClass =
    align === 'left' ? 'text-left' : align === 'right' ? 'text-right' : 'text-center';

  const cycleBg = () => {
    const idx = BG_CYCLE.indexOf(bgStyle);
    onChangeBgStyle(BG_CYCLE[(idx + 1) % BG_CYCLE.length]);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-0 z-[60] bg-black/58 backdrop-blur-sm flex flex-col justify-between px-3.5 pt-[max(0.85rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] animate-in fade-in duration-150"
    >
      {/* Top Bar: Back | Horizontal Color Swatches + Picker | ONLY BLUE TICK */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel text editing"
          className="w-10 h-10 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-xl border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] text-white flex items-center justify-center shrink-0 transition cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-1 px-1">
          {EDITOR_COLOR_SWATCHES.map((swatch) => {
            const active = color.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                aria-label={`Select color ${swatch}`}
                onClick={() => onChangeColor(swatch)}
                style={{ backgroundColor: swatch }}
                className={`w-6 h-6 rounded-full shrink-0 border transition-transform cursor-pointer ${
                  active
                    ? 'border-white ring-2 ring-[#0095F6] scale-115'
                    : 'border-white/75 opacity-90 hover:opacity-100'
                }`}
              />
            );
          })}
          <button
            type="button"
            onClick={() => colorInputRef.current?.click()}
            aria-label="Custom color picker"
            className="relative w-6 h-6 rounded-full shrink-0 border border-white/80 bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500 flex items-center justify-center cursor-pointer"
          >
            <Palette className="w-3 h-3 text-white drop-shadow" />
            <input
              ref={colorInputRef}
              type="color"
              value={color}
              onChange={(e) => onChangeColor(e.target.value)}
              className="sr-only"
            />
          </button>
        </div>

        {/* Single prominent BLUE TICK button */}
        <button
          type="button"
          onClick={onConfirm}
          aria-label="Confirm text"
          className="w-10 h-10 rounded-full bg-[#0095F6] hover:bg-[#0081D6] active:scale-95 text-white border-2 border-white/95 shadow-[0_4px_18px_rgba(0,149,246,0.55)] flex items-center justify-center shrink-0 transition cursor-pointer"
        >
          <Check className="w-5 h-5" strokeWidth={3} />
        </button>
      </div>

      {/* Live Canvas Text Input */}
      <div className="flex-1 flex items-center justify-center px-3 py-4 min-h-0">
        <div className={`w-full max-w-[94%] transition-all ${boxClass}`}>
          <textarea
            ref={textareaRef}
            rows={3}
            maxLength={140}
            value={value}
            onChange={(e) => onChangeValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onCancel();
              }
            }}
            placeholder="Type something..."
            style={{
              color: bgStyle === 'warm' ? '#FFFFFF' : color,
              textShadow,
            }}
            className={`w-full bg-transparent resize-none focus:outline-none text-3xl sm:text-[34px] leading-tight placeholder:text-white/40 caret-[#FF6B00] ${activeFont.className} ${alignClass}`}
          />
        </div>
      </div>

      {/* Bottom Controls: 5 Font Styles (Aa) + Alignment & Background Style */}
      <div className="space-y-2.5 shrink-0">
        <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {FONT_STYLE_OPTIONS.map((opt) => {
            const active = fontStyle === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChangeFontStyle(opt.key)}
                className={`min-w-[52px] h-10 px-2.5 rounded-xl border backdrop-blur-md text-sm text-white transition cursor-pointer shrink-0 ${
                  active
                    ? 'bg-white/20 border-[#FF6B00] ring-1 ring-[#FF6B00]/60 shadow-[0_0_12px_rgba(255,107,0,0.35)]'
                    : 'bg-white/10 border-white/20 hover:bg-white/18'
                } ${opt.className}`}
              >
                Aa
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/12 backdrop-blur-md border border-white/20">
            {(
              [
                { key: 'left', Icon: AlignLeft, label: 'Align left' },
                { key: 'center', Icon: AlignCenter, label: 'Align center' },
                { key: 'right', Icon: AlignRight, label: 'Align right' },
              ] as const
            ).map(({ key, Icon, label }) => {
              const active = align === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  onClick={() => onChangeAlign(key)}
                  className={`w-9 h-8 rounded-xl flex items-center justify-center transition cursor-pointer ${
                    active ? 'bg-white/25 text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={cycleBg}
            className="h-10 px-3.5 rounded-2xl bg-white/14 hover:bg-white/22 backdrop-blur-md border border-white/25 text-white text-xs font-extrabold tracking-tight transition cursor-pointer"
          >
            Style: {BG_LABELS[bgStyle]}
          </button>
        </div>
      </div>
    </div>
  );
}
