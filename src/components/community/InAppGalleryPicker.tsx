import React, { useRef } from 'react';
import {
  Bookmark,
  Camera,
  FolderOpen,
  ImagePlus,
  Play,
  Trash2,
  Type,
} from 'lucide-react';
import {
  formatGalleryDuration,
  recentGalleryItemToFile,
  type RecentGalleryItem,
} from '../../utils/recentGalleryStorage.ts';

interface DraftSummaryItem {
  id: string;
  thumbnailDataUrl: string;
  mode: 'image' | 'video' | 'text';
  cardText: string;
  savedAt: number;
}

interface InAppGalleryPickerProps {
  isDarkArena: boolean;
  items: RecentGalleryItem[];
  loading?: boolean;
  allowMultiple?: boolean;
  onSelectFile: (file: File) => void;
  onAddDeviceFiles: (files: File[]) => void;
  onOpenCamera?: () => void;
  onOpenText?: () => void;
  drafts?: DraftSummaryItem[];
  draftsOpen?: boolean;
  onToggleDrafts?: (open: boolean) => void;
  onResumeDraft?: (id: string) => void;
  onDeleteDraft?: (id: string) => void;
  compact?: boolean;
  onOpenFullPicker?: () => void;
}

export function InAppGalleryPicker({
  isDarkArena,
  items,
  loading = false,
  allowMultiple = true,
  onSelectFile,
  onAddDeviceFiles,
  onOpenCamera,
  onOpenText,
  drafts,
  draftsOpen = false,
  onToggleDrafts,
  onResumeDraft,
  onDeleteDraft,
  compact = false,
  onOpenFullPicker,
}: InAppGalleryPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    onAddDeviceFiles(files);
  };

  const mutedText = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const tileBg = isDarkArena
    ? 'bg-[#171B24] border-white/10 hover:bg-[#1E2330] text-white'
    : 'bg-slate-100 border-slate-200 hover:bg-slate-200/75 text-slate-900';

  if (draftsOpen && drafts && onResumeDraft && onDeleteDraft) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
        {drafts.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Bookmark className={`w-8 h-8 mx-auto opacity-45 ${mutedText}`} />
            <p className={`text-xs font-semibold ${mutedText}`}>No saved drafts yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {drafts.map((d) => (
              <div
                key={d.id}
                className={`relative aspect-[9/15] rounded-xl overflow-hidden border ${
                  isDarkArena ? 'border-white/12 bg-slate-900' : 'border-slate-200 bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onResumeDraft(d.id)}
                  className="w-full h-full block cursor-pointer"
                >
                  {d.thumbnailDataUrl ? (
                    <img src={d.thumbnailDataUrl} alt="Draft" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EA580C] to-slate-900 text-white text-[10px] font-bold px-2 text-center">
                      {d.mode === 'text' ? d.cardText || 'Text Huddle' : d.mode.toUpperCase()}
                    </div>
                  )}
                  <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold">
                    {new Date(d.savedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Delete draft"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteDraft(d.id);
                  }}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Single unified photo/video picker input (never forces separate photo vs video choice!) */}
      <input
        ref={inputRef}
        type="file"
        multiple={allowMultiple}
        accept="image/*,video/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Instagram-style Quick Action Row */}
      {!compact && (
        <div className="px-2.5 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {onOpenCamera && (
            <button
              type="button"
              onClick={onOpenCamera}
              className={`min-w-[84px] h-[68px] rounded-2xl border flex flex-col items-center justify-center gap-1 shrink-0 transition cursor-pointer ${tileBg}`}
            >
              <Camera className="w-5 h-5 text-[#FF6B00]" />
              <span className="text-[11px] font-bold">Camera</span>
            </button>
          )}

          {onToggleDrafts && (
            <button
              type="button"
              onClick={() => onToggleDrafts(true)}
              className={`relative min-w-[84px] h-[68px] rounded-2xl border flex flex-col items-center justify-center gap-1 shrink-0 overflow-hidden transition cursor-pointer ${
                drafts && drafts.length > 0
                  ? isDarkArena
                    ? 'border-[#0095F6]/50 bg-[#0095F6]/12 text-white'
                    : 'border-[#0095F6]/40 bg-sky-50 text-slate-900'
                  : tileBg
              }`}
            >
              {drafts && drafts.length > 0 && drafts[0].thumbnailDataUrl ? (
                <div className="relative w-7 h-7 rounded-lg overflow-hidden border border-white/30 shadow-sm">
                  <img src={drafts[0].thumbnailDataUrl} alt="" className="w-full h-full object-cover" />
                </div>
              ) : (
                <Bookmark className="w-5 h-5 text-[#0095F6]" />
              )}
              <span className="text-[11px] font-bold">
                Drafts{drafts && drafts.length > 0 ? ` (${drafts.length})` : ''}
              </span>
            </button>
          )}

          {onOpenText && (
            <button
              type="button"
              onClick={onOpenText}
              className={`min-w-[84px] h-[68px] rounded-2xl border flex flex-col items-center justify-center gap-1 shrink-0 transition cursor-pointer ${tileBg}`}
            >
              <Type className="w-5 h-5 text-amber-500" />
              <span className="text-[11px] font-bold">Text</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => (onOpenFullPicker ? onOpenFullPicker() : inputRef.current?.click())}
            className={`min-w-[96px] h-[68px] rounded-2xl border flex flex-col items-center justify-center gap-1 shrink-0 transition cursor-pointer ${
              isDarkArena
                ? 'border-[#FF6B00]/45 bg-[#FF6B00]/12 hover:bg-[#FF6B00]/20 text-white'
                : 'border-[#FF6B00]/45 bg-orange-50 hover:bg-orange-100/80 text-slate-900'
            }`}
          >
            <FolderOpen className="w-5 h-5 text-[#FF6B00]" />
            <span className="text-[11px] font-bold">Albums</span>
          </button>
        </div>
      )}

      {/* Sub-header */}
      <div className="px-3 pb-1.5 flex items-center justify-between shrink-0">
        <span className={`text-[11.5px] font-extrabold tracking-tight ${isDarkArena ? 'text-slate-200' : 'text-slate-800'}`}>
          Recents {items.length > 0 ? `(${items.length})` : ''}
        </span>
        <button
          type="button"
          onClick={() => (onOpenFullPicker ? onOpenFullPicker() : inputRef.current?.click())}
          className="text-[11px] font-extrabold text-[#FF6B00] hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>{onOpenFullPicker ? 'Browse Albums' : 'Select Files'}</span>
        </button>
      </div>

      {/* 3-Column Instagram-Style In-App Media Grid */}
      <div className={`flex-1 min-h-0 overflow-y-auto px-1 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] ${compact ? 'max-h-[210px]' : ''}`}>
        {loading ? (
          <div className="grid grid-cols-3 gap-0.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={`aspect-square rounded-sm animate-pulse ${isDarkArena ? 'bg-white/8' : 'bg-slate-200'}`}
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <button
            type="button"
            onClick={() => (onOpenFullPicker ? onOpenFullPicker() : inputRef.current?.click())}
            className={`w-full my-2 py-8 px-4 rounded-2xl border border-dashed flex flex-col items-center justify-center gap-2 text-center transition cursor-pointer ${
              isDarkArena
                ? 'border-white/15 bg-white/[0.03] hover:bg-white/[0.06] text-white'
                : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900'
            }`}
          >
            <span className="w-11 h-11 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center">
              <ImagePlus className="w-5 h-5" />
            </span>
            <div>
              <p className="text-xs font-extrabold">Tap to load photos &amp; videos</p>
              <p className={`text-[10.5px] mt-0.5 ${mutedText}`}>
                All selected media stays ready right here inside the app
              </p>
            </div>
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-0.5">
            {/* Quick first "+" tile to import more photos/videos anytime */}
            <button
              type="button"
              onClick={() => (onOpenFullPicker ? onOpenFullPicker() : inputRef.current?.click())}
              className={`aspect-square rounded-md flex flex-col items-center justify-center gap-1 border border-dashed transition cursor-pointer ${
                isDarkArena
                  ? 'border-white/18 bg-white/[0.04] hover:bg-white/[0.09] text-slate-200'
                  : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
            >
              <ImagePlus className="w-5 h-5 text-[#FF6B00]" />
              <span className="text-[10px] font-bold">{onOpenFullPicker ? 'Albums' : 'Add'}</span>
            </button>

            {items.map((item) => {
              const durText = item.mediaType === 'video' ? formatGalleryDuration(item.durationSeconds) : '';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectFile(recentGalleryItemToFile(item))}
                  className={`relative aspect-square rounded-md overflow-hidden group cursor-pointer ${
                    isDarkArena ? 'bg-slate-900' : 'bg-slate-200'
                  }`}
                >
                  {item.thumbnailDataUrl ? (
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.fileName}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-150 group-active:scale-95"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-800 text-white text-[10px] font-bold">
                      {item.mediaType.toUpperCase()}
                    </div>
                  )}
                  {item.mediaType === 'video' && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold inline-flex items-center gap-0.5">
                      <Play className="w-2.5 h-2.5 fill-white" />
                      {durText || 'VIDEO'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
