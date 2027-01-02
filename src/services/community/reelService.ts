import {
  CUSTOMER_REFRESH_KEY,
  CUSTOMER_TOKEN_KEY,
  customerApi,
  ensureFreshPortalToken,
  performSingleFlightRefresh,
  publicApi,
} from '../api/httpClient.ts';
import { resolveApiUrl } from '../../utils/appOrigin.ts';

export interface ReelAuthor {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport?: string;
  city?: string;
  isPrivateProfile?: boolean;
  isFollowedByMe?: boolean;
  isVerifiedPlayer?: boolean;
  uniquePlayerId?: string;
  availabilityStatus?: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';
  availabilityNote?: string;
  primaryRole?: string;
}

export interface ReelItem {
  id: string;
  authorUserId: string;
  author: ReelAuthor | null;
  caption: string;
  sportType: string;
  skillTag?: string;
  language?: string;
  allowDownload?: boolean;
  coverTimestampSeconds?: number | null;
  playbackUrl: string;
  dataSaverUrl: string;
  thumbnailUrl: string;
  cloudinaryPublicId: string;
  storageProvider: 'cloudinary' | 'local';
  mimeType: string;
  bytes: number;
  durationSeconds: number;
  width: number | null;
  height: number | null;
  aspectRatio: string;
  uploadStatus: string;
  processingStatus: 'READY' | 'PROCESSING' | 'FAILED';
  processingError?: string;
  likesCount: number;
  bookmarksCount?: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  likedByMe: boolean;
  bookmarkedByMe?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ReelCommentItem {
  id: string;
  reelId: string;
  userId: string;
  user: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  parentCommentId: string | null;
  text: string;
  commentKind?: 'COMMENT' | 'COACH_FEEDBACK';
  feedbackFocus?: string;
  likesCount?: number;
  likedByMe?: boolean;
  createdAt: string;
}

export interface ReelsUploadConfig {
  maxSizeMb: number;
  maxSizeBytes: number;
  minDurationSeconds: number;
  maxDurationSeconds: number;
  allowedMimeTypes: string[];
  cloudinaryConfigured: boolean;
  allowLocalFallback: boolean;
  usage: {
    available: boolean;
    plan: string;
    limitReached: boolean;
    thresholdPercent: number;
    maxUsedPercent: number;
    checkedAt: string | null;
  };
}

export interface ReelUploadSignatureResponse {
  mode: 'cloudinary_direct' | 'cloudinary_server' | 'local_fallback';
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
  publicId?: string;
  uploadUrl: string;
  resourceType?: 'video';
  config: {
    maxSizeMb: number;
    maxSizeBytes: number;
    minDurationSeconds: number;
    maxDurationSeconds: number;
  };
  usage?: {
    plan?: string;
    maxUsedPercent?: number;
    thresholdPercent?: number;
  };
}

export interface DirectReelUploadResult {
  storageProvider: 'cloudinary' | 'local';
  rawUrl: string;
  playbackUrl?: string;
  dataSaverUrl?: string;
  thumbnailUrl?: string;
  publicId: string;
  mimeType: string;
  bytes: number;
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
}

export interface ReelsFeedPage {
  reels: ReelItem[];
  page: number;
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

function authClientOrPublic(isLoggedIn: boolean) {
  return isLoggedIn ? customerApi : publicApi;
}

function resolveAbsoluteApiUrl(urlOrPath: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return resolveApiUrl(urlOrPath);
}

export async function uploadVideoWithProgress(
  file: File,
  signaturePayload: ReelUploadSignatureResponse,
  options: {
    durationSeconds?: number | null;
    width?: number | null;
    height?: number | null;
    thumbnailBlob?: Blob | null;
    coverTimestampSeconds?: number | null;
    onProgress?: (pct: number) => void;
    signal?: AbortSignal;
  } = {}
): Promise<DirectReelUploadResult> {
  const isCloudinary = signaturePayload.mode === 'cloudinary_direct';
  const targetUrl = isCloudinary
    ? signaturePayload.uploadUrl
    : resolveAbsoluteApiUrl(signaturePayload.uploadUrl);

  const initialToken = !isCloudinary
    ? (await ensureFreshPortalToken('customer')) || undefined
    : undefined;

  const sendAttempt = (authToken?: string): Promise<{ status: number; parsed: Record<string, any> }> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      const onAbort = () => {
        try {
          xhr.abort();
        } catch {
          // ignore
        }
        reject(new DOMException('Upload cancelled', 'AbortError'));
      };

      if (options.signal) {
        if (options.signal.aborted) {
          onAbort();
          return;
        }
        options.signal.addEventListener('abort', onAbort, { once: true });
      }

      xhr.open('POST', targetUrl, true);
      xhr.timeout = 180_000;
      if (!isCloudinary && authToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
      }

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          const pct = Math.min(99, Math.max(1, Math.round((ev.loaded / ev.total) * 100)));
          options.onProgress?.(pct);
        }
      };

