import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Audio } from 'expo-av';
import {
  AlarmClock,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  Inbox,
  Mic,
  Music,
  Pencil,
  Pin,
  Play,
  Plus,
  Scissors,
  Search,
  Send,
  Square,
  StickyNote,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { resolveApiMediaUrl } from '../../api/client';
import {
  type DirectConversationItem,
  type DiscoverUserItem,
  messagesApi,
} from '../../services/messagesApi';
import {
  type DefaultReminderTone,
  type DefaultReminderToneId,
  FALLBACK_DEFAULT_TONES,
  isNoteReminderExpired,
  MAX_CUSTOM_TONE_SECONDS,
  type NoteMiniUser,
  type NoteReminderItem,
  notesApi,
} from '../../services/notesApi';
import { getSocketClient } from '../../socket/client';
import {
  playToneClip,
  stopToneClip,
  syncNoteAlarmNotifications,
} from '../../utils/noteAlarmService';
import { CachedImage } from '../common/CachedImage';
import { TeamAvatar } from '../home/TeamAvatar';
import { CreateTeamChatSheet } from './CreateTeamChatSheet';
import { TeamAlarmRequestsModal } from './TeamAlarmRequestsModal';

function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function resolveUserAvatar(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  return resolveApiMediaUrl(val) || val;
}

const TAB_KEYS: Array<'mine' | 'shared' | 'notifications'> = [
  'mine',
  'shared',
  'notifications',
];

const ACCENT_SWATCHES = [
  '#EA580C',
  '#2563EB',
  '#059669',
  '#7C3AED',
  '#DB2777',
  '#D97706',
  '#475569',
];

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatReminderLabel(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function toWebDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toWebTimeInputValue(d: Date): string {
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

function buildTomorrow7Am(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(7, 0, 0, 0);
  return d;
}

type ToneMode = 'default' | 'upload' | 'record';

interface LocalPickedAudio {
  uri: string;
  name: string;
  mimeType: string;
  durationSec: number;
}

export interface NotesRemindersModalProps {
  visible: boolean;
  onClose: () => void;
  onPendingCountChange?: (count: number) => void;
  initialTab?: 'mine' | 'shared' | 'notifications';
  initialNotifSubTab?: 'received' | 'sending';
}

export function NotesRemindersModal({
  visible,
  onClose,
  onPendingCountChange,
  initialTab,
  initialNotifSubTab,
}: NotesRemindersModalProps) {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr, lang } = useLanguage();
  const { showToast } = useToast();

  const { width: screenWidth } = useWindowDimensions();
  const pagerRef = useRef<ScrollView | null>(null);
  const pageWidth = Math.max(300, screenWidth);

  const [tab, setTab] = useState<'mine' | 'shared' | 'notifications'>(initialTab || 'mine');
  const [notifSubTab, setNotifSubTab] = useState<'received' | 'sending'>(
    initialNotifSubTab || 'received'
  );
  const [mine, setMine] = useState<NoteReminderItem[]>([]);
  const [sharedIncoming, setSharedIncoming] = useState<NoteReminderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [tones, setTones] = useState<DefaultReminderTone[]>(FALLBACK_DEFAULT_TONES);

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteReminderItem | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState('#EA580C');
  const [isPinned, setIsPinned] = useState(false);
  const [hasReminder, setHasReminder] = useState(false);
  const [reminderDate, setReminderDate] = useState<Date>(() => new Date(Date.now() + 60 * 60 * 1000));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  // Tone state
  const [toneMode, setToneMode] = useState<ToneMode>('default');
  const [defaultToneId, setDefaultToneId] = useState<DefaultReminderToneId>('classic_whistle');
  const [existingCustomUrl, setExistingCustomUrl] = useState('');
  const [existingCustomName, setExistingCustomName] = useState('');
  const [existingCustomDur, setExistingCustomDur] = useState(MAX_CUSTOM_TONE_SECONDS);
  const [pickedAudio, setPickedAudio] = useState<LocalPickedAudio | null>(null);
  const [trimStartSec, setTrimStartSec] = useState(0);
  const [trimDurationSec, setTrimDurationSec] = useState(MAX_CUSTOM_TONE_SECONDS);
  const [scrubberWidth, setScrubberWidth] = useState(260);
  const [playingPreviewKey, setPlayingPreviewKey] = useState<string | null>(null);

  // Recording state
  const recordingRef = useRef<Audio.Recording | null>(null);
  const recordTickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState(0);

  // Friend & Team Group picker state
  const [selectedFriend, setSelectedFriend] = useState<NoteMiniUser | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<{
    id: string;
    name: string;
    avatarUrl: string;
    memberCount: number;
  } | null>(null);
  const [myGroups, setMyGroups] = useState<DirectConversationItem[]>([]);
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [viewRequestNoteId, setViewRequestNoteId] = useState<string | null>(null);
  const [friendSearchOpen, setFriendSearchOpen] = useState(false);
  const [friendQuery, setFriendQuery] = useState('');
  const [friendResults, setFriendResults] = useState<DiscoverUserItem[]>([]);
  const [searchingFriends, setSearchingFriends] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<NoteReminderItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Filtered team groups matching the unified search box
  const matchingGroups = useMemo(() => {
    const q = friendQuery.trim().toLowerCase();
    if (!q) return myGroups.slice(0, 4);
    return myGroups
      .filter((g) => String(g.group?.name || '').toLowerCase().includes(q))
      .slice(0, 5);
  }, [myGroups, friendQuery]);

  // Only count active (non-expired) pending incoming requests
  const receivedPendingCount = useMemo(
    () =>
      sharedIncoming.filter(
        (n) => n.shareStatus === 'pending' && !isNoteReminderExpired(n.reminderAt)
      ).length,
    [sharedIncoming]
  );

  // Active approved shared alarms (both received & sent, including team alarms)
  const approvedSharedNotes = useMemo(
    () => [
      ...sharedIncoming.filter((n) => n.shareStatus === 'approved'),
      ...mine.filter(
        (n) =>
          (Boolean(n.sharedWithUserId) || Boolean(n.sharedWithConversationId)) &&
          n.shareStatus === 'approved'
      ),
    ],
    [mine, sharedIncoming]
  );

  // Outgoing alarm requests sent by me (both 1-to-1 and team groups)
  const sentRequests = useMemo(
    () =>
      mine.filter(
        (n) => Boolean(n.sharedWithUserId) || Boolean(n.sharedWithConversationId)
      ),
    [mine]
  );
  const { sentPendingCount, sentAcceptedCount, sentRejectedCount } = useMemo(() => {
    let pending = 0;
    let accepted = 0;
    let rejected = 0;
    for (const n of sentRequests) {
      const expired = isNoteReminderExpired(n.reminderAt);
      if (n.sharedWithConversationId && Array.isArray(n.recipients) && n.recipients.length > 0) {
        for (const r of n.recipients) {
          if (r.status === 'approved') accepted += 1;
          else if (r.status === 'declined') rejected += 1;
          else if (!expired) pending += 1;
        }
      } else {
        if (n.shareStatus === 'approved') accepted += 1;
        else if (n.shareStatus === 'declined') rejected += 1;
        else if (!expired) pending += 1;
      }
    }
    return {
      sentPendingCount: pending,
      sentAcceptedCount: accepted,
      sentRejectedCount: rejected,
    };
  }, [sentRequests]);

  const switchTab = useCallback(
    (next: 'mine' | 'shared' | 'notifications', animated = true) => {
      setTab(next);
      const idx = TAB_KEYS.indexOf(next);
      if (idx >= 0) {
        pagerRef.current?.scrollTo({ x: idx * pageWidth, animated });
      }
    },
    [pageWidth]
  );

  useEffect(() => {
    onPendingCountChange?.(receivedPendingCount);
  }, [receivedPendingCount, onPendingCountChange]);

  useEffect(() => {
    if (!visible) return;
    if (initialTab) {
      setTab(initialTab);
      const idx = TAB_KEYS.indexOf(initialTab);
      setTimeout(() => {
        pagerRef.current?.scrollTo({ x: Math.max(0, idx) * pageWidth, animated: false });
      }, 40);
    }
    if (initialNotifSubTab) setNotifSubTab(initialNotifSubTab);
  }, [visible, initialTab, initialNotifSubTab, pageWidth]);

  const stopPreview = useCallback(async () => {
    setPlayingPreviewKey(null);
    await stopToneClip();
  }, []);

  const stopActiveRecording = useCallback(async (saveClip: boolean) => {
    if (recordTickRef.current) {
      clearInterval(recordTickRef.current);
      recordTickRef.current = null;
    }
    const rec = recordingRef.current;
    recordingRef.current = null;
    setIsRecording(false);
    if (!rec) return;
    try {
      const status = await rec.getStatusAsync();
      await rec.stopAndUnloadAsync();
      if (!saveClip) return;
      const uri = rec.getURI();
      if (!uri) return;
      const durMs = 'durationMillis' in status && status.durationMillis ? status.durationMillis : 5000;
      const durSec = Math.min(MAX_CUSTOM_TONE_SECONDS, Math.max(1, Number((durMs / 1000).toFixed(1))));
      setPickedAudio({
        uri,
        name: `voice-alarm-${Date.now()}.m4a`,
        mimeType: 'audio/mp4',
        durationSec: durSec,
      });
      setTrimStartSec(0);
      setTrimDurationSec(durSec);
      setToneMode('record');
    } catch {
      // ignore
    }
  }, []);

  const loadGroups = useCallback(async () => {
    if (!user?.id) return;
    try {
      const groups = await messagesApi.listConversations('groups');
      setMyGroups(Array.isArray(groups) ? groups.filter((g) => g.conversationType === 'group') : []);
    } catch {
      // Non-fatal
    }
  }, [user?.id]);

  const loadData = useCallback(
    async (silent = false) => {
      if (!user?.id) return;
      if (!silent) setLoading(true);
      try {
        const [listRes, tonesRes] = await Promise.all([
          notesApi.listNotes(),
          notesApi.getDefaultTones(),
        ]);
        setMine(listRes.mine);
        setSharedIncoming(listRes.sharedIncoming);
        setTones(tonesRes);
        await syncNoteAlarmNotifications(
          [...listRes.mine, ...listRes.sharedIncoming],
          user.id
        );
      } catch {
        if (!silent) {
          showToast(tr('Unable to load notes', 'नोट्स लोड नहीं हो सके'), 'err');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user?.id, showToast, tr]
  );

  useEffect(() => {
    if (visible) {
      void loadData(false);
      void loadGroups();
    } else {
      void stopPreview();
      void stopActiveRecording(false);
      setEditorOpen(false);
      setCreateTeamOpen(false);
    }
  }, [visible, loadData, loadGroups, stopPreview, stopActiveRecording]);

  // Real-time live updates whenever any note/alarm/approval changes on any device
  useEffect(() => {
    if (!visible || !user?.id) return;
    const socket = getSocketClient();
    const handleRealtimeUpdate = () => {
      void loadData(true);
    };
    socket.on('note:reminder-updated', handleRealtimeUpdate);
    return () => {
      socket.off('note:reminder-updated', handleRealtimeUpdate);
    };
  }, [visible, user?.id, loadData]);

  useEffect(() => {
    if (!friendSearchOpen || !visible) return;
    const trimmed = friendQuery.trim();
    if (!trimmed) {
      setFriendResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingFriends(true);
      try {
        const res = await messagesApi.searchUsers(trimmed);
        setFriendResults(res.filter((u) => u.id !== user?.id));
      } catch {
        setFriendResults([]);
      } finally {
        setSearchingFriends(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [friendQuery, friendSearchOpen, visible, user?.id]);

  const openCreateEditor = useCallback(() => {
    void stopPreview();
    setEditingNote(null);
    setTitle('');
    setContent('');
    setColor('#EA580C');
    setIsPinned(false);
    setHasReminder(false);
    setReminderDate(new Date(Date.now() + 60 * 60 * 1000));
    setToneMode('default');
    setDefaultToneId('classic_whistle');
    setExistingCustomUrl('');
    setExistingCustomName('');
    setExistingCustomDur(MAX_CUSTOM_TONE_SECONDS);
    setPickedAudio(null);
    setTrimStartSec(0);
    setTrimDurationSec(MAX_CUSTOM_TONE_SECONDS);
    setSelectedFriend(null);
    setSelectedGroup(null);
    setFriendSearchOpen(false);
    setFriendQuery('');
    void loadGroups();
    setEditorOpen(true);
  }, [stopPreview, loadGroups]);

  const openEditEditor = useCallback(
    (note: NoteReminderItem) => {
      void stopPreview();
      setEditingNote(note);
      setTitle(note.title);
      setContent(note.content);
      setColor(note.color || '#EA580C');
      setIsPinned(note.isPinned);
      setHasReminder(Boolean(note.reminderAt));
      setReminderDate(
        note.reminderAt ? new Date(note.reminderAt) : new Date(Date.now() + 60 * 60 * 1000)
      );
      if (note.toneType === 'custom' && note.customToneUrl) {
        setToneMode('upload');
        setExistingCustomUrl(note.customToneUrl);
        setExistingCustomName(note.customToneName || 'Custom tone');
        setExistingCustomDur(note.customToneDurationSec || MAX_CUSTOM_TONE_SECONDS);
      } else {
        setToneMode('default');
        setExistingCustomUrl('');
        setExistingCustomName('');
        setExistingCustomDur(MAX_CUSTOM_TONE_SECONDS);
      }
      setDefaultToneId(note.defaultToneId || 'classic_whistle');
      setPickedAudio(null);
      setTrimStartSec(0);
      setTrimDurationSec(MAX_CUSTOM_TONE_SECONDS);
      if (note.sharedWithConversationId) {
        setSelectedFriend(null);
        setSelectedGroup({
          id: note.sharedWithConversationId,
          name: note.sharedGroupName || tr('Team Group', 'टीम ग्रुप'),
          avatarUrl: note.sharedGroupAvatarUrl || '',
          memberCount: (note.recipients?.length || 0) + 1,
        });
      } else {
        setSelectedGroup(null);
        setSelectedFriend(note.sharedWithUser || null);
      }
      setFriendSearchOpen(false);
      setFriendQuery('');
      void loadGroups();
      setEditorOpen(true);
    },
    [stopPreview, loadGroups, tr]
  );

  const probeDurationSec = useCallback(async (uri: string): Promise<number> => {
    try {
      const { sound, status } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: false }
      );
      let dur = 10;
      if (status.isLoaded && typeof status.durationMillis === 'number' && status.durationMillis > 0) {
        dur = Number((status.durationMillis / 1000).toFixed(2));
      }
      await sound.unloadAsync().catch(() => {});
      return Math.max(1, dur);
    } catch {
      return 30;
    }
  }, []);

  const handlePickSongFile = useCallback(async () => {
    await stopPreview();
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*,.mp3,.m4a,.wav,.aac,.ogg';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        const blobUrl = URL.createObjectURL(file);
        const dur = await probeDurationSec(blobUrl);
        setPickedAudio({
          uri: blobUrl,
          name: file.name || 'song.mp3',
          mimeType: file.type || 'audio/mpeg',
          durationSec: dur,
        });
        setTrimStartSec(0);
        setTrimDurationSec(Math.min(MAX_CUSTOM_TONE_SECONDS, dur));
        setToneMode('upload');
      };
      input.click();
      return;
    }

    try {
      const mod = await import('expo-document-picker');
      const result = await mod.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const dur = await probeDurationSec(asset.uri);
      setPickedAudio({
        uri: asset.uri,
        name: asset.name || 'song.mp3',
        mimeType: asset.mimeType || 'audio/mpeg',
        durationSec: dur,
      });
      setTrimStartSec(0);
      setTrimDurationSec(Math.min(MAX_CUSTOM_TONE_SECONDS, dur));
      setToneMode('upload');
    } catch {
      showToast(
        tr(
          'Run npm install in mobile folder to enable native song picker, or use Record (10s).',
          'गाना चुनने के लिए mobile फोल्डर में npm install चलाएं, या 10s रिकॉर्ड करें।'
        ),
        'err',
        4000
      );
    }
  }, [probeDurationSec, stopPreview, showToast, tr]);

  const handleToggleRecording = useCallback(async () => {
    if (isRecording) {
      await stopActiveRecording(true);
      return;
    }
    await stopPreview();
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        showToast(tr('Microphone permission required', 'माइक परमिशन ज़रूरी है'), 'err');
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await rec.startAsync();
      recordingRef.current = rec;
      setIsRecording(true);
      setRecordElapsed(0);
      const startedAt = Date.now();
      recordTickRef.current = setInterval(() => {
        const secs = (Date.now() - startedAt) / 1000;
        setRecordElapsed(Math.min(MAX_CUSTOM_TONE_SECONDS, secs));
        if (secs >= MAX_CUSTOM_TONE_SECONDS) {
          void stopActiveRecording(true);
        }
      }, 150);
    } catch {
      showToast(tr('Unable to start recording', 'रिकॉर्डिंग शुरू नहीं हो सकी'), 'err');
    }
  }, [isRecording, stopActiveRecording, stopPreview, showToast, tr]);

  // Scrubber PanResponder for cutting any 10s window from a full song
  const totalAudioDur = pickedAudio?.durationSec || 0;
  const maxStartSec = Math.max(0, totalAudioDur - Math.min(trimDurationSec, totalAudioDur));
  const scrubberRef = useRef({ maxStartSec: 0, width: 260, totalAudioDur: 0 });
  scrubberRef.current = { maxStartSec, width: Math.max(120, scrubberWidth), totalAudioDur };
  const dragStartSecRef = useRef(0);

  const scrubberPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { width, maxStartSec: mStart } = scrubberRef.current;
          if (mStart <= 0) return;
          const relX = Math.max(0, Math.min(width, evt.nativeEvent.locationX));
          const ratio = relX / width;
          const next = Number((ratio * mStart).toFixed(1));
          dragStartSecRef.current = next;
          setTrimStartSec(next);
        },
        onPanResponderMove: (_evt, gs) => {
          const { width, maxStartSec: mStart } = scrubberRef.current;
          if (mStart <= 0) return;
          const deltaSec = (gs.dx / width) * Math.max(mStart, 1);
          const next = Math.max(0, Math.min(mStart, dragStartSecRef.current + deltaSec));
          setTrimStartSec(Number(next.toFixed(1)));
        },
      }),
    []
  );

  const handlePlayDefaultTone = useCallback(
    async (id: DefaultReminderToneId) => {
      if (playingPreviewKey === `def:${id}`) {
        await stopPreview();
        return;
      }
      setPlayingPreviewKey(`def:${id}`);
      await playToneClip({
        toneType: 'default',
        defaultToneId: id,
        durationSec: 4,
        onFinished: () => setPlayingPreviewKey(null),
      });
    },
    [playingPreviewKey, stopPreview]
  );

  const handlePlayPickedWindow = useCallback(async () => {
    if (playingPreviewKey === 'picked') {
      await stopPreview();
      return;
    }
    if (!pickedAudio) return;
    setPlayingPreviewKey('picked');
    await playToneClip({
      toneType: 'custom',
      customToneUrl: pickedAudio.uri,
      startSec: trimStartSec,
      durationSec: Math.min(MAX_CUSTOM_TONE_SECONDS, trimDurationSec),
      onFinished: () => setPlayingPreviewKey(null),
    });
  }, [pickedAudio, playingPreviewKey, stopPreview, trimStartSec, trimDurationSec]);

  const handlePlayExistingCustom = useCallback(
    async (key: string, url: string, dur: number) => {
      if (playingPreviewKey === key) {
        await stopPreview();
        return;
      }
      setPlayingPreviewKey(key);
      await playToneClip({
        toneType: 'custom',
        customToneUrl: url,
        startSec: 0,
        durationSec: Math.min(MAX_CUSTOM_TONE_SECONDS, dur || 10),
        onFinished: () => setPlayingPreviewKey(null),
      });
    },
    [playingPreviewKey, stopPreview]
  );

  const handleSaveNote = useCallback(async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      showToast(tr('Please enter a note title', 'कृपया नोट का शीर्षक लिखें'), 'err');
      return;
    }
    if ((selectedFriend || selectedGroup) && !hasReminder) {
      showToast(
        tr(
          'Pick a reminder date & time to send an alarm request',
          'अलार्म रिक्वेस्ट भेजने के लिए तारीख और समय चुनें'
        ),
        'err'
      );
      return;
    }

    setSaving(true);
    await stopPreview();
    try {
      let finalToneType: 'default' | 'custom' = 'default';
      let finalCustomUrl = '';
      let finalCustomName = '';
      let finalCustomStart = 0;
      let finalCustomDur = MAX_CUSTOM_TONE_SECONDS;

      if (toneMode === 'upload' || toneMode === 'record') {
        if (pickedAudio) {
          const uploaded = await notesApi.trimAndUploadTone({
            uri: pickedAudio.uri,
            name: pickedAudio.name,
            mimeType: pickedAudio.mimeType,
            startSec: trimStartSec,
            durationSec: Math.min(MAX_CUSTOM_TONE_SECONDS, trimDurationSec),
          });
          finalToneType = 'custom';
          finalCustomUrl = uploaded.url;
          finalCustomName = uploaded.name || pickedAudio.name;
          finalCustomStart = uploaded.startSec;
          finalCustomDur = uploaded.durationSeconds;
        } else if (existingCustomUrl) {
          finalToneType = 'custom';
          finalCustomUrl = existingCustomUrl;
          finalCustomName = existingCustomName;
          finalCustomDur = existingCustomDur;
        }
      }

      const payload = {
        title: cleanTitle,
        content: content.trim(),
        color,
        isPinned,
        reminderAt: hasReminder ? reminderDate.toISOString() : null,
        toneType: finalToneType,
        defaultToneId,
        customToneUrl: finalCustomUrl,
        customToneName: finalCustomName,
        customToneStartSec: finalCustomStart,
        customToneDurationSec: finalCustomDur,
        sharedWithUserId: selectedGroup ? null : selectedFriend ? selectedFriend.id : null,
        sharedWithConversationId: selectedGroup ? selectedGroup.id : null,
      };

      if (editingNote) {
        await notesApi.updateNote(editingNote.id, payload);
        showToast(tr('Note updated', 'नोट अपडेट हो गया'), 'ok');
      } else {
        await notesApi.createNote(payload);
        showToast(
          selectedGroup
            ? tr(
                `Team alarm sent to ${selectedGroup.name}!`,
                `${selectedGroup.name} टीम ग्रुप में अलार्म भेज दिया गया!`
              )
            : selectedFriend
              ? tr(
                  `Saved! Sent approval request to ${selectedFriend.name}`,
                  `सेव हो गया! ${selectedFriend.name} को मंज़ूरी रिक्वेस्ट भेज दी गई`
                )
              : tr('Note saved', 'नोट सेव हो गया'),
          'ok'
        );
      }

      setEditorOpen(false);
      await loadData(true);
    } catch (err: any) {
      showToast(
        err?.response?.data?.message ||
          err?.message ||
          tr('Failed to save note', 'नोट सेव नहीं हो सका'),
        'err'
      );
    } finally {
      setSaving(false);
    }
  }, [
    title,
    content,
    color,
    isPinned,
    hasReminder,
    reminderDate,
    toneMode,
    defaultToneId,
    pickedAudio,
    trimStartSec,
    trimDurationSec,
    existingCustomUrl,
    existingCustomName,
    existingCustomDur,
    selectedFriend,
    selectedGroup,
    editingNote,
    stopPreview,
    loadData,
    showToast,
    tr,
  ]);

  const handleToggleDone = useCallback(
    async (note: NoteReminderItem) => {
      try {
        await notesApi.updateNote(note.id, { isDone: !note.isDone });
        await loadData(true);
      } catch {
        showToast(tr('Could not update note', 'अपडेट नहीं हो सका'), 'err');
      }
    },
    [loadData, showToast, tr]
  );

  const handleTogglePin = useCallback(
    async (note: NoteReminderItem) => {
      try {
        await notesApi.updateNote(note.id, { isPinned: !note.isPinned });
        await loadData(true);
      } catch {
        showToast(tr('Could not update pin', 'पिन अपडेट नहीं हो सका'), 'err');
      }
    },
    [loadData, showToast, tr]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await notesApi.deleteNote(deleteTarget.id);
      setDeleteTarget(null);
      showToast(tr('Note deleted', 'नोट डिलीट हो गया'), 'ok');
      await loadData(true);
    } catch {
      showToast(tr('Delete failed', 'डिलीट नहीं हो सका'), 'err');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, loadData, showToast, tr]);

  const handleRespondInvite = useCallback(
    async (note: NoteReminderItem, action: 'approve' | 'decline') => {
      try {
        await notesApi.respondToInvite(note.id, action);
        showToast(
          action === 'approve'
            ? tr('Reminder set! It will ring on your phone too.', 'रिमाइंडर सेट हो गया! अब यह आपके फ़ोन पर भी बजेगा।')
            : tr('Alarm request rejected.', 'अलार्म रिक्वेस्ट रिजेक्ट कर दी गई।'),
          'ok'
        );
        await loadData(true);
      } catch (err: any) {
        const msg = err?.response?.data?.message;
        if (err?.response?.status === 409) {
          await loadData(true);
        }
        showToast(
          msg || tr('Failed to respond', 'जवाब भेजा नहीं जा सका'),
          'err'
        );
      }
    },
    [loadData, showToast, tr]
  );

  const onDateChange = (_evt: DateTimePickerEvent, selected?: Date) => {
    setShowDatePicker(false);
    if (!selected) return;
    const next = new Date(reminderDate);
    next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
    setReminderDate(next);
  };

  const onTimeChange = (_evt: DateTimePickerEvent, selected?: Date) => {
    setShowTimePicker(false);
    if (!selected) return;
    const next = new Date(reminderDate);
    next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
    setReminderDate(next);
  };

  const windowWidthPct =
    totalAudioDur > 0 ? Math.min(100, (Math.min(trimDurationSec, totalAudioDur) / totalAudioDur) * 100) : 100;
  const windowLeftPct =
    totalAudioDur > 0 ? Math.min(100 - windowWidthPct, (trimStartSec / totalAudioDur) * 100) : 0;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.headerLeft}>
            <View style={[styles.headerIcon, { backgroundColor: `${colors.brand}1C` }]}>
              <StickyNote size={20} color={colors.brand} />
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {tr('Notes & Alarms', 'नोट्स और अलार्म')}
              </Text>
              <Text style={[styles.headerSub, { color: colors.muted }]}>
                {tr('Reminders, custom 10s tone & shared alarms', 'रिमाइंडर, 10s कस्टम टोन और फ्रेंड अलार्म')}
              </Text>
            </View>
          </View>
          <Pressable onPress={onClose} style={[styles.iconBtn, { backgroundColor: colors.surface }]}>
            <X size={20} color={colors.text} />
          </Pressable>
        </View>

        {!editorOpen ? (
          <>
            {/* 3 Primary Tabs (tap OR swipe between pages) */}
            <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
              <Pressable
                onPress={() => switchTab('mine')}
                style={[
                  styles.tabBtn,
                  tab === 'mine' && { borderBottomColor: colors.brand, borderBottomWidth: 2.5 },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: tab === 'mine' ? colors.brand : colors.muted },
                  ]}
                  numberOfLines={1}
                >
                  {tr('My Notes', 'मेरे नोट्स')} ({mine.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchTab('shared')}
                style={[
                  styles.tabBtn,
                  tab === 'shared' && { borderBottomColor: colors.brand, borderBottomWidth: 2.5 },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: tab === 'shared' ? colors.brand : colors.muted },
                  ]}
                  numberOfLines={1}
                >
                  {tr('Shared Notes', 'शेयर्ड')} ({approvedSharedNotes.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchTab('notifications')}
                style={[
                  styles.tabBtn,
                  tab === 'notifications' && { borderBottomColor: colors.brand, borderBottomWidth: 2.5 },
                ]}
              >
                <View style={styles.tabInner}>
                  <Text
                    style={[
                      styles.tabText,
                      { color: tab === 'notifications' ? colors.brand : colors.muted },
                    ]}
                    numberOfLines={1}
                  >
                    {tr('Alerts', 'नोटिफ़िकेशन')}
                  </Text>
                  {receivedPendingCount > 0 ? (
                    <View style={[styles.badge, { backgroundColor: '#EF4444' }]}>
                      <Text style={styles.badgeText}>{receivedPendingCount}</Text>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            </View>

            {/* Horizontal Swipe Pager for My Notes | Shared Notes | Alerts */}
            <ScrollView
              ref={pagerRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
                const next = TAB_KEYS[Math.max(0, Math.min(TAB_KEYS.length - 1, idx))];
                if (next && next !== tab) setTab(next);
              }}
              contentOffset={{
                x: Math.max(0, TAB_KEYS.indexOf(tab)) * pageWidth,
                y: 0,
              }}
              style={{ flex: 1 }}
            >
              {/* PAGE 1: MY NOTES */}
              <ScrollView
                style={{ width: pageWidth }}
                contentContainerStyle={styles.listContent}
              >
                {loading ? (
                  <View style={styles.emptyWrap}>
                    <ActivityIndicator color={colors.brand} size="large" />
                  </View>
                ) : mine.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    <StickyNote size={42} color={colors.muted} />
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>
                      {tr('No notes yet', 'अभी कोई नोट नहीं है')}
                    </Text>
                    <Text style={[styles.emptySub, { color: colors.muted }]}>
                      {tr(
                        'Save reminders, upload your own 10s song clip, or set a friend/team alarm.',
                        'रिमाइंडर सेव करें, 10s का गाना लगाएं, या दोस्त/टीम के साथ अलार्म सेट करें।'
                      )}
                    </Text>
                  </View>
                ) : (
                  mine.map((item) => {
                    const isTeam = Boolean(item.sharedWithConversationId);
                    const recipients = item.recipients || [];
                    const approvedCnt = recipients.filter((r) => r.status === 'approved').length;
                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.noteCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderLeftColor: item.color || colors.brand,
                            opacity: item.isDone ? 0.68 : 1,
                          },
                        ]}
                      >
                        <View style={styles.noteTop}>
                          <Pressable
                            onPress={() => void handleToggleDone(item)}
                            style={styles.doneBtn}
                          >
                            {item.isDone ? (
                              <CheckCircle2 size={20} color="#059669" />
                            ) : (
                              <Circle size={20} color={colors.muted} />
                            )}
                          </Pressable>
                          <View style={styles.noteTitleWrap}>
                            <Text
                              style={[
                                styles.noteTitle,
                                {
                                  color: colors.text,
                                  textDecorationLine: item.isDone ? 'line-through' : 'none',
                                },
                              ]}
                            >
                              {item.title}
                            </Text>
                            {item.content ? (
                              <Text style={[styles.noteBody, { color: colors.muted }]} numberOfLines={3}>
                                {item.content}
                              </Text>
                            ) : null}
                          </View>
                          <Pressable onPress={() => void handleTogglePin(item)} style={styles.miniAction}>
                            <Pin
                              size={16}
                              color={item.isPinned ? colors.brand : colors.muted}
                              fill={item.isPinned ? colors.brand : 'transparent'}
                            />
                          </Pressable>
                        </View>

                        <View style={styles.pillsRow}>
                          {item.reminderAt ? (
                            <View style={[styles.pill, { backgroundColor: isDark ? '#1E2430' : '#F1F5F9' }]}>
                              <AlarmClock size={12} color={item.color || colors.brand} />
                              <Text style={[styles.pillText, { color: colors.text }]}>
                                {formatReminderLabel(item.reminderAt)}
                              </Text>
                            </View>
                          ) : null}
                          <View style={[styles.pill, { backgroundColor: isDark ? '#1E2430' : '#F1F5F9' }]}>
                            <Music size={12} color={colors.muted} />
                            <Text style={[styles.pillText, { color: colors.muted }]} numberOfLines={1}>
                              {item.toneType === 'custom'
                                ? item.customToneName || tr('Custom 10s', 'कस्टम 10s')
                                : tones.find((t) => t.id === item.defaultToneId)?.name || 'Classic Whistle'}
                            </Text>
                          </View>
                          {isTeam ? (
                            <Pressable
                              onPress={() => setViewRequestNoteId(item.id)}
                              style={[styles.pill, { backgroundColor: `${colors.brand}1C` }]}
                            >
                              <Users size={12} color={colors.brand} />
                              <Text style={[styles.pillText, { color: colors.brand }]}>
                                {item.sharedGroupName || tr('Team', 'टीम')} • {approvedCnt}/{recipients.length}{' '}
                                {tr('Approved', 'मंज़ूर')}
                              </Text>
                            </Pressable>
                          ) : item.sharedWithUser ? (
                            <View
                              style={[
                                styles.pill,
                                {
                                  backgroundColor:
                                    item.shareStatus === 'approved'
                                      ? '#05966920'
                                      : item.shareStatus === 'declined'
                                        ? '#EF444420'
                                        : '#D9770620',
                                },
                              ]}
                            >
                              <Users
                                size={12}
                                color={
                                  item.shareStatus === 'approved'
                                    ? '#059669'
                                    : item.shareStatus === 'declined'
                                      ? '#EF4444'
                                      : '#D97706'
                                }
                              />
                              <Text
                                style={[
                                  styles.pillText,
                                  {
                                    color:
                                      item.shareStatus === 'approved'
                                        ? '#059669'
                                        : item.shareStatus === 'declined'
                                          ? '#EF4444'
                                          : '#D97706',
                                  },
                                ]}
                              >
                                {item.sharedWithUser.name} •{' '}
                                {item.shareStatus === 'approved'
                                  ? tr('Approved', 'मंज़ूर')
                                  : item.shareStatus === 'declined'
                                    ? tr('Declined', 'मना')
                                    : tr('Pending', 'लंबित')}
                              </Text>
                            </View>
                          ) : null}
                        </View>

                        <View style={styles.cardFooter}>
                          <Pressable
                            onPress={() =>
                              item.toneType === 'custom' && item.customToneUrl
                                ? void handlePlayExistingCustom(
                                    `note:${item.id}`,
                                    item.customToneUrl,
                                    item.customToneDurationSec
                                  )
                                : void handlePlayDefaultTone(item.defaultToneId)
                            }
                            style={styles.cardActionBtn}
                          >
                            {playingPreviewKey === `note:${item.id}` ||
                            playingPreviewKey === `def:${item.defaultToneId}` ? (
                              <Square size={13} color={colors.brand} />
                            ) : (
                              <Play size={13} color={colors.brand} />
                            )}
                            <Text style={[styles.cardActionText, { color: colors.brand }]}>
                              {tr('Tone', 'टोन')}
                            </Text>
                          </Pressable>

                          <Pressable onPress={() => openEditEditor(item)} style={styles.cardActionBtn}>
                            <Pencil size={13} color={colors.text} />
                            <Text style={[styles.cardActionText, { color: colors.text }]}>
                              {tr('Edit', 'एडिट')}
                            </Text>
                          </Pressable>

                          <Pressable onPress={() => setDeleteTarget(item)} style={styles.cardActionBtn}>
                            <Trash2 size={13} color="#EF4444" />
                            <Text style={[styles.cardActionText, { color: '#EF4444' }]}>
                              {tr('Delete', 'डिलीट')}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              {/* PAGE 2: SHARED NOTES */}
              <ScrollView
                style={{ width: pageWidth }}
                contentContainerStyle={styles.listContent}
              >
                {loading ? (
                  <View style={styles.emptyWrap}>
                    <ActivityIndicator color={colors.brand} size="large" />
                  </View>
                ) : approvedSharedNotes.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    <Users size={42} color={colors.muted} />
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>
                      {tr('No shared notes yet', 'कोई शेयर्ड नोट नहीं है')}
                    </Text>
                    <Text style={[styles.emptySub, { color: colors.muted }]}>
                      {tr(
                        'Accepted friend & team alarms will appear here.',
                        'दोनों की मंज़ूरी वाले दोस्त और टीम अलार्म यहाँ दिखाई देंगे।'
                      )}
                    </Text>
                  </View>
                ) : (
                  approvedSharedNotes.map((item) => {
                    const isOwner = item.ownerId === user?.id;
                    const isTeam = Boolean(item.sharedWithConversationId);
                    const partner = isOwner ? item.sharedWithUser : item.owner;
                    const expired = isNoteReminderExpired(item.reminderAt);
                    const displayLabel = isTeam
                      ? item.sharedGroupName || tr('Team Group', 'टीम ग्रुप')
                      : partner?.name || tr('Friend', 'दोस्त');
                    return (
                      <View
                        key={`shared:${item.id}`}
                        style={[
                          styles.noteCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderLeftColor: item.color || colors.brand,
                          },
                        ]}
                      >
                        <View style={styles.sharedHeaderRow}>
                          {isTeam ? (
                            <TeamAvatar
                              name={displayLabel}
                              imageUrl={item.sharedGroupAvatarUrl}
                              size={36}
                            />
                          ) : (
                            <CachedImage
                              uri={resolveUserAvatar(partner?.avatarUrl)}
                              style={styles.smallAvatar}
                              fallback={
                                <View
                                  style={[
                                    styles.smallAvatarFallback,
                                    { backgroundColor: `${colors.brand}22` },
                                  ]}
                                >
                                  <Text style={[styles.avatarInitials, { color: colors.brand }]}>
                                    {getInitials(displayLabel)}
                                  </Text>
                                </View>
                              }
                            />
                          )}
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.ownerText, { color: colors.muted }]}>
                              {isTeam
                                ? tr(`Team Alarm • ${displayLabel}`, `टीम अलार्म • ${displayLabel}`)
                                : isOwner
                                  ? tr(`Shared with ${displayLabel}`, `${displayLabel} के साथ`)
                                  : tr(`From ${displayLabel}`, `${displayLabel} द्वारा`)}
                            </Text>
                            <Text style={[styles.noteTitle, { color: colors.text }]}>{item.title}</Text>
                          </View>
                          <View
                            style={[
                              styles.statusTag,
                              { backgroundColor: expired ? colors.bg : '#05966920' },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusTagText,
                                { color: expired ? colors.muted : '#059669' },
                              ]}
                            >
                              {expired ? tr('Completed', 'पूरा हुआ') : tr('Active', 'एक्टिव')}
                            </Text>
                          </View>
                        </View>
                        {item.content ? (
                          <Text style={[styles.noteBody, { color: colors.muted, marginTop: 4 }]}>
                            {item.content}
                          </Text>
                        ) : null}
                        <View style={styles.pillsRow}>
                          {item.reminderAt ? (
                            <View style={[styles.pill, { backgroundColor: isDark ? '#1E2430' : '#F1F5F9' }]}>
                              <AlarmClock size={12} color={colors.brand} />
                              <Text style={[styles.pillText, { color: colors.text }]}>
                                {formatReminderLabel(item.reminderAt)}
                              </Text>
                            </View>
                          ) : null}
                          <Pressable
                            onPress={() =>
                              item.toneType === 'custom' && item.customToneUrl
                                ? void handlePlayExistingCustom(
                                    `shared:${item.id}`,
                                    item.customToneUrl,
                                    item.customToneDurationSec
                                  )
                                : void handlePlayDefaultTone(item.defaultToneId)
                            }
                            style={[styles.pill, { backgroundColor: `${colors.brand}18` }]}
                          >
                            {playingPreviewKey === `shared:${item.id}` ? (
                              <Square size={12} color={colors.brand} />
                            ) : (
                              <Play size={12} color={colors.brand} />
                            )}
                            <Text style={[styles.pillText, { color: colors.brand }]}>
                              {tr('Preview tone', 'टोन सुनें')}
                            </Text>
                          </Pressable>
                          {isTeam ? (
                            <Pressable
                              onPress={() => setViewRequestNoteId(item.id)}
                              style={[styles.pill, { backgroundColor: isDark ? '#1E2430' : '#F1F5F9' }]}
                            >
                              <Users size={12} color={colors.text} />
                              <Text style={[styles.pillText, { color: colors.text }]}>
                                {tr('View Status', 'स्टेटस देखें')}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              {/* PAGE 3: ALERTS (Received & Sending) */}
              <View style={{ width: pageWidth, flex: 1 }}>
                <View
                  style={[
                    styles.subTabBar,
                    { backgroundColor: colors.headerBg, borderBottomColor: colors.border },
                  ]}
                >
                  <Pressable
                    onPress={() => setNotifSubTab('received')}
                    style={[
                      styles.subTabBtn,
                      {
                        borderColor: notifSubTab === 'received' ? colors.brand : colors.border,
                        backgroundColor:
                          notifSubTab === 'received' ? `${colors.brand}1A` : colors.surface,
                      },
                    ]}
                  >
                    <Inbox
                      size={14}
                      color={notifSubTab === 'received' ? colors.brand : colors.muted}
                    />
                    <Text
                      style={[
                        styles.subTabText,
                        { color: notifSubTab === 'received' ? colors.brand : colors.text },
                      ]}
                    >
                      {tr('Received', 'मिली हुई')}
                    </Text>
                    {receivedPendingCount > 0 ? (
                      <View style={[styles.badge, { backgroundColor: '#EF4444' }]}>
                        <Text style={styles.badgeText}>{receivedPendingCount}</Text>
                      </View>
                    ) : null}
                  </Pressable>

                  <Pressable
                    onPress={() => setNotifSubTab('sending')}
                    style={[
                      styles.subTabBtn,
                      {
                        borderColor: notifSubTab === 'sending' ? colors.brand : colors.border,
                        backgroundColor:
                          notifSubTab === 'sending' ? `${colors.brand}1A` : colors.surface,
                      },
                    ]}
                  >
                    <Send
                      size={14}
                      color={notifSubTab === 'sending' ? colors.brand : colors.muted}
                    />
                    <Text
                      style={[
                        styles.subTabText,
                        { color: notifSubTab === 'sending' ? colors.brand : colors.text },
                      ]}
                    >
                      {tr('Sending', 'भेजी गई')}
                    </Text>
                    <View style={[styles.countChip, { backgroundColor: isDark ? '#1E2430' : '#E2E8F0' }]}>
                      <Text style={[styles.countChipText, { color: colors.text }]}>
                        {sentPendingCount}P • {sentAcceptedCount}A
                      </Text>
                    </View>
                  </Pressable>
                </View>

                <ScrollView contentContainerStyle={styles.listContent}>
                  {loading ? (
                    <View style={styles.emptyWrap}>
                      <ActivityIndicator color={colors.brand} size="large" />
                    </View>
                  ) : notifSubTab === 'received' ? (
                    sharedIncoming.length === 0 ? (
                      <View style={styles.emptyWrap}>
                        <Inbox size={42} color={colors.muted} />
                        <Text style={[styles.emptyTitle, { color: colors.text }]}>
                          {tr('No received requests', 'कोई मिली हुई रिक्वेस्ट नहीं')}
                        </Text>
                        <Text style={[styles.emptySub, { color: colors.muted }]}>
                          {tr(
                            'Alarm requests sent by friends or teams appear here so you can Set Reminder or Reject.',
                            'दोस्तों या टीम द्वारा भेजी गई अलार्म रिक्वेस्ट यहाँ आएंगी।'
                          )}
                        </Text>
                      </View>
                    ) : (
                      sharedIncoming.map((item) => {
                        const expired = isNoteReminderExpired(item.reminderAt);
                        const isPendingActive = item.shareStatus === 'pending' && !expired;
                        const isTeam = Boolean(item.sharedWithConversationId);
                        const statusLabel =
                          item.shareStatus === 'approved'
                            ? tr('Reminder Set', 'रिमाइंडर सेट')
                            : item.shareStatus === 'declined'
                              ? tr('Rejected', 'रिजेक्ट')
                              : expired
                                ? tr('Expired', 'समाप्त')
                                : tr('Pending', 'लंबित');
                        const statusColor =
                          item.shareStatus === 'approved'
                            ? '#059669'
                            : item.shareStatus === 'declined'
                              ? '#EF4444'
                              : expired
                                ? colors.muted
                                : '#D97706';
                        return (
                          <View
                            key={`recv:${item.id}`}
                            style={[
                              styles.noteCard,
                              {
                                backgroundColor: colors.surface,
                                borderColor: isPendingActive ? colors.brand : colors.border,
                                borderLeftColor: item.color || colors.brand,
                              },
                            ]}
                          >
                            <View style={styles.sharedHeaderRow}>
                              <CachedImage
                                uri={resolveUserAvatar(item.owner?.avatarUrl)}
                                style={styles.smallAvatar}
                                fallback={
                                  <View
                                    style={[
                                      styles.smallAvatarFallback,
                                      { backgroundColor: `${colors.brand}22` },
                                    ]}
                                  >
                                    <Text style={[styles.avatarInitials, { color: colors.brand }]}>
                                      {getInitials(item.owner?.name || 'F')}
                                    </Text>
                                  </View>
                                }
                              />
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.ownerText, { color: colors.muted }]}>
                                  {isTeam
                                    ? tr(
                                        `${item.sharedGroupName || 'Team'} • from ${item.owner?.name || 'Member'}`,
                                        `${item.sharedGroupName || 'टीम'} • ${item.owner?.name || 'सदस्य'} द्वारा`
                                      )
                                    : `${tr('From', 'द्वारा')} ${item.owner?.name || 'Friend'}`}
                                </Text>
                                <Text style={[styles.noteTitle, { color: colors.text }]}>
                                  {item.title}
                                </Text>
                              </View>
                              <View
                                style={[styles.statusTag, { backgroundColor: `${statusColor}20` }]}
                              >
                                <Text style={[styles.statusTagText, { color: statusColor }]}>
                                  {statusLabel}
                                </Text>
                              </View>
                            </View>
                            {item.content ? (
                              <Text style={[styles.noteBody, { color: colors.muted, marginTop: 4 }]}>
                                {item.content}
                              </Text>
                            ) : null}
                            <View style={styles.pillsRow}>
                              {item.reminderAt ? (
                                <View
                                  style={[
                                    styles.pill,
                                    { backgroundColor: isDark ? '#1E2430' : '#F1F5F9' },
                                  ]}
                                >
                                  <AlarmClock size={12} color={expired ? colors.muted : colors.brand} />
                                  <Text
                                    style={[
                                      styles.pillText,
                                      { color: expired ? colors.muted : colors.text },
                                    ]}
                                  >
                                    {formatReminderLabel(item.reminderAt)}
                                  </Text>
                                </View>
                              ) : null}
                              <Pressable
                                onPress={() =>
                                  item.toneType === 'custom' && item.customToneUrl
                                    ? void handlePlayExistingCustom(
                                        `recv:${item.id}`,
                                        item.customToneUrl,
                                        item.customToneDurationSec
                                      )
                                    : void handlePlayDefaultTone(item.defaultToneId)
                                }
                                style={[styles.pill, { backgroundColor: `${colors.brand}18` }]}
                              >
                                {playingPreviewKey === `recv:${item.id}` ? (
                                  <Square size={12} color={colors.brand} />
                                ) : (
                                  <Play size={12} color={colors.brand} />
                                )}
                                <Text style={[styles.pillText, { color: colors.brand }]}>
                                  {tr('Preview tone', 'टोन सुनें')}
                                </Text>
                              </Pressable>
                              {isTeam ? (
                                <Pressable
                                  onPress={() => setViewRequestNoteId(item.id)}
                                  style={[styles.pill, { backgroundColor: isDark ? '#1E2430' : '#F1F5F9' }]}
                                >
                                  <Users size={12} color={colors.text} />
                                  <Text style={[styles.pillText, { color: colors.text }]}>
                                    {tr('View Request', 'रिक्वेस्ट देखें')}
                                  </Text>
                                </Pressable>
                              ) : null}
                            </View>
                            {isPendingActive ? (
                              <View style={styles.inviteBtns}>
                                <Pressable
                                  onPress={() => void handleRespondInvite(item, 'decline')}
                                  style={[
                                    styles.inviteDeclineBtn,
                                    { borderColor: colors.border, backgroundColor: colors.bg },
                                  ]}
                                >
                                  <XCircle size={15} color="#EF4444" />
                                  <Text style={[styles.inviteBtnText, { color: '#EF4444' }]}>
                                    {tr('Reject', 'रिजेक्ट')}
                                  </Text>
                                </Pressable>
                                <Pressable
                                  onPress={() => void handleRespondInvite(item, 'approve')}
                                  style={[styles.inviteApproveBtn, { backgroundColor: colors.brand }]}
                                >
                                  <AlarmClock size={15} color="#FFFFFF" />
                                  <Text style={[styles.inviteBtnText, { color: '#FFFFFF' }]}>
                                    {tr('Set Reminder', 'रिमाइंडर सेट करें')}
                                  </Text>
                                </Pressable>
                              </View>
                            ) : null}
                          </View>
                        );
                      })
                    )
                  ) : (
                    <>
                      {/* Sending summary counters */}
                      <View style={styles.summaryRow}>
                        <View
                          style={[
                            styles.summaryCard,
                            { backgroundColor: '#D9770618', borderColor: '#D9770645' },
                          ]}
                        >
                          <Text style={[styles.summaryValue, { color: '#D97706' }]}>
                            {sentPendingCount}
                          </Text>
                          <Text style={[styles.summaryLabel, { color: colors.text }]}>
                            {tr('Pending', 'लंबित')}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.summaryCard,
                            { backgroundColor: '#05966918', borderColor: '#05966945' },
                          ]}
                        >
                          <Text style={[styles.summaryValue, { color: '#059669' }]}>
                            {sentAcceptedCount}
                          </Text>
                          <Text style={[styles.summaryLabel, { color: colors.text }]}>
                            {tr('Accepted', 'स्वीकृत')}
                          </Text>
                        </View>
                        {sentRejectedCount > 0 ? (
                          <View
                            style={[
                              styles.summaryCard,
                              { backgroundColor: '#EF444418', borderColor: '#EF444445' },
                            ]}
                          >
                            <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
                              {sentRejectedCount}
                            </Text>
                            <Text style={[styles.summaryLabel, { color: colors.text }]}>
                              {tr('Rejected', 'रिजेक्ट')}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {sentRequests.length === 0 ? (
                        <View style={styles.emptyWrap}>
                          <Send size={40} color={colors.muted} />
                          <Text style={[styles.emptyTitle, { color: colors.text }]}>
                            {tr('No sent requests yet', 'अभी कोई रिक्वेस्ट नहीं भेजी')}
                          </Text>
                          <Text style={[styles.emptySub, { color: colors.muted }]}>
                            {tr(
                              'When you set an alarm with a friend or team, every member status appears separately here.',
                              'दोस्त या टीम के साथ अलार्म सेट करने पर हर यूज़र का स्टेटस अलग से यहाँ दिखेगा।'
                            )}
                          </Text>
                        </View>
                      ) : (
                        sentRequests.map((item) => {
                          const expired = isNoteReminderExpired(item.reminderAt);
                          const isTeam = Boolean(item.sharedWithConversationId);
                          const recipients = item.recipients || [];
                          const statusLabel =
                            item.shareStatus === 'approved'
                              ? tr('Accepted', 'स्वीकृत')
                              : item.shareStatus === 'declined'
                                ? tr('Rejected', 'रिजेक्ट')
                                : expired
                                  ? tr('Expired', 'समाप्त')
                                  : tr('Pending', 'लंबित');
                          const statusColor =
                            item.shareStatus === 'approved'
                              ? '#059669'
                              : item.shareStatus === 'declined'
                                ? '#EF4444'
                                : expired
                                  ? colors.muted
                                  : '#D97706';
                          return (
                            <View
                              key={`sent:${item.id}`}
                              style={[
                                styles.noteCard,
                                {
                                  backgroundColor: colors.surface,
                                  borderColor: colors.border,
                                  borderLeftColor: item.color || colors.brand,
                                },
                              ]}
                            >
                              <View style={styles.sharedHeaderRow}>
                                {isTeam ? (
                                  <TeamAvatar
                                    name={item.sharedGroupName || 'Team'}
                                    imageUrl={item.sharedGroupAvatarUrl}
                                    size={34}
                                  />
                                ) : (
                                  <CachedImage
                                    uri={resolveUserAvatar(item.sharedWithUser?.avatarUrl)}
                                    style={styles.smallAvatar}
                                    fallback={
                                      <View
                                        style={[
                                          styles.smallAvatarFallback,
                                          { backgroundColor: `${colors.brand}22` },
                                        ]}
                                      >
                                        <Text style={[styles.avatarInitials, { color: colors.brand }]}>
                                          {getInitials(item.sharedWithUser?.name || 'F')}
                                        </Text>
                                      </View>
                                    }
                                  />
                                )}
                                <View style={{ flex: 1 }}>
                                  <Text style={[styles.ownerText, { color: colors.muted }]}>
                                    {isTeam
                                      ? tr(
                                          `Team: ${item.sharedGroupName || 'Group'} (${recipients.length} users)`,
                                          `टीम: ${item.sharedGroupName || 'ग्रुप'} (${recipients.length} यूज़र)`
                                        )
                                      : `${tr('Sent to', 'भेजा गया')} ${item.sharedWithUser?.name || 'Friend'}`}
                                  </Text>
                                  <Text style={[styles.noteTitle, { color: colors.text }]}>
                                    {item.title}
                                  </Text>
                                </View>
                                {!isTeam ? (
                                  <View
                                    style={[styles.statusTag, { backgroundColor: `${statusColor}20` }]}
                                  >
                                    <Text style={[styles.statusTagText, { color: statusColor }]}>
                                      {statusLabel}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>

                              {/* Separate per-user status rows for team alarms */}
                              {isTeam && recipients.length > 0 ? (
                                <View style={{ gap: 6, marginTop: 4 }}>
                                  {recipients.map((r) => {
                                    const rName = r.user?.name || tr('Player', 'खिलाड़ी');
                                    const rHandle = r.user?.username ? `@${r.user.username}` : '';
                                    const rColor =
                                      r.status === 'approved'
                                        ? '#059669'
                                        : r.status === 'declined'
                                          ? '#EF4444'
                                          : expired
                                            ? colors.muted
                                            : '#D97706';
                                    const rLabel =
                                      r.status === 'approved'
                                        ? tr('Approved', 'मंज़ूर')
                                        : r.status === 'declined'
                                          ? tr('Rejected', 'रिजेक्ट')
                                          : expired
                                            ? tr('Expired', 'समाप्त')
                                            : tr('Pending', 'लंबित');
                                    return (
                                      <View
                                        key={`${item.id}:${r.userId}`}
                                        style={[
                                          styles.recipientLine,
                                          { backgroundColor: colors.bg, borderColor: colors.border },
                                        ]}
                                      >
                                        <CachedImage
                                          uri={resolveUserAvatar(r.user?.avatarUrl)}
                                          style={styles.tinyAvatar}
                                          fallback={
                                            <View
                                              style={[
                                                styles.tinyAvatarFallback,
                                                { backgroundColor: `${colors.brand}22` },
                                              ]}
                                            >
                                              <Text
                                                style={{
                                                  fontSize: 10,
                                                  fontWeight: '800',
                                                  color: colors.brand,
                                                }}
                                              >
                                                {getInitials(rName)}
                                              </Text>
                                            </View>
                                          }
                                        />
                                        <View style={{ flex: 1 }}>
                                          <Text
                                            style={[styles.toneName, { color: colors.text, fontSize: 12.5 }]}
                                            numberOfLines={1}
                                          >
                                            {rName}{' '}
                                            {rHandle ? (
                                              <Text style={{ color: colors.muted, fontWeight: '600', fontSize: 11.5 }}>
                                                {rHandle}
                                              </Text>
                                            ) : null}
                                          </Text>
                                        </View>
                                        <View
                                          style={[styles.statusTag, { backgroundColor: `${rColor}20` }]}
                                        >
                                          <Text style={[styles.statusTagText, { color: rColor }]}>
                                            {rLabel}
                                          </Text>
                                        </View>
                                      </View>
                                    );
                                  })}
                                </View>
                              ) : null}

                              <View style={styles.pillsRow}>
                                {item.reminderAt ? (
                                  <View
                                    style={[
                                      styles.pill,
                                      { backgroundColor: isDark ? '#1E2430' : '#F1F5F9' },
                                    ]}
                                  >
                                    <AlarmClock size={12} color={colors.brand} />
                                    <Text style={[styles.pillText, { color: colors.text }]}>
                                      {formatReminderLabel(item.reminderAt)}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                              <View style={styles.cardFooter}>
                                {isTeam ? (
                                  <Pressable
                                    onPress={() => setViewRequestNoteId(item.id)}
                                    style={styles.cardActionBtn}
                                  >
                                    <Users size={13} color={colors.brand} />
                                    <Text style={[styles.cardActionText, { color: colors.brand }]}>
                                      {tr('View Request', 'रिक्वेस्ट देखें')}
                                    </Text>
                                  </Pressable>
                                ) : null}
                                <Pressable onPress={() => openEditEditor(item)} style={styles.cardActionBtn}>
                                  <Pencil size={13} color={colors.text} />
                                  <Text style={[styles.cardActionText, { color: colors.text }]}>
                                    {tr('Edit', 'एडिट')}
                                  </Text>
                                </Pressable>
                                <Pressable onPress={() => setDeleteTarget(item)} style={styles.cardActionBtn}>
                                  <Trash2 size={13} color="#EF4444" />
                                  <Text style={[styles.cardActionText, { color: '#EF4444' }]}>
                                    {tr('Delete', 'डिलीट')}
                                  </Text>
                                </Pressable>
                              </View>
                            </View>
                          );
                        })
                      )}
                    </>
                  )}
                </ScrollView>
              </View>
            </ScrollView>

            {/* Floating Create Button */}
            <Pressable
              onPress={openCreateEditor}
              style={[styles.fab, { backgroundColor: colors.brand }]}
            >
              <Plus size={20} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.fabText}>{tr('New Note / Alarm', 'नया नोट / अलार्म')}</Text>
            </Pressable>
          </>
        ) : (
          /* Editor Form with ALWAYS-VISIBLE sticky Save / Update footer */
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
          <ScrollView contentContainerStyle={styles.editorContent} keyboardShouldPersistTaps="handled">
            <View style={styles.editorTopRow}>
              <Text style={[styles.editorHeading, { color: colors.text }]}>
                {editingNote ? tr('Edit Note & Alarm', 'नोट और अलार्म एडिट करें') : tr('New Note & Alarm', 'नया नोट और अलार्म')}
              </Text>
              <Pressable
                onPress={() => {
                  void stopPreview();
                  void stopActiveRecording(false);
                  setEditorOpen(false);
                }}
              >
                <Text style={[styles.cancelLink, { color: colors.muted }]}>
                  {tr('Cancel', 'रद्द करें')}
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.label, { color: colors.muted }]}>{tr('Title', 'शीर्षक')}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={tr('e.g. Morning match practice', 'जैसे: सुबह मैच प्रैक्टिस')}
              placeholderTextColor={colors.muted}
              maxLength={120}
              style={[
                styles.input,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.label, { color: colors.muted }]}>
              {tr('Remember note (optional)', 'रिमेंबर नोट (वैकल्पिक)')}
            </Text>
            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder={tr('Write details to remember...', 'याद रखने वाली बातें लिखें...')}
              placeholderTextColor={colors.muted}
              multiline
              maxLength={2000}
              style={[
                styles.input,
                styles.textArea,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
            />

            {/* Color & Pin */}
            <View style={styles.colorRow}>
              <View style={styles.swatches}>
                {ACCENT_SWATCHES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    style={[
                      styles.swatch,
                      { backgroundColor: c },
                      color === c && styles.swatchSelected,
                    ]}
                  />
                ))}
              </View>
              <Pressable
                onPress={() => setIsPinned((v) => !v)}
                style={[
                  styles.pinToggle,
                  {
                    borderColor: isPinned ? colors.brand : colors.border,
                    backgroundColor: isPinned ? `${colors.brand}1C` : colors.surface,
                  },
                ]}
              >
                <Pin size={14} color={isPinned ? colors.brand : colors.muted} />
                <Text
                  style={[
                    styles.pinToggleText,
                    { color: isPinned ? colors.brand : colors.muted },
                  ]}
                >
                  {tr('Pin', 'पिन')}
                </Text>
              </Pressable>
            </View>

            {/* Reminder Toggle */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleWrap}>
                  <Bell size={17} color={colors.brand} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {tr('Alarm / Reminder', 'अलार्म / रिमाइंडर')}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setHasReminder((v) => !v)}
                  style={[
                    styles.switchPill,
                    { backgroundColor: hasReminder ? colors.brand : colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.switchThumb,
                      { transform: [{ translateX: hasReminder ? 18 : 0 }] },
                    ]}
                  />
                </Pressable>
              </View>

              {hasReminder ? (
                <View style={{ gap: 12, marginTop: 10 }}>
                  {/* Quick presets */}
                  <View style={styles.presetRow}>
                    <Pressable
                      onPress={() => setReminderDate(new Date(Date.now() + 10 * 60 * 1000))}
                      style={[styles.presetBtn, { borderColor: colors.border }]}
                    >
                      <Text style={[styles.presetText, { color: colors.text }]}>+10m</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setReminderDate(new Date(Date.now() + 60 * 60 * 1000))}
                      style={[styles.presetBtn, { borderColor: colors.border }]}
                    >
                      <Text style={[styles.presetText, { color: colors.text }]}>+1h</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setReminderDate(buildTomorrow7Am())}
                      style={[styles.presetBtn, { borderColor: colors.border }]}
                    >
                      <Text style={[styles.presetText, { color: colors.text }]}>
                        {tr('Tomorrow 7 AM', 'कल सुबह 7 बजे')}
                      </Text>
                    </Pressable>
                  </View>

                  {Platform.OS === 'web' ? (
                    <View style={styles.dateRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.smallLabel, { color: colors.muted }]}>
                          {tr('Date', 'तारीख')}
                        </Text>
                        <TextInput
                          value={toWebDateInputValue(reminderDate)}
                          onChangeText={(txt) => {
                            const [y, m, d] = txt.split('-').map(Number);
                            if (y && m && d) {
                              const next = new Date(reminderDate);
                              next.setFullYear(y, m - 1, d);
                              if (!Number.isNaN(next.getTime())) setReminderDate(next);
                            }
                          }}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor={colors.muted}
                          style={[
                            styles.input,
                            { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text },
                          ]}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.smallLabel, { color: colors.muted }]}>
                          {tr('Time (24h)', 'समय (24h)')}
                        </Text>
                        <TextInput
                          value={toWebTimeInputValue(reminderDate)}
                          onChangeText={(txt) => {
                            const [h, min] = txt.split(':').map(Number);
                            if (Number.isFinite(h) && Number.isFinite(min) && h >= 0 && h < 24 && min >= 0 && min < 60) {
                              const next = new Date(reminderDate);
                              next.setHours(h, min, 0, 0);
                              setReminderDate(next);
                            }
                          }}
                          placeholder="HH:MM"
                          placeholderTextColor={colors.muted}
                          style={[
                            styles.input,
                            { backgroundColor: colors.bg, borderColor: colors.border, color: colors.text },
                          ]}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.dateRow}>
                      <Pressable
                        onPress={() => setShowDatePicker(true)}
                        style={[
                          styles.pickerBtn,
                          { backgroundColor: colors.bg, borderColor: colors.border },
                        ]}
                      >
                        <Calendar size={15} color={colors.brand} />
                        <Text style={[styles.pickerBtnText, { color: colors.text }]}>
                          {reminderDate.toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setShowTimePicker(true)}
                        style={[
                          styles.pickerBtn,
                          { backgroundColor: colors.bg, borderColor: colors.border },
                        ]}
                      >
                        <Clock3 size={15} color={colors.brand} />
                        <Text style={[styles.pickerBtnText, { color: colors.text }]}>
                          {reminderDate.toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {showDatePicker && Platform.OS !== 'web' ? (
                    <DateTimePicker
                      value={reminderDate}
                      mode="date"
                      minimumDate={new Date()}
                      onChange={onDateChange}
                    />
                  ) : null}
                  {showTimePicker && Platform.OS !== 'web' ? (
                    <DateTimePicker
                      value={reminderDate}
                      mode="time"
                      onChange={onTimeChange}
                    />
                  ) : null}

                  {/* Alarm Tone Selector */}
                  <Text style={[styles.smallLabel, { color: colors.muted, marginTop: 4 }]}>
                    {tr('Alarm Ringtone (max 10s custom)', 'अलार्म टोन (कस्टम अधिकतम 10 सेकंड)')}
                  </Text>
                  <View style={styles.toneModeRow}>
                    {(
                      [
                        { id: 'default', label: tr('Default', 'डिफ़ॉल्ट'), icon: Music },
                        { id: 'upload', label: tr('Cut Song', 'गाना काटें'), icon: Scissors },
                        { id: 'record', label: tr('Record', 'रिकॉर्ड'), icon: Mic },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      const active = toneMode === m.id;
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => setToneMode(m.id)}
                          style={[
                            styles.toneModeBtn,
                            {
                              borderColor: active ? colors.brand : colors.border,
                              backgroundColor: active ? `${colors.brand}1C` : colors.bg,
                            },
                          ]}
                        >
                          <Icon size={14} color={active ? colors.brand : colors.muted} />
                          <Text
                            style={[
                              styles.toneModeText,
                              { color: active ? colors.brand : colors.muted },
                            ]}
                          >
                            {m.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {toneMode === 'default' ? (
                    <View style={{ gap: 6 }}>
                      {tones.map((t) => {
                        const selected = defaultToneId === t.id;
                        const playing = playingPreviewKey === `def:${t.id}`;
                        return (
                          <Pressable
                            key={t.id}
                            onPress={() => setDefaultToneId(t.id)}
                            style={[
                              styles.toneRow,
                              {
                                backgroundColor: colors.bg,
                                borderColor: selected ? colors.brand : colors.border,
                              },
                            ]}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.toneName, { color: colors.text }]}>
                                {lang === 'hi' ? t.nameHi : t.name}
                              </Text>
                              <Text style={[styles.toneMeta, { color: colors.muted }]}>
                                {t.durationSeconds}s
                              </Text>
                            </View>
                            <Pressable
                              onPress={() => void handlePlayDefaultTone(t.id)}
                              style={[styles.playIconBtn, { backgroundColor: `${colors.brand}1C` }]}
                            >
                              {playing ? (
                                <Square size={14} color={colors.brand} />
                              ) : (
                                <Play size={14} color={colors.brand} />
                              )}
                            </Pressable>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}

                  {toneMode === 'upload' ? (
                    <View style={{ gap: 10 }}>
                      <Pressable
                        onPress={() => void handlePickSongFile()}
                        style={[
                          styles.uploadBtn,
                          { borderColor: colors.brand, backgroundColor: `${colors.brand}12` },
                        ]}
                      >
                        <Upload size={16} color={colors.brand} />
                        <Text style={[styles.uploadBtnText, { color: colors.brand }]}>
                          {pickedAudio
                            ? tr('Change Song File', 'दूसरा गाना चुनें')
                            : tr('Upload Full Song (MP3/M4A/WAV)', 'पूरा गाना चुनें (MP3/M4A/WAV)')}
                        </Text>
                      </Pressable>

                      {pickedAudio ? (
                        <View
                          style={[
                            styles.trimCard,
                            { backgroundColor: colors.bg, borderColor: colors.border },
                          ]}
                        >
                          <Text style={[styles.toneName, { color: colors.text }]} numberOfLines={1}>
                            {pickedAudio.name}
                          </Text>
                          <Text style={[styles.toneMeta, { color: colors.muted }]}>
                            {tr('Full length:', 'कुल लंबाई:')} {formatClock(pickedAudio.durationSec)} •{' '}
                            {tr('Selected:', 'चुना हुआ:')} {formatClock(trimStartSec)} –{' '}
                            {formatClock(
                              Math.min(pickedAudio.durationSec, trimStartSec + trimDurationSec)
                            )}
                          </Text>

                          {/* Interactive Range Scrubber */}
                          <View
                            onLayout={(e) => setScrubberWidth(e.nativeEvent.layout.width)}
                            {...scrubberPanResponder.panHandlers}
                            style={[
                              styles.scrubberTrack,
                              { backgroundColor: isDark ? '#252B37' : '#E2E8F0' },
                            ]}
                          >
                            <View
                              style={[
                                styles.scrubberWindow,
                                {
                                  left: `${windowLeftPct}%`,
                                  width: `${windowWidthPct}%`,
                                  backgroundColor: `${colors.brand}55`,
                                  borderColor: colors.brand,
                                },
                              ]}
                            />
                          </View>

                          {/* Fine step controls */}
                          <View style={styles.stepRow}>
                            {[-5, -1, 1, 5].map((delta) => (
                              <Pressable
                                key={delta}
                                onPress={() =>
                                  setTrimStartSec((prev) =>
                                    Number(Math.max(0, Math.min(maxStartSec, prev + delta)).toFixed(1))
                                  )
                                }
                                style={[styles.stepBtn, { borderColor: colors.border }]}
                              >
                                <Text style={[styles.stepBtnText, { color: colors.text }]}>
                                  {delta > 0 ? `+${delta}s` : `${delta}s`}
                                </Text>
                              </Pressable>
                            ))}
                          </View>

                          {/* Clip length selector (strictly max 10s) */}
                          <View style={styles.stepRow}>
                            <Text style={[styles.toneMeta, { color: colors.muted, marginRight: 4 }]}>
                              {tr('Clip length:', 'क्लिप:')}
                            </Text>
                            {[5, 8, 10].map((len) => {
                              const eff = Math.min(len, Math.max(1, pickedAudio.durationSec));
                              const active = Math.abs(trimDurationSec - eff) < 0.6;
                              return (
                                <Pressable
                                  key={len}
                                  onPress={() => {
                                    setTrimDurationSec(eff);
                                    setTrimStartSec((s) =>
                                      Math.max(0, Math.min(Math.max(0, pickedAudio.durationSec - eff), s))
                                    );
                                  }}
                                  style={[
                                    styles.lenChip,
                                    {
                                      borderColor: active ? colors.brand : colors.border,
                                      backgroundColor: active ? `${colors.brand}1C` : 'transparent',
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.lenChipText,
                                      { color: active ? colors.brand : colors.muted },
                                    ]}
                                  >
                                    {len}s
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>

                          <Pressable
                            onPress={() => void handlePlayPickedWindow()}
                            style={[styles.previewClipBtn, { backgroundColor: colors.brand }]}
                          >
                            {playingPreviewKey === 'picked' ? (
                              <Square size={14} color="#FFFFFF" />
                            ) : (
                              <Play size={14} color="#FFFFFF" />
                            )}
                            <Text style={styles.previewClipText}>
                              {playingPreviewKey === 'picked'
                                ? tr('Stop Preview', 'रोकें')
                                : tr(
                                    `Preview ${Math.min(MAX_CUSTOM_TONE_SECONDS, Math.round(trimDurationSec))}s Cut`,
                                    `${Math.min(MAX_CUSTOM_TONE_SECONDS, Math.round(trimDurationSec))}s क्लिप सुनें`
                                  )}
                            </Text>
                          </Pressable>
                        </View>
                      ) : existingCustomUrl ? (
                        <View
                          style={[
                            styles.toneRow,
                            { backgroundColor: colors.bg, borderColor: colors.brand },
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.toneName, { color: colors.text }]} numberOfLines={1}>
                              {existingCustomName}
                            </Text>
                            <Text style={[styles.toneMeta, { color: colors.muted }]}>
                              {existingCustomDur}s • {tr('Saved custom tone', 'सेव की गई टोन')}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() =>
                              void handlePlayExistingCustom(
                                'edit_custom',
                                existingCustomUrl,
                                existingCustomDur
                              )
                            }
                            style={[styles.playIconBtn, { backgroundColor: `${colors.brand}1C` }]}
                          >
                            {playingPreviewKey === 'edit_custom' ? (
                              <Square size={14} color={colors.brand} />
                            ) : (
                              <Play size={14} color={colors.brand} />
                            )}
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {toneMode === 'record' ? (
                    <View style={{ gap: 10 }}>
                      <Pressable
                        onPress={() => void handleToggleRecording()}
                        style={[
                          styles.recordBtn,
                          { backgroundColor: isRecording ? '#EF4444' : colors.brand },
                        ]}
                      >
                        {isRecording ? (
                          <Square size={16} color="#FFFFFF" />
                        ) : (
                          <Mic size={16} color="#FFFFFF" />
                        )}
                        <Text style={styles.recordBtnText}>
                          {isRecording
                            ? tr(
                                `Stop (${recordElapsed.toFixed(1)}s / 10s)`,
                                `रोकें (${recordElapsed.toFixed(1)}s / 10s)`
                              )
                            : tr('Record Custom Tone (max 10s)', 'कस्टम टोन रिकॉर्ड करें (10s)')}
                        </Text>
                      </Pressable>

                      {pickedAudio && !isRecording ? (
                        <View
                          style={[
                            styles.toneRow,
                            { backgroundColor: colors.bg, borderColor: colors.brand },
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.toneName, { color: colors.text }]}>
                              {tr('Recorded clip ready', 'रिकॉर्ड की गई टोन तैयार है')}
                            </Text>
                            <Text style={[styles.toneMeta, { color: colors.muted }]}>
                              {pickedAudio.durationSec.toFixed(1)}s
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => void handlePlayPickedWindow()}
                            style={[styles.playIconBtn, { backgroundColor: `${colors.brand}1C` }]}
                          >
                            {playingPreviewKey === 'picked' ? (
                              <Square size={14} color={colors.brand} />
                            ) : (
                              <Play size={14} color={colors.brand} />
                            )}
                          </Pressable>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {/* Share Alarm with Friend OR Team Group */}
                  <View
                    style={[
                      styles.friendBox,
                      { backgroundColor: colors.bg, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.sectionHeaderRow}>
                      <View style={styles.sectionTitleWrap}>
                        <UserPlus size={15} color={colors.brand} />
                        <Text style={[styles.toneName, { color: colors.text }]}>
                          {tr('Friend or Team alarm', 'दोस्त या टीम अलार्म')}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => setCreateTeamOpen(true)}
                        style={[
                          styles.createTeamChip,
                          { backgroundColor: `${colors.brand}18`, borderColor: colors.brand },
                        ]}
                      >
                        <Users size={12} color={colors.brand} />
                        <Text style={[styles.createTeamChipText, { color: colors.brand }]}>
                          {tr('+ Create Team', '+ टीम बनाएं')}
                        </Text>
                      </Pressable>
                    </View>
                    <Text style={[styles.toneMeta, { color: colors.muted, marginTop: 3 }]}>
                      {tr(
                        'Rings continuously for 1 min (auto-rings in 5 min if missed). Friends/members only hear it after approving.',
                        'अलार्म 1 मिनट बजेगा (बंद न करने पर 5 मिनट बाद फिर बजेगा)। मंज़ूरी के बाद ही दूसरे फ़ोन पर बजेगा।'
                      )}
                    </Text>

                    {selectedGroup ? (
                      <View
                        style={[
                          styles.selectedFriendPill,
                          { backgroundColor: `${colors.brand}16`, borderColor: colors.brand },
                        ]}
                      >
                        <TeamAvatar
                          name={selectedGroup.name}
                          imageUrl={selectedGroup.avatarUrl}
                          size={30}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.toneName, { color: colors.text }]} numberOfLines={1}>
                            {selectedGroup.name}
                          </Text>
                          <Text style={[styles.toneMeta, { color: colors.brand }]}>
                            {tr(
                              `Team Group • ${Math.max(1, selectedGroup.memberCount)} members`,
                              `टीम ग्रुप • ${Math.max(1, selectedGroup.memberCount)} सदस्य`
                            )}
                          </Text>
                        </View>
                        <Pressable onPress={() => setSelectedGroup(null)}>
                          <X size={16} color={colors.muted} />
                        </Pressable>
                      </View>
                    ) : selectedFriend ? (
                      <View
                        style={[
                          styles.selectedFriendPill,
                          { backgroundColor: `${colors.brand}16`, borderColor: colors.brand },
                        ]}
                      >
                        <CachedImage
                          uri={resolveUserAvatar(selectedFriend.avatarUrl)}
                          style={styles.miniAvatar}
                          fallback={
                            <View
                              style={[
                                styles.miniAvatarFallback,
                                { backgroundColor: `${colors.brand}26` },
                              ]}
                            >
                              <Text style={{ fontSize: 11, fontWeight: '800', color: colors.brand }}>
                                {getInitials(selectedFriend.name)}
                              </Text>
                            </View>
                          }
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.toneName, { color: colors.text }]} numberOfLines={1}>
                            {selectedFriend.name}
                          </Text>
                          {selectedFriend.username ? (
                            <Text style={[styles.toneMeta, { color: colors.muted }]}>
                              @{selectedFriend.username}
                            </Text>
                          ) : null}
                        </View>
                        <Pressable onPress={() => setSelectedFriend(null)}>
                          <X size={16} color={colors.muted} />
                        </Pressable>
                      </View>
                    ) : (
                      <View style={{ marginTop: 8, gap: 8 }}>
                        <View
                          style={[
                            styles.searchBox,
                            { backgroundColor: colors.surface, borderColor: colors.border },
                          ]}
                        >
                          <Search size={14} color={colors.muted} />
                          <TextInput
                            value={friendQuery}
                            onFocus={() => setFriendSearchOpen(true)}
                            onChangeText={(t) => {
                              setFriendQuery(t);
                              setFriendSearchOpen(true);
                            }}
                            placeholder={tr(
                              'Search friend or team group...',
                              'दोस्त या टीम ग्रुप का नाम खोजें...'
                            )}
                            placeholderTextColor={colors.muted}
                            style={[styles.searchInput, { color: colors.text }]}
                          />
                        </View>

                        {/* Matching Team Groups */}
                        {friendSearchOpen && matchingGroups.length > 0 ? (
                          <View style={{ gap: 6 }}>
                            <Text style={[styles.smallLabel, { color: colors.muted }]}>
                              {tr('Team Groups', 'टीम ग्रुप')}
                            </Text>
                            {matchingGroups.map((g) => {
                              const gName = g.group?.name || tr('Team Group', 'टीम ग्रुप');
                              const count = g.group?.memberCount || g.group?.members?.length || 1;
                              return (
                                <Pressable
                                  key={`grp:${g.id}`}
                                  onPress={() => {
                                    setSelectedFriend(null);
                                    setSelectedGroup({
                                      id: g.id,
                                      name: gName,
                                      avatarUrl: g.group?.avatarUrl || '',
                                      memberCount: count,
                                    });
                                    setFriendQuery('');
                                    setFriendSearchOpen(false);
                                  }}
                                  style={[
                                    styles.friendRow,
                                    { backgroundColor: colors.surface, borderColor: colors.border },
                                  ]}
                                >
                                  <TeamAvatar
                                    name={gName}
                                    imageUrl={g.group?.avatarUrl}
                                    size={30}
                                  />
                                  <View style={{ flex: 1 }}>
                                    <Text style={[styles.toneName, { color: colors.text }]} numberOfLines={1}>
                                      {gName}
                                    </Text>
                                    <Text style={[styles.toneMeta, { color: colors.muted }]}>
                                      {tr(`Team • ${count} members`, `टीम • ${count} सदस्य`)}
                                    </Text>
                                  </View>
                                  <Users size={14} color={colors.brand} />
                                </Pressable>
                              );
                            })}
                          </View>
                        ) : null}

                        {/* Matching Friends (with resolved DP) */}
                        {searchingFriends ? (
                          <ActivityIndicator size="small" color={colors.brand} />
                        ) : friendSearchOpen && friendResults.length > 0 ? (
                          <View style={{ gap: 6 }}>
                            <Text style={[styles.smallLabel, { color: colors.muted }]}>
                              {tr('Friends', 'दोस्त')}
                            </Text>
                            {friendResults.slice(0, 6).map((u) => (
                              <Pressable
                                key={u.id}
                                onPress={() => {
                                  setSelectedGroup(null);
                                  setSelectedFriend({
                                    id: u.id,
                                    name: u.name,
                                    username: u.username,
                                    avatarUrl: u.avatarUrl,
                                  });
                                  setFriendQuery('');
                                  setFriendSearchOpen(false);
                                }}
                                style={[
                                  styles.friendRow,
                                  { backgroundColor: colors.surface, borderColor: colors.border },
                                ]}
                              >
                                <CachedImage
                                  uri={resolveUserAvatar(u.avatarUrl)}
                                  style={styles.miniAvatar}
                                  fallback={
                                    <View
                                      style={[
                                        styles.miniAvatarFallback,
                                        { backgroundColor: `${colors.brand}22` },
                                      ]}
                                    >
                                      <Text style={{ fontSize: 11, fontWeight: '800', color: colors.brand }}>
                                        {getInitials(u.name)}
                                      </Text>
                                    </View>
                                  }
                                />
                                <View style={{ flex: 1 }}>
                                  <Text style={[styles.toneName, { color: colors.text }]} numberOfLines={1}>
                                    {u.name}
                                  </Text>
                                  {u.username ? (
                                    <Text style={[styles.toneMeta, { color: colors.muted }]} numberOfLines={1}>
                                      @{u.username}
                                    </Text>
                                  ) : null}
                                </View>
                              </Pressable>
                            ))}
                          </View>
                        ) : null}
                      </View>
                    )}
                  </View>
                </View>
              ) : null}
            </View>
          </ScrollView>

          {/* Sticky Footer: Save / Update ALWAYS visible on screen */}
          <View
            style={[
              styles.stickyFooter,
              {
                backgroundColor: colors.headerBg,
                borderTopColor: colors.border,
              },
            ]}
          >
            <Pressable
              disabled={saving}
              onPress={() => void handleSaveNote()}
              style={[
                styles.saveBtn,
                { backgroundColor: colors.brand, opacity: saving ? 0.65 : 1, marginTop: 0 },
              ]}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Check size={18} color="#FFFFFF" />
              )}
              <Text style={styles.saveBtnText}>
                {saving
                  ? tr('Saving...', 'सेव हो रहा है...')
                  : editingNote
                    ? tr('Update Note', 'अपडेट करें')
                    : tr('Save Note', 'नोट सेव करें')}
              </Text>
            </Pressable>
          </View>
          </KeyboardAvoidingView>
        )}

        {/* Delete Confirm Modal */}
        <Modal
          visible={Boolean(deleteTarget)}
          transparent
          animationType="fade"
          onRequestClose={() => setDeleteTarget(null)}
        >
          <View style={styles.confirmBackdrop}>
            <View
              style={[
                styles.confirmCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.confirmTitle, { color: colors.text }]}>
                {tr('Delete this note?', 'यह नोट डिलीट करें?')}
              </Text>
              <Text style={[styles.confirmSub, { color: colors.muted }]}>
                {deleteTarget?.title}
              </Text>
              <View style={styles.confirmActions}>
                <Pressable
                  onPress={() => setDeleteTarget(null)}
                  style={[styles.confirmCancel, { borderColor: colors.border }]}
                >
                  <Text style={[styles.confirmCancelText, { color: colors.text }]}>
                    {tr('Cancel', 'रद्द करें')}
                  </Text>
                </Pressable>
                <Pressable
                  disabled={deleting}
                  onPress={() => void handleConfirmDelete()}
                  style={[styles.confirmDelete, { opacity: deleting ? 0.65 : 1 }]}
                >
                  <Text style={styles.confirmDeleteText}>
                    {deleting ? tr('Deleting...', 'हटाया जा रहा है...') : tr('Delete', 'डिलीट करें')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* Create Team Group directly inside Notes */}
        <CreateTeamChatSheet
          visible={createTeamOpen}
          currentUserId={user?.id || ''}
          onClose={() => setCreateTeamOpen(false)}
          onCreated={(conv) => {
            setCreateTeamOpen(false);
            setMyGroups((prev) => [conv, ...prev.filter((g) => g.id !== conv.id)]);
            setSelectedFriend(null);
            setSelectedGroup({
              id: conv.id,
              name: conv.group?.name || tr('Team Group', 'टीम ग्रुप'),
              avatarUrl: conv.group?.avatarUrl || '',
              memberCount: conv.group?.memberCount || conv.group?.members?.length || 2,
            });
            setFriendQuery('');
            setFriendSearchOpen(false);
            showToast(
              tr(
                `Team "${conv.group?.name || 'Group'}" created & selected!`,
                `टीम "${conv.group?.name || 'ग्रुप'}" बन गई और सेलेक्ट हो गई!`
              ),
              'ok'
            );
          }}
        />

        {/* Per-member Team Alarm Requests Status Modal */}
        <TeamAlarmRequestsModal
          visible={Boolean(viewRequestNoteId)}
          noteId={viewRequestNoteId}
          onClose={() => setViewRequestNoteId(null)}
          onResponded={() => void loadData(true)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 54 : 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerSub: { fontSize: 11.5, marginTop: 1 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tabText: { fontSize: 13.5, fontWeight: '700' },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '800' },
  listContent: { padding: 14, paddingBottom: 100, gap: 12 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 280, lineHeight: 19 },
  noteCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 14,
    gap: 8,
  },
  noteTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  doneBtn: { paddingTop: 2 },
  noteTitleWrap: { flex: 1, gap: 3 },
  noteTitle: { fontSize: 15.5, fontWeight: '800' },
  noteBody: { fontSize: 13, lineHeight: 18 },
  miniAction: { padding: 4 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: '100%',
  },
  pillText: { fontSize: 11.5, fontWeight: '600' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 14,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(148,163,184,0.28)',
  },
  cardActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 },
  cardActionText: { fontSize: 12.5, fontWeight: '700' },
  sharedHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  smallAvatar: { width: 34, height: 34, borderRadius: 17 },
  smallAvatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAvatar: { width: 30, height: 30, borderRadius: 15 },
  miniAvatarFallback: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tinyAvatar: { width: 24, height: 24, borderRadius: 12 },
  tinyAvatarFallback: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: 12, fontWeight: '800' },
  recipientLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  createTeamChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  createTeamChipText: { fontSize: 11.5, fontWeight: '800' },
  ownerText: { fontSize: 11.5, fontWeight: '600' },
  statusTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  statusTagText: { fontSize: 10.5, fontWeight: '800' },
  inviteBtns: { flexDirection: 'row', gap: 8, marginTop: 6 },
  inviteDeclineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  inviteApproveBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
  },
  inviteBtnText: { fontSize: 13, fontWeight: '800' },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: Platform.OS === 'ios' ? 32 : 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 999,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  editorContent: { padding: 16, paddingBottom: 48, gap: 10 },
  editorTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  editorHeading: { fontSize: 17, fontWeight: '800' },
  cancelLink: { fontSize: 14, fontWeight: '700' },
  label: { fontSize: 12.5, fontWeight: '700', marginTop: 4 },
  smallLabel: { fontSize: 11.5, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: { minHeight: 88, textAlignVertical: 'top' },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  swatches: { flexDirection: 'row', gap: 9 },
  swatch: { width: 24, height: 24, borderRadius: 12 },
  swatchSelected: { borderWidth: 3, borderColor: '#FFFFFF', elevation: 3 },
  pinToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pinToggleText: { fontSize: 12, fontWeight: '700' },
  sectionCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginTop: 4,
  },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sectionTitle: { fontSize: 14.5, fontWeight: '800' },
  switchPill: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  presetText: { fontSize: 12, fontWeight: '700' },
  dateRow: { flexDirection: 'row', gap: 10 },
  pickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  pickerBtnText: { fontSize: 13.5, fontWeight: '700' },
  toneModeRow: { flexDirection: 'row', gap: 8 },
  toneModeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
  },
  toneModeText: { fontSize: 12, fontWeight: '700' },
  toneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  toneName: { fontSize: 13.5, fontWeight: '700' },
  toneMeta: { fontSize: 11.5 },
  playIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 13,
  },
  uploadBtnText: { fontSize: 13.5, fontWeight: '800' },
  trimCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  scrubberTrack: {
    height: 34,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    marginTop: 2,
  },
  scrubberWindow: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    borderWidth: 2,
    borderRadius: 6,
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  stepBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  stepBtnText: { fontSize: 12, fontWeight: '700' },
  lenChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  lenChipText: { fontSize: 12, fontWeight: '800' },
  previewClipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    paddingVertical: 9,
    marginTop: 2,
  },
  previewClipText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
  },
  recordBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  friendBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  selectedFriendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  searchInput: { flex: 1, fontSize: 13.5, paddingVertical: 0 },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  stickyFooter: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    borderTopWidth: 1,
  },
  subTabBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  subTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  subTabText: {
    fontSize: 13,
    fontWeight: '800',
  },
  countChip: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  countChipText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  summaryCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 8,
  },
  confirmTitle: { fontSize: 16.5, fontWeight: '800' },
  confirmSub: { fontSize: 13 },
  confirmActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  confirmCancel: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  confirmCancelText: { fontSize: 13.5, fontWeight: '700' },
  confirmDelete: {
    flex: 1,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  confirmDeleteText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
});
