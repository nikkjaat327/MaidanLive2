import * as SecureStore from 'expo-secure-store';

const REMINDERS_KEY = 'maidanlive_match_reminders_v1';
const MAX_SAVED = 60;

export async function loadSavedMatchReminders(): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(REMINDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export async function saveMatchReminders(ids: string[]): Promise<void> {
  try {
    const deduped = Array.from(new Set(ids)).slice(0, MAX_SAVED);
    await SecureStore.setItemAsync(REMINDERS_KEY, JSON.stringify(deduped));
  } catch {
    // Ignore SecureStore write errors on unsupported platforms
  }
}