      xhr.onload = () => {
        options.signal?.removeEventListener('abort', onAbort);
        let parsed: Record<string, any> = {};
        try {
          parsed = JSON.parse(xhr.responseText || '{}');
        } catch {
          parsed = {};
        }
        resolve({ status: xhr.status, parsed });
      };

      xhr.onerror = () => {
        options.signal?.removeEventListener('abort', onAbort);
        reject(new Error('Network error while uploading video. Please try again.'));
      };

      xhr.ontimeout = () => {
        options.signal?.removeEventListener('abort', onAbort);
        reject(new Error('Video upload timed out. Please check your connection and try again.'));
      };

      const form = new FormData();
      if (isCloudinary) {
        form.append('file', file);
        form.append('api_key', String(signaturePayload.apiKey || ''));
        form.append('timestamp', String(signaturePayload.timestamp || ''));
        form.append('signature', String(signaturePayload.signature || ''));
        form.append('folder', String(signaturePayload.folder || 'maidanlive/reels'));
        form.append('public_id', String(signaturePayload.publicId || ''));
      } else {
        form.append('file', file, file.name || 'skill-video.mp4');
        if (options.thumbnailBlob) {
          form.append('thumbnail', options.thumbnailBlob, 'reel-thumb.jpg');
        }
        if (typeof options.durationSeconds === 'number' && options.durationSeconds > 0) {
          form.append('durationSeconds', String(options.durationSeconds));
        }
        if (typeof options.coverTimestampSeconds === 'number' && options.coverTimestampSeconds >= 0) {
          form.append('coverTimestampSeconds', String(options.coverTimestampSeconds));
        }
        if (typeof options.width === 'number' && options.width > 0) {
          form.append('width', String(options.width));
        }
        if (typeof options.height === 'number' && options.height > 0) {
          form.append('height', String(options.height));
        }
      }
      xhr.send(form);
    });

  let { status, parsed } = await sendAttempt(initialToken);

  if (!isCloudinary && status === 401) {
    const refreshed = await performSingleFlightRefresh(
      CUSTOMER_TOKEN_KEY,
      CUSTOMER_REFRESH_KEY,
      'customer',
      { force: true }
    );
    if (refreshed?.token) {
      const retryRes = await sendAttempt(refreshed.token);
      status = retryRes.status;
      parsed = retryRes.parsed;
    }
  }

  if (status < 200 || status >= 300) {
    const msg =
      parsed?.error?.message ||
      parsed?.message ||
      `Video upload failed (${status}).`;
    throw new Error(msg);
  }

  options.onProgress?.(100);
  if (isCloudinary) {
    return {
      storageProvider: 'cloudinary',
      rawUrl: String(parsed.secure_url || parsed.url || ''),
      publicId: String(parsed.public_id || signaturePayload.publicId || ''),
      mimeType: file.type || 'video/mp4',
      bytes: typeof parsed.bytes === 'number' ? parsed.bytes : file.size,
      durationSeconds:
        typeof parsed.duration === 'number'
          ? parsed.duration
          : options.durationSeconds ?? null,
      width: typeof parsed.width === 'number' ? parsed.width : options.width ?? null,
      height: typeof parsed.height === 'number' ? parsed.height : options.height ?? null,
    };
  }

  return {
    storageProvider: parsed.storageProvider === 'cloudinary' ? 'cloudinary' : 'local',
    rawUrl: String(parsed.rawUrl || parsed.playbackUrl || ''),
    playbackUrl: String(parsed.playbackUrl || ''),
    dataSaverUrl: String(parsed.dataSaverUrl || ''),
    thumbnailUrl: String(parsed.thumbnailUrl || ''),
    publicId: String(parsed.publicId || signaturePayload.publicId || ''),
    mimeType: String(parsed.mimeType || file.type || 'video/mp4'),
    bytes: typeof parsed.bytes === 'number' ? parsed.bytes : file.size,
    durationSeconds:
      typeof parsed.durationSeconds === 'number'
        ? parsed.durationSeconds
        : options.durationSeconds ?? null,
    width: typeof parsed.width === 'number' ? parsed.width : options.width ?? null,
    height: typeof parsed.height === 'number' ? parsed.height : options.height ?? null,
  };
}

