import { Link } from 'react-router-dom';
import { ChevronRight, Compass, MapPin, Shield, X } from 'lucide-react';
import { setPreferredCity } from '../../utils/locationPref.ts';

interface HomeLocalDiscoverStripProps {
  preferredCity: string;
  myTeams: Array<{ id: string; name: string; sportType?: string }>;
  isDarkArena?: boolean;
}

const POPULAR_CITIES = ['Jaipur', 'Delhi', 'Mumbai', 'Pune', 'Bengaluru', 'Ahmedabad'];

export function HomeLocalDiscoverStrip({
  preferredCity,
  myTeams,
  isDarkArena = false,
}: HomeLocalDiscoverStripProps) {
  return (
    <section
      className={`rounded-2xl border p-4 space-y-3 ${
        isDarkArena
          ? 'bg-[#121927] border-white/10'
          : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0" />
          <span className={isDarkArena ? 'text-white' : 'text-slate-900'}>
            {preferredCity ? `Showing near ${preferredCity}` : 'Filter by your city'}
          </span>
          {preferredCity && (
            <button
              type="button"
              onClick={() => setPreferredCity('')}
              aria-label="Clear city filter"
              className={`inline-flex items-center gap-0.5 text-[11px] font-bold cursor-pointer ${
                isDarkArena ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>

        <Link
          to="/grounds"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] px-3 py-1.5 text-xs font-bold text-white transition whitespace-nowrap"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Open Grounds</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* City Quick Selector */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {POPULAR_CITIES.map((c) => {
          const active = preferredCity.trim().toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => setPreferredCity(active ? '' : c)}
              className={`whitespace-nowrap shrink-0 min-h-[34px] px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                active
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : isDarkArena
                    ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Pinned Favorite / My Teams Quick Jump */}
      {myTeams.length > 0 && (
        <div
          className={`flex items-center gap-2 overflow-x-auto no-scrollbar pt-2 border-t ${
            isDarkArena ? 'border-white/10' : 'border-slate-100'
          }`}
        >
          <span
            className={`text-[11px] font-semibold shrink-0 pr-1 ${
              isDarkArena ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Pinned:
          </span>
          {myTeams.slice(0, 6).map((team) => (
            <Link
              key={team.id}
              to={`/teams/${encodeURIComponent(team.id)}`}
              className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                isDarkArena
                  ? 'bg-white/5 text-slate-200 hover:bg-white/10'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <Shield className="w-3 h-3 text-[#FF6B00]" />
              <span>{team.name}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
