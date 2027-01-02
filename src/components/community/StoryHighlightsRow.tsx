import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import {
  communityService,
  type StoryHighlightItem,
} from '../../services/community/communityService.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

interface StoryHighlightsRowProps {
  userId: string;
  isOwner?: boolean;
  isLoggedIn?: boolean;
  onAddNew?: () => void;
  refreshKey?: number;
}

export function StoryHighlightsRow({
  userId,
  isOwner = false,
  isLoggedIn = false,
  onAddNew,
  refreshKey = 0,
}: StoryHighlightsRowProps) {
  const { isDarkArena } = useCustomerTheme();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const tr = (en: string, hi: string) => (isHi ? hi : en);

  const [highlights, setHighlights] = useState<StoryHighlightItem[]>([]);
  const [active, setActive] = useState<StoryHighlightItem | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await communityService.listStoryHighlights(userId, isLoggedIn);
      setHighlights(data);
    } catch {
      setHighlights([]);
    }
  }, [userId, isLoggedIn]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  if (!isOwner && highlights.length === 0) return null;

  const activeItems = active?.items || [];
  const current = activeItems[slideIdx] || null;

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await communityService.deleteStoryHighlight(id);
      setHighlights((prev) => prev.filter((h) => h.id !== id));
      if (active?.id === id) setActive(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="flex items-start gap-3 overflow-x-auto no-scrollbar py-2">
        {isOwner && onAddNew && (
          <button
            type="button"
            onClick={onAddNew}
            className="flex flex-col items-center shrink-0 w-[64px] cursor-pointer"
          >
            <span className={`w-14 h-14 rounded-full border-2 border-dashed flex items-center justify-center ${
              isDarkArena ? 'border-white/25 text-slate-300 hover:border-[#FF6B00]' : 'border-slate-300 text-slate-600 hover:border-[#FF6B00]'
            }`}>
              <Plus className="w-5 h-5" />
            </span>
            <span className={`mt-1 text-[11px] font-semibold truncate w-full text-center ${isDarkArena ? 'text-slate-300' : 'text-slate-700'}`}>
              {tr('New', 'नया')}
            </span>
          </button>
        )}
        {highlights.map((hl) => (
          <button
            key={hl.id}
            type="button"
            onClick={() => { setActive(hl); setSlideIdx(0); }}
            className="flex flex-col items-center shrink-0 w-[64px] cursor-pointer group"
          >
            <span className={`w-14 h-14 rounded-full p-[2px] border-2 transition group-active:scale-95 ${
              isDarkArena ? 'border-white/30' : 'border-slate-300'
            }`}>
              {hl.coverUrl ? (
                <img src={hl.coverUrl} alt={hl.title} className="w-full h-full rounded-full object-cover" />
              ) : (
                <span className="w-full h-full rounded-full bg-gradient-to-br from-[#FF6B00] to-amber-500 flex items-center justify-center text-white font-extrabold text-sm">
                  {hl.title.slice(0, 1).toUpperCase()}
                </span>
              )}
            </span>
            <span className={`mt-1 text-[11px] font-semibold truncate w-full text-center ${isDarkArena ? 'text-slate-200' : 'text-slate-800'}`}>
              {hl.title}
            </span>
          </button>
        ))}
      </div>

      {active && (
        <div
          className="fixed inset-0 z-[130] bg-black/85 flex items-center justify-center p-3"
          onClick={() => setActive(null)}
        >
          <div
            className="relative w-full max-w-sm aspect-[9/16] max-h-[88vh] rounded-2xl overflow-hidden bg-slate-950 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 inset-x-0 z-20 p-3 bg-gradient-to-b from-black/80 to-transparent">
              <div className="flex gap-1 mb-2">
                {activeItems.map((it, i) => (
                  <div key={it.id} className="flex-1 h-0.5 rounded-full bg-white/30 overflow-hidden">
                    <div className={`h-full bg-[#FF6B00] ${i <= slideIdx ? 'w-full' : 'w-0'}`} />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-white">
                <span className="text-sm font-bold truncate">{active.title}</span>
                <div className="flex items-center gap-1">
                  {isOwner && (
                    <button
                      type="button"
                      disabled={deletingId === active.id}
                      onClick={() => void handleDelete(active.id)}
                      className="p-1.5 rounded-full hover:bg-white/15 text-rose-400 cursor-pointer"
                      aria-label={tr('Delete highlight', 'हाइलाइट हटाएँ')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActive(null)}
                    className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
                    aria-label={tr('Close', 'बंद करें')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center bg-black">
              {current ? (
                current.mediaType === 'video' ? (
                  <video src={current.mediaUrl} controls autoPlay className="w-full h-full object-contain" />
                ) : current.mediaType === 'image' ? (
                  <img src={current.mediaUrl} alt={current.caption || active.title} className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 bg-gradient-to-br from-orange-600 to-slate-900">
                    <p className="text-xl font-extrabold text-white text-center">{current.textCard?.text || current.caption}</p>
                  </div>
                )
              ) : (
                <p className="text-xs text-slate-400">{tr('No items left in this highlight.', 'इस हाइलाइट में कोई स्टोरी नहीं बची।')}</p>
              )}
            </div>

            {activeItems.length > 1 && (
              <>
                <button
                  type="button"
                  disabled={slideIdx === 0}
                  onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white disabled:opacity-30 cursor-pointer"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  disabled={slideIdx >= activeItems.length - 1}
                  onClick={() => setSlideIdx((i) => Math.min(activeItems.length - 1, i + 1))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white disabled:opacity-30 cursor-pointer"
                  aria-label="Next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
