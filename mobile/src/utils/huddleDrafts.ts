import * as FileSystem from 'expo-file-system';
import type {
  HuddleMentionEntity,
  HuddleStickerItem,
} from '../services/communityApi';

export interface SavedHuddleDraft {
  id: string;
  savedAt: string;
  mode: 'media' | 'text';
  uri?: string;
  mediaType?: 'image' | 'video';
  textCardBody?: string;
  textBgKey?: string;
  caption?: string;
  overlayText?: string;
  sport?: string;
  privacy?: 'public' | 'followers' | 'team_only';
  shape?: 'rect' | 'rounded' | 'circle';
  entityMentions?: HuddleMentionEntity[];
  interactiveStickers?: HuddleStickerItem[];
}

const DRAFT_FILE = FileSystem.documentDirectory
  ? `${FileSystem.documentDirectory}maidanlive_huddle_drafts_v1.json`
  : null;

export async function loadHuddleDrafts(): Promise<SavedHuddleDraft[]> {
  if (!DRAFT_FILE) return [];
  try {
    const info = await FileSystem.getInfoAsync(DRAFT_FILE);
    if (!info.exists) return [];
    const raw = await FileSystem.readAsStringAsync(DRAFT_FILE);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export async function saveHuddleDraft(draft: SavedHuddleDraft): Promise<SavedHuddleDraft[]> {
  if (!DRAFT_FILE) return [];
  try {
    const current = await loadHuddleDrafts();
    const next = [draft, ...current.filter((d) => d.id !== draft.id)].slice(0, 12);
    await FileSystem.writeAsStringAsync(DRAFT_FILE, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export async function deleteHuddleDraft(id: string): Promise<SavedHuddleDraft[]> {
  if (!DRAFT_FILE) return [];
  try {
    const current = await loadHuddleDrafts();
    const next = current.filter((d) => d.id !== id);
    await FileSystem.writeAsStringAsync(DRAFT_FILE, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}
