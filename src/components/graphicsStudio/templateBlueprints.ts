import type { VisualCanvasElement } from '../../types/graphicsStudio.ts';

/**
 * Pure structural broadcast template code using ONLY dynamic {{bindings}}.
 * Zero fake teams, players, tournaments, or hardcoded match scores.
 */
export const DEFAULT_CODE_HTML = `<div class="ml-scoreboard">
  <div class="ml-top-bar">
    <span class="ml-tournament">{{tournamentName}}</span>
    <span class="ml-half">{{matchHalf}}</span>
  </div>
  <div class="ml-main-row">
    <div class="ml-team ml-home">
      <img class="ml-logo" src="{{homeLogo}}" alt="" onerror="this.style.visibility='hidden'" />
      <span class="ml-name">{{homeTeam}}</span>
    </div>
    <div class="ml-score-center">
      <span class="ml-score">{{homeScore}}</span>
      <span class="ml-divider">-</span>
      <span class="ml-score">{{awayScore}}</span>
    </div>
    <div class="ml-team ml-away">
      <span class="ml-name">{{awayTeam}}</span>
      <img class="ml-logo" src="{{awayLogo}}" alt="" onerror="this.style.visibility='hidden'" />
    </div>
    <div class="ml-timer">{{matchTime}}</div>
  </div>
</div>`;

export const DEFAULT_CODE_CSS = `* { box-sizing: border-box; }
.ml-scoreboard {
  width: min(1160px, 92vw);
  margin: 0 auto 38px auto;
  font-family: var(--ml-font, 'Montserrat', system-ui, sans-serif);
  color: var(--ml-text-light, #FFFFFF);
  filter: drop-shadow(0 16px 32px rgba(0, 0, 0, 0.48));
}
.ml-top-bar {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 6px 18px;
  margin-left: 24px;
  background: linear-gradient(90deg, rgba(11, 18, 32, 0.94), rgba(15, 23, 42, 0.88));
  border-top: 2px solid var(--ml-accent, #FACC15);
  border-radius: 8px 8px 0 0;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.ml-half {
  color: var(--ml-accent, #FACC15);
}
.ml-main-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto;
  align-items: center;
  min-height: 76px;
  background: linear-gradient(90deg, var(--ml-primary, #1E40AF) 0%, #0F172A 46%, #0F172A 54%, var(--ml-secondary, #DC2626) 100%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 12px;
  overflow: hidden;
}
.ml-team {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 22px;
  min-width: 0;
}
.ml-away { justify-content: flex-end; text-align: right; }
.ml-logo {
  width: 44px;
  height: 44px;
  object-fit: contain;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.1);
  padding: 4px;
  flex-shrink: 0;
}
.ml-name {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ml-score-center {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 28px;
  height: 76px;
  background: #0B1220;
  color: var(--ml-accent, #FACC15);
  font-size: 40px;
  font-weight: 900;
  border-left: 2px solid rgba(255, 255, 255, 0.12);
  border-right: 2px solid rgba(255, 255, 255, 0.12);
}
.ml-divider { font-size: 24px; opacity: 0.65; }
.ml-timer {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 76px;
  min-width: 118px;
  padding: 0 20px;
  background: rgba(11, 18, 32, 0.94);
  font-size: 24px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  border-left: 1px solid rgba(255, 255, 255, 0.12);
}`;

export const DEFAULT_CODE_JS = `window.onMaidanDataUpdate = function (data, settings) {
  var map = {
    '.ml-tournament': data.tournamentName,
    '.ml-half': data.matchHalf,
    '.ml-home .ml-name': data.homeTeam,
    '.ml-away .ml-name': data.awayTeam,
    '.ml-timer': data.matchTime
  };
  Object.keys(map).forEach(function (sel) {
    var el = document.querySelector(sel);
    if (el && map[sel] !== undefined) el.textContent = String(map[sel]);
  });
  var scores = document.querySelectorAll('.ml-score');
  if (scores[0] && data.homeScore !== undefined) scores[0].textContent = String(data.homeScore);
  if (scores[1] && data.awayScore !== undefined) scores[1].textContent = String(data.awayScore);
};`;

