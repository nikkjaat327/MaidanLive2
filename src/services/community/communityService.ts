import { adminApi, customerApi, publicApi } from '../api/httpClient.ts';
import type { SportOption } from '../../constants/sports.ts';
import type { PlayerData, TeamSquadLimits } from '../../types/index.ts';

export type TeamRoleInTeam =
  | 'CAPTAIN'
  | 'VICE_CAPTAIN'
  | 'PLAYER'
  | 'MANAGER'
  | 'COACH'
  | 'OTHER_MANAGEMENT';

export interface TeamMemberPermissions {
  editTeam: boolean;
  invitePlayers: boolean;
  removePlayers: boolean;
  transferCaptain: boolean;
  lockRoster: boolean;
}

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
    sportType: SportOption | string;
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
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  bookmarksCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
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

export interface EntityTagOptionsPayload {
  tournaments: Array<{ id: string; name: string; sportType: string; location: string; status: string; logoUrl?: string }>;
  academies: Array<{ id: string; name: string; city: string; state: string; logoUrl?: string }>;
  teams: Array<{ id: string; name: string; shortName: string; sportType: string; city: string; logoUrl?: string }>;
  players: Array<{ id: string; name: string; sportType: string; role: string; avatarUrl?: string; jerseyNumber?: number | null }>;
}

function authClientOrPublic(isLoggedIn: boolean) {
  return isLoggedIn ? customerApi : publicApi;
}

