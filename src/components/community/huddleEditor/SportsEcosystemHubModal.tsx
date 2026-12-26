import React, { useEffect, useState } from 'react';
import {
  X,
  Film,
  Users,
  Bookmark,
  Flame,
  Sparkles,
  Loader2,
  Check,
  Plus,
  BadgeCheck,
  ArrowUp,
  ArrowDown,
  Trophy,
} from 'lucide-react';
import {
  communityService,
  type HuddleReplayClip,
  type TeamHuddleTeamOption,
  type TeamHuddleSessionItem,
  type MatchMemoryItem,
  type SportsChallengeItem,
  type HuddleAchievementSuggestion,
} from '../../../services/community/communityService';
import { AppImage } from '../../common/AppImage';

export type EcosystemHubTab = 'replay' | 'team' | 'memories' | 'challenges' | 'moments';

interface SportsEcosystemHubModalProps {
  open: boolean;
  initialTab: EcosystemHubTab;
  onClose: () => void;
  onPublishedHuddles?: () => void;
  onInsertAchievement?: (achievement: HuddleAchievementSuggestion) => void;
  onInsertChallenge?: (challenge: SportsChallengeItem) => void;
  onInsertMatchMemory?: (memory: MatchMemoryItem) => void;
}

const HUB_TABS: Array<{ key: EcosystemHubTab; label: string; icon: React.ReactNode }> = [
  { key: 'replay', label: 'Replay', icon: <Film className="h-3.5 w-3.5" /> },
  { key: 'team', label: 'Team', icon: <Users className="h-3.5 w-3.5" /> },
  { key: 'memories', label: 'Memories', icon: <Bookmark className="h-3.5 w-3.5" /> },
  { key: 'challenges', label: 'Challenges', icon: <Flame className="h-3.5 w-3.5" /> },
  { key: 'moments', label: 'Moments', icon: <Sparkles className="h-3.5 w-3.5" /> },
];