export const reelService = {
  async getConfig(isLoggedIn: boolean): Promise<ReelsUploadConfig> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<ReelsUploadConfig>('/reels/config');
    return data;
  },

  async requestUploadSignature(payload: {
    mimeType: string;
    bytes: number;
    durationSeconds?: number | null;
    fileName?: string;
    nativeUpload?: boolean;
  }): Promise<ReelUploadSignatureResponse> {
    const { data } = await customerApi.post<ReelUploadSignatureResponse>(
      '/reels/upload-signature',
      payload
    );
    return data;
  },

  async createReel(payload: {
    rawUrl: string;
    publicId: string;
    storageProvider: 'cloudinary' | 'local';
    thumbnailUrl?: string;
    durationSeconds?: number | null;
    width?: number | null;
    height?: number | null;
    bytes?: number | null;
    mimeType?: string;
    caption?: string;
    sportType?: string;
    skillTag?: string;
    coverTimestampSeconds?: number | null;
  }): Promise<ReelItem> {
    const { data } = await customerApi.post<{ reel: ReelItem }>('/reels', payload);
    return data.reel;
  },

  async listReels(
    params: {
      cursor?: string | null;
      limit?: number;
      sportType?: string;
      skillTag?: string;
      city?: string;
      language?: string;
      verifiedOnly?: boolean;
      durationRange?: 'short' | 'medium' | 'long';
      feedMode?: 'for-you' | 'following' | 'verified';
      authorId?: string;
    } = {},
    isLoggedIn = false
  ): Promise<ReelsFeedPage> {
    const client = authClientOrPublic(isLoggedIn);
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params.cursor) cleanParams.cursor = params.cursor;
    if (params.limit) cleanParams.limit = params.limit;
    if (params.sportType && params.sportType !== 'ALL') {
      cleanParams.sportType = params.sportType;
    }
    if (params.skillTag && params.skillTag !== 'ALL') {
      cleanParams.skillTag = params.skillTag;
    }
    if (params.city && params.city.trim()) {
      cleanParams.city = params.city.trim();
    }
    if (params.language && params.language !== 'ALL') {
      cleanParams.language = params.language;
    }
    if (params.verifiedOnly) {
      cleanParams.verifiedOnly = true;
    }
    if (params.durationRange) {
      cleanParams.durationRange = params.durationRange;
    }
    if (params.feedMode && params.feedMode !== 'for-you') {
      cleanParams.feedMode = params.feedMode;
    }
    if (params.authorId) cleanParams.authorId = params.authorId;
    const { data } = await client.get<ReelsFeedPage>('/reels', { params: cleanParams });
    return data;
  },

  async listSavedReels(limit = 40): Promise<{ reels: ReelItem[] }> {
    const { data } = await customerApi.get<{ reels: ReelItem[] }>('/reels/saved', {
      params: { limit },
    });
    return { reels: Array.isArray(data?.reels) ? data.reels : [] };
  },

  async getReelById(reelId: string, isLoggedIn = false): Promise<ReelItem> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ reel: ReelItem }>(
      `/reels/${encodeURIComponent(reelId)}`
    );
    return data.reel;
  },

  async deleteReel(reelId: string): Promise<void> {
    await customerApi.delete(`/reels/${encodeURIComponent(reelId)}`);
  },

  async toggleLike(reelId: string): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.post<{ liked: boolean; likesCount: number }>(
      `/reels/${encodeURIComponent(reelId)}/like`
    );
    return data;
  },

  async setLike(
    reelId: string,
    liked: boolean
  ): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.put<{ liked: boolean; likesCount: number }>(
      `/reels/${encodeURIComponent(reelId)}/like`,
      { liked }
    );
    return data;
  },

  async toggleBookmark(
    reelId: string
  ): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
    const { data } = await customerApi.post<{
      bookmarked: boolean;
      bookmarksCount: number;
    }>(`/reels/${encodeURIComponent(reelId)}/bookmark`);
    return data;
  },

  async setBookmark(
    reelId: string,
    bookmarked: boolean
  ): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
    const { data } = await customerApi.put<{
      bookmarked: boolean;
      bookmarksCount: number;
    }>(`/reels/${encodeURIComponent(reelId)}/bookmark`, { bookmarked });
    return data;
  },

  async setFeedback(
    reelId: string,
    value: 'INTERESTED' | 'NOT_INTERESTED' | 'NONE'
  ): Promise<{ feedback: 'INTERESTED' | 'NOT_INTERESTED' | null }> {
    const { data } = await customerApi.put<{
      feedback: 'INTERESTED' | 'NOT_INTERESTED' | null;
    }>(`/reels/${encodeURIComponent(reelId)}/feedback`, { value });
    return data;
  },

  async listComments(
    reelId: string,
    isLoggedIn = false
  ): Promise<{ comments: ReelCommentItem[] }> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ comments: ReelCommentItem[] }>(
      `/reels/${encodeURIComponent(reelId)}/comments`
    );
    return data;
  },

  async addComment(
    reelId: string,
    payload: {
      text: string;
      parentCommentId?: string | null;
      commentKind?: 'COMMENT' | 'COACH_FEEDBACK';
      feedbackFocus?: string;
    }
  ): Promise<{ comment: ReelCommentItem; commentsCount: number }> {
    const { data } = await customerApi.post<{
      comment: ReelCommentItem;
      commentsCount: number;
    }>(`/reels/${encodeURIComponent(reelId)}/comments`, payload);
    return data;
  },

  async toggleCommentLike(
    reelId: string,
    commentId: string
  ): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.post<{ liked: boolean; likesCount: number }>(
      `/reels/${encodeURIComponent(reelId)}/comments/${encodeURIComponent(commentId)}/like`
    );
    return data;
  },

  async setCommentLike(
    reelId: string,
    commentId: string,
    liked: boolean
  ): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.put<{ liked: boolean; likesCount: number }>(
      `/reels/${encodeURIComponent(reelId)}/comments/${encodeURIComponent(commentId)}/like`,
      { liked }
    );
    return data;
  },

  async deleteComment(
    reelId: string,
    commentId: string
  ): Promise<{
    ok: boolean;
    commentId: string;
    deletedCommentIds?: string[];
    commentsCount: number;
  }> {
    const { data } = await customerApi.delete<{
      ok: boolean;
      commentId: string;
      deletedCommentIds?: string[];
      commentsCount: number;
    }>(`/reels/${encodeURIComponent(reelId)}/comments/${encodeURIComponent(commentId)}`);
    return data;
  },

  async recordShare(reelId: string): Promise<{ sharesCount: number }> {
    const { data } = await publicApi.post<{ sharesCount: number }>(
      `/reels/${encodeURIComponent(reelId)}/share`
    );
    return { sharesCount: data.sharesCount };
  },

  async recordView(reelId: string, isLoggedIn = false): Promise<{ viewsCount: number }> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.post<{ viewsCount: number }>(
      `/reels/${encodeURIComponent(reelId)}/view`
    );
    return { viewsCount: data.viewsCount };
  },
};