export const communityService = {
  async uploadMedia(
    file: File,
    context: 'post' | 'huddle' | 'chat' | 'chat_audio' | 'avatar' = 'post',
    durationSeconds?: number,
    onUploadProgress?: (percent: number) => void,
    thumbnailBlob?: Blob | null
  ): Promise<SocialMediaItem> {
    const formData = new FormData();
    formData.append('file', file, file.name || 'media-upload');
    formData.append('context', context);
    if (typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)) {
      formData.append('durationSeconds', String(durationSeconds));
    }
    if (thumbnailBlob && thumbnailBlob.size > 0) {
      formData.append('thumbnail', thumbnailBlob, 'video-thumb.jpg');
    }
    const { data } = await customerApi.post<{ media: SocialMediaItem }>(
      '/community/media/upload',
      formData,
      {
        timeout: 180000,
        onUploadProgress: onUploadProgress
          ? (ev) => {
              const total = ev.total || file.size || 0;
              if (total > 0) {
                const pct = Math.min(99, Math.max(1, Math.round((ev.loaded / total) * 100)));
                onUploadProgress(pct);
              }
            }
          : undefined,
      }
    );
    onUploadProgress?.(100);
    return data.media;
  },

  async trimVideo(
    file: File,
    startSec: number,
    durationSec: number,
    maxDurationSeconds = 15,
    onUploadProgress?: (percent: number) => void
  ): Promise<{ file: File; durationSeconds: number }> {
    const formData = new FormData();
    formData.append('file', file, file.name || 'video.mp4');
    formData.append('startSec', String(Math.max(0, startSec)));
    formData.append('durationSec', String(Math.max(1, durationSec)));
    formData.append('maxDurationSeconds', String(maxDurationSeconds));

    const response = await customerApi.post<Blob>('/community/media/trim', formData, {
      responseType: 'blob',
      timeout: 180000,
      onUploadProgress: onUploadProgress
        ? (ev) => {
            const total = ev.total || file.size || 0;
            if (total > 0) {
              const pct = Math.min(99, Math.max(1, Math.round((ev.loaded / total) * 100)));
              onUploadProgress(pct);
            }
          }
        : undefined,
    });

    const headerDur = Number(response.headers?.['x-trimmed-duration']);
    const resolvedDuration =
      Number.isFinite(headerDur) && headerDur > 0 ? Number(headerDur.toFixed(1)) : durationSec;
    const baseName =
      (file.name || 'trimmed_clip')
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .slice(0, 48) || 'trimmed_clip';
    const trimmedFile = new File([response.data], `${baseName}_trimmed.mp4`, {
      type: 'video/mp4',
      lastModified: Date.now(),
    });
    return { file: trimmedFile, durationSeconds: resolvedDuration };
  },

  async getEntityOptions(q = ''): Promise<EntityTagOptionsPayload> {
    const { data } = await customerApi.get<EntityTagOptionsPayload>('/community/entity-options', {
      params: q ? { q } : undefined,
    });
    return data;
  },

  async searchSocialEntities(
    q: string,
    category: 'all' | SocialTagEntityType = 'all',
    limit = 12
  ): Promise<SocialEntitySearchResult[]> {
    const { data } = await customerApi.get<{ results: SocialEntitySearchResult[] }>(
      '/community/entity-search',
      { params: { q: q.trim(), category, limit } }
    );
    return Array.isArray(data?.results) ? data.results : [];
  },

  async listPosts(
    params: {
      category?: string;
      sportType?: string;
      followingOnly?: boolean;
      savedOnly?: boolean;
      authorId?: string;
      includePending?: boolean;
      entityType?: 'tournament' | 'academy' | 'team' | 'player';
      entityId?: string;
      sort?: 'recent' | 'popular';
      page?: number;
      limit?: number;
    },
    isLoggedIn: boolean
  ): Promise<{ posts: SocialPostData[]; total: number; page: number; hasMore: boolean }> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{
      posts: SocialPostData[];
      total: number;
      page: number;
      hasMore: boolean;
    }>('/community/posts', { params });
    return data;
  },

  async getPost(postId: string, isLoggedIn: boolean): Promise<SocialPostData> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ post: SocialPostData }>(`/community/posts/${postId}`);
    return data.post;
  },

  async createPost(payload: {
    category: SocialPostCategory;
    sportType?: string;
    caption: string;
    location?: string;
    mediaItems: SocialMediaItem[];
    linkedTournamentId?: string | null;
    linkedAcademyId?: string | null;
    linkedTeamId?: string | null;
    linkedPlayerId?: string | null;
    linkedPlayerProfileId?: string | null;
    tournamentMeta?: SocialPostData['tournamentMeta'];
    captionMentions?: SocialCaptionMention[];
    mediaTags?: SocialMediaTag[];
    showMediaTags?: boolean;
  }): Promise<SocialPostData> {
    const { data } = await customerApi.post<{ post: SocialPostData }>('/community/posts', payload);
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
      tournamentMeta?: SocialPostData['tournamentMeta'];
      captionMentions?: SocialCaptionMention[];
      mediaTags?: SocialMediaTag[];
      showMediaTags?: boolean;
    }
  ): Promise<SocialPostData> {
    const { data } = await customerApi.patch<{ post: SocialPostData }>(
      `/community/posts/${postId}`,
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
    await customerApi.delete(`/community/posts/${postId}`);
  },

  async toggleLike(postId: string): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.post<{ liked: boolean; likesCount: number }>(
      `/community/posts/${postId}/like`
    );
    return data;
  },

  async setLike(
    postId: string,
    liked: boolean
  ): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.put<{ liked: boolean; likesCount: number }>(
      `/community/posts/${postId}/like`,
      { liked }
    );
    return data;
  },

  async toggleBookmark(postId: string): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
    const { data } = await customerApi.post<{ bookmarked: boolean; bookmarksCount: number }>(
      `/community/posts/${postId}/bookmark`
    );
    return data;
  },

  async setBookmark(
    postId: string,
    bookmarked: boolean
  ): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
    const { data } = await customerApi.put<{ bookmarked: boolean; bookmarksCount: number }>(
      `/community/posts/${postId}/bookmark`,
      { bookmarked }
    );
    return data;
  },

  async recordShare(postId: string): Promise<{ sharesCount: number }> {
    const { data } = await publicApi.post<{ sharesCount: number }>(
      `/community/posts/${postId}/share`
    );
    return data;
  },

  async listComments(postId: string): Promise<SocialCommentData[]> {
    const { data } = await publicApi.get<{ comments: SocialCommentData[] }>(
      `/community/posts/${postId}/comments`
    );
    return data.comments;
  },

  async addComment(
    postId: string,
    payload: { text: string; parentCommentId?: string | null }
  ): Promise<{ comment: SocialCommentData; commentsCount: number }> {
    const { data } = await customerApi.post<{
      comment: SocialCommentData;
      commentsCount: number;
    }>(`/community/posts/${postId}/comments`, payload);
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
    }>(`/community/posts/${postId}/comments/${commentId}`);
    return {
      commentsCount: data.commentsCount,
      deletedCommentIds: data.deletedCommentIds,
    };
  },

  async listHuddles(isLoggedIn: boolean): Promise<{ groups: HuddleGroup[]; totalHuddles: number }> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ groups: HuddleGroup[]; totalHuddles: number }>(
      '/community/huddles'
    );
    return data;
  },

  async getHuddle(huddleId: string, isLoggedIn: boolean): Promise<{ huddle: HuddleItem; group: HuddleGroup }> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ huddle: HuddleItem; group: HuddleGroup }>(
      `/community/huddles/${encodeURIComponent(huddleId)}`
    );
    return data;
  },

  async getHuddleReshareInfo(huddleId: string): Promise<{
    huddle: {
      id: string;
      mediaType: 'image' | 'video' | 'text';
      mediaUrl: string;
      thumbnailUrl?: string;
      durationSeconds?: number | null;
      mediaWidth?: number | null;
      mediaHeight?: number | null;
      aspectRatio?: string;
      textCard?: { text: string; bgStyle: string } | null;
      sportType?: string;
      expiresAt: string;
    };
    creator: {
      id: string;
      name: string;
      username: string;
      avatarUrl: string;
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
    aspectRatio?: string;
    muteOriginalAudio?: boolean;
    audioUrl?: string;
    audioPublicId?: string;
    caption?: string;
    textCard?: { text: string; bgStyle: string };
    sportType?: string;
    privacy?: StoryAudienceSetting;
    teamId?: string | null;
    allowReshare?: boolean;
    linkSticker?: { url: string; label?: string; x?: number; y?: number } | null;
    linkedTournamentId?: string | null;
    linkedAcademyId?: string | null;
    sharedReelId?: string;
    sharedHuddleId?: string;
    sharedPostId?: string;
    reshareTransform?: { scale: number; panX: number; panY: number } | null;
    mentionedUsers?: Array<{ id: string; kind?: 'user' | 'player'; isVisible?: boolean }>;
    showMentionedPeople?: boolean;
    entityMentions?: Array<{
      entityType: 'team' | 'academy' | 'tournament';
      entityId: string;
      x: number;
      y: number;
      scale: number;
      rotation: number;
      styleVariant: string;
    }>;
    interactiveStickers?: Array<Record<string, unknown>>;
    challengeId?: string | null;
    matchMemoryId?: string | null;
    academySpotlight?: {
      academyId: string;
      templateId: string;
      ctaType: string;
      ctaLabel: string;
    } | null;
    achievementMeta?: {
      sourceMatchId: string;
      milestoneKey: string;
      title: string;
      sport: string;
    } | null;
  }): Promise<HuddleItem> {
    const { data } = await customerApi.post<{ huddle: HuddleItem }>('/community/huddles', payload);
    return data.huddle;
  },

  async searchHuddleMentions(
    q: string,
    type: 'all' | 'players' | 'teams' | 'academies' | 'tournaments' = 'all'
  ): Promise<HuddleMentionSearchResult[]> {
    const { data } = await customerApi.get<{ results: HuddleMentionSearchResult[] }>(
      '/community/huddles/mention-search',
      { params: { q, type } }
    );
    return data.results || [];
  },

  async getHuddleMatches(q = '', status: 'all' | 'live' | 'completed' | 'upcoming' = 'all'): Promise<any[]> {
    const { data } = await customerApi.get<{ matches: any[] }>('/community/huddles/matches', {
      params: { q, status },
    });
    return data.matches || [];
  },

  async getHuddleLiveScore(matchId: string): Promise<any | null> {
    const { data } = await customerApi.get<{ snapshot: any }>(
      `/community/huddles/live-score/${encodeURIComponent(matchId)}`
    );
    return data.snapshot || null;
  },

  async getMyVerifiedPlayerStats(sport?: string): Promise<any | null> {
    const { data } = await customerApi.get<{ stats: any }>('/community/huddles/player-stats/me', {
      params: sport ? { sport } : undefined,
    });
    return data.stats || null;
  },

  async getAchievementSuggestions(): Promise<HuddleAchievementSuggestion[]> {
    const { data } = await customerApi.get<{ suggestions: HuddleAchievementSuggestion[] }>(
      '/community/huddles/achievements/suggestions'
    );
    return data.suggestions || [];
  },

  async getHuddleStickerVotes(
    huddleId: string,
    isLoggedIn: boolean
  ): Promise<Record<string, { countA: number; countB: number; total: number; myChoice: 'A' | 'B' | null }>> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get(`/community/huddles/${encodeURIComponent(huddleId)}/sticker-votes`);
    return data.tallies || {};
  },

  async voteHuddleSticker(
    huddleId: string,
    stickerId: string,
    choice: 'A' | 'B'
  ): Promise<{ countA: number; countB: number; total: number; myChoice: 'A' | 'B' }> {
    const { data } = await customerApi.post(
      `/community/huddles/${encodeURIComponent(huddleId)}/stickers/${encodeURIComponent(stickerId)}/vote`,
      { choice }
    );
    return data.tally;
  },

  async replyHuddleQuestion(huddleId: string, stickerId: string, text: string): Promise<void> {
    await customerApi.post(
      `/community/huddles/${encodeURIComponent(huddleId)}/stickers/${encodeURIComponent(stickerId)}/reply`,
      { text }
    );
  },

  async getReplayClips(): Promise<HuddleReplayClip[]> {
    const { data } = await customerApi.get<{ clips: HuddleReplayClip[] }>('/community/huddles/replay/clips');
    return data.clips || [];
  },

  async publishHuddleReplay(payload: {
    items: Array<{
      mediaType: 'image' | 'video';
      mediaUrl: string;
      thumbnailUrl?: string;
      caption?: string;
      durationSeconds?: number | null;
    }>;
    privacy?: 'public' | 'followers' | 'team_only';
    sportType?: string;
  }): Promise<{ replayGroupId: string; huddleIds: string[] }> {
    const { data } = await customerApi.post('/community/huddles/replay', payload);
    return data;
  },

  async getTeamHuddles(): Promise<{ myTeams: TeamHuddleTeamOption[]; sessions: TeamHuddleSessionItem[] }> {
    const { data } = await customerApi.get('/community/huddles/team');
    return data;
  },

  async createTeamHuddleSession(payload: {
    teamId: string;
    title: string;
    prompt?: string;
  }): Promise<{ sessionId: string }> {
    const { data } = await customerApi.post('/community/huddles/team', payload);
    return data;
  },

  async contributeToTeamHuddle(
    sessionId: string,
    payload: { mediaType: 'image' | 'video'; mediaUrl: string; thumbnailUrl?: string; caption?: string }
  ): Promise<{ contributionId: string; status: string }> {
    const { data } = await customerApi.post(
      `/community/huddles/team/${encodeURIComponent(sessionId)}/contribute`,
      payload
    );
    return data;
  },

  async reviewTeamHuddleContribution(
    sessionId: string,
    contributionId: string,
    status: 'APPROVED' | 'REJECTED'
  ): Promise<void> {
    await customerApi.patch(
      `/community/huddles/team/${encodeURIComponent(sessionId)}/contributions/${encodeURIComponent(contributionId)}`,
      { status }
    );
  },

  async publishTeamHuddle(sessionId: string): Promise<{ huddleIds: string[] }> {
    const { data } = await customerApi.post(
      `/community/huddles/team/${encodeURIComponent(sessionId)}/publish`
    );
    return data;
  },

  async getMatchMemories(): Promise<MatchMemoryItem[]> {
    const { data } = await customerApi.get<{ memories: MatchMemoryItem[] }>('/community/huddles/memories');
    return data.memories || [];
  },

  async createMatchMemory(payload: { matchId: string; title?: string; coverUrl?: string }): Promise<{ memoryId: string }> {
    const { data } = await customerApi.post('/community/huddles/memories', payload);
    return data;
  },

  async getAcademySpotlightOptions(): Promise<Array<{ id: string; name: string; logoUrl: string; city: string; state: string; verified: boolean }>> {
    const { data } = await customerApi.get('/community/huddles/academy-spotlight/options');
    return data.academies || [];
  },

  async getSportsChallenges(
    tab: 'trending' | 'new' | 'following' | 'completed' = 'trending',
    sport = 'all'
  ): Promise<SportsChallengeItem[]> {
    const { data } = await customerApi.get<{ challenges: SportsChallengeItem[] }>(
      '/community/huddles/challenges',
      { params: { tab, sport } }
    );
    return data.challenges || [];
  },

  async createSportsChallenge(payload: {
    title: string;
    sportType: string;
    description?: string;
    rules?: string;
    difficulty?: 'Beginner' | 'Intermediate' | 'Pro';
    timeLimitSeconds?: number;
    mediaUrl?: string;
    thumbnailUrl?: string;
  }): Promise<{ challengeId: string }> {
    const { data } = await customerApi.post('/community/huddles/challenges', payload);
    return data;
  },

  async respondToSportsChallenge(
    challengeId: string,
    payload: { videoUrl: string; thumbnailUrl?: string; caption?: string }
  ): Promise<{ responseId: string; responsesCount: number; participantsCount: number }> {
    const { data } = await customerApi.post(
      `/community/huddles/challenges/${encodeURIComponent(challengeId)}/respond`,
      payload
    );
    return data;
  },

  async viewHuddle(huddleId: string): Promise<{ viewsCount: number; isNewView?: boolean }> {
    const { data } = await customerApi.post<{ ok: boolean; viewsCount: number; isNewView?: boolean }>(
      `/community/huddles/${huddleId}/view`
    );
    return { viewsCount: data.viewsCount, isNewView: data.isNewView };
  },

  async getHuddleViewers(huddleId: string): Promise<HuddleViewer[]> {
    const { data } = await customerApi.get<{ viewers: HuddleViewer[] }>(
      `/community/huddles/${huddleId}/viewers`
    );
    return data.viewers;
  },

  async updateHuddleMentionsVisibility(
    huddleId: string,
    payload: {
      action?: 'hide_all' | 'show_all';
      targetKind?: 'user' | 'player' | 'entity';
      targetId?: string;
      entityType?: 'team' | 'academy' | 'tournament';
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

  async deleteHuddle(huddleId: string): Promise<void> {
    await customerApi.delete(`/community/huddles/${huddleId}`);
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
    const { data } = await customerApi.get('/community/huddles/settings');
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
    return data;
  },

  async listStoryHighlights(userId: string, isLoggedIn = false): Promise<StoryHighlightItem[]> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ highlights?: StoryHighlightItem[] }>(
      `/community/huddles/highlights/${encodeURIComponent(userId)}`
    );
    return Array.isArray(data?.highlights) ? data.highlights : [];
  },

  async createStoryHighlight(payload: {
    title: string;
    huddleIds: string[];
    coverUrl?: string;
  }): Promise<StoryHighlightItem> {
    const { data } = await customerApi.post<{ ok: boolean; highlight: StoryHighlightItem }>(
      '/community/huddles/highlights',
      payload
    );
    return data.highlight;
  },

  async deleteStoryHighlight(highlightId: string): Promise<void> {
    await customerApi.delete(`/community/huddles/highlights/${encodeURIComponent(highlightId)}`);
  },

  async getPublicProfile(identifier: string, isLoggedIn: boolean): Promise<PublicUserProfile> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ profile: PublicUserProfile }>(
      `/community/users/${encodeURIComponent(identifier)}`
    );
    return data.profile;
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
    const { data } = await customerApi.post(`/community/users/${encodeURIComponent(userId)}/follow`, {
      mode,
    });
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

  async listFollowRequests(): Promise<FollowRequestItem[]> {
    const { data } = await customerApi.get<{ requests: FollowRequestItem[] }>(
      '/community/me/follow-requests'
    );
    return data.requests || [];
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
      total: Number(data?.total || 0),
      page: Number(data?.page || page),
      limit: Number(data?.limit || limit),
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
  ): Promise<{ ok: boolean; action: 'ACCEPT' | 'REJECT'; status?: string; followersCount?: number }> {
    const { data } = await customerApi.post(
      `/community/follow-requests/${encodeURIComponent(followerUserId)}/respond`,
      { action }
    );
    return data;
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

  async listFollowers(userId: string, isLoggedIn: boolean): Promise<FollowUserItem[]> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ users: FollowUserItem[] }>(
      `/community/users/${encodeURIComponent(userId)}/followers`
    );
    return data.users;
  },

  async listFollowing(userId: string, isLoggedIn: boolean): Promise<FollowUserItem[]> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ users: FollowUserItem[] }>(
      `/community/users/${encodeURIComponent(userId)}/following`
    );
    return data.users;
  },

  async listFollowingWithMeta(userId: string, isLoggedIn: boolean): Promise<FollowingListResult> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ users: FollowUserItem[]; targetFollowsMe?: boolean }>(
      `/community/users/${encodeURIComponent(userId)}/following`
    );
    return {
      users: data.users || [],
      targetFollowsMe: Boolean(data.targetFollowsMe),
    };
  },

  async removeFollower(
    followerUserId: string
  ): Promise<{ removed: boolean; followersCount: number }> {
    const { data } = await customerApi.delete<{ removed: boolean; followersCount: number }>(
      `/community/me/followers/${encodeURIComponent(followerUserId)}`
    );
    return data;
  },

  async toggleBlockUser(userId: string): Promise<{ blocked: boolean }> {
    const { data } = await customerApi.post<{ blocked: boolean }>(
      `/community/users/${encodeURIComponent(userId)}/block`
    );
    return data;
  },

  async toggleMuteUser(userId: string): Promise<{ muted: boolean }> {
    const { data } = await customerApi.post<{ muted: boolean }>(
      `/community/users/${encodeURIComponent(userId)}/mute`
    );
    return data;
  },

  async listBlockedUsers(): Promise<FollowUserItem[]> {
    const { data } = await customerApi.get<{ users: FollowUserItem[] }>('/community/me/blocked');
    return data.users;
  },

  async discover(
    params: {
      q?: string;
      type?: 'all' | 'users' | 'players' | 'teams' | 'academies' | 'tournaments' | 'posts';
      sport?: string;
      city?: string;
      sort?: 'popular' | 'recent';
    },
    isLoggedIn: boolean
  ): Promise<CommunityDiscoverResult> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<CommunityDiscoverResult>('/community/discover', { params });
    return data;
  },

  async getUnreadDmSummary(): Promise<{ unreadCount: number; unreadUsersCount: number }> {
    const { data } = await customerApi.get<{
      unreadCount: number;
      unreadUsersCount?: number;
    }>('/messages/unread-count');
    return {
      unreadCount: data.unreadCount || 0,
      unreadUsersCount: data.unreadUsersCount ?? (data.unreadCount || 0),
    };
  },

  async getUnreadDmCount(): Promise<number> {
    const summary = await this.getUnreadDmSummary();
    return summary.unreadUsersCount;
  },

  async listConversations(
    tab: 'inbox' | 'groups' | 'requests' | 'archived' = 'inbox',
    q = ''
  ): Promise<{
    conversations: DirectConversationItem[];
    groupCount?: number;
    requestCount: number;
    archivedCount?: number;
  }> {
    const { data } = await customerApi.get<{
      conversations: DirectConversationItem[];
      groupCount?: number;
      requestCount: number;
      archivedCount?: number;
    }>('/messages/conversations', { params: { tab, q: q || undefined } });
    return data;
  },

  async openDirectConversation(targetUserId: string): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ conversation: DirectConversationItem }>(
      '/messages/conversations/direct',
      { targetUserId }
    );
    return data.conversation;
  },

  async acceptMessageRequest(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/accept-request`);
  },

  async declineMessageRequest(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/decline-request`);
  },

  async getConversationMessages(conversationId: string): Promise<{
    conversation: DirectConversationItem;
    messages: DirectMessageItem[];
  }> {
    const { data } = await customerApi.get<{
      conversation: DirectConversationItem;
      messages: DirectMessageItem[];
    }>(`/messages/conversations/${encodeURIComponent(conversationId)}/messages`);
    return data;
  },

  async sendDirectMessage(
    conversationId: string,
    payload: {
      messageType: DirectMessageType;
      text?: string;
      mediaUrl?: string;
      mediaPublicId?: string;
      thumbnailUrl?: string;
      durationSeconds?: number | null;
      sharedPayload?:
        | { huddleId: string }
        | { postId: string }
        | { reelId: string }
        | { inviteToken: string }
        | Record<string, any>;
      replyToMessageId?: string | null;
      clientTempId?: string;
    }
  ): Promise<DirectMessageItem> {
    const { data } = await customerApi.post<{ message: DirectMessageItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
      payload
    );
    return data.message;
  },

  async createGroupConversation(payload: {
    name: string;
    description?: string;
    avatarUrl?: string;
    inviteUserIds?: string[];
    settings?: Partial<GroupChatSettings>;
  }): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ conversation: DirectConversationItem }>(
      '/messages/conversations/group',
      payload
    );
    return data.conversation;
  },

  async updateGroupConversation(
    conversationId: string,
    payload: {
      name?: string;
      description?: string;
      avatarUrl?: string;
      settings?: Partial<GroupChatSettings>;
    }
  ): Promise<DirectConversationItem> {
    const { data } = await customerApi.patch<{ conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group`,
      payload
    );
    return data.conversation;
  },

  async inviteUsersToGroup(
    conversationId: string,
    userIds: string[]
  ): Promise<{ invitedCount: number; conversation: DirectConversationItem }> {
    const { data } = await customerApi.post<{
      invitedCount: number;
      conversation: DirectConversationItem;
    }>(`/messages/conversations/${encodeURIComponent(conversationId)}/group/invites`, { userIds });
    return data;
  },

  async cancelGroupInvite(
    conversationId: string,
    userId: string
  ): Promise<DirectConversationItem> {
    const { data } = await customerApi.delete<{ conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/invites/${encodeURIComponent(userId)}`
    );
    return data.conversation;
  },

  async acceptGroupInvite(conversationId: string): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ ok: boolean; conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/accept-invite`
    );
    return data.conversation;
  },

  async declineGroupInvite(conversationId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/decline-invite`
    );
  },

  async resetGroupInviteLink(conversationId: string): Promise<string> {
    const { data } = await customerApi.post<{ inviteToken: string }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/invite-link/reset`
    );
    return data.inviteToken;
  },

  async previewGroupInviteLink(
    token: string,
    isLoggedIn: boolean
  ): Promise<GroupInviteLinkPreview> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ group: GroupInviteLinkPreview }>(
      `/messages/group-invites/${encodeURIComponent(token)}`
    );
    return data.group;
  },

  async joinGroupViaLink(
    token: string
  ): Promise<{ status: 'JOINED' | 'PENDING_APPROVAL'; conversation?: DirectConversationItem }> {
    const { data } = await customerApi.post<{
      status: 'JOINED' | 'PENDING_APPROVAL';
      conversation?: DirectConversationItem;
    }>(`/messages/group-invites/${encodeURIComponent(token)}/join`);
    return data;
  },

  async respondGroupJoinRequest(
    conversationId: string,
    userId: string,
    action: 'APPROVE' | 'REJECT'
  ): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ ok: boolean; conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/requests/${encodeURIComponent(userId)}`,
      { action }
    );
    return data.conversation;
  },

  async setGroupMemberRole(
    conversationId: string,
    userId: string,
    role: 'ADMIN' | 'MEMBER'
  ): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/members/${encodeURIComponent(userId)}/role`,
      { role }
    );
    return data.conversation;
  },

  async removeGroupMember(
    conversationId: string,
    userId: string
  ): Promise<DirectConversationItem> {
    const { data } = await customerApi.delete<{ conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/members/${encodeURIComponent(userId)}`
    );
    return data.conversation;
  },

  async leaveGroup(conversationId: string): Promise<{ ok: boolean; disbanded: boolean }> {
    const { data } = await customerApi.post<{ ok: boolean; disbanded: boolean }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/leave`
    );
    return data;
  },

  async disbandGroup(conversationId: string): Promise<void> {
    await customerApi.delete(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group`
    );
  },

  async pinMessage(
    conversationId: string,
    messageId: string,
    unpin = false
  ): Promise<{ ok: boolean; pinnedMessage: PinnedMessageSummary | null }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      pinnedMessage: PinnedMessageSummary | null;
    }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/pin`,
      { unpin }
    );
    return data;
  },

  async deleteDirectMessage(
    conversationId: string,
    messageId: string,
    scope: 'everyone' | 'me' = 'everyone'
  ): Promise<{ ok: boolean; scope: 'everyone' | 'me'; messageId: string }> {
    const { data } = await customerApi.delete<{
      ok: boolean;
      scope: 'everyone' | 'me';
      messageId: string;
    }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
      { params: { scope } }
    );
    return data;
  },

  async reactDirectMessage(
    conversationId: string,
    messageId: string,
    emoji: string
  ): Promise<{ ok: boolean; reactions: DirectMessageReactionItem[] }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      reactions: DirectMessageReactionItem[];
    }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/react`,
      { emoji }
    );
    return data;
  },

  async getDirectMessageInfo(
    conversationId: string,
    messageId: string
  ): Promise<DirectMessageInfoResponse> {
    const { data } = await customerApi.get<DirectMessageInfoResponse>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/info`
    );
    return data;
  },

  async updateConversationPreferences(
    conversationId: string,
    payload: {
      isMuted?: boolean;
      muteDuration?: '8h' | '1w' | 'always';
      isPinned?: boolean;
      isArchived?: boolean;
      isMarkedUnread?: boolean;
    }
  ): Promise<{
    ok: boolean;
    preferences: {
      isMuted: boolean;
      mutedUntil?: string | null;
      isPinned: boolean;
      isArchived: boolean;
      isMarkedUnread: boolean;
    };
    unreadCount: number;
    unreadUsersCount: number;
  }> {
    const { data } = await customerApi.patch<{
      ok: boolean;
      preferences: {
        isMuted: boolean;
        mutedUntil?: string | null;
        isPinned: boolean;
        isArchived: boolean;
        isMarkedUnread: boolean;
      };
      unreadCount: number;
      unreadUsersCount: number;
    }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/preferences`,
      payload
    );
    return data;
  },

  async clearConversation(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/clear`);
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await customerApi.delete(`/messages/conversations/${encodeURIComponent(conversationId)}`);
  },

  async markConversationSeen(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/seen`);
  },

  async getMyTeams(includeArchived = false): Promise<{
    teams: MyTeamItem[];
    archivedTeams?: MyTeamItem[];
    deletedTeams?: MyTeamItem[];
    pendingInvites: PendingTeamInviteItem[];
    pendingRequests: PendingTeamRequestItem[];
  }> {
    const { data } = await customerApi.get<{
      teams: MyTeamItem[];
      archivedTeams?: MyTeamItem[];
      deletedTeams?: MyTeamItem[];
      pendingInvites: PendingTeamInviteItem[];
      pendingRequests: PendingTeamRequestItem[];
    }>('/teams/my', { params: includeArchived ? { includeArchived: 'true' } : undefined });
    return data;
  },

  async createMyTeam(payload: {
    name: string;
    shortName?: string;
    sportType: string;
    city?: string;
    captainName?: string;
    bio?: string;
    logoUrl?: string;
  }): Promise<{ team: { id: string; name: string; sportType: string } }> {
    const { data } = await customerApi.post<{
      team: { id: string; name: string; sportType: string };
    }>('/teams/my', payload);
    return data;
  },

  async updateTeamDetails(
    teamId: string,
    payload: {
      name?: string;
      shortName?: string;
      sportType?: string;
      city?: string;
      bio?: string;
      logoUrl?: string;
    }
  ): Promise<void> {
    await customerApi.patch(`/teams/${encodeURIComponent(teamId)}/details`, payload);
  },

  async updateTeamRecruitment(
    teamId: string,
    payload: {
      recruitingOpen: boolean;
      recruitingNote?: string;
      recruitingRoles?: string[];
    }
  ): Promise<{ ok: boolean; recruitingOpen: boolean; recruitingNote: string; recruitingRoles: string[] }> {
    const { data } = await customerApi.patch<{
      ok: boolean;
      recruitingOpen: boolean;
      recruitingNote: string;
      recruitingRoles: string[];
    }>(`/teams/${encodeURIComponent(teamId)}/recruitment`, payload);
    return data;
  },

  async saveTeamLineup(
    teamId: string,
    payload: {
      formationLabel: string;
      slots: Array<{
        slotKey: string;
        positionLabel: string;
        row: number;
        col: number;
        membershipId?: string;
        playerId?: string;
        playerName: string;
        jerseyNumber?: number | null;
        avatarUrl?: string;
        isCaptain?: boolean;
        isKeeper?: boolean;
      }>;
    }
  ): Promise<{
    ok: boolean;
    startingLineup: any;
    players?: PlayerData[];
    squadLimits?: TeamSquadLimits;
    syncedPlayersCount?: { created: number; updated: number };
  }> {
    const { data } = await customerApi.put<{
      ok: boolean;
      startingLineup: any;
      players?: PlayerData[];
      squadLimits?: TeamSquadLimits;
      syncedPlayersCount?: { created: number; updated: number };
    }>(`/teams/${encodeURIComponent(teamId)}/lineup`, payload);
    return data;
  },

  async addTeamSquadPlayer(
    teamId: string,
    payload: {
      name: string;
      position?: string;
      jerseyNumber?: number | null;
      avatarUrl?: string;
      avatarPublicId?: string;
    }
  ): Promise<{ player: PlayerData; squadLimits: TeamSquadLimits }> {
    const { data } = await customerApi.post<{ player: PlayerData; squadLimits: TeamSquadLimits }>(
      `/teams/${encodeURIComponent(teamId)}/squad-players`,
      payload
    );
    return data;
  },

  async updateTeamSquadPlayer(
    teamId: string,
    playerId: string,
    payload: {
      name?: string;
      position?: string;
      jerseyNumber?: number | null;
      avatarUrl?: string;
      avatarPublicId?: string;
    }
  ): Promise<{
    player: PlayerData;
    startingLineup?: any;
    squadLimits: TeamSquadLimits;
  }> {
    const { data } = await customerApi.patch<{
      player: PlayerData;
      startingLineup?: any;
      squadLimits: TeamSquadLimits;
    }>(`/teams/${encodeURIComponent(teamId)}/squad-players/${encodeURIComponent(playerId)}`, payload);
    return data;
  },

  async deleteTeamSquadPlayer(
    teamId: string,
    playerId: string
  ): Promise<{ ok: boolean; startingLineup?: any; squadLimits: TeamSquadLimits }> {
    const { data } = await customerApi.delete<{
      ok: boolean;
      startingLineup?: any;
      squadLimits: TeamSquadLimits;
    }>(`/teams/${encodeURIComponent(teamId)}/squad-players/${encodeURIComponent(playerId)}`);
    return data;
  },

  async archiveTeam(teamId: string, reason?: string): Promise<void> {
    await customerApi.post(`/teams/${encodeURIComponent(teamId)}/archive`, {
      ...(reason ? { reason } : {}),
    });
  },

  async unarchiveTeam(teamId: string): Promise<void> {
    await customerApi.post(`/teams/${encodeURIComponent(teamId)}/unarchive`);
  },

  async deleteTeam(
    teamId: string,
    reason?: string
  ): Promise<{ ok: boolean; status: 'DELETED'; deletedAt: string; scheduledPermanentDeleteAt: string }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      status: 'DELETED';
      deletedAt: string;
      scheduledPermanentDeleteAt: string;
    }>(`/teams/${encodeURIComponent(teamId)}/delete`, {
      ...(reason ? { reason } : {}),
    });
    return data;
  },

  async restoreTeam(teamId: string): Promise<{ ok: boolean; status: 'ACTIVE' | 'ARCHIVED' }> {
    const { data } = await customerApi.post<{ ok: boolean; status: 'ACTIVE' | 'ARCHIVED' }>(
      `/teams/${encodeURIComponent(teamId)}/restore`
    );
    return data;
  },

  async getTeamRosterManagement(
    teamId: string,
    isLoggedIn: boolean
  ): Promise<TeamRosterManagementPayload> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<TeamRosterManagementPayload>(
      `/teams/${encodeURIComponent(teamId)}/roster-management`
    );
    return data;
  },

  async searchTeamInviteCandidates(
    teamId: string,
    q: string
  ): Promise<TeamInviteCandidateItem[]> {
    const { data } = await customerApi.get<{ candidates: TeamInviteCandidateItem[] }>(
      `/teams/${encodeURIComponent(teamId)}/invite-candidates`,
      { params: { q } }
    );
    return data.candidates;
  },

  async inviteUserToTeam(
    teamId: string,
    payload: {
      targetUserId?: string;
      username?: string;
      uniquePlayerId?: string;
      roleInTeam?: TeamRoleInTeam;
      requirePlayerId?: boolean;
    }
  ): Promise<{ invite: TeamActiveInviteItem; hasPlayerId?: boolean; warning?: string }> {
    const { data } = await customerApi.post<{
      invite: TeamActiveInviteItem;
      hasPlayerId?: boolean;
      warning?: string;
    }>(`/teams/${encodeURIComponent(teamId)}/invites/user`, payload);
    return data;
  },

  async resendTeamInvite(
    teamId: string,
    inviteId: string
  ): Promise<{ ok: boolean; invite: { id: string; expiresAt: string; resentCount: number } }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      invite: { id: string; expiresAt: string; resentCount: number };
    }>(`/teams/${encodeURIComponent(teamId)}/invites/${encodeURIComponent(inviteId)}/resend`);
    return data;
  },

  async createTeamInviteLink(
    teamId: string,
    payload: {
      requiresCaptainApproval?: boolean;
      requirePlayerId?: boolean;
      expiresInDays?: number;
      maxUses?: number | null;
    }
  ): Promise<TeamActiveInviteItem> {
    const { data } = await customerApi.post<{ invite: TeamActiveInviteItem }>(
      `/teams/${encodeURIComponent(teamId)}/invites/link`,
      payload
    );
    return data.invite;
  },

  async revokeTeamInvite(teamId: string, inviteId: string): Promise<void> {
    await customerApi.delete(
      `/teams/${encodeURIComponent(teamId)}/invites/${encodeURIComponent(inviteId)}`
    );
  },

  async previewTeamInvite(token: string, isLoggedIn: boolean): Promise<TeamInvitePreviewPayload> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<TeamInvitePreviewPayload>(
      `/team-invites/${encodeURIComponent(token)}`
    );
    return data;
  },

  async respondToTeamInvite(
    token: string,
    action: 'JOIN' | 'DECLINE',
    viaQr = false
  ): Promise<{ status: string; membershipStatus: string; teamId: string }> {
    const { data } = await customerApi.post<{
      status: string;
      membershipStatus: string;
      teamId: string;
    }>(`/team-invites/${encodeURIComponent(token)}/respond`, { action, viaQr });
    return data;
  },

  async updateTeamMembership(
    teamId: string,
    membershipId: string,
    payload: {
      action: 'APPROVE' | 'REJECT' | 'REMOVE' | 'SET_ROLE';
      roleInTeam?: TeamRoleInTeam;
      permissions?: Partial<TeamMemberPermissions>;
      reason?: string;
    }
  ): Promise<void> {
    await customerApi.patch(
      `/teams/${encodeURIComponent(teamId)}/memberships/${encodeURIComponent(membershipId)}`,
      payload
    );
  },

  async updateTeamMemberPermissions(
    teamId: string,
    membershipId: string,
    permissions: Partial<TeamMemberPermissions>
  ): Promise<{ ok: boolean; permissions: TeamMemberPermissions }> {
    const { data } = await customerApi.patch<{ ok: boolean; permissions: TeamMemberPermissions }>(
      `/teams/${encodeURIComponent(teamId)}/memberships/${encodeURIComponent(membershipId)}/permissions`,
      { permissions }
    );
    return data;
  },

  async transferTeamCaptain(
    teamId: string,
    payload: {
      targetUserId: string;
      demoteToRole?: 'VICE_CAPTAIN' | 'PLAYER' | 'MANAGER';
      reason?: string;
    }
  ): Promise<{ ok: boolean }> {
    const { data } = await customerApi.post<{ ok: boolean }>(
      `/teams/${encodeURIComponent(teamId)}/transfer-captain`,
      payload
    );
    return data;
  },

  async requestToJoinTeam(
    teamId: string,
    message?: string
  ): Promise<{ ok: boolean; status: string; membershipId: string; message: string }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      status: string;
      membershipId: string;
      message: string;
    }>(`/teams/${encodeURIComponent(teamId)}/join-request`, {
      ...(message?.trim() ? { message: message.trim() } : {}),
    });
    return data;
  },

  async cancelTeamJoinRequest(teamId: string): Promise<void> {
    await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/join-request`);
  },

  async leaveTeam(teamId: string, reason?: string): Promise<void> {
    await customerApi.post(
      `/teams/${encodeURIComponent(teamId)}/leave`,
      reason !== undefined ? { reason } : undefined
    );
  },

  async getTeamActivity(teamId: string, limit = 40): Promise<TeamActivityItem[]> {
    const { data } = await customerApi.get<{ activities: TeamActivityItem[] }>(
      `/teams/${encodeURIComponent(teamId)}/activity`,
      { params: { limit } }
    );
    return data.activities || [];
  },

  async listTeamBlocks(teamId: string): Promise<TeamBlockedUserItem[]> {
    const { data } = await customerApi.get<{ blocks: TeamBlockedUserItem[] }>(
      `/teams/${encodeURIComponent(teamId)}/blocks`
    );
    return data.blocks || [];
  },

  async blockTeamUser(teamId: string, payload: { userId: string; reason: string }): Promise<void> {
    await customerApi.post(`/teams/${encodeURIComponent(teamId)}/blocks`, payload);
  },

  async unblockTeamUser(teamId: string, userId: string, reason?: string): Promise<void> {
    await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/blocks/${encodeURIComponent(userId)}`, {
      data: reason ? { reason } : undefined,
    });
  },

  async submitContentReport(payload: {
    targetType:
      | 'post'
      | 'comment'
      | 'reel'
      | 'reel_comment'
      | 'huddle'
      | 'user'
      | 'direct_message'
      | 'team_invite';
    targetId: string;
    reason: string;
    details?: string;
  }): Promise<{ report: { id: string; status: string }; message: string }> {
    const { data } = await customerApi.post<{
      report: { id: string; status: string };
      message: string;
    }>('/community/reports', payload);
    return data;
  },

  async listAdminSocialReports(
    params: { status?: string; targetType?: string } = {}
  ): Promise<ContentReportItem[]> {
    const { data } = await adminApi.get<{ reports: ContentReportItem[] }>(
      '/admin/social/reports',
      { params }
    );
    return data.reports || [];
  },

  async actionAdminSocialReport(
    reportId: string,
    payload: {
      action: 'DISMISS' | 'HIDE_CONTENT' | 'DELETE_CONTENT' | 'WARN_USER' | 'SUSPEND_USER';
      adminNotes?: string;
      suspendDays?: number;
    }
  ): Promise<{ ok: boolean; status: string; actionTaken: string }> {
    const { data } = await adminApi.post<{ ok: boolean; status: string; actionTaken: string }>(
      `/admin/social/reports/${encodeURIComponent(reportId)}/action`,
      payload
    );
    return data;
  },

  async listAdminSocialPosts(status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL' = 'ALL'): Promise<SocialPostData[]> {
    const { data } = await adminApi.get<{ posts: SocialPostData[] }>('/admin/social/posts', {
      params: { status },
    });
    return data.posts || [];
  },

  async deleteAdminSocialPost(postId: string): Promise<void> {
    await adminApi.delete(`/admin/social/posts/${encodeURIComponent(postId)}`);
  },

  async listAdminSocialHuddles(): Promise<AdminHuddleItem[]> {
    const { data } = await adminApi.get<{ huddles: AdminHuddleItem[] }>('/admin/social/huddles');
    return data.huddles || [];
  },

  async deleteAdminSocialHuddle(huddleId: string): Promise<void> {
    await adminApi.delete(`/admin/social/huddles/${encodeURIComponent(huddleId)}`);
  },

  async reviewAdminSocialPost(
    postId: string,
    payload: { action: 'APPROVE' | 'REJECT'; rejectionReason?: string }
  ): Promise<{ ok: boolean; approvalStatus: 'APPROVED' | 'REJECTED'; post: SocialPostData }> {
    const { data } = await adminApi.post<{
      ok: boolean;
      approvalStatus: 'APPROVED' | 'REJECTED';
      post: SocialPostData;
    }>(`/admin/social/posts/${encodeURIComponent(postId)}/review`, payload);
    return data;
  },
};

