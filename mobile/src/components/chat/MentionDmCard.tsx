import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AtSign, CopyPlus, Play, ImageOff } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { CachedImage } from '../common/CachedImage';
import { resolveApiMediaUrl } from '../../api/client';
import type { DirectMessageItem } from '../../services/messagesApi';

interface MentionDmCardProps {
  msg: DirectMessageItem;
  isMine: boolean;
  onViewStory: (huddleId: string) => void;
  onAddToStory: (huddleId: string) => void;
  onViewPost: (postId: string) => void;
  loadingReshareId?: string | null;
}

export function MentionDmCard({
  msg,
  isMine,
  onViewStory,
  onAddToStory,
  onViewPost,
  loadingReshareId,
}: MentionDmCardProps) {
  const { colors, isDark } = useTheme();
  const sp = (msg.sharedPayload || {}) as Record<string, any>;
  const contentStatus = String(sp.contentStatus || 'available');
  const isStoryMention = msg.messageType === 'huddle_mention';
  const isPostMention = msg.messageType === 'post_mention';

  const cardBg = isMine
    ? isDark
      ? 'rgba(15,23,42,0.88)'
      : 'rgba(15,23,42,0.92)'
    : colors.surface;
  const headingColor = isMine || isDark ? colors.white : colors.text;
  const subColor = isMine || isDark ? 'rgba(226,232,240,0.78)' : colors.muted;
  const previewBg = isDark ? '#0B1221' : '#0F172A';

  if (isStoryMention) {
    const huddleId = String(sp.huddleId || '');
    const authorHandle = sp.authorUsername
      ? `@${String(sp.authorUsername).replace(/^@/, '')}`
      : String(sp.authorName || 'Someone');
    const targetHandle = sp.mentionedUsername
      ? `@${String(sp.mentionedUsername).replace(/^@/, '')}`
      : sp.mentionedName
        ? `@${String(sp.mentionedName)}`
        : '@you';
    const expiresAtMs = sp.expiresAt ? new Date(String(sp.expiresAt)).getTime() : 0;
    const isExpiredByTime = Boolean(expiresAtMs > 0 && expiresAtMs <= Date.now());
    const unavailable =
      isExpiredByTime ||
      contentStatus === 'deleted' ||
      contentStatus === 'expired' ||
      contentStatus === 'restricted';
    const canReshare = !unavailable && sp.canReshare !== false;
    const mediaType = String(sp.mediaType || 'image');
    const rawPreview =
      mediaType === 'video' ? sp.thumbnailUrl || sp.mediaUrl : sp.mediaUrl || sp.thumbnailUrl;
    const previewUri = rawPreview ? resolveApiMediaUrl(String(rawPreview)) : '';
    const avatarUri = sp.authorAvatarUrl ? resolveApiMediaUrl(String(sp.authorAvatarUrl)) : '';
    const busy = Boolean(loadingReshareId && loadingReshareId === huddleId);

    return (
      <View
        style={[
          styles.cardWrap,
          {
            backgroundColor: cardBg,
            borderLeftColor: colors.brand,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={[styles.atBadge, { backgroundColor: colors.brand }]}>
            <AtSign size={14} color={colors.white} strokeWidth={2.6} />
          </View>
          <Text style={[styles.headerText, { color: headingColor }]} numberOfLines={2}>
            {isMine ? (
              <>
                You mentioned{' '}
                <Text style={{ color: colors.brand, fontWeight: '800' }}>{targetHandle}</Text> in
                your story
              </>
            ) : (
              <>
                <Text style={{ color: colors.brand, fontWeight: '800' }}>{authorHandle}</Text>{' '}
                mentioned you in their story
              </>
            )}
          </Text>
        </View>

        <Pressable
          disabled={unavailable || !huddleId}
          onPress={() => onViewStory(huddleId)}
          style={[styles.storyPreview, { backgroundColor: previewBg, opacity: unavailable ? 0.86 : 1 }]}
        >
          {unavailable ? (
            <View style={styles.unavailableBox}>
              <ImageOff size={22} color={colors.muted} />
              <Text style={styles.unavailableTitle}>
                {String(
                  sp.unavailableReason ||
                    (isExpiredByTime
                      ? 'This story has expired.'
                      : 'This story is no longer available.')
                )}
              </Text>
            </View>
          ) : mediaType === 'text' ? (
            <View style={[styles.textStoryBox, { backgroundColor: colors.brandDark }]}>
              <Text style={styles.textStoryCopy} numberOfLines={5}>
                {String(sp.textCard?.text || sp.caption || 'Story')}
              </Text>
            </View>
          ) : previewUri ? (
            <CachedImage
              uri={previewUri}
              style={styles.fillImg}
              contentFit="cover"
            />
          ) : (
            <View style={styles.unavailableBox}>
              <Text style={styles.unavailableTitle}>Story preview</Text>
            </View>
          )}

          {!unavailable ? (
            <>
              <View style={styles.storyTopOverlay}>
                {avatarUri ? (
                  <CachedImage uri={avatarUri} style={styles.miniAvatar} contentFit="cover" />
                ) : (
                  <View style={[styles.miniAvatarFallback, { backgroundColor: colors.brand }]}>
                    <Text style={styles.miniAvatarInitial}>
                      {String(sp.authorName || 'A').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <Text style={styles.overlayHandle} numberOfLines={1}>
                  {authorHandle}
                </Text>
              </View>

              {mediaType === 'video' ? (
                <View style={styles.playBadgeWrap}>
                  <View style={styles.playBadge}>
                    <Play size={14} color={colors.white} fill={colors.white} />
                  </View>
                </View>
              ) : null}

              {!isMine ? (
                <View style={styles.mentionPillWrap}>
                  <View style={styles.mentionPill}>
                    <Text style={styles.mentionPillText} numberOfLines={1}>
                      {targetHandle}
                    </Text>
                  </View>
                </View>
              ) : null}
            </>
          ) : null}
        </Pressable>

        {!isMine ? (
          <Pressable
            disabled={!canReshare || busy}
            onPress={() => onAddToStory(huddleId)}
            style={[
              styles.ctaBtn,
              {
                backgroundColor: canReshare ? colors.brand : colors.surfaceMuted,
                opacity: canReshare ? 1 : 0.72,
              },
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <CopyPlus size={15} color={canReshare ? colors.white : colors.muted} />
            )}
            <Text
              style={[
                styles.ctaBtnText,
                { color: canReshare ? colors.white : colors.muted },
              ]}
            >
              {canReshare
                ? 'Add to your story'
                : unavailable
                  ? 'Story unavailable'
                  : 'Resharing disabled'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  if (isPostMention) {
    const postId = String(sp.postId || '');
    const unavailable = contentStatus === 'deleted' || contentStatus === 'restricted';
    const mentionRemoved = contentStatus === 'mention_removed';
    const authorHandle = sp.authorUsername
      ? `@${String(sp.authorUsername).replace(/^@/, '')}`
      : String(sp.authorName || 'Someone');
    const targetHandle = sp.mentionedUsername
      ? `@${String(sp.mentionedUsername).replace(/^@/, '')}`
      : sp.mentionedName
        ? `@${String(sp.mentionedName)}`
        : '@you';
    const mediaItems = Array.isArray(sp.mediaItems) ? sp.mediaItems : [];
    const lead = mediaItems[0] || null;
    const rawThumb = lead
      ? lead.type === 'video'
        ? lead.thumbnailUrl || lead.url
        : lead.url || sp.thumbnailUrl
      : sp.thumbnailUrl;
    const thumbUri = rawThumb ? resolveApiMediaUrl(String(rawThumb)) : '';
    const avatarUri = sp.authorAvatarUrl ? resolveApiMediaUrl(String(sp.authorAvatarUrl)) : '';
    const mediaCount = Number(sp.mediaCount || mediaItems.length || 0);

    return (
      <View
        style={[
          styles.cardWrap,
          {
            backgroundColor: cardBg,
            borderLeftColor: colors.brand,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={[styles.atBadge, { backgroundColor: colors.brand }]}>
            <AtSign size={14} color={colors.white} strokeWidth={2.6} />
          </View>
          <Text style={[styles.headerText, { color: headingColor }]} numberOfLines={2}>
            {isMine ? (
              <>
                You mentioned{' '}
                <Text style={{ color: colors.brand, fontWeight: '800' }}>{targetHandle}</Text> in a
                post
              </>
            ) : (
              <>
                <Text style={{ color: colors.brand, fontWeight: '800' }}>{authorHandle}</Text>{' '}
                mentioned you in a post
              </>
            )}
          </Text>
        </View>

        {unavailable ? (
          <View style={[styles.unavailableCard, { backgroundColor: previewBg, borderColor: colors.border }]}>
            <ImageOff size={20} color={colors.muted} />
            <Text style={styles.unavailableTitle}>
              {String(sp.unavailableReason || 'This post is no longer available.')}
            </Text>
            <Text style={[styles.unavailableSub, { color: colors.muted }]}>
              Message history preserved.
            </Text>
          </View>
        ) : (
          <Pressable
            disabled={!postId}
            onPress={() => onViewPost(postId)}
            style={[
              styles.postInnerCard,
              { backgroundColor: previewBg, borderColor: 'rgba(255,255,255,0.12)' },
            ]}
          >
            <View style={styles.postInnerHeader}>
              {avatarUri ? (
                <CachedImage uri={avatarUri} style={styles.miniAvatar} contentFit="cover" />
              ) : (
                <View style={[styles.miniAvatarFallback, { backgroundColor: colors.brand }]}>
                  <Text style={styles.miniAvatarInitial}>
                    {String(sp.authorName || 'A').charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <Text style={styles.overlayHandle} numberOfLines={1}>
                {authorHandle}
              </Text>
            </View>

            {thumbUri ? (
              <View style={styles.postThumbWrap}>
                <CachedImage uri={thumbUri} style={styles.fillImg} contentFit="cover" />
                {mediaCount > 1 ? (
                  <View style={styles.carouselBadge}>
                    <Text style={styles.carouselBadgeText}>1/{mediaCount}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.postInnerFooter}>
              {sp.caption ? (
                <Text style={styles.postCaption} numberOfLines={2}>
                  <Text style={{ fontWeight: '800' }}>{authorHandle} </Text>
                  {String(sp.caption)}
                </Text>
              ) : null}
              <Text style={[styles.postWithText, { color: subColor }]} numberOfLines={1}>
                {mentionRemoved
                  ? 'Mention was removed from this post'
                  : `With ${targetHandle}`}
              </Text>
            </View>
          </Pressable>
        )}

        <Pressable
          disabled={unavailable || !postId}
          onPress={() => onViewPost(postId)}
          style={[
            styles.ctaBtn,
            {
              backgroundColor: unavailable ? colors.surfaceMuted : colors.brand,
              opacity: unavailable ? 0.72 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.ctaBtnText,
              { color: unavailable ? colors.muted : colors.white },
            ]}
          >
            {unavailable ? 'Unavailable' : 'View Post'}
          </Text>
        </Pressable>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  cardWrap: {
    width: 236,
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 3.5,
    padding: 10,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  atBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  storyPreview: {
    width: '100%',
    aspectRatio: 9 / 14,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  fillImg: {
    width: '100%',
    height: '100%',
  },
  textStoryBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  textStoryCopy: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  storyTopOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    backgroundColor: 'rgba(2,6,23,0.48)',
  },
  miniAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  miniAvatarFallback: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAvatarInitial: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  overlayHandle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  playBadgeWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(2,6,23,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  mentionPillWrap: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    right: 10,
    alignItems: 'center',
  },
  mentionPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(2,6,23,0.74)',
  },
  mentionPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  unavailableBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    gap: 6,
  },
  unavailableCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  unavailableTitle: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  unavailableSub: {
    fontSize: 11,
    textAlign: 'center',
  },
  postInnerCard: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
  },
  postInnerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  postThumbWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    position: 'relative',
  },
  carouselBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(2,6,23,0.72)',
  },
  carouselBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  postInnerFooter: {
    paddingHorizontal: 9,
    paddingVertical: 8,
    gap: 3,
  },
  postCaption: {
    color: '#F8FAFC',
    fontSize: 11.5,
    lineHeight: 15,
  },
  postWithText: {
    fontSize: 11,
    fontWeight: '600',
  },
  ctaBtn: {
    minHeight: 38,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  ctaBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
});
