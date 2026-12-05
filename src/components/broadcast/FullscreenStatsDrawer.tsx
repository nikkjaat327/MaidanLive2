import { useState } from 'react';
import { BarChart3, Clock, MessageCircle, X } from 'lucide-react';
import type { LiveScoreData, LiveStreamData, ScoreHistoryItem } from '../../types/index.ts';
import { LiveCommentaryFeed } from './LiveCommentaryFeed.tsx';
import { LiveChatAndPollsPanel } from '../engagement/LiveChatAndPollsPanel.tsx';
import { ScoreboardSummary } from '../scoreboard/ScoreboardSummary.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

interface FullscreenStatsDrawerProps {
  open: boolean;
  onClose: () => void;
  stream: LiveStreamData;
  score: LiveScoreData | null;
  history: ScoreHistoryItem[];
  chatEnabled?: boolean;
}

type DrawerTab = 'timeline' | 'summary' | 'chat';

export function FullscreenStatsDrawer({
  open,
  onClose,
  stream,
  score,
  history,
  chatEnabled = true,
}: FullscreenStatsDrawerProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [tab, setTab] = useState<DrawerTab>('timeline');

  if (!open) return null;

  return (
    <div
      data-fullscreen-stats-drawer="true"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className="absolute inset-0 z-45 bg-black/45 flex justify-end"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        aria-label={isHi ? 'लाइव मैच आँकड़े और चैट' : 'Live Match Stats and Chat'}
        className="w-[310px] sm:w-[375px] max-w-[90vw] h-full bg-slate-950/95 backdrop-blur-md border-l border-white/15 text-white shadow-2xl flex flex-col safe-pt safe-pb"
      >
        <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#EA580C]" />
            <h2 className="font-display text-xs sm:text-sm font-bold tracking-wide">
              {isHi ? 'मैच सेंटर' : 'Match Center'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isHi ? 'मैच आँकड़े बंद करें' : 'Close match stats drawer'}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 py-2 border-b border-white/10 grid grid-cols-3 gap-1.5 bg-slate-900/60">
          {[
            { id: 'timeline' as const, label: isHi ? 'टाइमलाइन' : 'Timeline', icon: Clock },
            { id: 'summary' as const, label: isHi ? 'स्कोरकार्ड' : 'Scorecard', icon: BarChart3 },
            { id: 'chat' as const, label: isHi ? 'लाइव चैट' : 'Live Chat', icon: MessageCircle },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#EA580C] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 sidebar-neon-scroll">
          {tab === 'timeline' && (
            <div className="space-y-2">
              {history.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  {isHi ? 'लाइव बॉल-बाय-बॉल और मैच घटनाएं यहां दिखेंगी।' : 'Live ball-by-ball / match events will appear here.'}
                </p>
              ) : (
                <LiveCommentaryFeed history={history.slice(0, 30)} />
              )}
            </div>
          )}

          {tab === 'summary' && (
            <div className="space-y-3">
              <ScoreboardSummary stream={stream} score={score} variant="detail" />
            </div>
          )}

          {tab === 'chat' && (
            <div className="text-slate-900">
              <LiveChatAndPollsPanel
                streamId={stream.id}
                chatEnabled={chatEnabled}
                sport={stream.gameName}
              />
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
