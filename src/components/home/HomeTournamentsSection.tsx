import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Trophy } from 'lucide-react';
import { ImagePlaceholder } from '../common/ImagePlaceholder.tsx';
import { formatDistanceKm } from '../../utils/geoDistance.ts';
import { matchesPreferredCity } from '../../utils/locationPref.ts';
import { formatTournamentDateRange, getSportLabel } from './homeHelpers.tsx';

interface HomeTournamentsSectionProps {
  loading: boolean;
  upcomingTournaments: Array<{ item: any; distanceKm: number | null }>;
  preferredCity?: string | null;
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

export const HomeTournamentsSection = memo(function HomeTournamentsSection({
  loading,
  upcomingTournaments,
  preferredCity,
  isDarkArena,
  t,
}: HomeTournamentsSectionProps) {
  if (loading || upcomingTournaments.length === 0) return null;

  return (
    <section aria-labelledby="upcoming-tournaments-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2
          id="upcoming-tournaments-heading"
          className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
            isDarkArena ? 'text-white' : 'text-slate-900'
          }`}
        >
          <Trophy className="w-[18px] h-[18px] text-amber-500 shrink-0" />
          <span>{t('home.upcomingTournaments', 'Upcoming Tournaments')}</span>
        </h2>
        <Link
          to="/tournaments"
          className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
        >
          <span>{t('home.seeAll', 'See All')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {upcomingTournaments.slice(0, 3).map(({ item: tour, distanceKm }) => {
          const proximityText =
            distanceKm !== null
              ? formatDistanceKm(distanceKm)
              : preferredCity && matchesPreferredCity(tour.location, preferredCity)
              ? t('home.nearYou', 'Near You')
              : '';
          const coverSrc =
            (tour.galleryImages && tour.galleryImages.length > 0 && tour.galleryImages[0]) ||
            tour.logoUrl;
          const regOpen = Boolean(tour.registrationOpen && tour.status !== 'COMPLETED');

          return (
            <div
              key={tour.id}
              className={`rounded-2xl p-3 flex items-center gap-3 transition-colors border ${
                isDarkArena
                  ? 'bg-[#121927] border-white/10 hover:border-white/25'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <Link
                to={`/tournaments/${tour.id}`}
                className="min-w-0 flex-1 flex items-center gap-3 group"
              >
                <div className="w-24 h-[68px] sm:w-28 sm:h-20 rounded-xl overflow-hidden bg-slate-900 border border-white/10 shrink-0">
                  <ImagePlaceholder
                    src={coverSrc}
                    alt={tour.name}
                    variant="tournament"
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-semibold">
                    {regOpen ? (
                      <span className={isDarkArena ? 'text-emerald-400' : 'text-emerald-700'}>
                        {t('home.registrationsOpen', 'Registrations Open')}
                      </span>
                    ) : (
                      <span className="text-[#FF6B00] uppercase tracking-wide text-[10px]">
                        {getSportLabel(tour.sportType, t)} · {tour.status}
                      </span>
                    )}
                    {proximityText && (
                      <span className={isDarkArena ? 'text-slate-400 font-mono text-[10px]' : 'text-slate-500 font-mono text-[10px]'}>
                        · {proximityText}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`font-display text-sm sm:text-[15px] font-bold truncate group-hover:text-[#FF6B00] transition-colors ${
                      isDarkArena ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {tour.name}
                  </h3>

                  <div
                    className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] ${
                      isDarkArena ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      <Calendar className="w-3 h-3 shrink-0" />
                      <span>
                        {formatTournamentDateRange(
                          tour.startDate,
                          tour.endDate,
                          t('home.scheduleTba', 'Schedule TBA'),
                        )}
                      </span>
                    </span>
                    {tour.location && (
                      <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{tour.location}</span>
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              <Link
                to={regOpen ? `/tournaments/${tour.id}?tab=register` : `/tournaments/${tour.id}`}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold shrink-0 inline-flex items-center justify-center whitespace-nowrap transition-colors ${
                  regOpen
                    ? 'bg-[#FF6B00] hover:bg-[#EA580C] text-white'
                    : isDarkArena
                    ? 'bg-white/10 hover:bg-white/15 text-slate-100'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {regOpen ? t('home.register', 'Register') : t('home.view', 'View')}
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
});
