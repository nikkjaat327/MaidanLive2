import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  BookmarkPlus,
  Check,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import {
  communityService,
  type HuddleArchiveItem,
  type StoryAudienceSetting,
  type StoryMentionPrivacySetting,
  type StoryReplyPrivacySetting,
  type StorySettings,
  type StoryUserSummary,
} from '../../services/community/communityService.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { AppImage } from '../common/AppImage.tsx';

type ListKey = 'closeFriendsIds' | 'hideStoryFromUserIds' | 'customAllowedUserIds' | 'mutedStoryAuthorIds';
type UserBucketKey = 'closeFriends' | 'hideStoryFrom' | 'customAllowed' | 'mutedAuthors';

const DEFAULT_SETTINGS: StorySettings = {
  defaultAudience: 'public',
  whoCanReply: 'everyone',
  whoCanMention: 'everyone',
  allowResharing: true,
  archiveEnabled: true,
  autoPlayNextSlide: true,
  defaultMuted: false,
  showProgressBars: true,
  showProfileHeader: true,
  enableEmojiReactions: true,
  enableReplies: true,
  enableSharing: true,
  closeFriendsIds: [],
  hideStoryFromUserIds: [],
  customAllowedUserIds: [],
  mutedStoryAuthorIds: [],
};

interface StorySettingsModalProps {
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

export function StorySettingsModal({ open, onClose, onChanged }: StorySettingsModalProps) {
  const { isDarkArena } = useCustomerTheme();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const tr = (en: string, hi: string) => (isHi ? hi : en);

  const [tab, setTab] = useState<'privacy' | 'archive'>('privacy');
  const [settings, setSettings] = useState<StorySettings>(DEFAULT_SETTINGS);
  const [users, setUsers] = useState<Record<UserBucketKey, StoryUserSummary[]>>({
    closeFriends: [],
    hideStoryFrom: [],
    customAllowed: [],
    mutedAuthors: [],
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // User picker state
  const [picker, setPicker] = useState<{ listKey: ListKey; bucket: UserBucketKey; title: string } | null>(null);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<StoryUserSummary[]>([]);
  const [searching, setSearching] = useState(false);

  // Archive + Highlight builder
  const [archive, setArchive] = useState<HuddleArchiveItem[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [selectedForHl, setSelectedForHl] = useState<string[]>([]);
  const [hlTitle, setHlTitle] = useState('');
  const [hlBusy, setHlBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await communityService.getStorySettings();
      setSettings({ ...DEFAULT_SETTINGS, ...(data.settings || {}) });
      setUsers({
        closeFriends: data.users?.closeFriends || [],
        hideStoryFrom: data.users?.hideStoryFrom || [],
        customAllowed: data.users?.customAllowed || [],
        mutedAuthors: data.users?.mutedAuthors || [],
      });
    } catch {
      setNotice({ type: 'err', text: tr('Could not load story settings.', 'स्टोरी सेटिंग्स लोड नहीं हो सकीं।') });
    } finally {
      setLoading(false);
    }
  }, [isHi]);

  const loadArchive = useCallback(async () => {
    setArchiveLoading(true);
    try {
      const items = await communityService.listHuddleArchive();
      setArchive(items);
    } catch {
      setNotice({ type: 'err', text: tr('Could not load archive.', 'आर्काइव लोड नहीं हो सका।') });
    } finally {
      setArchiveLoading(false);
    }
  }, [isHi]);

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setPicker(null);
    setTab('privacy');
    void load();
  }, [open, load]);

  useEffect(() => {
    if (open && tab === 'archive') {
      void loadArchive();
    }
  }, [open, tab, loadArchive]);

