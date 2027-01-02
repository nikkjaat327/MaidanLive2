import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  type AppStateStatus,
  Easing,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio, AVPlaybackStatus, ResizeMode, Video } from 'expo-av';
import { router } from 'expo-router';
import {
  AtSign,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  MoreHorizontal,
  RefreshCw,
  Send,
  Settings,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { extractApiError, resolveApiMediaUrl } from '../../api/client';
import {
  communityApi,
  type HuddleGroup,
  type HuddleItem,
  type HuddleReactionSummary,
} from '../../services/communityApi';
import { usePreferences } from '../../context/PreferencesContext';
import { useLanguage } from '../../context/LanguageContext';
import { useStorySettings } from '../../context/StorySettingsContext';
import { TeamAvatar } from '../home/TeamAvatar';
import { formatRelativeTime } from './CommunityPostCard';
import { triggerLightHaptic, triggerSuccessHaptic } from '../../utils/haptics';
import { COLORS } from '../../theme/colors';

const HUDDLE_BG_COLOR_MAP: Record<string, string> = {
  orange: '#C2410C',
  slate: '#1E293B',
  emerald: '#065F46',
  crimson: '#991B1B',
};

const QUICK_REACTIONS = ['❤️', '🔥', '👏', '😂', '😮', '🏏'] as const;
const DEFAULT_IMAGE_DURATION_MS = 6000;
const MIN_VIDEO_DURATION_MS = 3000;
const MAX_VIDEO_DURATION_MS = 60000;

function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  return /^https?:\/\/\S+$/i.test(raw.trim());
}

interface ReactionBurst {
  id: string;
  emoji: string;
  xOffset: number;
  anim: Animated.Value;
}

export interface HuddleStoryViewerModalProps {
  visible: boolean;
  groups: HuddleGroup[];
  standaloneGroup: HuddleGroup | null;
  initialGroupIdx: number | null;
  initialItemIdx?: number;
  currentUserId?: string | null;
  isDark: boolean;
  externalPaused?: boolean;
  onClose: () => void;
  onDeleteHuddle: (huddleId: string) => void | Promise<void>;
  onOpenViewers: (huddle: HuddleItem) => void;
  onShareHuddle: (group: HuddleGroup, huddle: HuddleItem) => void;
  onRefetchHuddles: () => void;
  onNotice: (type: 'ok' | 'err', message: string) => void;
}

