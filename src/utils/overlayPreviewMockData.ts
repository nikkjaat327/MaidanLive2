import type { SportOption } from '../constants/sports.ts';
import type { LiveScoreData, LiveStreamData } from '../types/index.ts';
import { createInitialCricketDetails } from './cricketScoring.ts';
import { createInitialFootballDetails } from './footballScoring.ts';
import { createInitialKabaddiDetails } from './kabaddiScoring.ts';
import { createInitialVolleyballDetails } from './volleyballScoring.ts';

export interface OverlayPreviewMockBundle {
  stream: LiveStreamData;
  score: LiveScoreData;
}

const STATIC_MOCK_TS = '2026-06-20T11:30:00.000Z';

function buildBaseMockStream(
  id: string,
  sport: SportOption,
  teamAName: string,
  teamBName: string,
  location: string,
  tournamentName: string,
  matchTitle: string
): LiveStreamData {
  return {
    id,
    streamingProvider: 'youtube',
    activeStreamingProvider: 'youtube',
    youtubeVideoId: '',
    youtubeInput: '',
    youtubeStreamStatus: 'LIVE',
    teamAName,
    teamBName,
    teamALogo: '',
    teamBLogo: '',
    location,
    gameName: sport,
    matchTitle,
    tournamentName,
    roundName: 'MATCH DAY 1',
    matchDescription: 'Mock broadcast preview data',
    status: 'LIVE',
    broadcastPublished: true,
    wasPublished: true,
    broadcastPhase: 'BROADCAST_ACTIVE',
    replayVideoId: '',
    replayInput: '',
    replayAvailable: false,
    replayPublished: false,
    scoreboardVisibleByDefault: true,
    showScoreboardOnYoutube: true,
    scoreboardPosition: 'BOTTOM',
    createdAt: STATIC_MOCK_TS,
    updatedAt: STATIC_MOCK_TS,
  };
}

