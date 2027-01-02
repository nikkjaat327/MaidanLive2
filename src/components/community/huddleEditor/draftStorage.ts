import type {
  StoryAdjustValues,
  StoryLayerItem,
  StoryMediaShape,
} from './types.ts';

export interface SavedHuddleDraftLayer {
  layer: StoryLayerItem;
  blob?: Blob | null;
  fileName?: string;
  fileType?: string;
  shape?: StoryMediaShape;
}

export interface SavedHuddleDraft {
  id: string;
  savedAt: number;
  mode: 'image' | 'video' | 'text';
  thumbnailDataUrl: string;
  mediaBlob: Blob | null;
  mediaFileName: string;
  mediaFileType: string;
  durationSeconds: number | null;
  mediaWidth: number | null;
  mediaHeight: number | null;
  baseTransform: {
    scale: number;
    panX: number;
    panY: number;
    rotation: number;
  };
  filterKey: string;
  effectKey: string;
  adjust: StoryAdjustValues;
  caption: string;
  cardText: string;
  bgStyle: string;
  sportType: string;
  privacy: 'public' | 'followers' | 'team_only' | 'close_friends' | 'custom';
  teamId: string;
  layers: SavedHuddleDraftLayer[];
}

const DB_NAME = 'maidanlive_huddle_drafts_db';
const STORE_NAME = 'drafts';
const DB_VERSION = 1;
const MAX_DRAFTS = 12;

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open drafts DB'));
  });
}

export async function listHuddleDrafts(): Promise<SavedHuddleDraft[]> {
  try {
    const db = await openDraftDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (Array.isArray(req.result) ? req.result : []) as SavedHuddleDraft[];
        list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        resolve(list);
      };
      req.onerror = () => reject(req.error || new Error('Failed to read drafts'));
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function saveHuddleDraft(draft: SavedHuddleDraft): Promise<void> {
  const db = await openDraftDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(draft);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to save draft'));
    };
  });

  // Trim oldest drafts if exceeding MAX_DRAFTS
  try {
    const all = await listHuddleDrafts();
    if (all.length > MAX_DRAFTS) {
      const toRemove = all.slice(MAX_DRAFTS);
      for (const item of toRemove) {
        await deleteHuddleDraft(item.id);
      }
    }
  } catch {
    // ignore trim error
  }
}

export async function deleteHuddleDraft(id: string): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Failed to delete draft'));
      };
    });
  } catch {
    // ignore
  }
}

export async function buildDraftThumbnail(
  mode: 'image' | 'video' | 'text',
  previewUrl: string,
  bgStyle: string,
  cardText: string
): Promise<string> {
  try {
    const w = 180;
    const h = 320;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    if (mode === 'text') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      if (bgStyle === 'navy') {
        g.addColorStop(0, '#020617');
        g.addColorStop(1, '#0C4A6E');
      } else if (bgStyle === 'turf') {
        g.addColorStop(0, '#047857');
        g.addColorStop(1, '#14B8A6');
      } else if (bgStyle === 'plum') {
        g.addColorStop(0, '#BE123C');
        g.addColorStop(1, '#0F172A');
      } else {
        g.addColorStop(0, '#EA580C');
        g.addColorStop(1, '#F59E0B');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (cardText.trim()) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 18px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cardText.trim().slice(0, 22), w / 2, h / 2, w - 20);
      }
      return canvas.toDataURL('image/jpeg', 0.72);
    }

    if (mode === 'image' && previewUrl) {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('thumb img failed'));
        el.src = previewUrl;
      });
      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, w, h);
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      return canvas.toDataURL('image/jpeg', 0.72);
    }

    if (mode === 'video' && previewUrl) {
      const vid = document.createElement('video');
      vid.src = previewUrl;
      vid.muted = true;
      vid.playsInline = true;
      await new Promise<void>((resolve) => {
        vid.onloadeddata = () => resolve();
        vid.onerror = () => resolve();
        window.setTimeout(resolve, 900);
      });
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, w, h);
      if (vid.videoWidth > 0 && vid.videoHeight > 0) {
        const scale = Math.max(w / vid.videoWidth, h / vid.videoHeight);
        const dw = vid.videoWidth * scale;
        const dh = vid.videoHeight * scale;
        ctx.drawImage(vid, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
      return canvas.toDataURL('image/jpeg', 0.7);
    }

    return '';
  } catch {
    return '';
  }
}
