import { customerApi, API_ORIGIN } from '../api/client';
import { appendFileToFormData, postMultipartFormData } from '../utils/mediaPicker';

export type DefaultReminderToneId =
  | 'classic_whistle'
  | 'stadium_chime'
  | 'soft_bell'
  | 'sports_horn';

export type ReminderShareStatus = 'none' | 'pending' | 'approved' | 'declined';

export interface NoteMiniUser {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
}

export interface NoteRecipientItem {
  userId: string;
  user: NoteMiniUser | null;
  status: 'pending' | 'approved' | 'declined';
  respondedAt: string | null;
}

export interface TeamAlarmStatusDetail {
  id: string;
  ownerId: string;
  owner: NoteMiniUser | null;
  title: string;
  content: string;
  color: string;
  reminderAt: string | null;
  conversationId: string | null;
  groupName: string;
  groupAvatarUrl: string;
  recipients: NoteRecipientItem[];
  myStatus: ReminderShareStatus;
}

export interface NoteReminderItem {
  id: string;
  ownerId: string;
  owner: NoteMiniUser | null;
  title: string;
  content: string;
  color: string;
  isPinned: boolean;
  isDone: boolean;
  reminderAt: string | null;
  toneType: 'default' | 'custom';
  defaultToneId: DefaultReminderToneId;
  customToneUrl: string;
  customToneName: string;
  customToneStartSec: number;
  customToneDurationSec: number;
  sharedWithUserId: string | null;
  sharedWithUser: NoteMiniUser | null;
  sharedWithConversationId?: string | null;
  sharedGroupName?: string;
  sharedGroupAvatarUrl?: string;
  recipients?: NoteRecipientItem[];
  shareStatus: ReminderShareStatus;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DefaultReminderTone {
  id: DefaultReminderToneId;
  name: string;
  nameHi: string;
  durationSeconds: number;
  url: string;
}

export const FALLBACK_DEFAULT_TONES: DefaultReminderTone[] = [
  {
    id: 'classic_whistle',
    name: 'Classic Whistle',
    nameHi: 'क्लासिक सीटी',
    durationSeconds: 3,
    url: '/api/notes/tones/classic_whistle',
  },
  {
    id: 'stadium_chime',
    name: 'Stadium Chime',
    nameHi: 'स्टेडियम चाइम',
    durationSeconds: 3.2,
    url: '/api/notes/tones/stadium_chime',
  },
  {
    id: 'soft_bell',
    name: 'Soft Bell',
    nameHi: 'सॉफ्ट बेल',
    durationSeconds: 3.2,
    url: '/api/notes/tones/soft_bell',
  },
  {
    id: 'sports_horn',
    name: 'Sports Horn',
    nameHi: 'स्पोर्ट्स हॉर्न',
    durationSeconds: 2.8,
    url: '/api/notes/tones/sports_horn',
  },
];

export const MAX_CUSTOM_TONE_SECONDS = 10;

export function resolveNoteAudioUrl(rawUrl: string): string {
  const val = String(rawUrl || '').trim();
  if (!val) return '';
  if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('file://') || val.startsWith('blob:')) {
    return val;
  }
  if (val.startsWith('/')) {
    return `${API_ORIGIN || ''}${val}`;
  }
  return val;
}

export interface NotePayload {
  title: string;
  content?: string;
  color?: string;
  isPinned?: boolean;
  isDone?: boolean;
  reminderAt?: string | null;
  toneType?: 'default' | 'custom';
  defaultToneId?: DefaultReminderToneId;
  customToneUrl?: string;
  customToneName?: string;
  customToneStartSec?: number;
  customToneDurationSec?: number;
  sharedWithUserId?: string | null;
  sharedWithConversationId?: string | null;
  timeZone?: string;
}

export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
}

export function isNoteReminderExpired(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const ms = new Date(iso).getTime();
  return !Number.isNaN(ms) && ms <= Date.now();
}

export interface NotesListResponse {
  mine: NoteReminderItem[];
  sharedIncoming: NoteReminderItem[];
  pendingCount: number;
  sentPendingCount: number;
  sentApprovedCount: number;
  sentDeclinedCount: number;
}

