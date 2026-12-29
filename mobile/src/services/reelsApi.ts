import { customerApi, getViewerApi, publicApi } from '../api/client';
import { ReelCommentItem, ReelsFeedPage } from '../types/models';

export const reelsApi = {
  async listReels(params: {
    cursor?: string | null;
    limit?: number;
    sportType?: string;
    feedMode?: 'for-you' | 'following' | 'verified';
    authorId?: string;
  }): Promise<ReelsFeedPage> {
    const client = await getViewerApi();
    const cleanParams: Record<string, string | number> = {
      limit: params.limit ?? 8,
    };
    if (params.cursor) cleanParams.cursor = params.cursor;
    if (params.authorId) cleanParams.authorId = params.authorId;
    if (params.sportType && params.sportType !== 'ALL') {
      cleanParams.sportType = params.sportType;
    }
    if (params.feedMode && params.feedMode !== 'for-you') {
      cleanParams.feedMode = params.feedMode;
    }
    if (params.authorId) {
      cleanParams.authorId = params.authorId;
    }
    const { data } = await client.get<ReelsFeedPage>('/reels', { params: cleanParams });
    return {
      reels: Array.isArray(data?.reels) ? data.reels : [],
      page: data?.page ?? 1,
      limit: data?.limit ?? 8,
      nextCursor: data?.nextCursor ?? null,
      hasMore: Boolean(data?.hasMore),
    };
  },

  async toggleLike(reelId: string): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.post<{ liked: boolean; likesCount: number }>(
      `/reels/${encodeURIComponent(reelId)}/like`
    );
    return data;
  },

  async listComments(reelId: string): Promise<ReelCommentItem[]> {
    const client = await getViewerApi();
    const { data } = await client.get<{ comments?: ReelCommentItem[] }>(
      `/reels/${encodeURIComponent(reelId)}/comments`
    );
    return Array.isArray(data?.comments) ? data.comments : [];
  },

  async addComment(
    reelId: string,
    text: string
  ): Promise<{ comment: ReelCommentItem; commentsCount: number }> {
    const { data } = await customerApi.post<{
      comment: ReelCommentItem;
      commentsCount: number;
    }>(`/reels/${encodeURIComponent(reelId)}/comments`, { text });
    return data;
  },

  async recordShare(reelId: string): Promise<number | null> {
    try {
      const { data } = await publicApi.post<{ sharesCount?: number }>(
        `/reels/${encodeURIComponent(reelId)}/share`
      );
      return typeof data?.sharesCount === 'number' ? data.sharesCount : null;
    } catch {
      return null;
    }
  },

  async recordView(reelId: string): Promise<void> {
    try {
      const client = await getViewerApi();
      await client.post(`/reels/${encodeURIComponent(reelId)}/view`);
    } catch {
      // Non-critical analytics ping
    }
  },

  async deleteReel(reelId: string): Promise<void> {
    await customerApi.delete(`/reels/${encodeURIComponent(reelId)}`);
  },

  async uploadReelVideo(input: {
    uri: string;
    name: string;
    mimeType: string;
    durationSeconds?: number;
  }): Promise<{
    storageProvider: 'cloudinary' | 'local';
    rawUrl: string;
    playbackUrl: string;
    thumbnailUrl: string;
    publicId: string;
    bytes: number;
    mimeType: string;
    durationSeconds: number;
    width: number | null;
    height: number | null;
  }> {
    const form = new FormData();
    form.append('file', {
      uri: input.uri,
      name: input.name || 'reel.mp4',
      type: input.mimeType || 'video/mp4',
    } as unknown as Blob);
    if (typeof input.durationSeconds === 'number' && input.durationSeconds > 0) {
      form.append('durationSeconds', String(Math.round(input.durationSeconds * 10) / 10));
    }
    const { data } = await customerApi.post('/reels/upload-local', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120_000,
    });
    return data;
  },

  async createReel(payload: {
    rawUrl: string;
    publicId?: string;
    storageProvider?: 'cloudinary' | 'local';
    thumbnailUrl?: string;
    mimeType?: string;
    bytes?: number;
    durationSeconds?: number;
    width?: number | null;
    height?: number | null;
    caption?: string;
    sportType?: string;
    skillTag?: string;
  }) {
    const { data } = await customerApi.post('/reels', payload);
    return data;
  },
};