export type DirectMessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'shared_huddle'
  | 'huddle_mention'
  | 'post_mention'
  | 'story_reshare'
  | 'post_share'
  | 'shared_post'
  | 'shared_reel'
  | 'shared_match'
  | 'shared_tournament'
  | 'shared_academy'
  | 'shared_player'
  | 'group_invite'
  | 'system';

export interface GroupChatSettings {
  editInfoPermission: 'all' | 'admins';
  sendMessagePermission: 'all' | 'admins';
  addMemberPermission: 'all' | 'admins';
  requireAdminApproval: boolean;
}

export interface GroupMemberItem {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport?: string;
  city?: string;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  role: 'ADMIN' | 'MEMBER';
  isCreator: boolean;
}

export interface PinnedMessageSummary {
  id: string;
  senderUserId: string;
  senderName: string;
  messageType: DirectMessageType;
  text: string;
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

export interface SharedHuddlePayload {
  kind: 'huddle';
  huddleId: string;
  authorUserId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  caption: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType: string;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
  aspectRatio?: string;
  expiresAt: string;
  contentStatus?: 'available' | 'expired' | 'deleted' | 'mention_removed' | 'restricted';
  canReshare?: boolean;
  unavailableReason?: string;
}

export interface HuddleMentionPayload {
  kind: 'huddle_mention';
  huddleId: string;
  authorUserId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  caption: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType: string;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
  aspectRatio?: string;
  createdAt?: string;
  expiresAt: string;
  mentionedUserId?: string;
  mentionedUsername?: string;
  mentionedName?: string;
  contentStatus?: 'available' | 'expired' | 'deleted' | 'mention_removed' | 'restricted';
  canReshare?: boolean;
  unavailableReason?: string;
}

export interface PostMentionPayload {
  kind: 'post_mention';
  postId: string;
  originalPostId?: string;
  originalCreatorId?: string;
  authorUserId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  mentionedUserId?: string;
  mentionedUsername?: string;
  mentionedName?: string;
  category?: string;
  caption: string;
  mediaItems: Array<{ type: 'image' | 'video'; url: string; thumbnailUrl?: string }>;
  mediaCount?: number;
  thumbnailUrl?: string;
  allowShareToStory?: boolean;
  contentStatus?: 'available' | 'expired' | 'deleted' | 'mention_removed' | 'restricted';
  canReshare?: boolean;
  unavailableReason?: string;
  createdAt?: string;
}

export interface SharedPostPayload {
  kind: 'post';
  postId: string;
  authorUserId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  category: string;
  sportType: string;
  caption: string;
  location: string;
  mediaItems: SocialMediaItem[];
  linkedLabel?: string;
  likesCount: number;
  commentsCount: number;
  createdAt: string;
  contentStatus?: 'available' | 'expired' | 'deleted' | 'mention_removed' | 'restricted';
  canReshare?: boolean;
  unavailableReason?: string;
}

export interface SharedReelPayload {
  kind: 'reel';
  reelId: string;
  authorUserId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  sportType: string;
  caption: string;
  playbackUrl: string;
  dataSaverUrl?: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  likesCount: number;
  commentsCount: number;
  viewsCount?: number;
  createdAt: string;
}

export interface GroupInvitePayload {
  kind: 'group_invite';
  inviteToken: string;
  conversationId: string;
  groupName: string;
  groupDescription: string;
  groupAvatarUrl: string;
  memberCount: number;
  requireAdminApproval: boolean;
}

export interface SharedMatchPayload {
  kind: 'match';
  matchId: string;
  matchTitle: string;
  gameName: string;
  teamAName: string;
  teamBName: string;
  teamALogoUrl?: string;
  teamBLogoUrl?: string;
  status: string;
  teamAScore?: number | null;
  teamBScore?: number | null;
  matchDate?: string | null;
  location?: string;
  thumbnailUrl?: string;
}

export interface SharedTournamentPayload {
  kind: 'tournament';
  tournamentId: string;
  name: string;
  sportType: string;
  format?: string;
  status: string;
  location?: string;
  logoUrl?: string;
  startDate?: string | null;
  endDate?: string | null;
  prizeMoney?: string;
}

export interface SharedAcademyPayload {
  kind: 'academy';
  academyId: string;
  name: string;
  city?: string;
  state?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  admissionOpen?: boolean;
}

export interface SharedPlayerPayload {
  kind: 'player';
  playerProfileId: string;
  uniquePlayerId: string;
  fullName: string;
  profilePhotoUrl?: string;
  city?: string;
  state?: string;
  primarySport?: string;
  playingRole?: string;
}

export interface DirectConversationItem {
  id: string;
  conversationType?: 'direct' | 'group';
  status: 'ACTIVE' | 'REQUEST';
  requestedByUserId: string | null;
  isIncomingRequest: boolean;
  isGroupInvitePending?: boolean;
  peer: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
    favoriteSport: string;
    city: string;
    isOnline: boolean;
    isVerifiedPlayer?: boolean;
    lastSeenAt?: string | null;
  } | null;
  group?: {
    name: string;
    description: string;
    avatarUrl: string;
    isVerified?: boolean;
    verifiedType?: 'team' | 'tournament' | null;
    creatorUserId: string | null;
    adminIds: string[];
    memberCount: number;
    myRole: 'ADMIN' | 'MEMBER' | null;
    inviteToken?: string;
    settings: GroupChatSettings;
    pinnedMessage?: PinnedMessageSummary | null;
    invitedBy?: { id: string; name: string; username: string; avatarUrl: string } | null;
    members?: GroupMemberItem[];
    invitedUsers?: Array<{
      id: string;
      name: string;
      username: string;
      avatarUrl: string;
      invitedByName?: string;
      createdAt?: string | null;
    }>;
    joinRequests?: Array<{
      id: string;
      name: string;
      username: string;
      avatarUrl: string;
      requestedAt?: string | null;
    }>;
  } | null;
  lastMessageText: string;
  lastMessageType: DirectMessageType;
  lastMessageSenderId: string | null;
  lastMessageSenderName?: string | null;
  lastMessageSeen?: boolean;
  lastMessageAt: string;
  unreadCount: number;
  isMuted?: boolean;
  mutedUntil?: string | null;
  isPinned?: boolean;
  isArchived?: boolean;
  isMarkedUnread?: boolean;
}