export const notesApi = {
  async listNotes(): Promise<NotesListResponse> {
    const res = await customerApi.get<Partial<NotesListResponse>>('/notes');
    const mine = Array.isArray(res.data?.mine) ? res.data.mine : [];
    const sharedIncoming = Array.isArray(res.data?.sharedIncoming) ? res.data.sharedIncoming : [];
    const pendingCount = sharedIncoming.filter(
      (n) => n.shareStatus === 'pending' && !isNoteReminderExpired(n.reminderAt)
    ).length;
    let fallbackPending = 0;
    let fallbackApproved = 0;
    let fallbackDeclined = 0;
    for (const n of mine) {
      const expired = isNoteReminderExpired(n.reminderAt);
      if (n.sharedWithConversationId && Array.isArray(n.recipients) && n.recipients.length > 0) {
        for (const r of n.recipients) {
          if (r.status === 'approved') fallbackApproved += 1;
          else if (r.status === 'declined') fallbackDeclined += 1;
          else if (!expired) fallbackPending += 1;
        }
      } else if (n.sharedWithUserId) {
        if (n.shareStatus === 'approved') fallbackApproved += 1;
        else if (n.shareStatus === 'declined') fallbackDeclined += 1;
        else if (!expired) fallbackPending += 1;
      }
    }
    return {
      mine,
      sharedIncoming,
      pendingCount,
      sentPendingCount:
        typeof res.data?.sentPendingCount === 'number'
          ? res.data.sentPendingCount
          : fallbackPending,
      sentApprovedCount:
        typeof res.data?.sentApprovedCount === 'number'
          ? res.data.sentApprovedCount
          : fallbackApproved,
      sentDeclinedCount:
        typeof res.data?.sentDeclinedCount === 'number'
          ? res.data.sentDeclinedCount
          : fallbackDeclined,
    };
  },

  async getNoteStatus(id: string): Promise<TeamAlarmStatusDetail> {
    const res = await customerApi.get<{ alarm: TeamAlarmStatusDetail }>(`/notes/${id}/status`);
    return res.data.alarm;
  },

  async createNote(payload: NotePayload): Promise<NoteReminderItem> {
    const res = await customerApi.post<{ note: NoteReminderItem }>('/notes', {
      ...payload,
      timeZone: payload.timeZone || getDeviceTimeZone(),
    });
    return res.data.note;
  },

  async updateNote(id: string, payload: Partial<NotePayload>): Promise<NoteReminderItem> {
    const res = await customerApi.patch<{ note: NoteReminderItem }>(`/notes/${id}`, {
      ...payload,
      timeZone: payload.timeZone || getDeviceTimeZone(),
    });
    return res.data.note;
  },

  async deleteNote(id: string): Promise<void> {
    await customerApi.delete(`/notes/${id}`);
  },

  async respondToInvite(
    id: string,
    action: 'approve' | 'decline'
  ): Promise<NoteReminderItem> {
    const res = await customerApi.post<{ note: NoteReminderItem }>(`/notes/${id}/respond`, {
      action,
      timeZone: getDeviceTimeZone(),
    });
    return res.data.note;
  },

  async getDefaultTones(): Promise<DefaultReminderTone[]> {
    try {
      const res = await customerApi.get<{ tones: DefaultReminderTone[] }>('/notes/tones');
      if (Array.isArray(res.data?.tones) && res.data.tones.length > 0) {
        return res.data.tones;
      }
      return FALLBACK_DEFAULT_TONES;
    } catch {
      return FALLBACK_DEFAULT_TONES;
    }
  },

  async trimAndUploadTone(params: {
    uri: string;
    name: string;
    mimeType?: string;
    startSec: number;
    durationSec: number;
  }): Promise<{
    url: string;
    durationSeconds: number;
    startSec: number;
    name: string;
  }> {
    return postMultipartFormData('/notes/audio/trim-upload', async () => {
      const fd = new FormData();
      await appendFileToFormData(fd, 'file', {
        uri: params.uri,
        name: params.name || 'custom-tone.mp3',
        mimeType: params.mimeType || 'audio/mpeg',
      });
      fd.append('startSec', String(Math.max(0, Number(params.startSec.toFixed(2)))));
      fd.append(
        'durationSec',
        String(Math.min(MAX_CUSTOM_TONE_SECONDS, Math.max(1, Number(params.durationSec.toFixed(2)))))
      );
      return fd;
    });
  },
};
