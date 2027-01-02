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
}

export const notesApi = {
  async listNotes(): Promise<{
    mine: NoteReminderItem[];
    sharedIncoming: NoteReminderItem[];
    pendingCount: number;
  }> {
    const res = await customerApi.get<{
      mine: NoteReminderItem[];
      sharedIncoming: NoteReminderItem[];
      pendingCount: number;
    }>('/notes');
    return {
      mine: Array.isArray(res.data?.mine) ? res.data.mine : [],
      sharedIncoming: Array.isArray(res.data?.sharedIncoming) ? res.data.sharedIncoming : [],
      pendingCount: Number(res.data?.pendingCount || 0),
    };
  },

  async createNote(payload: NotePayload): Promise<NoteReminderItem> {
    const res = await customerApi.post<{ note: NoteReminderItem }>('/notes', payload);
    return res.data.note;
  },

  async updateNote(id: string, payload: Partial<NotePayload>): Promise<NoteReminderItem> {
    const res = await customerApi.patch<{ note: NoteReminderItem }>(`/notes/${id}`, payload);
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
