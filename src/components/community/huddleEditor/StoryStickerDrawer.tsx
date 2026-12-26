import { useState, useRef, useMemo } from 'react';
import {
  AtSign,
  Award,
  BarChart3,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  Clock,
  Film,
  Frame,
  Hash,
  Heart,
  HelpCircle,
  IdCard,
  ImagePlus,
  Link2,
  MapPin,
  Music,
  Plus,
  Radio,
  Scissors,
  Search,
  Smile,
  Sparkles,
  Trophy,
  UserPlus,
  BadgeCheck,
  Bookmark,
  Flame,
  GraduationCap,
  Repeat2,
  Users,
  X,
} from 'lucide-react';
import {
  MAIDAN_ANIMATED_REACTIONS,
  MAIDAN_BADGE_STICKERS,
  MAIDAN_SPORTS_EMOJIS,
  type StoryStickerLayer,
  type StoryStickerType,
} from './types.ts';

interface StoryStickerDrawerProps {
  open: boolean;
  recentLabels: string[];
  onClose: () => void;
  onAddSticker: (sticker: Omit<StoryStickerLayer, 'id' | 'zIndex'>) => void;
  onOpenMention: () => void;
  onMusicTap: () => void;
  onTriggerAddMedia: () => void;
  onOpenLiveScore?: () => void;
  onOpenPlayerStats?: () => void;
  onOpenAcademySpotlight?: () => void;
  onOpenEcosystemHub?: (tab: 'replay' | 'team' | 'memories' | 'challenges' | 'moments') => void;
  defaultPlayerName?: string;
}

type GeneralActionId =
  | 'mention'
  | 'location'
  | 'music'
  | 'gifs'
  | 'stickers'
  | 'frames'
  | 'photo'
  | 'cutouts'
  | 'highlight'
  | 'countdown'
  | 'questions'
  | 'poll'
  | 'link'
  | 'hashtag';

type SportsActionId =
  | 'live_score'
  | 'player_stats'
  | 'huddle_replay'
  | 'team_huddle'
  | 'match_memories'
  | 'academy_spotlight'
  | 'open_challenges'
  | 'sports_moments'
  | 'match_prediction'
  | 'watch_live'
  | 'join_tournament'
  | 'player_achievement'
  | 'match_countdown'
  | 'tournament_countdown'
  | 'team_academy_tag'
  | 'match_result'
  | 'scoreboard'
  | 'player_id_card'
  | 'find_teammates';

interface DrawerTile {
  id: string;
  label: string;
  colorClass: string;
  icon: typeof Trophy;
  keywords: string;
}

const GENERAL_TILES: DrawerTile[] = [
  { id: 'mention', label: 'Mention', colorClass: 'text-[#FF9500]', icon: AtSign, keywords: 'tag user friend mention' },
  { id: 'location', label: 'Location', colorClass: 'text-[#A855F7]', icon: MapPin, keywords: 'place stadium city ground map' },
  { id: 'music', label: 'Music', colorClass: 'text-[#EC4899]', icon: Music, keywords: 'audio song sound beat' },
  { id: 'gifs', label: 'GIFs', colorClass: 'text-[#F472B6]', icon: Film, keywords: 'gif animated reaction meme' },
  { id: 'stickers', label: 'Stickers', colorClass: 'text-[#FACC15]', icon: Smile, keywords: 'emoji sports badges icon' },
  { id: 'frames', label: 'Frames', colorClass: 'text-[#38BDF8]', icon: Frame, keywords: 'polaroid border frame' },
  { id: 'photo', label: 'Photo', colorClass: 'text-[#22C55E]', icon: ImagePlus, keywords: 'add media gallery video photo' },
  { id: 'cutouts', label: 'Cutouts', colorClass: 'text-[#EAB308]', icon: Scissors, keywords: 'cutout stamp shape' },
  { id: 'highlight', label: 'Highlight', colorClass: 'text-[#FB7185]', icon: Heart, keywords: 'moment favorite best' },
  { id: 'countdown', label: 'Countdown', colorClass: 'text-[#F9A8D4]', icon: Clock, keywords: 'timer event clock' },
  { id: 'questions', label: 'Questions', colorClass: 'text-[#C084FC]', icon: HelpCircle, keywords: 'ask qa prompt' },
  { id: 'poll', label: 'Poll', colorClass: 'text-[#38BDF8]', icon: BarChart3, keywords: 'vote choice survey' },
  { id: 'link', label: 'Link', colorClass: 'text-[#60A5FA]', icon: Link2, keywords: 'url website share' },
  { id: 'hashtag', label: 'Hashtag', colorClass: 'text-[#F43F5E]', icon: Hash, keywords: 'tag trend topic' },
];

