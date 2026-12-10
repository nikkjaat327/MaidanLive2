import type { SportOption } from './sports.ts';
import type { TeamLineupSlot } from '../types/index.ts';

export const SKILL_DRILL_TAGS_BY_SPORT: Record<SportOption, string[]> = {
  Cricket: [
    'Fast Bowling',
    'Spin Bowling',
    'Power Hitting',
    'Cover Drive',
    'Wicketkeeping',
    'Direct Hit / Fielding',
  ],
  Kabaddi: [
    'Running Hand Touch',
    'Bonus Point',
    'Dubki / Escape',
    'Ankle Hold',
    'Thigh Hold',
    'Chain Tackle',
  ],
  Football: [
    'Dribbling',
    'Free Kick / Curve',
    'Finishing',
    'Through Pass',
    'Goalkeeper Save',
    'Slide Tackle',
  ],
  Volleyball: [
    'Jump Serve',
    'Power Spike',
    'Quick Set',
    'Double Block',
    'Diving Dig',
    'Pipe Attack',
  ],
  Other: [
    'Speed & Agility',
    'Footwork Drill',
    'Warm-up Routine',
    'Match Highlight',
    'Strength & Conditioning',
  ],
};

export function getSkillDrillTags(sport?: string | null): string[] {
  if (sport && sport in SKILL_DRILL_TAGS_BY_SPORT) {
    return SKILL_DRILL_TAGS_BY_SPORT[sport as SportOption];
  }
  return Array.from(
    new Set([
      ...SKILL_DRILL_TAGS_BY_SPORT.Cricket.slice(0, 3),
      ...SKILL_DRILL_TAGS_BY_SPORT.Kabaddi.slice(0, 3),
      ...SKILL_DRILL_TAGS_BY_SPORT.Football.slice(0, 3),
      ...SKILL_DRILL_TAGS_BY_SPORT.Volleyball.slice(0, 2),
    ])
  );
}

export const COACH_FEEDBACK_FOCUS_OPTIONS = [
  'Footwork & Balance',
  'Release / Follow-Through',
  'Body Positioning',
  'Timing & Anticipation',
  'Match Awareness',
];

export interface LineupFormationBlueprint {
  formationLabel: string;
  pitchVariant: 'cricket' | 'kabaddi' | 'football' | 'volleyball' | 'generic';
  slots: Array<{
    slotKey: string;
    positionLabel: string;
    row: number;
    col: number;
  }>;
}

