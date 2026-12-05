import { Flame, Hand, Sparkles, Trophy } from 'lucide-react';

export type FanCheerReaction = 'FIRE' | 'SIX' | 'CLAP' | 'TROPHY';

export interface FanReactionDescriptor {
  key: FanCheerReaction;
  emoji: string;
  label: string;
  icon: typeof Flame;
  activeClass: string;
}

export function getSportReactionMeta(sport?: string, isHi = false): FanReactionDescriptor[] {
  const normalized = String(sport || '').trim().toLowerCase();

  if (normalized === 'cricket') {
    return [
      {
        key: 'SIX',
        emoji: '6️⃣',
        label: isHi ? 'छक्का' : 'Sixer',
        icon: Sparkles,
        activeClass: 'hover:border-emerald-400/70 hover:bg-emerald-500/15',
      },
      {
        key: 'FIRE',
        emoji: '🎯',
        label: isHi ? 'विकेट' : 'Wicket',
        icon: Flame,
        activeClass: 'hover:border-orange-400/70 hover:bg-orange-500/15',
      },
      {
        key: 'TROPHY',
        emoji: '💥',
        label: isHi ? 'चौका!' : 'Four!',
        icon: Trophy,
        activeClass: 'hover:border-amber-400/70 hover:bg-amber-500/15',
      },
      {
        key: 'CLAP',
        emoji: '👏',
        label: isHi ? 'ताली' : 'Clap',
        icon: Hand,
        activeClass: 'hover:border-sky-400/70 hover:bg-sky-500/15',
      },
    ];
  }

  if (normalized === 'kabaddi') {
    return [
      {
        key: 'SIX',
        emoji: '⚡',
        label: isHi ? 'सुपर रेड' : 'Super Raid',
        icon: Sparkles,
        activeClass: 'hover:border-emerald-400/70 hover:bg-emerald-500/15',
      },
      {
        key: 'TROPHY',
        emoji: '🛡️',
        label: isHi ? 'सुपर टैकल' : 'Super Tackle',
        icon: Trophy,
        activeClass: 'hover:border-amber-400/70 hover:bg-amber-500/15',
      },
      {
        key: 'FIRE',
        emoji: '🔥',
        label: isHi ? 'ऑल आउट' : 'All Out',
        icon: Flame,
        activeClass: 'hover:border-orange-400/70 hover:bg-orange-500/15',
      },
      {
        key: 'CLAP',
        emoji: '👏',
        label: isHi ? 'ताली' : 'Clap',
        icon: Hand,
        activeClass: 'hover:border-sky-400/70 hover:bg-sky-500/15',
      },
    ];
  }

  if (normalized === 'football') {
    return [
      {
        key: 'SIX',
        emoji: '⚽',
        label: isHi ? 'गोल!' : 'Goal!',
        icon: Sparkles,
        activeClass: 'hover:border-emerald-400/70 hover:bg-emerald-500/15',
      },
      {
        key: 'TROPHY',
        emoji: '🧤',
        label: isHi ? 'बचाव!' : 'Save!',
        icon: Trophy,
        activeClass: 'hover:border-amber-400/70 hover:bg-amber-500/15',
      },
      {
        key: 'FIRE',
        emoji: '🔥',
        label: isHi ? 'जोश' : 'Hype',
        icon: Flame,
        activeClass: 'hover:border-orange-400/70 hover:bg-orange-500/15',
      },
      {
        key: 'CLAP',
        emoji: '👏',
        label: isHi ? 'ताली' : 'Clap',
        icon: Hand,
        activeClass: 'hover:border-sky-400/70 hover:bg-sky-500/15',
      },
    ];
  }

  if (normalized === 'volleyball') {
    return [
      {
        key: 'SIX',
        emoji: '🏐',
        label: isHi ? 'ऐस!' : 'Ace!',
        icon: Sparkles,
        activeClass: 'hover:border-emerald-400/70 hover:bg-emerald-500/15',
      },
      {
        key: 'TROPHY',
        emoji: '💥',
        label: isHi ? 'स्पाइक!' : 'Spike!',
        icon: Trophy,
        activeClass: 'hover:border-amber-400/70 hover:bg-amber-500/15',
      },
      {
        key: 'FIRE',
        emoji: '🛡️',
        label: isHi ? 'ब्लॉक!' : 'Block!',
        icon: Flame,
        activeClass: 'hover:border-orange-400/70 hover:bg-orange-500/15',
      },
      {
        key: 'CLAP',
        emoji: '👏',
        label: isHi ? 'ताली' : 'Clap',
        icon: Hand,
        activeClass: 'hover:border-sky-400/70 hover:bg-sky-500/15',
      },
    ];
  }

  return [
    {
      key: 'FIRE',
      emoji: '🔥',
      label: isHi ? 'जोश' : 'Hype',
      icon: Flame,
      activeClass: 'hover:border-orange-400/70 hover:bg-orange-500/15',
    },
    {
      key: 'SIX',
      emoji: '⚡',
      label: isHi ? 'बड़ा खेल' : 'Big Play',
      icon: Sparkles,
      activeClass: 'hover:border-emerald-400/70 hover:bg-emerald-500/15',
    },
    {
      key: 'CLAP',
      emoji: '👏',
      label: isHi ? 'ताली' : 'Clap',
      icon: Hand,
      activeClass: 'hover:border-sky-400/70 hover:bg-sky-500/15',
    },
    {
      key: 'TROPHY',
      emoji: '🏆',
      label: isHi ? 'शानदार' : 'Clutch',
      icon: Trophy,
      activeClass: 'hover:border-amber-400/70 hover:bg-amber-500/15',
    },
  ];
}
