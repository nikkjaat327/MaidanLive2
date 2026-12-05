import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Send,
  Share2,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { SharePlayerProfileModal } from '../../components/players/SharePlayerProfileModal.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useVerifiedPlayerDetailQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function VerifiedPlayerProfilePage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { identifier = '' } = useParams();
  const isOnline = useOnlineStatus();
  const playerQuery = useVerifiedPlayerDetailQuery(identifier);
  const player = playerQuery.data || null;
  const loading = playerQuery.isLoading && !player;
  const error = playerQuery.isError
    ? extractApiError(
        playerQuery.error,
        isHi ? 'सत्यापित खिलाड़ी प्रोफ़ाइल नहीं मिली।' : 'Verified player profile not found.'
      )
    : null;
  const [shareOpen, setShareOpen] = useState(false);
  const [chatShareOpen, setChatShareOpen] = useState(false);

  useScrollRestoration(`verified-player-${identifier}`, { ready: !loading });

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <Link
          to="/players"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          {isHi ? 'खिलाड़ी निर्देशिका पर वापस जाएं' : 'Back to Players Directory'}
        </Link>
        {!isOnline && !player ? (
          <OfflineState onRetry={() => void playerQuery.refetch()} />
        ) : (
          <ErrorState
            title={isHi ? 'सत्यापित प्रोफ़ाइल उपलब्ध नहीं है' : 'Verified profile unavailable'}
            message={error || (isHi ? 'खिलाड़ी प्रोफ़ाइल नहीं मिली।' : 'Player profile not found.')}
            onRetry={() => void playerQuery.refetch()}
          />
        )}
      </div>
    );
  }

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/players"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          {isHi ? 'खिलाड़ियों पर वापस' : 'Back to Players'}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setChatShareOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-orange-50 border border-orange-200 hover:bg-orange-100 text-[#EA580C] text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{isHi ? 'चैट में भेजें' : 'Send in Chat'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>{isHi ? 'प्लेयर कार्ड और QR शेयर करें' : 'Share Player Card & QR'}</span>
          </button>
        </div>
      </div>

      {/* Hero Identity Card */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <TeamAvatar
            name={player.fullName}
            logoUrl={resolveApiMediaUrl(player.profilePhotoUrl)}
            size="lg"
            variant="player"
            fallbackMode="placeholder"
          />

          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {player.uniquePlayerId && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-mono text-xs font-bold tabular-nums">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  {player.uniquePlayerId}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                {isHi ? 'सत्यापित MaidanLive खिलाड़ी' : 'Verified MaidanLive Athlete'}
              </span>
              {player.isMinor && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  {isHi ? `युवा खिलाड़ी (${player.ageGroupLabel})` : `Youth Athlete (${player.ageGroupLabel})`}
                </span>
              )}
              {player.availabilityStatus && player.availabilityStatus !== 'NONE' && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold ${
                    player.availabilityStatus === 'OPEN_TO_JOIN'
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  }`}
                >
                  {player.availabilityStatus === 'OPEN_TO_JOIN'
                    ? isHi
                      ? 'टीम से जुड़ने के लिए उपलब्ध'
                      : 'Open to Join Team'
                    : isHi
                      ? 'ट्रायल्स की तलाश में'
                      : 'Looking for Trials'}
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight truncate">
              {player.fullName}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
              <span>{player.gender}</span>
              {(player.city || player.state || player.country) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  {[player.city, player.state, player.country].filter(Boolean).join(', ')}
                </span>
              )}
              {player.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  {player.email}
                </span>
              )}
              {player.mobileNumber && (
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Phone className="w-4 h-4 text-emerald-400" />
                  {player.mobileNumber}
                </span>
              )}
            </div>
            {player.availabilityStatus &&
              player.availabilityStatus !== 'NONE' &&
              player.availabilityNote && (
                <p className="text-xs text-emerald-200/95 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 inline-block">
                  {player.availabilityNote}
                </p>
              )}
          </div>
        </div>
      </section>

      {player.isMinor && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-sky-900 flex items-center gap-2.5">
          <Shield className="w-4 h-4 text-sky-600 shrink-0" />
          <span>
            {isHi
              ? 'नाबालिग सुरक्षा सक्रिय: सार्वजनिक युवा प्रोफ़ाइल पर संपर्क नंबर, ईमेल और घर का पता स्वतः छिपाया जाता है।'
              : 'Minor Protection Active: Contact numbers, email, and residential address are automatically hidden on public youth profiles.'}
          </span>
        </div>
      )}

      {/* Multi-Sport Profiles */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900">
          {isHi ? 'पंजीकृत खेल और खेलने का प्रोफ़ाइल' : 'Registered Sports & Playing Profile'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {player.sports.map((sp, index) => (
            <div
              key={`${sp.sportName}-${index}`}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {sp.sportName}
                </h3>
                {sp.jerseyNumber && (
                  <span className="px-2.5 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold tabular-nums">
                    #{sp.jerseyNumber}
                  </span>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                {sp.playingRole && (
                  <div>
                    <dt className="text-xs text-slate-500">{isHi ? 'खेलने की भूमिका' : 'Playing Role'}</dt>
                    <dd className="font-semibold text-slate-800">{sp.playingRole}</dd>
                  </div>
                )}
                {sp.playingPosition && (
                  <div>
                    <dt className="text-xs text-slate-500">{isHi ? 'स्थिति' : 'Position'}</dt>
                    <dd className="font-semibold text-slate-800">{sp.playingPosition}</dd>
                  </div>
                )}
                {sp.battingStyle && (
                  <div>
                    <dt className="text-xs text-slate-500">{isHi ? 'बल्लेबाज़ी शैली' : 'Batting Style'}</dt>
                    <dd className="font-semibold text-slate-800">{sp.battingStyle}</dd>
                  </div>
                )}
                {sp.bowlingStyle && (
                  <div>
                    <dt className="text-xs text-slate-500">{isHi ? 'गेंदबाज़ी शैली' : 'Bowling Style'}</dt>
                    <dd className="font-semibold text-slate-800">{sp.bowlingStyle}</dd>
                  </div>
                )}
                {sp.preferredFoot && (
                  <div>
                    <dt className="text-xs text-slate-500">{isHi ? 'पसंदीदा पैर' : 'Preferred Foot'}</dt>
                    <dd className="font-semibold text-slate-800">{sp.preferredFoot}</dd>
                  </div>
                )}
                {sp.experienceLevel && (
                  <div>
                    <dt className="text-xs text-slate-500">{isHi ? 'अनुभव' : 'Experience'}</dt>
                    <dd className="font-semibold text-slate-800">{sp.experienceLevel}</dd>
                  </div>
                )}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Achievements ONLY */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {isHi
              ? `सत्यापित उपलब्धियाँ (${player.verifiedAchievements.length})`
              : `Verified Achievements (${player.verifiedAchievements.length})`}
          </h2>
          <span className="text-xs text-slate-500">
            {isHi ? 'MaidanLive समीक्षा टीम द्वारा प्रमाणित' : 'Proof-verified by MaidanLive Review Team'}
          </span>
        </div>

        {player.verifiedAchievements.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            {isHi
              ? 'इस प्रोफ़ाइल पर अभी तक कोई सत्यापित उपलब्धि प्रकाशित नहीं हुई है।'
              : 'No verified achievements have been published on this profile yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {player.verifiedAchievements.map((ach) => (
              <div
                key={ach.id}
                className="bg-white border border-amber-200 rounded-xl p-5 space-y-2 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                    <Award className="w-3.5 h-3.5" />
                    {ach.level}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isHi ? 'सत्यापित' : 'Verified'} · <span className="tabular-nums">{ach.year}</span>
                  </span>
                </div>
                <h3 className="font-semibold text-slate-900 text-base">{ach.title}</h3>
                <p className="text-xs font-medium text-slate-600">
                  {ach.sportName}
                  {ach.organizationOrTournament ? ` · ${ach.organizationOrTournament}` : ''}
                </p>
                {ach.description && (
                  <p className="text-xs text-slate-500 leading-relaxed">{ach.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Linked Academies */}
      {player.linkedAcademies.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {isHi ? 'अकादमी संबद्धताएं' : 'Academy Affiliations'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {player.linkedAcademies.map((ac) => (
              <Link
                key={ac.id}
                to={`/academies/${ac.id}`}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5 hover:border-emerald-400 transition-colors"
              >
                <div className="w-11 h-11 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 truncate">{ac.name}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {[ac.city, ac.state].filter(Boolean).join(', ')}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SharePlayerProfileModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        player={player}
      />

      <ShareContentModal
        open={chatShareOpen}
        onClose={() => setChatShareOpen(false)}
        payload={{
          mode: 'player',
          playerProfileId: player.id,
          uniquePlayerId: player.uniquePlayerId || player.id,
          fullName: player.fullName,
        }}
      />
    </div>
  );
}