export function getLineupBlueprintForSport(sport?: string | null): LineupFormationBlueprint {
  const s = (sport || '').toLowerCase();
  if (s.includes('kabaddi')) {
    return {
      formationLabel: 'Starting 7 · Court Formation',
      pitchVariant: 'kabaddi',
      slots: [
        { slotKey: 'lc', positionLabel: 'Left Corner', row: 1, col: 1 },
        { slotKey: 'lin', positionLabel: 'Left In (Raider)', row: 1, col: 2 },
        { slotKey: 'lcov', positionLabel: 'Left Cover', row: 2, col: 2 },
        { slotKey: 'c_raid', positionLabel: 'Lead Raider', row: 3, col: 3 },
        { slotKey: 'rcov', positionLabel: 'Right Cover', row: 2, col: 4 },
        { slotKey: 'rin', positionLabel: 'Right In (Raider)', row: 1, col: 4 },
        { slotKey: 'rc', positionLabel: 'Right Corner', row: 1, col: 5 },
      ],
    };
  }
  if (s.includes('volleyball')) {
    return {
      formationLabel: 'Starting 6 · Court Rotation',
      pitchVariant: 'volleyball',
      slots: [
        { slotKey: 'p4', positionLabel: 'Left Front (OH)', row: 1, col: 1 },
        { slotKey: 'p3', positionLabel: 'Middle Blocker', row: 1, col: 3 },
        { slotKey: 'p2', positionLabel: 'Right Front (OPP)', row: 1, col: 5 },
        { slotKey: 'p5', positionLabel: 'Left Back (Libero)', row: 3, col: 1 },
        { slotKey: 'p6', positionLabel: 'Middle Back', row: 3, col: 3 },
        { slotKey: 'p1', positionLabel: 'Setter (Serve)', row: 3, col: 5 },
      ],
    };
  }
  if (s.includes('football')) {
    return {
      formationLabel: '4-3-3 Starting XI',
      pitchVariant: 'football',
      slots: [
        { slotKey: 'gk', positionLabel: 'Goalkeeper', row: 4, col: 3 },
        { slotKey: 'lb', positionLabel: 'Left Back', row: 3, col: 1 },
        { slotKey: 'lcb', positionLabel: 'Center Back', row: 3, col: 2 },
        { slotKey: 'rcb', positionLabel: 'Center Back', row: 3, col: 4 },
        { slotKey: 'rb', positionLabel: 'Right Back', row: 3, col: 5 },
        { slotKey: 'lcm', positionLabel: 'Midfielder', row: 2, col: 2 },
        { slotKey: 'cdm', positionLabel: 'Holding Mid', row: 2, col: 3 },
        { slotKey: 'rcm', positionLabel: 'Midfielder', row: 2, col: 4 },
        { slotKey: 'lw', positionLabel: 'Left Wing', row: 1, col: 1 },
        { slotKey: 'st', positionLabel: 'Striker', row: 1, col: 3 },
        { slotKey: 'rw', positionLabel: 'Right Wing', row: 1, col: 5 },
      ],
    };
  }
  if (s.includes('cricket')) {
    return {
      formationLabel: 'Playing XI Batting & Bowling Order',
      pitchVariant: 'cricket',
      slots: [
        { slotKey: 'xi_1', positionLabel: 'Opener 1', row: 1, col: 2 },
        { slotKey: 'xi_2', positionLabel: 'Opener 2', row: 1, col: 4 },
        { slotKey: 'xi_3', positionLabel: 'No. 3 Anchor', row: 2, col: 3 },
        { slotKey: 'xi_4', positionLabel: 'Middle Order', row: 2, col: 1 },
        { slotKey: 'xi_5', positionLabel: 'Middle Order', row: 2, col: 5 },
        { slotKey: 'xi_6', positionLabel: 'Wicketkeeper', row: 3, col: 3 },
        { slotKey: 'xi_7', positionLabel: 'All-Rounder', row: 3, col: 1 },
        { slotKey: 'xi_8', positionLabel: 'All-Rounder', row: 3, col: 5 },
        { slotKey: 'xi_9', positionLabel: 'Pace Bowler', row: 4, col: 1 },
        { slotKey: 'xi_10', positionLabel: 'Spin Bowler', row: 4, col: 3 },
        { slotKey: 'xi_11', positionLabel: 'Pace Bowler', row: 4, col: 5 },
      ],
    };
  }
  return {
    formationLabel: 'Starting Lineup',
    pitchVariant: 'generic',
    slots: Array.from({ length: 7 }, (_, i) => ({
      slotKey: `pos_${i + 1}`,
      positionLabel: `Starter #${i + 1}`,
      row: Math.floor(i / 3) + 1,
      col: (i % 3) * 2 + 1,
    })),
  };
}

export function mergeLineupWithBlueprint(
  sport?: string | null,
  existingSlots?: TeamLineupSlot[] | null
): { formationLabel: string; pitchVariant: LineupFormationBlueprint['pitchVariant']; slots: TeamLineupSlot[] } {
  const blueprint = getLineupBlueprintForSport(sport);
  const existingMap = new Map<string, TeamLineupSlot>(
    (existingSlots || []).map((s) => [s.slotKey, s])
  );
  const slots: TeamLineupSlot[] = blueprint.slots.map((bp) => {
    const saved = existingMap.get(bp.slotKey);
    return {
      slotKey: bp.slotKey,
      positionLabel: saved?.positionLabel || bp.positionLabel,
      row: bp.row,
      col: bp.col,
      membershipId: saved?.membershipId || '',
      playerId: saved?.playerId || '',
      playerName: saved?.playerName || '',
      jerseyNumber: saved?.jerseyNumber ?? null,
      isCaptain: Boolean(saved?.isCaptain),
      isKeeper: Boolean(saved?.isKeeper),
    };
  });
  return {
    formationLabel: blueprint.formationLabel,
    pitchVariant: blueprint.pitchVariant,
    slots,
  };
}