export const HuddleStoryViewerModal = React.memo(function HuddleStoryViewerModal({
  visible,
  groups,
  standaloneGroup,
  initialGroupIdx,
  initialItemIdx = 0,
  currentUserId,
  isDark,
  externalPaused = false,
  onClose,
  onDeleteHuddle,
  onOpenViewers,
  onShareHuddle,
  onRefetchHuddles,
  onNotice,
}: HuddleStoryViewerModalProps) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const { dataSaver } = usePreferences();
  const { tr } = useLanguage();
  const { settings: storySettings, refresh: refreshStorySettings } = useStorySettings();

  // Internal playback indices so switching slides/users never re-renders the parent feed
  const [groupIdx, setGroupIdx] = useState<number>(0);
  const [itemIdx, setItemIdx] = useState<number>(0);
  const [mediaStatus, setMediaStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [mediaRetryKey, setMediaRetryKey] = useState(0);
  const [muted, setMuted] = useState(storySettings.defaultMuted);
  const [isHolding, setIsHolding] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [appActive, setAppActive] = useState(true);
  const [stageWidth, setStageWidth] = useState(360);
  const [segWidth, setSegWidth] = useState(120);

  // Interactive sticker, reaction & reply state
  const [stickerReply, setStickerReply] = useState('');
  const [stickerReplyBusy, setStickerReplyBusy] = useState(false);
  const [voteBusyId, setVoteBusyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [reactBusyEmoji, setReactBusyEmoji] = useState<string | null>(null);
  const [muteBusy, setMuteBusy] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [mentionBusyKey, setMentionBusyKey] = useState<string | null>(null);
  const [reactionOverride, setReactionOverride] = useState<Record<string, HuddleReactionSummary[]>>({});
  const [huddlePatchMap, setHuddlePatchMap] = useState<Record<string, Partial<HuddleItem>>>({});
  const [mutedAuthorMap, setMutedAuthorMap] = useState<Record<string, boolean>>({});
  const [bursts, setBursts] = useState<ReactionBurst[]>([]);

  // Monotonic session token prevents stale async callbacks from affecting a reopened story
  const sessionIdRef = useRef(0);
  const closingRef = useRef(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasHoldingRef = useRef(false);
  const gestureAxisRef = useRef<'none' | 'vertical' | 'horizontal'>('none');
  const videoRef = useRef<Video | null>(null);
  const customAudioSoundRef = useRef<Audio.Sound | null>(null);
  const inputRef = useRef<TextInput | null>(null);

  // Native-driver animated values (zero JS re-renders during playback/drag)
  const dragY = useRef(new Animated.Value(0)).current;
  const openOpacity = useRef(new Animated.Value(0)).current;
  const groupSlideX = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Exact duration/progress refs for lossless pause & resume
  const durationMsRef = useRef<number>(DEFAULT_IMAGE_DURATION_MS);
  const savedFractionRef = useRef<number>(0);
  const segmentRunningRef = useRef(false);
  const currentProgressRef = useRef<number>(0);

  useEffect(() => {
    const id = progressAnim.addListener(({ value }) => {
      currentProgressRef.current = value;
    });
    return () => progressAnim.removeListener(id);
  }, [progressAnim]);

  const activeGroup: HuddleGroup | null = useMemo(() => {
    if (!visible) return null;
    if (standaloneGroup) return standaloneGroup;
    if (groupIdx < 0 || groupIdx >= groups.length) return null;
    return groups[groupIdx] || null;
  }, [visible, standaloneGroup, groups, groupIdx]);

  const rawActiveHuddle: HuddleItem | null =
    activeGroup?.items?.[itemIdx] || activeGroup?.items?.[0] || null;

  const activeHuddle: HuddleItem | null = useMemo(() => {
    if (!rawActiveHuddle) return null;
    const patch = huddlePatchMap[rawActiveHuddle.id];
    const overrideReactions = reactionOverride[rawActiveHuddle.id];
    if (!patch && !overrideReactions) return rawActiveHuddle;
    return {
      ...rawActiveHuddle,
      ...(patch || {}),
      reactions: overrideReactions ?? patch?.reactions ?? rawActiveHuddle.reactions,
    };
  }, [rawActiveHuddle, huddlePatchMap, reactionOverride]);

  const isOwnStory = Boolean(
    activeGroup?.isOwn ||
      (currentUserId && activeHuddle?.authorUserId === currentUserId)
  );

  const isAuthorMuted = activeGroup?.author?.id
    ? mutedAuthorMap[activeGroup.author.id] ?? Boolean(activeGroup.isMuted)
    : false;

  const shouldPause =
    !visible ||
    !appActive ||
    mediaStatus !== 'ready' ||
    isHolding ||
    isTyping ||
    mentionsOpen ||
    moreMenuOpen ||
    externalPaused;

  const shouldPauseProgress = shouldPause || !storySettings.autoPlayNextSlide;

  // Refs holding latest values so PanResponder never hits stale closures
  const stateRef = useRef({
    visible,
    groupIdx,
    itemIdx,
    groups,
    standaloneGroup,
    currentUserId,
    screenW,
    screenH,
    isOverlayOpen: false,
  });
  stateRef.current = {
    visible,
    groupIdx,
    itemIdx,
    groups,
    standaloneGroup,
    currentUserId,
    screenW,
    screenH,
    isOverlayOpen: mentionsOpen || moreMenuOpen || externalPaused || isTyping,
  };

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const stopAllAnimations = useCallback(() => {
    dragY.stopAnimation();
    openOpacity.stopAnimation();
    groupSlideX.stopAnimation();
    progressAnim.stopAnimation();
    segmentRunningRef.current = false;
  }, [dragY, openOpacity, groupSlideX, progressAnim]);

  const resetForOpen = useCallback(
    (nextGroupIdx: number, nextItemIdx: number) => {
      sessionIdRef.current += 1;
      closingRef.current = false;
      clearHoldTimer();
      stopAllAnimations();
      wasHoldingRef.current = false;
      gestureAxisRef.current = 'none';
      savedFractionRef.current = 0;
      currentProgressRef.current = 0;
      durationMsRef.current = DEFAULT_IMAGE_DURATION_MS;

      setGroupIdx(Math.max(0, nextGroupIdx));
      setItemIdx(Math.max(0, nextItemIdx));
      setMediaStatus('loading');
      setMediaRetryKey((k) => k + 1);
      setIsHolding(false);
      setIsTyping(false);
      setMentionsOpen(false);
      setMoreMenuOpen(false);
      setMuted(storySettings.defaultMuted);
      setStickerReply('');
      setReplyText('');
      setBursts([]);

      progressAnim.setValue(0);
      groupSlideX.setValue(0);
      dragY.setValue(24);
      openOpacity.setValue(0);

      Animated.parallel([
        Animated.timing(openOpacity, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(dragY, {
          toValue: 0,
          damping: 22,
          stiffness: 260,
          mass: 0.8,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [clearHoldTimer, stopAllAnimations, progressAnim, groupSlideX, dragY, openOpacity]
  );

  // Trigger clean open reset whenever modal transitions to visible
  useEffect(() => {
    if (!visible) {
      sessionIdRef.current += 1;
      closingRef.current = false;
      clearHoldTimer();
      stopAllAnimations();
      setIsHolding(false);
      setIsTyping(false);
      setMentionsOpen(false);
      setMoreMenuOpen(false);
      setBursts([]);
      return;
    }
    setReactionOverride({});
    setHuddlePatchMap({});
    setMutedAuthorMap({});
    const startGroup = standaloneGroup ? 0 : Math.max(0, initialGroupIdx ?? 0);
    resetForOpen(startGroup, Math.max(0, initialItemIdx));
    // Ensure iOS plays audio cleanly on unmuted stories
    void Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialGroupIdx, initialItemIdx, standaloneGroup]);

  // AppState listener — automatically pause playback when app moves to background
  useEffect(() => {
    if (!visible) return;
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      setAppActive(nextState === 'active');
    });
    return () => sub.remove();
  }, [visible]);

  // Synchronized custom user audio / voiceover playback for video stories
  useEffect(() => {
    let cancelled = false;
    const unload = async () => {
      const s = customAudioSoundRef.current;
      customAudioSoundRef.current = null;
      if (s) {
        await s.stopAsync().catch(() => {});
        await s.unloadAsync().catch(() => {});
      }
    };
    const audioUrl = activeHuddle?.audioUrl
      ? resolveApiMediaUrl(activeHuddle.audioUrl)
      : '';
    if (!visible || !audioUrl) {
      void unload();
      return;
    }
    void (async () => {
      await unload();
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: audioUrl },
          {
            shouldPlay: !shouldPause && !muted,
            isMuted: muted,
            isLooping: true,
          },
        );
        if (cancelled) {
          await sound.unloadAsync().catch(() => {});
          return;
        }
        customAudioSoundRef.current = sound;
      } catch {
        // ignore audio decode/network failure
      }
    })();
    return () => {
      cancelled = true;
      void unload();
    };
  }, [visible, activeHuddle?.id, activeHuddle?.audioUrl]);

  useEffect(() => {
    const s = customAudioSoundRef.current;
    if (!s) return;
    void s.setIsMutedAsync(muted).catch(() => {});
    if (shouldPause || muted) {
      void s.pauseAsync().catch(() => {});
    } else {
      void s.playAsync().catch(() => {});
    }
  }, [muted, shouldPause]);

  // Animated close that waits for { finished: true } so there is zero snap-back flash
  const performAnimatedClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    sessionIdRef.current += 1;
    clearHoldTimer();
    stopAllAnimations();
    setIsHolding(false);
    setIsTyping(false);
    setMentionsOpen(false);
    setMoreMenuOpen(false);

    const dismissTargetY = Math.max(600, stateRef.current.screenH + 40);
    Animated.parallel([
      Animated.timing(dragY, {
        toValue: dismissTargetY,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(openOpacity, {
        toValue: 0,
        duration: 170,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished) {
        closingRef.current = false;
        return;
      }
      void videoRef.current?.unloadAsync().catch(() => {});
      dragY.setValue(0);
      groupSlideX.setValue(0);
      progressAnim.setValue(0);
      savedFractionRef.current = 0;
      currentProgressRef.current = 0;
      closingRef.current = false;
      onClose();
    });
  }, [clearHoldTimer, stopAllAnimations, dragY, openOpacity, groupSlideX, progressAnim, onClose]);

  const performAnimatedCloseRef = useRef(performAnimatedClose);
  performAnimatedCloseRef.current = performAnimatedClose;

  // Find adjacent non-empty peer story group index
  const findAdjacentGroup = useCallback((fromIdx: number, direction: 1 | -1): number | null => {
    const { groups: list, standaloneGroup: solo, currentUserId: uid } = stateRef.current;
    if (solo || list.length === 0) return null;
    for (let i = fromIdx + direction; i >= 0 && i < list.length; i += direction) {
      const candidate = list[i];
      if (!candidate?.items?.length) continue;
      if (uid && candidate.author?.id === uid) continue;
      return i;
    }
    return null;
  }, []);

  const transitionToGroup = useCallback(
    (targetIdx: number, targetItemIdx: number, direction: 1 | -1) => {
      const { screenW: w } = stateRef.current;
      stopAllAnimations();
      clearHoldTimer();
      setIsHolding(false);
      setMentionsOpen(false);
      setStickerReply('');

      const sessionAtStart = sessionIdRef.current;
      Animated.timing(groupSlideX, {
        toValue: direction === 1 ? -w : w,
        duration: 150,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished || sessionIdRef.current !== sessionAtStart) return;
        triggerLightHaptic();
        savedFractionRef.current = 0;
        currentProgressRef.current = 0;
        progressAnim.setValue(0);
        setGroupIdx(targetIdx);
        setItemIdx(targetItemIdx);
        setMediaStatus('loading');
        setMediaRetryKey((k) => k + 1);
        groupSlideX.setValue(direction === 1 ? w : -w);
        Animated.spring(groupSlideX, {
          toValue: 0,
          damping: 22,
          stiffness: 280,
          mass: 0.75,
          useNativeDriver: true,
        }).start();
      });
    },
    [stopAllAnimations, clearHoldTimer, groupSlideX, progressAnim]
  );

  const advanceSlide = useCallback(() => {
    if (!activeGroup) {
      performAnimatedClose();
      return;
    }
    if (itemIdx < activeGroup.items.length - 1) {
      savedFractionRef.current = 0;
      currentProgressRef.current = 0;
      progressAnim.stopAnimation();
      progressAnim.setValue(0);
      setMediaStatus('loading');
      setMediaRetryKey((k) => k + 1);
      setItemIdx((i) => i + 1);
      return;
    }
    const nextGroupIdx = findAdjacentGroup(groupIdx, 1);
    if (nextGroupIdx !== null) {
      transitionToGroup(nextGroupIdx, 0, 1);
      return;
    }
    performAnimatedClose();
  }, [activeGroup, itemIdx, groupIdx, findAdjacentGroup, transitionToGroup, performAnimatedClose, progressAnim]);

  const goPrevSlide = useCallback(() => {
    if (!activeGroup) {
      performAnimatedClose();
      return;
    }
    if (itemIdx > 0) {
      savedFractionRef.current = 0;
      currentProgressRef.current = 0;
      progressAnim.stopAnimation();
      progressAnim.setValue(0);
      setMediaStatus('loading');
      setMediaRetryKey((k) => k + 1);
      setItemIdx((i) => i - 1);
      return;
    }
    const prevGroupIdx = findAdjacentGroup(groupIdx, -1);
    if (prevGroupIdx !== null) {
      const prevLen = groups[prevGroupIdx]?.items?.length || 1;
      transitionToGroup(prevGroupIdx, Math.max(0, prevLen - 1), -1);
      return;
    }
    savedFractionRef.current = 0;
    currentProgressRef.current = 0;
    progressAnim.setValue(0);
    void videoRef.current?.setPositionAsync(0).catch(() => {});
  }, [activeGroup, itemIdx, groupIdx, groups, findAdjacentGroup, transitionToGroup, performAnimatedClose, progressAnim]);

  const transitionToGroupRef = useRef(transitionToGroup);
  transitionToGroupRef.current = transitionToGroup;
  const findAdjacentGroupRef = useRef(findAdjacentGroup);
  findAdjacentGroupRef.current = findAdjacentGroup;
  const advanceSlideRef = useRef(advanceSlide);
  advanceSlideRef.current = advanceSlide;

  // Reset per-slide media status, view ping, and next-slide prefetch
  useEffect(() => {
    if (!visible || !activeHuddle) return;
    const sessionAtStart = sessionIdRef.current;
    savedFractionRef.current = 0;
    currentProgressRef.current = 0;
    progressAnim.stopAnimation();
    progressAnim.setValue(0);
    setMentionsOpen(false);
    setStickerReply('');

    const fallbackDuration =
      activeHuddle.mediaType === 'video'
        ? Math.min(
            MAX_VIDEO_DURATION_MS,
            Math.max(MIN_VIDEO_DURATION_MS, (activeHuddle.durationSeconds || 10) * 1000)
          )
        : DEFAULT_IMAGE_DURATION_MS;
    durationMsRef.current = fallbackDuration;

    if (activeHuddle.mediaType === 'text') {
      setMediaStatus('ready');
    } else {
      setMediaStatus('loading');
    }

    if (currentUserId && activeHuddle.id) {
      void communityApi.viewHuddle(activeHuddle.id).catch(() => {});
    }

    // Preload next image/thumbnail when Data Saver is off
    if (!dataSaver && activeGroup) {
      const nextInGroup = activeGroup.items[itemIdx + 1];
      const nextGroupIdx = !nextInGroup ? findAdjacentGroupRef.current(groupIdx, 1) : null;
      const candidate =
        nextInGroup || (nextGroupIdx !== null ? groups[nextGroupIdx]?.items?.[0] : null);
      if (candidate && candidate.mediaType !== 'text') {
        const rawUrl =
          candidate.mediaType === 'video' ? candidate.thumbnailUrl : candidate.mediaUrl;
        const resolved = rawUrl ? resolveApiMediaUrl(rawUrl) || rawUrl : '';
        if (resolved && /^https?:\/\//i.test(resolved) && sessionIdRef.current === sessionAtStart) {
          void Image.prefetch(resolved).catch(() => {});
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, activeHuddle?.id, mediaRetryKey, dataSaver]);

  // 60fps native-driver progress animation synced to pause/resume & real duration
  useEffect(() => {
    if (!visible || !activeHuddle) return;

    if (shouldPauseProgress) {
      if (segmentRunningRef.current) {
        progressAnim.stopAnimation((val) => {
          savedFractionRef.current = Math.min(0.999, Math.max(0, val));
          currentProgressRef.current = savedFractionRef.current;
        });
        segmentRunningRef.current = false;
      }
      return;
    }

    const sessionAtStart = sessionIdRef.current;
    const startFrac = Math.min(0.995, Math.max(0, savedFractionRef.current));
    const remainingMs = Math.max(250, Math.round(durationMsRef.current * (1 - startFrac)));

    progressAnim.setValue(startFrac);
    segmentRunningRef.current = true;

    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: remainingMs,
      easing: Easing.linear,
      useNativeDriver: true,
    });

    anim.start(({ finished }) => {
      if (!finished) return;
      segmentRunningRef.current = false;
      if (sessionIdRef.current !== sessionAtStart) return;
      savedFractionRef.current = 0;
      currentProgressRef.current = 0;
      advanceSlideRef.current();
    });

    return () => {
      if (segmentRunningRef.current) {
        progressAnim.stopAnimation((val) => {
          savedFractionRef.current = Math.min(0.999, Math.max(0, val));
          currentProgressRef.current = savedFractionRef.current;
        });
        segmentRunningRef.current = false;
      }
    };
  }, [visible, activeHuddle?.id, shouldPauseProgress, mediaRetryKey, progressAnim]);

  // Clean unmount safety
  useEffect(() => {
    return () => {
      clearHoldTimer();
      stopAllAnimations();
      void videoRef.current?.unloadAsync().catch(() => {});
    };
  }, [clearHoldTimer, stopAllAnimations]);

  // Gesture arbiter: cleanly splits vertical swipe-down dismiss vs horizontal group slide
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => {
        if (stateRef.current.isOverlayOpen || closingRef.current) return false;
        const absX = Math.abs(gs.dx);
        const absY = Math.abs(gs.dy);
        if (gs.dy > 8 && absY > absX * 1.25) {
          gestureAxisRef.current = 'vertical';
          return true;
        }
        if (absX > 10 && absX > absY * 1.25) {
          gestureAxisRef.current = 'horizontal';
          return true;
        }
        return false;
      },
      onPanResponderGrant: () => {
        clearHoldTimer();
        wasHoldingRef.current = false;
        setIsHolding(false);
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gs) => {
        if (gestureAxisRef.current === 'vertical') {
          if (gs.dy >= 0) {
            dragY.setValue(gs.dy);
          } else {
            dragY.setValue(gs.dy * 0.12);
          }
        } else if (gestureAxisRef.current === 'horizontal') {
          const direction: 1 | -1 = gs.dx < 0 ? 1 : -1;
          const hasNext = findAdjacentGroupRef.current(stateRef.current.groupIdx, direction) !== null;
          // Rubber-band resistance when at the first/last user boundary
          groupSlideX.setValue(hasNext ? gs.dx : gs.dx * 0.25);
        }
      },
      onPanResponderRelease: (_, gs) => {
        const axis = gestureAxisRef.current;
        gestureAxisRef.current = 'none';
        if (axis === 'vertical') {
          if (gs.dy > 115 || gs.vy > 0.85) {
            performAnimatedCloseRef.current();
          } else {
            Animated.spring(dragY, {
              toValue: 0,
              damping: 20,
              stiffness: 260,
              mass: 0.8,
              useNativeDriver: true,
            }).start();
          }
          return;
        }
        if (axis === 'horizontal') {
          const threshold = stateRef.current.screenW * 0.22;
          if (gs.dx < -threshold || gs.vx < -0.65) {
            const nextIdx = findAdjacentGroupRef.current(stateRef.current.groupIdx, 1);
            if (nextIdx !== null) {
              transitionToGroupRef.current(nextIdx, 0, 1);
              return;
            }
          } else if (gs.dx > threshold || gs.vx > 0.65) {
            const prevIdx = findAdjacentGroupRef.current(stateRef.current.groupIdx, -1);
            if (prevIdx !== null) {
              const prevLen = stateRef.current.groups[prevIdx]?.items?.length || 1;
              transitionToGroupRef.current(prevIdx, Math.max(0, prevLen - 1), -1);
              return;
            }
          }
          Animated.spring(groupSlideX, {
            toValue: 0,
            damping: 22,
            stiffness: 280,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        gestureAxisRef.current = 'none';
        Animated.parallel([
          Animated.spring(dragY, { toValue: 0, useNativeDriver: true }),
          Animated.spring(groupSlideX, { toValue: 0, useNativeDriver: true }),
        ]).start();
      },
    })
  ).current;

  // Derived native transforms for smooth backdrop reveal + card scale + tilt
  const backdropOpacity = useMemo(
    () =>
      Animated.multiply(
        openOpacity,
        dragY.interpolate({
          inputRange: [0, Math.max(280, screenH * 0.55)],
          outputRange: [1, 0.08],
          extrapolate: 'clamp',
        })
      ),
    [openOpacity, dragY, screenH]
  );

  const cardScale = useMemo(
    () =>
      dragY.interpolate({
        inputRange: [0, Math.max(300, screenH * 0.6)],
        outputRange: [1, 0.91],
        extrapolate: 'clamp',
      }),
    [dragY, screenH]
  );

  const cardRotate = useMemo(
    () =>
      groupSlideX.interpolate({
        inputRange: [-screenW, 0, screenW],
        outputRange: ['-6deg', '0deg', '6deg'],
        extrapolate: 'clamp',
      }),
    [groupSlideX, screenW]
  );

  // Trigger floating emoji burst animation
  const spawnBurst = useCallback((emoji: string) => {
    const burstId = `${Date.now()}-${Math.random()}`;
    const anim = new Animated.Value(0);
    const xOffset = (Math.random() - 0.5) * 90;
    setBursts((prev) => [...prev.slice(-5), { id: burstId, emoji, xOffset, anim }]);
    Animated.timing(anim, {
      toValue: 1,
      duration: 850,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burstId));
    });
  }, []);

  // Persisted emoji reaction handler
  const handleReactToStory = useCallback(
    async (emoji: string) => {
      if (!activeHuddle) return;
      if (!currentUserId) {
        onNotice('err', tr('Please sign in to react to stories.', 'रिएक्ट करने के लिए साइन इन करें।'));
        return;
      }
      if (!storySettings.enableEmojiReactions) {
        onNotice('err', tr('Emoji reactions are turned off in Story Settings.', 'स्टोरी सेटिंग्स में रिएक्शन बंद हैं।'));
        return;
      }
      triggerLightHaptic();
      setReactBusyEmoji(emoji);
      try {
        const res = await communityApi.reactToHuddle(activeHuddle.id, emoji);
        setReactionOverride((prev) => ({
          ...prev,
          [activeHuddle.id]: res.reactions,
        }));
        if (res.reactedByMe) {
          spawnBurst(emoji);
        }
        onRefetchHuddles();
      } catch (err) {
        onNotice('err', extractApiError(err, tr('Could not react to story.', 'रिएक्शन नहीं हो सका।')));
      } finally {
        setReactBusyEmoji(null);
      }
    },
    [activeHuddle, currentUserId, storySettings.enableEmojiReactions, spawnBurst, onNotice, onRefetchHuddles, tr]
  );

  // Persisted story reply handler
  const handleSendStoryReply = useCallback(
    async (text: string) => {
      if (!activeHuddle) return;
      if (!currentUserId) {
        onNotice('err', tr('Please sign in to reply to stories.', 'जवाब देने के लिए साइन इन करें।'));
        return;
      }
      const trimmed = text.trim();
      if (!trimmed) return;
      if (activeHuddle.canReply === false || !storySettings.enableReplies) {
        onNotice('err', tr('Replies are turned off for this story.', 'इस स्टोरी पर जवाब बंद हैं।'));
        return;
      }
      setReplyBusy(true);
      try {
        await communityApi.replyToHuddle(activeHuddle.id, trimmed);
        setReplyText('');
        inputRef.current?.blur();
        triggerSuccessHaptic();
        onNotice('ok', tr('Reply sent!', 'जवाब भेजा गया!'));
      } catch (err) {
        onNotice('err', extractApiError(err, tr('Could not send reply.', 'जवाब नहीं भेजा जा सका।')));
      } finally {
        setReplyBusy(false);
      }
    },
    [activeHuddle, currentUserId, storySettings.enableReplies, onNotice, tr]
  );

  const handleToggleMuteAuthor = useCallback(async () => {
    if (!activeGroup?.author?.id) return;
    if (!currentUserId) {
      onNotice('err', tr('Please sign in first.', 'पहले साइन इन करें।'));
      return;
    }
    const authorId = activeGroup.author.id;
    const nextMuted = !isAuthorMuted;
    setMuteBusy(true);
    try {
      const res = await communityApi.toggleMuteStoryAuthor(authorId, nextMuted);
      setMutedAuthorMap((prev) => ({ ...prev, [authorId]: res.muted }));
      setMoreMenuOpen(false);
      onNotice(
        'ok',
        res.muted
          ? tr('Creator stories muted', 'क्रिएटर की स्टोरी म्यूट की गई')
          : tr('Creator stories unmuted', 'क्रिएटर की स्टोरी अनम्यूट की गई')
      );
      void refreshStorySettings();
      onRefetchHuddles();
    } catch (err) {
      onNotice('err', extractApiError(err, tr('Could not update mute setting.', 'म्यूट सेटिंग अपडेट नहीं हो सकी।')));
    } finally {
      setMuteBusy(false);
    }
  }, [activeGroup?.author?.id, currentUserId, isAuthorMuted, onNotice, refreshStorySettings, onRefetchHuddles, tr]);

  const handleReportStory = useCallback(async () => {
    if (!activeHuddle) return;
    if (!currentUserId) {
      onNotice('err', tr('Please sign in to report stories.', 'रिपोर्ट करने के लिए साइन इन करें।'));
      return;
    }
    setReportBusy(true);
    try {
      await communityApi.submitContentReport({
        targetType: 'huddle',
        targetId: activeHuddle.id,
        reason: 'inappropriate',
        details: 'Reported from story viewer',
      });
      setMoreMenuOpen(false);
      triggerSuccessHaptic();
      onNotice('ok', tr('Report submitted. Thank you!', 'रिपोर्ट भेजी गई। धन्यवाद!'));
    } catch (err) {
      onNotice('err', extractApiError(err, tr('Could not submit report.', 'रिपोर्ट नहीं भेजी जा सकी।')));
    } finally {
      setReportBusy(false);
    }
  }, [activeHuddle, currentUserId, onNotice, tr]);

  const handleToggleMentionVisibility = useCallback(
    async (payload: {
      action?: 'hide_all' | 'show_all';
      targetKind?: 'user' | 'player' | 'entity';
      targetId?: string;
      entityType?: string;
      isVisible?: boolean;
      showMentionedPeople?: boolean;
    }) => {
      if (!activeHuddle || !isOwnStory) return;
      const busyKey = payload.action || `${payload.targetKind}:${payload.targetId}`;
      setMentionBusyKey(busyKey);
      try {
        const updated = await communityApi.updateHuddleMentionsVisibility(activeHuddle.id, payload);
        setHuddlePatchMap((prev) => ({
          ...prev,
          [activeHuddle.id]: {
            mentionedUsers: updated.mentionedUsers,
            entityMentions: updated.entityMentions,
            showMentionedPeople: updated.showMentionedPeople,
          },
        }));
        triggerLightHaptic();
        onNotice(
          'ok',
          tr('Mention visibility updated', 'मेंशन दृश्यता अपडेट हुई')
        );
        onRefetchHuddles();
      } catch (err) {
        onNotice('err', extractApiError(err, tr('Could not update mention visibility.', 'मेंशन दृश्यता अपडेट नहीं हो सकी।')));
      } finally {
        setMentionBusyKey(null);
      }
    },
    [activeHuddle, isOwnStory, onNotice, onRefetchHuddles, tr]
  );

  const handleVideoLoad = useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      if (typeof status.durationMillis === 'number' && status.durationMillis > 0) {
        durationMsRef.current = Math.min(
          MAX_VIDEO_DURATION_MS,
          Math.max(MIN_VIDEO_DURATION_MS, status.durationMillis)
        );
      }
      setMediaStatus('ready');
    },
    []
  );

  const handleVideoStatusUpdate = useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      if (
        status.didJustFinish &&
        !isHolding &&
        !mentionsOpen &&
        !moreMenuOpen &&
        !externalPaused &&
        storySettings.autoPlayNextSlide
      ) {
        advanceSlideRef.current();
      }
    },
    [isHolding, mentionsOpen, moreMenuOpen, externalPaused, storySettings.autoPlayNextSlide]
  );

  const handleRetryMedia = useCallback(() => {
    triggerLightHaptic();
    savedFractionRef.current = 0;
    currentProgressRef.current = 0;
    progressAnim.setValue(0);
    setMediaStatus('loading');
    setMediaRetryKey((k) => k + 1);
  }, [progressAnim]);

  if (!visible || !activeGroup || !activeHuddle) {
    return null;
  }

  const canSeePeople = isOwnStory || activeHuddle.showMentionedPeople !== false;
  const peopleMentions = canSeePeople
    ? (activeHuddle.mentionedUsers || []).filter(
        (u) => u && u.id && (u.name || u.username) && (isOwnStory || u.isVisible !== false)
      )
    : [];
  const entityMentions = (activeHuddle.entityMentions || []).filter(
    (em) => em && em.entityId && em.name && (isOwnStory || em.isVisible !== false)
  );
  const totalMentions = peopleMentions.length + entityMentions.length;

  const reactionSummaryMap = new Map<string, HuddleReactionSummary>();
  for (const r of activeHuddle.reactions || []) {
    if (r?.emoji) reactionSummaryMap.set(r.emoji, r);
  }
  const canReplyNow = activeHuddle.canReply !== false && storySettings.enableReplies;
  const canShareNow = activeHuddle.canShare !== false && storySettings.enableSharing;
  const isCloseFriendsStory = Boolean(
    activeHuddle.isCloseFriends || activeHuddle.privacy === 'close_friends'
  );
  const validLinkSticker =
    activeHuddle.linkSticker && isSafeHttpUrl(activeHuddle.linkSticker.url)
      ? activeHuddle.linkSticker
      : null;

  const mediaUri =
    activeHuddle.mediaType !== 'text'
      ? resolveApiMediaUrl(activeHuddle.mediaUrl) || activeHuddle.mediaUrl
      : '';
  const thumbUri =
    activeHuddle.thumbnailUrl
      ? resolveApiMediaUrl(activeHuddle.thumbnailUrl) || activeHuddle.thumbnailUrl
      : undefined;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={performAnimatedClose}
    >
      {/* Fading dark backdrop so the feed reveals smoothly when dragging down */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.backdrop,
          { opacity: backdropOpacity },
        ]}
      />

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.animatedRoot,
          {
            opacity: openOpacity,
            transform: [
              { translateY: dragY },
              { translateX: groupSlideX },
              { scale: cardScale },
              { rotate: cardRotate },
            ],
          },
        ]}
      >
        <SafeAreaView style={styles.safeRoot} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* Segmented 60fps native-driver progress bar */}
            {storySettings.showProgressBars ? (
              <View style={styles.progressRow}>
                {activeGroup.items.map((it, idx) => {
                  const isActive = idx === itemIdx;
                  const isDone = idx < itemIdx;
                  return (
                    <View
                      key={it.id}
                      onLayout={
                        isActive
                          ? (e) => {
                              const w = e.nativeEvent.layout.width;
                              if (w > 0) setSegWidth(w);
                            }
                          : undefined
                      }
                      style={styles.progressSeg}
                    >
                      {isDone ? (
                        <View style={[styles.progressFillFull, { backgroundColor: isCloseFriendsStory ? '#22C55E' : COLORS.brand }]} />
                      ) : isActive ? (
                        <Animated.View
                          style={[
                            styles.progressFillFull,
                            {
                              backgroundColor: isCloseFriendsStory ? '#22C55E' : COLORS.brand,
                              transform: [
                                {
                                  translateX: progressAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-segWidth / 2, 0],
                                  }),
                                },
                                { scaleX: progressAnim },
                              ],
                            },
                          ]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Top Author & Controls Header */}
            <View style={styles.topHeader}>
              {storySettings.showProfileHeader ? (
                <Pressable
                  onPress={() => {
                    const uid = activeGroup.author.id;
                    if (!uid) return;
                    performAnimatedClose();
                    router.push(`/users/${encodeURIComponent(uid)}` as never);
                  }}
                  style={styles.authorWrap}
                >
                  <TeamAvatar
                    name={activeGroup.author.name}
                    logoUrl={activeGroup.author.avatarUrl}
                    size={36}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.authorName} numberOfLines={1}>
                        {activeGroup.author.name}
                      </Text>
                      {isCloseFriendsStory ? (
                        <View style={styles.closeFriendsBadge}>
                          <Star size={10} color="#FFFFFF" fill="#FFFFFF" />
                          <Text style={styles.closeFriendsBadgeText}>
                            {tr('Close Friends', 'करीबी दोस्त')}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.authorMeta} numberOfLines={1}>
                      {formatRelativeTime(activeHuddle.createdAt)}
                      {activeHuddle.sportType ? ` · ${activeHuddle.sportType}` : ''}
                    </Text>
                  </View>
                </Pressable>
              ) : (
                <View style={{ flex: 1 }} />
              )}

              <View style={styles.headerActions}>
                {activeHuddle.mediaType === 'video' || Boolean(activeHuddle.audioUrl) ? (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setMuted((m) => !m);
                    }}
                    hitSlop={8}
                    accessibilityLabel={
                      muted
                        ? tr('Unmute story audio', 'स्टोरी ऑडियो अनम्यूट करें')
                        : tr('Mute story audio', 'स्टोरी ऑडियो म्यूट करें')
                    }
                    style={styles.headerIconBtn}
                  >
                    {muted ? (
                      <VolumeX size={19} color="#FFFFFF" />
                    ) : (
                      <Volume2 size={19} color="#FFFFFF" />
                    )}
                  </Pressable>
                ) : null}

                {currentUserId ? (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setMoreMenuOpen(true);
                    }}
                    hitSlop={8}
                    accessibilityLabel={tr('More story options', 'और विकल्प')}
                    style={styles.headerIconBtn}
                  >
                    <MoreHorizontal size={20} color="#FFFFFF" />
                  </Pressable>
                ) : null}

                {isOwnStory ? (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      void onDeleteHuddle(activeHuddle.id);
                    }}
                    hitSlop={8}
                    accessibilityLabel={tr('Delete huddle', 'हडल हटाएँ')}
                    style={styles.headerIconBtn}
                  >
                    <Trash2 size={19} color="#F87171" />
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={performAnimatedClose}
                  hitSlop={8}
                  accessibilityLabel={tr('Close story', 'स्टोरी बंद करें')}
                  style={styles.headerIconBtn}
                >
                  <X size={22} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>

            {/* Media Stage */}
            <Pressable
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0) setStageWidth(w);
              }}
              onPressIn={() => {
                if (mentionsOpen || isTyping) return;
                wasHoldingRef.current = false;
                clearHoldTimer();
                holdTimerRef.current = setTimeout(() => {
                  wasHoldingRef.current = true;
                  setIsHolding(true);
                }, 180);
              }}
              onPressOut={(e) => {
                clearHoldTimer();
                if (wasHoldingRef.current) {
                  wasHoldingRef.current = false;
                  setIsHolding(false);
                  return;
                }
                if (gestureAxisRef.current !== 'none' || mentionsOpen || isTyping) {
                  return;
                }
                const x = e.nativeEvent.locationX;
                const w = Math.max(1, stageWidth);
                if (x < w * 0.33) {
                  goPrevSlide();
                } else if (x > w * 0.67) {
                  advanceSlide();
                }
              }}
              style={styles.stage}
            >
              {activeHuddle.reshareMetadata?.authorName ? (
                <View style={styles.reshareTag}>
                  <Text style={styles.reshareTagText}>
                    Reshared from @{activeHuddle.reshareMetadata.authorName}
                  </Text>
                </View>
              ) : null}

              {isHolding || isTyping || !storySettings.autoPlayNextSlide ? (
                <View style={styles.pausedTag}>
                  <Text style={styles.pausedTagText}>
                    {isHolding || isTyping
                      ? tr('PAUSED', 'रोका गया')
                      : tr('MANUAL', 'मैन्युअल')}
                  </Text>
                </View>
              ) : null}

              {activeHuddle.mediaType === 'text' ? (
                <View
                  style={[
                    styles.textCardStage,
                    {
                      backgroundColor:
                        HUDDLE_BG_COLOR_MAP[activeHuddle.textCard?.bgStyle || ''] || '#1E293B',
                    },
                  ]}
                >
                  <Text style={styles.textCardCopy}>
                    {activeHuddle.textCard?.text || activeHuddle.caption}
                  </Text>
                </View>
              ) : activeHuddle.mediaType === 'video' ? (
                <View style={styles.mediaFill}>
                  {mediaStatus === 'error' ? (
                    <View style={styles.errorState}>
                      <Text style={styles.errorTitle}>Could not load video</Text>
                      <Pressable onPress={handleRetryMedia} style={styles.retryBtn}>
                        <RefreshCw size={15} color="#FFFFFF" />
                        <Text style={styles.retryBtnText}>Retry</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Video
                      key={`${activeHuddle.id}-${mediaRetryKey}`}
                      ref={videoRef}
                      source={{ uri: mediaUri }}
                      posterSource={thumbUri ? { uri: thumbUri } : undefined}
                      usePoster={Boolean(thumbUri)}
                      style={StyleSheet.absoluteFill}
                      resizeMode={ResizeMode.CONTAIN}
                      shouldPlay={!shouldPause}
                      isMuted={Boolean(muted || activeHuddle.muteOriginalAudio)}
                      isLooping={false}
                      onLoad={handleVideoLoad}
                      onPlaybackStatusUpdate={handleVideoStatusUpdate}
                      onError={() => setMediaStatus('error')}
                    />
                  )}
                </View>
              ) : mediaStatus === 'error' ? (
                <View style={styles.errorState}>
                  <Text style={styles.errorTitle}>Could not load photo</Text>
                  <Pressable onPress={handleRetryMedia} style={styles.retryBtn}>
                    <RefreshCw size={15} color="#FFFFFF" />
                    <Text style={styles.retryBtnText}>Retry</Text>
                  </Pressable>
                </View>
              ) : (
                <Image
                  key={`${activeHuddle.id}-${mediaRetryKey}`}
                  source={{ uri: mediaUri }}
                  onLoad={() => setMediaStatus('ready')}
                  onError={() => setMediaStatus('error')}
                  style={styles.mediaFill}
                  resizeMode="contain"
                />
              )}

              {activeHuddle.mediaType !== 'text' && mediaStatus === 'loading' ? (
                <View pointerEvents="none" style={styles.loadingOverlay}>
                  <View style={styles.loadingCircle}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                </View>
              ) : null}

              {/* Floating emoji burst animations */}
              {bursts.map((burst) => (
                <Animated.Text
                  key={burst.id}
                  pointerEvents="none"
                  style={[
                    styles.burstEmoji,
                    {
                      opacity: burst.anim.interpolate({
                        inputRange: [0, 0.2, 0.85, 1],
                        outputRange: [0, 1, 1, 0],
                      }),
                      transform: [
                        { translateX: burst.xOffset },
                        {
                          translateY: burst.anim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, -200],
                          }),
                        },
                        {
                          scale: burst.anim.interpolate({
                            inputRange: [0, 0.25, 1],
                            outputRange: [0.6, 1.35, 1.05],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  {burst.emoji}
                </Animated.Text>
              ))}

              {/* Interactive Stickers (Polls & Question Boxes) */}
              {(activeHuddle.interactiveStickers || []).length > 0 ? (
                <View style={styles.stickerStack}>
                  {(activeHuddle.interactiveStickers || []).slice(0, 2).map((stk) =>
                    stk.type === 'poll' && Array.isArray(stk.options) ? (
                      <View key={stk.id} style={styles.stickerCard}>
                        <Text style={styles.stickerTitle}>
                          {stk.question || stk.label || 'Poll'}
                        </Text>
                        {stk.options.map((opt) => (
                          <Pressable
                            key={opt.id}
                            disabled={voteBusyId === opt.id}
                            onPress={async () => {
                              if (!currentUserId) {
                                performAnimatedClose();
                                router.push('/login');
                                return;
                              }
                              triggerLightHaptic();
                              setVoteBusyId(opt.id);
                              try {
                                await communityApi.voteHuddleSticker(
                                  activeHuddle.id,
                                  stk.id,
                                  opt.id
                                );
                                onNotice('ok', 'Vote submitted!');
                                onRefetchHuddles();
                              } catch (err) {
                                onNotice('err', extractApiError(err, 'Could not vote.'));
                              } finally {
                                setVoteBusyId(null);
                              }
                            }}
                            style={[
                              styles.pollOption,
                              {
                                backgroundColor:
                                  stk.myVoteOptionId === opt.id
                                    ? COLORS.brand
                                    : 'rgba(255,255,255,0.14)',
                              },
                            ]}
                          >
                            <Text style={styles.pollOptionText}>{opt.text}</Text>
                            {typeof opt.votes === 'number' ? (
                              <Text style={styles.pollOptionVotes}>{opt.votes}</Text>
                            ) : null}
                          </Pressable>
                        ))}
                      </View>
                    ) : stk.type === 'question' ? (
                      <View key={stk.id} style={styles.stickerCard}>
                        <Text style={styles.stickerTitle}>
                          {stk.question || stk.label || 'Ask a question'}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          <TextInput
                            value={stickerReply}
                            onChangeText={setStickerReply}
                            onFocus={() => setIsTyping(true)}
                            onBlur={() => setIsTyping(false)}
                            placeholder="Type your reply..."
                            placeholderTextColor="rgba(255,255,255,0.55)"
                            style={styles.stickerInput}
                          />
                          <Pressable
                            disabled={stickerReplyBusy || !stickerReply.trim()}
                            onPress={async () => {
                              if (!currentUserId) {
                                performAnimatedClose();
                                router.push('/login');
                                return;
                              }
                              setStickerReplyBusy(true);
                              try {
                                await communityApi.replyHuddleSticker(
                                  activeHuddle.id,
                                  stk.id,
                                  stickerReply.trim()
                                );
                                setStickerReply('');
                                setIsTyping(false);
                                triggerSuccessHaptic();
                                onNotice('ok', 'Reply sent!');
                              } catch (err) {
                                onNotice('err', extractApiError(err, 'Could not send reply.'));
                              } finally {
                                setStickerReplyBusy(false);
                              }
                            }}
                            style={styles.stickerSendBtn}
                          >
                            <Send size={14} color="#FFFFFF" />
                          </Pressable>
                        </View>
                      </View>
                    ) : stk.label ? (
                      <View key={stk.id} style={styles.labelSticker}>
                        <Text style={styles.labelStickerText}>{stk.label}</Text>
                      </View>
                    ) : null
                  )}
                </View>
              ) : null}

              {/* Validated external Link Sticker pill */}
              {validLinkSticker ? (
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    const url = validLinkSticker.url.trim();
                    if (!isSafeHttpUrl(url)) return;
                    void Linking.openURL(url).catch(() => {
                      onNotice('err', tr('Could not open link.', 'लिंक नहीं खुल सका।'));
                    });
                  }}
                  accessibilityLabel={validLinkSticker.label || tr('Open link', 'लिंक खोलें')}
                  style={styles.linkStickerPill}
                >
                  <ExternalLink size={14} color={COLORS.brand} />
                  <Text style={styles.linkStickerText} numberOfLines={1}>
                    {validLinkSticker.label?.trim() ||
                      validLinkSticker.url.replace(/^https?:\/\//i, '').slice(0, 32)}
                  </Text>
                </Pressable>
              ) : null}

              {/* Floating @ Mentions button */}
              {totalMentions > 0 ? (
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setMentionsOpen(true);
                  }}
                  accessibilityLabel={tr('View mentions', 'मेंशन देखें')}
                  style={styles.mentionsFab}
                >
                  <AtSign size={20} color="#FFFFFF" strokeWidth={2.5} />
                  {totalMentions > 1 ? (
                    <View style={styles.mentionsBadge}>
                      <Text style={styles.mentionsBadgeText}>{totalMentions}</Text>
                    </View>
                  ) : null}
                </Pressable>
              ) : null}
            </Pressable>

            {/* Bottom Caption, Quick Reactions / Reply Bar & Own Story Controls */}
            <View style={styles.bottomBar}>
              {activeHuddle.caption && activeHuddle.mediaType !== 'text' ? (
                <Text style={styles.captionText} numberOfLines={2}>
                  {activeHuddle.caption}
                </Text>
              ) : null}

              {isOwnStory ? (
                <View style={styles.bottomActionsRow}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      onOpenViewers(activeHuddle);
                    }}
                    accessibilityLabel={tr('View huddle viewers', 'दर्शक देखें')}
                    style={styles.viewsBtn}
                  >
                    <Eye size={15} color="#FFFFFF" />
                    <Text style={styles.viewsBtnText}>
                      {activeHuddle.viewsCount}{' '}
                      {activeHuddle.viewsCount === 1
                        ? tr('view', 'व्यू')
                        : tr('views', 'व्यूज़')}
                    </Text>
                  </Pressable>
                  {canShareNow ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        onShareHuddle(activeGroup, activeHuddle);
                      }}
                      accessibilityLabel={tr('Share huddle', 'हडल शेयर करें')}
                      style={styles.shareBtn}
                    >
                      <Send size={14} color="#FFFFFF" />
                      <Text style={styles.shareBtnText}>{tr('Share', 'शेयर')}</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
                <View style={styles.replyContainer}>
                  {storySettings.enableEmojiReactions ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.quickReactionRow}
                    >
                      {QUICK_REACTIONS.map((emoji) => {
                        const summary = reactionSummaryMap.get(emoji);
                        const active = Boolean(summary?.reactedByMe);
                        const count = summary?.count || 0;
                        return (
                          <Pressable
                            key={emoji}
                            disabled={reactBusyEmoji !== null}
                            onPress={() => void handleReactToStory(emoji)}
                            accessibilityLabel={`${tr('React with', 'रिएक्ट करें')} ${emoji}`}
                            style={({ pressed }) => [
                              styles.reactionChip,
                              count > 0 && { paddingHorizontal: 11, width: 'auto', gap: 4, flexDirection: 'row' },
                              active && {
                                backgroundColor: 'rgba(249,115,22,0.38)',
                                borderWidth: 1,
                                borderColor: COLORS.brand,
                              },
                              pressed && { transform: [{ scale: 1.12 }] },
                            ]}
                          >
                            <Text style={styles.reactionEmoji}>{emoji}</Text>
                            {count > 0 ? (
                              <Text style={styles.reactionCount}>{count}</Text>
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  ) : null}
                  <View style={styles.replyInputRow}>
                    {canReplyNow ? (
                      <TextInput
                        ref={inputRef}
                        value={replyText}
                        onChangeText={setReplyText}
                        onFocus={() => setIsTyping(true)}
                        onBlur={() => setIsTyping(false)}
                        placeholder={tr(
                          `Reply to ${activeGroup.author.name.split(' ')[0]}...`,
                          `${activeGroup.author.name.split(' ')[0]} को जवाब दें...`
                        )}
                        placeholderTextColor="rgba(255,255,255,0.62)"
                        returnKeyType="send"
                        onSubmitEditing={() => {
                          if (replyText.trim()) void handleSendStoryReply(replyText);
                        }}
                        style={styles.replyInput}
                      />
                    ) : (
                      <View style={[styles.replyInput, { justifyContent: 'center' }]}>
                        <Text style={{ color: 'rgba(255,255,255,0.58)', fontSize: 12.5, fontWeight: '600' }}>
                          {tr('Replies are turned off for this story', 'इस स्टोरी पर जवाब बंद हैं')}
                        </Text>
                      </View>
                    )}
                    {canReplyNow && replyText.trim().length > 0 ? (
                      <Pressable
                        disabled={replyBusy}
                        onPress={() => void handleSendStoryReply(replyText)}
                        accessibilityLabel={tr('Send story reply', 'जवाब भेजें')}
                        style={styles.replySendBtn}
                      >
                        {replyBusy ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Send size={16} color="#FFFFFF" />
                        )}
                      </Pressable>
                    ) : canShareNow ? (
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          onShareHuddle(activeGroup, activeHuddle);
                        }}
                        accessibilityLabel={tr('Share story', 'स्टोरी शेयर करें')}
                        style={styles.replyShareBtn}
                      >
                        <Send size={16} color="#FFFFFF" />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              )}
            </View>

            {/* More Options Bottom Sheet (Story Settings, Mute/Unmute, Report) */}
            {moreMenuOpen ? (
              <Pressable
                onPress={() => setMoreMenuOpen(false)}
                style={styles.mentionsOverlay}
              >
                <Pressable
                  onPress={() => {}}
                  style={[
                    styles.mentionsSheet,
                    {
                      backgroundColor: isDark ? '#0F1623' : '#FFFFFF',
                      borderTopColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.sheetHandle,
                      { backgroundColor: isDark ? '#475569' : '#CBD5E1' },
                    ]}
                  />
                  <View style={{ padding: 14, gap: 6 }}>
                    <Pressable
                      onPress={() => {
                        setMoreMenuOpen(false);
                        performAnimatedClose();
                        router.push('/story-settings' as never);
                      }}
                      style={styles.mentionRow}
                    >
                      <Settings size={20} color={COLORS.brand} />
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: '700',
                          color: isDark ? '#FFFFFF' : '#0F172A',
                        }}
                      >
                        {tr('Story Settings', 'स्टोरी सेटिंग्स')}
                      </Text>
                    </Pressable>

                    {!isOwnStory ? (
                      <>
                        <Pressable
                          disabled={muteBusy}
                          onPress={() => void handleToggleMuteAuthor()}
                          style={styles.mentionRow}
                        >
                          {isAuthorMuted ? (
                            <Volume2 size={20} color={isDark ? '#E2E8F0' : '#334155'} />
                          ) : (
                            <VolumeX size={20} color={isDark ? '#E2E8F0' : '#334155'} />
                          )}
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: '700',
                              color: isDark ? '#FFFFFF' : '#0F172A',
                              flex: 1,
                            }}
                          >
                            {isAuthorMuted
                              ? tr('Unmute Creator Stories', 'क्रिएटर की स्टोरी अनम्यूट करें')
                              : tr('Mute Creator Stories', 'क्रिएटर की स्टोरी म्यूट करें')}
                          </Text>
                          {muteBusy ? <ActivityIndicator size="small" color={COLORS.brand} /> : null}
                        </Pressable>

                        <Pressable
                          disabled={reportBusy}
                          onPress={() => void handleReportStory()}
                          style={styles.mentionRow}
                        >
                          <Flag size={20} color="#EF4444" />
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: '700',
                              color: '#EF4444',
                              flex: 1,
                            }}
                          >
                            {tr('Report Story', 'स्टोरी की रिपोर्ट करें')}
                          </Text>
                          {reportBusy ? <ActivityIndicator size="small" color="#EF4444" /> : null}
                        </Pressable>
                      </>
                    ) : null}
                  </View>
                </Pressable>
              </Pressable>
            ) : null}

            {/* Mentions Bottom Sheet (blocks background gestures cleanly) */}
            {mentionsOpen ? (
              <Pressable
                onPress={() => setMentionsOpen(false)}
                style={styles.mentionsOverlay}
              >
                <Pressable
                  onPress={() => {}}
                  style={[
                    styles.mentionsSheet,
                    {
                      backgroundColor: isDark ? '#0F1623' : '#FFFFFF',
                      borderTopColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.sheetHandle,
                      { backgroundColor: isDark ? '#475569' : '#CBD5E1' },
                    ]}
                  />
                  <View
                    style={[
                      styles.mentionsSheetHeader,
                      { borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' },
                    ]}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text
                        style={{
                          fontSize: 17,
                          fontWeight: '800',
                          color: isDark ? '#FFFFFF' : '#0F172A',
                        }}
                      >
                        {tr('Mentions', 'मेंशन')}
                      </Text>
                      {isOwnStory &&
                      (activeHuddle.mentionedUsers || []).length > 0 &&
                      activeHuddle.showMentionedPeople === false ? (
                        <View style={styles.hiddenNotice}>
                          <EyeOff size={12} color={COLORS.brand} />
                          <Text
                            style={{
                              fontSize: 11,
                              color: isDark ? '#94A3B8' : '#64748B',
                              fontWeight: '500',
                              flex: 1,
                            }}
                          >
                            {tr('People hidden from other viewers', 'अन्य दर्शकों से लोग छिपे हुए हैं')}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Pressable
                      onPress={() => setMentionsOpen(false)}
                      hitSlop={10}
                      style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <X size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                    </Pressable>
                  </View>

                  {isOwnStory && totalMentions > 0 ? (
                    <View style={styles.mentionBulkRow}>
                      <Pressable
                        disabled={mentionBusyKey !== null}
                        onPress={() => void handleToggleMentionVisibility({ action: 'show_all' })}
                        style={[
                          styles.mentionBulkBtn,
                          {
                            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                            borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                          },
                        ]}
                      >
                        <Eye size={13} color={isDark ? '#E2E8F0' : '#0F172A'} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: isDark ? '#E2E8F0' : '#0F172A',
                          }}
                        >
                          {tr('Show All', 'सभी दिखाएँ')}
                        </Text>
                      </Pressable>
                      <Pressable
                        disabled={mentionBusyKey !== null}
                        onPress={() => void handleToggleMentionVisibility({ action: 'hide_all' })}
                        style={[
                          styles.mentionBulkBtn,
                          {
                            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                            borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                          },
                        ]}
                      >
                        <EyeOff size={13} color={COLORS.brand} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: COLORS.brand,
                          }}
                        >
                          {tr('Hide All', 'सभी छिपाएँ')}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}

                  <ScrollView contentContainerStyle={{ padding: 12, gap: 6 }}>
                    {entityMentions.map((m, idx) => {
                      const visibleFlag = m.isVisible !== false;
                      const busyKey = `entity:${m.entityId}`;
                      return (
                        <View
                          key={`em-${m.entityType}-${m.entityId}-${idx}`}
                          style={styles.mentionRow}
                        >
                          <Pressable
                            onPress={() => {
                              setMentionsOpen(false);
                              performAnimatedClose();
                              if (m.entityType === 'team') {
                                router.push(`/teams/${encodeURIComponent(m.entityId)}` as never);
                              } else if (m.entityType === 'academy') {
                                router.push(`/academies/${encodeURIComponent(m.entityId)}` as never);
                              } else if (m.entityType === 'tournament') {
                                router.push(`/tournament/${encodeURIComponent(m.entityId)}` as never);
                              }
                            }}
                            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                          >
                            <TeamAvatar name={m.name} logoUrl={m.avatarUrl} size={38} />
                            <View style={{ flex: 1 }}>
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontWeight: '700',
                                  color: isDark ? '#FFFFFF' : '#0F172A',
                                }}
                                numberOfLines={1}
                              >
                                {m.name}
                              </Text>
                              <Text
                                style={{
                                  fontSize: 11.5,
                                  color: isDark ? '#94A3B8' : '#64748B',
                                  textTransform: 'capitalize',
                                }}
                              >
                                {m.entityType}
                                {isOwnStory && !visibleFlag ? ` · ${tr('Hidden', 'छिपा')}` : ''}
                              </Text>
                            </View>
                          </Pressable>
                          {isOwnStory ? (
                            <Pressable
                              disabled={mentionBusyKey !== null}
                              onPress={() =>
                                void handleToggleMentionVisibility({
                                  targetKind: 'entity',
                                  targetId: m.entityId,
                                  entityType: m.entityType,
                                  isVisible: !visibleFlag,
                                })
                              }
                              hitSlop={8}
                              accessibilityLabel={
                                visibleFlag
                                  ? tr('Hide mention', 'मेंशन छिपाएँ')
                                  : tr('Show mention', 'मेंशन दिखाएँ')
                              }
                              style={styles.mentionVisBtn}
                            >
                              {mentionBusyKey === busyKey ? (
                                <ActivityIndicator size="small" color={COLORS.brand} />
                              ) : visibleFlag ? (
                                <Eye size={17} color={isDark ? '#CBD5E1' : '#334155'} />
                              ) : (
                                <EyeOff size={17} color={COLORS.brand} />
                              )}
                            </Pressable>
                          ) : null}
                        </View>
                      );
                    })}
                    {peopleMentions.map((u, idx) => {
                      const visibleFlag = u.isVisible !== false;
                      const kind = u.kind === 'player' ? 'player' : 'user';
                      const busyKey = `${kind}:${u.id}`;
                      return (
                        <View
                          key={`mu-${u.id}-${idx}`}
                          style={styles.mentionRow}
                        >
                          <Pressable
                            onPress={() => {
                              setMentionsOpen(false);
                              performAnimatedClose();
                              router.push(`/users/${encodeURIComponent(u.id)}` as never);
                            }}
                            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                          >
                            <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={38} />
                            <View style={{ flex: 1 }}>
                              <Text
                                style={{
                                  fontSize: 14,
                                  fontWeight: '700',
                                  color: isDark ? '#FFFFFF' : '#0F172A',
                                }}
                                numberOfLines={1}
                              >
                                {u.name}
                              </Text>
                              <Text
                                style={{
                                  fontSize: 11.5,
                                  color: isDark ? '#94A3B8' : '#64748B',
                                }}
                              >
                                {u.username ? `@${u.username}` : kind}
                                {isOwnStory && !visibleFlag ? ` · ${tr('Hidden', 'छिपा')}` : ''}
                              </Text>
                            </View>
                          </Pressable>
                          {isOwnStory ? (
                            <Pressable
                              disabled={mentionBusyKey !== null}
                              onPress={() =>
                                void handleToggleMentionVisibility({
                                  targetKind: kind,
                                  targetId: u.id,
                                  isVisible: !visibleFlag,
                                })
                              }
                              hitSlop={8}
                              accessibilityLabel={
                                visibleFlag
                                  ? tr('Hide mention', 'मेंशन छिपाएँ')
                                  : tr('Show mention', 'मेंशन दिखाएँ')
                              }
                              style={styles.mentionVisBtn}
                            >
                              {mentionBusyKey === busyKey ? (
                                <ActivityIndicator size="small" color={COLORS.brand} />
                              ) : visibleFlag ? (
                                <Eye size={17} color={isDark ? '#CBD5E1' : '#334155'} />
                              ) : (
                                <EyeOff size={17} color={COLORS.brand} />
                              )}
                            </Pressable>
                          ) : null}
                        </View>
                      );
                    })}
                  </ScrollView>
                </Pressable>
              </Pressable>
            ) : null}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Animated.View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: '#020617',
  },
  animatedRoot: {
    flex: 1,
    backgroundColor: '#020617',
  },
  safeRoot: {
    flex: 1,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 6,
  },
  progressSeg: {
    flex: 1,
    height: 2.5,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  progressFillFull: {
    width: '100%',
    height: '100%',
    borderRadius: 99,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 8,
    gap: 8,
  },
  authorWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  authorName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  authorMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerIconBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  stage: {
    flex: 1,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mediaFill: {
    width: '100%',
    height: '100%',
  },
  textCardStage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  textCardCopy: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 35,
  },
  reshareTag: {
    position: 'absolute',
    top: 10,
    left: 12,
    zIndex: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(15,23,42,0.76)',
  },
  reshareTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  pausedTag: {
    position: 'absolute',
    top: 10,
    right: 12,
    zIndex: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  pausedTagText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 12,
  },
  loadingCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  burstEmoji: {
    position: 'absolute',
    bottom: 64,
    fontSize: 44,
    zIndex: 25,
  },
  stickerStack: {
    position: 'absolute',
    bottom: 58,
    left: 16,
    right: 16,
    gap: 8,
    zIndex: 9,
  },
  stickerCard: {
    backgroundColor: 'rgba(15,23,42,0.88)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    gap: 8,
  },
  stickerTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  pollOption: {
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pollOptionText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  pollOptionVotes: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  stickerInput: {
    flex: 1,
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 40,
    fontSize: 12.5,
  },
  stickerSendBtn: {
    backgroundColor: COLORS.brand,
    borderRadius: 10,
    minWidth: 44,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelSticker: {
    alignSelf: 'center',
    backgroundColor: 'rgba(15,23,42,0.78)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  labelStickerText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  mentionsFab: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    zIndex: 15,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.brand,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.brand,
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 8,
  },
  mentionsBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  mentionsBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  bottomBar: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 8,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  viewsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  viewsBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  replyContainer: {
    gap: 8,
  },
  quickReactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reactionChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactionEmoji: {
    fontSize: 20,
  },
  replyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  replyInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#FFFFFF',
    paddingHorizontal: 16,
    fontSize: 13.5,
  },
  replySendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyShareBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mentionsOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(2,6,23,0.62)',
    justifyContent: 'flex-end',
    zIndex: 40,
  },
  mentionsSheet: {
    maxHeight: '62%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginTop: 10,
  },
  mentionsSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  hiddenNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  mentionBulkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  mentionBulkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  mentionVisBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  closeFriendsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
    backgroundColor: '#16A34A',
  },
  closeFriendsBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  linkStickerPill: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    maxWidth: '72%',
    zIndex: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.94)',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  linkStickerText: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '800',
  },
  reactionCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  mentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
});
