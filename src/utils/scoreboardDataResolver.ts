import type { BroadcastOverlayConfig, LiveScoreData, LiveStreamData } from '../types/index.ts';
import type {
  CustomScoreboardElement,
  LowerThirdCategory,
  LowerThirdOverlayTemplate,
  ScoreboardBindingKey,
  ScoreboardDesignerSport,
  ScoreboardLibraryItemMeta,
} from '../types/scoreboardDesigner.ts';
import {
  DEFAULT_CANVAS_LANDSCAPE_HEIGHT,
  DEFAULT_CANVAS_LANDSCAPE_WIDTH,
  DEFAULT_CANVAS_PORTRAIT_HEIGHT,
  DEFAULT_CANVAS_PORTRAIT_WIDTH,
  DEFAULT_LOWER_THIRD_LANDSCAPE,
  DEFAULT_LOWER_THIRD_PORTRAIT,
  LOWER_THIRD_CATEGORY_META,
  SCOREBOARD_ELEMENT_LIBRARY,
} from '../types/scoreboardDesigner.ts';
import { buildScoreboardViewModel, type ScoreboardViewModel } from '../components/obs/scoreboardViewModel.ts';
import { OBS_THEME_MAP } from '../components/obs/obsTheme.ts';
import {
  computeCricketChaseState,
  formatCricketOvers,
  getCricketBowlerLine,
  getCurrentOverBalls,
  normalizeCricketDetails,
} from './cricketScoring.ts';
import { createInitialFootballDetails, type FootballDetails } from './footballScoring.ts';
import { computeEffectiveKabaddiClock, normalizeKabaddiDetails } from './kabaddiScoring.ts';
import { normalizeVolleyballDetails } from './volleyballScoring.ts';
import { sanitizeSafeMediaOrLinkUrl } from './scoreboardCanvasNormalizer.ts';

export interface ResolvedBindingValue {
  text: string;
  imageUrl?: string;
  colorHex?: string;
  isLiveDot?: boolean;
  isServing?: boolean;
}

