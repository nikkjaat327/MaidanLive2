import { customerApi, getViewerApi, publicApi } from '../api/client';
import {
  appendFileToFormData,
  postMultipartFormData,
} from '../utils/mediaPicker';

export type SocialPostCategory =
  | 'SPORTS_POST'
  | 'TEAM_UPDATE'
  | 'PLAYER_UPDATE'
  | 'TOURNAMENT_ANNOUNCEMENT'
  | 'ACADEMY_ANNOUNCEMENT'
  | 'MATCH_MEDIA'
  | 'SPORTS_EVENT'
  | 'GENERAL';

export interface SocialMediaItem {
  type: 'image' | 'video' | 'audio';
  url: string;
  publicId?: string;
  resourceType?: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
  skillId?: string;
}

export interface SocialAuthorSummary {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  city?: string;
  favoriteSport?: string;
  isFollowedByMe?: boolean;
  followsMe?: boolean;
}

export type SocialTagEntityType =
  | 'user'
  | 'player'
  | 'team'
  | 'tournament'
  | 'academy'
  | 'match';

export interface SocialCaptionMention {
  entityType: SocialTagEntityType;
  entityId: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  isVerified?: boolean;
}

export interface SocialMediaTag {
  id: string;
  mediaIndex: number;
  entityType: SocialTagEntityType;
  entityId: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  isVerified?: boolean;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  styleVariant?: string;
  isVisible: boolean;
  approvalStatus?: 'approved' | 'pending' | 'rejected';
}

export interface SocialEntitySearchResult {
  key: string;
  entityType: SocialTagEntityType;
  entityId: string;
  displayName: string;
  username: string;
  subtitle: string;
  avatarUrl: string;
  isVerified: boolean;
}

