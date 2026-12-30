import axios, { AxiosHeaders } from 'axios';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const CUSTOMER_TOKEN_KEY = 'maidanlive_customer_token';
export const CUSTOMER_REFRESH_KEY = 'maidanlive_customer_refresh_token';

function normalizeApiBaseUrl(rawUrl: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  try {
    const parsed = new URL(cleaned);
    if (!parsed.pathname || parsed.pathname === '/') {
      return `${cleaned}/api`;
    }
    return cleaned;
  } catch {
    return cleaned;
  }
}

function getExpoDevHost(): string {
  const constantsAny = Constants as unknown as {
    expoConfig?: { hostUri?: string | null };
    expoGoConfig?: { debuggerHost?: string | null };
    manifest2?: { extra?: { expoGo?: { debuggerHost?: string | null } } };
    manifest?: { debuggerHost?: string | null };
  };
  const candidates = [
    constantsAny.expoConfig?.hostUri,
    constantsAny.expoGoConfig?.debuggerHost,
    constantsAny.manifest2?.extra?.expoGo?.debuggerHost,
    constantsAny.manifest?.debuggerHost,
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    const rawHost = candidate.trim().replace(/^https?:\/\//i, '').split('/')[0].split(':')[0];
    if (!rawHost) continue;
    // Tunnel domains (*.exp.direct) only forward Metro port 8081, not backend port 3000.
    if (/\.exp\.direct$/i.test(rawHost) || /\.ngrok/i.test(rawHost)) continue;
    return rawHost;
  }
  return '';
}

function resolveDefaultApiBaseUrl(): string {
  const explicit = normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL || '');
  if (explicit) return explicit;

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    const { protocol, hostname, origin } = window.location;
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)
    ) {
      return `${protocol === 'https:' ? 'https' : 'http'}://${hostname}:3000/api`;
    }
    if (origin && origin !== 'null') {
      return `${origin.replace(/\/+$/, '')}/api`;
    }
  }

  const devHost = getExpoDevHost();
  if (devHost && devHost !== 'localhost' && devHost !== '127.0.0.1') {
    return `http://${devHost}:3000/api`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000/api';
  }

  return 'http://127.0.0.1:3000/api';
}

export const API_BASE_URL = resolveDefaultApiBaseUrl();

export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return '';
  }
})();

export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export const customerApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

function webStorageGet(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function webStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage errors
  }
}

function webStorageRemove(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function getStoredToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return webStorageGet(CUSTOMER_TOKEN_KEY);
  }
  try {
    return await SecureStore.getItemAsync(CUSTOMER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function getStoredRefreshToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return webStorageGet(CUSTOMER_REFRESH_KEY);
  }
  try {
    return await SecureStore.getItemAsync(CUSTOMER_REFRESH_KEY);
  } catch {
    return null;
  }
}

export async function saveSessionTokens(token: string, refreshToken?: string): Promise<void> {
  if (Platform.OS === 'web') {
    webStorageSet(CUSTOMER_TOKEN_KEY, token);
    if (refreshToken) {
      webStorageSet(CUSTOMER_REFRESH_KEY, refreshToken);
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(CUSTOMER_TOKEN_KEY, token);
    if (refreshToken) {
      await SecureStore.setItemAsync(CUSTOMER_REFRESH_KEY, refreshToken);
    }
  } catch {
    // SecureStore may be unavailable on unsupported environments
  }
}

export async function clearSessionTokens(): Promise<void> {
  if (Platform.OS === 'web') {
    webStorageRemove(CUSTOMER_TOKEN_KEY);
    webStorageRemove(CUSTOMER_REFRESH_KEY);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(CUSTOMER_TOKEN_KEY);
    await SecureStore.deleteItemAsync(CUSTOMER_REFRESH_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}

let inFlightRefresh: Promise<string | null> | null = null;

export async function refreshCustomerToken(): Promise<string | null> {
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    const refreshToken = await getStoredRefreshToken();
    if (!refreshToken) return null;

    try {
      const { data } = await publicApi.post<{ token?: string; refreshToken?: string }>(
        '/auth/refresh',
        { refreshToken }
      );
      if (data?.token) {
        await saveSessionTokens(data.token, data.refreshToken);
        return data.token;
      }
      return null;
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        (err.response?.status === 401 || err.response?.status === 403)
      ) {
        await clearSessionTokens();
      }
      return null;
    }
  })().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

customerApi.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

customerApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config;
    const isLogout =
      typeof original?.url === 'string' && original.url.includes('/auth/logout');
    if (
      error?.response?.status === 401 &&
      original &&
      !original._retried &&
      !isLogout
    ) {
      original._retried = true;
      const freshToken = await refreshCustomerToken();
      if (freshToken) {
        original.headers = AxiosHeaders.from(original.headers);
        original.headers.set('Authorization', `Bearer ${freshToken}`);
        return customerApi(original);
      }
    }
    return Promise.reject(error);
  }
);

export async function getViewerApi() {
  const token = await getStoredToken();
  return token ? customerApi : publicApi;
}

export function extractApiError(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return `Server timed out (${API_ORIGIN || API_BASE_URL}). Please try again.`;
    }
    if (!err.response || err.code === 'ERR_NETWORK') {
      return `Unable to reach server at ${API_ORIGIN || API_BASE_URL}. Ensure the backend is running and EXPO_PUBLIC_API_BASE_URL is set.`;
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function resolveApiMediaUrl(pathOrUrl?: string | null): string {
  const raw = (pathOrUrl || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return '';
  }
  if (/^http:\/\/res\.cloudinary\.com\//i.test(raw)) {
    return raw.replace(/^http:\/\//i, 'https://');
  }
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }
  if (raw.startsWith('/') && API_ORIGIN) {
    return `${API_ORIGIN}${raw}`;
  }
  return raw;
}
