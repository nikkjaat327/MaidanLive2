import AsyncStorage from "@react-native-async-storage/async-storage";

export interface QueuedFailedUpload {
  id: string;
  kind: "story" | "post" | "reel";
  label: string;
  errorMessage: string;
  createdAt: number;
  caption?: string;
  text?: string;
  mediaUri?: string;
}

const STORAGE_KEY = "maidanlive_mobile_failed_uploads_v1";
const MAX_ITEMS = 12;

export async function loadUploadQueue(): Promise<QueuedFailedUpload[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === "string" && typeof x.label === "string")
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export async function enqueueFailedUpload(
  item: Omit<QueuedFailedUpload, "id" | "createdAt">
): Promise<QueuedFailedUpload[]> {
  const existing = await loadUploadQueue();
  const next: QueuedFailedUpload[] = [
    {
      ...item,
      id: `mupl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    },
    ...existing,
  ].slice(0, MAX_ITEMS);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export async function removeFailedUpload(id: string): Promise<QueuedFailedUpload[]> {
  const next = (await loadUploadQueue()).filter((x) => x.id !== id);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
