import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity,
  AtSign,
  Bell,
  Calendar,
  ChevronDown,
  CloudRain,
  Heart,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Newspaper,
  PlayCircle,
  Radio,
  RefreshCw,
  Settings,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type { NotificationPreferences } from "../../types/index.ts";
import { platformOpsService } from "../../services/platformOps/platformOpsService.ts";
import { extractApiError } from "../../services/api/httpClient.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import {
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from "../../services/push/pushService.ts";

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

type CategoryId = "matches" | "teams" | "tournaments" | "social" | "push";

interface PrefSubItem {
  key: keyof NotificationPreferences;
  label: string;
  icon: ReactNode;
}

interface PrefCategory {
  id: CategoryId;
  title: string;
  subtitle: string;
  icon: ReactNode;
  iconBgLight: string;
  iconBgDark: string;
  items: PrefSubItem[];
}

interface AlertPreferencesAccordionProps {
  isDarkArena: boolean;
  isHi: boolean;
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

export function AlertPreferencesAccordion({
  isDarkArena,
  isHi,
  onSuccess,
  onError,
}: AlertPreferencesAccordionProps) {
  const { customerUser, updateCustomerUser } = useAuth();
  const [sectionOpen, setSectionOpen] = useState(false);
  const [openCategoryId, setOpenCategoryId] = useState<CategoryId | null>(null);
  const [savingKey, setSavingKey] = useState<keyof NotificationPreferences | null>(null);
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    ...DEFAULT_PREFS,
    ...(customerUser?.notificationPreferences || {}),
  });

  useEffect(() => {
    if (customerUser?.notificationPreferences) {
      setPrefs({ ...DEFAULT_PREFS, ...customerUser.notificationPreferences });
    }
  }, [customerUser?.notificationPreferences]);

  const muted = isDarkArena ? "text-slate-400" : "text-slate-500";
  const heading = isDarkArena ? "text-white" : "text-[#0B162B]";

  async function handleToggle(key: keyof NotificationPreferences) {
    if (!customerUser || savingKey) return;
    const nextVal = !prefs[key];
    setSavingKey(key);

    if (key === "browserPushEnabled") {
      try {
        if (nextVal) {
          const pushRes = await subscribeToWebPush();
          if (!pushRes.ok) {
            onError?.(
              pushRes.reason ||
                (isHi
                  ? "पुश सूचनाएं चालू नहीं की जा सकीं।"
                  : "Push notifications could not be enabled."),
            );
            setSavingKey(null);
            return;
          }
        } else {
          await unsubscribeFromWebPush().catch(() => {});
        }
      } catch (err) {
        onError?.(
          extractApiError(
            err,
            isHi
              ? "पुश सूचना सदस्यता अपडेट नहीं हो सकी।"
              : "Unable to update push notification subscription.",
          ),
        );
        setSavingKey(null);
        return;
      }
    }

    const previousPrefs = prefs;
    const optimistic = { ...prefs, [key]: nextVal };
    setPrefs(optimistic);

    try {
      const saved = await platformOpsService.updateNotificationPreferences(optimistic);
      const merged = { ...DEFAULT_PREFS, ...saved };
      setPrefs(merged);
      updateCustomerUser({ ...customerUser, notificationPreferences: saved });
      if (key === "browserPushEnabled") {
        onSuccess?.(
          nextVal
            ? isHi
              ? "लाइव अलर्ट और संदेशों के लिए पुश सूचनाएं चालू हो गईं।"
              : "Push notifications enabled for live alerts & messages."
            : isHi
              ? "पुश सूचनाएं बंद कर दी गईं।"
              : "Push notifications disabled.",
        );
      } else {
        onSuccess?.(
          isHi ? "अलर्ट प्राथमिकताएं अपडेट हो गईं।" : "Alert preferences updated.",
        );
      }
    } catch (err) {
      setPrefs(previousPrefs);
      onError?.(
        extractApiError(
          err,
          isHi ? "प्राथमिकताएं सेव नहीं हो सकीं।" : "Failed to save preferences.",
        ),
      );
    } finally {
      setSavingKey(null);
    }
  }

  const subIconCls = `w-4 h-4 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`;

  const categories: PrefCategory[] = [
    {
      id: "matches",
      title: isHi ? "मैच अलर्ट" : "Match Alerts",
      subtitle: isHi
        ? "लाइव, शेड्यूल, देरी और परिणाम"
        : "Live, schedule, delay, results",
      icon: <Radio className="w-[19px] h-[19px]" />,
      iconBgLight: "bg-[#FFF0E3] text-[#FF6B00]",
      iconBgDark: "bg-[#FF6B00]/15 text-[#FF8A3D]",
      items: [
        {
          key: "matchLive",
          label: isHi ? "फ़ॉलो किया गया मैच लाइव हो" : "Followed match goes LIVE",
          icon: <PlayCircle className={subIconCls} />,
        },
        {
          key: "matchStart",
          label: isHi ? "आगामी मैच निर्धारित हो" : "Upcoming match scheduled",
          icon: <Calendar className={subIconCls} />,
        },
        {
          key: "matchDelayed",
          label: isHi ? "मैच देरी / मौसम अलर्ट" : "Match delayed / weather alerts",
          icon: <CloudRain className={subIconCls} />,
        },
        {
          key: "matchResumed",
          label: isHi ? "मैच फिर से शुरू अलर्ट" : "Match resumed alerts",
          icon: <RefreshCw className={subIconCls} />,
        },
        {
          key: "matchResults",
          label: isHi ? "आधिकारिक मैच परिणाम" : "Official match results",
          icon: <Trophy className={subIconCls} />,
        },
      ],
    },
    {
      id: "teams",
      title: isHi ? "टीम्स और खिलाड़ी" : "Teams & Players",
      subtitle: isHi
        ? "टीम अपडेट, खिलाड़ी अपडेट, स्क्वाड आमंत्रण"
        : "Team updates, player updates, squad invites",
      icon: <Users className="w-[19px] h-[19px]" />,
      iconBgLight: "bg-[#E8F4FF] text-[#0284C7]",
      iconBgDark: "bg-sky-500/15 text-sky-300",
      items: [
        {
          key: "followedTeams",
          label: isHi ? "फ़ॉलो की गई टीम अपडेट" : "Followed team updates",
          icon: <Users className={subIconCls} />,
        },
        {
          key: "favoritePlayers",
          label: isHi ? "फ़ॉलो किए गए खिलाड़ी अपडेट" : "Followed player updates",
          icon: <UserCheck className={subIconCls} />,
        },
        {
          key: "teamInvites",
          label: isHi ? "टीम आमंत्रण और अनुरोध" : "Team squad invites & requests",
          icon: <UserPlus className={subIconCls} />,
        },
      ],
    },
    {
      id: "tournaments",
      title: isHi ? "टूर्नामेंट और घोषणाएं" : "Tournament & Announcements",
      subtitle: isHi
        ? "टूर्नामेंट समाचार और आधिकारिक अपडेट"
        : "Tournament news and official updates",
      icon: <Megaphone className="w-[19px] h-[19px]" />,
      iconBgLight: "bg-[#F3E8FF] text-[#9333EA]",
      iconBgDark: "bg-purple-500/15 text-purple-300",
      items: [
        {
          key: "tournamentUpdates",
          label: isHi ? "टूर्नामेंट घोषणाएं" : "Tournament announcements",
          icon: <Megaphone className={subIconCls} />,
        },
        {
          key: "scoreUpdates",
          label: isHi ? "लगातार स्कोर अपडेट" : "Frequent score updates",
          icon: <Activity className={subIconCls} />,
        },
      ],
    },
    {
      id: "social",
      title: isHi ? "सोशल और गतिविधि" : "Social & Activity",
      subtitle: isHi
        ? "फ़ॉलोअर्स, लाइक्स, कमेंट्स, मेंशन्स"
        : "Followers, likes, comments, mentions",
      icon: <MessageCircle className="w-[19px] h-[19px]" />,
      iconBgLight: "bg-[#E7FBEF] text-[#16A34A]",
      iconBgDark: "bg-emerald-500/15 text-emerald-300",
      items: [
        {
          key: "socialFollows",
          label: isHi ? "नए फ़ॉलोअर्स और फ़ॉलो-बैक" : "New followers & follow-backs",
          icon: <UserPlus className={subIconCls} />,
        },
        {
          key: "followedUserPosts",
          label: isHi
            ? "फ़ॉलो किए लोगों के नए अपडेट"
            : "New updates from people you follow",
          icon: <Newspaper className={subIconCls} />,
        },
        {
          key: "socialComments",
          label: isHi
            ? "आपकी पोस्ट पर टिप्पणियां"
            : "Comments & replies on your posts",
          icon: <MessageCircle className={subIconCls} />,
        },
        {
          key: "socialMentions",
          label: isHi ? "@यूज़रनेम मेंशन" : "@username mentions",
          icon: <AtSign className={subIconCls} />,
        },
        {
          key: "socialLikes",
          label: isHi ? "आपके अपडेट पर लाइक्स" : "Likes on your updates",
          icon: <Heart className={subIconCls} />,
        },
      ],
    },
    {
      id: "push",
      title: isHi ? "पुश और बैकग्राउंड अलर्ट" : "Push & Background Alerts",
      subtitle: isHi
        ? "बैकग्राउंड पुश (मैच शुरुआत और DM)"
        : "Background push (match start & DMs)",
      icon: <Bell className="w-[19px] h-[19px]" />,
      iconBgLight: "bg-[#F1F5F9] text-[#334155]",
      iconBgDark: "bg-white/10 text-slate-200",
      items: [
        {
          key: "browserPushEnabled",
          label: isHi
            ? "बैकग्राउंड पुश अलर्ट (मैच व संदेश)"
            : "Background push alerts (match start & DMs)",
          icon: <Bell className={subIconCls} />,
        },
        {
          key: "directMessages",
          label: isHi ? "डायरेक्ट मैसेज अलर्ट" : "Direct message alerts",
          icon: <MessageSquare className={subIconCls} />,
        },
      ],
    },
  ];

  return (
    <section
      aria-label={isHi ? "अलर्ट प्राथमिकताएं" : "Alert Preferences"}
      className={`rounded-[24px] border overflow-hidden transition-colors ${
        isDarkArena
          ? "bg-[#121927] border-white/10 shadow-sm"
          : "bg-white border-slate-100 shadow-[0_6px_24px_rgba(15,23,42,0.06)]"
      }`}
    >
      {/* Top Accordion Header */}
      <button
        type="button"
        onClick={() => setSectionOpen((prev) => !prev)}
        aria-expanded={sectionOpen}
        aria-controls="alert-preferences-body"
        className={`w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-4 text-left transition-colors cursor-pointer ${
          isDarkArena ? "hover:bg-white/[0.04]" : "hover:bg-slate-50/70"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 ${
              isDarkArena
                ? "bg-[#FF6B00]/15 text-[#FF8A3D]"
                : "bg-[#FFF2E6] text-[#FF6B00]"
            }`}
          >
            <Settings className="w-[19px] h-[19px]" />
          </span>
          <div className="min-w-0">
            <h2
              className={`text-[14.5px] sm:text-[15px] font-bold tracking-tight truncate ${heading}`}
            >
              {isHi ? "अलर्ट प्राथमिकताएं" : "Alert Preferences"}
            </h2>
            <p className={`text-[12px] leading-snug truncate mt-0.5 ${muted}`}>
              {isHi
                ? "चुनें कि आप कौन से अपडेट प्राप्त करना चाहते हैं।"
                : "Choose what updates you want to receive."}
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-5 h-5 shrink-0 transition-transform duration-300 ease-out ${
            sectionOpen ? "rotate-180 text-[#FF6B00]" : `rotate-0 ${muted}`
          }`}
        />
      </button>

      {/* Smooth Animated Body */}
      <div
        id="alert-preferences-body"
        className={`grid transition-all duration-300 ease-out ${
          sectionOpen
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div
            className={`px-3 sm:px-4 pb-3.5 sm:pb-4 pt-2 space-y-2.5 border-t ${
              isDarkArena ? "border-white/10" : "border-slate-100"
            }`}
          >
            {categories.map((cat) => {
              const isOpen = openCategoryId === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`rounded-[18px] border overflow-hidden transition-colors ${
                    isDarkArena
                      ? isOpen
                        ? "bg-white/[0.04] border-white/15"
                        : "bg-white/[0.03] border-white/10"
                      : isOpen
                        ? "bg-white border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                        : "bg-white border-slate-200/75"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenCategoryId((prev) => (prev === cat.id ? null : cat.id))
                    }
                    aria-expanded={isOpen}
                    className={`w-full flex items-center justify-between gap-3 px-3 sm:px-3.5 py-3 text-left transition-colors cursor-pointer ${
                      isDarkArena
                        ? "hover:bg-white/[0.04]"
                        : "hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 ${
                          isDarkArena ? cat.iconBgDark : cat.iconBgLight
                        }`}
                      >
                        {cat.icon}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-[14px] sm:text-[14.5px] font-bold tracking-tight truncate ${heading}`}
                        >
                          {cat.title}
                        </p>
                        <p className={`text-[11.5px] leading-snug truncate mt-0.5 ${muted}`}>
                          {cat.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4.5 h-4.5 shrink-0 transition-transform duration-300 ease-out ${
                        isOpen
                          ? "rotate-180 text-[#FF6B00]"
                          : `rotate-0 ${muted}`
                      }`}
                    />
                  </button>

                  {/* Sub-options Animated Collapse */}
                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div
                        className={`mx-3 sm:mx-3.5 border-t divide-y ${
                          isDarkArena
                            ? "border-white/10 divide-white/[0.08]"
                            : "border-slate-100 divide-slate-100"
                        }`}
                      >
                        {cat.items.map((item) => {
                          const enabled = Boolean(prefs[item.key]);
                          const busy = savingKey === item.key;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              disabled={busy}
                              onClick={() => void handleToggle(item.key)}
                              className={`w-full flex items-center justify-between gap-3 py-2.5 sm:py-3 text-left transition-opacity cursor-pointer disabled:opacity-60 ${
                                isDarkArena
                                  ? "text-slate-100"
                                  : "text-[#0B162B]"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="shrink-0">{item.icon}</span>
                                <span className="text-[13px] font-medium truncate">
                                  {item.label}
                                </span>
                              </div>
                              <span
                                aria-hidden="true"
                                className={`relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full transition-colors duration-200 ${
                                  enabled
                                    ? "bg-[#EA580C]"
                                    : isDarkArena
                                      ? "bg-white/15"
                                      : "bg-slate-300"
                                }`}
                              >
                                <span
                                  className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                    enabled ? "translate-x-[21px]" : "translate-x-[3px]"
                                  }`}
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
