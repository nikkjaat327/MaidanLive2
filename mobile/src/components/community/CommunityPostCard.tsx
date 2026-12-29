import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BadgeCheck,
  Bookmark,
  Building2,
  EyeOff,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Pencil,
  Play,
  Share2,
  Trash2,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react-native';
import { resolveApiMediaUrl } from '../../api/client';
import {
  POST_CATEGORY_LABELS,
  type SocialPostData,
} from '../../services/communityApi';
import { TeamAvatar } from '../home/TeamAvatar';
import { COLORS } from '../../theme/colors';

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
}) {
  const isOwner = Boolean(currentUserId && post.authorUserId === currentUserId);
  const authorName = post.author?.name || 'Community Member';
  const categoryLabel =
    POST_CATEGORY_LABELS[post.category] || post.category.replace(/_/g, ' ');
  const media = post.mediaItems || [];
  const metaLine = [
    post.author?.username ? `@${post.author.username}` : '',
    formatRelativeTime(post.createdAt),
  ]
    .filter(Boolean)
    .join(' · ');

  const openExternalVideo = (rawUrl?: string) => {
    const resolved = resolveApiMediaUrl(rawUrl || '') || rawUrl || '';
    if (isSafeHttpUrl(resolved)) {
      void Linking.openURL(resolved).catch(() => {});
    }
  };

  return (
    <View style={styles.card}>
      {/* Author header */}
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
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={styles.authorName} numberOfLines={1}>
              {authorName}
            </Text>
            <Text style={styles.authorMeta} numberOfLines={1}>
              {metaLine}
            </Text>
          </View>
        </Pressable>

        {!isOwner && post.author && onFollowAuthor ? (
          <Pressable
            onPress={() => onFollowAuthor(post.authorUserId)}
            style={[
              styles.followBtn,
              post.author.isFollowedByMe && styles.followingBtn,
            ]}
          >
            <Text
              style={[
                styles.followBtnText,
                post.author.isFollowedByMe && styles.followingBtnText,
              ]}
            >
              {post.author.isFollowedByMe ? 'Following' : 'Follow'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Badges & location */}
      <View style={styles.tagRow}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{categoryLabel}</Text>
        </View>
        {post.sportType ? (
          <View style={styles.sportBadge}>
            <Text style={styles.sportBadgeText}>{post.sportType}</Text>
          </View>
        ) : null}
        {post.approvalStatus === 'PENDING' ? (
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingBadgeText}>Pending Review</Text>
          </View>
        ) : null}
        {post.location ? (
          <View style={styles.locWrap}>
            <MapPin size={11} color={COLORS.textMuted} />
            <Text style={styles.locText} numberOfLines={1}>
              {post.location}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Caption */}
      {post.caption ? (
        <Pressable
          disabled={isDetailView || !onOpenDetail}
          onPress={() => onOpenDetail?.(post)}
        >
          <Text
            style={styles.caption}
            numberOfLines={isDetailView ? undefined : 5}
          >
            {post.caption}
          </Text>
          {!isDetailView && post.caption.length > 210 && onOpenDetail ? (
            <Text style={styles.readMore}>View full update</Text>
          ) : null}
        </Pressable>
      ) : null}

      {/* Linked Entity Chips */}
      {post.linkedTournament && onOpenEntity ? (
        <Pressable
          onPress={() => onOpenEntity(`/tournament/${post.linkedTournament!.id}`)}
          style={styles.entityCard}
        >
          <Trophy size={15} color={COLORS.brand} />
          <View style={{ flex: 1 }}>
            <Text style={styles.entityEyebrow}>LINKED TOURNAMENT</Text>
            <Text style={styles.entityTitle} numberOfLines={1}>
              {post.linkedTournament.name}
            </Text>
          </View>
        </Pressable>
      ) : null}

      {post.linkedAcademy && onOpenEntity ? (
        <Pressable
          onPress={() => onOpenEntity(`/academies/${post.linkedAcademy!.id}`)}
          style={styles.entityCard}
        >
          <Building2 size={15} color={COLORS.emerald} />
          <View style={{ flex: 1 }}>
            <Text style={styles.entityEyebrow}>LINKED ACADEMY</Text>
            <Text style={styles.entityTitle} numberOfLines={1}>
              {post.linkedAcademy.name}
              {post.linkedAcademy.city ? ` · ${post.linkedAcademy.city}` : ''}
            </Text>
          </View>
        </Pressable>
      ) : null}

      {post.linkedTeam && onOpenEntity ? (
        <Pressable
          onPress={() => onOpenEntity(`/teams/${post.linkedTeam!.id}`)}
          style={styles.entityCard}
        >
          <Users size={15} color={COLORS.brand} />
          <View style={{ flex: 1 }}>
            <Text style={styles.entityEyebrow}>LINKED TEAM</Text>
            <Text style={styles.entityTitle} numberOfLines={1}>
              {post.linkedTeam.name}
              {post.linkedTeam.city ? ` · ${post.linkedTeam.city}` : ''}
            </Text>
          </View>
        </Pressable>
      ) : null}

      {post.linkedPlayer && onOpenEntity ? (
        <Pressable
          onPress={() => onOpenEntity(`/players/${post.linkedPlayer!.id}`)}
          style={styles.entityCard}
        >
          {post.linkedPlayer.isVerified ? (
            <BadgeCheck size={15} color={COLORS.emerald} />
          ) : (
            <UserCheck size={15} color={COLORS.brand} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.entityEyebrow}>LINKED PLAYER</Text>
            <Text style={styles.entityTitle} numberOfLines={1}>
              {post.linkedPlayer.name}
              {post.linkedPlayer.sportType ? ` · ${post.linkedPlayer.sportType}` : ''}
            </Text>
          </View>
        </Pressable>
      ) : null}

      {/* Media Gallery */}
      {media.length === 1 ? (
        media[0].type === 'video' ? (
          <Pressable
            onPress={() => openExternalVideo(media[0].url)}
            style={styles.videoBox}
          >
            {media[0].thumbnailUrl ? (
              <Image
                source={{
                  uri:
                    resolveApiMediaUrl(media[0].thumbnailUrl) ||
                    media[0].thumbnailUrl,
                }}
                style={styles.mediaSingle}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.mediaSingle, styles.videoPlaceholder]} />
            )}
            <View style={styles.videoOverlay}>
              <View style={styles.playCircle}>
                <Play size={22} color={COLORS.white} />
              </View>
              <Text style={styles.videoHint}>Tap to open video clip</Text>
            </View>
          </Pressable>
        ) : media[0].type === 'image' ? (
          <Image
            source={{
              uri: resolveApiMediaUrl(media[0].url) || media[0].url,
            }}
            style={styles.mediaSingle}
            resizeMode="cover"
          />
        ) : null
      ) : media.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.mediaStrip}
        >
          {media.map((m, idx) =>
            m.type === 'video' ? (
              <Pressable
                key={`${m.url}-${idx}`}
                onPress={() => openExternalVideo(m.url)}
                style={styles.mediaStripVideo}
              >
                {m.thumbnailUrl ? (
                  <Image
                    source={{
                      uri:
                        resolveApiMediaUrl(m.thumbnailUrl) || m.thumbnailUrl,
                    }}
                    style={styles.mediaStripItem}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    style={[styles.mediaStripItem, styles.videoPlaceholder]}
                  />
                )}
                <View style={styles.videoOverlay}>
                  <View style={styles.playCircle}>
                    <Play size={18} color={COLORS.white} />
                  </View>
                </View>
              </Pressable>
            ) : (
              <Image
                key={`${m.url}-${idx}`}
                source={{ uri: resolveApiMediaUrl(m.url) || m.url }}
                style={styles.mediaStripItem}
                resizeMode="cover"
              />
            )
          )}
        </ScrollView>
      ) : null}

      {/* Engagement Actions */}
      <View style={styles.actionsRow}>
        <View style={styles.actionsLeft}>
          <Pressable
            onPress={() => onToggleLike(post.id)}
            style={styles.actionBtn}
            hitSlop={6}
          >
            <Heart
              size={18}
              color={post.likedByMe ? COLORS.live : COLORS.textSecondary}
              fill={post.likedByMe ? COLORS.live : 'transparent'}
            />
            <Text
              style={[
                styles.actionText,
                post.likedByMe && { color: COLORS.live },
              ]}
            >
              {post.likesCount}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onOpenComments(post)}
            style={styles.actionBtn}
            hitSlop={6}
          >
            <MessageCircle size={18} color={COLORS.textSecondary} />
            <Text style={styles.actionText}>{post.commentsCount}</Text>
          </Pressable>

          <Pressable
            onPress={() => onShare(post)}
            style={styles.actionBtn}
            hitSlop={6}
          >
            <Share2 size={17} color={COLORS.textSecondary} />
            <Text style={styles.actionText}>{post.sharesCount}</Text>
          </Pressable>
        </View>

        <View style={styles.actionsRight}>
          <Pressable
            onPress={() => onToggleBookmark(post.id)}
            style={styles.iconAction}
            hitSlop={6}
          >
            <Bookmark
              size={18}
              color={post.bookmarkedByMe ? COLORS.brand : COLORS.textSecondary}
              fill={post.bookmarkedByMe ? COLORS.brand : 'transparent'}
            />
          </Pressable>

          {isOwner && onEdit ? (
            <Pressable
              onPress={() => onEdit(post)}
              style={styles.iconAction}
              hitSlop={6}
            >
              <Pencil size={16} color={COLORS.textMuted} />
            </Pressable>
          ) : null}

          {isOwner && onDelete ? (
            <Pressable
              onPress={() => onDelete(post)}
              style={styles.iconAction}
              hitSlop={6}
            >
              <Trash2 size={16} color={COLORS.live} />
            </Pressable>
          ) : null}

          {!isOwner && onHide ? (
            <Pressable
              onPress={() => onHide(post)}
              style={styles.iconAction}
              hitSlop={6}
            >
              <EyeOff size={16} color={COLORS.textMuted} />
            </Pressable>
          ) : null}

          {!isOwner && onReport ? (
            <Pressable
              onPress={() => onReport(post)}
              style={styles.iconAction}
              hitSlop={6}
            >
              <Flag size={16} color={COLORS.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  authorLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authorName: {
    color: COLORS.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
  },
  authorMeta: {
    color: COLORS.textMuted,
    fontSize: 11.5,
  },
  followBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: COLORS.brand,
  },
  followingBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  followBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  followingBtnText: {
    color: COLORS.textSecondary,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  categoryBadge: {
    backgroundColor: COLORS.brandSoft,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryBadgeText: {
    color: COLORS.brand,
    fontSize: 10.5,
    fontWeight: '800',
  },
  sportBadge: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sportBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    fontWeight: '700',
  },
  pendingBadge: {
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pendingBadgeText: {
    color: COLORS.amber,
    fontSize: 10.5,
    fontWeight: '800',
  },
  locWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 1,
  },
  locText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  caption: {
    color: COLORS.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  readMore: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  entityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  entityEyebrow: {
    color: COLORS.textMuted,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  entityTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  mediaSingle: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
  },
  mediaStrip: {
    gap: 8,
  },
  mediaStripItem: {
    width: 240,
    height: 190,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
  },
  mediaStripVideo: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoBox: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoPlaceholder: {
    backgroundColor: COLORS.surfaceMuted,
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  playCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoHint: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  actionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  actionText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  iconAction: {
    padding: 4,
  },
});
