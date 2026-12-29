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
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  Minus,
  Plus,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Type,
  Users,
  Video,
  X,
  ZoomIn,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
} from '../../utils/mediaPicker';
import {
  COMMUNITY_SPORT_OPTIONS,
  communityApi,
  type HuddleItem,
  type HuddleMentionEntity,
  type HuddleStickerItem,
} from '../../services/communityApi';
import { HuddleStickersModal } from './HuddleStickersModal';
import {
  deleteHuddleDraft,
  loadHuddleDrafts,
  saveHuddleDraft,
  type SavedHuddleDraft,
} from '../../utils/huddleDrafts';
import { extractApiError } from '../../api/client';

type StudioStep = 'select' | 'edit' | 'publish';
type EditorTool = 'filters' | 'effects' | 'adjust' | 'text';
type FontStyleKey = 'classic' | 'serif' | 'bold' | 'mono';
type TextBgKey = 'none' | 'solid' | 'glass' | 'warm';
type TextPosKey = 'top' | 'center' | 'bottom';

const FILTER_PRESETS: Array<{ key: string; label: string; tint: string }> = [
  { key: 'normal', label: 'Normal', tint: 'transparent' },
  { key: 'vibrant', label: 'Vibrant', tint: 'rgba(255,107,0,0.08)' },
  { key: 'warm', label: 'Warm', tint: 'rgba(245,158,11,0.18)' },
  { key: 'cool', label: 'Cool', tint: 'rgba(56,189,248,0.16)' },
  { key: 'cinema', label: 'Cinema', tint: 'rgba(15,23,42,0.22)' },
  { key: 'golden', label: 'Golden', tint: 'rgba(251,191,36,0.22)' },
  { key: 'crisp', label: 'Crisp', tint: 'rgba(255,255,255,0.10)' },
  { key: 'fade', label: 'Soft Fade', tint: 'rgba(226,232,240,0.22)' },
  { key: 'bw', label: 'B&W', tint: 'rgba(15,23,42,0.44)' },
  { key: 'noir', label: 'Noir', tint: 'rgba(0,0,0,0.56)' },
];

const EFFECT_PRESETS: Array<{ key: string; label: string; tint: string }> = [
  { key: 'none', label: 'None', tint: 'transparent' },
  { key: 'glow', label: 'Soft Glow', tint: 'rgba(255,255,255,0.16)' },
  { key: 'golden', label: 'Golden', tint: 'rgba(255,145,0,0.18)' },
  { key: 'floodlight', label: 'Floodlight', tint: 'rgba(56,189,248,0.18)' },
  { key: 'film', label: 'Film', tint: 'rgba(180,130,70,0.18)' },
  { key: 'sunset', label: 'Sunset', tint: 'rgba(168,85,247,0.20)' },
  { key: 'noir', label: 'Noir', tint: 'rgba(0,0,0,0.34)' },
];

const TEXT_BG_STYLES = [
  { key: 'orange', label: 'Amber', color: '#C2410C' },
  { key: 'slate', label: 'Arena', color: '#0F172A' },
  { key: 'emerald', label: 'Pitch', color: '#065F46' },
  { key: 'crimson', label: 'Match', color: '#991B1B' },
  { key: 'violet', label: 'Night', color: '#4C1D95' },
];

const COLOR_SWATCHES = [
  '#FFFFFF',
  '#0F172A',
  '#FF6B00',
  '#F59E0B',
  '#22C55E',
  '#38BDF8',
  '#F43F5E',
  '#C084FC',
];

const FONT_OPTIONS: Array<{ key: FontStyleKey; label: string }> = [
  { key: 'classic', label: 'Modern' },
  { key: 'serif', label: 'Editorial' },
  { key: 'bold', label: 'Bold' },
  { key: 'mono', label: 'Mono' },
];

export interface PickedStoryMedia {
  uri: string;
  name?: string;
  mimeType?: string;
  mediaType: 'image' | 'video';
  durationSeconds?: number | null;
}

