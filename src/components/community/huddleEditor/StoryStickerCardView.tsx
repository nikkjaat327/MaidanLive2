import {
  Award,
  Clock,
  Hash,
  Heart,
  IdCard,
  Link2,
  MapPin,
  Radio,
  Trophy,
  UserPlus,
  BadgeCheck,
  Bookmark,
  Flame,
  GraduationCap,
  Users,
} from 'lucide-react';
import type { StoryStickerLayer } from './types.ts';
import { LiveScoreStickerCard, PlayerStatsStickerCard } from './LiveScoreStickerCard.tsx';
import { EntityMentionStickerView } from './EntityMentionStickerView.tsx';

export function StoryStickerCardView({ sticker }: { sticker: StoryStickerLayer }) {
  const title = sticker.primaryText || sticker.label;

  switch (sticker.stickerType) {
    case 'emoji':
      return <span className="text-[52px] leading-none drop-shadow-xl block">{title}</span>;

    case 'badge':
      return (
        <span className="px-4 py-1.5 rounded-xl bg-slate-950/88 border border-white/25 text-white font-display font-black text-sm tracking-wider uppercase shadow-xl whitespace-nowrap inline-block">
          {title}
        </span>
      );

    case 'gif':
      return (
        <span
          style={{
            backgroundColor: sticker.accentColor || '#FF6B00',
            boxShadow: `0 8px 24px ${sticker.accentColor || '#FF6B00'}66`,
          }}
          className="px-4 py-2 rounded-2xl border-2 border-white/80 text-white font-display font-black text-lg tracking-tight whitespace-nowrap inline-block animate-pulse"
        >
          {title}
        </span>
      );

    case 'frame':
      return (
        <div className="w-44 h-48 rounded-2xl border-[6px] border-white/90 bg-white/5 shadow-2xl flex flex-col justify-end p-2">
          <span className="bg-white text-slate-900 rounded-md px-2 py-0.5 text-[10px] font-black text-center uppercase tracking-wider">
            {title}
          </span>
        </div>
      );

    case 'cutout':
      return (
        <div className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FF6B00] to-amber-500 border-2 border-white text-white font-display font-black text-sm tracking-wide shadow-2xl whitespace-nowrap">
          {title}
        </div>
      );

    case 'location':
      return (
        <div className="px-3.5 py-2 rounded-xl bg-white/95 text-slate-900 shadow-xl inline-flex items-center gap-1.5 whitespace-nowrap">
          <MapPin className="w-4 h-4 text-[#A855F7] shrink-0" />
          <span className="font-extrabold text-sm tracking-tight">{title}</span>
        </div>
      );

    case 'hashtag':
      return (
        <div className="px-3.5 py-1.5 rounded-xl bg-white/95 text-[#FF6B00] shadow-xl inline-flex items-center gap-1 whitespace-nowrap">
          <Hash className="w-4 h-4 shrink-0" />
          <span className="font-display font-black text-base uppercase tracking-tight">
            {title.replace(/^#/, '')}
          </span>
        </div>
      );

    case 'link':
      return (
        <div className="px-3.5 py-2 rounded-xl bg-white/95 text-slate-900 shadow-xl inline-flex items-center gap-2 whitespace-nowrap">
          <Link2 className="w-4 h-4 text-[#0095F6] shrink-0" />
          <div className="text-left leading-tight">
            <p className="text-xs font-extrabold">{title}</p>
            {sticker.secondaryText && (
              <p className="text-[10px] text-slate-500 truncate max-w-[140px]">
                {sticker.secondaryText}
              </p>
            )}
          </div>
        </div>
      );

    case 'highlight':
      return (
        <div className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-xl inline-flex items-center gap-2 whitespace-nowrap border border-white/40">
          <Heart className="w-4 h-4 fill-white shrink-0" />
          <span className="text-xs font-extrabold">{title}</span>
        </div>
      );

    case 'questions':
      return (
        <div className="w-56 rounded-2xl overflow-hidden bg-white text-slate-900 shadow-2xl border border-white/60">
          <div className="bg-gradient-to-r from-[#FF6B00] to-amber-500 px-3 py-2 text-center">
            <p className="text-xs font-black text-white leading-snug">{title}</p>
          </div>
          <div className="px-3 py-2.5 text-center bg-slate-50">
            <p className="text-[11px] font-semibold text-slate-400">Type something...</p>
          </div>
        </div>
      );

    case 'poll':
    case 'match_prediction':
      return (
        <div className="w-56 rounded-2xl overflow-hidden bg-[#0F172A]/92 text-white shadow-2xl border border-white/25 backdrop-blur-md">
          <div className="px-3 py-2 bg-[#FF6B00] text-center flex items-center justify-center gap-1.5">
            {sticker.stickerType === 'match_prediction' && <Trophy className="w-3.5 h-3.5 shrink-0" />}
            <p className="text-xs font-black leading-snug">{title}</p>
          </div>
          <div className="p-2.5 grid grid-cols-2 gap-2">
            <div className="py-2 px-1 rounded-xl bg-white/12 text-center text-xs font-extrabold truncate">
              {sticker.optionA || 'YES'}
            </div>
            <div className="py-2 px-1 rounded-xl bg-white/12 text-center text-xs font-extrabold truncate">
              {sticker.optionB || 'NO'}
            </div>
          </div>
        </div>
      );

    case 'match_result':
    case 'scoreboard':
      return (
        <div className="w-60 rounded-2xl overflow-hidden bg-[#0B111E]/95 text-white shadow-2xl border border-[#FF6B00]/50">
          <div className="px-3 py-1.5 bg-[#FF6B00] flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
            <span>{title}</span>
            <span>{sticker.stickerType === 'scoreboard' ? '● LIVE' : 'FINAL'}</span>
          </div>
          <div className="px-3.5 py-3 flex items-center justify-between gap-2">
            <div className="text-center flex-1 min-w-0">
              <p className="text-[11px] font-bold text-slate-300 truncate">{sticker.optionA || 'TEAM A'}</p>
              <p className="font-display text-xl font-black text-white tabular-nums">
                {sticker.scoreA || '0'}
              </p>
            </div>
            <span className="text-xs font-black text-[#FF6B00]">VS</span>
            <div className="text-center flex-1 min-w-0">
              <p className="text-[11px] font-bold text-slate-300 truncate">{sticker.optionB || 'TEAM B'}</p>
              <p className="font-display text-xl font-black text-white tabular-nums">
                {sticker.scoreB || '0'}
              </p>
            </div>
          </div>
        </div>
      );

    case 'watch_live':
      return (
        <div className="px-4 py-2 rounded-full bg-red-600 text-white shadow-2xl border-2 border-white/75 inline-flex items-center gap-2 whitespace-nowrap">
          <Radio className="w-4 h-4 animate-pulse shrink-0" />
          <div className="text-left leading-tight">
            <p className="text-xs font-black uppercase tracking-wide">{title}</p>
            {sticker.secondaryText && <p className="text-[9.5px] text-white/85">{sticker.secondaryText}</p>}
          </div>
        </div>
      );

    case 'join_tournament':
      return (
        <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#EA580C] to-amber-500 text-white shadow-2xl border border-white/40 inline-flex items-center gap-2.5 whitespace-nowrap">
          <Trophy className="w-5 h-5 shrink-0" />
          <div className="text-left leading-tight">
            <p className="text-xs font-black">{title}</p>
            <p className="text-[10px] font-bold text-white/90">{sticker.secondaryText || 'Join Tournament'}</p>
          </div>
        </div>
      );

    case 'player_achievement':
      return (
        <div className="px-4 py-2.5 rounded-2xl bg-slate-950/92 text-white shadow-2xl border border-amber-400/60 inline-flex items-center gap-2.5 whitespace-nowrap">
          <Award className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="text-left leading-tight">
            <p className="text-xs font-black text-amber-300">{title}</p>
            {sticker.secondaryText && <p className="text-[10px] text-slate-300">{sticker.secondaryText}</p>}
          </div>
        </div>
      );

    case 'countdown':
    case 'match_countdown':
    case 'tournament_countdown':
      return (
        <div className="w-52 rounded-2xl bg-slate-950/92 border border-white/25 text-white p-3 text-center shadow-2xl space-y-1">
          <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#FF8C33]">
            <Clock className="w-3 h-3" />
            <span>{title}</span>
          </div>
          <p className="font-display text-lg font-black tabular-nums tracking-wide">
            {sticker.secondaryText || '02h : 30m : 00s'}
          </p>
        </div>
      );

    case 'team_academy_tag':
      return (
        <div className="px-4 py-2 rounded-2xl bg-white/95 text-slate-900 shadow-2xl inline-flex items-center gap-2 whitespace-nowrap">
          <Users className="w-4 h-4 text-[#FF6B00] shrink-0" />
          <div className="text-left leading-tight">
            <p className="text-xs font-black">{title}</p>
            {sticker.secondaryText && <p className="text-[10px] text-slate-500">{sticker.secondaryText}</p>}
          </div>
        </div>
      );

    case 'player_id_card':
      return (
        <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-br from-emerald-700 to-slate-900 text-white shadow-2xl border border-emerald-400/50 inline-flex items-center gap-2.5 whitespace-nowrap">
          <IdCard className="w-5 h-5 text-emerald-300 shrink-0" />
          <div className="text-left leading-tight">
            <p className="text-xs font-black">{title}</p>
            <p className="text-[10px] font-mono text-emerald-200">{sticker.secondaryText || 'VERIFIED PLAYER'}</p>
          </div>
        </div>
      );

    case 'find_teammates':
      return (
        <div className="px-4 py-2 rounded-2xl bg-[#FF6B00] text-white shadow-2xl border border-white/50 inline-flex items-center gap-2 whitespace-nowrap">
          <UserPlus className="w-4 h-4 shrink-0" />
          <div className="text-left leading-tight">
            <p className="text-xs font-black">{title}</p>
            {sticker.secondaryText && <p className="text-[10px] text-white/90">{sticker.secondaryText}</p>}
          </div>
        </div>
      );

    case 'live_score':
      if (sticker.scoreSnapshot) {
        return (
          <LiveScoreStickerCard
            snapshot={sticker.scoreSnapshot}
            displayMode={sticker.displayMode || 'expanded'}
          />
        );
      }
      return null;

    case 'player_stats':
      if (sticker.statsSnapshot) {
        return <PlayerStatsStickerCard stats={sticker.statsSnapshot} />;
      }
      return null;

    case 'entity_mention':
      return (
        <EntityMentionStickerView
          entityType={sticker.entityType || 'team'}
          name={sticker.label}
          logoUrl={sticker.logoUrl}
          isVerified={sticker.isVerified}
          styleVariant={sticker.styleVariant || 'glass-dark'}
        />
      );

    case 'academy_spotlight':
      return (
        <div className="w-[248px] rounded-2xl border border-white/30 bg-[#101624]/92 p-3.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#FF6B00] shrink-0" />
            <span
              className="rounded px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white"
              style={{ backgroundColor: sticker.accentColor || '#FF6B00' }}
            >
              {sticker.secondaryText || 'ACADEMY SPOTLIGHT'}
            </span>
          </div>
          <p className="mt-2 text-sm font-black leading-snug">{title}</p>
          {sticker.subtitle && <p className="mt-0.5 text-xs text-slate-300 truncate">{sticker.subtitle}</p>}
          <div className="mt-2.5 rounded-xl bg-[#FF6B00] px-3 py-1.5 text-center text-xs font-extrabold text-white">
            {sticker.ctaLabel || 'View Academy'}
          </div>
        </div>
      );

    case 'challenge_card':
      return (
        <div className="w-[238px] rounded-2xl border border-orange-500/50 bg-gradient-to-br from-[#23120B]/95 to-[#121622]/95 p-3.5 text-white shadow-2xl">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-orange-400">
            <Flame className="h-3.5 w-3.5" />
            <span>Open Challenge</span>
          </div>
          <p className="mt-1.5 text-sm font-black leading-snug">{title}</p>
          {sticker.subtitle && <p className="mt-0.5 text-[11px] text-slate-300">{sticker.subtitle}</p>}
          <div className="mt-2.5 rounded-xl bg-[#FF6B00] px-3 py-1.5 text-center text-[11px] font-extrabold">
            {sticker.ctaLabel || 'Accept Challenge'}
          </div>
        </div>
      );

    case 'sports_moment':
      return (
        <div className="w-[248px] rounded-2xl border border-amber-400/60 bg-gradient-to-br from-[#1F180D]/95 to-[#0F1420]/95 p-3.5 text-white shadow-2xl">
          <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-400">
            <BadgeCheck className="h-3.5 w-3.5 text-[#0095F6]" />
            <span>Verified Sports Moment</span>
          </div>
          <p className="mt-1.5 text-base font-black leading-tight text-white">{title}</p>
          {sticker.subtitle && <p className="mt-0.5 text-[11px] text-slate-300">{sticker.subtitle}</p>}
        </div>
      );

    case 'match_memory_card':
      return (
        <div className="w-[238px] rounded-2xl border border-purple-400/50 bg-[#141224]/95 p-3.5 text-white shadow-2xl">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-purple-300">
            <Bookmark className="h-3.5 w-3.5" />
            <span>Match Memory</span>
          </div>
          <p className="mt-1.5 text-sm font-black leading-snug">{title}</p>
          {sticker.subtitle && <p className="mt-0.5 text-[11px] text-slate-300 truncate">{sticker.subtitle}</p>}
        </div>
      );

    default:
      return (
        <span className="px-3.5 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs font-extrabold shadow-lg">
          {title}
        </span>
      );
  }
}

export function drawStickerOnCanvas(
  ctx: CanvasRenderingContext2D,
  sticker: StoryStickerLayer,
  outW: number,
  outH: number
) {
  const px = (sticker.x / 100) * outW;
  const py = (sticker.y / 100) * outH;
  const title = sticker.primaryText || sticker.label;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate((sticker.rotation * Math.PI) / 180);
  ctx.scale(sticker.scale, sticker.scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (sticker.stickerType === 'emoji') {
    ctx.font = '142px sans-serif';
    ctx.fillText(title, 0, 0);
    ctx.restore();
    return;
  }

  if (sticker.stickerType === 'frame') {
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.roundRect(-240, -260, 480, 520, 36);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-190, 175, 380, 56, 16);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(title.toUpperCase(), 0, 204);
    ctx.restore();
    return;
  }

  if (
    sticker.stickerType === 'poll' ||
    sticker.stickerType === 'match_prediction' ||
    sticker.stickerType === 'match_result' ||
    sticker.stickerType === 'scoreboard'
  ) {
    const cw = 620;
    const ch = 220;
    ctx.fillStyle = 'rgba(15,23,42,0.94)';
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 34);
    ctx.fill();
    ctx.strokeStyle = '#FF6B00';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#FF6B00';
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -ch / 2, cw, 74, [34, 34, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(title, 0, -ch / 2 + 38);

    const optA = sticker.optionA || 'YES';
    const optB = sticker.optionB || 'NO';
    if (sticker.stickerType === 'match_result' || sticker.stickerType === 'scoreboard') {
      ctx.font = '700 28px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(optA, -170, 12);
      ctx.fillText(optB, 170, 12);
      ctx.font = '900 54px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(sticker.scoreA || '0', -170, 62);
      ctx.fillText(sticker.scoreB || '0', 170, 62);
      ctx.fillStyle = '#FF6B00';
      ctx.font = '900 28px system-ui, -apple-system, sans-serif';
      ctx.fillText('VS', 0, 38);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.roundRect(-270, -10, 250, 90, 24);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(20, -10, 250, 90, 24);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(optA, -145, 36);
      ctx.fillText(optB, 145, 36);
    }
    ctx.restore();
    return;
  }

  // Pill/card fallback for badges, gifs, location, hashtag, countdown, achievements, etc.
  const mainText = title;
  const subText = sticker.secondaryText || '';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  const tw = Math.max(ctx.measureText(mainText).width, subText ? ctx.measureText(subText).width * 0.72 : 0);
  const bw = Math.max(240, tw + 96);
  const bh = subText ? 148 : 96;

  const bgColor =
    sticker.stickerType === 'gif'
      ? sticker.accentColor || '#FF6B00'
      : sticker.stickerType === 'watch_live'
        ? '#DC2626'
        : sticker.stickerType === 'find_teammates' || sticker.stickerType === 'cutout'
          ? '#FF6B00'
          : sticker.stickerType === 'location' ||
              sticker.stickerType === 'hashtag' ||
              sticker.stickerType === 'link' ||
              sticker.stickerType === 'team_academy_tag'
            ? 'rgba(255,255,255,0.96)'
            : 'rgba(15,23,42,0.92)';

  const textColor =
    bgColor === 'rgba(255,255,255,0.96)'
      ? sticker.stickerType === 'hashtag'
        ? '#FF6B00'
        : '#0F172A'
      : '#FFFFFF';

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.fillText(mainText, 0, subText ? -20 : 2);
  if (subText) {
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = textColor === '#0F172A' ? '#475569' : 'rgba(255,255,255,0.85)';
    ctx.fillText(subText, 0, 28);
  }
  ctx.restore();
}