  useEffect(() => {
    if (!picker) return;
    const t = setTimeout(() => {
      const q = searchQ.trim();
      setSearching(true);
      void communityService
        .searchHuddleMentions(q, 'players')
        .then((res) => {
          setSearchResults(
            (res || []).map((r) => ({
              id: r.entityId,
              name: r.name,
              username: r.username || '',
              avatarUrl: r.avatarUrl || '',
            }))
          );
        })
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 220);
    return () => clearTimeout(t);
  }, [picker, searchQ]);

  const patchSettings = async (patch: Partial<StorySettings>): Promise<boolean> => {
    let prevSlice: Partial<StorySettings> = {};
    setSettings((s) => {
      prevSlice = Object.keys(patch).reduce<Partial<StorySettings>>((acc, key) => {
        const k = key as keyof StorySettings;
        (acc as any)[k] = s[k];
        return acc;
      }, {});
      return { ...s, ...patch };
    });
    setSaving(true);
    setNotice(null);
    try {
      const updated = await communityService.updateStorySettings(patch);
      setSettings({ ...DEFAULT_SETTINGS, ...updated });
      onChanged?.();
      return true;
    } catch {
      setSettings((s) => ({ ...s, ...prevSlice }));
      setNotice({ type: 'err', text: tr('Could not save setting.', 'सेटिंग सहेजी नहीं जा सकी।') });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggleUserInList = async (listKey: ListKey, bucket: UserBucketKey, person: StoryUserSummary) => {
    const currentIds = settings[listKey] || [];
    const exists = currentIds.includes(person.id);
    const nextIds = exists ? currentIds.filter((id) => id !== person.id) : [...currentIds, person.id];
    const prevBucket = users[bucket];
    const nextBucket = exists
      ? prevBucket.filter((u) => u.id !== person.id)
      : [...prevBucket.filter((u) => u.id !== person.id), person];
    setUsers((prev) => ({ ...prev, [bucket]: nextBucket }));
    const ok = await patchSettings({ [listKey]: nextIds } as Partial<StorySettings>);
    if (!ok) {
      setUsers((prev) => ({ ...prev, [bucket]: prevBucket }));
    }
  };

  const handleCreateHighlight = async () => {
    if (!hlTitle.trim() || selectedForHl.length === 0) return;
    setHlBusy(true);
    setNotice(null);
    try {
      await communityService.createStoryHighlight({
        title: hlTitle.trim(),
        huddleIds: selectedForHl,
      });
      setHlTitle('');
      setSelectedForHl([]);
      setNotice({ type: 'ok', text: tr('Highlight added to your profile!', 'हाइलाइट आपकी प्रोफ़ाइल पर जोड़ा गया!') });
      onChanged?.();
    } catch {
      setNotice({ type: 'err', text: tr('Could not create highlight.', 'हाइलाइट नहीं बनाया जा सका।') });
    } finally {
      setHlBusy(false);
    }
  };

  if (!open) return null;

  const panelCls = isDarkArena
    ? 'bg-[#0F1624] border-white/10 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const cardCls = isDarkArena
    ? 'bg-white/[0.04] border-white/10'
    : 'bg-slate-50 border-slate-200';
  const mutedCls = isDarkArena ? 'text-slate-400' : 'text-slate-500';

  const audienceOptions: Array<{ key: StoryAudienceSetting; label: string; Icon: typeof Globe }> = [
    { key: 'public', label: tr('Public', 'पब्लिक'), Icon: Globe },
    { key: 'followers', label: tr('Followers', 'फ़ॉलोअर्स'), Icon: Users },
    { key: 'close_friends', label: tr('Close Friends', 'करीबी दोस्त'), Icon: Star },
    { key: 'team_only', label: tr('Team Only', 'केवल टीम'), Icon: Lock },
    { key: 'custom', label: tr('Custom', 'कस्टम'), Icon: SlidersHorizontal },
  ];

  const listRows: Array<{
    listKey: ListKey;
    bucket: UserBucketKey;
    title: string;
    sub: string;
    Icon: typeof Star;
    accent: string;
  }> = [
    {
      listKey: 'closeFriendsIds',
      bucket: 'closeFriends',
      title: tr('Close Friends', 'करीबी दोस्त'),
      sub: tr('People who see your green-ring stories', 'जो आपकी ग्रीन-रिंग स्टोरी देख सकते हैं'),
      Icon: Star,
      accent: 'text-emerald-500 bg-emerald-500/15',
    },
    {
      listKey: 'hideStoryFromUserIds',
      bucket: 'hideStoryFrom',
      title: tr('Hide Story From', 'इनसे स्टोरी छिपाएँ'),
      sub: tr('Block selected users from seeing stories', 'चुने हुए लोगों को स्टोरी न दिखाएँ'),
      Icon: EyeOff,
      accent: 'text-rose-500 bg-rose-500/15',
    },
    {
      listKey: 'customAllowedUserIds',
      bucket: 'customAllowed',
      title: tr('Custom Allowed List', 'कस्टम अनुमति सूची'),
      sub: tr('Audience for Custom-privacy stories', 'कस्टम प्राइवेसी स्टोरी के दर्शक'),
      Icon: Users,
      accent: 'text-blue-500 bg-blue-500/15',
    },
    {
      listKey: 'mutedStoryAuthorIds',
      bucket: 'mutedAuthors',
      title: tr('Muted Creators', 'म्यूट किए गए क्रिएटर्स'),
      sub: tr('Dimmed at the end of your story tray', 'स्टोरी ट्रे में पीछे और हल्के दिखेंगे'),
      Icon: VolumeX,
      accent: isDarkArena ? 'text-slate-300 bg-white/10' : 'text-slate-600 bg-slate-200',
    },
  ];

  const toggleRows: Array<{ key: keyof StorySettings; label: string; desc: string }> = [
    { key: 'enableEmojiReactions', label: tr('Emoji Reactions', 'इमोजी रिएक्शन'), desc: tr('Allow quick emoji reactions on stories', 'स्टोरी पर तेज़ रिएक्शन की अनुमति दें') },
    { key: 'enableReplies', label: tr('Direct Replies', 'सीधे जवाब'), desc: tr('Allow viewers to reply to your stories', 'दर्शकों को जवाब देने की अनुमति दें') },
    { key: 'allowResharing', label: tr('Allow Resharing', 'रीशेयर अनुमति'), desc: tr('Let viewers reshare your stories', 'दूसरों को स्टोरी रीशेयर करने दें') },
    { key: 'archiveEnabled', label: tr('Story Archive', 'स्टोरी आर्काइव'), desc: tr('Keep expired stories privately for Highlights', 'पुरानी स्टोरी निजी रूप से सहेजें') },
    { key: 'autoPlayNextSlide', label: tr('Auto-Play Next Slide', 'ऑटो-प्ले अगला स्लाइड'), desc: tr('Automatically advance stories', 'स्टोरी अपने-आप आगे बढ़े') },
    { key: 'defaultMuted', label: tr('Start Videos Muted', 'वीडियो म्यूट शुरू करें'), desc: tr('Mute video stories by default', 'वीडियो स्टोरी डिफ़ॉल्ट म्यूट रहें') },
    { key: 'showProgressBars', label: tr('Show Progress Bars', 'प्रोग्रेस बार दिखाएँ'), desc: tr('Display segmented timer bar on top', 'ऊपर टाइम बार दिखाएँ') },
    { key: 'showProfileHeader', label: tr('Show Profile Header', 'प्रोफ़ाइल हेडर दिखाएँ'), desc: tr('Display creator name and avatar', 'क्रिएटर का नाम और फ़ोटो दिखाएँ') },
    { key: 'enableSharing', label: tr('Enable Share Button', 'शेयर बटन चालू रखें'), desc: tr('Show share control inside viewer', 'व्यूअर में शेयर बटन दिखाएँ') },
  ];

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${panelCls}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`px-4 py-3 border-b flex items-center justify-between ${isDarkArena ? 'border-white/10' : 'border-slate-200'}`}>
          <div>
            <h2 className="text-base font-extrabold">{tr('Story Settings & Archive', 'स्टोरी सेटिंग्स और आर्काइव')}</h2>
            <p className={`text-xs ${mutedCls}`}>{tr('Privacy lists, replies, playback & profile Highlights', 'प्राइवेसी, जवाब, प्लेबैक और हाइलाइट्स')}</p>
          </div>
          <div className="flex items-center gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />}
            <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-white/10 cursor-pointer" aria-label={tr('Close', 'बंद करें')}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className={`px-4 pt-2.5 flex gap-2 border-b ${isDarkArena ? 'border-white/10' : 'border-slate-200'}`}>
          <button
            type="button"
            onClick={() => { setTab('privacy'); setPicker(null); }}
            className={`px-3 pb-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
              tab === 'privacy' ? 'border-[#FF6B00] text-[#FF6B00]' : `border-transparent ${mutedCls}`
            }`}
          >
            {tr('Privacy & Controls', 'प्राइवेसी और कंट्रोल')}
          </button>
          <button
            type="button"
            onClick={() => { setTab('archive'); setPicker(null); }}
            className={`px-3 pb-2.5 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              tab === 'archive' ? 'border-[#FF6B00] text-[#FF6B00]' : `border-transparent ${mutedCls}`
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            {tr('Archive & Highlights', 'आर्काइव और हाइलाइट्स')}
          </button>
        </div>

        {notice && (
          <div className={`mx-4 mt-3 px-3 py-2 rounded-xl text-xs font-semibold ${
            notice.type === 'ok' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
          }`}>
            {notice.text}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {picker ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{picker.title}</h3>
                <button
                  type="button"
                  onClick={() => setPicker(null)}
                  className="text-xs font-bold text-[#FF6B00] cursor-pointer"
                >
                  {tr('Done', 'हो गया')}
                </button>
              </div>
              <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${cardCls}`}>
                <Search className={`w-4 h-4 ${mutedCls}`} />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder={tr('Search users...', 'यूज़र खोजें...')}
                  className="flex-1 bg-transparent text-sm outline-none"
                />
                {searching && <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />}
              </div>

              {users[picker.bucket].length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {users[picker.bucket].map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => void toggleUserInList(picker.listKey, picker.bucket, u)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FF6B00]/15 text-[#FF6B00] cursor-pointer"
                    >
                      <span>{u.name}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                {searchResults.map((person) => {
                  const selected = (settings[picker.listKey] || []).includes(person.id);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => void toggleUserInList(picker.listKey, picker.bucket, person)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition cursor-pointer ${
                        selected ? 'border-[#FF6B00] bg-[#FF6B00]/10' : cardCls
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AppImage
                          src={person.avatarUrl}
                          name={person.name}
                          alt={person.name}
                          variant="avatar"
                          className="w-9 h-9 rounded-full shrink-0"
                        />
                        <div className="text-left min-w-0">
                          <p className="text-sm font-bold truncate">{person.name}</p>
                          {person.username && <p className={`text-xs truncate ${mutedCls}`}>@{person.username}</p>}
                        </div>
                      </div>
                      {selected ? (
                        <Check className="w-4 h-4 text-[#FF6B00] shrink-0" />
                      ) : (
                        <span className={`text-xs font-semibold ${mutedCls}`}>{tr('Add', 'जोड़ें')}</span>
                      )}
                    </button>
                  );
                })}
                {!searching && searchResults.length === 0 && (
                  <p className={`text-xs text-center py-6 ${mutedCls}`}>{tr('Type a name or username to search.', 'खोजने के लिए नाम या यूज़रनेम लिखें।')}</p>
                )}
              </div>
            </div>
          ) : tab === 'privacy' ? (
            loading ? (
              <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#FF6B00]" /></div>
            ) : (
              <>
                <div className="space-y-2">
                  <p className={`text-xs font-bold uppercase tracking-wider ${mutedCls}`}>
                    {tr('Default Audience', 'डिफ़ॉल्ट दर्शक')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {audienceOptions.map(({ key, label, Icon }) => {
                      const active = settings.defaultAudience === key;
                      const isCf = key === 'close_friends';
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => void patchSettings({ defaultAudience: key })}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                            active
                              ? isCf
                                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500'
                                : 'bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF6B00]'
                              : `${cardCls} ${mutedCls}`
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`rounded-2xl border divide-y overflow-hidden ${cardCls} ${isDarkArena ? 'divide-white/10' : 'divide-slate-200'}`}>
                  {listRows.map(({ listKey, bucket, title, sub, Icon, accent }) => (
                    <button
                      key={listKey}
                      type="button"
                      onClick={() => { setSearchQ(''); setPicker({ listKey, bucket, title }); }}
                      className="w-full flex items-center justify-between gap-3 p-3 text-left hover:bg-black/5 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{title}</p>
                          <p className={`text-xs truncate ${mutedCls}`}>{sub}</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#FF6B00]/15 text-[#FF6B00] shrink-0">
                        {(settings[listKey] || []).length}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className={`p-3 rounded-2xl border space-y-2 ${cardCls}`}>
                    <p className="text-xs font-bold">{tr('Who can reply', 'कौन जवाब दे सकता है')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(['everyone', 'followers', 'off'] as StoryReplyPrivacySetting[]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => void patchSettings({ whoCanReply: val })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                            settings.whoCanReply === val ? 'bg-[#FF6B00] text-white' : isDarkArena ? 'bg-white/10 text-slate-300' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {val === 'everyone' ? tr('Everyone', 'सभी') : val === 'followers' ? tr('Followers', 'फ़ॉलोअर्स') : tr('Off', 'बंद')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={`p-3 rounded-2xl border space-y-2 ${cardCls}`}>
                    <p className="text-xs font-bold">{tr('Who can mention you', 'कौन मेंशन कर सकता है')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(['everyone', 'following', 'nobody'] as StoryMentionPrivacySetting[]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => void patchSettings({ whoCanMention: val })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                            settings.whoCanMention === val ? 'bg-[#FF6B00] text-white' : isDarkArena ? 'bg-white/10 text-slate-300' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {val === 'everyone' ? tr('Everyone', 'सभी') : val === 'following' ? tr('Following', 'फ़ॉलोइंग') : tr('Nobody', 'कोई नहीं')}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl border divide-y overflow-hidden ${cardCls} ${isDarkArena ? 'divide-white/10' : 'divide-slate-200'}`}>
                  {toggleRows.map(({ key, label, desc }) => {
                    const checked = Boolean(settings[key]);
                    return (
                      <div key={key} className="flex items-center justify-between gap-3 p-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold">{label}</p>
                          <p className={`text-xs ${mutedCls}`}>{desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          onClick={() => void patchSettings({ [key]: !checked } as Partial<StorySettings>)}
                          className={`relative w-11 h-6 rounded-full transition shrink-0 cursor-pointer ${
                            checked ? 'bg-[#FF6B00]' : isDarkArena ? 'bg-slate-700' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                              checked ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )
          ) : (
            <div className="space-y-4">
              {selectedForHl.length > 0 && (
                <div className={`p-3 rounded-2xl border flex flex-col sm:flex-row gap-2 items-stretch sm:items-center ${cardCls}`}>
                  <input
                    value={hlTitle}
                    onChange={(e) => setHlTitle(e.target.value)}
                    maxLength={40}
                    placeholder={tr('Highlight name (e.g. Finals)', 'हाइलाइट का नाम (जैसे फ़ाइनल)')}
                    className={`flex-1 px-3 py-2 rounded-xl border text-xs bg-transparent outline-none ${isDarkArena ? 'border-white/15' : 'border-slate-300'}`}
                  />
                  <button
                    type="button"
                    disabled={hlBusy || !hlTitle.trim()}
                    onClick={() => void handleCreateHighlight()}
                    className="px-3.5 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {hlBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    {tr('Pin Highlight', 'हाइलाइट पिन करें')} ({selectedForHl.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedForHl([])}
                    className={`p-2 rounded-xl ${mutedCls} hover:text-rose-500 cursor-pointer`}
                    aria-label={tr('Clear selection', 'चयन हटाएँ')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              {archiveLoading ? (
                <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#FF6B00]" /></div>
              ) : archive.length === 0 ? (
                <div className={`text-center py-10 rounded-2xl border ${cardCls}`}>
                  <Archive className={`w-8 h-8 mx-auto mb-2 ${mutedCls}`} />
                  <p className="text-sm font-bold">{tr('No archived stories yet', 'अभी कोई आर्काइव स्टोरी नहीं')}</p>
                  <p className={`text-xs mt-1 ${mutedCls}`}>{tr('Your past 24h stories will appear here.', 'आपकी पिछली 24 घंटे की स्टोरी यहाँ दिखेंगी।')}</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {archive.map((item) => {
                    const selected = selectedForHl.includes(item.id);
                    const thumb = item.thumbnailUrl || (item.mediaType === 'image' ? item.mediaUrl : '');
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setSelectedForHl((prev) =>
                            prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                          )
                        }
                        className={`relative aspect-[9/14] rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                          selected ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/30' : isDarkArena ? 'border-white/10' : 'border-slate-200'
                        }`}
                      >
                        {thumb ? (
                          <img src={thumb} alt={item.caption || 'Story'} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-orange-600 to-slate-900 p-2 flex items-center justify-center">
                            <p className="text-[11px] font-bold text-white line-clamp-4 text-center">
                              {item.textCard?.text || item.caption || 'Huddle'}
                            </p>
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-left">
                          <p className="text-[10px] font-semibold text-white">
                            {new Date(item.createdAt).toLocaleDateString()} · {item.viewsCount}
                          </p>
                        </div>
                        {item.privacy === 'close_friends' && (
                          <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                            <Star className="w-3 h-3 text-white fill-white" />
                          </span>
                        )}
                        <span className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full border flex items-center justify-center ${
                          selected ? 'bg-[#FF6B00] border-[#FF6B00] text-white' : 'bg-black/40 border-white/70'
                        }`}>
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