const SPORTS_TILES: DrawerTile[] = [
  { id: 'live_score', label: 'Live Score', colorClass: 'text-[#EF4444]', icon: Radio, keywords: 'live score match cricket football kabaddi scoreboard realtime' },
  { id: 'player_stats', label: 'Player Stats', colorClass: 'text-[#0095F6]', icon: BadgeCheck, keywords: 'verified stats runs wickets goals raids profile' },
  { id: 'huddle_replay', label: 'Huddle Replay', colorClass: 'text-[#FF9500]', icon: Repeat2, keywords: 'replay sequence clips highlights timeline' },
  { id: 'team_huddle', label: 'Team Huddle', colorClass: 'text-[#22C55E]', icon: Users, keywords: 'team squad collaborative captain story' },
  { id: 'match_memories', label: 'Match Memories', colorClass: 'text-[#A855F7]', icon: Bookmark, keywords: 'memories completed match archive photos' },
  { id: 'academy_spotlight', label: 'Academy Spotlight', colorClass: 'text-[#38BDF8]', icon: GraduationCap, keywords: 'academy admissions trials coaching template' },
  { id: 'open_challenges', label: 'Open Challenges', colorClass: 'text-[#F97316]', icon: Flame, keywords: 'challenge board trending video dare skill' },
  { id: 'sports_moments', label: 'Sports Moments', colorClass: 'text-[#FACC15]', icon: Sparkles, keywords: 'auto achievement milestone century hat-trick mvp' },
  { id: 'match_prediction', label: 'Match Prediction', colorClass: 'text-[#FACC15]', icon: Trophy, keywords: 'vote winner predict team' },
  { id: 'watch_live', label: 'Watch Live', colorClass: 'text-[#EF4444]', icon: Radio, keywords: 'stream broadcast live match' },
  { id: 'join_tournament', label: 'Join Tournament', colorClass: 'text-[#FB923C]', icon: CalendarPlus, keywords: 'register cup league tournament' },
  { id: 'player_achievement', label: 'Player Achievement', colorClass: 'text-[#FBBF24]', icon: Award, keywords: 'trophy milestone stats verified' },
  { id: 'match_countdown', label: 'Match Countdown', colorClass: 'text-[#F87171]', icon: Clock, keywords: 'kickoff start timer match' },
  { id: 'tournament_countdown', label: 'Tournament Countdown', colorClass: 'text-[#FDBA74]', icon: CalendarClock, keywords: 'cup event timer countdown' },
  { id: 'team_academy_tag', label: 'Team / Academy Tag', colorClass: 'text-[#FBBF24]', icon: Users, keywords: 'squad club coaching academy' },
  { id: 'match_result', label: 'Match Result', colorClass: 'text-[#F97316]', icon: Sparkles, keywords: 'score final win loss result' },
  { id: 'scoreboard', label: 'Scoreboard', colorClass: 'text-[#FB923C]', icon: BarChart3, keywords: 'live score runs goals points' },
  { id: 'player_id_card', label: 'Player ID Card', colorClass: 'text-[#FACC15]', icon: IdCard, keywords: 'profile verified digital id' },
  { id: 'find_teammates', label: 'Find Teammates', colorClass: 'text-[#F59E0B]', icon: UserPlus, keywords: 'squad recruit players join' },
];

