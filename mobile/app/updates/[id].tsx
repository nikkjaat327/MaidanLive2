import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  RefreshCw,
  Send,
  Trash2,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { extractApiError } from '../../src/api/client';
import {
  COMMUNITY_SPORT_OPTIONS,
  POST_CATEGORY_OPTIONS,
  REPORT_REASONS,
  communityApi,
  type SocialCommentData,
  type SocialMediaItem,
  type SocialPostCategory,
  type SocialPostData,
} from '../../src/services/communityApi';
import { getSocketClient, retainCommunityRoom } from '../../src/socket/client';
import { enqueueLatestAction, isInteractionActive } from '../../src/utils/interactionQueue';
import {
  CommunityPostCard,
  formatRelativeTime,
} from '../../src/components/community/CommunityPostCard';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';

export default function PostDetailScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const postId = typeof id === 'string' ? id.trim() : '';
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const postKey = ['community-post-detail', postId, user?.id || 'guest'] as const;

  const postQuery = useQuery<SocialPostData>({
    queryKey: postKey,
    queryFn: () => communityApi.getPost(postId),
    enabled: Boolean(postId),
    staleTime: 25_000,
  });

  const [deletedError, setDeletedError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Comments state (inline on detail screen)
  const [comments, setComments] = useState<SocialCommentData[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [deletingCommentIds, setDeletingCommentIds] = useState<Set<string>>(() => new Set());
  const deletingCommentsRef = useRef<Set<string>>(new Set());
  const [reportCommentTarget, setReportCommentTarget] = useState<SocialCommentData | null>(null);

  // Edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [postCategory, setPostCategory] = useState<SocialPostCategory>('SPORTS_POST');
  const [postSport, setPostSport] = useState('Cricket');
  const [postCaption, setPostCaption] = useState('');
  const [postLocation, setPostLocation] = useState('');
  const [postImageUrls, setPostImageUrls] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  // Delete / Report modals
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const isModViewer = Boolean(
    user &&
      (['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(user.role || '') ||
        Boolean(user.permissions?.moderateChat))
  );

  const post = postQuery.data ?? null;

  const setPostCache = useCallback(
    (updater: (curr: SocialPostData) => SocialPostData) => {
      queryClient.setQueryData<SocialPostData>(postKey, (curr: SocialPostData | undefined) =>
        curr ? updater(curr) : curr
      );
    },
    [queryClient, postKey]
  );

  const loadComments = useCallback(async () => {
    if (!postId) return;
    setCommentsLoading(true);
    try {
      const list = await communityApi.listComments(postId);
      setComments(list);
    } catch {
      // Keep UI clean; retry on pull-to-refresh
    } finally {
      setCommentsLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    setDeletedError(null);
    void loadComments();
  }, [postId, loadComments]);

  // Real-time Socket.IO updates for this post
  useEffect(() => {
    if (!postId) return;
    const release = retainCommunityRoom();
    const socket = getSocketClient();

    const onFollowChanged = (payload: {
      followerUserId?: string;
      followingUserId?: string;
      targetUserId?: string;
      followStatus?: string;
      following?: boolean;
    }) => {
      if (!user) return;
      const targetId = payload?.targetUserId || payload?.followingUserId;
      if (!targetId || payload.followerUserId !== user.id) return;
      const isFollowing = payload.followStatus
        ? payload.followStatus === 'ACCEPTED'
        : Boolean(payload.following);
      setPostCache((curr) =>
        curr.authorUserId === targetId && curr.author
          ? { ...curr, author: { ...curr.author, isFollowedByMe: isFollowing } }
          : curr
      );
    };

    const lastVersions = new Map<string, number>();
    const acceptEventVersion = (key: string, version?: number): boolean => {
      if (typeof version !== 'number' || !Number.isFinite(version)) return true;
      const prev = lastVersions.get(key) ?? 0;
      if (version < prev) return false;
      lastVersions.set(key, version);
      return true;
    };

    const onPostLiked = (payload: { postId?: string; likesCount?: number; version?: number }) => {
      if (
        payload?.postId === postId &&
        typeof payload.likesCount === 'number' &&
        !isInteractionActive(`post-like:${postId}`) &&
        acceptEventVersion('like', payload.version)
      ) {
        setPostCache((curr) => ({ ...curr, likesCount: payload.likesCount! }));
      }
    };

    const onPostBookmarked = (payload: {
      postId?: string;
      bookmarksCount?: number;
      version?: number;
    }) => {
      if (
        payload?.postId === postId &&
        typeof payload.bookmarksCount === 'number' &&
        !isInteractionActive(`post-bookmark:${postId}`) &&
        acceptEventVersion('bookmark', payload.version)
      ) {
        setPostCache((curr) => ({ ...curr, bookmarksCount: payload.bookmarksCount! }));
      }
    };

    const onPostCommented = (payload: {
      postId?: string;
      commentsCount?: number;
      comment?: SocialCommentData;
      deletedCommentIds?: string[];
      version?: number;
    }) => {
      if (
        payload?.postId === postId &&
        typeof payload.commentsCount === 'number' &&
        acceptEventVersion('comment', payload.version)
      ) {
        setPostCache((curr) => ({ ...curr, commentsCount: payload.commentsCount! }));
        if (Array.isArray(payload.deletedCommentIds) && payload.deletedCommentIds.length > 0) {
          const removed = new Set(payload.deletedCommentIds);
          setComments((prev) =>
            prev.filter((c) => !removed.has(c.id) && !removed.has(c.parentCommentId || ''))
          );
        } else if (payload.comment?.id) {
          const incoming = payload.comment;
          setComments((prev) =>
            prev.some((c) => c.id === incoming.id) ? prev : [...prev, incoming]
          );
        } else {
          void loadComments();
        }
      }
    };

    const onPostShared = (payload: { postId?: string; sharesCount?: number }) => {
      if (payload?.postId === postId && typeof payload.sharesCount === 'number') {
        setPostCache((curr) => ({ ...curr, sharesCount: payload.sharesCount! }));
      }
    };

    const onPostDeleted = (payload: { postId?: string }) => {
      if (payload?.postId === postId) {
        setDeletedError('This update was deleted.');
        queryClient.removeQueries({ queryKey: postKey, exact: true });
      }
    };

    socket.on('community:follow-changed', onFollowChanged);
    socket.on('community:post:liked', onPostLiked);
    socket.on('community:post:bookmarked', onPostBookmarked);
    socket.on('community:post:commented', onPostCommented);
    socket.on('community:post:shared', onPostShared);
    socket.on('community:post:deleted', onPostDeleted);

    return () => {
      release();
      socket.off('community:follow-changed', onFollowChanged);
      socket.off('community:post:liked', onPostLiked);
      socket.off('community:post:bookmarked', onPostBookmarked);
      socket.off('community:post:commented', onPostCommented);
      socket.off('community:post:shared', onPostShared);
      socket.off('community:post:deleted', onPostDeleted);
    };
  }, [postId, user, queryClient, postKey, setPostCache, loadComments]);

  const onRefresh = useCallback(async () => {
    setBanner(null);
    await Promise.all([postQuery.refetch(), loadComments()]);
  }, [postQuery, loadComments]);

  const handleToggleLike = () => {
    if (!post) return;
    if (!user) {
      setBanner({ type: 'err', text: 'Please sign in to like updates.' });
      return;
    }
    const prevLiked = Boolean(post.likedByMe);
    const prevCount = Number(post.likesCount || 0);
    const nextLiked = !prevLiked;
    setPostCache((curr) => ({
      ...curr,
      likedByMe: nextLiked,
      likesCount: Math.max(0, prevCount + (nextLiked ? 1 : -1)),
    }));
    enqueueLatestAction(
      `post-like:${post.id}`,
      () => communityApi.setLike(post.id, nextLiked),
      {
        onSuccess: (res) => {
          setPostCache((curr) => ({
            ...curr,
            likedByMe: res.liked,
            likesCount: res.likesCount,
          }));
        },
        onError: (err) => {
          setPostCache((curr) => ({
            ...curr,
            likedByMe: prevLiked,
            likesCount: prevCount,
          }));
          setBanner({ type: 'err', text: extractApiError(err, 'Could not update like.') });
        },
      }
    );
  };

  const handleToggleBookmark = () => {
    if (!post) return;
    if (!user) {
      setBanner({ type: 'err', text: 'Please sign in to save updates.' });
      return;
    }
    const prevSaved = Boolean(post.bookmarkedByMe);
    const prevCount = Number(post.bookmarksCount || 0);
    const nextSaved = !prevSaved;
    setPostCache((curr) => ({
      ...curr,
      bookmarkedByMe: nextSaved,
      bookmarksCount: Math.max(0, prevCount + (nextSaved ? 1 : -1)),
    }));
    enqueueLatestAction(
      `post-bookmark:${post.id}`,
      () => communityApi.setBookmark(post.id, nextSaved),
      {
        onSuccess: (res) => {
          setPostCache((curr) => ({
            ...curr,
            bookmarkedByMe: res.bookmarked,
            bookmarksCount: res.bookmarksCount,
          }));
          setBanner({
            type: 'ok',
            text: res.bookmarked ? 'Saved to bookmarks.' : 'Removed from saved.',
          });
        },
        onError: (err) => {
          setPostCache((curr) => ({
            ...curr,
            bookmarkedByMe: prevSaved,
            bookmarksCount: prevCount,
          }));
          setBanner({ type: 'err', text: extractApiError(err, 'Could not update bookmark.') });
        },
      }
    );
  };

  const handleFollowAuthor = async (authorUserId: string) => {
    if (!post) return;
    if (!user) {
      setBanner({ type: 'err', text: 'Please sign in to follow users.' });
      return;
    }
    try {
      const res = await communityApi.toggleFollowUser(authorUserId);
      const isFollowing = res.followStatus === 'ACCEPTED';
      setPostCache((curr) =>
        curr.author
          ? { ...curr, author: { ...curr.author, isFollowedByMe: isFollowing } }
          : curr
      );
      void queryClient.invalidateQueries({ queryKey: ['community-posts'] });
      setBanner({
        type: 'ok',
        text:
          res.followStatus === 'ACCEPTED'
            ? 'Following user.'
            : res.followStatus === 'PENDING'
              ? 'Follow request sent.'
              : 'Unfollowed.',
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Unable to update follow status.'),
      });
    }
  };

  const handleShare = async () => {
    if (!post) return;
    try {
      await Share.share({
        message: `${post.author?.name || 'MaidanLive'}: ${post.caption}`,
      });
      const res = await communityApi.recordShare(post.id).catch(() => null);
      if (res) {
        setPostCache((curr) => ({ ...curr, sharesCount: res.sharesCount }));
      }
    } catch {
      // Dismissed
    }
  };

  const handleAddComment = async () => {
    if (!post || !commentText.trim()) return;
    if (!user) {
      setBanner({ type: 'err', text: 'Please sign in to comment.' });
      return;
    }
    setCommentBusy(true);
    try {
      const res = await communityApi.addComment(post.id, {
        text: commentText.trim(),
      });
      setCommentText('');
      setComments((prev) =>
        prev.some((c) => c.id === res.comment.id) ? prev : [...prev, res.comment]
      );
      setPostCache((curr) => ({ ...curr, commentsCount: res.commentsCount }));
      void queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Could not post comment.') });
    } finally {
      setCommentBusy(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!post || deletingCommentsRef.current.has(commentId)) return;
    deletingCommentsRef.current.add(commentId);
    setDeletingCommentIds(new Set(deletingCommentsRef.current));
    try {
      const res = await communityApi.deleteComment(post.id, commentId);
      const removed = new Set<string>(
        Array.isArray(res.deletedCommentIds) && res.deletedCommentIds.length > 0
          ? res.deletedCommentIds
          : [commentId]
      );
      setComments((prev) =>
        prev.filter((c) => !removed.has(c.id) && !removed.has(c.parentCommentId || ''))
      );
      setPostCache((curr) => ({ ...curr, commentsCount: res.commentsCount }));
      setBanner({ type: 'ok', text: 'Comment deleted.' });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Unable to delete comment.') });
    } finally {
      deletingCommentsRef.current.delete(commentId);
      setDeletingCommentIds(new Set(deletingCommentsRef.current));
    }
  };

  const confirmDeleteComment = (commentId: string) => {
    if (deletingCommentsRef.current.has(commentId)) return;
    Alert.alert(
      'Delete comment?',
      'This comment and any replies under it will be removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void handleDeleteComment(commentId),
        },
      ]
    );
  };

  const openEditModal = () => {
    if (!post) return;
    setPostCategory(post.category);
    setPostSport(post.sportType || 'Cricket');
    setPostCaption(post.caption);
    setPostLocation(post.location || '');
    setPostImageUrls(
      (post.mediaItems || [])
        .filter((m) => m.type === 'image')
        .map((m) => m.url)
        .join('\n')
    );
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!post || !postCaption.trim()) {
      setBanner({ type: 'err', text: 'Caption cannot be empty.' });
      return;
    }
    const imageItems: SocialMediaItem[] = postImageUrls
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//i.test(s))
      .map((url) => ({ type: 'image', url }));
    const existingVideos = (post.mediaItems || []).filter((m) => m.type === 'video');

    setEditBusy(true);
    try {
      const updated = await communityApi.updatePost(post.id, {
        category: postCategory,
        sportType: postSport,
        caption: postCaption.trim(),
        location: postLocation.trim(),
        mediaItems: [...imageItems, ...existingVideos],
      });
      queryClient.setQueryData<SocialPostData>(postKey, updated);
      void queryClient.invalidateQueries({ queryKey: ['community-posts'] });
      setEditOpen(false);
      setBanner({ type: 'ok', text: 'Update saved.' });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Unable to save update.') });
    } finally {
      setEditBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!post) return;
    setDeleteBusy(true);
    try {
      await communityApi.deletePost(post.id);
      void queryClient.invalidateQueries({ queryKey: ['community-posts'] });
      setDeleteOpen(false);
      router.replace('/updates' as never);
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Unable to delete post.') });
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!post) return;
    if (!user) {
      setBanner({ type: 'err', text: 'Please sign in to report content.' });
      return;
    }
    setReportBusy(true);
    try {
      const res = await communityApi.submitContentReport({
        targetType: reportCommentTarget ? 'comment' : 'post',
        targetId: reportCommentTarget ? reportCommentTarget.id : post.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportOpen(false);
      setReportCommentTarget(null);
      setReportDetails('');
      setBanner({ type: 'ok', text: res.message || 'Report submitted.' });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Unable to submit report.') });
    } finally {
      setReportBusy(false);
    }
  };

  const errorText =
    deletedError ||
    (postQuery.isError
      ? extractApiError(postQuery.error, 'Post not found or unavailable.')
      : null);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Update' }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={postQuery.isRefetching && !postQuery.isLoading}
              onRefresh={() => void onRefresh()}
              tintColor={COLORS.brand}
              colors={[COLORS.brand]}
              progressBackgroundColor={COLORS.surface}
            />
          }
        >
          {banner ? (
            <Pressable
              onPress={() => setBanner(null)}
              style={[
                styles.banner,
                banner.type === 'ok' ? styles.bannerOk : styles.bannerErr,
              ]}
            >
              {banner.type === 'ok' ? (
                <CheckCircle2 size={14} color={COLORS.emerald} />
              ) : (
                <AlertTriangle size={14} color={COLORS.live} />
              )}
              <Text style={styles.bannerText}>{banner.text}</Text>
            </Pressable>
          ) : null}

          {postQuery.isLoading && !post ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={COLORS.brand} />
              <Text style={styles.mutedText}>Loading update...</Text>
            </View>
          ) : errorText || !post ? (
            <View style={styles.emptyCard}>
              <AlertTriangle size={30} color={COLORS.brand} />
              <Text style={styles.emptyTitle}>
                {errorText || 'Update not found.'}
              </Text>
              <View style={styles.emptyBtnRow}>
                {!deletedError ? (
                  <Pressable
                    onPress={() => void postQuery.refetch()}
                    style={[styles.secondaryBtn, { flex: 1 }]}
                  >
                    <RefreshCw size={14} color={COLORS.textPrimary} />
                    <Text style={styles.secondaryBtnText}>Retry</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => router.replace('/updates' as never)}
                  style={[styles.primaryBtn, { flex: 1 }]}
                >
                  <Text style={styles.primaryBtnText}>Updates Feed</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              <CommunityPostCard
                post={post}
                currentUserId={user?.id}
                isDetailView
                onOpenAuthor={(uid) => router.push(`/users/${uid}` as never)}
                onFollowAuthor={(uid) => void handleFollowAuthor(uid)}
                onToggleLike={() => void handleToggleLike()}
                onToggleBookmark={() => void handleToggleBookmark()}
                onOpenComments={() => {}}
                onShare={() => void handleShare()}
                onEdit={openEditModal}
                onDelete={() => setDeleteOpen(true)}
                onReport={() => {
                  setReportReason(REPORT_REASONS[0]);
                  setReportDetails('');
                  setReportOpen(true);
                }}
                onOpenEntity={(route) => router.push(route as never)}
              />

              {/* Inline Comments Section */}
              <View style={styles.commentsCard}>
                <Text style={styles.commentsTitle}>
                  Comments ({post.commentsCount || comments.length})
                </Text>

                {commentsLoading ? (
                  <ActivityIndicator size="small" color={COLORS.brand} />
                ) : comments.length === 0 ? (
                  <Text style={styles.mutedText}>
                    No comments yet. Be the first to reply!
                  </Text>
                ) : (
                  comments.map((c) => {
                    const canDelete = Boolean(
                      user &&
                        (c.userId === user.id ||
                          post.authorUserId === user.id ||
                          isModViewer)
                    );
                    const canReport = Boolean(
                      user && (c.userId !== user.id || post.authorUserId === user.id)
                    );
                    return (
                      <View key={c.id} style={styles.commentRow}>
                        <TeamAvatar
                          name={c.author?.name || 'User'}
                          logoUrl={c.author?.avatarUrl}
                          size={32}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.commentAuthor}>
                            {c.author?.name || 'User'}{' '}
                            <Text style={styles.commentTime}>
                              {formatRelativeTime(c.createdAt)}
                            </Text>
                          </Text>
                          <Text style={styles.commentBody}>{c.text}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          {canReport ? (
                            <Pressable
                              onPress={() => {
                                setReportCommentTarget(c);
                                setReportReason(REPORT_REASONS[1]);
                                setReportDetails('');
                                setReportOpen(true);
                              }}
                              hitSlop={8}
                              accessibilityLabel="Report comment"
                            >
                              <Flag size={13} color={COLORS.textMuted} />
                            </Pressable>
                          ) : null}
                          {canDelete ? (
                            <Pressable
                              disabled={deletingCommentIds.has(c.id)}
                              onPress={() => confirmDeleteComment(c.id)}
                              hitSlop={8}
                              accessibilityLabel="Delete comment"
                              style={deletingCommentIds.has(c.id) ? { opacity: 0.45 } : undefined}
                            >
                              <Trash2 size={14} color={COLORS.live} />
                            </Pressable>
                          ) : null}
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </>
          )}
        </ScrollView>

        {post && !errorText ? (
          <View style={styles.composer}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder={user ? 'Write a comment...' : 'Sign in to comment'}
              placeholderTextColor={COLORS.textMuted}
              style={styles.composerInput}
              editable={Boolean(user)}
              maxLength={600}
            />
            <Pressable
              disabled={commentBusy || !commentText.trim() || !user}
              onPress={() => void handleAddComment()}
              style={[
                styles.sendBtn,
                (commentBusy || !commentText.trim() || !user) && { opacity: 0.5 },
              ]}
            >
              {commentBusy ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Send size={16} color={COLORS.white} />
              )}
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {/* Edit Modal */}
      <Modal
        visible={editOpen}
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.dialogTitle}>Edit Update</Text>
            <Pressable onPress={() => setEditOpen(false)} hitSlop={8}>
              <X size={20} color={COLORS.textPrimary} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.chipRow}>
              {POST_CATEGORY_OPTIONS.map((c) => (
                <Pressable
                  key={c.value}
                  onPress={() => setPostCategory(c.value)}
                  style={[
                    styles.filterChip,
                    postCategory === c.value && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      postCategory === c.value && { color: COLORS.white },
                    ]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Sport</Text>
            <View style={styles.chipRow}>
              {COMMUNITY_SPORT_OPTIONS.map((sp) => (
                <Pressable
                  key={sp}
                  onPress={() => setPostSport(sp)}
                  style={[
                    styles.filterChip,
                    postSport === sp && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      postSport === sp && { color: COLORS.white },
                    ]}
                  >
                    {sp}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Caption *</Text>
            <TextInput
              value={postCaption}
              onChangeText={setPostCaption}
              style={[styles.input, { minHeight: 110, textAlignVertical: 'top' }]}
              multiline
              maxLength={1500}
            />
            <Text style={styles.fieldLabel}>Location</Text>
            <TextInput
              value={postLocation}
              onChangeText={setPostLocation}
              style={styles.input}
              maxLength={100}
            />
            <Text style={styles.fieldLabel}>Photo URLs (one per line)</Text>
            <TextInput
              value={postImageUrls}
              onChangeText={setPostImageUrls}
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              autoCapitalize="none"
            />
            <Pressable
              disabled={editBusy}
              onPress={() => void handleSaveEdit()}
              style={[styles.primaryBtn, editBusy && { opacity: 0.6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {editBusy ? 'Saving...' : 'Save Changes'}
              </Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Delete Modal */}
      <Modal
        visible={deleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!deleteBusy) setDeleteOpen(false); }}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => { if (!deleteBusy) setDeleteOpen(false); }}
        >
          <Pressable style={styles.dialogCard} onPress={() => {}}>
            <Text style={styles.dialogTitle}>Delete Update?</Text>
            <Text style={styles.mutedText}>
              This update will be permanently removed from the feed.
            </Text>
            <View style={styles.emptyBtnRow}>
              <Pressable
                disabled={deleteBusy}
                onPress={() => setDeleteOpen(false)}
                style={[styles.secondaryBtn, { flex: 1 }]}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={deleteBusy}
                onPress={() => void handleConfirmDelete()}
                style={[styles.dangerBtn, { flex: 1 }, deleteBusy && { opacity: 0.6 }]}
              >
                <Text style={styles.primaryBtnText}>
                  {deleteBusy ? 'Deleting...' : 'Delete'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Report Modal */}
      <Modal
        visible={reportOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!reportBusy) {
            setReportOpen(false);
            setReportCommentTarget(null);
          }
        }}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => {
            if (!reportBusy) {
              setReportOpen(false);
              setReportCommentTarget(null);
            }
          }}
        >
          <Pressable style={styles.dialogCard} onPress={() => {}}>
            <View style={styles.modalHeaderInline}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Flag size={16} color={COLORS.live} />
                <Text style={styles.dialogTitle}>
                  {reportCommentTarget ? 'Report Comment' : 'Report Update'}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  setReportOpen(false);
                  setReportCommentTarget(null);
                }}
                hitSlop={8}
              >
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            <View style={styles.chipRow}>
              {REPORT_REASONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setReportReason(r)}
                  style={[
                    styles.filterChip,
                    reportReason === r && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      reportReason === r && { color: COLORS.white },
                    ]}
                  >
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Optional details..."
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              maxLength={350}
            />
            <Pressable
              disabled={reportBusy}
              onPress={() => void handleSubmitReport()}
              style={[styles.dangerBtn, reportBusy && { opacity: 0.6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {reportBusy ? 'Submitting...' : 'Submit Report'}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
    gap: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  bannerOk: {
    backgroundColor: COLORS.emeraldSoft,
    borderColor: 'rgba(16,185,129,0.4)',
  },
  bannerErr: {
    backgroundColor: COLORS.liveSoft,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  bannerText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 8,
  },
  mutedText: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  primaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  secondaryBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  dangerBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.live,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  commentsTitle: {
    color: COLORS.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  commentAuthor: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  commentTime: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  commentBody: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  composerInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalHeaderInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalBody: {
    padding: 16,
    gap: 12,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 18,
  },
  dialogCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  dialogTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  filterChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13.5,
  },
});