export function makeElementId(prefix = 'el'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export const VISUAL_BLOCK_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  build: () => VisualCanvasElement[];
}> = [
  {
    id: 'scoreboard_bug',
    label: 'Scoreboard',
    description: 'Dynamic lower score bar',
    build: () => [
      {
        id: makeElementId('bg'),
        name: 'Score Bar',
        kind: 'rectangle',
        x: 340,
        y: 890,
        width: 1240,
        height: 110,
        rotation: 0,
        opacity: 0.96,
        zIndex: 1,
        visible: true,
        locked: false,
        backgroundGradient: 'linear-gradient(90deg, #1E40AF 0%, #0F172A 46%, #0F172A 54%, #DC2626 100%)',
        borderColor: 'rgba(255,255,255,0.2)',
        borderWidth: 2,
        borderRadius: 16,
        shadow: true,
      },
      {
        id: makeElementId('tourn'),
        name: 'Tournament Label',
        kind: 'text',
        x: 680,
        y: 846,
        width: 560,
        height: 44,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{tournamentName}}',
        bindingKey: 'tournamentName',
        backgroundColor: '#0B1220',
        color: '#FACC15',
        borderRadius: 8,
        fontSize: 20,
        fontWeight: 800,
        textAlign: 'center',
      },
      {
        id: makeElementId('home'),
        name: 'Home Team',
        kind: 'text',
        x: 380,
        y: 912,
        width: 340,
        height: 66,
        rotation: 0,
        opacity: 1,
        zIndex: 3,
        visible: true,
        locked: false,
        text: '{{homeTeam}}',
        bindingKey: 'homeTeam',
        color: '#FFFFFF',
        fontSize: 32,
        fontWeight: 800,
        textAlign: 'left',
      },
      {
        id: makeElementId('scoreA'),
        name: 'Home Score',
        kind: 'score',
        x: 760,
        y: 896,
        width: 110,
        height: 98,
        rotation: 0,
        opacity: 1,
        zIndex: 4,
        visible: true,
        locked: false,
        text: '{{homeScore}}',
        bindingKey: 'homeScore',
        backgroundColor: '#0B1220',
        color: '#FACC15',
        borderRadius: 8,
        fontSize: 48,
        fontWeight: 900,
        textAlign: 'center',
      },
      {
        id: makeElementId('scoreB'),
        name: 'Away Score',
        kind: 'score',
        x: 890,
        y: 896,
        width: 110,
        height: 98,
        rotation: 0,
        opacity: 1,
        zIndex: 4,
        visible: true,
        locked: false,
        text: '{{awayScore}}',
        bindingKey: 'awayScore',
        backgroundColor: '#0B1220',
        color: '#FACC15',
        borderRadius: 8,
        fontSize: 48,
        fontWeight: 900,
        textAlign: 'center',
      },
      {
        id: makeElementId('away'),
        name: 'Away Team',
        kind: 'text',
        x: 1030,
        y: 912,
        width: 340,
        height: 66,
        rotation: 0,
        opacity: 1,
        zIndex: 3,
        visible: true,
        locked: false,
        text: '{{awayTeam}}',
        bindingKey: 'awayTeam',
        color: '#FFFFFF',
        fontSize: 32,
        fontWeight: 800,
        textAlign: 'right',
      },
      {
        id: makeElementId('clock'),
        name: 'Match Clock',
        kind: 'timer',
        x: 1400,
        y: 904,
        width: 160,
        height: 82,
        rotation: 0,
        opacity: 1,
        zIndex: 4,
        visible: true,
        locked: false,
        text: '{{matchTime}}',
        bindingKey: 'matchTime',
        backgroundColor: '#0B1220',
        color: '#FFFFFF',
        borderRadius: 10,
        fontSize: 30,
        fontWeight: 800,
        textAlign: 'center',
      },
    ],
  },
  {
    id: 'lower_third',
    label: 'Lower Third',
    description: 'Player / speaker banner',
    build: () => [
      {
        id: makeElementId('lt_bar'),
        name: 'Lower Third Panel',
        kind: 'rectangle',
        x: 120,
        y: 830,
        width: 760,
        height: 130,
        rotation: 0,
        opacity: 0.96,
        zIndex: 1,
        visible: true,
        locked: false,
        backgroundGradient: 'linear-gradient(90deg, #E11D48 0%, #0F172A 12%, #0F172A 100%)',
        borderRadius: 12,
        shadow: true,
      },
      {
        id: makeElementId('lt_title'),
        name: 'Player Name',
        kind: 'player',
        x: 190,
        y: 848,
        width: 650,
        height: 54,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{playerName}}',
        bindingKey: 'playerName',
        color: '#FFFFFF',
        fontSize: 38,
        fontWeight: 900,
        textAlign: 'left',
      },
      {
        id: makeElementId('lt_sub'),
        name: 'Event / Subtitle',
        kind: 'text',
        x: 190,
        y: 904,
        width: 650,
        height: 40,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{eventLabel}}',
        bindingKey: 'eventLabel',
        color: '#FACC15',
        fontSize: 22,
        fontWeight: 700,
        textAlign: 'left',
      },
    ],
  },
  {
    id: 'player_card',
    label: 'Player Card',
    description: 'Compact player stat card',
    build: () => [
      {
        id: makeElementId('pc_bg'),
        name: 'Card Frame',
        kind: 'rectangle',
        x: 120,
        y: 660,
        width: 520,
        height: 300,
        rotation: 0,
        opacity: 0.96,
        zIndex: 1,
        visible: true,
        locked: false,
        backgroundColor: '#0F172A',
        borderColor: '#E11D48',
        borderWidth: 3,
        borderRadius: 18,
        shadow: true,
      },
      {
        id: makeElementId('pc_name'),
        name: 'Player Name',
        kind: 'player',
        x: 150,
        y: 700,
        width: 460,
        height: 60,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{playerName}}',
        bindingKey: 'playerName',
        color: '#FFFFFF',
        fontSize: 36,
        fontWeight: 900,
        textAlign: 'left',
      },
      {
        id: makeElementId('pc_team'),
        name: 'Team Name',
        kind: 'text',
        x: 150,
        y: 762,
        width: 460,
        height: 42,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{homeTeam}}',
        bindingKey: 'homeTeam',
        color: '#FACC15',
        fontSize: 24,
        fontWeight: 700,
        textAlign: 'left',
      },
    ],
  },
  {
    id: 'match_result',
    label: 'Match Result',
    description: 'Full-width result banner',
    build: () => [
      {
        id: makeElementId('mr_bg'),
        name: 'Result Backdrop',
        kind: 'rectangle',
        x: 260,
        y: 340,
        width: 1400,
        height: 380,
        rotation: 0,
        opacity: 0.95,
        zIndex: 1,
        visible: true,
        locked: false,
        backgroundGradient: 'linear-gradient(135deg, #0B1220 0%, #1E293B 100%)',
        borderColor: '#E11D48',
        borderWidth: 3,
        borderRadius: 24,
        shadow: true,
      },
      {
        id: makeElementId('mr_head'),
        name: 'Match Status',
        kind: 'text',
        x: 660,
        y: 380,
        width: 600,
        height: 54,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{matchStatus}}',
        bindingKey: 'matchStatus',
        backgroundColor: '#E11D48',
        color: '#FFFFFF',
        borderRadius: 10,
        fontSize: 26,
        fontWeight: 900,
        textAlign: 'center',
      },
      {
        id: makeElementId('mr_tourn'),
        name: 'Tournament Title',
        kind: 'text',
        x: 340,
        y: 458,
        width: 1240,
        height: 48,
        rotation: 0,
        opacity: 0.9,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{tournamentName}}',
        bindingKey: 'tournamentName',
        color: '#FACC15',
        fontSize: 26,
        fontWeight: 800,
        textAlign: 'center',
      },
      {
        id: makeElementId('mr_score'),
        name: 'Final Scoreline',
        kind: 'score',
        x: 340,
        y: 536,
        width: 1240,
        height: 110,
        rotation: 0,
        opacity: 1,
        zIndex: 3,
        visible: true,
        locked: false,
        text: '{{homeTeam}} {{homeScore}} - {{awayScore}} {{awayTeam}}',
        color: '#FFFFFF',
        fontSize: 48,
        fontWeight: 900,
        textAlign: 'center',
      },
    ],
  },
  {
    id: 'starting_soon',
    label: 'Starting Soon',
    description: 'Pre-match slate',
    build: () => [
      {
        id: makeElementId('ss_bg'),
        name: 'Slate Backdrop',
        kind: 'rectangle',
        x: 200,
        y: 260,
        width: 1520,
        height: 560,
        rotation: 0,
        opacity: 0.96,
        zIndex: 1,
        visible: true,
        locked: false,
        backgroundGradient: 'linear-gradient(135deg, #090D16 0%, #1E293B 100%)',
        borderColor: 'rgba(255,255,255,0.16)',
        borderWidth: 2,
        borderRadius: 28,
        shadow: true,
      },
      {
        id: makeElementId('ss_tag'),
        name: 'Status Pill',
        kind: 'text',
        x: 720,
        y: 340,
        width: 480,
        height: 60,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: 'STARTING SOON',
        backgroundColor: '#E11D48',
        color: '#FFFFFF',
        borderRadius: 12,
        fontSize: 30,
        fontWeight: 900,
        textAlign: 'center',
      },
      {
        id: makeElementId('ss_match'),
        name: 'Matchup Title',
        kind: 'text',
        x: 320,
        y: 450,
        width: 1280,
        height: 110,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{homeTeam}} vs {{awayTeam}}',
        color: '#FFFFFF',
        fontSize: 56,
        fontWeight: 900,
        textAlign: 'center',
      },
      {
        id: makeElementId('ss_tourn'),
        name: 'Tournament Name',
        kind: 'text',
        x: 360,
        y: 590,
        width: 1200,
        height: 58,
        rotation: 0,
        opacity: 0.9,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{tournamentName}}',
        bindingKey: 'tournamentName',
        color: '#FACC15',
        fontSize: 30,
        fontWeight: 700,
        textAlign: 'center',
      },
    ],
  },
  {
    id: 'event_callout',
    label: 'Event Callout',
    description: 'Goal / Wicket / Six sting',
    build: () => [
      {
        id: makeElementId('ev_bg'),
        name: 'Callout Bar',
        kind: 'rectangle',
        x: 520,
        y: 420,
        width: 880,
        height: 220,
        rotation: 0,
        opacity: 0.98,
        zIndex: 1,
        visible: true,
        locked: false,
        backgroundGradient: 'linear-gradient(90deg, #BE123C 0%, #E11D48 50%, #9F1239 100%)',
        borderColor: '#FACC15',
        borderWidth: 4,
        borderRadius: 20,
        shadow: true,
      },
      {
        id: makeElementId('ev_label'),
        name: 'Event Text',
        kind: 'text',
        x: 560,
        y: 452,
        width: 800,
        height: 92,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{eventLabel}}',
        bindingKey: 'eventLabel',
        color: '#FFFFFF',
        fontSize: 64,
        fontWeight: 900,
        textAlign: 'center',
      },
      {
        id: makeElementId('ev_player'),
        name: 'Player Name',
        kind: 'player',
        x: 560,
        y: 552,
        width: 800,
        height: 54,
        rotation: 0,
        opacity: 1,
        zIndex: 2,
        visible: true,
        locked: false,
        text: '{{playerName}}',
        bindingKey: 'playerName',
        color: '#FACC15',
        fontSize: 30,
        fontWeight: 800,
        textAlign: 'center',
      },
    ],
  },
];
