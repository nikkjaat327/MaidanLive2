import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  type GestureResponderEvent,
  Image,
  Linking,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  BadgeCheck,
  Bookmark,
  Building2,
  EyeOff,
  Flag,
  Globe,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  MoreVertical,
  Pencil,
  Play,
  Send,
  Trash2,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { MediaLightboxModal } from './MediaLightboxModal';
import { VideoPlayerModal } from '../common/InAppVideoPlayer';
import { resolveApiMediaUrl } from '../../api/client';
import { openLocationInMaps } from '../../utils/mapLink';
import {
  POST_CATEGORY_LABELS,
  type SocialMediaItem,
  type SocialPostData,
} from '../../services/communityApi';
import { TeamAvatar } from '../home/TeamAvatar';
import { useTheme } from '../../context/ThemeContext';

function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  return /^https?:\/\//i.test(raw.trim());
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getTouchDistance(
  t0: { pageX: number; pageY: number },
  t1: { pageX: number; pageY: number }
): number {
  const dx = t0.pageX - t1.pageX;
  const dy = t0.pageY - t1.pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Edge-to-edge post media tile with:
 * - Full-bleed natural aspect ratio clamped between 0.75 and 1.91 (no side bars)
 * - Double-tap to like with animated heart burst at the exact tap coordinates
 * - Two-finger pinch-to-zoom that springs back on release
 */
function ZoomablePostMedia({
  item,
  width,
  aspectRatio,
  onDoubleTapLike,
  onPressVideo,
  onOpenLightbox,
  onZoomChange,
}: {
  item: SocialMediaItem;
  width: number;
  aspectRatio: number;
  onDoubleTapLike: () => void;
  onPressVideo: () => void;
  onOpenLightbox?: () => void;
  onZoomChange?: (zooming: boolean) => void;
}) {
  const { colors } = useTheme();
  const [resolvedRatio, setResolvedRatio] = useState(aspectRatio);
  const [isZooming, setIsZooming] = useState(false);
  const [heartPoint, setHeartPoint] = useState<{ x: number; y: number } | null>(null);

  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const heartScale = useRef(new Animated.Value(0)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;

  const initialPinchDistRef = useRef<number | null>(null);
  const initialMidRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const uri = resolveApiMediaUrl(item.url) || item.url;
  const thumbUri = resolveApiMediaUrl(item.thumbnailUrl) || item.thumbnailUrl;

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (item.type === 'image') {
      if (item.width && item.height && item.width > 0 && item.height > 0) {
        const ratio = Math.max(0.75, Math.min(1.91, item.width / item.height));
        setResolvedRatio(ratio);
        return;
      }
      if (uri) {
        let active = true;
        Image.getSize(
          uri,
          (w, h) => {
            if (!active || !w || !h) return;
            const ratio = Math.max(0.75, Math.min(1.91, w / h));
            setResolvedRatio(ratio);
          },
          () => {
            // Keep default aspect ratio
          }
        );
        return () => {
          active = false;
        };
      }
    }
  }, [item.type, item.width, item.height, uri]);

  const height = Math.round(width / Math.max(0.75, Math.min(1.91, resolvedRatio)));

  const triggerHeartBurst = useCallback(
    (x: number, y: number) => {
      const clampedX = Math.max(46, Math.min(width - 46, x));
      const clampedY = Math.max(46, Math.min(height - 46, y));
      setHeartPoint({ x: clampedX, y: clampedY });

      heartScale.stopAnimation();
      heartOpacity.stopAnimation();
      heartScale.setValue(0.3);
      heartOpacity.setValue(1);
      Animated.sequence([
        Animated.parallel([
          Animated.spring(heartScale, {
            toValue: 1.18,
            friction: 4,
            tension: 130,
            useNativeDriver: true,
          }),
          Animated.timing(heartOpacity, {
            toValue: 1,
            duration: 90,
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(220),
        Animated.parallel([
          Animated.timing(heartScale, {
            toValue: 1.45,
            duration: 240,
            useNativeDriver: true,
          }),
          Animated.timing(heartOpacity, {
            toValue: 0,
            duration: 240,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    },
    [heartOpacity, heartScale, height, width]
  );

  const handleTap = useCallback(
    (evt: GestureResponderEvent) => {
      const now = Date.now();
      const locX = evt.nativeEvent.locationX;
      const locY = evt.nativeEvent.locationY;
      const tapX = Number.isFinite(locX) && locX > 0 ? locX : width / 2;
      const tapY = Number.isFinite(locY) && locY > 0 ? locY : height / 2;

      if (now - lastTapRef.current.time < 300) {
        if (singleTapTimerRef.current) {
          clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapRef.current = { time: 0, x: 0, y: 0 };
        triggerHeartBurst(tapX, tapY);
        onDoubleTapLike();
      } else {
        lastTapRef.current = { time: now, x: tapX, y: tapY };
        if (item.type === 'video') {
          singleTapTimerRef.current = setTimeout(() => {
            if (lastTapRef.current.time !== 0 && Date.now() - lastTapRef.current.time >= 280) {
              lastTapRef.current = { time: 0, x: 0, y: 0 };
              onPressVideo();
            }
          }, 300);
        }
      }
    },
    [height, item.type, onDoubleTapLike, onPressVideo, triggerHeartBurst, width]
  );

  const resetZoom = useCallback(() => {
    initialPinchDistRef.current = null;
    initialMidRef.current = null;
    setIsZooming(false);
    onZoomChange?.(false);
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.spring(translateX, {
        toValue: 0,
        friction: 7,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        friction: 7,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [onZoomChange, scale, translateX, translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: (evt) => evt.nativeEvent.touches.length >= 2,
        onMoveShouldSetPanResponder: (evt) => evt.nativeEvent.touches.length >= 2,
        onPanResponderGrant: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            initialPinchDistRef.current = getTouchDistance(touches[0], touches[1]);
            initialMidRef.current = {
              x: (touches[0].pageX + touches[1].pageX) / 2,
              y: (touches[0].pageY + touches[1].pageY) / 2,
            };
            setIsZooming(true);
            onZoomChange?.(true);
          }
        },
        onPanResponderMove: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const dist = getTouchDistance(touches[0], touches[1]);
            const mid = {
              x: (touches[0].pageX + touches[1].pageX) / 2,
              y: (touches[0].pageY + touches[1].pageY) / 2,
            };
            if (!initialPinchDistRef.current) {
              initialPinchDistRef.current = dist;
              initialMidRef.current = mid;
              setIsZooming(true);
              onZoomChange?.(true);
              return;
            }
            const nextScale = Math.max(
              1,
              Math.min(3.5, dist / Math.max(10, initialPinchDistRef.current))
            );
            scale.setValue(nextScale);
            if (initialMidRef.current) {
              translateX.setValue((mid.x - initialMidRef.current.x) * 0.9);
              translateY.setValue((mid.y - initialMidRef.current.y) * 0.9);
            }
          }
        },
        onPanResponderRelease: () => resetZoom(),
        onPanResponderTerminate: () => resetZoom(),
      }),
    [onZoomChange, resetZoom, scale, translateX, translateY]
  );

  const heartSize = 86;
  const burstLeft = (heartPoint?.x ?? width / 2) - heartSize / 2;
  const burstTop = (heartPoint?.y ?? height / 2) - heartSize / 2;

  return (
    <View
      style={[
        styles.mediaContainer,
        {
          width,
          height,
          backgroundColor: colors.surfaceMuted,
          zIndex: isZooming ? 50 : 1,
        },
      ]}
      {...panResponder.panHandlers}
    >
      <Pressable onPress={handleTap} style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateX }, { translateY }, { scale }],
            },
          ]}
        >
          {item.type === 'video' ? (
            <>
              {thumbUri ? (
                <Image
                  source={{ uri: thumbUri }}
                  style={styles.fullMedia}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.fullMedia, { backgroundColor: '#0F172A' }]} />
              )}
              <View style={styles.videoOverlay}>
                <View style={[styles.playCircle, { backgroundColor: colors.brand }]}>
                  <Play size={24} color="#FFFFFF" fill="#FFFFFF" />
                </View>
                <Text style={styles.videoHint}>Tap to play · Double tap to like</Text>
              </View>
            </>
          ) : (
            <Image
              source={{ uri }}
              style={styles.fullMedia}
              resizeMode="cover"
            />
          )}
        </Animated.View>

        {/* Double-Tap Heart Burst positioned at exact tap coordinates */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.heartBurstAtPoint,
            {
              left: burstLeft,
              top: burstTop,
              width: heartSize,
              height: heartSize,
              opacity: heartOpacity,
              transform: [{ scale: heartScale }],
            },
          ]}
        >
          <Heart size={heartSize} color="#FFFFFF" fill="#EF4444" strokeWidth={1.6} />
        </Animated.View>
      </Pressable>
      {item.type === 'image' && onOpenLightbox ? (
        <Pressable
          onPress={onOpenLightbox}
          style={styles.expandMediaBtn}
          hitSlop={8}
          accessibilityLabel="View full screen"
        >
          <Maximize2 size={13} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );
}

export function CommunityPostCard({
  post,
  currentUserId,
  isDetailView = false,
  onOpenDetail,
  onOpenAuthor,
  onFollowAuthor,
  onToggleLike,
  onToggleBookmark,
  onOpenComments,
  onShare,
  onEdit,
  onDelete,
  onHide,
  onReport,
  onOpenEntity,
  onZoomChange,
}: {
  post: SocialPostData;
  currentUserId?: string;
  isDetailView?: boolean;
  onOpenDetail?: (post: SocialPostData) => void;
  onOpenAuthor?: (userId: string) => void;
  onFollowAuthor?: (authorUserId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenComments: (post: SocialPostData) => void;
  onShare: (post: SocialPostData) => void;
  onEdit?: (post: SocialPostData) => void;
  onDelete?: (post: SocialPostData) => void;
  onHide?: (post: SocialPostData) => void;
  onReport?: (post: SocialPostData) => void;
  onOpenEntity?: (route: string) => void;
  onZoomChange?: (zooming: boolean) => void;
}) {
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const [slideIdx, setSlideIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [taggedSheetOpen, setTaggedSheetOpen] = useState(false);

  const isOwner = Boolean(currentUserId && post.authorUserId === currentUserId);
  const authorName = post.author?.name || 'Community Member';
  const categoryLabel =
    POST_CATEGORY_LABELS[post.category] || post.category.replace(/_/g, ' ');
  const media = (post.mediaItems || []).filter(
    (m) => m.type === 'image' || m.type === 'video'
  );
  const imageUrls = media
    .filter((m) => m.type === 'image' && m.url)
    .map((m) => m.url);
  const postMediaWidth = Math.max(280, width);
  const isVerifiedPlayer = Boolean(post.linkedPlayer?.isVerified);

  const handleDoubleTapLike = useCallback(() => {
    if (!post.likedByMe) {
      onToggleLike(post.id);
    }
  }, [onToggleLike, post.id, post.likedByMe]);

  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);

  const openExternalVideo = (rawUrl?: string) => {
    const resolved = resolveApiMediaUrl(rawUrl || '') || rawUrl || '';
    if (isSafeHttpUrl(resolved)) {
      setActiveVideoUrl(resolved);
    }
  };

  const handleCarouselScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / postMediaWidth);
    setSlideIdx(Math.max(0, Math.min(media.length - 1, idx)));
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          zIndex: menuOpen ? 40 : 1,
        },
      ]}
    >
      {/* Author Header (matching webapp & attached screenshot) */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => {
            if (post.author?.id && onOpenAuthor) onOpenAuthor(post.author.id);
          }}
          style={styles.authorLeft}
        >
          <TeamAvatar
            name={authorName}
            logoUrl={post.author?.avatarUrl}
            size={40}
          />
          <View style={{ flex: 1 }}>
            <View style={styles.authorNameRow}>
              <Text
                style={[styles.authorName, { color: colors.text }]}
                numberOfLines={1}
              >
                {authorName}
              </Text>
              {isVerifiedPlayer ? (
                <BadgeCheck size={15} color={colors.brand} />
              ) : null}
            </View>
            <View style={styles.authorSubRow}>
              <Text style={[styles.authorMeta, { color: colors.muted }]}>
                {formatRelativeTime(post.createdAt)}
              </Text>
              <Text style={[styles.authorMeta, { color: colors.muted }]}>·</Text>
              <Globe size={12} color={colors.muted} />
              {post.sportType ? (
                <>
                  <Text style={[styles.authorMeta, { color: colors.muted }]}>·</Text>
                  <Text
                    style={[styles.authorMeta, { color: colors.textBody, fontWeight: '500' }]}
                    numberOfLines={1}
                  >
                    {post.sportType}
                  </Text>
                </>
              ) : null}
            </View>
          </View>
        </Pressable>

        <View style={styles.headerRight}>
          {!isOwner && post.author && onFollowAuthor ? (
            <Pressable
              onPress={() => onFollowAuthor(post.authorUserId)}
              style={[
                styles.followBtn,
                post.author.isFollowedByMe
                  ? {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderWidth: 1,
                    }
                  : { backgroundColor: colors.brand },
              ]}
            >
              {post.author.isFollowedByMe ? (
                <UserCheck size={13.5} color={colors.emerald} />
              ) : (
                <UserPlus size={13.5} color="#FFFFFF" />
              )}
              <Text
                style={[
                  styles.followBtnText,
                  {
                    color: post.author.isFollowedByMe
                      ? colors.textBody
                      : '#FFFFFF',
                  },
                ]}
              >
                {post.author.isFollowedByMe
                  ? 'Following'
                  : post.author.followsMe
                    ? 'Follow Back'
                    : 'Follow'}
              </Text>
            </Pressable>
          ) : null}

          <View style={styles.menuAnchor}>
            <Pressable
              onPress={() => setMenuOpen((v) => !v)}
              style={styles.moreBtn}
              hitSlop={8}
              accessibilityLabel="Post options"
            >
              <MoreVertical size={20} color={colors.icon} />
            </Pressable>

            {menuOpen ? (
              <View
                style={[
                  styles.popoverMenu,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.borderStrong,
                  },
                ]}
              >
                {!isOwner && post.author?.isFollowedByMe && onFollowAuthor ? (
                  <Pressable
                    onPress={() => {
                      setMenuOpen(false);
                      onFollowAuthor(post.authorUserId);
                    }}
                    style={[
                      styles.popoverItem,
                      { borderBottomColor: colors.borderSoft },
                    ]}
                  >
                    <UserMinus size={15} color={colors.live} />
                    <Text style={[styles.popoverText, { color: colors.live }]}>
                      Unfollow
                    </Text>
                  </Pressable>
                ) : null}
                {isOwner && onEdit ? (
                  <Pressable
                    onPress={() => {
                      setMenuOpen(false);
                      onEdit(post);
                    }}
                    style={[
                      styles.popoverItem,
                      { borderBottomColor: colors.borderSoft },
                    ]}
                  >
                    <Pencil size={15} color={colors.textBody} />
                    <Text style={[styles.popoverText, { color: colors.text }]}>
                      Edit Post
                    </Text>
                  </Pressable>
                ) : null}
                {isOwner && onDelete ? (
                  <Pressable
                    onPress={() => {
                      setMenuOpen(false);
                      onDelete(post);
                    }}
                    style={[
                      styles.popoverItem,
                      { borderBottomColor: colors.borderSoft },
                    ]}
                  >
                    <Trash2 size={15} color={colors.live} />
                    <Text style={[styles.popoverText, { color: colors.live }]}>
                      Delete Post
                    </Text>
                  </Pressable>
                ) : null}
                {onHide ? (
                  <Pressable
                    onPress={() => {
                      setMenuOpen(false);
                      onHide(post);
                    }}
                    style={[
                      styles.popoverItem,
                      { borderBottomColor: colors.borderSoft },
                    ]}
                  >
                    <EyeOff size={15} color={colors.textBody} />
                    <Text style={[styles.popoverText, { color: colors.text }]}>
                      Hide Post
                    </Text>
                  </Pressable>
                ) : null}
                {!isOwner && onReport ? (
                  <Pressable
                    onPress={() => {
                      setMenuOpen(false);
                      onReport(post);
                    }}
                    style={[styles.popoverItem, { borderBottomWidth: 0 }]}
                  >
                    <Flag size={15} color={colors.live} />
                    <Text style={[styles.popoverText, { color: colors.live }]}>
                      Report Post
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {/* Transparent overlay inside card to dismiss popover when tapping elsewhere */}
      {menuOpen ? (
        <Pressable
          onPress={() => setMenuOpen(false)}
          style={styles.menuDismissLayer}
        />
      ) : null}

      {/* Full-Bleed Edge-to-Edge Media */}
      {media.length === 1 ? (
        <ZoomablePostMedia
          item={media[0]}
          width={postMediaWidth}
          aspectRatio={0.85}
          onDoubleTapLike={handleDoubleTapLike}
          onPressVideo={() => openExternalVideo(media[0].url)}
          onOpenLightbox={media[0].type === 'image' ? () => setLightboxIdx(0) : undefined}
          onZoomChange={onZoomChange}
        />
      ) : media.length > 1 ? (
        <View style={styles.carouselWrap}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleCarouselScroll}
          >
            {media.map((m, idx) => (
              <ZoomablePostMedia
                key={`${m.url}-${idx}`}
                item={m}
                width={postMediaWidth}
                aspectRatio={0.85}
                onDoubleTapLike={handleDoubleTapLike}
                onPressVideo={() => openExternalVideo(m.url)}
                onOpenLightbox={
                  m.type === 'image'
                    ? () => setLightboxIdx(Math.max(0, imageUrls.indexOf(m.url)))
                    : undefined
                }
                onZoomChange={onZoomChange}
              />
            ))}
          </ScrollView>
          <View style={styles.counterBadge}>
            <Text style={styles.counterBadgeText}>
              {slideIdx + 1}/{media.length}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Action Bar (matching screenshot: Heart + count, Comment, Share ... Bookmark) */}
      <View style={styles.actionsRow}>
        <View style={styles.actionsLeft}>
          <Pressable
            onPress={() => onToggleLike(post.id)}
            style={styles.actionItem}
            hitSlop={6}
            accessibilityLabel={post.likedByMe ? 'Unlike post' : 'Like post'}
          >
            <Heart
              size={22}
              color={post.likedByMe ? '#EF4444' : colors.text}
              fill={post.likedByMe ? '#EF4444' : 'transparent'}
              strokeWidth={1.9}
            />
            {post.likesCount > 0 ? (
              <Text
                style={[
                  styles.actionCount,
                  { color: post.likedByMe ? '#EF4444' : colors.text },
                ]}
              >
                {post.likesCount.toLocaleString('en-IN')}
              </Text>
            ) : null}
          </Pressable>
          <Pressable
            onPress={() => onOpenComments(post)}
            style={styles.actionItem}
            hitSlop={6}
            accessibilityLabel="Comments"
          >
            <MessageCircle size={22} color={colors.text} strokeWidth={1.9} />
            {post.commentsCount > 0 ? (
              <Text style={[styles.actionCount, { color: colors.text }]}>
                {post.commentsCount.toLocaleString('en-IN')}
              </Text>
            ) : null}
          </Pressable>
          <Pressable
            onPress={() => onShare(post)}
            style={styles.actionItem}
            hitSlop={6}
            accessibilityLabel="Share post"
          >
            <Send size={20} color={colors.text} strokeWidth={1.9} />
          </Pressable>
        </View>

        {media.length > 1 ? (
          <View style={styles.dotsRow}>
            {media.map((m, idx) => (
              <View
                key={`dot-${m.url}-${idx}`}
                style={[
                  styles.dot,
                  {
                    width: idx === slideIdx ? 12 : 6,
                    backgroundColor:
                      idx === slideIdx
                        ? colors.brand
                        : isDark
                          ? 'rgba(255,255,255,0.28)'
                          : '#CBD5E1',
                  },
                ]}
              />
            ))}
          </View>
        ) : (
          <View />
        )}

        <Pressable
          onPress={() => onToggleBookmark(post.id)}
          style={styles.actionItem}
          hitSlop={6}
          accessibilityLabel={post.bookmarkedByMe ? 'Remove bookmark' : 'Save post'}
        >
          <Bookmark
            size={22}
            color={post.bookmarkedByMe ? colors.brand : colors.text}
            fill={post.bookmarkedByMe ? colors.brand : 'transparent'}
            strokeWidth={1.9}
          />
        </Pressable>
      </View>

      {/* Post Details & Caption (compact & clean) */}
      {(post.caption ||
        (post.taggedUsers && post.taggedUsers.length > 0) ||
        post.approvalStatus === 'PENDING' ||
        post.linkedTournament ||
        post.linkedAcademy ||
        post.linkedTeam ||
        post.linkedPlayer ||
        post.commentsCount > 0) ? (
        <View style={styles.footerBody}>
          {post.approvalStatus === 'PENDING' ? (
            <View style={[styles.pendingBadge, { backgroundColor: colors.amberSoft }]}>
              <Text style={[styles.pendingBadgeText, { color: colors.amber }]}>
                Pending Admin Review
              </Text>
            </View>
          ) : null}

          {post.caption ? (
            <Pressable
              disabled={isDetailView || !onOpenDetail}
              onPress={() => onOpenDetail?.(post)}
            >
              <Text
                style={[styles.caption, { color: colors.text }]}
                numberOfLines={isDetailView ? undefined : 3}
              >
                <Text style={styles.captionAuthor}>{authorName} </Text>
                {post.caption}
              </Text>
              {!isDetailView && post.caption.length > 140 && onOpenDetail ? (
                <Text style={[styles.moreText, { color: colors.muted }]}>more</Text>
              ) : null}
            </Pressable>
          ) : null}

          {post.taggedUsers && post.taggedUsers.length > 0 ? (
            <Pressable
              onPress={() => {
                if (post.taggedUsers!.length === 1) {
                  const u = post.taggedUsers![0];
                  onOpenEntity?.(`/users/${encodeURIComponent(u.id)}`);
                } else {
                  setTaggedSheetOpen(true);
                }
              }}
              style={[
                styles.taggedRow,
                {
                  backgroundColor: colors.brandSoft,
                  borderColor: colors.brandBorder,
                },
              ]}
            >
              <Users size={12} color={colors.brand} />
              <Text
                style={[styles.taggedRowText, { color: colors.brand }]}
                numberOfLines={1}
              >
                {post.taggedUsers.length === 1
                  ? `Tagged @${post.taggedUsers[0].username || post.taggedUsers[0].name}`
                  : `With @${post.taggedUsers[0].username || post.taggedUsers[0].name} and ${post.taggedUsers.length - 1} ${post.taggedUsers.length - 1 === 1 ? 'other' : 'others'}`}
              </Text>
            </Pressable>
          ) : null}

          {post.linkedTournament && onOpenEntity ? (
            <Pressable
              onPress={() => onOpenEntity(`/tournament/${post.linkedTournament!.id}`)}
              style={[
                styles.entityCard,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            >
              <Trophy size={14} color={colors.brand} />
              <Text style={[styles.entityTitle, { color: colors.text }]} numberOfLines={1}>
                {post.linkedTournament.name}
              </Text>
            </Pressable>
          ) : null}
          {post.linkedAcademy && onOpenEntity ? (
            <Pressable
              onPress={() => onOpenEntity(`/academies/${post.linkedAcademy!.id}`)}
              style={[
                styles.entityCard,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            >
              <Building2 size={14} color={colors.emerald} />
              <Text style={[styles.entityTitle, { color: colors.text }]} numberOfLines={1}>
                {post.linkedAcademy.name}
              </Text>
            </Pressable>
          ) : null}
          {post.linkedTeam && onOpenEntity ? (
            <Pressable
              onPress={() => onOpenEntity(`/teams/${post.linkedTeam!.id}`)}
              style={[
                styles.entityCard,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            >
              <Users size={14} color={colors.brand} />
              <Text style={[styles.entityTitle, { color: colors.text }]} numberOfLines={1}>
                {post.linkedTeam.name}
              </Text>
            </Pressable>
          ) : null}
          {post.linkedPlayer && onOpenEntity ? (
            <Pressable
              onPress={() => onOpenEntity(`/players/${post.linkedPlayer!.id}`)}
              style={[
                styles.entityCard,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            >
              <UserCheck size={14} color={colors.emerald} />
              <Text style={[styles.entityTitle, { color: colors.text }]} numberOfLines={1}>
                {post.linkedPlayer.name}
              </Text>
              {post.linkedPlayer.isVerified ? (
                <BadgeCheck size={13} color={colors.brand} />
              ) : null}
            </Pressable>
          ) : null}

          {post.commentsCount > 0 && !isDetailView ? (
            <Pressable onPress={() => onOpenComments(post)}>
              <Text style={[styles.viewComments, { color: colors.muted }]}>
                View all {post.commentsCount} comments
              </Text>
            </Pressable>
          ) : null}

          {post.category !== 'SPORTS_POST' && post.category !== 'GENERAL' ? (
            <View style={styles.metaBottomRow}>
              <View style={[styles.categoryChip, { backgroundColor: colors.brandSoft }]}>
                <Text style={[styles.categoryChipText, { color: colors.brand }]}>
                  {categoryLabel}
                </Text>
              </View>
              {post.location ? (
                <Pressable
                  onPress={() => void openLocationInMaps(post.location!)}
                  style={styles.locInline}
                  hitSlop={6}
                >
                  <MapPin size={11} color={colors.muted} />
                  <Text
                    style={[styles.locInlineText, { color: colors.muted, textDecorationLine: 'underline' }]}
                    numberOfLines={1}
                  >
                    {post.location}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : post.location ? (
            <Pressable
              onPress={() => void openLocationInMaps(post.location!)}
              style={styles.locInline}
              hitSlop={6}
            >
              <MapPin size={11} color={colors.muted} />
              <Text
                style={[styles.locInlineText, { color: colors.muted, textDecorationLine: 'underline' }]}
                numberOfLines={1}
              >
                {post.location}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <VideoPlayerModal
        visible={Boolean(activeVideoUrl)}
        url={activeVideoUrl || ''}
        title={authorName ? `${authorName} · Video` : 'Post Video'}
        onClose={() => setActiveVideoUrl(null)}
      />
      <MediaLightboxModal
        visible={lightboxIdx !== null}
        images={imageUrls}
        initialIndex={lightboxIdx ?? 0}
        caption={post.caption || undefined}
        onClose={() => setLightboxIdx(null)}
      />
      <Modal
        visible={taggedSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTaggedSheetOpen(false)}
      >
        <Pressable
          style={[styles.taggedModalOverlay, { backgroundColor: colors.overlay }]}
          onPress={() => setTaggedSheetOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.taggedModalSheet,
              { backgroundColor: colors.surface, borderColor: colors.borderStrong },
            ]}
          >
            <View style={[styles.taggedModalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.taggedModalTitle, { color: colors.text }]}>
                In This Post ({(post.taggedUsers || []).length})
              </Text>
              <Pressable onPress={() => setTaggedSheetOpen(false)} hitSlop={8}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 8 }}>
              {(post.taggedUsers || []).map((u) => (
                <Pressable
                  key={`in-post-${u.id}`}
                  onPress={() => {
                    setTaggedSheetOpen(false);
                    onOpenEntity?.(`/users/${encodeURIComponent(u.id)}`);
                  }}
                  style={[styles.taggedUserItem, { borderBottomColor: colors.border }]}
                >
                  <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                      {u.name}
                    </Text>
                    {u.username ? (
                      <Text style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>
                        @{u.username}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderBottomWidth: 1,
    paddingBottom: 10,
    position: 'relative',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    zIndex: 30,
  },
  authorLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  authorSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  authorMeta: {
    fontSize: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  followBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  menuAnchor: {
    position: 'relative',
    zIndex: 50,
  },
  moreBtn: {
    padding: 4,
  },
  popoverMenu: {
    position: 'absolute',
    top: 34,
    right: 0,
    width: 172,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 18,
    zIndex: 99,
  },
  popoverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  popoverText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  menuDismissLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
  },
  carouselWrap: {
    position: 'relative',
  },
  mediaContainer: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullMedia: {
    width: '100%',
    height: '100%',
  },
  heartBurstAtPoint: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  counterBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  counterBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  expandMediaBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(15,23,42,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoHint: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  actionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  actionCount: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  footerBody: {
    paddingHorizontal: 14,
    paddingTop: 2,
    gap: 5,
  },
  pendingBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pendingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  caption: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  captionAuthor: {
    fontWeight: '800',
  },
  moreText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  entityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 2,
  },
  entityTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  viewComments: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 1,
  },
  metaBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3,
  },
  categoryChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryChipText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  locInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 1,
  },
  locInlineText: {
    fontSize: 11.5,
  },
  taggedRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    marginTop: 4,
  },
  taggedRowText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  taggedModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  taggedModalSheet: {
    maxHeight: '65%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
  },
  taggedModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  taggedModalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  taggedUserItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