export function buildOverlayPreviewMockData(sport: SportOption): OverlayPreviewMockBundle {
  if (sport === 'Cricket') {
    const cricketDetails = {
      ...createInitialCricketDetails(50, 11),
      battingTeam: 'A' as const,
      innings: 1 as const,
      teamAShortName: 'IND',
      teamBShortName: 'ENG',
      teamARuns: 0,
      teamAWickets: 0,
      teamABalls: 4,
      teamBRuns: 0,
      teamBWickets: 0,
      teamBBalls: 0,
      target: 0,
      oversLimit: 50,
      matchPhase: 'FIRST_INNINGS' as const,
      firstInningsBattingTeam: 'A' as const,
      batsman1: 'JAISWAL',
      batsman2: 'RAHUL',
      bowler: 'WOAKES',
      tossWinner: 'B' as const,
      tossDecision: 'BOWL' as const,
      recentBalls: ['0', '0', '0', '0'],
      lastOverSummary: ['0', '0', '0', '0'],
      deliveryHistory: [
        {
          id: 'mock-del-1',
          innings: 1 as const,
          battingTeam: 'A' as const,
          overText: '0.1',
          overNumber: 1,
          ballInOver: 1,
          eventType: 'DOT',
          batRuns: 0,
          extraRuns: 0,
          extraType: 'NONE',
          totalAdded: 0,
          isLegal: true,
          countsAsBatterBall: true,
          isWicket: false,
          striker: 'JAISWAL',
          nonStriker: 'RAHUL',
          bowler: 'WOAKES',
          token: '0',
          scoreSnapshot: '0/0',
          timestamp: STATIC_MOCK_TS,
        },
        {
          id: 'mock-del-2',
          innings: 1 as const,
          battingTeam: 'A' as const,
          overText: '0.2',
          overNumber: 1,
          ballInOver: 2,
          eventType: 'DOT',
          batRuns: 0,
          extraRuns: 0,
          extraType: 'NONE',
          totalAdded: 0,
          isLegal: true,
          countsAsBatterBall: true,
          isWicket: false,
          striker: 'JAISWAL',
          nonStriker: 'RAHUL',
          bowler: 'WOAKES',
          token: '0',
          scoreSnapshot: '0/0',
          timestamp: STATIC_MOCK_TS,
        },
        {
          id: 'mock-del-3',
          innings: 1 as const,
          battingTeam: 'A' as const,
          overText: '0.3',
          overNumber: 1,
          ballInOver: 3,
          eventType: 'DOT',
          batRuns: 0,
          extraRuns: 0,
          extraType: 'NONE',
          totalAdded: 0,
          isLegal: true,
          countsAsBatterBall: true,
          isWicket: false,
          striker: 'JAISWAL',
          nonStriker: 'RAHUL',
          bowler: 'WOAKES',
          token: '0',
          scoreSnapshot: '0/0',
          timestamp: STATIC_MOCK_TS,
        },
        {
          id: 'mock-del-4',
          innings: 1 as const,
          battingTeam: 'A' as const,
          overText: '0.4',
          overNumber: 1,
          ballInOver: 4,
          eventType: 'DOT',
          batRuns: 0,
          extraRuns: 0,
          extraType: 'NONE',
          totalAdded: 0,
          isLegal: true,
          countsAsBatterBall: true,
          isWicket: false,
          striker: 'JAISWAL',
          nonStriker: 'RAHUL',
          bowler: 'WOAKES',
          token: '0',
          scoreSnapshot: '0/0',
          timestamp: STATIC_MOCK_TS,
        },
      ],
    };

    const stream = buildBaseMockStream(
      'preview-mock-cricket',
      'Cricket',
      'India',
      'England',
      'HEADINGLEY, LEEDS',
      'TEST CHAMPIONSHIP SERIES',
      'India vs England (Mock Preview)'
    );

    const score: LiveScoreData = {
      liveStreamId: stream.id,
      sportType: 'Cricket',
      teamAScore: 0,
      teamBScore: 0,
      matchStatus: 'LIVE',
      resultStatus: 'NOT_DECLARED',
      tossWinner: 'B',
      tossDecision: 'BOWL',
      sportSpecificDetails: cricketDetails as unknown as Record<string, unknown>,
      lastUpdatedAt: STATIC_MOCK_TS,
    };

    return { stream, score };
  }

  if (sport === 'Kabaddi') {
    const kabaddiDetails = createInitialKabaddiDetails();
    kabaddiDetails.half = '2nd Half';
    kabaddiDetails.playersOnCourtA = 6;
    kabaddiDetails.playersOnCourtB = 5;
    kabaddiDetails.teamA = {
      ...kabaddiDetails.teamA,
      raidPoints: 16,
      tacklePoints: 9,
      bonusPoints: 3,
      allOutPoints: 2,
      superTackles: 1,
    };
    kabaddiDetails.teamB = {
      ...kabaddiDetails.teamB,
      raidPoints: 13,
      tacklePoints: 8,
      bonusPoints: 2,
      allOutPoints: 2,
      superTackles: 2,
    };
    kabaddiDetails.timerMinutes = 10;
    kabaddiDetails.timerSeconds = 42;
    kabaddiDetails.clock.status = 'PAUSED';
    kabaddiDetails.clock.halfLabel = '2nd Half';
    kabaddiDetails.clock.remainingMs = 642_000;

    const stream = buildBaseMockStream(
      'preview-mock-kabaddi',
      'Kabaddi',
      'Patna Pirates',
      'U Mumba',
      'PATLIPUTRA SPORTS COMPLEX',
      'PRO KABADDI PREVIEW CUP',
      'Patna Pirates vs U Mumba (Mock Preview)'
    );

    const score: LiveScoreData = {
      liveStreamId: stream.id,
      sportType: 'Kabaddi',
      teamAScore: 30,
      teamBScore: 25,
      matchStatus: 'LIVE',
      resultStatus: 'NOT_DECLARED',
      sportSpecificDetails: kabaddiDetails as unknown as Record<string, unknown>,
      lastUpdatedAt: STATIC_MOCK_TS,
    };

    return { stream, score };
  }

  if (sport === 'Football') {
    const footballDetails = {
      ...createInitialFootballDetails(),
      half: '2nd Half' as const,
      timerMinutes: 67,
      timerSeconds: 15,
      extraTimeMinutes: 3,
      teamAYellowCards: 1,
      teamARedCards: 0,
      teamBYellowCards: 2,
      teamBRedCards: 0,
      goalTimeline: [
        {
          id: 'g-1',
          team: 'A' as const,
          minute: '18',
          player: 'CHHETRI',
          timestamp: STATIC_MOCK_TS,
        },
        {
          id: 'g-2',
          team: 'B' as const,
          minute: '41',
          player: 'PETRATOS',
          timestamp: STATIC_MOCK_TS,
        },
        {
          id: 'g-3',
          team: 'A' as const,
          minute: '62',
          player: 'SIVASAKTHI',
          timestamp: STATIC_MOCK_TS,
        },
      ],
    };

    const stream = buildBaseMockStream(
      'preview-mock-football',
      'Football',
      'Bengaluru FC',
      'Mohun Bagan',
      'KANTEERAVA STADIUM',
      'SUPER LEAGUE PREVIEW',
      'Bengaluru FC vs Mohun Bagan (Mock Preview)'
    );

    const score: LiveScoreData = {
      liveStreamId: stream.id,
      sportType: 'Football',
      teamAScore: 2,
      teamBScore: 1,
      matchStatus: 'LIVE',
      resultStatus: 'NOT_DECLARED',
      sportSpecificDetails: footballDetails as unknown as Record<string, unknown>,
      lastUpdatedAt: STATIC_MOCK_TS,
    };

    return { stream, score };
  }

  if (sport === 'Volleyball') {
    const vbDetails = {
      ...createInitialVolleyballDetails({ bestOfSets: 5 }),
      currentSet: 3,
      teamASetsWon: 1,
      teamBSetsWon: 1,
      servingTeam: 'A' as const,
      setScores: [
        { set: 1, teamA: 25, teamB: 22, winner: 'A' as const },
        { set: 2, teamA: 21, teamB: 25, winner: 'B' as const },
        { set: 3, teamA: 19, teamB: 16, winner: '' as const },
      ],
    };

    const stream = buildBaseMockStream(
      'preview-mock-volleyball',
      'Volleyball',
      'Haryana Spikers',
      'Chennai Blitz',
      'INDIRA GANDHI ARENA',
      'PRIME VOLLEYBALL PREVIEW',
      'Haryana Spikers vs Chennai Blitz (Mock Preview)'
    );

    const score: LiveScoreData = {
      liveStreamId: stream.id,
      sportType: 'Volleyball',
      teamAScore: 19,
      teamBScore: 16,
      matchStatus: 'LIVE',
      resultStatus: 'NOT_DECLARED',
      sportSpecificDetails: vbDetails as unknown as Record<string, unknown>,
      lastUpdatedAt: STATIC_MOCK_TS,
    };

    return { stream, score };
  }

  const stream = buildBaseMockStream(
    'preview-mock-other',
    'Other',
    'Apex Titans',
    'Royal Strikers',
    'NATIONAL ARENA',
    'CHAMPIONSHIP SHOWCASE',
    'Apex Titans vs Royal Strikers (Mock Preview)'
  );

  const score: LiveScoreData = {
    liveStreamId: stream.id,
    sportType: 'Other',
    teamAScore: 14,
    teamBScore: 11,
    matchStatus: 'LIVE',
    resultStatus: 'NOT_DECLARED',
    sportSpecificDetails: {},
    lastUpdatedAt: STATIC_MOCK_TS,
  };

  return { stream, score };
}