export interface SocialPostData {
  id: string;
  _id?: string;
  authorUserId: string;
  author: SocialAuthorSummary | null;
  category: SocialPostCategory;
  sportType: string;
  caption: string;
  location: string;
  mediaItems: SocialMediaItem[];
  linkedTournament?: {
    id: string;
    name: string;
    sportType: string;
    location: string;
    logoUrl: string;
    startDate?: string | null;
    endDate?: string | null;
    status: string;
    registrationOpen: boolean;
    organizerName: string;
  } | null;
  linkedAcademy?: {
    id: string;
    name: string;
    city: string;
    state: string;
    logoUrl: string;
    admissionOpen: boolean;
  } | null;
  linkedTeam?: {
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
    captainName: string;
  } | null;
  linkedPlayer?: {
    id: string;
    uniquePlayerId?: string | null;
    name: string;
    sportType: string;
    role: string;
    jerseyNumber?: number | null;
    avatarUrl: string;
    isVerified: boolean;
  } | null;
  tournamentMeta?: {
    pamphletTitle?: string;
    scheduleSummary?: string;
    registrationNote?: string;
    matchDate?: string;
    city?: string;
  };
  captionMentions?: SocialCaptionMention[];
  mediaTags?: SocialMediaTag[];
  showMediaTags?: boolean;
  targetRoute: string;
  hashtags: string[];
  taggedUsers?: Array<{
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
  }>;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  bookmarksCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  isSuggested?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SocialCommentData {
  id: string;
  postId: string;
  userId: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  parentCommentId: string | null;
  text: string;
  createdAt: string;
}

export interface HuddleReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export type StoryAudienceSetting =
  | 'public'
  | 'followers'
  | 'team_only'
  | 'close_friends'
  | 'custom';
export type StoryReplyPrivacySetting = 'everyone' | 'followers' | 'off';
export type StoryMentionPrivacySetting = 'everyone' | 'following' | 'nobody';

export interface StorySettings {
  defaultAudience: StoryAudienceSetting;
  whoCanReply: StoryReplyPrivacySetting;
  whoCanMention: StoryMentionPrivacySetting;
  allowResharing: boolean;
  archiveEnabled: boolean;
  autoPlayNextSlide: boolean;
  defaultMuted: boolean;
  showProgressBars: boolean;
  showProfileHeader: boolean;
  enableEmojiReactions: boolean;
  enableReplies: boolean;
  enableSharing: boolean;
  closeFriendsIds: string[];
  hideStoryFromUserIds: string[];
  customAllowedUserIds: string[];
  mutedStoryAuthorIds: string[];
}

export interface StoryUserSummary {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
}

export interface HuddleArchiveItem {
  id: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  caption: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType: string;
  privacy: StoryAudienceSetting;
  viewsCount: number;
  createdAt: string;
  expiresAt: string;
  isExpired: boolean;
}

export interface HuddleActivityResponse {
  totalReactions: number;
  totalReplies: number;
  emojiSummary: Array<{ emoji: string; count: number }>;
  reactions: Array<{
    emoji: string;
    createdAt: string;
    user: StoryUserSummary;
  }>;
  replies: Array<{
    id: string;
    text: string;
    createdAt: string;
    user: StoryUserSummary;
  }>;
}

export interface StoryHighlightItem {
  id: string;
  ownerUserId: string;
  title: string;
  coverUrl: string;
  order: number;
  items: Array<{
    id: string;
    mediaType: 'image' | 'video' | 'text';
    mediaUrl: string;
    thumbnailUrl?: string;
    caption?: string;
    textCard?: { text: string; bgStyle: string } | null;
    createdAt: string;
  }>;
}

export interface HuddleMentionEntity {
  entityType: 'user' | 'player' | 'team' | 'academy' | 'tournament';
  entityId: string;
  name: string;
  username?: string;
  avatarUrl?: string;
  sportType?: string;
  isVerified?: boolean;
  isVisible?: boolean;
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  styleVariant?: string;
}

export interface HuddleStickerItem {
  id: string;
  type: 'poll' | 'question' | 'emoji' | 'live_score' | 'player_stats' | 'academy';
  label?: string;
  question?: string;
  options?: Array<{ id: string; text: string; votes?: number }>;
  myVoteOptionId?: string | null;
  x?: number;
  y?: number;
  meta?: Record<string, unknown>;
}

export interface HuddleViewerItem {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
  viewedAt?: string;
}

export interface HuddleItem {
  id: string;
  authorUserId: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  muteOriginalAudio?: boolean;
  audioUrl?: string;
  caption: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType: string;
  privacy: StoryAudienceSetting;
  isCloseFriends?: boolean;
  allowReshare?: boolean;
  linkSticker?: { url: string; label?: string; x?: number; y?: number } | null;
  reactions?: HuddleReactionSummary[];
  canReply?: boolean;
  canShare?: boolean;
  viewsCount: number;
  viewedByMe?: boolean;
  entityMentions?: HuddleMentionEntity[];
  mentionedUsers?: Array<{
    id: string;
    kind?: 'user' | 'player';
    name: string;
    username: string;
    avatarUrl?: string;
    isVisible?: boolean;
    x?: number;
    y?: number;
    scale?: number;
    rotation?: number;
    styleVariant?: string;
  }>;
  showMentionedPeople?: boolean;
  interactiveStickers?: HuddleStickerItem[];
  reshareMetadata?: {
    sourceType?: string;
    sourceId?: string;
    authorName?: string;
    title?: string;
  } | null;
  createdAt: string;
  expiresAt: string;
}

export interface HuddleGroup {
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  };
  isOwn: boolean;
  isFollowedByMe?: boolean;
  isMuted?: boolean;
  hasCloseFriends?: boolean;
  hasUnseen: boolean;
  latestAt: string;
  items: HuddleItem[];
}

export interface PostsListResponse {
  posts: SocialPostData[];
  total: number;
  page: number;
  hasMore: boolean;
  followedPostsCount?: number;
}

export interface GroupInviteLinkPreview {
  id: string;
  name: string;
  description: string;
  avatarUrl: string;
  memberCount: number;
  requireAdminApproval: boolean;
  isMember: boolean;
  isInvited: boolean;
  isPendingApproval: boolean;
  membersPreview: Array<{
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  }>;
}

export interface PublicUserProfile {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  coverPhotoUrl?: string;
  bio: string;
  city: string;
  favoriteSport: string;
  isPrivateProfile: boolean;
  chatPrivacy: 'everyone' | 'followers' | 'mutuals';
  followersCount: number;
  followingCount: number;
  postsCount: number;
  skillsCount?: number;
  isSelf: boolean;
  followStatus: 'NONE' | 'PENDING' | 'ACCEPTED';
  followsMe: boolean;
  isMutual: boolean;
  isBlockedByMe: boolean;
  hasBlockedMe: boolean;
  isMutedByMe: boolean;
  canViewContent: boolean;
  linkedPlayerProfile?: {
    id?: string;
    uniquePlayerId?: string | null;
    fullName: string;
    avatarUrl: string;
    city?: string;
    sportType?: string;
  } | null;
  teams: Array<{
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
  }>;
}

export interface FollowUserItem {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  bio?: string;
  favoriteSport?: string;
  city?: string;
  followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
  isFollowedByMe?: boolean;
  followsMe?: boolean;
  isMutual?: boolean;
}