export function resolveScoreboardBindingValue(
  bindingKey: ScoreboardBindingKey,
  params: {
    stream: LiveStreamData;
    score: LiveScoreData | null;
    config: BroadcastOverlayConfig;
    vm?: ScoreboardViewModel;
    nowMs?: number;
  }
): ResolvedBindingValue {
  const { stream, score, config } = params;
  const nowMs = params.nowMs ?? Date.now();
  const theme = OBS_THEME_MAP[config.theme] || OBS_THEME_MAP.maidan_dark;
  const vm = params.vm || buildScoreboardViewModel(stream, score, config, theme, nowMs);
  const sport = vm.sport;

  const cricketDetails =
    sport === 'Cricket'
      ? normalizeCricketDetails((score?.sportSpecificDetails || {}) as Record<string, unknown>)
      : null;
  const cricketChase =
    cricketDetails ? computeCricketChaseState(cricketDetails, vm.primaryName, vm.secondaryName) : null;

  const kabaddiDetails =
    sport === 'Kabaddi'
      ? normalizeKabaddiDetails((score?.sportSpecificDetails || {}) as Record<string, unknown>)
      : null;
  const kabaddiClock =
    kabaddiDetails ? computeEffectiveKabaddiClock(kabaddiDetails, nowMs) : null;

  const footballDetails: FootballDetails | null =
    sport === 'Football'
      ? {
          ...createInitialFootballDetails(),
          ...((score?.sportSpecificDetails || {}) as Partial<FootballDetails>),
        }
      : null;

  const volleyballDetails =
    sport === 'Volleyball'
      ? normalizeVolleyballDetails((score?.sportSpecificDetails || {}) as Record<string, unknown>)
      : null;

  switch (bindingKey) {
    case 'match.title':
      return {
        text:
          stream.matchTitle?.trim() ||
          `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`,
      };
    case 'match.tournamentName':
      return { text: stream.tournamentName?.trim() || vm.sportLabel };
    case 'match.matchNumber':
      return { text: stream.roundName?.trim() || (stream.fixtureId ? 'Fixture' : 'MATCH') };
    case 'match.venue':
      return { text: stream.location?.trim() || 'ARENA' };
    case 'match.statusPill':
      return { text: vm.statusPillLabel, isLiveDot: vm.showLiveDot };
    case 'match.liveIndicator':
      return { text: vm.showLiveDot ? 'LIVE' : vm.statusPillLabel, isLiveDot: vm.showLiveDot };
    case 'match.timer':
      return { text: vm.centerPrimary || '00:00' };
    case 'match.periodLabel':
      return { text: vm.centerSecondary || vm.statusPillLabel };
    case 'match.situationBanner':
      return { text: vm.situationBanner || vm.footerNote || vm.tournamentName || vm.sportLabel };

    case 'teamA.name':
      return { text: vm.primaryName };
    case 'teamA.shortName':
      return { text: vm.primaryShort };
    case 'teamA.logo':
      return { text: vm.primaryShort, imageUrl: sanitizeSafeMediaOrLinkUrl(vm.primaryLogo) };
    case 'teamA.colorBar':
      return { text: '', colorHex: vm.primaryAccent || config.teamAColor };
    case 'teamA.score':
      return { text: vm.primaryScore };
    case 'teamA.subLine':
      return { text: vm.leftPlayerLine || vm.primarySub || '' };

    case 'teamB.name':
      return { text: vm.secondaryName };
    case 'teamB.shortName':
      return { text: vm.secondaryShort };
    case 'teamB.logo':
      return { text: vm.secondaryShort, imageUrl: sanitizeSafeMediaOrLinkUrl(vm.secondaryLogo) };
    case 'teamB.colorBar':
      return { text: '', colorHex: vm.secondaryAccent || config.teamBColor };
    case 'teamB.score':
      return { text: vm.secondaryScore };
    case 'teamB.subLine':
      return { text: vm.rightPlayerLine || vm.secondarySub || '' };

    case 'cricket.runs': {
      if (!cricketDetails) return { text: String(score?.teamAScore ?? 0) };
      const runs =
        cricketDetails.battingTeam === 'A' ? cricketDetails.teamARuns : cricketDetails.teamBRuns;
      return { text: String(runs) };
    }
    case 'cricket.wickets': {
      if (!cricketDetails) return { text: '0' };
      const wkts =
        cricketDetails.battingTeam === 'A'
          ? cricketDetails.teamAWickets
          : cricketDetails.teamBWickets;
      return { text: String(wkts) };
    }
    case 'cricket.overs': {
      if (!cricketDetails) return { text: '0.0' };
      const balls =
        cricketDetails.battingTeam === 'A' ? cricketDetails.teamABalls : cricketDetails.teamBBalls;
      return { text: `${formatCricketOvers(balls)}/${cricketDetails.oversLimit}` };
    }
    case 'cricket.crr':
      return { text: cricketChase ? `CRR ${cricketChase.crr}` : 'CRR 0.00' };
    case 'cricket.rrr':
      return {
        text: cricketChase?.rrr ? `RRR ${cricketChase.rrr}` : 'RRR --',
      };
    case 'cricket.target':
      return {
        text: cricketChase?.target ? `TGT ${cricketChase.target}` : '1ST INN',
      };
    case 'cricket.battingTeam':
      return {
        text: `BAT: ${vm.primaryShort}`,
      };
    case 'cricket.batsmen':
      return { text: vm.leftPlayerLine || 'BATTERS' };
    case 'cricket.batsman1': {
      const strip = vm.cricketStripDetail;
      if (strip?.strikerName) {
        return {
          text: `* ${strip.strikerName} ${strip.strikerRuns}(${strip.strikerBalls})`,
        };
      }
      return {
        text: cricketDetails?.batsman1 ? `* ${cricketDetails.batsman1}` : '* STRIKER',
      };
    }
    case 'cricket.batsman2': {
      const strip = vm.cricketStripDetail;
      if (strip?.nonStrikerName) {
        return {
          text: `${strip.nonStrikerName} ${strip.nonStrikerRuns}(${strip.nonStrikerBalls})`,
        };
      }
      return {
        text: cricketDetails?.batsman2 || 'NON-STRIKER',
      };
    }
    case 'cricket.bowler':
      return {
        text: cricketDetails ? getCricketBowlerLine(cricketDetails) || 'BOWLER' : 'BOWLER',
      };
    case 'cricket.lastOver': {
      if (!cricketDetails) return { text: '• • • • • •' };
      const balls = getCurrentOverBalls(cricketDetails);
      return { text: balls.length > 0 ? balls.join(' · ') : 'NEW OVER' };
    }

    case 'football.goalsA':
      return { text: String(score?.teamAScore ?? 0) };
    case 'football.goalsB':
      return { text: String(score?.teamBScore ?? 0) };
    case 'football.clock':
      return { text: vm.centerPrimary || '00:00' };
    case 'football.half':
      return { text: vm.centerSecondary || '1ST HALF' };
    case 'football.cardsA':
      return {
        text: footballDetails
          ? `YC ${footballDetails.teamAYellowCards} · RC ${footballDetails.teamARedCards}`
          : 'YC 0 · RC 0',
      };
    case 'football.cardsB':
      return {
        text: footballDetails
          ? `YC ${footballDetails.teamBYellowCards} · RC ${footballDetails.teamBRedCards}`
          : 'YC 0 · RC 0',
      };
    case 'football.goalEvents': {
      if (!footballDetails || !Array.isArray(footballDetails.events)) return { text: '' };
      const goals = footballDetails.events
        .filter(
          (e) =>
            e.eventType === 'GOAL' ||
            e.eventType === 'PENALTY_GOAL' ||
            e.eventType === 'OWN_GOAL'
        )
        .slice(-3)
        .map((e) => `${e.minuteLabel} ${e.playerName || e.team}`);
      return { text: goals.join(' · ') || 'NO GOALS YET' };
    }

    case 'kabaddi.pointsA':
      return { text: String(score?.teamAScore ?? 0) };
    case 'kabaddi.pointsB':
      return { text: String(score?.teamBScore ?? 0) };
    case 'kabaddi.raidPoints':
      return {
        text: kabaddiDetails
          ? `RAID ${kabaddiDetails.teamA.raidPoints} - ${kabaddiDetails.teamB.raidPoints}`
          : 'RAID 0 - 0',
      };
    case 'kabaddi.tacklePoints':
      return {
        text: kabaddiDetails
          ? `TACKLE ${kabaddiDetails.teamA.tacklePoints} - ${kabaddiDetails.teamB.tacklePoints}`
          : 'TACKLE 0 - 0',
      };
    case 'kabaddi.bonusAllOut':
      return {
        text: kabaddiDetails
          ? `B ${kabaddiDetails.teamA.bonusPoints}/AO ${kabaddiDetails.teamA.allOutPoints} · B ${kabaddiDetails.teamB.bonusPoints}/AO ${kabaddiDetails.teamB.allOutPoints}`
          : 'B 0/AO 0',
      };
    case 'kabaddi.clock':
      return {
        text: kabaddiClock?.formattedClock || vm.centerPrimary || '20:00',
      };
    case 'kabaddi.half':
      return {
        text:
          kabaddiDetails?.clock?.halfLabel ||
          kabaddiDetails?.half ||
          vm.centerSecondary ||
          '1ST HALF',
      };
    case 'kabaddi.raidTimer':
      return {
        text:
          kabaddiDetails?.clock?.raidRunning &&
          kabaddiClock &&
          kabaddiClock.raidRemainingSec > 0
            ? `RAID ${kabaddiClock.raidRemainingSec}s`
            : 'MAT LIVE',
      };

    case 'volleyball.setsScore':
      return {
        text: volleyballDetails
          ? `SETS ${volleyballDetails.teamASetsWon} - ${volleyballDetails.teamBSetsWon}`
          : `SETS ${score?.teamAScore ?? 0} - ${score?.teamBScore ?? 0}`,
      };
    case 'volleyball.currentSetPointsA': {
      const currentSetRow = volleyballDetails?.setScores?.find(
        (s) => s.set === volleyballDetails.currentSet
      );
      return {
        text: String(currentSetRow?.teamA ?? score?.teamAScore ?? 0),
      };
    }
    case 'volleyball.currentSetPointsB': {
      const currentSetRow = volleyballDetails?.setScores?.find(
        (s) => s.set === volleyballDetails.currentSet
      );
      return {
        text: String(currentSetRow?.teamB ?? score?.teamBScore ?? 0),
      };
    }
    case 'volleyball.servingIndicator':
      return {
        text:
          volleyballDetails?.servingTeam === 'B'
            ? `SERVE: ${vm.secondaryShort}`
            : `SERVE: ${vm.primaryShort}`,
        isServing: true,
      };

    default:
      return { text: '' };
  }
}

