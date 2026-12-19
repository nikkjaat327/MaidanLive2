import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'en' | 'hi';

const TRANSLATIONS: Record<string, { en: string; hi: string }> = {
  'nav.home': { en: 'Home', hi: 'होम' },
  'nav.updates': { en: 'Updates', hi: 'अपडेट्स' },
  'nav.skills': { en: 'Skills', hi: 'स्किल्स' },
  'nav.reels': { en: 'Skills', hi: 'स्किल्स' },
  'nav.live': { en: 'Live', hi: 'लाइव' },
  'nav.tournaments': { en: 'Tournaments', hi: 'टूर्नामेंट' },
  'nav.liveTournaments': { en: 'Live Tournaments', hi: 'लाइव टूर्नामेंट' },
  'nav.teams': { en: 'Teams', hi: 'टीमें' },
  'nav.players': { en: 'Players', hi: 'खिलाड़ी' },
  'nav.leaderboards': { en: 'Leaderboards', hi: 'लीडरबोर्ड' },
  'nav.replays': { en: 'Replays', hi: 'रीप्ले' },
  'nav.following': { en: 'Following', hi: 'फॉलोइंग' },
  'nav.messages': { en: 'Messages', hi: 'चैट' },
  'nav.chat': { en: 'Chat', hi: 'चैट' },
  'nav.feed': { en: 'Skills', hi: 'स्किल्स' },
  'nav.search': { en: 'Search', hi: 'खोजें' },
  'nav.academies': { en: 'Academies', hi: 'अकादमी' },
  'nav.notifications': { en: 'Alerts', hi: 'अलर्ट' },
  'nav.signIn': { en: 'Sign In', hi: 'लॉग इन' },
  'nav.register': { en: 'Register', hi: 'रजिस्टर' },
  'nav.admin': { en: 'Admin Portal', hi: 'एडमिन पोर्टल' },
  'updates.all': { en: 'All', hi: 'सभी' },
  'updates.skills': { en: 'Skills', hi: 'स्किल्स' },
  'updates.filter': { en: 'Filter', hi: 'फ़िल्टर' },
  'updates.allUpdates': { en: 'All Updates', hi: 'सभी अपडेट्स' },
  'updates.saved': { en: 'Saved', hi: 'सहेजे गए' },
  'updates.filterTitle': { en: 'Filter Updates & Skills', hi: 'अपडेट्स और स्किल्स फ़िल्टर करें' },
  'updates.category': { en: 'Category', hi: 'श्रेणी' },
  'updates.sport': { en: 'Sport', hi: 'खेल' },
  'updates.sortBy': { en: 'Sort By', hi: 'क्रमबद्ध करें' },
  'updates.mostRecent': { en: 'Most Recent', hi: 'नवीनतम' },
  'updates.mostPopular': { en: 'Most Popular', hi: 'सबसे लोकप्रिय' },
  'updates.reset': { en: 'Reset', hi: 'रीसेट' },
  'updates.apply': { en: 'Apply', hi: 'लागू करें' },
  'home.liveNowBar': { en: 'Live Now', hi: 'अभी लाइव' },
  'home.myPlayerId': { en: 'My Player ID', hi: 'मेरी प्लेयर आईडी' },
  'home.registerPlayer': { en: 'Register as Player', hi: 'खिलाड़ी पंजीकरण' },
  'home.myAcademy': { en: 'My Academy', hi: 'मेरी अकादमी' },
  'home.myTeams': { en: 'My Teams', hi: 'मेरी टीमें' },
  'reels.uploadViaPlusHint': {
    en: 'Tap the + button in the navigation bar to upload your first Skill.',
    hi: 'पहला स्किल वीडियो अपलोड करने के लिए नेविगेशन बार में + बटन टैप करें।',
  },
  'hero.badge': { en: 'Grassroots Indian Sports Broadcasts', hi: 'भारतीय जमीनी खेल प्रसारण' },
  'hero.title': {
    en: 'Every Village Ground. Live Scores & Broadcasts.',
    hi: 'हर मैदान से लाइव स्कोर और सीधा प्रसारण।',
  },
  'hero.subtitle': {
    en: 'Cricket, Kabaddi, Football, and Volleyball matches streamed live with instant ball-by-ball and raid-by-raid scoreboards.',
    hi: 'क्रिकेट, कबड्डी, फुटबॉल और वॉलीबॉल मैचों का रियल-टाइम स्कोरबोर्ड और लाइव स्ट्रीमिंग।',
  },
  'hero.watchLive': { en: 'Watch Live Now', hi: 'अभी लाइव देखें' },
  'hero.browseTournaments': { en: 'Explore Tournaments', hi: 'टूर्नामेंट देखें' },
  'broadcast.live': { en: 'LIVE', hi: 'लाइव' },
  'broadcast.upcoming': { en: 'UPCOMING', hi: 'आगामी' },
  'broadcast.ended': { en: 'FINAL', hi: 'समाप्त' },
  'broadcast.score': { en: 'SCORE', hi: 'स्कोर' },
  'broadcast.hideScore': { en: 'HIDE SCORE', hi: 'स्कोर छुपाएं' },
  'broadcast.fullscreen': { en: 'Fullscreen', hi: 'फुलस्क्रीन' },
  'broadcast.exitFullscreen': { en: 'Exit', hi: 'बाहर निकलें' },
  'broadcast.viewers': { en: 'watching', hi: 'देख रहे हैं' },
  'broadcast.switching': {
    en: 'Switching live video feed...',
    hi: 'लाइव वीडियो फ़ीड बदला जा रहा है...',
  },
  'broadcast.lowDataWatch': {
    en: 'Tap to Load Video Stream (Low-Data Mode)',
    hi: 'वीडियो चलाने के लिए टैप करें',
  },
  'pwa.install': { en: 'Install App', hi: 'ऐप इंस्टॉल करें' },
  'pwa.offline': {
    en: 'You are offline. Viewing cached data — live scores will reconnect automatically.',
    hi: 'आप ऑफलाइन हैं। नेटवर्क आने पर लाइव स्कोर अपने आप जुड़ जाएगा।',
  },
  'common.allSports': { en: 'All Sports', hi: 'सभी खेल' },
  'common.noMatches': { en: 'No matches scheduled right now', hi: 'अभी कोई मैच उपलब्ध नहीं है' },
  'common.allTournaments': { en: 'All Tournaments', hi: 'सभी टूर्नामेंट' },
  'common.retry': { en: 'Retry', hi: 'पुनः प्रयास करें' },
  'common.clear': { en: 'Clear', hi: 'साफ़ करें' },
  'common.cancel': { en: 'Cancel', hi: 'रद्द करें' },
  'common.delete': { en: 'Delete', hi: 'हटाएं' },
  'tournament.registerTeam': { en: 'Register Your Team', hi: 'अपनी टीम रजिस्टर करें' },
  'leaderboards.badge': { en: 'Official Rankings', hi: 'आधिकारिक रैंकिंग' },
  'leaderboards.title': { en: 'Player Leaderboards', hi: 'खिलाड़ी लीडरबोर्ड' },
  'leaderboards.subtitle': {
    en: 'Rankings calculated exclusively from verified match statistics and official events.',
    hi: 'सत्यापित मैच आँकड़ों और आधिकारिक टूर्नामेंट के आधार पर तैयार रैंकिंग।',
  },
  'search.title': { en: 'Search MaidanLive', hi: 'MaidanLive पर खोजें' },
  'search.subtitle': {
    en: 'Find live matches, tournaments, teams, players, grounds, and local organizers.',
    hi: 'लाइव मैच, टूर्नामेंट, टीमें, खिलाड़ी, मैदान और आयोजक खोजें।',
  },
  'search.placeholder': {
    en: 'Search team, player, cricket cup, venue or city...',
    hi: 'टीम, खिलाड़ी, टूर्नामेंट, मैदान या शहर खोजें...',
  },
  'search.recent': { en: 'Recent:', hi: 'हाल की खोज:' },
  'search.allResults': { en: 'All Results', hi: 'सभी परिणाम' },
  'search.emptyTitle': {
    en: 'Search across the entire sports network',
    hi: 'पूरे खेल नेटवर्क में खोजें',
  },
  'search.emptyDesc': {
    en: 'Type a match title, player name, squad, tournament cup, or ground city above.',
    hi: 'ऊपर मैच, खिलाड़ी, टीम, टूर्नामेंट या शहर का नाम लिखें।',
  },
  'live.subtitle': {
    en: 'Tap any stream to watch the live feed with instant score updates.',
    hi: 'रियल-टाइम स्कोर और लाइव प्रसारण देखने के लिए किसी भी स्ट्रीम पर टैप करें।',
  },
  'live.searchPlaceholder': {
    en: 'Search teams, match, location...',
    hi: 'टीम, मैच या शहर खोजें...',
  },
  'live.followedTeams': { en: 'Followed Teams', hi: 'फॉलो की गई टीमें' },
  'live.allStreams': { en: 'All Streams', hi: 'सभी स्ट्रीम' },
  'live.liveNow': { en: 'Live Now', hi: 'अभी लाइव' },
  'live.upcoming': { en: 'Upcoming', hi: 'आगामी' },
  'live.ended': { en: 'Ended', hi: 'समाप्त' },
  'notifications.title': { en: 'Notifications', hi: 'सूचनाएं' },
  'notifications.loading': { en: 'Loading notifications...', hi: 'सूचनाएं लोड हो रही हैं...' },
  'notifications.markAllRead': { en: 'Mark all read', hi: 'सभी पढ़ा हुआ चिह्नित करें' },
  'follow.follow': { en: 'Follow', hi: 'फॉलो करें' },
  'follow.following': { en: 'Following', hi: 'फॉलोइंग' },
  'follow.followBack': { en: 'Follow Back', hi: 'फॉलो बैक' },
  'follow.unfollow': { en: 'Unfollow', hi: 'अनफॉलो' },
  'follow.requested': { en: 'Requested', hi: 'अनुरोध भेजा' },
  'follow.remove': { en: 'Remove', hi: 'हटाएं' },
  'follow.mutual': { en: 'Mutual', hi: 'म्यूचुअल' },
  'follow.followsYou': { en: 'Follows you', hi: 'आपको फॉलो करते हैं' },
  'follow.notFollowingYou': { en: 'Not following you', hi: 'आपको फॉलो नहीं करते' },
  'follow.followers': { en: 'Followers', hi: 'फॉलोअर्स' },
  'follow.pinnedAtTop': { en: 'Pinned at top', hi: 'सबसे ऊपर पिन किया गया' },
  'follow.youFollowsYou': { en: 'You · Follows you', hi: 'आप · आपको फॉलो करते हैं' },
  'follow.noUsersYet': { en: 'No users yet.', hi: 'अभी कोई उपयोगकर्ता नहीं है।' },
};

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key, fallback) => TRANSLATIONS[key]?.en || fallback || key,
});

const LANG_STORAGE_KEY = 'maidanlive_lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      return window.localStorage.getItem(LANG_STORAGE_KEY) === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage error
    }
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: AppLanguage) => setLanguageState(lang);
  const toggleLanguage = () => setLanguageState((prev) => (prev === 'en' ? 'hi' : 'en'));
  const t = (key: string, fallback?: string) => {
    const entry = TRANSLATIONS[key];
    if (entry) return entry[language] || entry.en;
    return fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