export interface FollowingListResult {
  users: FollowUserItem[];
  targetFollowsMe: boolean;
}

export interface FollowRequestItem {
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport: string;
  city: string;
  isVerified?: boolean;
  mutualFollowersCount?: number;
  requestedAt: string;
}

export const COMMUNITY_SPORT_OPTIONS = [
  'Cricket',
  'Kabaddi',
  'Football',
  'Volleyball',
  'Other',
] as const;

export const POST_CATEGORY_OPTIONS: Array<{
  value: SocialPostCategory;
  label: string;
}> = [
  { value: 'SPORTS_POST', label: 'Sports Post' },
  { value: 'TEAM_UPDATE', label: 'Team Update' },
  { value: 'PLAYER_UPDATE', label: 'Player Update' },
  { value: 'TOURNAMENT_ANNOUNCEMENT', label: 'Tournament' },
  { value: 'ACADEMY_ANNOUNCEMENT', label: 'Academy' },
  { value: 'MATCH_MEDIA', label: 'Match Media' },
  { value: 'SPORTS_EVENT', label: 'Event' },
  { value: 'GENERAL', label: 'General' },
];

export const POST_CATEGORY_LABELS: Record<SocialPostCategory | string, string> = {
  SPORTS_POST: 'Sports Post',
  TEAM_UPDATE: 'Team Update',
  PLAYER_UPDATE: 'Player Update',
  TOURNAMENT_ANNOUNCEMENT: 'Tournament',
  ACADEMY_ANNOUNCEMENT: 'Academy',
  MATCH_MEDIA: 'Match Media',
  SPORTS_EVENT: 'Event',
  GENERAL: 'General',
};

export const REPORT_REASONS = [
  'Spam or misleading',
  'Harassment or hate speech',
  'Inappropriate content',
  'False match information',
  'Other',
] as const;