export interface DirectMessageItem {
  id: string;
  conversationId: string;
  senderUserId: string;
  sender?: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  recipientUserId: string | null;
  messageType: DirectMessageType;
  text: string;
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  sharedPayload?:
    | SharedHuddlePayload
    | HuddleMentionPayload
    | SharedPostPayload
    | SharedReelPayload
    | SharedMatchPayload
    | SharedTournamentPayload
    | SharedAcademyPayload
    | SharedPlayerPayload
    | GroupInvitePayload
    | Record<string, any>
    | null;
  replyTo?: {
    id: string;
    senderUserId: string;
    senderName: string;
    messageType: DirectMessageType;
    text: string;
  } | null;
  reactions?: DirectMessageReactionItem[];
  deliveredByUser?: Record<string, string>;
  seenByUser?: Record<string, string>;
  deliveredAt: string | null;
  seenAt: string | null;
  createdAt: string;
  clientTempId?: string;
  _optimisticStatus?: 'sending' | 'failed';
  _optimisticError?: string;
  _uploadProgress?: number;
}

export interface DirectMessageUserMini {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
}

export interface DirectMessageReactionItem {
  userId: string;
  emoji: string;
  user?: DirectMessageUserMini | null;
}

export interface DirectMessageReceiptEntry extends DirectMessageUserMini {
  at: string;
}