export function buildElementFromLibraryItem(
  meta: ScoreboardLibraryItemMeta,
  opts?: { x?: number; y?: number; zIndex?: number; teamAColor?: string; teamBColor?: string }
): CustomScoreboardElement {
  const uid = `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const isScore =
    meta.bindingKey?.endsWith('.score') ||
    meta.bindingKey?.includes('goals') ||
    meta.bindingKey?.includes('points');
  const isColorBar = meta.bindingKey?.endsWith('.colorBar');
  const isShape = meta.kind === 'shape';

  return {
    id: uid,
    kind: meta.kind,
    layerName: meta.label,
    ...(meta.bindingKey ? { bindingKey: meta.bindingKey } : {}),
    ...(meta.shapeKind ? { shapeKind: meta.shapeKind } : {}),
    x: opts?.x ?? 24,
    y: opts?.y ?? 20,
    width: meta.defaultW,
    height: meta.defaultH,
    rotation: 0,
    zIndex: opts?.zIndex ?? 10,
    locked: false,
    visible: true,
    paddingX: 8,
    paddingY: 3,
    ...(meta.sampleText ? { text: meta.sampleText } : {}),
    ...(meta.kind === 'qr' ? { qrUrl: 'https://maidanlive.com' } : {}),
    fontFamily: isScore ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : '"Rajdhani", "Plus Jakarta Sans", sans-serif',
    fontSize: isScore ? 26 : 16,
    fontWeight: isScore ? '900' : '800',
    fontColor: '#FFFFFF',
    textAlign: 'center',
    verticalAlign: 'middle',
    textTransform: 'uppercase',
    backgroundColor: isColorBar
      ? meta.bindingKey?.startsWith('teamA')
        ? opts?.teamAColor || '#EA580C'
        : opts?.teamBColor || '#2563EB'
      : isShape
        ? '#1E293B'
        : isScore
          ? '#0F172A'
          : 'transparent',
    backgroundOpacity: isShape || isColorBar || isScore ? 0.92 : 1,
    borderWidth: isScore ? 1 : 0,
    borderColor: isScore ? '#475569' : '#334155',
    borderStyle: 'solid',
    borderRadius: meta.shapeKind === 'circle' ? 999 : isShape ? 10 : isScore ? 8 : 4,
    opacity: 1,
    glowColor: '#EA580C',
    glowIntensity: 0,
  };
}

export function createStarterCanvasElements(
  sport: ScoreboardDesignerSport | 'All',
  isPortrait = false
): CustomScoreboardElement[] {
  const w = isPortrait ? DEFAULT_CANVAS_PORTRAIT_WIDTH : DEFAULT_CANVAS_LANDSCAPE_WIDTH;
  const h = isPortrait ? DEFAULT_CANVAS_PORTRAIT_HEIGHT : DEFAULT_CANVAS_LANDSCAPE_HEIGHT;

  const findMeta = (id: string): ScoreboardLibraryItemMeta =>
    SCOREBOARD_ELEMENT_LIBRARY.find((m) => m.id === id) || SCOREBOARD_ELEMENT_LIBRARY[0];

  const bgPanel = buildElementFromLibraryItem(findMeta('lib_rect_box'), {
    x: 0,
    y: 0,
    zIndex: 1,
  });
  bgPanel.layerName = 'Scoreboard Base Plate';
  bgPanel.width = w;
  bgPanel.height = h;
  bgPanel.backgroundColor = '#090D1A';
  bgPanel.backgroundOpacity = 0.94;
  bgPanel.borderWidth = 2;
  bgPanel.borderColor = '#334155';
  bgPanel.borderRadius = 12;

  const colorA = buildElementFromLibraryItem(findMeta('lib_teamA_color'), { x: 10, y: 12, zIndex: 3 });
  colorA.height = isPortrait ? 78 : 64;
  const logoA = buildElementFromLibraryItem(findMeta('lib_teamA_logo'), { x: 26, y: 20, zIndex: 4 });
  const nameA = buildElementFromLibraryItem(
    findMeta(isPortrait ? 'lib_teamA_abbr' : 'lib_teamA_name'),
    { x: 78, y: 24, zIndex: 5 }
  );
  nameA.textAlign = 'left';
  nameA.width = isPortrait ? 130 : 210;

  const scoreA = buildElementFromLibraryItem(findMeta('lib_teamA_score'), {
    x: isPortrait ? 215 : 295,
    y: 20,
    zIndex: 6,
  });
  scoreA.width = isPortrait ? 120 : 138;
  scoreA.height = 46;

  const liveBadge = buildElementFromLibraryItem(findMeta('lib_live_indicator'), {
    x: Math.round(w / 2 - 48),
    y: 12,
    zIndex: 7,
  });
  liveBadge.width = 96;
  liveBadge.height = 26;
  liveBadge.backgroundColor = '#DC2626';
  liveBadge.borderRadius = 999;
  liveBadge.fontSize = 13;

  const periodLbl = buildElementFromLibraryItem(findMeta('lib_period_info'), {
    x: Math.round(w / 2 - 75),
    y: 44,
    zIndex: 7,
  });
  periodLbl.width = 150;
  periodLbl.height = 28;
  periodLbl.fontSize = 14;
  periodLbl.fontColor = '#CBD5E1';

  const scoreB = buildElementFromLibraryItem(findMeta('lib_teamB_score'), {
    x: isPortrait ? w - 335 : w - 435,
    y: 20,
    zIndex: 6,
  });
  scoreB.width = isPortrait ? 120 : 138;
  scoreB.height = 46;

  const nameB = buildElementFromLibraryItem(
    findMeta(isPortrait ? 'lib_teamB_abbr' : 'lib_teamB_name'),
    { x: isPortrait ? w - 210 : w - 290, y: 24, zIndex: 5 }
  );
  nameB.textAlign = 'right';
  nameB.width = isPortrait ? 130 : 210;

  const logoB = buildElementFromLibraryItem(findMeta('lib_teamB_logo'), {
    x: w - 72,
    y: 20,
    zIndex: 4,
  });
  const colorB = buildElementFromLibraryItem(findMeta('lib_teamB_color'), {
    x: w - 20,
    y: 12,
    zIndex: 3,
  });
  colorB.height = isPortrait ? 78 : 64;

  const subStrip = buildElementFromLibraryItem(findMeta('lib_rect_box'), {
    x: 0,
    y: h - 38,
    zIndex: 2,
  });
  subStrip.layerName = 'Bottom Telemetry Strip';
  subStrip.width = w;
  subStrip.height = 38;
  subStrip.backgroundColor = '#050814';
  subStrip.backgroundOpacity = 0.96;
  subStrip.borderRadius = 0;

  const situation = buildElementFromLibraryItem(findMeta('lib_situation'), {
    x: 20,
    y: h - 32,
    zIndex: 8,
  });
  situation.textAlign = 'left';
  situation.width = Math.round(w * 0.56);
  situation.fontSize = 14;
  situation.fontColor = '#FCD34D';

  const brandBug = buildElementFromLibraryItem(findMeta('lib_brand_logo'), {
    x: w - 76,
    y: h - 35,
    zIndex: 8,
  });
  brandBug.width = 62;
  brandBug.height = 32;

  const els: CustomScoreboardElement[] = [
    bgPanel,
    subStrip,
    colorA,
    colorB,
    logoA,
    logoB,
    nameA,
    nameB,
    scoreA,
    scoreB,
    liveBadge,
    periodLbl,
    situation,
    brandBug,
  ];

  if (sport === 'Cricket') {
    const batters = buildElementFromLibraryItem(findMeta('lib_cric_batters'), {
      x: 20,
      y: h - 66,
      zIndex: 8,
    });
    batters.textAlign = 'left';
    batters.width = Math.round(w * 0.45);
    batters.height = 24;
    batters.fontSize = 13;

    const bowler = buildElementFromLibraryItem(findMeta('lib_cric_bowler'), {
      x: w - Math.round(w * 0.42),
      y: h - 66,
      zIndex: 8,
    });
    bowler.textAlign = 'right';
    bowler.width = Math.round(w * 0.39);
    bowler.height = 24;
    bowler.fontSize = 13;

    els.push(batters, bowler);
  } else if (sport === 'Kabaddi') {
    const raid = buildElementFromLibraryItem(findMeta('lib_kbd_raid'), {
      x: 20,
      y: h - 66,
      zIndex: 8,
    });
    raid.width = 200;
    raid.height = 24;
    raid.fontSize = 13;

    const tackle = buildElementFromLibraryItem(findMeta('lib_kbd_tackle'), {
      x: w - 220,
      y: h - 66,
      zIndex: 8,
    });
    tackle.width = 200;
    tackle.height = 24;
    tackle.fontSize = 13;
    els.push(raid, tackle);
  }

  return els;
}

export function createDefaultLowerThirdOverlay(
  category: LowerThirdCategory
): LowerThirdOverlayTemplate {
  const meta =
    LOWER_THIRD_CATEGORY_META.find((c) => c.id === category) || LOWER_THIRD_CATEGORY_META[0];
  const uid = `lt_${category}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

  const presets: Record<LowerThirdCategory, Partial<LowerThirdOverlayTemplate>> = {
    advertisement: {
      badgeText: 'OFFICIAL SPONSOR',
      headline: 'Powering Live Grassroots Sports Across India',
      subtitle: 'Scan the QR code to explore tournament gear & exclusive offers',
      ctaText: 'Visit Partner',
      tickerMode: false,
      durationSeconds: 15,
    },
    sponsor_banner: {
      badgeText: 'TITLE PARTNER',
      headline: 'Presented By Arena Sports & Hydration Co.',
      subtitle: 'Official Match Broadcast Partner',
      ctaText: 'Learn More',
      tickerMode: false,
      durationSeconds: 15,
    },
    promotional_offer: {
      badgeText: 'LIMITED OFFER',
      headline: 'Flat 25% Off Matchday Jerseys & Kits',
      subtitle: 'Valid during tonight’s live broadcast only',
      discountText: '25% OFF',
      couponCode: 'MAIDAN25',
      validUntilText: 'Ends at final whistle',
      ctaText: 'Claim Offer',
      durationSeconds: 20,
    },
    custom_announcement: {
      badgeText: 'MATCH UPDATE',
      headline: 'Next Semi-Final Starts Immediately After This Match',
      subtitle: 'Stay tuned to MaidanLive for post-match presentations & MVP awards',
      tickerMode: true,
      durationSeconds: 18,
    },
    tournament_promo: {
      badgeText: 'TOURNAMENT CENTRAL',
      headline: 'Follow Full Fixtures, Points Table & Player Stats Live',
      subtitle: 'Watch every knockout clash in HD on MaidanLive',
      ctaText: 'View Bracket',
      durationSeconds: 15,
    },
    team_announcement: {
      badgeText: 'TEAM SPOTLIGHT',
      headline: 'Official Playing Squad & Impact Substitutes Announced',
      subtitle: 'Updated live team sheet powered by Tournament Operations',
      durationSeconds: 14,
    },
    broadcaster_message: {
      badgeText: 'MAIDANLIVE',
      headline: 'Subscribe & Share Live Match Link With Your Squad',
      subtitle: 'Real-time match telemetry & interactive fan polls active now',
      tickerMode: true,
      durationSeconds: 15,
    },
    emergency_info: {
      badgeText: 'URGENT NOTICE',
      headline: 'Play Temporarily Paused — Weather / Ground Safety Advisory',
      subtitle: 'Match officials will resume play shortly. Stay tuned for official updates.',
      backgroundColor: '#450A0A',
      gradientFrom: '#7F1D1D',
      gradientTo: '#450A0A',
      accentColor: '#EF4444',
      borderColor: '#FCA5A5',
      durationSeconds: 0,
    },
  };

  const p = presets[category] || {};

  return {
    id: uid,
    name: `${meta.shortLabel} Banner`,
    category,
    badgeText: p.badgeText || meta.shortLabel.toUpperCase(),
    headline: p.headline || 'Live Broadcast Notice',
    subtitle: p.subtitle || '',
    ctaText: p.ctaText || '',
    ctaUrl: '',
    imageUrl: '',
    imageFit: 'contain',
    qrUrl: '',
    discountText: p.discountText || '',
    couponCode: p.couponCode || '',
    countdownEndIso: '',
    validUntilText: p.validUntilText || '',
    tickerMode: Boolean(p.tickerMode),
    tickerSpeedPxPerSec: 95,
    backgroundColor: p.backgroundColor || '#090D1A',
    backgroundOpacity: 0.96,
    gradientEnabled: true,
    gradientFrom: p.gradientFrom || '#0B132B',
    gradientTo: p.gradientTo || '#162447',
    gradientAngle: 90,
    accentColor: p.accentColor || meta.accentHex,
    textColor: '#FFFFFF',
    borderColor: p.borderColor || meta.accentHex,
    borderWidth: 1,
    borderRadius: 12,
    shadowEnabled: true,
    glowColor: p.accentColor || meta.accentHex,
    glowIntensity: 16,
    backdropBlurPx: 10,
    fontFamily: 'display',
    fontWeight: 'extrabold',
    durationSeconds: p.durationSeconds ?? 15,
    replaceScoreboardArea: true,
    outputTargets: { obs: true, viewer: true, portrait: true, landscape: true },
    animation: {
      entryTransition: 'slide-up',
      exitTransition: 'slide-down',
      durationMs: 380,
      delayMs: 0,
    },
    landscape: { ...DEFAULT_LOWER_THIRD_LANDSCAPE },
    portrait: { ...DEFAULT_LOWER_THIRD_PORTRAIT },
  };
}
