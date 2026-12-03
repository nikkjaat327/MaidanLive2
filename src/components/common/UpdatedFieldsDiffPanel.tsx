import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import type { FieldChangeDiff } from '../../types/index.ts';

interface UpdatedFieldsDiffPanelProps {
  diffs?: FieldChangeDiff[] | null;
  title?: string;
  subtitle?: string;
  updatedAt?: string | null;
  accent?: 'sky' | 'amber' | 'orange';
  maxVisibleDefault?: number;
}

const ACCENT_STYLES: Record<
  'sky' | 'amber' | 'orange',
  { wrapper: string; header: string; badge: string; icon: string }
> = {
  sky: {
    wrapper: 'bg-sky-50/80 border-sky-200',
    header: 'text-sky-950',
    badge: 'bg-sky-600 text-white',
    icon: 'text-sky-700',
  },
  amber: {
    wrapper: 'bg-amber-50/80 border-amber-200',
    header: 'text-amber-950',
    badge: 'bg-amber-600 text-white',
    icon: 'text-amber-700',
  },
  orange: {
    wrapper: 'bg-orange-50/80 border-orange-200',
    header: 'text-orange-950',
    badge: 'bg-[#EA580C] text-white',
    icon: 'text-[#EA580C]',
  },
};

export function UpdatedFieldsDiffPanel({
  diffs,
  title = 'Updated Fields to Verify',
  subtitle,
  updatedAt,
  accent = 'sky',
  maxVisibleDefault = 12,
}: UpdatedFieldsDiffPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const list = Array.isArray(diffs) ? diffs.filter((d) => d && (d.label || d.field)) : [];
  if (list.length === 0) return null;

  const tone = ACCENT_STYLES[accent];
  const visible = expanded ? list : list.slice(0, maxVisibleDefault);
  const hiddenCount = list.length - visible.length;

  return (
    <div className={`border rounded-2xl p-3.5 sm:p-4 space-y-3 ${tone.wrapper}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className={`flex flex-wrap items-center gap-2 text-sm font-bold ${tone.header}`}>
            <Sparkles className={`w-4 h-4 shrink-0 ${tone.icon}`} />
            <span>{title}</span>
            <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${tone.badge}`}>
              {list.length} {list.length === 1 ? 'Field' : 'Fields'} Updated
            </span>
          </div>
          {subtitle && <p className="text-xs text-slate-600">{subtitle}</p>}
        </div>
        {updatedAt && (
          <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
            Updated {new Date(updatedAt).toLocaleString()}
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        {visible.map((diff, idx) => (
          <div
            key={`${diff.field}-${idx}`}
            className="bg-white border border-slate-200/90 rounded-xl p-3 space-y-2 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                {diff.category && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wide">
                    {diff.category}
                  </span>
                )}
                <span className="text-xs sm:text-sm font-bold text-slate-900 break-words">
                  {diff.label || diff.field}
                </span>
              </div>
              {diff.updatedAt && (
                <span className="text-[10px] text-slate-400 tabular-nums">
                  {new Date(diff.updatedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch sm:items-center gap-2 text-xs">
              <div className="bg-rose-50/70 border border-rose-200/80 rounded-lg px-2.5 py-2 min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wide text-rose-700 mb-0.5">
                  Previous
                </div>
                <div className="text-slate-700 break-words whitespace-pre-wrap line-through decoration-rose-400/70">
                  {diff.before || '—'}
                </div>
              </div>

              <div className="hidden sm:flex items-center justify-center text-slate-400">
                <ArrowRight className="w-4 h-4" />
              </div>

              <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg px-2.5 py-2 min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 mb-0.5">
                  Updated To
                </div>
                <div className="font-semibold text-emerald-950 break-words whitespace-pre-wrap">
                  {diff.after || '—'}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {list.length > maxVisibleDefault && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-4 h-4" />
              <span>Show Fewer Updated Fields</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              <span>Show {hiddenCount} More Updated Field{hiddenCount === 1 ? '' : 's'}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