export interface DirectMessageInfoResponse {
  messageId: string;
  conversationType: 'direct' | 'group';
  senderUserId: string;
  createdAt: string;
  seenBy: DirectMessageReceiptEntry[];
  deliveredBy: DirectMessageReceiptEntry[];
  pending: DirectMessageUserMini[];
  reactions: DirectMessageReactionItem[];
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
  hasIncomingRequest?: boolean;
  isMutual: boolean;
  isBlockedByMe: boolean;
  hasBlockedMe: boolean;
  isMutedByMe: boolean;
  canViewContent: boolean;
  isVerified?: boolean;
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

export interface CommunityDiscoverResult {
  query: string;
  users: Array<FollowUserItem & { followersCount: number }>;
  players: Array<{
    id: string;
    uniquePlayerId?: string | null;
    name: string;
    avatarUrl: string;
    city: string;
    sports: string[];
    isVerified: boolean;
  }>;
  teams: Array<{
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
  }>;
  academies: Array<{
    id: string;
    name: string;
    logoUrl: string;
    city: string;
    state: string;
    admissionOpen: boolean;
  }>;
  tournaments: Array<{
    id: string;
    name: string;
    sportType: string;
    location: string;
    status: string;
    logoUrl: string;
  }>;
  posts: Array<{
    id: string;
    caption: string;
    category: string;
    sportType: string;
    mediaItems: SocialMediaItem[];
    likesCount: number;
    commentsCount: number;
    author: { id: string; name: string; username: string; avatarUrl: string } | null;
    createdAt: string;
  }>;
}

export interface HuddleItem {
  id: string;
  authorUserId: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
  aspectRatio?: string;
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
  teamId?: string | null;
  linkedTournamentId?: string | null;
  linkedAcademyId?: string | null;
  viewsCount: number;
  viewedByMe?: boolean;
  showMentionedPeople?: boolean;
  mentionedUsers?: Array<{
    id: string;
    userId?: string | null;
    playerProfileId?: string | null;
    name: string;
    username: string;
    avatarUrl: string;
    isVisible?: boolean;
    x?: number;
    y?: number;
    scale?: number;
    rotation?: number;
    styleVariant?: string;
  }>;
  entityMentions?: Array<{
    entityType: 'team' | 'academy' | 'tournament';
    entityId: string;
    name: string;
    logoUrl: string;
    subtitle: string;
    sportType: string;
    isVerified: boolean;
    isVisible?: boolean;
    x: number;
    y: number;
    scale: number;
    rotation: number;
    styleVariant: string;
  }>;
  interactiveStickers?: Array<Record<string, any>>;
  replayGroupId?: string;
  replayOrder?: number | null;
  replayTotal?: number | null;
  teamHuddleId?: string | null;
  teamHuddleContributor?: {
    userId?: string;
    name?: string;
    username?: string;
    avatarUrl?: string;
  } | null;
  matchMemoryId?: string | null;
  challengeId?: string | null;
  academySpotlight?: {
    academyId?: string | null;
    templateId?: string;
    ctaType?: string;
    ctaLabel?: string;
  } | null;
  achievementMeta?: {
    sourceMatchId?: string;
    milestoneKey?: string;
    title?: string;
    sport?: string;
    verified?: boolean;
  } | null;
  sharedFromReel?: {
    reelId: string;
    creatorUserId: string;
    creatorName: string;
    creatorUsername: string;
    creatorAvatarUrl: string;
  } | null;
  sharedFromHuddle?: {
    huddleId: string | null;
    creatorUserId: string | null;
    creatorName: string;
    creatorUsername: string;
    creatorAvatarUrl: string;
  } | null;
  reshareTransform?: {
    scale: number;
    panX: number;
    panY: number;
  } | null;
  createdAt: string;
  expiresAt: string;
}

export interface HuddleMentionSearchResult {
  key: string;
  entityType: 'user' | 'player' | 'team' | 'academy' | 'tournament';
  entityId: string;
  name: string;
  username?: string;
  subtitle: string;
  sportType: string;
  avatarUrl: string;
  isVerified: boolean;
}

export interface HuddleAchievementSuggestion {
  milestoneKey: string;
  sourceMatchId: string;
  title: string;
  subtitle: string;
  sportType: string;
  matchTitle: string;
  date: string;
  verified: boolean;
  playerName: string;
  avatarUrl: string;
  stats: Array<{ key: string; label: string; value: string | number }>;
}

export interface HuddleReplayClip {
  id: string;
  source: 'skill' | 'post' | 'huddle';
  mediaType: 'image' | 'video';
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  caption: string;
  createdAt: string;
}

export interface TeamHuddleTeamOption {
  id: string;
  name: string;
  logoUrl: string;
  sportType: string;
  canManage: boolean;
}

export interface TeamHuddleSessionItem {
  id: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  title: string;
  prompt: string;
  status: 'OPEN' | 'PUBLISHED' | 'CLOSED';
  canManage: boolean;
  invitedCount: number;
  contributions: Array<{
    id: string;
    contributorUserId: string;
    contributorName: string;
    contributorUsername: string;
    contributorAvatarUrl: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    thumbnailUrl: string;
    caption: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: string;
  }>;
  expiresAt: string;
  createdAt: string;
}

export interface MatchMemoryItem {
  id: string;
  matchId: string | null;
  tournamentId: string | null;
  title: string;
  coverUrl: string;
  date: string;
  venue: string;
  sportType: string;
  teamAName: string;
  teamALogo: string;
  teamAScoreLabel: string;
  teamBName: string;
  teamBLogo: string;
  teamBScoreLabel: string;
  resultSummary: string;
  mediaItems: Array<{
    mediaType: 'image' | 'video' | 'highlight';
    url: string;
    thumbnailUrl?: string;
    caption?: string;
    timestampSeconds?: number | null;
  }>;
  createdAt: string;
}

export interface SportsChallengeItem {
  id: string;
  title: string;
  sportType: string;
  description: string;
  rules: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Pro';
  timeLimitSeconds: number;
  mediaUrl: string;
  thumbnailUrl: string;
  status: 'OPEN' | 'COMPLETED';
  participantsCount: number;
  responsesCount: number;
  creator: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  };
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

export type StoryAudienceSetting = 'public' | 'followers' | 'team_only' | 'close_friends' | 'custom';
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

export interface HuddleReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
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
  huddleId: string;
  totalReactions: number;
  totalReplies: number;
  emojiSummary: Array<{ emoji: string; count: number }>;
  reactions: Array<{
    id: string;
    emoji: string;
    userId: string;
    name: string;
    username: string;
    avatarUrl?: string;
    createdAt: string;
  }>;
  replies: Array<{
    id: string;
    stickerId: string;
    text: string;
    userId: string;
    name: string;
    username: string;
    avatarUrl?: string;
    createdAt: string;
  }>;
}

