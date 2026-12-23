import { useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  ChevronRight,
  CirclePlus,
  Clapperboard,
  Image as ImageIcon,
  PlaySquare,
  Trophy,
  Type,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.tsx';

export type CreateSheetAction =
  | 'upload_video'
  | 'create_post'
  | 'create_tournament'
  | 'create_team'
  | 'add_skill_drill'
  | 'add_academy'
  | 'quick_story'
  | 'quick_reel'
  | 'quick_photo'
  | 'quick_text';

interface CreateActionSheetProps {
  open: boolean;
  isDarkArena: boolean;
  onClose: () => void;
  onSelect: (action: CreateSheetAction) => void;
}

const SHEET_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function CreateActionSheet({
  open,
  isDarkArena,
  onClose,
  onSelect,
}: CreateActionSheetProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  // Keep overlay hidden when idle and stage open via rAF so every tap animates cleanly at 120fps
  const [rendered, setRendered] = useState(open);
  const [entered, setEntered] = useState(open);

  useEffect(() => {
    if (open) {
      setRendered(true);
      let innerRaf: number | null = null;
      const outerRaf = window.requestAnimationFrame(() => {
        innerRaf = window.requestAnimationFrame(() => {
          setEntered(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(outerRaf);
        if (innerRaf !== null) window.cancelAnimationFrame(innerRaf);
      };
    }
    setEntered(false);
    const timer = window.setTimeout(() => setRendered(false), 240);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const mainCards: Array<{
    id: CreateSheetAction;
    title: string;
    subtitle: string;
    icon: typeof Clapperboard;
    badgeClass: string;
    cardClass: string;
    chevronClass: string;
    fullWidth?: boolean;
  }> = [
    {
      id: 'quick_story',
      title: isHi ? 'हडल / स्टोरी जोड़ें' : 'Add Huddle (Story)',
      subtitle: isHi
        ? '24 घंटे की फोटो, वीडियो या टेक्स्ट स्टोरी साझा करें'
        : 'Share a 24h photo, short video or text story',
      icon: CirclePlus,
      badgeClass: isDarkArena
        ? 'bg-[#EA580C]/25 text-orange-300'
        : 'bg-orange-100 text-[#EA580C]',
      cardClass: isDarkArena
        ? 'bg-gradient-to-r from-[#2D1A12] via-[#22192A] to-[#171B26] border-orange-400/30 hover:border-orange-400/55'
        : 'bg-gradient-to-r from-orange-50 via-amber-50/70 to-rose-50/80 border-orange-200 hover:border-orange-300',
      chevronClass: isDarkArena ? 'text-orange-300' : 'text-[#EA580C]',
      fullWidth: true,
    },
    {
      id: 'upload_video',
      title: isHi ? 'वीडियो अपलोड करें' : 'Upload Video',
      subtitle: isHi
        ? 'स्किल, मैच क्लिप या हाइलाइट साझा करें'
        : 'Share a skill, match clip or highlight',
      icon: Clapperboard,
      badgeClass: isDarkArena
        ? 'bg-purple-500/20 text-purple-300'
        : 'bg-purple-100 text-purple-700',
      cardClass: isDarkArena
        ? 'bg-gradient-to-br from-[#231B38] to-[#161B28] border-purple-400/20 hover:border-purple-400/45'
        : 'bg-purple-50/85 border-purple-200/90 hover:border-purple-300 hover:bg-purple-50',
      chevronClass: isDarkArena ? 'text-purple-300/75' : 'text-purple-500',
    },
    {
      id: 'create_post',
      title: isHi ? 'पोस्ट बनाएं' : 'Create Post',
      subtitle: isHi
        ? 'फोटो, अपडेट या घोषणाएं साझा करें'
        : 'Share photos, updates or announcements',
      icon: ImageIcon,
      badgeClass: isDarkArena
        ? 'bg-sky-500/20 text-sky-300'
        : 'bg-sky-100 text-sky-700',
      cardClass: isDarkArena
        ? 'bg-gradient-to-br from-[#16253A] to-[#151B27] border-sky-400/20 hover:border-sky-400/45'
        : 'bg-sky-50/85 border-sky-200/90 hover:border-sky-300 hover:bg-sky-50',
      chevronClass: isDarkArena ? 'text-sky-300/75' : 'text-sky-600',
    },
    {
      id: 'create_tournament',
      title: isHi ? 'टूर्नामेंट बनाएं' : 'Create Tournament',
      subtitle: isHi
        ? 'टीम, शेड्यूल और पुरस्कार के साथ टूर्नामेंट आयोजित करें'
        : 'Organize a tournament, set teams, schedule & prizes',
      icon: Trophy,
      badgeClass: isDarkArena
        ? 'bg-amber-500/20 text-amber-300'
        : 'bg-amber-100 text-amber-700',
      cardClass: isDarkArena
        ? 'bg-gradient-to-br from-[#282117] to-[#171B26] border-amber-400/20 hover:border-amber-400/45'
        : 'bg-amber-50/85 border-amber-200/90 hover:border-amber-300 hover:bg-amber-50',
      chevronClass: isDarkArena ? 'text-amber-300/75' : 'text-amber-600',
    },
    {
      id: 'create_team',
      title: isHi ? 'टीम बनाएं' : 'Create Team',
      subtitle: isHi
        ? 'अपनी टीम बनाएं, खिलाड़ी जोड़ें और रोस्टर प्रबंधित करें'
        : 'Build your team, add players and manage roster',
      icon: Users,
      badgeClass: isDarkArena
        ? 'bg-emerald-500/20 text-emerald-300'
        : 'bg-emerald-100 text-emerald-700',
      cardClass: isDarkArena
        ? 'bg-gradient-to-br from-[#162A24] to-[#151B26] border-emerald-400/20 hover:border-emerald-400/45'
        : 'bg-emerald-50/85 border-emerald-200/90 hover:border-emerald-300 hover:bg-emerald-50',
      chevronClass: isDarkArena ? 'text-emerald-300/75' : 'text-emerald-600',
    },
    {
      id: 'add_skill_drill',
      title: isHi ? 'स्किल ड्रिल जोड़ें' : 'Add Skill Drill',
      subtitle: isHi
        ? 'खिलाड़ियों की मदद के लिए ट्रेनिंग ड्रिल या टिप्स पोस्ट करें'
        : 'Post a training drill or tips to help players',
      icon: BookOpen,
      badgeClass: isDarkArena
        ? 'bg-indigo-500/20 text-indigo-300'
        : 'bg-indigo-100 text-indigo-700',
      cardClass: isDarkArena
        ? 'bg-gradient-to-br from-[#1E1D39] to-[#161B27] border-indigo-400/20 hover:border-indigo-400/45'
        : 'bg-indigo-50/85 border-indigo-200/90 hover:border-indigo-300 hover:bg-indigo-50',
      chevronClass: isDarkArena ? 'text-indigo-300/75' : 'text-indigo-600',
    },
    {
      id: 'add_academy',
      title: isHi ? 'अकादमी जोड़ें' : 'Add Academy',
      subtitle: isHi
        ? 'अपनी स्पोर्ट्स अकादमी या कोचिंग सेंटर पंजीकृत करें'
        : 'Register your sports academy or coaching center',
      icon: Building2,
      badgeClass: isDarkArena
        ? 'bg-orange-500/20 text-orange-300'
        : 'bg-orange-100 text-[#EA580C]',
      cardClass: isDarkArena
        ? 'bg-gradient-to-br from-[#2B1D17] to-[#171B26] border-orange-400/20 hover:border-orange-400/45'
        : 'bg-orange-50/85 border-orange-200/90 hover:border-orange-300 hover:bg-orange-50',
      chevronClass: isDarkArena ? 'text-orange-300/80' : 'text-[#EA580C]',
    },
  ];

  const quickActions: Array<{
    id: CreateSheetAction;
    label: string;
    icon: typeof CirclePlus;
    iconClass: string;
  }> = [
    {
      id: 'quick_story',
      label: isHi ? 'स्टोरी' : 'Story',
      icon: CirclePlus,
      iconClass: isDarkArena ? 'text-slate-200' : 'text-slate-700',
    },
    {
      id: 'quick_reel',
      label: isHi ? 'रील' : 'Reel',
      icon: PlaySquare,
      iconClass: isDarkArena ? 'text-rose-400' : 'text-rose-600',
    },
    {
      id: 'quick_photo',
      label: isHi ? 'फोटो' : 'Photo',
      icon: ImageIcon,
      iconClass: isDarkArena ? 'text-emerald-400' : 'text-emerald-600',
    },
    {
      id: 'quick_text',
      label: isHi ? 'टेक्स्ट' : 'Text',
      icon: Type,
      iconClass: isDarkArena ? 'text-purple-400' : 'text-purple-600',
    },
  ];

  const isVisible = open || rendered;

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      } ${isVisible ? '' : 'invisible'}`}
    >
      {/* Pure opacity scrim — zero backdrop-filter blur recomputation for true 120fps */}
      <div
        onClick={onClose}
        style={{
          opacity: entered ? 1 : 0,
          transition: `opacity ${entered ? 200 : 180}ms ${SHEET_EASE}`,
          willChange: isVisible ? 'opacity' : 'auto',
        }}
        className="absolute inset-0 bg-slate-950/72"
      />

      {/* Sheet dialog — pure translate3d + opacity GPU compositor layer */}
      <div
        role="dialog"
        aria-modal={open ? 'true' : undefined}
        aria-labelledby="create-sheet-title"
        style={{
          transform: entered
            ? 'translate3d(0, 0, 0)'
            : 'translate3d(0, 100%, 0)',
          opacity: entered ? 1 : 0.94,
          transition: `transform ${entered ? 240 : 200}ms ${SHEET_EASE}, opacity ${entered ? 180 : 170}ms ease-out`,
          willChange: isVisible ? 'transform, opacity' : 'auto',
          contain: 'layout style paint',
        }}
        className={`relative z-10 w-full sm:max-w-[560px] rounded-t-[26px] sm:rounded-[24px] border overflow-hidden max-h-[90dvh] flex flex-col shadow-[0_-10px_32px_rgba(2,6,23,0.32)] sm:shadow-[0_20px_50px_rgba(2,6,23,0.4)] ${
          isDarkArena
            ? 'bg-[#121722] border-white/12 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Top Drag Pill */}
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
          <span
            aria-hidden="true"
            className={`w-10 h-1 rounded-full ${
              isDarkArena ? 'bg-white/25' : 'bg-slate-300'
            }`}
          />
        </div>

            <div className="px-3.5 sm:px-5 pt-2 sm:pt-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-5 overflow-y-auto space-y-3.5 sm:space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="create-sheet-title"
                    className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight leading-tight ${
                      isDarkArena ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {isHi ? 'बनाएं' : 'Create'}
                  </h2>
                  <p
                    className={`text-xs sm:text-[13px] mt-0.5 ${
                      isDarkArena ? 'text-slate-300/80' : 'text-slate-500'
                    }`}
                  >
                    {isHi
                      ? 'अपनी स्पोर्ट्स कम्युनिटी साझा करें, आयोजित करें और बढ़ाएं'
                      : 'Share, organize and grow your sports community'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className={`min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    isDarkArena
                      ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Action Grid */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {mainCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onSelect(card.id)}
                      className={`group ${
                        card.fullWidth
                          ? 'col-span-2 min-h-[72px] sm:min-h-[76px]'
                          : 'min-h-[82px] sm:min-h-[92px]'
                      } p-2.5 sm:p-3.5 rounded-2xl border text-left flex items-center gap-2 sm:gap-3 transition-all active:scale-[0.98] cursor-pointer ${card.cardClass}`}
                    >
                      <span
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 ${card.badgeClass}`}
                      >
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[12px] sm:text-sm font-bold tracking-tight leading-tight ${
                            isDarkArena ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {card.title}
                        </span>
                        <span
                          className={`block text-[10px] sm:text-[11px] leading-[1.3] mt-1 ${
                            isDarkArena ? 'text-slate-300/80' : 'text-slate-600'
                          }`}
                        >
                          {card.subtitle}
                        </span>
                      </span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${card.chevronClass}`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Quick Create Strip */}
              <div
                className={`rounded-2xl border p-3 space-y-2.5 ${
                  isDarkArena
                    ? 'bg-white/[0.03] border-white/10'
                    : 'bg-slate-50 border-slate-200/90'
                }`}
              >
                <div className="flex items-center gap-1.5 px-0.5">
                  <Zap className="w-3.5 h-3.5 text-[#FF6B00] fill-[#FF6B00]" />
                  <span
                    className={`text-xs font-bold tracking-tight ${
                      isDarkArena ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {isHi ? 'क्विक क्रिएट' : 'Quick Create'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {quickActions.map((qa) => {
                    const QIcon = qa.icon;
                    return (
                      <button
                        key={qa.id}
                        type="button"
                        onClick={() => onSelect(qa.id)}
                        className={`min-h-[42px] px-2 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-95 cursor-pointer ${
                          isDarkArena
                            ? 'bg-white/[0.05] hover:bg-white/[0.1] border-white/10 text-slate-100'
                            : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800 shadow-2xs'
                        }`}
                      >
                        <QIcon className={`w-3.5 h-3.5 shrink-0 ${qa.iconClass}`} />
                        <span className="truncate">{qa.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
      </div>
    </div>
  );
}
