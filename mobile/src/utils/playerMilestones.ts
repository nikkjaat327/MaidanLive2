export interface PlayerMilestoneBadge {
  id: string;
  label: string;
  detail: string;
}

export function derivePlayerMilestones(input: {
  verified?: boolean;
  matchesCount?: number;
  tournamentsCount?: number;
  mvpAwards?: number;
  runs?: number;
  wickets?: number;
  goals?: number;
  raidPoints?: number;
  achievementsCount?: number;
}): PlayerMilestoneBadge[] {
  const badges: PlayerMilestoneBadge[] = [];
  if (input.verified) {
    badges.push({
      id: 'verified',
      label: 'Verified Athlete',
      detail: 'Identity checked on MaidanLive',
    });
  }
  const matches = input.matchesCount || 0;
  if (matches >= 10) {
    badges.push({ id: 'vet-10', label: 'Match Regular', detail: `${matches} matches played` });
  } else if (matches >= 1) {
    badges.push({
      id: 'debut',
      label: 'On the Board',
      detail: `${matches} recorded match${matches === 1 ? '' : 'es'}`,
    });
  }
  const tournaments = input.tournamentsCount || 0;
  if (tournaments >= 3) {
    badges.push({ id: 'tourney-3', label: 'Cup Campaigner', detail: `${tournaments} tournaments` });
  }
  const mvps = input.mvpAwards || 0;
  if (mvps >= 1) {
    badges.push({
      id: 'mvp',
      label: 'Match Winner',
      detail: `${mvps} MVP award${mvps === 1 ? '' : 's'}`,
    });
  }
  const runs = input.runs || 0;
  if (runs >= 100) {
    badges.push({ id: 'century-club', label: '100+ Runs Club', detail: `${runs} career runs` });
  }
  const wickets = input.wickets || 0;
  if (wickets >= 5) {
    badges.push({ id: 'wicket-taker', label: 'Strike Bowler', detail: `${wickets} wickets` });
  }
  const goals = input.goals || 0;
  if (goals >= 5) {
    badges.push({ id: 'finisher', label: 'Clinical Finisher', detail: `${goals} goals` });
  }
  const raids = input.raidPoints || 0;
  if (raids >= 15) {
    badges.push({ id: 'raider', label: 'Raid Machine', detail: `${raids} raid pts` });
  }
  const ach = input.achievementsCount || 0;
  if (ach >= 1) {
    badges.push({
      id: 'honours',
      label: 'Proof-Verified Honours',
      detail: `${ach} achievement${ach === 1 ? '' : 's'}`,
    });
  }
  return badges;
}