export interface StoryHighlightItem {
  id: string;
  ownerUserId: string;
  title: string;
  coverUrl: string;
  items?: Array<{
    id: string;
    mediaType: 'image' | 'video' | 'text';
    mediaUrl: string;
    thumbnailUrl: string;
    caption: string;
    textCard?: { text: string; bgStyle: string } | null;
    sportType: string;
    createdAt: string;
  }>;
  itemsCount: number;
  createdAt: string;
}

export interface HuddleViewer {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  viewedAt: string;
}

export function readClientVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const dur = video.duration;
      URL.revokeObjectURL(url);
      if (!Number.isFinite(dur) || dur <= 0) {
        resolve(0);
      } else {
        resolve(dur);
      }
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read video duration. Please use a valid MP4, WEBM, or MOV clip.'));
    };
    video.src = url;
  });
}

export interface MyTeamItem {
  id: string;
  name: string;
  shortName: string;
  logoUrl: string;
  sportType: string;
  city: string;
  captainName: string;
  status?: 'ACTIVE' | 'ARCHIVED' | 'DELETED';
  archivedAt?: string | null;
  archiveReason?: string;
  deletedAt?: string | null;
  deleteReason?: string;
  scheduledPermanentDeleteAt?: string | null;
  daysRemaining?: number;
  tournamentName: string;
  myRoleInTeam: TeamRoleInTeam;
  isCreator?: boolean;
  myPermissions?: TeamMemberPermissions;
  joinedVia: string;
  joinedAt: string;
  memberCount: number;
  playerCount: number;
  maxSquadSize?: number;
  slotsAvailable?: number;
  isFull?: boolean;
  squadLimits?: TeamSquadLimits;
  hasStartingLineup?: boolean;
  lineupCount?: number;
  lineupLabel?: string;
  recruitingOpen?: boolean;
  followersCount?: number;
  membersPreview: Array<{
    userId: string;
    name: string;
    username: string;
    avatarUrl: string;
    roleInTeam: string;
  }>;
}