export const communityApi = {
  async listPosts(params: {
    category?: string;
    sportType?: string;
    followingOnly?: boolean;
    prioritizeFollowing?: boolean;
    includeDiscovery?: boolean;
    savedOnly?: boolean;
    authorId?: string;
    includePending?: boolean;
    entityType?: 'tournament' | 'academy' | 'team' | 'player';
    entityId?: string;
    sort?: 'recent' | 'popular';
    page?: number;
    limit?: number;
  }): Promise<PostsListResponse> {
    const api = await getViewerApi();
    const { data } = await api.get<PostsListResponse>('/community/posts', { params });
    return {
      posts: Array.isArray(data?.posts) ? data.posts : [],
      total: Number(data?.total || 0),
      page: Number(data?.page || 1),
      hasMore: Boolean(data?.hasMore),
      followedPostsCount:
        typeof data?.followedPostsCount === 'number'
          ? data.followedPostsCount
          : undefined,
    };
  },

  async getPost(postId: string): Promise<SocialPostData> {
    const api = await getViewerApi();
    const { data } = await api.get<{ post: SocialPostData }>(
      `/community/posts/${encodeURIComponent(postId)}`
    );
    return data.post;
  },

  async searchSocialEntities(
    q: string,
    category: 'all' | SocialTagEntityType = 'all',
    limit = 12
  ): Promise<SocialEntitySearchResult[]> {
    const { data } = await customerApi.get<{ results?: SocialEntitySearchResult[] }>(
      '/community/entity-search',
      { params: { q: q.trim(), category, limit } }
    );
    return Array.isArray(data?.results) ? data.results : [];
  },

  async createPost(payload: {
    category: SocialPostCategory;
    sportType?: string;
    caption: string;
    location?: string;
    mediaItems: SocialMediaItem[];
    taggedUserIds?: string[];
    captionMentions?: SocialCaptionMention[];
    mediaTags?: SocialMediaTag[];
    showMediaTags?: boolean;
  }): Promise<SocialPostData> {
    const { data } = await customerApi.post<{ post: SocialPostData }>(
      '/community/posts',
      payload
    );
    return data.post;
  },

  async updatePost(
    postId: string,
    payload: {
      category?: SocialPostCategory;
      sportType?: string;
      caption?: string;
      location?: string;
      mediaItems?: SocialMediaItem[];
      taggedUserIds?: string[];
      captionMentions?: SocialCaptionMention[];
      mediaTags?: SocialMediaTag[];
      showMediaTags?: boolean;
    }
  ): Promise<SocialPostData> {
    const { data } = await customerApi.patch<{ post: SocialPostData }>(
      `/community/posts/${encodeURIComponent(postId)}`,
      payload
    );
    return data.post;
  },

  async updatePostTagsVisibility(
    postId: string,
    payload: {
      action?: 'hide_all' | 'show_all';
      tagId?: string;
      isVisible?: boolean;
      showMediaTags?: boolean;
    }
  ): Promise<SocialPostData> {
    const { data } = await customerApi.patch<{ ok: boolean; post: SocialPostData }>(
      `/community/posts/${encodeURIComponent(postId)}/tags-visibility`,
      payload
    );
    return data.post;
  },

  async deletePost(postId: string): Promise<void> {
    await customerApi.delete(`/community/posts/${encodeURIComponent(postId)}`);
  },

  async toggleLike(postId: string): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.post<{ liked: boolean; likesCount: number }>(
      `/community/posts/${encodeURIComponent(postId)}/like`
    );
    return data;
  },

  async setLike(
    postId: string,
    liked: boolean
  ): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.put<{ liked: boolean; likesCount: number }>(
      `/community/posts/${encodeURIComponent(postId)}/like`,
      { liked }
    );
    return data;
  },

  async toggleBookmark(
    postId: string
  ): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
    const { data } = await customerApi.post<{
      bookmarked: boolean;
      bookmarksCount: number;
    }>(`/community/posts/${encodeURIComponent(postId)}/bookmark`);
    return data;
  },

  async setBookmark(
    postId: string,
    bookmarked: boolean
  ): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
    const { data } = await customerApi.put<{
      bookmarked: boolean;
      bookmarksCount: number;
    }>(`/community/posts/${encodeURIComponent(postId)}/bookmark`, { bookmarked });
    return data;
  },

  async recordShare(postId: string): Promise<{ sharesCount: number }> {
    const { data } = await publicApi.post<{ sharesCount: number }>(
      `/community/posts/${encodeURIComponent(postId)}/share`
    );
    return data;
  },

  async listComments(postId: string): Promise<SocialCommentData[]> {
    const { data } = await publicApi.get<{ comments: SocialCommentData[] }>(
      `/community/posts/${encodeURIComponent(postId)}/comments`
    );
    return Array.isArray(data?.comments) ? data.comments : [];
  },

  async addComment(
    postId: string,
    payload: { text: string; parentCommentId?: string | null }
  ): Promise<{ comment: SocialCommentData; commentsCount: number }> {
    const { data } = await customerApi.post<{
      comment: SocialCommentData;
      commentsCount: number;
    }>(`/community/posts/${encodeURIComponent(postId)}/comments`, payload);
    return data;
  },

  async deleteComment(
    postId: string,
    commentId: string
  ): Promise<{ commentsCount: number; deletedCommentIds?: string[] }> {
    const { data } = await customerApi.delete<{
      ok: boolean;
      commentsCount: number;
      deletedCommentIds?: string[];
    }>(
      `/community/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`
    );
    return {
      commentsCount: Number(data?.commentsCount || 0),
      deletedCommentIds: data?.deletedCommentIds,
    };
  },

  async listHuddles(): Promise<{ groups: HuddleGroup[]; totalHuddles: number }> {
    const api = await getViewerApi();
    const { data } = await api.get<{ groups: HuddleGroup[]; totalHuddles: number }>(
      '/community/huddles'
    );
    return {
      groups: Array.isArray(data?.groups) ? data.groups : [],
      totalHuddles: Number(data?.totalHuddles || 0),
    };
  },

  async getHuddle(
    huddleId: string
  ): Promise<{ huddle: HuddleItem; group: HuddleGroup }> {
    const api = await getViewerApi();
    const { data } = await api.get<{ huddle: HuddleItem; group: HuddleGroup }>(
      `/community/huddles/${encodeURIComponent(huddleId)}`
    );
    return data;
  },

  async fetchHuddleReshareInfo(huddleId: string): Promise<{
    huddle: {
      id: string;
      mediaType: 'image' | 'video' | 'text';
      mediaUrl: string;
      thumbnailUrl: string;
      durationSeconds?: number | null;
      textCard?: { text: string; bgStyle: string } | null;
      sportType?: string;
      rootCreator: { id: string; name: string; username: string; avatarUrl: string };
    };
  }> {
    const { data } = await customerApi.get(
      `/community/huddles/${encodeURIComponent(huddleId)}/reshare-info`
    );
    return data;
  },

  async fetchPostReshareInfo(postId: string): Promise<{
    post: {
      id: string;
      mediaType: 'image' | 'video' | 'text';
      mediaUrl: string;
      thumbnailUrl: string;
      caption: string;
      sportType: string;
      creatorUserId: string;
      creatorName: string;
      creatorUsername: string;
      creatorAvatarUrl: string;
      createdAt?: string;
    };
  }> {
    const { data } = await customerApi.get(
      `/community/posts/${encodeURIComponent(postId)}/reshare-info`
    );
    return data;
  },

  async createHuddle(payload: {
    mediaType: 'image' | 'video' | 'text';
    mediaUrl?: string;
    mediaPublicId?: string;
    thumbnailUrl?: string;
    durationSeconds?: number | null;
    mediaWidth?: number | null;
    mediaHeight?: number | null;
    muteOriginalAudio?: boolean;
    audioUrl?: string;
    audioPublicId?: string;
    caption?: string;
    textCard?: { text: string; bgStyle: string };
    sportType?: string;
    privacy?: StoryAudienceSetting;
    teamId?: string;
    allowReshare?: boolean;
    linkSticker?: { url: string; label?: string; x?: number; y?: number } | null;
    sharedHuddleId?: string;
    sharedPostId?: string;
    reshareTransform?: { scale: number; panX: number; panY: number } | null;
    mentionedUsers?: Array<{
      id: string;
      kind?: 'user' | 'player';
      isVisible?: boolean;
      x?: number;
      y?: number;
      scale?: number;
      rotation?: number;
      styleVariant?: string;
    }>;
    entityMentions?: HuddleMentionEntity[];
    interactiveStickers?: HuddleStickerItem[];
    showMentionedPeople?: boolean;
  }): Promise<HuddleItem> {
    const { data } = await customerApi.post<{ huddle: HuddleItem }>(
      '/community/huddles',
      payload
    );
    return data.huddle;
  },

  async viewHuddle(huddleId: string): Promise<{ viewsCount: number }> {
    const { data } = await customerApi.post<{ ok: boolean; viewsCount: number }>(
      `/community/huddles/${encodeURIComponent(huddleId)}/view`
    );
    return { viewsCount: Number(data?.viewsCount || 0) };
  },

  async listHuddleViewers(huddleId: string): Promise<HuddleViewerItem[]> {
    const { data } = await customerApi.get<{ viewers?: HuddleViewerItem[] }>(
      `/community/huddles/${encodeURIComponent(huddleId)}/viewers`
    );
    return Array.isArray(data?.viewers) ? data.viewers : [];
  },

  async searchHuddleMentions(
    q: string,
    type: 'all' | 'players' | 'users' | 'teams' | 'academies' | 'tournaments' = 'all'
  ): Promise<
    Array<{
      key: string;
      entityType: 'user' | 'player' | 'team' | 'academy' | 'tournament';
      entityId: string;
      name: string;
      username?: string;
      subtitle: string;
      sportType: string;
      avatarUrl: string;
      isVerified: boolean;
    }>
  > {
    const { data } = await customerApi.get<{
      results?: Array<{
        key: string;
        entityType: 'user' | 'player' | 'team' | 'academy' | 'tournament';
        entityId: string;
        name: string;
        username?: string;
        subtitle: string;
        sportType: string;
        avatarUrl: string;
        isVerified: boolean;
      }>;
    }>('/community/huddles/mention-search', { params: { q: q.trim(), type } });
    return Array.isArray(data?.results) ? data.results : [];
  },

  async voteHuddleSticker(
    huddleId: string,
    stickerId: string,
    optionId: string
  ): Promise<unknown> {
    const { data } = await customerApi.post(
      `/community/huddles/${encodeURIComponent(huddleId)}/stickers/${encodeURIComponent(stickerId)}/vote`,
      { optionId }
    );
    return data;
  },

  async replyHuddleSticker(
    huddleId: string,
    stickerId: string,
    text: string
  ): Promise<unknown> {
    const { data } = await customerApi.post(
      `/community/huddles/${encodeURIComponent(huddleId)}/stickers/${encodeURIComponent(stickerId)}/reply`,
      { text }
    );
    return data;
  },

  async deleteHuddle(huddleId: string): Promise<void> {
    await customerApi.delete(`/community/huddles/${encodeURIComponent(huddleId)}`);
  },

  async updateHuddleMentionsVisibility(
    huddleId: string,
    payload: {
      action?: 'hide_all' | 'show_all';
      targetKind?: 'user' | 'player' | 'entity';
      targetId?: string;
      entityType?: string;
      isVisible?: boolean;
      showMentionedPeople?: boolean;
    }
  ): Promise<HuddleItem> {
    const { data } = await customerApi.patch<{ ok: boolean; huddle: HuddleItem }>(
      `/community/huddles/${encodeURIComponent(huddleId)}/mentions-visibility`,
      payload
    );
    return data.huddle;
  },

  async getStorySettings(): Promise<{
    settings: StorySettings;
    users: {
      closeFriends: StoryUserSummary[];
      hideStoryFrom: StoryUserSummary[];
      customAllowed: StoryUserSummary[];
      mutedAuthors: StoryUserSummary[];
    };
  }> {
    const { data } = await customerApi.get<{
      settings: StorySettings;
      users: {
        closeFriends: StoryUserSummary[];
        hideStoryFrom: StoryUserSummary[];
        customAllowed: StoryUserSummary[];
        mutedAuthors: StoryUserSummary[];
      };
    }>('/community/huddles/settings');
    return data;
  },

  async updateStorySettings(patch: Partial<StorySettings>): Promise<StorySettings> {
    const { data } = await customerApi.put<{ ok: boolean; settings: StorySettings }>(
      '/community/huddles/settings',
      patch
    );
    return data.settings;
  },

  async toggleMuteStoryAuthor(
    authorId: string,
    muted?: boolean
  ): Promise<{ muted: boolean; authorId: string }> {
    const { data } = await customerApi.post<{ ok: boolean; muted: boolean; authorId: string }>(
      `/community/huddles/authors/${encodeURIComponent(authorId)}/mute`,
      typeof muted === 'boolean' ? { muted } : {}
    );
    return { muted: Boolean(data?.muted), authorId: data?.authorId || authorId };
  },

  async listHuddleArchive(): Promise<HuddleArchiveItem[]> {
    const { data } = await customerApi.get<{ items?: HuddleArchiveItem[] }>(
      '/community/huddles/archive'
    );
    return Array.isArray(data?.items) ? data.items : [];
  },

  async reactToHuddle(
    huddleId: string,
    emoji: string,
    keepIfExists = false
  ): Promise<{ reactedByMe: boolean; reactions: HuddleReactionSummary[] }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      reactedByMe: boolean;
      reactions: HuddleReactionSummary[];
    }>(`/community/huddles/${encodeURIComponent(huddleId)}/react`, { emoji, keepIfExists });
    return {
      reactedByMe: Boolean(data?.reactedByMe),
      reactions: Array.isArray(data?.reactions) ? data.reactions : [],
    };
  },

  async replyToHuddle(huddleId: string, text: string): Promise<{ replyId: string }> {
    const { data } = await customerApi.post<{ ok: boolean; replyId: string }>(
      `/community/huddles/${encodeURIComponent(huddleId)}/reply`,
      { text }
    );
    return { replyId: String(data?.replyId || '') };
  },

  async getHuddleActivity(huddleId: string): Promise<HuddleActivityResponse> {
    const { data } = await customerApi.get<HuddleActivityResponse>(
      `/community/huddles/${encodeURIComponent(huddleId)}/activity`
    );
    return {
      totalReactions: Number(data?.totalReactions || 0),
      totalReplies: Number(data?.totalReplies || 0),
      emojiSummary: Array.isArray(data?.emojiSummary) ? data.emojiSummary : [],
      reactions: Array.isArray(data?.reactions) ? data.reactions : [],
      replies: Array.isArray(data?.replies) ? data.replies : [],
    };
  },

  async listStoryHighlights(userId: string): Promise<StoryHighlightItem[]> {
    const api = await getViewerApi();
    const { data } = await api.get<{ highlights?: StoryHighlightItem[] }>(
      `/community/huddles/highlights/${encodeURIComponent(userId)}`
    );
    return Array.isArray(data?.highlights) ? data.highlights : [];
  },

  async createStoryHighlight(payload: {
    title: string;
    huddleIds: string[];
    coverUrl?: string;
  }): Promise<StoryHighlightItem> {
    const { data } = await customerApi.post<{ highlight: StoryHighlightItem }>(
      '/community/huddles/highlights',
      payload
    );
    return data.highlight;
  },

  async deleteStoryHighlight(highlightId: string): Promise<void> {
    await customerApi.delete(`/community/huddles/highlights/${encodeURIComponent(highlightId)}`);
  },

  async uploadMedia(payload: {
    uri: string;
    name?: string;
    mimeType?: string;
    context: 'post' | 'huddle' | 'chat' | 'chat_audio' | 'avatar';
    durationSeconds?: number | null;
  }): Promise<{
    type: 'image' | 'video' | 'audio';
    url: string;
    publicId?: string;
    resourceType?: string;
    thumbnailUrl?: string;
    durationSeconds?: number | null;
    width?: number | null;
    height?: number | null;
  }> {
    const buildFormData = async () => {
      const formData = new FormData();
      formData.append('context', payload.context);
      if (
        typeof payload.durationSeconds === 'number' &&
        Number.isFinite(payload.durationSeconds) &&
        payload.durationSeconds > 0
      ) {
        formData.append('durationSeconds', String(payload.durationSeconds));
      }
      await appendFileToFormData(formData, 'file', {
        uri: payload.uri,
        name: payload.name,
        mimeType: payload.mimeType,
      });
      return formData;
    };

    const data = await postMultipartFormData<{
      media: {
        type: 'image' | 'video' | 'audio';
        url: string;
        publicId?: string;
        resourceType?: string;
        thumbnailUrl?: string;
        durationSeconds?: number | null;
        width?: number | null;
        height?: number | null;
      };
    }>('/community/media/upload', buildFormData, 120_000);
    return data.media;
  },

  async toggleFollowUser(
    userId: string,
    mode: 'toggle' | 'follow' | 'unfollow' | 'cancel' = 'toggle'
  ): Promise<{
    followStatus: 'NONE' | 'PENDING' | 'ACCEPTED';
    followsMe?: boolean;
    isMutual?: boolean;
    followersCount: number;
  }> {
    const { data } = await customerApi.post(
      `/community/users/${encodeURIComponent(userId)}/follow`,
      { mode }
    );
    return data;
  },

  async getRelationship(userId: string): Promise<{
    followStatus: 'NONE' | 'PENDING' | 'ACCEPTED';
    followsMe: boolean;
    hasIncomingRequest: boolean;
    isMutual: boolean;
    isPrivateProfile: boolean;
    isBlockedByMe: boolean;
    hasBlockedMe: boolean;
  }> {
    const { data } = await customerApi.get(
      `/community/users/${encodeURIComponent(userId)}/relationship`
    );
    return data;
  },

  async submitContentReport(payload: {
    targetType: 'post' | 'comment' | 'reel' | 'reel_comment' | 'huddle' | 'user';
    targetId: string;
    reason: string;
    details?: string;
  }): Promise<{ report: { id: string; status: string }; message: string }> {
    const rawReason = String(payload.reason || 'OTHER').trim();
    const upper = rawReason.toUpperCase();
    const REASON_MAP: Record<string, string> = {
      'SPAM OR MISLEADING': 'SPAM',
      'HARASSMENT OR HATE SPEECH': 'HARASSMENT',
      'HARASSMENT OR BULLYING': 'HARASSMENT',
      'HATE SPEECH': 'HATE_SPEECH',
      'INAPPROPRIATE CONTENT': 'INAPPROPRIATE_MEDIA',
      'FALSE MATCH INFORMATION': 'SCAM',
      'SCAM OR FRAUD': 'SCAM',
      'IMPERSONATION': 'IMPERSONATION',
      'OTHER': 'OTHER',
      'SPAM': 'SPAM',
      'HARASSMENT': 'HARASSMENT',
      'INAPPROPRIATE_MEDIA': 'INAPPROPRIATE_MEDIA',
      'SCAM': 'SCAM',
    };
    const normalizedReason = REASON_MAP[upper] || 'OTHER';
    const { data } = await customerApi.post<{
      report: { id: string; status: string };
      message: string;
    }>('/community/reports', {
      ...payload,
      reason: normalizedReason,
    });
    return data;
  },

  async previewGroupInviteLink(token: string): Promise<GroupInviteLinkPreview> {
    const api = await getViewerApi();
    const { data } = await api.get<{ group: GroupInviteLinkPreview }>(
      `/messages/group-invites/${encodeURIComponent(token)}`
    );
    return data.group;
  },

  async joinGroupViaLink(
    token: string
  ): Promise<{
    status: 'JOINED' | 'PENDING_APPROVAL';
    conversation?: { id: string };
  }> {
    const { data } = await customerApi.post<{
      status: 'JOINED' | 'PENDING_APPROVAL';
      conversation?: { id: string };
    }>(`/messages/group-invites/${encodeURIComponent(token)}/join`);
    return data;
  },

  async getPublicProfile(identifier: string): Promise<PublicUserProfile> {
    const api = await getViewerApi();
    const { data } = await api.get<{ profile: PublicUserProfile }>(
      `/community/users/${encodeURIComponent(identifier)}`
    );
    return data.profile;
  },

  async listFollowers(userId: string): Promise<FollowUserItem[]> {
    const api = await getViewerApi();
    const { data } = await api.get<{ users: FollowUserItem[] }>(
      `/community/users/${encodeURIComponent(userId)}/followers`
    );
    return Array.isArray(data?.users) ? data.users : [];
  },

  async listFollowing(userId: string): Promise<FollowUserItem[]> {
    const api = await getViewerApi();
    const { data } = await api.get<{ users: FollowUserItem[] }>(
      `/community/users/${encodeURIComponent(userId)}/following`
    );
    return Array.isArray(data?.users) ? data.users : [];
  },

  async listFollowingWithMeta(userId: string): Promise<FollowingListResult> {
    const api = await getViewerApi();
    const { data } = await api.get<{
      users: FollowUserItem[];
      targetFollowsMe?: boolean;
    }>(`/community/users/${encodeURIComponent(userId)}/following`);
    return {
      users: Array.isArray(data?.users) ? data.users : [],
      targetFollowsMe: Boolean(data?.targetFollowsMe),
    };
  },

  async removeFollower(
    followerUserId: string
  ): Promise<{ removed: boolean; followersCount: number }> {
    const { data } = await customerApi.delete<{
      removed: boolean;
      followersCount: number;
    }>(`/community/me/followers/${encodeURIComponent(followerUserId)}`);
    return data;
  },

  async toggleBlockUser(userId: string): Promise<{ blocked: boolean }> {
    const { data } = await customerApi.post<{ blocked: boolean }>(
      `/community/users/${encodeURIComponent(userId)}/block`
    );
    return data;
  },

  async listBlockedUsers(): Promise<
    Array<{
      id: string;
      name: string;
      username?: string;
      avatarUrl?: string;
      city?: string;
      favoriteSport?: string;
    }>
  > {
    const { data } = await customerApi.get<{
      users: Array<{
        id: string;
        name: string;
        username?: string;
        avatarUrl?: string;
        city?: string;
        favoriteSport?: string;
      }>;
    }>('/community/me/blocked');
    return Array.isArray(data?.users) ? data.users : [];
  },

  async toggleMuteUser(userId: string): Promise<{ muted: boolean }> {
    const { data } = await customerApi.post<{ muted: boolean }>(
      `/community/users/${encodeURIComponent(userId)}/mute`
    );
    return data;
  },

  async listFollowRequests(): Promise<FollowRequestItem[]> {
    const { data } = await customerApi.get<{ requests: FollowRequestItem[] }>(
      '/community/me/follow-requests'
    );
    return Array.isArray(data?.requests) ? data.requests : [];
  },

  async listFollowRequestsPage(
    page = 1,
    limit = 25
  ): Promise<{
    requests: FollowRequestItem[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  }> {
    const { data } = await customerApi.get<{
      requests: FollowRequestItem[];
      total: number;
      page: number;
      limit: number;
      hasMore: boolean;
    }>('/community/me/follow-requests', { params: { page, limit } });
    return {
      requests: Array.isArray(data?.requests) ? data.requests : [],
      total: Number(data?.total ?? 0),
      page: Number(data?.page ?? page),
      limit: Number(data?.limit ?? limit),
      hasMore: Boolean(data?.hasMore),
    };
  },

  async listOutgoingFollowRequests(): Promise<FollowRequestItem[]> {
    const { data } = await customerApi.get<{ requests: FollowRequestItem[] }>(
      '/community/me/follow-requests/outgoing'
    );
    return Array.isArray(data?.requests) ? data.requests : [];
  },

  async cancelFollowRequest(targetUserId: string): Promise<{
    followStatus: 'NONE';
    followersCount: number;
  }> {
    const { data } = await customerApi.delete(
      `/community/follow-requests/${encodeURIComponent(targetUserId)}`
    );
    return data;
  },

  async respondFollowRequest(
    followerUserId: string,
    action: 'ACCEPT' | 'REJECT'
  ): Promise<void> {
    await customerApi.post(
      `/community/follow-requests/${encodeURIComponent(followerUserId)}/respond`,
      { action }
    );
  },

  async bulkRespondFollowRequests(
    action: 'ACCEPT_ALL' | 'REJECT_ALL'
  ): Promise<{ ok: boolean; action: string; processedCount: number }> {
    const { data } = await customerApi.post('/community/follow-requests/bulk-respond', {
      action,
    });
    return data;
  },

  async updateAccountPrivacy(payload: {
    isPrivateProfile: boolean;
    approvePendingRequests?: boolean;
  }): Promise<{
    isPrivateProfile: boolean;
    approvedPendingCount: number;
    pendingRequestsCount: number;
  }> {
    const { data } = await customerApi.patch('/community/me/privacy', payload);
    return data;
  },
};
