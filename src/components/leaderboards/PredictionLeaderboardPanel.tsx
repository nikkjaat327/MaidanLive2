import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Loader2, Trophy } from 'lucide-react';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { AppImage } from '../common/AppImage.tsx';

type Period = 'weekly' | 'monthly' | 'all';

interface LeaderRow {
  rank: number;
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  correctPicks: number;
  totalResolved: number;
  accuracy: number;
}

export function PredictionLeaderboardPanel() {
  const { isDarkArena } = useCustomerTheme();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const tr = (en: string, hi: string) => (isHi ? hi : en);

  const [period, setPeriod] = useState<Period>('weekly');
  const [loading, setLoading] = useState(true);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [me, setMe] = useState<LeaderRow | null>(null);
  const [totalPolls, setTotalPolls] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    engagementService
      .getPredictionLeaderboard(period)
      .then((res) => {
        if (!active) return;
        setLeaders(res.leaders);
        setMe(res.me);
        setTotalPolls(res.totalPolls);
      })
      .catch(() => {
        if (!active) return;
        setLeaders([]);
        setMe(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  const cardClass = isDarkArena
    ? 'bg-[#0F1623] border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          {([
            ['weekly', tr('Weekly', 'साप्ताहिक')],
            ['monthly', tr('Monthly', 'मासिक')],
            ['all', tr('All-Time', 'सभी समय')],
          ] as Array<[Period, string]>).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setPeriod(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition ${
                period === k
                  ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                  : isDarkArena
                    ? 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          {totalPolls} {tr('resolved polls', 'हल किए गए पोल')}
        </span>
      </div>

      {me && (
        <div className="p-3.5 rounded-2xl border border-[#FF6B00]/40 bg-[#FF6B00]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Flame className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div className="min-w-0">
              <p className={`text-xs font-extrabold ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                {tr('Your Rank', 'आपकी रैंक')}: #{me.rank}
              </p>
              <p className="text-[11px] text-slate-500">
                {me.correctPicks}/{me.totalResolved} {tr('correct', 'सही')} · {me.accuracy}% {tr('accuracy', 'सटीकता')}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FF6B00] text-white text-xs font-extrabold">
            {me.correctPicks} pts
          </span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6B00]" />
        </div>
      ) : leaders.length === 0 ? (
        <div className={`p-8 rounded-2xl border text-center ${cardClass}`}>
          <Trophy className="w-8 h-8 text-[#FF6B00] mx-auto mb-2" />
          <p className="text-sm font-bold">{tr('No resolved predictions yet', 'अभी कोई हल किया गया अनुमान नहीं')}</p>
          <p className="text-xs text-slate-500 mt-1">
            {tr('Vote in live match prediction polls to climb the board!', 'बोर्ड पर ऊपर आने के लिए लाइव मैच पोल में वोट करें!')}
          </p>
        </div>
      ) : (
        <div className={`rounded-2xl border overflow-hidden divide-y ${cardClass} ${isDarkArena ? 'divide-white/10' : 'divide-slate-100'}`}>
          {leaders.map((row) => (
            <Link
              key={row.userId}
              to={row.username ? `/u/${encodeURIComponent(row.username)}` : `/users/${row.userId}`}
              className={`flex items-center justify-between gap-3 px-4 py-3 transition ${
                isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                  row.rank === 1
                    ? 'bg-amber-500 text-white'
                    : row.rank === 2
                      ? 'bg-slate-400 text-white'
                      : row.rank === 3
                        ? 'bg-orange-700 text-white'
                        : isDarkArena ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'
                }`}>
                  {row.rank}
                </span>
                <AppImage
                  src={row.avatarUrl}
                  name={row.name}
                  alt={row.name}
                  variant="avatar"
                  maxWidth={96}
                  showSkeleton={false}
                  className="w-9 h-9 rounded-full shrink-0 text-xs font-bold"
                  fallbackClassName="bg-slate-800 text-white"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{row.name}</p>
                  {row.username && <p className="text-[11px] font-mono text-slate-500 truncate">@{row.username}</p>}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-extrabold text-[#FF6B00]">{row.correctPicks}/{row.totalResolved}</p>
                <p className="text-[11px] text-slate-500">{row.accuracy}%</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