export const SportsEcosystemHubModal: React.FC<SportsEcosystemHubModalProps> = ({
  open,
  initialTab,
  onClose,
  onPublishedHuddles,
  onInsertAchievement,
  onInsertChallenge,
  onInsertMatchMemory,
}) => {
  const [tab, setTab] = useState<EcosystemHubTab>(initialTab);
  const [loading, setLoading] = useState(false);

  // Replay
  const [clips, setClips] = useState<HuddleReplayClip[]>([]);
  const [selectedClipIds, setSelectedClipIds] = useState<string[]>([]);
  const [publishingReplay, setPublishingReplay] = useState(false);

  // Team Huddle
  const [myTeams, setMyTeams] = useState<TeamHuddleTeamOption[]>([]);
  const [sessions, setSessions] = useState<TeamHuddleSessionItem[]>([]);
  const [newTeamId, setNewTeamId] = useState('');
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionPrompt, setNewSessionPrompt] = useState('');
  const [showCreateTeamHuddle, setShowCreateTeamHuddle] = useState(false);
  const [submittingTeam, setSubmittingTeam] = useState(false);

  // Match Memories
  const [memories, setMemories] = useState<MatchMemoryItem[]>([]);
  const [matchesForMemory, setMatchesForMemory] = useState<any[]>([]);
  const [memoryMatchId, setMemoryMatchId] = useState('');
  const [memoryTitle, setMemoryTitle] = useState('');
  const [creatingMemory, setCreatingMemory] = useState(false);

  // Challenges
  const [challengeTab, setChallengeTab] = useState<'trending' | 'new' | 'following' | 'completed'>('trending');
  const [challenges, setChallenges] = useState<SportsChallengeItem[]>([]);
  const [showCreateChallenge, setShowCreateChallenge] = useState(false);
  const [challengeTitle, setChallengeTitle] = useState('');
  const [challengeSport, setChallengeSport] = useState('Cricket');
  const [challengeDifficulty, setChallengeDifficulty] = useState<'Beginner' | 'Intermediate' | 'Pro'>('Intermediate');
  const [challengeRules, setChallengeRules] = useState('');
  const [creatingChallenge, setCreatingChallenge] = useState(false);

  // Sports Moments (Auto Achievements)
  const [suggestions, setSuggestions] = useState<HuddleAchievementSuggestion[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toast = {
    success: (message: string) => setFeedback({ type: 'success', message }),
    error: (message: string) => setFeedback({ type: 'error', message }),
  };

  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(id);
  }, [feedback]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  const loadTabData = async (target: EcosystemHubTab) => {
    setLoading(true);
    try {
      if (target === 'replay') {
        const list = await communityService.getReplayClips();
        setClips(list);
      } else if (target === 'team') {
        const res = await communityService.getTeamHuddles();
        setMyTeams(res.myTeams || []);
        setSessions(res.sessions || []);
        const manageable = (res.myTeams || []).find((t) => t.canManage);
        if (manageable && !newTeamId) setNewTeamId(manageable.id);
      } else if (target === 'memories') {
        const [memList, matchList] = await Promise.all([
          communityService.getMatchMemories(),
          communityService.getHuddleMatches('', 'completed'),
        ]);
        setMemories(memList);
        setMatchesForMemory(matchList);
      } else if (target === 'challenges') {
        const list = await communityService.getSportsChallenges(challengeTab);
        setChallenges(list);
      } else if (target === 'moments') {
        const list = await communityService.getAchievementSuggestions();
        setSuggestions(list);
      }
    } catch {
      // Keep UI clean on error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadTabData(tab);
  }, [open, tab, challengeTab]);

  if (!open) return null;

  const toggleClip = (id: string) => {
    setSelectedClipIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 10 ? [...prev, id] : prev
    );
  };

  const moveClip = (idx: number, dir: -1 | 1) => {
    setSelectedClipIds((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handlePublishReplay = async () => {
    const ordered = selectedClipIds
      .map((id) => clips.find((c) => c.id === id))
      .filter(Boolean) as HuddleReplayClip[];
    if (ordered.length < 2) {
      toast.error('Select at least 2 clips or photos for a Huddle Replay.');
      return;
    }
    setPublishingReplay(true);
    try {
      await communityService.publishHuddleReplay({
        items: ordered.map((c) => ({
          mediaType: c.mediaType,
          mediaUrl: c.mediaUrl,
          thumbnailUrl: c.thumbnailUrl,
          caption: c.caption,
          durationSeconds: c.durationSeconds,
        })),
      });
      toast.success('Huddle Replay published!');
      setSelectedClipIds([]);
      onPublishedHuddles?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to publish Huddle Replay.');
    } finally {
      setPublishingReplay(false);
    }
  };

  const handleCreateTeamSession = async () => {
    if (!newTeamId || !newSessionTitle.trim()) {
      toast.error('Choose a team and enter a title.');
      return;
    }
    setSubmittingTeam(true);
    try {
      await communityService.createTeamHuddleSession({
        teamId: newTeamId,
        title: newSessionTitle.trim(),
        prompt: newSessionPrompt.trim(),
      });
      toast.success('Team Huddle created! Squad members notified.');
      setNewSessionTitle('');
      setNewSessionPrompt('');
      setShowCreateTeamHuddle(false);
      await loadTabData('team');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not create Team Huddle.');
    } finally {
      setSubmittingTeam(false);
    }
  };

  const handleReviewContribution = async (
    sessionId: string,
    cid: string,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    try {
      await communityService.reviewTeamHuddleContribution(sessionId, cid, status);
      toast.success(status === 'APPROVED' ? 'Approved!' : 'Rejected.');
      await loadTabData('team');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Review failed.');
    }
  };

  const handlePublishTeamSession = async (sessionId: string) => {
    try {
      await communityService.publishTeamHuddle(sessionId);
      toast.success('Team Huddle published!');
      onPublishedHuddles?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to publish.');
    }
  };

  const handleCreateMemory = async () => {
    if (!memoryMatchId) {
      toast.error('Select a completed match first.');
      return;
    }
    setCreatingMemory(true);
    try {
      await communityService.createMatchMemory({
        matchId: memoryMatchId,
        title: memoryTitle.trim() || undefined,
      });
      toast.success('Match Memory saved!');
      setMemoryMatchId('');
      setMemoryTitle('');
      await loadTabData('memories');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create Match Memory.');
    } finally {
      setCreatingMemory(false);
    }
  };

  const handleCreateChallenge = async () => {
    if (!challengeTitle.trim()) {
      toast.error('Enter a challenge title.');
      return;
    }
    setCreatingChallenge(true);
    try {
      await communityService.createSportsChallenge({
        title: challengeTitle.trim(),
        sportType: challengeSport,
        difficulty: challengeDifficulty,
        rules: challengeRules.trim(),
      });
      toast.success('Open Challenge created!');
      setChallengeTitle('');
      setChallengeRules('');
      setShowCreateChallenge(false);
      await loadTabData('challenges');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not create challenge.');
    } finally {
      setCreatingChallenge(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[125] flex flex-col bg-[#0B0F19] text-white"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h3 className="text-base font-bold tracking-tight">MaidanLive Sports Tools</h3>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5 scrollbar-none">
        {HUB_TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                active
                  ? 'bg-[#FF6B00] text-white'
                  : 'border border-white/15 bg-white/[0.03] text-slate-300'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF6B00]" />
            Loading...
          </div>
        ) : tab === 'replay' ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">
              Combine 2 to 10 clips or photos from your uploads into a chronological Huddle Replay sequence.
            </p>
            {selectedClipIds.length > 0 && (
              <div className="rounded-xl border border-[#FF6B00]/40 bg-[#FF6B00]/10 p-3 space-y-2">
                <p className="text-xs font-bold text-orange-300">
                  Sequence Order ({selectedClipIds.length}/10)
                </p>
                {selectedClipIds.map((id, idx) => {
                  const c = clips.find((x) => x.id === id);
                  if (!c) return null;
                  return (
                    <div key={id} className="flex items-center gap-2 rounded-lg bg-black/30 px-2.5 py-1.5">
                      <span className="text-xs font-black text-[#FF6B00] w-5">{idx + 1}.</span>
                      <span className="flex-1 truncate text-xs text-white">{c.caption}</span>
                      <button type="button" onClick={() => moveClip(idx, -1)} className="p-1 text-slate-300 hover:text-white"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => moveClip(idx, 1)} className="p-1 text-slate-300 hover:text-white"><ArrowDown className="h-3.5 w-3.5" /></button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  disabled={selectedClipIds.length < 2 || publishingReplay}
                  onClick={handlePublishReplay}
                  className="mt-1 h-11 w-full rounded-xl bg-[#FF6B00] text-xs font-bold text-white disabled:opacity-45"
                >
                  {publishingReplay ? 'Publishing...' : `Publish Replay (${selectedClipIds.length} slides)`}
                </button>
              </div>
            )}

            {clips.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#131926] p-6 text-center text-sm text-slate-400">
                Post a photo, Skill clip, or Huddle first to assemble a Huddle Replay.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {clips.map((c) => {
                  const orderIdx = selectedClipIds.indexOf(c.id);
                  const selected = orderIdx !== -1;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleClip(c.id)}
                      className={`relative aspect-[9/14] overflow-hidden rounded-xl border-2 text-left ${
                        selected ? 'border-[#FF6B00]' : 'border-white/10'
                      }`}
                    >
                      <AppImage
                        src={c.thumbnailUrl || c.mediaUrl}
                        alt={c.caption}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <span className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-black shadow bg-black/60 border border-white/30">
                        {selected ? <span className="text-[#FF6B00]">{orderIdx + 1}</span> : <Plus className="h-3.5 w-3.5 text-white" />}
                      </span>
                      <span className="absolute bottom-1.5 left-1.5 right-1.5 truncate text-[10px] font-semibold text-white">
                        {c.source.toUpperCase()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : tab === 'team' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">Collaborative stories reviewed by your team captain.</p>
              {myTeams.some((t) => t.canManage) && (
                <button
                  type="button"
                  onClick={() => setShowCreateTeamHuddle((v) => !v)}
                  className="rounded-full bg-[#FF6B00] px-3 py-1.5 text-xs font-bold text-white"
                >
                  + New Team Huddle
                </button>
              )}
            </div>

            {showCreateTeamHuddle && (
              <div className="space-y-2.5 rounded-2xl border border-[#FF6B00]/40 bg-[#131926] p-3.5">
                <select
                  value={newTeamId}
                  onChange={(e) => setNewTeamId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
                >
                  {myTeams
                    .filter((t) => t.canManage)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
                <input
                  type="text"
                  value={newSessionTitle}
                  onChange={(e) => setNewSessionTitle(e.target.value)}
                  placeholder="Title (e.g., Sunday Final Highlights)"
                  className="h-10 w-full rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
                />
                <input
                  type="text"
                  value={newSessionPrompt}
                  onChange={(e) => setNewSessionPrompt(e.target.value)}
                  placeholder="Optional prompt for teammates"
                  className="h-10 w-full rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={submittingTeam}
                  onClick={handleCreateTeamSession}
                  className="h-10 w-full rounded-lg bg-[#FF6B00] text-xs font-bold text-white"
                >
                  {submittingTeam ? 'Creating...' : 'Invite Squad & Open Session'}
                </button>
              </div>
            )}

            {sessions.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#131926] p-6 text-center text-sm text-slate-400">
                No active Team Huddles yet. Captains and team admins can launch one for their squad.
              </div>
            ) : (
              sessions.map((s) => (
                <div key={s.id} className="rounded-2xl border border-white/10 bg-[#131926] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-orange-400">{s.teamName}</p>
                      <h4 className="text-sm font-bold text-white">{s.title}</h4>
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold">
                      {s.status}
                    </span>
                  </div>
                  {s.prompt && <p className="text-xs text-slate-400">{s.prompt}</p>}
                  <p className="text-[11px] text-slate-400">
                    {s.invitedCount} squad members invited · {s.contributions.length} submissions
                  </p>
                  {s.contributions.length > 0 && (
                    <div className="space-y-2">
                      {s.contributions.map((c) => (
                        <div key={c.id} className="flex items-center gap-2 rounded-xl bg-black/30 p-2">
                          <img src={c.thumbnailUrl || c.mediaUrl} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white">@{c.contributorUsername || c.contributorName}</p>
                            <p className="text-[10px] text-slate-400">{c.status}</p>
                          </div>
                          {s.canManage && c.status === 'PENDING' && (
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleReviewContribution(s.id, c.id, 'APPROVED')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600/80 text-white"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReviewContribution(s.id, c.id, 'REJECTED')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600/80 text-white"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {s.canManage && s.status === 'OPEN' && s.contributions.some((c) => c.status === 'APPROVED') && (
                    <button
                      type="button"
                      onClick={() => handlePublishTeamSession(s.id)}
                      className="h-10 w-full rounded-xl bg-[#FF6B00] text-xs font-bold text-white"
                    >
                      Publish Approved Team Huddle
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        ) : tab === 'memories' ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#131926] p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-white">Create Match Memory</p>
              <select
                value={memoryMatchId}
                onChange={(e) => setMemoryMatchId(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
              >
                <option value="">Select completed match...</option>
                {matchesForMemory.map((m) => (
                  <option key={m.matchId} value={m.matchId}>
                    {m.teamAName} vs {m.teamBName} ({m.tournamentName})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={memoryTitle}
                onChange={(e) => setMemoryTitle(e.target.value)}
                placeholder="Optional memory title"
                className="h-10 w-full rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
              />
              <button
                type="button"
                disabled={creatingMemory || !memoryMatchId}
                onClick={handleCreateMemory}
                className="h-10 w-full rounded-lg bg-[#FF6B00] text-xs font-bold text-white disabled:opacity-45"
              >
                {creatingMemory ? 'Saving...' : 'Build Memory Collection'}
              </button>
            </div>

            {memories.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No Match Memories published yet.</p>
            ) : (
              memories.map((mm) => (
                <div key={mm.id} className="rounded-2xl border border-white/10 bg-[#131926] p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-orange-400">{mm.sportType}</span>
                      <h4 className="truncate text-sm font-bold text-white">{mm.title}</h4>
                      <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                        {mm.teamAName} {mm.teamAScoreLabel} vs {mm.teamBName} {mm.teamBScoreLabel}
                      </p>
                      <p className="text-[11px] text-emerald-400 mt-0.5">{mm.resultSummary}</p>
                    </div>
                    {onInsertMatchMemory && (
                      <button
                        type="button"
                        onClick={() => {
                          onInsertMatchMemory(mm);
                          onClose();
                        }}
                        className="shrink-0 rounded-full bg-[#FF6B00] px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        Add Sticker
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'challenges' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
                {(['trending', 'new', 'following', 'completed'] as const).map((ct) => (
                  <button
                    key={ct}
                    type="button"
                    onClick={() => setChallengeTab(ct)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                      challengeTab === ct ? 'bg-white text-[#0B0F19]' : 'border border-white/15 text-slate-300'
                    }`}
                  >
                    {ct}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowCreateChallenge((v) => !v)}
                className="shrink-0 rounded-full bg-[#FF6B00] px-3 py-1.5 text-[11px] font-bold text-white"
              >
                + Create
              </button>
            </div>

            {showCreateChallenge && (
              <div className="space-y-2.5 rounded-2xl border border-[#FF6B00]/40 bg-[#131926] p-3.5">
                <input
                  type="text"
                  value={challengeTitle}
                  onChange={(e) => setChallengeTitle(e.target.value)}
                  placeholder="Challenge title (e.g., Hit the stumps from 20m)"
                  className="h-10 w-full rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={challengeSport}
                    onChange={(e) => setChallengeSport(e.target.value)}
                    className="h-10 rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
                  >
                    <option>Cricket</option>
                    <option>Football</option>
                    <option>Kabaddi</option>
                    <option>Volleyball</option>
                  </select>
                  <select
                    value={challengeDifficulty}
                    onChange={(e) => setChallengeDifficulty(e.target.value as any)}
                    className="h-10 rounded-lg border border-white/15 bg-[#0B0F19] px-3 text-xs text-white"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Pro</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={challengeRules}
                  onChange={(e) => setChallengeRules(e.target.value)}
                  placeholder="Rules / how to complete..."
                  className="w-full rounded-lg border border-white/15 bg-[#0B0F19] p-2.5 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={creatingChallenge}
                  onClick={handleCreateChallenge}
                  className="h-10 w-full rounded-lg bg-[#FF6B00] text-xs font-bold text-white"
                >
                  {creatingChallenge ? 'Publishing...' : 'Launch Open Challenge'}
                </button>
              </div>
            )}

            {challenges.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">
                No challenges here yet. Start the first sports challenge!
              </p>
            ) : (
              challenges.map((ch) => (
                <div key={ch.id} className="rounded-2xl border border-white/10 bg-[#131926] p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-orange-400">
                        {ch.sportType} · {ch.difficulty}
                      </span>
                      <h4 className="text-sm font-bold text-white">{ch.title}</h4>
                      {ch.rules && <p className="text-xs text-slate-400 mt-0.5">{ch.rules}</p>}
                    </div>
                    {onInsertChallenge && (
                      <button
                        type="button"
                        onClick={() => {
                          onInsertChallenge(ch);
                          onClose();
                        }}
                        className="shrink-0 rounded-full bg-[#FF6B00] px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        Share Card
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400 tabular-nums">
                    <span>{ch.participantsCount} participants</span>
                    <span>·</span>
                    <span>{ch.responsesCount} responses</span>
                    <span>·</span>
                    <span>by @{ch.creator.username || ch.creator.name}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">
              Verified match milestones detected from official MaidanLive stats. Nothing is ever auto-published—tap to review and add to your Huddle.
            </p>
            {suggestions.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#131926] p-6 text-center text-sm text-slate-400">
                <Trophy className="mx-auto h-8 w-8 text-amber-400 mb-2" />
                No new verified achievement cards detected yet.
              </div>
            ) : (
              suggestions.map((sg) => (
                <div key={sg.milestoneKey} className="rounded-2xl border border-amber-500/35 bg-gradient-to-br from-[#191E2B] to-[#1D150D] p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1 text-[10px] font-black uppercase text-amber-400">
                        <BadgeCheck className="h-3.5 w-3.5 text-[#0095F6]" />
                        Verified Sports Moment · {sg.sportType}
                      </div>
                      <h4 className="mt-1 text-base font-black text-white">{sg.title}</h4>
                      <p className="text-xs text-slate-300">{sg.matchTitle}</p>
                    </div>
                    {onInsertAchievement && (
                      <button
                        type="button"
                        onClick={() => {
                          onInsertAchievement(sg);
                          onClose();
                        }}
                        className="shrink-0 rounded-full bg-[#FF6B00] px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        Add to Story
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sg.stats.map((st) => (
                      <span key={st.key} className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold tabular-nums">
                        {st.label}: {st.value}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {feedback && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-[140] -translate-x-1/2 px-4 max-w-[92vw]">
          <div
            className={`rounded-full px-4 py-2 text-xs font-bold shadow-xl backdrop-blur-md border ${
              feedback.type === 'error'
                ? 'bg-red-950/90 border-red-500/50 text-red-200'
                : 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
            }`}
          >
            {feedback.message}
          </div>
        </div>
      )}
    </div>
  );
};
