import React from 'react';
import { MessageSquare, Share2 } from 'lucide-react';
import { ScoreHistoryItem } from '../../types/index.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import {
  formatCommentaryCategoryLabel,
  normalizeCommentaryCategory,
} from '../../utils/commentaryFeed.ts';

interface LiveCommentaryFeedProps {
  history: ScoreHistoryItem[];
  onOpenChat?: () => void;
  onOpenStatusCard?: () => void;
}

export function LiveCommentaryFeed({
  history,
  onOpenChat,
  onOpenStatusCard,
}: LiveCommentaryFeedProps) {
  const { isDarkArena } = useCustomerTheme();
  const { language } = useLanguage();
  const isHi = language === 'hi';

  return (
    <div
      className={`border rounded-xl overflow-hidden ${
        isDarkArena
          ? 'bg-[#121927] border-white/10'
          : 'bg-white border-slate-200'
      }`}
    >
      <div
        className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${
          isDarkArena ? 'border-white/10' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-[#FF6B00] shrink-0" />
          <h2
            className={`font-display text-sm font-bold truncate ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            {isHi ? 'लाइव कमेंट्री और मैच टाइमलाइन' : 'Live Commentary & Match Timeline'}
          </h2>
        </div>
        <span
          className={`text-xs font-mono tabular-nums shrink-0 ${
            isDarkArena ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {history.length} {isHi ? 'अपडेट' : history.length === 1 ? 'update' : 'updates'}
        </span>
      </div>

      {history.length === 0 ? (
        <div className="p-6 text-center space-y-3">
          <p
            className={`text-sm font-semibold ${
              isDarkArena ? 'text-slate-100' : 'text-slate-800'
            }`}
          >
            {isHi ? 'कमेंट्री जल्द शुरू होगी' : 'Live commentary hasn’t started yet'}
          </p>
          <p
            className={`text-xs max-w-md mx-auto leading-relaxed ${
              isDarkArena ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {isHi
              ? 'मैच के विकेट, गोल, रेड और हर स्कोर अपडेट यहाँ रियल-टाइम में दिखेंगे।'
              : 'Wickets, goals, raids, and score updates will stream here in real time.'}
          </p>
          {(onOpenChat || onOpenStatusCard) && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {onOpenChat && (
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{isHi ? 'लाइव चैट खोलें' : 'Join Live Chat'}</span>
                </button>
              )}
              {onOpenStatusCard && (
                <button
                  type="button"
                  onClick={onOpenStatusCard}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    isDarkArena
                      ? 'bg-white/5 border-white/15 text-slate-100 hover:bg-white/10'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>{isHi ? 'स्टेटस कार्ड बनाएं' : 'Create Status Card'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div
          className={`divide-y max-h-[420px] overflow-y-auto ${
            isDarkArena ? 'divide-white/10' : 'divide-slate-100'
          }`}
        >
          {history.map((item) => {
            const isCommentary = item.entryType === 'COMMENTARY';
            const isResult = item.entryType === 'RESULT';
            const isCorrection = item.entryType === 'CORRECTION';
            const commentaryCategory = isCommentary
              ? normalizeCommentaryCategory(
                  (typeof item.details?.commentaryCategory === 'string' &&
                    item.details.commentaryCategory) ||
                    item.eventType
                )
              : null;
            return (
              <div
                key={item._id}
                className={`px-4 py-3 flex items-start justify-between gap-3 text-xs ${
                  isCommentary
                    ? commentaryCategory === 'HIGHLIGHT'
                      ? isDarkArena
                        ? 'bg-amber-500/10'
                        : 'bg-amber-50/50'
                      : commentaryCategory === 'UPDATE'
                        ? isDarkArena
                          ? 'bg-sky-500/10'
                          : 'bg-sky-50/50'
                        : isDarkArena
                          ? 'bg-emerald-500/10'
                          : 'bg-emerald-50/50'
                    : isResult
                      ? isDarkArena
                        ? 'bg-amber-500/15'
                        : 'bg-amber-50/80'
                      : isCorrection
                        ? isDarkArena
                          ? 'bg-sky-500/15'
                          : 'bg-sky-50/70'
                        : item.reverted
                          ? 'opacity-50 line-through'
                          : ''
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`font-medium break-words leading-relaxed ${
                      isDarkArena ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {isCommentary && commentaryCategory && (
                      <span
                        className={`font-bold mr-1.5 uppercase ${
                          commentaryCategory === 'HIGHLIGHT'
                            ? isDarkArena
                              ? 'text-amber-300'
                              : 'text-amber-700'
                            : commentaryCategory === 'UPDATE'
                              ? isDarkArena
                                ? 'text-sky-300'
                                : 'text-sky-700'
                              : isDarkArena
                                ? 'text-emerald-300'
                                : 'text-emerald-700'
                        }`}
                      >
                        {formatCommentaryCategoryLabel(commentaryCategory)}
                      </span>
                    )}
                    {isResult && (
                      <span
                        className={`font-bold mr-1.5 ${
                          isDarkArena ? 'text-amber-300' : 'text-amber-800'
                        }`}
                      >
                        {isHi ? 'आधिकारिक परिणाम' : 'OFFICIAL RESULT'}
                      </span>
                    )}
                    {isCorrection && (
                      <span
                        className={`font-bold mr-1.5 ${
                          isDarkArena ? 'text-sky-300' : 'text-sky-800'
                        }`}
                      >
                        {isHi ? 'सुधार' : 'CORRECTION'}
                      </span>
                    )}
                    {item.action}
                  </p>
                  <p
                    className={`text-[11px] mt-0.5 font-mono tabular-nums ${
                      isDarkArena ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </p>
                </div>
                <span
                  className={`font-mono tabular-nums font-bold shrink-0 px-2 py-0.5 rounded ${
                    isDarkArena
                      ? 'bg-white/10 text-white'
                      : 'bg-slate-100 text-slate-900'
                  }`}
                >
                  {item.updatedScore?.teamAScore ?? 0} - {item.updatedScore?.teamBScore ?? 0}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