export function StoryStickerDrawer({
  open,
  recentLabels,
  onClose,
  onAddSticker,
  onOpenMention,
  onMusicTap,
  onTriggerAddMedia,
  onOpenLiveScore,
  onOpenPlayerStats,
  onOpenAcademySpotlight,
  onOpenEcosystemHub,
  defaultPlayerName = 'Athlete',
}: StoryStickerDrawerProps) {
  const [query, setQuery] = useState('');
  const [sheetHeightPct, setSheetHeightPct] = useState<number>(58);
  const [subPicker, setSubPicker] = useState<'none' | 'emoji' | 'gifs' | 'form'>('none');
  const [formType, setFormType] = useState<StoryStickerType>('poll');
  const [formTitle, setFormTitle] = useState('');
  const [formSecondary, setFormSecondary] = useState('');
  const [formOptA, setFormOptA] = useState('');
  const [formOptB, setFormOptB] = useState('');
  const [formScoreA, setFormScoreA] = useState('');
  const [formScoreB, setFormScoreB] = useState('');

  const dragRef = useRef<{ startY: number; startPct: number } | null>(null);

  const q = query.trim().toLowerCase();
  const filteredGeneral = useMemo(
    () =>
      q
        ? GENERAL_TILES.filter(
            (t) => t.label.toLowerCase().includes(q) || t.keywords.includes(q)
          )
        : GENERAL_TILES,
    [q]
  );
  const filteredSports = useMemo(
    () =>
      q
        ? SPORTS_TILES.filter(
            (t) => t.label.toLowerCase().includes(q) || t.keywords.includes(q)
          )
        : SPORTS_TILES,
    [q]
  );

  if (!open) return null;

  function handleHandleDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { startY: e.clientY, startPct: sheetHeightPct };
  }

  function handleHandleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    const vh = window.innerHeight || 800;
    const deltaPct = ((dragRef.current.startY - e.clientY) / vh) * 100;
    const next = Math.max(24, Math.min(94, dragRef.current.startPct + deltaPct));
    setSheetHeightPct(next);
  }

  function handleHandleUp() {
    if (!dragRef.current) return;
    dragRef.current = null;
    if (sheetHeightPct < 36) {
      setSubPicker('none');
      setSheetHeightPct(58);
      onClose();
    } else if (sheetHeightPct > 74) {
      setSheetHeightPct(92);
    } else {
      setSheetHeightPct(58);
    }
  }

  function openForm(
    type: StoryStickerType,
    defaults: { title?: string; secondary?: string; optA?: string; optB?: string; scoreA?: string; scoreB?: string }
  ) {
    setFormType(type);
    setFormTitle(defaults.title || '');
    setFormSecondary(defaults.secondary || '');
    setFormOptA(defaults.optA || '');
    setFormOptB(defaults.optB || '');
    setFormScoreA(defaults.scoreA || '');
    setFormScoreB(defaults.scoreB || '');
    setSubPicker('form');
  }

  function handleGeneralClick(id: GeneralActionId) {
    if (id === 'mention') {
      onClose();
      onOpenMention();
    } else if (id === 'music') {
      onMusicTap();
    } else if (id === 'photo') {
      onTriggerAddMedia();
      onClose();
    } else if (id === 'stickers') {
      setSubPicker('emoji');
    } else if (id === 'gifs') {
      setSubPicker('gifs');
    } else if (id === 'frames') {
      onAddSticker({ kind: 'sticker', stickerType: 'frame', label: 'MATCH DAY FRAME', x: 50, y: 50, scale: 1, rotation: 0 });
      onClose();
    } else if (id === 'cutouts') {
      onAddSticker({ kind: 'sticker', stickerType: 'cutout', label: 'MVP', primaryText: '★ STAR PLAY ★', x: 50, y: 45, scale: 1, rotation: -4 });
      onClose();
    } else if (id === 'highlight') {
      onAddSticker({ kind: 'sticker', stickerType: 'highlight', label: 'Highlight', primaryText: 'Moment of the Match', x: 50, y: 48, scale: 1, rotation: 0 });
      onClose();
    } else if (id === 'location') {
      openForm('location', { title: 'Stadium Ground' });
    } else if (id === 'hashtag') {
      openForm('hashtag', { title: 'MaidanLive' });
    } else if (id === 'link') {
      openForm('link', { title: 'View Details', secondary: 'maidanlive.in' });
    } else if (id === 'questions') {
      openForm('questions', { title: 'Ask me anything about the match!' });
    } else if (id === 'poll') {
      openForm('poll', { title: 'Who wins today?', optA: 'YES', optB: 'NO' });
    } else if (id === 'countdown') {
      openForm('countdown', { title: 'Next Match', secondary: 'Tomorrow · 6:00 PM' });
    }
  }

  function handleSportsClick(id: SportsActionId) {
    if (id === 'live_score') {
      onClose();
      onOpenLiveScore?.();
    } else if (id === 'player_stats') {
      onClose();
      onOpenPlayerStats?.();
    } else if (id === 'academy_spotlight') {
      onClose();
      onOpenAcademySpotlight?.();
    } else if (id === 'huddle_replay') {
      onClose();
      onOpenEcosystemHub?.('replay');
    } else if (id === 'team_huddle') {
      onClose();
      onOpenEcosystemHub?.('team');
    } else if (id === 'match_memories') {
      onClose();
      onOpenEcosystemHub?.('memories');
    } else if (id === 'open_challenges') {
      onClose();
      onOpenEcosystemHub?.('challenges');
    } else if (id === 'sports_moments') {
      onClose();
      onOpenEcosystemHub?.('moments');
    } else if (id === 'match_prediction') {
      openForm('match_prediction', { title: 'Who will win?', optA: 'Team A', optB: 'Team B' });
    } else if (id === 'watch_live') {
      openForm('watch_live', { title: 'Watch Live Now', secondary: 'Tap to join broadcast' });
    } else if (id === 'join_tournament') {
      openForm('join_tournament', { title: 'Summer Cup 2026', secondary: 'Registration Open' });
    } else if (id === 'player_achievement') {
      openForm('player_achievement', { title: 'Man of the Match', secondary: `${defaultPlayerName} · Verified` });
    } else if (id === 'match_countdown') {
      openForm('match_countdown', { title: 'Match Starts In', secondary: '02h : 45m' });
    } else if (id === 'tournament_countdown') {
      openForm('tournament_countdown', { title: 'Tournament Kickoff', secondary: '03 Days : 12 Hrs' });
    } else if (id === 'team_academy_tag') {
      openForm('team_academy_tag', { title: 'Maidan Warriors', secondary: 'Verified Squad' });
    } else if (id === 'match_result') {
      openForm('match_result', { title: 'FULL TIME', optA: 'Team A', optB: 'Team B', scoreA: '2', scoreB: '1' });
    } else if (id === 'scoreboard') {
      openForm('scoreboard', { title: 'LIVE SCORE', optA: 'IND', optB: 'AUS', scoreA: '164/4', scoreB: '158/6' });
    } else if (id === 'player_id_card') {
      openForm('player_id_card', { title: defaultPlayerName, secondary: 'ML-PLY-VERIFIED' });
    } else if (id === 'find_teammates') {
      openForm('find_teammates', { title: 'Looking for Players', secondary: 'Weekend Match · DM to join' });
    }
  }

  function submitForm() {
    onAddSticker({
      kind: 'sticker',
      stickerType: formType,
      label: formTitle.trim() || 'Sticker',
      primaryText: formTitle.trim() || 'Sticker',
      secondaryText: formSecondary.trim(),
      optionA: formOptA.trim(),
      optionB: formOptB.trim(),
      scoreA: formScoreA.trim(),
      scoreB: formScoreB.trim(),
      x: 50,
      y: 48,
      scale: 1,
      rotation: 0,
    });
    setSubPicker('none');
    onClose();
  }

  const needsOptions = formType === 'poll' || formType === 'match_prediction' || formType === 'match_result' || formType === 'scoreboard';
  const needsScores = formType === 'match_result' || formType === 'scoreboard';

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSubPicker('none');
          onClose();
        }
      }}
      className="absolute inset-0 z-[55] bg-black/45 backdrop-blur-[2px] flex items-end animate-in fade-in duration-150"
    >
      <div
        style={{ height: `${sheetHeightPct}%` }}
        className="w-full rounded-t-[28px] bg-[#0F131C]/95 backdrop-blur-xl border-t border-white/15 shadow-2xl flex flex-col overflow-hidden transition-[height] duration-150 ease-out text-white"
      >
        {/* Draggable Handle */}
        <div
          onPointerDown={handleHandleDown}
          onPointerMove={handleHandleMove}
          onPointerUp={handleHandleUp}
          onPointerCancel={handleHandleUp}
          className="pt-2.5 pb-1.5 flex justify-center cursor-ns-resize touch-none shrink-0"
        >
          <span className="w-11 h-1 rounded-full bg-white/30" />
        </div>

        {/* Search Bar + Add Media (+) */}
        <div className="px-3.5 pb-2.5 flex items-center gap-2 shrink-0">
          <div className="flex-1 min-w-0 h-10 rounded-full bg-white/10 border border-white/12 px-3.5 flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-300 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stickers, sports..."
              className="flex-1 min-w-0 bg-transparent text-[13px] text-white placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onTriggerAddMedia();
              onClose();
            }}
            aria-label="Add media layer"
            className="h-10 px-3 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 shadow-[0_4px_14px_rgba(255,107,0,0.4)] cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.8} />
            <span>Media</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 pb-3 space-y-4">
          {subPicker === 'emoji' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-200">MaidanLive Stickers &amp; Emoji</span>
                <button
                  type="button"
                  onClick={() => setSubPicker('none')}
                  className="text-xs font-bold text-[#FF6B00] cursor-pointer"
                >
                  Back
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MAIDAN_BADGE_STICKERS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      onAddSticker({ kind: 'sticker', stickerType: 'badge', label: b, primaryText: b, x: 50, y: 46, scale: 1, rotation: 0 });
                      setSubPicker('none');
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#FF6B00]/25 border border-white/15 text-[11px] font-extrabold tracking-wide cursor-pointer"
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2 pt-1">
                {MAIDAN_SPORTS_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      onAddSticker({ kind: 'sticker', stickerType: 'emoji', label: em, primaryText: em, x: 50, y: 45, scale: 1, rotation: 0 });
                      setSubPicker('none');
                      onClose();
                    }}
                    className="h-11 rounded-xl bg-white/5 hover:bg-white/15 text-2xl flex items-center justify-center cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          ) : subPicker === 'gifs' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-200">Animated Score Reactions</span>
                <button
                  type="button"
                  onClick={() => setSubPicker('none')}
                  className="text-xs font-bold text-[#FF6B00] cursor-pointer"
                >
                  Back
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {MAIDAN_ANIMATED_REACTIONS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      onAddSticker({
                        kind: 'sticker',
                        stickerType: 'gif',
                        label: item.label,
                        primaryText: item.label,
                        accentColor: item.color,
                        x: 50,
                        y: 44,
                        scale: 1,
                        rotation: -4,
                      });
                      setSubPicker('none');
                      onClose();
                    }}
                    style={{ borderColor: `${item.color}66`, backgroundColor: `${item.color}22` }}
                    className="h-16 rounded-2xl border font-display text-lg font-black tracking-tight text-white flex items-center justify-center animate-pulse cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : subPicker === 'form' ? (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF6B00]">
                  Customize {formType.replace(/_/g, ' ')}
                </span>
                <button
                  type="button"
                  onClick={() => setSubPicker('none')}
                  className="text-xs font-bold text-slate-300 cursor-pointer"
                >
                  Back
                </button>
              </div>
              <input
                type="text"
                maxLength={60}
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Title or label..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FF6B00]"
              />
              {!needsOptions && (
                <input
                  type="text"
                  maxLength={80}
                  value={formSecondary}
                  onChange={(e) => setFormSecondary(e.target.value)}
                  placeholder="Subtitle, time, or URL (optional)..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FF6B00]"
                />
              )}
              {needsOptions && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={formOptA}
                    onChange={(e) => setFormOptA(e.target.value)}
                    placeholder="Team / Option A"
                    className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
                  />
                  <input
                    type="text"
                    maxLength={24}
                    value={formOptB}
                    onChange={(e) => setFormOptB(e.target.value)}
                    placeholder="Team / Option B"
                    className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>
              )}
              {needsScores && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    maxLength={12}
                    value={formScoreA}
                    onChange={(e) => setFormScoreA(e.target.value)}
                    placeholder="Score A (e.g. 2)"
                    className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
                  />
                  <input
                    type="text"
                    maxLength={12}
                    value={formScoreB}
                    onChange={(e) => setFormScoreB(e.target.value)}
                    placeholder="Score B (e.g. 1)"
                    className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={submitForm}
                className="w-full py-2.5 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-extrabold shadow-lg cursor-pointer"
              >
                Add to Huddle
              </button>
            </div>
          ) : (
            <>
              {/* Recent Stickers Row */}
              {recentLabels.length > 0 && !q && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                    Recent
                  </p>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {recentLabels.slice(0, 8).map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => {
                          onAddSticker({
                            kind: 'sticker',
                            stickerType: lbl.length <= 3 ? 'emoji' : 'badge',
                            label: lbl,
                            primaryText: lbl,
                            x: 50,
                            y: 45,
                            scale: 1,
                            rotation: 0,
                          });
                          onClose();
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/16 border border-white/10 text-xs font-bold cursor-pointer"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* General Stickers 4-Col Grid */}
              {filteredGeneral.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {filteredGeneral.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => handleGeneralClick(tile.id as GeneralActionId)}
                        className="min-h-[72px] rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.96] border border-white/[0.09] px-1.5 py-2 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Icon className={`w-5 h-5 ${tile.colorClass}`} />
                        <span className="text-[10.5px] font-bold text-slate-100 leading-tight text-center">
                          {tile.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Sports Stickers — MaidanLive Exclusive */}
              {filteredSports.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="flex-1 h-px bg-white/12" />
                    <span className="text-[11px] font-extrabold text-orange-300 whitespace-nowrap">
                      Sports Stickers (MaidanLive Exclusive)
                    </span>
                    <span className="flex-1 h-px bg-white/12" />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {filteredSports.map((tile) => {
                      const Icon = tile.icon;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() => handleSportsClick(tile.id as SportsActionId)}
                          className="min-h-[78px] rounded-2xl bg-[#2A1112]/85 hover:bg-[#3A1617] active:scale-[0.96] border border-[#FF6B00]/30 px-1.5 py-2 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <Icon className={`w-5 h-5 ${tile.colorClass}`} />
                          <span className="text-[10px] font-bold text-white leading-tight text-center">
                            {tile.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredGeneral.length === 0 && filteredSports.length === 0 && (
                <p className="text-center text-xs text-slate-400 py-8">No matching stickers found.</p>
              )}
            </>
          )}
        </div>

        {/* Bottom Minimize/Close Chevron Pill */}
        <div className="py-2 flex justify-center shrink-0 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => {
              setSubPicker('none');
              setSheetHeightPct(58);
              onClose();
            }}
            aria-label="Close sticker drawer"
            className="w-12 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
