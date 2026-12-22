import { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  ChevronDown,
  Heart,
  Megaphone,
  Trophy,
  Users,
} from 'lucide-react';
import { NotificationPreferences } from '../../types/index.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import {
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from '../../services/push/pushService.ts';

const DEFAULT_PREFS: NotificationPreferences = {
  matchStart: true,
  matchLive: true,
  matchDelayed: true,
  matchResumed: true,
  followedTeams: true,
  favoritePlayers: true,
  scoreUpdates: false,
  matchResults: true,
  tournamentUpdates: true,
  browserPushEnabled: true,
  socialFollows: true,
  socialLikes: true,
  socialComments: true,
  socialMentions: true,
  followedUserPosts: true,
  teamInvites: true,
  directMessages: true,
};

type CategoryId = 'matches' | 'teams' | 'tournament' | 'social' | 'push';

interface PreferenceItem {
  key: keyof NotificationPreferences;
  labelEn: string;
  labelHi: string;
}

interface PreferenceCategory {
  id: CategoryId;
  titleEn: string;
  titleHi: string;
  icon: typeof Trophy;
  tintLight: string;
  tintDark: string;
  items: PreferenceItem[];
}

const ALERT_CATEGORIES: PreferenceCategory[] = [
  {
    id: 'matches',
    titleEn: 'Match Alerts',
    titleHi: 'मैच अलर्ट',
    icon: Trophy,
    tintLight: 'bg-[#FFF0E3] text-[#FF6B00]',
    tintDark: 'bg-[#FF6B00]/15 text-[#FF8A3D]',
    items: [
      {
        key: 'matchLive',
        labelEn: 'Followed match goes LIVE',
        labelHi: 'फ़ॉलो किया गया मैच लाइव होने पर',
      },
      {
        key: 'matchStart',
        labelEn: 'Upcoming match scheduled',
        labelHi: 'आगामी मैच निर्धारित होने पर',
      },
      {
        key: 'matchDelayed',
        labelEn: 'Match delayed / weather alerts',
        labelHi: 'मैच देरी / मौसम अलर्ट',
      },
      {
        key: 'matchResumed',
        labelEn: 'Match resumed alerts',
        labelHi: 'मैच फिर शुरू होने का अलर्ट',
      },
      {
        key: 'matchResults',
        labelEn: 'Official match results',
        labelHi: 'आधिकारिक मैच परिणाम',
      },
      {
        key: 'scoreUpdates',
        labelEn: 'Live score updates',
        labelHi: 'लाइव स्कोर अपडेट',
      },
    ],
  },
  {
    id: 'teams',
    titleEn: 'Teams & Players',
    titleHi: 'टीम और खिलाड़ी',
    icon: Users,
    tintLight: 'bg-[#E7FBEF] text-[#059669]',
    tintDark: 'bg-emerald-500/15 text-emerald-300',
    items: [
      {
        key: 'followedTeams',
        labelEn: 'Followed team updates',
        labelHi: 'फ़ॉलो की गई टीम के अपडेट',
      },
      {
        key: 'favoritePlayers',
        labelEn: 'Followed player updates',
        labelHi: 'फ़ॉलो किए गए खिलाड़ी के अपडेट',
      },
      {
        key: 'teamInvites',
        labelEn: 'Team squad invites and requests',
        labelHi: 'टीम स्क्वाड आमंत्रण और अनुरोध',
      },
    ],
  },
  {
    id: 'tournament',
    titleEn: 'Tournament & Announcements',
    titleHi: 'टूर्नामेंट और घोषणाएं',
    icon: Megaphone,
    tintLight: 'bg-[#EEF2FF] text-[#4F46E5]',
    tintDark: 'bg-indigo-500/15 text-indigo-300',
    items: [
      {
        key: 'tournamentUpdates',
        labelEn: 'Tournament announcements & official updates',
        labelHi: 'टूर्नामेंट घोषणाएं और आधिकारिक अपडेट',
      },
    ],
  },
  {
    id: 'social',
    titleEn: 'Social & Activity',
    titleHi: 'सोशल और गतिविधि',
    icon: Heart,
    tintLight: 'bg-[#FFEBF0] text-[#E11D48]',
    tintDark: 'bg-rose-500/15 text-rose-300',
    items: [
      {
        key: 'socialFollows',
        labelEn: 'New followers and follow-backs',
        labelHi: 'नए फ़ॉलोअर्स और फ़ॉलो-बैक',
      },
      {
        key: 'followedUserPosts',
        labelEn: 'New updates from people you follow',
        labelHi: 'जिन लोगों को आप फ़ॉलो करते हैं उनके नए अपडेट',
      },
      {
        key: 'socialComments',
        labelEn: 'Comments and replies on your posts',
        labelHi: 'आपकी पोस्ट पर कमेंट्स और रिप्लाई',
      },
      {
        key: 'socialMentions',
        labelEn: '@username mentions',
        labelHi: '@username मेंशन',
      },
      {
        key: 'socialLikes',
        labelEn: 'Likes on your updates',
        labelHi: 'आपके अपडेट पर लाइक्स',
      },
    ],
  },
  {
    id: 'push',
    titleEn: 'Push & Background Alerts',
    titleHi: 'पुश और बैकग्राउंड अलर्ट',
    icon: BellRing,
    tintLight: 'bg-[#F2ECFF] text-[#6D28D9]',
    tintDark: 'bg-violet-500/15 text-violet-300',
    items: [
      {
        key: 'browserPushEnabled',
        labelEn: 'Background push alerts (match start and DMs)',
        labelHi: 'बैकग्राउंड पुश अलर्ट (मैच शुरुआत और डीएम)',
      },
    ],
  },
];

