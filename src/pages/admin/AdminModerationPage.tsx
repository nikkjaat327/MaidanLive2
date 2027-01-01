import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  BarChart2,
  CheckCircle2,
  EyeOff,
  FileCheck2,
  Flag,
  MessageSquareWarning,
  Plus,
  ShieldAlert,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ChatMessageData, LiveStreamData, PollData } from '../../types/index.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { liveStreamService } from '../../services/liveStream/liveStreamService.ts';
import {
  communityService,
  type AdminHuddleItem,
  type ContentReportItem,
  type SocialPostData,
} from '../../services/community/communityService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { resolveVideoPosterUrl } from '../../utils/mediaProcessing.ts';
import { getSocketClient, retainCommunityRoom } from '../../services/socket/socketClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import {
  getStickyMatchId,
  resolveStickyOrPreferredMatch,
  setStickyMatchId,
  subscribeStickyMatchId,
} from '../../utils/activeMatchSelection.ts';
import { notifyAdminPendingChanged } from '../../utils/adminPendingEvents.ts';
import { useAdminPendingCounts } from '../../hooks/useAdminPendingCounts.ts';

export function AdminModerationPage() {
  const [flaggedMessages, setFlaggedMessages] = useState<ChatMessageData[]>([]);
  const [recentMessages, setRecentMessages] = useState<ChatMessageData[]>([]);
  const [mutedUsers, setMutedUsers] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      chatMutedUntil?: string;
      chatMutedReason?: string;
    }>
  >([]);
  const [streams, setStreams] = useState<LiveStreamData[]>([]);
  const [selectedStreamId, setSelectedStreamId] = useState(() => getStickyMatchId());
  const [polls, setPolls] = useState<PollData[]>([]);

  // Create Poll form
  const [question, setQuestion] = useState('');
  const [optionsText, setOptionsText] = useState('Team A\nTeam B');
  const [creatingPoll, setCreatingPoll] = useState(false);

  const [socialReports, setSocialReports] = useState<ContentReportItem[]>([]);
  const [socialStatusFilter, setSocialStatusFilter] = useState<string>('OPEN');
  const [socialBusyId, setSocialBusyId] = useState<string | null>(null);
  const pendingCounts = useAdminPendingCounts();

  const [socialPosts, setSocialPosts] = useState<SocialPostData[]>([]);
  const [socialHuddles, setSocialHuddles] = useState<AdminHuddleItem[]>([]);
  const [contentTab, setContentTab] = useState<'posts' | 'huddles'>('posts');
  const [postBusyId, setPostBusyId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<{ type: 'post' | 'huddle'; id: string } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadModeration = useCallback(async () => {
    try {
      setError(null);
      const [queue, allStreams] = await Promise.all([
        engagementService.getChatModerationQueue(),
        liveStreamService.listStreams(),
      ]);
      setFlaggedMessages(queue.flaggedMessages || []);
      setRecentMessages(queue.recentMessages || []);
      setMutedUsers(queue.mutedUsers || []);
      setStreams(allStreams);
      if (allStreams.length > 0) {
        setSelectedStreamId((prev) => {
          const resolved = resolveStickyOrPreferredMatch(
            prev && allStreams.some((s) => s.id === prev) ? prev : undefined,
            allStreams
          );
          if (resolved) setStickyMatchId(resolved);
          return resolved;
        });
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load chat moderation queue.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPolls = useCallback(async (streamId: string) => {
    if (!streamId) return;
    try {
      const list = await engagementService.listPolls(streamId);
      setPolls(list);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load live polls.'));
    }
  }, []);

  const loadSocialReports = useCallback(async (statusFilter = socialStatusFilter) => {
    try {
      const list = await communityService.listAdminSocialReports({ status: statusFilter });
      setSocialReports(list);
    } catch {
      // Keep non-blocking if user only has match chat perm
    }
  }, [socialStatusFilter]);

  const loadSocialContent = useCallback(async () => {
    try {
      const [postsList, huddlesList] = await Promise.all([
        communityService.listAdminSocialPosts('ALL'),
        communityService.listAdminSocialHuddles(),
      ]);
      setSocialPosts(postsList);
      setSocialHuddles(huddlesList);
    } catch {
      // Non-blocking if only chat moderation permission exists
    }
  }, []);

  useEffect(() => {
    loadModeration();
  }, [loadModeration]);

  useEffect(() => {
    loadSocialReports(socialStatusFilter);
  }, [socialStatusFilter, loadSocialReports]);

  useEffect(() => {
    loadSocialContent();
  }, [loadSocialContent]);

  useEffect(() => {
    const releaseCommunity = retainCommunityRoom();
    const socket = getSocketClient();
    const onFeedUpdated = () => {
      loadSocialContent();
    };
    socket.on('community:post:approved', onFeedUpdated);
    socket.on('community:post:deleted', onFeedUpdated);
    socket.on('community:huddle:new', onFeedUpdated);
    socket.on('community:huddle:deleted', onFeedUpdated);
    return () => {
      releaseCommunity();
      socket.off('community:post:approved', onFeedUpdated);
      socket.off('community:post:deleted', onFeedUpdated);
      socket.off('community:huddle:new', onFeedUpdated);
      socket.off('community:huddle:deleted', onFeedUpdated);
    };
  }, [loadSocialContent]);

  useEffect(() => {
    return subscribeStickyMatchId((nextId) => {
      if (nextId && streams.some((s) => s.id === nextId)) {
        setSelectedStreamId(nextId);
      }
    });
  }, [streams]);

  useEffect(() => {
    if (selectedStreamId) {
      loadPolls(selectedStreamId);
    }
  }, [selectedStreamId, loadPolls]);

  async function handleDeleteAdminPost(postId: string) {
    try {
      setPostBusyId(postId);
      setError(null);
      await communityService.deleteAdminSocialPost(postId);
      setConfirmDeleteItem(null);
      setSocialPosts((prev) => prev.filter((p) => p.id !== postId));
      setSuccess('Community post deleted.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete community post.'));
    } finally {
      setPostBusyId(null);
    }
  }

  async function handleDeleteAdminHuddle(huddleId: string) {
    try {
      setPostBusyId(huddleId);
      setError(null);
      await communityService.deleteAdminSocialHuddle(huddleId);
      setConfirmDeleteItem(null);
      setSocialHuddles((prev) => prev.filter((h) => h.id !== huddleId));
      setSuccess('Community huddle deleted.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete community huddle.'));
    } finally {
      setPostBusyId(null);
    }
  }

  async function handleSocialAction(
    reportId: string,
    action: 'DISMISS' | 'HIDE_CONTENT' | 'DELETE_CONTENT' | 'WARN_USER' | 'SUSPEND_USER'
  ) {
    try {
      setSocialBusyId(reportId);
      setError(null);
      await communityService.actionAdminSocialReport(reportId, {
        action,
        ...(action === 'SUSPEND_USER' ? { suspendDays: 7 } : {}),
      });
      setSuccess(`Community report updated (${action.replace(/_/g, ' ')}).`);
      await loadSocialReports(socialStatusFilter);
      notifyAdminPendingChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to apply moderation action.'));
    } finally {
      setSocialBusyId(null);
    }
  }

  async function handleDeleteMessage(id: string) {
    try {
      await engagementService.deleteChatMessage(id);
      setSuccess('Chat message deleted.');
      await loadModeration();
      notifyAdminPendingChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete message.'));
    }
  }

  async function handleMuteUser(userId: string, minutes: number) {
    try {
      await engagementService.muteChatUser(userId, {
        minutes,
        reason: 'Chat moderation action',
      });
      setSuccess(`User muted for ${minutes} minutes.`);
      await loadModeration();
    } catch (err) {
      setError(extractApiError(err, 'Failed to mute user.'));
    }
  }

  async function handleUnmuteUser(userId: string) {
    try {
      await engagementService.muteChatUser(userId, { unmute: true });
      setSuccess('User unmuted.');
      await loadModeration();
    } catch (err) {
      setError(extractApiError(err, 'Failed to unmute user.'));
    }
  }

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStreamId || !question.trim()) return;
    const options = optionsText
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (options.length < 2) {
      setError('Provide at least 2 poll options.');
      return;
    }
    try {
      setCreatingPoll(true);
      setError(null);
      await engagementService.createPoll(selectedStreamId, {
        question: question.trim(),
        options,
      });
      setQuestion('');
      setSuccess('Live poll published to match viewers.');
      await loadPolls(selectedStreamId);
    } catch (err) {
      setError(extractApiError(err, 'Failed to create poll.'));
    } finally {
      setCreatingPoll(false);
    }
  }

  async function handleClosePoll(pollId: string) {
    try {
      await engagementService.closePoll(pollId);
      setSuccess('Poll closed.');
      await loadPolls(selectedStreamId);
    } catch (err) {
      setError(extractApiError(err, 'Failed to close poll.'));
    }
  }

  async function handleResolvePoll(pollId: string, correctOptionId: string) {
    try {
      setError(null);
      await engagementService.resolvePoll(pollId, correctOptionId);
      setSuccess('Winning option marked and viewer streaks updated.');
      await loadPolls(selectedStreamId);
    } catch (err) {
      setError(extractApiError(err, 'Failed to mark winning option.'));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Chat Moderation &amp; Live Polls
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review flagged live chat messages, mute abusive accounts, and launch or close real-time audience polls.
        </p>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chat Moderation Column */}
          <div className="space-y-4">
            <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                  <MessageSquareWarning className="w-4 h-4 text-red-600" />
                  <span>Flagged Messages ({flaggedMessages.length})</span>
                  {flaggedMessages.length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-[#EA580C] animate-pulse" aria-label="Unresolved flagged chat messages" />
                  )}
                </h2>
              </div>

              {flaggedMessages.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No reported chat messages in queue.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {flaggedMessages.map((msg) => (
                    <div key={msg.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{msg.userName}</span>
                          <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-mono text-[10px]">
                            {msg.reportedCount || 1} report{(msg.reportedCount || 1) === 1 ? '' : 's'}
                          </span>
                        </div>
                        <p className="text-slate-700 mt-0.5 break-words">{msg.message}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMuteUser(msg.userId, 30)}
                          className="px-2 py-1 rounded bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold"
                          title="Mute 30 mins"
                        >
                          Mute 30m
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          title="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                <Ban className="w-4 h-4 text-slate-600" />
                <span>Muted Users ({mutedUsers.length})</span>
              </h2>
              {mutedUsers.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No users currently muted.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {mutedUsers.map((u) => (
                    <div key={u.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{u.name}</p>
                        <p className="text-slate-500 truncate">
                          {u.email}
                          {u.chatMutedUntil
                            ? ` · Until ${new Date(u.chatMutedUntil).toLocaleString()}`
                            : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnmuteUser(u.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Unmute</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Recent Chat Activity ({recentMessages.length})
              </h2>
              {recentMessages.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No recent messages.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto text-xs">
                  {recentMessages.map((msg) => (
                    <div key={msg.id} className="py-2 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">{msg.userName}: </span>
                        <span className="text-slate-700 break-words">{msg.message}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Link
                          to={`/live/${msg.liveStreamId}`}
                          className="px-2 py-0.5 text-[11px] text-emerald-700 hover:underline"
                        >
                          Match
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Live Polls Manager Column */}
          <div className="space-y-4">
            <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-emerald-600" />
                  <span>Live Match Polls</span>
                </h2>
              </div>

              {streams.length === 0 ? (
                <EmptyState
                  title="No streams available"
                  description="Start a stream to create live fan prediction polls."
                />
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Target Broadcast
                    </label>
                    <select
                      value={selectedStreamId}
                      onChange={(e) => {
                        const next = e.target.value;
                        setSelectedStreamId(next);
                        setStickyMatchId(next);
                      }}
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {streams.map((s) => (
                        <option key={s.id} value={s.id}>
                          [{s.status}] {s.matchTitle || `${s.teamAName} vs ${s.teamBName}` || s.youtubeVideoId}
                        </option>
                      ))}
                    </select>
                  </div>

                  <form onSubmit={handleCreatePoll} className="space-y-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Poll Question *
                      </label>
                      <input
                        type="text"
                        required
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="Who will win today's match?"
                        className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Options (one per line or comma-separated)
                      </label>
                      <textarea
                        rows={3}
                        value={optionsText}
                        onChange={(e) => setOptionsText(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={creatingPoll}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{creatingPoll ? 'Launching...' : 'Launch Live Poll'}</span>
                    </button>
                  </form>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    {polls.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-3">
                        No polls for this match yet.
                      </p>
                    ) : (
                      polls.map((poll) => (
                        <div
                          key={poll.id}
                          className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">{poll.question}</p>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                poll.status === 'OPEN'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {poll.status}
                            </span>
                          </div>
                          <div className="space-y-1.5 text-xs">
                            {poll.options.map((opt) => {
                              const pct =
                                poll.totalVotes > 0
                                  ? Math.round((opt.votes / poll.totalVotes) * 100)
                                  : 0;
                              const isWinner = Boolean(
                                poll.correctOptionId && poll.correctOptionId === opt.id
                              );
                              return (
                                <div
                                  key={opt.id}
                                  className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 ${
                                    isWinner ? 'bg-emerald-50 border border-emerald-200' : ''
                                  }`}
                                >
                                  <span className="text-slate-800 font-medium inline-flex items-center gap-1.5 min-w-0">
                                    <span className="truncate">{opt.label}</span>
                                    {isWinner && (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                                        Winner
                                      </span>
                                    )}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="font-mono tabular-nums text-slate-600">
                                      {opt.votes} ({pct}%)
                                    </span>
                                    {!poll.correctOptionId && (
                                      <button
                                        type="button"
                                        onClick={() => handleResolvePoll(poll.id, opt.id)}
                                        className="px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-bold cursor-pointer transition"
                                      >
                                        Mark Winner
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                            <span className="font-mono">{poll.totalVotes} total votes</span>
                            {poll.status === 'OPEN' ? (
                              <button
                                type="button"
                                onClick={() => handleClosePoll(poll.id)}
                                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-red-600 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Close Poll</span>
                              </button>
                            ) : poll.correctOptionId ? (
                              <span className="text-emerald-700 font-semibold">Resolved</span>
                            ) : null}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Community Posts & Huddles (2-Tab Latest-First Monitor) */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#EA580C]" />
              <span>Community Posts &amp; Huddles</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All community posts and 24h huddles go live immediately. Newest items appear at the top.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setContentTab('posts')}
              className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                contentTab === 'posts'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              Posts ({socialPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setContentTab('huddles')}
              className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                contentTab === 'huddles'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              Huddles ({socialHuddles.length})
            </button>
          </div>
        </div>

        {contentTab === 'posts' ? (
          socialPosts.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No community posts published yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1">
              {socialPosts.map((post) => {
                const entityLabel = post.linkedTournament
                  ? `Tournament: ${post.linkedTournament.name}`
                  : post.linkedAcademy
                    ? `Academy: ${post.linkedAcademy.name}`
                    : post.linkedTeam
                      ? `Team: ${post.linkedTeam.name}`
                      : post.linkedPlayer
                        ? `Player: ${post.linkedPlayer.name}`
                        : '';
                const isConfirming =
                  confirmDeleteItem?.type === 'post' && confirmDeleteItem.id === post.id;
                return (
                  <div
                    key={post.id}
                    className="py-3.5 flex flex-col lg:flex-row lg:items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {post.author?.name || 'Community User'}
                        </span>
                        {post.author?.username && (
                          <span className="text-slate-500">@{post.author.username}</span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase">
                          {post.category.replace(/_/g, ' ')}
                        </span>
                        {post.sportType && (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold text-[10px]">
                            {post.sportType}
                          </span>
                        )}
                        <span className="text-slate-400">
                          {new Date(post.createdAt).toLocaleString()}
                        </span>
                      </div>

                      {post.caption && (
                        <p className="text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 break-words whitespace-pre-line">
                          {post.caption}
                        </p>
                      )}

                      {entityLabel && (
                        <p className="text-[11px] font-semibold text-[#EA580C]">
                          Linked {entityLabel}
                        </p>
                      )}

                      {post.mediaItems && post.mediaItems.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {post.mediaItems.map((m, idx) => (
                            <div
                              key={`${post.id}-media-${idx}`}
                              className="w-20 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shrink-0"
                            >
                              {m.type === 'video' ? (
                                <video
                                  src={resolveApiMediaUrl(m.url)}
                                  poster={resolveVideoPosterUrl(m.url, m.thumbnailUrl) || undefined}
                                  playsInline
                                  preload="metadata"
                                  controls
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <AppImage
                                  src={m.url}
                                  alt="Post attachment"
                                  variant="post"
                                  maxWidth={160}
                                  showRetryButton
                                  className="w-full h-full"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-3 text-[11px] text-slate-500">
                        <span>{post.likesCount} likes</span>
                        <span>{post.commentsCount} comments</span>
                        <span>{post.sharesCount} shares</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={postBusyId === post.id}
                            onClick={() => handleDeleteAdminPost(post.id)}
                            className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteItem(null)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={postBusyId === post.id}
                          onClick={() => setConfirmDeleteItem({ type: 'post', id: post.id })}
                          className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : socialHuddles.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No community huddles posted yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1">
            {socialHuddles.map((huddle) => {
              const isExpired = huddle.expiresAt ? new Date(huddle.expiresAt).getTime() <= Date.now() : false;
              const isConfirming =
                confirmDeleteItem?.type === 'huddle' && confirmDeleteItem.id === huddle.id;
              return (
                <div
                  key={huddle.id}
                  className="py-3.5 flex flex-col lg:flex-row lg:items-start justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-16 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shrink-0 flex items-center justify-center">
                      {huddle.mediaType === 'video' && huddle.mediaUrl ? (
                        <video
                          src={resolveApiMediaUrl(huddle.mediaUrl)}
                          poster={resolveVideoPosterUrl(huddle.mediaUrl, huddle.thumbnailUrl) || undefined}
                          playsInline
                          preload="metadata"
                          muted
                          controls
                          className="w-full h-full object-cover"
                        />
                      ) : huddle.mediaType === 'image' && huddle.mediaUrl ? (
                        <AppImage
                          src={huddle.mediaUrl}
                          alt="Huddle attachment"
                          variant="post"
                          maxWidth={160}
                          showRetryButton
                          className="w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-orange-600 to-slate-900 p-1.5 flex items-center justify-center text-center text-[9px] font-bold text-white leading-tight line-clamp-4">
                          {huddle.textCard?.text || huddle.caption || 'Text Huddle'}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {huddle.author?.name || 'Community User'}
                        </span>
                        {huddle.author?.username && (
                          <span className="text-slate-500">@{huddle.author.username}</span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase">
                          {huddle.mediaType}
                        </span>
                        {huddle.sportType && (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold text-[10px]">
                            {huddle.sportType}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            isExpired ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isExpired ? 'EXPIRED' : 'ACTIVE 24H'}
                        </span>
                        <span className="text-slate-400">
                          {new Date(huddle.createdAt).toLocaleString()}
                        </span>
                      </div>

                      {(huddle.caption || huddle.textCard?.text) && (
                        <p className="text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 break-words">
                          {huddle.caption || huddle.textCard?.text}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-[11px] text-slate-500">
                        <span>{huddle.viewsCount} views</span>
                        <span>Privacy: {huddle.privacy}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={postBusyId === huddle.id}
                          onClick={() => handleDeleteAdminHuddle(huddle.id)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItem(null)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={postBusyId === huddle.id}
                        onClick={() => setConfirmDeleteItem({ type: 'huddle', id: huddle.id })}
                        className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Community & Social Moderation Queue */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <Flag className="w-4 h-4 text-red-600" />
              <span>Community &amp; Social Reports Queue ({socialReports.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review flagged Updates, Huddles, profiles, and explicitly reported DM messages. Private DMs are never exposed unless flagged by a participant.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'] as const).map((st) => {
              const openSocialCount = st === 'OPEN' ? pendingCounts?.moderationBreakdown?.socialReportsOpen || 0 : 0;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSocialStatusFilter(st)}
                  className={`min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    socialStatusFilter === st
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {openSocialCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] shrink-0" />
                  )}
                  <span>{st}</span>
                  {openSocialCount > 0 && (
                    <span className="font-mono text-[10px] opacity-80">({openSocialCount})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {socialReports.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No {socialStatusFilter === 'ALL' ? '' : socialStatusFilter.toLowerCase()} community reports found.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {socialReports.map((rep) => {
              const snap = rep.contextSnapshot || {};
              const previewText =
                snap.captionPreview ||
                snap.commentPreview ||
                snap.messagePreview ||
                snap.bioPreview ||
                snap.userName ||
                '';
              return (
                <div
                  key={rep.id}
                  className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold uppercase text-[10px]">
                        {rep.targetType.replace(/_/g, ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-semibold text-[10px]">
                        {rep.reason}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                          rep.status === 'OPEN'
                            ? 'bg-amber-100 text-amber-800'
                            : rep.status === 'RESOLVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {rep.status}
                      </span>
                      <span className="text-slate-400">
                        {new Date(rep.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {previewText && (
                      <p className="text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 break-words">
                        &ldquo;{String(previewText)}&rdquo;
                      </p>
                    )}

                    {rep.details && (
                      <p className="text-slate-600">
                        <strong className="text-slate-800">Reporter note:</strong> {rep.details}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      {rep.reporter && (
                        <span>
                          Reported by: <strong>{rep.reporter.name}</strong>
                          {rep.reporter.username ? ` (@${rep.reporter.username})` : ''}
                        </span>
                      )}
                      {rep.reportedUser && (
                        <span>
                          Account: <strong>{rep.reportedUser.name}</strong>
                          {rep.reportedUser.username ? ` (@${rep.reportedUser.username})` : ''}
                          {rep.reportedUser.warningCount > 0
                            ? ` · ${rep.reportedUser.warningCount} warning(s)`
                            : ''}
                        </span>
                      )}
                      {rep.actionTaken && (
                        <span className="text-emerald-700 font-semibold">
                          Action: {rep.actionTaken}
                        </span>
                      )}
                    </div>
                  </div>

                  {rep.status === 'OPEN' && (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {['post', 'comment', 'huddle'].includes(rep.targetType) && (
                        <>
                          <button
                            type="button"
                            disabled={socialBusyId === rep.id}
                            onClick={() => handleSocialAction(rep.id, 'HIDE_CONTENT')}
                            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide</span>
                          </button>
                          <button
                            type="button"
                            disabled={socialBusyId === rep.id}
                            onClick={() => handleSocialAction(rep.id, 'DELETE_CONTENT')}
                            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </>
                      )}
                      {rep.reportedUser && (
                        <>
                          <button
                            type="button"
                            disabled={socialBusyId === rep.id}
                            onClick={() => handleSocialAction(rep.id, 'WARN_USER')}
                            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 font-semibold"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Warn</span>
                          </button>
                          <button
                            type="button"
                            disabled={socialBusyId === rep.id}
                            onClick={() => handleSocialAction(rep.id, 'SUSPEND_USER')}
                            className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Suspend 7d</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={socialBusyId === rep.id}
                        onClick={() => handleSocialAction(rep.id, 'DISMISS')}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
