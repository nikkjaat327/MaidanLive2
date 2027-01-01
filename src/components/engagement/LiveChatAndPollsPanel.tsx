import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart2,
  CheckCircle2,
  Flag,
  MessageCircle,
  Send,
  ShieldAlert,
  Trash2,
  Trophy,
  VolumeX,
} from 'lucide-react';
import { ChatMessageData, PollData, PredictionStreakData } from '../../types/index.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { getSocketClient, retainStreamRoom } from '../../services/socket/socketClient.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { hapticLight } from '../../utils/haptics.ts';
import {
  getSportReactionMeta,
  type FanCheerReaction,
} from './fanReactionMeta.ts';
import type { FanCheerCounts } from './LiveFanCheerBar.tsx';

interface LiveChatAndPollsPanelProps {
  streamId: string;
  chatEnabled?: boolean;
  sport?: string;
}

type ExtendedPoll = PollData & {
  voters?: Array<{ userId: string; optionId: string }>;
  voterUserIds?: string[];
};

const EMPTY_COUNTS: FanCheerCounts = {
  FIRE: 0,
  SIX: 0,
  CLAP: 0,
  TROPHY: 0,
};

export const LiveChatAndPollsPanel = memo(function LiveChatAndPollsPanel({
  streamId,
  chatEnabled = true,
  sport,
}: LiveChatAndPollsPanelProps) {
  const { customerUser, adminUser } = useAuth();
  const { language } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';
  const draftKey = `maidanlive_live_chat_draft_${streamId}`;
  const [activeTab, setActiveTab] = useState<'chat' | 'polls'>('chat');
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [polls, setPolls] = useState<ExtendedPoll[]>([]);
  const [cheerCounts, setCheerCounts] = useState<FanCheerCounts>(EMPTY_COUNTS);
  const [coolingCheer, setCoolingCheer] = useState<FanCheerReaction | null>(null);
  const [chatInput, setChatInput] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem(draftKey) || '';
    } catch {
      return '';
    }
  });
  const [panelLoading, setPanelLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [sending, setSending] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [streak, setStreak] = useState<PredictionStreakData | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resolvedPollsKey = useMemo(
    () => polls.map((p) => `${p.id}:${p.correctOptionId || ''}`).join('|'),
    [polls]
  );

  useEffect(() => {
    if (!customerUser?.id || activeTab !== 'polls') return;
    let active = true;
    engagementService
      .getMyPredictionStreak()
      .then((res) => {
        if (active) setStreak(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [customerUser?.id, activeTab, resolvedPollsKey]);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const lastCheerTapRef = useRef<number>(0);

  // Restore draft when switching streams
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setChatInput(window.localStorage.getItem(draftKey) || '');
    } catch {
      setChatInput('');
    }
  }, [draftKey]);

  // Autosave typed chat draft
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (chatInput.trim()) {
        window.localStorage.setItem(draftKey, chatInput);
      } else {
        window.localStorage.removeItem(draftKey);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [draftKey, chatInput]);

  const reactionMeta = useMemo(() => getSportReactionMeta(sport, isHi), [sport, isHi]);

  const canModerate =
    Boolean(adminUser) &&
    (adminUser?.role === 'SUPER_ADMIN' ||
      adminUser?.role === 'ADMIN' ||
      adminUser?.role === 'MODERATOR' ||
      Boolean(adminUser?.permissions?.moderateChat));

  useEffect(() => {
    let active = true;
    setPanelLoading(true);
    setLoadFailed(false);
    Promise.all([
      engagementService.listChatMessages(streamId),
      engagementService.listPolls(streamId),
    ])
      .then(([msgs, pollList]) => {
        if (!active) return;
        setMessages(msgs);
        setPolls(pollList as ExtendedPoll[]);
        setLoadFailed(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadFailed(true);
      })
      .finally(() => {
        if (active) setPanelLoading(false);
      });

    const socket = getSocketClient();
    const releaseStream = retainStreamRoom(streamId);

    const syncCheers = () => {
      socket.emit('match:get_cheers', { streamId }, (res?: { ok?: boolean; counts?: FanCheerCounts }) => {
        if (active && res?.ok && res.counts) {
          setCheerCounts(res.counts);
        }
      });
    };

    const onChatMessage = (payload: { streamId: string; message: ChatMessageData }) => {
      if (payload?.streamId !== streamId || !payload.message) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === payload.message.id)) return prev;
        return [...prev.slice(-99), payload.message];
      });
    };

    const onChatDeleted = (payload: { streamId: string; messageId: string }) => {
      if (payload?.streamId !== streamId) return;
      setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
    };

    const onPollUpdated = (payload: { streamId: string; poll: ExtendedPoll }) => {
      if (payload?.streamId !== streamId || !payload.poll) return;
      setPolls((prev) => {
        const exists = prev.some((p) => p.id === payload.poll.id);
        if (exists) {
          return prev.map((p) =>
            p.id === payload.poll.id
              ? {
                  ...payload.poll,
                  userVotedOptionId:
                    payload.poll.userVotedOptionId ?? p.userVotedOptionId ?? null,
                }
              : p
          );
        }
        return [payload.poll, ...prev];
      });
    };

    const onCheerUpdate = (payload: { streamId?: string; counts?: FanCheerCounts }) => {
      if (payload?.streamId === streamId && payload.counts) {
        setCheerCounts(payload.counts);
      }
    };

    socket.on('chat:message', onChatMessage);
    socket.on('chat:deleted', onChatDeleted);
    socket.on('poll:updated', onPollUpdated);
    socket.on('match:cheer_burst', onCheerUpdate);
    socket.on('match:cheer_totals', onCheerUpdate);
    syncCheers();
    socket.on('connect', syncCheers);

    return () => {
      active = false;
      releaseStream();
      socket.off('chat:message', onChatMessage);
      socket.off('chat:deleted', onChatDeleted);
      socket.off('poll:updated', onPollUpdated);
      socket.off('match:cheer_burst', onCheerUpdate);
      socket.off('match:cheer_totals', onCheerUpdate);
      socket.off('connect', syncCheers);
    };
  }, [streamId, retryToken]);

  useEffect(() => {
    if (chatScrollRef.current && activeTab === 'chat') {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages.length, activeTab]);

  function handleQuickReaction(reaction: FanCheerReaction) {
    const now = Date.now();
    if (now - lastCheerTapRef.current < 220) return;
    lastCheerTapRef.current = now;
    hapticLight();
    setCoolingCheer(reaction);
    window.setTimeout(() => setCoolingCheer((cur) => (cur === reaction ? null : cur)), 200);

    const socket = getSocketClient();
    socket.emit('match:cheer', { streamId, reaction }, (res?: { ok?: boolean; counts?: FanCheerCounts }) => {
      if (res?.ok && res.counts) {
        setCheerCounts(res.counts);
      }
    });
  }

  async function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    try {
      setSending(true);
      setChatError(null);
      await engagementService.sendChatMessage(streamId, text, !customerUser && Boolean(adminUser));
      setChatInput('');
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
    } catch (err) {
      setChatError(extractApiError(err, isHi ? 'चैट संदेश भेजने में समस्या आई।' : 'Unable to send chat message.'));
    } finally {
      setSending(false);
    }
  }

  async function handleReportMessage(msgId: string) {
    if (!customerUser) {
      setChatError(isHi ? 'रिपोर्ट करने के लिए कृपया साइन इन करें।' : 'Sign in to report abusive chat messages.');
      return;
    }
    try {
      setChatError(null);
      await engagementService.reportChatMessage(msgId, 'Inappropriate content');
      setNotice(isHi ? 'संदेश मॉडरेटर को रिपोर्ट किया गया।' : 'Message flagged for moderators.');
      window.setTimeout(() => setNotice(null), 2500);
    } catch (err) {
      setChatError(extractApiError(err, isHi ? 'रिपोर्ट करने में विफल।' : 'Could not report message.'));
    }
  }

  async function handleDeleteMessage(msgId: string) {
    try {
      await engagementService.deleteChatMessage(msgId);
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
    } catch (err) {
      setChatError(extractApiError(err, isHi ? 'संदेश हटाने में विफल।' : 'Failed to delete message.'));
    }
  }

  async function handleMuteUser(userId: string, userName: string) {
    try {
      await engagementService.muteChatUser(userId, {
        minutes: 60,
        reason: 'Moderated from live match chat',
      });
      setNotice(isHi ? `${userName} को 60 मिनट के लिए म्यूट किया गया।` : `${userName} muted for 60 minutes.`);
      window.setTimeout(() => setNotice(null), 2500);
    } catch (err) {
      setChatError(extractApiError(err, isHi ? 'यूज़र म्यूट करने में विफल।' : 'Failed to mute user.'));
    }
  }

  async function handleVote(pollId: string, optionId: string) {
    if (!customerUser) {
      setChatError(isHi ? 'लाइव पोल में वोट करने के लिए साइन इन करें।' : 'Please sign in to vote in live match polls.');
      return;
    }
    try {
      setVotingId(pollId);
      setChatError(null);
      const updated = await engagementService.votePoll(pollId, optionId);
      setPolls((prev) => prev.map((p) => (p.id === updated.id ? (updated as ExtendedPoll) : p)));
    } catch (err) {
      setChatError(extractApiError(err, isHi ? 'वोट दर्ज नहीं हो सका।' : 'Unable to submit vote.'));
    } finally {
      setVotingId(null);
    }
  }

  const openPollCount = polls.filter((p) => p.status === 'OPEN').length;

  return (
    <div
      className={`border rounded-xl overflow-hidden flex flex-col ${
        isDarkArena
          ? 'bg-[#121927] border-white/10'
          : 'bg-white border-slate-200'
      }`}
    >
      {/* Header Tabs */}
      <div
        className={`px-3.5 sm:px-4 py-2.5 border-b flex items-center justify-between gap-2 ${
          isDarkArena
            ? 'border-white/10 bg-[#0D1420]'
            : 'border-slate-200 bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={activeTab === 'chat'}
            onClick={() => setActiveTab('chat')}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-[#FF6B00] text-white'
                : isDarkArena
                  ? 'text-slate-300 hover:bg-white/10'
                  : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{isHi ? 'लाइव चैट' : 'Live Chat'}</span>
            <span className="font-mono text-[10px] opacity-85">({messages.length})</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'polls'}
            onClick={() => setActiveTab('polls')}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'polls'
                ? 'bg-[#FF6B00] text-white'
                : isDarkArena
                  ? 'text-slate-300 hover:bg-white/10'
                  : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>{isHi ? 'लाइव पोल' : 'Live Polls'}</span>
            {openPollCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px]">
                {openPollCount}
              </span>
            )}
          </button>
        </div>
        {canModerate && (
          <Link
            to="/admin/moderation"
            className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
              isDarkArena ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            <span>{isHi ? 'मॉडरेशन' : 'Moderation'}</span>
          </Link>
        )}
      </div>

      {chatError && (
        <div
          className={`mx-3 mt-3 p-2.5 rounded-lg border text-xs ${
            isDarkArena
              ? 'bg-red-500/15 border-red-400/30 text-red-200'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {chatError}
        </div>
      )}
      {notice && (
        <div
          className={`mx-3 mt-3 p-2.5 rounded-lg border text-xs ${
            isDarkArena
              ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice}
        </div>
      )}

      {activeTab === 'chat' ? (
        <>
          <div
            ref={chatScrollRef}
            className={`p-3.5 space-y-2.5 h-72 overflow-y-auto ${
              isDarkArena ? 'bg-[#121927]' : 'bg-white'
            }`}
          >
            {!chatEnabled ? (
              <div
                className={`h-full flex items-center justify-center text-xs text-center px-4 ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isHi
                  ? 'आयोजक ने इस मैच के लिए लाइव चैट बंद कर दी है।'
                  : 'Live chat has been disabled by the broadcast organizer for this match.'}
              </div>
            ) : panelLoading && messages.length === 0 ? (
              <div className="space-y-3 py-2" aria-busy="true">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2 animate-pulse">
                    <div
                      className={`h-3 w-20 rounded ${isDarkArena ? 'bg-white/10' : 'bg-slate-200'}`}
                    />
                    <div
                      className={`h-3 flex-1 rounded ${isDarkArena ? 'bg-white/5' : 'bg-slate-100'}`}
                    />
                  </div>
                ))}
              </div>
            ) : loadFailed && messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-2.5 text-center px-4">
                <p className={`text-xs ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                  {isHi ? 'लाइव चैट लोड नहीं हो सकी।' : 'Unable to load live chat right now.'}
                </p>
                <button
                  type="button"
                  onClick={() => setRetryToken((n) => n + 1)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA580C] cursor-pointer"
                >
                  {isHi ? 'पुनः प्रयास करें' : 'Retry'}
                </button>
              </div>
            ) : messages.length === 0 ? (
              <div
                className={`h-full flex items-center justify-center text-xs text-center px-4 ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isHi
                  ? 'अभी कोई चैट संदेश नहीं है। अपनी टीम के लिए चीयर करें!'
                  : 'No chat messages yet. Say hello or cheer for your team!'}
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`group flex items-start justify-between gap-2 text-xs py-1 border-b last:border-0 ${
                    isDarkArena ? 'border-white/5' : 'border-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`font-semibold mr-1.5 ${
                        m.userRole !== 'USER'
                          ? isDarkArena
                            ? 'text-emerald-400'
                            : 'text-emerald-700'
                          : isDarkArena
                            ? 'text-white'
                            : 'text-slate-900'
                      }`}
                    >
                      {m.userName}
                      {m.userRole !== 'USER' ? (isHi ? ' (स्टाफ)' : ' (Staff)') : ''}:
                    </span>
                    <span className={`break-words ${isDarkArena ? 'text-slate-300' : 'text-slate-700'}`}>
                      {m.message}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    {customerUser && m.userId !== customerUser.id && (
                      <button
                        type="button"
                        onClick={() => handleReportMessage(m.id)}
                        title={isHi ? 'संदेश रिपोर्ट करें' : 'Report message'}
                        className="p-1 text-slate-400 hover:text-red-500 rounded cursor-pointer"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    )}
                    {canModerate && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleMuteUser(m.userId, m.userName)}
                          title={isHi ? 'यूज़र को 60 मिनट के लिए म्यूट करें' : 'Mute user for 60m'}
                          className="p-1 text-slate-400 hover:text-amber-500 rounded cursor-pointer"
                        >
                          <VolumeX className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(m.id)}
                          title={isHi ? 'संदेश हटाएं' : 'Delete message'}
                          className="p-1 text-slate-400 hover:text-red-500 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* One-Tap Sport-Specific Match Reactions beside Chat */}
          <div
            data-chat-quick-reactions="true"
            className={`px-3 py-2 border-t flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
              isDarkArena
                ? 'border-white/10 bg-[#0D1420]'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <span
              className={`text-[11px] font-bold uppercase tracking-wide shrink-0 mr-1 ${
                isDarkArena ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isHi ? 'त्वरित रिएक्शन:' : 'Quick Cheer:'}
            </span>
            {reactionMeta.map((item) => {
              const count = cheerCounts[item.key] || 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleQuickReaction(item.key)}
                  aria-label={isHi ? `${item.label} रिएक्शन भेजें` : `Send ${item.label} reaction`}
                  className={`min-h-[34px] shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-transform cursor-pointer active:scale-95 ${
                    coolingCheer === item.key
                      ? 'scale-105 border-[#FF6B00] bg-[#FF6B00]/15 text-[#FF6B00]'
                      : isDarkArena
                        ? 'bg-white/5 border-white/10 text-slate-100 hover:border-[#FF6B00]/50'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-orange-300 hover:bg-orange-50'
                  }`}
                >
                  <span aria-hidden="true">{item.emoji}</span>
                  <span>{item.label}</span>
                  {count > 0 && (
                    <span
                      className={`font-mono tabular-nums text-[10px] ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {chatEnabled && (
            <div
              className={`sticky bottom-0 z-10 p-3 border-t ${
                isDarkArena
                  ? 'border-white/10 bg-[#0D1420]'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              {customerUser || adminUser ? (
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={400}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={isHi ? 'लाइव मैच चैट में संदेश लिखें...' : 'Send a message to match chat...'}
                    className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${
                      isDarkArena
                        ? 'bg-[#121927] border-white/15 text-white placeholder:text-slate-400'
                        : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={sending || !chatInput.trim()}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#FF6B00] hover:bg-[#EA580C] rounded-lg disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isHi ? 'भेजें' : 'Send'}</span>
                  </button>
                </form>
              ) : (
                <div
                  className={`flex items-center justify-between gap-2 text-xs ${
                    isDarkArena ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <span>{isHi ? 'लाइव मैच चैट में जुड़ने के लिए साइन इन करें।' : 'Sign in to join the live match conversation.'}</span>
                  <Link
                    to="/login"
                    className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white font-semibold hover:bg-[#EA580C] shrink-0"
                  >
                    {isHi ? 'लॉग इन' : 'Sign In'}
                  </Link>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div
          className={`p-3.5 space-y-3 h-80 overflow-y-auto ${
            isDarkArena ? 'bg-[#121927]' : 'bg-white'
          }`}
        >
          {panelLoading && polls.length === 0 ? (
            <div className="space-y-3 py-2 animate-pulse">
              <div className={`h-24 rounded-xl ${isDarkArena ? 'bg-white/5' : 'bg-slate-100'}`} />
              <div className={`h-24 rounded-xl ${isDarkArena ? 'bg-white/5' : 'bg-slate-100'}`} />
            </div>
          ) : loadFailed && polls.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-2.5 text-center">
              <p className={`text-xs ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                {isHi ? 'पोल लोड नहीं हो सके।' : 'Unable to load match polls.'}
              </p>
              <button
                type="button"
                onClick={() => setRetryToken((n) => n + 1)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA580C] cursor-pointer"
              >
                {isHi ? 'पुनः प्रयास करें' : 'Retry'}
              </button>
            </div>
          ) : polls.length === 0 ? (
            <div
              className={`h-full flex items-center justify-center text-xs text-center ${
                isDarkArena ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isHi ? 'अभी कोई लाइव मैच पोल नहीं बनाया गया है।' : 'No live match polls created yet.'}
            </div>
          ) : (
            <>
              {streak && streak.totalResolved > 0 && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                    isDarkArena
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {streak.currentStreak > 0
                      ? isHi
                        ? `${streak.currentStreak} लगातार सही · ${streak.correctPicks}/${streak.totalResolved} अनुमान सही`
                        : `${streak.currentStreak} win streak · ${streak.correctPicks}/${streak.totalResolved} picks right`
                      : isHi
                      ? `${streak.correctPicks}/${streak.totalResolved} अनुमान सही`
                      : `${streak.correctPicks}/${streak.totalResolved} picks right`}
                  </span>
                </div>
              )}
              {polls.map((poll) => {
                const myVote =
                  poll.userVotedOptionId ||
                  poll.voters?.find((v) => v.userId === customerUser?.id)?.optionId ||
                  null;
                const isClosed = poll.status === 'CLOSED';
                const hasWinner = Boolean(poll.correctOptionId);
                const showResults = Boolean(myVote) || isClosed || hasWinner;

                return (
                  <div
                    key={poll.id}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      isDarkArena
                        ? 'border-white/10 bg-[#0D1420]'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs sm:text-sm font-bold ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {poll.question}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0 ${
                          hasWinner
                            ? isDarkArena
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-emerald-100 text-emerald-800'
                            : isClosed
                            ? isDarkArena
                              ? 'bg-white/10 text-slate-300'
                              : 'bg-slate-200 text-slate-700'
                            : isDarkArena
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {hasWinner
                          ? isHi
                            ? 'नतीजा घोषित'
                            : 'RESOLVED'
                          : isClosed
                          ? isHi
                            ? 'बंद'
                            : 'CLOSED'
                          : isHi
                          ? 'खुला'
                          : 'OPEN'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {poll.options.map((opt) => {
                        const pct =
                          poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                        const isMyPick = myVote === opt.id;
                        const isWinner = hasWinner && poll.correctOptionId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={showResults || votingId === poll.id}
                            onClick={() => handleVote(poll.id, opt.id)}
                            className={`relative w-full text-left px-3 py-2 rounded-lg border text-xs overflow-hidden transition-colors cursor-pointer disabled:cursor-default ${
                              isWinner
                                ? isDarkArena
                                  ? 'border-emerald-400 bg-emerald-500/15'
                                  : 'border-emerald-600 bg-emerald-50'
                                : isMyPick
                                ? isDarkArena
                                  ? 'border-emerald-400 bg-emerald-500/15'
                                  : 'border-emerald-600 bg-emerald-50/70'
                                : isDarkArena
                                  ? 'border-white/10 bg-white/5 hover:border-white/25'
                                  : 'border-slate-200 bg-white hover:border-slate-300 disabled:hover:border-slate-200'
                            }`}
                          >
                            {showResults && (
                              <div
                                className={`absolute inset-y-0 left-0 ${
                                  isWinner || isMyPick
                                    ? 'bg-emerald-500/20'
                                    : isDarkArena
                                      ? 'bg-white/10'
                                      : 'bg-slate-200/60'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            )}
                            <div className="relative flex items-center justify-between gap-2">
                              <span
                                className={`font-semibold inline-flex items-center gap-1.5 ${
                                  isDarkArena ? 'text-slate-100' : 'text-slate-900'
                                }`}
                              >
                                {isWinner ? (
                                  <Trophy className="w-3.5 h-3.5 text-emerald-500" />
                                ) : isMyPick ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                ) : null}
                                <span>{opt.label}</span>
                              </span>
                              {showResults && (
                                <span
                                  className={`font-mono text-[11px] font-bold tabular-nums ${
                                    isWinner
                                      ? isDarkArena
                                        ? 'text-emerald-300'
                                        : 'text-emerald-800'
                                      : isDarkArena
                                      ? 'text-slate-200'
                                      : 'text-slate-700'
                                  }`}
                                >
                                  {pct}% ({opt.votes})
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <p
                      className={`text-[11px] font-mono tabular-nums ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {poll.totalVotes} {isHi ? 'वोट' : `vote${poll.totalVotes === 1 ? '' : 's'}`}
                      {hasWinner && myVote
                        ? myVote === poll.correctOptionId
                          ? isHi
                            ? ' · सही अनुमान!'
                            : ' · Correct pick!'
                          : isHi
                          ? ' · चूक गए'
                          : ' · Missed'
                        : myVote
                        ? isHi
                          ? ' · वोट दर्ज हुआ'
                          : ' · Vote recorded'
                        : !isClosed && !customerUser
                          ? isHi
                            ? ' · वोट करने के लिए साइन इन करें'
                            : ' · Sign in to vote'
                          : ''}
                    </p>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
});
