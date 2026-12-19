import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  SCOREBOARD_ELEMENT_LIBRARY,
  type ScoreboardDesignerSport,
  type ScoreboardLibraryItemMeta,
} from '../../../types/scoreboardDesigner.ts';

interface ScoreboardElementsLibraryProps {
  sport: ScoreboardDesignerSport | 'All';
  onAddElement: (item: ScoreboardLibraryItemMeta) => void;
  disabled?: boolean;
}

const CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'match', label: 'Match Info' },
  { id: 'team', label: 'Teams' },
  { id: 'cricket', label: 'Cricket' },
  { id: 'football', label: 'Football' },
  { id: 'kabaddi', label: 'Kabaddi' },
  { id: 'volleyball', label: 'Volleyball' },
  { id: 'design', label: 'Shapes & Media' },
];

export function ScoreboardElementsLibrary({
  sport,
  onAddElement,
  disabled = false,
}: ScoreboardElementsLibraryProps) {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<string>('all');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SCOREBOARD_ELEMENT_LIBRARY.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (
        cat === 'all' &&
        sport !== 'All' &&
        item.sportFilter &&
        item.sportFilter !== 'ALL' &&
        item.sportFilter !== sport
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.bindingKey || '').toLowerCase().includes(q)
      );
    });
  }, [search, cat, sport]);

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search runs, timer, logo, QR, banner..."
          className="w-full min-h-[32px] pl-8 pr-2.5 text-xs rounded-lg border border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500"
        />
      </div>

      <div className="flex flex-wrap gap-1">
        {CATEGORIES.map((c) => {
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`px-2 py-1 text-[10px] font-bold rounded-md border transition-colors ${
                active
                  ? 'bg-orange-600 text-white border-orange-500'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto pr-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onClick={() => onAddElement(item)}
            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-900/90 hover:border-orange-500/70 hover:bg-slate-800/80 text-left transition-colors"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-100 truncate">{item.label}</p>
              <p className="text-[9px] text-slate-400 uppercase tracking-wider truncate">
                {item.bindingKey || item.kind} · {item.defaultW}×{item.defaultH}
              </p>
            </div>
            <Plus className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