interface AlertPreferencesPanelProps {
  isDarkArena: boolean;
  isHi: boolean;
  onError?: (msg: string) => void;
  onSuccess?: (msg: string) => void;
}

export function AlertPreferencesPanel({
  isDarkArena,
  isHi,
  onError,
  onSuccess,
}: AlertPreferencesPanelProps) {
  const { customerUser, updateCustomerUser } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    ...DEFAULT_PREFS,
    ...(customerUser?.notificationPreferences || {}),
  });
  const prefsRef = useRef<NotificationPreferences>(prefs);
  prefsRef.current = prefs;

  // All categories strictly collapsed by default (Match Alerts does NOT auto-expand)
  const [openCategories, setOpenCategories] = useState<Record<CategoryId, boolean>>({
    matches: false,
    teams: false,
    tournament: false,
    social: false,
    push: false,
  });
  const [localError, setLocalError] = useState<string | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const customerUserRef = useRef(customerUser);
  customerUserRef.current = customerUser;

  useEffect(() => {
    if (customerUser?.notificationPreferences) {
      const merged = { ...DEFAULT_PREFS, ...customerUser.notificationPreferences };
      prefsRef.current = merged;
      setPrefs(merged);
    }
  }, [customerUser?.notificationPreferences]);

  function toggleCategory(id: CategoryId) {
    setOpenCategories((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleTogglePreference(key: keyof NotificationPreferences) {
    if (!customerUserRef.current) return;

    const prevValue = Boolean(prefsRef.current[key]);
    const nextValue = !prevValue;
    const optimisticPrefs: NotificationPreferences = {
      ...prefsRef.current,
      [key]: nextValue,
    };

    // 1. Instant optimistic UI update
    setLocalError(null);
    prefsRef.current = optimisticPrefs;
    setPrefs(optimisticPrefs);

    // 2. Serialize background API persistence to avoid out-of-order overwrites
    saveQueueRef.current = saveQueueRef.current
      .then(async () => {
        if (key === 'browserPushEnabled') {
          if (nextValue) {
            const pushRes = await subscribeToWebPush();
            if (!pushRes.ok) {
              throw new Error(pushRes.reason || 'Push notifications could not be enabled.');
            }
          } else {
            await unsubscribeFromWebPush().catch(() => {});
          }
        }

        const payloadToSave = { ...prefsRef.current, [key]: nextValue };
        const saved = await platformOpsService.updateNotificationPreferences(payloadToSave);
        const merged = { ...DEFAULT_PREFS, ...saved };
        prefsRef.current = merged;
        setPrefs(merged);
        if (customerUserRef.current) {
          updateCustomerUser({ ...customerUserRef.current, notificationPreferences: saved });
        }
        onSuccess?.(
          key === 'browserPushEnabled'
            ? nextValue
              ? isHi
                ? 'पुश नोटिफिकेशन चालू किए गए।'
                : 'Push notifications enabled.'
              : isHi
                ? 'पुश नोटिफिकेशन बंद किए गए।'
                : 'Push notifications disabled.'
            : isHi
              ? 'अलर्ट प्राथमिकता सहेजी गई।'
              : 'Alert preference saved.'
        );
      })
      .catch((err) => {
        // Revert only this toggle on failure
        const reverted: NotificationPreferences = {
          ...prefsRef.current,
          [key]: prevValue,
        };
        prefsRef.current = reverted;
        setPrefs(reverted);
        const msg = extractApiError(err, 'Failed to save alert preference.');
        setLocalError(msg);
        onError?.(msg);
      });
  }

  return (
    <div className="space-y-2 pt-2">
      {localError && (
        <p
          role="alert"
          className={`text-[11.5px] font-medium px-3 py-2 rounded-xl border ${
            isDarkArena
              ? 'bg-red-500/10 border-red-500/25 text-red-300'
              : 'bg-red-50 border-red-200 text-red-600'
          }`}
        >
          {localError}
        </p>
      )}

      {ALERT_CATEGORIES.map((cat) => {
        const Icon = cat.icon;
        const isOpen = openCategories[cat.id];
        const enabledCount = cat.items.filter((i) => Boolean(prefs[i.key])).length;

        return (
          <div
            key={cat.id}
            className={`rounded-[16px] overflow-hidden transition-colors ${
              isDarkArena
                ? 'bg-white/[0.04] border border-white/[0.07]'
                : 'bg-[#F7F9FC]'
            }`}
          >
            <button
              type="button"
              onClick={() => toggleCategory(cat.id)}
              aria-expanded={isOpen}
              className={`w-full px-3 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors ${
                isDarkArena ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-100/70'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 ${
                    isDarkArena ? cat.tintDark : cat.tintLight
                  }`}
                >
                  <Icon className="w-[17px] h-[17px]" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-[13.5px] font-semibold tracking-tight truncate ${
                      isDarkArena ? 'text-white' : 'text-[#0B162B]'
                    }`}
                  >
                    {isHi ? cat.titleHi : cat.titleEn}
                  </p>
                  <p
                    className={`text-[11px] tabular-nums ${
                      isDarkArena ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {enabledCount}/{cat.items.length} {isHi ? 'चालू' : 'enabled'}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-250 motion-reduce:transition-none ${
                  isOpen ? 'rotate-180' : 'rotate-0'
                } ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}
              />
            </button>

            <div
              className={`grid transition-all duration-250 ease-out motion-reduce:transition-none ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div
                  className={`px-3 pb-2.5 pt-1 space-y-1 border-t ${
                    isDarkArena ? 'border-white/[0.07]' : 'border-slate-200/60'
                  }`}
                >
                  {cat.items.map((item) => {
                    const checked = Boolean(prefs[item.key]);
                    return (
                      <div
                        key={item.key}
                        onClick={() => handleTogglePreference(item.key)}
                        role="switch"
                        tabIndex={0}
                        aria-checked={checked}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleTogglePreference(item.key);
                          }
                        }}
                        className={`flex items-center justify-between gap-3 py-2 px-1 rounded-lg cursor-pointer transition-colors ${
                          isDarkArena ? 'hover:bg-white/[0.03]' : 'hover:bg-white/70'
                        }`}
                      >
                        <span
                          className={`text-[12.5px] leading-snug font-medium ${
                            isDarkArena ? 'text-slate-200' : 'text-slate-700'
                          }`}
                        >
                          {isHi ? item.labelHi : item.labelEn}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full p-[2px] transition-colors duration-200 motion-reduce:transition-none ${
                            checked
                              ? 'bg-[#FF6B00]'
                              : isDarkArena
                                ? 'bg-slate-600'
                                : 'bg-[#CBD5E1]'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-[20px] w-[20px] rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${
                              checked ? 'translate-x-[18px]' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