export function HuddleStudioModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (huddle: HuddleItem) => void;
}) {
  const { colors, isDark } = useTheme();
  const [step, setStep] = useState<StudioStep>('select');
  const [mode, setMode] = useState<'media' | 'text'>('media');
  const [picked, setPicked] = useState<PickedStoryMedia | null>(null);
  const [textCardBody, setTextCardBody] = useState('');
  const [textBgKey, setTextBgKey] = useState('orange');

  // Step 2 editor states
  const [tool, setTool] = useState<EditorTool>('filters');
  const [filterKey, setFilterKey] = useState('normal');
  const [effectKey, setEffectKey] = useState('none');
  const [brightness, setBrightness] = useState(0); // -40..40
  const [contrast, setContrast] = useState(0); // -40..40
  const [warmth, setWarmth] = useState(0); // -40..40
  const [vignette, setVignette] = useState(0); // 0..60
  const [rotation, setRotation] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const zoomScaleRef = useRef(1);
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const panStartRef = useRef({ x: 0, y: 0 });
  const zoomed = zoomScale > 1.05;

  useEffect(() => {
    zoomScaleRef.current = zoomScale;
  }, [zoomScale]);

  useEffect(() => {
    panOffsetRef.current = panOffset;
  }, [panOffset]);

  const canvasPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2 || gs.numberActiveTouches >= 2,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dx = touches[0].pageX - touches[1].pageX;
          const dy = touches[0].pageY - touches[1].pageY;
          pinchStartDistRef.current = Math.hypot(dx, dy);
          pinchStartScaleRef.current = zoomScaleRef.current;
        } else {
          pinchStartDistRef.current = null;
          panStartRef.current = { ...panOffsetRef.current };
        }
      },
      onPanResponderMove: (evt, gs) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dx = touches[0].pageX - touches[1].pageX;
          const dy = touches[0].pageY - touches[1].pageY;
          const dist = Math.hypot(dx, dy);
          if (pinchStartDistRef.current === null) {
            pinchStartDistRef.current = dist;
            pinchStartScaleRef.current = zoomScaleRef.current;
            return;
          }
          const ratio = dist / Math.max(10, pinchStartDistRef.current);
          const nextScale = Math.min(4, Math.max(1, pinchStartScaleRef.current * ratio));
          setZoomScale(nextScale);
          if (nextScale <= 1.02) {
            setPanOffset({ x: 0, y: 0 });
          }
        } else if (zoomScaleRef.current > 1.02) {
          const maxPan = (zoomScaleRef.current - 1) * 180;
          const nextX = Math.max(-maxPan, Math.min(maxPan, panStartRef.current.x + gs.dx));
          const nextY = Math.max(-maxPan, Math.min(maxPan, panStartRef.current.y + gs.dy));
          setPanOffset({ x: nextX, y: nextY });
        }
      },
      onPanResponderRelease: () => {
        pinchStartDistRef.current = null;
      },
      onPanResponderTerminate: () => {
        pinchStartDistRef.current = null;
      },
    })
  ).current;

  // Text overlay on media
  const [overlayText, setOverlayText] = useState('');
  const [overlayColor, setOverlayColor] = useState('#FFFFFF');
  const [overlayFont, setOverlayFont] = useState<FontStyleKey>('classic');
  const [overlayBg, setOverlayBg] = useState<TextBgKey>('glass');
  const [overlayPos, setOverlayPos] = useState<TextPosKey>('center');

  // Step 3 publish states
  const [caption, setCaption] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [privacy, setPrivacy] = useState<'public' | 'followers' | 'team_only'>('public');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stickersOpen, setStickersOpen] = useState(false);
  const [entityMentions, setEntityMentions] = useState<HuddleMentionEntity[]>([]);
  const [interactiveStickers, setInteractiveStickers] = useState<HuddleStickerItem[]>([]);
  const [mediaShape, setMediaShape] = useState<'rect' | 'rounded' | 'circle'>('rounded');
  const [drafts, setDrafts] = useState<SavedHuddleDraft[]>([]);

  useEffect(() => {
    if (open) {
      setStep('select');
      setMode('media');
      setPicked(null);
      setTextCardBody('');
      setTextBgKey('orange');
      setTool('filters');
      setFilterKey('normal');
      setEffectKey('none');
      setBrightness(0);
      setContrast(0);
      setWarmth(0);
      setVignette(0);
      setRotation(0);
      setZoomScale(1);
      setPanOffset({ x: 0, y: 0 });
      setOverlayText('');
      setOverlayColor('#FFFFFF');
      setOverlayFont('classic');
      setOverlayBg('glass');
      setOverlayPos('center');
      setCaption('');
      setSport('Cricket');
      setPrivacy('public');
      setError(null);
      setEntityMentions([]);
      setInteractiveStickers([]);
      setMediaShape('rounded');
      setStickersOpen(false);
      void loadHuddleDrafts().then(setDrafts);
    }
  }, [open]);

  const handlePickGallery = async () => {
    setError(null);
    const res = await pickMediaFromLibrary({ allowsMultiple: false, allowVideos: true });
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.cancelled || res.assets.length === 0) return;
    const asset = res.assets[0];
    setMode('media');
    setPicked({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType,
      mediaType: asset.type === 'video' ? 'video' : 'image',
      durationSeconds: asset.durationSeconds,
    });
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
    const asset = res.asset;
    setMode('media');
    setPicked({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType,
      mediaType: asset.type === 'video' ? 'video' : 'image',
      durationSeconds: asset.durationSeconds,
    });
    setStep('edit');
  };

  const handleChooseTextStory = () => {
    setMode('text');
    setPicked(null);
    setTool('text');
    setStep('edit');
  };

  const activeFilter = FILTER_PRESETS.find((f) => f.key === filterKey) || FILTER_PRESETS[0];
  const activeEffect = EFFECT_PRESETS.find((e) => e.key === effectKey) || EFFECT_PRESETS[0];
  const cardBgColor =
    TEXT_BG_STYLES.find((b) => b.key === textBgKey)?.color || '#C2410C';

  const getOverlayFontStyle = () => {
    switch (overlayFont) {
      case 'serif':
        return { fontStyle: 'italic' as const, fontWeight: '600' as const };
      case 'bold':
        return { fontWeight: '900' as const, letterSpacing: 0.6 };
      case 'mono':
        return { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontWeight: '700' as const };
      default:
        return { fontWeight: '800' as const };
    }
  };

  const getOverlayContainerStyle = () => {
    if (overlayBg === 'solid') {
      return { backgroundColor: '#0F172A', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 };
    }
    if (overlayBg === 'glass') {
      return {
        backgroundColor: 'rgba(15,23,42,0.52)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.28)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 12,
      };
    }
    if (overlayBg === 'warm') {
      return { backgroundColor: colors.brand, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 };
    }
    return { paddingHorizontal: 10, paddingVertical: 4 };
  };

  const handlePublish = async () => {
    setError(null);
    if (mode === 'text' && !textCardBody.trim()) {
      setError('Please write something for your text huddle.');
      return;
    }
    if (mode === 'media' && !picked) {
      setError('Please select a photo or video first.');
      return;
    }

    setSubmitting(true);
    try {
      const combinedCaption = [overlayText.trim(), caption.trim()]
        .filter(Boolean)
        .join(' · ');

      if (mode === 'text') {
        const created = await communityApi.createHuddle({
          mediaType: 'text',
          caption: caption.trim(),
          textCard: { text: textCardBody.trim(), bgStyle: textBgKey },
          sportType: sport,
          privacy,
          entityMentions: entityMentions.length ? entityMentions : undefined,
          interactiveStickers: interactiveStickers.length ? interactiveStickers : undefined,
          showMentionedPeople: true,
        });
        onCreated(created);
        onClose();
        return;
      }

      const uploaded = await communityApi.uploadMedia({
        uri: picked!.uri,
        name: picked!.name,
        mimeType: picked!.mimeType,
        context: 'huddle',
        durationSeconds: picked!.durationSeconds,
      });
      const created = await communityApi.createHuddle({
        mediaType: uploaded.type === 'video' ? 'video' : 'image',
        mediaUrl: uploaded.url,
        caption: combinedCaption,
        sportType: sport,
        privacy,
        entityMentions: entityMentions.length ? entityMentions : undefined,
        interactiveStickers: interactiveStickers.length ? interactiveStickers : undefined,
        showMentionedPeople: true,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Could not publish huddle. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const brightnessOverlay =
    brightness > 0
      ? `rgba(255,255,255,${Math.min(0.42, brightness / 100)})`
      : brightness < 0
        ? `rgba(0,0,0,${Math.min(0.5, Math.abs(brightness) / 100)})`
        : 'transparent';
  const warmthOverlay =
    warmth > 0
      ? `rgba(255,160,60,${Math.min(0.32, warmth / 120)})`
      : warmth < 0
        ? `rgba(56,189,248,${Math.min(0.32, Math.abs(warmth) / 120)})`
        : 'transparent';

  return (
    <Modal
      visible={open}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.root, { backgroundColor: step === 'edit' ? '#070B14' : colors.bg }]}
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
                else setStep('edit');
              }}
              style={styles.navIconBtn}
              hitSlop={8}
            >
              {step === 'select' ? (
                <X size={22} color={colors.text} />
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
                {step === 'select'
                  ? 'New Huddle (1/3)'
                  : step === 'edit'
                    ? 'Edit Huddle (2/3)'
                    : 'Share Huddle (3/3)'}
              </Text>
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
            </View>

            {step === 'edit' ? (
              <Pressable
                onPress={() => {
                  if (mode === 'text' && !textCardBody.trim()) {
                    setError('Write your story text first.');
                    return;
                  }
                  setError(null);
                  setStep('publish');
                }}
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
                Choose your Huddle
              </Text>
              <Text style={[styles.selectHeroSub, { color: colors.muted }]}>
                Step 1: Select a photo, short video or create a text story. Next you will customize filters, effects & text overlays.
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
                    Pick Photo or Video
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    From your device gallery (videos up to 60s)
                  </Text>
                </View>
                <ArrowRight size={18} color={colors.brand} />
              </Pressable>

              <Pressable
                onPress={() => void handleCaptureCamera()}
                style={({ pressed }) => [
                  styles.pickCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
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
                    Open Camera
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Capture a live match moment right now
                  </Text>
                </View>
                <ArrowRight size={18} color={colors.muted} />
              </Pressable>

              <Pressable
                onPress={handleChooseTextStory}
                style={({ pressed }) => [
                  styles.pickCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && { opacity: 0.88 },
                ]}
              >
                <View style={[styles.pickIconBox, { backgroundColor: '#7C3AED' }]}>
                  <Type size={24} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pickTitle, { color: colors.text }]}>
                    Create Text Story
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Bold colored card for announcements & match hype
                  </Text>
                </View>
                <ArrowRight size={18} color={colors.muted} />
              </Pressable>

              {drafts.length > 0 ? (
                <View style={{ marginTop: 18, gap: 8 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.muted }}>
                    SAVED DRAFTS ({drafts.length})
                  </Text>
                  {drafts.map((d) => (
                    <View
                      key={d.id}
                      style={[
                        styles.pickCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          paddingVertical: 10,
                        },
                      ]}
                    >
                      <Pressable
                        onPress={() => {
                          setMode(d.mode);
                          if (d.mode === 'text') {
                            setTextCardBody(d.textCardBody || '');
                            setTextBgKey(d.textBgKey || 'orange');
                          } else if (d.uri) {
                            setPicked({
                              uri: d.uri,
                              mediaType: d.mediaType || 'image',
                              name: `draft-${d.id}.jpg`,
                              mimeType: d.mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
                            });
                          }
                          setCaption(d.caption || '');
                          setOverlayText(d.overlayText || '');
                          setSport(d.sport || 'Cricket');
                          setPrivacy(d.privacy || 'public');
                          setMediaShape(d.shape || 'rounded');
                          setEntityMentions(d.entityMentions || []);
                          setInteractiveStickers(d.interactiveStickers || []);
                          setStep('edit');
                        }}
                        style={{ flex: 1 }}
                      >
                        <Text style={[styles.pickTitle, { color: colors.text, fontSize: 13.5 }]} numberOfLines={1}>
                          {d.mode === 'text'
                            ? d.textCardBody || 'Text Huddle Draft'
                            : d.caption || 'Media Huddle Draft'}
                        </Text>
                        <Text style={[styles.pickSub, { color: colors.muted }]}>
                          {d.sport || 'Sports'} · Tap to continue editing
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          void deleteHuddleDraft(d.id).then(setDrafts);
                        }}
                        hitSlop={8}
                      >
                        <X size={16} color={colors.muted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}
            </ScrollView>
          ) : null}

          {/* ─────────── STEP 2: EDITING STUDIO ─────────── */}
          {step === 'edit' ? (
            <View style={{ flex: 1 }}>
              {/* Live Story Canvas */}
              <View style={styles.canvasWrap}>
                <View
                  style={[
                    styles.storyCanvas,
                    {
                      backgroundColor: mode === 'text' ? cardBgColor : '#0B1220',
                      borderRadius:
                        mode === 'media'
                          ? mediaShape === 'circle'
                            ? 160
                            : mediaShape === 'rect'
                              ? 4
                              : 18
                          : 18,
                    },
                  ]}
                >
                  {mode === 'media' && picked ? (
                    <Animated.View
                      {...canvasPanResponder.panHandlers}
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          transform: [
                            { translateX: panOffset.x },
                            { translateY: panOffset.y },
                            { rotate: `${rotation}deg` },
                            { scale: zoomScale },
                          ],
                        },
                      ]}
                    >
                      <Image
                        source={{ uri: picked.uri }}
                        style={StyleSheet.absoluteFill}
                        resizeMode="contain"
                      />
                    </Animated.View>
                  ) : null}

                  {/* Live Filter / Effect / Adjust Overlays */}
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: activeFilter.tint },
                    ]}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: activeEffect.tint },
                    ]}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: brightnessOverlay },
                    ]}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: warmthOverlay },
                    ]}
                  />
                  {vignette > 0 || contrast > 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          borderWidth: Math.round((vignette + Math.max(0, contrast)) * 0.45),
                          borderColor: 'rgba(0,0,0,0.42)',
                          borderRadius: 18,
                        },
                      ]}
                    />
                  ) : null}

                  {/* Video badge */}
                  {mode === 'media' && picked?.mediaType === 'video' ? (
                    <View style={styles.videoPill}>
                      <Video size={13} color="#FFFFFF" />
                      <Text style={styles.videoPillText}>
                        Video
                        {picked.durationSeconds
                          ? ` · ${Math.round(picked.durationSeconds)}s`
                          : ''}
                      </Text>
                    </View>
                  ) : null}

                  {/* Text Story Editable Body */}
                  {mode === 'text' ? (
                    <TextInput
                      value={textCardBody}
                      onChangeText={setTextCardBody}
                      placeholder="Tap to type your story..."
                      placeholderTextColor="rgba(255,255,255,0.65)"
                      multiline
                      textAlign="center"
                      style={[styles.textCardInput, getOverlayFontStyle()]}
                      maxLength={240}
                    />
                  ) : null}

                  {/* Media Text Overlay */}
                  {mode === 'media' && overlayText.trim() ? (
                    <View
                      style={[
                        styles.overlayAnchor,
                        overlayPos === 'top'
                          ? { top: 44 }
                          : overlayPos === 'bottom'
                            ? { bottom: 36 }
                            : { top: '44%' },
                      ]}
                    >
                      <View style={getOverlayContainerStyle()}>
                        <Text
                          style={[
                            styles.overlayPreviewText,
                            { color: overlayColor },
                            getOverlayFontStyle(),
                          ]}
                        >
                          {overlayText}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {/* Live Added Stickers & Mention Tags Preview */}
                  {(entityMentions.length > 0 || interactiveStickers.length > 0) ? (
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 54,
                        left: 10,
                        right: 10,
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        gap: 6,
                        justifyContent: 'center',
                      }}
                    >
                      {entityMentions.map((m, idx) => (
                        <Pressable
                          key={`${m.entityType}-${m.entityId}-${idx}`}
                          onPress={() =>
                            setEntityMentions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          style={{
                            paddingHorizontal: 9,
                            paddingVertical: 4,
                            borderRadius: 99,
                            backgroundColor: 'rgba(15,23,42,0.82)',
                            borderWidth: 1,
                            borderColor: 'rgba(255,107,0,0.65)',
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                            @{m.name} ×
                          </Text>
                        </Pressable>
                      ))}
                      {interactiveStickers.map((stk) => (
                        <Pressable
                          key={stk.id}
                          onPress={() =>
                            setInteractiveStickers((prev) => prev.filter((s) => s.id !== stk.id))
                          }
                          style={{
                            paddingHorizontal: 9,
                            paddingVertical: 4,
                            borderRadius: 10,
                            backgroundColor: 'rgba(15,23,42,0.85)',
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.28)',
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' }}>
                            {stk.type === 'poll'
                              ? `📊 ${stk.question}`
                              : stk.type === 'question'
                                ? `❓ ${stk.question}`
                                : stk.label || 'Sticker'}{' '}
                            ×
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}

                  {/* Canvas Quick Controls */}
                  <View style={styles.canvasQuickBtns}>
                    <Pressable
                      onPress={() => setStickersOpen(true)}
                      style={[styles.canvasBtn, { backgroundColor: colors.brand }]}
                    >
                      <Sparkles size={16} color="#FFFFFF" />
                    </Pressable>
                    {mode === 'media' ? (
                      <>
                        <Pressable
                          onPress={() =>
                            setMediaShape((sh) =>
                              sh === 'rect' ? 'rounded' : sh === 'rounded' ? 'circle' : 'rect'
                            )
                          }
                          style={styles.canvasBtn}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
                            {mediaShape === 'circle' ? '●' : mediaShape === 'rounded' ? '▢' : '□'}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => setRotation((r) => (r + 90) % 360)}
                          style={styles.canvasBtn}
                        >
                          <RotateCw size={17} color="#FFFFFF" />
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            if (zoomed) {
                              setZoomScale(1);
                              setPanOffset({ x: 0, y: 0 });
                            } else {
                              setZoomScale(1.4);
                            }
                          }}
                          style={[
                            styles.canvasBtn,
                            zoomed && { backgroundColor: colors.brand },
                          ]}
                        >
                          <ZoomIn size={17} color="#FFFFFF" />
                        </Pressable>
                      </>
                    ) : null}
                  </View>
                </View>
              </View>

              {/* Editor Tool Tabs */}
              <View style={styles.editorSheet}>
                <View style={styles.toolTabs}>
                  {mode === 'media' ? (
                    <>
                      <Pressable
                        onPress={() => setTool('filters')}
                        style={[
                          styles.toolTab,
                          tool === 'filters' && {
                            backgroundColor: colors.brandSoft,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        <Sparkles
                          size={14}
                          color={tool === 'filters' ? colors.brand : '#CBD5E1'}
                        />
                        <Text
                          style={[
                            styles.toolTabText,
                            tool === 'filters' && { color: colors.brand },
                          ]}
                        >
                          Filters
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setTool('effects')}
                        style={[
                          styles.toolTab,
                          tool === 'effects' && {
                            backgroundColor: colors.brandSoft,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        <Sparkles
                          size={14}
                          color={tool === 'effects' ? colors.brand : '#CBD5E1'}
                        />
                        <Text
                          style={[
                            styles.toolTabText,
                            tool === 'effects' && { color: colors.brand },
                          ]}
                        >
                          Effects
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setTool('adjust')}
                        style={[
                          styles.toolTab,
                          tool === 'adjust' && {
                            backgroundColor: colors.brandSoft,
                            borderColor: colors.brand,
                          },
                        ]}
                      >
                        <SlidersHorizontal
                          size={14}
                          color={tool === 'adjust' ? colors.brand : '#CBD5E1'}
                        />
                        <Text
                          style={[
                            styles.toolTabText,
                            tool === 'adjust' && { color: colors.brand },
                          ]}
                        >
                          Adjust
                        </Text>
                      </Pressable>
                    </>
                  ) : null}
                  <Pressable
                    onPress={() => setTool('text')}
                    style={[
                      styles.toolTab,
                      tool === 'text' && {
                        backgroundColor: colors.brandSoft,
                        borderColor: colors.brand,
                      },
                    ]}
                  >
                    <Type
                      size={14}
                      color={tool === 'text' ? colors.brand : '#CBD5E1'}
                    />
                    <Text
                      style={[
                        styles.toolTabText,
                        tool === 'text' && { color: colors.brand },
                      ]}
                    >
                      {mode === 'text' ? 'Style' : 'Text'}
                    </Text>
                  </Pressable>
                </View>

                {/* Active Tool Panel */}
                {tool === 'filters' && mode === 'media' ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.presetRow}
                  >
                    {FILTER_PRESETS.map((preset) => {
                      const active = filterKey === preset.key;
                      return (
                        <Pressable
                          key={preset.key}
                          onPress={() => setFilterKey(preset.key)}
                          style={styles.presetItem}
                        >
                          <View
                            style={[
                              styles.presetSwatch,
                              active && { borderColor: colors.brand, borderWidth: 2 },
                            ]}
                          >
                            {picked ? (
                              <Image
                                source={{ uri: picked.uri }}
                                style={StyleSheet.absoluteFill}
                                resizeMode="cover"
                              />
                            ) : null}
                            <View
                              style={[
                                StyleSheet.absoluteFill,
                                { backgroundColor: preset.tint },
                              ]}
                            />
                          </View>
                          <Text
                            style={[
                              styles.presetLabel,
                              active && { color: colors.brand },
                            ]}
                          >
                            {preset.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}

                {tool === 'effects' && mode === 'media' ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.presetRow}
                  >
                    {EFFECT_PRESETS.map((ef) => {
                      const active = effectKey === ef.key;
                      return (
                        <Pressable
                          key={ef.key}
                          onPress={() => setEffectKey(ef.key)}
                          style={[
                            styles.effectChip,
                            active && {
                              backgroundColor: colors.brand,
                              borderColor: colors.brand,
                            },
                          ]}
                        >
                          <Text style={styles.effectChipText}>{ef.label}</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}

                {tool === 'adjust' && mode === 'media' ? (
                  <View style={styles.adjustGrid}>
                    {[
                      {
                        label: 'Brightness',
                        val: brightness,
                        dec: () => setBrightness((v) => Math.max(-40, v - 10)),
                        inc: () => setBrightness((v) => Math.min(40, v + 10)),
                      },
                      {
                        label: 'Contrast',
                        val: contrast,
                        dec: () => setContrast((v) => Math.max(-40, v - 10)),
                        inc: () => setContrast((v) => Math.min(40, v + 10)),
                      },
                      {
                        label: 'Warmth',
                        val: warmth,
                        dec: () => setWarmth((v) => Math.max(-40, v - 10)),
                        inc: () => setWarmth((v) => Math.min(40, v + 10)),
                      },
                      {
                        label: 'Vignette',
                        val: vignette,
                        dec: () => setVignette((v) => Math.max(0, v - 15)),
                        inc: () => setVignette((v) => Math.min(60, v + 15)),
                      },
                    ].map((ctl) => (
                      <View key={ctl.label} style={styles.adjustRow}>
                        <Text style={styles.adjustLabel}>{ctl.label}</Text>
                        <View style={styles.stepper}>
                          <Pressable onPress={ctl.dec} style={styles.stepBtn}>
                            <Minus size={14} color="#FFFFFF" />
                          </Pressable>
                          <Text style={styles.stepVal}>{ctl.val}</Text>
                          <Pressable onPress={ctl.inc} style={styles.stepBtn}>
                            <Plus size={14} color="#FFFFFF" />
                          </Pressable>
                        </View>
                      </View>
                    ))}
                  </View>
                ) : null}

                {tool === 'text' ? (
                  <View style={{ gap: 10 }}>
                    {mode === 'text' ? (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ gap: 8 }}
                      >
                        {TEXT_BG_STYLES.map((bg) => (
                          <Pressable
                            key={bg.key}
                            onPress={() => setTextBgKey(bg.key)}
                            style={[
                              styles.bgChoice,
                              { backgroundColor: bg.color },
                              textBgKey === bg.key && {
                                borderColor: '#FFFFFF',
                                borderWidth: 2,
                              },
                            ]}
                          >
                            <Text style={styles.bgChoiceText}>{bg.label}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    ) : (
                      <>
                        <TextInput
                          value={overlayText}
                          onChangeText={setOverlayText}
                          placeholder="Add overlay text on your story..."
                          placeholderTextColor="#94A3B8"
                          style={styles.darkTextInput}
                          maxLength={90}
                        />
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                        >
                          {COLOR_SWATCHES.map((sw) => (
                            <Pressable
                              key={sw}
                              onPress={() => setOverlayColor(sw)}
                              style={[
                                styles.colorDot,
                                { backgroundColor: sw },
                                overlayColor === sw && {
                                  borderWidth: 2.5,
                                  borderColor: colors.brand,
                                },
                              ]}
                            />
                          ))}
                        </ScrollView>
                        <View style={styles.inlineOptionRow}>
                          {(['none', 'solid', 'glass', 'warm'] as const).map((b) => (
                            <Pressable
                              key={b}
                              onPress={() => setOverlayBg(b)}
                              style={[
                                styles.miniChip,
                                overlayBg === b && {
                                  backgroundColor: colors.brand,
                                  borderColor: colors.brand,
                                },
                              ]}
                            >
                              <Text style={styles.miniChipText}>
                                {b.charAt(0).toUpperCase() + b.slice(1)}
                              </Text>
                            </Pressable>
                          ))}
                          {(['top', 'center', 'bottom'] as const).map((pos) => (
                            <Pressable
                              key={pos}
                              onPress={() => setOverlayPos(pos)}
                              style={[
                                styles.miniChip,
                                overlayPos === pos && {
                                  backgroundColor: '#334155',
                                  borderColor: '#FFFFFF',
                                },
                              ]}
                            >
                              <Text style={styles.miniChipText}>
                                {pos.toUpperCase()}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </>
                    )}
                    <View style={styles.inlineOptionRow}>
                      {FONT_OPTIONS.map((f) => (
                        <Pressable
                          key={f.key}
                          onPress={() => setOverlayFont(f.key)}
                          style={[
                            styles.miniChip,
                            overlayFont === f.key && {
                              backgroundColor: colors.brand,
                              borderColor: colors.brand,
                            },
                          ]}
                        >
                          <Text style={styles.miniChipText}>{f.label}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* ─────────── STEP 3: REVIEW & SHARE ─────────── */}
          {step === 'publish' ? (
            <ScrollView contentContainerStyle={styles.publishContent}>
              <View
                style={[
                  styles.previewSummary,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.miniPreview,
                    { backgroundColor: mode === 'text' ? cardBgColor : '#0B1220' },
                  ]}
                >
                  {mode === 'media' && picked ? (
                    <Image
                      source={{ uri: picked.uri }}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={styles.miniPreviewText} numberOfLines={3}>
                      {textCardBody}
                    </Text>
                  )}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.summaryTitle, { color: colors.text }]}>
                    {mode === 'text'
                      ? 'Text Huddle Ready'
                      : picked?.mediaType === 'video'
                        ? 'Video Huddle Ready'
                        : 'Photo Huddle Ready'}
                  </Text>
                  <Text style={[styles.summaryMeta, { color: colors.muted }]}>
                    {mode === 'media'
                      ? `Filter: ${activeFilter.label} · Effect: ${activeEffect.label}`
                      : `Theme: ${textBgKey}`}
                  </Text>
                  <Text style={[styles.summaryMeta, { color: colors.brand }]}>
                    Visible for 24 hours
                  </Text>
                </View>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>Caption</Text>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="Write a caption for your huddle..."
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
                maxLength={220}
              />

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

              <Text style={[styles.fieldLabel, { color: colors.text }]}>Audience</Text>
              <View style={styles.privacyRow}>
                {(
                  [
                    { key: 'public', label: 'Public' },
                    { key: 'followers', label: 'Followers' },
                    { key: 'team_only', label: 'Team Only' },
                  ] as const
                ).map((opt) => {
                  const active = privacy === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setPrivacy(opt.key)}
                      style={[
                        styles.privacyBtn,
                        {
                          backgroundColor: active ? colors.brandSoft : colors.surface,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Users
                        size={14}
                        color={active ? colors.brand : colors.muted}
                      />
                      <Text
                        style={[
                          styles.privacyText,
                          { color: active ? colors.brand : colors.textBody },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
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
                    <Text style={styles.publishBtnText}>Share Huddle</Text>
                  </>
                )}
              </Pressable>

              <Pressable
                disabled={submitting}
                onPress={async () => {
                  const next = await saveHuddleDraft({
                    id: `draft_${Date.now()}`,
                    savedAt: new Date().toISOString(),
                    mode,
                    uri: picked?.uri,
                    mediaType: picked?.mediaType,
                    textCardBody,
                    textBgKey,
                    caption,
                    overlayText,
                    sport,
                    privacy,
                    shape: mediaShape,
                    entityMentions,
                    interactiveStickers,
                  });
                  setDrafts(next);
                  onClose();
                }}
                style={{
                  marginTop: 10,
                  paddingVertical: 12,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.text, fontSize: 13.5, fontWeight: '700' }}>
                  Save as Draft
                </Text>
              </Pressable>
            </ScrollView>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>

      <HuddleStickersModal
        visible={stickersOpen}
        onClose={() => setStickersOpen(false)}
        onAddMention={(m) =>
          setEntityMentions((prev) =>
            prev.some((x) => x.entityType === m.entityType && x.entityId === m.entityId)
              ? prev
              : [...prev, m]
          )
        }
        onAddSticker={(s) => setInteractiveStickers((prev) => [...prev, s])}
      />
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
  canvasWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  storyCanvas: {
    width: '100%',
    height: '100%',
    maxWidth: 380,
    borderRadius: 18,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  videoPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  videoPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  textCardInput: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 32,
    paddingHorizontal: 24,
    width: '100%',
    minHeight: 120,
  },
  overlayAnchor: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  overlayPreviewText: {
    fontSize: 20,
    textAlign: 'center',
  },
  canvasQuickBtns: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  canvasBtn: {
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
  toolTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  toolTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  toolTabText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },
  presetRow: {
    gap: 10,
    paddingVertical: 2,
  },
  presetItem: {
    alignItems: 'center',
    gap: 4,
  },
  presetSwatch: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  presetLabel: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  effectChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  effectChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  adjustGrid: {
    gap: 8,
  },
  adjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  adjustLabel: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    width: 32,
    textAlign: 'center',
  },
  darkTextInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 12,
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  inlineOptionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  miniChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  bgChoice: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  bgChoiceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  publishContent: {
    padding: 16,
    gap: 14,
  },
  previewSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  miniPreview: {
    width: 68,
    height: 96,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  miniPreviewText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  summaryMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  captionInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  pubChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  pubChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  privacyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  privacyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  privacyText: {
    fontSize: 12,
    fontWeight: '700',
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
});
