export interface FailedUploadItem {
  id: string;
  kind: 'story' | 'post';
  label: string;
  errorMessage: string;
  createdAt: number;
  payload?: Record<string, unknown>;
}

const STORAGE_KEY = 'maidanlive_failed_uploads_v1';
const MAX_ITEMS = 15;

export function loadFailedUploads(): FailedUploadItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === 'string' && typeof x.label === 'string')
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function enqueueFailedUpload(
  item: Omit<FailedUploadItem, 'id' | 'createdAt'>
): FailedUploadItem[] {
  const next: FailedUploadItem[] = [
    {
      ...item,
      id: `upl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    },
    ...loadFailedUploads(),
  ].slice(0, MAX_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function removeFailedUpload(id: string): FailedUploadItem[] {
  const next = loadFailedUploads().filter((x) => x.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
