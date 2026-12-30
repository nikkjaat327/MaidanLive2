import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSingleActiveForm } from '../../utils/formManager';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  BadgeCheck,
  Camera,
  Check,
  ChevronRight,
  ImagePlus,
  MapPin,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
  Type,
  Users,
  Video,
  X,
} from 'lucide-react-native';
import { TeamAvatar } from '../home/TeamAvatar';
import { useTheme } from '../../context/ThemeContext';
import {
  MAX_SHORT_VIDEO_SECONDS,
  captureMediaWithCamera,
  pickMediaFromLibrary,
  trimVideoViaServer,
} from '../../utils/mediaPicker';
import {
  COMMUNITY_SPORT_OPTIONS,
  POST_CATEGORY_OPTIONS,
  communityApi,
  type SocialMediaItem,
  type SocialPostCategory,
  type SocialPostData,
} from '../../services/communityApi';
import { extractApiError, resolveApiMediaUrl } from '../../api/client';

type StudioStep = 'select' | 'edit' | 'publish';
type AspectKey = 'original' | '1:1' | '4:5' | '16:9';

type PostAdjustKey = 'brightness' | 'contrast' | 'saturation' | 'warmth';

interface PendingMediaDraft {
  id: string;
  uri: string;
  name?: string;
  mimeType?: string;
  type: 'image' | 'video';
  durationSeconds?: number | null;
  trimStartSec?: number;
  trimEndSec?: number;
  filterKey: string;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  rotation: number;
  existing?: SocialMediaItem;
}

const POST_ADJUST_TABS: Array<{ key: PostAdjustKey; label: string; min: number; max: number }> = [
  { key: 'brightness', label: 'Brightness', min: -50, max: 50 },
  { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'warmth', label: 'Warmth', min: -50, max: 50 },
];

const POST_RULER_TICKS = Array.from({ length: 33 }, (_, i) => i);

function clampVal(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function PostAdjustRulerSlider({
  min,
  max,
  value,
  accentColor,
  onChange,
}: {
  min: number;
  max: number;
  value: number;
  accentColor: string;
  onChange: (next: number) => void;
}) {
  const trackWidthRef = useRef(240);
  const startValRef = useRef(value);
  const minRef = useRef(min);
  const maxRef = useRef(max);
  const onChangeRef = useRef(onChange);

  minRef.current = min;
  maxRef.current = max;
  onChangeRef.current = onChange;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        const w = Math.max(80, trackWidthRef.current);
        const relX = clampVal(evt.nativeEvent.locationX / w, 0, 1);
        const mapped = Math.round(minRef.current + relX * (maxRef.current - minRef.current));
        startValRef.current = mapped;
        onChangeRef.current(mapped);
      },
      onPanResponderMove: (_, gs) => {
        const w = Math.max(80, trackWidthRef.current);
        const span = maxRef.current - minRef.current;
        const next = Math.round(clampVal(startValRef.current + (gs.dx / w) * span, minRef.current, maxRef.current));
        onChangeRef.current(next);
      },
    })
  ).current;

  const span = Math.max(1, max - min);
  const valPct = ((value - min) / span) * 100;
  const zeroPct = min < 0 ? ((0 - min) / span) * 100 : 0;
  const fillLeft = Math.min(valPct, zeroPct);
  const fillWidth = Math.abs(valPct - zeroPct);
  const centerIdx = min < 0 ? 16 : 0;

  return (
    <View
      onLayout={(e) => {
        trackWidthRef.current = Math.max(80, e.nativeEvent.layout.width);
      }}
      {...panResponder.panHandlers}
      style={styles.sliderTrack}
    >
      <View pointerEvents="none" style={styles.sliderTicksRow}>
        {POST_RULER_TICKS.map((t) => (
          <View
            key={t}
            style={[
              styles.sliderTick,
              t === centerIdx
                ? styles.sliderTickCenter
                : t % 4 === 0
                  ? styles.sliderTickMajor
                  : styles.sliderTickMinor,
            ]}
          />
        ))}
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.sliderFill,
          { left: `${fillLeft}%`, width: `${fillWidth}%`, backgroundColor: accentColor },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.sliderThumb,
          { left: `${valPct}%`, borderColor: accentColor },
        ]}
      />
    </View>
  );
}

const POST_FILTERS: Array<{ key: string; label: string; tint: string }> = [
  { key: 'normal', label: 'Original', tint: 'transparent' },
  { key: 'vibrant', label: 'Vibrant', tint: 'rgba(255,107,0,0.08)' },
  { key: 'warm', label: 'Warm', tint: 'rgba(245,158,11,0.18)' },
  { key: 'cool', label: 'Cool', tint: 'rgba(56,189,248,0.16)' },
  { key: 'cinema', label: 'Cinema', tint: 'rgba(15,23,42,0.22)' },
  { key: 'golden', label: 'Golden', tint: 'rgba(251,191,36,0.20)' },
  { key: 'fade', label: 'Soft Fade', tint: 'rgba(226,232,240,0.22)' },
  { key: 'bw', label: 'B&W', tint: 'rgba(15,23,42,0.45)' },
];

const ASPECT_OPTIONS: Array<{ key: AspectKey; label: string; ratio?: number }> = [
  { key: 'original', label: 'Full' },
  { key: '1:1', label: '1:1', ratio: 1 },
  { key: '4:5', label: '4:5', ratio: 0.8 },
  { key: '16:9', label: '16:9', ratio: 16 / 9 },
];

const QUICK_HASHTAGS = [
  '#MaidanLive',
  '#Cricket',
  '#Kabaddi',
  '#Football',
  '#Tournament',
  '#Training',
];