export interface PendingTeamInviteItem {
  membershipId: string;
  teamId: string;
  teamName: string;
  teamLogoUrl: string;
  sportType: string;
  city: string;
  roleInTeam: string;
  token: string;
  inviteId: string;
  invitedBy: { id: string; name: string; username: string } | null;
  createdAt: string;
}

export interface PendingTeamRequestItem {
  membershipId: string;
  teamId: string;
  teamName: string;
  teamLogoUrl: string;
  sportType: string;
  city: string;
  requestedAt: string;
}

export interface TeamMembershipRow {
  id: string;
  teamId: string;
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  city: string;
  favoriteSport: string;
  uniquePlayerId: string | null;
  hasPlayerId?: boolean;
  isVerifiedPlayer: boolean;
  roleInTeam: TeamRoleInTeam;
  permissions?: TeamMemberPermissions;
  status: string;
  joinedVia: string;
  requestMessage?: string;
  playerId: string | null;
  joinedAt: string;
  isCreator: boolean;
}

export interface TeamActiveInviteItem {
  id: string;
  teamId?: string;
  inviteType: 'DIRECT_USER' | 'LINK_OR_QR';
  token: string;
  inviteUrl: string;
  requiresCaptainApproval?: boolean;
  requirePlayerId?: boolean;
  maxUses?: number | null;
  usesCount?: number;
  expiresAt: string | null;
  targetUser?: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  targetUniquePlayerId?: string;
  createdAt?: string;
}

