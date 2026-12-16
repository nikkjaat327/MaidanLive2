import {
  API_BASE_URL,
  CUSTOMER_TOKEN_KEY,
  customerApi,
  publicApi,
} from '../api/httpClient.ts';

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
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  likedByMe: boolean;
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
  const baseOrigin = API_BASE_URL.replace(/\/api\/?$/, '');
  const cleanPath = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${baseOrigin}${cleanPath}`;
}

export function uploadVideoWithProgress(
  file: File,
  signaturePayload: ReelUploadSignatureResponse,
  options: {
    durationSeconds?: number | null;
    width?: number | null;
    height?: number | null;
    thumbnailBlob?: Blob | null;
    onProgress?: (pct: number) => void;
    signal?: AbortSignal;
  } = {}
): Promise<DirectReelUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const isCloudinary = signaturePayload.mode === 'cloudinary_direct';
    const targetUrl = isCloudinary
      ? signaturePayload.uploadUrl
      : resolveAbsoluteApiUrl(signaturePayload.uploadUrl);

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
    if (!isCloudinary) {
      try {
        const token = window.localStorage.getItem(CUSTOMER_TOKEN_KEY);
        if (token) {
          xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }
      } catch {
        // ignore storage errors
      }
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
      if (xhr.status < 200 || xhr.status >= 300) {
        const msg =
          parsed?.error?.message ||
          parsed?.message ||
          `Video upload failed (${xhr.status}).`;
        reject(new Error(msg));
        return;
      }

      options.onProgress?.(100);
      if (isCloudinary) {
        resolve({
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
        });
      } else {
        resolve({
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
        });
      }
    };

    xhr.onerror = () => {
      options.signal?.removeEventListener('abort', onAbort);
      reject(new Error('Network error while uploading video. Please try again.'));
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
      form.append('file', file);
      if (options.thumbnailBlob) {
        form.append('thumbnail', options.thumbnailBlob, 'reel-thumb.jpg');
      }
      if (typeof options.durationSeconds === 'number' && options.durationSeconds > 0) {
        form.append('durationSeconds', String(options.durationSeconds));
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
      feedMode?: 'for-you' | 'following' | 'verified';
      authorId?: string;
    } = {},
    isLoggedIn = false
  ): Promise<ReelsFeedPage> {
    const client = authClientOrPublic(isLoggedIn);
    const cleanParams: Record<string, string | number> = {};
    if (params.cursor) cleanParams.cursor = params.cursor;
    if (params.limit) cleanParams.limit = params.limit;
    if (params.sportType && params.sportType !== 'ALL') {
      cleanParams.sportType = params.sportType;
    }
    if (params.skillTag && params.skillTag !== 'ALL') {
      cleanParams.skillTag = params.skillTag;
    }
    if (params.feedMode && params.feedMode !== 'for-you') {
      cleanParams.feedMode = params.feedMode;
    }
    if (params.authorId) cleanParams.authorId = params.authorId;
    const { data } = await client.get<ReelsFeedPage>('/reels', { params: cleanParams });
    return data;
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

  async deleteComment(
    reelId: string,
    commentId: string
  ): Promise<{ ok: boolean; commentId: string; commentsCount: number }> {
    const { data } = await customerApi.delete<{
      ok: boolean;
      commentId: string;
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