export function PostStudioModal({
  open,
  editingPost,
  initialMode = 'default',
  onClose,
  onSaved,
}: {
  open: boolean;
  editingPost?: SocialPostData | null;
  initialMode?: 'default' | 'photo' | 'text';
  onClose: () => void;
  onSaved: (post: SocialPostData, mode: 'create' | 'edit') => void;
}) {
  const { colors, isDark } = useTheme();
  useSingleActiveForm('post-studio', open, onClose);
  const [step, setStep] = useState<StudioStep>('select');
  const [drafts, setDrafts] = useState<PendingMediaDraft[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [aspectKey, setAspectKey] = useState<AspectKey>('original');
  const [activeAdjustKey, setActiveAdjustKey] = useState<PostAdjustKey>('brightness');

  const [category, setCategory] = useState<SocialPostCategory>('SPORTS_POST');
  const [sport, setSport] = useState('Cricket');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [taggedUsers, setTaggedUsers] = useState<
    Array<{ id: string; name: string; username: string; avatarUrl?: string; isVerified?: boolean }>
  >([]);
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const [tagQuery, setTagQuery] = useState('');
  const [tagResults, setTagResults] = useState<
    Array<{ id: string; name: string; username: string; subtitle: string; avatarUrl?: string; isVerified?: boolean }>
  >([]);
  const [tagSearching, setTagSearching] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionResults, setMentionResults] = useState<
    Array<{ id: string; name: string; username: string; subtitle: string; avatarUrl?: string; isVerified?: boolean }>
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAspectKey('original');
    setActiveAdjustKey('brightness');
    setActiveIdx(0);
    setTagPickerOpen(false);
    setTagQuery('');
    setMentionQuery(null);
    setMentionResults([]);
    if (editingPost) {
      setCategory(editingPost.category || 'SPORTS_POST');
      setSport(editingPost.sportType || 'Cricket');
      setCaption(editingPost.caption || '');
      setLocation(editingPost.location || '');
      setTaggedUsers(editingPost.taggedUsers || []);
      const existingDrafts: PendingMediaDraft[] = (editingPost.mediaItems || [])
        .filter((m) => m.type === 'image' || m.type === 'video')
        .map((m, idx) => ({
          id: `existing-${idx}-${m.url}`,
          uri: resolveApiMediaUrl(m.url) || m.url,
          type: m.type === 'video' ? 'video' : 'image',
          filterKey: 'normal',
          brightness: 0,
          contrast: 0,
          saturation: 0,
          warmth: 0,
          rotation: 0,
          existing: m,
        }));
      setDrafts(existingDrafts);
      setStep('publish');
    } else {
      setCategory('SPORTS_POST');
      setSport('Cricket');
      setCaption('');
      setLocation('');
      setTaggedUsers([]);
      setDrafts([]);
      setStep(initialMode === 'text' ? 'publish' : 'select');
    }
  }, [open, editingPost, initialMode]);

  useEffect(() => {
    if (!open || !tagPickerOpen) return;
    const timer = setTimeout(() => {
      setTagSearching(true);
      communityApi
        .searchHuddleMentions(tagQuery.trim(), 'users')
        .then((rows) => {
          const seen = new Set<string>();
          const mapped: Array<{
            id: string;
            name: string;
            username: string;
            subtitle: string;
            avatarUrl?: string;
            isVerified?: boolean;
          }> = [];
          for (const r of rows || []) {
            if (!r.entityId || seen.has(r.entityId)) continue;
            seen.add(r.entityId);
            mapped.push({
              id: r.entityId,
              name: r.name,
              username: r.username || '',
              subtitle: r.subtitle || '',
              avatarUrl: r.avatarUrl || '',
              isVerified: Boolean(r.isVerified),
            });
          }
          setTagResults(mapped);
        })
        .catch(() => setTagResults([]))
        .finally(() => setTagSearching(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [open, tagPickerOpen, tagQuery]);

  useEffect(() => {
    if (!open || mentionQuery === null) {
      setMentionResults([]);
      return;
    }
    const timer = setTimeout(() => {
      communityApi
        .searchHuddleMentions(mentionQuery, 'users')
        .then((rows) => {
          const seen = new Set<string>();
          const mapped: Array<{
            id: string;
            name: string;
            username: string;
            subtitle: string;
            avatarUrl?: string;
            isVerified?: boolean;
          }> = [];
          for (const r of rows || []) {
            if (!r.entityId || seen.has(r.entityId)) continue;
            seen.add(r.entityId);
            mapped.push({
              id: r.entityId,
              name: r.name,
              username: r.username || '',
              subtitle: r.subtitle || '',
              avatarUrl: r.avatarUrl || '',
              isVerified: Boolean(r.isVerified),
            });
          }
          setMentionResults(mapped.slice(0, 6));
        })
        .catch(() => setMentionResults([]));
    }, 180);
    return () => clearTimeout(timer);
  }, [open, mentionQuery]);

  const handleCaptionChange = (next: string) => {
    setCaption(next);
    const match = next.match(/(?:^|\s)@([a-zA-Z0-9._]*)$/);
    if (match) {
      setMentionQuery(match[1] || '');
    } else {
      setMentionQuery(null);
    }
  };

  const toggleTagUser = (u: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
    isVerified?: boolean;
  }) => {
    setTaggedUsers((prev) =>
      prev.some((item) => item.id === u.id)
        ? prev.filter((item) => item.id !== u.id)
        : prev.length >= 20
          ? prev
          : [...prev, u]
    );
  };

  const handleInsertCaptionMention = (u: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
    isVerified?: boolean;
  }) => {
    const handle = u.username || u.name.replace(/\s+/g, '');
    setCaption((prev) =>
      prev.replace(/(^|\s)@([a-zA-Z0-9._]*)$/, `$1@${handle} `)
    );
    setTaggedUsers((prev) =>
      prev.some((item) => item.id === u.id) || prev.length >= 20
        ? prev
        : [...prev, u]
    );
    setMentionQuery(null);
    setMentionResults([]);
  };

  const activeDraft = drafts[activeIdx] || null;
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const zoomScaleRef = useRef(1);
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const panStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    zoomScaleRef.current = zoomScale;
  }, [zoomScale]);

  useEffect(() => {
    panOffsetRef.current = panOffset;
  }, [panOffset]);

  useEffect(() => {
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  }, [activeIdx]);

  const cropPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2 || gs.numberActiveTouches >= 2,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          pinchStartDistRef.current = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY
          );
          pinchStartScaleRef.current = zoomScaleRef.current;
        } else {
          pinchStartDistRef.current = null;
          panStartRef.current = { ...panOffsetRef.current };
        }
      },
      onPanResponderMove: (evt, gs) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY
          );
          if (pinchStartDistRef.current === null) {
            pinchStartDistRef.current = dist;
            pinchStartScaleRef.current = zoomScaleRef.current;
            return;
          }
          const next = Math.min(4, Math.max(1, pinchStartScaleRef.current * (dist / Math.max(10, pinchStartDistRef.current))));
          setZoomScale(next);
          if (next <= 1.02) setPanOffset({ x: 0, y: 0 });
        } else if (zoomScaleRef.current > 1.02) {
          const maxPan = (zoomScaleRef.current - 1) * 160;
          setPanOffset({
            x: Math.max(-maxPan, Math.min(maxPan, panStartRef.current.x + gs.dx)),
            y: Math.max(-maxPan, Math.min(maxPan, panStartRef.current.y + gs.dy)),
          });
        }
      },
      onPanResponderRelease: () => {
        pinchStartDistRef.current = null;
      },
    })
  ).current;

  const updateActiveDraft = (patch: Partial<PendingMediaDraft>) => {
    setDrafts((prev) =>
      prev.map((d, i) => (i === activeIdx ? { ...d, ...patch } : d))
    );
  };

  const handlePickGallery = async () => {
    setError(null);
    const res = await pickMediaFromLibrary({ allowsMultiple: true, allowVideos: true });
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.cancelled || res.assets.length === 0) return;
    const added: PendingMediaDraft[] = res.assets.slice(0, 10).map((a, idx) => ({
      id: `local-${Date.now()}-${idx}`,
      uri: a.uri,
      name: a.name,
      mimeType: a.mimeType,
      type: a.type === 'video' ? 'video' : 'image',
      durationSeconds: a.durationSeconds,
      trimStartSec: 0,
      trimEndSec:
        a.type === 'video' && a.durationSeconds
          ? Math.min(MAX_SHORT_VIDEO_SECONDS, a.durationSeconds)
          : undefined,
      filterKey: 'normal',
      brightness: 0,
      contrast: 0,
      saturation: 0,
      warmth: 0,
      rotation: 0,
    }));
    setDrafts((prev) => [...prev, ...added].slice(0, 10));
    setActiveIdx(0);
    setStep('edit');
  };

  const handleCaptureCamera = async () => {
    setError(null);
    const res = await captureMediaWithCamera({ allowVideos: true });
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.cancelled || !res.asset) return;
    const a = res.asset;
    const item: PendingMediaDraft = {
      id: `cam-${Date.now()}`,
      uri: a.uri,
      name: a.name,
      mimeType: a.mimeType,
      type: a.type === 'video' ? 'video' : 'image',
      durationSeconds: a.durationSeconds,
      trimStartSec: 0,
      trimEndSec:
        a.type === 'video' && a.durationSeconds
          ? Math.min(MAX_SHORT_VIDEO_SECONDS, a.durationSeconds)
          : undefined,
      filterKey: 'normal',
      brightness: 0,
      contrast: 0,
      saturation: 0,
      warmth: 0,
      rotation: 0,
    };
    setDrafts((prev) => [...prev, item].slice(0, 10));
    setActiveIdx(drafts.length);
    setStep('edit');
  };

  const removeDraft = (index: number) => {
    setDrafts((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) setStep('select');
      setActiveIdx((curr) => Math.max(0, Math.min(curr, next.length - 1)));
      return next;
    });
  };

  const handlePublish = async () => {
    setError(null);
    if (!caption.trim() && drafts.length === 0) {
      setError('Add a photo/video or write a caption before publishing.');
      return;
    }
    setSubmitting(true);
    try {
      const finalMedia: SocialMediaItem[] = [];
      for (const d of drafts) {
        if (d.existing) {
          finalMedia.push(d.existing);
        } else {
          let uploadSource = {
            uri: d.uri,
            name: d.name,
            mimeType: d.mimeType,
            durationSeconds: d.durationSeconds,
          };
          let cleanupTrim: (() => void) | undefined;

          if (d.type === 'video') {
            const rawDur = typeof d.durationSeconds === 'number' ? d.durationSeconds : null;
            const startSec = Math.max(0, Number(d.trimStartSec ?? 0) || 0);
            const targetEnd =
              d.trimEndSec !== undefined
                ? d.trimEndSec
                : rawDur !== null
                  ? Math.min(MAX_SHORT_VIDEO_SECONDS, rawDur)
                  : null;
            const desiredDur =
              targetEnd !== null
                ? Math.max(0.5, Math.min(MAX_SHORT_VIDEO_SECONDS, targetEnd - startSec))
                : rawDur !== null
                  ? Math.min(MAX_SHORT_VIDEO_SECONDS, rawDur)
                  : MAX_SHORT_VIDEO_SECONDS;

            const needsTrim =
              (rawDur !== null && rawDur > MAX_SHORT_VIDEO_SECONDS + 0.15) ||
              startSec > 0.25 ||
              (rawDur !== null && targetEnd !== null && targetEnd < rawDur - 0.35);

            if (needsTrim) {
              const trimmed = await trimVideoViaServer({
                uri: d.uri,
                name: d.name,
                mimeType: d.mimeType,
                startSec,
                durationSec: desiredDur,
                maxDurationSeconds: MAX_SHORT_VIDEO_SECONDS,
              });
              cleanupTrim = trimmed.cleanup;
              uploadSource = {
                uri: trimmed.uri,
                name: trimmed.name,
                mimeType: trimmed.mimeType,
                durationSeconds: trimmed.durationSeconds,
              };
            }
          }

          try {
            const uploaded = await communityApi.uploadMedia({
              uri: uploadSource.uri,
              name: uploadSource.name,
              mimeType: uploadSource.mimeType,
              context: 'post',
              durationSeconds: uploadSource.durationSeconds,
            });
            finalMedia.push({
              type: uploaded.type,
              url: uploaded.url,
              publicId: uploaded.publicId,
              resourceType: uploaded.resourceType,
              thumbnailUrl: uploaded.thumbnailUrl,
              durationSeconds: uploaded.durationSeconds ?? uploadSource.durationSeconds,
              width: uploaded.width,
              height: uploaded.height,
            });
          } finally {
            if (cleanupTrim) cleanupTrim();
          }
        }
      }

      const taggedUserIds = taggedUsers.map((u) => u.id);
      if (editingPost) {
        const updated = await communityApi.updatePost(editingPost.id, {
          category,
          sportType: sport,
          caption: caption.trim(),
          location: location.trim(),
          mediaItems: finalMedia,
          taggedUserIds,
        });
        onSaved(updated, 'edit');
      } else {
        const created = await communityApi.createPost({
          category,
          sportType: sport,
          caption: caption.trim(),
          location: location.trim(),
          mediaItems: finalMedia,
          taggedUserIds: taggedUserIds.length ? taggedUserIds : undefined,
        });
        onSaved(created, 'create');
      }
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Could not save post. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const activeFilter =
    POST_FILTERS.find((f) => f.key === activeDraft?.filterKey) || POST_FILTERS[0];
  const selectedAspect =
    ASPECT_OPTIONS.find((a) => a.key === aspectKey) || ASPECT_OPTIONS[0];

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        style={[
          styles.root,
          { backgroundColor: step === 'edit' ? '#070B14' : colors.bg },
        ]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* Top Bar */}
          <View
            style={[
              styles.topBar,
              {
                borderBottomColor:
                  step === 'edit' ? 'rgba(255,255,255,0.12)' : colors.border,
              },
            ]}
          >
            <Pressable
              onPress={() => {
                if (step === 'select') onClose();
                else if (step === 'edit') setStep('select');
                else if (drafts.length > 0 && !editingPost) setStep('edit');
                else onClose();
              }}
              style={styles.navIconBtn}
              hitSlop={8}
            >
              {step === 'select' || editingPost ? (
                <X size={22} color={step === 'edit' ? '#FFFFFF' : colors.text} />
              ) : (
                <ArrowLeft
                  size={22}
                  color={step === 'edit' ? '#FFFFFF' : colors.text}
                />
              )}
            </Pressable>

            <View style={{ alignItems: 'center' }}>
              <Text
                style={[
                  styles.topTitle,
                  { color: step === 'edit' ? '#FFFFFF' : colors.text },
                ]}
              >
                {editingPost
                  ? 'Edit Post'
                  : step === 'select'
                    ? 'New Post (1/3)'
                    : step === 'edit'
                      ? 'Edit Media (2/3)'
                      : 'Post Details (3/3)'}
              </Text>
              {!editingPost ? (
                <View style={styles.stepDots}>
                  {(['select', 'edit', 'publish'] as const).map((s) => (
                    <View
                      key={s}
                      style={[
                        styles.stepDot,
                        {
                          backgroundColor:
                            step === s
                              ? colors.brand
                              : step === 'edit'
                                ? 'rgba(255,255,255,0.28)'
                                : colors.borderStrong,
                          width: step === s ? 20 : 6,
                        },
                      ]}
                    />
                  ))}
                </View>
              ) : null}
            </View>

            {step === 'edit' ? (
              <Pressable
                onPress={() => setStep('publish')}
                style={[styles.nextPill, { backgroundColor: colors.brand }]}
              >
                <Text style={styles.nextPillText}>Next</Text>
                <ArrowRight size={14} color="#FFFFFF" />
              </Pressable>
            ) : (
              <View style={{ width: 64 }} />
            )}
          </View>

          {error ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.dangerText }]}>
                {error}
              </Text>
            </View>
          ) : null}

          {/* ─────────── STEP 1: SELECT MEDIA ─────────── */}
          {step === 'select' ? (
            <ScrollView contentContainerStyle={styles.selectContent}>
              <Text style={[styles.selectHeroTitle, { color: colors.text }]}>
                Create a Post
              </Text>
              <Text style={[styles.selectHeroSub, { color: colors.muted }]}>
                Step 1: Choose up to 10 photos or videos from your gallery or camera. Next you can edit aspect ratio, filters & lighting before publishing.
              </Text>

              <Pressable
                onPress={() => void handlePickGallery()}
                style={({ pressed }) => [
                  styles.pickCard,
                  {
                    backgroundColor: colors.brandSoft,
                    borderColor: colors.brandBorder,
                  },
                  pressed && { opacity: 0.88 },
                ]}
              >
                <View style={[styles.pickIconBox, { backgroundColor: colors.brand }]}>
                  <ImagePlus size={26} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pickTitle, { color: colors.text }]}>
                    Choose from Gallery
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Select multiple photos or short match clips
                  </Text>
                </View>
                <ArrowRight size={18} color={colors.brand} />
              </Pressable>

              <Pressable
                onPress={() => void handleCaptureCamera()}
                style={({ pressed }) => [
                  styles.pickCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  pressed && { opacity: 0.88 },
                ]}
              >
                <View
                  style={[
                    styles.pickIconBox,
                    { backgroundColor: isDark ? '#1E293B' : '#0F172A' },
                  ]}
                >
                  <Camera size={24} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pickTitle, { color: colors.text }]}>
                    Capture with Camera
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Take a fresh photo or clip straight from the ground
                  </Text>
                </View>
                <ArrowRight size={18} color={colors.muted} />
              </Pressable>

              <Pressable
                onPress={() => setStep('publish')}
                style={({ pressed }) => [
                  styles.pickCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  pressed && { opacity: 0.88 },
                ]}
              >
                <View style={[styles.pickIconBox, { backgroundColor: '#7C3AED' }]}>
                  <Type size={24} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pickTitle, { color: colors.text }]}>
                    Text Update Only
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Post announcements, match updates or results without media
                  </Text>
                </View>
                <ArrowRight size={18} color={colors.muted} />
              </Pressable>
            </ScrollView>
          ) : null}

          {/* ─────────── STEP 2: EDITING STUDIO ─────────── */}
          {step === 'edit' && activeDraft ? (
            <View style={{ flex: 1 }}>
              <View style={styles.editStageWrap}>
                <View
                  style={[
                    styles.editCanvas,
                    selectedAspect.ratio
                      ? { aspectRatio: selectedAspect.ratio }
                      : { flex: 1, width: '100%' },
                  ]}
                >
                  <Animated.View
                    {...cropPanResponder.panHandlers}
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        transform: [
                          { translateX: panOffset.x },
                          { translateY: panOffset.y },
                          { rotate: `${activeDraft.rotation}deg` },
                          { scale: zoomScale },
                        ],
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: activeDraft.uri }}
                      style={StyleSheet.absoluteFill}
                      resizeMode={selectedAspect.ratio ? 'cover' : 'contain'}
                    />
                  </Animated.View>
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: activeFilter.tint },
                    ]}
                  />
                  {activeDraft.brightness !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.brightness > 0
                              ? `rgba(255,255,255,${Math.min(0.45, activeDraft.brightness / 110)})`
                              : `rgba(0,0,0,${Math.min(0.52, Math.abs(activeDraft.brightness) / 100)})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.contrast !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.contrast > 0
                              ? `rgba(0,0,0,${Math.min(0.24, activeDraft.contrast / 220)})`
                              : `rgba(148,163,184,${Math.min(0.28, Math.abs(activeDraft.contrast) / 160)})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.saturation !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.saturation < 0
                              ? `rgba(100,116,139,${Math.min(0.52, Math.abs(activeDraft.saturation) / 180)})`
                              : `rgba(255,107,0,${Math.min(0.16, activeDraft.saturation / 600)})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.warmth !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.warmth > 0
                              ? `rgba(255,160,60,${Math.min(0.32, activeDraft.warmth / 120)})`
                              : `rgba(56,189,248,${Math.min(0.32, Math.abs(activeDraft.warmth) / 120)})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.type === 'video' ? (
                    <View style={styles.videoTag}>
                      <Video size={13} color="#FFFFFF" />
                      <Text style={styles.videoTagText}>Video</Text>
                    </View>
                  ) : null}
                  <Pressable
                    onPress={() =>
                      updateActiveDraft({
                        rotation: (activeDraft.rotation + 90) % 360,
                      })
                    }
                    style={styles.rotateFab}
                  >
                    <RotateCw size={16} color="#FFFFFF" />
                  </Pressable>
                </View>
              </View>

              <View style={styles.editorSheet}>
                {/* Multi-media queue strip */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbRow}
                >
                  {drafts.map((d, idx) => (
                    <Pressable
                      key={d.id}
                      onPress={() => setActiveIdx(idx)}
                      style={[
                        styles.thumbItem,
                        idx === activeIdx && {
                          borderColor: colors.brand,
                          borderWidth: 2,
                        },
                      ]}
                    >
                      <Image source={{ uri: d.uri }} style={StyleSheet.absoluteFill} />
                      <Pressable
                        onPress={() => removeDraft(idx)}
                        style={styles.thumbDel}
                        hitSlop={6}
                      >
                        <Trash2 size={10} color="#FFFFFF" />
                      </Pressable>
                    </Pressable>
                  ))}
                  {drafts.length < 10 ? (
                    <Pressable
                      onPress={() => void handlePickGallery()}
                      style={styles.addMoreThumb}
                    >
                      <Plus size={18} color="#FFFFFF" />
                    </Pressable>
                  ) : null}
                </ScrollView>

                {/* Aspect Ratio Pills */}
                <View style={styles.aspectRow}>
                  {ASPECT_OPTIONS.map((a) => {
                    const active = aspectKey === a.key;
                    return (
                      <Pressable
                        key={a.key}
                        onPress={() => setAspectKey(a.key)}
                        style={[
                          styles.aspectChip,
                          active && {
                            backgroundColor: colors.brand,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        <Text style={styles.aspectChipText}>{a.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Video Trim Controls (when editing a video draft) */}
                {activeDraft.type === 'video' ? (() => {
                  const totalSec = Math.max(2, Math.round(activeDraft.durationSeconds || MAX_SHORT_VIDEO_SECONDS));
                  const startSec = Math.max(0, Math.round(activeDraft.trimStartSec ?? 0));
                  const endSec = Math.min(
                    totalSec,
                    Math.min(
                      startSec + MAX_SHORT_VIDEO_SECONDS,
                      Math.round(activeDraft.trimEndSec ?? Math.min(totalSec, MAX_SHORT_VIDEO_SECONDS))
                    )
                  );
                  return (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        borderRadius: 10,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        marginBottom: 4,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ color: '#CBD5E1', fontSize: 11, fontWeight: '700' }}>
                          Start {startSec}s
                        </Text>
                        <Pressable
                          onPress={() =>
                            updateActiveDraft({
                              trimStartSec: Math.max(0, startSec - 1),
                              trimEndSec: Math.min(endSec, Math.max(0, startSec - 1) + MAX_SHORT_VIDEO_SECONDS),
                            })
                          }
                          style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.16)' }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>-1</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            const nextStart = Math.min(totalSec - 1, startSec + 1);
                            const nextEnd = Math.min(totalSec, Math.max(endSec, nextStart + 1), nextStart + MAX_SHORT_VIDEO_SECONDS);
                            updateActiveDraft({ trimStartSec: nextStart, trimEndSec: nextEnd });
                          }}
                          style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.16)' }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>+1</Text>
                        </Pressable>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ color: '#CBD5E1', fontSize: 11, fontWeight: '700' }}>
                          End {endSec}s
                        </Text>
                        <Pressable
                          onPress={() =>
                            updateActiveDraft({ trimEndSec: Math.max(startSec + 1, endSec - 1) })
                          }
                          style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.16)' }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>-1</Text>
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            updateActiveDraft({
                              trimEndSec: Math.min(totalSec, startSec + MAX_SHORT_VIDEO_SECONDS, endSec + 1),
                            })
                          }
                          style={{ paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.16)' }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>+1</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })() : null}

                {/* Filter Strip */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {POST_FILTERS.map((f) => {
                    const active = activeDraft.filterKey === f.key;
                    return (
                      <Pressable
                        key={f.key}
                        onPress={() => updateActiveDraft({ filterKey: f.key })}
                        style={styles.filterItem}
                      >
                        <View
                          style={[
                            styles.filterSwatch,
                            active && { borderColor: colors.brand, borderWidth: 2 },
                          ]}
                        >
                          <Image
                            source={{ uri: activeDraft.uri }}
                            style={StyleSheet.absoluteFill}
                            resizeMode="cover"
                          />
                          <View
                            style={[
                              StyleSheet.absoluteFill,
                              { backgroundColor: f.tint },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.filterLabel,
                            active && { color: colors.brand },
                          ]}
                        >
                          {f.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                {/* Photo Adjustments — Smooth Draggable Ruler Slider (matches Webapp) */}
                {(() => {
                  const activeMeta =
                    POST_ADJUST_TABS.find((t) => t.key === activeAdjustKey) || POST_ADJUST_TABS[0];
                  const activeVal = activeDraft[activeMeta.key];
                  const hasAnyAdj =
                    activeDraft.brightness !== 0 ||
                    activeDraft.contrast !== 0 ||
                    activeDraft.saturation !== 0 ||
                    activeDraft.warmth !== 0;

                  return (
                    <View style={styles.sliderPanel}>
                      <View style={styles.sliderHeaderRow}>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={{ gap: 6 }}
                        >
                          {POST_ADJUST_TABS.map((tab) => {
                            const selected = tab.key === activeAdjustKey;
                            const modified = activeDraft[tab.key] !== 0;
                            return (
                              <Pressable
                                key={tab.key}
                                onPress={() => setActiveAdjustKey(tab.key)}
                                style={[
                                  styles.adjustTabChip,
                                  selected && {
                                    backgroundColor: colors.brandSoft,
                                    borderColor: colors.brand,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.adjustTabText,
                                    selected && { color: colors.brand },
                                  ]}
                                >
                                  {tab.label}
                                  {modified ? ' •' : ''}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>

                        <View style={styles.sliderMetaRight}>
                          <Text style={[styles.sliderValBadge, { color: colors.brand }]}>
                            {activeVal > 0 ? `+${activeVal}` : activeVal}
                          </Text>
                          {hasAnyAdj ? (
                            <Pressable
                              onPress={() =>
                                updateActiveDraft({
                                  brightness: 0,
                                  contrast: 0,
                                  saturation: 0,
                                  warmth: 0,
                                })
                              }
                              style={styles.resetAdjustBtn}
                              hitSlop={6}
                            >
                              <RotateCcw size={13} color="#CBD5E1" />
                            </Pressable>
                          ) : null}
                        </View>
                      </View>

                      <PostAdjustRulerSlider
                        min={activeMeta.min}
                        max={activeMeta.max}
                        value={activeVal}
                        accentColor={colors.brand}
                        onChange={(next) =>
                          updateActiveDraft({ [activeMeta.key]: next } as Partial<PendingMediaDraft>)
                        }
                      />
                    </View>
                  );
                })()}
              </View>
            </View>
          ) : null}

          {/* ─────────── STEP 3: CAPTION & PUBLISH ─────────── */}
          {step === 'publish' ? (
            <ScrollView contentContainerStyle={styles.publishContent}>
              {drafts.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {drafts.map((d, idx) => (
                    <View
                      key={d.id}
                      style={[
                        styles.pubThumb,
                        { borderColor: colors.border },
                      ]}
                    >
                      <Image
                        source={{ uri: d.uri }}
                        style={StyleSheet.absoluteFill}
                        resizeMode="cover"
                      />
                      <Pressable
                        onPress={() => removeDraft(idx)}
                        style={styles.thumbDel}
                      >
                        <Trash2 size={11} color="#FFFFFF" />
                      </Pressable>
                    </View>
                  ))}
                  {!editingPost && drafts.length < 10 ? (
                    <Pressable
                      onPress={() => void handlePickGallery()}
                      style={[
                        styles.pubThumbAdd,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Plus size={20} color={colors.brand} />
                    </Pressable>
                  ) : null}
                </ScrollView>
              ) : null}

              <Text style={[styles.fieldLabel, { color: colors.text }]}>Caption</Text>
              <TextInput
                value={caption}
                onChangeText={handleCaptionChange}
                placeholder="Write a caption, @mention teammates or #hashtags..."
                placeholderTextColor={colors.muted}
                multiline
                style={[
                  styles.captionInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              {mentionQuery !== null && mentionResults.length > 0 ? (
                <View
                  style={[
                    styles.mentionDropdown,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {mentionResults.map((u) => (
                    <Pressable
                      key={`cap-m-${u.id}`}
                      onPress={() => handleInsertCaptionMention(u)}
                      style={[styles.mentionDropRow, { borderBottomColor: colors.border }]}
                    >
                      <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={30} />
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                            {u.name}
                          </Text>
                          {u.isVerified ? (
                            <BadgeCheck size={13} color={colors.brand} />
                          ) : null}
                        </View>
                        <Text style={{ fontSize: 11.5, color: colors.muted }} numberOfLines={1}>
                          {u.username ? `@${u.username}` : u.subtitle}
                        </Text>
                      </View>
                      <AtSign size={14} color={colors.brand} />
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
                {QUICK_HASHTAGS.map((tag) => (
                  <Pressable
                    key={tag}
                    onPress={() =>
                      setCaption((prev) =>
                        prev.includes(tag) ? prev : `${prev.trim()} ${tag}`.trim()
                      )
                    }
                    style={[
                      styles.hashChip,
                      {
                        backgroundColor: colors.brandSoft,
                        borderColor: colors.brandBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.hashChipText, { color: colors.brand }]}>
                      {tag}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>Category</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {POST_CATEGORY_OPTIONS.map((opt) => {
                  const active = category === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setCategory(opt.value)}
                      style={[
                        styles.pubChip,
                        {
                          backgroundColor: active ? colors.brand : colors.surface,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pubChipText,
                          { color: active ? '#FFFFFF' : colors.textBody },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>Sport</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {COMMUNITY_SPORT_OPTIONS.map((sp) => {
                  const active = sport === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => setSport(sp)}
                      style={[
                        styles.pubChip,
                        {
                          backgroundColor: active ? colors.brand : colors.surface,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pubChipText,
                          { color: active ? '#FFFFFF' : colors.textBody },
                        ]}
                      >
                        {sp}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Instagram-style Tag People Section */}
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Tag People (Optional)
              </Text>
              <Pressable
                onPress={() => setTagPickerOpen(true)}
                style={[
                  styles.tagRowBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Users size={16} color={taggedUsers.length > 0 ? colors.brand : colors.muted} />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13.5,
                    fontWeight: '600',
                    color: taggedUsers.length > 0 ? colors.text : colors.muted,
                  }}
                  numberOfLines={1}
                >
                  {taggedUsers.length > 0
                    ? `${taggedUsers.length} ${taggedUsers.length === 1 ? 'person' : 'people'} tagged`
                    : 'Tag teammates, players or friends'}
                </Text>
                <ChevronRight size={16} color={colors.muted} />
              </Pressable>

              {taggedUsers.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {taggedUsers.map((u) => (
                    <Pressable
                      key={`tag-chip-${u.id}`}
                      onPress={() => toggleTagUser(u)}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: colors.brandSoft,
                          borderColor: colors.brandBorder,
                        },
                      ]}
                    >
                      <Text
                        style={{ fontSize: 12, fontWeight: '700', color: colors.brand, maxWidth: 130 }}
                        numberOfLines={1}
                      >
                        @{u.username || u.name}
                      </Text>
                      <X size={12} color={colors.brand} />
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Location (Optional)
              </Text>
              <View
                style={[
                  styles.locBox,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <MapPin size={16} color={colors.muted} />
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Ground name, village or city"
                  placeholderTextColor={colors.muted}
                  style={[styles.locInput, { color: colors.text }]}
                />
              </View>

              <Pressable
                disabled={submitting}
                onPress={() => void handlePublish()}
                style={[
                  styles.publishBtn,
                  { backgroundColor: colors.brand },
                  submitting && { opacity: 0.7 },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Check size={18} color="#FFFFFF" />
                    <Text style={styles.publishBtnText}>
                      {editingPost ? 'Save Changes' : 'Publish Post'}
                    </Text>
                  </>
                )}
              </Pressable>
            </ScrollView>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Instagram-style Multi-Select Tag People Sub-Modal */}
      <Modal
        visible={tagPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTagPickerOpen(false)}
      >
        <Pressable
          style={[styles.tagModalOverlay, { backgroundColor: colors.overlay }]}
          onPress={() => setTagPickerOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.tagModalSheet,
              { backgroundColor: colors.surface, borderColor: colors.borderStrong },
            ]}
          >
            <View style={[styles.tagModalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.tagModalTitle, { color: colors.text }]}>
                Tag People {taggedUsers.length > 0 ? `(${taggedUsers.length})` : ''}
              </Text>
              <Pressable onPress={() => setTagPickerOpen(false)} hitSlop={8}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>

            <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 8 }}>
              <View
                style={[
                  styles.tagSearchBox,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
              >
                <Search size={15} color={colors.muted} />
                <TextInput
                  value={tagQuery}
                  onChangeText={setTagQuery}
                  placeholder="Search people or players..."
                  placeholderTextColor={colors.muted}
                  style={{ flex: 1, color: colors.text, fontSize: 13.5 }}
                />
              </View>

              {taggedUsers.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, paddingBottom: 4 }}
                >
                  {taggedUsers.map((u) => (
                    <Pressable
                      key={`modal-sel-${u.id}`}
                      onPress={() => toggleTagUser(u)}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: colors.brandSoft,
                          borderColor: colors.brandBorder,
                        },
                      ]}
                    >
                      <Text
                        style={{ fontSize: 12, fontWeight: '700', color: colors.brand, maxWidth: 130 }}
                        numberOfLines={1}
                      >
                        @{u.username || u.name}
                      </Text>
                      <X size={12} color={colors.brand} />
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </View>

            <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 8 }}>
              {tagSearching ? (
                <ActivityIndicator size="small" color={colors.brand} style={{ marginTop: 22 }} />
              ) : tagResults.length === 0 ? (
                <Text style={{ textAlign: 'center', color: colors.muted, paddingVertical: 24, fontSize: 13 }}>
                  No matching people found.
                </Text>
              ) : (
                tagResults.map((u) => {
                  const selected = taggedUsers.some((item) => item.id === u.id);
                  return (
                    <Pressable
                      key={`tag-opt-${u.id}`}
                      onPress={() => toggleTagUser(u)}
                      style={[styles.mentionDropRow, { borderBottomColor: colors.border, paddingVertical: 10 }]}
                    >
                      <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={38} />
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                            {u.name}
                          </Text>
                          {u.isVerified ? (
                            <BadgeCheck size={14} color={colors.brand} />
                          ) : null}
                        </View>
                        <Text style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>
                          {u.username ? `@${u.username}` : u.subtitle}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.tagTogglePill,
                          {
                            backgroundColor: selected ? colors.brand : colors.surfaceMuted,
                            borderColor: selected ? colors.brand : colors.border,
                          },
                        ]}
                      >
                        {selected ? (
                          <>
                            <Check size={12} color="#FFFFFF" />
                            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
                              Tagged
                            </Text>
                          </>
                        ) : (
                          <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700' }}>
                            Tag
                          </Text>
                        )}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <View style={{ padding: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
              <Pressable
                onPress={() => setTagPickerOpen(false)}
                style={[styles.publishBtn, { backgroundColor: colors.brand, marginTop: 0 }]}
              >
                <Text style={styles.publishBtnText}>
                  {taggedUsers.length > 0
                    ? `Done (${taggedUsers.length} tagged)`
                    : 'Done'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  navIconBtn: {
    width: 40,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  stepDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  stepDot: {
    height: 5,
    borderRadius: 3,
  },
  nextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  nextPillText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  errorBanner: {
    margin: 14,
    marginBottom: 0,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  selectContent: {
    padding: 18,
    gap: 14,
  },
  selectHeroTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  selectHeroSub: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 4,
  },
  pickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  pickIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  pickSub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  editStageWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  editCanvas: {
    width: '100%',
    maxHeight: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0B1220',
    position: 'relative',
  },
  videoTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  videoTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  rotateFab: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15,23,42,0.66)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editorSheet: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  thumbRow: {
    gap: 8,
  },
  thumbItem: {
    width: 50,
    height: 50,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  thumbDel: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMoreThumb: {
    width: 50,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aspectRow: {
    flexDirection: 'row',
    gap: 8,
  },
  aspectChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
  },
  aspectChipText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  filterItem: {
    alignItems: 'center',
    gap: 4,
  },
  filterSwatch: {
    width: 52,
    height: 52,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  filterLabel: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  sliderPanel: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingTop: 9,
    paddingBottom: 6,
    gap: 8,
  },
  sliderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  adjustTabChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  adjustTabText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  sliderMetaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sliderValBadge: {
    fontSize: 12,
    fontWeight: '800',
    minWidth: 28,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  resetAdjustBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderTrack: {
    height: 36,
    justifyContent: 'center',
    position: 'relative',
    marginHorizontal: 4,
  },
  sliderTicksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 18,
  },
  sliderTick: {
    width: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  sliderTickMinor: {
    height: 6,
    opacity: 0.45,
  },
  sliderTickMajor: {
    height: 11,
    opacity: 0.78,
  },
  sliderTickCenter: {
    height: 16,
    width: 2,
    backgroundColor: '#FFFFFF',
    opacity: 0.95,
  },
  sliderFill: {
    position: 'absolute',
    height: 3,
    borderRadius: 2,
    top: '50%',
    marginTop: -1.5,
  },
  sliderThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    top: '50%',
    marginTop: -9,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  publishContent: {
    padding: 16,
    gap: 13,
  },
  pubThumb: {
    width: 78,
    height: 78,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  pubThumbAdd: {
    width: 78,
    height: 78,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  captionInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 104,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  hashChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  hashChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  pubChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  pubChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  locBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  locInput: {
    flex: 1,
    fontSize: 14,
  },
  publishBtn: {
    marginTop: 8,
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  publishBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  mentionDropdown: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  mentionDropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tagRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  tagModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  tagModalSheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
  },
  tagModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tagModalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  tagSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  tagTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
});