export interface TeamRosterManagementPayload {
  isCaptainOrManager: boolean;
  teamStatus?: 'ACTIVE' | 'ARCHIVED' | 'DELETED';
  myPermissions?: TeamMemberPermissions;
  isTeamRosterLocked?: boolean;
  isMyRosterLocked?: boolean;
  lockedTournaments?: Array<{ tournamentId: string; tournamentName: string }>;
  blockedCount?: number;
  squadLimits?: TeamSquadLimits;
  myMembership: {
    id: string;
    status: string;
    roleInTeam: string;
    permissions?: TeamMemberPermissions;
    isCreator: boolean;
  } | null;
  members: TeamMembershipRow[];
  pendingRequests: TeamMembershipRow[];
  invitedMembers: TeamMembershipRow[];
  activeInvites: TeamActiveInviteItem[];
}

export interface TeamActivityItem {
  id: string;
  teamId: string;
  actorUserId: string;
  actorName: string;
  actionType: string;
  targetUserId: string | null;
  targetName: string;
  reason: string;
  metadata: Record<string, any>;
  createdAt: string;
}

export interface TeamBlockedUserItem {
  id: string;
  teamId: string;
  blockedUserId: string;
  user: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  blockedByName: string;
  reason: string;
  createdAt: string;
}

export interface TeamInviteCandidateItem {
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport: string;
  city: string;
  uniquePlayerId: string | null;
  hasPlayerId?: boolean;
  isVerifiedPlayer: boolean;
  isBlocked?: boolean;
  membershipStatus: string;
}

export interface TeamInvitePreviewPayload {
  isValid: boolean;
  invalidReason: string;
  isWrongUser: boolean;
  viewerHasPlayerId?: boolean;
  invite: {
    id: string;
    inviteType: 'DIRECT_USER' | 'LINK_OR_QR';
    requiresCaptainApproval: boolean;
    requirePlayerId?: boolean;
    status: string;
    expiresAt: string | null;
    maxUses: number | null;
    usesCount: number;
  };
  invitedBy: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  team: {
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
    captainName: string;
    bio: string;
    tournamentName: string;
  };
  members: Array<{
    userId: string;
    name: string;
    username: string;
    avatarUrl: string;
    roleInTeam: string;
    uniquePlayerId: string | null;
    isVerifiedPlayer: boolean;
  }>;
  viewerMembership: {
    status: string;
    roleInTeam: string;
  } | null;
}

export interface ContentReportItem {
  id: string;
  targetType: 'post' | 'comment' | 'huddle' | 'user' | 'direct_message' | 'team_invite';
  targetId: string;
  reason: string;
  details: string;
  contextSnapshot: Record<string, any>;
  status: 'OPEN' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';
  actionTaken: string;
  adminNotes: string;
  createdAt: string;
  reviewedAt: string | null;
  reporter: { id: string; name: string; username: string } | null;
  reportedUser: {
    id: string;
    name: string;
    username: string;
    warningCount: number;
    suspendedUntil: string | null;
  } | null;
}

export interface AdminHuddleItem {
  id: string;
  authorUserId: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  caption: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType: string;
  privacy: 'public' | 'followers' | 'team_only';
  viewsCount: number;
  isHidden: boolean;
  expiresAt: string;
  createdAt: string;
}



